# UltraScale Playbook 交互式阅读批注器

将 `docs/` 目录下的 Markdown 内容渲染为可交互 HTML，支持高亮、总结与 Markdown 批注，批注显示在右侧栏。

## 功能

- 渲染 Part 1–5 与完整版文档（公式、代码块、图片、编者注）
- 选中正文后可添加：**高亮** / **总结** / **批注**
- 批注内容支持 Markdown，实时预览
- 右侧批注栏按正文位置排序，点击可跳转
- 数据自动保存到浏览器 `localStorage`
- 支持导出 / 导入 JSON 备份

## 快速开始

```bash
cd ultrascale-playbook-zh/viewer
npm install
npm run dev
```

浏览器打开终端显示的地址（默认 `http://localhost:5173`）。

## 构建预览

```bash
npm run build
npm run preview
```

## 使用说明

1. 左侧切换文档与目录
2. 在中间正文选中文字，弹出工具栏
3. 选择高亮颜色，或添加「总结」「批注」
4. 右侧编辑批注内容（支持 `**粗体**`、列表、公式等 Markdown）
5. 点击「导出」备份全部批注；「导入」可合并或覆盖

## 技术栈

- Vite + React + TypeScript
- react-markdown + remark-gfm + remark-math + rehype-katex
- Text Quote Selector 文本锚定
- localStorage 持久化

## 注意事项

- 代码块与公式区域内的文字暂不支持批注
- 文档更新后，部分旧批注可能无法匹配（会显示提示）
- 批注与原始 `.md` 文件分离，不会修改源文档
