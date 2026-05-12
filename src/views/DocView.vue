<template>
  <div class="doc-view">
    <header class="doc-header">
      <router-link to="/" class="back-link">返回首页</router-link>
      <div class="doc-actions">
        <button class="btn-secondary" @click="copyDocument">复制文档</button>
        <button class="btn-secondary" @click="exportDocument">导出 Markdown</button>
      </div>
    </header>

    <TocSidebar :toc="toc" @navigate="scrollToSection" />
    
    <div class="doc-content">
      <div v-if="loading" class="loading">
        <div class="spinner"></div>
        <p>加载文档...</p>
      </div>

      <div v-else-if="error" class="error-container">
        <p class="error">{{ error }}</p>
        <router-link to="/" class="btn-primary">返回首页</router-link>
      </div>

      <template v-else>
        <MarkdownRenderer :content="document" />
        <ChatPanel :document="document" :wiki-content="wikiContent" />
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import TocSidebar from '../components/TocSidebar.vue'
import MarkdownRenderer from '../components/MarkdownRenderer.vue'
import ChatPanel from '../components/ChatPanel.vue'
import { useWiki } from '../composables/useWiki'

const route = useRoute()
const router = useRouter()
const { loadWiki, wiki: wikiData } = useWiki()

const owner = route.params.owner
const repo = route.params.repo
const document = ref('')
const wikiContent = ref('')
const toc = ref([])
const loading = ref(true)
const error = ref(null)

function extractToc(content) {
  const headings = content.match(/^#{1,3}\s+(.+)$/gm) || []
  return headings.map((heading, index) => {
    const level = heading.match(/^#+/)[0].length
    const title = heading.replace(/^#+\s+/, '')
    const id = `heading-${index}`
    return { id, title, level }
  })
}

function scrollToSection(id) {
  const element = document.getElementById(id)
  if (element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function copyDocument() {
  navigator.clipboard.writeText(document.value)
    .then(() => alert('文档已复制到剪贴板'))
    .catch(() => alert('复制失败'))
}

function exportDocument() {
  const blob = new Blob([document.value], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${owner}-${repo}-analysis.md`
  a.click()
  URL.revokeObjectURL(url)
}

onMounted(async () => {
  try {
    const stored = localStorage.getItem(`zread-doc-${owner}-${repo}`)
    if (stored) {
      const data = JSON.parse(stored)
      document.value = data.document
      toc.value = extractToc(document.value)
      
      document.getElementById('heading-0')?.scrollIntoView({ behavior: 'smooth' })
    } else {
      error.value = '未找到该仓库的分析文档'
    }
    
    const wiki = loadWiki(owner, repo)
    if (wiki) {
      wikiContent.value = wiki.content
    }
  } catch (e) {
    error.value = '加载文档失败: ' + e.message
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.doc-view {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.doc-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  background: #f7fafc;
  border-bottom: 1px solid #e2e8f0;
}

.back-link {
  color: #42b883;
  text-decoration: none;
  font-size: 14px;
}

.back-link:hover {
  text-decoration: underline;
}

.doc-actions {
  display: flex;
  gap: 10px;
}

.btn-secondary {
  padding: 8px 16px;
  background: #e2e8f0;
  color: #4a5568;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  text-decoration: none;
}

.btn-secondary:hover {
  background: #cbd5e0;
}

.doc-content {
  display: flex;
  flex: 1;
}

.loading {
  text-align: center;
  padding: 100px;
  width: 100%;
}

.spinner {
  display: inline-block;
  width: 40px;
  height: 40px;
  border: 3px solid #e2e8f0;
  border-top-color: #42b883;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 20px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.error-container {
  text-align: center;
  padding: 100px;
  width: 100%;
}

.error {
  color: #e53e3e;
  margin-bottom: 20px;
}

.btn-primary {
  display: inline-block;
  padding: 10px 20px;
  background: #42b883;
  color: white;
  border-radius: 6px;
  text-decoration: none;
}

.btn-primary:hover {
  background: #3aa876;
}
</style>
