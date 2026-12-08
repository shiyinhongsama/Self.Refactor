---
uid: 2026-12-08-0006
title: 采用 Astro 将 Obsidian 知识库发布为静态网站
type: adr
domain: 项目
stack: multi
topic: 代码星图/静态网站
status: seed
created: 2026-12-08
updated: 2026-12-09
source:
  - "用户指派：将 D:/projects/code-atlas demo 改造成与当前知识库结合的静态网站渲染器，保留代码星图风格并重新组织页面，支持本地 Node 与 Docker 运行"
  - "https://docs.astro.build/en/guides/content-collections/"
  - "https://docs.astro.build/en/reference/content-loader-reference/"
  - "https://docs.astro.build/en/reference/configuration-reference/"
  - "https://docs.astro.build/en/guides/markdown-content/"
  - "https://docs.astro.build/en/guides/syntax-highlighting/"
  - "https://docs.astro.build/en/develop-and-build/"
  - "https://docs.astro.build/en/recipes/docker/"
  - "https://pagefind.app/docs/multilingual/"
  - "https://pagefind.app/docs/running-pagefind/"
related:
  - "[[总览]]"
  - "[[按内容管线实现代码星图静态网站渲染器]]"
  - "[[恢复代码星图粒子首页]]"
tags:
  - domain/项目
  - stack/multi
  - type/adr
  - status/seed
---

# 采用 Astro 将 Obsidian 知识库发布为静态网站

## 1. 背景

`D:/projects/code-atlas` 是一个原生 HTML、CSS、JavaScript 编写的代码星图 demo。它已经具备首页、知识树、文章阅读、明暗主题、阅读进度、沉浸式阅读和互动地图等体验，但内容数据与页面代码没有分离：

- 文章、知识树和文章元数据集中在 `content.js`。
- 地图节点及坐标写死在 `app.js`。
- Markdown 解析器只覆盖少量语法，不支持 frontmatter、双链、表格、任务列表、Callout 和 Mermaid。
- 没有依赖管理、自动构建、测试、静态产物目录或 Docker 运行流程。

目标是把 demo 改造成与当前 Obsidian 知识库共存的静态网站渲染器：Obsidian 仍是唯一内容编辑入口，网站从知识库只读生成，用于本地复习和静态部署。

## 2. 已确认的决策

1. 采用 **B 方向**：保留代码星图的整体视觉语言和阅读体验，重新整理页面结构；知识树、搜索和地图全部由知识库数据生成。
2. 使用 **Astro 定制静态站点**，不使用 SSR，不采用 Starlight 作为页面框架。
3. 网站代码直接放入当前知识库，不维持两个需要手动同步的内容工程。
4. 本地提供 Node 开发、构建和预览命令；Docker 只托管同一份静态构建产物。
5. 第一版不提供在线编辑，不回写笔记，不追求完整兼容所有 Obsidian 插件。
6. 在库根新增 `website/` 目录及网站运行配置；该目录申请已随整体架构设计获得用户确认。

## 3. 目标与非目标

### 3.1 目标

- 当前知识库中的已发布笔记生成独立、可刷新、可直接访问的静态 HTML。
- 文件改名或移动后，具有 `uid` 的笔记保持 URL 稳定。
- 目录树、标签、关联笔记、反向链接和专题配对由 frontmatter 与正文自动生成。
- 支持当前知识库实际使用的表格、代码、Mermaid、双链、任务列表和图片附件。
- 提供中文全文搜索，且开发模式不存在不可用的搜索控件。
- 同一份 `dist/` 可部署到普通静态托管服务，也可由 Docker 中的 Nginx 托管。
- 私密目录和网站源码不得进入公开构建产物。

### 3.2 非目标

- 不在线创建、编辑或删除笔记。
- 不引入账号、数据库、评论、分析追踪或服务端 API。
- 不实现 Obsidian 笔记正文互嵌、Dataview 查询或第三方插件专有语法。
- 不为互动地图设计需要手工维护的固定坐标。
- 不把 Astro 的 Node SSR 适配器用于生产运行。

## 4. 方案比较与选择

### 4.1 Astro 定制站点——采用

Astro 的内容集合可以从文件系统中的指定目录取 Markdown，并通过 `getStaticPaths()` 为每篇内容生成静态页面。其默认静态输出符合个人知识站的部署需求，Shiki 可在构建期处理代码高亮，交互组件可以按需加载浏览器脚本。

