---
uid: 2026-12-27-0006
title: 大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费（面试题）
type: interview
domain: 面试
stack: llm
topic: LLM基础/API调用
status: seed
created: 2026-12-27
updated: 2026-12-27
source:
  - "用户指派：根据学习笔记《大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费》生成配套面试题（AGENTS.md §2.3 通道一、§3.5）；实战复盘与答不上来的点由用户后续补充"
  - "https://github.com/openai/openai-python/tree/main/src/openai/types"
  - "https://github.com/openai/openai-openapi/blob/master/openapi.yaml"
  - "https://developers.openai.com/api/docs/guides/function-calling"
  - "https://developers.openai.com/api/docs/guides/streaming-responses"
  - "https://developers.openai.com/api/docs/guides/prompt-caching"
  - "https://developers.openai.com/api/docs/pricing"
  - "https://developers.openai.com/api/docs/guides/conversation-state"
  - "https://developers.openai.com/api/docs/guides/compaction"
  - "https://developers.openai.com/api/docs/guides/structured-outputs"
  - "https://developers.openai.com/api/docs/guides/text"
  - "https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them"
  - "https://github.com/openai/tiktoken"
  - "https://github.com/anthropics/anthropic-sdk-python/tree/main/src/anthropic/types"
  - "https://api-docs.deepseek.com/quick_start/pricing"
  - "https://api-docs.deepseek.com/guides/tool_calls"
  - "https://api-docs.deepseek.com/guides/kv_cache"
  - "https://api-docs.deepseek.com/quick_start/token_usage"
  - "本机实测：Python 3.14.10 + tiktoken 0.14.0 + jsonschema 4.26.0、OpenJDK 25.0.4.1 + Jackson 2.23.1，关键结果见配套学习笔记第 4、5、6、7、8 节；未对真实模型实测"
related:
  - "[[大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费]]"
tags:
  - domain/面试
  - stack/llm
  - type/interview
  - status/seed
---

# 大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费（面试题）

> 80 题按 10 章组织，对应学习笔记的章节顺序。答案里的数字与规则来自 2026-12-27 抓取的 OpenAI、Anthropic、DeepSeek 官方文档与 SDK 类型定义，以及本机 tiktoken、本地 mock 服务与 Java 客户端的实测；模型行为类结论未对真实模型实测。标「本机实测」的是客户端侧可验证的事实。

## 1 协议与基础

### Q1 调用一个大模型 API，最小请求是什么？

**标准答案**：Chat Completions 格式下只有两个字段必填：`model` 与 `messages`，后者是角色加内容的数组，例如 `[{"role": "developer", "content": "你是一个天气助手。"}, {"role": "user", "content": "杭州天气怎么样？"}]`。OpenAI 的 SDK 类型定义里这两个字段都标为 `Required`，其余二十多个参数全部可选。

**追问**：响应里最重要的三个字段是什么？——`choices[0].message.content` 是回答，`choices[0].finish_reason` 说明为什么停（`stop` / `length` / `content_filter` / `tool_calls`），`usage` 是计费依据。

### Q2 目前有哪几套主流的模型接口协议？

**标准答案**：三套。OpenAI Chat Completions（`/v1/chat/completions`，`messages` 数组，`tool_calls`，`data: [DONE]` 结束）是兼容生态的公共语言，DeepSeek 等厂商提供同形状接口；OpenAI Responses（`/v1/responses`，`input` 数组，语义化流式事件，`previous_response_id`）是 OpenAI 推荐新项目使用的接口；Anthropic Messages（`/v1/messages`，顶层 `system`，内容块，`tool_use` / `tool_result`）由 Claude 系列使用，DeepSeek 也提供 Anthropic 格式的 base URL。

**追问**：新项目该选哪套？——只用 OpenAI 且要用后台模式、压缩、多 Agent 等新功能就选 Responses；要跨厂商切换就写 Chat Completions 形状，只依赖公共子集。

### Q3 Chat Completions 是有状态还是无状态的？

**标准答案**：无状态。每次请求都要把完整的对话历史放进 `messages` 重发，服务端不保存上一轮说了什么。Responses 提供 `previous_response_id` 把多次响应串成会话，服务端默认保存 Response 对象 30 天，但链上的历史输入仍按输入 token 计费。

**追问**：无状态带来的成本后果是什么？——每轮输入线性增长，累计输入按轮数平方增长（本机实测：系统指令 1,500、每轮新增 600 token，第 10 轮单轮输入 7,100、累计 44,000）。

### Q4 `messages` 里有哪些角色，各是谁写的？

**标准答案**：`system` / `developer` 是开发者指令，优先级高于用户消息，推理模型上 `developer` 取代 `system`；`user` 是用户输入，可以是字符串或内容块；`assistant` 由模型生成，应用在下一轮原样追加回历史，`content` 可为 `null` 并可带 `tool_calls`；`tool` 是应用写的工具执行结果，必带 `tool_call_id`，必须紧跟在对应的 `assistant` 消息之后。

**追问**：Anthropic 的角色有什么不同？——只有 `user` 与 `assistant` 两种，系统指令走顶层 `system` 参数，工具结果以 `tool_result` 内容块装在 `user` 消息里，连续同角色消息会被合并，单次最多 100,000 条消息。

### Q5 `developer` 消息和 `system` 消息有什么区别？

**标准答案**：语义相同，都是「Developer-provided instructions that the model should follow, regardless of messages sent by the user」。OpenAI 的类型定义写明在当前推理模型上 `developer` 消息取代 `system` 消息，规范示例也已改用 `developer`；兼容接口仍普遍使用 `system`。

**追问**：Responses 里的顶层 `instructions` 和 developer 消息一样吗？——不一样，GPT-6.2 起 `instructions` 被追加在输入之后、不在可缓存断点内，每次按未命中价计费；要复用的指令应写进第一条 developer 消息。

### Q6 `finish_reason` 有哪些取值，各自意味着什么？

**标准答案**：`stop` 是自然停止或命中停止序列；`length` 是达到了 token 上限，内容可能被截断；`content_filter` 是内容被过滤；`tool_calls` 是模型要调工具，控制权交回应用；`function_call` 是已弃用的旧函数调用方式。

**追问**：JSON 模式下看到 `finish_reason` 为 `length` 要想到什么？——要么输出超过 `max_tokens`，要么对话超过了上下文窗口，内容可能是半截 JSON。

### Q7 一次非流式响应里的 `usage` 有哪些字段？

