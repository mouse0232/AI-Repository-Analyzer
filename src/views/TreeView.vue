<template>
  <div class="tree-view">
    <div class="header">
      <router-link to="/" class="back-link">返回首页</router-link>
      <div class="repo-info">
        <h2>{{ repoInfo?.fullName || `${owner}/${repo}` }}</h2>
        <p v-if="repoInfo">{{ repoInfo.description }}</p>
        <div class="meta" v-if="repoInfo">
          <span class="badge language">{{ repoInfo.language }}</span>
          <span class="badge stars">⭐ {{ repoInfo.stars }}</span>
        </div>
      </div>
    </div>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
      <p>加载文件树...</p>
    </div>

    <div v-else-if="error" class="error-container">
      <p class="error">{{ error }}</p>
      <div v-if="isRateLimitError" class="hint">
        <p>GitHub API 请求次数已达上限。</p>
        <p>建议：<router-link to="/config">配置 GitHub Token</router-link> 以提高请求限制。</p>
      </div>
      <button @click="retry">重试</button>
    </div>

    <div v-else-if="fileTree.length > 0" class="tree-container">
      <div class="toolbar">
        <div class="stats">
          <span>已选择 <strong>{{ selectedCount }}</strong> 个文件</span>
          <span class="warning" v-if="selectedCount > 100">
            文件较多，建议分批分析
          </span>
        </div>
        <div class="actions">
          <button class="btn-secondary" @click="selectAll">全选</button>
          <button class="btn-secondary" @click="deselectAll">取消全选</button>
        </div>
      </div>

      <FileTree 
        :tree="fileTree" 
        @toggle="handleToggle"
      />

      <div class="analyze-actions">
        <div class="mode-selector">
          <label>
            <input type="radio" v-model="analyzeMode" value="simple" />
            <span class="radio-label">简单分析</span>
            <span class="radio-hint">快速生成概要（推荐小仓库）</span>
          </label>
          <label>
            <input type="radio" v-model="analyzeMode" value="deep" />
            <span class="radio-label">深度分析</span>
            <span class="radio-hint">逐模块详细分析（适合大仓库）</span>
          </label>
        </div>
        <div class="wiki-toggle">
          <label class="checkbox-label">
            <input type="checkbox" v-model="useWikiMode" />
            <span class="checkbox-text">
              <strong>启用 Wiki 模式</strong>
              <span class="checkbox-hint">编译知识库，后续问答节省 80% token</span>
            </span>
          </label>
        </div>
        <button 
          class="btn-primary" 
          @click="startAnalyze" 
          :disabled="selectedCount === 0"
        >
          开始分析
        </button>
      </div>
    </div>

    <div v-else class="empty">
      <p>该仓库没有可分析的文件</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useConfigStore } from '../stores/config'
import { useGitHub } from '../composables/useGitHub'
import { countCheckedFiles, getCheckedPaths } from '../utils/fileFilter'
import FileTree from '../components/FileTree.vue'

const route = useRoute()
const router = useRouter()
const configStore = useConfigStore()
const { repoInfo, fileTree, loading, error, loadRepoInfo, loadFileTree } = useGitHub()

const owner = route.params.owner
const repo = route.params.repo
const analyzeMode = ref('simple')
const useWikiMode = ref(false)

const selectedCount = computed(() => countCheckedFiles(fileTree.value))

const isRateLimitError = computed(() => {
  return error.value && error.value.includes('rate limit')
})

function handleToggle(node) {
  node.checked = !node.checked
  if (node.type === 'dir' && node.children) {
    updateChildrenChecked(node.children, node.checked)
  }
}

function updateChildrenChecked(children, checked) {
  for (const child of children) {
    if (child.type === 'file' && !child.excluded) {
      child.checked = checked
    }
    if (child.children) {
      updateChildrenChecked(child.children, checked)
    }
  }
}

function selectAll() {
  for (const node of fileTree.value) {
    setNodeChecked(node, true)
  }
}

function deselectAll() {
  for (const node of fileTree.value) {
    setNodeChecked(node, false)
  }
}

