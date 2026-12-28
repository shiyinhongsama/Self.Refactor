---
uid: 2026-12-28-0002
title: 工具调用与 MCP：工具设计、参数校验、失败处理与协议（面试题）
type: interview
domain: 面试
stack: mcp
topic: 工具与MCP/工具协议
status: seed
created: 2026-12-28
updated: 2026-12-28
source:
  - "用户指派：根据学习笔记《工具调用与 MCP：工具设计、参数校验、失败处理与协议》生成配套面试题（AGENTS.md §2.3 通道一、§3.5）；实战复盘与答不上来的点由用户后续补充"
  - "https://github.com/modelcontextprotocol/modelcontextprotocol/tree/main/docs/specification/2026-07-28"
  - "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2025-11-25/basic/lifecycle.mdx"
  - "https://github.com/modelcontextprotocol/python-sdk"
  - "https://github.com/modelcontextprotocol/java-sdk"
  - "https://developers.openai.com/api/docs/guides/function-calling"
  - "https://developers.openai.com/api/docs/guides/tools-remote-mcp"
  - "https://www.jsonrpc.org/specification"
  - "本机实测：python-sdk v2.4.1 服务端 + 裸 JSON-RPC / Python SDK / Java SDK v2.2.1 三种客户端，stdio 与 Streamable HTTP；关键结果见配套学习笔记第 2、3、4、7、8、9、10、13 节；未对真实模型实测"
related:
  - "[[工具调用与 MCP：工具设计、参数校验、失败处理与协议]]"
  - "[[大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费（面试题）]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[工具调用与 MCP：工具设计、参数校验、失败处理与协议]]"
tags:
  - domain/面试
  - stack/mcp
  - type/interview
  - status/seed
---

# 工具调用与 MCP：工具设计、参数校验、失败处理与协议（面试题）

> 80 题按 10 章组织，对应学习笔记的章节顺序。答案里的规则引自 MCP 规范 2026-07-28 版与两家官方 SDK 的文档，数字与报文本机用 Python SDK v2.4.1 服务端对三种客户端实测；模型行为类结论未对真实模型实测。

## 1 工具设计

### Q1 模型是靠什么决定调用哪个工具的？

**标准答案**：只看三样：工具名、描述、参数的 JSON Schema。OpenAI 的函数调用指南要求名字、描述、参数说明写清目的、格式与输出含义，用系统提示说明何时用、何时不用，并提出「实习生测试」：一个实习生只凭这份定义能否正确调用，不能就把他追问的问题补进描述。

**追问**：还有哪些写法原则？——不要让模型填你已经知道的参数；总是连续调用的函数合并成一个；用枚举和对象结构杜绝非法状态（`toggle_light(on: bool, off: bool)` 是坏设计）；一轮开始时少于 20 个函数；给推理模型加示例可能反而降低效果。

### Q2 工具定义要花 token 吗，大概多少？

**标准答案**：要。OpenAI 原话是工具定义注入系统提示词、「count against the model's context limit and are billed as input tokens」。本机对 MCP `tools/list` 返回的 JSON 用 tiktoken 计数：10 个工具合计 1,009 token，只暴露两个常用工具时 294 token，`inputSchema` 与 `outputSchema` 占大头。

**追问**：怎么降？——描述写短、只暴露必要工具、用 tool search 或 MCP 的延迟加载按需加工具。

### Q3 MCP 的 `Tool` 有哪些字段？

**标准答案**：`name`、`title`（显示名）、`description`、`icons`、`inputSchema`（JSON Schema，默认 2020-12 方言）、`outputSchema`（可选）、`annotations`（可选的四个布尔提示）。无参工具的 `inputSchema` 推荐写成 `{"type": "object", "additionalProperties": false}`。

**追问**：工具名的规则？——1 到 128 个字符，只应用 `A-Z`、`a-z`、`0-9`、下划线、短横线、点，大小写敏感，同一服务端内唯一；跨服务端聚合时可能撞名，建议加服务端前缀。

### Q4 工具注解有哪四个，能信吗？

**标准答案**：`readOnlyHint`（不修改环境，默认 false）、`destructiveHint`（可能破坏性更新，默认 true，仅对非只读有意义）、`idempotentHint`（同参数重复调用无额外效果，默认 false）、`openWorldHint`（与开放外部实体交互，默认 true）。规范要求客户端「consider tool annotations to be untrusted unless they come from trusted servers」，它们是服务端自报的。

**追问**：那注解有什么用？——作为确认策略的输入：只读直接放行、破坏性或非幂等的必须确认，前提是服务端可信。

### Q5 工具的三类原语在 MCP 里各由谁控制？

**标准答案**：工具是 model-controlled（模型根据上下文自动选择调用）；资源是 application-driven（宿主决定如何并入上下文）；提示是 user-controlled（用户显式选择，典型形态是斜杠命令）。

**追问**：为什么要把控制方分开？——风险等级不同：模型能自动调用的必须是宿主敢放行的，资源由应用并入，提示由用户触发，各自的确认策略不一样。

### Q6 `outputSchema` 和 `structuredContent` 是什么关系？

**标准答案**：`outputSchema` 描述工具输出的 JSON Schema；服务端给了它就「MUST provide structured results that conform to this schema」，把结构化结果放在 `structuredContent`（任意 JSON 值）；客户端「SHOULD validate structured results against this schema」；为了兼容，服务端应同时把序列化后的 JSON 放进一个 `TextContent` 块。

**追问**：`structuredContent` 和 LLM 的「结构化输出」是一回事吗？——不是，规范特别注明它是服务端产生的结果数据，与模型侧 schema 约束生成无关。

### Q7 工具参数怎么镜像成 HTTP 头，给谁用？

**标准答案**：在参数的 JSON Schema 里标 `x-mcp-header`，Streamable HTTP 传输下客户端把它镜像为 `Mcp-Param-{name}` 请求头，让负载均衡器、代理、WAF 不解正文就能路由与处理。约束：只允许 integer、string、boolean（不允许 number）、值要符合 HTTP 字段名语法、同一 `inputSchema` 内大小写不敏感地唯一；客户端遇到不合规的工具定义应从 `tools/list` 结果里剔除该工具。

**追问**：哪些参数不该标？——密码、API key、令牌、PII 等敏感参数，因为头值对网络中间件可见。

