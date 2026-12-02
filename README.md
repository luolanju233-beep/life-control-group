# 人生对照组

把模糊的人生结论变成低成本的小实验。一个本地优先、无需账号的自我观察工具。

![CI](https://github.com/luolanju233-beep/life-control-group/actions/workflows/ci.yml/badge.svg)

## 为什么做这个？

脑海里的结论，有时只是疲惫、旧经验和一次偶然共同签发的临时命令。人生对照组不替用户判断人生，而是邀请人们在下结论之前，留下一个反证的机会。

项目附有一篇原创短文《未来的你，为什么总是缺席？》：现在的你常常替所有未来的自己签字，而成熟也许不是更果断，是不再让现在这一票冒充全体一致。

## 功能

- 6 个手工设计的小实验，覆盖关系边界、行动勇气和精力节奏。
- D3 力导向互动星图，支持鼠标、触摸和键盘选择。
- 记录原念头、确信程度与预测，再填写实际观察和结论。
- 使用 `localStorage` 保存记录，刷新页面后仍然保留。
- 实验记录与短文均可导出为真实 Markdown 文件。
- 响应式布局、可见焦点、减少动态效果偏好和表单校验。
- 无账号、无远程 API、无分析服务、无外部资源请求。

## 本地运行

需要 Node.js 22.12 或更高版本。

```bash
npm ci
npm run dev
```

打开终端显示的本地地址。生产构建与预览：

```bash
npm run build
npm run preview
```

## 测试与发布检查

```bash
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright 测试覆盖：空表单校验、开始实验、刷新持久化、保存观察、删除与取消删除、两种 Markdown 下载、导航与星图键盘操作、减少动态效果偏好，以及 375 / 768 / 1024 / 1440 px 横向溢出检查。未启动服务器时，测试会自动启动 Vite，结束后自动关闭。

GitHub Actions 在 `main` 分支推送和拉取请求时执行相同检查，并在失败时保留浏览器诊断文件。

## 数据与边界

- 记录只保存在当前浏览器，键名为 `life-control-group:journal:v1`。
- 清除浏览器数据会删除记录；不同浏览器与设备之间不会同步。
- 实验内容是固定的人工策划模板，不会伪装成 AI 个性化分析。
- 工具用于日常自我观察，不替代医疗、心理咨询或专业危机支持。

## 项目结构

```text
src/
  components/Constellation.tsx  # D3 星图与键盘交互
  components/JournalItem.tsx    # 观察、结论与删除确认
  data/experiments.ts           # 六个实验的内容
  hooks/useLocalJournal.ts      # 带类型校验的本地持久化
  lib/download.ts               # Markdown 导出
  lib/essay.ts                  # 原创短文
  App.tsx                       # 页面与核心流程
  App.css                       # 组件与响应式样式
tests/lab.spec.ts               # Playwright 端到端测试
.github/workflows/ci.yml        # 持续集成
```

技术栈：React、TypeScript、Vite、Tailwind CSS 基础层、D3 Force、Lucide 图标、Playwright。

## 许可证

[MIT](LICENSE)
