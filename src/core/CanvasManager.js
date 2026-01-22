import { fabric } from 'fabric';
import { HistoryManager } from './HistoryManager';

// 1. 注册自定义滤镜 (保持 WebGL 支持与健壮性)
fabric.Image.filters.ReplaceColor = fabric.util.createClass(fabric.Image.filters.BaseFilter, {
  type: 'ReplaceColor',
  
  initialize: function(options) {
    options = options || {};
    this.threshold = options.threshold || 0.2;
    this.sourceColor = options.sourceColor || [0, 0, 0, 255];
    this.targetColor = options.targetColor || [255, 255, 255, 255];
  },

  fragmentSource: `
    precision highp float;
    uniform sampler2D uTexture;
    uniform vec4 uSourceColor;
    uniform vec4 uTargetColor;
    uniform float uThreshold;
    varying vec2 vTexCoord;
    void main() {
      vec4 color = texture2D(uTexture, vTexCoord);
      float dist = distance(color.rgb, uSourceColor.rgb);
      if (dist < uThreshold) {
        gl_FragColor = vec4(uTargetColor.rgb, color.a);
      } else {
        gl_FragColor = color;
      }
    }
  `,

  applyTo2d: function(options) {
    if (!this.sourceColor || !this.targetColor) return;
    const imageData = options.imageData;
    const data = imageData.data;
    const src = this.sourceColor;
    const tgt = this.targetColor;
    const tr = (this.threshold || 0.2) * 255; 

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i+1], b = data[i+2];
      const dist = Math.sqrt(Math.pow(r - src[0], 2) + Math.pow(g - src[1], 2) + Math.pow(b - src[2], 2));
      if (dist < tr) {
        data[i] = tgt[0]; data[i+1] = tgt[1]; data[i+2] = tgt[2];
      }
    }
  },

  getUniformLocations: function(gl, program) {
    return {
        uSourceColor: gl.getUniformLocation(program, 'uSourceColor'),
        uTargetColor: gl.getUniformLocation(program, 'uTargetColor'),
        uThreshold: gl.getUniformLocation(program, 'uThreshold'),
    };
  },

  sendUniformData: function(gl, uniformLocations) {
    var s = new Float32Array([this.sourceColor[0]/255, this.sourceColor[1]/255, this.sourceColor[2]/255, this.sourceColor[3]/255]);
    var t = new Float32Array([this.targetColor[0]/255, this.targetColor[1]/255, this.targetColor[2]/255, this.targetColor[3]/255]);
    gl.uniform4fv(uniformLocations.uSourceColor, s);
    gl.uniform4fv(uniformLocations.uTargetColor, t);
    gl.uniform1f(uniformLocations.uThreshold, this.threshold);
  },

  toObject: function() {
    return fabric.util.object.extend(this.callSuper('toObject'), {
        threshold: this.threshold, sourceColor: this.sourceColor, targetColor: this.targetColor
    });
  }
});
fabric.Image.filters.ReplaceColor.fromObject = fabric.Image.filters.BaseFilter.fromObject;

class CanvasManager {
  constructor() {
    this.canvas = null;
    this.history = null;
    this.gridGroup = null;
    this.guides = [];
    this.snapEnabled = true;
    this.guidesVisible = true;
    this.SNAP_THRESHOLD = 8;
    this.CANVAS_GUIDE_COLOR = '#00e0ff';
    this.OBJECT_GUIDE_COLOR = '#ff6b6b';
  }

  init(id, width, height) {
    if (this.canvas) this.canvas.dispose();
    this.canvas = new fabric.Canvas(id, {
      width, height,
      backgroundColor: '#ffffff',
      preserveObjectStacking: true,
      selectionColor: 'rgba(55, 148, 255, 0.3)',
      selectionBorderColor: '#3794ff',
    });
    this.history = new HistoryManager(this.canvas);
    this.bindEvents();
    this.initAligningGuidelines();
  }

  bindEvents() {
    const save = (e) => { 
        if (e && e.target && (e.target.isGrid || e.target.excludeFromExport || e.target.isGuide)) return;
        if (this.history) this.history.save(); 
    };
    this.canvas.on('object:modified', save);
    this.canvas.on('object:added', save);
    this.canvas.on('object:removed', save);
  }

