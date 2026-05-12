<template>
  <div class="home">
    <div class="header">
      <h1>Zread Clone</h1>
      <div class="header-actions">
        <router-link to="/config" class="config-link">⚙️ 配置</router-link>
      </div>
    </div>

    <div class="hero">
      <p class="subtitle">输入 GitHub 仓库链接，AI 自动生成项目文档</p>
      <div class="input-group">
        <input 
          v-model="repoUrl" 
          type="text" 
          placeholder="https://github.com/owner/repo"
          @keyup.enter="analyzeRepo"
        />
        <button @click="analyzeRepo" :disabled="!repoUrl.trim()">
          开始分析
        </button>
      </div>
      <div v-if="error" class="error">{{ error }}</div>
    </div>

    <div v-if="historyRecords.length > 0" class="history-section">
      <div class="history-header">
        <h2>最近分析</h2>
        <button class="btn-clear" @click="clearHistory">清空历史</button>
      </div>
      <div class="history-grid">
        <div 
          v-for="record in historyRecords" 
          :key="record.id" 
          class="history-card"
          @click="loadRecord(record)"
        >
          <div class="card-header">
            <h3>{{ record.repo.fullName }}</h3>
            <button class="btn-delete" @click.stop="deleteRecord(record.id)">×</button>
          </div>
          <p class="description">{{ record.repo.description || '暂无描述' }}</p>
          <div class="card-meta">
            <span class="badge">{{ record.repo.language }}</span>
            <span class="stars">⭐ {{ record.repo.stars }}</span>
            <span class="mode">{{ record.mode === 'simple' ? '简单分析' : '深度分析' }}</span>
          </div>
          <div class="card-time">
            {{ formatTime(record.createdAt) }}
          </div>
        </div>
      </div>
    </div>

    <div v-else class="empty-state">
      <div class="empty-icon">📚</div>
      <h3>暂无分析记录</h3>
      <p>输入 GitHub 仓库链接开始第一次分析</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useLocalStorage } from '../composables/useLocalStorage'

const router = useRouter()
const { history, addRecord, removeRecord, clearHistory: clearAllHistory, getRecord } = useLocalStorage()

const repoUrl = ref('')
const error = ref('')

const historyRecords = computed(() => history.value)

function analyzeRepo() {
  const match = repoUrl.value.match(/github\.com\/([^\/]+)\/([^\/\?#]+)/)
  if (!match) {
    error.value = '请输入有效的 GitHub 仓库链接'
    return
  }
  const [, owner, repo] = match
  router.push({ name: 'tree', params: { owner, repo } })
}

function loadRecord(record) {
  router.push({ 
    name: 'doc', 
    params: { owner: record.repo.owner, repo: record.repo.repo }
  })
}

function deleteRecord(id) {
  removeRecord(id)
}

function clearHistory() {
  if (confirm('确定要清空所有历史记录吗？')) {
    clearAllHistory()
  }
}

function formatTime(timestamp) {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now - date

  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)} 天前`
  
  return date.toLocaleDateString('zh-CN')
}
</script>

<style scoped>
.home {
  max-width: 1000px;
  margin: 0 auto;
  padding: 50px 20px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 50px;
}

.header h1 {
  font-size: 32px;
  color: #2d3748;
}

.config-link {
  color: #42b883;
  text-decoration: none;
  font-size: 14px;
  padding: 8px 16px;
  border: 1px solid #42b883;
  border-radius: 6px;
  transition: all 0.2s;
}

.config-link:hover {
  background: #42b883;
  color: white;
}

.hero {
  text-align: center;
  margin-bottom: 50px;
}

.subtitle {
  font-size: 18px;
  color: #718096;
  margin-bottom: 30px;
}

.input-group {
  display: flex;
  gap: 10px;
  max-width: 700px;
  margin: 0 auto;
}

input {
  flex: 1;
  padding: 14px 18px;
  font-size: 16px;
  border: 2px solid #e2e8f0;
  border-radius: 8px;
  transition: border-color 0.2s;
}

input:focus {
  outline: none;
  border-color: #42b883;
}

button {
  padding: 14px 28px;
  font-size: 16px;
  background: #42b883;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.2s;
}

button:hover:not(:disabled) {
  background: #3aa876;
}

button:disabled {
  background: #cbd5e0;
  cursor: not-allowed;
}

.error {
  color: #e53e3e;
  margin-top: 15px;
}

.history-section {
  margin-top: 40px;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.history-header h2 {
  font-size: 24px;
  color: #2d3748;
}

.btn-clear {
  padding: 6px 12px;
  background: transparent;
  color: #e53e3e;
  border: 1px solid #e53e3e;
  border-radius: 6px;
  font-size: 13px;
}

.btn-clear:hover {
  background: #e53e3e;
  color: white;
}

.history-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.history-card {
  padding: 20px;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.history-card:hover {
  border-color: #42b883;
  box-shadow: 0 4px 12px rgba(66, 184, 131, 0.15);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 10px;
}

.card-header h3 {
  font-size: 16px;
  color: #2d3748;
  margin: 0;
}

.btn-delete {
  padding: 2px 8px;
  background: transparent;
  color: #a0aec0;
  border: none;
  font-size: 20px;
  line-height: 1;
}

.btn-delete:hover {
  background: #fff5f5;
  color: #e53e3e;
}

.description {
  font-size: 14px;
  color: #718096;
  margin-bottom: 12px;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-meta {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.badge {
  padding: 3px 8px;
  background: #ebf8ff;
  color: #3182ce;
  border-radius: 4px;
  font-size: 12px;
}

.stars {
  font-size: 12px;
  color: #b7791f;
}

.mode {
  padding: 3px 8px;
  background: #f0fff4;
  color: #38a169;
  border-radius: 4px;
  font-size: 12px;
}

.card-time {
  font-size: 12px;
  color: #a0aec0;
}

.empty-state {
  text-align: center;
  padding: 80px 20px;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 20px;
}

.empty-state h3 {
  font-size: 20px;
  color: #4a5568;
  margin-bottom: 10px;
}

.empty-state p {
  color: #a0aec0;
}
</style>
