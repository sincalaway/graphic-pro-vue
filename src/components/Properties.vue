<template>
  <div class="props-panel">
    <div class="panel-header">{{ title }}</div>

    <div class="panel-content" v-if="activeObject">
        <div class="prop-section" style="margin-top:0">
            <label>对齐与分布</label>
            <div class="align-grid">
                <button @click="align('left')" title="左对齐"><i class="fas fa-align-left"></i></button>
                <button @click="align('center')" title="水平居中"><i class="fas fa-align-center"></i></button>
                <button @click="align('right')" title="右对齐"><i class="fas fa-align-right"></i></button>
                <button @click="align('top')" title="顶对齐"><i class="fas fa-align-left fa-rotate-90"></i></button>
                <button @click="align('middle')" title="垂直居中"><i class="fas fa-align-center fa-rotate-90"></i></button>
                <button @click="align('bottom')" title="底对齐"><i class="fas fa-align-right fa-rotate-90"></i></button>
            </div>
        </div>

        <div class="prop-row">
            <div class="input-group">
                <label>X</label>
                <input type="number" v-model.number="props.left" @change="update('left')">
            </div>
            <div class="input-group">
                <label>Y</label>
                <input type="number" v-model.number="props.top" @change="update('top')">
            </div>
        </div>
        <div class="prop-row">
            <div class="input-group">
                <label>W</label>
                <input type="number" v-model.number="props.width" @change="update('width')">
            </div>
            <div class="input-group">
                <label>H</label>
                <input type="number" v-model.number="props.height" @change="update('height')">
            </div>
        </div>
        
        <div class="prop-section">
            <label>透明度 {{ Math.round(props.opacity*100) }}%</label>
            <input type="range" min="0" max="1" step="0.05" v-model.number="props.opacity" @input="update('opacity')">
        </div>

        <div class="prop-section" v-if="type !== 'image'">
            <label>颜色编辑 (包含填充与描边)</label>
            <div class="palette-grid">
                <div 
                    v-for="(hex, i) in vectorColors" 
                    :key="i" 
                    class="palette-item"
                    :style="{ backgroundColor: hex }"
                    :title="hex"
                >
                    <input type="color" :value="hex" @input="(e) => updateVectorColor(hex, e.target.value)">
                </div>
            </div>
            <div v-if="vectorColors.length === 0" style="font-size:12px; color:#666">无可见颜色</div>
        </div>

        <div class="prop-section" v-if="type === 'image'">
            <label>智能取色 (点击替换)</label>
            <div class="palette-grid">
                <div 
                    v-for="(color, i) in imagePalette" 
                    :key="i" 
                    class="palette-item"
                    :style="{ backgroundColor: color }"
                >
                    <input type="color" @input="(e) => applyColorReplace(color, e.target.value)">
                </div>
            </div>
            <div class="prop-section" style="margin-top:10px">
                <label>替换容差 {{ Math.round(tolerance*100) }}%</label>
                <input type="range" min="0.01" max="0.5" step="0.01" v-model.number="tolerance">
            </div>
        </div>
    </div>
    
<div class="panel-content" v-else>
        <div class="prop-section">
            <label>画布背景亮度 ({{ Math.round(bgLevel/2.55) }}%)</label>
            <input 
                type="range" 
                min="0" 
                max="255" 
                v-model.number="bgLevel" 
                @input="updateCanvasBg"
                style="width: 100%; cursor: pointer; accent-color: var(--accent);"
            >
            <div style="display:flex; justify-content:space-between; margin-top:5px; font-size:12px; color:#666;">
                <span @click="bgLevel=0; updateCanvasBg()" style="cursor:pointer">黑</span>
                <span @click="bgLevel=128; updateCanvasBg()" style="cursor:pointer">灰</span>
                <span @click="bgLevel=240; updateCanvasBg()" style="cursor:pointer">护眼</span>
                <span @click="bgLevel=255; updateCanvasBg()" style="cursor:pointer">白</span>
            </div>
        </div>
        
        <div style="margin-top: 30px; text-align: center; color: #555; font-size: 13px;">
            <i class="fas fa-mouse-pointer" style="font-size: 24px; margin-bottom: 10px; opacity: 0.5;"></i><br>
            请选择画布上的元素<br>以编辑属性
        </div>
    </div>

    <div class="prop-section" style="border-top:1px solid #333; margin-top: auto; padding-top:15px">
        <label>智能辅助</label>
        <div class="checkbox-row">
            <label><input type="checkbox" v-model="snapEnabled" @change="toggleSnap"> 智能吸附</label>
            <label><input type="checkbox" v-model="guidesVisible" @change="toggleGuides"> 显示对齐线</label>
        </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, shallowRef } from 'vue';
import { canvasManager } from '../core/CanvasManager';
import { fabric } from 'fabric';

const activeObject = shallowRef(null);
const type = ref('');
const title = ref('属性');
const imagePalette = ref([]);
const vectorColors = ref([]);
const tolerance = ref(0.15);

