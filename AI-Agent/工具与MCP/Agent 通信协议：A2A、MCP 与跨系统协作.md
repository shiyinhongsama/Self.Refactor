---
uid: 2026-12-29-0013
title: Agent 通信协议：A2A、MCP 与跨系统协作
type: technique
domain: AI-Agent
stack: agent
topic: 工具与协议/跨系统协作
status: seed
created: 2026-12-29
updated: 2026-12-29
source:
  - "用户指派：阶段三 P1 协议专题。按 A2A v1.0.1 与 MCP 2026-07-28 核对协议，在本机通过 HTTP、SSE 和 stdio 串联两套 Python SDK。R17 与付款记录为合成数据，未连接真实商户。"
  - "https://github.com/a2aproject/A2A/releases/tag/v1.0.1"
  - "https://github.com/a2aproject/A2A/blob/v1.0.1/docs/specification.md"
  - "https://github.com/a2aproject/A2A/blob/v1.0.1/specification/a2a.proto"
  - "https://github.com/a2aproject/A2A/blob/v1.0.1/docs/topics/a2a-and-mcp.md"
  - "https://github.com/a2aproject/A2A/blob/v1.0.1/docs/topics/agent-discovery.md"
  - "https://github.com/a2aproject/A2A/blob/v1.0.1/docs/topics/life-of-a-task.md"
  - "https://github.com/a2aproject/A2A/blob/v1.0.1/docs/topics/streaming-and-async.md"
  - "https://github.com/a2aproject/A2A/blob/v0.3.0/docs/specification.md"
  - "https://github.com/a2aproject/A2A/blob/v1.0.1/docs/whats-new-v1.md"
  - "https://github.com/a2aproject/a2a-python/blob/v1.4.1/samples/hello_world_agent.py"
  - "https://github.com/a2aproject/a2a-python/blob/v1.4.1/src/a2a/server/agent_execution/context.py"
  - "https://github.com/a2aproject/a2a-python/blob/v1.4.1/src/a2a/server/agent_execution/active_task.py"
  - "https://github.com/a2aproject/a2a-python/blob/v1.4.1/src/a2a/server/request_handlers/default_request_handler_v2.py"
  - "https://github.com/a2aproject/a2a-python/blob/v1.4.1/src/a2a/server/routes/jsonrpc_dispatcher.py"
  - "https://github.com/a2aproject/a2a-python/blob/v1.4.1/src/a2a/server/tasks/task_updater.py"
  - "https://github.com/a2aproject/a2a-python/blob/v1.4.1/src/a2a/server/tasks/inmemory_task_store.py"
  - "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/2026-07-28/docs/specification/2026-07-28/architecture/index.mdx"
  - "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/2026-07-28/docs/specification/2026-07-28/basic/index.mdx"
  - "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/2026-07-28/docs/specification/2026-07-28/basic/versioning.mdx"
  - "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/2026-07-28/docs/specification/2026-07-28/basic/transports/stdio.mdx"
  - "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/2026-07-28/docs/specification/2026-07-28/basic/transports/streamable-http.mdx"
  - "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/2026-07-28/docs/specification/2026-07-28/basic/patterns/mrtr.mdx"
  - "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/2026-07-28/docs/specification/2026-07-28/basic/patterns/cancellation.mdx"
  - "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/2026-07-28/docs/specification/2026-07-28/basic/authorization/index.mdx"
  - "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/2026-07-28/docs/specification/2026-07-28/server/discover.mdx"
  - "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/2026-07-28/docs/specification/2026-07-28/server/tools.mdx"
  - "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/2026-07-28/docs/specification/2025-11-25/basic/lifecycle.mdx"
  - "https://github.com/modelcontextprotocol/python-sdk/blob/v2.4.1/src/mcp/client/client.py"
  - "https://github.com/modelcontextprotocol/python-sdk/blob/v2.4.1/src/mcp/server/mcpserver/server.py"
  - "https://github.com/protocolbuffers/protobuf/blob/v37.1/python/google/protobuf/json_format.py"
  - "https://github.com/encode/httpx/blob/0.29.0/docs/quickstart.md"
  - "https://github.com/encode/httpx/blob/0.29.0/docs/advanced/clients.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/applications.md"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/settings.md"
  - "https://docs.python.org/3.13/library/asyncio-subprocess.html"
  - "https://docs.python.org/3.13/library/asyncio-task.html"
related:
  - "[[Agent 通信协议：A2A、MCP 与跨系统协作（面试题）]]"
  - "[[多 Agent 系统：角色分工、协作机制与编排模式]]"
  - "[[工具调用与 MCP：工具设计、参数校验、失败处理与协议]]"
  - "[[大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费]]"
  - "[[大语言模型的能力边界与可靠性保障]]"
  - "[[LangChain 与 LangGraph：链式调用、图编排与状态持久化]]"
tags:
  - domain/AI-Agent
  - stack/agent
  - type/technique
  - status/seed
---

# Agent 通信协议：A2A、MCP 与跨系统协作

> 平台客服问商户：「退货单 R17 的钱打出去了吗？」商户答：「这张单有三件商品，你问哪一件？」用户说：「第二件。」

如果两位专员在同一个程序里，协调方可以直接把用户的回答写回工作流。如果他们分别由平台和商户运营，情况就不同了。平台不知道商户如何给商品行编号，也不应拿到商户的整本账。商户需要识别「第二件」是在补充哪次调查；平台还希望网页关闭之后能重新查询进度。

接下来发生的两次通信看起来很相似。平台把查证任务交给商户；商户再调用账本的查询工具。两次都可以传 JSON，甚至都可以使用 JSON-RPC 2.0。但前者要保留一项可以继续处理的工作，后者只需要按精确参数读一份记录。把这两个边界放在一起，才能解释为什么**一次查询返回了否定答案，任务仍然可以是成功的**。

## 1. 谁负责把任务做完

### 1.1 从进程内协作走到跨系统协作

在 [[多 Agent 系统：角色分工、协作机制与编排模式]] 中，仓储和打款专员能共享一套任务结构。若把其中一位迁到商户系统，直接传整个图状态就意味着双方必须共同维护状态字段、框架版本和内部权限模型。一个原本局部的实现细节，变成了双方升级时都要考虑的依赖。

