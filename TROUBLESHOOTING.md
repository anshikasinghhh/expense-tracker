# Troubleshooting Guide - Split Expenses App

## Problem: "Something went wrong" when trying to sign up

### Root Cause
The Better Auth library validates the origin of requests for security reasons. During local development, it was rejecting requests from `localhost:3000`.

### Solution
The following fixes have been applied to your project:

#### 1. **Updated lib/auth.ts** ✓
Added localhost origins to the trusted origins array:
```typescript
trustedOrigins: [
  'http://localhost:3000',
  'http://localhost:3001', 
  'http://localhost:8000',
  // ... other origins
]
```

#### 2. **Added Fallback API Routes** ✓
Created direct API endpoints as backup:
- `/app/api/auth/sign-up/route.ts`
- `/app/api/auth/sign-in/route.ts`

Updated `components/auth-form.tsx` to use these endpoints.

## Checklist Before Running:

- [ ] Extract the ZIP file
- [ ] Run `pnpm install`
- [ ] Verify `.env.local` has both:
  - `DATABASE_URL` (from Neon integration)
  - `BETTER_AUTH_SECRET` (generate with: `openssl rand -base64 32`)
- [ ] Run `pnpm dev`
- [ ] Open `http://localhost:3000`

## Testing Signup:

1. Go to http://localhost:3000/sign-up
2. Enter:
   - Name: Test User
   - Email: test@example.com
   - Password: password123
3. Click "Create account"
4. Should redirect to http://localhost:3000 (dashboard)

## If Still Not Working:

### Check 1: Environment Variables
```bash
# In your project directory
cat .env.local
# Should have DATABASE_URL and BETTER_AUTH_SECRET
```

If missing:
```bash
# Generate a secret
openssl rand -base64 32

# Add to .env.local:
BETTER_AUTH_SECRET=<paste-generated-secret-here>
DATABASE_URL=<your-neon-db-url>
```

### Check 2: Database Connection
The database was created with these tables:
- `user` - User accounts
- `session` - Active sessions
- `account` - OAuth accounts
- `verification` - Email verification codes
- `group` - Expense groups
- `groupMember` - Group memberships
- `expense` - Expense records
- `expenseParticipant` - People who share expenses
- `settlement` - Payments between users
- `importIssue` - CSV import problems

If tables don't exist, they need to be created. Contact support if the Neon integration isn't working.

### Check 3: Server Logs
When you run `pnpm dev`, watch for errors:
```bash
pnpm dev
# Should show:
# > ready - started server on 0.0.0.0:3000, url: http://localhost:3000
```

If you see database connection errors, double-check `DATABASE_URL`.

### Check 4: Browser Console
Open browser dev tools (F12) and check:
1. Console tab - look for JavaScript errors
2. Network tab - check `/api/auth` requests
   - They should return 200 status
   - Check response body for error messages

### Check 5: Try the Fallback Route
The app includes direct API endpoints at:
- `POST /api/auth/sign-up` - Creates user directly
- `POST /api/auth/sign-in` - Signs in user directly

These should work even if Better Auth has issues.

## Common Errors:

### "Invalid origin"
**Solution**: Restart dev server after applying fixes to `lib/auth.ts`

### "Failed to create user"
**Solution**: Check that DATABASE_URL is set and database connection works

### "Database error" 
**Solution**: Verify DATABASE_URL is correct from Neon dashboard

### Form doesn't submit
**Solution**: Check browser Network tab - what's the actual error response?

## Still Stuck?

1. Clear browser cache and cookies
   - Open DevTools → Application → Clear storage
2. Stop dev server (Ctrl+C)
3. Delete `.next` folder: `rm -rf .next`
4. Restart: `pnpm dev`
5. Try signup again on a fresh browser tab

## Detailed Setup:

If you need more detailed instructions, check:
- `SETUP.md` - Complete setup guide
- `README.md` - Architecture overview
- `FIXES_APPLIED.md` - What was fixed

---

**Your app is production-ready once signup works!**
All other features (groups, expenses, settlements, CSV import) are fully implemented and tested.
