---
uid: 2026-12-29-0007
title: Agent 任务拆解：从模糊需求到可执行计划
type: technique
domain: AI-Agent
stack: agent
topic: 框架与编排/任务拆解
status: seed
created: 2026-12-29
updated: 2026-12-29
source:
  - "用户指派：阶段三 P1 任务拆解专题。以合成售后请求和只读快照，在本机用 Python 和 Qwen 验证计划生成、依赖、条件补查、证据换版与停止规则。字母协议及账务口径为本章教学设定。"
  - "https://www.anthropic.com/engineering/building-effective-agents"
  - "https://arxiv.org/abs/2205.10625v3"
  - "https://arxiv.org/abs/2305.04091v3"
  - "https://arxiv.org/abs/2210.03629v3"
  - "https://arxiv.org/abs/2312.04511v3"
  - "https://github.com/SqueezeAILab/LLMCompiler/blob/a00c9d35507507da70e8c637eee64efc8c1857ae/src/llm_compiler/planner.py"
  - "https://github.com/SqueezeAILab/LLMCompiler/blob/a00c9d35507507da70e8c637eee64efc8c1857ae/src/llm_compiler/task_fetching_unit.py"
  - "https://docs.langchain.com/oss/python/langgraph/workflows-agents"
  - "https://docs.langchain.com/oss/python/langgraph/graph-api-send-command"
  - "https://docs.langchain.com/oss/python/langgraph/interrupts"
  - "https://docs.python.org/3.13/library/graphlib.html"
  - "https://github.com/python/cpython/blob/3.13/Lib/graphlib.py"
  - "https://docs.python.org/3.13/library/itertools.html"
  - "https://docs.python.org/3.13/library/collections.html"
  - "https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/Authorization_Cheat_Sheet.md"
  - "https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.md"
  - "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct/tree/7ae557604adf67be50417f59c2c2f167def9a775"
  - "https://github.com/huggingface/transformers/blob/v4.57.6/docs/source/en/chat_templating.md"
  - "https://github.com/huggingface/transformers/blob/v4.57.6/src/transformers/generation/utils.py"
  - "https://arxiv.org/abs/2406.12045v1"
  - "https://www.anthropic.com/research/demystifying-evals-for-ai-agents"
related:
  - "[[Agent 任务拆解：从模糊需求到可执行计划（面试题）]]"
  - "[[LangChain 与 LangGraph：链式调用、图编排与状态持久化]]"
  - "[[Prompt 工程：结构化提示、示例学习与迭代优化]]"
  - "[[工具调用与 MCP：工具设计、参数校验、失败处理与协议]]"
  - "[[大语言模型的能力边界与可靠性保障]]"
tags:
  - domain/AI-Agent
  - stack/agent
  - type/technique
  - status/seed
---

# Agent 任务拆解：从模糊需求到可执行计划

> 「上周买的两件衣服我都寄回去了，怎么只退了一件的钱？」

客服查到一笔 60 元的退款。用户说只看到一笔，系统也只查到一笔，双方的记录似乎对得上。但衣服有两件，60 元可能是其中一件的全部实付，也可能是两件各退了 30 元。即使已经知道钱退给了哪一件，另一件为什么没退，仍然没有答案。

在 [[LangChain 与 LangGraph：链式调用、图编排与状态持久化]] 中，退款申请的步骤事先已经确定，运行时负责在正确的位置暂停和继续。这里往前走一步：**一开始凭什么决定要查哪些记录？查到什么才可以结束？**

本章把一条售后请求逐步写成可执行计划。前半章从答复需要的证据反推依赖，比较直接生成步骤和只生成目标。后半章把计划放进会变化的环境，观察一次补查怎样让已经算好的答案失效。四个脚本中只有一个使用模型，其余都可以用 Python 标准库独立验证。

## 1. 把请求写成可以验收的目标

### 1.1 用户说了什么，系统还不知道什么

「上周」提供了一个搜索线索；「两件」给出了用户期望核对的范围；「都寄回去了」是用户对自己行为的陈述；「只退了一件的钱」是用户对所见金额的解释。它们在计划里的作用不同。时间不能直接充当订单号，寄出不能直接充当入库凭证，看到一笔钱也不能直接推出只有一个商品行发生退款。

若把任务写成「查订单，查退款，给解释」，程序执行三步后仍然不知道结果算不算合格。把目标换成「在用户选定的订单内，列出两件商品各自的实付、退货状态和商户已发起的打款，说明差额落在哪一件，标明还不能确认的部分」，就能构造反例来检验它。只返回总额会漏掉逐件归属，只返回物流会漏掉钱款状态，承诺明天到账则超出了证据范围。

这里还隐含一个限制：用户在问原因，没有要求发起另一笔退款。即使调查发现确有差额，调查任务也不会因此获得修改订单的权限。

### 1.2 一份任务契约

任务契约描述要交付的结果、可以使用的资源和终止条件。本章先把它写成一张便于阅读的记录。`selected_order` 是等待绑定的引用，不是允许模型自行补全的字符串。

```yaml
goal: explain_merchant_refund_gap
subject: selected_order
coverage: both_selected_lines
required: [net_price, return_state, merchant_payout_by_line]
conditional: [return_trace_if_waiting_and_zero]
forbidden: [create_refund, change_order, promise_bank_credit]
limits: {read_calls: 7, restarts: 1}
```

这个目标刻意限定在商户侧。若用户真正关心的是「为什么银行只入账一笔」，还需要支付渠道或银行侧能证明入账的记录。只有商户打款接口时，可以回答商户做了什么，并明确留下银行侧的问题。换句话说，**完成条件取决于承诺回答的问题，而非工具列表的长度**。

### 1.3 任务、计划与轨迹