Agent2Agent（A2A）把可观察的部分放到边界上：对方能做什么，怎样发消息，这次是在直接答复还是创建任务，任务还缺什么，以及最终交付了什么。接收者可以使用模型、规则或内部工作流。调用者无需知道它有几个节点，也不因委派而得到它的内部记忆。

Model Context Protocol（MCP）让宿主通过客户端访问服务端提供的工具、资源和提示。对于账本查询，调用者知道要用的工具名、参数契约与结果含义。至于工具内部查数据库还是访问别的服务，不属于调用者必须理解的部分。工具本身也可以很复杂；复杂度和执行时间都不能单独决定该用哪种协议。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 32
    nodeSpacing: 22
    padding: 10
    wrappingWidth: 132
---
flowchart TD
  A[平台客服] -->|委派| B[商户服务]
  B --> C{商品行明确吗}
  C -->|否| D[请求补充]
  C -->|是| E[账本客户端]
  E -->|调工具| F[只读账本]
  F --> G[核验回执]
  G --> H[交付任务产物]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,F,H data
  class B,E,G work
  class C,D gate
```

图中平台是 A2A 客户端，商户是 A2A 服务端，同时又是 MCP 宿主，内部持有一个账本客户端。缺少商品行时，商户先向平台追问，尚未调用账本。这个分支结束的是本轮等待，不是整个调查。

### 1.2 一套业务可以有三种接口

若平台已获准直接读取账本，只需结构化输入输出，普通业务 API 便可能满足要求。若同一个账本要被多个支持工具发现的宿主调用，可以提供 MCP 工具。若商户保留调查方法，能追问、独立推进并交付查证结果，A2A 提供了相应的协作语义。A2A v1.0.1 规范附录 B 也给出了远端 Agent 内部再用 MCP 的组合。

模型函数调用位于另一层。模型可以建议调用 `check_payout`，宿主将建议转成 MCP 调用、A2A 消息或本地函数。模型生成的工具调用编号用于关联该轮模型输入输出；它不会自动成为商户认可的任务编号。关于模型这一侧的消息，见 [[大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费]]。

## 2. 一个协议名背后的四种版本

### 2.1 先固定线上的报文形状

本章以 A2A 规范发布标签 `v1.0.1`、A2A Python SDK `1.4.1`、MCP 规范 `2026-07-28` 和 MCP Python SDK `2.4.1` 为坐标。实验自定义的商户程序版本是 `2.3.0`。下载哪个软件包、查看哪一版规范、请求声明什么版本、对方发布了什么业务程序，是四个不同问题。

A2A 规范 §3 的版本规则使用主次版本，补丁号不参与协商。因而本章 Agent Card 中的 `version` 写 `2.3.0`，接口的 `protocolVersion` 写 `1.0`，JSON-RPC 请求的 HTTP 头写 `A2A-Version: 1.0`。请求体中的 `jsonrpc: "2.0"` 只是信封版本。MCP 这一跳则使用日期版本，不能填 A2A 的 `1.0`。

资料本身也有时间差。A2A 仓库 `v1.0.1` 发布页列出了本次修订，标签内 `docs/specification.md` 顶部的版本导航仍标 `1.0.0`。两者都使用 `1.0` 协议族；复现实验时需要同时记录规范标签和实际线版本，不能把页眉抄进请求头。

### 2.2 同一个操作，不同绑定

A2A 把操作、数据模型和具体承载方式分开。以下是 `v1.0.1` 规范 §5 中的部分映射，HTTP 路径相对于相应服务入口，省略可选租户前缀。

| 语义 | JSON-RPC 方法 | gRPC 方法 | HTTP+JSON |
|---|---|---|---|
| 发送消息 | `SendMessage` | `SendMessage` | `POST /message:send` |
| 发送并接收事件 | `SendStreamingMessage` | `SendStreamingMessage` | `POST /message:stream` |
| 读任务 | `GetTask` | `GetTask` | `GET /tasks/{id}` |
| 订阅已有任务 | `SubscribeToTask` | `SubscribeToTask` | `POST /tasks/{id}:subscribe` |
| 请求取消 | `CancelTask` | `CancelTask` | `POST /tasks/{id}:cancel` |

JSON-RPC 客户端把不同方法发给卡片声明的同一个 RPC 地址。选择 HTTP+JSON 绑定才按操作构造相应路径。两者虽然都可以跑在 HTTP 上，却不能把 `POST /message:send` 和一层 JSON-RPC 信封随意拼在一起。gRPC 则按服务定义调用，流式操作使用服务端流。

`v0.3.0` 的 JSON-RPC 方法中有 `message/send`、`tasks/get` 和 `message/stream`。到了 `1.0`，方法名、接口声明与部分响应包装发生了变化。把路径拼对却沿用旧方法，或把 `result.task` 当成旧式裸任务，都可能在业务代码运行前就出错。MCP 的 `tools/list`、`tools/call` 仍有斜杠，它们不是旧版 A2A 方法。

## 3. 找到服务，再决定能否使用

### 3.1 Agent Card 与工具目录

知道域名时，客户端可以从 `https://{domain}/.well-known/agent-card.json` 取得公开卡片；组织也可以通过受控目录或预先配置分发卡片。发现解决的是从「需要一位能查付款的协作者」到「它声明了哪些接口」的问题。A2A 并不要求所有组织依赖一个全球注册中心。

下面是本章服务卡片的字段摘录，省略了技能描述等字段。回环地址只供本机实验使用。

```json
{
  "name": "R17 desk",
  "version": "2.3.0",
  "supportedInterfaces": [
    {"url": "http://127.0.0.1:17821/rpc", "protocolBinding": "JSONRPC", "protocolVersion": "1.0"}
  ],
  "capabilities": {"streaming": true},
  "defaultInputModes": ["text/plain"],
  "defaultOutputModes": ["text/plain", "application/json"]
}
```

`skills` 描述能解决的问题、标签、示例及可用的输入输出形式，供上游选择协作者。技能编号 `payout` 不是一个可以直接当成 RPC 方法名调用的函数。商户内部的 `lookup` 才是 MCP 工具，出现在 `tools/list` 中，由 `tools/call` 携带工具名和参数调用。平台不必知道这个名字，也不必随着商户内部工具改名而升级。

### 3.2 选择接口、核对能力与确认权限