**标准答案**：三个整数 `prompt_tokens`、`completion_tokens`、`total_tokens`，外加两个拆分对象：`prompt_tokens_details` 里的 `cached_tokens`（命中缓存的输入）与 `cache_write_tokens`（写入缓存的量），`completion_tokens_details` 里的 `reasoning_tokens`（推理模型看不见的思考）、`audio_tokens`、被接受与被拒绝的预测 token。

**追问**：`total_tokens` 等于前两项之和吗？——是，推理 token 已包含在 `completion_tokens` 里，不另加。

### Q8 跨厂商写客户端时，哪些字段可以作为公共子集？

**标准答案**：`model`、`messages`（`system` / `user` / `assistant` / `tool`）、`tools` 与 `tool_calls`、`stream` 与 SSE 分片、`usage` 的三个整数。采样参数、推理控制、缓存控制、服务等级在各家差异很大，要按能力探测而不是假设存在。

**追问**：举一个「同名参数但不一致」的例子。——`max_tokens` 在 OpenAI 已弃用（推荐 `max_completion_tokens`，含推理 token），在 Anthropic 是必填项，且推理的 `budget_tokens` 计入其中。

## 2 请求参数

### Q9 `temperature` 和 `top_p` 分别控制什么？

**标准答案**：`temperature` 取 0 到 2，越高输出越随机、越低越集中；`top_p` 是核采样，只从累计概率质量前 `top_p` 的候选里取，0.1 表示只看前 10%。官方建议「altering this or top_p but not both」，两个一起调很难归因。

**追问**：Anthropic 也接受 `temperature` 吗？——anthropic-sdk-python v2.25.0 的 `MessageCreateParamsBase` 里已经没有 `temperature`、`top_p`、`top_k`，v0.40.0 时代 `temperature` 范围是 0.0 到 1.0；当前模型是否接受以 Anthropic 文档为准。

### Q10 `presence_penalty` 和 `frequency_penalty` 有什么区别？

**标准答案**：两者范围都是 -2.0 到 2.0。`presence_penalty` 按新 token 是否已在文本里出现过做惩罚，正值鼓励谈新话题；`frequency_penalty` 按已有出现频率做惩罚，正值降低逐字重复同一行的概率。

**追问**：想让模型少说车轱辘话该调哪个？——`frequency_penalty`，它针对的是重复频率。

### Q11 `seed` 能保证输出完全确定吗？

**标准答案**：不能。官方说明它是 Beta、「best effort to sample deterministically」，「Determinism is not guaranteed」，要用响应里的 `system_fingerprint` 监控后端配置是否变化。

**追问**：那做回归测试怎么办？——把 `system_fingerprint` 记下来，fingerprint 变了就重新建立基线；测试断言写结构或语义而不是逐字比对。

### Q12 `max_tokens` 和 `max_completion_tokens` 有什么区别？

**标准答案**：`max_completion_tokens` 是现行参数，定义是生成上限「including visible output tokens and reasoning tokens」；`max_tokens` 已弃用，「not compatible with o-series models」。Responses 对应的参数叫 `max_output_tokens`。

**追问**：为什么推理模型必须用新参数？——推理 token 也占生成额度，旧的 `max_tokens` 没有把它们算进去的语义。

### Q13 `stop` 参数有什么限制？

**标准答案**：最多 4 个停止序列，返回的文本不包含停止序列本身；部分新模型（规范点名 `gpt-6.3-astra` 与 `gpt-6-luna`）不支持，要省略。Anthropic 对应参数叫 `stop_sequences`，命中后 `stop_reason` 为 `stop_sequence`。

**追问**：命中停止序列时 `finish_reason` 是什么？——`stop`，与自然停止相同；Anthropic 会单独标成 `stop_sequence` 并在响应里给出匹配到的序列。

### Q14 `n` 参数现在还能用吗？

**标准答案**：可以用但受限：省略时生成一个 choice，「Newer models reject an explicit n, even n=1」；支持多 choice 时「billed for generated tokens across all choices」。

**追问**：想要多个候选又不想多付钱怎么办？——只对必要的请求开 `n`，或改用 cheaper 模型先筛，再用强模型精修。

### Q15 `response_format` 的 `json_schema` 和 `json_object` 有什么区别？

**标准答案**：`json_schema` 启用结构化输出，「ensures the model will match your supplied JSON schema」；`json_object` 是旧的 JSON 模式，「ensures the message the model generates is valid JSON」，不保证字段。官方说「Using json_schema is preferred for models that support it」。

**追问**：JSON 模式有个著名的坑是什么？——必须同时在消息里明确要求模型输出 JSON，否则模型可能「generate an unending stream of whitespace until the generation reaches the token limit」，请求看起来卡死。

### Q16 `verbosity` 和 `reasoning_effort` 是干什么的？

**标准答案**：`verbosity` 取 `low` / `medium` / `high`（默认 `medium`），约束回答的详略；`reasoning_effort` 取 `none` / `minimal` / `low` / `medium` / `high` / `xhigh` / `max`，约束推理模型花多少力气，越低越快、推理 token 越少。这两个参数是输出成本的直接旋钮。

**追问**：所有模型都支持全部档位吗？——不是，「Not all reasoning models support every value」，`stop` 也不是所有模型都支持，要看模型文档。

## 3 推理与结构化输出

### Q17 结构化输出（strict 模式）对 JSON Schema 有哪些硬性要求？

**标准答案**：三条：每个对象 `additionalProperties` 必须为 `false`；`properties` 里的所有字段必须出现在 `required` 里；可选字段保留在 `required` 里并把 `"null"` 加进 `type` 数组（枚举字段把 `null` 加进 `enum`）。根 schema 必须是 `object`。

**追问**：可选字段为什么要这么绕？——strict 模式靠约束解码保证输出形状，字段要么出现要么不出现两种状态无法同时表达「可有可无」，用 `null` 把「不提供」变成一个合法值，解码器只需认必填键。

### Q18 结构化输出支持哪些 JSON Schema 类型和关键字？

**标准答案**：类型支持 `string` / `number` / `boolean` / `integer` / `object` / `array` / `enum` / `anyOf`；字符串可用 `minLength` / `maxLength` / `pattern` / `format`（`date-time`、`time`、`date`、`duration`、`email`、`hostname`、`ipv4`、`ipv6`、`uuid`）；数字可用 `multipleOf` 与 `maximum` / `minimum` 及其 exclusive 版本；数组可用 `minItems` / `maxItems`。不支持 `allOf`、`not`、`dependentRequired`、`dependentSchemas`、`if` / `then` / `else`。

