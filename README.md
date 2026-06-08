# UltraScale Playbook 中文翻译

《The UltraScale Playbook》中文译本，附带编者注解，并集成交互式 HTML 阅读批注器。

![封面速查](./misc/image%200.png)

## 项目来源

基于 [pprp/ultrascale-playbook-zh](https://github.com/pprp/ultrascale-playbook-zh) 维护，新增 `viewer/` 阅读批注功能。

## 仓库结构

```
docs/          # Markdown 文稿（Part 1–5 + 完整版）
viewer/        # 交互式阅读批注器
misc/          # 图片资源
utils/         # Markdown 预处理脚本
build.sh       # 生成 PDF
metadata.yaml  # Pandoc 书籍配置
```

## 快速开始：阅读批注器

```bash
cd viewer
npm install
npm run dev
```

支持高亮、总结、Markdown 批注，详见 [viewer/README.md](./viewer/README.md)。

## CheatSheet

![](./misc/image%204.png)
![](./misc/image%205.png)
![](./misc/image%206.png)
![](./misc/image%207.png)
![](./misc/image%208.png)
![](./misc/image%209.png)
![](./misc/image%2010.png)

## 生成 PDF

```bash
./build.sh
```

依赖 Pandoc + XeLaTeX，详细说明见 [docs/markdown-转-pdf指南.md](./docs/markdown-转-pdf指南.md)。

## 版权与引用

译本用于学习交流；《The UltraScale Playbook》原文保留原有版权。

```
@misc{ultrascale_playbook,
      title={The Ultra-Scale Playbook: Training LLMs on GPU Clusters},
      author={Nouamane Tazi, Ferdinand Mom, Haojun Zhao, Phuc Nguyen, Mohamed Mekkouri, Leandro Werra, Thomas Wolf},
      year={2025},
}
```
