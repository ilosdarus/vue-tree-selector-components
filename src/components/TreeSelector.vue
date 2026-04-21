<template>
  <div class="tree-selector" ref="selectorRef">
    <!-- 输入框区域 -->
    <div 
      class="tree-selector-input" 
      :class="{ 'is-focused': isDropdownOpen, 'is-disabled': disabled }"
      @click="toggleDropdown"
    >
      <!-- 已选择的标签 -->
      <div class="selected-tags" v-if="smartSelectedNodes.length > 0">
        <span 
          v-for="node in smartSelectedNodes" 
          :key="node.id" 
          class="tag-pill"
        >
          {{ node.name }}
          <span 
            class="tag-remove" 
            @click.stop="removeTag(node)"
          >
            ×
          </span>
        </span>
      </div>
      
      <!-- 占位符 -->
      <span 
        class="placeholder" 
        v-if="smartSelectedNodes.length === 0 && !searchKeyword"
      >
        {{ placeholder }}
      </span>
      
      <!-- 搜索输入框 -->
      <input 
        v-model="searchKeyword"
        placeholder=""
        class="search-input"
        @focus="handleInputFocus"
        @input="handleSearchInput"
        @click="handleInputClick"
      />
      
      <!-- 下拉箭头 -->
      <span class="dropdown-arrow" :class="{ 'is-open': isDropdownOpen }">
        ▼
      </span>
      
      <!-- 清除按钮 -->
      <span 
        v-if="smartSelectedNodes.length > 0" 
        class="clear-btn"
        @click.stop="clearSelection"
      >
        ×
      </span>
    </div>
    
    <!-- 下拉面板 -->
    <transition name="dropdown">
      <div 
        v-show="isDropdownOpen" 
        class="tree-selector-dropdown"
        ref="dropdownRef"
      >
        <!-- 树形结构 -->
        <div class="tree-container">
          <TreeNode
            v-for="node in displayNodes"
            :key="node.id"
            :node="node"
            :level="0"
            :expanded-ids="expandedIds"
            :checked-ids="checkedIds"
            :search-keyword="searchKeyword"
            :matched-ids="matchedIds"
            :multiple="multiple"
            @toggle-expand="handleToggleExpand"
            @toggle-check="handleToggleCheck"
          />
          
          <!-- 无结果提示 -->
          <div v-if="displayNodes.length === 0 && searchKeyword" class="no-results">
            无匹配结果
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import TreeNode from './TreeNode.vue';
import {
  enrichTreeData,
  flattenTree,
  findNodeById,
  getAllChildIds,
  getAllDescendants,
  searchTree,
  getSmartSelectedNodes,
  areAllChildrenChecked
} from '../utils/treeUtils';

// Props
const props = defineProps({
  modelValue: {
    type: [Array, String, Number, Object],
    default: () => []
  },
  data: {
    type: Array,
    default: () => []
  },
  multiple: {
    type: Boolean,
    default: false
  },
  placeholder: {
    type: String,
    default: '请选择'
  },
  disabled: {
    type: Boolean,
    default: false
  },
  clearable: {
    type: Boolean,
    default: true
  }
});

// Emits
const emit = defineEmits(['update:modelValue', 'change']);

// Refs
const selectorRef = ref(null);
const dropdownRef = ref(null);

// State
const isDropdownOpen = ref(false);
const searchKeyword = ref('');
const expandedIds = ref(new Set());
const checkedIds = ref(new Set());
const matchedIds = ref(new Set());
const enrichedData = ref([]);

// Computed
const displayNodes = computed(() => {
  if (!searchKeyword.value) {
    return enrichedData.value;
  }
  
  const result = searchTree(enrichedData.value, searchKeyword.value);
  matchedIds.value = result.matchedIds;
  
  // 搜索时自动展开匹配节点的所有祖先
  if (searchKeyword.value) {
    const flatNodes = flattenTree(enrichedData.value);
    result.matchedIds.forEach(id => {
      let node = flatNodes.find(n => n.id === id);
      while (node && node.parentId) {
        expandedIds.value.add(node.parentId);
        node = flatNodes.find(n => n.id === node.parentId);
      }
    });
  }
  
  return result.filteredNodes;
});