**追问**：DeepSeek 的 strict 模式一样吗？——不一样，它明确不支持 `minLength` / `maxLength` / `minItems` / `maxItems`，`format` 只支持 `email` / `hostname` / `ipv4` / `ipv6` / `uuid`，支持 `$ref` 与 `$def`，且需要把 `base_url` 指到 `/beta`。

### Q19 结构化输出有什么规模上限？

**标准答案**：根 schema 与每个定义各限 5,000 个对象属性（内联对象的属性计入父级，每个定义只算一次）；最多 10 层嵌套；所有枚举值（含 `null`）合计 1,000 个，枚举超过 250 个时字符串值合计不超过 15,000 码点；属性名、定义名、枚举与常量字符串合计 120,000 码点。

**追问**：schema 太大怎么办？——拆成多次调用、把大枚举改成自由字符串加业务校验、或把稳定的大结构放进工具定义并用 tool search 延迟加载。

### Q20 `type: ["string", "null"]` 有什么要注意的？

**标准答案**：它本身也允许空字符串 `""`，所以要在描述里告诉模型什么时候返回 `null`（比如输入里没有电话号码）；支持 `pattern` 的模型可以用 `anyOf` 要求「要么 `null`，要么至少一个非空白字符的字符串」。

**追问**：枚举字段怎么表达可选？——`"type": ["string", "null"], "enum": ["F", "C", null]`，本机 jsonschema 实测 `null` 与枚举值都接受、缺少该键被拒绝。

### Q21 结构化输出能保证什么，不能保证什么？

**标准答案**：能保证「completed, non-refusal model output」匹配你给的 schema；不能保证业务规则（城市是否存在、日期是否合理），也不处理拒绝、不完整响应与 API 错误，官方原话是「Your application still needs to handle refusals, incomplete responses, and API errors, and validate any business rules that the schema does not express」。

**追问**：拒绝怎么识别？——`message.refusal` 非空，或 Anthropic 的 `stop_reason` 为 `refusal`；不要把它当正常内容解析。

### Q22 用 pydantic 或 zod 定义 schema 有什么好处和风险？

**标准答案**：OpenAI 的 Python 与 JavaScript 库支持直接用 `pydantic.BaseModel` 与 `z.object` 定义 schema 并用 `responses.parse` 拿到解析好的对象，省去手写 JSON Schema。风险是「these helpers don't support every feature」，复杂约束可能被静默丢弃或生成不合规 schema。

**追问**：怎么防？——把生成的 schema 用官方的 `lint_schema` / `lintSchema` 或 jsonschema 库本地校验一遍再上线。

### Q23 推理模型的输出里除了文本还有什么？

**标准答案**：Responses 的 `output` 数组可能含多条：「tool calls, data about reasoning tokens generated by reasoning models, and other items」，官方提醒「It is not safe to assume that the model's text output is present at output[0].content[0].text」。

**追问**：那怎么可靠地取文本？——按 `type` 过滤 `output_text` 项，或用 SDK 的 `output_text` 聚合属性，而不是按下标取。

### Q24 Anthropic 怎么控制推理？

**标准答案**：`thinking` 参数：`{"type": "adaptive"}` 让模型自己决定何时思考、思考多少；`{"type": "enabled"}` 手动开启扩展思考并给 `budget_tokens`（至少 1,024），「Thinking tokens count toward your max_tokens limit」。另有 `output_config.effort` 取 `low` 到 `max`。

**追问**：`budget_tokens` 和 `max_tokens` 冲突吗？——预算计入 `max_tokens`，所以 `max_tokens` 必须大于预算，否则可见回答没有空间。

## 4 token 与分词

### Q25 什么是 token，为什么不用字符计价？

**标准答案**：token 是模型处理文本的最小单位，由分词器把文本按字节对编码（BPE）切出来，常见词成一个 token、罕见词被拆开，平均一个 token 约 4 字节英文。计价、上下文窗口、输出上限全部以 token 计，因为模型的算力与显存占用和 token 数成正比，而不是字符数。

**追问**：官方给英文的估算比例是多少？——「1 token is approximately 4 characters」「approximately three-quarters of a word」，100 token 约 75 个英文词；这只是估算，不同语言差别很大。

### Q26 中文和英文的 token 成本差多少？

**标准答案**：本机 tiktoken 实测：35 个字符的中文句子在 o200k 下 28 个 token（0.80 token/字）、cl100k 下 39 个（1.11 token/字）；76 个字符的英文句子 13 个 token（0.17 token/字符）。同样的内容，中文比英文贵数倍，旧编码又比新编码贵 40%。DeepSeek 给的口径是 1 个英文字符约 0.3 token、1 个中文字符约 0.6 token。

**追问**：这对做中文产品意味着什么？——同样字数的提示词，中文消耗的上下文窗口和费用更高，系统指令与工具描述要更克制，并尽量命中缓存。

### Q27 什么是 BPE，它有什么性质？

**标准答案**：字节对编码把文本转成 token 序列并压缩它，token 序列比原始字节短，常见词被整体编码、罕见词被拆成片段（README 的例子是 `encoding` 常被拆成 `encod` 与 `ing`）。编码是训练出来的词表，随模型代际变化：`cl100k_base` 用于 GPT-4 与 GPT-3.5，`o200k_base` 用于 GPT-4o、GPT-4.1、GPT-5 及 o 系列。

**追问**：空格和大小写会影响 token 吗？——会，本机实测 `red`、`Red`、` red`、`RED` 是四个不同的 token id（1291、7805、3592、9935）。

### Q28 用 tiktoken 计数时 `encoding_for_model` 报 KeyError 怎么办？

**标准答案**：分词器库的模型映射通常滞后于新模型发布。tiktoken 0.14.0 的 `model.py` 只映射到 `gpt-5` 前缀，`encoding_for_model("gpt-6.3-astra")` 抛 `KeyError: Could not automatically map gpt-6.3-astra to a tokeniser`，错误信息本身就让你用 `tiktoken.get_encoding` 显式指定编码；官方帮助中心也建议「Select the encoding for your target model」。

**追问**：显式选哪个编码？——按厂商文档说明的编码选；拿不到就先按上一代编码估算，并用一次真实请求的 `usage.prompt_tokens` 校准。

### Q29 文本里出现 `<|endoftext|>` 这种特殊 token 字符串会怎样？

