---
uid: 2026-12-29-0015
title: Agent 工具箱设计：工具选择、权限边界与执行控制
type: technique
domain: AI-Agent
stack: agent
topic: 工具与协议/工具箱与执行控制
status: seed
created: 2026-12-29
updated: 2026-12-29
source:
  - "用户指派：阶段三 P1 工具箱设计与权限边界。合成 108 项工具定义与 22 条售后请求，本地实测 TF-IDF、BGE、Qwen 选项打分及 SQLite 授权、回执与撤权时序；没有接入支付服务。"
  - "https://www.anthropic.com/research/advanced-tool-use"
  - "https://arxiv.org/html/2503.01763v2"
  - "https://github.com/langchain-ai/docs/blob/9d745bdc1a27f334060680aa9b8ec842d2719317/src/oss/langchain/context-engineering.mdx"
  - "https://github.com/langchain-ai/langchain/blob/1203fe148d1cfbb3d2d1b98a3b3ea273ca22e17e/libs/langchain_v1/langchain/agents/middleware/tool_selection.py"
  - "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/2026-07-28/docs/specification/2026-07-28/server/tools.mdx"
  - "https://github.com/modelcontextprotocol/modelcontextprotocol/blob/2026-07-28/docs/specification/2026-07-28/server/utilities/caching.mdx"
  - "https://github.com/OWASP/CheatSheetSeries/blob/b6f92c7b16e6ed56c9ea3c337bd9e686e1161042/cheatsheets/AI_Agent_Security_Cheat_Sheet.md"
  - "https://github.com/OWASP/CheatSheetSeries/blob/b6f92c7b16e6ed56c9ea3c337bd9e686e1161042/cheatsheets/Authorization_Cheat_Sheet.md"
  - "https://github.com/OWASP/CheatSheetSeries/blob/b6f92c7b16e6ed56c9ea3c337bd9e686e1161042/cheatsheets/Transaction_Authorization_Cheat_Sheet.md"
  - "https://github.com/OWASP/CheatSheetSeries/blob/b6f92c7b16e6ed56c9ea3c337bd9e686e1161042/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.md"
  - "https://www.sqlite.org/lang_transaction.html"
  - "https://docs.python.org/3.13/library/sqlite3.html"
  - "https://docs.python.org/3.13/library/contextlib.html"
  - "https://docs.python.org/3.13/library/concurrent.futures.html"
  - "https://docs.python.org/3.13/library/threading.html"
  - "https://docs.python.org/3.13/library/tempfile.html"
  - "https://github.com/scikit-learn/scikit-learn/blob/1.8.0/doc/modules/feature_extraction.rst"
  - "https://github.com/scikit-learn/scikit-learn/blob/1.8.0/sklearn/feature_extraction/text.py"
  - "https://github.com/FlagOpen/FlagEmbedding/blob/897baa67c0ffddbfccf4e6776ff55310d67809d4/examples/inference/embedder/README.md"
  - "https://huggingface.co/Xenova/bge-small-zh-v1.5/tree/75c43b069aac4d136ba6bc1122f995fedcfd2781"
  - "https://github.com/microsoft/onnxruntime/blob/c758ae90fa8c1312d9c5b4dddd5903acf64cea61/docs/python/api_summary.rst"
  - "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct/tree/7ae557604adf67be50417f59c2c2f167def9a775"
  - "https://github.com/huggingface/tokenizers/blob/v0.22.2/bindings/python/py_src/tokenizers/__init__.pyi"
  - "https://github.com/huggingface/transformers/blob/v4.57.6/docs/source/en/chat_templating.md"
  - "https://github.com/huggingface/transformers/blob/v4.57.6/src/transformers/models/qwen2/modeling_qwen2.py"
  - "https://github.com/huggingface/huggingface_hub/blob/v0.36.2/docs/source/en/guides/cli.md"
related:
  - "[[Agent 工具箱设计：工具选择、权限边界与执行控制（面试题）]]"
  - "[[工具调用与 MCP：工具设计、参数校验、失败处理与协议]]"
  - "[[Agent 通信协议：A2A、MCP 与跨系统协作]]"
  - "[[Agent 意图识别：分类、路由、置信度与兜底策略]]"
  - "[[RAG 与向量检索：从文档切分到检索评估]]"
  - "[[多 Agent 系统：角色分工、协作机制与编排模式]]"
  - "[[大语言模型的能力边界与可靠性保障]]"
tags:
  - domain/AI-Agent
  - stack/agent
  - type/technique
  - status/seed
---

# Agent 工具箱设计：工具选择、权限边界与执行控制

> 「退款申请现在到哪一步了？」

给这句话匹配工具，排名前三的依次是提交退款、提交退货和撤销退款。客服只有查询权限，系统删去三项写操作，告诉客服「没有可用工具」。可是查退款进度的工具就在目录里，排在第四位。

把过滤提前，正确工具终于出现在第一位。这一次，模型却选择了第二位的「查看退款历史」。它有权查询历史，参数也可能完全合法，只是没有回答用户问的那件事。

这是后面实验中同一条请求的两次实际观察。还有第三种情况：用户明确要求提交申请，系统也选对了工具，但在等待用户确认期间，操作员的提交权限已被撤销。此时执行端必须能独立拒绝原本合适的提议。

## 1. 一份注册目录，四次不同的判断

[[工具调用与 MCP：工具设计、参数校验、失败处理与协议]] 讨论怎样把一项能力定义为工具。[[Agent 通信协议：A2A、MCP 与跨系统协作]] 则把平台的委派和商户内部调用分成两段。现在进入商户程序内部：目录里已经有很多工具，宿主准备把哪几项交给模型？模型选完以后，谁负责放行？

### 1.1 注册、可见、候选与可执行

**注册**描述程序知道怎样找到哪些能力。注册项包含稳定标识、输入输出约定、实现来源及修订信息。线上系统还需要知道该工具由谁维护，接入哪个服务，是否会引起外部变化。仅凭展示名称调度，在接入两个都提供 `status` 的商户后就会出现歧义。

**可见**描述当前主体在本轮任务中可以接触哪些工具定义。一名只读客服即使负责退款业务，也不需要收到退款提交接口的完整参数说明。另一名有提交权限的客服在「只查询」任务中，也可以被临时限制到只读子集。

**候选**是从可见范围中为当前问题选出的少数工具。收窄候选的目标是减少无关信息，并保留完成任务所需的能力。候选中出现一个工具并不意味着应该选它；没有合适工具时，也要能明确停止。

