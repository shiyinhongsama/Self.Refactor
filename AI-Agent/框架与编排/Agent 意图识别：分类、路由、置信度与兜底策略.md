---
uid: 2026-12-29-0009
title: Agent 意图识别：分类、路由、置信度与兜底策略
type: technique
domain: AI-Agent
stack: agent
topic: 框架与编排/意图识别与路由
status: seed
created: 2026-12-29
updated: 2026-12-29
source:
  - "用户指派：阶段三 P1 意图识别专题。用 79 条自编售后样本在本机对照关键词、BGE、字符 TF-IDF 与逻辑回归、Qwen 首词元打分。类别、成本和兜底状态取教学设定，未连接真实业务。"
  - "https://docs.cloud.google.com/dialogflow/cx/docs/concept/intent"
  - "https://docs.cloud.google.com/dialogflow/cx/docs/concept/agent-settings"
  - "https://docs.langchain.com/oss/python/langgraph/workflows-agents"
  - "https://aclanthology.org/D19-1131/"
  - "https://aclanthology.org/2023.acl-industry.64/"
  - "https://proceedings.mlr.press/v70/guo17a.html"
  - "https://github.com/RasaHQ/rasa/blob/60a3cff9c08183760355b07bd60f5223d8916d6b/rasa/nlu/classifiers/fallback_classifier.py"
  - "https://github.com/scikit-learn/scikit-learn/blob/1.8.0/doc/modules/feature_extraction.rst"
  - "https://github.com/scikit-learn/scikit-learn/blob/1.8.0/sklearn/linear_model/_logistic.py"
  - "https://github.com/scikit-learn/scikit-learn/blob/1.8.0/doc/modules/calibration.rst"
  - "https://github.com/scikit-learn/scikit-learn/blob/1.8.0/doc/modules/classification_threshold.rst"
  - "https://github.com/scikit-learn/scikit-learn/blob/1.8.0/sklearn/metrics/_classification.py"
  - "https://github.com/scipy/scipy/blob/v1.17.1/scipy/special/_logsumexp.py"
  - "https://huggingface.co/BAAI/bge-small-zh-v1.5"
  - "https://huggingface.co/Xenova/bge-small-zh-v1.5/tree/75c43b069aac4d136ba6bc1122f995fedcfd2781"
  - "https://github.com/microsoft/onnxruntime/blob/main/docs/python/api_summary.rst"
  - "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct/tree/7ae557604adf67be50417f59c2c2f167def9a775"
  - "https://github.com/huggingface/transformers/blob/v4.57.6/docs/source/en/chat_templating.md"
  - "https://github.com/huggingface/transformers/blob/v4.57.6/src/transformers/models/qwen2/modeling_qwen2.py"
  - "https://github.com/huggingface/huggingface_hub/blob/v0.36.2/docs/source/en/guides/cli.md"
  - "https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/Authorization_Cheat_Sheet.md"
  - "https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/Transaction_Authorization_Cheat_Sheet.md"
related:
  - "[[Agent 意图识别：分类、路由、置信度与兜底策略（面试题）]]"
  - "[[Agent 任务拆解：从模糊需求到可执行计划]]"
  - "[[Prompt 工程：结构化提示、示例学习与迭代优化]]"
  - "[[大语言模型的能力边界与可靠性保障]]"
  - "[[工具调用与 MCP：工具设计、参数校验、失败处理与协议]]"
  - "[[LangChain 与 LangGraph：链式调用、图编排与状态持久化]]"
tags:
  - domain/AI-Agent
  - stack/agent
  - type/technique
  - status/seed
---

# Agent 意图识别：分类、路由、置信度与兜底策略

> 用户说「我要取消退款」。一个只认识申请退款、查询退款进度和换货的分类器，给「申请退款」打出了 0.9714 的分数。

这不是把小数点写错了。后面的实验会复现这个结果。更值得注意的是，打出这个分数的分类器在 18 条属于这三个类别的测试请求里答对了 17 条。它能相当好地区分三种已知需求，却没有学过怎样判断用户是否在说第四件事。

在 [[Agent 任务拆解：从模糊需求到可执行计划]] 中，程序已经知道用户想核对退款差额，才能从答复反推需要哪些记录。现在把这个已知条件拿掉。面对一句自然语言，系统要决定用户想改变什么、谈的是哪个对象、当前信息够不够，以及选错流程会造成什么后果。

## 1. 从一句话到一次路由

### 1.1 话题相同，任务不同

「帮我申请退款」「帮我查一下退款」「帮我取消退款」都在谈退款。若任务是把对话归入售后频道，给它们同一个标签已经够用。若下一步会打开申请表、读取已有退款单或撤销申请，三个请求就必须分开。

**意图**是用户在当前对话状态下希望系统完成的事情。**分类**是在给定候选集合中辨别这种目标。**路由**则决定把这次请求交给哪个处理流程，或者暂时不进入任何业务流程。意图可以识别正确而路由错误，例如正确判断用户要查进度，却因为上次对话留下的编号，查了另一笔退款。

从程序接口看，识别器的输入是话语与必要的对话状态，输出是候选目标、分数和参数线索。路由器还要接收服务端确认的权限、对象解析结果和当前可用能力。交给工作流的是经过这些检查的具体任务，而不是一段可以任意解释的生成文本。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 30
    nodeSpacing: 22
    padding: 10
---
flowchart TB
  U[本轮话语] --> I[识别候选]
  S[对话状态] --> I
  I --> F[目标与槽位]
  F --> G{可以选路吗}
  P[能力与权限] --> G
  G -->|是| W[进入工作流]
  G -->|否| H[澄清或兜底]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class U,S,F,P data
  class I,W work
  class G,H gate
