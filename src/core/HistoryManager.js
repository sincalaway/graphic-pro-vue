export class HistoryManager {
    constructor(canvas) {
        this.canvas = canvas;
        this.undoStack = [];
        this.redoStack = [];
        this.maxHistory = 50;
        this.locked = false;
        // 确保包含所有 Fabric 和自定义属性，防止还原时丢失属性
        this.saveProps = [
            'id', 
            'selectable', 
            'evented', 
            'lockMovementX', 
            'lockMovementY', 
            'isGrid', // 网格标记
            'excludeFromExport',
            'filterId'
        ];
        
        // 初始化当前状态
        this.currentState = JSON.stringify(this.canvas.toJSON(this.saveProps));
    }

    save() {
        if (this.locked) return;
        
        // 获取当前画布状态 JSON
        const newState = JSON.stringify(this.canvas.toJSON(this.saveProps));
        
        // 如果状态没变，不存（避免微小移动产生大量无用记录）
        if (newState === this.currentState) return;
        
        // 限制栈大小
        if (this.undoStack.length >= this.maxHistory) this.undoStack.shift();
        
        this.undoStack.push(this.currentState);
        this.currentState = newState;
        this.redoStack = []; // 新操作清空重做栈
        
        // 调试用
        // console.log('History Saved. Stack:', this.undoStack.length);
    }

    undo() {
        if (this.undoStack.length === 0) return;
        
        this.locked = true; // 锁定，避免还原过程触发 save
        
        // 当前状态存入 redo
        this.redoStack.push(this.currentState);
        
        // 取出上一个状态
        const prevState = this.undoStack.pop();
        this.currentState = prevState;
        
        this.loadState(prevState);
    }

    redo() {
        if (this.redoStack.length === 0) return;
        
        this.locked = true;
        
        // 当前状态存入 undo
        this.undoStack.push(this.currentState);
        
        // 取出下一个状态
        const nextState = this.redoStack.pop();
        this.currentState = nextState;
        
        this.loadState(nextState);
    }

    loadState(json) {
        // 使用 loadFromJSON 还原
        this.canvas.loadFromJSON(json, () => {
            // 还原后需重新渲染
            this.canvas.renderAll();
            
            // 重要：由于 loadFromJSON 会重新创建对象，如果网格线也在 JSON 里，
            // 它们会被重建。如果你的网格线不需要存入历史，
            // 可以在 saveProps 里排除它，或者在这里重新处理。
            
            this.locked = false;
            this.canvas.fire('history:updated'); 
        });
    }
    
    // 清空历史（用于加载新项目时）
    clear() {
        this.undoStack = [];
        this.redoStack = [];
        this.currentState = JSON.stringify(this.canvas.toJSON(this.saveProps));
    }
}