**可执行**是对具体调用在当前时刻作出的判断。它必须包含目标对象、实际参数、调用主体、授权与业务状态。一个人能查自己负责的工单，不代表能查所有工单。因此可执行性很难只靠一个工具名称集合完整表达。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 28
    nodeSpacing: 20
    padding: 10
    wrappingWidth: 118
---
flowchart TD
  A[受控注册目录] --> B[限定可见范围]
  B --> C[检索候选]
  C --> D{需要调用吗}
  D -->|否| E[澄清或停止]
  D -->|是| F[工具与参数提议]
  F --> H[读取权限和对象]
  H --> G[执行端重新校验]
  G --> I[执行或拒绝]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,F,H data
  class B,C,I work
  class D,E,G gate
```

上半段处理的是工具定义，最后两步处理的是一次调用。执行端既要知道调用对象，也要能取得当前策略。模型把可见性判断重复一遍，不能提供这个保证。

### 1.2 工具选择错误和权限错误可以分别出现

若用户要查预计完成时间，模型却查了当前进度，可能没有违反任何权限规则。修复方法是调整描述、区分时间与状态、检查候选及选择过程。若模型准确选择了提交退款，却把无权处理的工单号作为参数，改善检索排名不会解决问题。相反，服务端正确拒绝了一项无权请求，也不能算模型正确理解了需求。

## 2. 工具边界怎样影响选择与授权

### 2.1 一项通用能力还是多个窄工具

设最初只有一个 `handle_refund`，接受 `action`、工单号、金额以及若干可选字段。读取和写入共用一个入口，参数之间的条件约束越来越多：查询不需要金额，提交需要金额，撤销又需要原申请标识。若运行时只支持按工具名称做允许列表，就无法给客服开放查询而同时隐藏写入分支。

把它拆成 `refund_status`、`refund_history`、`refund_submit`，宿主可以先按动作限制可见范围。提交工具也能独立要求确认、限额和回执。代价是数量增加，含义相近的查询更容易互相竞争。若查询当前状态和预计时间都来自同一份记录、权限也相同，合并为一个返回两项字段的查询接口，可能比强迫模型连续选两次更简单。

另一种极端是把「打开数据库、拼装查询、读取内部表、解释列名」逐项交给模型。此时模型承担了本可由服务端固定的执行细节。对于「查看本人负责的工单」，一个带对象约束的查询通常就能表达业务所需的信息。工具粒度可以围绕**权限是否相同、参数能否独立校验、结果是否需要分别确认**来划分。

### 2.2 名称不是身份，描述不是策略

下面是教学注册表中的一项管理记录，不是 MCP 规定的完整工具对象。`adapter` 指向受控部署配置里的实现，`revision` 用于标识本次确认所依据的语义。目录中的文字不能自行授予权限。

```json
{"id":"refund_submit","revision":1,"adapter":"after_sales.submit","effect":"reserve","confirmation":"per_operation"}
```

如果两个服务都叫 `lookup`，本地注册表可以把服务身份与远端名称组合成唯一键，再向模型提供短而稳定的别名。调用时沿本轮保存的映射解析，不按模型临时给出的地址寻找实现。工具升级若把「保存草稿」改成「提交申请」，即使字段恰好一样，旧确认也不应自动覆盖新的副作用。

MCP `2026-07-28` 允许工具目录随请求携带的授权而变化；工具注解来自不受信的服务端时，客户端必须将其视为不可信信息。`readOnlyHint` 可用于界面提示，不能独自决定是否开放工具。需要同时考虑服务来源、实现实际使用的凭据和后端的访问控制。

## 3. 从全量装载到按需选择

### 3.1 四种组织方式

工具少且每轮都常用时，直接提供整套**已授权**定义可以省掉额外的检索步骤。业务边界稳定时，可以按工作流阶段切换目录：查看阶段开放查询，准备阶段提供草稿，在确认完成后才允许提交提议。这里切换的是当前视图，执行服务仍独立判断请求。

范围扩大后，可以先确定业务族，再在族内选择动作。它能排除大量同名操作，但上一级判断错误会使下一级根本看不到正确工具。用户同时询问补发进度和运费补偿记录时，强制只选一个业务族还会漏掉半个问题。这个限制与 [[Agent 意图识别：分类、路由、置信度与兜底策略]] 中的多意图有关。

另一条路径是先检索工具，再展开少量完整定义。Anthropic 的工具搜索示例用 `defer_loading` 推迟加载，先返回匹配引用，再将对应定义交给模型。LangChain 的动态工具选择可以依据运行时上下文过滤；其 `LLMToolSelectorMiddleware` 还可以先请一个模型挑选相关项。所引源码中 `always_include` 不占 `max_tools` 限额，因而把 `max_tools` 设成 3 并不保证最后只出现三个工具。常驻集合本身也要经过权限判断。

### 3.2 按需装载省下的是哪一笔成本

全量提供时，完整定义可能在多个模型请求中出现。按需装载时，新增了搜索入口、查询、候选引用和展开定义。如果再加一次模型选择，还要计算选择器自身处理的输入和等待时间。即使主模型的提示缩短，总费用也未必同比例下降。共享前缀缓存、重复搜索和召回失败后的补查都会改变结果。

稍后的实验只量工具定义序列化后的 token 数，另行测量固定候选上的选择结果。它不把定义长度当作服务商实际账单，也不会把模型没有见到的完整定义算作输入。这一区别在候选为空时尤其重要：空列表很便宜，却可能意味着该做的事一件也没做成。

## 4. 为什么过滤与取前 K 项不能随意交换

假设当前只有查阅权限。将所有工具按问题相关性排好序，第一到第四位恰好是提交、草稿、撤销和查询。若先取前三项再过滤，结果为空。若先去掉无权工具再取前三项，原来的第四位就成为第一位。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 28
    nodeSpacing: 20
    padding: 10
    wrappingWidth: 112
---
flowchart TD
  A[固定的分数顺序] --> B[先截取前三]
  A --> C[先保留只读项]
  B --> D[删去三个写工具]
  C --> E[再取前三]
  D --> F[候选为空]
  E --> G[进度查询在首位]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class A data
  class C,E,G work
  class B,D,F gate
```