const smartSelectedNodes = computed(() => {
  return getSmartSelectedNodes(enrichedData.value, checkedIds.value);
});

// Methods - 定义在 watch 之前，避免提升问题
const updateCheckedIdsFromModel = (modelValue) => {
  const newCheckedIds = new Set();
  
  if (props.multiple) {
    if (Array.isArray(modelValue)) {
      modelValue.forEach(val => {
        const id = getNodeIdFromValue(val);
        if (id) {
          newCheckedIds.add(id);
        }
      });
    }
  } else {
    const id = getNodeIdFromValue(modelValue);
    if (id) {
      newCheckedIds.add(id);
    }
  }
  
  checkedIds.value = newCheckedIds;
};

const getNodeIdFromValue = (value) => {
  if (value === null || value === undefined) {
    return null;
  }
  
  // 如果是对象，查找对应的节点
  if (typeof value === 'object') {
    const flatNodes = flattenTree(enrichedData.value);
    const node = flatNodes.find(n => {
      // 比较所有属性
      return Object.keys(value).every(key => n[key] === value[key]);
    });
    return node ? node.id : null;
  }
  
  // 否则假设是ID
  return value;
};

const getValueFromNodeId = (id) => {
  const flatNodes = flattenTree(enrichedData.value);
  const node = flatNodes.find(n => n.id === id);
  return node || id;
};

const emitModelValue = () => {
  let value;
  
  if (props.multiple) {
    value = Array.from(checkedIds.value).map(id => getValueFromNodeId(id));
  } else {
    const firstId = Array.from(checkedIds.value)[0];
    value = firstId ? getValueFromNodeId(firstId) : null;
  }
  
  emit('update:modelValue', value);
  emit('change', value);
};

const toggleDropdown = () => {
  if (props.disabled) return;
  isDropdownOpen.value = !isDropdownOpen.value;
};

const handleToggleExpand = (nodeId) => {
  if (expandedIds.value.has(nodeId)) {
    expandedIds.value.delete(nodeId);
  } else {
    expandedIds.value.add(nodeId);
  }
};

const handleToggleCheck = (node, checked) => {
  if (props.multiple) {
    // 多选模式
    const flatNodes = flattenTree(enrichedData.value);
    const nodeInstance = flatNodes.find(n => n.id === node.id);
    
    if (!nodeInstance) return;
    
    if (checked) {
      // 勾选：添加当前节点及其所有子节点
      const allDescendants = getAllDescendants(nodeInstance);
      allDescendants.forEach(n => {
        checkedIds.value.add(n.id);
      });
      
      // 检查并更新父节点
      updateParentCheckState(nodeInstance, flatNodes);
    } else {
      // 取消勾选：移除当前节点及其所有子节点
      const allDescendants = getAllDescendants(nodeInstance);
      allDescendants.forEach(n => {
        checkedIds.value.delete(n.id);
      });
      
      // 取消所有祖先节点的勾选
      let current = nodeInstance;
      while (current.parentId) {
        checkedIds.value.delete(current.parentId);
        current = flatNodes.find(n => n.id === current.parentId);
      }
    }
  } else {
    // 单选模式
    checkedIds.value.clear();
    if (checked) {
      checkedIds.value.add(node.id);
    }
    isDropdownOpen.value = false;
  }
  
  emitModelValue();
};

const updateParentCheckState = (node, flatNodes) => {
  // 向上遍历父节点
  let current = node;
  while (current.parentId) {
    const parent = flatNodes.find(n => n.id === current.parentId);
    if (parent) {
      // 检查父节点的所有子节点是否都被选中
      if (areAllChildrenChecked(parent, checkedIds.value)) {
        checkedIds.value.add(parent.id);
      }
      current = parent;
    } else {
      break;
    }
  }
};

const handleInputFocus = () => {
  // 输入框获得焦点时打开下拉框
  if (!isDropdownOpen.value) {
    isDropdownOpen.value = true;
  }
};

