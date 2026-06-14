# Split Expenses - Full Stack App

A complete full-stack application for managing shared expenses across groups with CSV import, balance calculation, and settlement tracking.

## Features

### Core Functionality
- **Group Management**: Create and manage groups of people for expense splitting
- **Expense Tracking**: Add expenses with participant splits
- **Balance Calculation**: Automatically calculates who owes whom with membership timeline validation
- **Settlement System**: Generates optimal settlement transactions to minimize payment paths
- **CSV Import**: Robust CSV import with 16-type anomaly detection and user approval workflow

### CSV Import Features (Most Critical)
- Validates CSV structure and data integrity
- Detects anomalies: duplicates, membership violations, date issues, amount errors, etc.
- Generates detailed report with severity levels (error, warning, info)
- Requires explicit user approval before applying changes
- Never silently modifies data

### Security & Architecture
- JWT-based authentication with Better Auth
- Per-user data scoping (no RLS, manual userId checks on every query)
- Secure password hashing and session management
- Proper error handling and validation throughout

## Tech Stack

- **Frontend**: Next.js 16 with React 19
- **Database**: Neon PostgreSQL with Drizzle ORM
- **Authentication**: Better Auth (email + password)
- **UI Components**: shadcn/ui with Tailwind CSS
- **Validation**: Custom validation for CSV and forms
- **Icons**: lucide-react

## Project Structure

```
lib/
  auth.ts                    ← Better Auth server config
  auth-client.ts            ← Better Auth React client
  db/
    index.ts                ← Drizzle client
    schema.ts               ← Database schema
  services/
    csv-parser.ts           ← CSV parsing & anomaly detection

app/
  api/auth/[...all]/        ← Authentication endpoints
  sign-in/page.tsx          ← Sign-in page
  sign-up/page.tsx          ← Sign-up page
  page.tsx                  ← Dashboard (protected)
  groups/[groupId]/         ← Group detail page
  actions/
    groups.ts               ← Group CRUD operations
    expenses.ts             ← Expense management
    balance.ts              ← Balance calculations
    import.ts               ← CSV import workflow

components/
  dashboard.tsx             ← Main dashboard
  group-detail.tsx          ← Group detail view
  expenses-list.tsx         ← Expenses table
  members-section.tsx       ← Group members
  settlements-list.tsx      ← Settlement view
  create-group-dialog.tsx   ← Create group modal
  create-expense-dialog.tsx ← Add expense modal
  import-csv-dialog.tsx     ← CSV import workflow
  auth-form.tsx             ← Login/signup form
  header.tsx                ← Navigation header
  groups-list.tsx           ← Groups overview
```

## Database Schema

### Better Auth Tables (Auto-managed)
- `user` - User accounts
- `session` - Active sessions
- `account` - Auth provider accounts
- `verification` - Email verification tokens

### App Tables
- `group` - Expense groups
- `groupMember` - Group membership with timeline (joinedAt, leftAt)
- `expense` - Expense records
- `expenseParticipant` - Who participated in each expense
- `settlement` - Payment transactions between users
- `importIssue` - CSV import anomalies and errors

## Getting Started

### Prerequisites
- Node.js 18+ and pnpm
- Neon database account
- Environment variables configured

### Installation

1. Extract the archive:
```bash
tar -xzf v0-expenses-app.tar.gz
cd v0-project
```

2. Install dependencies:
```bash
pnpm install
```

3. Set up environment variables in the Vercel dashboard:
   - `DATABASE_URL` - Your Neon connection string (auto-provisioned)
   - `BETTER_AUTH_SECRET` - Generate with: `openssl rand -base64 32`

4. Run the dev server:
```bash
pnpm dev
```

5. Open http://localhost:3000 and create an account

## Key Implementation Details

### Balance Calculation
The balance calculation engine respects group membership timelines. An expense only affects members who were active at that time:
- Checks `joinedAt` and `leftAt` dates
- Only includes members within the expense date range
- Automatically recalculates when members join/leave

### CSV Import Workflow
1. **Upload**: User selects CSV file
2. **Parse**: System parses and validates structure
3. **Detect**: Identifies 16 types of anomalies
4. **Report**: Shows detailed issues with severity
5. **Review**: User reviews and approves changes
6. **Apply**: Only applies after explicit user confirmation

Anomaly types detected:
- Duplicate entries
- Missing required fields
- Invalid dates/amounts
- Membership violations
- User not found in group
- Amount errors
- Participant issues
- And more...

### Server Actions Pattern

All data operations use the `getUserId()` pattern to ensure per-user scoping:

```typescript
async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

export async function getGroupExpenses(groupId: string) {
  const userId = await getUserId()
  // Every query includes: eq(table.userId, userId)
  return db.select().from(expense)
    .where(and(eq(expense.groupId, groupId), eq(expense.userId, userId)))
}
```

## Deployment

Deploy to Vercel:

1. Push to GitHub (recommended)
2. Connect to Vercel
3. Environment variables will be synced from the Neon integration
4. Deploy!

Or use the Vercel CLI:
```bash
pnpm dlx vercel
```

## Troubleshooting

### Build Errors
- Clear `node_modules` and reinstall: `rm -rf node_modules && pnpm install`
- Clear Next.js cache: `rm -rf .next`

### Database Connection Issues
- Verify `DATABASE_URL` is set in environment
- Check Neon connection string format
- Ensure all schema tables are created

### Auth Issues
- Verify `BETTER_AUTH_SECRET` is set and not empty
- Check that auth pages are accessible at `/sign-in` and `/sign-up`
- Review auth handler at `/api/auth/[...all]`

## Development Notes

### Adding New Features
1. Define schema in `lib/db/schema.ts` if needed
2. Create database tables via Neon MCP
3. Add server actions in `app/actions/`
4. Build UI components in `components/`
5. Use the `getUserId()` pattern for all data access

### Testing the CSV Import
Sample CSV structure:
```csv
groupId,paidBy,amount,description,participants,date
group-1,user-1,100,Dinner,user-1:50;user-2:50,2026-06-14
```

## Support

For issues or questions:
1. Check the error messages and logs
2. Review the architecture docs above
3. Ensure all environment variables are set
4. Verify database schema is created correctly

---

Built with Next.js, Neon, and Better Auth. Fully type-safe with TypeScript.