先检查卡片来源和允许访问的目的地，再按 `supportedInterfaces` 的声明顺序选择首个双方支持的绑定和版本组合，使用该条目的 URL。若接口声明了 `tenant`，按规范把原值带入该接口的请求；未声明则省略。它是路由标识，不是权限凭据。没有可用组合时应报告不兼容，而不是把原业务请求逐个发往未知地址试错。

接着检查可选能力。`streaming` 未声明支持时，不能假定 `SubscribeToTask` 可用；可以改成普通发送和查询。推送通知、扩展卡片又是独立能力。若对方的扩展被标为必需，客户端不能只因为认识基础协议就忽略它。规范 §3.3.4 对缺少能力和必需扩展分别规定了错误。

最后检查请求主体是否有权访问这个任务和商品行。公开卡片提供安全方案与要求的描述，不发放读取账本的权限。同理，MCP 工具写着 `readOnlyHint` 只是说明预期行为，不能取代服务端的权限约束。

## 4. 直接答复、任务与产物

### 4.1 发送消息不一定创建任务

平台问「支持哪些商品行」，商户可以直接返回一条 `Message`。平台问「帮我核对这件商品的付款状态」，商户可以创建 `Task`，在后续消息中继续处理它。`SendMessage` 的成功结果是二者选一：JSON-RPC 的 `result.message` 或 `result.task`。若收到直接答复，不能从 RPC 编号推算一个任务号去查进度。

消息包含 `messageId`、`role` 和若干 `parts`。`ROLE_USER` 代表调用方送入的消息，不一定是人类敲下的原文；`ROLE_AGENT` 表示服务方消息。一个 `Part` 选择文本、原始字节、文件地址或结构化数据之一。`mediaType` 补充说明格式，不能替代业务字段校验。

### 4.2 三种看起来都像结果的内容

`Task.status` 是当前进度。它可以附一条消息，例如需要用户选择商品行。`Task.history` 是保留下来的交互记录，服务端不一定保存所有中间消息。`Task.artifacts` 是该任务交付的产物，例如可以复查的付款状态。A2A 规范 §3 关于消息与任务交付的区分，解释了为什么不应从最后一句提示文字猜测交易结果。

下面是一份实验产物的摘录，`artifactId` 已替换为便于阅读的符号。`ref` 是本例业务字段，不是协议内建的真实性证明。

```json
{
  "artifactId": "F1",
  "name": "receipt",
  "parts": [
    {"data": {"line": "B", "sent": false, "ref": "R17-B"}, "mediaType": "application/json"}
  ]
}
```

`sent: false` 表示商户尚未发起打款。程序应先检查字段是否存在且类型为布尔值，再解释其含义。`if not data.get('sent')` 会把这个明确否定和字段缺失混在一起。即使它为真，也只说明商户已经发起打款，不能推出银行已经入账。

## 5. 一次续办究竟复用哪些编号

### 5.1 不同编号的生命周期

| 标识 | 由谁产生 | 关联范围 |
|---|---|---|
| JSON-RPC `id` | 该跳调用者 | 这次请求与响应；流式调用的多个事件可共享同一请求号 |
| `messageId` | 消息创建者 | 一条逻辑消息；用户补充新内容时产生新编号 |
| `contextId` | 通常由服务端分配 | 一组相关消息和任务，不等于具体任务 |
| `Task.id`、消息中的 `taskId` | 任务由服务端创建 | 同一项工作的快照、续办、订阅与取消 |
| `artifactId` | 产物提供方 | 在任务中识别和组装某份产物 |
| `R17-B` | 本例账本 | 一笔业务记录；并非通用的写入幂等键 |

把一次交互写成 `请求 2 → 消息 M1 → 任务 T1 → 上下文 C1`。用户补充了 B 行，客户端应使用新请求号、新消息号和旧任务号。以下报文省略了 HTTP 头，把实际任务编号换成 `T1`：

```json
{
  "jsonrpc": "2.0",
  "id": 4,
  "method": "SendMessage",
  "params": {
    "message": {"messageId": "M2", "taskId": "T1", "role": "ROLE_USER", "parts": [{"text": "B"}]}
  }
}
```

这里没有 `contextId`。按规范 §3.4，只有 `taskId` 时服务端必须从原任务推断上下文；两者都传时必须一致。如果同时发来 `T1` 和不匹配的 `C2`，服务端必须拒绝，不能悄悄把原调查挪到另一次会话。

### 5.2 延续会话与延续任务

只提供 `contextId` 而不提供 `taskId`，表示沿用会话背景，可以在该背景下开始另一项工作，不能保证继续原来等待输入的任务。若只是追问支持范围，仍有可能直接收到消息。若服务端不能接受客户端提供的上下文编号，规范要求报错，不能默默分配一个新编号替换它。

当 `T1` 已经完成，用户又问「再核对一次今天的记录」，应该发起新请求，不向终态任务继续塞消息。可以沿用 `C1`，需要表达对旧任务的引用时还可以用 `referenceTaskIds`。引用不会复活原任务，也不会自动让接收方取得旧任务所有产物的读取权。

字段所在位置也有区别。`SendMessage` 把 `taskId` 放在 `params.message` 内；`GetTask` 和 `CancelTask` 的参数是 `params.id`；外面还有本次 JSON-RPC 自己的 `id`。后面脚本刻意保留这些不同形状，避免把它们都抽象成一个含义不明的 `id`。

## 6. 任务状态与调用者的等待方式

### 6.1 中断不是结束

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 30
    nodeSpacing: 20
    padding: 10
    wrappingWidth: 120
---
flowchart TD
  A[发消息] --> B{是否建任务}
  B -->|否| C[直接答复]
  B -->|是| D[已提交]
  D --> E[处理中]
  E --> F[待输入或授权]
  F -->|条件补齐| E
  E --> G[完成或失败]
  D --> H[拒绝或取消]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,D data
  class C,E,G work
  class B,F,H gate
