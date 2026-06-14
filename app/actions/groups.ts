'use server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { group, groupMember } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { v4 as uuidv4 } from 'uuid'

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

export async function createGroup(name: string, description?: string) {
  const userId = await getUserId()

  const groupId = uuidv4()
  const now = new Date()

  await db.insert(group).values({
    id: groupId,
    userId,
    name,
    description,
    createdAt: now,
    updatedAt: now,
  })

  const memberId = uuidv4()
  await db.insert(groupMember).values({
    id: memberId,
    groupId,
    userId,
    joinedAt: now,
    createdAt: now,
  })

  revalidatePath('/')
  return { id: groupId, name, description }
}

export async function getGroups() {
  const userId = await getUserId()

  return db
    .select()
    .from(group)
    .where(eq(group.userId, userId))
}

export async function getGroupById(groupId: string) {
  const userId = await getUserId()

  const groups = await db
    .select()
    .from(group)
    .where(and(eq(group.id, groupId), eq(group.userId, userId)))

  return groups[0] || null
}

export async function updateGroup(groupId: string, name: string, description?: string) {
  const userId = await getUserId()

  await db
    .update(group)
    .set({ name, description, updatedAt: new Date() })
    .where(and(eq(group.id, groupId), eq(group.userId, userId)))

  revalidatePath('/')
}

export async function deleteGroup(groupId: string) {
  const userId = await getUserId()

  await db
    .delete(group)
    .where(and(eq(group.id, groupId), eq(group.userId, userId)))

  revalidatePath('/')
}

export async function getGroupMembers(groupId: string) {
  const userId = await getUserId()

  // Verify user owns this group
  const groupData = await db
    .select()
    .from(group)
    .where(and(eq(group.id, groupId), eq(group.userId, userId)))

  if (!groupData[0]) throw new Error('Unauthorized')

  return db
    .select()
    .from(groupMember)
    .where(eq(groupMember.groupId, groupId))
}

export async function addGroupMember(groupId: string, userId: string) {
  const currentUserId = await getUserId()

  // Verify user owns this group
  const groupData = await db
    .select()
    .from(group)
    .where(and(eq(group.id, groupId), eq(group.userId, currentUserId)))

  if (!groupData[0]) throw new Error('Unauthorized')

  const memberId = uuidv4()
  const now = new Date()

  await db.insert(groupMember).values({
    id: memberId,
    groupId,
    userId,
    joinedAt: now,
    createdAt: now,
  })

  revalidatePath('/')
}

export async function removeGroupMember(groupId: string, userId: string) {
  const currentUserId = await getUserId()

  // Verify user owns this group
  const groupData = await db
    .select()
    .from(group)
    .where(and(eq(group.id, groupId), eq(group.userId, currentUserId)))

  if (!groupData[0]) throw new Error('Unauthorized')

  await db
    .update(groupMember)
    .set({ leftAt: new Date() })
    .where(and(eq(groupMember.groupId, groupId), eq(groupMember.userId, userId)))

  revalidatePath('/')
}
