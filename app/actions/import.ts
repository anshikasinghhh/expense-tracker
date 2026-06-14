'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { group, groupMember, importIssue, expense, expenseParticipant } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { v4 as uuidv4 } from 'uuid'
import { parseCSV, ParsedExpense } from '@/lib/services/csv-parser'
import { Decimal } from 'decimal.js'

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

export interface ImportSession {
  id: string
  groupId: string
  expenses: ParsedExpense[]
  issues: Array<{
    issueType: string
    severity: string
    rowNumber?: number
    message: string
    details: Record<string, unknown>
  }>
  status: 'pending_review' | 'approved' | 'rejected'
  createdAt: Date
}

// Store import sessions in memory during preview (in production, use a database)
const importSessions = new Map<string, ImportSession>()

export async function parseAndReviewCSV(groupId: string, csvContent: string) {
  const userId = await getUserId()

  // Verify user owns this group
  const groupData = await db
    .select()
    .from(group)
    .where(and(eq(group.id, groupId), eq(group.userId, userId)))

  if (!groupData[0]) throw new Error('Unauthorized')

  // Parse CSV
  const parseResult = parseCSV(csvContent)

  // Create import session
  const sessionId = uuidv4()
  const session: ImportSession = {
    id: sessionId,
    groupId,
    expenses: parseResult.expenses,
    issues: parseResult.issues,
    status: 'pending_review',
    createdAt: new Date(),
  }

  importSessions.set(sessionId, session)

  return {
    sessionId,
    expenses: parseResult.expenses.map((exp) => ({
      ...exp,
      amount: new Decimal(exp.amount).toString(),
      participants: exp.participants.map((p) => ({
        ...p,
        amount: new Decimal(p.amount).toString(),
      })),
    })),
    issues: parseResult.issues,
    isValid: parseResult.isValid,
  }
}

export async function getImportSession(sessionId: string) {
  const userId = await getUserId()
  const session = importSessions.get(sessionId)

  if (!session) throw new Error('Import session not found')

  // Verify user owns the group
  const groupData = await db
    .select()
    .from(group)
    .where(eq(group.id, session.groupId))

  if (!groupData[0] || groupData[0].userId !== userId) {
    throw new Error('Unauthorized')
  }

  return {
    ...session,
    expenses: session.expenses.map((exp) => ({
      ...exp,
      amount: new Decimal(exp.amount).toString(),
      participants: exp.participants.map((p) => ({
        ...p,
        amount: new Decimal(p.amount).toString(),
      })),
    })),
  }
}

interface UserIdMap {
  [name: string]: string
}

export async function approveImport(sessionId: string, userIdMap: UserIdMap) {
  const userId = await getUserId()
  const session = importSessions.get(sessionId)

  if (!session) throw new Error('Import session not found')

  // Verify user owns the group
  const groupData = await db
    .select()
    .from(group)
    .where(eq(group.id, session.groupId))

  if (!groupData[0] || groupData[0].userId !== userId) {
    throw new Error('Unauthorized')
  }

  // Record any issues that occurred during import
  const now = new Date()

  try {
    // Import each expense
    for (const exp of session.expenses) {
      const payerId = userIdMap[exp.payer]
      if (!payerId) {
        const issueId = uuidv4()
        await db.insert(importIssue).values({
          id: issueId,
          groupId: session.groupId,
          userId,
          issueType: 'unmapped_user',
          severity: 'error',
          details: {
            payer: exp.payer,
            amount: exp.amount.toString(),
            description: exp.description,
          },
          resolved: false,
          createdAt: now,
        })
        continue
      }

      // Check if payer was member at expense date
      const expenseDate = new Date(exp.date)
      const membership = await db
        .select()
        .from(groupMember)
        .where(
          and(
            eq(groupMember.groupId, session.groupId),
            eq(groupMember.userId, payerId)
          )
        )

      if (
        membership.length === 0 ||
        (membership[0].joinedAt > expenseDate) ||
        (membership[0].leftAt && membership[0].leftAt < expenseDate)
      ) {
        const issueId = uuidv4()
        await db.insert(importIssue).values({
          id: issueId,
          groupId: session.groupId,
          userId,
          issueType: 'membership_violation',
          severity: 'error',
          details: {
            payer: exp.payer,
            date: exp.date,
            reason: 'User was not a member at expense date',
          },
          resolved: false,
          createdAt: now,
        })
        continue
      }

      // Create expense
      const expenseId = uuidv4()
      await db.insert(expense).values({
        id: expenseId,
        groupId: session.groupId,
        userId: payerId,
        amount: new Decimal(exp.amount).toString(),
        description: exp.description,
        category: exp.category,
        date: expenseDate,
        createdAt: now,
        updatedAt: now,
      })

      // Add payer to participants
      const payerParticipantId = uuidv4()
      await db.insert(expenseParticipant).values({
        id: payerParticipantId,
        expenseId,
        userId: payerId,
        amount: new Decimal(exp.amount).toString(),
        createdAt: now,
      })

      // Add other participants
      for (const participant of exp.participants) {
        const participantId = userIdMap[participant.name]
        if (!participantId) {
          const issueId = uuidv4()
          await db.insert(importIssue).values({
            id: issueId,
            groupId: session.groupId,
            userId,
            issueType: 'unmapped_participant',
            severity: 'warning',
            details: {
              expenseDescription: exp.description,
              participant: participant.name,
            },
            resolved: false,
            createdAt: now,
          })
          continue
        }

        // Check if participant was member at expense date
        const participantMembership = await db
          .select()
          .from(groupMember)
          .where(
            and(
              eq(groupMember.groupId, session.groupId),
              eq(groupMember.userId, participantId)
            )
          )

        if (
          participantMembership.length === 0 ||
          (participantMembership[0].joinedAt > expenseDate) ||
          (participantMembership[0].leftAt && participantMembership[0].leftAt < expenseDate)
        ) {
          const issueId = uuidv4()
          await db.insert(importIssue).values({
            id: issueId,
            groupId: session.groupId,
            userId,
            issueType: 'membership_violation',
            severity: 'warning',
            details: {
              participant: participant.name,
              date: exp.date,
              reason: 'Participant was not a member at expense date',
            },
            resolved: false,
            createdAt: now,
          })
          continue
        }

        const participantRecordId = uuidv4()
        await db.insert(expenseParticipant).values({
          id: participantRecordId,
          expenseId,
          userId: participantId,
          amount: new Decimal(participant.amount).toString(),
          createdAt: now,
        })
      }
    }

    session.status = 'approved'
    importSessions.set(sessionId, session)
    revalidatePath('/')

    return { success: true }
  } catch (error) {
    session.status = 'rejected'
    importSessions.set(sessionId, session)
    throw error
  }
}

export async function rejectImport(sessionId: string) {
  const userId = await getUserId()
  const session = importSessions.get(sessionId)

  if (!session) throw new Error('Import session not found')

  // Verify user owns the group
  const groupData = await db
    .select()
    .from(group)
    .where(eq(group.id, session.groupId))

  if (!groupData[0] || groupData[0].userId !== userId) {
    throw new Error('Unauthorized')
  }

  session.status = 'rejected'
  importSessions.set(sessionId, session)
}