该方案能保留代码星图的视觉自由度，同时获得独立 HTML、稳定直接链接和较好的构建期校验能力。

### 4.2 Astro + Starlight——不采用

Starlight 能快速提供文档导航、页内目录和 Pagefind 搜索，但其页面结构、侧栏和主题约定较强。当前项目要求重做代码星图的页面结构与互动地图，采用 Starlight 会增加覆盖默认样式的成本，而不能替代知识库特有的数据模型。

### 4.3 Vite + 原生 SPA——不采用

SPA 最容易沿用现有 demo，但文章主要由浏览器端生成，不能提供逐篇预渲染 HTML。路由、内容加载和状态管理仍需自行维护，与“静态网站渲染器”的目标不如 Astro 匹配。

## 5. 总体架构

```mermaid
flowchart LR
    A["Obsidian 知识库<br/>唯一内容来源"] --> B["atlas.config.mjs<br/>收录与排除规则"]
    B --> C["Astro 内容集合<br/>只读采集与校验"]
    C --> D["Obsidian Markdown 管线<br/>双链 / 表格 / Callout / Mermaid"]
    D --> E["静态文章与分类 HTML"]
    D --> F["关系数据与附件"]
    E --> G["Pagefind<br/>中文全文搜索索引"]
    F --> H["dist/ 静态产物"]
    G --> H
    H --> I["Node 本地预览"]
    H --> J["Docker + Nginx"]

    classDef source fill:#dcefe5,stroke:#6f9d82,color:#26372f;
    classDef process fill:#e8e1f4,stroke:#9b82bd,color:#352d46;
    classDef output fill:#f8e2d2,stroke:#c48b65,color:#4b3325;
    classDef runtime fill:#dcebf4,stroke:#729db5,color:#243946;
    class A,B source;
    class C,D process;
    class E,F,G,H output;
    class I,J runtime;
```

核心约束是单向数据流：网站只读取知识库，不在浏览器中修改 Markdown。开发、Docker 和静态托管共用同一套构建管线。

## 6. 仓库结构

```text
Self.Refactor/
├─ atlas.config.mjs          # 知识库根目录、收录范围、站点信息、base 配置
├─ astro.config.mjs          # Astro 静态输出、srcDir、Markdown 与集成配置
├─ package.json
├─ package-lock.json
├─ Dockerfile
├─ .dockerignore
├─ website/
│  ├─ src/
│  │  ├─ components/        # 导航、知识树、搜索、目录、关联笔记等
│  │  ├─ layouts/           # 全站与文章布局
│  │  ├─ lib/               # 内容模型、链接、图数据、格式化
│  │  ├─ pages/             # 首页、分类、笔记、地图、搜索索引、404
│  │  ├─ styles/            # 设计变量、页面、正文、响应式与明暗主题
│  │  ├─ content.config.ts  # 从知识库根目录加载内容
│  │  └─ env.d.ts
│  ├─ public/               # 网站自身图标等静态资源
│  └─ tests/                # 单元与集成测试
└─ dist/                    # 构建产物，不提交 Git
```

原 demo 的视觉样式和交互作为迁移参考，经过拆分后进入组件与样式模块；硬编码文章、目录和地图数据不进入新内容管线。

## 7. 发布范围

### 7.1 默认收录

- `前端/`
- `后端/`
- `架构与基础设施/`
- `AI-Agent/`
- `通用工程/`
- `项目/`
- `面试/`
- `00-库务/MOC/` 下已登记的索引页

### 7.2 默认排除

- `00-库务/日记/` 与其他库务文件
- `归档/` 及 `status: archived` 的笔记
- `.obsidian/`
- `assets/` 原始目录
- `website/`、`node_modules/`、`dist/` 和缓存目录
- 模板、隐藏文件、非 Markdown 文件及 Git 元数据

`assets/` 只作为只读附件源。被引用的图片按稳定的 `/assets/<相对路径>` 地址进入构建产物；原文件不被修改。发布范围采用白名单，避免新增私密目录因遗漏排除规则而被发布。

## 8. 内容模型与稳定链接

### 8.1 笔记模型

每篇发布笔记形成以下统一模型：

