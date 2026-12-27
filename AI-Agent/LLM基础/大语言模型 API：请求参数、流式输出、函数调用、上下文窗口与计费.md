---
uid: 2026-12-27-0005
title: 大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费
type: concept
domain: AI-Agent
stack: llm
topic: LLM基础/API调用
status: seed
created: 2026-12-27
updated: 2026-12-27
source:
  - 用户指派：自检清单阶段三 P0「LLM API：调用参数、流式、函数调用、上下文窗口与计费」（2026-12-27 选定专题，新建 AI-Agent/LLM基础/ 目录）；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
  - 本机实测环境：Python 3.14.10（tiktoken 0.14.0、jsonschema 4.26.0，独立 venv）、OpenJDK 25.0.4.1、Jackson 2.23.1；实验程序为 ~/.local/share/kb-lab/llm/ 下的 llm_lab.py（tiktoken 计数、按官方文档格式搭的本地 SSE 与工具调用 mock 服务、客户端解析器、成本计算）与 java/LlmClient.java。环境里没有任何厂商 API key，也没有本地模型运行时，因此「模型行为」类结论全部引自官方文档，未对真实模型实测
  - OpenAI openai-python v3.76.1（2026-12-23 发布）类型定义：chat_completion_create_params.py、chat_completion_chunk.py、chat_completion_stream_options_param.py、chat_completion_message_tool_call.py、completion_usage.py、shared/error_object.py https://github.com/openai/openai-python/tree/main/src/openai/types
  - OpenAI OpenAPI 规范 openapi.yaml（仓库 openai/openai-openapi，2026-12-23 提交，version 2.3.0：Chat Completions 端点与 SSE 响应描述、developer / system / tool 消息 schema、FunctionObject、ChatCompletionMessageToolCall、JSON mode 的空白流警告、错误响应）https://github.com/openai/openai-openapi/blob/master/openapi.yaml
  - OpenAI 文档 Function calling（五步流程、deadline 与最大调用次数、strict 模式规则、parallel_tool_calls、工具定义计入上下文并按输入计费、建议少于 20 个函数、tool search、工具输出约定、流式工具调用）https://developers.openai.com/api/docs/guides/function-calling
  - OpenAI 文档 Streaming responses（Chat Completions 的 delta 字段、按 index 跟踪 choice、finish_reason 处理、include_usage、中断流）https://developers.openai.com/api/docs/guides/streaming-responses
  - OpenAI 文档 Prompt caching（前缀匹配、1,024 token 最小可缓存前缀、30 分钟写入 1.25 倍与 12 小时写入 2.5 倍、0.1 倍与 0.05 倍读取价、cached_tokens 按 128 向下取整、in_memory 与 24h 有效期、prompt_cache_key 路由）https://developers.openai.com/api/docs/guides/prompt-caching
  - OpenAI 文档 Pricing（gpt-6.3-astra、gpt-6.2-sol、gpt-6.1-terra、gpt-6-luna 的 Standard / Fast / Ultrafast / Batch 价目，Short 与 Long 的 272,000 输入 token 分界）https://developers.openai.com/api/docs/pricing
  - OpenAI 文档 Conversation state（上下文窗口包含输入、输出与推理 token；超限可能被截断；Response 对象默认保存 30 天；previous_response_id 链上历史仍按输入计费）https://developers.openai.com/api/docs/guides/conversation-state
  - OpenAI 文档 Compaction（context_management 与 compact_threshold、加密的 compaction item、独立的 /responses/compact）https://developers.openai.com/api/docs/guides/compaction
  - OpenAI 文档 Structured Outputs（支持的 JSON Schema 子集与关键字、5,000 属性与 10 层嵌套上限、枚举上限、不支持的组合关键字、refusal 与不完整响应处理）https://developers.openai.com/api/docs/guides/structured-outputs
  - OpenAI 文档 Text generation（推荐新项目用 Responses；输出数组不一定只有文本项；developer 与 user 消息的优先级）https://developers.openai.com/api/docs/guides/text
  - OpenAI 帮助中心 Understanding and counting tokens（1 token 约 4 字符、约四分之三词；输入 / 输出 / 缓存输入 / 推理四类 token；tiktoken 与 Responses 输入计数 API；Chat Completions 用 max_completion_tokens）https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them
  - tiktoken README 与 tiktoken/model.py（BPE、每 token 约 4 字节、o200k_base 与 cl100k_base 的模型前缀映射、encoding_for_model 未识别模型抛 KeyError）https://github.com/openai/tiktoken
  - anthropic-sdk-python v2.25.0（2026-12-22 发布）类型定义：message_create_params.py（max_tokens 必填、顶层 system、thinking 的 budget_tokens 与 adaptive、tools 的 input_schema、tool_result 示例）、usage.py（cache_creation_input_tokens 与 cache_read_input_tokens）、stop_reason.py、raw_message_stream_event.py、tool_choice_param.py、output_config_param.py；v0.40.0 的 message_create_params.py（temperature 默认 1.0、范围 0.0 到 1.0）https://github.com/anthropics/anthropic-sdk-python/tree/main/src/anthropic/types
  - DeepSeek API 文档 Models & Pricing（deepseek-flash 与 deepseek-v4-pro、1M 上下文与 384K 最大输出、峰谷价、缓存命中与未命中价、并发上限）https://api-docs.deepseek.com/quick_start/pricing
  - DeepSeek API 文档 Tool Calls（OpenAI 格式工具调用示例、strict 模式 Beta 与支持的 schema 类型、延迟加载在三套协议下的差异、插入工具调用的配对规则）https://api-docs.deepseek.com/guides/tool_calls
  - DeepSeek API 文档 Context Caching（缓存前缀单元、完全匹配才命中、秒级构建、几小时到几天清理、prompt_cache_hit_tokens 与 prompt_cache_miss_tokens）https://api-docs.deepseek.com/guides/kv_cache
  - DeepSeek API 文档 Token & Token Usage（1 个英文字符约 0.3 token、1 个中文字符约 0.6 token、离线分词器包）https://api-docs.deepseek.com/quick_start/token_usage
related:
  - "[[大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费（面试题）]]"
tags:
  - domain/AI-Agent
  - stack/llm
  - type/concept
  - status/seed
---

# 大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费

> 这篇笔记讲清一次大语言模型 API 调用从请求到账单的全过程：请求体里每个参数管什么、token 怎么数、流式输出在线上长什么样、函数调用怎样把「动手」交回给应用、上下文窗口为什么会被多轮对话吃光、账单上的输入与输出与缓存各算什么钱。参数语义以 OpenAI 官方 SDK 的类型定义与 OpenAPI 规范为准，并对照 Anthropic Messages 与 DeepSeek 两套协议。本机没有厂商 API key，所以凡是标「本机实测」的都是客户端侧的东西：tiktoken 的真实分词计数、对着官方文档格式搭的本地 SSE 与工具调用 mock 服务、客户端解析器与成本计算；模型行为（是否决定调用工具、温度对输出的影响）只写官方文档口径。

## 1. 边界：三套协议与版本坐标

### 1.1 这篇笔记解决什么问题

写一个调用大模型的程序，真正会出错的地方几乎都不在「提示词写得好不好」，而在协议层：流式输出读到一半连接断了，程序把半截文本当成完整回答；模型返回的 `arguments` 是字符串而不是对象，直接 `obj["location"]` 报错；多轮对话每轮都把全部历史重发一遍，十轮之后输入 token 涨了二十多倍，账单比预期高一个数量级；工具定义每次请求都重新计费，却没人注意它占了一千多个 token。这些问题只要把协议弄清楚一次，就不会再犯。

### 1.2 三套协议族

目前业界并行的三套接口，这篇笔记以第一套为主线，另外两套做对照：