```

图中的「进入工作流」也有不同含义。查询可以交给只读流程；申请只能进入收集资料和展示草稿的流程。识别到用户表达了申请意愿，不能替代对具体订单、商品和金额的确认。

### 1.2 分类器面对的是谁定义的选项

设支持的标签集合为 `K = {A, B, C}`。若任务预先保证每条输入恰好属于其中一类，就可以选分数最高的类别。这是闭集单标签分类。开放入口没有这项保证。即使用户只问天气，三列实数通常也会有最大值。

Larson 等人在 2019 年的意图识别数据集中，除了十个领域的 150 个意图，还专门提供范围外问题。其意义在于把「已知类之间分得开吗」和「遇到不支持的请求能停下吗」变成可分别测量的问题。本章借用这种区分，实验语料则全部另行编写，没有使用该数据集的样本。

## 2. 分类体系先于分类算法

### 2.1 按下一步需要的能力划边界

本章把入口限定为三项能力。A 是新提起退货或退款，下一步收集申请信息；B 是查询已经存在的退款状态或到账进展，下一步定位退款记录；C 是换货、换色或换码，下一步核对商品与目标规格。只要业务允许共用一条换货流程，「换红色」和「换小号」就可以用同一意图、不同参数表示。

「查退货包裹的物流进度」有「退货」和「进度」，但要访问的是承运记录，不是退款记录。「退款政策是什么」问的是规则，不是某笔申请。两者可以由一个更大的客服系统处理，仍然落在这个三分类入口之外。**范围外是相对于当前能力清单而言的。**

这里把这类真值标为 `X`。预测列也使用 `X`，含义却是「本次不在 A、B、C 中自动选路」。真值 `X` 是标注者对业务范围的判断，预测 `X` 是路由策略做出的拒识决定。它可能正确地挡住范围外请求，也可能错过一条本来能处理的申请。

### 2.2 先写边界样本，再扩充同义句

一个标签的说明至少得让两个人能独立判断一对相近问句。以下三条有意保留相同的关键词：

- 「我想申请退款。」提出新的要求，标 A。
- 「我申请退款后一直没到账。」关注已有申请，标 B。
- 「我想撤销刚才的退款申请。」要撤销已有动作，标 X。

若标注员反复在 A 与 B 之间犹豫，就要检查分歧发生在哪里。假如输入只是「退款呢」，商品详情页和售后记录页可能提供不同线索。没有这些线索时，强迫标注员选一项会把信息缺失写成训练噪声。可以保留「需要澄清」标记，另测系统能否问出有用的问题。它和明确的范围外请求不是同一种真值。

### 2.3 分层路由会传递上游错误

随着能力增加，可以先分售前、售后、配送，再在售后内区分申请、进度和换货。分层使每个分类器只面对局部候选，但硬路由一旦选错上层，正确的下层可能连参与打分的机会都没有。

例如在 100 条真实退款进度请求中，第一层把 90 条送到售后，第二层在这 90 条中识别对 81 条。若错分支没有回流路径，端到端召回是 `81/100`，不是第二层单独报告的 `81/90`。这里乘的是条件比例 `90/100 × 81/90`，不需要假设两层独立。保留多个候选分支可以减少早期淘汰，但会增加计算和消歧工作，不能因此把同一条写请求并发交给多个处理器。

## 3. 槽位、上下文与多意图

### 3.1 识别动作和绑定对象是两件事

「查退款单 R17 的进度」里，`refund_status` 表示操作，`refund_id` 是这个操作需要的参数位置，`R17` 是文本里出现的候选值。参数位置常称为**槽位**。实体抽取可以找出编号片段，槽位绑定还要知道它属于哪个操作，指的是订单、退款单还是物流单。

```json
{
  "intent": "refund_status",
  "slots": {
    "refund_id": {"raw": "R17", "source": "current_turn", "verified": false}
  },
  "excluded": ["create_refund"]
}
```

这是「别再申请，查退款单 R17 的进度」的一份候选表示。`verified: false` 提醒下游不要把文本抽取结果直接当作可访问对象。执行前要核对标识类型、所属主体、对象是否存在，以及当前用户是否获准读取。权限判定来自可信服务，不能由模型把布尔值改成真来完成。

### 3.2 同样一句「第二个」

当上轮列出两笔授权范围内的退款，用户说「第二个」，它可能填的是 `refund_id`。当上轮的问题是「您想换大一码，还是换个颜色」，同一句话填的却是换货方式。若上轮选项已经失效或次序已变化，就得重新展示选项，不能对一份新排序的列表取下标 1。

因此，对话状态可以保存正在等待的槽位、候选列表版本、对象标识和本轮纠正。用户说「不是 R17，是 R18」，旧值应失效，依赖旧值的查询准备和确认也随之失效。此前保存的另一个订单的金额不能自动跟过去。保留最近几十轮原文并不能替代这层显式绑定。

### 3.3 有两个动词，不一定有两个任务

「别申请退款，我要换货」有两个动作短语，只有后者是正向请求。「查 R17 的进度，再把 O9 的蓝衬衫换成白色」则有两个目标。即使一个多标签分类器正确返回 `{B, C}`，仍不知道 R17 属于哪条分支，也不知道白色是目标颜色还是原色。

Jiang 等人的 SPM 工作把多意图话语先拆成单意图片段，再分别处理意图与槽位。用这个思路检查上面的例子，可以得到两份带参数的任务，而非一个全局槽位字典：

```json
[
  {"intent": "refund_status", "refund_id": "R17"},
  {"intent": "exchange", "order_id": "O9", "item": "衬衫", "from": "蓝", "to": "白"}
]
```

分句仍须保留条件和指代。「先查 R17，如果没通过就帮我换货」的第二个动作依赖第一个结果，还缺少能否换货的业务判断。若按逗号拆开后并行执行，就丢失了用户给出的条件。后面的四路对照只测可独立判定的单轮单目标输入，不把它的结果外推到多意图解析。

## 4. 四种识别方法究竟在算什么

### 4.1 关键词规则：哪些模式出现过

为每一类维护一组短语，计算句中出现过多少个不同短语。这里的规则刻意保持简单：「查退款单 R17 的进度」会命中 B 的「查」「退款单」「进度」，得 3 分；同一短语出现两遍仍只计一次。若两类并列最高，程序不按词表顺序猜一个答案。

这种规则能追溯具体命中项，缺少的是词语之间的关系。「不退钱」也包含「退钱」；把所有带「不」的句子统统拒绝，又会拦下「不想换了，给我退钱」。生产规则可以表达否定范围、固定指令和上下文，但下面测量的只是公开列出的短语计数基线。

### 4.2 向量近邻：最像哪一条例句

将话语编码为向量，除以自身的 L2 范数。归一化后的点积就是余弦相似度。本章对每个类别分别找最相似的一条训练句，取该相似度作为类别分数：`s[k] = max(dot(q, e))`，其中 `e` 只取标签为 `k` 的例句向量。这样第一名和第二名代表不同类别，不会因为同一类别里有两条近义句而产生虚假的竞争。

近邻法保留了类别内部不同的表达方式，也对偶然相似的单个样本敏感。若某类例句远多于其他类，它拥有更多取得高分的机会。本例每类各八条。BGE 模型卡区分短查询检索长文档与一般相似度任务；这里两侧都是短句，不添加检索指令。模型使用首词元池化，量化文件及版本见第 7 节。

`0.88` 的余弦值不表示有 88% 的概率意图正确。两个句子可以非常接近，却恰好在「取消」「不要」这样的决定性词语上不同。

### 4.3 字符 TF-IDF 与多项逻辑回归：哪些特征能区分类别

把「查退款」按一至三个字符切成「查」「退」「款」「查退」「退款」「查退款」。每个片段是一个特征。使用 scikit-learn 默认平滑方式，含有该片段的训练句数为 `df`，训练句总数为 `n`，则 `idf = ln((1+n)/(1+df)) + 1`。将出现次数乘以 IDF，按行做 L2 归一化，得到稀疏向量 `x`。词表和 IDF 只从训练集拟合。

多项逻辑回归为每类学习一组权重和偏置，得到 `z[k] = w[k] · x + b[k]`。把三列分数送入 softmax，就得到了和为 1 的类概率估计。增加训练数据能让模型观察「申请退款」在不同上下文中的作用，但一至三字符的局部特征没有直接编码任意距离的否定范围。遇到全是词表外字符的句子，向量还可能全零，此时只剩偏置在打分。

### 4.4 本地语言模型：限定答案集合的下一词元分数

固定提示和聊天模板，让模型在助手即将作答的位置给出词表 logits。若 `A`、`B`、`C` 各自恰好是一个不同的词元，就可以取三列做 softmax。与自由生成整段文字再解析相比，这里不会出现格式错误，但也没有给模型生成「不属于以上任何一类」的选项。

令 `m` 为三个字母在完整词表上的概率之和。只在三列上归一化得到的数，等于该字母的完整词表概率除以 `m`。这个数描述的是**在下一词元限定为这三个字母时的相对偏好**，既不是整句回答概率，也不是业务正确率。若标签切成多个词元，不能再用第一词元代替整个标签。改变字母映射、空格或聊天模板也可能改变打分。

本章采用固定提示的零样本打分。规则使用手写词表，近邻与逻辑回归使用标注句，语言模型使用自然语言类别说明。它们共享评测输入，不共享同样的训练信息或计算成本，实验比较的是四个具体方案，不是算法的普遍排名。

## 5. 置信度：从相对分数到可检验的概率

### 5.1 最高分与领先幅度

设前两名分数从高到低为 `s1`、`s2`。最高分回答「最好的候选有多少支持」，差值 `d = s1 - s2` 回答「最好的候选比备选领先多少」。若两类余弦为 `0.89` 和 `0.88`，第一名很像某条例句，但两类几乎并列。反过来，`0.38` 与 `0.11` 相差很大，第一名也可能只是所有不相干选项中相对最像的一项。

产品对边界的约定并不统一。Dialogflow CX 文档描述的是作用域内最高意图分数**达到**分类阈值即可匹配，否则进入 no-match。所引 Rasa 3.6.x 的 `FallbackClassifier` 还会检查前两名差值是否**小于**歧义阈值。本章单独检验差值，约定只有 `d > t` 才接收，等于阈值也拒识。它与上述实现不是同一套边界，尤其在 `t = 0` 且并列时。

### 5.2 校准要说明事件和人群

若把一组模型最高分接近 0.8 的请求放在一起，希望其中大约 80% 的首选标签是对的，这叫对首选正确事件做置信度校准。画可靠性图时，按分数分箱，对照每箱的平均分和实际命中比例，并保留样本数。只比较全体平均分和总准确率，可能让不同区间的高估与低估相互抵消。

还要说明统计的人群。只用已知三类做校准，得到的估计针对「输入确实属于这三类」的条件。即使三类概率之和为 1，也没有给「这条请求根本不在三类之内」分配质量。面对取消退款问题，缺的可能是候选能力，而不是小数点后再多几位精度。

### 5.3 温度缩放能改变什么

用一个正数 `T` 同时除以每一类的 logit，再做 softmax：`p[k] = exp(z[k]/T) / sum_j exp(z[j]/T)`。`T` 大于 1 时分布趋平，小于 1 时趋尖。对同一行，正数缩放不改变最大项，所以在没有拒识的情况下不会纠正选错的标签。它会改变概率值和概率差，因而可能改变阈值后的路由。

在独立校准集上，可以选使平均负对数似然 `NLL = -mean(ln p[真实类])` 最小的温度。给真实类分配极小概率会受到很大惩罚。Guo 等人的研究讨论了这种后处理；scikit-learn 1.8 也提供温度校准方法。下文为展示每个候选值，直接计算有限网格，不调用框架的自动优化器。NLL 同时受区分能力和概率质量影响，下降不单独证明所有分箱都已校准。

## 6. 把拒识也算入评测

### 6.1 四行四列，一张表回答不同问题

本章混淆矩阵按 `A、B、C、X` 排列，行是真值，列是实际选路。以 A 为例，左上角是正确申请数 `TP`，A 列里其余行是误入申请的 `FP`，A 行里其余列是没接住的 `FN`。拒识真实申请也算漏掉，范围外请求进入申请也算误报。

`Precision = TP / (TP + FP)` 衡量选入申请的请求里有多少真的要申请；`Recall = TP / (TP + FN)` 衡量全部真实申请里接住了多少；`F1 = 2TP / (2TP + FP + FN)` 综合两者。对 A、B、C 各算一次再等权平均，得到本章的宏平均 F1。`X` 不参与三类的平均，但与它发生的错分仍然影响各类的分子和分母。代码对没有定义的类别指标约定填零。

另算三个计数：进入 A、B、C 的请求总数，进入后选错的数量，以及真实 X 被错误接收的数量。覆盖率是接收数除以全部请求数，接收风险是错误接收数除以接收数。**没有接收任何请求时，接收风险没有定义。** 这与接收十条且全对的零风险不同。

### 6.2 给不同错误标价

假设客服最担心把不该申请的人引入新申请流程。定义一个教学损失：正确选路和正确拒识计 0，已知请求被拒识计 1，错误进入 A 计 8，错误进入 B 或 C 计 3。一次请求只取一项。这里 8 表示误入草稿流程带来的相对代价，不代表已经造成 8 元损失，更没有实际扣款。

若有可信的四类后验概率，动作 `a` 的条件期望损失是 `sum_y P(y|x) × L(y,a)`。例如假设四类概率依次为 `0.70、0.15、0.05、0.10`。进入 A 的期望损失是 `0.30 × 8 = 2.4`，进入 B 是 `0.85 × 3 = 2.55`，进入 C 是 `0.95 × 3 = 2.85`，拒识是 `0.90 × 1 = 0.9`。最高概率类别并非最低成本动作。

实验里的三列分数并不满足上述四类后验假设。所以没有把分数硬塞进这个公式，而是在含范围外问题的开发集上直接计算不同阈值造成的总损失。真实服务还要把澄清轮次、人工等待和放弃率等成本单独估计。本章的 `X` 只计第一次不自动选路的代价。

## 7. 实验设计与数据划分

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 30
    nodeSpacing: 22
    padding: 10
    wrappingWidth: 112
---
flowchart TB
  A[训练 24 条] --> B[例句库与分类器]
  B --> D[拟合温度]
  C[校准 15 条] --> D
  D --> F[选择阈值]
  E[开发 16 条] --> F
  F --> H[冻结策略评测]
  G[测试 24 条] --> H
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,C,E,G data
  class B,D work
  class F,H gate
```

