import { outcomeLabels } from '../data/experiments'
import type { ExperimentTemplate, JournalEntry } from '../types/lab'

export function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function exportJournal(entries: JournalEntry[], templates: ExperimentTemplate[]) {
  const lines = [
    '# 人生对照组｜实验记录',
    '',
    `导出时间：${new Date().toLocaleString('zh-CN')}`,
    '',
    '这些记录只是个人观察，不构成医疗或心理诊断。',
  ]

  entries.forEach((entry) => {
    const template = templates.find((item) => item.id === entry.templateId)
    lines.push(
      '',
      `## ${template?.title ?? '已删除的实验'}｜${entry.thought}`,
      '',
      `- 开始时间：${new Date(entry.startedAt).toLocaleString('zh-CN')}`,
      `- 原先确信程度：${entry.confidence}%`,
      `- 原先预测：${entry.prediction || '未填写'}`,
      `- 实验动作：${template?.action ?? '模板不可用'}`,
      `- 状态：${entry.status === 'completed' ? '已记录观察' : '等待观察'}`,
    )
    if (entry.status === 'completed') {
      lines.push(
        `- 结论：${entry.outcome ? outcomeLabels[entry.outcome] : '未选择'}`,
        `- 实际证据：${entry.evidence}`,
      )
    }
  })

  const date = new Date().toISOString().slice(0, 10)
  downloadText(`人生对照组-${date}.md`, lines.join('\n'))
}