- 身份：`uid`、源文件相对路径、标题。
- 分类：`domain`、`stack`、`topic`、`type`、`status`、`tags`。
- 时间：`created`、`updated`。
- 内容：Markdown 正文、渲染后 HTML、标题树、纯文本摘要。
- 关系：`related`、`covers`、正文出链、反向链接、目录父节点。
- 资源：正文引用的图片和其他附件。

frontmatter 只作为元数据使用，不在正文顶部重复显示原始字段块。

### 8.2 URL 规则

- 具有 `uid` 的笔记：`/notes/<uid>/`。
- 没有 `uid` 的普通 Markdown：由相对路径生成备用 URL，并输出元数据警告。
- 分类页：`/library/<知识库相对目录>/`。
- 首页：`/`；关系地图：`/map/`；知识库：`/library/`。
- 面试题仍通过其 `/notes/<uid>/` 页面访问，不创建内容副本。
- 所有内部链接和资源地址都考虑 Astro `base`，支持部署到域名子路径。

`uid` 冲突或短双链所需标题不唯一时，构建必须失败并列出文件，不能随机选择目标。

## 9. Markdown 渲染管线

第一版支持：

1. YAML frontmatter。
2. GFM 表格、删除线和任务列表。
3. `[[标题]]`、`[[标题|别名]]`、`[[标题#章节]]`。
4. `![[图片.png]]` 附件嵌入。
5. Obsidian Callout。
6. 标题锚点、页内目录和阅读进度。
7. Shiki 构建期代码高亮与浏览器复制按钮。
8. Mermaid 代码块按需加载，并在明暗主题切换后重新渲染。
9. `related`、`covers` 与正文双链形成的关联及反向链接。

原始 HTML 按安全白名单处理，外部链接使用安全属性。NUL 等非法控制字符在读取时移除并记录带文件路径的警告，不修改原笔记。无法识别的 Obsidian 插件语法按文本或安全占位内容显示，不执行任意插件代码。

## 10. 页面与交互

### 10.1 首页

- 保留代码星图的品牌、纸张质感、柔和配色与视觉层次。
- 展示知识域、已发布笔记、最近更新和继续阅读。
- 提供知识库、面试视图和关系地图入口。
- 统计数据由内容集合生成，不写死数字。

### 10.2 知识库

- 左侧为自动目录树，支持展开、收起、当前路径高亮和移动端抽屉。
- 支持按领域、技术栈、类型和标签缩小范围。
- 分类页展示直接子类、全部后代笔记和面包屑。
- 不再显示没有内容依据的“占位文章”。

### 10.3 笔记页

- 桌面端为知识树、正文、本页目录三栏结构。
- 正文头部显示标题、类型、领域、技术栈和更新时间。
- 正文底部展示关联笔记、反向链接、`covers` 配对及同目录导航。
- 面试题页面使用分节题目与可展开标准答案，答案仍来自同一篇 Markdown。
- 移动端折叠侧栏，代码和表格允许横向滚动。

### 10.4 关系地图

- 节点来自知识域、目录和已发布笔记。
- 边来自目录归属、`related`、`covers` 与正文双链。
- 使用自动布局，不保存手工坐标。
- 支持缩放、平移、领域筛选、节点详情和跳转正文。
- 图数据作为独立静态资源按需加载，避免把大型数据字面量内联进脚本。

### 10.5 本地浏览器状态

明暗主题、阅读位置、完成状态和继续阅读只写入浏览器本地存储，不回写知识库。存储不可用或数据损坏时回退到安全默认值。

## 11. 搜索

正式构建使用 Pagefind 扫描生成后的静态 HTML，搜索索引同样为静态文件。页面声明 `lang="zh-CN"`，使用支持中文分词的 Pagefind extended 发行版。搜索结果按相关度返回文章与章节，并排除导航、页脚和无关界面文本。

开发模式通过按需加载的轻量 `search-index.json` 提供标题、元数据和正文包含匹配，确保搜索立即可用。生产环境切换到 Pagefind；两种模式共用同一搜索界面，并明确处理空查询、无结果、索引缺失和加载失败。

## 12. 本地 Node 与 Docker

### 12.1 本地命令

```bash
npm install
npm run dev
```

`npm run dev` 启动 Astro 开发服务器并监听知识库内容变化。开发与预览命令支持向 Astro 转发 host、port 等 CLI 参数。

```bash
npm run build
npm run preview
npm run start
```