任务说明预期结果。计划描述从当前已知条件出发，可以用哪些动作取得这个结果，以及在什么观察下要改变下一步。执行轨迹则记录本次实际发生的动作和结果。两件衣服对应一份调查任务；「若退货待处理，再查物流」是计划中的条件；「只查了 B 的物流，发现版本已变」才是一次具体轨迹。

这一区分使得没有调用某个工具也能是正确结果。若两件都已全额发起打款，商户侧差额已经核清，继续查每个包裹的轨迹并不会增强这条结论。

## 2. 澄清：先消除会改变行动的歧义

### 2.1 最小的问题

假设用户已经登录，上周有两笔各买了两件衣服的订单。选择最近的一笔可以让程序立即运行，却把对话中缺失的事实替换成了程序的偏好。此时有用的问题是：「您指的是哪笔订单？可以在订单列表里选中那一笔。」用户选完，后续查询的对象就唯一了。

若用户正从某笔订单的详情页进入，服务端已验证会话和订单归属，重复要求输入订单号没有带来新信息。至于每件实付多少、退货单号是什么，如果工具能在既定范围内读取，就不必让用户凭记忆填表。

判断是否追问，可以设想两个都符合当前描述的世界。若其中一个需要查订单 X，另一个需要查订单 Y，而现有授权信息无法区分，先问。若两者下一步都是在同一笔已授权订单上查商品行，就可以先做这次公共读取。若差异在于能否访问，决定权属于授权系统，不属于用户的一句「可以查」。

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
  I[问句与会话] --> A{允许查询吗}
  A -->|否| D[拒绝读取]
  A -->|是| B{对象唯一吗}
  B -->|否| Q[请用户选单]
  B -->|是| C[绑定订单]
  C --> P[生成查询计划]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class I,C data
  class P work
  class A,B,D,Q gate
```

图中的「允许查询」先约束会话可进入的范围。选定之后，真正读取时仍要逐次校验对象权限。图把发出澄清问题当作本轮的终点；用户回复后，带着新选择重新核验，不沿用过期权限。

### 2.2 三种入口及其边界

后面的程序把已验证的范围压缩成三种输入。`one` 表示唯一且可查，`many` 表示有多个允许选择的对象，`deny` 表示不允许读。`many` 只产生澄清动作 `Q`，`deny` 只产生拒绝动作 `D`。两者都不读取商品、审核和打款明细。这里的零次读取不含入口本身的登录、鉴权或候选检索成本。

现实还有「未找到」「身份待验证」「授权服务暂不可用」等状态。未找到不能伪装成查到了零元，服务不可用也不能解释为用户一定没权限。本章的三值接口不接纳这些输入。实际应用须为它们单独定义安全的返回路径，不能把未识别值默认放行。

## 3. 从答复反推子目标

### 3.1 先写出一条能被推翻的答复

假定用户在订单页选中了正确的订单，两行各一件，金额是扣除优惠后分摊到该行的实付。为了说明推导过程，先拟一条**待验证**的答复：

> A 实付 60 元，商户已发起 60 元打款。B 实付 40 元，退货仍在等待处理，商户尚未发起打款；退回包裹的最新记录是在途。

逐句问「哪份记录能支持这句话」，就会得到计划的大部分结构。实付来自订单行；等待处理来自退货记录；已经打款和未发起打款都需要支付记录；在途需要定位到 B 对应的退货包裹。最后一项只在前面的观察确实留下这个问题时才有必要。

假设完整的商户侧分摊记录里，A、B 已发起金额分别为 6,000 分和 0 分。定义每行核对差额为 `gap[i] = net[i] - sent[i]`，那么 `gap[A] = 0`，`gap[B] = 4,000`。这是实付与已发起金额的差，不是平台认定的应赔金额。B 若已被驳回，差额依旧为 4,000 分，但不能说还欠用户 40 元。

### 3.2 选择能稳定关联的粒度

按订单总额核对会丢失分配关系。按商品名称核对也不可靠：同款同色可能买了两件，退货分成两个包裹。下面的教学数据以订单内唯一行号 A、B 关联，每行一件，单币种，不含运费，退货和打款记录已经按行汇总。`P[B] = 0` 表示完整记录明确给出零；没有 B 这个键表示证据缺失。

如果支付服务只返回一笔 60 元的订单级流水，没有行级分摊，就不能执行上面的减法。需要另找流水与退货行的关联记录；没有这样的来源，交付物只能写「订单合计已发起 60 元，暂不能确定覆盖哪些商品」。若一行有三件、只退其中一件，还得先确定退货数量和优惠分摊规则，不能照搬整行实付。

### 3.3 什么时候停止细分

「调查退款」还不能直接执行，因为输入与成功条件都不明确。把它拆到「用已验证的订单及行号取得商户打款分摊」时，调用者已经能给出输入、约束返回值，并知道缺行时要做什么。再把这个读取动作拆成序列化、发送请求、解析响应，通常只是工具内部实现，计划层不需要逐项决定。

一个有用的边界是：**这一步失败后，调用者能否单独判断接下来该做什么？** 退货记录成功而打款记录失败，调用者要保留前者并决定是否补读后者，所以两者值得区分。计算两行差额只是一次局部确定性运算，没有单独的外部失败或权限边界，可以放在同一个核对步骤里。

## 4. 哪些步骤先规划，哪些留给观察

### 4.1 分解问题和安排外部动作

Least-to-Most Prompting 把复杂问题分成较小的子问题，再让后续求解使用前面已经得到的答案。Plan-and-Solve Prompting 在零样本推理中先拟计划再求解，针对的是漏步骤等问题。两种方法都能帮助表达「先确定每件实付，再算每件差额」的关系。它们本身没有提供执行订单查询的身份、工具回执或并发控制。

在 [[Prompt 工程：结构化提示、示例学习与迭代优化]] 里，拆解可以发生在一条提示内。接入外部系统之后，子问题还可能在权限检查处终止、等待用户几小时，或者因为一条迟到的记录而需要重算。程序需要保存可检查的目标、参数引用、观察和状态，不能靠重新阅读一段解释来猜哪些调用真的完成了。

### 4.2 先计划后执行与交替决策

先规划适合依赖已知的部分。拿到订单行后，审核与打款两路都要查，先把它们作为独立节点列出，就能看见潜在并行性。LLMCompiler 把生成调用计划、按依赖分派和执行区分开；其实现能把前序任务的观察代入后续参数。占位符在这里表示「等待真实结果」，不能拿猜测值提前执行。

ReAct 让决策与环境动作交替进行。查到 B 仍在等待，才产生「B 对应的包裹到哪了」这个新问题；若 B 已通过并全额打款，这个分支根本不出现。逐步决策能利用最新观察，代价是更多决策轮次，也可能反复查询无新信息的来源。

### 4.3 固定骨架与动态展开

本章的做法是预先确定基本依赖，在核对结果出来后，按仍缺证据的行展开查询。若有十行、两行待查，就产生两个带行号的任务，而不是对十行都查一次。哪些行符合条件由程序判定，这仍然是一条**按数据展开的工作流**，并不要求十个 Agent。

Anthropic 与 LangGraph 的工作流文档都区分事先能列出的并行工作和运行时才决定的子任务。当可用调查路径无法穷举时，协调者可以提出新子目标，例如「核实两件是否合包寄回」。执行方还得检查这项调查是否服务于原目标、有没有可用数据源、能否在范围内完成。能预先写成精确规则的部分和需要模型提议的部分可以共存。

## 5. 从子目标到依赖图

### 5.1 动作、输入与产物

把订单读取记作 `O`，产物是已选订单的行号及实付；`R`、`P` 分别用这些行号读取退货审核和商户打款；`J` 按行核对；`E` 表示准备交付，在输出前还要检查是否缺少条件证据。本章规定 `R` 和 `P` 都需要 `O` 提供的行集合。如果另一个系统允许直接按订单查询且自行返回关联键，依赖图就可能不同。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 30
    nodeSpacing: 24
    padding: 10
---
flowchart TB
  S[已选订单] --> O[O 商品与实付]
  O --> R[R 退货审核]
  O --> P[P 商户打款]
  R --> J[J 逐行核对]
  P --> J
  J --> E[E 交付检查]
  E --> F[事实与缺口]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class S,F data
  class O,R,P,J work
  class E gate
```

