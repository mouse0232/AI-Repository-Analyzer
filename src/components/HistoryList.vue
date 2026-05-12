<template>
  <div class="history-list">
    <h3>历史记录</h3>
    <div v-if="records.length === 0" class="empty">暂无历史记录</div>
    <div v-else class="records">
      <div v-for="record in records" :key="record.id" class="record-item">
        <div class="repo-info">
          <strong>{{ record.repo.fullName }}</strong>
          <p>{{ record.repo.description }}</p>
        </div>
        <div class="actions">
          <button @click="$emit('load', record)">加载</button>
          <button class="delete" @click="$emit('delete', record.id)">删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  records: {
    type: Array,
    required: true
  }
})

defineEmits(['load', 'delete'])
</script>

<style scoped>
.history-list {
  margin-top: 50px;
}

.empty {
  text-align: center;
  color: #a0aec0;
  padding: 20px;
}

.record-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  margin-bottom: 10px;
}

.record-item:hover {
  background: #f7fafc;
}

.repo-info strong {
  display: block;
  margin-bottom: 5px;
}

.repo-info p {
  color: #718096;
  font-size: 14px;
}

.actions {
  display: flex;
  gap: 10px;
}

button {
  padding: 5px 15px;
  background: #42b883;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

button.delete {
  background: #e53e3e;
}

button:hover {
  opacity: 0.9;
}
</style>
