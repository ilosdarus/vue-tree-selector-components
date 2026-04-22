// 生成唯一ID的函数
let idCounter = 0;
export const generateId = () => `node_${++idCounter}`;

// 为树形数据添加唯一ID和parentId
export const enrichTreeData = (nodes, parentId = null) => {
  return nodes.map((node, index) => {
    const id = node.id || generateId();
    const enrichedNode = {
      ...node,
      id,
      parentId,
      hasChildren: !!(node.children && node.children.length > 0)
    };
    
    if (node.children && node.children.length > 0) {
      enrichedNode.children = enrichTreeData(node.children, id);
    }
    
    return enrichedNode;
  });
};

// 层级遍历树形数据
export const flattenTree = (nodes) => {
  const result = [];
  
  const traverse = (nodeList) => {
    nodeList.forEach(node => {
      result.push(node);
      if (node.children && node.children.length > 0) {
        traverse(node.children);
      }
    });
  };
  
  traverse(nodes);
  return result;
};

// 根据ID查找节点
export const findNodeById = (nodes, id) => {
  const flatNodes = flattenTree(nodes);
  return flatNodes.find(node => node.id === id);
};

// 获取所有子节点ID
export const getAllChildIds = (node) => {
  const ids = [];
  
  const collect = (n) => {
    ids.push(n.id);
    if (n.children && n.children.length > 0) {
      n.children.forEach(collect);
    }
  };
  
  if (node.children && node.children.length > 0) {
    node.children.forEach(collect);
  }
  
  return ids;
};

// 获取所有子节点（包括自身）
export const getAllDescendants = (node) => {
  const nodes = [];
  
  const collect = (n) => {
    nodes.push(n);
    if (n.children && n.children.length > 0) {
      n.children.forEach(collect);
    }
  };
  
  collect(node);
  return nodes;
};

// 搜索树形数据，返回匹配的节点及其所有祖先节点
export const searchTree = (nodes, keyword) => {
  if (!keyword || keyword.trim() === '') {
    return {
      filteredNodes: nodes,
      matchedIds: new Set()
    };
  }
  
  const lowerKeyword = keyword.toLowerCase();
  const matchedIds = new Set();
  const ancestorIds = new Set();
  
  // 先找出所有匹配的节点
  const flatNodes = flattenTree(nodes);
  flatNodes.forEach(node => {
    if (node.name.toLowerCase().includes(lowerKeyword)) {
      matchedIds.add(node.id);
      // 收集所有祖先节点ID
      let current = node;
      while (current.parentId) {
        ancestorIds.add(current.parentId);
        const parent = flatNodes.find(n => n.id === current.parentId);
        if (parent) {
          current = parent;
        } else {
          break;
        }
      }
    }
  });
  
  // 构建过滤后的树，只包含匹配节点及其祖先
  const filterTree = (nodeList) => {
    return nodeList
      .filter(node => matchedIds.has(node.id) || ancestorIds.has(node.id))
      .map(node => {
        const filteredNode = { ...node };
        if (node.children && node.children.length > 0) {
          filteredNode.children = filterTree(node.children);
        }
        return filteredNode;
      });
  };
  
  return {
    filteredNodes: filterTree(nodes),
    matchedIds
  };
};

// 高亮搜索结果中的匹配文本
export const highlightText = (text, keyword) => {
  if (!keyword || keyword.trim() === '') {
    return text;
  }
  
  const lowerKeyword = keyword.toLowerCase();
  const lowerText = text.toLowerCase();
  
  // 找到所有匹配的位置
  const matches = [];
  let index = lowerText.indexOf(lowerKeyword);
  while (index !== -1) {
    matches.push({
      start: index,
      end: index + lowerKeyword.length
    });
    index = lowerText.indexOf(lowerKeyword, index + 1);
  }
  
  if (matches.length === 0) {
    return text;
  }
  
  // 构建带高亮的HTML
  let result = '';
  let lastEnd = 0;
  
  matches.forEach(match => {
    // 添加匹配前的文本
    result += text.substring(lastEnd, match.start);
    // 添加高亮的匹配文本
    result += `<span class="highlight">${text.substring(match.start, match.end)}</span>`;
    lastEnd = match.end;
  });
  
  // 添加最后一部分文本
  result += text.substring(lastEnd);
  
  return result;
};

// 检查节点的所有子节点是否都被选中
export const areAllChildrenChecked = (node, checkedIds) => {
  if (!node.hasChildren || !node.children || node.children.length === 0) {
    return true;
  }
  
  return node.children.every(child => {
    // 检查当前子节点是否被选中
    const isChildChecked = checkedIds.has(child.id);
    if (!isChildChecked) {
      return false;
    }
    
    // 递归检查子节点的子节点
    return areAllChildrenChecked(child, checkedIds);
  });
};

// 检查节点是否有部分子节点被选中（但不是全部）
export const isPartiallyChecked = (node, checkedIds) => {
  if (!node.hasChildren || !node.children || node.children.length === 0) {
    return false;
  }
  
  let hasChecked = false;
  let hasUnchecked = false;
  
  const check = (n) => {
    if (checkedIds.has(n.id)) {
      hasChecked = true;
    } else {
      hasUnchecked = true;
    }
    
    if (n.children && n.children.length > 0) {
      n.children.forEach(check);
    }
  };
  
  node.children.forEach(check);
  
  return hasChecked && hasUnchecked;
};

// 获取智能显示的选中节点（如果父节点的所有子节点都被选中，只显示父节点）
export const getSmartSelectedNodes = (nodes, checkedIds) => {
  const flatNodes = flattenTree(nodes);
  const checkedNodes = flatNodes.filter(node => checkedIds.has(node.id));
  
  // 找出应该被隐藏的节点（它们的父节点已经被选中，并且父节点的所有子节点都被选中）
  const nodesToHide = new Set();
  
  checkedNodes.forEach(node => {
    // 向上查找祖先节点
    let current = node;
    while (current.parentId) {
      const parent = flatNodes.find(n => n.id === current.parentId);
      if (parent && checkedIds.has(parent.id)) {
        // 检查父节点的所有子节点是否都被选中
        if (areAllChildrenChecked(parent, checkedIds)) {
          // 如果是，当前节点应该被隐藏
          nodesToHide.add(node.id);
          break;
        }
      }
      if (parent) {
        current = parent;
      } else {
        break;
      }
    }
  });
  
  // 返回不应该被隐藏的选中节点
  return checkedNodes.filter(node => !nodesToHide.has(node.id));
};

// 检查节点是否是叶子节点
export const isLeafNode = (node) => {
  return !node.hasChildren || !node.children || node.children.length === 0;
};