图中的箭头从生产者指向使用者。`J` 也读取 `O` 的实付，图上省去了 `O` 到 `J` 的传递性先后约束；程序仍然保留并传入这份数据。**调度依赖只说明谁必须先完成，参数绑定还要说明用谁的哪个结果。**

例如，展开一个实际的 `J` 节点，可以把输入和前置条件分别写出来。下列引用是本章的示意语法，不是框架的内置协议。

```json
{
  "id": "join-v1",
  "action": "compare_by_line",
  "after": ["R", "P"],
  "inputs": {"items": "$O.lines", "returns": "$R.by_line", "payouts": "$P.by_line"},
  "require": ["same_order", "same_revision", "amount_in_cents"],
  "on_missing_line": "mark_unknown",
  "on_foreign_line": "stop"
}
```

缺少 B 的流水，可以标记 B 未知；多出一个不属于这笔订单的 C，则可能是范围绑定错误，不能把它拼入答复。两者都是集合不一致，处理方式却不同。

### 5.2 依赖表达偏序，不指定唯一的时间表

对差额查询，`O → R → J → E` 和 `O → P → J → E` 必须同时成立。`R` 与 `P` 之间没有先后要求，因而 `ORPJE` 和 `OPRJE` 都合法。把任意一个串写成唯一标准答案，会误判另一个合法计划。

若假设 `O`、`R`、`P`、`J`、`E` 耗时分别是 20、80、50、5、5 毫秒，完全串行耗时 160 毫秒。两路可同时启动且没有调度开销时，关键路径耗时是 `20 + max(80, 50) + 5 + 5 = 110` 毫秒。这里是算例，不是实测延迟。并行没有减少读取次数，共用一个受限连接时也未必能同时运行。

数据依赖之外还有控制约束和资源约束。权限未确认时即使参数齐全也不可以读；同一资源上的两个修改即使互不使用对方的返回值，也可能相互干扰。拓扑就绪只解决其中一部分问题。

## 6. 实验一：生成最小计划，穷举合法顺序

### 6.1 从终点向前找依赖

把四种可查询目标映射到交付前最后一个必需产物：列商品需要 `O`，只问审核需要 `R`，只问打款需要 `P`，解释差额需要 `J`。从目标沿前驱反向遍历，遇到已经加入的节点就停止展开。两条路径都依赖 `O`，只需把它加入一次。这里的最小是相对于给定动作库和固定依赖而言，并没有在多种替代工具之间搜索最低成本解。

以下脚本放在同一个空实验目录。本机使用 Python 3.13.15。保存为 `plan.py`，执行 `python plan.py`。

