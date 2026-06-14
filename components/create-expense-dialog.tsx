'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import { createExpense } from '@/app/actions/expenses'

interface Member {
  id: string
  userId: string
  groupId: string
  joinedAt: Date
  leftAt?: Date
}

interface CreateExpenseDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  groupId: string
  members: Member[]
}

interface Participant {
  userId: string
  amount: string
}

export default function CreateExpenseDialog({
  open,
  onOpenChange,
  onSuccess,
  groupId,
  members,
}: CreateExpenseDialogProps) {
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [category, setCategory] = useState('Other')
  const [paidBy, setPaidBy] = useState(members[0]?.userId || '')
  const [participants, setParticipants] = useState<Participant[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const activeMembers = members.filter((m) => !m.leftAt)

  const handleAddParticipant = () => {
    if (paidBy && amount) {
      setParticipants([...participants, { userId: paidBy, amount }])
      setAmount('')
      setPaidBy(activeMembers[0]?.userId || '')
    }
  }

  const handleRemoveParticipant = (index: number) => {
    setParticipants(participants.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!description.trim()) {
      toast({ title: 'Error', description: 'Description is required', variant: 'destructive' })
      return
    }

    if (!amount || parseFloat(amount) <= 0) {
      toast({ title: 'Error', description: 'Amount must be greater than 0', variant: 'destructive' })
      return
    }

    if (!paidBy) {
      toast({ title: 'Error', description: 'Please select who paid', variant: 'destructive' })
      return
    }

    if (participants.length === 0) {
      toast({ title: 'Error', description: 'Add at least one participant', variant: 'destructive' })
      return
    }

    setIsLoading(true)
    try {
      await createExpense(
        groupId,
        amount,
        description,
        new Date(date),
        category,
        participants
      )
      toast({ title: 'Success', description: 'Expense created' })
      setAmount('')
      setDescription('')
      setDate(new Date().toISOString().split('T')[0])
      setCategory('Other')
      setPaidBy(activeMembers[0]?.userId || '')
      setParticipants([])
      onSuccess()
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to create expense',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add Expense</DialogTitle>
          <DialogDescription>
            Record a shared expense for this group
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              placeholder="e.g., Dinner at restaurant"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <select
              id="category"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={isLoading}
            >
              <option>Food</option>
              <option>Transport</option>
              <option>Entertainment</option>
              <option>Shopping</option>
              <option>Utilities</option>
              <option>Other</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label>Who paid this expense?</Label>
            <select
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              disabled={isLoading}
            >
              <option value="">Select member...</option>
              {activeMembers.map((member) => (
                <option key={member.userId} value={member.userId}>
                  {member.userId.substring(0, 12)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label>Participants (Who owes this amount?)</Label>
            <div className="space-y-2">
              {participants.map((p, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-lg border border-border p-2">
                  <p className="text-sm">
                    {p.userId.substring(0, 12)}: ${parseFloat(p.amount).toFixed(2)}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveParticipant(idx)}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleAddParticipant}
              disabled={!paidBy || !amount}
            >
              Add Participant
            </Button>
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Creating...' : 'Create Expense'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
