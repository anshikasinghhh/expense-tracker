import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import GroupDetailClient from '@/components/group-detail'

export const metadata = {
  title: 'Group - Split Expenses',
  description: 'View and manage group expenses',
}

interface GroupPageProps {
  params: Promise<{ groupId: string }>
}

export default async function GroupPage({ params }: GroupPageProps) {
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session?.user) {
    redirect('/sign-in')
  }

  const { groupId } = await params

  return (
    <div className="min-h-screen bg-background">
      <GroupDetailClient groupId={groupId} />
    </div>
  )
}