| 协议族 | 代表 | 特征 | 谁在用 |
|---|---|---|---|
| OpenAI Chat Completions | `POST /v1/chat/completions`，`messages` 数组、`tool_calls`、`data: [DONE]` | 事实上的兼容标准：DeepSeek 等厂商提供同形状接口 | 绝大多数 SDK 与框架 |
| OpenAI Responses | `POST /v1/responses`，`input` 数组、语义化流式事件、`previous_response_id` | OpenAI 官方推荐新项目使用；推理模型表现更好 | OpenAI 自家新功能（后台模式、压缩、多 Agent） |
| Anthropic Messages | `POST /v1/messages`，顶层 `system`、内容块、`tool_use` / `tool_result` | `max_tokens` 必填、流式按 `event:` 分发语义事件 | Claude 系列；DeepSeek 也提供 Anthropic 格式的 base URL |

OpenAI 在 Chat Completions 的接口描述里写得很直白：「Starting a new project? We recommend trying Responses」。但 Chat Completions 仍是整个兼容生态的公共语言，DeepSeek 的定价页同时列出 OpenAI 格式的 `https://api.deepseek.com` 与 Anthropic 格式的 `https://api.deepseek.com/anthropic` 两个 base URL，并把 Responses API 与 Anthropic API 列为支持的特性。写客户端时理解 Chat Completions 的形状，迁移到任何一家都只是改 base URL 与模型名。

### 1.3 版本坐标与实测边界

这篇笔记的事实全部带日期：OpenAI 侧以 openai-python v3.76.1（2026-12-23 发布）的类型定义、OpenAPI 规范 2.3.0（2026-12-23 提交）与当日抓取的官方指南和定价页为准；Anthropic 侧以 anthropic-sdk-python v2.25.0（2026-12-22 发布）的类型定义为准；DeepSeek 侧以 2026-12-27 抓取的 API 文档为准。模型名、价格与参数支持范围是这篇笔记里最容易过期的部分，引用时请回到来源核对。

实测边界：本机 Python 3.14.10 上用 tiktoken 0.14.0 做真实分词计数；用 Python 标准库 `http.server` 搭了一个本地服务，按官方文档给出的线上格式输出 SSE 帧并模拟工具调用循环；客户端解析器用 Python 标准库 `http.client` 与 Java 25 的 `java.net.http.HttpClient` + Jackson 2.23.1 各写了一遍。mock 返回的 `usage` 数字是示例值，不是任何真实模型的计费数据。

## 2. 一次非流式调用的完整往返

```mermaid
flowchart LR
    app[应用代码] -->|POST /v1/chat/completions<br/>JSON 请求体| api[模型服务]
    api -->|stream 缺省或 false| nr[一个 JSON 响应体<br/>choices 与 usage 一次性返回]
    api -->|stream: true| sse[text/event-stream<br/>多个 chat.completion.chunk]
    sse -->|"data: [DONE]"| done[流结束]
    classDef client fill:#dbeafe,stroke:#1d4ed8,color:#111
    classDef server fill:#fef3c7,stroke:#b45309,color:#111
    classDef stream fill:#dcfce7,stroke:#15803d,color:#111
    class app,done client
    class api,nr server
    class sse stream
```

### 2.1 请求体

最小请求只有 `model` 与 `messages` 两个字段（两者在类型定义里都是 `Required`）：

```json
{
  "model": "gpt-6.2-sol",
  "messages": [
    {"role": "developer", "content": "你是一个天气助手。"},
    {"role": "user", "content": "杭州天气怎么样？"}
  ]
}
```

OpenAPI 规范里的示例已经用 `developer` 角色写系统指令。类型定义的说明是：「On current reasoning models, `developer` messages replace `system` messages」，而 `system` 消息的说明是「Use `developer` messages for instructions on current reasoning models」。兼容接口（DeepSeek 等）仍普遍使用 `system`，写跨厂商客户端时两者都要能发出。

### 2.2 响应体

非流式响应的骨架：

```json
{
  "id": "chatcmpl-...",
  "object": "chat.completion",
  "created": 1796150000,
  "model": "gpt-6.2-sol",
  "choices": [{
    "index": 0,
    "finish_reason": "stop",
    "message": {"role": "assistant", "content": "杭州今天晴，24°C。", "refusal": null, "tool_calls": []}
  }],
  "usage": {
    "prompt_tokens": 21,
    "completion_tokens": 8,
    "total_tokens": 29,
    "prompt_tokens_details": {"cached_tokens": 0, "cache_write_tokens": 0},
    "completion_tokens_details": {"reasoning_tokens": 0}
  }
}
```

`finish_reason` 有五个取值：`stop`（自然停止或命中停止序列）、`length`（达到 token 上限）、`content_filter`（内容被过滤）、`tool_calls`（模型要调工具）、`function_call`（已弃用的旧函数调用）。`usage` 的三个整数是计费依据，两个 `details` 对象是拆分：`cached_tokens` 是命中缓存的输入，`reasoning_tokens` 是推理模型看不见的思考开销，二者都计在总数里。

### 2.3 消息数组的五种角色

| 角色 | 谁写 | 内容形态 | 要点 |
|---|---|---|---|
| `system` / `developer` | 应用 | 字符串或文本块 | 开发者指令，优先级高于用户消息；推理模型用 `developer` |
| `user` | 应用（代用户） | 字符串或内容块（文本、图片、文件、音频） | 用户输入 |
| `assistant` | 模型 | `content` 可为 `null`；可带 `tool_calls` | 由模型生成，应用在下一轮原样追加回历史 |
| `tool` | 应用 | 字符串或文本块，必带 `tool_call_id` | 工具执行结果，必须紧跟在对应的 `assistant` 消息之后 |

Anthropic Messages 只允许 `user` 与 `assistant` 两种角色，系统指令走顶层 `system` 参数，工具结果以 `tool_result` 内容块装在 `user` 消息里；连续同角色消息会被合并成一轮；单次请求最多 100,000 条消息。

## 3. 请求参数：按用途分组

Chat Completions 的参数有二十多个，按用途分五组理解比按字母序背更有效：

| 组 | 参数 | 取值范围 | 注意 |
|---|---|---|---|
| 身份与指令 | `model`、`messages` | 必填 | 不同模型支持的参数不同，推理模型尤其 |
| 采样 | `temperature`（0 到 2）、`top_p`（概率质量比例，0.1 表示只看前 10%）、`presence_penalty` / `frequency_penalty`（-2.0 到 2.0）、`seed`、`logit_bias`（-100 到 100）、`logprobs` / `top_logprobs`（0 到 20） | 均可选 | 官方建议 `temperature` 与 `top_p` 二选一调整，不要同时改 |
| 长度与输出形态 | `max_completion_tokens`、`stop`（最多 4 个序列）、`n`、`response_format`、`verbosity` | 均可选 | `max_tokens` 已弃用；`n` 新模型会拒绝显式传入 |
| 推理与工具 | `reasoning_effort`（`none` / `minimal` / `low` / `medium` / `high` / `xhigh` / `max`）、`tools`、`tool_choice`、`parallel_tool_calls` | 均可选 | 工具相关见第 6 节 |
| 服务与缓存 | `service_tier`（`auto` / `default` / `flex` / `scale` / `priority` / `fast`）、`prompt_cache_key`、`prompt_cache_options`、`store`、`safety_identifier`（不超过 128 字符）、`metadata`（16 对，键 64、值 512 字符） | 均可选 | `prompt_cache_key` 取代了 `user` 字段；缓存见第 9 节 |

### 3.1 采样参数

`temperature` 越高输出越随机，越低越集中；`top_p` 是核采样，只从累计概率质量前 `top_p` 的候选里取；两个 `penalty` 按新 token 是否已在上下文出现（`presence`）或出现频率（`frequency`）做惩罚，正值抑制重复、鼓励换话题。`seed` 仍是 Beta：官方只承诺「best effort」，确定性「not guaranteed」，要用响应里的 `system_fingerprint` 监控后端配置是否变了。

Anthropic 当前 SDK 的参数定义里已经没有 `temperature`、`top_p`、`top_k`：v0.40.0 时代 `temperature` 的说明是「Defaults to 1.0. Ranges from 0.0 to 1.0」，而 v2.25.0 的 `MessageCreateParamsBase`（含 beta 版文件）里三者都不存在。当前 Claude 模型是否接受这些参数，以 Anthropic 文档为准；写跨厂商客户端时不要假设采样参数一定可用。