**标准答案**：tiktoken 默认把它当作不允许出现的特殊 token，`encode` 直接抛 `ValueError: Encountered text corresponding to disallowed special token`；传 `allowed_special="all"` 则编成一个 token（本机实测 `hello <|endoftext|> world` 变 4 个 token）；用 `encode_ordinary` 当普通文本处理（同一句变 9 个 token，解码后原样还原）。

**追问**：为什么默认要报错而不是自动转义？——防止用户输入里伪造的特殊 token 改变模型行为，这是提示注入的一道防线；要放行必须显式声明。

### Q30 tiktoken 数出来的 token 数等于计费的输入 token 数吗？

**标准答案**：不等于。官方说明「A plain-text token count does not necessarily include all tokens in an API request. Message structure, tools, schemas, images, and files can affect the full input count」，角色与消息边界、工具定义、图片都另计。

**追问**：怎么拿到精确值？——OpenAI Responses 提供 `POST /v1/responses/input_tokens`，接受消息、图片、文件、工具与对话，免费且不占推理配额；没有这个接口的厂商只能事后读 `usage.prompt_tokens`。

### Q31 一次请求里哪些东西会占输入 token？

**标准答案**：系统或 developer 指令、全部历史消息、本轮用户输入、工具定义（「injected into the system message ... billed as input tokens」）、图片与文件、以及消息结构的格式 token。本机实测 `tools` 字段 1 个工具约 67 token、20 个约 1,321 token，每一轮都付。

**追问**：怎么降低这部分？——工具描述写短、一轮只暴露必要的工具（官方软建议少于 20 个）、用 tool search 延迟加载、把长文档改为按需检索而不是整篇塞入。

### Q32 `usage` 里的推理 token 为什么重要？

**标准答案**：推理 token 是推理模型在给出可见答案前的内部思考，「not visible as answer text, but they count toward output usage and are billed as output tokens」。本机按 gpt-6.2-sol 计：输入 5,000、可见回答 80 token，推理 0 / 1,200 / 6,000 时费用 0.0108 / 0.0228 / 0.0708 美元，可见文本一样长、账单差 6.5 倍。

**追问**：怎么控制它？——`reasoning_effort` 调低、`verbosity` 调低、给 `max_completion_tokens` 设上限并处理 `finish_reason=length`。

## 5 流式输出

### Q33 为什么要用流式输出，有什么代价？

**标准答案**：默认情况下服务端生成完整个输出才返回，长输出时用户要等；流式让应用在模型继续生成的同时处理开头部分，降低首 token 延迟。代价是内容审核更难：「partial completions may be more difficult to evaluate」，审核分数也要等完整输出后才有。

**追问**：什么场景不该用流式？——需要先整体校验再展示的场景（结构化数据抽取、要过审核的回复），以及带宽敏感且输出很短的调用。

### Q34 Chat Completions 的流式在线上长什么样？

**标准答案**：HTTP 响应 `Content-Type: text/event-stream`，每个事件是一个 `data:` 行加空行，内容是 `chat.completion.chunk` JSON；首帧 `delta.role` 为 `assistant`，文本在 `delta.content` 里按片累加，带 `finish_reason` 的帧 `delta` 通常为空，开了 `include_usage` 则 `[DONE]` 前多一帧 `choices` 为空、`usage` 为整次统计的 chunk；最后一帧是字面量 `data: [DONE]`，「not a JSON chunk, and this frame has no event: done field」。

**追问**：所有 chunk 的 `id` 一样吗？——一样，「Each chunk has the same ID」，`created` 也相同，可以用来把一次流的所有帧归到一组。

### Q35 SSE 帧格式有哪些解析细节？

**标准答案**：帧之间用空行分隔；`data:` 后可以有一个可选空格；多行 `data:` 要用换行拼接；以冒号开头的行是注释，必须忽略；`event:` 行在 Chat Completions 里不用，在 Anthropic 里是关键。字节流要缓冲到出现空行再切，不能假设一次 `read` 是一帧。

**追问**：规范里还有个 `obfuscation` 字段是什么？——默认开启，往增量事件里填随机字符把帧大小填均匀，缓解侧信道攻击；`stream_options.include_obfuscation` 设为 `false` 可关掉省带宽。

### Q36 解析流式 chunk 时最容易犯哪些错？

**标准答案**：一是 `delta.content` 为 `null` 时直接拼接报错；二是硬索引 `choices[0]`，而 usage 帧的 `choices` 是空数组，多 choice 时也不对；三是没等 `finish_reason` 就当结束；四是把迭代器结束当成成功，而中断的流没有任何标记；五是错误帧 `{"error": {...}}` 当成 chunk 累加。

**追问**：多 choice 怎么跟踪？——官方示例按每个 choice 的 `index` 分别累积，等每个 index 都收到非空 `finish_reason`。

### Q37 流被中断时能拿到 token 用量吗？

**标准答案**：通常拿不到。类型定义注明「If the stream is interrupted or cancelled, you may not receive the final usage chunk which contains the total token usage for the request」，usage 只在最后一帧。本机实测截断场景：2 个 chunk、无 `finish_reason`、无 usage、无 `[DONE]`。

**追问**：那计费怎么办？——服务端仍然会计费，客户端只能用分词器估算可见输出并标记「用量不完整」，或在对账时用厂商的用量接口补。

### Q38 流开始后才出错，错误怎么表现？

**标准答案**：不在 HTTP 状态码里（已经是 200），而在某个 `data:` 帧里：「a data frame may contain a JSON object with an error field instead of a completion chunk」，且「An interrupted stream may end without the marker」。本机实测：role 帧之后收到 `{"error":{"message":"The server had an error","type":"server_error",...}}`，然后连接断开，没有 `[DONE]`。

**追问**：Python `http.client` 处理断连有个坑是什么？——抛 `IncompleteRead`，而断开前已收到的字节在异常的 `partial` 属性里，不喂回解析器就会丢掉最后一帧（本机第一版就丢了错误帧）。

### Q39 Anthropic 的流式事件和 OpenAI 有什么不同？

**标准答案**：每个事件带 `event:` 名，六种核心事件：`message_start`（含 `usage.input_tokens`）、`content_block_start`、`content_block_delta`（文本是 `text_delta`，工具参数是 `input_json_delta` 的 `partial_json`）、`content_block_stop`、`message_delta`（含 `stop_reason` 与 `usage.output_tokens`）、`message_stop`，另有 `ping` 心跳。本机实测 8 个事件解析出文本、`stop_reason=end_turn`、输入 12 输出 5。

