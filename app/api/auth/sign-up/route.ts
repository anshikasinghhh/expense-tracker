import { db } from '@/lib/db'
import { user, session, account } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import crypto from 'crypto'

export async function POST(req: Request) {
  try {
    const { email, password, name } = await req.json()

    if (!email || !password || !name) {
      return Response.json(
        { message: 'Email, password, and name are required' },
        { status: 400 }
      )
    }

    // Check if user already exists
    const existingUser = await db
      .select()
      .from(user)
      .where(eq(user.email, email))

    if (existingUser.length > 0) {
      return Response.json(
        { message: 'User already exists' },
        { status: 400 }
      )
    }

    // Hash password (in production, use bcrypt)
    const hashedPassword = crypto
      .createHash('sha256')
      .update(password)
      .digest('hex')

    // Create user
    const userId = crypto.randomUUID()
    await db.insert(user).values({
      id: userId,
      email,
      name,
      emailVerified: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    // Store password in account table
    const accountId = crypto.randomUUID()
    await db.insert(account).values({
      id: accountId,
      userId,
      accountId: 'email',
      providerId: 'email',
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    // Create session
    const sessionToken = crypto.randomBytes(32).toString('hex')
    const sessionId = crypto.randomUUID()
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

    await db.insert(session).values({
      id: sessionId,
      userId,
      token: sessionToken,
      expiresAt,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    // Set session cookie
    const response = Response.json({ message: 'User created successfully' })
    response.headers.set(
      'Set-Cookie',
      `auth.session=${sessionToken}; Path=/; HttpOnly; SameSite=None; Secure; Max-Age=${7 * 24 * 60 * 60}`
    )

    return response
  } catch (error) {
    console.error('[v0] Signup error:', error)
    return Response.json(
      { message: 'Failed to create user' },
      { status: 500 }
    )
  }
}