### Q8 `tools/list` 为什么要确定性排序？

**标准答案**：规范要求服务端以确定性顺序返回工具，「enables clients to reliably cache the tool list and improves LLM prompt cache hit rates when tools are included in model context」——顺序一变，放进提示词里的工具定义前缀就变，缓存命中就丢。

**追问**：工具集能按连接变化吗？——不能，「MUST NOT vary per-connection or as a side effect of other requests」，但可以随时间变，也可以按请求携带的授权返回子集。

### Q9 工具很多时怎么办？

**标准答案**：OpenAI 的软建议是一轮开始时少于 20 个函数，多了用 tool search 延迟加载（gpt-5.4 及以后支持）；DeepSeek 在 Anthropic 格式用 `defer_loading`、Responses 格式用 `tool_search_output`，Chat Completion 格式没有延迟加载；OpenAI 的 Responses `mcp` 工具用 `allowed_tools` 只导入子集。

**追问**：延迟加载对缓存有什么好处？——加载记录追加在历史末尾而不是改写开头，已缓存前缀保持有效。

### Q10 工具定义写得好不好，没有模型能验证吗？

**标准答案**：能验证一部分：token 成本（分词器计数）、schema 是否合规（lint 或 jsonschema）、注解是否正确、命名是否唯一；验证不了的（模型是否选对）要用真实调用做评测，官方建议「Test tool selection and arguments」，包含不该调用工具的请求。

**追问**：怎么组织评测？——准备一组提示与期望工具（含零调用样本），跑真实模型统计选择与参数正确率，改描述后回归。

## 2 参数校验

### Q11 参数校验分几层，各管什么？

**标准答案**：三层。协议层（服务端 SDK 或 API）：`arguments` 能否解析、是否符合 `inputSchema`；业务层（工具函数）：日期在未来、城市存在、有权限、金额在额度内；输出层（客户端）：`structuredContent` 是否符合 `outputSchema`。前两层失败作为工具执行错误回给模型，第三层是客户端保护自己。

**追问**：为什么业务规则不能只靠 schema？——schema 只能表达结构与取值范围，表达不了「这个城市存在」「这个账户有权限」。

### Q12 MCP 用哪个 JSON Schema 方言，有什么安全要求？

**标准答案**：默认 2020-12，可用 `$schema` 指定其他方言，实现至少要支持 2020-12 并妥善拒绝不支持的方言。安全要求：实现「MUST NOT automatically dereference `$ref` values that resolve to a network URI」，可选放行模式必须默认关闭并限制主机；组合关键字（`anyOf`、`allOf` 等）与 `$defs` 可能很昂贵，要设深度、子 schema 数量或时间预算防 DoS。

**追问**：schema 里 `$ref` 解析失败怎么办？——「SHOULD be rejected rather than silently treated as permissive」。

### Q13 参数不符合 `inputSchema` 时，MCP 服务端回什么？

**标准答案**：规范把输入校验错误归为工具执行错误：结果里 `isError: true`，`content` 带可修正的说明。本机对 `add(a: int, b: int)` 传 `a: "x"`，Python SDK 在协议层拦下，返回 `isError: true` 与「1 validation error for addArguments ... Input should be a valid integer」，不是 JSON-RPC 错误。

**追问**：规范里的协议错误指什么？——未知工具、不满足 `CallToolRequest` schema 的畸形请求、服务端内部错误，以标准 JSON-RPC 错误返回。

### Q14 未知工具会返回什么？

**标准答案**：规范的示例是 JSON-RPC 错误 `-32602`「Unknown tool: invalid_tool_name」；但本机 Python SDK 返回的是 `isError: true` 的结果「Unknown tool: no_such_tool」，SDK 文档说明它对未知工具名也抛 `ToolError`。写客户端要两种都处理。

**追问**：SDK 为什么这么选？——让模型也能看到并自我修正（规范：「Clients SHOULD provide tool execution errors to language models」）。

### Q15 客户端怎么校验工具输出？

**标准答案**：拿到 `structuredContent` 后按 `tools/list` 里该工具的 `outputSchema` 用 JSON Schema 校验；本机 `get_weather` 的输出（`temperature` number、`conditions` string、`humidity` integer 三者必填）用 jsonschema 校验通过；Python SDK 客户端的 `validate_tool_results` 默认 True 做的就是这件事。

**追问**：没有 `outputSchema` 的工具呢？——只能把 `content` 当文本处理，或在调用方自己解析。

### Q16 strict 模式的 schema 规则和 MCP 的 `inputSchema` 是一回事吗？

**标准答案**：不是。strict 是厂商 API 的约束（`additionalProperties: false`、全字段必填、可选用 `null`），MCP 的 `inputSchema` 是普通 JSON Schema 2020-12；但把 `inputSchema` 写成 strict 形状，同一份定义可以直接复用到支持 strict 的厂商。

**追问**：各家 strict 子集一样吗？——不一样，OpenAI 支持 `minLength` / `pattern` / `format`，DeepSeek 明确不支持 `minLength` / `maxLength` / `minItems` / `maxItems`。

### Q17 Python SDK 怎么从函数生成 schema 并校验？

**标准答案**：`@mcp.tool()` 装饰带类型注解的函数，SDK 从签名生成 `inputSchema`（`a: int` 变成 `{"type": "integer"}`，`Literal["c", "f"]` 变成 enum），调用前用 pydantic 校验；返回 pydantic 模型时生成 `outputSchema` 与 `structuredContent`。本机 `get_weather` 的 `inputSchema` 里 `unit` 是带默认值 `"c"` 的 enum，`required` 只有 `location`。

**追问**：校验失败在 SDK 里是什么异常？——`ToolError`（文档：「arguments that fail the input schema」），所以表现为 `isError: true`。

### Q18 elicitation 的 `requestedSchema` 由谁校验？

**标准答案**：客户端把表单交给用户前按 `requestedSchema` 渲染，用户的回答由客户端放进 `ElicitResult.content`；服务端拿到回答后应再校验一次（Python SDK 的 `elicit_with_validation` 会用 pydantic 模型校验 `content`，不匹配抛 `ValueError`）。

**追问**：MRTR 下服务端重试时怎么拿到回答？——从 `params.inputResponses` 里按键取，SDK 注入到 `ctx.input_responses`。