### 3.2 长度、停止与输出形态

- `max_completion_tokens` 是生成上限，「including visible output tokens and reasoning tokens」，推理 token 也算在里面；`max_tokens` 已弃用且与 o 系列不兼容。
- `stop` 最多 4 个序列，返回的文本不包含停止序列；部分新模型（规范点名 `gpt-6.3-astra` 与 `gpt-6-luna`）不支持，要省略。
- `n` 新模型会拒绝显式传入，连 `n=1` 也不行；支持时所有 choice 的生成 token 都计费。
- `response_format`：`{"type": "json_schema", "json_schema": {...}}` 启用结构化输出，保证匹配你给的 schema；`{"type": "json_object"}` 是旧的 JSON 模式，只保证是合法 JSON。规范对 JSON 模式有一条警告：必须同时在消息里明确要求模型输出 JSON，否则模型可能「generate an unending stream of whitespace until the generation reaches the token limit」，表现为请求卡住。
- `verbosity`（`low` / `medium` / `high`，默认 `medium`）约束回答的详略。

### 3.3 推理与结构化输出

`reasoning_effort` 控制推理模型花多少力气思考，越低越快、推理 token 越少。结构化输出（strict 模式）只支持 JSON Schema 的一个子集：类型支持 `string` / `number` / `boolean` / `integer` / `object` / `array` / `enum` / `anyOf`；字符串可用 `minLength` / `maxLength` / `pattern` / `format`（`date-time`、`time`、`date`、`duration`、`email`、`hostname`、`ipv4`、`ipv6`、`uuid`）；数字可用 `multipleOf` / `maximum` / `exclusiveMaximum` / `minimum` / `exclusiveMinimum`；数组可用 `minItems` / `maxItems`。不支持组合关键字 `allOf`、`not`、`dependentRequired`、`dependentSchemas`、`if` / `then` / `else`。上限：根 schema 与每个定义各 5,000 个属性、最多 10 层嵌套、所有枚举值（含 `null`）合计 1,000 个、字符串类内容合计 120,000 个码点。根必须是 `object`，`additionalProperties` 必须为 `false`，所有字段必须出现在 `required` 里，可选字段靠 `null` 表达。

DeepSeek 的 strict 模式（Beta，需要 `base_url` 指向 `/beta`）子集更窄：明确不支持 `minLength`、`maxLength`、`minItems`、`maxItems`，字符串 `format` 只支持 `email`、`hostname`、`ipv4`、`ipv6`、`uuid`；支持 `$ref` 与 `$def`。同一份 schema 换厂商可能就被拒，这是「兼容接口」最常见的坑之一。

## 4. token：计费与窗口的基本单位

### 4.1 BPE 与编码

模型不读字符，读 token。tiktoken 的 README 把字节对编码（BPE）概括为三件事：把文本转成 token、压缩文本（「each token corresponds to about 4 bytes」）、让常见词成为一个 token 而罕见词被拆开。OpenAI 帮助中心给的英文估算是「1 token is approximately 4 characters」「approximately three-quarters of a word」。编码随模型代际变化：`cl100k_base` 对应 GPT-4 与 GPT-3.5，`o200k_base` 对应 GPT-4o、GPT-4.1、GPT-5 及 o 系列。DeepSeek 文档给自己的口径是「1 English character ≈ 0.3 token」「1 Chinese character ≈ 0.6 token」，并提醒不同模型分词方法不同、以 `usage` 返回为准。

### 4.2 本机实测：字符数与 token 数

用 tiktoken 0.14.0 对六段样本分别以两种编码计数：

| 样本 | 字符数 | o200k token | o200k 每字符 | cl100k token | cl100k 每字符 |
|---|---|---|---|---|---|
| 英文句子（Tokenization splits text into pieces...） | 76 | 13 | 0.171 | 13 | 0.171 |
| 中文句子（分词把文本切成模型能处理的最小单元...） | 35 | 28 | 0.800 | 39 | 1.114 |
| 中英混排（HashMap 的扩容阈值是 capacity * loadFactor，默认 0.75。） | 45 | 20 | 0.444 | 19 | 0.422 |
| JSON（一个 get_weather 工具定义） | 192 | 39 | 0.203 | 38 | 0.198 |
| Java 代码（public static long sum...） | 89 | 31 | 0.348 | 31 | 0.348 |
| 缩进代码（if (x > 0) { return x * 2; }） | 45 | 18 | 0.400 | 18 | 0.400 |

三条结论：英文在这句样本里约 5.8 字符一个 token，比官方「4 字符」的估算更省；中文在 o200k 下约 0.8 token 一字、在 cl100k 下约 1.1 token 一字，同样内容的中文换一代编码就贵 40%；代码与 JSON 的 token 密度介于两者之间，缩进和空格都计入。那句中文被 o200k 切成 28 个片段：`分 / 词 / 把 / 文本 / 切 / 成 / 模型 / 能 / 处理 / 的 / 最 / 小 / 单 / 元 / ， / 分 / 词 / 方式 / 直接 / 决定 / 计 / 费 / 与 / 上下 / 文 / 占 / 用 / 。`，常见词成词、单字成 token。

### 4.3 特殊 token 与 tiktoken 的版本边界

空格与大小写会改变 token：`red` 是 `[1291]`，`Red` 是 `[7805]`，` red`（带前导空格）是 `[3592]`，`RED` 是 `[9935]`。帮助中心也强调这一点，并提醒「Token IDs also depend on the encoding. Do not assume that an example token ID applies to every model」。

文本里出现特殊 token 的字面量时，tiktoken 默认抛 `ValueError`（`Encountered text corresponding to disallowed special token`）；传 `allowed_special="all"` 则把它编成一个 token（`hello <|endoftext|> world` 变成 4 个 token）；用 `encode_ordinary` 则当普通文本处理（同一句变成 9 个 token，解码后原样还原）。

版本边界：tiktoken 0.14.0 的 `model.py` 只映射到 `gpt-5` 前缀，`encoding_for_model("gpt-5")` 与 `encoding_for_model("gpt-4o")` 都返回 `o200k_base`，但 `encoding_for_model("gpt-6.3-astra")` 抛 `KeyError: Could not automatically map gpt-6.3-astra to a tokeniser. Please use tiktoken.get_encoding to explicitly get the tokeniser you expect.`。新模型名出来后，分词器库往往滞后，要么显式指定编码，要么改用厂商的计数接口。

### 4.4 为什么 tiktoken 只是估算

帮助中心的说法：「A plain-text token count does not necessarily include all tokens in an API request. Message structure, tools, schemas, images, and files can affect the full input count.」消息角色与边界、工具定义、图片都有各自的 token 开销。OpenAI 为此提供了 Responses 的输入计数接口 `POST /v1/responses/input_tokens`，接受消息、图片、文件、工具与对话，「is free and does not consume your model's normal inference quota」，计数包含请求结构用的格式 token。没有这个接口的厂商，只能拿上一轮 `usage.prompt_tokens` 反推固定部分的开销。

## 5. 流式输出：SSE 帧与增量拼接

### 5.1 为什么流式

默认情况下服务端生成完整个输出才返回一个 HTTP 响应；长输出时用户要盯着空白等。流式让应用在模型继续生成的同时就开始处理开头部分。代价是内容审核更难：官方提醒「streaming the model's output in a production application makes it more difficult to moderate the content of the completions, as partial completions may be more difficult to evaluate」。

### 5.2 线上格式

Chat Completions 的流式走 server-sent events（SSE），`Content-Type: text/event-stream`。OpenAPI 规范对响应的描述：成功帧是一个 JSON 的 chunk 对象；正常结束时最后一帧是字面量 `data: [DONE]`，「The final frame ends with a blank line. [DONE] is literal text, not a JSON chunk, and this frame has no event: done field」；流开始后如果出错，某个 data 帧里可能是一个带 `error` 字段的 JSON 对象；「An interrupted stream may end without the marker」。

一个完整流的形状：

