export type ThemeId = 'relationship' | 'courage' | 'energy'

export interface ExperimentTemplate {
  id: string
  index: string
  title: string
  theme: ThemeId
  themeLabel: string
  color: string
  duration: string
  effort: string
  belief: string
  hypothesis: string
  action: string
  control: string
  observe: string
  stop: string
  question: string
}

export type ExperimentOutcome = 'supported' | 'challenged' | 'unclear'

export interface JournalEntry {
  id: string
  templateId: string
  thought: string
  confidence: number
  prediction: string
  startedAt: string
  completedAt?: string
  status: 'running' | 'completed'
  evidence: string
  outcome?: ExperimentOutcome
}
