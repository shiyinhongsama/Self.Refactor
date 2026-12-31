# Self.Refactor 运行手册

Self.Refactor 直接读取当前 Obsidian 库的白名单笔记，不需要把 Markdown 复制到 Astro 的 `src/`。网站源码在 `website/src/`，构建产物在根目录 `dist/`。

## 本地运行

要求 Node.js 24 或更高的 24.x 版本，并使用根目录的 `package-lock.json` 安装依赖：

```bash
npm ci
npm run dev -- --host 127.0.0.1 --port 7100
```

打开 `http://localhost:7100/`。编辑白名单中的笔记后，开发服务会重新读取内容；附件只从根目录 `assets/` 中实际被正文引用的文件发布。

## 测试、构建与预览

```bash
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 7100
```

`npm run build` 依次执行 Astro 类型检查、静态构建和 Pagefind 中文索引。`npm test` 会先执行同一构建，再运行单元与产物测试，因此在干净检出中也可直接使用。`dist/` 是可删除、可完整重建的产物，不要手工维护其中的 HTML。

也可以用一个命令完成构建并预览：

```bash
npm run start
```

## 子路径部署

默认 `ATLAS_BASE=/`、`ATLAS_SITE=http://localhost:7100`。部署到 `/atlas/` 时，在构建前设置环境变量。Git Bash 会将以 `/` 开头的环境变量值转换成 Windows 路径，因此必须同时设置 `MSYS_NO_PATHCONV=1`：

```bash
MSYS_NO_PATHCONV=1 ATLAS_BASE=/atlas/ ATLAS_SITE=https://example.com/atlas npm run build
MSYS_NO_PATHCONV=1 ATLAS_BASE=/atlas/ ATLAS_SITE=https://example.com/atlas npm run preview -- --host 127.0.0.1 --port 7100
```

Linux / macOS 不需要 `MSYS_NO_PATHCONV=1`，其余命令相同。

然后验证 `http://localhost:7100/atlas/notes/2026-12-08-0004/`。`ATLAS_SITE` 应替换为最终公开源地址，用于 sitemap 等绝对 URL。恢复默认部署时清除这两个变量并重新构建。

PowerShell 可使用：

```powershell
$env:ATLAS_BASE="/atlas/"
$env:ATLAS_SITE="https://example.com/atlas"
npm run build
Remove-Item Env:ATLAS_BASE
Remove-Item Env:ATLAS_SITE
```

## Docker

需要本机安装并启动 Docker。以下命令在库根目录执行。一键构建并启动（推荐）：

```bash
docker compose up --build -d
```

注意：`.dockerignore` 含中文路径（`00-库务/日记` 等），旧版 BuildKit（Docker 23 / Docker Desktop ≤ 4.18 一类）不认，构建会报 `header key "exclude-patterns" contains value with non-printable ASCII characters`。在这类环境里改用经典构建器（本机 Docker 23 即属此类）：

```bash
DOCKER_BUILDKIT=0 docker compose up --build -d
```

Docker 升级到较新版本后该缺陷消失，可直接用上面的无前缀命令。

打开 `http://localhost:8080/`。默认端口 8080 被占用时用 `ATLAS_PORT` 覆盖（如 `ATLAS_PORT=9090 docker compose up --build -d`），子路径构建参数同样可用：`ATLAS_BASE=/atlas/ ATLAS_SITE=https://example.com/atlas docker compose up --build -d`。停止并移除容器：

```bash
docker compose down
```

不使用 Compose 时，等价的手工命令为：

```bash
docker build -t self-refactor-atlas .
docker run --rm -p 8080:80 self-refactor-atlas
```

打开 `http://localhost:8080/`。镜像使用 Node 24 构建静态产物，再由 Nginx 提供同一 `dist/`；日记、归档、Obsidian 配置和网站参考文件不进入构建上下文。

子路径镜像可在构建时传入参数：

```bash
docker build --build-arg ATLAS_BASE=/atlas/ --build-arg ATLAS_SITE=https://example.com/atlas -t self-refactor-atlas .
```

## 发布边界与故障排查

- 只发布五个技术栈族、`源码阅读/`、`项目/`、`面试/` 和 `00-库务/MOC/` 中的 Markdown。`seed` 会发布，`status: archived` 不发布。
- 源码阅读索引在 `00-库务/MOC/`，正文在 `源码阅读/`。若部署后仅看到标题文字，先确认服务器已拉取最新提交，再执行 `docker compose up -d --build`；只重启旧容器不会更新静态页面。
- 日记、其他库务文件、归档、隐藏目录、`website/`、`node_modules/` 和 `dist/` 均不进入内容集合。
- 缺失双链默认显示降级文本并记录源笔记；设置 `ATLAS_STRICT_LINKS=1` 后构建遇错即停。
- 缺失附件显示可见占位并跳过复制；只有 `assets/` 内被正文引用的附件会复制到产物。
- 搜索异常时正文与知识树仍可阅读；生产搜索依赖构建时生成的 `pagefind/`。