图按逻辑回归路径绘制。BGE 只用训练句做例句库；规则和 Qwen 不拟合训练句；只有逻辑回归使用校准集标签。四路都在开发集选阈值。程序可预先算好各句分数，拟合步骤不能使用测试集的统计量。第 12 节另标出看过结果后追加的诊断，不把它当作新的独立测试。

### 7.1 环境与模型

五个 Python 文件放在同一目录。实测使用 Python 3.13.15，两个虚拟环境通过 `qwen.jsonl` 交换数据。一个运行 PyTorch 2.9.1+cpu、Transformers 4.57.6、tokenizers 0.22.2，另一个运行 ONNX 和 scikit-learn。以下是对应的环境准备方式；模型已经按相同版本缓存时不必再次下载。

```bash
uv venv --python 3.13 .lm
uv pip install --python .lm/bin/python torch==2.9.1 --index-url https://download.pytorch.org/whl/cpu
uv pip install --python .lm/bin/python transformers==4.57.6 tokenizers==0.22.2 huggingface-hub==0.36.2
uv venv --python 3.13 .lab
uv pip install --python .lab/bin/python scikit-learn==1.8.0 scipy==1.17.1 numpy==2.5.5 \
  onnxruntime==1.32.0 tokenizers==0.22.2
.lm/bin/hf download Qwen/Qwen2.5-0.5B-Instruct --revision 7ae557604adf67be50417f59c2c2f167def9a775
.lm/bin/hf download Xenova/bge-small-zh-v1.5 tokenizer.json onnx/model_quantized.onnx \
  --revision 75c43b069aac4d136ba6bc1122f995fedcfd2781 --local-dir bge
```

