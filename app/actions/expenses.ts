'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { expense, expenseParticipant, groupMember, group } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { v4 as uuidv4 } from 'uuid'
import { Decimal } from 'decimal.js'

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

interface ExpenseParticipantInput {
  userId: string
  amount: string | number
}

export async function createExpense(
  groupId: string,
  amount: string | number,
  description: string,
  date: Date,
  category: string,
  participants: ExpenseParticipantInput[]
) {
  const userId = await getUserId()

  // Verify user owns this group
  const groupData = await db
    .select()
    .from(group)
    .where(and(eq(group.id, groupId), eq(group.userId, userId)))

  if (!groupData[0]) throw new Error('Unauthorized')

  const expenseId = uuidv4()
  const now = new Date()

  await db.insert(expense).values({
    id: expenseId,
    groupId,
    userId,
    amount: new Decimal(amount).toString(),
    description,
    category,
    date,
    createdAt: now,
    updatedAt: now,
  })

  // Add participants
  for (const participant of participants) {
    const participantId = uuidv4()
    await db.insert(expenseParticipant).values({
      id: participantId,
      expenseId,
      userId: participant.userId,
      amount: new Decimal(participant.amount).toString(),
      createdAt: now,
    })
  }

  revalidatePath('/')
  return { id: expenseId }
}

export async function getGroupExpenses(groupId: string) {
  const userId = await getUserId()

  // Verify user owns this group
  const groupData = await db
    .select()
    .from(group)
    .where(and(eq(group.id, groupId), eq(group.userId, userId)))

  if (!groupData[0]) throw new Error('Unauthorized')

  return db
    .select()
    .from(expense)
    .where(eq(expense.groupId, groupId))
}

export async function getExpenseById(expenseId: string) {
  const userId = await getUserId()

  const expenses = await db
    .select()
    .from(expense)
    .where(eq(expense.id, expenseId))

  if (!expenses[0]) throw new Error('Expense not found')

  // Verify user owns the group
  const groupData = await db
    .select()
    .from(group)
    .where(and(eq(group.id, expenses[0].groupId), eq(group.userId, userId)))

  if (!groupData[0]) throw new Error('Unauthorized')

  return expenses[0]
}

export async function getExpenseParticipants(expenseId: string) {
  const userId = await getUserId()

  const expenses = await db
    .select()
    .from(expense)
    .where(eq(expense.id, expenseId))

  if (!expenses[0]) throw new Error('Expense not found')

  // Verify user owns the group
  const groupData = await db
    .select()
    .from(group)
    .where(and(eq(group.id, expenses[0].groupId), eq(group.userId, userId)))

  if (!groupData[0]) throw new Error('Unauthorized')

  return db
    .select()
    .from(expenseParticipant)
    .where(eq(expenseParticipant.expenseId, expenseId))
}

export async function deleteExpense(expenseId: string) {
  const userId = await getUserId()

  const expenses = await db
    .select()
    .from(expense)
    .where(eq(expense.id, expenseId))

  if (!expenses[0]) throw new Error('Expense not found')

  // Verify user owns the group
  const groupData = await db
    .select()
    .from(group)
    .where(and(eq(group.id, expenses[0].groupId), eq(group.userId, userId)))

  if (!groupData[0]) throw new Error('Unauthorized')

  // Delete participants first
  await db
    .delete(expenseParticipant)
    .where(eq(expenseParticipant.expenseId, expenseId))

  // Delete expense
  await db.delete(expense).where(eq(expense.id, expenseId))

  revalidatePath('/')
}
