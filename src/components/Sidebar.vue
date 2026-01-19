<template>
  <div class="sidebar-panel">
    <div class="logo-area">
        <i class="fas fa-shapes logo-icon"></i> &nbsp; GRAPHIC PRO
    </div>

    <div class="text-tool-box">
        <div class="panel-head">文字工坊</div>
        <div class="tool-row">
            <input type="text" v-model="textInput" class="std-input" placeholder="输入内容...">
        </div>
        <div class="tool-row">
            <input type="number" v-model="textSize" class="std-input" style="width:80px" min="8">
            <button class="icon-btn" :class="{active: isBold}" @click="isBold=!isBold"><i class="fas fa-bold"></i></button>
            <button class="icon-btn" :class="{active: isItalic}" @click="isItalic=!isItalic"><i class="fas fa-italic"></i></button>
            <button class="btn-main" style="width:auto; flex:1; padding:8px" @click="addText">添加</button>
        </div>
    </div>

    <div class="upload-box" style="padding:12px; border-bottom:1px solid var(--border)">
        <label class="btn-main">
            <i class="fas fa-cloud-upload-alt"></i> 上传素材
            <input type="file" hidden accept="image/*, .svg" @change="handleUpload">
        </label>
    </div>

    <div class="library-container">
        <div v-for="(paths, category) in library" :key="category" class="accordion-item">
            <div class="accordion-header" :class="{ active: activeCategory === category }" @click="toggleCategory(category)">
                <span>{{ category }} <small style="opacity:0.5; font-weight:normal">({{ paths.length }})</small></span>
                <i class="fas fa-chevron-down"></i>
            </div>
            
            <div class="accordion-content" v-show="activeCategory === category">
                <div class="assets-grid">
                    <div 
                        v-for="(p, i) in paths.slice((pageMap[category] - 1) * PAGE_SIZE, pageMap[category] * PAGE_SIZE)" 
                        :key="i" 
                        class="asset-item" 
                        @click="addPath(p)"
                    >
                        <div v-if="p.trim().startsWith('<svg')" v-html="p" class="full-svg-icon"></div>
                        <svg v-else :viewBox="category === '我的图标' ? '0 0 1024 1024' : '0 0 24 24'" style="pointer-events:none">
                            <path :d="p"/>
                        </svg>
                    </div>
                </div>

                <div v-if="paths.length > PAGE_SIZE" class="pagination-bar">
                    <button 
                        class="page-btn" 
                        :disabled="pageMap[category] <= 1"
                        @click="changePage(category, -1)"
                        title="上一页"
                    >
                        <i class="fas fa-chevron-left"></i>
                    </button>
                    
                    <span class="page-info">
                        {{ pageMap[category] }} / {{ Math.ceil(paths.length / PAGE_SIZE) }}
                    </span>
                    
                    <button 
                        class="page-btn" 
                        :disabled="pageMap[category] >= Math.ceil(paths.length / PAGE_SIZE)"
                        @click="changePage(category, 1)"
                        title="下一页"
                    >
                        <i class="fas fa-chevron-right"></i>
                    </button>
                </div>
            </div>
        </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { canvasManager } from '../core/CanvasManager';
import { pathDB } from '../data/library';
import { fabric } from 'fabric';

const textInput = ref('智能辅助设计');
const textSize = ref(40);
const isBold = ref(false);
const isItalic = ref(false);
const library = pathDB;

// --- 分页配置 ---
const ITEMS_PER_ROW = 4; // 4列
const ROWS_PER_PAGE = 6; // 6行
const PAGE_SIZE = ITEMS_PER_ROW * ROWS_PER_PAGE; // 每页 24 个

const pageMap = reactive({}); 
for (const key in library) { pageMap[key] = 1; }

const changePage = (cat, delta) => {
    const totalPages = Math.ceil(library[cat].length / PAGE_SIZE);
    const newPage = pageMap[cat] + delta;
    if (newPage >= 1 && newPage <= totalPages) pageMap[cat] = newPage;
};

const activeCategory = ref('基础形状');
const toggleCategory = (cat) => {
    if (activeCategory.value === cat) activeCategory.value = '';
    else activeCategory.value = cat;
};

const addText = () => {
    const text = new fabric.IText(textInput.value, {
        left: canvasManager.canvas.width / 2, top: canvasManager.canvas.height / 2,
        fontSize: textSize.value, fontWeight: isBold.value ? 'bold' : 'normal', fontStyle: isItalic.value ? 'italic' : 'normal',
        fontFamily: 'Inter', fill: '#333333', originX: 'center', originY: 'center'
    });
    canvasManager.canvas.add(text); canvasManager.canvas.setActiveObject(text); canvasManager.history.save();
};

const addPath = (d) => {
    if (d.trim().startsWith('<svg')) {
        fabric.loadSVGFromString(d, (objects, options) => {
            const group = fabric.util.groupSVGElements(objects, options);
            group.set({ left: canvasManager.canvas.width/2, top: canvasManager.canvas.height/2, originX: 'center', originY: 'center' });
            group.scaleToWidth(200);
            canvasManager.canvas.add(group); canvasManager.canvas.setActiveObject(group); canvasManager.history.save();
        });
    } else {
        const path = new fabric.Path(d, { fill: '#3794ff' });
        path.set({ left: canvasManager.canvas.width/2, top: canvasManager.canvas.height/2, originX:'center', originY:'center'});
        path.scaleToWidth(200); 
        canvasManager.canvas.add(path); canvasManager.canvas.setActiveObject(path); canvasManager.history.save();
    }
};