function setNodeChecked(node, checked) {
  if (node.type === 'file' && !node.excluded) {
    node.checked = checked
  }
  if (node.children) {
    for (const child of node.children) {
      setNodeChecked(child, checked)
    }
  }
}

async function retry() {
  await loadAll()
}

async function startAnalyze() {
  const selectedPaths = getCheckedPaths(fileTree.value)
  
  if (selectedPaths.length === 0) {
    alert('请至少选择一个文件')
    return
  }

  router.push({
    name: 'analyzing',
    params: { owner, repo },
    query: {
      mode: analyzeMode.value,
      paths: JSON.stringify(selectedPaths),
      useWiki: useWikiMode.value ? 'true' : 'false'
    }
  })
}

async function loadAll() {
  const githubToken = configStore.github.token

  try {
    await loadRepoInfo(owner, repo, githubToken)
  } catch (e) {
    console.error('Failed to load repo info:', e)
  }

  try {
    await loadFileTree(owner, repo, githubToken)
  } catch (e) {
    console.error('Failed to load file tree:', e)
    error.value = e.message
  }
}

onMounted(() => {
  loadAll()
})
</script>

<style scoped>
.tree-view {
  max-width: 900px;
  margin: 0 auto;
  padding: 30px 20px;
}

.header {
  margin-bottom: 30px;
}

.back-link {
  color: #42b883;
  text-decoration: none;
  font-size: 14px;
  display: inline-block;
  margin-bottom: 10px;
}

.back-link:hover {
  text-decoration: underline;
}

.repo-info h2 {
  font-size: 24px;
  margin-bottom: 8px;
}

.repo-info p {
  color: #718096;
  margin-bottom: 12px;
}

.meta {
  display: flex;
  gap: 10px;
}

.badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
}

.badge.language {
  background: #ebf8ff;
  color: #3182ce;
}

.badge.stars {
  background: #fefcbf;
  color: #b7791f;
}

.loading {
  text-align: center;
  padding: 50px;
}

.spinner {
  display: inline-block;
  width: 40px;
  height: 40px;
  border: 3px solid #e2e8f0;
  border-top-color: #42b883;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.error-container {
  text-align: center;
  padding: 50px;
}

.error {
  color: #e53e3e;
  font-size: 16px;
  margin-bottom: 15px;
}

.hint {
  background: #fff5f5;
  border: 1px solid #fed7d7;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 20px;
}

.hint a {
  color: #3182ce;
}

.tree-container {
  margin-top: 20px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding: 10px;
  background: #f7fafc;
  border-radius: 8px;
}

.stats {
  font-size: 14px;
  color: #4a5568;
}

.stats .warning {
  margin-left: 15px;
  color: #b7791f;
}

.actions {
  display: flex;
  gap: 10px;
}

.btn-secondary {
  padding: 6px 12px;
  background: #e2e8f0;
  color: #4a5568;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}

.btn-secondary:hover {
  background: #cbd5e0;
}

.btn-primary {
  padding: 12px 30px;
  background: #42b883;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 16px;
}

.btn-primary:hover:not(:disabled) {
  background: #3aa876;
}

.btn-primary:disabled {
  background: #cbd5e0;
  cursor: not-allowed;
}

.analyze-actions {
  margin-top: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  background: #f7fafc;
  border-radius: 8px;
}

.mode-selector {
  display: flex;
  gap: 30px;
}

.mode-selector label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.radio-label {
  font-weight: 500;
}

.radio-hint {
  font-size: 12px;
  color: #a0aec0;
}

.wiki-toggle {
  margin-top: 10px;
  padding-top: 15px;
  border-top: 1px solid #e2e8f0;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 10px;
  background: #f0fff4;
  border: 1px solid #c6f6d5;
  border-radius: 6px;
}

.checkbox-label:hover {
  background: #e6fffa;
}

.checkbox-text {
  display: flex;
  flex-direction: column;
}

.checkbox-text strong {
  color: #38a169;
  font-size: 14px;
}

.checkbox-hint {
  font-size: 12px;
  color: #718096;
}

.empty {
  text-align: center;
  padding: 50px;
  color: #a0aec0;
}
</style>
