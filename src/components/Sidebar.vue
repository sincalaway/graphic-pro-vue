<template>
  <aside class="sidebar-panel" aria-label="素材与工具">
    <div class="logo-area">
        <img src="/logo.svg" alt="" width="28" height="28">
        <span class="brand-name">Graphic <span>Pro</span></span>
    </div>

    <section class="text-tool-box" aria-labelledby="text-tool-title">
        <div class="panel-head" id="text-tool-title">添加文字</div>
        <div class="tool-row">
            <label class="sr-only" for="text-input">文字内容</label>
            <input id="text-input" type="text" v-model="textInput" class="std-input" placeholder="输入文字内容…" maxlength="200" @keydown.enter="addText">
        </div>
        <div class="tool-row">
            <label class="sr-only" for="text-size">字号</label>
            <input id="text-size" type="number" v-model.number="textSize" class="std-input size-input" min="8" max="400" title="字号">
            <button class="icon-btn" :aria-pressed="isBold" @click="isBold=!isBold" title="加粗" aria-label="加粗"><i class="fas fa-bold" aria-hidden="true"></i></button>
            <button class="icon-btn" :aria-pressed="isItalic" @click="isItalic=!isItalic" title="斜体" aria-label="斜体"><i class="fas fa-italic" aria-hidden="true"></i></button>
            <button class="btn-main add-btn" :disabled="!textInput.trim()" @click="addText">
                <i class="fas fa-plus" aria-hidden="true"></i> 添加
            </button>
        </div>
    </section>

    <div class="upload-box">
        <label class="btn-main upload-btn">
            <i class="fas fa-cloud-upload-alt" aria-hidden="true"></i> 上传图片 / SVG
            <input type="file" class="sr-only" accept="image/*,.svg" @change="handleUpload">
        </label>
        <p v-if="uploadError" class="upload-error" role="alert">{{ uploadError }}</p>
    </div>

    <div class="library-container">
        <div v-if="!library" class="library-loading" aria-live="polite">
            <i class="fas fa-circle-notch fa-spin" aria-hidden="true"></i> 素材库加载中…
        </div>
        <div v-for="(paths, category) in library" :key="category" class="accordion-item">
            <button
                class="accordion-header"
                :class="{ active: activeCategory === category }"
                :aria-expanded="activeCategory === category"
                @click="toggleCategory(category)"
            >
                <span>{{ category }} <small class="count">({{ paths.length }})</small></span>
                <i class="fas fa-chevron-down" aria-hidden="true"></i>
            </button>

            <div class="accordion-content" v-if="activeCategory === category">
                <div class="assets-grid">
                    <div
                        v-for="(p, i) in pageItems(category)"
                        :key="(pageMap[category] - 1) * PAGE_SIZE + i"
                        class="asset-item"
                    >
                        <div class="visual-wrapper" aria-hidden="true">
                            <!-- 内置素材库为本地静态可信数据，才允许 v-html；用户上传内容不会走这里 -->
                            <div v-if="isSvgMarkup(p)" v-html="p" class="svg-renderer"></div>
                            <svg v-else viewBox="0 0 24 24"><path :d="p"/></svg>
                        </div>

                        <button
                            class="interaction-mask"
                            :aria-label="`添加 ${category} 素材 ${(pageMap[category] - 1) * PAGE_SIZE + i + 1}`"
                            @dragstart.prevent.stop
                            @mousedown.prevent
                            @click.stop="addPath(p)"
                        ></button>
                    </div>
                </div>

                <div v-if="paths.length > PAGE_SIZE" class="pagination-bar">
                    <button class="page-btn" aria-label="上一页" :disabled="pageMap[category] <= 1" @click="changePage(category, -1)">
                        <i class="fas fa-chevron-left" aria-hidden="true"></i>
                    </button>
                    <span class="page-info">{{ pageMap[category] }} / {{ totalPages(category) }}</span>
                    <button class="page-btn" aria-label="下一页" :disabled="pageMap[category] >= totalPages(category)" @click="changePage(category, 1)">
                        <i class="fas fa-chevron-right" aria-hidden="true"></i>
                    </button>
                </div>
            </div>
        </div>
    </div>
  </aside>
</template>

<script setup>
import { ref, reactive, shallowRef, onMounted } from 'vue';
import { canvasManager } from '../core/CanvasManager';
import { fabric } from 'fabric';

const textInput = ref('辅助设计系统');
const textSize = ref(40);
const isBold = ref(false);
const isItalic = ref(false);
const uploadError = ref('');

// 素材库约 1.1MB，改为异步按需加载，首屏不再被它阻塞
const library = shallowRef(null);