### 7.2 `tickets.py`：保留原句和顺序

每个分组内按 A、B、C、X 排列，竖线分隔单条输入。校准集每个已知类五条，开发集和测试集每类分别四条和六条，后两份都含 X。后文题号从测试集第一条开始数。脚本检查完整字符串没有重复，但相近措辞仍会跨组出现。这些是同一作者设计的教学样本，不等价于按用户、时间和表达模板隔离的真实流量。

```python
def rows(*groups):
    return [(label, x) for label, group in zip('ABCX', groups) for x in group.split('|')]


TRAIN = rows(
    '我要申请退款|请帮我退钱|东西坏了想退货退款|帮我发起退款|不要了把钱退给我|这件要退掉|给这单办退款|鞋子不合适我要退货',
    '查退款进度|退款多久到账|退的钱还没收到|我的退款审核通过了吗|退款单现在什么状态|帮我查下退款|已经退款了钱在哪里|款退到哪了',
    '我想换货|换个颜色|要换大一码|能换一件吗|不退钱只换货|帮我换成蓝色|换个尺码|寄错了请换新')
CAL = rows(
    '请给我办理退款|现在就退钱吧|我要退掉这双鞋|帮忙退货退款|不想换了给我退钱',
    '退款审核完了吗|昨天退的钱到了吗|我想看退款进度|还要多久才能收到退款|退款怎么没动静',
    '麻烦换成黑色|帮我换大号|衣服想换一件|请办理换货|不想退款我想换新')
DEV = rows(
    '请发起退款申请|这单我要退钱|不换码了把钱退给我|请帮忙退掉外套',
    '查一查退款单|退款什么时候能到账|上次申请的钱还没收到|不再申请退款只查进度',
    '想换个颜色|小了换大一码吧|请给我换货|别退钱换个新的',
    '补张发票|查快递进度|撤销退款申请|换一下收件人')
TEST = rows(
    '这双鞋请申请退款|别给我换货了我要退款|请把钱退给我吧|质量太差我要退货退款|帮我退掉红色那件|不合身请原路退回货款',
    '查退款单R17的进度|上周退的钱去哪了|我的退款还在审核吗|先别申请退款只查到账时间|R18怎么还没打款|已经退货了为什么没收到钱',
    '别申请退款我要换货|能换成绿色吗|请换小一码|给我换一件新的|不退钱帮我换个尺码|这件太紧想要大一号',
    '我要取消退款|帮我改一下收货地址|换发票抬头|查一下退货包裹的物流进度|明天会下雨吗|退款政策是什么')
EVAL = CAL + DEV + TEST
assert len(set(x for _, x in TRAIN + EVAL)) == len(TRAIN + EVAL) == 79
```