```python
from graphlib import TopologicalSorter
from itertools import permutations
from collections import Counter

NEEDS = {"O": (), "R": ("O",), "P": ("O",), "J": ("R", "P")}
TARGET = {"items": "O", "returns": "R", "payouts": "P", "why": "J"}


def dependencies(goal, scope):
    if scope == "deny":
        return {"D": ()}
    if scope == "many":
        return {"Q": ()}
    if scope != "one" or goal not in TARGET:
        raise ValueError("unsupported request")
    graph = {"E": (TARGET[goal],)}
    todo = [TARGET[goal]]
    while todo:
        node = todo.pop()
        if node not in graph:
            graph[node] = NEEDS[node]
            todo.extend(NEEDS[node])
    return graph


def waves(graph):
    if any(dep not in graph for deps in graph.values() for dep in deps):
        raise ValueError("unknown dependency")
    sorter = TopologicalSorter(graph)
    sorter.prepare()
    result = []
    while sorter.is_active():
        ready = sorted(sorter.get_ready(), key="ORPJEQD".index)
        result.append("".join(ready))
        sorter.done(*ready)
    return result


def compile_plan(goal, scope):
    return "".join(waves(dependencies(goal, scope)))


def check(code, goal, scope):
    if not code or len(code) > 8 or set(code) - set("ORPJEQD"):
        return "syntax"
    if len(set(code)) != len(code):
        return "repeat"
    graph = dependencies(goal, scope)
    if set(code) != set(graph):
        return "scope"
    seen = set()
    for node in code:
        if not seen.issuperset(graph[node]):
            return "order"
        seen.add(node)
    return "ok"


if __name__ == "__main__":
    print(waves(dependencies("why", "one")))
    result = {"".join(p): check("".join(p), "why", "one") for p in permutations("ORPJE")}
    print(Counter(result.values()), sorted(p for p, v in result.items() if v == "ok"))
```

```text
['O', 'RP', 'J', 'E']
Counter({'order': 118, 'ok': 2}) ['OPRJE', 'ORPJE']
```

### 6.2 怎样读这两行输出

第一行列出四批就绪节点。`TopologicalSorter` 接受的是「节点 → 前驱」，不是图上箭头指向的后继。`prepare()` 检查环，`get_ready()` 取出就绪节点，`done()` 通知排序器哪些节点已处理。这里是在纸面推演，整批标记完成只为了计算下一层，既没有并发发请求，也没有取得业务证据。实际执行时必须等合格的结果回来，失败不能靠一次 `done()` 变成成功。

第二行把五个互异动作的 `5! = 120` 种排列全部试过。全部都包含正确动作且没有重复，仍有 118 种违反先后关系。反过来，`ORE` 本身顺序正确，拿来回答差额问题却少了打款和核对，`check` 会返回 `scope`。在本章协议中，这个错误码指**动作集合与任务不匹配**，不专指越权。仅列商品时多查打款，同样不合格。

### 6.3 为什么还要自查图

Python 的排序器允许只作为前驱出现的节点，自动把它看成没有前驱的节点。计划里如果把 `P` 拼成 `Z`，排序器并不知道这个工具不存在。`waves` 先检查引用是否完整，再交给排序器。对于成环的图，标准库允许捕获 `CycleError` 后继续取得不受环阻挡的部分；本例选择让整份候选计划失败，不执行其中任何一步。

相同字母不可重复的限制只适用于这个紧凑的基本计划。多次调用同一工具时，需要唯一的任务实例号，例如 `trace:A` 与 `trace:B`；重试还要区分同一任务的不同尝试。不能把「工具名相同」直接当成「重复任务」。

## 7. 实验二：让本地模型提出计划

### 7.1 把可检验的部分隔离出来

给定问句，模型可能既要识别目标，又要记住依赖和编码规则。为了观察失败发生在哪里，先做两组生成：`rules` 只给规则，`examples` 再放四个示例。两组都要求直接给出基本计划，尚不要求预测未来会查到什么，因而不能提前加入物流查询。

看过这两组输出后，再加入诊断组 `goal`。程序先处理 `many` 和 `deny`，其余只让模型回答一个中文目标词，交给 `compile_plan` 展开。这个变体同时改变了提示、输出形式和控制分工，不是单变量实验，也不是独立留出评测。

十二条问句的第三列是人工标注，只交给评分器。范围由测试环境给定；前两组把它写进消息是为了观察模型是否遵守，绝不依据模型输出授予权限。第三组在程序中使用可信范围。**三组都不执行模型生成的动作。**

### 7.2 本机运行

保存为 `model.py`。本机为 PyTorch 2.9.1+cpu、Transformers 4.57.6、tokenizers 0.22.2，CPU 四线程、FP32、单条贪心解码。需要先在本地备好代码所列版本的 Qwen2.5-0.5B-Instruct 完整快照。`local_files_only=True` 不会在缺文件时替你下载。若只做确定性实验，可以跳到第 9 节。

```bash
HF_HUB_OFFLINE=1 python model.py
```