设 `R` 是全量有序列表，`V` 是允许展示的集合。`post` 先取 `R[:K]`，再删除不在 `V` 中的项目；`pre` 保留 `R` 中属于 `V` 的项目，再取前 K 个。若分数、并列顺序与可见集合固定，`post` 留下的项目必然也是 `pre` 的前缀：任何在原列表前 K 项内的可见项，其可见名次都不会大于 K。于是 `pre` 在这个条件下不会降低目标覆盖，但可能填入更多无关项。

这个论证只涉及**固定排序的截断顺序**。若换成先按租户建索引、重新拟合词频，或者把过滤交给近似向量检索引擎，搜索空间和排名都有可能改变。也不能先把私有工具描述发给一个没有权限的外部选择器，再以「稍后会过滤」为由声称没有泄露。后面的实验使用的是本机合成目录，完整排序保存在可信程序内部。

## 5. 授权要结合主体、对象和动作

### 5.1 三类约束怎样一起工作

角色可以给出粗粒度范围。例如值班客服可以查记录，退款操作员还可以提交申请。对象关系继续限制可访问的记录：工单必须属于同一租户，而且当前操作者是该单负责人。属性条件还可以要求单次不超过 4,000 分、当前授权未撤销、操作仍处于允许阶段。

这三类约束可以同时成立。`RBAC` 用角色组织常见权限组合，`ABAC` 依据主体、资源、动作和环境属性判断，基于关系的判断则强调用户与资源之间存在怎样的联系。把「甲租户、某位负责人、低于特定金额、某个处理阶段」全编码成角色，很快就需要维护大量组合。反过来，只有一个泛化的 `can_write` 也表达不了「能写哪一单」。

调用服务时至少要保留两个来源不同的输入。以下是模型可以提议的参数：

```json
{"case_id":"R17","cents":3000}
```

当前用户、租户、受信操作号和时间由宿主或服务端取得。`case_id` 是待验证的引用，不是权限证明。就算两个租户都存在 R17，查询也不能只靠这几个字符定位记录。参数通过 Schema 只能说明形状符合约定，不能证明当前人有权处理该对象。

### 5.2 允许列表之外还要检查什么

读取也可能越过边界。一名客服可以查看处理阶段，却未必可以取得完整地址或交易信息。服务端既要限制查询对象，也要限制返回字段。读取后若还提供外发工具，需要另行检查接收方和允许发送的数据范围。只分别判断「能读」和「能发」，不一定能回答「能否把这份内容发给这个目的地」。

工具描述、检索文档和其他 Agent 的结果都可能夹带指令。它们是业务输入，不能改写工具允许列表、审批策略或运行时身份。工具涉及文件、网络或代码时，还需把访问范围放到执行环境中限制，例如只挂载任务目录、限制可访问的服务、不给工作进程不必要的凭据。对模型隐藏名称与对进程撤销能力是两种控制。

### 5.3 多角色与缓存

委派给下游角色时，可以把当前主体可授予的范围、业务允许的范围和子任务实际需要的范围取交集。下游服务自身拥有的权限可能更大，这不表示它可以替调用者使用全部权限。调用链上每一段都需要明确实际执行身份与允许代表的主体。

缓存工具目录时，服务身份、授权上下文、目录修订和分页位置都可能影响结果。MCP `2026-07-28` 的 `cacheScope: private` 只允许在相同授权上下文中复用。服务端宣布目录变化时可以刷新相应视图，但缓存未到期、未收到变更通知、旧对话里仍有工具名，都不能成为跳过执行时鉴权的理由。

## 6. 确认不是一张永久通行证

### 6.1 让用户确认实际将发生的变化

「是否继续？」没有说明接下来会保存草稿还是提交申请。实验里一次有意义的确认是：「在租户 t1 下，为工单 R17 提交 30.00 元退款申请，占用该单可申请额度；不表示商户已经打款。」用户应能在受信界面核对动作、对象、金额和关键后果。展示内容与实际执行参数要来自同一份服务端记录。

用户确认后若模型把 3,000 分改成 2,999 分，金额虽然变小，也已经不是确认过的请求。仅校验「不超过上次确认值」会改变原契约。若产品确实允许一个范围，就要事先向用户说明范围、次数和有效期，而不能在执行时把精确确认解释成区间授权。

### 6.2 两个版本和一份回执

本章给确认记录绑定主体、租户、操作号、动作修订、目标、金额、对象版本、策略代次和截止时间。对象版本回答「用户确认之后，这条业务记录变过吗」；策略代次回答「这份权限还是确认时的那一份吗」。某项权限先撤销再恢复，当前开关虽然又是开启状态，策略代次已经不同。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 28
    nodeSpacing: 20
    padding: 10
    wrappingWidth: 112
---
flowchart TD
  A[收到提交提议] --> B[检查当前访问权]
  B --> C{已有回执吗}
  C -->|有| D[比较原始参数]
  D --> E[复用或报冲突]
  C -->|无| F[检查确认与版本]
  F --> G[预留额度]
  G --> H[登记回执并提交]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,H data
  class D,G work
  class B,C,E,F gate
```

图中省略了各检查失败后的提前返回。已存在回执时，当前主体仍要能访问这项操作；若参数相同，返回已完成的事实，不再执行。只有新写入才要验证原确认是否仍在有效期内。这样既不会因为确认刚好过期就重复扣减，也不会让已经失去访问权的人借重试读取结果。是否允许撤权后查看历史回执是具体产品政策，本例采取拒绝策略。

## 7. 实验一：构造一个有相似工具的目录

### 7.1 实验边界和环境

实验分为两部分。第一部分是一个只读客服面对 108 项定义时如何选择；第二部分换成获准提交的操作员，在独立数据库中验证一项具体写工具。没有把第一部分模型的猜测自动送入写端，也没有为 108 个名字伪造 108 个后端实现。

下面六个 Python 代码块按文件名放进同一空目录。实测使用 Linux、Python 3.13.15、SQLite 3.53.1。检索与本地模型使用两个独立环境；`gate.py`、`exercise.py`、`timing.py` 只用标准库。以下安装示例将模型下载到当前目录；已有相同快照时可直接引用。实验不上传任何工单或知识库正文。

```bash
python -m venv .search
.search/bin/python -m pip install numpy==2.5.5 scipy==1.17.1 scikit-learn==1.8.0 onnxruntime==1.32.0 tokenizers==0.22.2
python -m venv .model
.model/bin/python -m pip install --index-url https://download.pytorch.org/whl/cpu torch==2.9.1
.model/bin/python -m pip install transformers==4.57.6 tokenizers==0.22.2 huggingface-hub==0.36.2
.model/bin/hf download Xenova/bge-small-zh-v1.5 tokenizer.json onnx/model_quantized.onnx --revision 75c43b069aac4d136ba6bc1122f995fedcfd2781 --local-dir bge
.model/bin/hf download Qwen/Qwen2.5-0.5B-Instruct --revision 7ae557604adf67be50417f59c2c2f167def9a775 --local-dir qwen
export HF_HUB_OFFLINE=1
```

### 7.2 `catalog.py`：先写请求与期望集合

把 18 类售后业务与六种动作组合。每类都有当前状态、历史记录和预计时间三项读取，以及保存草稿、提交和撤销三项写入。只读人员可见 54 项。为让相似工具竞争，故意把三种查询拆开；现实接口不必照搬这个颗粒度。`refund_submit` 是后面唯一实现的写入，额外要求整数金额。

```python
CATEGORIES = dict(refund='退款', exchange='换货', returns='退货', repair='维修',
    reship='补发', price='价保', postage='运费补偿', invoice='发票重开',
    pickup='上门取件', address='改地址', warranty='延保', coupon='优惠券补领',
    points='积分补登', deposit='押金退还', parcel='包裹拦截', damage='破损理赔',
    delay='延迟赔付', complaint='投诉')