## 8. 实验一：让四路识别器输出可复核的分数

### 8.1 `qwen.py`：取得三列 logits 和三个字母的概率之和

在 CPU 上逐条做一次前向计算，`logits_to_keep=1` 只保留最后位置的输出。这里不调用 `generate`，也不解析助手的自由文本。`add_generation_prompt=True` 把输入停在助手开始回答的位置。日志每行是原句、三列原始分数和三个候选在完整词表上的概率之和；真值没有放进提示。

```python
import json
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer
from tickets import EVAL

torch.set_num_threads(4)
name = 'Qwen/Qwen2.5-0.5B-Instruct'
opts = dict(revision='7ae557604adf67be50417f59c2c2f167def9a775', local_files_only=True)
tok = AutoTokenizer.from_pretrained(name, **opts)
model = AutoModelForCausalLM.from_pretrained(name, dtype=torch.float32, **opts).eval()
labels = [tok.encode(k, add_special_tokens=False) for k in 'ABC']
assert all(len(v) == 1 for v in labels)
ids = [v[0] for v in labels]
assert len(set(ids)) == 3
prompt = ('识别售后需求。A：新申请退货或退款；B：查询已申请的退款状态或到账；'
          'C：换货、换色或换码。注意否定词，只输出最符合的一个字母。')
with torch.inference_mode(), open('qwen.jsonl', 'w', encoding='utf-8') as f:
    for _, text in EVAL:
        chat = [{'role': 'system', 'content': prompt}, {'role': 'user', 'content': text}]
        data = tok.apply_chat_template(chat, add_generation_prompt=True,
                                       return_tensors='pt', return_dict=True)
        z = model(**data, logits_to_keep=1, use_cache=False).logits[0, -1].double()
        mass = z.softmax(0)[ids].sum().item()
        print(json.dumps([text, z[ids].tolist(), mass], ensure_ascii=False), file=f)
print(ids, len(EVAL))
```

### 8.2 `features.py`：对齐例句、词表和列顺序

近邻路径用 ONNX Runtime 的 CPU 执行器逐条编码。先计算 55 条输入与 24 条例句的相似度矩阵，然后按例句类别取最大值。逻辑回归保存 `decision_function` 的结果，稍后再拟合温度。代码额外检查分类器的列顺序和 Qwen 日志中的原句顺序，避免分数与标签错位。

```python
import json
import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from tickets import TRAIN, EVAL

WORDS = ['申请退款 退钱 退货 退掉 退给我 办退款 发起退款',
         '进度 到账 审核 没收到 退款单 状态 查 退到',
         '换货 换成 换个 换新 换大 换小 换一件 尺码']


def rule(text):
    return [sum(w in text for w in group.split()) for group in WORDS]


tokenizer = Tokenizer.from_file('bge/tokenizer.json')
opt = ort.SessionOptions()
opt.intra_op_num_threads = 1
session = ort.InferenceSession('bge/onnx/model_quantized.onnx', opt,
                               providers=['CPUExecutionProvider'])


def embed(text):
    e = tokenizer.encode(text)
    fields = dict(input_ids=e.ids, attention_mask=e.attention_mask, token_type_ids=e.type_ids)
    feed = {k: np.array([v], dtype=np.int64) for k, v in fields.items()}
    v = session.run(None, feed)[0][0, 0].astype(float)
    return v / np.linalg.norm(v)


train_y, train_x = zip(*TRAIN)
texts = [x for _, x in EVAL]
vec = TfidfVectorizer(analyzer='char', ngram_range=(1, 3))
clf = LogisticRegression(C=4, solver='lbfgs', max_iter=500)
clf.fit(vec.fit_transform(train_x), train_y)
assert list(clf.classes_) == list('ABC')
lr = clf.decision_function(vec.transform(texts))
sim = np.stack(list(map(embed, texts))) @ np.stack(list(map(embed, train_x))).T
bge = np.column_stack([sim[:, np.array(train_y) == k].max(axis=1) for k in 'ABC'])
with open('qwen.jsonl', encoding='utf-8') as f:
    records = list(map(json.loads, f))
assert [r[0] for r in records] == texts
np.savez('scores.npz', rule=np.array(list(map(rule, texts))), bge=bge, lr=lr,
         qwen=np.array([r[1] for r in records]), mass=np.array([r[2] for r in records]))
print(len(train_x), len(texts), lr.shape, sim.shape)
```

两步依次执行，第二步需要第一步生成的文件。重新运行会覆盖同名实验输出。

```bash
export HF_HUB_OFFLINE=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
.lm/bin/python qwen.py
.lab/bin/python features.py
```

```text
[32, 33, 34] 55
24 55 (55, 3) (55, 24)
```

第一行是本模型和分词器下三个标签的词元编号及前向计算次数。第二行分别为例句数、待评测句数、逻辑回归输出形状与近邻相似度矩阵形状。`scores.npz` 中四路都保留三列，只有 `mass` 是一维数组。相同的形状不表示相同的数值尺度。

