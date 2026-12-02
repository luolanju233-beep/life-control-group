import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('完整实验流程、刷新持久化、导出与删除', async ({ page }) => {
  const consoleErrors: string[] = []
  const failedResponses: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })
  page.on('response', (response) => {
    if (response.status() >= 400) failedResponses.push(`${response.status()} ${response.url()}`)
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { name: /别急着/ })).toBeVisible()
  await expect(page.locator('.empty-journal')).toBeVisible()
  await page.waitForTimeout(1400)
  await page.screenshot({ path: 'test-output/desktop-top.png' })

  await page.getByRole('button', { name: '放进我的对照组' }).click()
  await expect(page.getByRole('alert')).toContainText('先写下一句')
  await page.locator('#selected-experiment').scrollIntoViewIfNeeded()
  await page.screenshot({ path: 'test-output/desktop-experiment.png' })

  await page.getByLabel('你此刻相信的事').fill('如果我拒绝别人，关系就会立刻变坏。')
  await page.getByLabel('你预计会发生什么？（可选）').fill('对方会整天不理我。')
  await page.locator('#confidence').focus()
  await page.keyboard.press('End')
  await expect(page.locator('output[for="confidence"]')).toHaveText('100%')
  await page.getByRole('button', { name: '放进我的对照组' }).click()
  await expect(page.locator('.toast[role="status"]')).toContainText('实验已放进记录')
  await expect(page.locator('.journal-item')).toHaveCount(1)

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('life-control-group:journal:v1') ?? '[]'))
  expect(stored).toHaveLength(1)
  expect(stored[0].confidence).toBe(100)
  expect(stored[0].status).toBe('running')

  await page.reload()
  await expect(page.locator('.journal-item h3')).toHaveText('如果我拒绝别人，关系就会立刻变坏。')
  await page.getByLabel('证据动摇原念头').check()
  await page.getByLabel('实际发生了什么？只写你观察到的事实。').fill('对方只回复好，周五再说。十分钟后我的紧张下降了，关系没有冷下来。')
  await page.getByRole('button', { name: '保存观察' }).click()
  await expect(page.getByRole('button', { name: '修改观察' })).toBeVisible()
  await expect(page.locator('.observation-result')).toContainText('对方只回复好')
  await page.locator('.journal-item').scrollIntoViewIfNeeded()
  await page.screenshot({ path: 'test-output/desktop-journal.png' })

  const journalDownloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: '导出记录' }).click()
  const journalDownload = await journalDownloadPromise
  expect(journalDownload.suggestedFilename()).toMatch(/^人生对照组-.*\.md$/)
  const journalPath = await journalDownload.path()
  expect(journalPath).not.toBeNull()
  const journalMarkdown = await readFile(journalPath!, 'utf8')
  expect(journalMarkdown).toContain('如果我拒绝别人，关系就会立刻变坏。')
  expect(journalMarkdown).toContain('证据动摇原念头')
  expect(journalMarkdown).toContain('对方只回复好')

  const essayDownloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: '带走这篇短文' }).click()
  const essayDownload = await essayDownloadPromise
  expect(essayDownload.suggestedFilename()).toBe('未来的你，为什么总是缺席？.md')
  const essayPath = await essayDownload.path()
  const essayMarkdown = await readFile(essayPath!, 'utf8')
  expect(essayMarkdown).toContain('给他们证据，而不是王座')

  await page.getByRole('button', { name: '删除这条记录' }).click()
  await page.getByRole('button', { name: '保留' }).click()
  await expect(page.locator('.journal-item')).toHaveCount(1)
  await page.getByRole('button', { name: '删除这条记录' }).click()
  await page.getByRole('button', { name: '确认删除' }).click()
  await expect(page.locator('.empty-journal')).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('life-control-group:journal:v1') ?? '[]'))).toHaveLength(0)

  expect(consoleErrors).toEqual([])
  expect(failedResponses).toEqual([])
})

test('导航、星图键盘操作与随机实验都有实际效果', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: '实验库' }).click()
  await expect(page).toHaveURL(/#experiments$/)

  await page.locator('#experiment-seventy-percent').getByRole('button', { name: '查看实验方法' }).click()
  await expect(page.locator('#selected-experiment h2')).toHaveText('七十分作品')

  const star = page.getByRole('button', { name: /一次小拒绝，关系边界/ })
  await star.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#selected-experiment h2')).toHaveText('一次小拒绝')

  await page.getByRole('button', { name: '不知道选哪个？替我抽一个实验' }).click()
  await expect(page.locator('#selected-experiment h2')).not.toHaveText('一次小拒绝')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.cursor-scrim')).toBeHidden()
})

test('375、768、1024、1440 宽度无横向溢出，手机关键页面可读', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await page.waitForTimeout(1400)
  await page.screenshot({ path: 'test-output/mobile-top.png' })

  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const dimensions = await page.evaluate(() => ({
      viewport: window.innerWidth,
      content: document.documentElement.scrollWidth,
    }))
    expect(dimensions.content, `页面在 ${width}px 下出现横向滚动`).toBeLessThanOrEqual(dimensions.viewport)
  }

  await page.setViewportSize({ width: 375, height: 812 })
  await page.locator('#laboratory').scrollIntoViewIfNeeded()
  await page.waitForTimeout(1400)
  await page.screenshot({ path: 'test-output/mobile-lab.png' })
  await expect(page.getByRole('button', { name: '放进我的对照组' })).toBeVisible()
  const buttonBox = await page.getByRole('button', { name: '放进我的对照组' }).boundingBox()
  expect(buttonBox?.height).toBeGreaterThanOrEqual(44)
})