```
: keep-alive comment

data: {"id":"chatcmpl-mock","object":"chat.completion.chunk","created":1700000000,"model":"mock","choices":[{"index":0,"delta":{"role":"assistant","content":""},"finish_reason":null}]}

data: {...,"choices":[{"index":0,"delta":{"content":"今天"},"finish_reason":null}]}

data: {...,"choices":[{"index":0,"delta":{"content":"晴。"},"finish_reason":null}]}

data: {...,"choices":[{"index":0,"delta":{},"finish_reason":"stop"}]}

data: {...,"choices":[],"usage":{"prompt_tokens":21,"completion_tokens":6,"total_tokens":27}}

data: [DONE]

```

要点：所有 chunk 共享同一个 `id` 与 `created`；首帧 `delta.role` 为 `assistant`；文本在 `delta.content` 里按片累加；带 `finish_reason` 的那一帧 `delta` 通常为空；设了 `stream_options.include_usage` 后，`[DONE]` 之前多出一帧 `choices` 为空数组、`usage` 为整次请求统计的 chunk，其余帧的 `usage` 为 `null`；以冒号开头的行是 SSE 注释，解析器必须忽略。规范还提到一个默认开启的 `obfuscation` 字段，用来把帧大小填均匀以缓解侧信道攻击，`stream_options.include_obfuscation` 设为 `false` 可关掉省带宽。

### 5.3 客户端解析要点

1. 按字节读，缓冲到出现空行再切帧，不能假设一次 `read` 恰好是一帧；`data:` 后可以有一个可选空格，多行 `data:` 要拼接。
2. 忽略注释行与 `event:` 行，只认 `data:`。
3. `delta.content` 可能是 `null`（首帧、结束帧、工具调用帧），直接 `+=` 之前要判空。
4. 不要硬索引 `choices[0]`：usage 帧的 `choices` 是空数组，官方示例建议遍历 `chunk.choices`；多 choice 时按 `index` 分别跟踪。
5. `finish_reason` 不是 `null` 才算这个 choice 结束；`stop`、`length`、`content_filter` 各自处理，`tool_calls` 则把控制权交回应用的工具循环。
6. `[DONE]` 是唯一可靠的正常结束标记；迭代器结束但没收到它、也没收到 `finish_reason`，就是中断，已拼接的文本只能算不完整结果，而且「An interrupted stream may omit the usage chunk」，这时拿不到 token 用量。
7. 帧里的 JSON 对象若带 `error` 字段，是服务端在流中报错，按错误处理而不是按 chunk 累加。

### 5.4 本机实测：正常、错误帧、截断、工具调用分片

本地服务按上面的格式拼帧，并以每 5 字节一块、带 chunked 编码写出；客户端每次 `read(7)` 读任意大小的字节块喂给同一个解析器（解析器按 `\n\n` 切帧，处理多行 `data:`，忽略冒号注释与 `event:`）。四种场景的结果：

| 场景 | 服务端脚本 | 客户端解析结果 |
|---|---|---|
| 正常结束 | 注释行 + role 帧 + 3 个 content 帧 + stop 帧 + usage 帧 + `[DONE]` | 6 个 chunk，`role=assistant`，`finish=stop`，`done=true`，文本 `今天杭州晴。`，usage 帧被捕获 |
| 流中错误帧 | role 帧 + `{"error":{"message":"The server had an error","type":"server_error","param":null,"code":null}}` 然后断开 | 1 个 chunk，`error` 对象被单独取出，`finish=None`，`done=false`，`truncated=true` |
| 流被截断 | role 帧 + 1 个 content 帧然后断开，无终止块 | 2 个 chunk，文本 `今天杭州`，无 `finish_reason`、无 usage、无 `[DONE]`，`truncated=true` |
| 流式工具调用 | 首帧带 `tool_calls[0]` 的 `id` 与 `name`，后三帧各带一段 `arguments`，再一帧 `finish_reason=tool_calls` | 5 个 chunk，`tool_calls[0]` 拼成 `{"id":"call_1","name":"get_weather","arguments":"{\"location\":\"Hangzhou\"}"}`，`json.loads` 得到 `{"location": "Hangzhou"}` |

一个实现细节：Python 的 `http.client` 在连接被切断时会抛 `IncompleteRead`，异常对象的 `partial` 里带着断开前已经收到的半截字节；第一版解析器直接丢弃了它，错误帧场景只拿到 role 帧、错误对象丢了，把 `partial` 也喂进解析器后才拿到错误帧。真实网络里任何一次断连都可能把最后一帧留在最后一次读取里。

### 5.5 Anthropic 的语义事件流

Messages API 的流式每个事件带 `event:` 名，SDK 定义了六种：`message_start`（含 `usage.input_tokens`）、`content_block_start`、`content_block_delta`（文本是 `text_delta`，工具参数是 `input_json_delta` 的 `partial_json`）、`content_block_stop`、`message_delta`（含 `stop_reason` 与 `usage.output_tokens`）、`message_stop`，另外还有 `ping`。本机按这个格式拼了 8 个事件，解析结果：文本 `你好！`、`stop=end_turn`、`input_tokens=12`、`output_tokens=5`。与 Chat Completions 的差别：输入与输出用量分在两个事件里而不是一帧；工具参数的增量字段叫 `partial_json`；结束原因在 `message_delta` 里，取值有 `end_turn`、`max_tokens`、`stop_sequence`、`tool_use`、`pause_turn`、`refusal`、`model_context_window_exceeded`、`schema_enforcement_failed`。

### 5.6 Java 实现

Java 25 的 `java.net.http.HttpClient` 用 `BodyHandlers.ofLines()` 把响应体变成一行一个的 `Stream<String>`：空行切帧，`data:` 行去掉前缀后拼接，`[DONE]` 结束，以冒号开头的行与 `event:` 行跳过。本机 LlmClient.java 对同一个 mock 服务解析出 `chunks=4`、`finish=stop`、`done=true`、文本 `杭州今天晴。`，并拿到了 usage 帧。`ofLines()` 的一个隐患是它拿不到连接中断时的半截字节，所以判断「是否正常结束」只能靠有没有见到 `[DONE]`，见不到就按中断处理。

## 6. 函数调用：模型怎么「动手」

### 6.1 五步流程

```mermaid
flowchart TD
    s1[1. 请求：messages + tools] --> s2[2. 响应：finish_reason=tool_calls<br/>message.tool_calls 带 id 与 arguments]
    s2 --> s3{3. 本地校验 arguments}
    s3 -->|合法| run[执行函数，得到结果字符串]
    s3 -->|非法 JSON 或不符合 schema| err[不执行，把错误文本作为结果]
    run --> s4[4. 再请求：原样追加 assistant 消息<br/>再追加 role=tool 且 tool_call_id 对应的消息]
    err --> s4
    s4 --> s5{5. 响应}
    s5 -->|finish_reason=tool_calls| s2
    s5 -->|finish_reason=stop| fin[最终答复]
    classDef req fill:#dbeafe,stroke:#1d4ed8,color:#111
    classDef resp fill:#fef3c7,stroke:#b45309,color:#111
    classDef act fill:#dcfce7,stroke:#15803d,color:#111
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#111
    class s1,s4 req
    class s2,s5 resp
    class run,fin act
    class err bad
```

官方指南把工具调用定义为「a multi-step conversation between your application and a model」的五步：带着工具发请求；收到模型的工具调用；在应用侧执行代码；带着工具输出再发一次请求；收到最终答复或更多工具调用。模型本身不执行任何函数，它只产出「想调什么、参数是什么」。

### 6.2 定义工具

```json
{
  "type": "function",
  "function": {
    "name": "get_weather",
    "description": "Get weather of a location, the user should supply a location first.",
    "strict": true,
    "parameters": {
      "type": "object",
      "properties": {"location": {"type": "string", "description": "The city and state, e.g. San Francisco, CA"}},
      "required": ["location"],
      "additionalProperties": false
    }
  }
}
```