## 3 失败处理、重试与有状态工具

### Q19 MCP 把工具错误分几类？

**标准答案**：两类。协议错误：请求结构本身的问题，模型不太可能修，以标准 JSON-RPC 错误返回；工具执行错误：模型能据此自我修正的反馈（API 失败、输入校验、业务逻辑），在结果里用 `isError: true` 报告。

**追问**：客户端该把哪类给模型？——执行错误「SHOULD」给模型；协议错误「MAY」给，但不太可能恢复。

### Q20 Python SDK 里 `ToolError` 和普通异常有什么区别？

**标准答案**：`ToolError` 是「A tool failure you saw anticipated」：结果 `is_error=True`、消息进 `content` 给模型读、服务端 INFO 记日志不带 traceback。其他异常视为崩溃：模型只看到「Error executing tool <name>」，服务端 ERROR 记完整 traceback。SDK 对未知工具名和参数不符合 schema 也抛 `ToolError`；`UnexpectedToolError` 是它的子类，`except ToolError` 能兜住全部工具失败。

**追问**：为什么崩溃细节不给模型？——异常消息可能含密钥或内部路径；本机 `RuntimeError("boom: db password is hunter2")` 的 `hunter2` 只出现在 stderr。

### Q21 本机实测的四种失败各返回什么？

**标准答案**：参数校验失败 → `isError: true`，pydantic 的 int_parsing 说明；`ToolError` → `isError: true`，「Invalid departure date: must be in the future...」；崩溃 → `isError: true`，只有「Error executing tool crash_tool」；未知工具 → `isError: true`，「Unknown tool: no_such_tool」。四种都是 `resultType: complete` 的正常 JSON-RPC 结果，没有一个是 JSON-RPC 错误。

**追问**：哪些是真正的 JSON-RPC 错误？——缺 `_meta` 的 `-32602`、版本不支持的 `-32022`、HTTP 头体不一致的 `-32020`、缺少客户端能力的 `-32021`。

### Q22 工具超时后该重试吗？

**标准答案**：看服务端是否可能已执行。Java SDK 文档：「After McpTimeoutException or McpResponseLostException, whether the server acted on the request is unknown. The client never retries such a request; retry it yourself only if the operation is safe to repeat」；连接建立失败（`ConnectException`）请求没发出，可以重发。

**追问**：非幂等工具怎么安全重试？——用幂等键（`tool_call_id` 或业务键）记录已执行结果，同键重试直接返回上次结果。

### Q23 幂等键怎么选？

**标准答案**：优先用模型给的 `tool_call_id`（一次模型决策对应一次执行），MCP 场景也可用请求 id 或工具参数里的业务键（订单号 + 操作）。本机实测：同一个 `tool_call_id` 重试返回缓存结果、真实执行 1 次；模型真正想再转一次会生成新 id，照常执行。

**追问**：`idempotentHint` 为 true 的工具还需要幂等键吗？——注解是自报的，仍建议对有副作用的工具保留幂等保护。

### Q24 工具调用循环要设哪些上限？

**标准答案**：OpenAI 的要求：整个任务设 deadline 与最大函数调用次数，「A single response can request several calls. Count each call before you run it」，每次调用设 fits within the remaining time 的超时，到达上限、模型拒绝或响应不完整时停止并告诉调用方原因。MCP 规范要求客户端「Implement timeouts for tool calls」。

**追问**：Responses 的 `max_tool_calls` 管全部工具吗？——只限内置工具调用，自定义函数的上限由应用执行。

### Q25 MCP 没有会话，有状态工具怎么做？

**标准答案**：显式句柄：创建工具返回 id，后续工具把它当普通参数接收，服务端按 id 存取状态；模型负责把 id 带到后续调用。规范的建议：已认证服务端每次调用都校验调用者对句柄的授权（句柄是名字不是能力）；未认证场景句柄是承载凭证的令牌，要足够熵（UUIDv4）并限定生命周期；句柄不透明；创建工具的描述里写明保留期；过期或未知时返回说明清楚的执行错误让模型重建。

**追问**：本机怎么验证的？——`create_basket` 返回 `bsk_297861fc`，`add_item` 加进 apple；换 `bsk_deadbeef` 得到「Unknown or expired basket ... Create a new one first.」的 `isError` 结果。

### Q26 工具结果可以返回哪些内容类型？

**标准答案**：`content` 里可以是文本、图片（base64 + `mimeType`）、音频、资源链接（`resource_link`，给 URI 让客户端订阅或读取）、内嵌资源（`resource`）；所有类型支持 audience / priority / lastModified 注解。`structuredContent` 另放结构化数据。

**追问**：工具返回的资源链接一定在 `resources/list` 里吗？——不保证，规范特别说明。

### Q27 工具失败后把错误文本回给模型，模型一定能修吗？

**标准答案**：不一定。所以错误文本要具体、可操作（「Invalid departure date: must be in the future. Current date is ...」比「failed」好），同时设最大调用次数与 deadline，超限停止并告知调用方。

**追问**：崩溃类错误（只有「Error executing tool」）模型能修吗？——通常不能，这类该同时给用户或运维看，由人处理。

### Q28 工具的 `isError` 和 JSON-RPC 的 `error` 怎么区分？

**标准答案**：`isError` 在 `result` 里，是成功送达的 JSON-RPC 响应（`resultType: "complete"`），表示工具执行层面的失败；`error` 是 JSON-RPC 错误对象（`code`、`message`、`data`），表示协议层面的失败。客户端先看有没有 `error`，再看 `result.isError`。

**追问**：流式 HTTP 上错误在哪里？——HTTP 状态码（400 / 401 / 404）或 SSE 流上的 JSON-RPC 错误对象。

## 4 安全与人在回路

### Q29 MCP 规范对工具安全有哪些硬要求？

**标准答案**：服务端 MUST：校验所有工具输入、实现访问控制、对工具调用限流、清洗工具输出。客户端 SHOULD：敏感操作前向用户确认、调用前把工具输入展示给用户（避免数据外泄）、把结果交给模型前校验（含 `$ref` 规则）、设超时、记审计日志。

**追问**：对应用界面的要求？——「SHOULD always be a human in the loop with the ability to deny tool invocations」，清楚展示哪些工具暴露给了模型，调用时有可见提示。

