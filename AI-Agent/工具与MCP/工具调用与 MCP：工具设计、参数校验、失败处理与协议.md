---
uid: 2026-12-28-0001
title: 工具调用与 MCP：工具设计、参数校验、失败处理与协议
type: concept
domain: AI-Agent
stack: mcp
topic: 工具与MCP/工具协议
status: seed
created: 2026-12-28
updated: 2026-12-28
source:
  - 用户指派：自检清单阶段三 P0「Tool Calling、MCP：工具协议、参数校验、工具失败处理」（2026-12-28 选定专题，新建 AI-Agent/工具与MCP/ 目录）；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
  - 本机实测环境：Python 3.14.10 + modelcontextprotocol python-sdk v2.4.1（2026-12-21 发布，LATEST_PROTOCOL_VERSION 2026-07-28、DEFAULT_NEGOTIATED_VERSION 2025-03-26）、tiktoken 0.14.0、jsonschema 4.26.0；OpenJDK 25.0.4.1 + MCP Java SDK v2.2.1（2026-12-10 发布，Maven 3.9.11）；实验程序为 ~/.local/share/kb-lab/mcp/ 下的 weather_server.py（MCPServer：10 个工具、2 个资源、1 个提示）与 mcp_lab.py（裸 JSON-RPC stdio 客户端、SDK 客户端、Streamable HTTP 裸请求与 SDK 客户端、工具定义 token 成本、幂等重试），~/.local/share/kb-lab/mcpjava/ 下的 McpJavaClient.java。未对任何真实模型实测；本机 Python 与 Java 两个 SDK 互为对端
  - MCP 规范 2026-07-28（仓库 modelcontextprotocol/modelcontextprotocol，docs/specification/2026-07-28 下的 architecture、basic（Overview、versioning、transports/stdio、transports/streamable-http、authorization、patterns/mrtr、subscriptions、progress、cancellation）、server（discover、tools、resources、prompts、utilities）、client（elicitation）、changelog、deprecated，以及 schema/2026-07-28/schema.ts 的 ToolAnnotations）https://github.com/modelcontextprotocol/modelcontextprotocol/tree/main/docs/specification/2026-07-28
  - MCP 规范 2025-11-25 basic/lifecycle（initialize 握手的请求与响应形状）https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2025-11-25/basic/lifecycle.mdx
  - modelcontextprotocol python-sdk v2.4.1 README（MCPServer 与 Client 用法、支持当前与更早协议版本）与 docs_src/mrtr（InputRequiredResult 与 inputResponses 的低层写法、Resolve 与 ElicitResult 回调）https://github.com/modelcontextprotocol/python-sdk
  - modelcontextprotocol java-sdk v2.2.1 docs/client-modern.md（现代客户端 McpClient、StdioMcpClientTransport、formElicitation、discover、异常类型表、超时后不自动重试）与 README（模块划分）https://github.com/modelcontextprotocol/java-sdk
  - OpenAI 文档 Function calling（工具描述写法、实习生测试、少于 20 个函数、deadline 与最大调用次数、工具定义按输入计费）https://developers.openai.com/api/docs/guides/function-calling
  - OpenAI 文档 Remote MCP（Responses API 的 mcp 工具类型、server_url 与 tunnel_id、allowed_tools、require_approval、mcp_list_tools 与 mcp_call 输出项、支持 Streamable HTTP 与 HTTP/SSE、Chat Completions 不支持、数据驻留说明）https://developers.openai.com/api/docs/guides/tools-remote-mcp
  - JSON-RPC 2.0 规范（请求 id、错误对象、-32700 到 -32603 标准错误码、-32000 到 -32099 实现定义区间）https://www.jsonrpc.org/specification
related:
  - "[[工具调用与 MCP：工具设计、参数校验、失败处理与协议（面试题）]]"
  - "[[大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费]]"
tags:
  - domain/AI-Agent
  - stack/mcp
  - type/concept
  - status/seed
---

# 工具调用与 MCP：工具设计、参数校验、失败处理与协议

> 这篇笔记接着 LLM API 篇的函数调用往下讲：模型决定「要调工具」之后，工具怎么设计、参数在哪几层校验、失败怎么分类并决定回给模型还是给人看；再把视角从「一家厂商的函数调用」抬到「跨应用的工具协议」，讲清 MCP（Model Context Protocol）的架构、基础协议、2026-07-28 版的无状态设计与旧版 initialize 握手的差别、stdio 与 Streamable HTTP 两种传输、多轮往返请求（MRTR）如何让服务端向用户要输入、远程鉴权，以及 OpenAI 这类厂商如何在自家 API 里直接接 MCP 服务端。规范原文引自 modelcontextprotocol 仓库 2026-07-28 版；本机用官方 Python SDK v2.4.1 写了一个 MCP 服务端，分别用裸 JSON-RPC 客户端、Python SDK 客户端、Java SDK v2.2.1 客户端连接，把握手、列工具、调工具、各类错误、进度、取消、elicitation 的真实报文跑了一遍。模型行为（是否选对工具、描述写法对选择的影响）未对真实模型实测。

## 1. 边界：函数调用之后的三件事

LLM API 篇讲的是「模型返回 `tool_calls`，应用执行后回传」。真把工具放进生产系统，问题集中在三处。第一是设计：`description` 写什么、参数怎么定、一次给模型几个工具，直接决定选得对不对、每轮付多少输入 token。第二是校验与失败：`arguments` 是模型生成的字符串，可能不是 JSON、可能多字段、可能业务上不合法；工具自己也会超时、抛异常、返回空结果；哪一类该原样回给模型让它改、哪一类该给人看，要有规则。第三是协议：一个应用要接几十个工具，每个都手写一遍函数定义与执行循环不现实，于是出现了把「工具提供方」与「宿主」解耦的协议，MCP 是目前生态最广的一个。这篇笔记按这三件事展开，前半部分（第 2 到 5 节）对任何函数调用接口都成立，后半部分（第 6 到 14 节）讲 MCP。

版本坐标：MCP 规范最新正式版为 2026-07-28（之前依次有 2024-11-05、2025-03-26、2025-06-18、2025-11-25），这一版把协议改成了无状态、去掉了 `initialize` 握手，和网上大多数教程讲的 2025-06-18 版差别很大；Python SDK v2.4.1 与 Java SDK v2.2.1 都是「双世代」实现，同时支持新版与旧版。所有带「本机实测」的结论都是两个官方 SDK 互为对端跑出来的，报文原样摘自 stdout。

## 2. 工具设计：从模型的视角写定义

### 2.1 模型靠什么选工具