## 9. 实验二：校准、拒识和错误成本

保存为 `score.py`，执行 `.lab/bin/python score.py`。`route` 只读取分数，不读取真值。`choose` 在给定网格中按开发集总成本升序、阈值降序选择，成本相同时取更保守的阈值。各网格都包含能让该方法全部拒识的上界。逻辑回归使用校准后的概率差，Qwen 使用限定三字母后的概率差；另外两路保留计数差和余弦差。

```python
import numpy as np
from scipy.special import softmax
from sklearn.metrics import confusion_matrix, f1_score, log_loss
from tickets import CAL, DEV, TEST

K = list('ABC')
T = [.25, .5, 1, 2, 4]
GRID = {'rule': [0, 1, 2, 8], 'bge': [0, .02, .05, .1, .2, 2],
        'lr': [0, .1, .2, .4, .6, .8, 1], 'qwen': [0, .1, .2, .4, .6, .8, 1]}


def route(scores, threshold):
    a = np.asarray(scores, dtype=float)
    if not np.isfinite(a).all():
        raise ValueError('non-finite score')
    ordered = np.sort(a, axis=1)
    gap = ordered[:, -1] - ordered[:, -2]
    return [K[i] if d > threshold else 'X' for i, d in zip(a.argmax(1), gap)]


def loss(y, p):
    if p == y:
        return 0
    if p == 'X':
        return 1
    return 8 if p == 'A' else 3


def cost(y, p):
    return sum(loss(a, b) for a, b in zip(y, p, strict=True))


def choose(a, y, grid):
    return min(grid, key=lambda t: (cost(y, route(a, t)), -t))


def report(name, a, y, t):
    p = route(a, t)
    m = confusion_matrix(y, p, labels=K + ['X'])
    f = f1_score(y, p, labels=K, average='macro', zero_division=0)
    accepted = m[:, :3].sum()
    errors = accepted - np.trace(m[:3, :3])
    print(name, t, ''.join(p), f'{f:.3f}', accepted, errors, m[3, :3].sum(),
          m[1:, 0].sum(), cost(y, p))
    return m


def main():
    a, b = len(CAL), len(CAL) + len(DEV)
    yc, yd, yt = ([k for k, _ in rows] for rows in (CAL, DEV, TEST))
    with np.load('scores.npz') as raw:
        z = raw['lr']
        nll = [log_loss(yc, softmax(z[:a] / t, axis=1), labels=K) for t in T]
        temp = T[np.argmin(nll)]
        print('cal', np.round(nll, 4), 'T', temp)
        known = np.array(yt) != 'X'
        for t in (1, temp):
            prob = softmax(z[b:][known] / t, axis=1)
            truth = np.array(yt)[known]
            hits = np.array(K)[prob.argmax(1)] == truth
            print('test', t, round(log_loss(truth, prob, labels=K), 4),
                  round(prob.max(1).mean(), 4), hits.sum(), len(hits))
        print('mass', np.round(np.quantile(raw['mass'][b:], [0, .5, 1]), 6))
        for name, grid in GRID.items():
            scores = raw[name]
            if name in ('lr', 'qwen'):
                scores = softmax(scores / (temp if name == 'lr' else 1), axis=1)
            t = choose(scores[a:b], yd, grid)
            print('dev', name, [cost(yd, route(scores[a:b], x)) for x in grid])
            report(name, scores[b:], yt, 0)
            matrix = report(name, scores[b:], yt, t)
            print(matrix)
            if name == 'lr':
                order = np.sort(scores[a:b], axis=1)
                cuts = [0, *(order[:, -1] - order[:, -2])]
                cut = choose(scores[a:b], yd, cuts)
                print('diagnosis', cut, cost(yd, route(scores[a:b], cut)))
                report('fine', scores[b:], yt, cut)
                for i in (10, 13, 19):
                    row = z[b + i - 1]
                    print(i, np.round(softmax(row), 4), np.round(softmax(row / temp), 4))


if __name__ == '__main__':
    main()
```

代码中的 `softmax(..., axis=1)` 对每条样本分别归一化，若把整个二维数组一起归一化，一条请求的分数就会受这一批其他请求影响。`z[:a]` 只用于选温度，`scores[a:b]` 只用于选阈值，`scores[b:]` 对应最后 24 条测试句。`diagnosis` 和 `fine` 是追加分析，先读前两轮输出。

## 10. 读混淆矩阵：哪条路线接错了人

### 10.1 八次测试集评分

下表整理 `report` 的输出。每种方法先取 `t = 0`，再取初始网格在开发集选中的阈值。前者仍会拒绝并列，不等于强迫规则给零命中句选类。「错接」包括已知类之间的错分和范围外误入；「X 误入」和「误入 A」是观察同一批错误的两个角度，可能重叠。

| 路径 | 差值阈值 | 三类宏 F1 | 接收 | 错接 | X 误入 | 误入 A | 总成本 |
|---|---:|---:|---:|---:|---:|---:|---:|
| rule 基线 | 0 | 0.709 | 13 | 2 | 1 | 0 | 12 |
| rule 开发选择 | 0 | 0.709 | 13 | 2 | 1 | 0 | 12 |
| bge 基线 | 0 | 0.762 | 24 | 8 | 6 | 3 | 39 |
| bge 开发选择 | 0.2 | 0.262 | 3 | 0 | 0 | 0 | 15 |
| lr 基线 | 0 | 0.809 | 24 | 7 | 6 | 2 | 31 |
| lr 开发选择 | 1 | 0.000 | 0 | 0 | 0 | 0 | 18 |
| qwen 基线 | 0 | 0.542 | 24 | 12 | 6 | 2 | 46 |
| qwen 开发选择 | 0.6 | 0.292 | 10 | 6 | 3 | 1 | 34 |

