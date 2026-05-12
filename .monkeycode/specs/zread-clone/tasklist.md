# Implementation Task List

## Phase 1: 项目初始化

- [x] 1.1 使用 Vite 创建 Vue 3 项目
- [x] 1.2 配置项目依赖（Vue Router, Pinia, markdown-it, highlight.js 等）
- [x] 1.3 搭建基础路由结构（首页、配置页、文件树页、分析页、文档页）
- [x] 1.4 配置自定义 CSS 样式（轻量级方案，不使用 Tailwind）

## Phase 2: 配置管理

- [x] 2.1 实现 LLM 配置表单（Base URL、API Key、Model Name）
- [x] 2.2 实现 GitHub Token 可选配置
- [x] 2.3 实现配置持久化到 localStorage
- [x] 2.4 实现 LLM 连接测试功能

## Phase 3: Workers 开发

- [x] 3.1 创建 Cloudflare Workers 项目
- [x] 3.2 实现 GitHub API 代理路由（仓库信息、文件树、文件内容）
- [x] 3.3 实现速率限制响应头透传
- [ ] 3.4 部署 Workers 并获取 URL（需要用户手动执行 wrangler deploy）

## Phase 4: GitHub API 集成

- [x] 4.1 实现仓库 URL 解析（提取 owner/repo）
- [x] 4.2 实现仓库基本信息获取
- [x] 4.3 实现文件树获取和展示
- [x] 4.4 实现文件类型过滤（排除 node_modules 等）

## Phase 5: 文件树组件

- [ ] 5.1 实现可勾选的树形文件列表
- [ ] 5.2 实现目录全选/取消全选联动
- [ ] 5.3 实现默认排除路径高亮
- [ ] 5.4 实现已选文件数量统计

## Phase 6: 分析引擎

- [x] 6.1 实现简单分析模式的提示词构建
- [x] 6.2 实现深度分析模式的提示词构建
- [x] 6.3 实现文件内容批量获取
- [x] 6.4 实现 token 估算和分批逻辑
- [x] 6.5 实现分析进度展示

## Phase 7: LLM 调用

- [x] 7.1 实现 OpenAI 兼容格式的 API 调用
- [x] 7.2 实现流式输出展示
- [x] 7.3 实现错误处理（401、429、超时等）

## Phase 8: 文档展示

- [ ] 8.1 实现 Markdown 渲染组件
- [ ] 8.2 实现代码语法高亮
- [ ] 8.3 实现左侧目录导航侧边栏
- [ ] 8.4 实现点击目录滚动到对应位置
- [ ] 8.5 实现复制文档和导出 Markdown 功能

## Phase 9: AI 问答

- [ ] 9.1 实现对话界面布局
- [ ] 9.2 实现问答上下文构建（文档内容作为上下文）
- [ ] 9.3 实现问答历史展示
- [ ] 9.4 实现流式回答展示

## Phase 10: 本地缓存

- [x] 10.1 实现分析历史保存到 localStorage
- [x] 10.2 实现历史记录列表展示
- [x] 10.3 实现点击历史记录加载文档
- [x] 10.4 实现删除历史记录功能
- [x] 10.5 实现存储空间不足提示

## Phase 11: 样式优化

- [ ] 11.1 统一全局样式和主题
- [ ] 11.2 优化移动端响应式布局
- [ ] 11.3 优化加载状态和过渡动画
- [ ] 11.4 优化错误提示 UI

## Phase 12: 部署

- [x] 12.1 配置 Cloudflare Pages 部署
- [x] 12.2 配置 Workers 自定义域名（可选）
- [x] 12.3 创建部署文档

## Phase 13: LLM Wiki 技术集成

- [x] 13.1 实现 useWiki composable（Wiki 构建、存储、查询）
- [x] 13.2 添加 Wiki 编译和查询提示词
- [x] 13.3 修改 useAnalyzer 集成 Wiki 流程
- [x] 13.4 修改 TreeView 添加 Wiki 模式选项
- [x] 13.5 修改 ChatPanel 基于 Wiki 问答
- [x] 13.6 添加 Wiki 相关单元测试
