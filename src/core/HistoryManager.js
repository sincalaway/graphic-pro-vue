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
            'filterId',
            'curveVal' // 文字弯曲度（自定义属性），否则撤销后弯曲滑块状态丢失
        ];
        
        // 初始化当前状态
        this.currentState = JSON.stringify(this.canvas.toJSON(this.saveProps));
    }

    /** 批量操作期间只记录一次历史（例如多选删除时逐个 remove 会触发多次 object:removed） */
    batch(fn) {
        const prev = this.locked;
        this.locked = true;
        try { fn(); } finally { this.locked = prev; }
        this.save();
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
        this.canvas.fire('history:updated');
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
        // loadFromJSON 会清空画布（网格等 excludeFromExport 对象不在 JSON 中），
        // 由 CanvasManager 监听 history:restored 负责恢复网格
        this.canvas.loadFromJSON(json, () => {
            this.canvas.fire('history:restored');
            this.canvas.renderAll();
            this.locked = false;
            this.canvas.fire('history:updated');
        });
    }
    
    // 清空历史（用于加载新项目时）
    clear() {
        this.undoStack = [];
        this.redoStack = [];
        this.currentState = JSON.stringify(this.canvas.toJSON(this.saveProps));
        this.canvas.fire('history:updated');
    }
}