---
uid: 2026-12-29-0014
title: Agent 通信协议：A2A、MCP 与跨系统协作（面试题）
type: interview
domain: 面试
stack: agent
topic: 工具与协议/跨系统协作
status: seed
created: 2026-12-29
updated: 2026-12-29
source:
  - "用户指派：根据《Agent 通信协议：A2A、MCP 与跨系统协作》生成配套面试题。请求、状态、错误码与重启结果来自对应章节的本机 Python SDK 实验。"
  - "https://github.com/a2aproject/A2A/releases/tag/v1.0.1"
  - "https://github.com/a2aproject/A2A/blob/v1.0.1/docs/specification.md"
  - "https://github.com/a2aproject/A2A/blob/v1.0.1/specification/a2a.proto"
  - "https://github.com/a2aproject/A2A/blob/v1.0.1/docs/topics/a2a-and-mcp.md"
  - "https://github.com/a2aproject/A2A/blob/v1.0.1/docs/topics/agent-discovery.md"
  - "https://github.com/a2aproject/A2A/blob/v1.0.1/docs/topics/life-of-a-task.md"
  - "https://github.com/a2aproject/A2A/blob/v1.0.1/docs/topics/streaming-and-async.md"
  - "https://github.com/a2aproject/A2A/blob/v0.3.0/docs/specification.md"
  - "https://github.com/a2aproject/A2A/blob/v1.0.1/docs/whats-new-v1.md"
  - "https://github.com/a2aproject/a2a-python/blob/v1.4.1/src/a2a/server/agent_execution/context.py"
  - "https://github.com/a2aproject/a2a-python/blob/v1.4.1/src/a2a/server/request_handlers/default_request_handler_v2.py"
  - "https://github.com/a2aproject/a2a-python/blob/v1.4.1/src/a2a/server/routes/jsonrpc_dispatcher.py"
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
  - "https://github.com/modelcontextprotocol/python-sdk/blob/v2.4.1/src/mcp/client/client.py"
related:
  - "[[Agent 通信协议：A2A、MCP 与跨系统协作]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Agent 通信协议：A2A、MCP 与跨系统协作]]"
tags:
  - domain/面试
  - stack/agent
  - type/interview
  - status/seed
---

# Agent 通信协议：A2A、MCP 与跨系统协作（面试题）

> 对应 [[Agent 通信协议：A2A、MCP 与跨系统协作]]。以 A2A 规范 `v1.0.1`、MCP `2026-07-28` 为前提。平台委派商户调查 R17，商户调用账本工具。A 行已发起打款，B 行尚未发起，C 行工具执行失败，D 行不受支持。以下任务状态省略 `TASK_STATE_` 前缀。

## 1 跨系统边界

### Q1 为什么平台和商户之间用 A2A，商户内部查账却用 MCP？

**标准答案**：平台委派的是一个目标，允许商户自行决定是否追问、怎样调查，并要求可以跟踪工作和取得产物。账本侧接收的是确定的工具名和商品行参数，按契约返回记录。两次通信承担的责任不同，前者用任务和消息表达，后者用工具调用表达。

**追问**：一个服务能同时扮演两种角色吗？——能。商户对平台是 A2A 服务端，对内部工具则是持有 MCP 客户端的宿主。两段连接有独立的版本、调用编号和授权边界。

### Q2 如果查账要跑半小时，是否就应该从 MCP 改成 A2A？

**标准答案**：耗时不是充分条件。先看委派方是否需要对方独立处理目标、维护任务、追问和交付产物，还是只需要按已知参数执行操作。长耗时工具也可以有明确的业务句柄和查询接口。

**追问**：反过来，一个只回答支持范围的 A2A 服务必须创建任务吗？——不必。`SendMessage` 可以直接返回 `Message`，不需要建立可追踪的任务。

### Q3 已有一个稳定的查账 REST 接口，再封装两层协议有什么收益和成本？

**标准答案**：如果只是两个固定服务按已知字段读写，原接口可能已经够用。MCP 可以为多个宿主统一暴露工具目录和输入输出；A2A 可以为跨组织委派统一任务生命周期。代价是增加适配、状态映射、认证、故障处理和版本维护。

