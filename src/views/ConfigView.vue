<template>
  <div class="config">
    <div class="header">
      <h2>配置</h2>
      <router-link to="/" class="back-link">返回首页</router-link>
    </div>

    <form @submit.prevent="handleSave">
      <fieldset>
        <legend>LLM 配置</legend>

        <div class="form-group">
          <label for="baseUrl">API Base URL</label>
          <input 
            id="baseUrl"
            v-model="form.llm.baseUrl" 
            type="text" 
            placeholder="https://api.openai.com/v1"
            @input="clearFieldError('baseUrl')"
          />
          <span v-if="fieldErrors.baseUrl" class="field-error">{{ fieldErrors.baseUrl }}</span>
        </div>

        <div class="form-group">
          <label for="apiKey">API Key</label>
          <input 
            id="apiKey"
            v-model="form.llm.apiKey" 
            type="password" 
            placeholder="sk-..."
            @input="clearFieldError('apiKey')"
          />
          <span v-if="fieldErrors.apiKey" class="field-error">{{ fieldErrors.apiKey }}</span>
        </div>

        <div class="form-group">
          <label for="modelName">Model Name</label>
          <input 
            id="modelName"
            v-model="form.llm.modelName" 
            type="text" 
            placeholder="gpt-4o, claude-3-5-sonnet, ..."
            @input="clearFieldError('modelName')"
          />
          <span v-if="fieldErrors.modelName" class="field-error">{{ fieldErrors.modelName }}</span>
        </div>
      </fieldset>

      <fieldset>
        <legend>GitHub 配置（可选）</legend>

        <div class="form-group">
          <label for="githubToken">
            GitHub Token
            <span class="optional">可选</span>
          </label>
          <input 
            id="githubToken"
            v-model="form.github.token" 
            type="password" 
            placeholder="ghp_... 或 github_pat_..."
          />
          <p class="hint">
            未配置时使用未认证模式（60 次/小时限制），配置后可提升至 5000 次/小时
          </p>
        </div>
      </fieldset>

      <div class="actions">
        <button type="submit" class="btn-primary">保存配置</button>
        <button type="button" class="btn-secondary" @click="testConnection" :disabled="testing">
          {{ testing ? '测试中...' : '测试连接' }}
        </button>
        <button type="button" class="btn-danger" @click="clearConfig">清除配置</button>
      </div>
    </form>

    <div v-if="message" :class="['message', messageType]">
      {{ message }}
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useConfigStore } from '../stores/config'

const configStore = useConfigStore()
const message = ref('')
const messageType = ref('')
const testing = ref(false)

const form = reactive({
  llm: {
    baseUrl: '',
    apiKey: '',
    modelName: ''
  },
  github: {
    token: ''
  }
})

const fieldErrors = reactive({
  baseUrl: '',
  apiKey: '',
  modelName: ''
})

onMounted(() => {
  form.llm = { ...configStore.llm }
  form.github = { ...configStore.github }
})

function clearFieldError(field) {
  fieldErrors[field] = ''
}

function clearAllFieldErrors() {
  Object.keys(fieldErrors).forEach(key => {
    fieldErrors[key] = ''
  })
}

function handleSave() {
  clearAllFieldErrors()
  message.value = ''
  messageType.value = ''

  const errors = configStore.validateConfig()
  
  if (errors.length > 0) {
    for (const error of errors) {
      if (error.includes('Base URL')) {
        fieldErrors.baseUrl = error
      } else if (error.includes('API Key')) {
        fieldErrors.apiKey = error
      } else if (error.includes('Model Name')) {
        fieldErrors.modelName = error
      }
    }
    message.value = '请修正表单错误'
    messageType.value = 'error'
    return
  }

  configStore.setLLM(form.llm)
  configStore.setGitHub(form.github)
  message.value = '配置已保存'
  messageType.value = 'success'
}

async function testConnection() {
  clearAllFieldErrors()
  message.value = ''
  messageType.value = ''

  const errors = configStore.validateConfig()
  if (errors.length > 0) {
    message.value = '请先填写必填项'
    messageType.value = 'error'
    return
  }

  testing.value = true
  message.value = '测试连接中...'
  messageType.value = 'info'

  try {
    const baseUrl = form.llm.baseUrl.replace(/\/$/, '')
    const response = await fetch(`${baseUrl}/models`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${form.llm.apiKey}`,
        'Content-Type': 'application/json'
      }
    })

    if (response.ok) {
      const data = await response.json()
      if (data.data && Array.isArray(data.data)) {
        message.value = `连接成功！找到 ${data.data.length} 个可用模型`
        messageType.value = 'success'
      } else {
        message.value = '连接成功'
        messageType.value = 'success'
      }
    } else {
      const errorText = await response.text()
      message.value = `连接失败 (${response.status}): ${response.statusText}`
      if (response.status === 401) {
        message.value += ' - API Key 无效'
        fieldErrors.apiKey = 'API Key 无效'
      } else if (response.status === 404) {
        message.value += ' - Base URL 可能不正确'
        fieldErrors.baseUrl = 'Base URL 可能不正确'
      }
      messageType.value = 'error'
    }
  } catch (e) {
    message.value = `连接失败: ${e.message}`
    messageType.value = 'error'
  } finally {
    testing.value = false
  }
}

function clearConfig() {
  if (confirm('确定要清除所有配置吗？')) {
    configStore.clearConfig()
    form.llm = { baseUrl: '', apiKey: '', modelName: '' }
    form.github = { token: '' }
    message.value = '配置已清除'
    messageType.value = 'success'
  }
}
</script>

<style scoped>
.config {
  max-width: 600px;
  margin: 50px auto;
  padding: 20px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
}

.back-link {
  color: #42b883;
  text-decoration: none;
  font-size: 14px;
}

.back-link:hover {
  text-decoration: underline;
}

fieldset {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
}

legend {
  font-weight: bold;
  padding: 0 10px;
  color: #4a5568;
}

.form-group {
  margin-bottom: 20px;
}

.form-group:last-child {
  margin-bottom: 0;
}

label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #4a5568;
}

.optional {
  font-weight: normal;
  color: #a0aec0;
  font-size: 12px;
}

input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  font-size: 14px;
  transition: border-color 0.2s;
}

input:focus {
  outline: none;
  border-color: #42b883;
  box-shadow: 0 0 0 3px rgba(66, 184, 131, 0.1);
}

.field-error {
  display: block;
  color: #e53e3e;
  font-size: 12px;
  margin-top: 5px;
}

.hint {
  margin: 8px 0 0 0;
  font-size: 12px;
  color: #718096;
}

.actions {
  display: flex;
  gap: 10px;
  margin-top: 20px;
}

button {
  padding: 10px 20px;
  font-size: 14px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.2s;
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: #42b883;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #3aa876;
}

.btn-secondary {
  background: #3182ce;
  color: white;
}

.btn-secondary:hover:not(:disabled) {
  background: #2b6cb0;
}

.btn-danger {
  background: #e53e3e;
  color: white;
}

.btn-danger:hover:not(:disabled) {
  background: #c53030;
}

.message {
  margin-top: 20px;
  padding: 12px 16px;
  border-radius: 6px;
  font-size: 14px;
}

.success {
  background: #f0fff4;
  color: #38a169;
  border: 1px solid #c6f6d5;
}

.error {
  background: #fff5f5;
  color: #e53e3e;
  border: 1px solid #fed7d7;
}

.info {
  background: #ebf8ff;
  color: #3182ce;
  border: 1px solid #bee3f8;
}
</style>
