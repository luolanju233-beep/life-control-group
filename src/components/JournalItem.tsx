import { useState } from 'react'
import { Check, Pencil, Trash2 } from 'lucide-react'
import { outcomeLabels } from '../data/experiments'
import type { ExperimentOutcome, ExperimentTemplate, JournalEntry } from '../types/lab'

interface JournalItemProps {
  entry: JournalEntry
  template: ExperimentTemplate
  onUpdate: (entry: JournalEntry) => void
  onDelete: (id: string) => void
}

export function JournalItem({ entry, template, onUpdate, onDelete }: JournalItemProps) {
  const [editing, setEditing] = useState(entry.status === 'running')
  const [evidence, setEvidence] = useState(entry.evidence)
  const [outcome, setOutcome] = useState<ExperimentOutcome | undefined>(entry.outcome)
  const [error, setError] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const saveObservation = () => {
    if (!outcome) {
      setError('先选择这些证据更接近哪一种结论。')
      return
    }
    if (evidence.trim().length < 4) {
      setError('至少写下一句可观察的事实（4 个字以上）。')
      return
    }
    onUpdate({
      ...entry,
      evidence: evidence.trim(),
      outcome,
      status: 'completed',
      completedAt: new Date().toISOString(),
    })
    setError('')
    setEditing(false)
  }

  return (
    <article className="journal-item" style={{ '--record-accent': template.color } as React.CSSProperties}>
      <header className="journal-header">
        <div>
          <p className="journal-kicker">{template.index} · {template.title}</p>
          <h3>{entry.thought}</h3>
        </div>
        <span className={`status-label${entry.status === 'completed' ? ' is-complete' : ''}`}>
          {entry.status === 'completed' ? '已有观察' : '等待观察'}
        </span>
      </header>

      <div className="journal-context">
        <p><span>开始</span><time dateTime={entry.startedAt}>{new Date(entry.startedAt).toLocaleString('zh-CN')}</time></p>
        <p><span>原确信</span>{entry.confidence}%</p>
        <p className="journal-prediction"><span>原预测</span>{entry.prediction || '未填写'}</p>
      </div>

      {editing ? (
        <div className="observation-form">
          <fieldset>
            <legend>这些证据更接近哪一种结论？</legend>
            <div className="outcome-options">
              {(Object.keys(outcomeLabels) as ExperimentOutcome[]).map((value) => (
                <label key={value} className={outcome === value ? 'outcome-option is-selected' : 'outcome-option'}>
                  <input
                    type="radio"
                    name={`outcome-${entry.id}`}
                    value={value}
                    checked={outcome === value}
                    onChange={() => setOutcome(value)}
                  />
                  {outcomeLabels[value]}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="field-label" htmlFor={`evidence-${entry.id}`}>
            实际发生了什么？只写你观察到的事实。
          </label>
          <textarea
            id={`evidence-${entry.id}`}
            value={evidence}
            onChange={(event) => setEvidence(event.target.value)}
            rows={4}
            maxLength={600}
            placeholder="例：对方只回复“好，周五再说”。我仍紧张了十分钟，但关系没有像我预测的那样冷下来。"
          />
          <div className="observation-actions">
            <button type="button" className="primary-button compact" onClick={saveObservation}>
              <Check size={17} aria-hidden="true" />保存观察
            </button>
            {entry.status === 'completed' && (
              <button type="button" className="text-button" onClick={() => setEditing(false)}>取消修改</button>
            )}
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
        </div>
      ) : (
        <div className="observation-result">
          <p className="result-label">{entry.outcome ? outcomeLabels[entry.outcome] : '未选择结论'}</p>
          <p>{entry.evidence}</p>
          <button type="button" className="text-button with-icon" onClick={() => setEditing(true)}>
            <Pencil size={15} aria-hidden="true" />修改观察
          </button>
        </div>
      )}

      <footer className="journal-footer">
        {confirmingDelete ? (
          <div className="delete-confirm" role="group" aria-label="确认删除这条记录">
            <span>确定删除？此操作不可撤销。</span>
            <button type="button" className="text-button danger" onClick={() => onDelete(entry.id)}>确认删除</button>
            <button type="button" className="text-button" onClick={() => setConfirmingDelete(false)}>保留</button>
          </div>
        ) : (
          <button type="button" className="icon-text-button" onClick={() => setConfirmingDelete(true)}>
            <Trash2 size={15} aria-hidden="true" />删除这条记录
          </button>
        )}
      </footer>
    </article>
  )
}
