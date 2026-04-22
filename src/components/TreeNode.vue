<template>
  <div class="tree-node" :class="{ 'is-expanded': isExpanded }">
    <!-- 节点内容 -->
    <div 
      class="tree-node-content"
      :class="{ 'is-highlighted': isMatched }"
      :style="{ paddingLeft: `${level * 20 + 8}px` }"
    >
      <!-- 展开/折叠图标 -->
      <span 
        class="expand-icon" 
        :class="{ 'is-leaf': !node.hasChildren }"
        @click.stop="handleToggleExpand"
      >
        {{ node.hasChildren ? (isExpanded ? '▼' : '▶') : '' }}
      </span>
      
      <!-- 复选框（多选模式） -->
      <span 
        v-if="multiple"
        class="checkbox"
        :class="{ 
          'is-checked': isChecked,
          'is-indeterminate': isIndeterminate
        }"
        @click.stop="handleToggleCheck"
      >
        <span v-if="isChecked && !isIndeterminate" class="checkbox-icon">✓</span>
        <span v-else-if="isIndeterminate" class="checkbox-icon">−</span>
      </span>
      
      <!-- 节点名称 -->
      <span 
        class="node-label"
        :class="{ 'is-checked': isChecked }"
        v-html="highlightedName"
        @click="handleLabelClick"
      ></span>
    </div>
    
    <!-- 子节点 -->
    <transition name="node-expand">
      <div v-if="node.hasChildren && isExpanded" class="tree-children">
        <TreeNode
          v-for="child in node.children"
          :key="child.id"
          :node="child"
          :level="level + 1"
          :expanded-ids="expandedIds"
          :checked-ids="checkedIds"
          :search-keyword="searchKeyword"
          :matched-ids="matchedIds"
          :multiple="multiple"
          @toggle-expand="handleChildToggleExpand"
          @toggle-check="handleChildToggleCheck"
        />
      </div>
    </transition>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { highlightText, isPartiallyChecked, areAllChildrenChecked } from '../utils/treeUtils';

// Props
const props = defineProps({
  node: {
    type: Object,
    required: true
  },
  level: {
    type: Number,
    default: 0
  },
  expandedIds: {
    type: Set,
    required: true
  },
  checkedIds: {
    type: Set,
    required: true
  },
  searchKeyword: {
    type: String,
    default: ''
  },
  matchedIds: {
    type: Set,
    default: () => new Set()
  },
  multiple: {
    type: Boolean,
    default: false
  }
});

// Emits
const emit = defineEmits(['toggle-expand', 'toggle-check']);

// Computed
const isExpanded = computed(() => {
  return props.expandedIds.has(props.node.id);
});

const isChecked = computed(() => {
  // 如果当前节点被勾选，返回 true
  if (props.checkedIds.has(props.node.id)) {
    return true;
  }
  
  // 如果所有子节点都被勾选，返回 true
  if (props.node.hasChildren) {
    return areAllChildrenChecked(props.node, props.checkedIds);
  }
  
  return false;
});

const isIndeterminate = computed(() => {
  if (!props.node.hasChildren) {
    return false;
  }
  
  // 如果当前节点已被勾选，且不是所有子节点都被勾选，则为半选状态
  if (props.checkedIds.has(props.node.id)) {
    return !areAllChildrenChecked(props.node, props.checkedIds);
  }
  
  // 检查是否有部分子节点被选中
  return isPartiallyChecked(props.node, props.checkedIds);
});

const isMatched = computed(() => {
  return props.matchedIds.has(props.node.id);
});

const highlightedName = computed(() => {
  return highlightText(props.node.name, props.searchKeyword);
});

// Methods
const handleToggleExpand = () => {
  if (props.node.hasChildren) {
    emit('toggle-expand', props.node.id);
  }
};

const handleToggleCheck = () => {
  const newChecked = !isChecked.value;
  emit('toggle-check', props.node, newChecked);
};

const handleLabelClick = () => {
  if (props.multiple) {
    handleToggleCheck();
  } else {
    // 单选模式，点击标签直接选中
    const newChecked = !isChecked.value;
    emit('toggle-check', props.node, newChecked);
  }
};

const handleChildToggleExpand = (nodeId) => {
  emit('toggle-expand', nodeId);
};

const handleChildToggleCheck = (node, checked) => {
  emit('toggle-check', node, checked);
};
</script>

<style scoped>
.tree-node {
  user-select: none;
}

.tree-node-content {
  display: flex;
  align-items: center;
  padding: 8px 0;
  cursor: pointer;
  transition: background-color 0.2s;
}

.tree-node-content:hover {
  background-color: #f5f7fa;
}

.tree-node-content.is-highlighted {
  background-color: #ecf5ff;
}

.expand-icon {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  color: #c0c4cc;
  cursor: pointer;
  transition: transform 0.2s;
}

.expand-icon:hover {
  color: #909399;
}

.expand-icon.is-leaf {
  cursor: default;
}

.checkbox {
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #dcdfe6;
  border-radius: 2px;
  margin-right: 8px;
  cursor: pointer;
  transition: all 0.2s;
  background-color: #fff;
}

.checkbox:hover {
  border-color: #409eff;
}

.checkbox.is-checked {
  background-color: #409eff;
  border-color: #409eff;
}

.checkbox.is-indeterminate {
  background-color: #fff;
  border-color: #409eff;
}

.checkbox-icon {
  color: #fff;
  font-size: 12px;
  font-weight: bold;
}

.checkbox.is-indeterminate .checkbox-icon {
  color: #409eff;
}

.node-label {
  font-size: 14px;
  color: #303133;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.node-label.is-checked {
  color: #409eff;
}

.highlight {
  color: #409eff;
  font-weight: bold;
  background-color: rgba(64, 158, 255, 0.1);
  padding: 0 2px;
  border-radius: 2px;
}

.tree-children {
  overflow: hidden;
}

.node-expand-enter-active,
.node-expand-leave-active {
  transition: all 0.2s ease;
}

.node-expand-enter-from,
.node-expand-leave-to {
  opacity: 0;
  max-height: 0;
}

.node-expand-enter-to,
.node-expand-leave-from {
  max-height: 1000px;
}
</style>