  // --- 图片颜色滤镜管理 ---
  applyImageColorFilter(obj, srcRgb, targetHex, tolerance) {
      if (!obj || obj.type !== 'image') return;

      const targetRgb = new fabric.Color(targetHex).getSource(); // [r,g,b,a]
      
      obj.filters = obj.filters || [];
      
      // 查找是否已存在针对该颜色的滤镜
      const existingFilterIndex = obj.filters.findIndex(f => {
          if (f.type !== 'ReplaceColor') return false;
          const fs = f.sourceColor;
          return Math.abs(fs[0] - srcRgb[0]) < 10 &&
                 Math.abs(fs[1] - srcRgb[1]) < 10 &&
                 Math.abs(fs[2] - srcRgb[2]) < 10;
      });

      const newFilter = new fabric.Image.filters.ReplaceColor({
          threshold: tolerance,
          sourceColor: [srcRgb[0], srcRgb[1], srcRgb[2], 255],
          targetColor: [targetRgb[0], targetRgb[1], targetRgb[2], 255]
      });

      if (existingFilterIndex > -1) {
          obj.filters[existingFilterIndex] = newFilter;
      } else {
          obj.filters.push(newFilter);
      }

      obj.applyFilters();
      this.canvas.requestRenderAll();
      this.history.save();
  }

  // --- 智能吸附 (核心升级：支持多线同时显示与精准中心线) ---
  initAligningGuidelines() {
    this.canvas.on('object:moving', (e) => {
        if (!this.snapEnabled) return;
        const target = e.target;
        this.clearGuides();
        
        // 1. 准备数据
        const canvasCenter = { x: this.canvas.width / 2, y: this.canvas.height / 2 };
        const targetBounds = target.getBoundingRect(true, true);
        const targetPoints = {
            left: targetBounds.left, 
            right: targetBounds.left + targetBounds.width,
            top: targetBounds.top, 
            bottom: targetBounds.top + targetBounds.height,
            centerX: targetBounds.left + targetBounds.width / 2, 
            centerY: targetBounds.top + targetBounds.height / 2
        };

        // 2. 物理吸附计算 (决定物体最终去哪里)
        let snapOffsetX = 0, snapOffsetY = 0;
        const objects = this.canvas.getObjects().filter(obj => obj !== target && !obj.isGrid && !obj.excludeFromExport && !obj.isGuide && obj.visible);

        // --- X轴吸附 ---
        if (Math.abs(targetPoints.centerX - canvasCenter.x) < this.SNAP_THRESHOLD) {
            snapOffsetX = canvasCenter.x - targetPoints.centerX;
        } else {
            let minDist = this.SNAP_THRESHOLD;
            for (const obj of objects) {
                const o = obj.getBoundingRect(true, true);
                const objCenter = o.left + o.width / 2;
                
                // 检查各种对齐情况
                const dists = [
                    objCenter - targetPoints.centerX, // 中对中
                    o.left - targetPoints.left,       // 左对左
                    o.right - targetPoints.right,     // 右对右
                    o.right - targetPoints.left,      // 左对右
                    o.left - targetPoints.right       // 右对左
                ];
                
                for(let d of dists) {
                    if(Math.abs(d) < minDist) {
                        minDist = Math.abs(d);
                        snapOffsetX = d;
                    }
                }
            }
        }

        // --- Y轴吸附 ---
        if (Math.abs(targetPoints.centerY - canvasCenter.y) < this.SNAP_THRESHOLD) {
            snapOffsetY = canvasCenter.y - targetPoints.centerY;
        } else {
            let minDist = this.SNAP_THRESHOLD;
            for (const obj of objects) {
                const o = obj.getBoundingRect(true, true);
                const objCenter = o.top + o.height / 2;
                
                const dists = [
                    objCenter - targetPoints.centerY, // 中对中
                    o.top - targetPoints.top,         // 顶对顶
                    o.bottom - targetPoints.bottom,   // 底对底
                    o.bottom - targetPoints.top,      // 顶对底
                    o.top - targetPoints.bottom       // 底对顶
                ];

                for(let d of dists) {
                    if(Math.abs(d) < minDist) {
                        minDist = Math.abs(d);
                        snapOffsetY = d;
                    }
                }
            }
        }

        // 3. 执行吸附
        if (snapOffsetX !== 0 || snapOffsetY !== 0) {
            target.set({ left: target.left + snapOffsetX, top: target.top + snapOffsetY });
            target.setCoords();
        }

        // 4. 绘制辅助线 (包含增强的“三线”逻辑)
        if (this.guidesVisible) {
            const finalBounds = target.getBoundingRect(true, true);
            const final = {
                left: finalBounds.left, 
                right: finalBounds.left + finalBounds.width,
                top: finalBounds.top, 
                bottom: finalBounds.top + finalBounds.height,
                centerX: finalBounds.left + finalBounds.width / 2, 
                centerY: finalBounds.top + finalBounds.height / 2
            };
            
            const drawThreshold = 0.5; // 允许微小误差

            // --- 画布中心 (实线) ---
            if (Math.abs(final.centerX - canvasCenter.x) < drawThreshold) 
                this.createGuide(canvasCenter.x, 0, true, { dashed: false, color: this.CANVAS_GUIDE_COLOR });
            if (Math.abs(final.centerY - canvasCenter.y) < drawThreshold) 
                this.createGuide(0, canvasCenter.y, false, { dashed: false, color: this.CANVAS_GUIDE_COLOR });

            // --- 对象对齐 (增强版) ---
            for (const obj of objects) {
                const ob = obj.getBoundingRect(true, true);
                const o = { 
                    left: ob.left, 
                    right: ob.left + ob.width, 
                    centerX: ob.left + ob.width / 2, 
                    top: ob.top, 
                    bottom: ob.top + ob.height, 
                    centerY: ob.top + ob.height / 2 
                };

                // [X轴逻辑]
                // 1. 边缘对齐检测
                if (Math.abs(final.left - o.left) < drawThreshold)       this.createGuide(o.left, 0, true, { dashed: true, color: this.OBJECT_GUIDE_COLOR });
                if (Math.abs(final.left - o.right) < drawThreshold)      this.createGuide(o.right, 0, true, { dashed: true, color: this.OBJECT_GUIDE_COLOR });
                if (Math.abs(final.right - o.left) < drawThreshold)      this.createGuide(o.left, 0, true, { dashed: true, color: this.OBJECT_GUIDE_COLOR });
                if (Math.abs(final.right - o.right) < drawThreshold)     this.createGuide(o.right, 0, true, { dashed: true, color: this.OBJECT_GUIDE_COLOR });
                
                // 2. ★★★ 中心对齐增强：一旦中心对齐，强制显示该物体的左、中、右三条线 ★★★
                if (Math.abs(final.centerX - o.centerX) < drawThreshold) {
                    this.createGuide(o.centerX, 0, true, { dashed: true, color: this.OBJECT_GUIDE_COLOR }); // 中线
                    this.createGuide(o.left, 0, true, { dashed: true, color: this.OBJECT_GUIDE_COLOR });    // 参照物左边线
                    this.createGuide(o.right, 0, true, { dashed: true, color: this.OBJECT_GUIDE_COLOR });   // 参照物右边线
                }

                // [Y轴逻辑]
                // 1. 边缘对齐检测
                if (Math.abs(final.top - o.top) < drawThreshold)         this.createGuide(0, o.top, false, { dashed: true, color: this.OBJECT_GUIDE_COLOR });
                if (Math.abs(final.top - o.bottom) < drawThreshold)      this.createGuide(0, o.bottom, false, { dashed: true, color: this.OBJECT_GUIDE_COLOR });
                if (Math.abs(final.bottom - o.top) < drawThreshold)      this.createGuide(0, o.top, false, { dashed: true, color: this.OBJECT_GUIDE_COLOR });
                if (Math.abs(final.bottom - o.bottom) < drawThreshold)   this.createGuide(0, o.bottom, false, { dashed: true, color: this.OBJECT_GUIDE_COLOR });

                // 2. ★★★ 中心对齐增强：一旦中心对齐，强制显示该物体的顶、中、底三条线 ★★★
                if (Math.abs(final.centerY - o.centerY) < drawThreshold) {
                    this.createGuide(0, o.centerY, false, { dashed: true, color: this.OBJECT_GUIDE_COLOR }); // 中线
                    this.createGuide(0, o.top, false, { dashed: true, color: this.OBJECT_GUIDE_COLOR });     // 参照物顶线
                    this.createGuide(0, o.bottom, false, { dashed: true, color: this.OBJECT_GUIDE_COLOR });  // 参照物底线
                }
            }
        }
    });

    this.canvas.on('mouse:up', () => this.clearGuides());
    this.canvas.on('selection:cleared', () => this.clearGuides());
  }