**追问**：用量为什么要分两处拿？——输入在开始时就知道，输出要到结束才知道，所以 `input_tokens` 在 `message_start`、`output_tokens` 在 `message_delta`。

### Q40 用 Java 怎么消费 SSE 流？

**标准答案**：JDK 自带的 `java.net.http.HttpClient` 配合 `BodyHandlers.ofLines()`，把响应体变成逐行的 `Stream<String>`：空行切帧、`data:` 行去前缀拼接、`[DONE]` 结束、冒号注释与 `event:` 行跳过。本机 LlmClient.java 对 mock 服务解析出 `chunks=4`、`finish=stop`、`done=true` 并拿到 usage 帧。

**追问**：`ofLines()` 有什么隐患？——它拿不到连接中断时的半截字节，判断是否正常结束只能靠有没有见到 `[DONE]`，见不到一律按中断处理。

## 6 函数调用

### Q41 函数调用的完整流程是什么？

**标准答案**：五步：带着 `tools` 发请求；模型返回 `finish_reason=tool_calls` 与 `tool_calls`（含 `id`、`name`、JSON 字符串形式的 `arguments`）；应用在本地解析、校验并执行函数；把 `assistant` 消息原样追加，再为每个 `tool_call` 追加一条 `role=tool`、带 `tool_call_id` 的结果消息，重新请求；模型给出最终答复或更多工具调用。模型本身不执行任何函数。

**追问**：这个循环由谁终止？——模型返回 `finish_reason=stop`，或应用触发自己设的 deadline 与最大调用次数上限；官方要求「Stop if you reach either limit ... Tell the caller why you stopped」。

### Q42 怎么定义一个工具？

**标准答案**：`{"type": "function", "function": {"name": "get_weather", "description": "...", "strict": true, "parameters": {JSON Schema}}}`。`name` 只能含 `a-z`、`A-Z`、`0-9`、下划线与短横线，最长 64；`description` 是模型判断何时调用、怎么传参的依据；`parameters` 省略等于无参函数。

**追问**：`description` 应该写什么？——官方建议：写清函数目的、每个参数的含义与格式、输出代表什么；用系统提示说明何时用、何时不用；不要让模型填你已经知道的参数（如已有 `order_id`）；总是连续调用的函数可以合并。

### Q43 `tool_choice` 有哪些取值？

**标准答案**：`none` 不调工具；`auto` 模型自己决定；`required` 必须调一个或多个；指定 `{"type": "function", "function": {"name": "my_function"}}` 则强制调那个函数。没有工具时默认 `none`，有工具时默认 `auto`。

**追问**：Anthropic 的对应取值？——`auto` / `any` / `tool` / `none`，`any` 与 `tool` 可用 `disable_parallel_tool_use` 限制为恰好一个工具调用。

### Q44 模型返回的 `arguments` 为什么是字符串，怎么处理？

**标准答案**：`function.arguments` 是「as generated by the model in JSON format」的字符串，官方紧接着警告「the model does not always generate valid JSON, and may hallucinate parameters not defined by your function schema. Validate the arguments in your code before calling your function」。处理顺序：`json.loads`，再按 strict schema 校验（缺字段、多字段、类型、枚举），失败则不执行并把错误文本作为 `tool` 结果回传。

**追问**：本机实测拦下过哪些坏参数？——多余字段 `unit`（`Additional properties are not allowed ('unit' was unexpected)`）与截断的 JSON（`{"location":`，`Expecting value: line 1 column 13`）。

### Q45 工具结果怎么回传给模型？

**标准答案**：把模型那条 `assistant` 消息原样追加进 `messages`，然后每个 `tool_call` 追加一条 `{"role": "tool", "tool_call_id": "call_...", "content": "..."}`，必须紧跟在对应的 `assistant` 消息之后且 `id` 一一配对。`content` 通常是字符串，格式由你定（JSON、错误码、纯文本），无返回值的函数返回 `"success"` 之类的字符串。

**追问**：DeepSeek 对配对校验到什么程度？——「The API validates the pairing and rejects duplicate IDs, but does not verify that the calls were generated by the model or that the tools are declared in tools」。

### Q46 strict 模式是什么，默认开吗？

**标准答案**：`strict: true` 让函数调用「reliably adhere to the function schema, instead of being best effort」，底层是结构化输出，所以规则相同：`additionalProperties: false`、所有字段进 `required`、可选字段用 `null`。默认值因接口而异：「Chat Completions requests remain non-strict by default」；Responses 省略时自动尝试规范化为 strict，不行就退回并在响应里显示 `strict: false`。

**追问**：schema 不合规会怎样？——「the request will be rejected with details about the missing constraints」，不是静默降级。

### Q47 什么是并行工具调用？

**标准答案**：一次响应里返回多个 `tool_call`，模型可能同时查两个城市的天气。`parallel_tool_calls: false` 则「ensures exactly zero or one tool is called」。开启时应用必须为每个 `call.id` 各回一条 `tool` 消息。

**追问**：本机怎么验证的？——mock 服务在第二轮校验「`assistant(tool_calls)` 之后的消息全是 `tool` 且 id 集合一致」，两个调用的场景通过校验。

### Q48 工具定义要花钱吗？

**标准答案**：要。官方原话：「functions are injected into the system message ... callable function definitions count against the model's context limit and are billed as input tokens」。本机 tiktoken 实测 1 个工具约 67 token、5 个约 331、20 个约 1,321，每轮请求都付，而且会挤占上下文窗口。

**追问**：工具很多怎么办？——官方软建议一轮开始时少于 20 个函数；用 tool search 延迟加载（gpt-5.4 及以后支持），DeepSeek 在 Anthropic 格式用 `defer_loading`、Responses 格式用 `tool_search_output`，但 Chat Completion 格式「has no deferred loading」。

### Q49 工具执行失败该怎么处理？

**标准答案**：在应用侧分三类拦下：参数问题（非法 JSON、不符合 schema）、执行问题（异常、超时）、结果问题（空结果、业务错误）。前两类不执行，把错误文本作为 `tool` 结果回传让模型修正；非幂等操作（扣款、发邮件）用 `tool_call_id` 做幂等键，避免重试造成重复执行。

**追问**：错误文本回传后模型一定能修正吗？——不一定，所以还要设最大调用次数与 deadline，超限就停止并「Tell the caller why you stopped」。

### Q50 工具调用循环要设哪些上限？

**标准答案**：官方要求给整个任务设 deadline 与最大函数调用次数：「A single response can request several calls. Count each call before you run it. Set a timeout for each call that fits within the remaining time.」Responses 的 `max_tool_calls` 只限制内置工具调用，自定义函数的上限由应用自己执行。

