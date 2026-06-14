'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import {
  expense,
  expenseParticipant,
  groupMember,
  group,
  settlement,
} from '@/lib/db/schema'
import { eq, and, lte, gte } from 'drizzle-orm'
import { headers } from 'next/headers'
import { v4 as uuidv4 } from 'uuid'
import { Decimal } from 'decimal.js'

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

interface UserBalance {
  userId: string
  balance: Decimal
}

interface Settlement {
  from: string
  to: string
  amount: Decimal
}

export async function calculateGroupBalance(groupId: string) {
  const userId = await getUserId()

  // Verify user owns this group
  const groupData = await db
    .select()
    .from(group)
    .where(and(eq(group.id, groupId), eq(group.userId, userId)))

  if (!groupData[0]) throw new Error('Unauthorized')

  // Get all members active during the group's lifespan
  const members = await db
    .select()
    .from(groupMember)
    .where(eq(groupMember.groupId, groupId))

  const memberIds = members.map((m) => m.userId)

  // Get all expenses
  const expenses = await db
    .select()
    .from(expense)
    .where(eq(expense.groupId, groupId))

  // Calculate balances
  const balances: Record<string, Decimal> = {}

  for (const member of members) {
    balances[member.userId] = new Decimal(0)
  }

  for (const exp of expenses) {
    const expenseAmount = new Decimal(exp.amount)

    // Get participants
    const participants = await db
      .select()
      .from(expenseParticipant)
      .where(eq(expenseParticipant.expenseId, exp.id))

    // Who paid
    balances[exp.userId] = (balances[exp.userId] || new Decimal(0)).plus(
      expenseAmount
    )

    // Who owes
    for (const participant of participants) {
      if (participant.userId !== exp.userId) {
        const participantAmount = new Decimal(participant.amount)
        balances[participant.userId] = (
          balances[participant.userId] || new Decimal(0)
        ).minus(participantAmount)
      }
    }
  }

  return balances
}

export async function getGroupBalance(groupId: string) {
  const balances = await calculateGroupBalance(groupId)
  return Object.entries(balances).map(([userId, balance]) => ({
    userId,
    balance: balance.toString(),
  }))
}

export async function calculateSettlements(groupId: string): Promise<Settlement[]> {
  const userId = await getUserId()

  // Verify user owns this group
  const groupData = await db
    .select()
    .from(group)
    .where(and(eq(group.id, groupId), eq(group.userId, userId)))

  if (!groupData[0]) throw new Error('Unauthorized')

  const balances = await calculateGroupBalance(groupId)

  // Greedy algorithm to minimize transactions
  const debtors: UserBalance[] = []
  const creditors: UserBalance[] = []

  for (const [userId, balance] of Object.entries(balances)) {
    if (balance.isNegative()) {
      debtors.push({ userId, balance: balance.abs() })
    } else if (balance.isPositive()) {
      creditors.push({ userId, balance })
    }
  }

  // Sort by amount
  debtors.sort((a, b) => b.balance.cmp(a.balance))
  creditors.sort((a, b) => b.balance.cmp(a.balance))

  const settlements: Settlement[] = []

  for (const debtor of debtors) {
    let remaining = new Decimal(debtor.balance)

    for (const creditor of creditors) {
      if (remaining.isZero()) break

      const transferAmount = Decimal.min(remaining, creditor.balance)

      settlements.push({
        from: debtor.userId,
        to: creditor.userId,
        amount: transferAmount,
      })

      remaining = remaining.minus(transferAmount)
      creditor.balance = creditor.balance.minus(transferAmount)
    }
  }

  return settlements
}

export async function createSettlements(groupId: string) {
  const userId = await getUserId()

  // Verify user owns this group
  const groupData = await db
    .select()
    .from(group)
    .where(and(eq(group.id, groupId), eq(group.userId, userId)))

  if (!groupData[0]) throw new Error('Unauthorized')

  const settlements = await calculateSettlements(groupId)
  const now = new Date()

  for (const sett of settlements) {
    const settlementId = uuidv4()
    await db.insert(settlement).values({
      id: settlementId,
      groupId,
      fromUserId: sett.from,
      toUserId: sett.to,
      amount: sett.amount.toString(),
      paid: false,
      createdAt: now,
      updatedAt: now,
    })
  }

  return settlements
}

export async function getGroupSettlements(groupId: string) {
  const userId = await getUserId()

  // Verify user owns this group
  const groupData = await db
    .select()
    .from(group)
    .where(and(eq(group.id, groupId), eq(group.userId, userId)))

  if (!groupData[0]) throw new Error('Unauthorized')

  return db
    .select()
    .from(settlement)
    .where(eq(settlement.groupId, groupId))
}

export async function markSettlementPaid(settlementId: string) {
  const userId = await getUserId()

  const settlements = await db
    .select()
    .from(settlement)
    .where(eq(settlement.id, settlementId))

  if (!settlements[0]) throw new Error('Settlement not found')

  // Verify user owns the group
  const groupData = await db
    .select()
    .from(group)
    .where(and(
      eq(group.id, settlements[0].groupId),
      eq(group.userId, userId)
    ))

  if (!groupData[0]) throw new Error('Unauthorized')

  await db
    .update(settlement)
    .set({ paid: true, updatedAt: new Date() })
    .where(eq(settlement.id, settlementId))
}