### Q30 怎么决定哪些工具调用需要用户确认？

**标准答案**：按注解（可信服务端的前提下）：`readOnlyHint` 为真直接放行；`destructiveHint` 为真或 `idempotentHint` 为假必须确认；再加上数据维度的判断：参数里是否含敏感数据、`openWorldHint` 为真时是否要把数据发给外部。OpenAI Responses 的 `mcp` 工具默认「request your approval before any data is shared with a connector or remote MCP server」。

**追问**：注解来自不可信服务端呢？——当作全部需要确认。

### Q31 DNS 重绑定攻击是什么，MCP 怎么防？

**标准答案**：攻击者让一个网页里的脚本用重新绑定到 127.0.0.1 的域名访问本地服务。规范要求 Streamable HTTP 服务端「MUST validate the Origin header on all incoming connections」，`Origin` 存在且无效返回 403；本地运行「SHOULD bind only to localhost」；并应实现鉴权。

**追问**：stdio 场景有这个问题吗？——没有，stdio 由宿主拉起子进程、不走 HTTP。

### Q32 `$ref` 的安全规则是什么？

**标准答案**：JSON Schema 2020-12 允许 `$ref` 指向绝对 URI，实现「MUST NOT automatically dereference `$ref` values that resolve to a network URI」；可选放行模式必须默认关闭，并应对主机做允许列表、至少拒绝环回、链路本地与私有地址，加超时与大小限制并记录解引用的 URI。

**追问**：为什么？——服务端提供的 schema 是不可信输入，自动拉取网络 `$ref` 会把客户端变成 SSRF 跳板。

### Q33 组合关键字为什么也要防？

**标准答案**：`anyOf`、`oneOf`、`allOf`、`if` / `then` / `else` 与 `$defs` 让 schema 更有表达力但校验代价高，恶意 schema 可以用深层嵌套与大量子 schema 把校验器拖垮；规范建议设最大深度、子 schema 总数上限或每次校验的时间预算。

**追问**：OpenAI 结构化输出的上限是多少？——根 schema 与每个定义各 5,000 个属性、最多 10 层嵌套、枚举值合计 1,000 个。

### Q34 发给 MCP 服务端的数据受谁的数据政策约束？

**标准答案**：受服务端自己的政策约束。OpenAI 文档说明 `mcp` 工具与零数据保留和数据驻留兼容，但「data sent to an MCP server is subject to their data retention and data residency policies」，驻留承诺只覆盖到数据发给 MCP 服务端之前，并建议记录所有发往 MCP 服务端的数据。

**追问**：怎么在客户端落实？——发送前展示、按注解与参数内容判断是否需确认、记录出站数据、对敏感字段脱敏。

## 5 MCP 架构与基础协议

### Q35 MCP 的三层架构是什么？

**标准答案**：client-host-server。宿主是容器与协调者：创建并管理多个客户端实例、控制连接权限与生命周期、执行安全策略与用户同意、协调模型集成、跨客户端聚合上下文；每个客户端由宿主创建、只与一个服务端通信、给每个请求附版本与能力、维护服务端之间的安全边界；服务端通过资源、工具、提示提供能力，可以本地也可以远程。

**追问**：为什么客户端和服务端是 1:1？——隔离：一个服务端不能看到另一个服务端的数据，也不能看到整个对话。

### Q36 MCP 的四条设计原则是什么？

**标准答案**：服务端应该极易构建（复杂编排在宿主）；服务端应高度可组合；服务端不能读到整个对话、也不能看见其他服务端（只拿必要上下文，完整历史留在宿主）；能力可以渐进增加（核心协议最小，其余按需协商）。

**追问**：这对写服务端的人意味着什么？——一个 MCP 服务端可以很小，只管一件事，不用考虑模型、循环与审批。

### Q37 MCP 的消息有哪几类？

**标准答案**：遵循 JSON-RPC 2.0：请求（`id` 必须是字符串或整数、不能为 `null`、不能与未响应的请求重复）、结果响应（`id` 加 `result`，`result` 必须带 `resultType`）、错误响应（`id` 加 `error`，`code` 必须是整数）、通知（没有 `id`，接收方不得回应）。

**追问**：`resultType` 有哪些值？——`"complete"` 与 `"input_required"`；客户端要把旧版服务端省略该字段的结果当 `complete`，无法识别的值视为无效。

### Q38 MCP 的错误码怎么分配？

**标准答案**：标准 JSON-RPC 码（`-32700`、`-32600` 到 `-32603`）表示通用协议失败；`-32000` 到 `-32099` 是实现定义区间，2026-07-28 版把它分开：`-32000` 到 `-32019` 历史遗留（新代码不得再分配，除 `-32002` 外不假定含义），`-32020` 到 `-32099` 保留给规范，当前有 `-32020` `HeaderMismatch`、`-32021` `MissingRequiredClientCapability`、`-32022` `UnsupportedProtocolVersion`。

**追问**：资源不存在的旧码呢？——`-32002` 改成 `-32602`，客户端仍应接受旧服务端的 `-32002`。

### Q39 `_meta` 里必须带什么？

**标准答案**：客户端请求必须在 `_meta` 带 `io.modelcontextprotocol/protocolVersion` 与 `io.modelcontextprotocol/clientCapabilities`，建议带 `clientInfo`；缺必需字段服务端「MUST reject it with JSON-RPC error code -32602」，HTTP 上是 400。本机缺 `_meta` 的请求得到「params._meta must be an object carrying the required ... envelope keys」。

**追问**：`_meta` 的键名规则？——可选前缀（反向域名加点再加斜杠）加名字，第二段是 `modelcontextprotocol` 或 `mcp` 的前缀保留；`traceparent`、`tracestate`、`baggage` 例外地保留给 OpenTelemetry。

### Q40 服务端能依赖客户端没声明的能力吗？

**标准答案**：不能。「A server MUST NOT rely on capabilities the client has not declared」，需要时返回 `-32021` `MissingRequiredClientCapabilityError`，`data.requiredCapabilities` 列出缺的能力，HTTP 上 400。MRTR 里同理：客户端没声明 `elicitation`，服务端不得发 `elicitation/create`。

**追问**：`clientInfo` / `serverInfo` 能用来做决策吗？——不能，自报的、协议不校验，只用于显示、日志与调试，不应据此改行为或做安全决策。

