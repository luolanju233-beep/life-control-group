import { useEffect, useState } from 'react'
import type { JournalEntry } from '../types/lab'

const STORAGE_KEY = 'life-control-group:journal:v1'

function isJournalEntry(value: unknown): value is JournalEntry {
  if (!value || typeof value !== 'object') return false
  const entry = value as Partial<JournalEntry>
  return (
    typeof entry.id === 'string' &&
    typeof entry.templateId === 'string' &&
    typeof entry.thought === 'string' &&
    typeof entry.confidence === 'number' &&
    typeof entry.startedAt === 'string' &&
    (entry.status === 'running' || entry.status === 'completed')
  )
}

export function useLocalJournal() {
  const [entries, setEntries] = useState<JournalEntry[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (!saved) return []
      const parsed: unknown = JSON.parse(saved)
      return Array.isArray(parsed) ? parsed.filter(isJournalEntry) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
    } catch {
      // The app remains usable when private browsing blocks storage.
    }
  }, [entries])

  return { entries, setEntries }
}