**追问**：为什么要「count each call before you run it」？——一次响应可能带多个调用，不先计数就可能在最后一次响应里超出预算。

### Q51 流式场景下工具调用怎么拼？

**标准答案**：工具调用以 `delta.tool_calls` 增量到达，按 `index` 分组：首帧带 `id` 与 `function.name`，后续帧只带 `function.arguments` 的片段，要按顺序拼接；结束帧 `finish_reason=tool_calls`。本机实测四帧拼出 `{"location":"Hangzhou"}`，`json.loads` 后再校验。

**追问**：流式工具调用有什么好处？——可以在参数还没生成完时就显示「正在调用哪个函数、参数是什么」，官方称可以「showing the arguments in real time」。

### Q52 Anthropic 的工具调用格式和 OpenAI 有什么不同？

**标准答案**：工具定义平铺 `{"name", "description", "input_schema"}`，没有 `type: function` 包装；模型在 `content` 里返回 `tool_use` 块，`input` 是对象而不是 JSON 字符串；应用把结果作为 `tool_result` 块放进下一条 `user` 消息，带 `tool_use_id` 与 `is_error`；`stop_reason` 为 `tool_use`。

**追问**：配对规则怎么表述？——「an assistant message containing tool_use blocks must be followed immediately by a user message whose first blocks are tool_result blocks, one for each tool_use ID」。

### Q53 能在对话历史里插入一条不是模型生成的工具调用吗？

**标准答案**：三套协议都接受，但形状不同：Anthropic 要求 `tool_use` 块后紧跟以 `tool_result` 开头的 `user` 消息；Responses 要求 `function_call` 项后紧跟同 `call_id` 的 `function_call_output`；Chat Completions 要求 `assistant(tool_calls)` 后紧跟每个 id 一条的 `tool` 消息。插入调用不会自动声明工具，Chat Completion 格式下模型只能调用 `tools` 数组里有的工具。

**追问**：system 消息能插在工具调用和结果之间吗？——不能，三套协议都支持会话中途的 system 消息，但它「cannot split a tool call from its results」。

### Q54 工具集在会话中途改变会怎样？

**标准答案**：Chat Completion 格式没有延迟加载，改工具集只能整体重发 `tools` 数组，而工具定义注入在前导提示词里，改了就破坏提示缓存的前缀匹配。DeepSeek 文档建议用延迟加载：加载记录追加在历史末尾，已缓存前缀保持有效，只有追加部分是未命中。

**追问**：那怎么做「按需加工具」？——把大工具目录放在检索工具后面，模型先调 `search_tools`，应用再以 `tool_reference`（Anthropic 格式）或 `tool_search_output`（Responses 格式）把命中的工具加进历史。

### Q55 工具的 `description` 和系统提示怎么分工？

**标准答案**：`description` 说明单个函数的目的、参数格式与输出含义；系统提示说明策略：何时用、何时不用、多个工具之间的优先级、失败时怎么办。官方类比是「Can an intern correctly use the function given nothing but what you gave the model?」，并提醒给推理模型加示例反而可能降低效果。

**追问**：怎么防止模型传非法状态？——「Use enums and object structure to prevent invalid states」，例如不要让模型同时传 `on: bool` 与 `off: bool`。

### Q56 本机是怎么验证工具调用循环的？

**标准答案**：用 Python 标准库 `http.server` 搭 mock：第一轮请求返回 `tool_calls`；第二轮在服务端校验消息配对（`assistant(tool_calls)` 之后全是 `tool`、数量与 id 一致）后返回最终答复。客户端用 jsonschema 做 strict 校验，跑了单工具、并行、编造参数、截断 JSON 四个场景；Java 版用 `HttpClient` + Jackson 跑同一套，历史角色序列都是 `developer, user, assistant(tool_calls), tool`。

**追问**：mock 的 `usage` 能当真实数据吗？——不能，那是示例值；真实 token 用量必须对真实模型实测。

## 7 上下文窗口

### Q57 上下文窗口里包含哪些 token？

**标准答案**：「The context window is the maximum number of tokens that can be used in a single request. This max tokens number includes input, output, and reasoning tokens.」输入侧有系统指令、全部历史、工具定义、本轮输入；输出侧有可见回答与推理 token。帮助中心把请求大小限制、API 速率限制、月度用量或消费上限列为三种互不替代的限制。

**追问**：`max_completion_tokens` 和窗口是什么关系？——它是输出上限，输入估算加它不能超过窗口；推理模型还要给推理 token 留余量。

### Q58 为什么说多轮对话的累计输入是平方增长的？

**标准答案**：无状态 API 每轮重发全部历史，第 n 轮的输入等于系统指令加上前 n-1 轮的用户与助手消息，随 n 线性增长；把每轮加起来就是平方级。本机实测：系统指令 1,500、每轮新增 600 token，第 1 轮输入 1,700、第 10 轮 7,100，累计 44,000，约等于 10² / 2 乘 600 加上系统指令部分。

**追问**：这对成本意味着什么？——十轮对话累计输入是单轮的二十多倍，系统指令部分被重付了十次，这正是提示缓存要解决的问题。

### Q59 超过上下文窗口会发生什么？

**标准答案**：官方说法是「Tokens generated in excess of the context window limit may be truncated in API responses」，JSON 模式下 `finish_reason=length` 可能意味着「the conversation exceeded the max context length」，错误码里有 `context_length_exceeded`。不同厂商行为不同，有的截断有的直接报错，客户端不能依赖截断。

**追问**：客户端应该怎么预防？——发送前预算输入（分词器估算加结构开销）加 `max_completion_tokens` 不超过窗口；超了就裁剪、摘要或分段。

### Q60 Responses 的 `previous_response_id` 解决了什么，没解决什么？

**标准答案**：解决了带宽与客户端状态管理：只传新的用户消息，服务端凭 id 接上历史，Response 对象默认保存 30 天。没解决成本：「all previous input tokens for responses in the chain are billed as input tokens in the API」。

**追问**：Chat Completions 用户怎么办？——自己回传全部历史，裁剪与摘要都在客户端做。

### Q61 什么是 compaction？

**标准答案**：Responses 的上下文压缩：在创建请求里设 `context_management` 与 `compact_threshold`，服务端在渲染后的 token 数越过阈值时自动压缩，返回一个加密的、不可读的 compaction item 把关键状态与推理带进下一轮；也可以单独调 `/v1/responses/compact`。它「carries forward key prior state and reasoning into the next run using fewer tokens」。

