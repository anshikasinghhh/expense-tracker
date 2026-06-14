'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import Header from '@/components/header'
import ExpensesList from '@/components/expenses-list'
import MembersSection from '@/components/members-section'
import SettlementsList from '@/components/settlements-list'
import CreateExpenseDialog from '@/components/create-expense-dialog'
import ImportCSVDialog from '@/components/import-csv-dialog'
import {
  getGroupById,
  getGroupMembers,
} from '@/app/actions/groups'
import {
  getGroupExpenses,
  getExpenseParticipants,
} from '@/app/actions/expenses'
import {
  getGroupBalance,
  getGroupSettlements,
} from '@/app/actions/balance'
import { ChevronLeft, Upload } from 'lucide-react'

interface GroupDetailClientProps {
  groupId: string
}

export default function GroupDetailClient({ groupId }: GroupDetailClientProps) {
  const router = useRouter()
  const [showCreateExpense, setShowCreateExpense] = useState(false)
  const [showImportCSV, setShowImportCSV] = useState(false)

  const { data: group, isLoading: groupLoading } = useSWR(
    `group-${groupId}`,
    () => getGroupById(groupId)
  )
  const { data: members, mutate: mutateMembers } = useSWR(
    `group-members-${groupId}`,
    () => getGroupMembers(groupId)
  )
  const { data: expenses, mutate: mutateExpenses } = useSWR(
    `group-expenses-${groupId}`,
    () => getGroupExpenses(groupId)
  )
  const { data: balance } = useSWR(
    `group-balance-${groupId}`,
    () => getGroupBalance(groupId)
  )
  const { data: settlements } = useSWR(
    `group-settlements-${groupId}`,
    () => getGroupSettlements(groupId)
  )

  const handleExpenseCreated = () => {
    setShowCreateExpense(false)
    mutateExpenses()
    // Refresh balance and settlements
  }

  const handleImportSuccess = () => {
    setShowImportCSV(false)
    mutateExpenses()
  }

  if (groupLoading) {
    return (
      <div>
        <Header />
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
        </div>
      </div>
    )
  }

  if (!group) {
    return (
      <div>
        <Header />
        <div className="mx-auto max-w-7xl px-4 py-8">
          <p className="text-muted-foreground">Group not found</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              {group.name}
            </h1>
            {group.description && (
              <p className="mt-1 text-muted-foreground">{group.description}</p>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setShowImportCSV(true)}
              className="gap-2"
            >
              <Upload className="h-4 w-4" />
              Import CSV
            </Button>
            <Button onClick={() => setShowCreateExpense(true)}>
              Add Expense
            </Button>
          </div>
        </div>

        <Tabs defaultValue="expenses" className="space-y-4">
          <TabsList>
            <TabsTrigger value="expenses">Expenses</TabsTrigger>
            <TabsTrigger value="members">Members</TabsTrigger>
            <TabsTrigger value="settlements">Settlements</TabsTrigger>
          </TabsList>

          <TabsContent value="expenses" className="space-y-4">
            {expenses && expenses.length > 0 ? (
              <ExpensesList
                expenses={expenses}
                members={members || []}
                onRefresh={mutateExpenses}
              />
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <p className="text-muted-foreground">No expenses yet</p>
                  <Button
                    className="mt-4"
                    onClick={() => setShowCreateExpense(true)}
                  >
                    Add the first expense
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="members" className="space-y-4">
            <MembersSection
              groupId={groupId}
              members={members || []}
              onMembersChange={mutateMembers}
            />
          </TabsContent>

          <TabsContent value="settlements" className="space-y-4">
            {balance && settlements ? (
              <SettlementsList
                groupId={groupId}
                balance={balance}
                settlements={settlements}
              />
            ) : (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  No settlements calculated yet
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>

      <CreateExpenseDialog
        open={showCreateExpense}
        onOpenChange={setShowCreateExpense}
        onSuccess={handleExpenseCreated}
        groupId={groupId}
        members={members || []}
      />

      <ImportCSVDialog
        open={showImportCSV}
        onOpenChange={setShowImportCSV}
        onSuccess={handleImportSuccess}
        groupId={groupId}
        members={members || []}
      />
    </>
  )
}
