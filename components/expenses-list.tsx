'use client'

import { useState } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { deleteExpense } from '@/app/actions/expenses'
import { useToast } from '@/hooks/use-toast'
import { Trash2 } from 'lucide-react'

interface Expense {
  id: string
  groupId: string
  userId: string
  amount: string
  description: string
  category?: string
  date: Date
  createdAt?: Date
}

interface Member {
  id: string
  userId: string
  groupId: string
  joinedAt: Date
  leftAt?: Date
}

interface ExpensesListProps {
  expenses: Expense[]
  members: Member[]
  onRefresh: () => void
}

export default function ExpensesList({
  expenses,
  members,
  onRefresh,
}: ExpensesListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const { toast } = useToast()

  const getMemberName = (userId: string) => {
    return userId.substring(0, 8).toUpperCase()
  }

  const handleDelete = async (expenseId: string) => {
    setDeletingId(expenseId)
    try {
      await deleteExpense(expenseId)
      toast({ title: 'Success', description: 'Expense deleted' })
      onRefresh()
    } catch (error) {
      toast({
        title: 'Error',
        description:
          error instanceof Error ? error.message : 'Failed to delete expense',
        variant: 'destructive',
      })
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-4">
      {expenses
        .sort(
          (a, b) =>
            new Date(b.date).getTime() - new Date(a.date).getTime()
        )
        .map((expense) => (
          <Card key={expense.id}>
            <CardHeader className="flex flex-row items-start justify-between pb-3">
              <div className="flex-1">
                <CardTitle className="text-lg">
                  {expense.description}
                </CardTitle>
                <CardDescription className="mt-1">
                  {expense.category && `${expense.category} • `}
                  {new Date(expense.date).toLocaleDateString()}
                </CardDescription>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold">
                  ${parseFloat(expense.amount).toFixed(2)}
                </p>
                <p className="text-sm text-muted-foreground">
                  paid by {getMemberName(expense.userId)}
                </p>
              </div>
            </CardHeader>
            <CardContent className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDelete(expense.id)}
                disabled={deletingId === expense.id}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
    </div>
  )
}
