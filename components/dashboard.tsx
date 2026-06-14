'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import Header from '@/components/header'
import GroupsList from '@/components/groups-list'
import CreateGroupDialog from '@/components/create-group-dialog'
import { getGroups } from '@/app/actions/groups'

export default function DashboardClient() {
  const router = useRouter()
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const { data: groups, isLoading, mutate } = useSWR('groups', () => getGroups())

  const handleGroupCreated = () => {
    setShowCreateDialog(false)
    mutate()
  }

  const handleGroupClicked = (groupId: string) => {
    router.push(`/groups/${groupId}`)
  }

  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Your Groups
            </h1>
            <p className="mt-2 text-muted-foreground">
              Manage shared expenses across your groups
            </p>
          </div>
          <Button onClick={() => setShowCreateDialog(true)} size="lg">
            New Group
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
          </div>
        ) : groups && groups.length > 0 ? (
          <GroupsList groups={groups} onGroupClick={handleGroupClicked} />
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="mb-4 text-lg text-muted-foreground">No groups yet</p>
              <p className="mb-6 text-center text-sm text-muted-foreground">
                Create your first group to start tracking shared expenses
              </p>
              <Button onClick={() => setShowCreateDialog(true)}>
                Create Your First Group
              </Button>
            </CardContent>
          </Card>
        )}
      </main>

      <CreateGroupDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onSuccess={handleGroupCreated}
      />
    </>
  )
}
