export const EMPLOYMENT = ['Employed', 'Self-employed', 'Freelancer', 'Business owner', 'Student', 'Retired', 'Unemployed']

export const ID_TYPES = [
  { value: 'ssn', label: 'SSN (US)' },
  { value: 'itin', label: 'ITIN (US Taxpayer ID)' },
  { value: 'national_id', label: 'National ID' },
  { value: 'passport', label: 'Passport Number' },
]

export const INCOME = ['Under $25,000', '$25,000 – $50,000', '$50,000 – $100,000', '$100,000 – $250,000', 'Over $250,000']
export const SOURCE_OF_INCOME = ['Salary / Wages', 'Freelance income', 'Business revenue', 'Investments', 'Marketplace payouts', 'Other']
export const ACCOUNT_PURPOSE = ['Freelance income', 'Business payments', 'Marketplace payouts', 'Receiving from clients', 'Personal use', 'Other']
export const ENTITY_TYPES = ['LLC', 'Corporation', 'Sole Proprietorship', 'Partnership']
export const BANK_ACCT_TYPES = ['Checking', 'Savings']

export const SECURITY_QUESTIONS = [
  'What was the name of your first pet?',
  'In what city were you born?',
  "What is your mother's maiden name?",
  'What was the name of your first school?',
  'What was the make of your first car?',
  'What is your favorite movie?',
]

export function opts(values: string[]): { value: string; label: string }[] {
  return values.map((v) => ({ value: v, label: v }))
}