const ITEMS_PER_ROW = 4;
const ROWS_PER_PAGE = 6;
const PAGE_SIZE = ITEMS_PER_ROW * ROWS_PER_PAGE;
const MAX_UPLOAD_MB = 15;

const pageMap = reactive({});
const activeCategory = ref('基础形状');

onMounted(async () => {
    try {
        const { pathDB } = await import('../data/library');
        for (const key in pathDB) pageMap[key] = 1;
        library.value = pathDB;
    } catch (e) {
        console.error('素材库加载失败', e);
        library.value = {};
    }
});

const isSvgMarkup = (p) => {
    const t = p.trimStart();
    return t.startsWith('<svg') || t.startsWith('<?xml');
};
const totalPages = (cat) => Math.ceil(library.value[cat].length / PAGE_SIZE);
const pageItems = (cat) => library.value[cat].slice((pageMap[cat] - 1) * PAGE_SIZE, pageMap[cat] * PAGE_SIZE);

const changePage = (cat, delta) => {
    const newPage = pageMap[cat] + delta;
    if (newPage >= 1 && newPage <= totalPages(cat)) pageMap[cat] = newPage;
};

const toggleCategory = (cat) => {
    activeCategory.value = activeCategory.value === cat ? '' : cat;
};

const canvasCenter = () => ({
    left: canvasManager.canvas.width / 2,
    top: canvasManager.canvas.height / 2,
    originX: 'center',
    originY: 'center',
});

/** 统一把对象放到画布中心、选中并记录历史 */
const placeObject = (obj, width = 200) => {
    const canvas = canvasManager.canvas;
    if (!canvas || !obj) return;
    obj.set(canvasCenter());
    // 画布较小（移动端）时按比例缩小，避免超出可视区域
    const maxW = Math.min(width, canvas.width * 0.6, canvas.height * 0.6);
    obj.scaleToWidth(maxW);
    canvas.add(obj);
    obj.setCoords();
    canvas.setActiveObject(obj);
    canvas.requestRenderAll();
    canvasManager.history.save();
};

const addText = () => {
    if (!canvasManager.canvas) return;
    const content = textInput.value.trim();
    if (!content) return;
    const size = Math.min(400, Math.max(8, Number(textSize.value) || 40));
    textSize.value = size;
    const text = new fabric.IText(content, {
        ...canvasCenter(),
        fontSize: size,
        fontWeight: isBold.value ? 'bold' : 'normal',
        fontStyle: isItalic.value ? 'italic' : 'normal',
        fontFamily: 'Inter, "PingFang SC", "Microsoft YaHei", sans-serif',
        fill: '#333333',
    });
    canvasManager.canvas.add(text);
    canvasManager.canvas.setActiveObject(text);
    canvasManager.history.save();
};

const addPath = (d) => {
    if (!canvasManager.canvas) return;
    if (isSvgMarkup(d)) {
        fabric.loadSVGFromString(d, (objects, options) => {
            if (!objects || objects.length === 0) return;
            const group = fabric.util.groupSVGElements(objects, options);
            if (!group.width || !group.height) return;
            group.set({ objectCaching: false, subTargetCheck: true });
            placeObject(group);
        });
    } else {
        placeObject(new fabric.Path(d, { fill: '#7c3aed', objectCaching: false }));
    }
};

const handleUpload = (e) => {
    const input = e.target;
    const file = input.files && input.files[0];
    input.value = '';
    uploadError.value = '';
    if (!file || !canvasManager.canvas) return;
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
        uploadError.value = `文件过大（上限 ${MAX_UPLOAD_MB}MB）`;
        return;
    }
    const isSvg = file.type.includes('svg') || /\.svg$/i.test(file.name);
    if (!isSvg && !file.type.startsWith('image/')) {
        uploadError.value = '仅支持图片或 SVG 文件';
        return;
    }
    const reader = new FileReader();
    reader.onerror = () => { uploadError.value = '读取文件失败，请重试'; };
    reader.onload = (f) => {
        const data = f.target.result;
        if (isSvg) {
            // Fabric 只解析 SVG 图形元素，不执行其中的脚本
            fabric.loadSVGFromString(data, (objects, options) => {
                if (!objects || objects.length === 0) { uploadError.value = 'SVG 中没有可识别的图形'; return; }
                placeObject(fabric.util.groupSVGElements(objects, options));
            });
        } else {
            fabric.Image.fromURL(data, (img) => {
                if (!img || !img.width) { uploadError.value = '图片解析失败'; return; }
                placeObject(img, 300);
            });
        }
    };
    if (isSvg) reader.readAsText(file);
    else reader.readAsDataURL(file);
};
</script>

<style scoped>
.sidebar-panel { overflow: hidden; }