模型只看到三样东西：工具名、描述、参数的 JSON Schema。OpenAI 的函数调用指南给的写法原则：名字、描述、参数说明写清目的、每个参数的格式、输出代表什么；用系统提示说明何时用、何时不用；「Pass the intern test. Can an intern/human correctly use the function given nothing but what you gave the model?」——实习生拿着这份定义能不能正确调用，不能就把他追问的问题补进描述。还有几条具体的：不要让模型填你已经知道的参数（已有 `order_id` 就不要做成参数，在代码里传）；总是连续调用的函数合并成一个；用枚举和对象结构杜绝非法状态（`toggle_light(on: bool, off: bool)` 允许同时为真，是坏设计）；一轮开始时少于 20 个函数（软建议），多了用 tool search 延迟加载；给推理模型加示例反而可能降低效果。

### 2.2 MCP 的工具定义

MCP 规范里的 `Tool` 比 Chat Completions 的 `function` 多几个字段：`name`（1 到 128 个字符，只应用 `A-Z`、`a-z`、`0-9`、下划线、短横线、点，大小写敏感，同一服务端内唯一）、`title`（给人看的显示名）、`description`、`icons`、`inputSchema`（JSON Schema，默认 2020-12 方言，无参工具推荐 `{"type": "object", "additionalProperties": false}`）、`outputSchema`（可选，描述结构化输出）、`annotations`（四个布尔提示）。工具名唯一性只在单个服务端内有保证，宿主聚合多个服务端时可能撞名（两个服务端都有 `search`），规范建议加服务端前缀，并提醒 `serverInfo.name` 不保证唯一、不能拿来做区分。

四个注解来自 schema 的 `ToolAnnotations`：`readOnlyHint`（不修改环境，默认 false）、`destructiveHint`（可能做破坏性更新，仅在 `readOnlyHint` 为 false 时有意义，默认 true）、`idempotentHint`（同参数重复调用无额外效果，同样仅对非只读工具有意义，默认 false）、`openWorldHint`（与开放的外部实体交互，如网页搜索；默认 true）。规范给了一个重要警告：客户端「MUST consider tool annotations to be untrusted unless they come from trusted servers」，它们是服务端自报的，适合做提示与确认策略的输入，不适合当安全边界。

本机服务端给 `add` 标了 `readOnlyHint: true, idempotentHint: true, openWorldHint: false`，给 `transfer_money` 标了 `readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true`，`tools/list` 原样返回，Java 客户端打印出来的 `ToolAnnotations[readOnlyHint=false, destructiveHint=true, idempotentHint=false, openWorldHint=true]` 与定义一致。

### 2.3 工具定义的 token 成本

本机用 tiktoken 对 `tools/list` 返回的 JSON 计数：10 个工具合计 1,009 token（`get_weather` 184、`transfer_money` 128、`book_table` 111、`add` 110、`slow_count` 96、`create_basket` 75、`add_item` 67、`fail_tool` 66、`crash_tool` 63），只暴露两个常用工具时是 294 token。每个工具的定义里 `inputSchema` 与 `outputSchema` 占大头，描述其次。这与 OpenAI 的说法一致：「callable function definitions count against the model's context limit and are billed as input tokens」。工具不是免费的，一个有几十个工具的 MCP 服务端全部暴露给模型，光定义就可能上千 token 每轮重付。

## 3. 参数校验：三层各管一段

### 3.1 三层

| 层 | 谁做 | 校验什么 | 失败后果 |
|---|---|---|---|
| 协议层 | 服务端 SDK 或 API | `arguments` 能否解析、是否符合 `inputSchema`（类型、必填、枚举、`additionalProperties`） | 作为工具执行错误回给模型（见第 4 节） |
| 业务层 | 工具函数 | 日期在未来、城市存在、账户有权限、金额在额度内 | `ToolError` 或 `isError: true` 结果，带可修正的说明 |
| 输出层 | 客户端 | `structuredContent` 是否符合 `outputSchema` | 规范：「Clients SHOULD validate structured results against this schema」 |

MCP 用 JSON Schema 做全协议校验，默认方言 2020-12，实现至少要支持它并妥善拒绝不支持的方言；两条安全要求值得记住：实现「MUST NOT automatically dereference `$ref` values that resolve to a network URI」，可选的放行模式必须默认关闭并限制主机；组合关键字（`anyOf`、`oneOf`、`allOf`、`if` / `then` / `else`）与 `$defs` 可能很昂贵，实现应设深度、子 schema 数量或时间预算，防止恶意 schema 把校验器打挂。结构化输出那套 strict 规则（`additionalProperties: false`、全字段必填、可选用 `null`）是厂商 API 的要求，MCP 的 `inputSchema` 本身不受此限制，但写成那样能直接复用到支持 strict 的厂商。

### 3.2 本机实测：参数错误在哪一层被拦

对 `add`（`a: int, b: int`）传 `{"a": "x", "b": 1}`，Python SDK 在协议层就拦下了，但回的是工具执行错误而不是 JSON-RPC 错误：`result.isError = true`，`content` 是「Error executing tool add: 1 validation error for addArguments ... Input should be a valid integer」。输出层实测：`get_weather` 带 `outputSchema`（`temperature` number、`conditions` string、`humidity` integer，三者必填），响应同时给 `content` 文本块（同一份 JSON 的字符串）与 `structuredContent` 对象，客户端用 jsonschema 按 `outputSchema` 校验通过。规范要求服务端给了 `outputSchema` 就「MUST provide structured results that conform to this schema」，并建议为了兼容同时返回序列化后的 `TextContent`。

## 4. 失败处理：两类错误、四种去向

```mermaid
flowchart TD
    call[tools/call 请求] --> struct{请求本身合规吗}
    struct -->|缺 _meta、方法不存在、版本不支持| proto[协议错误<br/>JSON-RPC error：-32602 / -32601 / -32022]
    struct -->|合规| run{执行工具}
    run -->|参数不符合 inputSchema| exec1[工具执行错误 isError: true<br/>带校验说明]
    run -->|业务校验失败 ToolError| exec2[工具执行错误 isError: true<br/>带可修正的说明]
    run -->|未预期异常| exec3[工具执行错误 isError: true<br/>只给 Error executing tool 名字<br/>traceback 进 stderr]
    run -->|成功| ok[CallToolResult isError: false]
    exec1 --> model[回给模型自我修正]
    exec2 --> model
    exec3 --> model
    proto --> human[给用户或宿主处理<br/>规范：MAY 给模型，但不太可能恢复]
    classDef perr fill:#fee2e2,stroke:#b91c1c,color:#111
    classDef eerr fill:#fef3c7,stroke:#b45309,color:#111
    classDef good fill:#dcfce7,stroke:#15803d,color:#111
    classDef who fill:#dbeafe,stroke:#1d4ed8,color:#111
    class proto perr
    class exec1,exec2,exec3 eerr
    class ok good
    class model,human who
```