`name` 只能是 `a-z`、`A-Z`、`0-9`、下划线与短横线，最长 64；`description` 是模型判断「何时调用、怎么传参」的唯一依据；`parameters` 是 JSON Schema 对象，省略则等于无参函数。`tool_choice` 四种取值：`none`（不调）、`auto`（模型自己决定）、`required`（必须调）、指定某个函数；没有工具时默认 `none`，有工具时默认 `auto`。

### 6.3 响应里的 tool_calls 与回传格式

模型的响应把 `finish_reason` 设为 `tool_calls`，`message.content` 为 `null`，`tool_calls` 是数组，每项 `{"id": "call_...", "type": "function", "function": {"name": "get_weather", "arguments": "{\"location\":\"Hangzhou\"}"}}`。注意 `arguments` 是 JSON 字符串而不是对象，类型定义里紧接着一句警告：「the model does not always generate valid JSON, and may hallucinate parameters not defined by your function schema. Validate the arguments in your code before calling your function」。

回传时把这条 `assistant` 消息原样追加进历史，然后每个 `tool_call` 对应一条 `{"role": "tool", "tool_call_id": "call_...", "content": "..."}`，必须紧跟在对应的 `assistant` 消息之后，`id` 一一配对。DeepSeek 文档对 Chat Completion 格式的描述是服务端会校验配对并拒绝重复 id，但不校验调用是否由模型生成、工具是否在 `tools` 里声明过。工具输出的格式由你定（JSON、错误码、纯文本都行），官方建议无返回值的函数返回一个表示成功或失败的字符串（如 `"success"`）。

### 6.4 strict 模式

`strict: true` 让函数调用「reliably adhere to the function schema, instead of being best effort」，底层就是结构化输出，因此规则相同：每个对象的 `additionalProperties` 必须为 `false`；所有字段必须进 `required`；可选字段保留在 `required` 里并把 `"null"` 加进 `type` 数组（枚举字段把 `null` 加进 `enum`）。schema 不合规时请求会被拒绝并说明缺什么约束。默认值因接口而异：「Chat Completions requests remain non-strict by default」；Responses 省略 `strict` 时会尝试把 schema 规范化成 strict，不行就退回非 strict，响应里的工具会显示 `strict: false`。指南建议始终开启 strict，但注意它的限制：部分 JSON Schema 特性不可用；微调模型首次请求要额外处理 schema；schema 会被缓存以提升性能。

### 6.5 并行调用

一次响应可以包含多个 `tool_call`，`parallel_tool_calls: false` 则「ensures exactly zero or one tool is called」。开启时应用必须为每个 `call.id` 各回一条 `tool` 消息，一条都不能少。

### 6.6 工具定义的 token 成本与延迟加载

官方把这件事说得很明白：「functions are injected into the system message in a syntax the model has been trained on. This means callable function definitions count against the model's context limit and are billed as input tokens」。本机用 tiktoken 对 `tools` 字段的 JSON 计数：1 个 get_weather 工具 258 字符约 67 token，5 个约 331 token，20 个约 1,321 token，每一轮请求都要付。指南建议一轮开始时「fewer than 20 functions」（软建议），工具多时用 tool search 延迟加载（gpt-5.4 及以后支持）。DeepSeek 文档对三套协议的差异写得很细：Anthropic 格式用 `defer_loading`，Responses 格式用 `tool_search_output`，Chat Completion 格式「has no deferred loading」，要改工具集只能整体重发 `tools` 数组；延迟加载还能保住缓存前缀，因为加载记录追加在历史末尾而不是改写开头。

### 6.7 失败处理与循环上限

工具执行在应用侧，失败也在应用侧：`arguments` 不是合法 JSON、缺必填字段、多出 schema 之外的键、函数抛异常、超时，这些都要在调用前拦下，并把错误文本作为 `tool` 结果回传，让模型有机会修正。官方对循环的要求是给整个任务设 deadline 与最大调用次数：「A single response can request several calls. Count each call before you run it. Set a timeout for each call that fits within the remaining time. Stop if you reach either limit, the model refuses the request, or the response is incomplete. Tell the caller why you stopped.」Responses 的 `max_tool_calls` 只限制内置工具调用，自定义函数的循环上限由应用自己执行。

### 6.8 本机实测

本地 mock 服务扮演模型：第一轮请求（历史里没有 `tool` 消息）返回 `tool_calls`；第二轮请求在服务端校验「`assistant(tool_calls)` 之后紧跟的消息全是 `role=tool`、数量与 id 一一对应」，通过后返回最终答复。客户端用 jsonschema 4.26 做 strict 校验。

| 场景 | 第 1 次响应 | 本地处理 | 第 2 次请求的历史 |
|---|---|---|---|
| 单工具调用 | `tool_calls=[get_weather {"location":"Hangzhou"}]` | 校验通过，执行，结果 `{"temp_c":24,"condition":"sunny","echo_location":"Hangzhou"}` | `developer, user, assistant(tool_calls), tool` |
| 并行调用 | 两个 `tool_calls`（Hangzhou 与 Beijing） | 各执行一次 | `developer, user, assistant(2 个 tool_calls), tool(call_1), tool(call_2)`，服务端配对校验通过 |
| 编造参数 | `arguments` 多了 `"unit":"fahrenheit"` | strict 校验拒绝（`Additional properties are not allowed ('unit' was unexpected)`），不执行，回传 `{"error":"参数不符合 schema: ..."}` | 同单工具结构，`tool` 内容是错误对象 |
| 截断 JSON | `arguments` 为 `{"location":` | `json.loads` 失败（`Expecting value: line 1 column 13`），不执行，回传错误 | 同上 |

strict 与非 strict schema 在本地校验上的差别：对 `{"location":"Hangzhou","unit":"celsius"}`，`additionalProperties: false` 的 schema 拒绝，未声明 `additionalProperties` 的宽松 schema 接受。strict 下可选字段的写法实测：`days` 的 `type` 为 `["integer","null"]` 且列入 `required`，则 `days: null` 与 `days: 3` 都接受，缺少 `days` 被拒绝（`'days' is a required property`）。Java 版 LlmClient 用手写的键集合做同样的校验，对带 `unit` 的参数报「参数不符合 schema: 未定义的字段 'unit'」，历史角色序列与 Python 版一致。

### 6.9 Anthropic 的 tool_use / tool_result

工具定义平铺：`{"name", "description", "input_schema"}`，没有 `type: function` 的包装。模型在响应 `content` 里返回 `tool_use` 块 `{"type":"tool_use","id":"toolu_...","name":"get_stock_price","input":{"ticker":"^GSPC"}}`，`input` 是对象而不是字符串。应用把结果作为 `tool_result` 块放进下一条 `user` 消息：`{"type":"tool_result","tool_use_id":"toolu_...","content":"259.75 USD","is_error":false}`；DeepSeek 文档描述的配对规则是「an assistant message containing tool_use blocks must be followed immediately by a user message whose first blocks are tool_result blocks, one for each tool_use ID」。`tool_choice` 取值 `auto` / `any` / `tool` / `none`，`any` 与 `tool` 可用 `disable_parallel_tool_use` 限制为恰好一个；`stop_reason` 为 `tool_use`。

## 7. 上下文窗口：预算、超限与多轮增长

### 7.1 窗口包含什么

「The context window is the maximum number of tokens that can be used in a single request. This max tokens number includes input, output, and reasoning tokens.」工具定义、系统指令、全部历史、本轮用户输入都算输入；`max_completion_tokens` 是输出上限，推理模型的思考也算输出。帮助中心把三类限制分开：请求大小限制（窗口与最大输出）、API 速率限制、账户的月度用量或消费上限，三者互不替代。

### 7.2 无状态 API 与平方增长

Chat Completions 是无状态的：每一轮都要把完整历史重新发一遍。本机算了一组数：系统指令 1,500 token，每轮用户新增 200、助手回复 400。

| 轮次 | 本轮输入 token | 累计输入 token | 占 272,000 的比例 |
|---|---|---|---|
| 1 | 1,700 | 1,700 | 0.62% |
| 2 | 2,300 | 4,000 | 1.47% |
| 5 | 4,100 | 14,500 | 5.33% |
| 10 | 7,100 | 44,000 | 16.18% |

