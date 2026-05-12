<template>
  <div class="chat-panel">
    <h3>AI 问答</h3>
    <div class="chat-history" ref="chatHistory">
      <div v-for="(msg, index) in messages" :key="index" :class="['message', msg.role]">
        <strong>{{ msg.role === 'user' ? '你' : 'AI' }}:</strong>
        <div class="message-content">
          <template v-if="msg.role === 'ai' && msg.isStreaming">
            {{ msg.content }}
            <span class="cursor">|</span>
          </template>
          <MarkdownRenderer v-else-if="msg.role === 'ai'" :content="msg.content" />
          <p v-else>{{ msg.content }}</p>
        </div>
      </div>
      <div v-if="loading" class="message ai">
        <strong>AI:</strong>
        <div class="typing-indicator">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    </div>
    <div class="chat-input">
      <input 
        v-model="question" 
        type="text" 
        placeholder="输入关于项目的问题..."
        @keyup.enter="sendMessage"
        :disabled="loading"
      />
      <button @click="sendMessage" :disabled="loading || !question.trim()">
        {{ loading ? '思考中...' : '发送' }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick, watch } from 'vue'
import { useConfigStore } from '../stores/config'
import MarkdownRenderer from './MarkdownRenderer.vue'

const props = defineProps({
  document: {
    type: String,
    required: true
  },
  wikiContent: {
    type: String,
    default: ''
  }
})

const configStore = useConfigStore()
const question = ref('')
const messages = ref([])
const loading = ref(false)
const chatHistory = ref(null)

async function sendMessage() {
  if (!question.value.trim() || loading.value) return

  const userQuestion = question.value.trim()
  question.value = ''

  messages.value.push({
    role: 'user',
    content: userQuestion
  })

  const aiMessageIndex = messages.value.length
  messages.value.push({
    role: 'ai',
    content: '',
    isStreaming: true
  })

  loading.value = true

  try {
    const { baseUrl, apiKey, modelName } = configStore.llm

    let systemContent = ''
    
    if (props.wikiContent) {
      systemContent = `你是一个代码知识库问答助手。基于以下 Wiki 知识库回答用户问题：\n\n${props.wikiContent}`
    } else {
      systemContent = `你是一个代码分析助手。以下是项目文档：\n\n${props.document.substring(0, 8000)}`
    }

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: modelName,
        messages: [
          {
            role: 'system',
            content: systemContent
          },
          {
            role: 'user',
            content: userQuestion
          }
        ],
        stream: true,
        temperature: 0.7,
        max_tokens: 2000
      })
    })

    if (!response.ok) {
      throw new Error(`API 错误: ${response.status}`)
    }

    await handleStreamingResponse(aiMessageIndex, response)

  } catch (e) {
    messages.value[aiMessageIndex] = {
      role: 'ai',
      content: `请求失败: ${e.message}`
    }
  } finally {
    loading.value = false
    scrollToBottom()
  }
}

async function handleStreamingResponse(messageIndex, response) {
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let fullContent = ''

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
              messages.value[messageIndex].content = fullContent
              scrollToBottom()
            }
          } catch {
            // Ignore parsing errors
          }
        }
      }
    }
  } finally {
    reader.releaseLock()
    messages.value[messageIndex].isStreaming = false
  }
}

function scrollToBottom() {
  nextTick(() => {
    if (chatHistory.value) {
      chatHistory.value.scrollTop = chatHistory.value.scrollHeight
    }
  })
}
</script>

<style scoped>
.chat-panel {
  margin-top: 40px;
  padding-top: 20px;
  border-top: 2px solid #e2e8f0;
}

.chat-history {
  max-height: 500px;
  overflow-y: auto;
  margin-bottom: 20px;
  padding: 15px;
  background: #f7fafc;
  border-radius: 8px;
  scroll-behavior: smooth;
}

.message {
  margin-bottom: 20px;
  line-height: 1.6;
}

.message.user strong {
  color: #42b883;
}

.message.ai strong {
  color: #3182ce;
}

.message-content {
  margin-top: 8px;
  padding: 10px;
  background: white;
  border-radius: 6px;
}

.message.user .message-content {
  background: #f0fff4;
}

.cursor {
  animation: blink 1s infinite;
  color: #42b883;
}

@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

.typing-indicator {
  display: inline-flex;
  gap: 4px;
  padding: 10px;
}

.typing-indicator span {
  width: 8px;
  height: 8px;
  background: #a0aec0;
  border-radius: 50%;
  animation: typing 1.4s infinite;
}

.typing-indicator span:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-indicator span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typing {
  0%, 60%, 100% { transform: translateY(0); }
  30% { transform: translateY(-10px); }
}

.chat-input {
  display: flex;
  gap: 10px;
}

input {
  flex: 1;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
}

input:focus {
  outline: none;
  border-color: #42b883;
}

input:disabled {
  background: #f7fafc;
  cursor: not-allowed;
}

button {
  padding: 12px 24px;
  background: #42b883;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
}

button:hover:not(:disabled) {
  background: #3aa876;
}

button:disabled {
  background: #cbd5e0;
  cursor: not-allowed;
}
</style>
