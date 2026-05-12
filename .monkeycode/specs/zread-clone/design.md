# Zread Clone - 无服务器代码分析平台

Feature Name: zread-clone
Updated: 2026-05-12

## Description

基于 Cloudflare Pages + Workers 的无服务器 GitHub 仓库分析工具。用户配置自己的大模型 API，在网页中输入 GitHub 仓库链接，自选分析范围后生成结构化项目文档。支持简单/深度两种分析模式，使用 localStorage 本地缓存分析历史，无需任何服务端存储。

## Architecture

```mermaid
graph TB
    subgraph "用户浏览器"
        A[Vue 3 前端应用]
        B[localStorage 缓存层]
    end
    
    subgraph "Cloudflare Pages"
        C[静态资源托管]
    end
    
    subgraph "Cloudflare Workers"
        D[GitHub API 代理]
        E[文件筛选建议]
        F[大文件分块处理]
    end
    
    subgraph "外部服务"
        G[GitHub REST API]
        H[用户配置的 LLM API]
    end
    
    A -->|请求| C
    C -->|路由| A
    A -->|代理请求| D
    A -->|AI 分析| H
    D -->|转发| G
    G -->|响应| D
    D -->|返回| A
    E -->|辅助| A
    F -->|辅助| A
    A -->|读写| B
    
    style A fill:#42b883
    style D fill:#f38020
    style H fill:#e25a1b
```

### 整体架构说明

前端部署在 Cloudflare Pages，Workers 作为辅助层处理 GitHub API 代理、文件筛选和大文件分块。所有 AI 调用直接走前端到用户配置的 LLM API，不经过 Workers。localStorage 负责本地缓存。

## Components and Interfaces

### 1. 前端组件结构

```
src/
├── views/
│   ├── HomeView.vue           # 首页：仓库输入 + 历史记录
│   ├── ConfigView.vue         # 配置页：LLM + GitHub Token
│   ├── TreeView.vue           # 文件树选择页
│   ├── AnalyzingView.vue      # 分析进度页
│   └── DocView.vue            # 文档展示 + AI 问答
├── components/
│   ├── FileTree.vue           # 可勾选的文件树组件
│   ├── ConfigForm.vue         # LLM/GitHub 配置表单
│   ├── MarkdownRenderer.vue   # Markdown 渲染组件
│   ├── ChatPanel.vue          # AI 问答对话面板
│   ├── TocSidebar.vue         # 目录导航侧边栏
│   └── HistoryList.vue        # 历史记录列表
├── composables/
│   ├── useGitHub.js           # GitHub API 交互逻辑
│   ├── useLLM.js              # 大模型调用逻辑
│   ├── useLocalStorage.js     # 本地缓存逻辑
│   └── useAnalyzer.js         # 文件分析编排逻辑
├── utils/
│   ├── githubProxy.js         # Workers 代理请求封装
│   ├── tokenCounter.js        # Token 估算工具
│   ├── promptBuilder.js       # AI 提示词构建
│   └── fileFilter.js          # 文件类型过滤
└── stores/
    └── config.js              # Pinia 配置状态管理
```

### 2. Cloudflare Workers 接口

**Endpoint: `/api/github/*`**

| 方法 | 路径 | 功能 |
|------|------|------|
| GET | `/api/github/repos/:owner/:repo` | 获取仓库基本信息 |
| GET | `/api/github/repos/:owner/:repo/git/trees/:sha` | 获取文件树 |
| GET | `/api/github/repos/:owner/:repo/contents/:path` | 获取单个文件内容 |
| POST | `/api/github/suggest-files` | 获取智能文件筛选建议 |

**请求头传递**: Workers 将前端传入的 `Authorization` 头透传给 GitHub API，若未携带则使用未认证模式。

**速率限制预判**: Workers 在响应头中返回 `X-RateLimit-Remaining`，前端据此判断剩余请求次数。

### 3. LLM API 接口

使用 OpenAI 兼容格式：

```javascript
POST {user_config.base_url}/chat/completions

{
  "model": user_config.model_name,
  "messages": [...],
  "stream": true  // 支持流式输出
}
```

## Data Models

### 用户配置 (localStorage key: `zread-config`)