**追问**：内部账本改名，平台是否必须同步改造？——若商户对外的能力、协作契约和产物语义不变，只需要商户维护内部工具映射。

### Q4 模型已经生成了一次函数调用，远端任务是不是就存在了？

**标准答案**：不是。模型表达的是调用建议。宿主还要校验参数和权限，选择本地或远端执行路径。即使已向 A2A 服务发消息，也可能直接收到答复而不是任务。

**追问**：为什么不能把模型的调用编号直接当商户任务号？——它们的分配者和命名空间不同。商户为新任务生成编号，平台应显式保存关联，而不是依赖两个字符串碰巧相同。

### Q5 迁移进程内的多 Agent 协作时，为什么不直接把整个图状态传给商户？

**标准答案**：图状态往往包含本地节点名、历史、缓存与权限信息。直接传递会扩大信息暴露范围，也把双方运行时版本耦合在一起。跨系统应约定目标、受限对象、关联标识、产物语义和失败处理方式。

**追问**：共享 `contextId` 能替代所有业务字段吗？——不能。它只表达上下文分组，不保证对方保存了全部历史，更不能证明本次要处理哪一行商品。

## 2 发现、版本与绑定

### Q6 得到一个商户域名后，如何确定可以调用哪个 A2A 入口？

**标准答案**：从受信来源取得 Agent Card，例如标准的 `/.well-known/agent-card.json` 或组织目录。核对服务身份、允许的目的地、技能和输入输出形式，按 `supportedInterfaces` 的顺序选第一个兼容接口，使用该条目声明的地址和版本。

**追问**：卡片声明了 `tenant`，是否能根据当前用户的公司名重写它？——不能。它是服务端约定的路由值，应按选中接口原样传递；没有声明时省略。它也不能证明调用者拥有相应权限。

### Q7 Agent Card 的 `skills` 与 MCP 的 `tools/list` 哪个能告诉我工具叫什么？

**标准答案**：`tools/list` 提供工具名和输入输出等契约。`skills` 供调用方识别协作者能解决哪类问题。实验中 `payout` 是技能编号，`lookup` 是内部工具名，平台实际调用的方法是 `SendMessage`。

**追问**：为什么不把所有内部工具都列成外部技能？——技能是对外交付能力，不需要逐一暴露内部步骤。一个技能可能使用多种工具，也可能不调用任何工具。

### Q8 规范是 1.0.1、SDK 是 1.4.1、卡片版本是 2.3.0，HTTP 头应该填什么？

**标准答案**：本例 JSON-RPC 绑定的请求头是 `A2A-Version: 1.0`。主次版本用于协议协商，补丁号不参与。SDK 包号描述实现，卡片的 `version` 描述商户应用版本，接口的 `protocolVersion` 才声明支持的协议族。

**追问**：请求体为什么还写 `jsonrpc: "2.0"`？——它表示底层信封规范，与 A2A 版本和另一跳 MCP 的日期版本互不替代。

### Q9 用旧客户端向新服务发送 `message/send`，只改版本头能解决问题吗？

**标准答案**：不能保证。A2A `0.3` 和 `1.0` 的 JSON-RPC 方法名、接口描述和结果封装有变化。需要按实际选中的版本生成报文，并用对应的响应结构解析。

**追问**：`tools/call` 中也有斜杠，是否要改成 `CallTool`？——不需要。它是 MCP 方法，不因 A2A 的迁移而改名。

### Q10 为什么 `GetTask` 有时用 POST，有时用 GET？

**标准答案**：这是同一操作的不同绑定。JSON-RPC 调用方把 `GetTask` 和参数放入信封，POST 到声明的 RPC 地址；HTTP+JSON 绑定对应 `GET /tasks/{id}`。gRPC 则调用已定义的服务方法。

**追问**：在本例的 `/rpc` 后拼 `/tasks/T1` 可行吗？——不行。它只注册了 JSON-RPC 路由。路径必须按所选绑定和已声明的服务入口构造。

### Q11 卡片里没有声明流式能力，客户端还能怎样看进度？

**标准答案**：通过普通 `SendMessage` 获得任务后，用 `GetTask` 做有限轮询。若对方声明并配置了推送，也可以使用回调。不能仅因为 HTTP 支持 SSE 就假定服务端支持流式操作。