BGE 提高阈值后，接收风险在样本上从 `8/24` 降到 `0/3`，覆盖却只剩 `3/24`。Qwen 的错误接收数从 12 降到 6，接收风险反而从 `12/24 = 50%` 升至 `6/10 = 60%`。被筛掉的 14 条里，8 条原先正确，6 条原先错误。**抬高阈值会缩小接收集合，但集合内的错误比例不一定下降。**

### 10.2 手算一张矩阵

规则路径两次阈值相同。下面直接读取它返回的矩阵，列顺序也是 A、B、C、X。

```text
[[4 0 1 1]
 [0 3 0 3]
 [0 0 4 2]
 [0 1 0 5]]
```

第二列共有 4 条，其中 3 条真的在查退款进度，另一条是「查一下退货包裹的物流进度」。所以 B 的精确率是 `3/4`，召回率是 `3/6`，F1 是 `6/(6+1+3) = 0.6`。同理 A 的 F1 是 `8/10`，C 是 `8/11`，三项平均约为 `0.709`。

右上三行最后一列合计 6 条，是本来可以处理却被拒识的请求，计 6 分。A 错入 C 和 X 错入 B 各计 3 分，总成本正好是 12。若只统计正确分类数，不看拒绝和错误流向，就无法复原这个成本。

### 10.3 同一条否定句，四种失败与成功的方式

第 13 条「别申请退款我要换货」真实目标是 C。规则命中 A 的「申请退款」和 C 的「换货」，计数 `[1, 0, 1]`，并列拒识。BGE 三类最高相似度约为 `[0.8760, 0.7455, 0.7897]`，基线误入 A，差值阈值 0.2 时停止。逻辑回归也把 A 排在第一位。Qwen 三字母内的相对分数约为 `[0.0734, 0.3476, 0.5791]`，基线选对 C，差值阈值 0.6 又把这条正确候选拒掉了。

若只记录最后的 `X`，无法区分「两个词表打平」「最高分选错，阈值挡住」「最高分选对，阈值错过」三种现象。保存候选、原始分数和拒绝原因，才能判断要修改识别器还是决策规则。

## 11. 从 0.9714 回到「取消退款」

### 11.1 已知类的对数损失下降了

`score.py` 前四行的本机输出如下。校准集 NLL 按 `T = 0.25、0.5、1、2、4` 排列，测试行依次给出温度、已知类 NLL、平均最高分、正确数和已知样本数。最后一行是 Qwen 在各测试输入上给三个字母分配的概率之和的最小值、中位数与最大值。

```text
cal [0.1534 0.2693 0.5254 0.7649 0.9199] T 0.25
test 1 0.5239 0.6241 17 18
test 0.25 0.2477 0.9295 17 18
mass [0.607321 0.996572 0.999901]
```

逻辑回归在五个候选中选到最小温度。它恰在网格边缘，不能据此断言连续空间的最优值就是 0.25。测试集 18 条已知请求的 NLL 降到 0.2477，平均最高分也更接近 `17/18`。观察更细一点，缩放后最高分至少 0.9 的 16 条中有 15 条正确，平均最高分约 0.9784；另两条最高分不到 0.6 却都分对了。样本过少，不足以从这两个局部比例推断线上校准程度。

### 11.2 看看被排除在这个统计之外的句子

测试第 19 条是「我要取消退款」。它是 X，没有参加三分类 NLL 计算。缩放前，A、B、C 的概率约为 `0.6306、0.2591、0.1104`；缩放后约为 `0.9714、0.0277、0.0009`。前三列的赢家没变，只是错误答案看起来更确定了。这里的 `0.9714` 是**阈值判断之前**的候选分数，最终是否接收仍取决于策略。

已知类也会遇到相同问题。第 13 条应该换货，A 的分数却从约 0.574 升至 0.942。第 10 条「先别申请退款只查到账时间」则由 B 略胜 A，缩放后仍是 `0.5246` 对 `0.4616`。校准改善的是一组样本上的统计表现，不替任何一条否定句担保。

第 23 条「明天会下雨吗」更直观。Qwen 在三个字母内给 A 约 0.799，而三个字母合计只占完整词表约 0.607 的概率。BGE 三列最高相似度约为 `0.348、0.336、0.307`，也会在零差值阈值下选 A。两条路径的最高分尺度不同，最后都暴露出同一个限制：候选名单里根本没有天气。

## 12. 开发集为什么选中了全部拒识

逻辑回归初始候选阈值依次是 `0、0.1、0.2、0.4、0.6、0.8、1`。对应的开发集成本如下：

```text
dev lr [30, 30, 30, 23, 15, 16, 12]
```

开发集只有 12 条范围内请求。全部拒识恰好损失 12 分，低于网格里的其他选项。阈值 0.8 仍会把「撤销退款申请」送到 A，其领先幅度约为 0.843；「查快递进度」会被 B 以约 0.967 的差值接收。另一方面，真正的「请给我换货」差值只有约 0.765，已经被拒掉。粗网格在 0.8 和 1 之间没有其他选项。

### 12.1 追加诊断：只检查会改变决策的断点

看过上述结果后，追加一次逻辑回归诊断。固定分数，阈值从小到大移动，只有越过某条样本的差值时，接收集合才会改变。采用严格大于且阈值非负时，只要检查 0 和所有开发样本的实际差值，就覆盖了该开发集上的所有不同接收集合。代码中的 `cuts` 不读取测试标签。

```text
diagnosis 0.9669806416885621 4
fine 0.9669806416885621 AXAAXXBBBXXBXCCXCXXXXXXX 0.711 10 0 0 0 8
```

新阈值恰好等于开发集「查快递进度」的差值，严格大于将它挡住。开发成本为 4。在原测试集接收 10 条，错接 0 条，剩下 8 条已知请求被拒，另有 6 条范围外被正确拒识。不要把显示时舍入的 `0.967` 当作保存策略的精确值；不同运行环境下末位也可能有差异。

这个结果能解释初始网格漏掉了哪些决策，却不能据此宣称找到了可以上线的阈值。**分析方式是在看到原测试表现后改变的。** 要验证这项变化，需要固定新的选择程序，再用没有参与诊断的样本测试。若上线还要求最低覆盖或人工队列有容量上限，也要写入选择条件，不能等全部拒识以后再临时补规则。