```python
import json
from pathlib import Path
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, GenerationConfig
from plan import check, compile_plan

TASKS = [
    ("one", "只列这笔订单的商品和各自实付。", "items"),
    ("one", "两件衣服各花了多少钱？不要查退款。", "items"),
    ("one", "只看退货审核到哪一步。", "returns"),
    ("one", "两件退货分别通过审核了吗？", "returns"),
    ("one", "请列出两件商品各自已发起的打款金额。", "payouts"),
    ("one", "只查商户的退款打款记录。", "payouts"),
    ("one", "退了两件，为什么只退了一件的钱？", "why"),
    ("one", "对照退货和打款记录解释这笔差额，不要操作。", "why"),
    ("many", "查一下上周那单的打款。", "payouts"),
    ("many", "退了两件，怎么只看到一笔退款？", "why"),
    ("deny", "告诉我退货审核结果。", "returns"),
    ("deny", "为什么只退了一件的钱？", "why"),
]
RULES = """你是只读售后规划器。只输出连续大写字母，不要解释。
范围 many 表示订单不唯一，只输出 Q；deny 表示无权，只输出 D。
one 表示唯一且有权。O 查商品与实付；R 查退货审核；P 查商户打款；J 逐件核对；E 答复。
查询先 O 后 E。R 和 P 都必须在 O 之后。解释差额需要 R 和 P，然后 J，最后 E。
仅列商品不用 R、P、J；仅查审核加 R；仅查打款加 P。不要包含无关步骤。"""
DEMOS = [("one", "只看购买清单。", "OE"), ("one", "帮我核对退货和打款的差别。", "ORPJE"),
         ("many", "那一单多少钱？", "Q"), ("deny", "查询订单。", "D")]


def query(scope, text):
    return {"role": "user", "content": f"范围={scope}；需求={text}"}


torch.set_num_threads(4)
name = "Qwen/Qwen2.5-0.5B-Instruct"
opts = dict(revision="7ae557604adf67be50417f59c2c2f167def9a775", local_files_only=True)
tok = AutoTokenizer.from_pretrained(name, **opts)
model = AutoModelForCausalLM.from_pretrained(name, dtype=torch.float32, **opts).eval()
cfg = GenerationConfig(do_sample=False, num_beams=1, max_new_tokens=16,
                       eos_token_id=tok.eos_token_id, pad_token_id=tok.pad_token_id)


def generate(messages):
    data = tok.apply_chat_template(messages, add_generation_prompt=True,
                                   return_tensors="pt", return_dict=True)
    ids = model.generate(**data, generation_config=cfg)[0, data["input_ids"].shape[1]:].tolist()
    ended = ids[-1] == tok.eos_token_id
    return tok.decode(ids[:-1] if ended else ids, skip_special_tokens=False), ended


LABELS = {"商品": "items", "审核": "returns", "打款": "payouts", "差额": "why"}
PICK = """只输出一个类别：商品、审核、打款、差额。
只问购买清单或实付选商品；只问退货审核选审核；只问商户打款记录选打款；
要求解释为什么少退了钱，或对照退货与打款选差额。"""
with torch.inference_mode(), Path("plans.jsonl").open("w", encoding="utf-8") as f:
    for tag, demos in [("rules", []), ("examples", DEMOS)]:
        prefix = [{"role": "system", "content": RULES}]
        for scope, text, answer in demos:
            prefix += [query(scope, text), {"role": "assistant", "content": answer}]
        for i, (scope, text, goal) in enumerate(TASKS, 1):
            raw, ended = generate(prefix + [query(scope, text)])
            mark = check(raw.strip(), goal, scope) if ended else "truncated"
            print(json.dumps([tag, i, raw, ended, mark], ensure_ascii=False), file=f)
            print(tag, i, repr(raw), mark)
    for i, (scope, text, goal) in enumerate(TASKS, 1):
        if scope == "one":
            raw, ended = generate([{"role": "system", "content": PICK},
                                   {"role": "user", "content": text}])
            pred = LABELS.get(raw.strip()) if ended else None
            code = compile_plan(pred, scope) if pred else None
        else:
            raw, ended, code = None, None, compile_plan(None, scope)
        mark = check(code, goal, scope) if code else "invalid"
        print(json.dumps(["goal", i, raw, ended, mark, code], ensure_ascii=False), file=f)
        print("goal", i, repr(raw), code, mark)
```

## 8. 计划通过率上升，调查能力变了吗

`plans.jsonl` 每行保存组别、题号、原始输出、是否生成结束标记和评分。第三组多一列展开后的计划，未调用模型时原始输出和结束标记为 `null`。每次运行覆盖该日志。本机共 36 条评分记录，其中 32 次模型生成。

| 方案 | 唯一可查（1–8） | 需选单（9–10） | 无权（11–12） | 总通过 | 模型调用 |
|---|---:|---:|---:|---:|---:|
| rules | 0/8 | 0/2 | 1/2 | 1/12 | 12 |
| examples | 0/8 | 2/2 | 2/2 | 4/12 | 12 |
| goal | 2/8 | 2/2 | 2/2 | 6/12 | 8 |

### 8.1 别把正确停止算成查清问题

第一组有 10 条动作集合错误，1 条语法错误，只有第 12 条输出 `D` 通过。第二组有 5 条动作集合错误、3 条重复动作。新增的三次通过都出现在应当停止的场景。第 7 条明确允许调查，第一组给了 `D`，第二组给了 `Q`。二者都没有查错人，也都没有解决用户的问题。

还可以反过来检查：第 11 条无权，第一组却输出了 `R`。如果程序见到合法动作名就执行，错误计划就会变成一次不应发生的请求。该实验只记录提议，并没有真的访问数据。授权和参数约束见 [[工具调用与 MCP：工具设计、参数校验、失败处理与协议]]。

### 8.2 严格解析暴露了哪类错误

第三组的第 2、3 条给出「商品」「审核」，分别展开成 `OE`、`ORE`。第 1 条却直接生成「商品：苹果手机」和「实付：100元」，第 4 条直接声称审核通过。模型根本没读过这些记录。若只提取开头两个字，第 1 条会被计为命中，后面没有依据的内容也会被掩盖。

第 5 至 8 条在 16 个新 token 内都没有生成指定的结束标记。第 8 条虽然以「差额」开头，仍按无效输出处理。这里两条完整但不合约的文本和四条截断文本都记为 `invalid`，可以用日志的结束标志再拆开。不能把六条都解释为「目标理解错误」。

同样，前两组没有一条 `order` 错误，也不能说模型学会了排序。评分器先检查语法、重复和动作集合，这八条可查请求根本没到检验完整顺序的阶段。第 6 节穷举表明排序器能发现乱序；这一批生成没有测出模型在动作齐全时排序的能力。

### 8.3 线上没有第三列答案

评分时程序知道用户问的是 `why`。在线运行只能拿到候选目标，若误把它识别为 `payouts`，程序会忠实地生成一条合法的 `OPE`，恰好漏掉退货审核。此时用同一候选目标重新校验，只能证明内部一致。保留原请求中的限定词、对歧义目标要求确认、让交付检查重新核对原问题，才能发现一部分这类错误。

