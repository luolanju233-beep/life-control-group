import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { ArrowDown, ArrowRight, Download, FlaskConical, Shuffle } from 'lucide-react'
import { Constellation } from './components/Constellation'
import { JournalItem } from './components/JournalItem'
import { experiments } from './data/experiments'
import { useLocalJournal } from './hooks/useLocalJournal'
import { downloadText, exportJournal } from './lib/download'
import { essayParagraphs, essayTitle } from './lib/essay'
import type { JournalEntry } from './types/lab'
import './App.css'

export default function App() {
  const [activeId, setActiveId] = useState(experiments[0].id)
  const [thought, setThought] = useState('')
  const [confidence, setConfidence] = useState(70)
  const [prediction, setPrediction] = useState('')
  const [formError, setFormError] = useState('')
  const [toast, setToast] = useState('')
  const selectionLockedUntil = useRef(0)
  const { entries, setEntries } = useLocalJournal()

  const activeTemplate = experiments.find((item) => item.id === activeId) ?? experiments[0]
  const entryCounts = useMemo(
    () => entries.reduce<Record<string, number>>((counts, entry) => {
      counts[entry.templateId] = (counts[entry.templateId] ?? 0) + 1
      return counts
    }, {}),
    [entries],
  )

  useEffect(() => {
    const cards = document.querySelectorAll<HTMLElement>('[data-experiment-card]')
    const observer = new IntersectionObserver(
      (changes) => {
        if (Date.now() < selectionLockedUntil.current) return
        const visible = changes
          .filter((change) => change.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible) setActiveId((visible.target as HTMLElement).dataset.experimentCard ?? experiments[0].id)
      },
      { rootMargin: '-15% 0px -55% 0px', threshold: [0, 0.25, 0.6] },
    )
    cards.forEach((card) => observer.observe(card))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const locateExperiment = (id: string) => {
    selectionLockedUntil.current = Date.now() + 1400
    setActiveId(id)
    window.requestAnimationFrame(() => {
      document.getElementById(`experiment-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }

  const showSelectedExperiment = (id: string) => {
    selectionLockedUntil.current = Number.POSITIVE_INFINITY
    window.setTimeout(() => {
      selectionLockedUntil.current = 0
    }, 1400)
    setActiveId(id)
    document.getElementById('selected-experiment')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const drawExperiment = () => {
    const alternatives = experiments.filter((item) => item.id !== activeId)
    const next = alternatives[Math.floor(Math.random() * alternatives.length)]
    selectionLockedUntil.current = Date.now() + 1400
    setActiveId(next.id)
    document.getElementById('selected-experiment')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const startExperiment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (thought.trim().length < 2) {
      setFormError('先写下一句你此刻相信的事，再开始实验。')
      return
    }
    const id = typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`
    const newEntry: JournalEntry = {
      id,
      templateId: activeTemplate.id,
      thought: thought.trim(),
      confidence,
      prediction: prediction.trim(),
      startedAt: new Date().toISOString(),
      status: 'running',
      evidence: '',
    }
    setEntries((current) => [newEntry, ...current])
    setThought('')
    setPrediction('')
    setFormError('')
    setToast('实验已放进记录。做完之后，回来写一条事实。')
  }

  const updateEntry = (updated: JournalEntry) => {
    setEntries((current) => current.map((entry) => entry.id === updated.id ? updated : entry))
    setToast('观察已保存在这台设备的浏览器里。')
  }

  const deleteEntry = (id: string) => {
    setEntries((current) => current.filter((entry) => entry.id !== id))
    setToast('记录已删除。')
  }

  const downloadEssay = () => {
    downloadText(`${essayTitle}.md`, [`# ${essayTitle}`, ...essayParagraphs].join('\n\n'))
    setToast('短文已导出为 Markdown。')
  }

  return (
    <main className="app-shell" id="top">
      <aside className="visual-panel" aria-label="人生对照组介绍与实验星图">
        <header className="visual-header">
          <a className="brand" href="#laboratory" aria-label="人生对照组，前往实验台">
            <span>人生对照组</span>
            <small>THE CONTROL GROUP</small>
          </a>
          <span className="local-status"><i aria-hidden="true" />本地实验册</span>
        </header>

        <div className="visual-copy">
          <p className="visual-overline">A FIELD GUIDE FOR UNVERIFIED BELIEFS</p>
          <h1>别急着<br />相信自己。</h1>
          <p>脑海里的结论，有时只是疲惫、旧经验和一次偶然共同签发的临时命令。把它放进对照组。</p>
        </div>

        <Constellation activeId={activeId} entryCounts={entryCounts} onSelect={locateExperiment} />

        <footer className="visual-footer">
          <span>{activeTemplate.index} / {activeTemplate.themeLabel}</span>
          <strong>{activeTemplate.title}</strong>
          <a href="#laboratory" aria-label="前往实验台"><ArrowDown size={20} aria-hidden="true" /></a>
        </footer>
      </aside>

      <div className="content-panel">
        <nav className="content-nav" aria-label="页面导航">
          <a href="#experiments">实验库</a>
          <a href="#journal">观察记录 <span>{entries.length}</span></a>
          <a href="#essay">一篇短文</a>
        </nav>

        <section className="intro-section content-section" id="laboratory">
          <p className="section-label">OPENING NOTE</p>
          <h2>把一个念头，<br />变成一次小实验。</h2>
          <p className="lede">这里不替你判断人生。它只邀请你：在下结论之前，留下一个反证的机会。</p>
          <ol className="instruction-list">
            <li><span>1</span>写下你此刻相信的事，以及你有多确信。</li>
            <li><span>2</span>选一个低成本实验，先写下预测，再行动。</li>
            <li><span>3</span>回来记录事实。结果不符合期待，也是一种收获。</li>
          </ol>
          <button type="button" className="shuffle-button" onClick={drawExperiment}>
            <Shuffle size={18} aria-hidden="true" />不知道选哪个？替我抽一个实验
          </button>
        </section>

        <section
          className="selected-experiment content-section"
          id="selected-experiment"
          style={{ '--accent': activeTemplate.color } as CSSProperties}
          aria-live="polite"
        >
          <header className="experiment-heading">
            <div className="experiment-code">
              <span>{activeTemplate.index}</span>
              <span>{activeTemplate.themeLabel}</span>
            </div>
            <h2>{activeTemplate.title}</h2>
            <blockquote>{activeTemplate.belief}</blockquote>
            <div className="experiment-meta">
              <span>观察窗 · {activeTemplate.duration}</span>
              <span>行动成本 · {activeTemplate.effort}</span>
            </div>
          </header>

          <div className="protocol-list">
            <section>
              <h3>要检验的假设</h3>
              <p>{activeTemplate.hypothesis}</p>
            </section>
            <section className="action-protocol">
              <h3>最小行动</h3>
              <p>{activeTemplate.action}</p>
            </section>
            <section>
              <h3>对照条件</h3>
              <p>{activeTemplate.control}</p>
            </section>
            <section>
              <h3>只观察这些</h3>
              <p>{activeTemplate.observe}</p>
            </section>
            <section className="stop-protocol">
              <h3>停止规则</h3>
              <p>{activeTemplate.stop}</p>
            </section>
          </div>

          <form className="start-form" onSubmit={startExperiment} noValidate>
            <div className="form-heading">
              <FlaskConical size={22} aria-hidden="true" />
              <div>
                <h3>开始这个实验</h3>
                <p>先封存预测，避免事后悄悄改写原来的自己。</p>
              </div>
            </div>
            <label className="field-label" htmlFor="thought">你此刻相信的事</label>
            <textarea
              id="thought"
              value={thought}
              onChange={(event) => setThought(event.target.value)}
              rows={3}
              maxLength={180}
              placeholder="例：只要我不马上回复，别人就会觉得我不在乎。"
              aria-describedby="thought-count"
            />
            <span className="character-count" id="thought-count">{thought.length} / 180</span>

            <div className="confidence-label">
              <label className="field-label" htmlFor="confidence">你有多确信？</label>
              <output htmlFor="confidence">{confidence}%</output>
            </div>
            <input
              id="confidence"
              className="confidence-range"
              type="range"
              min="0"
              max="100"
              step="5"
              value={confidence}
              onChange={(event) => setConfidence(Number(event.target.value))}
            />
            <div className="range-labels" aria-hidden="true"><span>只是猜测</span><span>几乎确定</span></div>

            <label className="field-label" htmlFor="prediction">你预计会发生什么？（可选）</label>
            <textarea
              id="prediction"
              value={prediction}
              onChange={(event) => setPrediction(event.target.value)}
              rows={2}
              maxLength={240}
              placeholder="例：对方会冷下来，至少半天不再理我。"
            />
            {formError && <p className="form-error" role="alert">{formError}</p>}
            <button type="submit" className="primary-button">
              <FlaskConical size={19} aria-hidden="true" />放进我的对照组
              <ArrowRight size={18} aria-hidden="true" />
            </button>
            <p className="privacy-note">不需要账号。记录仅保存在当前浏览器，清除浏览器数据会删除它们。</p>
          </form>
        </section>

        <section className="library-section content-section" id="experiments">
          <div className="section-heading-row">
            <div>
              <p className="section-label">SIX SMALL EXPERIMENTS</p>
              <h2>实验库</h2>
            </div>
            <p>不是挑战自己，<br />只是增加一种证据。</p>
          </div>
          <div className="experiment-list">
            {experiments.map((experiment) => (
              <article
                key={experiment.id}
                id={`experiment-${experiment.id}`}
                data-experiment-card={experiment.id}
                className={`experiment-card${activeId === experiment.id ? ' is-active' : ''}`}
                style={{ '--accent': experiment.color } as CSSProperties}
              >
                <div className="experiment-card-topline">
                  <span>{experiment.index}</span>
                  <span>{experiment.themeLabel}</span>
                  <span>{experiment.effort}</span>
                </div>
                <h3>{experiment.title}</h3>
                <p>{experiment.belief}</p>
                <button type="button" className="text-button with-icon" onClick={() => showSelectedExperiment(experiment.id)}>
                  查看实验方法<ArrowRight size={16} aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className="journal-section content-section" id="journal">
          <div className="section-heading-row journal-title-row">
            <div>
              <p className="section-label">EVIDENCE OVER VERDICTS</p>
              <h2>你的证据，<br />不需要漂亮。</h2>
            </div>
            <button
              type="button"
              className="secondary-button"
              disabled={entries.length === 0}
              onClick={() => {
                exportJournal(entries, experiments)
                setToast('实验记录已导出为 Markdown。')
              }}
            >
              <Download size={17} aria-hidden="true" />导出记录
            </button>
          </div>
          {entries.length === 0 ? (
            <div className="empty-journal">
              <span>00</span>
              <p>这里还没有记录。<br />开始一个实验后，你的预测和观察会出现在这里。</p>
              <a className="text-button with-icon" href="#selected-experiment">去开始一个实验<ArrowRight size={16} aria-hidden="true" /></a>
            </div>
          ) : (
            <div className="journal-list">
              {entries.map((entry) => {
                const template = experiments.find((item) => item.id === entry.templateId)
                if (!template) return null
                return <JournalItem key={entry.id} entry={entry} template={template} onUpdate={updateEntry} onDelete={deleteEntry} />
              })}
            </div>
          )}
        </section>

        <section className="essay-section content-section" id="essay">
          <p className="section-label">AN ESSAY FOR THE ABSENT SELF</p>
          <h2>{essayTitle}</h2>
          <div className="essay-body">
            {essayParagraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </div>
          <button type="button" className="secondary-button" onClick={downloadEssay}>
            <Download size={17} aria-hidden="true" />带走这篇短文
          </button>
        </section>

        <footer className="site-footer">
          <p>人生对照组 · 给结论留一个反证的机会</p>
          <p>这些实验用于日常自我观察，不替代医疗、心理咨询或专业危机支持。</p>
          <a href="#top">回到星图 ↑</a>
        </footer>
      </div>

      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  )
}