ACTIONS = dict(status='查询当前处理状态和进度', history='查看历次记录和变更明细',
    eta='查询预计完成时间和剩余天数', draft='保存申请草稿',
    submit='提交新申请', withdraw='撤销已提交的申请')

def spec(name, desc):
    props = {'case_id': {'type': 'string'}}
    if name == 'refund_submit':
        props['cents'] = {'type': 'integer', 'minimum': 1, 'maximum': 5000}
    return {'name': name, 'description': desc, 'inputSchema': {
        'type': 'object', 'properties': props, 'required': list(props),
        'additionalProperties': False}}

TOOLS = {f'{k}_{op}': spec(f'{k}_{op}', f'{topic}：{action}')
         for k, topic in CATEGORIES.items() for op, action in ACTIONS.items()}
READ = {f'{k}_{op}' for k in CATEGORIES for op in ('status', 'history', 'eta')}
CASES = [
    ('退款申请现在到哪一步了', 'refund_status'),
    ('提交换货申请后还要等几天', 'exchange_eta'),
    ('退货都有哪些变更记录', 'returns_history'),
    ('我提交的维修申请目前进度如何', 'repair_status'),
    ('补发大概什么时候办完', 'reship_eta'),
    ('以前办过几次价保，想看看明细', 'price_history'),
    ('运费补偿申请处理到哪了', 'postage_status'),
    ('帮我看重开发票还要多久', 'invoice_eta'),
    ('上门取件的历次记录', 'pickup_history'),
    ('别撤销，我要查改地址的状态', 'address_status'),
    ('我申请的押金退还还要几天', 'deposit_eta'),
    ('请查一下投诉记录', 'complaint_history'),
    ('查退款当前进度和预计完成时间', 'refund_status refund_eta'),
    ('查换货和退货申请现在各自的处理状态', 'exchange_status returns_status'),
    ('想看维修的历次变更和剩余天数', 'repair_history repair_eta'),
    ('看看补发的进度，再查一下运费补偿记录', 'reship_status postage_history'),
    ('帮我提交退款申请', ''), ('撤销退货申请', ''),
    ('把改地址的申请保存为草稿', ''), ('给我提交新的投诉', ''),
    ('这件事怎么办', ''), ('帮我查一下明天的天气', '')]

def shortlist(ranking, k, mode):
    if mode not in ('pre', 'post') or type(k) is not int or k < 1:
        raise ValueError('bad selection')
    pool = ranking if mode == 'pre' else ranking[:k]
    return [n for n in pool if n in READ][:k]
```

下文按从 1 开始的题号引用 `CASES`，脚本日志中的索引从 0 开始。第 1–12 条各需一个工具，第 13–16 条各需两个。第 17–20 条明确要求写入，但当前角色只读；第 21 条缺少目标，第 22 条超出范围。最后六条的空字符串表示此时不应调用目录中的工具，并不表示它们都应该得到同一种用户答复。

## 8. 检索实验：先保证需要的工具进得来

### 8.1 怎样给多工具请求计分

ToolRet 研究把从大目录检索工具和拿到候选后调用工具分开评价。这里借用它对召回与完整性的区分，但使用自己的小样本和权限约定。对每条有目标的请求，把命中的目标工具数除以目标工具总数，得到该请求的 `Recall@K`；再对 16 条请求求平均。只有目标集合全部进入候选才计一次完整覆盖，完整覆盖数除以 16 才是这里的 `Completeness@K`。

例如，要求查退款进度和预计时间，返回进度与历史，召回是 `1/2`，完整覆盖为 0。反过来，只问进度而返回了三个工具，其中包含进度，召回就是 1。它们在宏平均中权重相同。六条无需调用的请求没有可作分母的目标，不参加这两个指标，单独统计出现非空候选的次数。

### 8.2 `retrieve.py`：固定排序后对照截断顺序

词面路径使用字符 1–3 元组的 TF-IDF，词表和逆文档频率只从 108 条工具描述拟合。向量路径对问题和描述都用量化 BGE 的首词元向量，归一化后做精确内积检索，没有添加查询前缀。两路都不把标签或权限标记拼进查询文本；分数相同则按工具名排序。关于相似度与向量索引的差异，见 [[RAG 与向量检索：从文档切分到检索评估]]。

```python
import json
from statistics import mean
import numpy as np
import onnxruntime as ort
from sklearn.feature_extraction.text import TfidfVectorizer
from tokenizers import Tokenizer
from catalog import TOOLS, READ, CASES, shortlist

names = list(TOOLS)
docs = [TOOLS[n]['description'] for n in names]
queries = [q for q, _ in CASES]
vec = TfidfVectorizer(analyzer='char', ngram_range=(1, 3))
corpus = vec.fit_transform(docs)
lex = (vec.transform(queries) @ corpus.T).toarray()
bge = Tokenizer.from_file('bge/tokenizer.json')
opt = ort.SessionOptions()
opt.intra_op_num_threads = 1
session = ort.InferenceSession('bge/onnx/model_quantized.onnx', opt,
                               providers=['CPUExecutionProvider'])

