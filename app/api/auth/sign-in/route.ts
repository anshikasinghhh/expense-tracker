import { db } from '@/lib/db'
import { user, session, account } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import crypto from 'crypto'

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json()

    if (!email || !password) {
      return Response.json(
        { message: 'Email and password are required' },
        { status: 400 }
      )
    }

    // Find user by email
    const users = await db
      .select()
      .from(user)
      .where(eq(user.email, email))

    if (users.length === 0) {
      return Response.json(
        { message: 'Invalid email or password' },
        { status: 401 }
      )
    }

    const foundUser = users[0]

    // Hash the provided password
    const hashedPassword = crypto
      .createHash('sha256')
      .update(password)
      .digest('hex')

    // Get the account with the password
    const accounts = await db
      .select()
      .from(account)
      .where(eq(account.userId, foundUser.id))

    if (accounts.length === 0 || accounts[0].password !== hashedPassword) {
      return Response.json(
        { message: 'Invalid email or password' },
        { status: 401 }
      )
    }

    // Create session
    const sessionToken = crypto.randomBytes(32).toString('hex')
    const sessionId = crypto.randomUUID()
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

    await db.insert(session).values({
      id: sessionId,
      userId: foundUser.id,
      token: sessionToken,
      expiresAt,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    // Set session cookie
    const response = Response.json({ message: 'Signed in successfully' })
    response.headers.set(
      'Set-Cookie',
      `auth.session=${sessionToken}; Path=/; HttpOnly; SameSite=None; Secure; Max-Age=${7 * 24 * 60 * 60}`
    )

    return response
  } catch (error) {
    console.error('[v0] Sign-in error:', error)
    return Response.json(
      { message: 'Failed to sign in' },
      { status: 500 }
    )
  }
}
