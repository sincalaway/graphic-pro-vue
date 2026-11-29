<template>
  <main class="workspace" aria-label="画布工作区">
    <div class="float-toolbar" role="toolbar" aria-label="编辑工具">
        <button @click="undo" :disabled="!state.canUndo" title="撤销 (Ctrl+Z)" aria-label="撤销"><i class="fas fa-undo" aria-hidden="true"></i></button>
        <button @click="redo" :disabled="!state.canRedo" title="重做 (Ctrl+Y / Ctrl+Shift+Z)" aria-label="重做"><i class="fas fa-redo" aria-hidden="true"></i></button>
        <div class="sep" aria-hidden="true"></div>

        <button @click="cm.cloneObject()" :disabled="!state.hasSelection" title="复制 (Ctrl+C)" aria-label="复制"><i class="fas fa-copy" aria-hidden="true"></i></button>
        <button class="danger" @click="action('del')" :disabled="!state.hasSelection" title="删除 (Delete)" aria-label="删除"><i class="fas fa-trash" aria-hidden="true"></i></button>
        <div class="sep" aria-hidden="true"></div>

        <button @click="action('group')" :disabled="state.selectionType !== 'activeSelection'" title="成组（需多选）" aria-label="成组"><i class="fas fa-object-group" aria-hidden="true"></i></button>
        <button @click="action('ungroup')" :disabled="state.selectionType !== 'group'" title="解组" aria-label="解组"><i class="fas fa-object-ungroup" aria-hidden="true"></i></button>
        <button @click="cm.setLayer('front')" :disabled="!state.hasSelection" title="置顶" aria-label="置顶"><i class="fas fa-arrow-up" aria-hidden="true"></i></button>
        <button @click="cm.setLayer('back')" :disabled="!state.hasSelection" title="置底" aria-label="置底"><i class="fas fa-arrow-down" aria-hidden="true"></i></button>
        <div class="sep" aria-hidden="true"></div>

        <button class="save-btn" @click="cm.export('png')" title="导出 PNG" aria-label="导出 PNG"><i class="fas fa-file-image" aria-hidden="true"></i></button>
        <button class="save-btn" @click="cm.export('svg')" title="导出 SVG" aria-label="导出 SVG"><i class="fas fa-bezier-curve" aria-hidden="true"></i></button>
    </div>

    <button class="grid-toggle" :aria-pressed="state.gridOn" @click="toggleGrid">
        <i class="fas fa-border-all" aria-hidden="true"></i> 网格参考
    </button>

    <div class="canvas-wrapper" ref="wrapper">
        <canvas id="c" aria-label="设计画布"></canvas>
    </div>
  </main>
</template>

<script setup>
import { onMounted, onUnmounted, ref, reactive } from 'vue';
import { canvasManager } from '../core/CanvasManager';

const cm = canvasManager;
const wrapper = ref(null);
let resizeObserver = null;
let resizeRaf = 0;

// 工具栏按钮状态（禁用态），由画布事件驱动刷新
const state = reactive({ canUndo: false, canRedo: false, hasSelection: false, selectionType: '', gridOn: false });
const refreshState = () => {
    const canvas = cm.canvas;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    state.hasSelection = !!active;
    state.selectionType = active ? active.type : '';
    state.canUndo = !!cm.history && cm.history.undoStack.length > 0;
    state.canRedo = !!cm.history && cm.history.redoStack.length > 0;
    state.gridOn = !!cm.gridGroup;
};

const undo = () => { cm.history && cm.history.undo(); };
const redo = () => { cm.history && cm.history.redo(); };
const toggleGrid = () => { cm.toggleGrid(); refreshState(); };

const action = (act) => {
    const canvas = cm.canvas;
    if (!canvas) return;
    const active = canvas.getActiveObject();

    if (act === 'del' && active) {
        const objs = canvas.getActiveObjects();
        canvas.discardActiveObject();
        cm.history.batch(() => objs.forEach(o => canvas.remove(o)));
        canvas.requestRenderAll();
    } else if (act === 'group' && active?.type === 'activeSelection') {
        active.toGroup();
        canvas.requestRenderAll();
        cm.history.save();
    } else if (act === 'ungroup' && active?.type === 'group') {
        active.toActiveSelection();
        canvas.requestRenderAll();
        cm.history.save();
    }
    refreshState();
};

// ResizeObserver 回调用 rAF 合并，避免拖拽窗口时每帧多次重设画布尺寸
const handleResize = () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
        if (wrapper.value && cm.canvas) cm.resize(wrapper.value.clientWidth, wrapper.value.clientHeight);
    });
};

const isTypingTarget = (e) => {
    const t = e.target;
    if (!t) return false;
    const tag = t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return true;
    // Fabric 的 IText 编辑时焦点在隐藏 textarea 中；这里再兜底判断一次
    const active = cm.canvas && cm.canvas.getActiveObject();
    return !!(active && active.isEditing);
};

const handleKeydown = (e) => {
    if (!cm.canvas || isTypingTarget(e)) return;
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (e.key === 'Delete' || e.key === 'Backspace') {
        if (cm.canvas.getActiveObject()) { e.preventDefault(); action('del'); }
    } else if (mod && key === 'c') {
        cm.cloneObject();
    } else if (mod && key === 'z' && !e.shiftKey) {
        e.preventDefault(); undo();
    } else if (mod && (key === 'y' || (e.shiftKey && key === 'z'))) {
        e.preventDefault(); redo();
    }
};

const STATE_EVENTS = ['selection:created', 'selection:updated', 'selection:cleared', 'history:updated', 'object:added', 'object:removed', 'object:modified'];

onMounted(() => {
    if (wrapper.value) {
        cm.init('c', wrapper.value.clientWidth, wrapper.value.clientHeight);
        STATE_EVENTS.forEach(ev => cm.canvas.on(ev, refreshState));
        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(wrapper.value);
        refreshState();
    }
    window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
    if (resizeObserver) resizeObserver.disconnect();
    cancelAnimationFrame(resizeRaf);
    window.removeEventListener('keydown', handleKeydown);
    if (cm.canvas) STATE_EVENTS.forEach(ev => cm.canvas.off(ev, refreshState));
});
</script>