### 4.1 规范的两分法

MCP 规范把工具错误分成两类。**协议错误**是请求结构本身的问题，模型不太可能修：未知工具、不满足 `CallToolRequest` schema 的畸形请求、服务端内部错误；以标准 JSON-RPC 错误返回，规范示例是 `-32602` 加「Unknown tool: invalid_tool_name」。**工具执行错误**是模型能据此自我修正的反馈：API 失败、输入校验错误（日期格式、取值范围）、业务逻辑错误；放在结果里用 `isError: true` 报告，示例文本「Invalid departure date: must be in the future. Current date is 08/08/2025.」。客户端的义务：「SHOULD provide tool execution errors to language models to enable self-correction」，协议错误「MAY」给模型。

### 4.2 SDK 的实现选择

Python SDK 把更多情形归到了工具执行错误。`ToolError` 的文档写得很清楚：它是「A tool failure you saw coming」，调用返回 `is_error=True` 并把消息放进 `content` 给模型读，服务端以 INFO 记日志不带 traceback；任何其他异常（除协议错误 `MCPError`）视为崩溃，模型只看到「Error executing tool <name>」，服务端以 ERROR 记录完整 traceback；SDK 自己也对未知工具名和不符合输入 schema 的参数抛 `ToolError`。本机四种失败的结果：

| 失败 | 响应形态 | `content` 文本 |
|---|---|---|
| 参数不符合 `inputSchema` | `isError: true` | Error executing tool add: 1 validation error for addArguments ... |
| 工具抛 `ToolError` | `isError: true` | Error executing tool fail_tool: Invalid departure date: must be in the future. Current date is 2026-12-28. |
| 工具抛 `RuntimeError("boom: db password is hunter2")` | `isError: true` | Error executing tool crash_tool |
| 未知工具 | `isError: true` | Unknown tool: no_such_tool |

崩溃场景里 `hunter2` 没有出现在 stdout 的结果中，只出现在服务端 stderr 日志里，这是对的：异常细节可能含密钥，不能交给模型。未知工具这一条与规范示例（协议错误 `-32602`）不同，SDK 选择了让模型也能看到并自我修正；写客户端时不要假定未知工具一定是 JSON-RPC 错误，两种都要处理。

### 4.3 客户端的重试边界

Java SDK 文档把这件事说得最清楚：`McpTimeoutException` 与 `McpResponseLostException` 之后，「whether the server acted on the request is unknown. The client never retries such a request; retry it yourself only if the operation is safe to repeat」；而连接根本没建立的失败（`ConnectException`）请求没到服务端，可以放心重发。LLM API 篇给的办法是幂等键：用 `tool_call_id`（MCP 场景用请求 id 或工具参数里的业务键）记录已执行的结果。本机模拟：同一个 `tool_call_id` 第二次到达直接返回上次结果，真实执行 1 次；模型真正想再转一次会生成新的 id，照常执行。对非幂等工具（转账、发邮件），这一步是必须的。

### 4.4 有状态工具：显式句柄

MCP 没有协议级会话，服务端不能靠「同一个连接」把两次工具调用关联起来。规范的建议是用显式句柄：创建工具返回一个 id，后续工具把它当普通参数接收；句柄是名字不是能力，已认证的服务端每次调用都要校验调用者对句柄的授权；未认证场景下句柄必然是承载凭证的令牌，要用足够熵（如 UUIDv4）并限定生命周期；句柄应不透明、在创建工具的描述里写明保留期（「baskets expire after 24 hours of inactivity」），过期或未知时返回说明清楚的执行错误让模型重建。本机 `create_basket` 返回 `bsk_297861fc`，`add_item` 用它加进了 apple；换成 `bsk_deadbeef` 得到「Unknown or expired basket ... Create a new one first.」的 `isError` 结果。

## 5. 人在回路与安全清单

MCP 规范对工具的安全要求分成服务端「MUST」与客户端「SHOULD」。服务端：校验所有工具输入、实现访问控制、对工具调用限流、清洗工具输出。客户端：敏感操作前向用户确认；调用服务端前把工具输入展示给用户，避免恶意或意外的数据外泄；把工具结果交给模型前先校验（含 `$ref` 解析规则）；给工具调用设超时；记录工具用途以便审计。工具一节开头还有一条「For trust & safety and security, there SHOULD always be a human in the loop with the ability to deny tool invocations」。应用层还应做到：清楚展示哪些工具暴露给了模型、调用时有可见提示。结合第 2 节的注解，一个务实的策略是按注解决定确认级别：`readOnlyHint` 为真的直接放行，`destructiveHint` 为真或 `idempotentHint` 为假的必须确认，但注解只来自可信服务端时才算数。

OpenAI 的函数调用指南从循环控制角度补了两条：给整个任务设 deadline 与最大调用次数，「Count each call before you run it」，到达上限、模型拒绝或响应不完整时停止并「Tell the caller why you stopped」。

## 6. MCP 概览：宿主、客户端与服务端

```mermaid
flowchart LR
    subgraph host[宿主应用进程]
        h[Host<br/>创建与管理客户端、权限与生命周期<br/>安全策略、用户授权、聚合上下文]
        c1[Client 1]
        c2[Client 2]
        h --> c1
        h --> c2
    end
    subgraph local[本地]
        s1[Server 1<br/>文件与 Git]
        r1[("本地资源")]
        s1 --- r1
    end
    subgraph internet[互联网]
        s2[Server 2<br/>外部 API]
        r2[("远程资源")]
        s2 --- r2
    end
    c1 -- "1:1，stdio 或 HTTP" --> s1
    c2 -- "1:1，Streamable HTTP + OAuth" --> s2
    classDef hostc fill:#dbeafe,stroke:#1d4ed8,color:#111
    classDef cl fill:#e0e7ff,stroke:#4338ca,color:#111
    classDef srv fill:#dcfce7,stroke:#15803d,color:#111
    classDef res fill:#f3f4f6,stroke:#6b7280,color:#111
    class h hostc
    class c1,c2 cl
    class s1,s2 srv
    class r1,r2 res
```