**追问**：压缩后哪些配置会保留？——会话里显式设置过的 `reasoning.effort` 与 `text.format` 会在 compaction item 之后以一条新的 `configuration_update` 重新下发。

### Q62 各家的上下文窗口有多大？

**标准答案**：以文档为准：DeepSeek 定价页写 `deepseek-flash` 与 `deepseek-v4-pro` 上下文 1M、最大输出 384K；OpenAI 定价页以 272,000 输入 token（含缓存）为 Short 与 Long 的分界，超过后整次请求按 Long 价；OpenAI 各模型的窗口与最大输出、Anthropic 的窗口数字以官方模型页为准，本篇未抓取到数字。

**追问**：窗口大就等于好用吗？——不是，长上下文的检索与推理质量会下降，而且长输入按 Long 价计费；能靠检索与压缩解决的不要硬塞窗口。

### Q63 多轮对话里系统指令为什么会被反复计费？

**标准答案**：因为它是每轮请求的一部分，无状态 API 不记得上一轮的内容，只能每轮重发；累计输入里系统指令部分等于它的大小乘以轮数。本机实测的 10 轮里，1,500 token 的系统指令被付了 10 次，占累计输入 44,000 的三分之一以上。

**追问**：怎么避免？——把它放在最前面以命中提示缓存（读取价 0.1 倍或 0.05 倍），或改用会话内不变的 developer 消息而不是请求级 `instructions`。

### Q64 「上下文组织」要解决的核心问题是什么？

**标准答案**：在有限的窗口与成本下，让模型每轮都拿到刚刚好的信息：预算（输入加输出不超窗口）、裁剪（丢掉最旧或最不相关的轮次）、压缩（把长历史摘要成更少的 token，服务端的 compaction 是一种）、记忆分层（会话内短期记忆与会话外长期记忆分开存）。本篇只讲清窗口与计费的机制，这些手法在后续专题里展开。

**追问**：裁剪历史时要注意什么？——不要把 `assistant(tool_calls)` 和它后面的 `tool` 消息拆开，否则下一次请求会被拒绝。

## 8 计费

### Q65 账单上的 token 分哪几类？

**标准答案**：四类：输入 token（prompt tokens）；输出 token（Chat Completions 叫 completion tokens）；缓存输入 token（走提示缓存复用的输入，价格不同）；推理 token（推理模型内部使用，计入输出并按输出计费）。

**追问**：`total_tokens` 包括缓存命中的 token 吗？——包括，`cached_tokens` 是 `prompt_tokens` 的子集而不是额外项。

### Q66 OpenAI 现在的价目表长什么样？

**标准答案**：2026-12-27 抓取的 Standard 档（每百万 token，美元，Short 指 272,000 输入以内）：gpt-6.3-astra 输入 8、输出 40、缓存输入 0.40、30 分钟缓存写入 10、12 小时写入 20；gpt-6.2-sol 为 2 / 10 / 0.10 / 2.50 / 5；gpt-6.1-terra 为 1 / 5 / 0.05 / 1.25 / 2.5；gpt-6-luna 为 0.10 / 0.50 / 0.01 / 0.125 / 0.25。Long 档（输入超过 272,000）输入翻倍、输出 1.5 倍。

**追问**：这些价格能直接写进系统吗？——不能写死，要做成可配置并带日期，厂商调价频繁；代码里只保留「输入、缓存输入、输出、写入」四个价位的结构。

### Q67 DeepSeek 的计价有什么特点？

**标准答案**：三个特点：按峰谷计价，高峰为周一至周五（不含中国法定节假日）UTC 01:00 到 04:00 与 06:00 到 10:00，低谷价是高峰价的一半；缓存命中与未命中差 50 倍（deepseek-flash 命中 0.003 / 0.006、未命中 0.15 / 0.30、输出 0.60 / 1.20，每百万 token 美元）；`deepseek-v4-pro` 分别为 0.022 / 0.044、0.66 / 1.32、1.98 / 3.96。

**追问**：对使用方式有什么启示？——多轮对话与长系统指令一定要命中缓存，离线批处理尽量排到低谷时段。

### Q68 Batch、Fast、Flex 是什么？

**标准答案**：都是服务等级。OpenAI 的 Batch 为半价（gpt-6.3-astra、gpt-6.2-astra、gpt-6.2-sol 只支持 Batch 不支持 Flex）；Fast 档全部翻倍（Priority processing 于 2026-07-30 更名为 Fast mode）；Ultrafast 为 3 倍（促销到 2027-02-28，之后 6 倍）；其他模型符合条件的后台请求 Flex 按 2 小时窗口便宜 30%、8 小时窗口便宜 40%。请求里用 `service_tier` 选（`auto` / `default` / `flex` / `scale` / `priority` / `fast`），响应里的 `service_tier` 是实际使用的档。

**追问**：什么任务适合 Batch 或 Flex？——不要求即时响应的离线评估、批量打标、报告生成；在线交互路径用 Standard 或 Fast。

### Q69 推理 token 怎么影响账单？

**标准答案**：它按输出价计费但不可见。本机按 gpt-6.2-sol 计：输入 5,000、可见回答 80，推理 0 / 1,200 / 6,000 时 `completion_tokens` 为 80 / 1,280 / 6,080，费用 0.0108 / 0.0228 / 0.0708 美元，可见回答完全一样长。

**追问**：怎么发现推理开销过大？——看 `completion_tokens_details.reasoning_tokens`（Anthropic 看 `output_tokens_details`），与可见文本的 token 数比较。

### Q70 怎么估算一次调用的成本？

**标准答案**：三类 token 分别乘价再相加：输入未命中部分乘输入价，命中部分乘缓存价，输出（含推理）乘输出价，有缓存写入再加写入费。本机实测：20,000 输入加 2,000 输出在 gpt-6.3-astra 全未命中 0.24 美元、输入全命中 0.088 美元，省 63.3%；在 deepseek-flash 高峰 0.0084 对 0.00252，省 70%。

**追问**：为什么缓存省的比例不是 95%？——因为输出不打折，输出价越高、输出占比越大，缓存能省的比例越低。

### Q71 `n` 大于 1 怎么计费？

**标准答案**：「you are billed for generated tokens across all choices」，输入只算一次、输出按每个 choice 都算。新模型拒绝显式传 `n`，连 `n=1` 也不行。

