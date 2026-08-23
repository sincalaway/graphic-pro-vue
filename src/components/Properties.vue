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

        <div class="prop-section">
            <label>变形 (Skew)</label>
            <div class="prop-row">
                <div class="input-group">
                    <label>X倾斜</label>
                    <input type="number" v-model.number="props.skewX" @input="update('skewX')" step="1">
                </div>
                <div class="input-group">
                    <label>Y倾斜</label>
                    <input type="number" v-model.number="props.skewY" @input="update('skewY')" step="1">
                </div>
            </div>
            <div style="margin-top:5px">
                 <input type="range" min="-80" max="80" v-model.number="props.skewX" @input="update('skewX')" style="width:100%" title="X轴倾斜">
            </div>
        </div>

        <div class="prop-section" v-if="type === 'i-text' || type === 'text'">
            <label>文字特效</label>
            
            <div class="prop-row">
                <div class="input-group" style="flex:1">
                    <label>弯曲度</label>
                    <input type="number" v-model.number="textCurve" @input="updateTextCurve" step="1">
                </div>
            </div>
            <div style="margin-top:5px; margin-bottom:10px">
                 <input type="range" min="-100" max="100" v-model.number="textCurve" @input="updateTextCurve" style="width:100%" title="100 = 正圆">
            </div>

            <div class="prop-row">
                <div class="input-group" style="flex:1">
                    <label>字间距</label>
                    <input type="number" v-model.number="props.charSpacing" @input="update('charSpacing')" step="10">
                </div>
            </div>
            <div style="margin-top:5px">
                 <input type="range" min="-50" max="800" step="10" v-model.number="props.charSpacing" @input="update('charSpacing')" style="width:100%">
            </div>

            <div class="sub-label" style="margin-top:15px; margin-bottom:8px; border-top:1px dashed #444; padding-top:10px;">
                独立字符填色 ({{ textColors.length }}字)
            </div>
            <div class="char-color-grid">
                <div v-for="(item, i) in textColors" :key="i" class="char-color-item">
                    <span class="char-preview">{{ item.char }}</span>
                    <div class="color-wrapper" :style="{ backgroundColor: item.color }">
                        <input type="color" :value="item.color" @input="(e) => updateCharColor(item, e.target.value)">
                    </div>
                </div>
            </div>
            <button class="btn-small" @click="applyRainbowColors" style="margin-top:10px; width:100%">
                <i class="fas fa-palette"></i> 一键随机配色
            </button>
        </div>

        <div class="prop-section" v-if="type !== 'image'">
            <label>整体颜色 (覆盖所有)</label>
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
            <label>智能取色</label>
            <div class="palette-grid">
                <div 
                    v-for="(color, i) in imagePalette" 
                    :key="i" 
                    class="palette-item"
                    :style="{ backgroundColor: activeColorMap[color] || color }"
                >
                    <input 
                        type="color" 
                        :value="activeColorMap[color] || (toHex(color) ? '#' + toHex(color) : '#000000')"
                        @input="(e) => applyColorReplace(color, e.target.value)"
                    >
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

// ★★★ 新增：存储图片颜色的替换状态 { 'rgb(0,0,0)': '#ff0000' } ★★★
const activeColorMap = ref({});

const bgLevel = ref(255); 
const textCurve = ref(0);

// ★★★ 新增：存储每个字符的颜色状态 ★★★
const textColors = ref([]);

const snapEnabled = ref(true);
const guidesVisible = ref(true);

const props = reactive({
    left:0, top:0, width:0, height:0, opacity:1,
    skewX: 0, skewY: 0,
    charSpacing: 0
});

const align = (pos) => canvasManager.align(pos);
const toggleSnap = () => canvasManager.toggleSnap(snapEnabled.value);
const toggleGuides = () => canvasManager.toggleGuides(guidesVisible.value);
const updateCanvasBg = () => {
    const c = canvasManager.canvas;
    if(!c) return;
    const val = bgLevel.value;
    const color = `rgb(${val},${val},${val})`;
    c.setBackgroundColor(color, () => c.requestRenderAll());
};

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
    try {
        return new fabric.Color(c).toHex();
    } catch (e) {
        return null;
    }
};

/** 合并相近 Hex 颜色，返回去重后的主色列表（最多 maxCount 个） */
const mergeSimilarHexColors = (hexList, maxCount = 12) => {
    if (!hexList || hexList.length === 0) return [];
    const MERGE_DIST = 18; // 约 7% 的 RGB 距离，矢量图更严格一点
    const result = [];
    const seen = new Set();

    for (const hex of hexList) {
        const key = hex.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);

        let rgb;
        try {
            rgb = new fabric.Color(hex).getSource();
        } catch (e) {
            continue;
        }
        if (!rgb) continue;

        let merged = false;
        for (const existing of result) {
            const er = existing.rgb;
            const dr = rgb[0] - er[0];
            const dg = rgb[1] - er[1];
            const db = rgb[2] - er[2];
            if (Math.sqrt(dr * dr + dg * dg + db * db) < MERGE_DIST) {
                merged = true;
                break;
            }
        }
        if (!merged) {
            result.push({ hex: '#' + new fabric.Color(hex).toHex(), rgb });
            if (result.length >= maxCount) break;
        }
    }
    return result.map((item) => item.hex);
};