MCP 是「client-host-server architecture where each host can run multiple client instances」。宿主是容器与协调者：创建并管理多个客户端实例、控制连接权限与生命周期、执行安全策略与用户同意、处理授权决定、协调模型集成、跨客户端聚合上下文。每个客户端由宿主创建、只与一个服务端通信、给每个请求附上协议版本与能力、双向路由消息、维护服务端之间的安全边界。服务端通过资源、工具、提示三类原语提供上下文，各自独立、职责聚焦，可以是本地进程也可以是远程服务。

四条设计原则解释了后面所有取舍：服务端应该极易构建（复杂的编排在宿主）；服务端应高度可组合；服务端不能读到整个对话、也不能「看见」其他服务端（只拿到必要的上下文，完整历史留在宿主）；能力可以渐进增加（核心协议最小，其余按需协商）。三类原语的控制方不同：工具是 **model-controlled**（模型根据上下文自动选择调用），资源是 **application-driven**（宿主决定如何并入上下文），提示是 **user-controlled**（用户显式选择，典型形态是斜杠命令）。

## 7. 基础协议：JSON-RPC、`_meta` 与无状态

### 7.1 消息

所有消息遵循 JSON-RPC 2.0，三类：请求（`jsonrpc`、`id`、`method`、可选 `params`，id 必须是字符串或整数且不能为 `null`、不能与未响应的请求重复）；响应分结果与错误；通知没有 `id`，接收方不得回应。2026-07-28 版给所有结果加了必填的 `resultType`：`"complete"` 是最终结果，`"input_required"` 表示还缺信息、结果里是一个 `InputRequiredResult`；客户端必须把旧版服务端省略该字段的结果当作 `complete`，把无法识别的 `resultType` 视为无效。

错误码沿用 JSON-RPC 标准码（`-32700`、`-32600` 到 `-32603`）表示通用协议失败，并把实现定义区间分开：`-32000` 到 `-32019` 是历史遗留、新代码不得再分配、除 `-32002` 外不得假定含义；`-32020` 到 `-32099` 保留给规范本身，当前定义 `-32020` `HeaderMismatch`、`-32021` `MissingRequiredClientCapability`、`-32022` `UnsupportedProtocolVersion`。资源不存在的旧码 `-32002` 改成了 `-32602`。

### 7.2 `_meta`：每个请求自带版本与能力

`_meta` 用来挂元数据，键名格式是「可选前缀 + 名字」，前缀用反向域名加点再加斜杠（`com.example/`），第二段是 `modelcontextprotocol` 或 `mcp` 的前缀保留给协议。保留键有 `progressToken`、`io.modelcontextprotocol/protocolVersion`、`clientInfo`、`clientCapabilities`、`logLevel`、`serverInfo`、`subscriptionId`，以及 OpenTelemetry 的 `traceparent`、`tracestate`、`baggage`。客户端请求必须在 `_meta` 里带 `protocolVersion` 与 `clientCapabilities`，建议带 `clientInfo`；缺了就是畸形请求，服务端「MUST reject it with JSON-RPC error code -32602」。服务端不得依赖客户端没声明的能力，需要时返回 `-32021` 并在 `data.requiredCapabilities` 列出缺的能力。`clientInfo` 与 `serverInfo` 是自报的、协议不校验，只用于显示、日志与调试，不应据此改变行为或做安全决策。

本机实测：省掉 `_meta` 的 `tools/list` 得到 `-32602`「params._meta must be an object carrying the required 'io.modelcontextprotocol/protocolVersion' and 'io.modelcontextprotocol/clientCapabilities' envelope keys」；把版本写成 `1999-01-01` 得到 `-32022`，`data` 是 `{"supported": ["2026-07-28"], "requested": "1999-01-01"}`。

### 7.3 无状态原则

规范原文：「MCP is a stateless protocol: all the information needed to process a request is contained in the request itself」。服务端不得从同一连接上的先前请求推断上下文，应准备处理属于多个任务、线程、会话的请求，不应要求客户端复用同一连接或进程；需要跨请求的状态（长任务、应用级句柄）必须用显式标识符由客户端每次带上。一条打开的 stdio 进程不是会话：客户端可以在同一传输上交错发送无关请求，服务端不得把连接或进程身份当成会话连续性的代理。

## 8. 两代协议：`server/discover` 与 `initialize`

| 项目 | Modern（2026-07-28 及以后） | Legacy（2025-11-25 及更早） |
|---|---|---|
| 协商方式 | 无握手；每个请求在 `_meta` 带版本与能力 | 第一条消息必须是 `initialize`，响应里带 `protocolVersion`、`capabilities`、`serverInfo`，随后客户端发 `notifications/initialized` |
| 能力发现 | `server/discover`（服务端必须实现，客户端可选调用）：`supportedVersions`、`capabilities`、`instructions`、`ttlMs`、`cacheScope` | 只在 `initialize` 响应里 |
| 版本不支持 | `-32022` 加支持列表，客户端选一个重试 | 服务端回自己支持的版本 |
| 服务端要客户端输入 | 结果里返回 `input_required`，客户端带着 `inputResponses` 重试（MRTR） | 服务端在连接上发反向 JSON-RPC 请求（`elicitation/create` 等） |
| 变更通知 | `subscriptions/listen` 一条长连接流 | `notifications/*/list_changed` 推送、`resources/subscribe` |
| HTTP | 单端点 POST，无会话头，无 GET 流，SSE 不可续传 | `Mcp-Session-Id` 会话、GET 事件流、`Last-Event-ID` 续传 |

`server/discover` 的响应本机实测：`supportedVersions` 为 `["2026-07-28"]`，`capabilities` 为 `{"prompts": {"listChanged": true}, "resources": {"listChanged": true, "subscribe": true}, "tools": {"listChanged": true}}`，`instructions` 是服务端写给自己的一段话，`ttlMs` 0、`cacheScope` private，`_meta` 里 `serverInfo` 为 `kb-lab-server`。客户端不一定要先调它：直接发任何请求、遇到 `-32022` 再按 `supported` 列表重试也可以；它的两个用途是一次性拿到服务端身份与能力，以及在 stdio 上做向后兼容探测。

兼容矩阵里最该记住的三格：现代客户端对现代或双世代服务端可用；旧客户端对现代服务端失败（`initialize` 被当未知方法拒掉，没有向前兼容机制）；现代客户端对旧服务端可能失败得很难看（对方可能拒绝、沉默、甚至按旧语义处理一个二义的方法），所以 stdio 上双世代客户端「SHOULD」先发 `server/discover`：拿到 `DiscoverResult` 或 `-32022` 就是现代服务端，别回退到 `initialize`；拿到其他错误或超时才算旧服务端，再回退。世代判定是服务端的属性，客户端应缓存到进程或源的生命周期结束。