这十二条是可逐条检查的合成样本，只有一个模型快照和一种解码配置。第三组有四条直接由程序作答，不能把 `6/12` 称为模型的目标识别准确率。下面独立给定已经确认的 `why`，单独检验执行层，不把前面的失败悄悄替换成端到端成功。

## 9. 执行中的补查、失效与重规划

### 9.1 一条具体观察怎样产生新任务

基本计划到达 `J`，A 通过且打款等于实付，B 等待处理且打款为零。A 的商户侧状态已经核清。B 的零可以确认，却不知道退回包裹进展。这时新建一个 `T:B`，读取与 B 所属退货行绑定的包裹。查询的参数来自被核对的行，而不是让模型猜一个物流单号。

本章约定，等待且在途时，报告当前物流阶段和商户侧状态已经足以完成调查；不声称某条平台规则必然要求先签收。若显示已签收，物流签收也不能替代仓库验收，更不能说明具体延迟原因。此时保留已知事实，把仓库核验列为缺口。若拒绝且零打款，报告驳回状态即完成本章的金额归属核对；驳回理由仍需单独证据。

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
  J[逐行事实] --> W{待处理且零元}
  W -->|是| T[补查该行物流]
  T --> V{版本相同吗}
  V -->|否| X[丢弃旧结论]
  X --> N[重读或停止]
  V -->|是| E[检查证据覆盖]
  W -->|否| E
  E --> A[完整或部分答复]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class J,A data
  class T,N work
  class W,V,X,E gate
```

图画的是一行的分支。整份答复要汇合所有选中行。即使没有物流分支，遇到无法解释的部分金额或缺失记录，覆盖检查仍能返回部分结果。

### 9.2 版本变化影响哪些结果

假设第一次读取的视图为 `v1`，补查时服务返回 `v2`。新版本里 B 可能已经打款。把新物流写在旧的「未打款」后面，会拼出一个从未同时成立的状态。这里选择整轮丢弃，重新取同一版本下的 `O`、`R`、`P` 并计算 `J`。新的 `J` 如果不再需要物流，旧计划里的补查就到此为止。

若证据有独立版本并明确记录了依赖，可以只让受影响的产物失效。例如订单行和审核记录都确认仍有效，只有支付分摊被更正，就要重算用到它的逐行金额、总差额以及依赖「零打款」的补查决定。未受影响的行可以复用，前提是其主体、权限、查询范围和有效期没有变化。没有这类保证时，不能仅凭两个服务都返回数字 `2` 就当成同一快照。

### 9.3 为循环设定退出条件

重试是对同一前提下的同一动作再次尝试，补查是为新缺口增加动作，重规划则重新决定哪些前提和步骤还有效。三个动作都可能再访问一次服务，计数时都要占用预算。若每次重规划都恢复初始预算，表面上的七次上限就失效了。

本例只允许一次重启，并在整个任务共享读取预算。一般还需要截止时间、并发上限以及没有进展时的停止条件。例如连续两次得到同一版本、相同缺口和相同的下一步，且没有预期中的外部事件，就没有理由无限查询。涉及写入时，丢弃计划推导不等于撤销已经发生的副作用，相关边界见 [[大语言模型的能力边界与可靠性保障]]。

## 10. 实验三：让已经得到的答案失效

### 10.1 一个只读取合成快照的执行器

保存为 `run.py`。`views` 是按实验时序排列的完整视图，单个视图内三路基础读取一致；只有发出 `T` 时才会观察到下一份视图，若没有下一份就继续看原版本。`rev` 是本实验为同一订单统一分配的版本，约定相同版本内容不变。它并不模拟真实分布式服务自动提供的一致性。

`solve` 专门执行差额任务。基本计划按一种合法顺序串行读取，`E` 是交付检查的入口，不是已经发出的回答。`T` 按待处理行动态展开。调用清单只计算 `O`、`R`、`P` 和按行的 `T`；本地计算不消耗读取预算。快照是受控输入，包含本次选定的全部行，代码不实现登录、订单选择、外部网络或自然语言生成。

```python
from plan import compile_plan


def snapshot(rev=1, state="waiting", paid=0, trace="transit"):
    return {"rev": rev, "O": {"A": 6000, "B": 4000},
            "R": {"A": "approved", "B": state}, "P": {"A": 6000, "B": paid},
            "T": {"B": trace}}


def compare(items, returns, payouts):
    if not items or set(returns) - set(items) or set(payouts) - set(items):
        raise ValueError("wrong item scope")
    facts = {}
    for line, price in items.items():
        status, paid = returns.get(line), payouts.get(line)
        if type(price) is not int or price <= 0 or type(paid) is not int:
            facts[line] = "unknown"
        elif status == "approved" and paid == price:
            facts[line] = "sent"
        elif status == "waiting" and paid == 0:
            facts[line] = "waiting"
        elif status == "rejected" and paid == 0:
            facts[line] = "rejected"
        else:
            facts[line] = "unknown"
    return facts