```

图只画常见路径，不是规范允许的全部转换。例如本章程序会从提交直接进入等待输入，也能在等待输入时取消。`SUBMITTED` 和 `WORKING` 表示已经提交或正在处理；`INPUT_REQUIRED` 表示缺少条件，`AUTH_REQUIRED` 表示处理任务还需要额外授权。后两者都保留任务身份。本文省略枚举的 `TASK_STATE_` 前缀，原始报文仍包含它。

`COMPLETED`、`FAILED`、`CANCELED` 和 `REJECTED` 是终态。拒绝与失败的区分可以从本章的契约看出来：D 不在支持范围，商户直接拒绝；C 是支持的商品行，但执行时账本不可用，商户把本次调查标成失败。协议定义可表达的状态，不会替商户决定某个后端故障是否应该重试。

### 6.2 一个容易读出相反意思的地方

A2A `v1.0.1` 的 §3.1.1 行为描述和 §3.3.3 的概述有「立即返回」的说法；同一规范 §3.2.2 及 `a2a.proto` 中 `SendMessageConfiguration.return_immediately` 的字段说明则明确区分两种行为：省略或为假时，等待终态或中断态；为真时，任务一经创建即可返回，后续由调用者跟踪。两处措辞不完全一致。下面分别运行省略该字段和显式设置为真的请求，让版本与实际等待点都可检查。

阻塞不等于一直等到用户选完商品。商户转入 `INPUT_REQUIRED` 就可以结束这次 HTTP 请求，前台取得任务号和问题，等用户回复后再发新消息。非阻塞也不保证客户端一定看到每一个中间状态；调用者应根据实际拿到的快照判断下一步。若直接返回 `Message`，没有后续任务可供轮询。

## 7. 状态变化怎样到达调用者

### 7.1 查询、流式发送、订阅与推送

已有任务号时，`GetTask` 读取一个快照。`historyLength` 未设置表示客户端不额外限制，由服务端决定默认数量；设为正数时至多取最近这么多条；设为 0 时不返回历史。这不是删除历史的指令，也不表示丢弃产物。`GetTask` 的 JSON-RPC 结果直接是任务对象，读取 `result.id` 即可；`SendMessage` 的任务分支则要读 `result.task.id`。

若希望发起工作时就看进度，可以用 `SendStreamingMessage`。直接答复型流只有一条消息；任务型流先给任务，再给状态或产物更新。已有任务、只想从现在开始观察时，用 `SubscribeToTask`。它先给订阅时的任务快照，不能用来订阅已经终结的任务。对终态只需要再查当前快照。

推送适合不便保持连接的调用方。对方要声明推送能力，双方还要约定回调入口及认证。接收端应能识别重复投递，重要操作可回查当前任务；发出回调的一方也要限制允许访问的目的地址。收到通知说明某项工作发生了变化，不等于用户刚刚批准了一笔交易。

### 7.2 流里传的是事件，不一定是模型生成的字

A2A 的 JSON-RPC 绑定可通过 Server-Sent Events（SSE）承载事件。状态事件 `statusUpdate` 报告当前阶段，`artifactUpdate` 携带交付物。收到产物前先确认任务，再按 `artifactId` 定位产物；`append` 为真表示追加，不能把每次更新都盲目拼接。`lastChunk` 只结束这份产物的分块，不代表整个任务已经完成。

断线后重新订阅不保证补回每一条中间消息。若一次追加丢失或重复，单靠再次拼接后面的内容未必能恢复原件。可以用服务端保存的任务和产物重新建立本地视图；若业务需要逐条审计，还应另行约定事件序号、去重与留存策略。`history` 并不是一个保证完整的事件日志。

## 8. 远端任务怎样变成一次 MCP 调用

### 8.1 两个目录，两次选择

商户服务收到了用户补充的 B 行。此时它在内部寻找 `lookup`，核对输入模式，再发 `tools/call`。MCP `2026-07-28` 采用逐请求携带协议版本与客户端能力的方式，`server/discover` 可以获取服务端版本和能力，现代客户端并非每次调用前都必须发现一次。`tools/list` 列出工具；实际调用还要使用具体工具名和参数。较早的 `2025-11-25` 版本使用 `initialize` 握手，不能把新旧报文随意串联。

`_meta` 的逐请求自描述并不禁止服务端保存业务记录。账本当然可以记住 R17 的付款事实，商户也可以另外保存 A2A 任务。无状态说的是解释当前 MCP 请求不应依赖先前建立的隐含协议会话。完整的工具设计、传输与兼容细节见 [[工具调用与 MCP：工具设计、参数校验、失败处理与协议]]。

### 8.2 为什么不能逐字翻译「还需要输入」

若商户还不知道商品行，可以先让 A2A 任务进入 `INPUT_REQUIRED`。本章就是这样做的，账本此时没有收到任何请求。另一种情况是工具已经执行到一半，却需要用户补充材料。MCP 的多轮往返请求可以返回 `resultType: "input_required"`，附带 `inputRequests` 或 `requestState`，也可以同时包含两者。

如果宿主需要把问题转交给用户，它要记录原调用与外层任务的关联，只把允许用户回答的内容送出去。用户答复属于新的 A2A 消息，指向原任务。宿主核对后重试原 MCP 请求，换新的 JSON-RPC 请求号，按需要提供 `inputResponses`；若上轮有 `requestState`，必须原样带回，不解析、不改写、不借给另一项并发任务。是否向外追问由宿主决定，两个协议不会自动互相转换。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 28
    nodeSpacing: 20
    padding: 10
    wrappingWidth: 116
---
flowchart TD
  A[收到工具响应] --> B{有协议错误吗}
  B -->|有| C[检查请求]
  B -->|无| D{需要补充吗}
  D -->|是| E[保存续办信息]
  D -->|否| F{工具执行成功吗}
  F -->|否| G[处理执行错误]
  F -->|是| H[核验业务字段]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,E data
  class C,G,H work
  class B,D,F gate
```

图以收到合法、可识别的响应为前提。网络超时、未知 `resultType` 和无法解析的内容要另行处理。工具返回 `resultType: "complete"` 只说明有最终结果，仍然要检查 `isError`。只有通过这两层，再检查业务字段，才能分清「没打款」和「查不到」。

## 9. 本机实验：先验证账本调用

### 9.1 部署形态和版本

在同一空目录中保存以下五个脚本。平台进程通过回环 HTTP 请求商户；商户运行 A2A 官方 Python SDK 的 JSON-RPC 服务，每次真正读取时用 MCP 官方 Python 客户端启动一个 stdio 子进程。客户端侧直接发送 A2A JSON-RPC，是为了看清报文。账本、商品行与权限范围均为教学设定，不接模型、真实账户或支付系统。