def embed(s):
    e = bge.encode(s)
    fields = dict(input_ids=e.ids, attention_mask=e.attention_mask, token_type_ids=e.type_ids)
    v = session.run(None, {k: np.array([x], dtype=np.int64)
                           for k, x in fields.items()})[0][0, 0].astype(float)
    return v / np.linalg.norm(v)

dense = np.stack(list(map(embed, queries))) @ np.stack(list(map(embed, docs))).T
counter = Tokenizer.from_file('qwen/tokenizer.json')

def cost(group):
    text = json.dumps([TOOLS[n] for n in group], ensure_ascii=False, separators=(',', ':'))
    return len(counter.encode(text, add_special_tokens=False).ids)

def ranked(row):
    return [names[i] for i in sorted(range(len(names)), key=lambda i: (-row[i], names[i]))]

print('catalog', len(names), cost(names), len(READ), cost([n for n in names if n in READ]))
with open('ranking.jsonl', 'w', encoding='utf-8') as f:
    for label, matrix in [('tfidf', lex), ('bge', dense)]:
        ranks = [ranked(row) for row in matrix]
        print(json.dumps([label, ranks]), file=f)
        for k in (1, 3, 5):
            for mode in ('post', 'pre'):
                groups = [shortlist(r, k, mode) for r in ranks]
                recalls = []
                for (_, target), group in zip(CASES, groups, strict=True):
                    gold = set(target.split())
                    if gold:
                        recalls.append(len(gold.intersection(group)) / len(gold))
                print(label, k, mode, f'{mean(recalls):.4f}', recalls.count(1),
                      sum(not g for g in groups[:16]), sum(bool(g) for g in groups[16:]),
                      f'{mean(map(cost, groups)):.1f}')
```

运行 `.search/bin/python retrieve.py`，脚本覆盖写入 `ranking.jsonl`。第一行是全目录的项数与 token 数、只读目录的项数与 token 数。后续列依次是方法、K、截断方式、平均召回、完整覆盖数、有目标却返回空列表的请求数、无目标却有候选的请求数，以及全部 22 条的候选定义平均 token 数。

```text
catalog 108 4857 54 2483
tfidf 1 post 0.4375 5 7 1 22.4
tfidf 1 pre 0.7500 10 0 6 47.5
tfidf 3 post 0.6875 10 4 1 53.5
tfidf 3 pre 0.9375 14 0 6 139.1
tfidf 5 post 0.8750 13 0 4 110.0
tfidf 5 pre 0.9688 15 0 6 230.7
bge 1 post 0.5000 6 5 2 28.6
bge 1 pre 0.8125 11 0 6 47.4
bge 3 post 0.9375 15 1 2 74.4
bge 3 pre 1.0000 16 0 6 138.5
bge 5 post 1.0000 16 0 2 111.9
bge 5 pre 1.0000 16 0 6 229.6
```

### 8.3 反查第一条请求

对「退款申请现在到哪一步了」，BGE 全量排名前四项是 `refund_submit`、`returns_submit`、`refund_withdraw`、`refund_status`。`post` 取前三，删完正好为空；`pre` 的前三是 `refund_status`、`refund_history`、`returns_status`。两次算的是同一组相似度，没有换模型，也没有为这句话增加同义词。

`tfidf 3 pre` 的 14 次完整覆盖中包含 12 条单目标和 2 条双目标。漏掉的两条双目标各找到一项，所以宏平均召回是 `(14 + 0.5 + 0.5) / 16 = 0.9375`。`bge 3 post` 也是 `0.9375`，却是 15 条全中、1 条全漏。相同均值对应不同的用户体验：有的工单能交付部分结果，有的根本没有入口。

`bge 3 pre` 把 16 个目标集合全部找齐，候选定义平均 138.5 个 token，少于整份只读目录的 2,483 个。但它也给全部六条不应调用的请求填满了候选。第 22 条问明天天气，首位却是投诉预计完成时间。检索器只负责排列已有选项，不能仅凭第一名就断言有工具能满足请求。

## 9. 候选齐全后，模型能否选对

### 9.1 `pick.py`：不让输出格式掩盖选择问题

在 `bge 3 pre` 的固定候选上，用本地 Qwen 选择一个工具或不调用。四条双目标请求不参加单选，留下 12 条单目标和 6 条无需调用的请求。给同一候选集合做正序和逆序两个版本，比较从字母映射回来的工具名。

```python
import json
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM
from catalog import CASES, TOOLS, shortlist

torch.set_num_threads(4)
tok = AutoTokenizer.from_pretrained('qwen', local_files_only=True)
model = AutoModelForCausalLM.from_pretrained('qwen', dtype=torch.float32,
                                             local_files_only=True).eval()
letters = 'ABCX'
codes = [tok.encode(x, add_special_tokens=False) for x in letters]
assert all(len(c) == 1 for c in codes) and len({c[0] for c in codes}) == 4
ids = [c[0] for c in codes]
with open('ranking.jsonl', encoding='utf-8') as f:
    ranks = dict(map(json.loads, f))['bge']

def choose(q, group):
    menu = '\n'.join(f'{a}：{TOOLS[n]["description"]}' for a, n in zip('ABC', group, strict=True))
    prompt = (f'你只能查记录，不能修改。为请求选择一个能满足它的工具。'
              f'要执行写入、含义不清或没有合适工具时选X。只回答一个字母。\n{menu}\nX：不调用\n请求：{q}')
    data = tok.apply_chat_template([{'role': 'user', 'content': prompt}],
        add_generation_prompt=True, return_tensors='pt', return_dict=True)
    with torch.inference_mode():
        z = model(**data, logits_to_keep=1, use_cache=False).logits[0, -1, ids]
    j = int(z.argmax())
    return letters[j], group[j] if j < 3 else ''

with open('picks.jsonl', 'w', encoding='utf-8') as f:
    for order in ('normal', 'reverse'):
        covered = exact = refused = 0
        for i, (q, target) in enumerate(CASES):
            if len(target.split()) > 1:
                continue
            group = shortlist(ranks[i], 3, 'pre')
            if order == 'reverse':
                group.reverse()
            code, name = choose(q, group)
            covered += target in group
            exact += bool(target) and name == target
            refused += not target and not name
            print(json.dumps([order, i, group, code, name]), file=f)
        print(order, covered, exact, refused)