**追问**：有没有不能简单降级的情况？——例如服务端要求启用某项必需扩展，而客户端不支持。此时不能忽略扩展继续按基础语义执行，协议有 `ExtensionSupportRequiredError`。

## 3 消息关联与任务生命周期

### Q12 对同一个 `SendMessage`，客户端为什么不能总是读 `result.task.id`？

**标准答案**：成功响应可以是 `result.message` 或 `result.task`。实验的 `help` 直接返回说明消息，包含上下文却没有任务编号。客户端要先分辨响应分支，只有任务分支才能继续查询进度。

**追问**：读取 `GetTask` 的响应也要先找 `result.task` 吗？——不需要。该操作成功时 `result` 本身就是任务，直接读取 `result.id` 和 `result.status`。

### Q13 用户在商户追问后回复 B，哪些编号应当变，哪些不变？

**标准答案**：新内容使用新的 `messageId`，这次 JSON-RPC 请求也使用新的关联号。消息中的 `taskId` 指向原任务；`contextId` 可以沿用原值，或只给任务号由服务端推断。

**追问**：如果同时提供了另一个会话的上下文号呢？——服务端必须拒绝不匹配的组合。本机收到 `-32602`，原任务仍能接受正确的后续消息。

### Q14 平台误把 B 只发到原 `contextId`，为什么页面上可能同时出现已完成和待补充？

**标准答案**：同一上下文可以包含多项任务。没有提供原任务号时，对方可能创建新调查并处理 B，原任务仍在等用户选择。因此不能按会话里最新的一次成功覆盖所有待办。

**追问**：怎么验证是不是这个问题？——分别读取两个任务的编号、状态和上下文，核对发出的补充消息有没有指向原任务。不能只比较两条消息的主题。

### Q15 用户希望重新核对一项已经完成的调查，怎么保留前后关联？

**标准答案**：终态任务不能再接收补充消息。可以沿用会话背景发起新的工作，需要明确指向旧任务时在消息中使用 `referenceTaskIds`。新工作保存自己的状态和产物。

**追问**：旧任务编号可以由客户端指定为新任务编号吗？——不能。新任务号由服务端创建。消息中的 `taskId` 是对已有任务的引用，不是申请分配指定编号。

### Q16 `SendMessage` 默认阻塞，为什么用户还没选商品它就返回了？

**标准答案**：按 `v1.0.1` §3.2.2 和协议定义文件，默认等待到终态或中断态。`INPUT_REQUIRED` 已经满足返回条件，本次 HTTP 请求可以结束，任务随后由新消息继续。

**追问**：规范概述里又写立即返回，怎样核实具体行为？——把概述与 `returnImmediately` 的字段定义放在一起检查，并对固定版本做两组调用。实验省略字段时拿到待补充或完成状态，设为真时首先看到已提交，再查询到完成。

### Q17 `FAILED`、`REJECTED` 和参数错误能统一当作失败任务处理吗？

**标准答案**：不能。前两者是任务终态，实验中分别对应工具执行失败和不支持该行。参数错误位于 RPC 的 `error`，一次错误的续办请求没有把原待补充任务改成失败。

**追问**：取消任务属于哪一层？——`CancelTask` 是一次操作，成功取消可在任务中看到 `CANCELED`；若任务已完成，操作本身可能返回 `TaskNotCancelableError`。

## 4 工具结果、任务产物与错误映射

### Q18 B 行为什么能同时出现两个 `False`，而 A2A 任务却是完成？

**标准答案**：MCP 结果的 `isError: false` 表示工具没有报告执行错误，业务字段 `sent: false` 表示商户尚未发起打款。调查的目标是查明状态，所以得到明确否定也可以完成任务。

**追问**：如果用户真正要求的是「帮我打款」，相同结果还足以交付吗？——不够。查询只证明尚未发起，不能当作写操作成功的回执，也没有授权执行新的交易。

### Q19 `resultType` 是 `complete`，为什么还会看到 `isError: true`？

**标准答案**：前者说明这一轮返回了最终工具结果，不再要求补充输入；后者描述工具执行是否报告错误。C 行触发账本不可用，工具完成了错误报告，但没有提供可采信的付款状态。