本机用 Python 3.13.15，在 Linux 下建立独立环境，以下为可复用的安装命令。第二个终端也要进入相同目录并激活同一个环境。`17821` 端口应空闲。没有配置身份认证，不要把示例监听地址改成对外网卡。

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install 'a2a-sdk[http-server]==1.4.1' mcp==2.4.1 uvicorn==0.58.0 httpx==0.29.0 starlette==1.11.2 sse-starlette==5.0.0 protobuf==7.37.1 pydantic==2.14.4
python -m pip check
```

### 9.2 `books.py`：三行数据，三种含义

A、B 都有清晰的付款记录，C 行触发一个可预期的工具执行错误。只读注解描述工具的预期行为，本例真正不产生写入的原因是函数里根本没有写入路径。

```python
from typing import Literal
from mcp.server import MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp.types import ToolAnnotations
from pydantic import BaseModel

server = MCPServer('settlement')

class Receipt(BaseModel):
    line: str
    sent: bool
    ref: str

@server.tool(annotations=ToolAnnotations(readOnlyHint=True))
def lookup(line: Literal['A', 'B', 'C']) -> Receipt:
    """Read one merchant payout record for the fixed example R17."""
    if line == 'C':
        raise ToolError('ledger unavailable')
    return Receipt(line=line, sent=line == 'A', ref='R17-' + line)

if __name__ == '__main__':
    server.run(transport='stdio')
```

### 9.3 `wire.py`：直接检查标准输入输出上的请求

这个探针独立启动 `books.py`，不经过 A2A 服务。为便于观察，只在一个子进程中逐条发送五个请求。stdio 每条消息占一行；日志走标准错误，不能混进协议输出。本探针假定每次只有一条对应的响应，不处理并发、通知或多轮请求，不是通用 MCP 客户端。

```python
import asyncio
import json
import sys

async def main():
    p = await asyncio.create_subprocess_exec(sys.executable, 'books.py',
        stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE)
    meta = {'io.modelcontextprotocol/protocolVersion': '2026-07-28',
            'io.modelcontextprotocol/clientCapabilities': {}}
    requests = [('server/discover', {}), ('tools/list', {})]
    requests += [('tools/call', {'name': 'lookup', 'arguments': {'line': x}})
                 for x in ('A', 'B', 'C')]
    try:
        for i, (method, args) in enumerate(requests, 1):
            req = {'jsonrpc': '2.0', 'id': i, 'method': method,
                   'params': {'_meta': meta, **args}}
            p.stdin.write((json.dumps(req) + '\n').encode())
            await p.stdin.drain()
            msg = json.loads(await asyncio.wait_for(p.stdout.readline(), 10))
            assert msg['id'] == i and 'error' not in msg
            r = msg['result']
            assert r['resultType'] == 'complete'
            if i == 1:
                print(method, r['supportedVersions'])
            elif i == 2:
                print(method, [t['name'] for t in r['tools']])
            else:
                print(method, args['arguments']['line'], r.get('isError', False),
                      r.get('structuredContent', {}).get('sent'))
    finally:
        p.stdin.close()
        try:
            await asyncio.wait_for(p.wait(), 5)
        except TimeoutError:
            p.kill()
            await p.wait()

asyncio.run(main())
```

运行 `python wire.py`，标准输出为：

```text
server/discover ['2026-07-28']
tools/list ['lookup']
tools/call A False True
tools/call B False False
tools/call C True None
```

最后两列分别是 `isError` 与 `sent`。五次响应的 `resultType` 都通过了 `complete` 断言。C 行的 `None` 是探针找不到 `sent` 时打印的 Python 值，不表示服务端给出了 `sent: null`，更不是否定答案。错误详情可以出现在标准错误中，这不改变响应本身的层次。

## 10. 在商户侧连接两套协议

把以下内容保存为 `vendor.py`。它只支持本章的小型文本约定：`help` 请求说明，`R17` 请求选择商品行，`A`、`B`、`C` 执行只读查询。其他输入拒绝处理。真实系统还需把用户所选的商品行绑定到已获授权的具体订单，本例只有一张固定订单。

```python
import sys
from uuid import uuid4
from pathlib import Path
from google.protobuf.json_format import ParseDict
from starlette.applications import Starlette
from a2a.server.agent_execution.agent_executor import AgentExecutor
from a2a.server.request_handlers import DefaultRequestHandler
from a2a.server.routes import create_agent_card_routes, create_jsonrpc_routes
from a2a.server.tasks.inmemory_task_store import InMemoryTaskStore
from a2a.server.tasks.task_updater import TaskUpdater
from a2a.types import (AgentCapabilities, AgentCard, AgentInterface, AgentSkill,
                       Message, Part, Role, Task, TaskState, TaskStatus)
from mcp import Client, StdioServerParameters

card = AgentCard(
    name='R17 desk', description='Read merchant payout status for R17',
    version='2.3.0', capabilities=AgentCapabilities(streaming=True),
    default_input_modes=['text/plain'],
    default_output_modes=['text/plain', 'application/json'],
    skills=[AgentSkill(id='payout', name='Payout status', tags=['returns'],
                       description='Send help, R17 to choose a line, or A, B or C')],
    supported_interfaces=[AgentInterface(protocol_binding='JSONRPC',
        protocol_version='1.0', url='http://127.0.0.1:17821/rpc')])

async def read_line(line):
    params = StdioServerParameters(command=sys.executable,
        args=[str(Path(__file__).with_name('books.py'))])
    async with Client(params, read_timeout_seconds=10) as client:
        if client.protocol_version != '2026-07-28':
            raise ValueError('wrong MCP revision')
        catalog = await client.list_tools()
        if 'lookup' not in [t.name for t in catalog.tools]:
            raise ValueError('missing tool')
        result = await client.call_tool('lookup', {'line': line})
        print('lookup', line, 'isError', result.is_error, file=sys.stderr, flush=True)
        if result.is_error:
            return None
        data = result.structured_content
        if (not isinstance(data, dict) or data.get('line') != line
                or type(data.get('sent')) is not bool or data.get('ref') != 'R17-' + line):
            raise ValueError('invalid receipt')
        return {k: data[k] for k in ('line', 'sent', 'ref')}

