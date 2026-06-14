'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { createSettlements, markSettlementPaid } from '@/app/actions/balance'
import { Check, Zap } from 'lucide-react'

interface Balance {
  userId: string
  balance: string
}

interface Settlement {
  id: string
  groupId: string
  fromUserId: string
  toUserId: string
  amount: string
  paid: boolean
  createdAt: Date
}

interface SettlementsListProps {
  groupId: string
  balance: Balance[]
  settlements: Settlement[]
}

export default function SettlementsList({
  groupId,
  balance,
  settlements,
}: SettlementsListProps) {
  const [isCalculating, setIsCalculating] = useState(false)
  const [markingPaidId, setMarkingPaidId] = useState<string | null>(null)
  const { toast } = useToast()

  const handleCalculateSettlements = async () => {
    setIsCalculating(true)
    try {
      await createSettlements(groupId)
      toast({ title: 'Success', description: 'Settlements calculated' })
    } catch (error) {
      toast({
        title: 'Error',
        description:
          error instanceof Error
            ? error.message
            : 'Failed to calculate settlements',
        variant: 'destructive',
      })
    } finally {
      setIsCalculating(false)
    }
  }

  const handleMarkPaid = async (settlementId: string) => {
    setMarkingPaidId(settlementId)
    try {
      await markSettlementPaid(settlementId)
      toast({ title: 'Success', description: 'Settlement marked as paid' })
    } catch (error) {
      toast({
        title: 'Error',
        description:
          error instanceof Error ? error.message : 'Failed to mark as paid',
        variant: 'destructive',
      })
    } finally {
      setMarkingPaidId(null)
    }
  }

  const unpaidSettlements = settlements.filter((s) => !s.paid)

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Balance Summary</CardTitle>
          <Button
            onClick={handleCalculateSettlements}
            disabled={isCalculating}
            className="gap-2"
          >
            <Zap className="h-4 w-4" />
            {isCalculating ? 'Calculating...' : 'Calculate Settlements'}
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {balance.map((item) => (
              <div
                key={item.userId}
                className="flex items-center justify-between rounded-lg border border-border p-3"
              >
                <p className="font-medium">{item.userId.substring(0, 8)}</p>
                <p
                  className={`text-lg font-semibold ${
                    parseFloat(item.balance) > 0
                      ? 'text-green-500'
                      : 'text-red-500'
                  }`}
                >
                  {parseFloat(item.balance) > 0 ? '+' : ''}
                  ${parseFloat(item.balance).toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {unpaidSettlements.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pending Settlements</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {unpaidSettlements.map((settlement) => (
              <div
                key={settlement.id}
                className="flex items-center justify-between rounded-lg border border-border p-3"
              >
                <div>
                  <p className="font-medium">
                    {settlement.fromUserId.substring(0, 8)} owes{' '}
                    {settlement.toUserId.substring(0, 8)}
                  </p>
                  <p className="text-lg font-semibold text-primary">
                    ${parseFloat(settlement.amount).toFixed(2)}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => handleMarkPaid(settlement.id)}
                  disabled={markingPaidId === settlement.id}
                >
                  <Check className="mr-2 h-4 w-4" />
                  Mark Paid
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