const handleInputClick = (event) => {
  // 阻止事件冒泡，避免触发 toggleDropdown 导致下拉框关闭
  event.stopPropagation();
  // 确保下拉框是打开的
  if (!isDropdownOpen.value) {
    isDropdownOpen.value = true;
  }
};

const handleSearchInput = () => {
  // 搜索时自动打开下拉框
  if (!isDropdownOpen.value) {
    isDropdownOpen.value = true;
  }
};

const removeTag = (node) => {
  const flatNodes = flattenTree(enrichedData.value);
  const nodeInstance = flatNodes.find(n => n.id === node.id);
  
  if (!nodeInstance) return;
  
  // 移除当前节点及其所有子节点
  const allDescendants = getAllDescendants(nodeInstance);
  allDescendants.forEach(n => {
    checkedIds.value.delete(n.id);
  });
  
  // 取消所有祖先节点的勾选
  let current = nodeInstance;
  while (current.parentId) {
    checkedIds.value.delete(current.parentId);
    current = flatNodes.find(n => n.id === current.parentId);
  }
  
  emitModelValue();
};

const clearSelection = () => {
  checkedIds.value.clear();
  emitModelValue();
};

// 点击外部关闭下拉框
const handleClickOutside = (event) => {
  if (
    selectorRef.value && 
    !selectorRef.value.contains(event.target) &&
    dropdownRef.value &&
    !dropdownRef.value.contains(event.target)
  ) {
    isDropdownOpen.value = false;
    searchKeyword.value = '';
  }
};

// Watch - 现在所有函数都已定义
watch(() => props.data, (newData) => {
  if (newData) {
    enrichedData.value = enrichTreeData(newData);
    // 默认展开第一级
    enrichedData.value.forEach(node => {
      expandedIds.value.add(node.id);
    });
  }
}, { immediate: true, deep: true });

watch(() => props.modelValue, (newVal) => {
  if (newVal) {
    updateCheckedIdsFromModel(newVal);
  }
}, { immediate: true, deep: true });

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});
</script>

<style scoped>
.tree-selector {
  position: relative;
  width: 100%;
  min-width: 200px;
}

.tree-selector-input {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  min-height: 40px;
  padding: 4px 30px 4px 8px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background-color: #fff;
  cursor: pointer;
  transition: border-color 0.2s;
  position: relative;
}

.tree-selector-input:hover {
  border-color: #c0c4cc;
}

.tree-selector-input.is-focused {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.tree-selector-input.is-disabled {
  background-color: #f5f7fa;
  cursor: not-allowed;
  color: #c0c4cc;
}

.selected-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-right: 4px;
}

.tag-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  background-color: #ecf5ff;
  color: #409eff;
  border-radius: 4px;
  font-size: 12px;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tag-remove {
  margin-left: 4px;
  cursor: pointer;
  font-size: 14px;
  line-height: 1;
}

.tag-remove:hover {
  color: #66b1ff;
}

.placeholder {
  color: #c0c4cc;
  font-size: 14px;
}

.search-input {
  flex: 1;
  min-width: 60px;
  border: none;
  outline: none;
  font-size: 14px;
  background: transparent;
}

.search-input::placeholder {
  color: #c0c4cc;
}

.dropdown-arrow {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 12px;
  color: #c0c4cc;
  transition: transform 0.2s;
}

.dropdown-arrow.is-open {
  transform: translateY(-50%) rotate(180deg);
}

.clear-btn {
  position: absolute;
  right: 30px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 16px;
  color: #c0c4cc;
  cursor: pointer;
  line-height: 1;
}

.clear-btn:hover {
  color: #909399;
}

.tree-selector-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  margin-top: 4px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  background-color: #fff;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  z-index: 1000;
  max-height: 300px;
  overflow-y: auto;
}

.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.2s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.tree-container {
  padding: 4px 0;
}

.no-results {
  padding: 20px;
  text-align: center;
  color: #909399;
  font-size: 14px;
}
</style>