  createGuide(x, y, isVertical, options = {}) {
    const { dashed = false, color = this.CANVAS_GUIDE_COLOR } = options;
    const coords = isVertical ? [x, 0, x, this.canvas.height] : [0, y, this.canvas.width, y];
    const line = new fabric.Line(coords, { stroke: color, strokeWidth: dashed ? 1 : 1.5, strokeDashArray: dashed ? [5, 5] : null, selectable: false, evented: false, opacity: 0.8, excludeFromExport: true, isGuide: true, originX: 'center', originY: 'center' });
    this.canvas.add(line); this.guides.push(line);
  }
  clearGuides() { if(this.guides.length) { this.guides.forEach(g => this.canvas.remove(g)); this.guides = []; this.canvas.requestRenderAll(); } }
  toggleSnap(val) { this.snapEnabled = val; if(!val) this.clearGuides(); }
  toggleGuides(val) { this.guidesVisible = val; if(!val) this.clearGuides(); }

  // --- 通用 ---
  extractColors(imgElement) {
    const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d');
    const maxDim = 200; const scale = Math.min(1, maxDim / Math.max(imgElement.width, imgElement.height));
    canvas.width = Math.floor(imgElement.width * scale); canvas.height = Math.floor(imgElement.height * scale);
    ctx.drawImage(imgElement, 0, 0, canvas.width, canvas.height);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const colors = new Set();
    for(let i=0; i<data.length; i+=1600) { if(colors.size >= 6) break; const r=data[i], g=data[i+1], b=data[i+2], a=data[i+3]; if(a > 200) colors.add(`rgb(${r},${g},${b})`); }
    return Array.from(colors);
  }
  