本机实测补了一个 SDK 的细节：Python SDK 服务端按**该连接上的第一条消息**锁定世代。先用现代 `_meta` 说过话的进程再收到 `initialize`，得到 `-32022`「connection is serving the 2026-07-28 protocol; the initialize handshake is not accepted」；换一个新进程、第一条就是 `initialize`（请求 `2025-06-18`），响应是旧版形状 `protocolVersion: 2025-06-18`、`capabilities` 里 `listChanged` 全为 false、`serverInfo` 同名，之后不带 `_meta` 的 `tools/list` 与 `tools/call` 照常工作。

## 9. 传输：stdio 与 Streamable HTTP

### 9.1 stdio

客户端把服务端作为子进程启动：服务端从 `stdin` 读 JSON-RPC、向 `stdout` 写；每条消息一行、不得含换行；服务端可以向 `stderr` 写日志，客户端不应把 `stderr` 输出当成错误信号；服务端「MUST NOT」向 `stdout` 写任何非 MCP 消息，客户端对 `stdin` 同理。stdio 上服务端不向 `stdout` 写 JSON-RPC 请求，服务端到客户端的交互全部走 `InputRequiredResult`。取消靠发 `notifications/cancelled`（没有单请求的流可关）。关停顺序：客户端关闭子进程输入流、等待退出、超时再强杀（POSIX 从 SIGTERM 升级到 SIGKILL）；服务端应在 `stdin` 关闭或读到 EOF 时立即退出，这是唯一可移植的优雅关停信号。子进程意外退出，客户端应重启它；因为协议无状态，在途请求直接丢失、对新进程重试即可。

### 9.2 Streamable HTTP

服务端暴露**单个**支持 POST 的 MCP 端点（如 `https://example.com/mcp`），客户端每条请求或通知都是一次 POST：`Accept` 必须同时列 `application/json` 与 `text/event-stream`；通知被接受返回 `202 Accepted` 无正文；请求返回单个 JSON 对象或一个 SSE 流（流上先是指向该请求的通知，再是最终响应，最终响应「SHOULD」结束流）。长连接通知流来自 `subscriptions/listen` 请求的响应流。服务端发起 SSE 时应带 `X-Accel-Buffering: no` 防反向代理缓冲，长流应定期发以冒号开头的注释行做心跳。

请求元数据同时镜像到 HTTP 头，供负载均衡器、网关、观测工具不解正文就能路由：每个 POST 必须带 `MCP-Protocol-Version`（必须与正文 `_meta` 里的版本一致，否则 400 加 `-32020` `HeaderMismatch`）；所有请求必须带 `Mcp-Method`，`tools/call`、`resources/read`、`prompts/get` 还必须带 `Mcp-Name`（取 `params.name` 或 `params.uri`）。服务端必须校验头与正文一致，防止「负载均衡按头路由、服务端按正文执行」这类分裂；缺头、不一致、非法字符都是 400 加 `-32020`。方法不存在返回 404 加 `-32601`。安全三条：服务端必须校验 `Origin` 头防 DNS 重绑定攻击（无效返回 403）、本地运行只绑 127.0.0.1、应实现鉴权。2026-07-28 版删掉了 GET 流端点、`Mcp-Session-Id` 会话与 SSE 续传（`Last-Event-ID`），断掉的响应流丢失在途请求，客户端必须用新 id 重新发起；关闭 SSE 响应流本身就是取消信号。

本机实测（SDK 的 `streamable_http_app()` 挂在 uvicorn 上，裸 `http.client` 请求）：

| 请求 | 结果 |
|---|---|
| `tools/list`，头与正文齐全 | 200 `application/json`，正文是完整结果 |
| `Mcp-Method: tools/call` 但正文 `tools/list` | 400 `{"code": -32020, "message": "mcp-method header does not match the request body's method"}` |
| 不带 `MCP-Protocol-Version` 头 | 400 `-32600`「Bad Request: Missing session ID」（SDK 把缺版本头的请求当成 2025-06-18 以前的旧客户端，要求旧版会话） |
| 正文缺 `_meta` | 400 `-32602`，与 stdio 一致 |
| 带 `progressToken` 的 `tools/call slow_count` | 200 `text/event-stream`，先两条 `event: message` 的进度通知，再最终响应 |
| 普通 `tools/call add` | 200 `application/json` |

选型：本地工具（文件、Git、数据库客户端）用 stdio，由宿主拉起子进程、凭据从环境取；远程或多租户用 Streamable HTTP，加 OAuth。

## 10. 消息模式：请求响应、多轮往返与订阅

### 10.1 多轮往返请求（MRTR）

```mermaid
flowchart LR
    a[客户端：tools/call<br/>date=2026-12-25] --> b[服务端：缺用户决定<br/>resultType=input_required<br/>inputRequests 含 elicitation/create]
    b --> c[客户端：向用户提问<br/>拿到 accept / decline / cancel]
    c --> d[客户端：重试原请求<br/>inputResponses + requestState]
    d --> e[服务端：重建状态并完成<br/>resultType=complete]
    classDef req fill:#dbeafe,stroke:#1d4ed8,color:#111
    classDef srv fill:#dcfce7,stroke:#15803d,color:#111
    classDef usr fill:#fef3c7,stroke:#b45309,color:#111
    class a,d req
    class b,e srv
    class c usr
```

2026-07-28 版用 MRTR 取代了服务端发起请求的旧模式，「This is a breaking change」。流程：客户端发初始请求；服务端发现缺信息，返回 `resultType: "input_required"` 的结果，`inputRequests` 是一个以服务端分配的键为名的映射，值是 `elicitation/create`、`sampling/createMessage` 或 `roots/list` 请求对象，`requestState` 是只对服务端有意义的不透明字符串；客户端收集回答后**重试原请求**，在 `params` 里带 `inputResponses`（键与 `inputRequests` 一一对应）与 `requestState`；服务端据此完成并返回最终结果。只允许在 `prompts/get`、`resources/read`、`tools/call` 三个请求上返回。服务端规则：`inputRequests` 的键在请求内唯一；`requestState` 视为攻击者可控输入，若影响授权、资源访问或业务逻辑必须做完整性保护（HMAC 或 AEAD）并拒绝校验失败的状态，内部应带主体、短有效期、原请求标识以限重放，但「do not by themselves guarantee single-use」，必须一次性的要服务端自己保证；每个 `input_required` 至少含 `inputRequests` 或 `requestState` 之一；不得发客户端没声明支持的请求类型（客户端没声明 `elicitation` 就不能发 `elicitation/create`）；不能假设客户端一定会回答或重试。这样设计的好处是服务端不用在实例间共享状态、也不需要有状态负载均衡。

