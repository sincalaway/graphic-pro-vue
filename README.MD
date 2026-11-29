<p align="center"><img src="public/logo-wordmark.svg" alt="Graphic Pro" width="300"></p>

# Graphic Pro Vue

在线体验：<https://graphic-pro-vue.pages.dev>

> 一个基于 Vue 3 + Fabric.js 构建的轻量级、高性能在线矢量图形设计工具。

![Vue.js](https://img.shields.io/badge/vue-%2335495e.svg?style=flat&logo=vuedotjs&logoColor=%234FC08D)
![Fabric.js](https://img.shields.io/badge/fabric.js-v5-red)
![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=flat&logo=vite&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

## 📖 项目简介

**Graphic Pro Vue** 是一个功能丰富的 Web 端平面设计应用。它允许用户通过简单的拖拽操作创建精美的海报、图标和插画。项目采用现代化的技术栈，支持 SVG 矢量编辑、智能吸附、图层管理以及多种导出格式。

## ✨ 核心功能

* **🛠 画布操作**：无限画布，支持缩放、平移、背景颜色/亮度调节。
* **📐 矢量编辑**：支持矩形、圆形、多边形等基础形状，支持 SVG 路径导入与编辑。
* **🧩 智能辅助**：
    * **智能吸附**：拖拽时自动吸附画布中心、对象中心及边缘。
    * **辅助线**：动态显示对齐辅助线，确保设计精准。
* **🖼 图片处理**：
    * 支持本地图片/SVG 上传。
    * **智能换色**：支持对图片进行基于容差的色彩替换（滤镜）。
* **📚 素材库**：
    * 内置分类素材库（基础形状、著名建筑等）。
    * 支持手风琴折叠菜单与**分页加载**，性能流畅。
* **📝 文字排版**：支持文字输入、字体大小、加粗、斜体及对齐方式调整。
* **⚡ 高级功能**：
    * **历史记录**：完善的撤销 (Undo) / 重做 (Redo) 系统。
    * **图层管理**：置顶、置底、成组/解组。
    * **属性面板**：选中对象后自动显示对应的属性（坐标、尺寸、颜色、透明度等）。
    * **导出**：支持导出为 PNG 图片或 SVG 矢量文件。

## 🚀 快速开始

### 环境要求
* Node.js >= 16.0
* npm 或 yarn

### 安装步骤

1.  **克隆项目**
    ```bash
    git clone https://github.com/sincalaway/graphic-pro-vue.git
    cd graphic-pro-vue
    ```

2.  **安装依赖**
    ```bash
    npm install
    ```
    *(或者使用 `npm i`)*

3.  **启动开发服务器**
    ```bash
    npm run dev
    ```

4.  **打包构建**
    ```bash
    npm run build
    ```

## 📂 目录结构

```text
src/
├── components/
│   ├── Sidebar.vue      # 左侧素材与工具栏（含分页逻辑）
│   ├── Workspace.vue    # 中间画布区域
│   └── Properties.vue   # 右侧属性编辑面板
├── core/
│   ├── CanvasManager.js # Fabric.js 核心逻辑封装（单例模式）
│   └── HistoryManager.js# 撤销重做历史栈管理
├── data/
│   └── library.js       # SVG 素材库数据（异步按需加载）
├── assets/              # 静态资源
└── App.vue              # 主入口（含移动端“素材/属性”标签切换）
public/                  # logo、favicon、og-image、site.webmanifest
```

## 🎨 品牌与 Logo

紫罗兰渐变圆角方块中是一笔几何构成的 “G”（Graphic），G 的起笔端点是一个琥珀色的方形矢量锚点，并带出一根贝塞尔控制柄——象征矢量路径编辑与取色换色。主色 `#7C3AED`（紫罗兰），辅色 `#FCD34D`（琥珀）。文件位于 `public/`：`logo.svg`、`logo-wordmark.svg`、`favicon.svg`、`favicon-32.png`、`apple-touch-icon.png`、`og-image.png`。

## ⌨️ 快捷键

| 操作 | 快捷键 |
| --- | --- |
| 撤销 / 重做 | Ctrl+Z / Ctrl+Y（或 Ctrl+Shift+Z） |
| 复制所选 | Ctrl+C |
| 删除所选 | Delete / Backspace（编辑文字时不会误删对象） |

## 🤝 贡献指南
欢迎提交 Issue 或 Pull Request！如果您想增加新的 SVG 图标或功能，请确保代码风格一致。

## 📄 开源协议
本项目基于 MIT License 开源。