const handleUpload = (e) => {
    const file = e.target.files[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = (f) => {
        const data = f.target.result;
        if (file.type.includes('svg')) {
            fabric.loadSVGFromURL(data, (objects, options) => {
                const group = fabric.util.groupSVGElements(objects, options);
                group.set({ left: canvasManager.canvas.width/2, top: canvasManager.canvas.height/2, originX: 'center', originY: 'center' });
                group.scaleToWidth(200); 
                canvasManager.canvas.add(group); canvasManager.canvas.setActiveObject(group); canvasManager.history.save();
            });
        } else {
            fabric.Image.fromURL(data, (img) => {
                img.set({ left: canvasManager.canvas.width/2, top: canvasManager.canvas.height/2, originX: 'center', originY: 'center' });
                img.scaleToWidth(300);
                canvasManager.canvas.add(img); canvasManager.canvas.setActiveObject(img); canvasManager.history.save();
            });
        }
    };
    reader.readAsDataURL(file); e.target.value = '';
};
</script>

<style scoped>
/* ★★★ 关键修改 1：限制侧边栏高度并使用 Flex 布局 ★★★ */
.sidebar-panel {
    /* 不设置固定 width，让父级 Grid/Flex 控制宽度，防止撑满全屏 */
    height: 100%;           /* 限制高度为父容器的 100% */
    background: var(--bg-sidebar);
    border-right: 1px solid var(--border);
    display: flex;          /* 启用 Flex */
    flex-direction: column; /* 垂直排列 */
    overflow: hidden;       /* 隐藏溢出，防止出现双滚动条 */
}

/* ★★★ 关键修改 2：让素材库区域自适应剩余高度并出现滚动条 ★★★ */
.library-container {
    flex: 1;                /* 自动占据剩余空间 */
    overflow-y: auto;       /* 内容超出时显示垂直滚动条 */
    min-height: 0;          /* 修复 Flex 子项溢出问题 */
    padding-bottom: 20px;
    
    /* 强制显示并美化滚动条 (Chrome/Safari/Edge) */
    /* 这就是您想要的“滑动按钮” */
    scrollbar-width: thin; 
    scrollbar-color: #555 #222;
}

/* 滚动条轨道 */
.library-container::-webkit-scrollbar {
    width: 10px; /* 增加宽度，更容易点击 */
}
.library-container::-webkit-scrollbar-track {
    background: #1e1e1e; /* 轨道颜色 */
}
/* 滚动条滑块 (滑动按钮) */
.library-container::-webkit-scrollbar-thumb {
    background-color: #555; /* 滑块颜色 */
    border-radius: 5px;
    border: 2px solid #1e1e1e; /* 增加边框让滑块更圆润 */
}
.library-container::-webkit-scrollbar-thumb:hover {
    background-color: var(--accent); /* 鼠标悬停变色 */
}

/* 其他样式保持不变 */
.accordion-item { border-bottom: 1px solid #333; }
.accordion-header {
    width: 100%; padding: 12px 15px; background: #252525; color: var(--text-sub);
    font-size: 12px; font-weight: 700; text-transform: uppercase; cursor: pointer;
    display: flex; justify-content: space-between; align-items: center; transition: 0.2s; letter-spacing: 0.5px;
}
.accordion-header:hover { color: #fff; background: #2a2a2a; }
.accordion-header.active { color: var(--accent); border-left: 3px solid var(--accent); background: #222; }
.accordion-header i { transition: transform 0.3s; font-size: 12px; }
.accordion-header.active i { transform: rotate(180deg); }
.accordion-content { padding: 10px; background: var(--bg-sidebar); }

.assets-grid { 
    display: grid; 
    grid-template-columns: repeat(4, 1fr); 
    gap: 8px; 
    min-height: 200px; 
}
.asset-item {
    aspect-ratio: 1; background: var(--bg-tool); border-radius: 6px; display: flex; align-items: center; justify-content: center;
    cursor: pointer; border: 1px solid transparent; transition: all 0.2s; padding: 4px; overflow: hidden;
}
.asset-item:hover { background: #444; border-color: var(--accent); transform: scale(1.1); z-index: 2; box-shadow: 0 6px 15px rgba(0,0,0,0.5); }
.asset-item svg { width: 100%; height: 100%; fill: #bbb; display: block; transition: fill 0.2s; }
.asset-item:hover svg { fill: var(--accent-light); }

.full-svg-icon { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
:deep(.full-svg-icon svg) { width: 100% !important; height: 100% !important; fill: unset; }

.pagination-bar {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 15px;
    margin-top: 15px;
    padding-top: 10px;
    border-top: 1px solid #333;
}
.page-btn {
    background: #2a2a2a; border: 1px solid #444; color: #ccc; width: 28px; height: 28px;
    border-radius: 4px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s;
}
.page-btn:hover:not(:disabled) { background: var(--accent); color: white; border-color: var(--accent); }
.page-btn:disabled { opacity: 0.3; cursor: not-allowed; }
.page-info { font-size: 12px; color: #888; min-width: 40px; text-align: center; }
</style>