- `npm run build`：执行类型检查、静态构建和 Pagefind 索引。
- `npm run preview`：预览最近一次构建，不隐式复用陈旧内容冒充新构建。
- `npm run start`：重新执行完整构建后启动本地预览。
- 构建产物位于库根 `dist/`。

### 12.2 Docker

Dockerfile 使用多阶段构建：

1. Node 24 构建阶段安装锁定依赖，执行静态构建和搜索索引。
2. Nginx 运行阶段只复制 `dist/` 与必要的 Nginx 配置。
3. 容器监听 `80`，宿主机默认映射到 `8080`。
4. HTML 使用适合内容更新的缓存策略，静态资源由 Nginx 直接提供。

```bash
docker build -t self-refactor-atlas .
docker run --rm -p 8080:80 self-refactor-atlas
```

Docker 构建上下文使用白名单复制所需内容，`.dockerignore` 排除 `.git/`、`.obsidian/`、日记、归档、依赖目录和构建产物。最终镜像不包含知识库源码、网站源码或 Obsidian 配置。

## 13. 异常处理与安全边界

| 情况 | 行为 |
|---|---|
| 重复 `uid` | 终止构建，列出冲突文件 |
| 短双链标题有多个目标 | 终止构建，要求消歧 |
| 失效双链 | 默认生成报告并显示未解析状态；严格模式转为构建错误 |
| 缺少 frontmatter | 以文件名和路径降级渲染，输出警告 |
| 缺少附件 | 显示可见占位提示并记录源文件，不修改附件 |
| Mermaid 解析失败 | 保留源码与错误提示，文章其他部分正常显示 |
| 搜索索引缺失 | 显示可恢复错误，不影响正文阅读 |
| 本地存储损坏 | 清除无效状态并回退默认值 |
| 未知地址 | 返回静态 `404.html` |
| 未收录内容 | 不进入 HTML、搜索索引、图数据、附件复制清单或最终镜像 |

构建报告必须包含源文件路径，避免只有笼统的“解析失败”。任何错误处理都不得通过发布更多私密内容来降级。

## 14. 测试与验收

### 14.1 单元测试

覆盖：

- frontmatter 读取与元数据降级。
- `uid` 和备用路径 URL。
- 双链、别名、标题锚点、失效链接和重名冲突。
- 附件解析与缺失附件。
- 收录白名单与私密目录排除。
- 目录树、反向链接、`covers` 与关系图。
- 本地状态异常数据恢复。

### 14.2 构建与集成测试

- Astro 类型检查无错误。
- 当前知识库全部已发布笔记生成独立 HTML。
- 每个内部链接对应实际静态页面。
- Pagefind 成功生成中文搜索索引。
- `dist/` 不包含日记、归档、其他库务正文、`.obsidian/`、网站源码和依赖目录。
- 构建可使用配置的 `base` 部署到子路径。

### 14.3 浏览器验收

验证桌面与移动端的：

- 首页、分类页、文章页、面试题和地图导航。
- 明暗主题与 Mermaid 重绘。
- 中文全文搜索、无结果与索引失败状态。
- 双链、标题锚点、目录定位和上一篇/下一篇。
- 代码复制、表格横向滚动、附件展示和 404。
- 键盘操作、焦点状态与减少动态效果偏好。

### 14.4 完成判定

Node 流程必须在真实知识库上运行并通过构建与浏览器验证。Docker 流程只有在实际完成镜像构建、容器启动和页面访问后才能标记验证通过；仅提供 Dockerfile 不算通过。

## 15. 环境事实与验证限制

- 设计时已确认本机 Node 为 `v24.21.0`，npm 为 `11.12.1`。
- 设计时已确认本机没有可用的 `docker` 命令。
- 原 `code-atlas` 没有独立 Git 提交历史；其父目录仓库也没有可用于本项目的已有提交基线。
- 当前两篇较早的 Java 笔记各包含一个 NUL 控制字符，但其余内容可按 UTF-8 解码。渲染器需要在读取时清理并报告；本设计任务不擅自修改这些笔记正文。

## 16. 设计结论

采用 Astro 定制静态站点，可以在不牺牲代码星图视觉与交互的前提下，将 Obsidian 知识库转化为真正逐篇预渲染的静态网站。内容保持单一来源，URL 以 `uid` 稳定，中文搜索与 Docker 都复用同一份静态产物，后续扩展不需要改变 Obsidian 的写作方式。