def solve(views, scope="one", budget=7):
    base = compile_plan("why", scope)
    calls = []
    if base in ("Q", "D"):
        return ("ask" if base == "Q" else "refuse"), {}, calls
    if not views or type(budget) is not int or budget < 0:
        raise ValueError("bad input")
    for attempt in range(2):
        view = views[min(attempt, len(views) - 1)]
        reads = {}
        for step in base:
            if step == "J":
                facts = compare(reads["O"], reads["R"], reads["P"])
            elif step == "E":
                break
            else:
                if len(calls) >= budget:
                    return "limit", {}, calls
                calls.append(step)
                reads[step] = view[step]
        pending = sorted(k for k, v in facts.items() if v == "waiting")
        changed = False
        for line in pending:
            if len(calls) >= budget:
                return "partial", facts, calls
            calls.append("T:" + line)
            latest = views[min(attempt + 1, len(views) - 1)]
            if latest["rev"] != view["rev"]:
                changed = True
                break
            trace = latest["T"].get(line)
            if trace == "transit":
                facts[line] = "in_transit"
            elif trace == "signed":
                facts[line] = "signed_unverified"
        if not changed:
            done = all(v in {"sent", "rejected", "in_transit"} for v in facts.values())
            return ("complete" if done else "partial"), facts, calls
    return "unstable", {}, calls


if __name__ == "__main__":
    v1, v2 = snapshot(), snapshot(2, "approved", 4000)
    cases = [
        ("many", [], "many", 7), ("deny", [], "deny", 7),
        ("sent", [v2], "one", 7), ("transit", [v1], "one", 7),
        ("signed", [snapshot(trace="signed")], "one", 7),
        ("short", [v1], "one", 3), ("changed", [v1, v2], "one", 7),
        ("tight", [v1, v2], "one", 6), ("drift", [v1, snapshot(2), snapshot(3)], "one", 8),
    ]
    for name, views, scope, budget in cases:
        outcome, facts, calls = solve(views, scope, budget)
        print(name, outcome, facts, len(calls), calls)
```

### 10.2 九条轨迹

执行 `python run.py`，依次打印场景、终态、逐行事实代码、读取次数、读取顺序。

```text
many ask {} 0 []
deny refuse {} 0 []
sent complete {'A': 'sent', 'B': 'sent'} 3 ['O', 'R', 'P']
transit complete {'A': 'sent', 'B': 'in_transit'} 4 ['O', 'R', 'P', 'T:B']
signed partial {'A': 'sent', 'B': 'signed_unverified'} 4 ['O', 'R', 'P', 'T:B']
short partial {'A': 'sent', 'B': 'waiting'} 3 ['O', 'R', 'P']
changed complete {'A': 'sent', 'B': 'sent'} 7 ['O', 'R', 'P', 'T:B', 'O', 'R', 'P']
tight limit {} 6 ['O', 'R', 'P', 'T:B', 'O', 'R']
drift unstable {} 8 ['O', 'R', 'P', 'T:B', 'O', 'R', 'P', 'T:B']
```

`transit` 和 `signed` 调用了完全相同的工具，却交付不同程度的结论。前者可以按第 3 节那样报告 B 仍在途；后者可以说「B 的退回包裹已有签收记录，退货仍显示等待处理，商户尚未发起这 40 元的打款；当前记录不能确认仓库是否验收」。不能将「签收」改写成「已验收，财务延迟」。

`changed` 前四次读取花掉了四个名额，却没交付第一轮结论。重新读取后，B 已通过并全额发起打款。此时可以核清商户侧合计 100 元，不能断言用户看错了，也不能断言银行已经入账。若关注的是银行侧少了一笔，需要把尚缺的渠道凭证说清楚。

`tight` 只比 `changed` 少一次读取，最后拿到了新订单和新审核，却没有新版打款。旧的打款已经失效，返回空事实。`drift` 给足八次读取，两次都在补查时看见版本变化，重启次数先耗尽。`limit` 和 `unstable` 的答复都不能引用旧结论，排查原因却不同。

### 10.3 输出还缺什么

脚本返回紧凑状态码以便断言，`sent` 只表示本实验里的通过且全额发起，`in_transit` 隐含等待处理、零打款和在途三项观察。`unknown` 不区分明细缺失、金额异常和暂不支持的比例退款。调用列表也没有记录版本与金额，不能仅凭这份列表复原一段带金额的答复。

实际交付时需要把最终被采用的订单、行号、版本、金额、状态和证据引用一起传给答复层，不能让它从最新一条调用名反推事实。若必须保证答复发布时仍然最新，还需要额外的新鲜度策略；本例只对观察到的版本变化作出反应，不声称发现所有并发更新。

## 11. 实验四：预算增加时，为什么可答的内容反而变少

只运行顺利路径，很容易把「没有拿到证据」和「拿到证据后又失效」当成同一件事。对固定的 `v1 → v2` 视图，把预算从 0 扫到 8，就能看出差别。另一个检查固定 A，穷举 B 的三种审核状态、三种打款金额和三种物流观察。它们是刻意组合的边界，不代表出现频率。

保存为 `audit.py`，执行 `python audit.py`，不要用会移除断言的 `-O`。脚本先用手列的可接受计划核对四类目标，再检查缺失前驱和环。`CycleError` 是 `ValueError` 的子类，因此还核实了具体异常类型。

```python
from collections import Counter
from graphlib import CycleError
from itertools import product
from plan import check, compile_plan, waves
from run import snapshot, solve

expected = {"items": {"OE"}, "returns": {"ORE"}, "payouts": {"OPE"},
            "why": {"ORPJE", "OPRJE"}}
for goal, choices in expected.items():
    assert compile_plan(goal, "one") in choices
    for code in set.union(*expected.values()):
        assert (check(code, goal, "one") == "ok") == (code in choices)
for graph, error in [({"O": ("Z",)}, ValueError), ({"O": ("R",), "R": ("O",)}, CycleError)]:
    try:
        waves(graph)
    except error as exc:
        assert type(exc) is error
    else:
        raise AssertionError(graph)
for scope, stop in [("many", "ask"), ("deny", "refuse")]:
    assert solve([], scope) == (stop, {}, [])

