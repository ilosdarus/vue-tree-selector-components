<template>
  <div class="app">
    <div class="container">
      <header class="header">
        <h1>Vue 树形下拉选择器</h1>
        <p class="description">一个功能完整的 Vue 3 树形下拉框选择器组件</p>
      </header>
      
      <main class="main">
        <!-- 多选模式示例 -->
        <section class="demo-section">
          <h2>多选模式</h2>
          <p class="section-description">
            支持级联勾选：勾选父节点自动勾选所有子节点，子节点全选时自动勾选父节点。<br>
            输入框显示智能汇总：如果某个元素的下级元素勾满了，只显示这个元素本身。
          </p>
          
          <div class="demo-row">
            <div class="demo-item">
              <label>技术栈选择：</label>
              <TreeSelector
                v-model="selectedMultiple"
                :data="treeData"
                :multiple="true"
                placeholder="请选择技术栈"
                @change="handleMultipleChange"
              />
            </div>
          </div>
          
          <div class="result-box">
            <h4>当前选中值（完整）：</h4>
            <pre>{{ JSON.stringify(selectedMultiple, null, 2) }}</pre>
          </div>
        </section>
        
        <!-- 单选模式示例 -->
        <section class="demo-section">
          <h2>单选模式</h2>
          <p class="section-description">
            简单的单选模式，点击即可选中，不支持级联勾选。
          </p>
          
          <div class="demo-row">
            <div class="demo-item">
              <label>首选框架：</label>
              <TreeSelector
                v-model="selectedSingle"
                :data="treeData"
                :multiple="false"
                placeholder="请选择首选框架"
                @change="handleSingleChange"
              />
            </div>
          </div>
          
          <div class="result-box">
            <h4>当前选中值：</h4>
            <pre>{{ JSON.stringify(selectedSingle, null, 2) }}</pre>
          </div>
        </section>
        
        <!-- 功能特性说明 -->
        <section class="features-section">
          <h2>功能特性</h2>
          <ul class="features-list">
            <li>✅ 支持单选和多选两种模式</li>
            <li>✅ 级联勾选：勾选父节点自动勾选所有子节点</li>
            <li>✅ 反向级联：子节点全选时自动勾选父节点</li>
            <li>✅ 支持展开/折叠树形结构</li>
            <li>✅ 支持搜索功能，搜索结果高亮显示</li>
            <li>✅ 输入框显示智能汇总：子节点全选时只显示父节点</li>
            <li>✅ 小药丸形式显示已选项，支持单独删除</li>
            <li>✅ 一键清除所有选择</li>
            <li>✅ 点击外部自动关闭下拉框</li>
          </ul>
        </section>
        
        <!-- 操作提示 -->
        <section class="tips-section">
          <h2>操作提示</h2>
          <div class="tips-content">
            <p><strong>搜索功能：</strong>在输入框中输入关键词，会自动过滤并高亮匹配的节点，同时展开所有匹配节点的祖先节点。</p>
            <p><strong>级联勾选：</strong>在多选模式下，勾选一个父节点会自动勾选其所有子节点；当手动勾选了一个父节点的所有子节点时，父节点会自动被勾选。</p>
            <p><strong>智能显示：</strong>当某个父节点的所有子节点都被选中时，输入框中只会显示这个父节点，而不会显示所有子节点，保持界面简洁。</p>
            <p><strong>删除选项：</strong>点击小药丸上的 × 按钮可以删除该选项及其所有子节点（如果是父节点的话）。</p>
          </div>
        </section>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import TreeSelector from './components/TreeSelector.vue';
import sampleData from '../sample-data.json';

// 树形数据
const treeData = ref(sampleData);

// 多选模式选中值
const selectedMultiple = ref([]);

// 单选模式选中值
const selectedSingle = ref(null);

// 处理多选变化
const handleMultipleChange = (value) => {
  console.log('多选变化:', value);
};

// 处理单选变化
const handleSingleChange = (value) => {
  console.log('单选变化:', value);
};
</script>

<style scoped>
.app {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 40px 20px;
}

.container {
  max-width: 900px;
  margin: 0 auto;
  background-color: #fff;
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  overflow: hidden;
}

.header {
  background: linear-gradient(135deg, #409eff 0%, #667eea 100%);
  color: #fff;
  padding: 40px;
  text-align: center;
}

.header h1 {
  font-size: 2.5rem;
  margin-bottom: 10px;
  font-weight: 600;
}

.description {
  font-size: 1.1rem;
  opacity: 0.9;
}

.main {
  padding: 40px;
}

.demo-section {
  margin-bottom: 50px;
}

.demo-section h2 {
  font-size: 1.5rem;
  color: #303133;
  margin-bottom: 10px;
  padding-bottom: 10px;
  border-bottom: 2px solid #409eff;
  display: inline-block;
}

.section-description {
  color: #606266;
  font-size: 14px;
  margin-bottom: 20px;
  line-height: 1.6;
}

.demo-row {
  display: flex;
  flex-wrap: wrap;
  gap: 30px;
}

.demo-item {
  flex: 1;
  min-width: 300px;
}

.demo-item label {
  display: block;
  font-size: 14px;
  color: #606266;
  margin-bottom: 8px;
  font-weight: 500;
}

.result-box {
  margin-top: 20px;
  padding: 20px;
  background-color: #f5f7fa;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
}

.result-box h4 {
  font-size: 14px;
  color: #606266;
  margin-bottom: 10px;
}

.result-box pre {
  font-size: 12px;
  color: #303133;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 200px;
  overflow-y: auto;
}

.features-section {
  margin-bottom: 50px;
}

.features-section h2 {
  font-size: 1.5rem;
  color: #303133;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 2px solid #67c23a;
  display: inline-block;
}

.features-list {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 12px;
}

.features-list li {
  padding: 12px 16px;
  background-color: #f0f9eb;
  border-radius: 6px;
  color: #67c23a;
  font-size: 14px;
  border-left: 3px solid #67c23a;
}

.tips-section {
  background-color: #fdf6ec;
  border-radius: 8px;
  padding: 24px;
  border-left: 4px solid #e6a23c;
}

.tips-section h2 {
  font-size: 1.3rem;
  color: #e6a23c;
  margin-bottom: 16px;
}

.tips-content p {
  color: #606266;
  font-size: 14px;
  line-height: 1.8;
  margin-bottom: 12px;
}

.tips-content p:last-child {
  margin-bottom: 0;
}

.tips-content strong {
  color: #e6a23c;
}

@media (max-width: 768px) {
  .app {
    padding: 20px 10px;
  }
  
  .header {
    padding: 30px 20px;
  }
  
  .header h1 {
    font-size: 1.8rem;
  }
  
  .main {
    padding: 20px;
  }
  
  .demo-row {
    flex-direction: column;
  }
  
  .demo-item {
    min-width: auto;
  }
  
  .features-list {
    grid-template-columns: 1fr;
  }
}
</style>