const sync = () => {
    const obj = canvasManager.canvas.getActiveObject();
    activeObject.value = obj;
    vectorColors.value = [];
    textColors.value = []; // 重置字符颜色列表
    
    // 切换对象时，默认重置图片颜色映射，随后会尝试从滤镜恢复
    // 注意：如果不想在取消选择时重置，可以移到 if(obj) 内部
    if (!obj || obj.type !== 'image') {
         activeColorMap.value = {};
    }

    if(obj) {
        type.value = obj.type;
        title.value = obj.type === 'image' ? '图片属性' : (obj.type === 'group' ? '组合/SVG' : '图形属性');
        props.left = Math.round(obj.left);
        props.top = Math.round(obj.top);
        props.width = Math.round(obj.getScaledWidth());
        props.height = Math.round(obj.getScaledHeight());
        props.opacity = obj.opacity;
        props.skewX = Math.round(obj.skewX || 0);
        props.skewY = Math.round(obj.skewY || 0);

        // ★★★ 核心：分析文字每个字符的颜色 ★★★
        if (obj.type === 'i-text' || obj.type === 'text') {
            textCurve.value = obj.curveVal || 0;
            props.charSpacing = obj.charSpacing || 0;
            
            // 遍历每一行、每一个字
            const lines = obj.text.split('\n');
            lines.forEach((lineText, lineIndex) => {
                for (let i = 0; i < lineText.length; i++) {
                    const char = lineText[i];
                    // 获取当前样式，如果没有样式则用整体 fill
                    // 安全获取：obj.styles[lineIndex][i].fill
                    let fillColor = obj.fill;
                    if (obj.styles && obj.styles[lineIndex] && obj.styles[lineIndex][i] && obj.styles[lineIndex][i].fill) {
                        fillColor = obj.styles[lineIndex][i].fill;
                    }
                    
                    textColors.value.push({
                        char,
                        line: lineIndex,
                        index: i,
                        color: toHex(fillColor) || '#000000'
                    });
                }
            });
        }

        if (obj.type !== 'image') {
            // 收集所有 fill/stroke，再按相似度合并，避免 SVG 里大量近似色刷屏
            const rawHexes = [];
            traverseObjects(obj, (child) => {
                const fill = toHex(child.fill);
                const stroke = toHex(child.stroke);
                if (fill) rawHexes.push('#' + fill);
                if (stroke && child.strokeWidth > 0) rawHexes.push('#' + stroke);
            });
            vectorColors.value = mergeSimilarHexColors(rawHexes, 12);
        }

        if(obj.type === 'image') {
            imagePalette.value = canvasManager.extractColors(obj.getElement());

            // ★★★ 新增：同步当前滤镜状态到 UI ★★★
            const map = {};
            if (obj.filters && obj.filters.length) {
                obj.filters.forEach(f => {
                    if (f.type === 'ReplaceColor') {
                        // 1. 重构原色 Key: rgb(r,g,b)
                        const s = f.sourceColor;
                        const key = `rgb(${s[0]},${s[1]},${s[2]})`;
                        
                        // 2. 重构目标 Hex: #rrggbb
                        const t = f.targetColor;
                        // 将 [255, 0, 0] 转为 #ff0000
                        const hex = '#' + [t[0], t[1], t[2]].map(x => x.toString(16).padStart(2, '0')).join('');
                        
                        map[key] = hex;
                    }
                });
            }
            activeColorMap.value = map;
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

    if (key === 'charSpacing' && (obj.type === 'i-text' || obj.type === 'text')) {
        if (textCurve.value !== 0) {
            updateTextCurve();
            return;
        }
    }

    canvasManager.canvas.requestRenderAll();
    canvasManager.history.save();
};

// ★★★ 新增：更新单个字符颜色 ★★★
const updateCharColor = (item, newColor) => {
    const obj = activeObject.value;
    if (!obj) return;

    // 确保 styles 对象结构存在
    if (!obj.styles) obj.styles = {};
    if (!obj.styles[item.line]) obj.styles[item.line] = {};
    if (!obj.styles[item.line][item.index]) obj.styles[item.line][item.index] = {};

    // 设置该字符的 fill
    obj.styles[item.line][item.index].fill = newColor;

    // 强制刷新
    obj.dirty = true;
    
    // 更新本地状态，让界面反应更灵敏
    item.color = newColor; 

    canvasManager.canvas.requestRenderAll();
    canvasManager.history.save();
};

// ★★★ 辅助：一键随机配色 ★★★
const applyRainbowColors = () => {
    const colors = ['#F44336', '#E91E63', '#9C27B0', '#673AB7', '#3F51B5', '#2196F3', '#03A9F4', '#00BCD4', '#009688', '#4CAF50', '#8BC34A', '#CDDC39', '#FFEB3B', '#FFC107', '#FF9800', '#FF5722'];
    textColors.value.forEach((item, index) => {
        const randomColor = colors[index % colors.length]; // 循环取色或随机
        updateCharColor(item, randomColor);
    });
};

const updateTextCurve = () => {
    const obj = activeObject.value;
    if (!obj || (obj.type !== 'i-text' && obj.type !== 'text')) return;

    const val = textCurve.value; 
    obj.curveVal = val; 

    obj.set({
        path: null,
        textAlign: 'center'
    });
    
    obj.initDimensions();
    obj.setCoords();

    if (val === 0) {
        canvasManager.canvas.requestRenderAll();
        canvasManager.history.save();
        return;
    }

    const textWidth = obj.width; 
    const maxAngle = Math.PI * 2 * 0.999; 
    const angle = (Math.abs(val) / 100) * maxAngle;
    const radius = textWidth / angle;

    const theta = angle / 2;
    const startX = -Math.sin(theta) * radius;
    const endX = Math.sin(theta) * radius;
    const chordHeight = Math.cos(theta) * radius;
    
    let pathData = '';
    
    if (val > 0) {
        const startY = -(radius - chordHeight);
        pathData = `M ${startX} ${startY} A ${radius} ${radius} 0 ${angle > Math.PI ? 1 : 0} 1 ${endX} ${startY}`;
    } else {
        const startY = (radius - chordHeight);
        pathData = `M ${startX} ${startY} A ${radius} ${radius} 0 ${angle > Math.PI ? 1 : 0} 0 ${endX} ${startY}`;
    }

    const path = new fabric.Path(pathData, { visible: false, fill: 'transparent' });
    path.set({ left: -textWidth / 2, top: 0 }); 

    obj.set('path', path);
    obj.setCoords(); 
    
    canvasManager.canvas.requestRenderAll();
    canvasManager.history.save();
};

const updateVectorColor = (oldFullHex, newFullHex) => {
    const obj = activeObject.value;
    if (!obj) return;
    const targetHex = new fabric.Color(oldFullHex).toHex();
    const targetRgb = new fabric.Color(oldFullHex).getSource();
    const COLOR_MATCH_DIST = 18; // 与取色合并阈值一致，改一个色块时同步相近色

    // 如果是文字，且正在使用整体颜色，会覆盖单独的字符颜色
    if (obj.type === 'i-text' || obj.type === 'text') {
        obj.set('fill', newFullHex);
        // 清空 styles 里的 fill，让它们继承主 fill，或者遍历更新 styles
        obj.styles = {}; // 简单粗暴：重置所有单字颜色
        setTimeout(sync, 10);
    } else {
        const isClose = (hexStr) => {
            if (!hexStr) return false;
            if (hexStr === targetHex) return true;
            try {
                const rgb = new fabric.Color('#' + hexStr).getSource();
                const dr = rgb[0] - targetRgb[0];
                const dg = rgb[1] - targetRgb[1];
                const db = rgb[2] - targetRgb[2];
                return Math.sqrt(dr * dr + dg * dg + db * db) < COLOR_MATCH_DIST;
            } catch (e) {
                return false;
            }
        };
        traverseObjects(obj, (child) => {
            const fillH = toHex(child.fill);
            const strokeH = toHex(child.stroke);
            if (isClose(fillH)) child.set('fill', newFullHex);
            if (isClose(strokeH)) child.set('stroke', newFullHex);
        });
    }
    
    canvasManager.canvas.requestRenderAll();
    canvasManager.history.save();
    setTimeout(sync, 10); 
};

// ★★★ 修复后的颜色替换函数：实时更新 UI + 应用滤镜 ★★★
const applyColorReplace = (srcRgbStr, targetHex) => {
    const obj = activeObject.value;
    if(!obj || obj.type !== 'image') return;
    
    // 立即更新 UI 状态
    activeColorMap.value[srcRgbStr] = targetHex;

    const srcRgb = srcRgbStr.match(/\d+/g).map(Number);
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

/* 字符填色网格 */
.char-color-grid {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 6px;
    background: #252525;
    padding: 8px;
    border-radius: 4px;
}
.char-color-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
}
.char-preview {
    font-size: 12px;
    color: #888;
    font-family: monospace;
}
.color-wrapper {
    width: 20px;
    height: 20px;
    border-radius: 3px;
    overflow: hidden;
    position: relative;
    border: 1px solid #444;
    cursor: pointer;
}
.color-wrapper input {
    position: absolute;
    top: -50%; left: -50%;
    width: 200%; height: 200%;
    opacity: 0;
    cursor: pointer;
}

.btn-small {
    background: #333;
    border: 1px solid #555;
    color: #ccc;
    font-size: 12px;
    padding: 6px;
    border-radius: 4px;
    cursor: pointer;
    transition: 0.2s;
}
.btn-small:hover {
    background: var(--accent);
    color: white;
    border-color: var(--accent);
}

.sub-label {
    font-size: 12px;
    color: #aaa;
    font-weight: 600;
}

.checkbox-row { display: flex; flex-direction: column; gap: 8px; margin-top: 5px; }
.checkbox-row label { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #ccc; cursor: pointer; }
.checkbox-row input { accent-color: var(--accent); }
</style>