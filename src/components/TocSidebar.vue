<template>
  <nav class="toc-sidebar">
    <h3>目录</h3>
    <ul>
      <li v-for="item in toc" :key="item.id" :class="['toc-item', `level-${item.level}`]">
        <a @click.prevent="$emit('navigate', item.id)" href="#">
          {{ item.title }}
        </a>
      </li>
    </ul>
  </nav>
</template>

<script setup>
defineProps({
  toc: {
    type: Array,
    required: true
  }
})

defineEmits(['navigate'])
</script>

<style scoped>
.toc-sidebar {
  width: 250px;
  background: #f7fafc;
  border-right: 1px solid #e2e8f0;
  padding: 20px;
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
  flex-shrink: 0;
}

.toc-sidebar h3 {
  margin-bottom: 15px;
  font-size: 16px;
  color: #4a5568;
  font-weight: 600;
}

.toc-sidebar ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.toc-item {
  margin-bottom: 4px;
}

.toc-item a {
  color: #4a5568;
  text-decoration: none;
  font-size: 14px;
  display: block;
  padding: 6px 10px;
  border-radius: 4px;
  transition: all 0.15s;
}

.toc-item a:hover {
  background: #e2e8f0;
  color: #2d3748;
}

.level-1 a {
  font-weight: 600;
  font-size: 15px;
}

.level-2 a {
  padding-left: 20px;
}

.level-3 a {
  padding-left: 30px;
  font-size: 13px;
}
</style>