本轮输入随轮次线性增长，累计输入按轮数的平方增长：n 轮累计约等于 n² / 2 乘以每轮增量。对话到三十轮左右就会逼近 272K 的 Short 分界，而账单上的累计输入早已是单轮的十几倍。这就是「上下文组织」要解决的问题（窗口预算、裁剪与压缩、记忆分层，见下一篇笔记）。

### 7.3 超限会怎样

官方的说法是「Tokens generated in excess of the context window limit may be truncated in API responses」，而 JSON 模式下若 `finish_reason="length"`，说明「the generation exceeded max_tokens or the conversation exceeded the max context length」，内容可能被截掉一半。错误对象里有专门的 `context_length_exceeded` 码。客户端要在发送前预算：输入估算 + `max_completion_tokens` 不能超过窗口，推理模型还要给推理 token 留余量。

### 7.4 Responses 的会话状态与压缩

Responses 提供 `previous_response_id` 把多次响应串成会话，服务端保存上下文（Response 对象默认保存 30 天）；但「Even when using previous_response_id, all previous input tokens for responses in the chain are billed as input tokens」，省的是带宽不是钱。真正的缩减靠压缩（compaction）：在创建请求里设 `context_management` 与 `compact_threshold`，服务端在渲染后的 token 数越过阈值时自动压缩，返回一个加密的、不可读的 compaction item 把关键状态带进下一轮；也可以单独调 `/v1/responses/compact`。Chat Completions 没有这些，裁剪与摘要全部由应用自己做。

### 7.5 三家的窗口数字

DeepSeek 定价页：`deepseek-flash` 与 `deepseek-v4-pro` 上下文长度 1M、最大输出 384K。OpenAI 定价页以 272,000 输入 token（含缓存）为 Short 与 Long 的分界，超过后整次请求的输入输出都按 Long 价；具体每个模型的窗口与最大输出以模型页为准（本次模型页未能抓取，不写数字）。Anthropic 的窗口数字本次未抓取，以官方模型页为准。

## 8. 计费：token 类别、价目表与成本估算

### 8.1 四类 token

帮助中心的分类：输入 token（prompt tokens）、输出 token（Chat Completions 叫 completion tokens）、缓存输入 token（走提示缓存复用的输入，价格不同）、推理 token（推理模型内部使用，「count toward output usage and are billed as output tokens」）。一句可见回答很短的响应可能因为推理而用了几倍于可见文本的输出 token。

### 8.2 OpenAI 价目表

2026-12-27 抓取的 Standard 档，每百万 token，美元；Short 指本次请求输入（含缓存）不超过 272,000：

| 模型 | 输入（Short / Long） | 输出（Short / Long） | 缓存输入（Short / Long） | 30 分钟写入（Short / Long） | 12 小时写入（Short / Long） |
|---|---|---|---|---|---|
| gpt-6.3-astra | 8.00 / 16.00 | 40.00 / 60.00 | 0.40 / 0.80 | 10.00 / 20.00 | 20.00 / 40.00 |
| gpt-6.2-sol | 2.00 / 4.00 | 10.00 / 15.00 | 0.10 / 0.20 | 2.50 / 5.00 | 5.00 / 10.00 |
| gpt-6.1-terra | 1.00 / 2.00 | 5.00 / 7.50 | 0.05 / 0.10 | 1.25 / 2.50 | 2.50 / 5.00 |
| gpt-6-luna | 0.10 / 0.20 | 0.50 / 0.75 | 0.01 / 0.02 | 0.125 / 0.25 | 0.25 / 0.50 |

服务等级：Fast 档全部翻倍（Priority processing 于 2026-07-30 更名为 Fast mode）；Ultrafast 为 3 倍（促销价到 2027-02-28，3 月起 6 倍）；Batch 为半价（gpt-6.3-astra、gpt-6.2-astra、gpt-6.2-sol 只支持 Batch 不支持 Flex）；其他模型符合条件的后台请求（Flex）按 2 小时完成窗口便宜 30%、8 小时窗口便宜 40%。

### 8.3 DeepSeek 价目表

每百万 token，美元；高峰时段为周一至周五（不含中国法定节假日）UTC 01:00 到 04:00 与 06:00 到 10:00，其余为低谷：

| 模型 | 输入（缓存命中，低谷 / 高峰） | 输入（缓存未命中，低谷 / 高峰） | 输出（低谷 / 高峰） |
|---|---|---|---|
| deepseek-flash（DeepSeek-V4.1-Flash-1214） | 0.003 / 0.006 | 0.15 / 0.30 | 0.60 / 1.20 |
| deepseek-v4-pro（DeepSeek-V4-Pro-0813） | 0.022 / 0.044 | 0.66 / 1.32 | 1.98 / 3.96 |

命中与未命中差 50 倍，是这几家里最悬殊的；低谷价是高峰价的一半。Anthropic 的定价页是客户端渲染，本次未抓到数字，以官方页面为准。

### 8.4 成本估算实测

同一份 workload（输入 20,000、输出 2,000 token）在各模型与缓存状态下的费用：

| 模型 | 输入全未命中 | 输入全命中 | 省下 |
|---|---|---|---|
| gpt-6.3-astra（Standard，Short） | 0.24000 | 0.08800 | 63.3% |
| gpt-6.2-sol（Standard，Short） | 0.06000 | 0.02200 | 63.3% |
| gpt-6.1-terra（Standard，Short） | 0.03000 | 0.01100 | 63.3% |
| gpt-6-luna（Standard，Short） | 0.00300 | 0.00120 | 60.0% |
| deepseek-flash（高峰） | 0.00840 | 0.00252 | 70.0% |
| deepseek-flash（低谷） | 0.00420 | 0.00126 | 70.0% |
| deepseek-v4-pro（高峰） | 0.03432 | 0.00880 | 74.4% |

缓存省下的比例没到「读取价是原价 5%」那种程度，因为输出部分不打折，输出越贵、缓存占比越低。帮助中心还提醒不要只看单价：「A lower price per million tokens does not necessarily produce a lower total cost: models can tokenize the same text differently and generate different amounts of output or reasoning.」

### 8.5 推理 token 的隐性成本

以 gpt-6.2-sol 计，输入 5,000 token、可见回答 80 token，推理 token 分别为 0、1,200、6,000 时，`completion_tokens` 是 80、1,280、6,080，费用是 0.0108、0.0228、0.0708 美元：可见文本一样长，账单差 6.5 倍。`reasoning_effort` 调低能直接省这笔钱，代价是复杂任务的质量。另外 `n` 大于 1 时所有 choice 都计费。

## 9. 提示缓存：前缀命中与放置策略

```mermaid
flowchart LR
    subgraph req[一次请求的渲染上下文]
        direction TB
        hidden[厂商隐藏指令] --> sys[系统指令 与 工具定义<br/>会话内不变] --> hist[历史消息<br/>逐轮追加] --> tail[本轮新输入<br/>每轮都变]
    end
    sys -->|与缓存条目前缀完全一致| hit[命中：按缓存读取价<br/>cached_tokens 按 128 向下取整]
    hist -->|前缀在某处首次不同| miss[从不同处开始全部未命中<br/>按普通输入价]
    tail --> miss
    classDef fixed fill:#dcfce7,stroke:#15803d,color:#111
    classDef dynamic fill:#fee2e2,stroke:#b91c1c,color:#111
    classDef neutral fill:#f3f4f6,stroke:#6b7280,color:#111
    classDef outcome fill:#dbeafe,stroke:#1d4ed8,color:#111
    class sys fixed
    class tail dynamic
    class hidden,hist neutral
    class hit,miss outcome
```

### 9.1 原理

