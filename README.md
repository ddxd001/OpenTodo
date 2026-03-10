# OpenTodo

跨平台（Windows / macOS / Linux）开源待办事项应用，基于 Tauri 2 + React + TypeScript。

## 功能（v0.1）

- 任务的创建、编辑、删除
- 完成/未完成状态切换
- 全部 / 未完成 / 已完成 筛选
- 数据本地持久化（JSON 存储在应用数据目录）

## 开发

### 环境要求

- Node.js 18+
- Rust（安装：<https://rustup.rs/>）
- 各平台系统依赖见 [Tauri 前置要求](https://v2.tauri.app/start/prerequisites/)

### 安装与运行

```bash
# 安装依赖
npm install

# 仅前端开发（浏览器预览，数据存 localStorage）
npm run dev

# 完整桌面应用开发（需先安装 Rust：https://rustup.rs/）
npm run tauri dev
```

### 构建

```bash
npm run tauri build
```

产物在 `src-tauri/target/release/`，安装包在 `src-tauri/target/release/bundle/`。

## 项目结构

- `src/` — React 前端（Vite）
- `src-tauri/` — Tauri 2 Rust 后端
- `docs/FEATURES.md` — 功能设计文档

## 许可证

MIT
