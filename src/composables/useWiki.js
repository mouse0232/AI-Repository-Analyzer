import { ref } from 'vue'
import { useConfigStore } from '../stores/config'
import { buildWikiCompilePrompt, buildWikiQueryPrompt } from '../utils/promptBuilder'

const WIKI_STORAGE_KEY_PREFIX = 'zread-wiki-'

export function useWiki() {
  const configStore = useConfigStore()
  
  const wiki = ref(null)
  const isBuilding = ref(false)
  const buildProgress = ref({
    current: 0,
    total: 0,
    stage: 'idle',
    message: ''
  })
  const error = ref(null)

  function getWikiKey(owner, repo) {
    return `${WIKI_STORAGE_KEY_PREFIX}${owner}-${repo}`
  }

  function loadWiki(owner, repo) {
    try {
      const key = getWikiKey(owner, repo)
      const saved = localStorage.getItem(key)
      if (saved) {
        wiki.value = JSON.parse(saved)
        return wiki.value
      }
    } catch (e) {
      console.error('Failed to load wiki:', e)
    }
    return null
  }

  function saveWiki(owner, repo, wikiData) {
    try {
      const key = getWikiKey(owner, repo)
      localStorage.setItem(key, JSON.stringify(wikiData))
      wiki.value = wikiData
    } catch (e) {
      console.error('Failed to save wiki:', e)
      if (e.name === 'QuotaExceededError') {
        error.value = '本地存储空间不足，Wiki 无法保存'
      }
      throw e
    }
  }

  function clearWiki(owner, repo) {
    const key = getWikiKey(owner, repo)
    localStorage.removeItem(key)
    wiki.value = null
  }

  async function buildWikiFromCode(owner, repo, fileContents, onProgress) {
    isBuilding.value = true
    error.value = null
    buildProgress.value = {
      current: 0,
      total: fileContents.length,
      stage: 'compiling',
      message: '正在编译 Wiki...'
    }

    try {
      const prompt = buildWikiCompilePrompt({ owner, repo }, fileContents)
      
      let accumulatedContent = ''
      
      await callLLMWithStreaming(prompt, (chunk) => {
        accumulatedContent += chunk
        if (onProgress) {
          onProgress(accumulatedContent)
        }
      })

      const wikiData = {
        version: '1.0',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        fileCount: fileContents.length,
        content: accumulatedContent,
        sections: extractWikiSections(accumulatedContent)
      }

      saveWiki(owner, repo, wikiData)
      
      buildProgress.value = {
        current: fileContents.length,
        total: fileContents.length,
        stage: 'done',
        message: 'Wiki 编译完成'
      }

      return wikiData

    } catch (e) {
      error.value = e.message
      console.error('Wiki build failed:', e)
      throw e
    } finally {
      isBuilding.value = false
    }
  }

  async function queryWiki(question, wikiContent, onStream) {
    if (!wikiContent) {
      throw new Error('Wiki 内容为空')
    }

    const prompt = buildWikiQueryPrompt(wikiContent, question)

    let accumulatedContent = ''
    
    await callLLMWithStreaming(prompt, (chunk) => {
      accumulatedContent += chunk
      if (onStream) {
        onStream(accumulatedContent)
      }
    })

    return accumulatedContent
  }

  async function callLLMWithStreaming(prompt, onChunk) {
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
        stream: true,
        temperature: 0.3,
        max_tokens: 8000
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

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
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
                onChunk(content)
              }
            } catch {
              // Ignore parsing errors
            }
          }
        }
      }
    } finally {
      reader.releaseLock()
    }
  }

  function extractWikiSections(content) {
    const sections = []
    const headingRegex = /^(#{1,3})\s+(.+)$/gm
    let match

    while ((match = headingRegex.exec(content)) !== null) {
      sections.push({
        level: match[1].length,
        title: match[2],
        position: match.index
      })
    }

    return sections
  }

  function reset() {
    wiki.value = null
    isBuilding.value = false
    buildProgress.value = {
      current: 0,
      total: 0,
      stage: 'idle',
      message: ''
    }
    error.value = null
  }

  return {
    wiki,
    isBuilding,
    buildProgress,
    error,
    loadWiki,
    saveWiki,
    clearWiki,
    buildWikiFromCode,
    queryWiki,
    reset
  }
}