提示缓存复用「the unchanged tokens at the beginning of a prompt」已经算过的状态。可缓存的前缀可以包含厂商提供的指令、developer 消息、工具定义和含文本、图片、文档、音频的历史。命中条件是整段渲染后的前缀完全一致：「If content or a relevant setting changes before a breakpoint, the prefix after that change cannot match the existing cache entry」。所以放置策略只有一条：会话内不变的内容（系统指令、工具定义、长文档）放最前面，每轮都变的内容放最后。OpenAI 文档还特别提醒，请求级的顶层 `instructions` 在 GPT-6.2 起被追加在输入之后、不进可缓存断点，每次都按未命中价计费；要复用的指令应写进第一条 developer 消息。

### 9.2 OpenAI 的断点、写入费与有效期

GPT-5.6 及以后的模型：最小可缓存前缀 1,024 token（厂商隐藏指令不计入）；缓存写入按 30 分钟生命周期收 1.25 倍普通输入价，Responses 可选 12 小时生命周期、2.5 倍；读取价 0.1 倍，GPT-6.3 Astra、GPT-6.2 Astra、GPT-6.2 Sol、GPT-6.1 Sol、GPT-6.1 Terra 为 0.05 倍。文档算过一笔账（按 0.1 倍读取价）：写一次、完整复用一次是 1.35 倍普通输入成本，不用缓存处理两次是 2 倍；十次请求一次写九次读是 2.15 倍，不用缓存是 10 倍。缓存写入不是额外加费：每个输入 token 只按未命中、缓存读取、缓存写入三种价之一计一次。默认隐式模式自动选一个断点；显式模式由你用 `prompt_cache_breakpoint` 标记，每次请求最多四次写入。`cached_tokens` 的上报值是「subtracting the hidden system tokens from the last matched breakpoint, then rounding down to the nearest multiple of 128」。有效期：`in_memory` 通常闲置 5 到 10 分钟后过期、最长 1 小时；扩展保留通常 30 分钟、最长 24 小时。缓存状态存在单台机器上，每分钟超过 15 个请求可能被路由到别的机器；GPT-5.6 之前的模型靠 `prompt_cache_key` 把相关请求路由到同一台机器，每个 key 大约 15 rpm，键只影响路由、不保证命中。

### 9.3 DeepSeek 的缓存前缀单元

DeepSeek 的磁盘缓存默认开启。命中要求前缀「fully matches a cache prefix unit」，单元在三种时机落盘：每次请求在用户输入结束位置与模型输出结束位置各产生一个；系统检测到多次请求的共同前缀时单独落盘；长输入或长输出按固定 token 间隔切分。所以第二轮 `A + B + C` 能命中第一轮的 `A + B`；`A + C` 不能命中 `A + B`，但系统会把共同前缀 `A` 落盘，第三轮 `A + D` 就能命中 `A`。构建耗时秒级，不再使用后几小时到几天清理，best-effort 不保证命中率。`usage` 里用 `prompt_cache_hit_tokens` 与 `prompt_cache_miss_tokens` 两个字段反映命中情况；缓存只影响输入，输出仍受 `temperature` 等参数影响。

### 9.4 放置策略与 usage 字段对照

| 项目 | OpenAI Chat Completions | Anthropic Messages | DeepSeek |
|---|---|---|---|
| 命中量字段 | `usage.prompt_tokens_details.cached_tokens` | `usage.cache_read_input_tokens` | `usage.prompt_cache_hit_tokens` |
| 写入量字段 | `usage.prompt_tokens_details.cache_write_tokens` | `usage.cache_creation_input_tokens` | 无单独字段（未命中即 `prompt_cache_miss_tokens`） |
| 断点控制 | 隐式或 `prompt_cache_breakpoint` 显式 | `cache_control` 标记（可在内容块与 tool_result 上打断点） | 自动 |
| 最小单位 | 1,024 token（GPT-5.6 起） | 本次未抓取 | 缓存前缀单元 |
| 读取价 | 0.1 倍或 0.05 倍 | 本次未抓取 | 命中价约为未命中价的 1/50 |

工程上不变的规则：系统指令与工具定义放最前且整段会话不改；动态内容（时间戳、用户 ID、本轮输入）放最后；工具集不要在会话中途改（DeepSeek 文档：改非延迟加载的工具数组会改写前导提示词、破坏已缓存前缀）；监控命中字段，命中率异常先查前缀哪里变了。

## 10. 错误、限流与重试

### 10.1 HTTP 状态与错误对象

OpenAPI 规范给出的状态码：400（请求非法或参数与模型不兼容）、401（key 缺失或被撤销、客户端 IP 未授权）、429（请求过多）、500（服务端内部错误）。错误体是 `{"error": {"message": "...", "type": "invalid_request_error", "param": "model", "code": null}}`，四个字段分别是人读的说明、错误类型、出错的参数名、可选的机器码（如 `context_length_exceeded`、`rate_limit_exceeded`）。帮助中心强调请求大小限制与速率限制是两回事：超窗口改请求，被限流只能等。

### 10.2 流中途的错误

流开始后出错，错误不在 HTTP 状态里，而在某个 `data:` 帧的 `error` 字段里（见第 5.4 节实测）；流被截断则什么标记都没有。客户端要把「拿到 `[DONE]` 且每个 choice 都有 `finish_reason`」当成唯一成功条件，其余一律当失败，并决定是否把已拼出的半截文本展示给用户。

### 10.3 重试的边界

以下是工程实践，不是厂商承诺：429 与 5xx 适合带抖动的指数退避重试，400 与 401 重试没有意义；流式请求重试要么从头再来（已输出的内容会重复）、要么只重试未开始的部分；工具调用循环里重试「再请求模型」是安全的，重试「执行工具」不一定是（扣款、发邮件这类非幂等操作要用 `tool_call_id` 做幂等键）。

## 11. Chat Completions 与 Responses

| 对照项 | Chat Completions | Responses |
|---|---|---|
| 输入 | `messages` 数组 | `input` 数组（也接受单个字符串） |
| 输出上限 | `max_completion_tokens` | `max_output_tokens` |
| 用量字段 | `prompt_tokens` / `completion_tokens` / `total_tokens` | `input_tokens` / `output_tokens` / `total_tokens` |
| 流式 | `chat.completion.chunk` 的 `delta` 增量，`data: [DONE]` 结束 | 带类型的语义事件（`response.created`、`response.output_text.delta`、`response.completed` 等），官方称类型安全 |
| 会话状态 | 应用自己回传全部历史 | `previous_response_id` 链式复用，`store` 与 30 天保存 |
| 上下文压缩 | 无 | 服务端 compaction |
| strict 默认 | 非 strict | 省略时自动尝试 strict |
| 工具调用上限 | 应用自管 | `max_tool_calls` 限内置工具 |
| 输出数组 | `choices[0].message.content` | 可能含多项（工具调用、推理），「not safe to assume that the model's text output is present at output[0].content[0].text」 |
| 输入 token 预计数 | 无专用接口 | `POST /v1/responses/input_tokens`，免费 |

## 12. 三家协议对照

| 项目 | OpenAI Chat Completions | Anthropic Messages | DeepSeek（OpenAI 兼容格式） |
|---|---|---|---|
| 端点 | `/v1/chat/completions` | `/v1/messages` | `/v1/chat/completions`（base `https://api.deepseek.com`，另提供 `/anthropic`） |
| 系统指令 | `system` 或 `developer` 消息 | 顶层 `system` 参数 | `system` 消息 |
| `max_tokens` | 可选，推荐 `max_completion_tokens` | `max_tokens` 必填；推理 `budget_tokens` 至少 1,024 且计入 `max_tokens` | 可选 |
| 停止序列 | `stop`，最多 4 个 | `stop_sequences` | `stop` |
| 采样参数 | `temperature` 0 到 2、`top_p`、两个 penalty | v2.25.0 SDK 无 `temperature` / `top_p` / `top_k` | `temperature` 等 |
| 工具定义 | `tools[].function.{name, description, parameters, strict}` | `tools[].{name, description, input_schema}` | 同 OpenAI；strict 需 `/beta` |
| 工具调用返回 | `message.tool_calls[]`，`arguments` 是 JSON 字符串 | `content` 里的 `tool_use` 块，`input` 是对象 | 同 OpenAI |
| 工具结果回传 | `role=tool` 消息 + `tool_call_id` | `user` 消息里的 `tool_result` 块 + `tool_use_id` + `is_error` | 同 OpenAI |
| 结束原因 | `finish_reason`：`stop` / `length` / `content_filter` / `tool_calls` | `stop_reason`：`end_turn` / `max_tokens` / `stop_sequence` / `tool_use` / `refusal` 等 | 同 OpenAI |
| `tool_choice` | `none` / `auto` / `required` / 指定函数 | `auto` / `any` / `tool` / `none`，可禁并行 | 同 OpenAI |
| 用量字段 | `prompt_tokens` / `completion_tokens` / `total_tokens` | `input_tokens` / `output_tokens`，另有 `cache_creation_input_tokens` / `cache_read_input_tokens` | `prompt_tokens` / `completion_tokens` / `prompt_cache_hit_tokens` / `prompt_cache_miss_tokens` |
| 流式风格 | 无 `event:` 名的 `data:` 帧，`[DONE]` 字面量结束 | `event:` 分发的语义事件，`ping` 心跳 | 同 OpenAI |
| 推理控制 | `reasoning_effort` | `thinking`：`adaptive` 或 `enabled` + `budget_tokens` | `thinking: {type: enabled / disabled}`（默认开启） |

