<template>
  <div class="workspace">
    <div class="float-toolbar">
        <button @click="cm.history && cm.history.undo()" title="撤销"><i class="fas fa-undo"></i></button>
        <button @click="cm.history && cm.history.redo()" title="重做"><i class="fas fa-redo"></i></button>
        <div class="sep"></div>
        
        <button @click="cm.cloneObject()" title="复制"><i class="fas fa-copy"></i></button>
        <button class="danger" @click="action('del')" title="删除"><i class="fas fa-trash"></i></button>
        <div class="sep"></div>

        <button @click="action('group')" title="成组"><i class="fas fa-object-group"></i></button>
        <button @click="action('ungroup')" title="解组"><i class="fas fa-object-ungroup"></i></button>
        <button @click="cm.setLayer('front')" title="置顶"><i class="fas fa-arrow-up"></i></button>
        <button @click="cm.setLayer('back')" title="置底"><i class="fas fa-arrow-down"></i></button>
        <div class="sep"></div>
        
        <button class="save-btn" @click="cm.export('png')" title="导出PNG"><i class="fas fa-file-image"></i></button>
        <button class="save-btn" @click="cm.export('svg')" title="导出SVG"><i class="fas fa-bezier-curve"></i></button>
    </div>

    <div class="grid-toggle" @click="cm.toggleGrid()">
        <i class="fas fa-border-all"></i> 网格参考
    </div>

    <div class="canvas-wrapper" ref="wrapper">
        <canvas id="c"></canvas>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { canvasManager } from '../core/CanvasManager';

const cm = canvasManager;
const wrapper = ref(null);
let resizeObserver = null;

const action = (act) => {
    const canvas = cm.canvas;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    
    if(act === 'del' && active) {
        const objs = canvas.getActiveObjects();
        canvas.discardActiveObject();
        objs.forEach(o => canvas.remove(o));
        cm.history.save();
    } else if (act === 'group' && active?.type === 'activeSelection') {
        active.toGroup();
        canvas.requestRenderAll();
        cm.history.save();
    } else if (act === 'ungroup' && active?.type === 'group') {
        active.toActiveSelection();
        canvas.requestRenderAll();
        cm.history.save();
    }
};

const handleResize = () => {
    if(wrapper.value && cm.canvas) {
        cm.canvas.setDimensions({
            width: wrapper.value.clientWidth,
            height: wrapper.value.clientHeight
        });
        cm.canvas.requestRenderAll();
    }
};

onMounted(() => {
    if(wrapper.value) {
        cm.init('c', wrapper.value.clientWidth, wrapper.value.clientHeight);
        resizeObserver = new ResizeObserver(() => handleResize());
        resizeObserver.observe(wrapper.value);
    }
    
    // 绑定键盘快捷键
    window.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
    if(resizeObserver) resizeObserver.disconnect();
    window.removeEventListener('keydown', handleKeydown);
});

const handleKeydown = (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'Delete' || e.key === 'Backspace') action('del');
    if ((e.ctrlKey || e.metaKey) && e.key === 'c') cm.cloneObject();
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) cm.history.undo();
    if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) cm.history.redo();
};
</script>

<style scoped>
.save-btn:hover { color: #4caf50 !important; background: rgba(76, 175, 80, 0.1) !important; }
</style>