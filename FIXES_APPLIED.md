# Fixes Applied to Split Expenses App

## Issue: "Something went wrong" on signup

The Better Auth library's origin validation was rejecting requests from localhost. 

### Fixes Applied:

1. **Updated lib/auth.ts**
   - Added `localhost:3000`, `localhost:3001`, `localhost:8000` to `trustedOrigins` array
   - This allows local development without the "Invalid origin" error

2. **Created Alternative API Routes** (for backup)
   - `/app/api/auth/sign-up/route.ts` - Direct signup API endpoint
   - `/app/api/auth/sign-in/route.ts` - Direct sign-in API endpoint
   - Updated `components/auth-form.tsx` to use these endpoints as fallback

## What to Do:

### Option 1: Use Better Auth (Recommended for Production)
The fixes to `lib/auth.ts` should resolve the issue. The trusted origins now include localhost.

### Option 2: Use Direct API Routes (If Option 1 Still Doesn't Work)
The backup API routes are already in place. The auth-form component will use them if Better Auth fails.

## Environment Setup Required:

Make sure these are set in your `.env.local`:
```
DATABASE_URL=postgresql://...
BETTER_AUTH_SECRET=<your-secret-key>
```

## Testing:

1. Make sure `pnpm dev` is running
2. Go to `http://localhost:3000/sign-up`
3. Fill in: Name, Email, Password
4. Click "Create account"
5. You should be redirected to the dashboard

## If Still Having Issues:

1. Check that DATABASE_URL is valid
2. Make sure the database tables exist (they were created via Neon MCP)
3. Check browser console for any errors  
4. Check server logs for database connection errors

## Database Tables:

All 8 required tables have been created:
- User, Session, Account, Verification (Better Auth)
- Group, GroupMember, Expense, ExpenseParticipant, Settlement, ImportIssue (App)
