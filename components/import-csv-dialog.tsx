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
import { useToast } from '@/hooks/use-toast'
import { parseAndReviewCSV, approveImport } from '@/app/actions/import'
import { AlertCircle, CheckCircle } from 'lucide-react'

interface Member {
  id: string
  userId: string
  groupId: string
  joinedAt: Date
  leftAt?: Date
}

interface ImportIssue {
  issueType: string
  severity: 'error' | 'warning'
  rowNumber?: number
  message: string
  details: Record<string, unknown>
}

interface ImportCSVDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  groupId: string
  members: Member[]
}

type Step = 'upload' | 'review' | 'mapping' | 'confirm'

export default function ImportCSVDialog({
  open,
  onOpenChange,
  onSuccess,
  groupId,
  members,
}: ImportCSVDialogProps) {
  const [step, setStep] = useState<Step>('upload')
  const [csvFile, setCSVFile] = useState<File | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [parseResult, setParseResult] = useState<{
    expenses: unknown[]
    issues: ImportIssue[]
    isValid: boolean
  } | null>(null)
  const [userMapping, setUserMapping] = useState<Record<string, string>>({})
  const { toast } = useToast()

  const activeMembers = members.filter((m) => !m.leftAt)

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setCSVFile(file)
    }
  }

  const handleParse = async () => {
    if (!csvFile) {
      toast({ title: 'Error', description: 'Please select a file', variant: 'destructive' })
      return
    }

    setIsLoading(true)
    try {
      const content = await csvFile.text()
      const result = await parseAndReviewCSV(groupId, content)
      setSessionId(result.sessionId)
      setParseResult(result)
      setStep('review')
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to parse CSV',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleApprove = async () => {
    if (!sessionId) return

    setIsLoading(true)
    try {
      await approveImport(sessionId, userMapping)
      toast({ title: 'Success', description: 'Expenses imported successfully' })
      resetDialog()
      onSuccess()
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to import',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const resetDialog = () => {
    setStep('upload')
    setCSVFile(null)
    setSessionId(null)
    setParseResult(null)
    setUserMapping({})
    onOpenChange(false)
  }

  const errorIssues = parseResult?.issues.filter((i) => i.severity === 'error') || []
  const warningIssues = parseResult?.issues.filter((i) => i.severity === 'warning') || []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Import Expenses from CSV</DialogTitle>
          <DialogDescription>
            Step {step === 'upload' ? '1' : step === 'review' ? '2' : '3'} of 3
          </DialogDescription>
        </DialogHeader>

        {step === 'upload' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="block text-sm font-medium">Select CSV File</label>
              <Input
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                disabled={isLoading}
              />
              <p className="text-xs text-muted-foreground">
                CSV should have columns: payer, amount, description, date, category, and optional participant columns (name,amount,name,amount,...)
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => resetDialog()}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button onClick={handleParse} disabled={!csvFile || isLoading}>
                {isLoading ? 'Parsing...' : 'Parse CSV'}
              </Button>
            </div>
          </div>
        )}

        {step === 'review' && parseResult && (
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold">Expenses Found: {parseResult.expenses.length}</h3>
            </div>

            {errorIssues.length > 0 && (
              <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                  <p className="font-semibold text-red-600">Errors ({errorIssues.length})</p>
                </div>
                <div className="space-y-1">
                  {errorIssues.map((issue, idx) => (
                    <p key={idx} className="text-sm text-red-700">
                      {issue.rowNumber && `Row ${issue.rowNumber}: `}
                      {issue.message}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {warningIssues.length > 0 && (
              <div className="space-y-2 rounded-lg border border-yellow-200 bg-yellow-50 p-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-yellow-600" />
                  <p className="font-semibold text-yellow-600">Warnings ({warningIssues.length})</p>
                </div>
                <div className="space-y-1">
                  {warningIssues.map((issue, idx) => (
                    <p key={idx} className="text-sm text-yellow-700">
                      {issue.rowNumber && `Row ${issue.rowNumber}: `}
                      {issue.message}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {!parseResult.isValid && (
              <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                Please fix the errors before proceeding
              </p>
            )}

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep('upload')}
                disabled={isLoading}
              >
                Back
              </Button>
              <Button
                onClick={() => setStep('mapping')}
                disabled={!parseResult.isValid || isLoading}
              >
                Next: Map Users
              </Button>
            </div>
          </div>
        )}

        {step === 'mapping' && parseResult && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Map payer names from CSV to group members
            </p>
            <div className="space-y-3">
              {/* Get unique payer names from expenses */}
              {Array.from(
                new Set(
                  (parseResult.expenses as any[]).map((e) => e.payer)
                )
              ).map((payerName) => (
                <div key={payerName} className="space-y-1">
                  <label className="block text-sm font-medium">{payerName}</label>
                  <select
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={userMapping[payerName as string] || ''}
                    onChange={(e) =>
                      setUserMapping({
                        ...userMapping,
                        [payerName as string]: e.target.value,
                      })
                    }
                  >
                    <option value="">Select member...</option>
                    {activeMembers.map((member) => (
                      <option key={member.userId} value={member.userId}>
                        {member.userId.substring(0, 12)}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep('review')}
                disabled={isLoading}
              >
                Back
              </Button>
              <Button onClick={() => setStep('confirm')} disabled={isLoading}>
                Review
              </Button>
            </div>
          </div>
        )}

        {step === 'confirm' && parseResult && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-lg border border-green-200 bg-green-50 p-3">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <p className="font-semibold text-green-600">Ready to Import</p>
              </div>
              <p className="text-sm text-green-700">
                {(parseResult.expenses as any[]).length} expenses will be imported
              </p>
            </div>

            <div className="max-h-[300px] space-y-2 overflow-y-auto rounded-lg border border-border p-3">
              {(parseResult.expenses as any[]).map((exp, idx) => (
                <div key={idx} className="text-sm">
                  <p className="font-medium">
                    {exp.payer} → ${exp.amount}: {exp.description}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(exp.date).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep('mapping')}
                disabled={isLoading}
              >
                Back
              </Button>
              <Button onClick={handleApprove} disabled={isLoading}>
                {isLoading ? 'Importing...' : 'Import Expenses'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
