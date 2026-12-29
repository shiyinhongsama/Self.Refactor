---
uid: 2026-12-07-0008
title: AI-Agent
type: moc
domain: 库务
stack: AI-Agent
topic: 库务/MOC
status: growing
created: 2026-12-07
updated: 2026-12-29
source: []
related:
  - "[[总览]]"
tags:
  - domain/库务
  - stack/AI-Agent
  - type/moc
  - status/growing
---

# AI-Agent

> 当前理解：AI-Agent 方向已收录模型调用协议、工具协议、上下文组织、检索增强生成、Prompt 工程、模型可靠性、框架编排、任务拆解与意图识别九个专题。`LLM基础/` 下的《大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费》覆盖三套协议族（OpenAI Chat Completions 与 Responses、Anthropic Messages、DeepSeek 兼容接口）、请求参数五组分类、token 与 BPE 分词、SSE 流式解析、函数调用循环与 strict 模式、上下文窗口与无状态平方增长、四类 token 与价目表、提示缓存；`工具与MCP/` 下的《工具调用与 MCP：工具设计、参数校验、失败处理与协议》覆盖工具设计原则与注解、工具定义的 token 成本、三层参数校验、协议错误与工具执行错误的两分法、幂等重试与显式句柄、人在回路与安全清单、MCP 的宿主 / 客户端 / 服务端架构、JSON-RPC 与 `_meta`、2026-07-28 版的无状态设计（`server/discover` 取代 `initialize` 握手、MRTR 取代反向请求、`subscriptions/listen` 取代订阅）、stdio 与 Streamable HTTP 传输及头部校验、OAuth 2.1 资源服务器鉴权、Python 与 Java 官方 SDK 的实现、OpenAI Responses 内置的 `mcp` 工具。前两篇都用官方 SDK 在本机互为对端实测报文，模型行为未对真实模型实测。`上下文工程/` 下的《上下文组织：窗口预算、裁剪与压缩、记忆分层》覆盖预算公式与估算校准、配对完整性约束与按块裁剪、固定首问、工具结果与思考块清理（Anthropic 三种 context management 编辑）、摘要式压缩与 LangChain SummarizationMiddleware、OpenAI compaction 与触发点、记忆三层（热 / 温 / 冷）、MemGPT 与 Generative Agents 的记忆流检索评分、LangGraph Store、放置顺序与缓存、长上下文的位置效应与代价、一条上下文管线；本机在合成的 30 轮带工具调用的对话上实测七种策略（全量累计 166 万 token、3.31 美元，配对安全裁剪 29 万、0.58 美元）与记忆评分，Java 版裁剪器与 Python 结果一致。`检索增强生成/` 从检索证据的构建讲到排序与评估，以 36 篇学习笔记做本地对照。`LLM基础/` 下的 Prompt 工程专题用售后工单检验规则、示例与顺序如何影响分流。同目录的能力边界专题接着查证退款状态，区分模型误读、证据不足和依赖故障。阶段三「AI 能力」六条 P0 均已有学习笔记与配套题。P1 从 `框架与编排/` 起步，借助 LangChain 与 LangGraph 验证退款流程如何等待审批和跨进程恢复。任务拆解专题接着从「为什么只退了一件的钱」推导调查步骤，检验哪些证据足以回答问题。意图识别专题回到工单入口，区分申请、查询、换货和当前不支持的请求。收录进度不代表掌握度。
> 仍在重构：本页随笔记增加与理解变化重写，不追求一次定稿。
> 上次重构于 2026-12-29。

## 这个页面是什么

`AI-Agent/` 目录的索引入口。本页由 Agent 生成与刷新，人不需要手动维护。

## 主要技术栈

llm、prompt-engineering、rag、langchain、langchain4j、langgraph、mcp、openai、agent。具体技术栈写在笔记的 `stack` 字段，不进目录名。

## 刷新触发条件

- `AI-Agent/` 下新增笔记累计达 5 篇
- `AI-Agent/` 的目录结构发生变化
- 距本页 `updated` 超过 30 天

## 当前收录

### llm / API 调用

- [[大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费]] —— 三套协议族与版本坐标、非流式往返与五种消息角色、请求参数五组分类（采样、长度与输出形态、推理与结构化输出、工具、服务与缓存）、token 与 BPE 分词及本机 tiktoken 实测、SSE 流式帧格式与客户端解析（中断、错误帧、usage 帧、工具调用分片、Anthropic 语义事件、Java 实现）、函数调用五步循环、strict 模式、并行调用、工具定义的 token 成本与延迟加载、失败处理与循环上限、上下文窗口与无状态平方增长、compaction、四类 token 与 OpenAI / DeepSeek 价目表、推理 token 成本、提示缓存的前缀匹配与放置策略、错误与重试边界、Chat Completions 与 Responses 对照、三家协议对照、客户端实现清单、常见误解、小结与练习。

### prompt-engineering / 结构化提示与评估

- [[Prompt 工程：结构化提示、示例学习与迭代优化]] —— 从「先别退款」和「直接退款」的区别讲到指令层级、示例选择与顺序、思维链的适用边界、任务拆解、输出契约、提示注入防护和版本回归。用本地 Qwen 对 30 条合成工单做对照，Java 复核 132 条预测，分析为何总分上升时申请误报反而增加。