Elicitation 是 MRTR 里最常用的一种：表单模式带 `message` 与 `requestedSchema`，URL 模式只带 `url`，用于凭据、OAuth、支付这类不该经过 MCP 客户端的带外交互；客户端回答 `accept`（带 `content`）、`decline` 或 `cancel`。

Python SDK v2 的两种写法（本机都跑了）：**返回 `InputRequiredResult`**——工具函数读 `ctx.input_responses`，没有回答就返回 `InputRequiredResult(input_requests={"alternative": ASK})`，SDK 在重试时把 `inputResponses` 注入 `ctx.input_responses`；**声明式 `Resolve`**——工具参数标成 `Annotated[T, Resolve(fn)]`，解析器返回 `Elicit(message, schema)`，框架在跑函数体之前先收集待问的问题。而在函数体里命令式地 `await ctx.elicit()` 只适用于旧版连接（需要反向通道），在现代连接上本机得到 `-32600`「Cannot send 'elicitation/create': this transport context has no back-channel for server-initiated requests」；SDK 文档里用命令式的示例也标了 `mode="legacy"`。本机 MRTR 实测：第一次 `tools/call book_table` 返回 `input_required`，`inputRequests.alternative` 是 `elicitation/create`（form 模式、`requestedSchema` 含 `accept_alternative` 与 `date`），带 `accept` 重试得到「Booked a table for 2 on 2026-12-27.」，带 `decline` 重试得到「No booking made.」；客户端能力里没有 `elicitation` 时，工具自己检查 `ctx.client_capabilities` 后返回 `ToolError`（本机工具代码主动按规范做的检查，SDK 不会替你拦）。SDK 客户端则把两次往返封装进一次 `call_tool`：传 `elicitation_callback` 时自动应答，不传时不声明该能力。旧版连接上的命令式 `elicit` 本机也验证了：服务端向 `stdout` 写出 `{"method": "elicitation/create", "id": 1}` 的反向请求，客户端在 `stdin` 回一条同 id 的 JSON-RPC 结果后，原 `tools/call` 才完成。

### 10.2 订阅、进度与取消

`subscriptions/listen` 开一条长连接通知流，`params.notifications` 指定要的事件类型（`toolsListChanged`、`promptsListChanged`、`resourcesListChanged`、`resourceSubscriptions`），服务端不得发未请求的类型，每条通知的 `_meta` 带 `subscriptionId` 供关联；它取代了旧的 `resources/subscribe` 与 HTTP GET 流。进度是请求内的通知：客户端在 `_meta` 放 `progressToken`（字符串或整数，所有在途请求中唯一），服务端发 `notifications/progress`（`progressToken`、`progress`、可选 `total`、`message`）；本机 `slow_count n=3` 在最终响应前收到 3 条进度通知。取消：stdio 上发 `notifications/cancelled`（`requestId` 加可选 `reason`），服务端应尽快停止且不得再发该请求的消息；Streamable HTTP 上关闭 SSE 响应流即取消。本机对 `n=20` 的慢任务发取消后 1 秒内 0 条新消息。

## 11. 远程鉴权：OAuth 2.1 资源服务器模型

MCP 的授权框架只针对 HTTP 传输（stdio「SHOULD NOT」遵循它，而是从环境取凭据），基于 OAuth 2.1 草案与一组 RFC。角色：受保护的 MCP 服务端是 OAuth 2.1 资源服务器，MCP 客户端是 OAuth 客户端，授权服务器负责与用户交互并签发令牌，可以和服务端同址也可以独立。流程：客户端不带令牌请求 → 服务端 401 加 `WWW-Authenticate`，其中 `resource_metadata` 指向 OAuth 2.0 Protected Resource Metadata（RFC 9728，服务端必须实现、客户端必须用它发现授权服务器），`scope` 提示当前操作所需范围（客户端应以其为准，并连同已授予范围一起请求）→ 客户端按优先序尝试 RFC 8414 与 OpenID Connect Discovery 两种元数据 → 取得客户端 id 的三种方式：Client ID Metadata Documents（推荐，以 HTTPS URL 为 client_id）、预注册、动态客户端注册（RFC 7591，2026-07-28 版已列为弃用）→ 带 PKCE、`resource` 参数（RFC 8707）与范围打开浏览器 → 回调带授权码与 `iss`（RFC 9207，客户端必须核对已记录的颁发者）→ 换令牌 → 之后每个请求 `Authorization: Bearer <token>`。令牌规则：每个 HTTP 请求都必须带；不得放 URI 查询串；服务端必须按 RFC 8707 校验令牌的 audience 是自己；无效或过期返回 401；客户端不得把别的授权服务器签发的令牌发给这个服务端，服务端也不得接受或转递其他令牌；凭据按颁发者标识保存，换授权服务器必须重新注册。

## 12. 服务端原语细节

### 12.1 工具

`tools/list` 支持分页（`cursor`、`nextCursor`）与缓存（`ttlMs`、`cacheScope`），工具集可以随时间变但「MUST NOT vary per-connection」，可按请求携带的授权返回子集；服务端应以确定性顺序返回，便于客户端缓存并提高提示缓存命中率。`tools/call` 的 `params.name` 与 `params.arguments`；结果 `CallToolResult` 含 `content`（文本、图片、音频、资源链接、内嵌资源，均支持 audience / priority / lastModified 注解）、`structuredContent`（任意 JSON 值，须符合 `outputSchema`）、`isError`。参数可标 `x-mcp-header`，在 Streamable HTTP 下镜像为 `Mcp-Param-{name}` 头供中间件路由，只允许 integer、string、boolean（不允许 number）、值要符合 HTTP 字段名语法，敏感参数不应标注。

### 12.2 资源与提示

资源由 URI 标识，`resources/list` 列静态资源、`resources/templates/list` 列带参数的模板（本机 `greeting://{name}`）、`resources/read` 读内容，客户端可订阅变更；工具可以返回 `resource_link` 或内嵌资源。提示是用户控制的模板，`prompts/list` 声明参数（本机 `code_review` 的 `language` 与 `code` 均必填），`prompts/get` 返回消息列表。

### 12.3 工具类与弃用清单

