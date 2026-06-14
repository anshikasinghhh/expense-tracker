# Setup Instructions

## Quick Start (3 steps)

### 1. Extract and Install
```bash
tar -xzf v0-expenses-app.tar.gz
cd v0-project
pnpm install
```

### 2. Configure Environment Variables
Create a `.env.local` file in the project root or use the Vercel dashboard:

```
DATABASE_URL=your-neon-connection-string
BETTER_AUTH_SECRET=your-random-secret-key
```

Generate BETTER_AUTH_SECRET:
```bash
openssl rand -base64 32
```

### 3. Run the App
```bash
pnpm dev
```

Visit http://localhost:3000

---

## Detailed Setup

### Database Setup (Neon)

If you don't have a Neon database yet:

1. Create a Neon account at https://neon.tech
2. Create a new project
3. Copy your connection string from the dashboard
4. Add it to `DATABASE_URL` in your environment

The database schema is already created in your Neon project. If you need to recreate it:

```sql
-- Already created, but here's the schema for reference

-- Better Auth tables (required)
CREATE TABLE "user" (
  id TEXT PRIMARY KEY,
  name TEXT,
  email TEXT UNIQUE NOT NULL,
  emailVerified TIMESTAMP,
  image TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "session" (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL REFERENCES "user"(id),
  expiresAt TIMESTAMP NOT NULL,
  token TEXT UNIQUE NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "account" (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL REFERENCES "user"(id),
  accountId TEXT NOT NULL,
  providerId TEXT NOT NULL,
  accessToken TEXT,
  refreshToken TEXT,
  idToken TEXT,
  accessTokenExpiresAt TIMESTAMP,
  refreshTokenExpiresAt TIMESTAMP,
  scope TEXT,
  password TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "verification" (
  id TEXT PRIMARY KEY,
  identifier TEXT NOT NULL,
  value TEXT NOT NULL,
  expiresAt TIMESTAMP NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- App tables
CREATE TABLE "group" (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "groupMember" (
  id TEXT PRIMARY KEY,
  groupId TEXT NOT NULL,
  userId TEXT NOT NULL,
  joinedAt TIMESTAMP NOT NULL,
  leftAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "expense" (
  id TEXT PRIMARY KEY,
  groupId TEXT NOT NULL,
  userId TEXT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  description TEXT NOT NULL,
  category TEXT,
  date TIMESTAMP NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "expenseParticipant" (
  id TEXT PRIMARY KEY,
  expenseId TEXT NOT NULL,
  userId TEXT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "settlement" (
  id TEXT PRIMARY KEY,
  groupId TEXT NOT NULL,
  fromUserId TEXT NOT NULL,
  toUserId TEXT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  paid BOOLEAN DEFAULT FALSE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "importIssue" (
  id TEXT PRIMARY KEY,
  groupId TEXT NOT NULL,
  userId TEXT NOT NULL,
  issueType TEXT NOT NULL,
  severity TEXT NOT NULL,
  rowNumber INTEGER,
  details JSONB NOT NULL,
  resolved BOOLEAN DEFAULT FALSE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Authentication Setup (Better Auth)

Better Auth is pre-configured. You just need:

1. `BETTER_AUTH_SECRET` in your environment
2. The auth tables in your database (already created)
3. The API route at `/api/auth/[...all]` (already set up)

The auth system supports:
- Email + password registration
- Email + password login
- Session management
- Secure password hashing

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | Neon PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Yes | Random string ≥32 chars for session signing |
| `BETTER_AUTH_URL` | No | Custom domain (auto-detected in preview) |

---

## Running in Different Environments

### Local Development
```bash
pnpm dev
```
- Runs on http://localhost:3000
- Hot reload enabled
- Full debugging available

### Production Build
```bash
pnpm build
pnpm start
```
- Optimized production bundle
- Static page generation
- Type checking enabled

### Deployment to Vercel

1. Push your code to GitHub:
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin your-repo
git push -u origin main
```

2. Connect to Vercel:
   - Go to vercel.com
   - Import your GitHub repository
   - Add environment variables
   - Deploy!

Or use the CLI:
```bash
pnpm dlx vercel
```

---

## Using the App

### First Time Users

1. Sign up with email and password
2. Create your first group (e.g., "Roommates", "Trip to Paris")
3. Add group members
4. Start adding expenses
5. View balances and settlements

### Adding Expenses

1. Go to a group
2. Click "Add Expense"
3. Enter amount and description
4. Select who participated
5. Enter each person's share

### Importing from CSV

1. Click "Import CSV" on group detail page
2. Select your CSV file
3. Review detected issues
4. Approve the import
5. Expenses are created

### CSV Format

```csv
groupId,paidBy,amount,description,participants,date
group-123,user-456,100.00,Dinner,user-456:50;user-789:50,2026-06-14
group-123,user-789,50.00,Gas,user-456:25;user-789:25,2026-06-14
```

Required columns:
- `groupId` - Group ID
- `paidBy` - User ID who paid
- `amount` - Amount paid (decimal)
- `description` - Expense description
- `participants` - Format: `user-1:amount;user-2:amount`
- `date` - ISO date format (YYYY-MM-DD)

---

## Troubleshooting

### "Can't connect to database"
- Check `DATABASE_URL` is set correctly
- Verify Neon connection string format
- Ensure database is running

### "Unauthorized" errors
- Check `BETTER_AUTH_SECRET` is set
- Clear browser cookies
- Log out and log back in

### CSV import issues
- Check CSV format matches specification
- Verify all required columns present
- Check user IDs exist
- Review error report for specific issues

### Build errors
- Delete `node_modules` and reinstall: `rm -rf node_modules && pnpm install`
- Clear Next.js cache: `rm -rf .next`
- Check Node version (18+)

---

## Development Tips

### Useful Commands

```bash
# Format code
pnpm lint

# Type check
pnpm type-check

# Build production
pnpm build

# Start production server
pnpm start

# Run database operations (if needed)
# Already configured, no migrations needed
```

### Database Queries

Drizzle ORM is configured and ready to use. Example:

```typescript
import { db } from '@/lib/db'
import { expense } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

const myExpenses = await db.select()
  .from(expense)
  .where(eq(expense.userId, 'my-user-id'))
```

### Adding New Features

1. Add schema to `lib/db/schema.ts`
2. Create server action in `app/actions/`
3. Use `getUserId()` pattern for security
4. Build UI components
5. Test thoroughly

---

## Getting Help

1. Check `README.md` for architecture overview
2. Review server action examples in `app/actions/`
3. Check component implementations in `components/`
4. Review schema in `lib/db/schema.ts`
5. Check error messages in browser console and server logs

---

## Next Steps

- ✅ Install and run the app
- 📝 Create your first group
- 💰 Add some test expenses
- 📊 Try the CSV import feature
- 🚀 Deploy to production

Enjoy your expense tracking app!