### llm / 能力边界与可靠性

- [[大语言模型的能力边界与可靠性保障]] —— 由「商户发起打款」与「银行已到账」的区别讲到断言核验、权限、写入结果未知、选择性风险和安全降级。在 42 对本地生成中比较字符与业务含义的一致性，用 Java 验证 Resilience4j 的打开、半开和恢复。

### mcp / 工具协议

- [[工具调用与 MCP：工具设计、参数校验、失败处理与协议]] —— 工具设计原则（实习生测试、少于 20 个函数、枚举防非法状态）与 MCP 的 Tool 字段和四个注解、工具定义的 token 成本实测、三层参数校验与 JSON Schema 安全规则（`$ref` 不自动解引用、组合关键字限资源）、协议错误与工具执行错误的两分法及 Python SDK 的错误语义（崩溃细节只进 stderr）、超时后的重试边界与按 `tool_call_id` 的幂等执行、有状态工具的显式句柄、人在回路与安全清单、MCP 的宿主 / 客户端 / 服务端三层架构与四条设计原则、JSON-RPC 消息与 `resultType`、错误码分区（-32020 到 -32022）、`_meta` 的每请求版本与能力、无状态原则、modern 与 legacy 两代协议及兼容矩阵与 stdio 探测、SDK 服务端按连接首条消息锁世代、stdio 与 Streamable HTTP 的规则与头部校验（-32020）、MRTR 与 elicitation（返回 InputRequiredResult 与声明式 Resolve 两种写法、命令式 elicit 仅旧版）、进度与取消、订阅流、OAuth 2.1 资源服务器鉴权、分页与缓存、弃用清单、Python 与 Java SDK 的客户端与服务端实现、OpenAI Responses 内置的 `mcp` 工具、常见误解、小结与练习。

### llm / 窗口与记忆

- [[上下文组织：窗口预算、裁剪与压缩、记忆分层]] —— 上下文为什么稀缺（容量、成本、Lost in the Middle 的位置效应）、预算公式（窗口 − 工具 − 系统 − 本轮 − 输出与推理余量）与估算校准（结构开销本机代理 4.3%、单条消息 23 到 5,491 token）、配对完整性硬约束与 OpenAI / Anthropic 两套校验器、按块裁剪与固定首问、七种策略实测表（全量 105,716 token 对裁剪 8,516 对摘要加清理 8,953，累计 166 万对 29 万 token、费用 3.31 对 0.58 美元）、Java 版裁剪器与 Python 一致、工具结果清理（保留最近 1 / 2 / 4 / 8 轮省 80.6% / 78.4% / 71.5% / 58.2%）与 Anthropic `clear_tool_uses_20250919` 的参数、`clear_thinking_20251015`、摘要式压缩的流程与四条风险、LangChain `SummarizationMiddleware` 的工程处理、OpenAI 与 Anthropic 的服务端 compaction（默认 150,000 输入 token 触发、本机阈值 16,000 下第 4 轮越过）、记忆三层与 MemGPT 的虚拟上下文管理、Generative Agents 的 recency 0.995 / importance 1 到 10 / relevance 余弦与反思阈值 150、本机记忆评分里关键约束只排第二的发现、Anthropic memory 工具与 LangGraph Store、放置顺序与缓存、长上下文的代价、上下文管线图、常见误解、小结与练习。

### rag / 向量检索与评估

- [[RAG 与向量检索：从文档切分到检索评估]] —— 以删除缓存后旧值回填为例，串起结构切分、嵌入与距离、Flat / IVF / HNSW / PQ、向量库过滤、BM25 与 RRF、查询改写、重排、证据组装与引用。区分近邻召回、标注相关性和回答支持度；在 2,922 个块上用 Python 比较四条路径，Java 复核 12 组融合排序。

### langgraph / 框架与编排

- [[LangChain 与 LangGraph：链式调用、图编排与状态持久化]] —— 从本地模型分类链讲到超步、字段合并、条件路由、动态分派与检查点。用并行分支对照汇合次数，再让退款流程在写完账本但未交回节点结果时退出，观察重启后怎样复用回执。

### agent / 任务拆解

- [[Agent 任务拆解：从模糊需求到可执行计划]] —— 从逐件解释退款差额反推必要证据，区分选单、授权、基本计划与按需补查。穷举五步计划的 120 种排列，对照本地模型生成与程序展开，再观察补查发现版本变化后，为什么多一次读取反而少了一条可用结论。

### agent / 意图识别与路由

- [[Agent 意图识别：分类、路由、置信度与兜底策略]] —— 从「我要取消退款」被识别成新申请讲到槽位、否定与多意图、概率校准和拒识成本。在 79 条合成工单上对照规则、向量近邻、逻辑回归和本地语言模型，区分何时问目标、补对象或转人工。

## 待处理

（暂无。Agent 刷新时列出孤儿笔记、失效链接、`stale` 笔记。）

## 回到全局

[[总览]]
