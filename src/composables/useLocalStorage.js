import { ref } from 'vue'

const HISTORY_KEY = 'zread-history'
const MAX_HISTORY = 20
const MAX_STORAGE_SIZE = 5 * 1024 * 1024 // 5MB limit

export function useLocalStorage() {
  const history = ref([])

  function loadHistory() {
    try {
      const saved = localStorage.getItem(HISTORY_KEY)
      if (saved) {
        history.value = JSON.parse(saved)
      }
    } catch (e) {
      console.error('Failed to load history:', e)
      history.value = []
    }
    return history.value
  }

  function saveHistory(newHistory) {
    history.value = newHistory
    localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory))
  }

  function addRecord(record) {
    const existingIndex = history.value.findIndex(
      r => r.repo.owner === record.repo.owner && r.repo.repo === record.repo.repo
    )

    if (existingIndex !== -1) {
      history.value.splice(existingIndex, 1)
    }

    history.value.unshift(record)

    if (history.value.length > MAX_HISTORY) {
      history.value = history.value.slice(0, MAX_HISTORY)
    }

    checkStorageSize()
    saveHistory(history.value)
  }

  function removeRecord(id) {
    history.value = history.value.filter(r => r.id !== id)
    saveHistory(history.value)
  }

  function clearHistory() {
    history.value = []
    localStorage.removeItem(HISTORY_KEY)
  }

  function getRecord(owner, repo) {
    return history.value.find(
      r => r.repo.owner === owner && r.repo.repo === repo
    )
  }

  function checkStorageSize() {
    let totalSize = 0
    for (let key in localStorage) {
      if (localStorage.hasOwnProperty(key) && key.startsWith('zread-')) {
        totalSize += localStorage[key].length * 2 // UTF-16 encoding
      }
    }

    if (totalSize > MAX_STORAGE_SIZE) {
      const oldest = history.value.pop()
      if (oldest) {
        localStorage.removeItem(`zread-doc-${oldest.repo.owner}-${oldest.repo.repo}`)
        saveHistory(history.value)
      }
    }
  }

  loadHistory()

  return {
    history,
    loadHistory,
    addRecord,
    removeRecord,
    clearHistory,
    getRecord
  }
}