class Desk(AgentExecutor):
    async def execute(self, context, event_queue):
        line = context.get_user_input().strip()
        if line == 'help' and context.current_task is None:
            await event_queue.enqueue_event(Message(
                message_id=str(uuid4()), context_id=context.context_id,
                role=Role.ROLE_AGENT, parts=[Part(text='R17: A, B or C')]))
            return
        u = TaskUpdater(event_queue, context.task_id, context.context_id)
        if context.current_task is None:
            await event_queue.enqueue_event(Task(
                id=context.task_id, context_id=context.context_id,
                status=TaskStatus(state=TaskState.TASK_STATE_SUBMITTED),
                history=[context.message]))
        if line == 'R17':
            await u.requires_input(u.new_agent_message([Part(text='Choose A, B or C')]))
            return
        if line not in ('A', 'B', 'C'):
            await u.reject(u.new_agent_message([Part(text='Unsupported line')]))
            return
        await u.start_work()
        try:
            data = await read_line(line)
        except Exception:
            await u.failed(u.new_agent_message([Part(text='Tool integration failed')]))
            return
        if data is None:
            await u.failed(u.new_agent_message([Part(text='No verified receipt')]))
            return
        part = ParseDict({'data': data, 'mediaType': 'application/json'}, Part())
        await u.add_artifact([part], name='receipt', last_chunk=True)
        await u.complete()

    async def cancel(self, context, event_queue):
        await TaskUpdater(event_queue, context.task_id, context.context_id).cancel()

handler = DefaultRequestHandler(agent_executor=Desk(), task_store=InMemoryTaskStore(),
                                agent_card=card)
app = Starlette(routes=[*create_agent_card_routes(card),
                        *create_jsonrpc_routes(handler, rpc_url='/rpc')])
```

在第一个终端启动服务并保持运行：

```bash
python -m uvicorn vendor:app --host 127.0.0.1 --port 17821
```

### 10.1 第一次请求为什么没有直接用消息里的任务号判定

在 `a2a-sdk 1.4.1` 中，构建 `RequestContext` 时可以先生成编号并回填消息。实验初版使用「消息没有 `task_id`」判断是不是新请求，客户端发出的 `help` 确实没带任务号，执行器却没有走直接答复分支。检查实际报文和 `server/agent_execution/context.py` 后，改为检查此处理器提供的 `context.current_task`，区分已有任务和新交互。**执行器看见的对象不一定是原始 HTTP 输入的逐字段副本。**

同样，Python 类型 `Part.data` 在这个版本中是 Protobuf 的 `Value`。直接把本例的业务字典传给 `Part(data=...)`，本机得到 `ValueError: Protocol message Value has no "line" field.`。`ParseDict` 按 Protobuf JSON 映射构建消息，保留 `sent` 的布尔类型，不需要把业务 JSON 二次编码成文本。

### 10.2 协议之间的映射由业务实现

`read_line` 先看 `is_error`，再核对商品行、布尔类型与回执引用，只交付约定字段。已知的工具执行失败和连接、解析、契约等集成异常给出不同的外部消息；两者都不生成成功回执。生产系统还要保留脱敏后的内部失败分类，不能把这里的统一异常出口当作重试策略。

`u.add_artifact` 与 `u.complete` 是两个事件。前者提交数据，后者标记任务完成。`cancel` 在本例只演示等待输入时的取消，不提供对运行中外部事务的中止或补偿保证。进程内存存储也只适用于下面的单进程实验。

## 11. 平台侧：从发现到回查

### 11.1 `probe.py`：保留每个请求和响应

第二个终端中运行下面的脚本。它只接受约定的本机 URL 和无租户的 `JSONRPC 1.0` 接口，不跟随卡片切换到其他目的地。本次已知 A 行产生任务型事件流，解析器只处理该 SDK 在本例发出的单行 `data:` JSON；通用 SSE 实现还要正确组帧、处理多行数据、错误与消息型流。脚本把合成请求写入 `wire.jsonl`，每次覆盖。真实业务不可照搬全报文记录方式。

```python
import json
from itertools import count
from uuid import uuid4
import httpx

root = 'http://127.0.0.1:17821'
seq = count(1)

def message(text, **link):
    return {'message': {'messageId': str(uuid4()), 'role': 'ROLE_USER',
                        'parts': [{'text': text}], **link}}

def packet(method, params):
    return {'jsonrpc': '2.0', 'id': next(seq), 'method': method, 'params': params}

def rpc(method, params, error=None):
    body = packet(method, params)
    response = client.post(url, json=body)
    obj = response.json()
    print(json.dumps([body, response.status_code, obj]), file=log)
    assert obj['jsonrpc'] == '2.0' and obj['id'] == body['id']
    if error is not None:
        print('error', method, response.status_code, obj['error']['code'])
        assert obj['error']['code'] == error and 'result' not in obj
        return
    response.raise_for_status()
    assert 'error' not in obj
    return obj['result']

def state(t):
    return t['status']['state'].removeprefix('TASK_STATE_')

with httpx.Client(headers={'A2A-Version': '1.0'}, trust_env=False, timeout=15) as client, \
        open('wire.jsonl', 'w', encoding='utf-8') as log:
    card = client.get(root + '/.well-known/agent-card.json').raise_for_status().json()
    iface = next(i for i in card['supportedInterfaces'] if i['protocolBinding'] == 'JSONRPC'
                 and i['protocolVersion'] == '1.0' and not i.get('tenant'))
    url = iface['url']
    if url != root + '/rpc':
        raise ValueError('unexpected endpoint')
    print('versions', card['version'], iface['protocolVersion'])
    help_msg = rpc('SendMessage', message('help'))['message']
    print('direct', help_msg['parts'][0]['text'], 'taskId' in help_msg)
    t = rpc('SendMessage', message('R17'))['task']
    tid, cid = t['id'], t['contextId']
    print('ask', state(t), t['status']['message']['parts'][0]['text'])
    rpc('SendMessage', message('B', taskId=tid, contextId='other'), -32602)
    done = rpc('SendMessage', message('B', taskId=tid))['task']
    assert (done['id'], done['contextId']) == (tid, cid)
    receipt = done['artifacts'][0]['parts'][0]['data']
    print('resume', state(done), receipt['ref'], receipt['sent'])
    snap = rpc('GetTask', {'id': tid, 'historyLength': 0})
    print('get', state(snap), len(snap.get('history', [])), len(snap['artifacts']))
    rpc('SendMessage', message('A', taskId=tid), -32004)
    rpc('CancelTask', {'id': tid}, -32002)
    rpc('GetTask', {'id': 'missing'}, -32001)
    new = rpc('SendMessage', message('R17', contextId=cid))['task']
    print('new', new['id'] != tid, new['contextId'] == cid)
    print('cancel', state(rpc('CancelTask', {'id': new['id']})))
    for line in ('C', 'D'):
        t = rpc('SendMessage', message(line))['task']
        print(line, state(t), len(t.get('artifacts', [])))
    assert card['capabilities']['streaming']
    body = packet('SendStreamingMessage', message('A'))
    with client.stream('POST', url, json=body) as stream:
        stream.raise_for_status()
        assert stream.headers['content-type'].startswith('text/event-stream')
        for line in stream.iter_lines():
            if not line.startswith('data:'):
                continue
            obj = json.loads(line[5:])
            print(json.dumps([body, stream.status_code, obj]), file=log)
            assert obj['id'] == body['id']
            event = obj['result']
            kind, = event
            if kind == 'task':
                first = event[kind]['id']
                print('stream', kind, state(event[kind]))
            else:
                assert event[kind]['taskId'] == first
                if kind == 'artifactUpdate':
                    print('stream', kind, event[kind]['lastChunk'])
                else:
                    print('stream', kind, state(event[kind]))
    print('confirm', state(rpc('GetTask', {'id': first})))
