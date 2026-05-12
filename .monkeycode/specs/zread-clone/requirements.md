# Requirements Document

## Introduction

开发 zread.ai 的无服务器克隆版本，使用 Cloudflare Pages + Workers 部署，用户自带大模型 API，无需数据库。核心功能：输入 GitHub 仓库链接，用户自选分析范围，AI 生成结构化项目文档并支持 AI 问答。

## Glossary

- **系统**: 基于 Cloudflare Pages + Workers 的前端应用
- **用户**: 使用该系统分析 GitHub 仓库的开发者
- **LLM Provider**: 用户提供的大语言模型 API（兼容 OpenAI 接口）
- **分析范围**: 用户在文件树中手动勾选的要分析的目录和文件
- **Workers**: Cloudflare Workers，负责文件筛选建议、GitHub API 代理、大文件分块等辅助功能
- **本地缓存**: 使用浏览器 localStorage 存储用户分析历史，不使用任何服务端存储

## Requirements

### Requirement 1: 用户配置大模型

**User Story:** AS 用户，I want 在系统中配置自己的大模型 API 信息，so that 我可以使用自己的模型额度进行分析

#### Acceptance Criteria

1. WHEN 用户首次访问系统，系统 SHALL 展示配置页面，要求输入 API Base URL、API Key、Model Name
2. WHILE 配置信息存储在 localStorage 中，系统 SHALL 在后续访问时自动加载已保存的配置
3. WHEN 用户点击 "测试连接" 按钮，系统 SHALL 向配置的 API 发送一个简单请求并展示是否成功
4. WHEN 用户修改配置信息，系统 SHALL 立即保存更新到 localStorage

### Requirement 2: 输入 GitHub 仓库链接

**User Story:** AS 用户，I want 输入任意 GitHub 仓库的链接，so that 我可以开始分析该仓库

#### Acceptance Criteria

1. WHEN 用户在首页输入框中粘贴 GitHub 仓库 URL，系统 SHALL 解析出 owner 和 repo 名称
2. IF 输入的 URL 格式无效，系统 SHALL 提示用户输入正确的 GitHub 仓库链接
3. WHEN 解析成功，系统 SHALL 通过 Workers 代理获取仓库基本信息（名称、描述、语言、star 数）
4. WHEN 系统检测到 GitHub API 未认证模式请求次数接近 60 次/小时限制，系统 SHALL 提前提示用户配置 GitHub Token
5. WHEN 用户在配置面板中输入 GitHub Token，系统 SHALL 在后续请求中使用该 Token 进行认证

### Requirement 3: 展示文件树并让用户选择分析范围

**User Story:** AS 用户，I want 看到仓库的文件树结构并手动勾选要分析的文件和目录，so that 我可以控制分析的范围和 token 消耗

#### Acceptance Criteria

1. WHEN 仓库基本信息加载完成，系统 SHALL 获取并展示仓库的完整文件树
2. WHILE 文件树展示时，系统 SHALL 默认排除常见无需分析的路径（node_modules、dist、build、.git、vendor 等）
3. WHEN 用户勾选或取消勾选目录，系统 SHALL 自动勾选或取消该目录下的所有子项
4. WHEN 用户点击 "开始分析" 按钮，系统 SHALL 收集所有已勾选的文件路径
5. IF 用户未勾选任何文件，系统 SHALL 提示用户至少选择一个文件或目录

### Requirement 4: 调用大模型分析选中的文件

**User Story:** AS 用户，I want 选择简单分析或深度分析模式并调用大模型分析文件，so that 我可以根据需求在速度和详细程度之间权衡

#### Acceptance Criteria

1. WHEN 用户确认分析范围，系统 SHALL 提供"简单分析"和"深度分析"两个选项
2. WHEN 用户选择"简单分析"，系统 SHALL 快速生成项目概要文档（适合小至中型仓库，耗时短）
3. WHEN 用户选择"深度分析"，系统 SHALL 逐模块详细分析并生成分层文档（适合大型仓库，耗时长但更详细）
4. WHEN 分析模式确认后，系统 SHALL 通过 Workers 代理批量获取选中文件的内容
5. IF 单个文件大小超过 100KB，Workers SHALL 对文件进行分块处理并标记
6. WHEN 文件内容准备完毕，系统 SHALL 构建提示词并调用用户配置的大模型 API
7. IF 文件总 token 数超过模型上下文窗口限制，系统 SHALL 分批调用并汇总结果
8. WHEN 分析进行中，系统 SHALL 展示实时进度（当前分析文件数/总文件数）
9. WHEN 分析完成，系统 SHALL 在文档页面展示生成的结构化文档

### Requirement 5: 展示生成的项目文档

**User Story:** AS 用户，I want 以单栏文档加侧边栏目录的布局查看 AI 生成的项目文档，so that 我可以快速理解项目结构

#### Acceptance Criteria

1. WHEN 文档生成完毕，系统 SHALL 以 Markdown 格式渲染并展示在单栏主内容区
2. WHILE 文档页面展示时，系统 SHALL 在左侧提供目录导航侧边栏
3. WHEN 文档包含代码块，系统 SHALL 对代码进行语法高亮
4. WHEN 用户点击 "复制文档" 按钮，系统 SHALL 将文档内容复制到剪贴板
5. WHEN 用户点击 "导出为 Markdown" 按钮，系统 SHALL 下载文档为 .md 文件
6. WHEN 用户在侧边栏点击目录项，系统 SHALL 滚动到文档对应位置

### Requirement 6: AI 问答功能

**User Story:** AS 用户，I want 对已生成的项目文档进行 AI 问答，so that 我可以深入理解代码细节

#### Acceptance Criteria

1. WHEN 文档页面展示完毕，系统 SHALL 提供 AI 对话输入框
2. WHEN 用户提交问题，系统 SHALL 将文档内容作为上下文，连同用户问题一起发送给大模型
3. WHILE AI 回答生成中，系统 SHALL 展示加载状态
4. WHEN 回答生成完毕，系统 SHALL 在对话界面中展示问答历史

### Requirement 7: 本地缓存分析历史

**User Story:** AS 用户，I want 系统保存我的分析历史记录到本地，so that 我可以快速查看之前分析过的仓库

#### Acceptance Criteria

1. WHEN 一次分析任务完成，系统 SHALL 将仓库信息、分析范围、生成的文档保存到 localStorage
2. WHEN 用户访问首页，系统 SHALL 展示最近分析过的仓库列表
3. WHEN 用户点击历史记录中的仓库，系统 SHALL 加载并展示之前生成的文档
4. IF localStorage 空间不足，系统 SHALL 提示用户清理旧记录
5. WHEN 用户点击 "删除" 按钮，系统 SHALL 从 localStorage 中移除对应的分析记录

### Requirement 8: Workers 辅助功能

**User Story:** AS 系统开发者，I want Workers 提供 GitHub API 代理和文件处理辅助，so that 前端可以安全高效地获取仓库数据

#### Acceptance Criteria

1. WHEN 前端请求 GitHub API，Workers SHALL 代理请求并返回响应，避免跨域问题
2. WHEN 前端请求文件树，Workers SHALL 可选地返回智能筛选建议（推荐分析的核心文件列表）
3. IF 请求的文件超过大小限制，Workers SHALL 返回分块后的文件内容
4. WHEN Workers 收到 GitHub API 错误响应，Workers SHALL 将错误信息透传给前端
5. IF Workers 遇到 GitHub 速率限制，Workers SHALL 返回适当的错误码提示前端等待
