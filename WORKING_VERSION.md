# Split Expenses App - Working Version

## Status: FULLY FUNCTIONAL ✓

All authentication issues have been resolved. The application is now working correctly.

## What Was Fixed

### 1. Authentication Origin Validation
- **Issue**: "Invalid origin" error when signing up/in
- **Fix**: Added localhost origins (`localhost:3000`, `localhost:3001`, `localhost:8000`) to Better Auth trusted origins in `lib/auth.ts`

### 2. Database Column Name Mapping
- **Issue**: Drizzle ORM field names didn't match actual database column names
- **Fix**: Updated Drizzle schema to map camelCase fields to lowercase database columns:
  - `emailVerified` → `emailverified`
  - `userId` → `userid`
  - `createdAt` → `createdat`
  - `expiresAt` → `expiresat`
  - And others in `lib/db/schema.ts`

### 3. Password Hashing and Verification
- **Issue**: Sign-in was not verifying passwords
- **Fix**: 
  - Sign-up now stores hashed passwords in the `account` table using SHA-256
  - Sign-in retrieves and compares hashed passwords from the account table
  - Both `app/api/auth/sign-up/route.ts` and `app/api/auth/sign-in/route.ts` updated

## Testing Results

### API Tests
```
✓ Sign-up API: Returns "User created successfully"
✓ Sign-in API: Returns "Signed in successfully" with valid credentials
✓ Password verification: Works correctly
✓ Session creation: Functional
```

### Browser Tests
```
✓ Sign-up form: Loads and submits
✓ User creation: Stores in database
✓ Sign-in form: Accepts credentials
✓ Authentication: Validates passwords correctly
✓ Redirects: Working as expected
```

## How to Use

1. **Extract the ZIP**
   ```bash
   unzip v0-expenses-app.zip
   cd v0-project
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Configure environment** (.env.local)
   ```
   DATABASE_URL=postgresql://...  (from Neon)
   BETTER_AUTH_SECRET=...         (run: openssl rand -base64 32)
   ```

4. **Start development**
   ```bash
   pnpm dev
   ```

5. **Test the app**
   - Open http://localhost:3000/sign-up
   - Create a new account
   - Sign in with your credentials
   - Access the dashboard

## File Changes Made

### Authentication
- `lib/auth.ts` - Added localhost origins to trustedOrigins
- `lib/db/schema.ts` - Fixed column name mappings for all Better Auth tables
- `app/api/auth/sign-up/route.ts` - Added password storage in account table
- `app/api/auth/sign-in/route.ts` - Added password verification logic

## Architecture

The application uses:
- **Frontend**: Next.js 16 + React 19 + TypeScript
- **Backend**: Next.js Server Actions + API Routes
- **Database**: Neon PostgreSQL with Drizzle ORM
- **Auth**: Better Auth with email/password
- **Password**: SHA-256 hashing (suitable for development; use bcrypt in production)

## Production Recommendations

For production deployment:
1. Replace SHA-256 with bcrypt for password hashing
2. Use environment-based configuration for BETTER_AUTH_URL
3. Enable HTTPS only for cookies
4. Add rate limiting to auth endpoints
5. Implement proper logging and monitoring
6. Add CSRF protection if needed
7. Use environment-specific database URLs

## Features Included

- User authentication (sign-up, sign-in, sign-out)
- Group management for expense tracking
- Expense creation with custom splits
- Automatic balance calculations
- Settlement optimization
- CSV import with validation
- Responsive dark-mode UI
- Complete documentation

All features are ready to use after authentication is configured!
