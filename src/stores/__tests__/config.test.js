import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useConfigStore } from '../config'

describe('Config Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('should initialize with empty config', () => {
    const store = useConfigStore()
    expect(store.llm.baseUrl).toBe('')
    expect(store.llm.apiKey).toBe('')
    expect(store.llm.modelName).toBe('')
    expect(store.github.token).toBe('')
  })

  it('should save config to localStorage', () => {
    const store = useConfigStore()
    store.setLLM({
      baseUrl: 'https://api.openai.com/v1',
      apiKey: 'sk-test123',
      modelName: 'gpt-4o'
    })
    store.setGitHub({ token: 'ghp_test' })

    const saved = JSON.parse(localStorage.getItem('zread-config'))
    expect(saved.llm.baseUrl).toBe('https://api.openai.com/v1')
    expect(saved.llm.apiKey).toBe('sk-test123')
    expect(saved.llm.modelName).toBe('gpt-4o')
    expect(saved.github.token).toBe('ghp_test')
  })

  it('should load config from localStorage on init', () => {
    localStorage.setItem('zread-config', JSON.stringify({
      llm: {
        baseUrl: 'https://api.example.com/v1',
        apiKey: 'sk-existing',
        modelName: 'gpt-3.5-turbo'
      },
      github: { token: 'ghp_existing' }
    }))

    const store = useConfigStore()
    expect(store.llm.baseUrl).toBe('https://api.example.com/v1')
    expect(store.llm.apiKey).toBe('sk-existing')
    expect(store.llm.modelName).toBe('gpt-3.5-turbo')
    expect(store.github.token).toBe('ghp_existing')
  })

  it('should compute isConfigured correctly', () => {
    const store = useConfigStore()
    expect(store.isConfigured).toBe(false)

    store.setLLM({
      baseUrl: 'https://api.openai.com/v1',
      apiKey: 'sk-test',
      modelName: 'gpt-4o'
    })
    expect(store.isConfigured).toBe(true)
  })

  it('should validate config and return errors', () => {
    const store = useConfigStore()

    const errors = store.validateConfig()
    expect(errors).toContain('API Base URL 不能为空')
    expect(errors).toContain('API Key 不能为空')
    expect(errors).toContain('Model Name 不能为空')
  })

  it('should validate URL format', () => {
    const store = useConfigStore()
    store.setLLM({
      baseUrl: 'not-a-url',
      apiKey: 'sk-test',
      modelName: 'gpt-4o'
    })

    const errors = store.validateConfig()
    expect(errors).toContain('API Base URL 格式无效')
  })

  it('should clear config', () => {
    const store = useConfigStore()
    store.setLLM({
      baseUrl: 'https://api.openai.com/v1',
      apiKey: 'sk-test',
      modelName: 'gpt-4o'
    })
    expect(store.isConfigured).toBe(true)

    store.clearConfig()
    expect(store.llm.baseUrl).toBe('')
    expect(store.isConfigured).toBe(false)
    expect(localStorage.getItem('zread-config')).toBeNull()
  })
})