### Q41 什么是「MCP 是无状态协议」？

**标准答案**：「all the information needed to process a request is contained in the request itself」。服务端不得从同一连接上的先前请求推断上下文，应准备处理属于多个任务或会话的请求，不应要求客户端复用连接或进程；跨请求状态必须用显式标识符由客户端每次带上；一条 stdio 进程不是会话。

**追问**：为什么这么设计？——服务端无需跨实例共享状态、不需要有状态负载均衡，断线重连与多Worker部署都简单。

### Q42 能力协商在新版里怎么做？

**标准答案**：没有握手。客户端每个请求在 `_meta.clientCapabilities` 带自己的能力；服务端的能力通过 `server/discover` 通告，客户端可以不调用它直接发请求；双方在整个交互中都应尊重已声明的能力，扩展通过能力的 `extensions` 字段协商。

**追问**：对方不支持某个扩展怎么办？——支持的一方必须回退到核心协议行为或返回合适错误；扩展应写明回退行为。

### Q43 `progressToken` 是什么，放在哪？

**标准答案**：客户端想收进度通知时在请求的 `_meta` 里放 `progressToken`（字符串或整数，所有在途请求中唯一）；服务端随后可发 `notifications/progress`（带同样的 `progressToken`、`progress`、可选 `total` 与 `message`）。本机 `slow_count n=3` 在最终响应前收到 3 条。

**追问**：进度通知走哪条流？——stdio 上是 `stdout` 的一条通知；HTTP 上是该请求自己的 SSE 响应流，不走 `subscriptions/listen`。

### Q44 怎么取消一个进行中的请求？

**标准答案**：stdio 上客户端发 `notifications/cancelled`（`requestId` 加可选 `reason`），服务端应尽快停止且不得再发该请求的消息；Streamable HTTP 上关闭 SSE 响应流就是取消信号，不需要通知。本机取消 `n=20` 的慢任务后 1 秒内 0 条新消息。

**追问**：新版里服务端什么时候会发 `notifications/cancelled`？——只在它拆除一条 `subscriptions/listen` 流时，其他用途禁止。

### Q45 分页与缓存怎么做？

**标准答案**：列表操作用不透明 `cursor`，页大小由服务端决定、客户端不得假设固定页；`server/discover`、各 `list` 与 `resources/read` 的 `complete` 结果必须带 `ttlMs`（新鲜度提示）与 `cacheScope`（`public` 或 `private`）；缓存键是方法加影响结果的参数；`input_required` 结果与 MRTR 重试的结果不得缓存。

**追问**：本机 SDK 服务端的 `ttlMs` 是多少？——0，`cacheScope` 为 private，即不建议客户端缓存。

### Q46 2026-07-28 版弃用了哪些特性？

**标准答案**：Roots、Sampling、Logging（最早 2027-07-28 后的版本移除；迁移：用工具参数或资源 URI 传目录、直接调模型 API、日志走 stderr 或 OpenTelemetry）、OAuth 动态客户端注册（改用 Client ID Metadata Documents）、HTTP+SSE 传输（2025-03-26 起弃用，迁到 Streamable HTTP）、`includeContext` 的 `thisServer` / `allServers`；直接移除的有 `ping`、`logging/setLevel`、`notifications/roots/list_changed`。

**追问**：弃用期多长？——规范的最短弃用窗口是十二个月。

## 6 版本、世代与发现

### Q47 新版 MCP 怎么协商协议版本？

**标准答案**：没有握手。每个请求在 `_meta`（HTTP 上还在 `MCP-Protocol-Version` 头）声明版本；服务端不支持就回 `-32022` `UnsupportedProtocolVersionError`，`data.supported` 列出支持的版本，客户端选一个重试或报错。本机请求 `1999-01-01` 得到 `{"supported": ["2026-07-28"], "requested": "1999-01-01"}`。

**追问**：旧版怎么做？——`initialize` 请求里带客户端支持的版本，服务端不支持时「MUST respond with another protocol version it supports」。

### Q48 `server/discover` 返回什么，必须调吗？

**标准答案**：服务端必须实现；返回 `supportedVersions`、`capabilities`、可选 `instructions`（给模型的使用说明）、`_meta` 里的 `serverInfo`，以及 `ttlMs` 与 `cacheScope`。客户端可选调用，用途是一次性展示服务端信息，以及在 stdio 上做向后兼容探测。

**追问**：本机返回了什么？——`supportedVersions: ["2026-07-28"]`，`capabilities` 含 prompts / resources / tools 且 `listChanged` 为 true，`instructions` 是服务端写的一段话。

### Q49 什么是「modern」与「legacy」？

**标准答案**：规范术语：Modern 是把版本、身份、能力作为每请求元数据传递的版本（2026-07-28 及以后）；Legacy 是用 `initialize` 握手建立会话的版本（2025-11-25 及更早）；Dual-era 是两者都支持的实现。

**追问**：旧版握手长什么样？——`initialize` 请求带 `protocolVersion`、`capabilities`、`clientInfo`，响应带协商后的版本、服务端能力与 `serverInfo`，随后客户端发 `notifications/initialized`。

### Q50 双世代客户端在 stdio 上怎么判断服务端是哪个世代？

**标准答案**：先发 `server/discover`：返回 `DiscoverResult` 或 `-32022` 都是现代服务端（后者按 `supported` 选版本，不要回退）；返回其他错误或超时才是旧服务端，回退到 `initialize`。回退「MUST NOT be keyed to one specific error code」，旧服务端对未知前置请求常用 `-32601` / `-32602` 或干脆不回。

**追问**：为什么要探测而不是直接发 `initialize`？——有些旧服务端不校验请求是否在 `initialize` 之后，会按旧语义处理一个二义的方法；探测能给出确定性的失败。

### Q51 新旧客户端与服务端的兼容矩阵里哪几格会失败？

**标准答案**：现代客户端对旧服务端失败（对方可能拒绝、沉默或按旧语义处理二义方法）；旧客户端对现代服务端失败（`initialize` 被当未知方法拒掉，或 HTTP 上缺必需头被 400 拒掉），旧客户端没有向前兼容机制；其余组合可用。

