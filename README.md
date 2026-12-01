# feiyunDesk（飞云工作台）

> 跨平台桌面智能工作台，插件化架构，文档驱动开发。

---

## 文档索引

本文档体系采用**文档驱动开发（DDD）**，所有编码必须有前置文档定义。

| 我想知道... | 查阅文档 |
|------------|---------|
| 当前系统的所有开发规范、硬性要求与设计理念 | [开发规范.md](开发规范.md) |
| 目前系统中的所有功能与操作说明 | [产品说明书.md](产品说明书.md) |
| 各功能如何实现、技术选型、业务逻辑、交互流程 | [内部开发说明书.md](内部开发说明书.md) |
| 系统详细架构、模块关系、数据链路 | [系统架构.md](系统架构.md) |

### 文档联动规则

- **新增规范** → 更新 [开发规范.md](开发规范.md)
- **功能变化** → 同步更新 [产品说明书.md](产品说明书.md) + [内部开发说明书.md](内部开发说明书.md)
- **开发新模块** → 同步更新 [产品说明书.md](产品说明书.md) + [内部开发说明书.md](内部开发说明书.md) + [系统架构.md](系统架构.md)
- **架构调整** → 同步更新 [系统架构.md](系统架构.md) + [内部开发说明书.md](内部开发说明书.md)
- **视觉/主题调整** → 同步更新 [产品说明书.md](产品说明书.md) + [内部开发说明书.md](内部开发说明书.md)

---

## 技术栈速览

| 层级 | 选型 |
|------|------|
| 桌面框架 | Tauri 2.0 |
| 前端 | React 18 + TypeScript + Vite |
| 样式 | Tailwind CSS + OKLCH CSS Variables |
| 动画 | Framer Motion |
| 状态 | Zustand |
| 路由 | TanStack Router |
| 数据库 | SQLite |
| 系统监控 | Rust sysinfo |

---

## 快速开始

### 环境要求

| 工具 | 最低版本 | 安装方式 |
|------|---------|---------|
| Node.js | v18+ | [官网下载](https://nodejs.org/) |
| Rust | 1.70+ | [rustup.rs](https://rustup.rs/) |
| pnpm | 8.x | `npm install -g pnpm` |

### Windows 安装 Rust

```powershell
# 方式1：官方安装器
Invoke-WebRequest -Uri https://win.rustup.rs/x86_64 -OutFile rustup-init.exe
.\rustup-init.exe -y

# 方式2：如果下载慢，使用国内镜像
$env:RUSTUP_DIST_SERVER = "https://rsproxy.cn"
$env:RUSTUP_UPDATE_ROOT = "https://rsproxy.cn/rustup"
Invoke-WebRequest -Uri https://rsproxy.cn/rustup-init.exe -OutFile rustup-init.exe
.\rustup-init.exe -y
```

安装完成后**重启终端**，使 `cargo` 命令生效。

### 安装依赖

```bash
# 使用 pnpm（推荐）
pnpm install

# 或使用 npm
npm install
```

### 开发预览

```bash
# 启动 Tauri 开发模式（自动打开桌面窗口）
pnpm tauri-dev

# 或纯前端预览（浏览器中打开，无 Rust 后端功能）
pnpm dev
```

### 打包安装

```bash
# Windows MSI 安装包
pnpm tauri-build

# 打包产物位置
# src-tauri/target/release/bundle/msi/*.msi
# src-tauri/target/release/bundle/nsis/*.exe
```

打包前建议先生成应用图标：

```bash
# 准备一张 1024x1024 的 PNG 图标，命名为 icon.png 放在项目根目录
pnpm tauri icon icon.png
```

### 项目目录结构

```
feiyunDesk/
├── src/                    # 前端源码
│   ├── components/         # React 组件
│   ├── store/              # Zustand 状态管理
│   ├── styles/             # 全局样式 + OKLCH 主题
│   ├── App.tsx             # 根组件
│   └── main.tsx            # 入口
├── src-tauri/              # Rust 后端
│   ├── src/main.rs         # 主程序
│   ├── capabilities/       # 权限配置
│   ├── Cargo.toml          # Rust 依赖
│   └── tauri.conf.json     # Tauri 配置
├── docs/                   # 文档体系
├── package.json            # Node 依赖
├── vite.config.ts          # Vite 配置
├── tailwind.config.js      # Tailwind 配置
└── tsconfig.json           # TypeScript 配置
```

---

## 版本策略

- 文档版本与代码版本**解耦**，每份文档内部保留版本历史
- 代码版本：SemVer（`v主.次.修`）
- 主版本：年度大版本；次版本：双周迭代；修订号：热修复