分页是不透明 cursor，页大小由服务端决定，客户端不得假设固定页。缓存：`server/discover`、各 `list` 与 `resources/read` 的 `complete` 结果必须带 `ttlMs`（新鲜度提示）与 `cacheScope`（`public` 或 `private`），`input_required` 结果不可缓存，缓存键是方法加影响结果的参数，MRTR 重试的结果不得缓存。2026-07-28 版的弃用登记：Roots、Sampling、Logging（最早 2027-07-28 后的版本移除，迁移路径分别是用工具参数或资源 URI 传目录、直接调用模型 API、日志走 stderr 或 OpenTelemetry）、OAuth 动态客户端注册、HTTP+SSE 传输（2025-03-26 起弃用）、`includeContext` 的 `thisServer` / `allServers`。`ping`、`logging/setLevel` 与 `notifications/roots/list_changed` 已直接移除，日志级别改为每请求在 `_meta` 里给 `logLevel`。

## 13. 用 SDK 实现客户端与服务端

### 13.1 Python SDK v2.4.1

服务端用 `MCPServer`，工具是带类型注解的函数，SDK 生成 `inputSchema` 并校验参数，返回 pydantic 模型时自动生成 `outputSchema` 与 `structuredContent`：

```python
from pydantic import BaseModel, Field
from mcp.server import MCPServer
from mcp.server.mcpserver import Context
from mcp.server.mcpserver.exceptions import ToolError
from mcp.types import ElicitRequest, ElicitRequestFormParams, ElicitResult, InputRequiredResult, ToolAnnotations

mcp = MCPServer("kb-lab-server", instructions="...")

class Weather(BaseModel):
    temperature: float = Field(description="Temperature in the requested unit")
    conditions: str
    humidity: int

@mcp.tool(annotations=ToolAnnotations(readOnlyHint=True, openWorldHint=True))
async def get_weather(location: str, unit: Literal["c", "f"] = "c") -> Weather:
    """Get the current weather for a city."""
    ...

@mcp.tool()
def fail_tool() -> str:
    """Always fails in an anticipated way."""
    raise ToolError("Invalid departure date: must be in the future.")

@mcp.tool()
async def book_table(date: str, party_size: int, ctx: Context) -> str | InputRequiredResult:
    answer = (ctx.input_responses or {}).get("alternative")
    if isinstance(answer, ElicitResult) and answer.action in ("decline", "cancel"):
        return "No booking made."
    if not isinstance(answer, ElicitResult) or answer.content is None:
        return InputRequiredResult(input_requests={"alternative": ASK_ALTERNATIVE})
    return f"Booked a table for {party_size} on {answer.content['date']}."

@mcp.resource("greeting://{name}")
def greeting(name: str) -> str: ...

@mcp.prompt()
def code_review(language: str, code: str) -> str: ...
```

客户端一行连接：`Client(StdioServerParameters(command=..., args=[...]))` 或 `Client("http://127.0.0.1:8000/mcp")`，`async with` 进入后 `list_tools()`、`call_tool()`、`read_resource()`、`get_prompt()` 风格的高层方法；`call_tool` 接 `progress_callback`（必须是 async 函数）、`elicitation_callback`（签名 `(ClientRequestContext, ElicitRequestParams) -> ElicitResult`）、`input_required_max_rounds`（默认 10）；默认 `raise_exceptions=False`，工具失败以 `is_error=True` 的结果返回而不是异常。`Client` 构造器还有 `mode`（`auto` 或 `legacy`）、`cache`、`validate_tool_results`（默认 True，按 `outputSchema` 校验 `structuredContent`）。本机实测：连接后 `protocol_version` 为 `2026-07-28`，`call_tool("add", {"a": 2, "b": 3})` 的 `structured_content` 是 `{'result': 5}`（标量返回值被包了一层 `result`）。

### 13.2 Java SDK v2.2.1

Java SDK 分模块：`mcp-core`（stdio、JDK HttpClient、Servlet 与 JSON 绑定接口）、`mcp-json-jackson2` / `mcp-json-jackson3`、`mcp`（core + Jackson 3 的便利包）、`mcp-test`；Spring 集成（WebClient、WebFlux、WebMVC）已归入 Spring AI 2.x。现代客户端 API 是「两步式」：`client.tool("x")` 得到请求规格，`.arguments(...).call()` 才发送。本机 McpJavaClient 用 Maven 拉了 `io.modelcontextprotocol.sdk:mcp:2.2.1`，Java 25 编译，stdio 连接同一个 Python 服务端：

```java
ServerParameters params = ServerParameters.builder(python).args(serverScript).build();
try (StdioMcpClientTransport transport = StdioMcpClientTransport.builder(params).start()) {
    McpSyncClient client = McpClient.sync(transport)
            .clientInfo(Implementation.builder("java-lab-client", "0.1").build())
            .formElicitation(req -> ElicitResult.accept(Map.of("accept_alternative", true, "date", "2026-12-27")))
            .build();
    DiscoverResult d = client.discover();               // supportedVersions=[2026-07-28]
    for (Tool t : client.listTools().list().tools()) ...
    CallToolResult w = client.tool("get_weather").arguments(Map.of("location", "Hangzhou")).call();
    CallToolResult f = client.tool("fail_tool").call(); // isError() == true，不是异常
    CallToolResult b = client.tool("book_table").arguments(Map.of("date", "2026-12-25", "party_size", 2)).call();
    client.resource("kb://config").read();
    client.prompt("code_review").arguments(Map.of("language", "java", "code", "int x=1;")).get();
}
```

运行结果与 Python 客户端一致：`structuredContent={temperature=22.5, conditions=Partly cloudy, humidity=65}`，`fail_tool` 的 `isError` 为 true 且 `content` 带说明，`book_table` 由 SDK 自动驱动两轮 MRTR 后返回「Booked a table for 2 on 2026-12-27.」。Java SDK 的异常分类值得单独记：`McpException` 是服务端回了 JSON-RPC 错误（`McpMissingClientCapabilityException` 对应 `-32021`）；`McpTimeoutException`、`McpResponseLostException`（交换在请求可能已到达后断开）、`McpHttpStatusException`（HTTP 错误状态且无 JSON-RPC 错误）、`McpInputHandlerMissingException`、`McpInputRoundsExceededException`、`McpInvalidResultException`、`McpSubscriptionLostException` 都是客户端侧失败；连接建立失败不是 `McpClientException`，请求没发出、可以重发。

## 14. 厂商如何接 MCP：以 OpenAI Responses 为例