## 13. 客户端实现清单

1. 请求：按用途分组理解参数；跨厂商客户端只依赖 `model` + `messages` + `tools` 这组公共子集，采样与推理参数按能力探测。
2. 计数：发送前用分词器估算（新模型名可能不被分词器库识别，要显式指定编码），有计数接口就用计数接口；发送后以 `usage` 为准并落盘。
3. 流式：按空行切帧、按字节缓冲、判空 `delta.content`、按 `index` 跟踪 choice、把 `[DONE]` 加 `finish_reason` 作为唯一成功条件、单独处理 `error` 帧、中断时标记结果不完整且不信任用量。
4. 工具：`arguments` 先 `json.loads` 再按 strict schema 校验，失败时把错误文本作为 `tool` 结果回传；`assistant(tool_calls)` 原样追加，`tool` 消息与 `id` 一一配对；并行调用逐条回传；设 deadline 与最大调用次数；非幂等工具用 `tool_call_id` 做幂等键。
5. 窗口：无状态 API 每轮重发全历史，输入随轮数线性、累计随平方增长；发送前预算输入加输出上限不超过窗口；需要时在客户端做裁剪或摘要，或改用 Responses 的 `previous_response_id` 与 compaction。
6. 成本：输入、缓存输入、输出（含推理）三档价分开算；静态前缀放最前以命中缓存；`reasoning_effort` 与 `verbosity` 是输出成本的直接旋钮；Batch 半价、Fast 翻倍。
7. 错误：状态码与错误体分开处理；流中错误与截断单独判定；重试只针对 429 与 5xx，并区分幂等与非幂等步骤。

## 14. 常见误解

1. **「流式响应没报错就是成功了」**。连接中断时没有任何标记，已拼出的文本只是半截，而且拿不到 usage；只有 `[DONE]` 加 `finish_reason` 才算完成。
2. **「`tool_calls` 里的 `arguments` 是对象」**。它是 JSON 字符串，而且官方明确说模型不一定生成合法 JSON、可能编造参数，必须先解析再校验。
3. **「模型会执行函数」**。模型只产出调用意图，执行在应用侧；失败处理、超时、幂等全是应用的事。
4. **「开了 strict 就不用校验参数」**。strict 保证的是输出符合你给的 schema，业务规则（城市是否存在、日期是否合法）它不管；结构化输出文档仍要求处理 refusal、不完整响应与 API 错误。
5. **「`temperature=0` 输出就完全确定」**。`seed` 只是 best effort，确定性「not guaranteed」，要靠 `system_fingerprint` 监控后端变化。
6. **「一条中文和一个英文字的 token 数差不多」**。本机实测中文在 o200k 下约 0.8 token 一字、英文约 0.17 token 一字符，同样的内容中文贵数倍。
7. **「tiktoken 数出来的就是计费数」**。消息结构、工具定义、图片都另计 token，新模型名还可能不被 `encoding_for_model` 识别；计费以 `usage` 为准。
8. **「多轮对话只是多花一点输入钱」**。无状态 API 每轮重发全部历史，累计输入按轮数平方增长，十轮就是单轮的二十多倍。
9. **「`max_completion_tokens` 只限制可见输出」**。它包含推理 token；推理模型「回答很短、账单很长」就是这个原因。
10. **「缓存命中是免费的或者自动的」**。OpenAI 对 GPT-5.6 起的模型收缓存写入费（30 分钟 1.25 倍、12 小时 2.5 倍），读取也不免费；DeepSeek 缓存要求完整匹配缓存前缀单元，best-effort。
11. **「工具定义不算钱」**。工具定义注入系统提示词，「billed as input tokens」，本机实测 20 个工具约 1,321 token，每轮都付。
12. **「Chat Completions 与 Responses 只是改个字段名」**。Responses 有会话状态、压缩、语义化流式事件、免费计数接口；但 Chat Completions 仍是兼容生态的公共语言。
13. **「所有厂商都支持同一份 strict schema」**。OpenAI 支持 `minLength` / `pattern` / `format`，DeepSeek 明确不支持 `minLength` / `maxLength` / `minItems` / `maxItems`，`format` 也只支持五种。
14. **「Anthropic 也能传 `temperature`」**。v2.25.0 的 SDK 参数定义里已经没有它，写跨厂商客户端前先看对方当前的类型定义。
15. **「`previous_response_id` 能省钱」**。它省带宽，链上的历史输入「are billed as input tokens in the API」。

## 15. 小结与练习

这篇笔记的主线是「一次调用的钱和状态都记在 token 上」。请求侧：参数按身份、采样、长度与输出形态、推理与工具、服务与缓存五组理解，推理模型用 `developer` 消息、`max_completion_tokens` 包含推理 token、`n` 与 `stop` 在新模型上受限。token 侧：BPE 编码随模型代际变化，中文与英文的成本差数倍，tiktoken 只是估算，`usage` 才是准的。流式侧：SSE 帧按空行切、`[DONE]` 是唯一结束标记、中断与错误帧各有判定。工具侧：五步循环、`arguments` 是字符串、strict 模式的 schema 规则、并行配对、失败回传与循环上限、工具定义每轮计费。窗口侧：输入加输出加推理共用一个窗口，无状态 API 让累计输入平方增长，Responses 用 `previous_response_id` 与 compaction 缓解。计费侧：输入、缓存输入、输出三档价，缓存靠前缀匹配与放置策略，推理 token 是最容易被忽视的输出成本。

练习：

1. 用 tiktoken 把你项目里的系统提示词与工具定义各数一遍 token，再与一次真实请求的 `usage.prompt_tokens` 对比，估算消息结构的固定开销。
2. 写一个流式客户端，故意在 `read` 时按 1 到 20 字节的随机块读取，确认解析器在任意字节边界下都能正确切帧。
3. 让本地 mock 在第 3 帧后断开连接，验证你的客户端把结果标记为「不完整」而不是「成功」。
4. 写一个带 `tool_choice: required` 的请求，对返回的 `arguments` 做解析与 schema 校验，分别构造「多余字段」「缺字段」「非法 JSON」三种模型输出，确认都被拦下并以 `tool` 结果回传。
5. 把一份宽松的 JSON Schema 改写成 strict 版本：所有字段进 `required`、可选字段用 `null`、每个对象 `additionalProperties: false`，用 jsonschema 库验证改写前后对同一组样本的接受与拒绝。
6. 用本机第 7.2 节的模型算一下你们线上对话的平均轮数与系统提示词长度，估算一天的累计输入 token，再看缓存命中率能省多少。
7. 对同一个问题分别用 `reasoning_effort` 的最低与最高档各调一次，比较 `completion_tokens_details.reasoning_tokens` 与可见回答长度。
8. 把一段系统指令放在请求级 `instructions` 与第一条 `developer` 消息里各跑十轮，比较 `cached_tokens` 的差异。