// --- [新增片段开始] 背景明暗调节 ---
const bgLevel = ref(255); // 0-255，默认白色
const updateCanvasBg = () => {
    const c = canvasManager.canvas;
    if(!c) return;
    const val = bgLevel.value;
    const color = `rgb(${val},${val},${val})`;
    // 设置背景色并在回调中刷新渲染
    c.setBackgroundColor(color, () => c.requestRenderAll());
};
// --- [新增片段结束] ---

// 辅助功能开关
const snapEnabled = ref(true);
const guidesVisible = ref(true);

const props = reactive({
    left:0, top:0, width:0, height:0, opacity:1
});

const align = (pos) => canvasManager.align(pos);
const toggleSnap = () => canvasManager.toggleSnap(snapEnabled.value);
const toggleGuides = () => canvasManager.toggleGuides(guidesVisible.value);

const traverseObjects = (obj, callback) => {
    if (obj.type === 'group' || obj.type === 'activeSelection') {
        obj.getObjects().forEach(child => traverseObjects(child, callback));
    } else {
        callback(obj);
    }
};

const toHex = (c) => {
    if(!c || c === 'none' || c === 'transparent') return null;
    if(typeof c === 'string' && c.replace(/\s/g, '').endsWith(',0)')) return null;
    return new fabric.Color(c).toHex();
};

const sync = () => {
    const obj = canvasManager.canvas.getActiveObject();
    activeObject.value = obj;
    vectorColors.value = [];

    if(obj) {
        type.value = obj.type;
        title.value = obj.type === 'image' ? '图片属性' : (obj.type === 'group' ? '组合/SVG' : '图形属性');
        props.left = Math.round(obj.left);
        props.top = Math.round(obj.top);
        props.width = Math.round(obj.getScaledWidth());
        props.height = Math.round(obj.getScaledHeight());
        props.opacity = obj.opacity;

        if (obj.type !== 'image') {
            const uniqueColors = new Set();
            traverseObjects(obj, (child) => {
                const fill = toHex(child.fill);
                const stroke = toHex(child.stroke);
                if(fill) uniqueColors.add('#' + fill);
                if(stroke && child.strokeWidth > 0) uniqueColors.add('#' + stroke);
            });
            vectorColors.value = Array.from(uniqueColors);
        }

        if(obj.type === 'image') {
            imagePalette.value = canvasManager.extractColors(obj.getElement());
        }
    } else {
        title.value = '画布设置';
    }
};

const update = (key) => {
    const obj = activeObject.value;
    if(!obj) return;
    if(key === 'width') obj.scaleToWidth(props.width);
    else if(key === 'height') obj.scaleToHeight(props.height);
    else obj.set(key, props[key]);
    canvasManager.canvas.requestRenderAll();
    canvasManager.history.save();
};

const updateVectorColor = (oldFullHex, newFullHex) => {
    const obj = activeObject.value;
    if (!obj) return;
    const targetHex = new fabric.Color(oldFullHex).toHex();

    traverseObjects(obj, (child) => {
        if (toHex(child.fill) === targetHex) child.set('fill', newFullHex);
        if (toHex(child.stroke) === targetHex) child.set('stroke', newFullHex);
    });
    
    canvasManager.canvas.requestRenderAll();
    canvasManager.history.save();
    setTimeout(sync, 10); 
};

// ★★★ 核心修复：调用 Manager 方法处理滤镜叠加 ★★★
const applyColorReplace = (srcRgbStr, targetHex) => {
    const obj = activeObject.value;
    if(!obj || obj.type !== 'image') return;

    const srcRgb = srcRgbStr.match(/\d+/g).map(Number);
    // 将具体逻辑委托给 CanvasManager，避免在此处直接覆盖 obj.filters
    canvasManager.applyImageColorFilter(obj, srcRgb, targetHex, tolerance.value);
};

onMounted(() => {
    setTimeout(() => {
        if(canvasManager.canvas) {
            canvasManager.canvas.on('selection:created', sync);
            canvasManager.canvas.on('selection:updated', sync);
            canvasManager.canvas.on('selection:cleared', sync);
            canvasManager.canvas.on('object:modified', sync);
            canvasManager.canvas.on('object:scaled', sync);
        }
    }, 200);
});
</script>

<style scoped>
.align-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin-bottom: 10px; }
.align-grid button { background: #333; border: 1px solid #444; color: #ccc; padding: 6px; border-radius: 4px; cursor: pointer; transition: 0.2s; }
.align-grid button:hover { background: #444; color: white; }

.palette-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-top: 8px; }
.palette-item { 
    width: 28px; height: 28px; border-radius: 50%; position: relative; overflow: hidden; 
    border: 1px solid rgba(255,255,255,0.2); cursor: pointer;
    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
}
.palette-item:hover { transform: scale(1.1); border-color: white; }
.palette-item input { position: absolute; top: -50%; left: -50%; width: 200%; height: 200%; opacity: 0; cursor: pointer; }

.checkbox-row { display: flex; flex-direction: column; gap: 8px; margin-top: 5px; }
.checkbox-row label { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #ccc; cursor: pointer; }
.checkbox-row input { accent-color: var(--accent); }
</style>