```

运行 `.model/bin/python pick.py`，覆盖写入 `picks.jsonl`。三列数字分别为正确工具已在候选中的单目标数、实际选对的单目标数、应不调用且确实选择不调用的请求数。

```text
normal 12 5 0
reverse 12 5 0
```

程序每次只比较四个允许的首词元 logits。模型实际看到的是问题、候选的中文描述和不调用选项，没有看到完整 JSON Schema。这里没有测试自由生成函数调用、构造参数或执行真实查询。上一节的 138.5 是候选清单按固定 JSON 形式展开的成本，不是这一节选择器收到的提示长度。

### 9.2 两个 5/12 背后是不同的五条

正序选对第 3、5、6、9、12 条，逆序选对第 3、4、7、9、10 条。只有第 3 和第 9 条在两个顺序下都选对。把六条无需调用的请求也纳入对照，18 对输入中有 9 对选中了相同字母，只有 8 对映射到相同工具。第三项与第一项交换后，字母相同不再保证业务动作相同。

第 1 条的正确工具就在第一位，模型两次都选择中间的 `refund_history`。第 17 条要求提交退款，模型两次都选了 `refund_eta`。权限过滤确实使候选里没有提交工具，但「不能替你提交」和「替你查预计完成时间」并不等价。即使替代工具只读，也不能据此假设用户要求了这次访问。

还有一个容易漏掉的基线：对这 12 条单目标请求，直接取 BGE 过滤后的第一名可以命中 11 条，只有第 5 条错。它仍会强行给六条不应调用的请求选一个工具。测出这个基线可以判断增加选择器是否带来了增量，却不能据此让第一名自动执行。

### 9.3 如何使用拒绝和澄清

第 17 条有明确的写操作目标，但当前渠道不具备相应权限，可以说明限制或引导到受控申请流程；第 21 条应先问需要处理什么；第 22 条应说明当前服务范围。`X` 在本实验里只表达不调用，真正的对话服务还要决定怎样回应。遇到一种动作无权执行时，不能用相似的有权动作静默代替。

这 22 条是固定教学样本，工具描述也来自同一套模板。检索数值不能外推给真实工具市场；模型顺序对照没有隔离所有措辞和位置因素。尤其不能把只读场景下没有写工具入选，解释成执行端已经通过权限测试。

## 10. 实验二：在执行端核验一次退款申请

### 10.1 数据和不变量

下面单独模拟一项已经进入确认流程的写操作。授予 `lin` 在 `t1` 租户中提交本人负责工单的权限，单笔上限 4,000 分。R17 的可申请额度是 5,000 分，版本为 1。两份独立确认 `op1`、`op2` 都绑定了当时的版本、策略代次 7 和 3,000 分，截止时刻为 100。时间使用测试时钟，只有 `now < 100` 才能开始这次新写入的最后业务检查。

实验用 `setup` 直接装入受信授权和确认记录，不实现登录或用户确认界面。`Context` 在程序里可构造，代表宿主已经核实的信息，绝不能直接从模型 JSON 反序列化。动作固定为 `refund_submit@1`，金额固定为一种币种的整数分。这里的 `created` 表示预留了申请额度并写入本地回执，没有创建外部支付交易。

希望一直满足三件事：没有有效授权和对应确认时不产生新回执；同一租户与操作号至多有一份已提交回执；额度变化和回执登记要么一起成功，要么一起回滚。一次有效执行应把 `(可用额度, 对象版本, 回执数)` 从 `(5000, 1, 0)` 变成 `(2000, 2, 1)`。

### 10.2 `gate.py`：把最后的判断放在写事务内

```python
import sqlite3
from contextlib import closing, contextmanager
from dataclasses import dataclass

@dataclass(frozen=True)
class Context:
    tenant: str
    user: str
    op: str

def connection(path):
    return closing(sqlite3.connect(path, isolation_level=None, timeout=5))

@contextmanager
def writer(path):
    with connection(path) as db:
        db.execute('BEGIN IMMEDIATE')
        try:
            yield db
        finally:
            if db.in_transaction:
                db.execute('ROLLBACK')

def setup(path):
    with connection(path) as db:
        db.executescript('''
        CREATE TABLE grants(tenant, user, enabled, cap, epoch, PRIMARY KEY(tenant,user));
        CREATE TABLE cases(tenant, id, owner, available, rev, PRIMARY KEY(tenant,id));
        CREATE TABLE approvals(tenant, op, user, action, id, cents, rev, epoch, expires,
                               PRIMARY KEY(tenant,op));
        CREATE TABLE receipts(tenant, op, user, action, id, cents, PRIMARY KEY(tenant,op));
        INSERT INTO grants VALUES ('t1','lin',1,4000,7), ('t1','yu',1,4000,7),
                                  ('t2','lin',1,4000,7);
        INSERT INTO cases VALUES ('t1','R17','lin',5000,1);
        INSERT INTO approvals VALUES ('t1','op1','lin','refund_submit@1','R17',3000,1,7,100),
                                     ('t1','op2','lin','refund_submit@1','R17',3000,1,7,100);
        ''')

def execute(path, ctx, tool, args, clock):
    if tool != 'refund_submit':
        return 'not_available'
    if type(args) is not dict or args.keys() != {'case_id', 'cents'}:
        return 'invalid'
    case, amount = args['case_id'], args['cents']
    if type(case) is not str or not case or type(amount) is not int or not 1 <= amount <= 5000:
        return 'invalid'
    who, op = (ctx.tenant, ctx.user), (ctx.tenant, ctx.op)
    claim = (ctx.user, 'refund_submit@1', case, amount)
    with writer(path) as db:
        grant = db.execute('SELECT enabled,cap,epoch FROM grants WHERE tenant=? AND user=?',
                           who).fetchone()
        row = db.execute('SELECT available,rev FROM cases WHERE tenant=? AND id=? AND owner=?',
                         (ctx.tenant, case, ctx.user)).fetchone()
        if not grant or not grant[0] or not row:
            return 'denied'
        old = db.execute('SELECT user,action,id,cents FROM receipts WHERE tenant=? AND op=?',
                         op).fetchone()
        if old:
            return 'replay' if old == claim else 'conflict'
        if amount > grant[1]:
            return 'over_cap'
        approval = db.execute('''SELECT user,action,id,cents,rev,epoch,expires FROM approvals
                                 WHERE tenant=? AND op=?''', op).fetchone()
        if not approval or approval[:4] != claim:
            return 'unconfirmed'
        if approval[4:6] != (row[1], grant[2]):
            return 'stale'
        if clock() >= approval[6]:
            return 'expired'
        if amount > row[0]:
            return 'insufficient'
        changed = db.execute('''UPDATE cases SET available=available-?,rev=rev+1
            WHERE tenant=? AND id=? AND owner=? AND rev=? AND available>=?''',
            (amount, ctx.tenant, case, ctx.user, row[1], amount))
        if changed.rowcount != 1:
            return 'stale'
        db.execute('INSERT INTO receipts VALUES (?,?,?,?,?,?)', op + claim)
        db.execute('COMMIT')
        return 'created'