```

执行 `python probe.py`：

```text
versions 2.3.0 1.0
direct R17: A, B or C False
ask INPUT_REQUIRED Choose A, B or C
error SendMessage 200 -32602
resume COMPLETED R17-B False
get COMPLETED 0 1
error SendMessage 200 -32004
error CancelTask 200 -32002
error GetTask 200 -32001
new True True
cancel CANCELED
C FAILED 0
D REJECTED 0
stream task SUBMITTED
stream statusUpdate WORKING
stream artifactUpdate True
stream statusUpdate COMPLETED
confirm COMPLETED
```

### 11.2 对照两侧日志

`direct` 末尾的 `False` 表示直接答复中没有 `taskId`，与付款状态无关。`ask` 创建了待补充任务。第一次补充故意给出不相符的上下文，得到参数错误；随后只给原任务号，商户恢复原上下文，返回 B 行的否定记录。这时 `resume` 末尾的 `False` 才是业务字段。`get` 又表明关闭历史返回后仍有一份产物。

另一次对照中，把 B 行消息改成只传 `contextId`，结果新任务已经 `COMPLETED`，旧任务仍是 `INPUT_REQUIRED`。再同时带正确的 `taskId` 和 `contextId` 补充 A 行，旧任务才完成。对这项任务分别请求 `historyLength` 为 0、1、3、6，实际得到 0、1、3、3 条历史。上限不是服务端必须凑齐的条数。

回到主探针，`new True True` 表示任务号变了，上下文没变。平台对这个新任务请求取消，得到 `CANCELED`，不会撤销原先已经完成的 B 行调查。C 行有工具调用但无核验结果；D 行根本没进入工具。A 行的流中先交付产物，后报告完成，最后再由独立的 `GetTask` 确认。

在一份干净运行中，排除 Uvicorn 的访问日志和工具错误说明，商户侧 `lookup` 的三行记录依次为：

```text
lookup B isError False
lookup C isError True
lookup A isError False
```

`probe.py` 的 14 个 RPC 请求对应 17 条 JSONL 记录：13 次普通调用各一条，另一次流式调用四条。卡片 GET 不写入这个文件。若按日志行数计费会把四个事件误当成四次独立委派；若按任务数推算账本查询次数，也会把等待、拒绝和取消错算进去。

### 11.3 为什么四个错误都是 HTTP 200

| 实际操作 | 本机 JSON-RPC 码 | 下一步要查什么 |
|---|---:|---|
| 原任务配了错误上下文 | `-32602` | 核对消息关联，不要擅自换会话 |
| 向已完成的任务再发消息 | `-32004` | 确定是新任务还是只需读取旧结果 |
| 取消已经完成的任务 | `-32002` | 回查终态，不能假定已撤销 |
| 查询不存在的任务 | `-32001` | 核对端点、主体、任务号与保留期 |

这里的 200 是该 SDK 的 JSON-RPC HTTP 实测响应，业务错误在信封的 `error` 内。不能把这组 HTTP 状态码推广到所有绑定。例如 A2A §5.4 对 `TaskNotFoundError` 的 HTTP+JSON 映射为 404。反过来，C 行的任务失败位于一个合法的 `result.task.status` 内，和这四个错误又不在同一层。

## 12. 重发、断流与进程重启

### 12.1 `recover.py`：把三个故障窗口分开

仍用同一个服务。这个探针对同一条待选行消息发两次请求，然后分别试验立即返回与读到首个事件就断流。两次重发复用消息内容及 `messageId`，RPC 请求号不同。最后把第一次获得的任务号保存在 `saved-task.txt`，用于跨进程对照。示例只对本机只读服务运行。

```python
import json
import sys
import time
from itertools import count
from pathlib import Path
from uuid import uuid4
import httpx

url = 'http://127.0.0.1:17821/rpc'
ids = count(1)
file = Path('saved-task.txt')

def body(method, params):
    return {'jsonrpc': '2.0', 'id': next(ids), 'method': method, 'params': params}

def query(method, params):
    req = body(method, params)
    obj = client.post(url, json=req).raise_for_status().json()
    assert obj['id'] == req['id']
    return obj

def text(s):
    return {'message': {'messageId': str(uuid4()), 'role': 'ROLE_USER',
                        'parts': [{'text': s}]}}

def poll(tid):
    for _ in range(50):
        t = query('GetTask', {'id': tid, 'historyLength': 0})['result']
        assert t['id'] == tid
        state = t['status']['state'].removeprefix('TASK_STATE_')
        if state not in ('SUBMITTED', 'WORKING'):
            print('snapshot', state, len(t.get('artifacts', [])))
            return
        time.sleep(0.1)
    print('still pending')

