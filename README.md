# Zread Clone

基于 Cloudflare Pages + Workers 的无服务器 GitHub 仓库分析工具。用户配置自己的大模型 API，输入 GitHub 仓库链接后，自选分析范围，AI 自动生成结构化项目文档。

## 特性

- 无服务器架构：前端部署在 Cloudflare Pages，Workers 提供 GitHub API 代理
- 自带模型：用户配置任意 OpenAI 兼容的大模型 API
- 本地缓存：分析历史存储在浏览器 localStorage，无服务端存储
- 灵活分析：支持简单分析（快速概要）和深度分析（逐模块详细分析）
- 文件树选择：用户可手动勾选要分析的文件和目录
- AI 问答：基于生成文档进行智能问答
- 流式输出：实时展示 AI 生成内容

## 技术栈

- **前端**: Vue 3 + Vite + Vue Router + Pinia
- **Markdown**: markdown-it + highlight.js
- **后端**: Cloudflare Workers (GitHub API 代理)
- **部署**: Cloudflare Pages + Workers
- **测试**: Vitest

## 快速开始

### 1. 安装依赖

```bash
npm install
cd workers && npm install && cd ..
```

### 2. 本地开发

```bash
# 启动 Workers (端口 8787)
cd workers
npm run dev

# 另开终端，启动前端 (端口 5173)
npm run dev
```

### 3. 构建

```bash
npm run build
```

### 4. 测试

```bash
npm run test:run
```

## 部署指南

### 部署 Cloudflare Workers

```bash
cd workers
wrangler login
wrangler deploy
```

部署成功后获取 Workers URL，例如：`https://zread-clone-github-proxy.your-subdomain.workers.dev`

### 部署 Cloudflare Pages

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. 进入 Pages > Create a project
3. 连接你的 Git 仓库
4. 配置构建设置：
   - Build command: `npm run build`
   - Build output directory: `dist`
5. 设置环境变量：
   - `VITE_WORKERS_URL`: 你的 Workers URL
6. 点击 Deploy

### 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `VITE_WORKERS_URL` | Workers 代理 URL | `http://localhost:8787` |

复制 `.env.example` 为 `.env` 并修改：

```bash
cp .env.example .env
```

## 使用流程

1. **配置 LLM API**: 访问 `/config` 页面，填入 API Base URL、API Key 和 Model Name
2. **输入仓库链接**: 在首页输入 GitHub 仓库 URL
3. **选择分析范围**: 在文件树中勾选要分析的文件和目录
4. **选择分析模式**:
   - 简单分析：快速生成项目概要
   - 深度分析：逐模块详细分析
5. **查看文档**: 分析完成后查看生成的结构化文档
6. **AI 问答**: 在文档页面底部进行智能问答

## 项目结构

```
├── src/
│   ├── views/              # 页面视图
│   │   ├── HomeView.vue    # 首页 + 历史记录
│   │   ├── ConfigView.vue  # 配置页
│   │   ├── TreeView.vue    # 文件树选择
│   │   ├── AnalyzingView.vue # 分析进度
│   │   └── DocView.vue     # 文档展示 + AI 问答
│   ├── components/         # 可复用组件
│   │   ├── FileTree.vue    # 文件树
│   │   ├── MarkdownRenderer.vue
│   │   ├── TocSidebar.vue  # 目录导航
│   │   ├── ChatPanel.vue   # AI 问答
│   │   └── HistoryList.vue # 历史记录
│   ├── composables/        # 组合式函数
│   │   ├── useGitHub.js    # GitHub API
│   │   ├── useAnalyzer.js  # 分析引擎
│   │   ├── useLocalStorage.js # 本地缓存
│   │   └── useLLM.js       # LLM 调用
│   ├── utils/              # 工具函数
│   │   ├── githubProxy.js  # Workers 代理封装
│   │   ├── urlParser.js    # URL 解析
│   │   ├── fileFilter.js   # 文件过滤
│   │   ├── promptBuilder.js # 提示词构建
│   │   └── tokenCounter.js # Token 估算
│   └── stores/             # Pinia 状态管理
│       └── config.js       # 配置存储
├── workers/
│   └── src/
│       └── index.js        # Workers 主逻辑
└── .monkeycode/
    └── specs/
        └── zread-clone/    # 需求与设计文档
```

## GitHub API 限制

- 未认证模式：60 次/小时
- 认证模式（配置 Token）：5000 次/小时

当接近限制时，系统会提示配置 GitHub Token。

## 许可证

MIT
