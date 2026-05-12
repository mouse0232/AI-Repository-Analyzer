import { ref } from 'vue'
import { useConfigStore } from '../stores/config'
import { fetchFileContent } from '../utils/githubProxy'
import { 
  buildSimpleAnalysisPrompt, 
  buildDeepAnalysisPrompt, 
  buildSummaryPrompt 
} from '../utils/promptBuilder'
import { estimateTokens, canFitInContext } from '../utils/tokenCounter'
import { useWiki } from './useWiki'

export function useAnalyzer() {
  const configStore = useConfigStore()
  const { buildWikiFromCode, loadWiki, wiki: wikiData } = useWiki()
  
  const progress = ref({
    current: 0,
    total: 0,
    stage: 'idle',
    message: '准备中...'
  })
  
  const result = ref('')
  const streamingResult = ref('')
  const error = ref(null)
  const isAnalyzing = ref(false)

  async function analyze(repoInfo, filePaths, mode = 'simple', useWikiMode = false) {
    isAnalyzing.value = true
    error.value = null
    result.value = ''

    try {
      progress.value = {
        current: 0,
        total: filePaths.length,
        stage: 'fetching',
        message: `正在获取文件内容 (0/${filePaths.length})...`
      }

      const fileContents = []
      for (let i = 0; i < filePaths.length; i++) {
        const path = filePaths[i]
        try {
          const content = await fetchFileContent(
            repoInfo.owner, 
            repoInfo.repo, 
            path, 
            configStore.github.token
          )
          fileContents.push({ path, content })
          progress.value = {
            current: i + 1,
            total: filePaths.length,
            stage: 'fetching',
            message: `正在获取文件内容 (${i + 1}/${filePaths.length})...`
          }
        } catch (e) {
          console.warn(`Failed to fetch ${path}:`, e.message)
        }
      }

      if (fileContents.length === 0) {
        throw new Error('无法获取任何文件内容')
      }

      progress.value = {
        current: 0,
        total: useWikiMode ? 2 : 1,
        stage: 'analyzing',
        message: useWikiMode ? '正在编译 Wiki 知识库...' : '正在分析代码...'
      }

      let wikiContent = null
      
      if (useWikiMode) {
        wikiContent = await buildWikiKnowledge(repoInfo, fileContents)
        
        progress.value = {
          current: 1,
          total: 2,
          stage: 'analyzing',
          message: '正在基于 Wiki 生成文档...'
        }
        
        result.value = await generateDocFromWiki(repoInfo, wikiContent)
      } else if (mode === 'simple') {
        result.value = await analyzeSimple(repoInfo, fileContents)
      } else {
        result.value = await analyzeDeep(repoInfo, fileContents)
      }

      progress.value = {
        current: useWikiMode ? 2 : 1,
        total: useWikiMode ? 2 : 1,
        stage: 'done',
        message: useWikiMode ? 'Wiki 编译和文档生成完成!' : '分析完成!'
      }

    } catch (e) {
      error.value = e.message
      console.error('Analysis failed:', e)
    } finally {
      isAnalyzing.value = false
    }

    return result.value
  }

  async function analyzeSimple(repoInfo, fileContents) {
    const prompt = buildSimpleAnalysisPrompt(repoInfo, fileContents)
    const promptTokens = estimateTokens(prompt)

    const maxContextTokens = 128000
    if (!canFitInContext(promptTokens, 4000, maxContextTokens)) {
      throw new Error('文件内容过多，请减少选择的文件数量')
    }

    const response = await callLLM(prompt)
    return response
  }

  async function analyzeDeep(repoInfo, fileContents) {
    const modules = groupFilesByModule(fileContents)
    const moduleAnalyses = []

    for (let i = 0; i < modules.length; i++) {
      const { module, files } = modules[i]
      
      progress.value = {
        current: i + 1,
        total: modules.length + 1,
        stage: 'analyzing',
        message: `正在分析模块: ${module} (${i + 1}/${modules.length})`
      }

      const prompt = buildDeepAnalysisPrompt(repoInfo, files, module)
      const analysis = await callLLM(prompt)
      moduleAnalyses.push({ module, analysis })
    }

    progress.value = {
      current: modules.length + 1,
      total: modules.length + 1,
      stage: 'analyzing',
      message: '正在生成总结...'
    }

    const summaryPrompt = buildSummaryPrompt(repoInfo, moduleAnalyses)
    const summary = await callLLM(summaryPrompt)
    
    return summary
  }

  async function buildWikiKnowledge(repoInfo, fileContents) {
    let wikiContent = ''
    
    await buildWikiFromCode(
      repoInfo.owner,
      repoInfo.repo,
      fileContents,
      (content) => {
        wikiContent = content
        progress.value = {
          current: 0,
          total: 2,
          stage: 'analyzing',
          message: '正在编译 Wiki 知识库...'
        }
      }
    )
    
    return wikiContent
  }

  async function generateDocFromWiki(repoInfo, wikiContent) {
    const prompt = `基于以下 Wiki 知识库，生成一份用户友好的项目文档。

## 仓库信息
- 名称: ${repoInfo.fullName}
- 描述: ${repoInfo.description || '无'}

## Wiki 知识库

${wikiContent}

## 输出要求

生成包含以下部分的文档：
1. 项目概述
2. 技术栈
3. 架构设计
4. 核心模块
5. 快速开始
6. API 文档（如有）

要求简洁清晰，适合新开发者快速上手。
`

    return await callLLM(prompt)
  }

  function groupFilesByModule(fileContents) {
    const moduleMap = new Map()

    for (const file of fileContents) {
      const parts = file.path.split('/')
      const module = parts.length > 1 ? parts[0] : '根目录'
      
      if (!moduleMap.has(module)) {
        moduleMap.set(module, [])
      }
      moduleMap.get(module).push(file)
    }

    return Array.from(moduleMap.entries())
      .map(([module, files]) => ({ module, files }))
      .sort((a, b) => b.files.length - a.files.length)
  }

  async function callLLM(prompt, onStream) {
    const { baseUrl, apiKey, modelName } = configStore.llm

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: modelName,
        messages: [
          { role: 'user', content: prompt }
        ],
        stream: !!onStream,
        temperature: 0.3,
        max_tokens: 4000
      })
    })

    if (!response.ok) {
      const errorText = await response.text()
      if (response.status === 401) {
        throw new Error('LLM API 认证失败，请检查 API Key')
      } else if (response.status === 429) {
        throw new Error('LLM API 请求频率过高，请稍后重试')
      } else {
        throw new Error(`LLM API 错误 (${response.status}): ${errorText}`)
      }
    }

    if (onStream && response.body) {
      return await handleStreamingResponse(response, onStream)
    } else {
      const data = await response.json()
      if (data.choices && data.choices[0] && data.choices[0].message) {
        return data.choices[0].message.content
      } else {
        throw new Error('LLM 返回格式异常')
      }
    }
  }

  async function handleStreamingResponse(response, onStream) {
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let fullContent = ''
    let buffer = ''

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim()
            if (data === '[DONE]') continue

            try {
              const parsed = JSON.parse(data)
              const content = parsed.choices?.[0]?.delta?.content || ''
              if (content) {
                fullContent += content
                onStream(fullContent)
              }
            } catch {
              // Ignore parsing errors for incomplete chunks
            }
          }
        }
      }
    } finally {
      reader.releaseLock()
    }

    return fullContent
  }

  function reset() {
    progress.value = {
      current: 0,
      total: 0,
      stage: 'idle',
      message: '准备中...'
    }
    result.value = ''
    streamingResult.value = ''
    error.value = null
    isAnalyzing.value = false
  }

  return {
    progress,
    result,
    streamingResult,
    error,
    isAnalyzing,
    analyze,
    reset
  }
}
