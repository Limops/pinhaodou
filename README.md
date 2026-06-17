# open-pinhaodou

拼好豆 **拼豆图纸生成器** — Vite + React 开源独立版，对齐主站拼豆模式核心能力。

- 仓库：[github.com/Limops/pinhaodou](https://github.com/Limops/pinhaodou)
- 在线完整版：[xiaodaiyang.top](https://xiaodaiyang.top)
- QQ 技术群：**912478707**

## 功能

- 图片上传 / 拖放 → 智能像素化
- MARD 等多店家色号映射
- 颜色合并、杂色排除
- 导出带色号图纸 PNG
- 导出采购清单
- 全部在浏览器本地运算，无登录、无次数限制

## 技术架构

```
open-pinhaodou/
├── src/
│   ├── components/          # React UI
│   ├── hooks/               # usePerlerPipeline
│   ├── perler/              # 色板构建
│   └── styles/workbench.css
└── vite.config.ts           # @core → ../src（复用主站算法）
```

| 层 | 说明 |
|---|---|
| UI | React 19 工作台 |
| 引擎 | 复用主站 `pixelation` / `imageDownloader` 等 utils |
| 样式 | 独立 CSS，无 Tailwind 依赖 |

## 开发

```bash
cd open-pinhaodou
npm install
npm run dev
```

访问 `http://localhost:5174`

## 构建

```bash
npm run build
npm run preview
```

静态产物在 `dist/`，可部署到任意静态托管。

## 与主站关系

- **本仓库**：拼豆模式开源版（图纸 + 采购清单）
- **主站**：完整功能（编辑、专心制作、敲豆模具等）