除了把 MCP 服务端的工具转成普通函数定义交给模型，OpenAI 的 Responses API 直接内置了 `mcp` 工具类型：`server_url` 指向远程 MCP 服务端，或 `tunnel_id` 通过 Secure MCP Tunnel 接入内网或本机的私有服务端；按服务端需要可能还要 `authorization` 里的 OAuth 访问令牌。流程是 API 先向服务端拉工具列表，响应输出里出现 `mcp_list_tools` 项；模型决定调用时 API 代为请求服务端，输出里出现 `mcp_call` 项，含模型给的参数与服务端的输出；失败的调用把「MCP protocol errors, MCP tool execution errors, or general connectivity errors」放进该项的 `error` 字段。两个控制参数：`allowed_tools` 只导入子集（服务端有几十个工具时降低成本与延迟），`require_approval` 控制审批，默认「OpenAI will request your approval before any data is shared with a connector or remote MCP server」，宿主以 `mcp_approval_response` 项回应。传输支持 Streamable HTTP 或 HTTP/SSE（后者在 2026-07-28 规范里已弃用，但 OpenAI 仍接受）；计费只算导入工具定义与发起调用消耗的 token；Chat Completions 不支持该工具。数据方面：MCP 工具与零数据保留和数据驻留兼容，但发给 MCP 服务端的数据受该服务端自己的保留与驻留策略约束，OpenAI 建议记录所有发往 MCP 服务端的数据。这就是 MCP 架构里「宿主协调模型集成、客户端 1:1 连接服务端」的一个具体实现，宿主是 OpenAI 的 API 而不是你的进程，审批与日志相应地搬到了 API 的输出项里。

## 15. 常见误解

1. **「`description` 随便写一句就行」**。模型选工具只看名字、描述与 schema；实习生拿不到答案的问题都该补进描述，连续调用的函数要合并，已知参数不要让模型填。
2. **「工具注解可以当安全边界」**。`readOnlyHint` 等四个注解是服务端自报的，规范要求客户端「consider tool annotations to be untrusted unless they come from trusted servers」。
3. **「参数错误是协议错误」**。MCP 规范把输入校验失败归为工具执行错误（`isError: true`），本机 Python SDK 连未知工具都这样处理；只有请求结构本身的问题才是 JSON-RPC 错误。
4. **「崩溃细节应该回给模型」**。SDK 只给模型「Error executing tool <name>」，traceback 进服务端日志，因为异常可能带密钥。
5. **「超时就重试」**。超时或响应丢失后服务端是否已执行未知，SDK 不自动重试；非幂等工具要用幂等键，本机实测同一个 `tool_call_id` 的重试只执行一次。
6. **「MCP 服务端能靠连接记住会话」**。2026-07-28 版是无状态协议，跨调用状态必须用显式句柄由客户端每次带上。
7. **「MCP 有 `initialize` 握手」**。那是 2025-11-25 及更早的版本；2026-07-28 版每个请求自带版本与能力，`server/discover` 取代握手，现代服务端对 `initialize` 回 `-32022`。
8. **「服务端可以直接向客户端发请求」**。新版里服务端到客户端的交互全部走 `InputRequiredResult`，客户端带着 `inputResponses` 重试；Python SDK 里命令式 `ctx.elicit()` 在现代连接上直接报错。
9. **「向客户端要输入不需要客户端同意」**。服务端不得发客户端没声明的能力请求（`-32021`），本机工具因此先检查 `ctx.client_capabilities`。
10. **「`requestState` 是服务端私有的，不用校验」**。它经过客户端往返，规范要求视为攻击者可控、做完整性保护并限重放。
11. **「Streamable HTTP 的头只是给代理看的，可以不一致」**。头与正文不一致是 400 加 `-32020`，目的是防止路由与执行依据分裂。
12. **「MCP 是 stateless 的，所以 `Mcp-Session-Id` 还在」**。2026-07-28 版删掉了会话头、GET 流与 SSE 续传；缺版本头的请求会被 SDK 当成旧客户端去要会话。
13. **「Sampling 和 Roots 是 MCP 的核心能力」**。两者与 Logging 在 2026-07-28 版被弃用，迁移路径是直接调模型 API、用工具参数或资源 URI 传目录。
14. **「令牌可以放查询串」**。规范明确 access token 不得放 URI 查询串，且服务端必须校验 audience。
15. **「接 MCP 一定要自己写客户端循环」**。OpenAI Responses 内置了 `mcp` 工具类型，宿主是 API 本身，审批靠 `mcp_approval_response`；但 Chat Completions 不支持。

## 16. 小结与练习

这篇笔记的主线是「工具从定义到失败再到协议」。设计侧：模型只看名字、描述与 schema，注解是自报的提示，工具定义每轮都占输入 token（本机 10 个工具 1,009 token）。校验侧：协议层拦 schema、业务层拦语义、客户端拦 `structuredContent`，三层各管一段。失败侧：协议错误给人、工具执行错误给模型，SDK 把未知工具与参数错误也归到后者，崩溃细节只进日志，超时后靠幂等键决定能否重试，有状态工具用显式句柄。协议侧：MCP 是宿主、客户端、服务端的三层架构，2026-07-28 版无状态、每请求带 `_meta`、`server/discover` 取代握手、MRTR 取代反向请求、`subscriptions/listen` 取代订阅；stdio 面向本地、Streamable HTTP 面向远程并镜像头部供中间件校验；远程鉴权是 OAuth 2.1 资源服务器模型；Python 与 Java 官方 SDK 都能一次跑通列工具、调工具、错误与 MRTR。

练习：

1. 用 `MCPServer` 写一个带 `outputSchema` 的工具，分别返回符合与不符合 schema 的 `structuredContent`，看 SDK 客户端 `validate_tool_results=True` 时的行为。
2. 对一个工具传错类型、传多余字段、传缺字段三种参数，记录服务端返回的 `isError` 文本，判断哪些模型能据此修正。
3. 写一个会抛 `RuntimeError("secret")` 的工具，确认 `secret` 不出现在 stdout 的结果里，只出现在 stderr。
4. 用裸 JSON-RPC 客户端对同一个服务端先发 `server/discover` 再发 `initialize`，再换一个新进程反过来，记录两次的响应并解释世代锁定。
5. 把工具改成命令式 `await ctx.elicit()`，用 `Client(..., mode="legacy")` 连接，观察 stdout 上的反向请求与 `stdin` 上的应答。
6. 给工具加 `ctx.report_progress`，在 `tools/call` 的 `_meta` 里放 `progressToken`，统计最终响应前的 `notifications/progress` 数量，再发 `notifications/cancelled` 验证服务端停止。
7. 用 uvicorn 挂 `streamable_http_app()`，用 curl 分别发头体一致、头体不一致、缺版本头的请求，记录状态码与错误码。
8. 用 Java SDK 的 `McpClient.sync(...)` 连同一个服务端，比较 Python 与 Java 客户端对 `isError` 与 MRTR 的处理是否一致。
9. 对一个转账工具实现按 `tool_call_id` 的幂等执行器，模拟「已执行但响应超时」后的重试，统计真实执行次数。
