import { cleanText } from './normalize'
import type { CleanRecord, Field, Result } from './pipeline'

/** Explain how a clean value differs from the source, or return null if it's unchanged. */
export function describeChange(record: CleanRecord, field: Field, result: Result): string | null {
  const from = record.origin[field]
  const original = result.rawByRow.get(from)?.[field] ?? ''
  const value = record.row[field]
  const notes: string[] = []
  if (from !== record.survivor) notes.push(`Filled in from duplicate row ${from}`)
  if (cleanText(original) !== value) notes.push(original.trim() ? `Was “${original}”` : 'Was empty')
  else if (original !== value && original.trim()) notes.push('Extra spaces removed')
  return notes.length ? notes.join(' · ') : null
}