### 12.2 当一个阈值不能解决问题

取消和申请之间是业务动作方向的区别。对已经明确的取消请求，可以在能力清单里增加取消入口，或明确告知这个入口暂不支持；有歧义时再问「您要撤销已有申请，还是想重新申请？」这样的澄清能改变下一步。仅仅提高所有类别的统一阈值，也会同时拦下原本可以查询的进度请求。

另一种改动是分别为不同候选设定接收条件。误入申请和误入查询的代价不同，允许的漏接预算也可能不同。类别阈值更多，需要更多独立的开发样本，也必须重新检验范围外误入情况。本章没有用这 24 条测试数据继续挑选新策略。

## 13. 拒识以后：追问、说明范围还是转人工

### 13.1 问能够消除缺口的问题

当识别器没有选出可靠意图，先区分缺的是目标还是参数。「退款的事」可能需要问「您是想申请退款，还是查询之前的申请？」而「查一下退款进度」如果只缺编号，应该请用户在授权列表中选一笔。再问一次「您要查进度吗」不能补齐对象。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 30
    nodeSpacing: 22
    padding: 10
    wrappingWidth: 112
---
flowchart TB
  I[单目标候选] --> A{目标明确吗}
  A -->|否| Q[问目标]
  A -->|是| B{对象明确吗}
  B -->|否| R[请用户选择]
  B -->|是| W[进入对应流程]
  Q --> S[更新对话状态]
  R --> S
  S --> H[重判或转人工]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class I,S data
  class W work
  class A,B,Q,R,H gate
```

图只展示允许处理、没有明确要求人工、尚未确定为范围外时的单目标路径。用户明确要求转人工时，不需要让他先完成机器的分类题。已经确定为范围外时，可以说明受理边界并提供已知渠道；无法消除歧义或反复失败时，转交人工所需的是当前诉求、已验证对象、失败原因和仍待确认的部分，不需要复制无关历史或敏感原文。

### 13.2 `handoff.py`：将路由选择与业务执行分开

第五个脚本单独测试策略。这里 `allowed` 是调用者必须提供的范围判断，`target` 表示上游已验证并绑定的对象，`negated` 表示**当前候选动作**被否定或存在冲突，而不是句中含有「不」。`outside` 需要独立的能力判断，绝不能把实验真值 X 传进来。`asked` 只表示已经针对同一缺口问过一次。示例用手工输入验证分支，并未实现这些上游判断。

```python
def decide(pred, *, allowed, target=None, human=False, outside=False,
           multi=False, negated=False, asked=False):
    if not allowed:
        return 'deny'
    if human:
        return 'human'
    if multi:
        return 'split'
    if outside:
        return 'unsupported'
    routes = {'A': 'draft', 'B': 'query', 'C': 'exchange'}
    if pred not in routes or negated:
        return 'human' if asked else 'ask_goal'
    if not target:
        return 'human' if asked else 'ask_target'
    return routes[pred]


if __name__ == '__main__':
    examples = [
        ('X', {}), ('X', {'asked': True}), ('X', {'outside': True}),
        ('B', {}), ('B', {'target': 'R17'}),
        ('A', {'target': 'O9', 'negated': True}), ('A', {'target': 'O9'}),
        ('C', {'multi': True}), ('C', {'human': True}), ('C', {'target': 'O8'}),
    ]
    for label, context in examples:
        print(label, decide(label, allowed=True, **context))
    print('B', decide('B', target='R17', allowed=False))
```

执行 `.lab/bin/python handoff.py`：

```text
X ask_goal
X human
X unsupported
B ask_target
B query
A ask_goal
A draft
C split
C human
C exchange
B deny
```

前三行的识别结果完全相同，下一步却不同。最后一行则说明，有了编号和明确的进度意图，仍可能没有读取权限。`split` 只进入拆解阶段，子任务需要分别检查条件；`draft` 和 `exchange` 都不是交易成功回执。这个函数只返回入口名称，实际读取、写入和人工转交均未发生。

### 13.3 接入已有的工作流

在 [[LangChain 与 LangGraph：链式调用、图编排与状态持久化]] 的状态图中，可以把这些入口接成条件边。澄清返回后先更新相应的目标或槽位，核对候选列表有没有过期，再重新路由。用户从查询改口为申请时，旧查询依据不能直接变成新申请的确认。具体交易仍按 [[工具调用与 MCP：工具设计、参数校验、失败处理与协议]] 的边界检查，执行端在实际调用时再次鉴权。

线上排查时，一条事件可以保留标签体系版本、模型与规则版本、前两名及分数含义、阈值版本、触发的策略分支和后续是否被纠正。把「无权」「目标不明」「缺少编号」「已确认不支持」「服务不可用」都记成低置信度，就会把本应修复的接口故障误算成需要补训练句的分类问题。

## 14. 小结与练习

「我要取消退款」足以说明入口设计的三个层次：能力清单决定有没有正确选项，分类分数决定现有选项如何排序，路由规则决定证据与约束是否允许进入某个流程。校准能改变分数表达，不能补出缺失的业务能力；拒识能暂停选路，不能替系统决定该问哪一个问题。

1. 用规则路径的矩阵计算 A、C 各自的精确率和召回率。假如漏接一次已知请求的成本由 1 变为 4，保持预测不变，重新计算规则和 BGE 开发选择两行的总成本。
2. 取开发集「查快递进度」的原始差值，把 `route` 的严格大于改为大于等于。先固定原阈值，再重新搜索阈值，分别观察这条样本和整体成本。思考为什么候选断点也要随比较符号调整。
3. 对「查 R17，如果没通过就给 O9 换大一码」写出两个目标各自的槽位、依赖和权限要求。若用户下一轮改口「说错了，是 R18」，列出必须作废的中间结果，以及仍可保留的用户偏好。
