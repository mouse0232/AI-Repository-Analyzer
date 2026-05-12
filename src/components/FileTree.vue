<template>
  <div class="file-tree">
    <div v-for="node in tree" :key="node.path" class="tree-node">
      <div 
        :class="['tree-item', { 
          'is-dir': node.type === 'dir', 
          'is-excluded': node.excluded,
          'is-checked': node.checked 
        }]"
        :style="{ paddingLeft: (node.depth || 0) * 20 + 'px' }"
        @click="handleClick(node)"
      >
        <input 
          v-if="node.type === 'file' && !node.excluded"
          type="checkbox" 
          :checked="node.checked"
          @click.stop
          @change="handleToggle(node)"
        />
        <span v-else-if="node.type === 'file' && node.excluded" class="checkbox-placeholder"></span>
        <span class="icon">{{ node.type === 'dir' ? '📁' : getFileIcon(node.name) }}</span>
        <span class="name">{{ node.name }}</span>
        <span v-if="node.excluded" class="excluded-badge">排除</span>
      </div>
      <div v-if="node.children && node.children.length > 0" class="children">
        <FileTree :tree="node.children" @toggle="$emit('toggle', $event)" />
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  tree: {
    type: Array,
    required: true
  }
})

const emit = defineEmits(['toggle'])

function handleClick(node) {
  if (node.type === 'file' && !node.excluded) {
    handleToggle(node)
  }
}

function handleToggle(node) {
  emit('toggle', node)
}

function getFileIcon(filename) {
  const ext = filename.split('.').pop()?.toLowerCase()
  const icons = {
    'js': '📜',
    'jsx': '⚛️',
    'ts': '📘',
    'tsx': '⚛️',
    'vue': '💚',
    'py': '🐍',
    'go': '🔵',
    'rs': '🦀',
    'java': '☕',
    'rb': '💎',
    'md': '📝',
    'json': '📋',
    'yml': '⚙️',
    'yaml': '⚙️',
    'toml': '⚙️',
    'css': '🎨',
    'html': '🌐',
    'svg': '🖼️',
    'png': '🖼️',
    'jpg': '🖼️'
  }
  return icons[ext] || '📄'
}
</script>

<style scoped>
.file-tree {
  max-height: 600px;
  overflow-y: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px;
  background: #ffffff;
}

.tree-node {
  margin: 2px 0;
}

.tree-item {
  display: flex;
  align-items: center;
  padding: 6px 8px;
  cursor: pointer;
  border-radius: 4px;
  transition: background-color 0.15s;
}

.tree-item:hover {
  background: #f7fafc;
}

.tree-item.is-checked {
  background: #f0fff4;
}

.tree-item.is-excluded {
  opacity: 0.5;
}

.checkbox-placeholder {
  width: 16px;
  height: 16px;
  display: inline-block;
}

.icon {
  margin-right: 8px;
  font-size: 14px;
}

.name {
  font-size: 14px;
  flex: 1;
}

.excluded-badge {
  font-size: 11px;
  padding: 2px 6px;
  background: #e2e8f0;
  color: #718096;
  border-radius: 4px;
}

.children {
  margin-left: 10px;
}
</style>