**追问**：能否直接用 `data.get('sent', False)` 避免异常？——不能。缺字段与明确否定的语义不同。先检查工具结果，再校验业务对象、字段存在性和布尔类型。

### Q20 商户在什么情况下可以不启动账本子进程就回复平台？

**标准答案**：询问能力范围、尚未选定商品行、输入超出支持范围时均无须查账。由 A2A 层直接答复、要求输入或拒绝。请求关联错误还可能在进入执行器之前被处理器拒绝。

**追问**：实验中如何从另一侧证实？——查看干净运行的服务端日志，主探针只触发 B、C、A 三次 `lookup`。D 行、待补充任务和回查都没有对应查询。

### Q21 MCP 返回 `input_required` 时，是不是把 `requestState` 当作 A2A 任务号传出去？

**标准答案**：不是。它只用于重试对应的原 MCP 请求，客户端不能解析或修改。若需要用户补充，商户另外维护工具调用与调查任务的映射，只向外发出适合用户回答的问题。

**追问**：收到用户答复后，MCP 一侧复用原 JSON-RPC 编号吗？——不复用。重试原操作时使用新的请求号，按要求提交 `inputResponses`，有原 `requestState` 才原样带回。

### Q22 为什么要把付款记录交付成 Artifact，而不是只写进任务最后一句提示？

**标准答案**：提示消息服务于会话和过程，历史可能受截断或保存策略影响。任务产物有可定位的编号和内容部分，客户端可以按约定验证行号、回执引用和布尔值，再生成面向用户的答复。

**追问**：`historyLength: 0` 后还能取得产物吗？——可以。本机回查得到零条历史、一份产物。这个参数控制本次返回的历史量，不是删除任务或产物。

### Q23 四次错误都返回 HTTP 200，监控只统计 HTTP 成功率会漏掉什么？

**标准答案**：会漏掉 JSON-RPC 信封中的参数错误、对终态的无效操作、不可取消和任务不存在。即使信封成功，任务也可能是失败或拒绝；再往下一层，工具结果也可能报告执行错误。

**追问**：换成 HTTP+JSON 后还能把 200 当作所有此类错误的固定返回吗？——不能。不同绑定有各自的映射，例如任务不存在在 HTTP+JSON 中对应 404。监控应保留绑定和各层结果。

## 5 断流、重试与持久化

### Q24 已经拿到了一个任务号，想接着看进度，为什么不再发一次流式消息？

**标准答案**：再次发送消息是在提供新的输入，可能启动新的工作或改变已有任务。只需要观察时可以查询 `GetTask`；对尚未终结且支持流式的任务，使用 `SubscribeToTask` 获取当前快照与后续变化。

**追问**：订阅能否找回断线期间所有提示？——不能保证。应以当前快照和产物恢复视图，需要逐条审计时另约事件留存与重放机制。

### Q25 产物事件已经有 `lastChunk: true`，前台为什么还不能把任务标为完成？

**标准答案**：它只描述这一份产物分块的结束。任务还可能交付其他产物或在后续阶段失败。应等待终态事件，或另行回查任务状态。

**追问**：如果两次都收到带相同 `artifactId` 的数据，是否直接拼接？——还要查看 `append`。不能把整份替换当作增量，发生重复或缺片且无法判断时，重新取可用快照或完整产物。

### Q26 断开 SSE 是不是就等于取消远端工作？

**标准答案**：取决于协议及其作用范围。本机断开 A2A 事件流后，远端任务仍完成了。MCP `2026-07-28` 的 Streamable HTTP 则要求把客户端断开该请求的 SSE 响应流视为取消这次请求。二者不能混为一谈。

**追问**：MCP 使用 stdio 时如何取消其中一个请求？——向服务端发送引用对应请求号的 `notifications/cancelled`，而不是为了取消一项请求关掉整个共享进程。

### Q27 调用方重发了相同 `messageId`，为什么出现两个待补充任务？

**标准答案**：A2A 允许服务端按消息编号检测重复，但没有强制 `SendMessage` 幂等。本例对同一消息连续发送两个 RPC 请求，服务创建了两项工作。这是测试版本的行为，不代表所有服务都会重复创建。