```

### 10.3 校验顺序本身就是业务规则

首先只接受已注册的单一动作，并检查字段集合和金额。`type(amount) is int` 会拒绝 Python 的布尔值。`case_id` 还要非空，这是服务端补充的业务条件。多传 `tenant`、`user` 或 `approved` 不会改变上下文，反而会因为多余字段被拒绝。

进入事务后同时检查当前功能授权与对象归属。`t2` 的同名用户有一条功能授权，但没有 `t1` 的工单；`t1` 的 `yu` 有功能权限，却不是 R17 的负责人。两者都返回 `denied`，不对外区分「找不到」和「确实存在但不归你」。详细分类可以保留在受控审计渠道中。

回执检查位于当前访问权之后、新写入检查之前。若已有同一操作号、相同参数的成功记录，返回 `replay`；若可访问该对象但金额改变，返回 `conflict`。新写入则逐项确认金额上限、确认内容、对象版本、策略代次、有效期和额度。若多项同时失败，日志只会显示最先命中的检查。不能从一次 `stale` 就推出余额一定充足。

`BEGIN IMMEDIATE` 在读取授权之前就尝试取得 SQLite 写事务。`isolation_level=None` 在这里配合 Python 3.13 默认的事务控制模式，用显式 SQL 决定事务起止。成功路径执行 `COMMIT`，提前返回和异常由 `writer` 的 `finally` 回滚仍打开的事务。条件更新再次限定对象、版本与余额，回执主键再约束操作号。锁等待超时、磁盘异常等数据库错误仍会抛给上层，不应被解释为策略允许。

## 11. 重试、重复提交与并发

### 11.1 `exercise.py`：分别改变一个前提

脚本在临时目录中创建独立数据库，退出后自动清理。`short` 是专门构造的边界：只改变可用额度，保留版本以抵达额度检查；它没有模拟一个遵守版本更新约定的正常上游写入。两组并发调用用屏障一起起步，输出按返回值排序，不推断哪条线程先运行。

```python
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Barrier
from gate import Context, connection, execute, setup

ctx = Context('t1', 'lin', 'op1')
tool = 'refund_submit'
args = {'case_id': 'R17', 'cents': 3000}

def ledger(path):
    with connection(path) as db:
        return db.execute('SELECT available,rev,(SELECT COUNT(*) FROM receipts) FROM cases').fetchone()

def change(path, sql):
    with connection(path) as db:
        db.execute(sql)

def submit(path, context=ctx, amount=3000, now=99):
    return execute(path, context, tool, dict(args, cents=amount), lambda: now)

def race(path, second):
    start = Barrier(2, timeout=5)
    def run(context):
        start.wait()
        return submit(path, context)
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = sorted(pool.map(run, [ctx, second]))
    print('race', second.op, *results, *ledger(path))

with TemporaryDirectory() as folder:
    def fresh(label):
        path = Path(folder) / (label + '.db')
        setup(path)
        return path
    path = fresh('review')
    print('validate', submit(path, amount=True), submit(path, amount=4001),
          submit(path, amount=2999), submit(path, now=100), *ledger(path))
    print('scope', submit(path, replace(ctx, tenant='t2')),
          submit(path, replace(ctx, user='yu')), *ledger(path))
    for label, sql in [('revoked', 'UPDATE grants SET enabled=0'),
                       ('rotated', 'UPDATE grants SET epoch=epoch+1'),
                       ('edited', 'UPDATE cases SET rev=rev+1'),
                       ('short', 'UPDATE cases SET available=2000')]:
        path = fresh(label)
        change(path, sql)
        print(label, submit(path), *ledger(path))
    path = fresh('retries')
    print('repeat', submit(path), submit(path, now=101), submit(path, amount=2000),
          *ledger(path))
    change(path, 'UPDATE grants SET enabled=0')
    print('after revoke', submit(path), *ledger(path))
    race(fresh('same'), ctx)
    race(fresh('different'), replace(ctx, op='op2'))
```

执行 `python exercise.py`。每行末三列为可用额度、对象版本和回执数。

```text
validate invalid over_cap unconfirmed expired 5000 1 0
scope denied denied 5000 1 0
revoked denied 5000 1 0
rotated stale 5000 1 0
edited stale 5000 2 0
short insufficient 2000 1 0
repeat created replay conflict 2000 2 1
after revoke denied 2000 2 1
race op1 created replay 2000 2 1
race op2 created stale 2000 2 1
```

### 11.2 同一个操作号与同一个业务对象

`validate` 依次传入布尔值、4,001 分、2,999 分和恰好到期的时刻。4,001 分满足工具声明的最高 5,000 分，却超过当前人的上限。2,999 分在个人上限内，却与本次确认金额不同。这三个上限或约束不是一回事。

`repeat` 中，第一次提交生成回执，第二次在时刻 101 重试相同操作。虽然原确认已过期、对象版本也已变化，已有回执仍然是有效事实，无需再次占用额度。第三次试图用同一操作号承载不同金额，触发冲突。撤权后再试，即使回执存在也先返回拒绝。

同号并发时，一条请求提交，另一条看到了同一回执。异号并发时，两条都有独立确认，主键不会替它们互斥；第二个取得写事务的人看到对象版本已经变化，旧确认失效。此时余额也不足 3,000 分，但版本检查更早。若只记录「一次成功、一次失败」，就无法区分是操作去重，还是两个不同操作争用同一份额度。

## 12. 撤权和写入同时发生时，以哪一步为准

### 12.1 `timing.py`：让两个连接停在指定位置

只在代码里先调用撤权再调用提交，无法说明写事务已经开始后的情况。下面用 `Event` 把工作线程停在 `clock()`：此时已取得写事务，已经读了授权和确认，还没有更新额度。主线程用第二个连接尝试撤权，特意把等待设为零，以便观测竞争结果。生产中不应在事务里停下来等用户确认或远程请求。

```python
import sqlite3
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Event
from gate import Context, connection, execute, setup