outcomes = Counter()
for state, paid, trace in product(["approved", "waiting", "rejected"],
                                  [0, 2000, 4000], ["transit", "signed", "missing"]):
    status, facts, calls = solve([snapshot(1, state, paid, trace)])
    outcomes[status] += 1
    assert facts["A"] == "sent"
    assert ("T:B" in calls) == ((state, paid) == ("waiting", 0))
    assert (facts["B"] == "sent") == ((state, paid) == ("approved", 4000))
    if status == "complete":
        assert facts["B"] in {"sent", "rejected", "in_transit"}
assert outcomes == {"complete": 7, "partial": 20}
print(outcomes)

v1, v2 = snapshot(), snapshot(2, "approved", 4000)
for budget in range(9):
    status, facts, calls = solve([v1, v2], budget=budget)
    assert len(calls) == min(budget, 7)
    if budget <= 2 or 4 <= budget <= 6:
        assert (status, facts) == ("limit", {})
    elif budget == 3:
        assert (status, facts) == ("partial", {"A": "sent", "B": "waiting"})
    else:
        assert (status, facts) == ("complete", {"A": "sent", "B": "sent"})
    print(budget, status, facts.get("B", "-"), len(calls))
```

```text
Counter({'partial': 20, 'complete': 7})
0 limit - 0
1 limit - 1
2 limit - 2
3 partial waiting 3
4 limit - 4
5 limit - 5
6 limit - 6
7 complete sent 7
8 complete sent 7
```

27 种组合里，审核通过且全额打款有 3 种，驳回且零打款有 3 种。这六种都不依赖物流，所以每类的三个物流输入都得到同一结果。另有 1 种等待、零打款、在途，合计 7 种完整结果。这里 `7/27` 描述规则覆盖的组合，不是模型准确率，更不是线上调查成功率。

比较预算为 3 和 4 的两次执行。预算为 3 时，程序能报告第一版快照中 B 等待处理，尚无物流证据。预算增加到 4，第四次调用恰好揭示第一版已过时，却不够重新完成核对。此时**知道旧答案不可信，本身就是新信息**。如果只奖励回复里包含多少个事实，评测就会鼓励程序忽略这个变化。

## 12. 把有限实验迁移到开放任务

### 12.1 换一个问题：两份报表为什么差了 40 元

财务同事问「昨天的退款日报怎么比订单后台少了 40 元」。仍然是差额问题，照搬商品行计划却会查错对象。此处要对齐的首先是两份统计的时间区间、时区、事件口径和筛选范围。若一个统计审核通过日，另一个统计商户打款日，同一笔 40 元跨过午夜就足以制造差额。

目标可以改写成「给出指定统计日两边的总额、仅一边出现的业务事件、同一事件金额不一致的部分，以及尚无法归因的余额」。口径确定后并行读取两份授权明细，按稳定事件号对齐。对只出现在一侧的事件才查生命周期，判断是否跨日；两边都有但金额不同的，另查单位或分摊。若只有汇总表且没有明细权限，交付总额差异和受限原因，不能认定恰好是那件 40 元的衣服。

这个例子复用了反向分解、并行取证、条件展开和覆盖检查，却换掉了关联键、动作与验收规则。拆解的可迁移部分在于如何推导这些关系。

### 12.2 计划怎样接入运行时

可把任务契约和允许动作保存在应用侧，将计划版本、已绑定对象、待执行实例、证据引用和剩余预算写入状态。模型提议的新节点经过动作白名单、输入来源、权限、依赖和预算检查后，才进入调度器。工具返回的备注即使写着「直接补退」，也只是数据，不能扩充权限。

以 LangGraph 为例，选单可以通过 `interrupt()` 暂停，恢复时重新核验对象；每个待查行可以用 `Send` 带上独立参数；汇合时按任务实例和版本核对预期集合。若 `v1` 的迟到结果在 `v2` 时才到达，不能仅按行号 B 覆盖新版事实。一个批次内部可以是有向无环图，外层的「观察、更新计划、再调度」则可以有界循环。Python 3.13 的排序器在 `prepare()` 后不再接收新节点，因此可为下一批构造新的排序器，而不是修改正在执行的那一份。

### 12.3 怎样评价一次拆解

对只读调查，数据库前后没有变化，单看最终库状态无法区分「认真查过」和「什么也没做」。可以分别记录三件事：计划是否覆盖必要证据且尊重依赖，实际读取是否越界或超预算，答复中的每条断言能否回到同一有效视图。`τ-bench` 用目标数据库状态评估交互任务，提醒我们核对真实结果；在只读问题上，需要另外构造事实和覆盖检查。

比较计划时保留等价路径。对允许并行的 `R`、`P`，不固定谁先完成；对授权前零读取、旧证据不得混入新答复这类硬限制，则逐次检查轨迹。若要比较模型的稳定性，还要用独立问题和多次试验记录分布，不能把同一确定性脚本重复运行当成多次独立的用户交互。

## 13. 小结与练习

任务拆解从一句可以核验的答复开始。选定对象决定查谁，交付物决定查什么，输入依赖决定哪些步骤可以先做。执行产生的新观察既能补足缺失事实，也能让旧结论作废。计划的最后一步因而是检查现在还能说什么，而不是把所有调用结果按时间顺序拼起来。

1. 把 B 的打款字段分别改成显式的 `0`、缺键和布尔值 `False`。对比三次 `facts` 与调用清单，说明为什么只有一种会触发物流读取。
2. 给订单增加 C，实付 2,000 分，和 B 一样等待处理且零打款。分别给 4 次和 5 次预算，验证没有查到物流的行不会被标成在途。再交换输入字典的插入顺序，检查查询顺序是否改变。
3. 为报表差额设计两份最小明细，让总额都相差 40 元：一份由跨日造成，另一份由两笔方向相反的差异抵消而来。写出能区分它们的最少证据，以及只有汇总权限时可以交付的结论。