**追问**：旧的 Completions 接口的 `best_of` 呢？——官方提醒它可能生成未返回的候选，`best_of=3` 最多产生 3 乘 `max_tokens` 的输出费用，而且「Do not assume that n or best_of is supported by another API or model」。

### Q72 怎么在系统里记录和监控成本？

**标准答案**：每次请求落盘 `usage` 的全部字段（含 `details` 与 `service_tier`），按模型、按用户、按功能聚合；流式请求要处理拿不到 usage 的中断情况并标记；用分词器做发送前预估、用 usage 做事后对账；厂商的用量仪表盘做总账核对。

**追问**：官方对跨模型比价有什么提醒？——「A lower price per million tokens does not necessarily produce a lower total cost: models can tokenize the same text differently and generate different amounts of output or reasoning」，要用代表性任务实测。

## 9 提示缓存

### Q73 提示缓存的原理是什么？

**标准答案**：服务端把一次请求已经算过的前缀状态保存下来，后续请求的前缀「the unchanged tokens at the beginning of a prompt」完全一致时直接复用。可缓存的前缀可以包含厂商隐藏指令、developer 消息、工具定义与含文本、图片、文档、音频的历史。命中部分按更低的缓存输入价计费。

**追问**：命中条件有多严？——整段渲染后的前缀必须完全一致，前缀里任何内容或相关设置变了，变化处之后就不能命中。

### Q74 怎样布置提示词才能命中缓存？

**标准答案**：会话内不变的内容放最前（系统指令、工具定义、长文档），每轮都变的内容放最后（本轮输入、时间戳、用户 ID）；工具集不要在会话中途改；可复用的指令写进第一条 developer 消息而不是请求级 `instructions`；用稳定的 `prompt_cache_key` 帮路由（GPT-5.6 之前的模型）。

**追问**：图片也会影响命中吗？——会，图片在前缀里，且图片压缩等设置不同会导致重放的历史匹配不上。

### Q75 OpenAI 的缓存写入要收费吗，有效期多久？

**标准答案**：GPT-5.6 及以后的模型缓存写入要收费：30 分钟生命周期 1.25 倍普通输入价，Responses 可选 12 小时生命周期 2.5 倍；读取价 0.1 倍，部分 GPT-6.x 模型 0.05 倍。最小可缓存前缀 1,024 token。有效期：`in_memory` 通常闲置 5 到 10 分钟过期、最长 1 小时；扩展保留通常 30 分钟、最长 24 小时。写入不是额外加费，每个输入 token 只按未命中、读取、写入三种价之一计一次。

**追问**：写一次读一次划算吗？——官方算过（按 0.1 倍读取价）：写一次加完整复用一次是 1.35 倍普通输入成本，不用缓存处理两次是 2 倍；十次请求是 2.15 倍对 10 倍。

### Q76 DeepSeek 的上下文缓存有什么不同？

**标准答案**：磁盘缓存默认开启，命中要求前缀完整匹配一个「cache prefix unit」，单元在三种时机落盘：每次请求在用户输入结束与模型输出结束位置、多次请求的共同前缀被检测到时、长输入输出按固定 token 间隔。所以 `A + B` 之后的 `A + C` 不命中，但第三轮 `A + D` 能命中被单独落盘的 `A`。构建秒级、几小时到几天清理、best-effort。用量字段是 `prompt_cache_hit_tokens` 与 `prompt_cache_miss_tokens`。

**追问**：缓存影响输出的随机性吗？——不影响，缓存只匹配输入前缀，输出仍由推理生成并受 `temperature` 等参数影响。

### Q77 三家的缓存用量字段怎么对应？

**标准答案**：OpenAI Chat Completions 读 `usage.prompt_tokens_details.cached_tokens`，写入量看 `cache_write_tokens`（上报值按 128 向下取整）；Anthropic 读 `cache_read_input_tokens`，写入看 `cache_creation_input_tokens`，断点用 `cache_control` 标记；DeepSeek 读 `prompt_cache_hit_tokens`，未命中量看 `prompt_cache_miss_tokens`，断点自动。

**追问**：命中率突然下降先查什么？——前缀哪里变了：系统指令改了字、工具数组顺序变了、动态内容被放到了前面、`prompt_cache_key` 不稳定导致路由到别的机器。

## 10 工程实践与排错

### Q78 调用失败时怎么读错误？

**标准答案**：先看 HTTP 状态码：400 是请求非法或参数与模型不兼容，401 是 key 缺失或被撤销、客户端 IP 未授权，429 是请求过多，500 是服务端内部错误。再看错误体 `{"error": {"message", "type", "param", "code"}}`：`type` 如 `invalid_request_error`，`param` 指出出错参数，`code` 如 `context_length_exceeded`、`rate_limit_exceeded`。流开始后的错误在 `data:` 帧的 `error` 字段里。

**追问**：请求大小限制和速率限制是一回事吗？——不是，帮助中心明确「These request-size limits are separate from API rate limits and monthly usage or spend limits」，超窗口改请求，被限流只能等待或降级。

### Q79 重试策略应该怎么定？

**标准答案**：工程实践：429 与 5xx 用带抖动的指数退避，尊重响应里的重试提示；400 与 401 重试无意义；流式请求重试要么从头（已输出内容会重复）要么只重试未开始的部分；工具循环里重试「再请求模型」是安全的，重试「执行工具」要看幂等性。

**追问**：非幂等工具怎么保证不重复执行？——用 `tool_call_id` 做幂等键，执行前查是否已执行过。

### Q80 一个可靠的 LLM 客户端要具备哪些能力？

**标准答案**：请求侧按用途分组理解参数并按厂商能力探测；计数侧发送前估算、发送后以 `usage` 为准并落盘；流式侧按空行切帧、按字节缓冲、判空 `delta.content`、按 `index` 跟踪、把 `[DONE]` 加 `finish_reason` 当唯一成功条件、单独处理错误帧与中断；工具侧先解析再校验、失败以 `tool` 结果回传、配对与并行、设 deadline 与调用上限、幂等键；窗口侧预算输入加输出、裁剪不拆散工具配对；成本侧三档价分开算、静态前缀放最前；错误侧区分状态码、流中错误与截断，重试只对 429 与 5xx。

**追问**：本机实验里最值得记住的一个细节是什么？——断连时 `IncompleteRead` 的 `partial` 里还有最后一帧，不喂回解析器就会把错误帧丢掉；真实网络里任何断连都可能这样。

## 实战复盘

（由用户补充：每场面试后把答不上来的点、被追问到的细节、实际项目里踩过的坑写在这里。）