  toggleGrid() {
    if (this.gridGroup) { this.canvas.remove(this.gridGroup); this.gridGroup = null; } else {
      const gridSize = 40, width = this.canvas.width, height = this.canvas.height;
      const lines = [], opts = { stroke: 'rgba(0,0,0,0.1)', strokeWidth: 1, selectable: false, evented: false };
      for (let i = 0; i < Math.ceil(width / gridSize); i++) lines.push(new fabric.Line([i * gridSize, 0, i * gridSize, height], opts));
      for (let i = 0; i < Math.ceil(height / gridSize); i++) lines.push(new fabric.Line([0, i * gridSize, width, i * gridSize], opts));
      this.gridGroup = new fabric.Group(lines, { selectable: false, evented: false, excludeFromExport: true, isGrid: true });
      this.canvas.add(this.gridGroup); this.canvas.sendToBack(this.gridGroup);
    }
    this.canvas.requestRenderAll();
  }
  
  align(pos) {
    const active = this.canvas.getActiveObject(); if (!active) return;
    const w = this.canvas.width, h = this.canvas.height, b = active.getBoundingRect(true);
    switch (pos) {
        case 'left': active.set('left', active.left - b.left); break;
        case 'center': active.centerH(); break;
        case 'right': active.set('left', w - (b.left + b.width) + active.left); break;
        case 'top': active.set('top', active.top - b.top); break;
        case 'middle': active.centerV(); break;
        case 'bottom': active.set('top', h - (b.top + b.height) + active.top); break;
    }
    active.setCoords(); this.canvas.requestRenderAll(); this.history.save();
  }

  setLayer(pos) {
      const active = this.canvas.getActiveObject(); if (!active) return;
      if (pos === 'front') active.bringToFront();
      if (pos === 'back') { active.sendToBack(); if (this.gridGroup) this.gridGroup.sendToBack(); }
      this.canvas.requestRenderAll(); this.history.save();
  }

  cloneObject() {
      const active = this.canvas.getActiveObject(); if (!active) return;
      active.clone((cloned) => {
          this.canvas.discardActiveObject();
          cloned.set({ left: cloned.left + 20, top: cloned.top + 20, evented: true });
          if (cloned.type === 'activeSelection') { cloned.canvas = this.canvas; cloned.forEachObject(o => this.canvas.add(o)); cloned.setCoords(); } else { this.canvas.add(cloned); }
          this.canvas.setActiveObject(cloned); this.canvas.requestRenderAll(); this.history.save();
      });
  }

  export(type) {
      const objects = this.canvas.getObjects().filter(o => !o.isGrid && !o.excludeFromExport && !o.isGuide);
      if(objects.length === 0) { alert('画布为空'); return; }
      this.canvas.discardActiveObject(); 
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      objects.forEach(o => { const r = o.getBoundingRect(true, true); if(r.left < minX) minX = r.left; if(r.top < minY) minY = r.top; if(r.left + r.width > maxX) maxX = r.left + r.width; if(r.top + r.height > maxY) maxY = r.top + r.height; });
      const padding = 20; minX -= padding; minY -= padding; maxX += padding; maxY += padding; const w = maxX - minX, h = maxY - minY;

      if (type === 'svg') {
          const svgData = this.canvas.toSVG({ viewBox: { x: minX, y: minY, width: w, height: h }, width: w + 'px', height: h + 'px' });
          this.downloadFile(svgData, 'design.svg', 'image/svg+xml;charset=utf-8');
      } else {
          const prevVpt = this.canvas.viewportTransform, prevW = this.canvas.width, prevH = this.canvas.height;
          this.canvas.setWidth(w); this.canvas.setHeight(h); this.canvas.viewportTransform = [1, 0, 0, 1, -minX, -minY];
          const dataURL = this.canvas.toDataURL({ format: 'png', multiplier: 2, enableRetinaScaling: true });
          this.canvas.setWidth(prevW); this.canvas.setHeight(prevH); this.canvas.viewportTransform = prevVpt; this.canvas.requestRenderAll();
          const link = document.createElement('a'); link.href = dataURL; link.download = 'design.png'; link.click();
      }
  }

  downloadFile(data, name, type) {
      const blob = new Blob([data], {type: type}); const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
  }
}

export const canvasManager = new CanvasManager();