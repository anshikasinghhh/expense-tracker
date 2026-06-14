import {
  text,
  timestamp,
  boolean,
  decimal,
  integer,
  jsonb,
  pgTable,
} from 'drizzle-orm/pg-core'

// Better Auth tables
export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name'),
  email: text('email').notNull().unique(),
  emailVerified: timestamp('emailverified').defaultNow(),
  image: text('image'),
  createdAt: timestamp('createdat').defaultNow(),
  updatedAt: timestamp('updatedat').defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  userId: text('userid').notNull(),
  expiresAt: timestamp('expiresat').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdat').defaultNow(),
  updatedAt: timestamp('updatedat').defaultNow(),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  userId: text('userid').notNull(),
  accountId: text('accountid').notNull(),
  providerId: text('providerid').notNull(),
  accessToken: text('accesstoken'),
  refreshToken: text('refreshtoken'),
  idToken: text('idtoken'),
  accessTokenExpiresAt: timestamp('accesstokenexpiresat'),
  refreshTokenExpiresAt: timestamp('refreshtokenexpiresat'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdat').defaultNow(),
  updatedAt: timestamp('updatedat').defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresat').notNull(),
  createdAt: timestamp('createdat').defaultNow(),
  updatedAt: timestamp('updatedat').defaultNow(),
})

// App tables
export const group = pgTable('group', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  name: text('name').notNull(),
  description: text('description'),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

export const groupMember = pgTable('groupMember', {
  id: text('id').primaryKey(),
  groupId: text('groupId').notNull(),
  userId: text('userId').notNull(),
  joinedAt: timestamp('joinedAt').notNull(),
  leftAt: timestamp('leftAt'),
  createdAt: timestamp('createdAt').defaultNow(),
})

export const expense = pgTable('expense', {
  id: text('id').primaryKey(),
  groupId: text('groupId').notNull(),
  userId: text('userId').notNull(),
  amount: decimal('amount', { precision: 12, scale: 2 }).notNull(),
  description: text('description').notNull(),
  category: text('category'),
  date: timestamp('date').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

export const expenseParticipant = pgTable('expenseParticipant', {
  id: text('id').primaryKey(),
  expenseId: text('expenseId').notNull(),
  userId: text('userId').notNull(),
  amount: decimal('amount', { precision: 12, scale: 2 }).notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
})

export const settlement = pgTable('settlement', {
  id: text('id').primaryKey(),
  groupId: text('groupId').notNull(),
  fromUserId: text('fromUserId').notNull(),
  toUserId: text('toUserId').notNull(),
  amount: decimal('amount', { precision: 12, scale: 2 }).notNull(),
  paid: boolean('paid').default(false),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

export const importIssue = pgTable('importIssue', {
  id: text('id').primaryKey(),
  groupId: text('groupId').notNull(),
  userId: text('userId').notNull(),
  issueType: text('issueType').notNull(),
  severity: text('severity').notNull(),
  rowNumber: integer('rowNumber'),
  details: jsonb('details').notNull(),
  resolved: boolean('resolved').default(false),
  createdAt: timestamp('createdAt').defaultNow(),
})
