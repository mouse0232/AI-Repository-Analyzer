export function estimateTokens(text) {
  if (!text) return 0
  
  const chineseRegex = /[\u4e00-\u9fa5]/g
  const chineseCount = (text.match(chineseRegex) || []).length
  const nonChineseCount = text.length - chineseCount
  
  return Math.ceil(chineseCount * 1.5 + nonChineseCount / 4)
}

export function estimateCodeTokens(code) {
  if (!code) return 0
  
  const lines = code.split('\n')
  let tokens = 0
  
  for (const line of lines) {
    const trimmedLine = line.trim()
    if (trimmedLine.length === 0) continue
    if (trimmedLine.startsWith('//') || trimmedLine.startsWith('#')) {
      tokens += estimateTokens(trimmedLine) * 0.8
    } else {
      tokens += estimateTokens(trimmedLine) * 1.2
    }
  }
  
  return Math.ceil(tokens)
}

export function estimatePromptTokens(prompt) {
  const baseTokens = estimateTokens(prompt)
  const systemPromptOverhead = 100
  return baseTokens + systemPromptOverhead
}

export function canFitInContext(promptTokens, responseTokens, maxContextTokens = 128000) {
  const totalNeeded = promptTokens + responseTokens
  return totalNeeded <= maxContextTokens * 0.9
}

export function calculateMaxFilesPerBatch(fileTokens, maxContextTokens = 128000) {
  const promptOverhead = 1500
  const responseReserved = 8000
  const availableForFiles = maxContextTokens - promptOverhead - responseReserved
  
  if (availableForFiles <= 0) return 1
  
  return Math.max(1, Math.floor(availableForFiles / fileTokens))
}