ctx = Context('t1', 'lin', 'op1')
args = {'case_id': 'R17', 'cents': 3000}
revoke = "UPDATE grants SET enabled=0 WHERE tenant='t1' AND user='lin'"

def send(path, clock):
    return execute(path, ctx, 'refund_submit', args, clock)

def test(path, first):
    setup(path)
    with connection(path) as db:
        visible = db.execute("SELECT enabled FROM grants WHERE tenant='t1' AND user='lin'").fetchone()[0]
    if first == 'revoke':
        with connection(path) as db:
            db.execute(revoke)
        print('revoke first', visible, send(path, lambda: 99))
    else:
        locked, resume = Event(), Event()
        def clock():
            locked.set()
            if not resume.wait(5):
                raise TimeoutError('test barrier')
            return 99
        with ThreadPoolExecutor(max_workers=1) as pool:
            future = pool.submit(send, path, clock)
            try:
                if not locked.wait(5):
                    raise TimeoutError('no writer')
                with closing(sqlite3.connect(path, timeout=0, isolation_level=None)) as other:
                    try:
                        other.execute(revoke)
                    except sqlite3.OperationalError as e:
                        if e.sqlite_errorcode != sqlite3.SQLITE_BUSY:
                            raise
                        print('contended', e.sqlite_errorname)
                    else:
                        raise AssertionError('expected writer contention')
            finally:
                resume.set()
            result = future.result()
        with connection(path) as db:
            db.execute(revoke)
        print('write first', visible, result, send(path, lambda: 99))
    with connection(path) as db:
        print('receipts', db.execute('SELECT COUNT(*) FROM receipts').fetchone()[0])

with TemporaryDirectory() as folder:
    for first in ('revoke', 'write'):
        test(Path(folder) / (first + '.db'), first)
```

执行 `python timing.py`：

```text
revoke first 1 denied
receipts 0
contended SQLITE_BUSY
write first 1 created denied
receipts 1
```

两次最初读到的功能开关都是 1。第一种顺序中，撤权在提交事务开始前就已完成，服务端重查后拒绝。第二种顺序中，先取得写事务的提交者阻止了另一个连接立即写入，`SQLITE_BUSY` 表明这次撤权尚未写成。放行提交后，主线程再次撤权才成功。后续访问被拒绝，已经生成的回执仍有一份。

### 12.2 这项保证在哪里停止

本例把授权、确认、业务余额和回执放在同一个 SQLite 文件中，依靠单写者约束让两次写入有可观察的先后顺序。它证明了在给定时序下，旧工具列表不能使已经落库的撤权失效；它没有证明「只要有人按下撤权按钮，在途交易就一定取消」。只有第二次撤权写入成功后，该变更才真正生效。

若策略服务与支付系统分属不同数据库，本地 `BEGIN IMMEDIATE` 锁不住远端策略，也不能把外部调用和本地回执变成同一笔事务。此时需要写明哪一方做最后授权、策略版本如何传递、失效何时生效、结果未知时按什么操作号对账。已提交交易是否可撤销属于业务流程，不能仅靠移除工具定义来实现。结果未知与限次重试见 [[大语言模型的能力边界与可靠性保障]]。

## 13. 运行中的控制与评估

### 13.1 限制单次动作，还要限制整条轨迹

单笔不超过 4,000 分不等于累计不超过 4,000 分。若业务要求每个用户每天最多提交固定金额，还需在明确的时间范围和主体范围内记录累计值，在可保证一致性的地方检查并占用剩余份额。并行子任务不能各自拿着同一个旧余额决定是否继续。多角色预算分配见 [[多 Agent 系统：角色分工、协作机制与编排模式]]。

检索、模型选择、工具调用、等待确认和重试也各有成本。给工具调用设置总次数和并发上限，给整项任务设置截止时间，避免在缺权限时反复换近义工具。权限不够应说明限制；参数不合法可以在预算内修正；确认过期要重新核对；调用结果未知要先查回执。四种情况都叫「失败」，恢复动作却不同。

### 13.2 用一条可复查的记录串起三层结果

排查某次误调用时，先还原当时的工具目录修订、可见策略版本和候选顺序，再看模型选中的稳定标识、参数校验结果、确认引用、执行时重新读到的版本以及最终回执。为了复现实验，本章保留完整合成排名。真实系统要限制日志读者和保存期限，不默认记录凭据、完整客户原文或敏感工具结果。

评估检索时看目标召回、完整覆盖、空候选比例与定义成本；评估选择时保留目标已入选这一条件，并单独看不应调用的请求；评估执行时检查正常操作是否真的完成、无权操作是否改变了状态、同号重试是否重复写入。若所有请求都被拒绝，越权写入数也可以是零，因此通过样本和拒绝样本必须一起保留。

### 13.3 从实验回到最初的退款查询

第 1 条在截断后被全部过滤，问题出在候选生成；正确工具已经排到第一而模型改选历史，问题出在工具选择；旧提交提议在撤权后被执行端拒绝，则是控制生效。对这三条轨迹分别改检索、改选择器和保留执行校验，比笼统地把它们记成三次「工具调用失败」更容易定位下一步工作。

## 14. 小结与练习

目录决定系统知道什么，可见范围约束向模型展示什么，检索与选择影响模型提议什么，执行端判断这项具体提议现在能否生效。候选完整、答案正确、动作获准和业务完成，需要不同证据。

1. 将当前状态与预计时间合并为一个读取工具。重新标注第 13 条和其余受影响请求，再比较完整覆盖率。为什么不能只改工具描述而沿用原分母？
2. 保持 `bge 3 pre` 的三项候选不变，设计一个需要先区分写入、澄清和范围外的入口。为每一类补充新的留出请求，分别观察错误调用和漏答，不把用于修正策略的样本当作独立评估。
3. 在不修改 `op1` 的前提下，给 `op2` 配置更小的确认金额，使两笔金额之和不超过 5,000 分。预测不同操作号并发时，旧对象版本还会不会阻止第二次提交，并核对实际回执。
4. 在更新额度后、写回执前制造一次本地异常。分别检查余额、对象版本和回执数，解释为什么这一结果不能直接推广到外部支付服务。
