<template>
  <div class="analyzing">
    <div class="header">
      <h2>分析中: {{ owner }}/{{ repo }}</h2>
      <button class="btn-cancel" @click="cancelAnalysis">取消</button>
    </div>

    <div class="progress-container">
      <div class="progress-bar-wrapper">
        <div 
          class="progress-bar" 
          :style="{ width: progressPercent + '%' }"
        ></div>
      </div>
      <div class="progress-info">
        <span class="progress-message">{{ progress.message }}</span>
        <span class="progress-percent">{{ progressPercent }}%</span>
      </div>
    </div>

    <div class="status-details">
      <div v-if="progress.stage === 'fetching'" class="detail-item">
        <span class="icon">📥</span>
        <span>正在获取文件内容</span>
      </div>
      <div v-if="progress.stage === 'analyzing'" class="detail-item">
        <span class="icon">🧠</span>
        <span>AI 正在分析代码</span>
      </div>
      <div v-if="progress.stage === 'done'" class="detail-item success">
        <span class="icon">✅</span>
        <span>分析完成</span>
      </div>
    </div>

    <div v-if="error" class="error-container">
      <p class="error">{{ error }}</p>
      <button class="btn-retry" @click="retryAnalysis">重试</button>
    </div>

    <div v-if="result" class="result-preview">
      <h3>分析结果预览</h3>
      <div class="preview-content">{{ result.substring(0, 500) }}...</div>
      <button class="btn-primary" @click="goToDoc">查看完整文档</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAnalyzer } from '../composables/useAnalyzer'
import { useConfigStore } from '../stores/config'
import { useLocalStorage } from '../composables/useLocalStorage'

const route = useRoute()
const router = useRouter()
const configStore = useConfigStore()
const { progress, result, error, isAnalyzing, analyze, reset } = useAnalyzer()
const { addRecord } = useLocalStorage()

const owner = route.params.owner
const repo = route.params.repo
const mode = route.query.mode || 'simple'
const useWiki = route.query.useWiki === 'true'
const filePaths = ref([])

const progressPercent = computed(() => {
  if (progress.value.total === 0) return 0
  return Math.round((progress.value.current / progress.value.total) * 100)
})

let shouldCancel = false

function cancelAnalysis() {
  shouldCancel = true
  router.back()
}

async function retryAnalysis() {
  error.value = null
  shouldCancel = false
  await startAnalysis()
}

function goToDoc() {
  router.push({ name: 'doc', params: { owner, repo } })
}

async function startAnalysis() {
  try {
    const pathsJson = route.query.paths
    if (pathsJson) {
      filePaths.value = JSON.parse(pathsJson)
    }
  } catch (e) {
    filePaths.value = []
  }

  if (filePaths.value.length === 0) {
    error.value = '没有选择任何文件'
    return
  }

  const repoInfo = {
    owner,
    repo,
    fullName: `${owner}/${repo}`,
    description: '',
    language: 'Unknown'
  }

  const document = await analyze(repoInfo, filePaths.value, mode, useWiki)
  
  if (document && !shouldCancel) {
    const record = {
      id: Date.now().toString(),
      repo: {
        owner,
        repo,
        fullName: `${owner}/${repo}`,
        description: repoInfo.description || '',
        language: repoInfo.language || 'Unknown',
        stars: repoInfo.stars || 0
      },
      mode,
      useWiki,
      selectedFiles: filePaths.value,
      document,
      createdAt: Date.now()
    }

    localStorage.setItem(
      `zread-doc-${owner}-${repo}`,
      JSON.stringify({
        document,
        mode,
        paths: filePaths.value,
        timestamp: Date.now()
      })
    )

    addRecord(record)
    
    setTimeout(() => {
      if (!shouldCancel) {
        goToDoc()
      }
    }, 1000)
  }
}

onMounted(() => {
  if (!configStore.isConfigured) {
    error.value = '请先配置 LLM API'
    setTimeout(() => {
      router.push({ name: 'config' })
    }, 2000)
    return
  }
  startAnalysis()
})

watch(() => route.query, () => {
  reset()
  startAnalysis()
}, { deep: true })
</script>

<style scoped>
.analyzing {
  max-width: 700px;
  margin: 50px auto;
  padding: 30px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
}

.btn-cancel {
  padding: 8px 16px;
  background: #e2e8f0;
  color: #4a5568;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.btn-cancel:hover {
  background: #cbd5e0;
}

.progress-container {
  margin-bottom: 30px;
}

.progress-bar-wrapper {
  width: 100%;
  height: 12px;
  background: #e2e8f0;
  border-radius: 6px;
  overflow: hidden;
  margin-bottom: 10px;
}

.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #42b883, #3aa876);
  transition: width 0.3s ease;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  color: #718096;
}

.progress-message {
  flex: 1;
}

.progress-percent {
  font-weight: bold;
  color: #42b883;
}

.status-details {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-bottom: 30px;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background: #f7fafc;
  border-radius: 8px;
  color: #4a5568;
}

.detail-item.success {
  background: #f0fff4;
  color: #38a169;
}

.detail-item .icon {
  font-size: 20px;
}

.error-container {
  text-align: center;
  padding: 20px;
  background: #fff5f5;
  border: 1px solid #fed7d7;
  border-radius: 8px;
  margin-bottom: 20px;
}

.error {
  color: #e53e3e;
  margin-bottom: 15px;
}

.btn-retry {
  padding: 10px 20px;
  background: #e53e3e;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.btn-retry:hover {
  background: #c53030;
}

.result-preview {
  padding: 20px;
  background: #f7fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.result-preview h3 {
  margin-bottom: 15px;
  color: #4a5568;
}

.preview-content {
  font-size: 14px;
  color: #718096;
  margin-bottom: 20px;
  line-height: 1.6;
  white-space: pre-wrap;
}

.btn-primary {
  padding: 12px 24px;
  background: #42b883;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 16px;
}

.btn-primary:hover {
  background: #3aa876;
}
</style>