**追问**：世代判定该缓存吗？——它是服务端的属性，客户端应缓存到进程（stdio）或源（HTTP）的生命周期结束，可以跨重启持久化并在失效时重探。

### Q52 本机实测 SDK 服务端是怎么处理两个世代的？

**标准答案**：按连接上的第一条消息锁定世代。先说过现代请求的进程再收 `initialize`，回 `-32022`「connection is serving the 2026-07-28 protocol; the initialize handshake is not accepted」；新进程第一条就是 `initialize`（2025-06-18），回旧版形状（`protocolVersion: 2025-06-18`、`listChanged` 全 false），之后不带 `_meta` 的请求照常工作。

**追问**：规范允许这样吗？——允许，双世代服务端「selects its behavior from how the client opens」，带现代 `_meta` 的请求按新版无状态处理，`initialize` 选择旧版语义。

### Q53 扩展（extensions）怎么协商？

**标准答案**：双方在 `capabilities.extensions` 里用扩展标识符到设置对象的映射声明支持的扩展，标识符遵循 `_meta` 键名规则且必须带前缀（如 `io.modelcontextprotocol/ui`、`io.modelcontextprotocol/tasks`）；空对象表示支持无额外设置；一方不支持时，支持方必须回退到核心协议或返回合适错误。

**追问**：Tasks 扩展是什么？——2026-07-28 版把实验性的 tasks 从核心协议移到官方扩展，用 `tasks/get` 轮询与 `tasks/update` 传客户端输入。

### Q54 版本号有哪些？

**标准答案**：正式版有 2024-11-05、2025-03-26、2025-06-18、2025-11-25、2026-07-28（当前最新），另有 draft。Python SDK v2.4.1 的 `LATEST_PROTOCOL_VERSION` 是 2026-07-28，`DEFAULT_NEGOTIATED_VERSION` 是 2025-03-26。

**追问**：写客户端时要硬编码版本吗？——用 SDK 的常量，并对 `-32022` 按 `supported` 列表重试，不要写死。

## 7 传输

### Q55 stdio 传输的规则是什么？

**标准答案**：客户端把服务端作为子进程启动；服务端从 `stdin` 读、向 `stdout` 写 JSON-RPC，每条消息一行且不得含换行；服务端可向 `stderr` 写日志，客户端不应把 `stderr` 当错误信号；双方不得向对方写入非 MCP 消息；服务端不得向 `stdout` 写 JSON-RPC 请求（服务端到客户端的交互走 `InputRequiredResult`）。

**追问**：怎么关停？——客户端关闭子进程的输入流、等待退出、超时再强杀；服务端应在 `stdin` 关闭或读到 EOF 时立即退出。

### Q56 Streamable HTTP 的基本规则是什么？

**标准答案**：服务端暴露单个支持 POST 的 MCP 端点；客户端每条消息一次 POST，`Accept` 必须同时列 `application/json` 与 `text/event-stream`；通知返回 `202 Accepted` 无正文；请求返回单个 JSON 或一个 SSE 流（流上先是指向该请求的通知，再是最终响应）；长连接通知流来自 `subscriptions/listen` 的响应流。

**追问**：SSE 响应要注意什么？——服务端应带 `X-Accel-Buffering: no` 防代理缓冲，长流应定期发冒号开头的注释行做心跳。

### Q57 Streamable HTTP 必须带哪些头，为什么？

**标准答案**：`MCP-Protocol-Version`（必须与正文 `_meta` 版本一致）、`Mcp-Method`（所有请求）、`Mcp-Name`（`tools/call`、`resources/read`、`prompts/get`）。目的是让负载均衡器、网关、观测工具不解正文就能路由与检查；服务端必须校验头与正文一致，防止「负载均衡按头路由、服务端按正文执行」的分裂。

**追问**：不一致会怎样？——400 加 `-32020` `HeaderMismatch`；本机 `Mcp-Method: tools/call` 配正文 `tools/list` 得到「mcp-method header does not match the request body's method」。

### Q58 2026-07-28 版对 Streamable HTTP 删了什么？

**标准答案**：删了协议级会话与 `Mcp-Session-Id` 头（列表端点不再随连接变化）、GET 事件流端点（被 `subscriptions/listen` 取代）、SSE 续传与消息重投（`Last-Event-ID`）；断掉的响应流丢失在途请求，客户端必须用新 id 重新发起。

**追问**：缺 `MCP-Protocol-Version` 头的请求怎么处理？——规范允许服务端把它当作 2025-03-26 的旧客户端；本机 SDK 返回 400「Missing session ID」，即按旧版会话语义要求会话。

### Q59 方法不存在时 HTTP 返回什么？

**标准答案**：404 加 JSON-RPC `-32601`。规范指出错误体把它与旧版 HTTP+SSE 服务端（没有现代端点）返回的裸 404 区分开，这是向后兼容探测的依据之一。

**追问**：双世代客户端在 HTTP 上怎么探测？——先发现代请求，检查 400 的正文：有可识别的现代错误（如 `-32022`）就是现代服务端，否则回退到 `initialize`。

### Q60 两种传输怎么选？

**标准答案**：本地工具（文件、Git、数据库客户端）用 stdio：宿主拉起子进程、凭据从环境取、不走 HTTP 鉴权；远程或多租户用 Streamable HTTP：单端点、中间件友好、配 OAuth。规范的授权框架只针对 HTTP，stdio「SHOULD NOT」遵循它。

**追问**：stdio 的帧格式能用在其他通道上吗？——能，规范说一行一个 JSON-RPC 的帧格式在 Unix 域套接字、TCP 上原样可用，自定义传输应复用它。

### Q61 进度通知在 HTTP 上走哪条流？

**标准答案**：该请求自己的 SSE 响应流，先发通知再发最终响应；`subscriptions/listen` 的流只送订阅的变更通知，不送请求级通知。本机带 `progressToken` 的 `tools/call` 返回 200 `text/event-stream`，前两条是 `event: message` 的进度通知。

**追问**：服务端能在 SSE 流上发独立请求吗？——不能，「MUST NOT send independent JSON-RPC requests on this stream」，服务端到客户端的交互都在 `InputRequiredResult` 里。

### Q62 子进程意外退出怎么办？

**标准答案**：客户端应重启它；因为协议无状态，在途请求直接丢失，对新进程重试即可；活跃的 `subscriptions/listen` 流需要重新建立。

