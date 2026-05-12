export function buildSimpleAnalysisPrompt(repoInfo, fileContents) {
  const { owner, repo, fullName, description, language } = repoInfo
  
  return `你是一个专业的代码分析助手。请分析以下 GitHub 仓库并生成结构化的项目文档。

## 仓库信息

- 仓库名称: ${fullName}
- 描述: ${description || '无'}
- 主要语言: ${language}
- 仓库地址: https://github.com/${owner}/${repo}

## 文件列表及内容

以下是该仓库的部分文件内容，请根据这些内容生成项目概述：

${fileContents.map(({ path, content }) => `
### 文件: ${path}

\`\`\`
${content}
\`\`\`
`).join('\n')}

## 输出要求

请用中文生成以下结构的项目文档：

1. **项目概述**: 简要说明项目的主要功能、用途和目标用户
2. **技术栈**: 列出使用的编程语言、框架、库和工具
3. **项目结构**: 分析项目的目录结构和模块划分
4. **核心模块**: 说明核心模块的功能和职责
5. **快速开始**: 简要说明如何安装和运行项目
6. **架构设计**: 描述项目的整体架构和设计模式

要求：
- 使用 Markdown 格式
- 语言简洁清晰
- 如果某些信息无法从代码中确定，请标注"待确认"
- 不要编造不存在的功能或配置
`
}

export function buildDeepAnalysisPrompt(repoInfo, fileContents, currentModule) {
  const { owner, repo, fullName, description, language } = repoInfo
  
  return `你是一个资深的软件架构师和代码分析专家。请深入分析以下 GitHub 仓库的特定模块。

## 仓库信息

- 仓库名称: ${fullName}
- 描述: ${description || '无'}
- 主要语言: ${language}
- 仓库地址: https://github.com/${owner}/${repo}

## 当前分析模块: ${currentModule}

以下是该模块包含的文件内容：

${fileContents.map(({ path, content }) => `
### 文件: ${path}

\`\`\`
${content}
\`\`\`
`).join('\n')}

## 输出要求

请用中文生成以下结构的详细分析报告：

1. **模块概述**: 该模块的主要职责和在项目中的角色
2. **核心类/函数**: 列出并说明关键的类和函数
3. **数据流**: 描述数据在该模块中的流转过程
4. **依赖关系**: 该模块依赖的外部模块和库
5. **设计模式**: 识别并说明使用的设计模式
6. **接口定义**: 该模块对外暴露的 API 或接口
7. **潜在问题**: 代码中的坏味道、技术债务或优化建议

要求：
- 使用 Markdown 格式
- 深入分析代码逻辑，而非仅描述表面功能
- 提供具体的代码示例支持你的分析
- 对复杂逻辑提供流程图或调用链说明
`
}

export function buildSummaryPrompt(repoInfo, moduleAnalyses) {
  const { owner, repo, fullName, description, language } = repoInfo
  
  return `你是一个资深的软件架构师。请根据以下各模块的分析结果，生成一份完整的项目技术文档。

## 仓库信息

- 仓库名称: ${fullName}
- 描述: ${description || '无'}
- 主要语言: ${language}
- 仓库地址: https://github.com/${owner}/${repo}

## 各模块分析结果

${moduleAnalyses.map(({ module, analysis }) => `
### 模块: ${module}

${analysis}
`).join('\n')}

## 输出要求

请生成一份完整的项目技术文档，包含以下部分：

1. **项目概述**: 整体功能定位、目标用户、解决的痛点
2. **技术栈**: 所有使用的技术、框架、库
3. **架构设计**: 整体架构图（用文字描述）、分层设计、模块间关系
4. **核心模块**: 每个模块的职责和相互协作方式
5. **数据流**: 关键业务流程的数据流转
6. **设计模式**: 项目中使用的主要设计模式
7. **API 文档**: 对外暴露的主要接口（如有）
8. **部署指南**: 如何构建和部署项目
9. **开发指南**: 如何本地开发、测试、调试
10. **未来优化建议**: 基于代码分析的技术改进建议

要求：
- 使用 Markdown 格式
- 结构清晰，层次分明
- 综合各模块分析结果，避免简单堆砌
- 对不确定的内容标注"待确认"
`
}

export function buildWikiCompilePrompt(repoInfo, fileContents) {
  const { owner, repo, fullName, description, language } = repoInfo
  
  return `你是一个专业的代码知识库编译助手。请将以下 GitHub 仓库的源代码编译成结构化的 Wiki 知识库。

## 仓库信息

- 仓库名称: ${fullName}
- 描述: ${description || '无'}
- 主要语言: ${language}
- 仓库地址: https://github.com/${owner}/${repo}

## 源代码文件

以下是该仓库的源代码文件：

${fileContents.map(({ path, content }) => `
### 文件: ${path}

\`\`\`
${content.substring(0, 2000)}${content.length > 2000 ? '\n... (文件过长，已截断)' : ''}
\`\`\`
`).join('\n')}

## 编译要求

请将代码编译成以下结构的 Wiki 知识库：

# ${fullName} Wiki

## 项目概述
- 项目的主要功能和用途
- 目标用户和使用场景
- 核心价值和解决的问题

## 技术栈
- 编程语言和版本
- 主要框架和库
- 构建工具和部署方式
- 关键依赖及其作用

## 架构设计
- 整体架构描述
- 目录结构和模块划分
- 模块间的依赖关系
- 数据流和控制流

## 核心模块详解

对于每个主要模块：
### 模块名: [模块名称]
- 职责和定位
- 核心类和函数
- 输入输出接口
- 与其他模块的关系

## API 参考
- 对外暴露的主要 API
- 接口定义和参数说明
- 使用示例

## 关键概念
- 项目中的核心概念和术语
- 设计模式和架构模式
- 业务逻辑和数据模型

## 开发指南
- 本地开发环境搭建
- 构建和运行步骤
- 测试方法
- 贡献指南

## 依赖关系图
- 外部依赖清单
- 内部模块依赖
- 可选依赖和必需依赖

要求：
- 使用 Markdown 格式
- 内容精炼，提取关键信息而非逐行解释代码
- 用结构化的方式组织知识，便于后续查询
- 对于不确定的内容标注"待确认"
- 避免冗余，保持 Wiki 的紧凑性（目标是原始代码 token 的 20-30%）
`
}

export function buildWikiQueryPrompt(wikiContent, question) {
  return `你是一个代码知识库问答助手。基于以下 Wiki 知识库内容，回答用户的问题。

## Wiki 知识库

${wikiContent}

## 用户问题

${question}

## 回答要求

- 基于 Wiki 内容回答，不要编造不存在的信息
- 如果 Wiki 中没有相关信息，明确说明"Wiki 中未包含此信息"
- 回答要简洁准确，直接回答问题
- 如需引用代码示例，从 Wiki 中提取相关片段
- 如果问题超出 Wiki 范围，建议用户补充源代码后重新编译 Wiki
`
}
