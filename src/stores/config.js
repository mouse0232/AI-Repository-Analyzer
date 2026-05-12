import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

const CONFIG_KEY = 'zread-config'

export const useConfigStore = defineStore('config', () => {
  const llm = ref({
    baseUrl: '',
    apiKey: '',
    modelName: ''
  })

  const github = ref({
    token: ''
  })

  const isConfigured = computed(() => {
    return !!(llm.value.baseUrl && llm.value.apiKey && llm.value.modelName)
  })

  function loadConfig() {
    const saved = localStorage.getItem(CONFIG_KEY)
    if (saved) {
      try {
        const config = JSON.parse(saved)
        llm.value = { ...llm.value, ...config.llm }
        github.value = { ...github.value, ...(config.github || {}) }
      } catch (e) {
        console.error('Failed to load config:', e)
      }
    }
  }

  function setLLM(newLLM) {
    llm.value = { ...llm.value, ...newLLM }
    saveConfig()
  }

  function setGitHub(newGitHub) {
    github.value = { ...github.value, ...newGitHub }
    saveConfig()
  }

  function clearConfig() {
    llm.value = { baseUrl: '', apiKey: '', modelName: '' }
    github.value = { token: '' }
    localStorage.removeItem(CONFIG_KEY)
  }

  function saveConfig() {
    localStorage.setItem(CONFIG_KEY, JSON.stringify({
      llm: llm.value,
      github: github.value
    }))
  }

  function validateConfig() {
    const errors = []
    if (!llm.value.baseUrl) {
      errors.push('API Base URL 不能为空')
    } else if (!isValidURL(llm.value.baseUrl)) {
      errors.push('API Base URL 格式无效')
    }
    if (!llm.value.apiKey) {
      errors.push('API Key 不能为空')
    }
    if (!llm.value.modelName) {
      errors.push('Model Name 不能为空')
    }
    return errors
  }

  function isValidURL(str) {
    try {
      new URL(str)
      return true
    } catch {
      return false
    }
  }

  loadConfig()

  return {
    llm,
    github,
    isConfigured,
    setLLM,
    setGitHub,
    clearConfig,
    validateConfig,
    saveConfig
  }
})
