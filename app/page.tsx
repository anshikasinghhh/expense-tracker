import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import DashboardClient from '@/components/dashboard'

export const metadata = {
  title: 'Dashboard - Split Expenses',
  description: 'Manage your shared expenses',
}

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session?.user) {
    redirect('/sign-in')
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardClient />
    </div>
  )
}