```typescript
interface UserConfig {
  llm: {
    baseUrl: string;      // e.g. "https://api.openai.com/v1"
    apiKey: string;
    modelName: string;    // e.g. "gpt-4o"
  };
  github?: {
    token: string;        // 可选，未配置时走未认证模式
  };
}
```

### 分析历史 (localStorage key: `zread-history`)

```typescript
interface AnalysisRecord {
  id: string;             // uuid
  repo: {
    owner: string;
    repo: string;
    fullName: string;     // "owner/repo"
    description: string;
    language: string;
    stars: number;
  };
  mode: 'simple' | 'deep';
  selectedFiles: string[]; // 用户勾选的文件路径列表
  document: string;        // 生成的 Markdown 文档
  createdAt: number;       // timestamp
}
```

### 文件树节点

```typescript
interface TreeNode {
  path: string;
  name: string;
  type: 'file' | 'dir';
  sha: string;
  size: number;           // 文件大小（字节）
  children?: TreeNode[];  // 目录节点才有
  checked: boolean;       // 是否被用户勾选
}
```

## Correctness Properties

1. **配置持久化**: 用户配置写入 localStorage 后，刷新页面必须保持
2. **文件树完整性**: 获取的文件树必须包含仓库所有非忽略路径
3. **分析结果一致性**: 同一组文件 + 同一模型 = 相同文档（确定性假设）
4. **本地缓存隔离**: 每个仓库的分析记录独立存储，互不覆盖
5. **Workers 代理透明性**: Workers 返回的 GitHub 响应必须与直接调用一致

## Error Handling

| 错误场景 | 处理策略 |
|---------|---------|
| GitHub API 403 速率限制 | 前端提示"接近未认证限制（60次/小时），建议配置 GitHub Token"，暂停请求 |
| GitHub API 404 仓库不存在 | 提示用户检查仓库链接是否正确 |
| LLM API 401 认证失败 | 提示用户检查 API Key 是否正确 |
| LLM API 429 速率限制 | 提示用户模型配额不足，等待后重试 |
| localStorage 空间不足 | 提示用户清理旧记录，提供一键清理功能 |
| Workers 网络超时 | 重试 3 次，仍失败则提示网络问题 |
| 文件内容过大超过模型上下文窗口 | 自动分批分析，在前端展示分批进度 |
| 用户未勾选任何文件 | 阻止开始分析，提示至少选择一个文件 |

### 速率限制预判逻辑

```javascript
// 前端维护计数器 + Workers 返回的 X-RateLimit-Remaining
function checkRateLimit(remaining: number): boolean {
  if (remaining <= 10) {
    showWarning('GitHub API 剩余请求次数较少，建议配置 Token 避免被限制');
    return false;
  }
  return true;
}
```

## Test Strategy

### 单元测试

| 模块 | 测试内容 |
|------|---------|
| `tokenCounter` | 估算文本 token 数量的准确性 |
| `fileFilter` | 过滤规则正确排除 node_modules 等路径 |
| `promptBuilder` | 简单/深度模式生成正确的提示词结构 |
| `githubProxy` | Workers 代理转发和响应解析 |

### 集成测试

| 场景 | 测试内容 |
|------|---------|
| 完整分析流程 | 输入仓库 -> 选择文件 -> 分析 -> 展示文档 |
| 本地缓存 | 分析后刷新页面，历史记录正确显示 |
| 配置持久化 | 修改配置后刷新，配置保持不变 |
| Workers 代理 | 模拟 GitHub API 响应，验证代理正确转发 |

### E2E 测试（可选）

使用 Playwright 测试核心用户流程：配置 LLM -> 输入仓库 -> 选择文件 -> 查看分析结果。

## References

[^1]: Cloudflare Pages 部署文档 - https://developers.cloudflare.com/pages/
[^2]: Cloudflare Workers 开发指南 - https://developers.cloudflare.com/workers/
[^3]: OpenAI API 兼容格式 - https://platform.openai.com/docs/api-reference/chat
[^4]: GitHub REST API 文档 - https://docs.github.com/rest
[^5]: Vue 3 组合式 API - https://vuejs.org/guide/extras/composition-api-faq.html