.size-input { flex: 0 0 72px; width: 72px; }
.add-btn { flex: 1; }
.upload-box { padding: 0 var(--space-3) var(--space-3); border-bottom: 1px solid var(--border); }
.upload-btn { width: 100%; background: var(--bg-tool); border: 1px dashed var(--border-strong); color: var(--text-main); font-weight: 500; }
.upload-btn:hover { background: var(--primary-soft); border-color: var(--primary-light); color: #fff; }
.upload-error { margin: 6px 0 0; font-size: var(--fs-sm); color: var(--danger); }
.library-loading { padding: var(--space-5); text-align: center; color: var(--text-muted); font-size: var(--fs-sm); }
.count { color: var(--text-muted); font-weight: 400; margin-left: 2px; }

.library-container {
    flex: 1;
    overflow-y: auto;
    min-height: 0;
    padding-bottom: 20px;
    scrollbar-width: thin; 
    scrollbar-color: var(--border-strong) transparent;
}
.library-container::-webkit-scrollbar { width: 10px; }
.library-container::-webkit-scrollbar-track { background: transparent; }
.library-container::-webkit-scrollbar-thumb { background-color: var(--border-strong); border-radius: 5px; border: 2px solid var(--panel-bg); }
.library-container::-webkit-scrollbar-thumb:hover { background-color: var(--accent); }

.accordion-item { border-bottom: 1px solid var(--border); }
.accordion-header {
    width: 100%; padding: 12px 14px; background: transparent; color: var(--text-sub);
    font-size: var(--fs-md); font-weight: 600; cursor: pointer; border: none; border-left: 3px solid transparent;
    display: flex; justify-content: space-between; align-items: center; transition: background .15s, color .15s; text-align: left;
}
.accordion-header:hover { color: #fff; background: var(--bg-elev); }
.accordion-header.active { color: var(--primary-light); border-left-color: var(--primary-light); background: var(--bg-elev); }
.accordion-header i { transition: transform 0.3s; font-size: 12px; }
.accordion-header.active i { transform: rotate(180deg); }
.accordion-content { padding: 10px 4px; }

.assets-grid { 
    display: grid; 
    grid-template-columns: repeat(4, 1fr); 
    gap: 8px; 
    min-height: 200px; 
}

/* 容器：相对定位，为了让遮罩层 absolute 覆盖 */
.asset-item {
    position: relative;
    aspect-ratio: 1; 
    background: var(--bg-tool); 
    border-radius: 6px; 
    border: 1px solid transparent; 
    transition: all 0.2s; 
    padding: 4px; 
    overflow: hidden; /* 防止溢出内容影响布局，但遮罩层必须覆盖内部所有 */
}
.asset-item { fill: #cfc9dc; }
.asset-item:hover, .asset-item:focus-within { background: var(--bg-hover); border-color: var(--primary-light); fill: #fff; transform: scale(1.06); z-index: 2; box-shadow: var(--shadow-md); }

/* ★★★ 视觉层修正 ★★★ 
   1. pointer-events: none 禁止所有鼠标交互
   2. 强制宽度高度 100%，防止 200px 的 SVG 撑开或溢出
*/
.visual-wrapper {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none !important;
}

.visual-wrapper svg,
.svg-renderer {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
}

/* ★★★ CSS 核心修复：强制约束所有 SVG 尺寸 ★★★ 
   无论 v-html 里的 svg 标签写了 width=200 还是 width=5000，
   这里都会强制把它压回容器大小。
   同时彻底禁止选中。
*/
:deep(svg) {
    width: 100% !important;
    height: 100% !important;
    max-width: 100% !important;
    max-height: 100% !important;
    pointer-events: none !important;
    user-select: none !important;
    -webkit-user-drag: none !important;
}

/* ★★★ 交互遮罩层 ★★★
   覆盖在所有内容之上
*/
.interaction-mask {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 100;
    cursor: pointer;
    background: transparent;
    border: none;
    padding: 0;
    border-radius: inherit;
}
.interaction-mask:focus-visible { outline: 2px solid var(--primary-light); outline-offset: -2px; }

/* 分页 */
.pagination-bar {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 15px;
    margin-top: 15px;
    padding-top: 10px;
    border-top: 1px solid var(--border);
}
.page-btn {
    background: var(--bg-tool); border: 1px solid var(--border-strong); color: var(--text-sub); width: 30px; height: 30px;
    border-radius: 4px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s;
}
.page-btn:hover:not(:disabled) { background: var(--primary); color: white; border-color: var(--primary); }
.page-btn:disabled { opacity: 0.3; cursor: not-allowed; }
.page-info { font-size: var(--fs-sm); color: var(--text-muted); font-variant-numeric: tabular-nums; min-width: 40px; text-align: center; }
</style>