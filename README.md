# Self.Refactor

> 自我重构，持续成长。

这是我（和 Agent 一起）维护的个人技术知识库。名字里的 Refactor 是认真的：笔记会被反复修正，结构会调整，旧内容会冷却而不是消失。

**这个库不追求覆盖全部，只追求我真正用过的部分。**

## 五个技术栈族

| 技术栈族 | 目录 | 主要技术栈 | 现状 |
|---|---|---|---|
| 前端 | [前端/](前端/) | html、css、javascript、typescript、react、vue、vite | 空，从零开始 |
| 后端 | [后端/](后端/) | java、spring、python、go、node、fastapi | 空，从零开始 |
| 架构与基础设施 | [架构与基础设施/](架构与基础设施/) | mysql、redis、kafka、docker、kubernetes、nginx、prometheus | 空，从零开始 |
| AI Agent | [AI-Agent/](AI-Agent/) | llm、rag、langchain4j、langgraph、mcp、openai | 空，从零开始 |
| 通用工程 | [通用工程/](通用工程/) | data-structures、algorithms、design-patterns、concurrency、testing、performance | 空，从零开始 |

具体框架不占目录名，只写进笔记 frontmatter 的 `stack` 字段。五个知识域只建了一级目录，二级目录不预先建死，随内容自然长出来。目录名和文件名都不加编号前缀。

## 怎么开始写

1. 新建笔记时用 Templater 模板（`00-库务/模板/`），它会自动带上 frontmatter 与日期。
2. 至少填 `title`；其余字段（`uid` / `type` / `domain` / `stack` / `topic` / `tags`）交给 Agent 补。
3. 填 `stack`（具体技术栈，小写英文短横线，如 `redis`、`react`、`java`），Agent 负责按词表校准。
4. 标题写**问题或命题**，不写名词罗列 —— "为什么需要事件循环"优于"事件循环"。
5. 写完不用管索引，Agent 会把它挂进 MOC。
6. 文件名与 `title` 保持一致，不加编号、不加日期。

## 导航入口

- 全局索引：[00-库务/MOC/总览.md](00-库务/MOC/总览.md)
- 各域索引：[前端 MOC](00-库务/MOC/前端.md) · [后端 MOC](00-库务/MOC/后端.md) · [架构与基础设施 MOC](00-库务/MOC/架构与基础设施.md) · [AI-Agent MOC](00-库务/MOC/AI-Agent.md) · [通用工程 MOC](00-库务/MOC/通用工程.md)
- 最近重构：[00-库务/重构记录.md](00-库务/重构记录.md)
- 词表与规则：[00-库务/词表.md](00-库务/词表.md) · [AGENTS.md](AGENTS.md)

## Agent 会帮我做什么

- 补全 frontmatter 字段（`uid` / `type` / `domain` / `stack` / `topic` / `updated` / `tags`）
- 建立与修复双链关联（只链已经存在的笔记）
- 生成与刷新 MOC 索引页
- 报告重复内容、失效链接、孤儿笔记、未登记目录
- 在笔记末尾追加 `## Agent 补充`（**一定标来源**）
- 在 `项目/` 下按我指派的任务产出 `status: seed` 的笔记（唯一的生产通道）

## Agent 不会做什么

- **不改我写的原文**。Agent 的补充只会出现在文末 `## Agent 补充` 区块
- 不碰 `<!-- agent:off -->` 之后的内容
- 不碰 `status: stable` 笔记的正文（只补关联和来源）
- 不碰 `归档/`、`assets/`、`.obsidian/`、`00-库务/日记/`
- 不碰我正在编辑的文件（未提交的改动）
- 不在五个知识域、`面试/`、`归档/` 下新建笔记；不在 `项目/` 下自发写笔记
- 不因为框架换代新建或重命名一级目录（只改 `stack` 与 `topic`）
- 不自己把笔记标成 `stable` 或更高
- 不写评价性判断（"应该用 X 而不是 Y"），这类问题它会来问我

## 怎么审阅 Agent 的改动

1. 看 [00-库务/变更日志.md](00-库务/变更日志.md) —— 每次批量整理都有一条记录
2. `git log --oneline` 看提交，`git show <commit>` 看具体改动
3. 不满意就 `git revert <commit>`，不用逐篇改
4. Agent 改动超过 20 篇时会先给我「路径 / 改了什么 / 为什么」三列清单，我确认后它才提交

## status 是什么意思

| status | 含义 | Agent 能做什么 |
|---|---|---|
| `seed` | 刚种下，粗糙 | 补全正文（只追加到文末 `## Agent 补充`） |
| `growing` | 在长 | 同上 |
| `stable` | 我认为稳定了 | 只补关联和来源 |
| `stale` | 变陈旧了 | 只补关联和来源，并报告 |
| `archived` | 冷却了 | 不碰 |

`stale` 是正常状态，不是失败。它触发的是"重构"，不是"删除"。

归档是冷却，不是删除：`归档/` 里的内容只读，但不会消失。这个库不使用"最终版""已完结"这类终局词。

## 目录说明

| 目录 | 放什么 |
|---|---|
| `00-库务/` | 库自身的运转文件：MOC、模板、词表、变更日志、重构记录、日记 |
| `前端/` `后端/` `架构与基础设施/` `AI-Agent/` `通用工程/` | 五个技术栈族的知识本体，二级目录随内容生长 |
| `项目/` | 有期限的实战，结束后移入 `归档/`；也是 Agent 唯一能新建笔记的地方 |
| `面试/` | 面试题与话术，独立于知识树 |
| `归档/` | **冷却的内容，不是废弃**。只读 |
| `assets/` | 附件（图片、PDF）。Obsidian 会把粘贴的图片自动放这里 |
| `.obsidian/` | Obsidian 配置：模板目录、每日笔记目录、附件目录三项已配好 |

## 规则在哪

- 给 Agent 的规则：[AGENTS.md](AGENTS.md)
- 字段允许取值：[00-库务/词表.md](00-库务/词表.md)
- 目录与规范的调整留痕：[00-库务/重构记录.md](00-库务/重构记录.md)