**追问**：如果原请求可能已经触发外部写入呢？——要用独立的业务操作号和回执核对结果，并由执行端保证同一操作不会被重复兑现。不能只改 RPC 请求号就认为可以安全重试。

### Q28 发送后超时，有任务号和没有任务号，恢复步骤有什么区别？

**标准答案**：已经拿到任务号就先回查任务，必要时恢复订阅。没有拿到任务号时，客户端可能无法区分「对方没收到」和「对方已受理但响应丢失」。需要约定按操作号核查、请求去重或人工对账。

**追问**：轮询达到上限可以把任务标为失败吗？——不能。轮询耗尽说明本地不再等待。业务记录要能表示远端结果未知，并给出后续核查入口。

### Q29 服务重启前能回查，重启后得到 `-32001`，能确定是什么原因吗？

**标准答案**：在本章对照中，地址、任务编号和客户端条件保持不变，唯一服务进程使用内存存储，重启后旧记录消失。一般部署中，还要检查身份、租户、路由和保留期限，不能只凭错误码断言任务从未存在。

**追问**：把任务号写到磁盘就能恢复吗？——不能。客户端只保存了引用，还要有服务端可恢复的状态、执行进度、产物和必要的业务回执。

## 6 跨组织授权与联调定位

### Q30 如何区分「商户拒绝当前调用凭据」和 `AUTH_REQUIRED`？

**标准答案**：前者发生在进入商户服务的认证边界，调用方没有满足该入口的要求。后者发生在处理已建立的工作时，远端还需要进一步授权，例如访问特定下游服务。后者需要保留任务身份，让授权结果能回到原工作。

**追问**：可以在普通聊天里让用户发访问令牌吗？——默认应走带外授权流程。若双方没有另行约定安全的带内机制，不能把聊天、任务历史和日志当成凭据传输通道。

### Q31 平台已有访问商户的令牌，为什么不能直接交给远端 MCP 账本？

**标准答案**：平台到商户与商户到账本是两段授权。前一令牌的目标受众和权限可能不包括账本。MCP HTTP 服务端要验证收到的令牌是否专门签发给自己，调用方须取得适用于目标资源的权限。

**追问**：本机程序连通是否证明远程授权正确？——没有。本机 MCP 使用 stdio，A2A 只监听回环地址，没有实测远程 OAuth、TLS 或租户隔离。

### Q32 接收商户推送后，为什么还要核对当前任务和业务状态？

**标准答案**：通知可能重复或迟到，接收方还要确认来源、任务归属以及本地是否已处理。关键状态可以回查确认，通知不能直接代替付款授权或账本回执。

**追问**：发送推送的一方有哪些责任？——确认支持该能力并限制回调目的地，使用约定的认证方式，控制外发内容。不能仅凭请求中出现一个地址就发送受保护数据。

### Q33 原始 `help` 请求没有任务号，为什么 Python 执行器中却能读到 `task_id`？

**标准答案**：本章 SDK 构造 `RequestContext` 时可能生成并回填标识。执行器拿到的消息并非原始 HTTP 请求的逐字段副本。示例用这个处理器提供的 `current_task` 区分已有任务和新交互。

**追问**：怎样证明 `help` 最终没有要求客户端追踪任务？——检查实际响应是 `result.message`，消息没有 `taskId`，而不是只看服务端运行时对象里某个内部字段。

### Q34 主探针产生 17 条 JSONL 记录，能推断平台发了 17 个委派请求吗？

**标准答案**：不能。按这次运行的 RPC 请求号分组，共 14 个请求，其中 13 次普通调用各一条，流式调用四条。查询和取消也是请求，却不是新的委派；发现卡片的 GET 也不在这个文件里。

**追问**：怎样跨到 MCP 一侧确认实际工具负载？——按上层任务、调用尝试和下层连接范围关联工具请求，区分目录查询与 `tools/call`。本例只有 B、C、A 三次实际账本查询，不能按事件条数推算。

## 实战复盘

（由用户补充：一次真实联调中，哪个编号关联错了、哪个状态被误读、最后用哪一侧的报文或回执确认原因，以及答不上来的点。）