with httpx.Client(headers={'A2A-Version': '1.0'}, trust_env=False, timeout=15) as client:
    if sys.argv[1] == 'start':
        params = text('R17')
        a, b = [query('SendMessage', params)['result']['task'] for _ in range(2)]
        print('same message, same task?', a['id'] == b['id'])
        file.write_text(a['id'])
        poll(a['id'])
        params = text('B')
        params['configuration'] = {'returnImmediately': True}
        t = query('SendMessage', params)['result']['task']
        print('immediate', t['status']['state'])
        poll(t['id'])
        req = body('SendStreamingMessage', text('A'))
        with client.stream('POST', url, json=req) as stream:
            stream.raise_for_status()
            first = next(line for line in stream.iter_lines() if line.startswith('data:'))
            t = json.loads(first[5:])['result']['task']
        print('closed stream', t['status']['state'])
        poll(t['id'])
    elif sys.argv[1] == 'check':
        obj = query('GetTask', {'id': file.read_text()})
        print('old task', obj['error']['code'] if 'error' in obj else 'found')
    else:
        raise ValueError('use start or check')
```

在第二个终端依次运行 `python recover.py start`、`python recover.py check`，不要在中途重启。一次实测如下：

```text
same message, same task? False
snapshot INPUT_REQUIRED 0
immediate TASK_STATE_SUBMITTED
snapshot COMPLETED 1
closed stream TASK_STATE_SUBMITTED
snapshot COMPLETED 1
old task found
```

回到第一个终端，按 `Ctrl+C` 正常停服，再用原命令启动一个新进程。第二个终端只运行 `python recover.py check`，不重新运行 `start`。结果是：

```text
old task -32001
```

实验结束后关闭第一个终端的服务。`poll` 最多查 50 次，查询之间暂停 0.1 秒；这不是严格的五秒总期限，因为每次 HTTP 请求本身也耗时。实际首次观察到的进度、查询次数与调度有关。`still pending` 表示本地停止等待，不是远端失败。

### 12.2 三条不能互相替代的恢复路径

**只知道消息号。** 本机两次发送相同消息得到了两个任务。A2A §3.3.1 允许服务端用 `messageId` 检测重复，未强制 `SendMessage` 幂等。若请求已经发出但连首个响应都没拿到，客户端可能没有任务号可查。此时需要双方另约请求去重、操作号查询或人工核对，不能把一次自动重发描述成恰好执行一次。

**已经知道任务号。** 这次客户端关闭 A2A 流后，服务端仍完成了任务。可见连接中断不能充当业务取消的确认。先查快照；未结束且支持流式时可重新订阅；确实要停止工作时发送 `CancelTask`，再检查响应。取消可能赶在完成之前，也可能太迟。即使任务变为取消，已经提交的外部交易也需要独立查证。

这里容易套用错另一份规范。MCP `2026-07-28` 的取消规则要求 Streamable HTTP 服务端把客户端断开该请求的 SSE 响应流视为取消该请求；stdio 没有独立的请求流，取消时用引用原请求号的 `notifications/cancelled`。这是 MCP 请求的取消语义，不是 A2A 任务的状态机。实验只对 A2A 做了断流实测，MCP 这一跳使用的是 stdio。

**知道任务号，但服务已重启。** 本例 `InMemoryTaskStore` 的内容随进程消失，连原来等待输入的任务也查不到。这个对照只证明当前存储不跨进程；一般的 `-32001` 还可能意味着没有访问权或已超出保留期。若要恢复，需约定任务存储、执行进度、产物保留和业务回执各自的持久化。保存编号没有保存工作本身。相关的图进度与事务边界见 [[LangChain 与 LangGraph：链式调用、图编排与状态持久化]]。

## 13. 将演示改造成跨组织契约时要补什么

### 13.1 三种身份不能混成一份凭据

用户登录平台、平台调用商户、商户访问账本，是三段独立的授权关系。平台可以代表特定用户请求某件商品的付款状态，并不意味着商户可以复用平台令牌调用所有账本接口。A2A 生产环境的 HTTP 绑定要求加密通信，调用凭据按声明的方案通过对应传输传递。MCP 的 HTTP 授权规范要求服务端核验令牌的目标受众，不能接受或转送不属于它的令牌。本章本机 stdio 实验没有验证 OAuth、TLS 或真实租户隔离。

若请求本身缺少访问商户的身份凭据，应先处理入口认证。另一种情况是平台已经能调用商户，但商户在执行某项工作时发现还需用户对下游服务授权。A2A §7 对后一种情况规定使用任务和 `AUTH_REQUIRED`，说明需要的授权；默认通过带外渠道完成凭据交付，除非另有预先约定的机制。不能把这种情况退化成让用户在普通聊天里粘贴令牌。

### 13.2 跨跳观测与验收

可以把一项业务操作关联到平台请求号、商户服务与租户、上下文号、任务号、消息号、MCP 请求号和产物引用。每个标识都保留自己的命名空间。账本子进程重新启动后，即使再次出现同一个 MCP 请求号，也不是同一笔上层调查。日志按用途保留脱敏字段，避免把整个用户对话、令牌和不透明续办状态写入同一条记录。

一次跨系统验收至少要分别回答：双方能否选出兼容接口，用户能否继续原任务，服务端有没有在不该查账时调用工具，否定记录有没有被错误提升为失败，工具错误有没有被解释成否定，以及结果未知时有没有盲目重发。对会产生副作用的动作还要验证执行端的业务幂等、确认和对账逻辑，不能用本章只读测试替代。有关结果未知与重试边界，见 [[大语言模型的能力边界与可靠性保障]]。

## 14. 小结与练习

平台交出去的是调查目标，商户工具收到的是一条具体查询。A2A 让平台看见任务的生命周期，MCP 让商户按声明的契约使用工具。连接、请求、任务和交易分别有自己的结束条件。判断一次操作有没有成功，先说清楚正在判断哪一层。

1. 在 `wire.jsonl` 中找到同一条 B 行记录的两次出现。比较外层请求号、任务号、产物号与历史字段，说明什么发生了变化，什么没有变化。
2. 把 `probe.py` 的第二次补充改成只传 `contextId`。先写下对原待补充任务的预测，再分别回查两个任务，不要以新任务完成推断旧任务已经恢复。
3. 给查询工具增加「业务记录存在，但付款状态待同步」。为它定义独立的业务值，检查平台是否仍能区分否定、待同步与调用失败。
4. 设计一个跨进程保存任务的对照实验。分别在首个任务响应前、已交付产物后和任务完成后重启，列出每个时间点客户端掌握的编号，以及仍需服务端保存的内容。