**追问**：重启后需要重新握手吗？——新版不需要；旧版需要重新 `initialize`。

### Q63 服务端对工具结果与日志的出站规则是什么？

**标准答案**：stdio 上 `stdout` 只能是合法 MCP 消息，日志走 `stderr`；2026-07-28 版移除了 `logging/setLevel` 与 `notifications/message`（没带 `logLevel` 的请求不得发日志通知），日志级别改为每请求在 `_meta` 里给 `io.modelcontextprotocol/logLevel`， Logging 特性整体已弃用。

**追问**：可观测性替代方案？——OpenTelemetry，规范定义了 `_meta` 的 `traceparent`、`tracestate`、`baggage` 传播。

### Q64 本机 HTTP 实测里 SDK 客户端做一次 list_tools 加一次 call_tool 发了几个请求？

**标准答案**：日志显示进入 `Client` 并调用 `list_tools` 与 `call_tool` 共 3 次 POST，且客户端打印「Created new transport with session ID」——SDK 为了兼容旧版仍维护一个会话概念，尽管 2026-07-28 版协议本身已无会话。

**追问**：这说明什么？——实现可以比协议更保守；判断行为以抓到的报文为准，不以规范文本推断实现。

## 8 MRTR、elicitation、进度、取消与订阅

### Q65 什么是 MRTR？

**标准答案**：Multi Round-Trip Requests，2026-07-28 版引入、取代服务端发起请求的「breaking change」。客户端发初始请求；服务端缺信息时返回 `resultType: "input_required"` 的结果，含 `inputRequests`（服务端分配键到请求对象的映射）与可选 `requestState`（只对服务端有意义的不透明串）；客户端收集回答后重试原请求，在 `params` 带 `inputResponses` 与 `requestState`；服务端完成并返回最终结果。

**追问**：好处是什么？——不需要跨服务端实例的共享存储，也不需要有状态负载均衡。

### Q66 `inputRequests` 里可以放什么？

**标准答案**：只能是 `elicitation/create`（表单或 URL 模式）、`sampling/createMessage`、`roots/list` 三种请求对象；键在请求范围内唯一；服务端不得发客户端没声明支持的类型；只允许在 `prompts/get`、`resources/read`、`tools/call` 的响应里返回 `input_required`。

**追问**：每个 `input_required` 必须含什么？——`inputRequests` 或 `requestState` 至少一个。

### Q67 `requestState` 要怎么保护？

**标准答案**：它经过客户端往返，必须视为攻击者可控输入；若影响授权、资源访问或业务逻辑，必须做完整性保护（HMAC 或 AEAD）并拒绝校验失败的状态；受保护的载荷里应带认证主体、短有效期、原请求标识（方法名加参数摘要）以限重放；但这些「do not by themselves guarantee single-use」，必须一次性的要服务端自己保证；客户端不得检查、解析或修改它。

**追问**：Python SDK 提供了什么？——`RequestStateSecurity`，默认每个 `MCPServer` 实例自己生成密钥，多 Worker 要共享密钥，并要求服务端有名字作为 audience。

### Q68 elicitation 的表单模式与 URL 模式有什么区别？

**标准答案**：表单模式带 `message` 与 `requestedSchema`，客户端渲染表单，回答 `accept`（带 `content`）、`decline` 或 `cancel`；URL 模式带 `url`，让用户去外部地址完成 OAuth、支付、输入凭据这类不应经过 MCP 客户端的交互，回答只有 `action`。客户端必须校验 URL 安全。

**追问**：本机表单模式的报文？——`inputRequests.alternative` 是 `{"method": "elicitation/create", "params": {"mode": "form", "message": "...", "requestedSchema": {...}}}`，`accept` 重试后得到「Booked a table for 2 on 2026-12-27.」，`decline` 得到「No booking made.」。

### Q69 Python SDK 里 MRTR 有哪两种写法？

**标准答案**：一是工具函数返回 `InputRequiredResult`，重试时从 `ctx.input_responses` 读回答（本机 `book_table`）；二是声明式：参数标 `Annotated[T, Resolve(fn)]`，解析器返回 `Elicit(message, schema)`，框架在跑函数体之前先解析、把待问问题打包返回。命令式 `await ctx.elicit()` 只适用于旧版连接。

**追问**：命令式在新版连接上会怎样？——本机得到 `-32600`「this transport context has no back-channel for server-initiated requests」。

### Q70 旧版连接上服务端怎么向客户端要输入？

**标准答案**：服务端在连接上直接发 JSON-RPC 请求（如 `elicitation/create`，带自己的 `id`），客户端用同 `id` 的结果回应。本机实测：服务端向 `stdout` 写出 `{"method": "elicitation/create", "id": 1}`，客户端不回应则原 `tools/call` 一直等待；在 `stdin` 回一条结果后原调用才完成。

**追问**：为什么新版要改掉？——服务端发起请求需要连接级状态与反向通道，HTTP 上还要服务端往客户端推请求，与无状态和负载均衡冲突。

### Q71 客户端能力里没有 `elicitation` 时服务端该怎么办？

**标准答案**：不得发 `elicitation/create`；需要该能力的请求应返回 `-32021`，或者工具自行降级（返回说明清楚的执行错误）。本机工具主动检查 `ctx.client_capabilities`，没有 `elicitation.form` 就抛 `ToolError`「this client cannot ask the user (no elicitation capability)」。

**追问**：SDK 会自动拦吗？——声明式 `Resolve` 路径由框架处理；手写 `InputRequiredResult` 时框架不替你检查，要自己看能力。

### Q72 SDK 客户端怎么处理 MRTR？

**标准答案**：Python `Client` 传 `elicitation_callback`（签名 `(ClientRequestContext, ElicitRequestParams) -> ElicitResult`）后，一次 `call_tool` 内部自动完成多轮往返，`input_required_max_rounds` 默认 10，超限抛 `InputRequiredRoundsExceededError`；不传回调则不声明该能力。Java `McpClient.sync(...).formElicitation(req -> ElicitResult.accept(...))` 同理，`maxInputRounds` 默认 10。

**追问**：低层写法呢？——`client.session.call_tool(..., allow_input_required=True)` 返回 `InputRequiredResult`，自己构造 `input_responses` 与 `request_state` 重试。

