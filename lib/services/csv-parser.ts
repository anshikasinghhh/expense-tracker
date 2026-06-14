import { Decimal } from 'decimal.js'

export interface ParsedExpense {
  payer: string
  amount: string | number
  description: string
  date: string
  category: string
  participants: Array<{
    name: string
    amount: string | number
  }>
}

export interface ImportIssue {
  issueType: string
  severity: 'error' | 'warning'
  rowNumber?: number
  message: string
  details: Record<string, unknown>
}

export interface ParseResult {
  expenses: ParsedExpense[]
  issues: ImportIssue[]
  isValid: boolean
}

const VALID_CATEGORIES = [
  'Food',
  'Transport',
  'Entertainment',
  'Shopping',
  'Utilities',
  'Other',
]

export function parseCSV(content: string): ParseResult {
  const lines = content.split('\n').filter((line) => line.trim())
  const issues: ImportIssue[] = []
  const expenses: ParsedExpense[] = []

  if (lines.length < 2) {
    issues.push({
      issueType: 'empty_file',
      severity: 'error',
      message: 'CSV file is empty or has no data rows',
      details: { lineCount: lines.length },
    })
    return { expenses: [], issues, isValid: false }
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase())
  const requiredHeaders = ['payer', 'amount', 'description', 'date', 'category']

  const missingHeaders = requiredHeaders.filter((h) => !headers.includes(h))
  if (missingHeaders.length > 0) {
    issues.push({
      issueType: 'missing_headers',
      severity: 'error',
      message: `Missing required headers: ${missingHeaders.join(', ')}`,
      details: { missingHeaders, foundHeaders: headers },
    })
    return { expenses: [], issues, isValid: false }
  }

  const payerIdx = headers.indexOf('payer')
  const amountIdx = headers.indexOf('amount')
  const descIdx = headers.indexOf('description')
  const dateIdx = headers.indexOf('date')
  const catIdx = headers.indexOf('category')

  // Parse data rows
  for (let i = 1; i < lines.length; i++) {
    const rowNumber = i + 1
    const cells = lines[i].split(',').map((c) => c.trim())

    // Check for empty row
    if (cells.every((c) => !c)) {
      issues.push({
        issueType: 'empty_row',
        severity: 'warning',
        rowNumber,
        message: 'Row is empty, skipping',
        details: { row: i },
      })
      continue
    }

    // Check for missing required fields
    if (!cells[payerIdx] || !cells[amountIdx] || !cells[descIdx] || !cells[dateIdx]) {
      issues.push({
        issueType: 'missing_fields',
        severity: 'error',
        rowNumber,
        message: 'Row missing required fields (payer, amount, description, date)',
        details: {
          row: i,
          payer: cells[payerIdx],
          amount: cells[amountIdx],
          description: cells[descIdx],
          date: cells[dateIdx],
        },
      })
      continue
    }

    const payer = cells[payerIdx]
    const amountStr = cells[amountIdx]
    const description = cells[descIdx]
    const dateStr = cells[dateIdx]
    const category = cells[catIdx] || 'Other'

    // Validate amount
    let amount: Decimal
    try {
      amount = new Decimal(amountStr)
      if (amount.isNegative() || amount.isZero()) {
        throw new Error('Amount must be positive')
      }
    } catch (e) {
      issues.push({
        issueType: 'invalid_amount',
        severity: 'error',
        rowNumber,
        message: `Invalid amount: ${amountStr}`,
        details: { row: i, amount: amountStr, error: String(e) },
      })
      continue
    }

    // Validate date
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) {
      issues.push({
        issueType: 'invalid_date',
        severity: 'error',
        rowNumber,
        message: `Invalid date format: ${dateStr}`,
        details: { row: i, date: dateStr },
      })
      continue
    }

    // Validate category
    if (!VALID_CATEGORIES.includes(category)) {
      issues.push({
        issueType: 'invalid_category',
        severity: 'warning',
        rowNumber,
        message: `Unknown category "${category}", using "Other"`,
        details: {
          row: i,
          category,
          validCategories: VALID_CATEGORIES,
        },
      })
    }

    // Parse participants (rest of columns after category)
    const participants: Array<{ name: string; amount: string }> = []

    for (let j = catIdx + 1; j < cells.length; j += 2) {
      if (cells[j] && cells[j + 1]) {
        const participantName = cells[j]
        const participantAmount = cells[j + 1]

        try {
          const participantDecimal = new Decimal(participantAmount)
          if (participantDecimal.isNegative() || participantDecimal.isZero()) {
            throw new Error('Amount must be positive')
          }
          participants.push({
            name: participantName,
            amount: participantAmount,
          })
        } catch (e) {
          issues.push({
            issueType: 'invalid_participant_amount',
            severity: 'error',
            rowNumber,
            message: `Invalid participant amount for ${participantName}: ${participantAmount}`,
            details: { row: i, participant: participantName, amount: participantAmount },
          })
        }
      }
    }

    // Check for duplicate expense (same payer, amount, description within 1 day)
    const isDuplicate = expenses.some(
      (exp) =>
        exp.payer === payer &&
        new Decimal(exp.amount).eq(amount) &&
        exp.description === description &&
        Math.abs(new Date(exp.date).getTime() - date.getTime()) < 86400000 // 1 day
    )

    if (isDuplicate) {
      issues.push({
        issueType: 'duplicate_expense',
        severity: 'warning',
        rowNumber,
        message: `Potential duplicate: ${payer} paid ${amountStr} for "${description}"`,
        details: { row: i, payer, amount: amountStr, description },
      })
    }

    expenses.push({
      payer,
      amount,
      description,
      date: dateStr,
      category,
      participants,
    })
  }

  const isValid = issues.every((issue) => issue.severity !== 'error')

  return { expenses, issues, isValid }
}