### Q73 `subscriptions/listen` 怎么用？

**标准答案**：客户端发 `subscriptions/listen` 请求，`params.notifications` 指定要的事件类型（`toolsListChanged`、`promptsListChanged`、`resourcesListChanged`、`resourceSubscriptions` 加资源 URI 列表）；服务端的响应是一条保持打开的 SSE 流，服务端发 `notifications/subscriptions/acknowledged` 后按需推送，每条通知的 `_meta` 带 `io.modelcontextprotocol/subscriptionId`；服务端不得发未请求的类型。

**追问**：它取代了什么？——旧的 `resources/subscribe` / `resources/unsubscribe` RPC 与 HTTP GET 流；它拆除流时必须发 `notifications/cancelled`。

### Q74 取消在两种传输上有什么不同？

**标准答案**：stdio 是单一共享双向通道，没有单请求的流可关，客户端必须发 `notifications/cancelled`（`requestId`、可选 `reason`）；Streamable HTTP 关闭 SSE 响应流本身就是取消信号，服务端必须把客户端断连当作取消该请求，不需要通知。

**追问**：服务端收到取消后？——应尽快停止工作，且不得再发该请求的任何消息；本机取消后 1 秒内 0 条新消息。

## 9 授权与 SDK 实践

### Q75 MCP 的远程鉴权基于什么模型？

**标准答案**：OAuth 2.1 的资源服务器模型：MCP 服务端是资源服务器，MCP 客户端是 OAuth 客户端，授权服务器签发令牌。只针对 HTTP 传输；stdio 从环境取凭据。

**追问**：涉及哪些 RFC？——RFC 9728（Protected Resource Metadata）、RFC 8414 / OIDC Discovery（授权服务器元数据）、RFC 8707（resource 指示）、RFC 9207（issuer 识别）、RFC 6750（Bearer）、Client ID Metadata Documents 草案；动态客户端注册 RFC 7591 已弃用。

### Q76 授权流程的步骤是什么？

**标准答案**：客户端不带令牌请求 → 401 加 `WWW-Authenticate`（含 `resource_metadata` 与 `scope` 提示）→ 客户端取 Protected Resource Metadata，再按优先序做授权服务器元数据发现 → 取客户端 id（Client ID Metadata Documents 推荐、预注册、DCR 兼容）→ 生成 PKCE、带 `resource` 与范围打开浏览器 → 回调带授权码与 `iss`，客户端核对已记录的颁发者 → 换令牌 → 之后每个请求 `Authorization: Bearer <token>`。

**追问**：`scope` 怎么定？——服务端在挑战里给的范围对当前操作是权威的，客户端应连同已授予范围一起请求；不要假定它与 `scopes_supported` 有子集关系。

### Q77 令牌使用有哪些硬规则？

**标准答案**：每个 HTTP 请求都必须带 `Authorization: Bearer <access-token>`；不得放 URI 查询串；服务端必须按 RFC 8707 校验令牌是为自己（audience）签发的，无效或过期返回 401；客户端不得把别的授权服务器签发的令牌发给这个服务端，服务端不得接受或转递其他令牌；凭据按颁发者标识保存，换授权服务器必须重新注册。

**追问**：`iss` 校验防什么？——授权服务器混淆攻击，客户端必须核对回调里的 `iss` 与之前记录的颁发者一致。

### Q78 Python SDK v2 的服务端与客户端怎么写？

**标准答案**：服务端 `MCPServer("name", instructions=...)` 加 `@mcp.tool()`、`@mcp.resource("uri")`、`@mcp.prompt()`，函数类型注解生成 schema，返回 pydantic 模型生成 `outputSchema`；工具用 `ToolError` 报预期内失败；MRTR 返回 `InputRequiredResult`；`ctx.report_progress` 报进度。客户端 `Client(StdioServerParameters(...))` 或 `Client(url)`，`list_tools` / `call_tool` / `read_resource` / `get_prompt`，`raise_exceptions` 默认 False。

**追问**：`call_tool("add", {"a": 2, "b": 3})` 的 `structured_content` 是什么？——`{'result': 5}`，SDK 把标量返回值包了一层 `result`。

### Q79 Java SDK v2.2.1 的现代客户端怎么写？

**标准答案**：模块有 `mcp-core`、`mcp-json-jackson2` / `jackson3`、便利包 `mcp`、`mcp-test`；Spring 集成归 Spring AI 2.x。两步式 API：`client.tool("x").arguments(args).call()`，`client.discover()`、`client.listTools().list()`、`client.resource(uri).read()`、`client.prompt(name).arguments(args).get()`；stdio 用 `StdioMcpClientTransport.builder(ServerParameters).start()`， elicitation 用 `.formElicitation(req -> ElicitResult.accept(...))`。工具失败不是异常，是 `CallToolResult.isError()` 为 true。

**追问**：Java SDK 的异常怎么分类？——`McpException` 是服务端回了 JSON-RPC 错误（`McpMissingClientCapabilityException` 对应 `-32021`）；超时、响应丢失、HTTP 状态错误、输入处理器缺失、轮数超限、结果无效、订阅丢失都是 `McpClientException`；连接失败不是 `McpClientException`，请求没发出可重发。

### Q80 OpenAI 的 Responses API 怎么直接用 MCP？

**标准答案**：在 `tools` 里放 `mcp` 类型：`server_url`（远程）或 `tunnel_id`（Secure MCP Tunnel 接私有服务端），按需 `authorization` OAuth 令牌、`allowed_tools` 只导入子集、`require_approval` 控制审批（默认任何数据共享前都要审批，宿主以 `mcp_approval_response` 回应）。API 先拉工具列表（输出里出现 `mcp_list_tools`），模型调用时 API 代为请求服务端（输出里出现 `mcp_call`，失败进该项 `error`）；支持 Streamable HTTP 与 HTTP/SSE；只按导入定义与调用的 token 计费；Chat Completions 不支持。

**追问**：这和自建 MCP 客户端循环的区别？——宿主从你的进程变成了 OpenAI 的 API，审批、日志、数据驻留责任随之转移；发给服务端的数据受服务端自己的保留与驻留政策约束。

## 实战复盘

（由用户补充：每场面试后把答不上来的点、被追问到的细节、实际项目里踩过的坑写在这里。）
