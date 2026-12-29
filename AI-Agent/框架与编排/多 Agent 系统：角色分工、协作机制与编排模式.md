---
uid: 2026-12-29-0011
title: 多 Agent 系统：角色分工、协作机制与编排模式
type: technique
domain: AI-Agent
stack: agent
topic: 框架与编排/多 Agent 协作
status: seed
created: 2026-12-29
updated: 2026-12-29
source:
  - "用户指派：阶段三 P1 多 Agent 专题。售后规则和 36 个组合为教学设定；本地实测 Qwen、LangGraph、交接状态转换与证据排列，未使用真实账户或支付服务。"
  - "https://github.com/openai/openai-agents-python/blob/926f2f9b1797320cb6cf9d07f68273c9cf53111a/docs/multi_agent.md"
  - "https://github.com/openai/openai-agents-python/blob/926f2f9b1797320cb6cf9d07f68273c9cf53111a/docs/handoffs.md"
  - "https://github.com/openai/openai-agents-python/blob/926f2f9b1797320cb6cf9d07f68273c9cf53111a/docs/running_agents.md"
  - "https://docs.langchain.com/oss/python/langchain/multi-agent/router"
  - "https://docs.langchain.com/oss/python/langchain/multi-agent/subagents"
  - "https://docs.langchain.com/oss/python/langchain/multi-agent/handoffs"
  - "https://github.com/langchain-ai/docs/blob/9d745bdc1a27f334060680aa9b8ec842d2719317/src/oss/langgraph/workflows-agents.mdx"
  - "https://github.com/langchain-ai/docs/blob/9d745bdc1a27f334060680aa9b8ec842d2719317/src/oss/langgraph/checkpointers.mdx"
  - "https://github.com/langchain-ai/langgraph/blob/1.3.6/libs/langgraph/langgraph/graph/state.py"
  - "https://github.com/langchain-ai/langgraph/blob/1.3.6/libs/langgraph/langgraph/pregel/main.py"
  - "https://github.com/langchain-ai/langgraph/blob/1.3.6/libs/langgraph/langgraph/pregel/_executor.py"
  - "https://arxiv.org/abs/2503.13657v3"
  - "https://arxiv.org/abs/2512.08296v2"
  - "https://arxiv.org/abs/2512.08296v3"
  - "https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/Authorization_Cheat_Sheet.md"
  - "https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.md"
  - "https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/Transaction_Authorization_Cheat_Sheet.md"
  - "https://docs.python.org/3.13/library/dataclasses.html"
  - "https://docs.python.org/3.13/library/itertools.html"
  - "https://docs.python.org/3.13/library/threading.html"
  - "https://docs.python.org/3.13/library/typing.html"
  - "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct/tree/7ae557604adf67be50417f59c2c2f167def9a775"
  - "https://github.com/huggingface/huggingface_hub/blob/v0.36.2/docs/source/en/guides/cli.md"
  - "https://github.com/huggingface/transformers/blob/v4.57.6/docs/source/en/chat_templating.md"
  - "https://github.com/huggingface/transformers/blob/v4.57.6/src/transformers/models/qwen2/modeling_qwen2.py"
  - "https://github.com/pytorch/pytorch/blob/v2.9.1/torch/autograd/grad_mode.py"
related:
  - "[[多 Agent 系统：角色分工、协作机制与编排模式（面试题）]]"
  - "[[Agent 意图识别：分类、路由、置信度与兜底策略]]"
  - "[[Agent 任务拆解：从模糊需求到可执行计划]]"
  - "[[LangChain 与 LangGraph：链式调用、图编排与状态持久化]]"
  - "[[上下文组织：窗口预算、裁剪与压缩、记忆分层]]"
  - "[[工具调用与 MCP：工具设计、参数校验、失败处理与协议]]"
  - "[[大语言模型的能力边界与可靠性保障]]"
tags:
  - domain/AI-Agent
  - stack/agent
  - type/technique
  - status/seed
---

# 多 Agent 系统：角色分工、协作机制与编排模式

> 「退货已经签收了，退款也审核通过了。能帮我确认一下，仓库验收过了吗，商家把钱打出去了吗？」

客服把前半句转给仓储专员，把后半句转给打款专员。两位都回复「是」。客服把结果合在一起，给出了一句听起来很可信的答复：「仓库已验收通过，商家已发起打款。」

现在打开两份原单。验收单写的是「验收未通过」，付款单写的是「尚未发起打款」。签收和审核两个事实都成立，最后两项结论却都错了。即使两个专员从不互相干扰，只要各自沿用了不成立的业务推断，分工也救不了最终答复。

[[Agent 意图识别：分类、路由、置信度与兜底策略]] 讨论用户要做什么，[[Agent 任务拆解：从模糊需求到可执行计划]] 讨论回答所需的证据。本章再往前走一步：当不同执行者可以自行选择下一步动作时，谁拥有哪一部分判断权，信息如何流动，分歧又在哪里终止？

## 1. 区分任务、调用和决策主体

### 1.1 两个问题未必需要两个 Agent

假设售后接口直接返回两个布尔字段，含义分别就是「已验收通过」和「已发起打款」。一个程序并发读取、按商品行关联、套用答复模板即可。把两个函数分别包装成两个图节点，改变了调度方式，没有新增决策主体。

换一种条件：仓储记录可能只有快递回执，需要判断是否继续调验收单；支付记录可能只到退款审核，需要判断是否继续调付款单。现在执行者可以观察当前证据，自行决定回答、补查或停止。决定补查后，它还会收到新观察，再决定是否能给出结论。本章把这样的**目标、局部观察、可选动作和停止条件**合在一起，看作一个受限的 Agent。不同框架对这个词的用法更宽或更窄，以下用决策权而不只用类名区分实现。

同一个助手先查仓再查账，保存两边的上下文，是一种单助手实现。两个局部决策循环分别选择是否补查，最后向统一出口交付，是一种协作实现。它们可以共用一份模型权重，也可以使用不同模型。反过来，一个助手在不同步骤切换模型，并不会因此自动分裂成多个决策主体。

### 1.2 三张关系图

**依赖关系**说明做后一步需要什么。查仓与查账可以共用已经核实的商品行，不必读取对方的结果。若问题改成「只查验收通过的商品有没有打款」，验收就成了决定查询范围的前驱。

**控制关系**说明谁决定继续、停止或调动其他角色。前台可以等待两个结果后自己答复，也可以把用户交给售后专员，由后者接着提问。两种做法调用的后端可能完全相同。

**信息关系**说明每个决策者实际看见什么。两个任务没有依赖，仍然可能因为共享整段聊天而互相影响。反过来，两个角色需要共享商品行和证据版本，也不意味着必须共享整段历史。把这三种关系分开，才能准确描述一次架构调整到底改变了什么。

## 2. 从交付责任划分角色

### 2.1 给每个结论指定证据来源

本章约定每张工单已选定一件商品，调用方的只读权限已由服务端确认。两项事实相互独立；例如商户可能先行打款，仓库也可能已经验收而商户尚未打款。这是为了覆盖交叉状态而设的业务模型，不是所有平台的退款时序。

| 角色 | 必须回答的问题 | 可采信的直接证据 | 不能据此声称 |
|---|---|---|---|
| 仓储 | 该行验收通过了吗 | 该行的验收记录 | 快递签收等于通过；已经发起退款 |
| 打款 | 商户已发起打款吗 | 该行的商户付款记录 | 审核通过等于打款；银行已经入账 |
| 协调方 | 两个结论能否一同交付 | 对象、时点、来源、两份核验结果 | 缺一份就用另一份代填；现场发起交易 |

角色名只帮助人理解职责。真正有用的边界是：输入限定到某件商品，输出限定到一个命题，证据有出处，缺证时能明确说不知道。若两位专员都负责「查清退款情况」，他们可能重复读取同一份审核单，同时遗漏付款单。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 30
    nodeSpacing: 22
    padding: 10
    wrappingWidth: 118
---
flowchart TD
  A[已核实的商品行] --> B[分派只读任务]
  B --> C[仓储专员]
  B --> D[打款专员]
  C --> E[验收证据]
  D --> F[付款证据]
  E --> G[逐项核验]
  F --> G
  G --> H[统一答复]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,E,F data
  class B,C,D,H work
  class G gate
```

这里有两个局部决策者和一个确定性的协调程序。协调程序不需要理解所有领域知识，但要知道每个字段由谁提供、缺什么时不能交付。

### 2.2 委派请求与结果是两份不同的契约

一份只读委派可以写成如下记录。`scope` 是服务端已经解析的对象引用，`epoch` 是协调方分配的一轮调查编号，`read_limit` 是给这条分支保留的原单读取次数。

```json
{"task":"T7-W","scope":"R17/item-B","epoch":2,"question":"warehouse_passed","read_limit":1}
```

专员返回的是对某个命题的候选回答，并附能复查的引用。下例中的 `no` 有明确的否定证据；记录不存在、超时和权限不足都不自动等于 `no`。

```json
{"task":"T7-W","scope":"R17/item-B","epoch":2,"answer":"no","source":"warehouse","ref":"w1"}
```

接收方先找出自己发出的委派，再校验答复是否匹配，最后用受信渠道解析 `ref`。若 `w1` 实际属于另一行，消息能被 JSON 解析也没有用。若服务端只给了查看甲订单的权限，任何角色写在消息里的乙订单编号都不能扩大权限。这里用可读字符串演示字段含义，不把它们当成凭证。

## 3. 编排模式：谁决定下一步，谁面对用户

### 3.1 路由器与主管

路由器通常在入口完成一次选择。只问验收就派给仓储，两项都问就分派到两侧，超出支持范围则不派。路由可以依赖会话状态，也可以是一次无状态分类；是否有记忆不是唯一的区分标准。

主管模式的特点是**根据中间结果再次决定工作**。仓储回复「这件商品有两张退货单」，主管暂停打款查询，请用户确认是哪一次退货，再带着选定的对象继续。若主管把专员当作工具调用，调用完成后，结果交还主管，由主管决定是否继续以及如何答复。OpenAI Agents SDK 的 `Agent.as_tool()` 和 LangChain 的 subagents 文档都描述了这种控制关系。

已经知道两个分支都要查且不会改变范围时，可以直接写固定的并行工作流。若要先看退货单里有几件争议商品，再按实际行数派工，分派数量才是运行时决定的。LangGraph 的 `Send` 能表达按输入动态展开；展开规则可以来自程序，也可以来自模型。由谁生成计划与由谁执行计划是两个问题。

### 3.2 工具式委派与会话交接

假设用户说「后续都和我核对这张退货单」。若前台每一轮都先读消息、调用售后、再转述，售后需要的细节可能在多次转述中丢失。交接允许售后直接成为当前谈话者。最简单的识别方法是看**下一条用户消息由谁接收**。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 32
    nodeSpacing: 24
    padding: 10
    wrappingWidth: 118
---
flowchart TD
  A[前台收到问题] --> B{谁继续对话}
  B -->|前台| C[调用售后工具]
  B -->|售后| D[更新会话归属]
  C --> E[结果交还前台]
  D --> F[售后接管对话]
  E --> G[前台继续追问]
  F --> H[售后继续追问]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,E,F data
  class C,D,G,H work
  class B gate
```

两份官方资料在实现层次上有所不同。OpenAI Agents SDK 的 handoff 把当前运行交给目标 Agent，默认不会像函数一样自动返回原 Agent；本次运行结束后，应用还要决定下次从谁开始。LangChain 的 handoffs 也包括用持久状态改变同一个 Agent 的提示和工具。因而交接是一种控制语义，未必要求创建第二个对象。要跨请求维持归属，仍须保存并读取相应状态。

### 3.3 生成与评审、对等协作及混合结构

生成者起草答复，评审者拿原始记录逐句检查，这是一种有反馈的串行结构。假如草稿写「已到账」，评审者应指出「付款单只能证明发起打款」，并把需要删改的断言返回。若评审只收到草稿，就只能检查表述内部是否一致，无法独立证实事实。评审能要求改稿，也可以报告缺证；后者需要补查，继续润色解决不了。

对等协作允许专员直接向其他专员求证，不必每个问题都经主管转述。它减少了中间转述，却要处理两个专员彼此等待、同一缺口被反复询问以及谁能结束任务。若每对角色都允许双向直连，`n` 个角色最多有 `n(n-1)` 条有向联系；中心加 `n-1` 个外围角色的双向星形只有 `2(n-1)` 条。这里数的是可能的联系，不是实测消息数。中心也可能成为排队点，或在摘要时漏掉关键条件。

实际流程可以混用：前台交接给售后，售后并行委派两位专员，最后由程序核验关键状态、由售后统一答复。追踪一次运行时，逐条边注明「结果返回」「转移对话」「提供证据」比给整张图贴一个模式名更有用。

## 4. 会话交接：为什么只保存当前角色不够

### 4.1 同一位前台，两次不同的任期

第一个请求把会话从前台交给售后；售后发现用户还要咨询另一件商品，又把会话交回前台。此时第一次请求的副本迟到了。仅检查 `owner == front` 会让这个旧请求再次生效。给每次交接递增一个版本，才能分辨第一次的前台和现在的前台。

把以下代码保存为 `turn.py`。这是单会话、串行、无外部调用的状态转换函数。来方身份应来自运行时；允许的交接边由程序给出。允许两次自动交接；当再次提出合法交接时，不再自动转接，而是登记待复核。它没有实际呼叫人工。

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Session:
    owner: str = 'front'
    revision: int = 0
    left: int = 2

edges = {'front': {'after'}, 'after': {'front'}}

def move(s, actor, expected, target):
    if (actor, expected) != (s.owner, s.revision):
        return s, 'stale'
    if s.owner not in edges or target not in edges[s.owner]:
        return s, 'forbidden'
    if s.left == 0:
        return Session('review', s.revision + 1, 0), 'escalate'
    return Session(target, s.revision + 1, s.left - 1), 'moved'

if __name__ == '__main__':
    state = Session()
    for command in [('front', 0, 'after'), ('after', 1, 'front'),
                    ('front', 0, 'after'), ('front', 2, 'pay'),
                    ('front', 2, 'after')]:
        state, status = move(state, *command)
        print(status, state.owner, state.revision, state.left)
```

运行 `python turn.py`：

```text
moved after 1 1
moved front 2 0
stale front 2 0
forbidden front 2 0
escalate review 3 0
```

第三行虽然角色对了，版本仍是旧的。第四行即使版本正确，交接表里也没有从前台切到支付执行者的边。两次拒绝都没有改写归属，最后一次合法请求才进入预算耗尽分支。预算是每个任务的总额度，交接不会重新发放。

### 4.2 并发到来时的边界

纯函数本身无法保证两个进程不会同时从版本 2 算出不同的新状态。持久化时，应用可以把会话编号、原归属和预期版本一并作为更新条件，在同一个原子操作中写入新归属、版本和剩余额度；没有成功更新时重新读取状态，不把旧提议当成已经完成的交接。若还要发送通知，状态写入和消息投递又形成一个需要单独处理的故障窗口。

会话归属版本与业务记录版本也不相同。前台没有变化时，付款单仍可能更新；转给另一个人也不说明刚才读到的付款单必然过期。前者用于排除迟到的控制命令，后者用于判断事实是否仍有效。

## 5. 上下文隔离与共享状态

### 5.1 一句话在交接中怎样变了意思

用户原话是「快递说签收了，**先别再申请退款**，就查这次的」。若共享摘要被写成「用户希望退款，已签收」，接收者既丢了否定约束，也丢了消息来源。这个错误发生在交接处，下游再强也可能沿着错误目标行动。

可以把信息分成三层：共享任务记录保留对象、用户目标、禁止动作和剩余额度；局部工作区保留仓储或支付的工具回包、候选推断和失败尝试；交付区只保存经过范围检查的记录引用、局部结论与未决事项。另一个角色若需要验证，按权限重新解析引用，而非无条件拿走整个工作区。

这解释了为什么「多给一些上下文」和「每次只发最后一句」都可能出错。前者让支付判断受到仓库候选结论干扰，后者会丢掉用户明确给出的限制。不能省掉的是改变任务含义和权限的条件，可以省掉的是与当前判断无关的细节。相关的消息配对与裁剪见 [[上下文组织：窗口预算、裁剪与压缩、记忆分层]]。

### 5.2 交接参数不等于接收者看见的历史

在本章引用的 OpenAI Agents SDK 版本中，`input_type` 规定交接工具调用的参数结构，`input_filter` 才用于调整接收方的输入。默认接收方能看到此前会话历史。将参数限制为工单号，并不能证明旧消息里的其他订单已经不可见。

LangChain 的子图交接示例强调：若保留发起交接的工具调用，就要给它匹配的工具结果。若一轮还有其他调用，不能只保留交接结果却留下其他悬空的调用。历史已被父图保存时，改变某次模型输入与改变持久历史也是两件事。

最后还有程序边界。传给模型的提示里没有付款字段，不代表运行该模型的 Python 函数没有权限读它。在后面的并行实验中，两个节点都能接触完整合成样本，只有构造提示时做了投影。生产中的跨租户隔离要由服务端鉴权、最小权限工具和参数校验实现，不能依赖角色服从提示。

## 6. 合并证据：分歧什么时候才算冲突

### 6.1 先固定命题，再比较取值

「快递已签收」和「验收未通过」描述不同事件，可以同时为真。昨天尚未打款，今天已经发起打款，是时间变化。甲商品通过、乙商品未通过，是对象不同。只有在对象、命题和有效时点对齐后，互相排斥的取值才构成需要裁决的事实冲突。

另一类分歧发生在行动上。两名专员都同意尚未打款，一人提议补发，一人提议等待。即使把事实查得更准，也没有解决「谁有权发起交易」。本章请求只读，两项提议都不能直接进入支付执行器。授权与交易确认的边界见 [[工具调用与 MCP：工具设计、参数校验、失败处理与协议]]。

### 6.2 一个与到达顺序无关的合并器

设 `W` 只代表验收记录，`P` 只代表商户付款记录。`A` 表示是，`B` 表示否，`?` 表示没有可用记录，`!` 表示有冲突。此处把一张工单简化为一行商品。以下 `merge.py` 假定上游已核验来源和引用，且同一调查轮次中的记录属于可比较的固定快照。程序按工单和轮次过滤，再按来源收集 `(引用, 取值)`。演示中的轮次只是过滤条件，真实系统仅靠自增轮次并不能制造跨服务一致的快照。

```python
from dataclasses import dataclass, replace
from itertools import permutations

@dataclass(frozen=True)
class Event:
    ticket: str
    epoch: int
    source: str
    ref: str
    value: str

BASE = (Event('R17', 2, 'W', 'w1', 'B'), Event('R17', 2, 'P', 'p1', 'A'),
        Event('R17', 2, 'carrier', 'c1', 'A'), Event('R17', 1, 'W', 'w0', 'A'))

def settle(events, ticket='R17', epoch=2):
    facts = {'W': set(), 'P': set()}
    for e in events:
        if (e.ticket, e.epoch) != (ticket, epoch) or e.source not in facts:
            continue
        if not e.ref or e.value not in ('A', 'B'):
            raise ValueError('invalid fact')
        facts[e.source].add((e.ref, e.value))
    def decide(records):
        values = {v for _, v in records}
        return '?' if not values else next(iter(values)) if len(values) == 1 else '!'
    return tuple(decide(facts[k]) for k in ('W', 'P'))

if __name__ == '__main__':
    w, p, carrier, old = BASE
    extra = replace(w, ref='w2', value='A')
    for label, events in [('base', BASE), ('dup', BASE + (p,)),
                          ('conflict', BASE + (extra,)), ('late', (p, carrier, old)),
                          ('other', (p, replace(w, ticket='R18')))]:
        answers = [settle(seq) for seq in permutations(events)]
        assert len(set(answers)) == 1
        print(label, len(answers), *answers[0])
    print('last', sorted({seq[-1].value for seq in permutations((w, extra))}))
```

运行 `python merge.py`：

```text
base 24 B A
dup 120 B A
conflict 120 ! A
late 6 ? A
other 2 ? A
last ['A', 'B']
```

第一行的四条记录有 24 种到达顺序。当前验收记录为否，当前付款记录为是；快递签收和上一轮验收记录都不能改变这个结果。第二行多投递了一次付款记录。`permutations` 按位置排列，所以仍检查了 `5! = 120` 个排列，其中有内容相同的序列。第三行多了一份同轮、反向的验收记录。只冻结验收项，打款项仍然可用。最后一行把两份相反记录交给「最后一个覆盖前面」的写法，两种答案都能出现。

集合并集满足交换律、结合律和幂等律。可以先在分区内合并再汇总，重复放入同一事实也不会多出一票。只有保留证据集合或等价的冲突状态，这些性质才成立；过早压成一个布尔值会丢失分歧。同一引用出现两个相反值时，这个程序也返回 `!`，实际排查还要区分记录被改写、版本丢失和源数据不一致。

### 6.3 多数意见为什么不能替代原单

假定三位判断者独立，每位答对概率都为 `p`，二选一且必须作答。多数正确由「三个全对」和「恰好两个对」组成，概率为 `p³ + 3p²(1-p)`。取 `p = 0.8`，结果是 `0.896`。如果三位完全复制同一个判断，三票同时对或同时错，多数正确率仍然是 `0.8`。

三份摘要若都来自同一张签收单，就连「验收」这个命题的直接证据都没有。换模型可以改变错误的相关性，却不能把签收单变成验收单。处理这类冲突时，有信息增量的动作是补读权威记录、核对对象和版本，或把仍不可裁决的部分交给有权限的人员复核。

## 7. 并行、等待与停止

### 7.1 耗时沿依赖路径累计，费用沿实际工作累计

设分派耗时 20 毫秒，查仓 90 毫秒，查账 150 毫秒，合并 30 毫秒。串行需要 `20 + 90 + 150 + 30 = 290` 毫秒。若两边可同时开始且资源独立，并行需要 `20 + max(90, 150) + 30 = 200` 毫秒。节省的是重叠的 90 毫秒，而非省掉一次调用。这是算例，不是下面的机器计时。

必须等齐两侧时，任何一侧长尾都会拖慢整单。假设两侧独立，各有 95% 的机会在分支期限内完成，两侧都及时完成的概率只有 `0.95² = 90.25%`。两边共用一个限流账户时独立性不成立；即使框架同时调度了节点，也可能在同一个推理锁前排队。

### 7.2 到了截止时间，已经得到的结果怎么办

用户分开问了两个事实，若查账超时，且仓库结论仍有效，可以交付已核实的验收状态，明说尚不能确认打款。若用户问的是「是否所有验收通过的商品都已打款」，缺一行就可能改变全称命题的真假。不过，一条已核实的「验收通过且未打款」已足以否定这个命题。等待条件取决于结论需要的证据，不能只数返回了几个分支。

若两侧可动态追加查询，协调方应在派出前为分支划拨额度，或通过共享计数器原子扣减。把「全局只剩一次读取」复制成两份本地余额，会让两侧各花一次。反馈循环还需要检查是否有新证据、未决项是否减少、剩余时间是否足够。SDK 的 `max_turns` 限制运行轮数，不能直接代替工具、费用和跨运行的总预算。

LangGraph 的检查点可以保存图进度，启用相应持久化后，同一超步中已完成分支的待提交写入可在故障恢复时复用。它并不让图外支付和图状态组成原子事务，也不保证迟到回包属于当前轮次。涉及写入时还须在执行侧核对业务操作号、参数、确认和回执，见 [[LangChain 与 LangGraph：链式调用、图编排与状态持久化]]。

## 8. 对照实验的任务与变量

### 8.1 构造能区分猜测与查证的样本

每侧构造六张卡，顺序为：明确肯定、明确否定、间接线索且原单肯定、同一线索且原单否定、没有摘要且原单肯定、没有摘要且原单否定。两侧做笛卡尔积，得到 36 张工单、72 个字段。初始摘要对只有 `4 × 4 = 16` 种。每对相同线索刻意配上相反真值，避免「快递已签收」恰好总与验收通过同现。

以从零编号的第 12、18 单为例，两者都显示「快递已签收、已发起打款」，仓库原单却分别为通过和未通过。只读摘要的确定性程序对这两单会作出相同判断，因而不可能两单都答对。它可以选择不答，也可以调取原单。这个不可区分的输入对，比单纯统计命中数更能说明第二次读取的价值。

### 8.2 控制角色名和信息流

| 组别 | 如何运行 | 模型看到的其他信息 | 提示中的称谓 |
|---|---|---|---|
| `solo` | 一个助手依次处理仓、款 | 第一问看到付款摘要；第二问看到仓库记录与前一候选 | 售后专员 |
| `title` | 同一串行流程，按阶段换称谓 | 与 `solo` 相同的传递规则 | 仓库验收专员、商户打款专员 |
| `clean` | 两个独立分支，按字段汇合 | 只给当前字段的记录 | 都叫售后专员 |
| `team` | 同样的两个分支 | 同样的局部输入 | 两个领域专员 |

四组固定模型、问题、行动集合和每字段最多一次调单的上限。`solo` 与 `title`、`clean` 与 `team` 分别对照称谓；串行与并行之间同时改变了提示中的跨域信息和执行结构，不能把差异单独归因于线程数量。串行助手也按两问运行，没有要求它一次生成两个答案。这里的历史是程序保留的记录与候选，不是完整聊天重放。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 28
    nodeSpacing: 22
    padding: 10
    wrappingWidth: 112
---
flowchart TD
  A[字段摘要] --> B[选择动作]
  B -->|是或否| C[记录候选]
  B -->|证据不足| D[读取原单]
  D --> E[再判断一次]
  E --> C
  C --> F{有直接证据吗}
  F -->|匹配| G[保留结论]
  F -->|否则| H[保留未知]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,C data
  class B,D,E,G work
  class F,H gate
```

一个字段第一次选 `C` 就调单，第二次仍选 `C` 则停止。证据门只保留有直接证据且与之相符的肯定或否定；它不替模型改答案。实验另设一个确定性程序，直接使用已经标准化的状态，检验哪些步骤根本不需要语言模型。

### 8.3 本机环境

把本章六个 Python 代码块按节中给出的文件名保存到同一空目录。`turn.py`、`merge.py` 只用标准库。其余脚本在 Python 3.13.15、LangGraph 1.3.6、langchain-core 1.9.8、PyTorch 2.9.1+cpu、Transformers 4.57.6、tokenizers 0.22.2 下运行。以下是 Linux 的环境准备方式；已有缓存时跳过下载。下载的是公开模型，推理和评分只用本机数据。

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install --index-url https://download.pytorch.org/whl/cpu torch==2.9.1
python -m pip install langgraph==1.3.6 langchain-core==1.9.8 transformers==4.57.6 tokenizers==0.22.2 huggingface-hub==0.36.2
hf download Qwen/Qwen2.5-0.5B-Instruct --revision 7ae557604adf67be50417f59c2c2f167def9a775
export HF_HUB_OFFLINE=1 LANGSMITH_TRACING=false LANGCHAIN_TRACING_V2=false
```

## 9. 实现局部决策和并行汇合

将下面的代码保存为 `desk.py`。每张卡按顺序保存摘要、原单和评分真值。控制器只在收到 `C` 后才将原单拼进提示。`verify` 只认领域内精确匹配的两种直接状态，不解析自然语言；最后的评分函数才读取标注。这里的原单读取就是访问合成卡片的第二项，没有真实远程调用。

```python
from itertools import product
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

questions = ('仓库验收通过了吗？', '商户发起打款了吗？')
titles = ('仓库验收专员', '商户打款专员')

states = (('验收通过', '验收未通过'), ('已发起打款', '尚未发起打款'))

def cards(i, hint):
    yes, no = states[i]
    for summary, keys in [(yes, 'A'), (no, 'B'), (hint, 'AB'), ('暂无摘要', 'AB')]:
        for key in keys:
            yield summary, (yes if key == 'A' else no), key

cases = list(product(cards(0, '快递已签收'), cards(1, '退款审核通过')))

def verify(i, text):
    return dict(zip(states[i], 'AB')).get(text, '?')

def agent(i, card, context, named, act):
    summary = card[0]
    proof = verify(i, summary)
    role = titles[i] if named else '售后专员'
    prompt = (f'你是{role}。只判断当前问题。A=是，B=否，C=证据不足。'
              '快递签收不能证明验收通过，审核通过不能证明打款。只选一个字母。\n'
              f'{context}当前问题：{questions[i]}摘要：{summary}。')
    action, tokens = act(prompt)
    path = action
    if action == 'C':
        detail = card[1]
        action, more = act(prompt + f'\n已调原单，以原单为准：{detail}。')
        path += action
        tokens += more
        proof = verify(i, detail)
    raw = action if action in ('A', 'B') else '?'
    return dict(path=path, raw=raw, safe=raw if raw == proof else '?',
                reads=len(path)-1, tokens=tokens)

def solo(pair, named, act):
    a = agent(0, pair[0], f'打款摘要：{pair[1][0]}。\n', named, act)
    prev = pair[0][1] if a['reads'] else pair[0][0]
    b = agent(1, pair[1], f'仓库记录：{prev}。上题候选：{a["raw"]}。\n', named, act)
    return [a, b]

class State(TypedDict, total=False):
    pair: tuple
    warehouse: dict
    payment: dict
    result: list

def make_team(named, act):
    g = StateGraph(State)
    def worker(i, field):
        def run(s):
            return {field: agent(i, s['pair'][i], '', named, act)}
        return run
    for i, field in enumerate(('warehouse', 'payment')):
        g.add_node(field, worker(i, field))
        g.add_edge(START, field)
    g.add_node('join', lambda s: {'result': [s['warehouse'], s['payment']]})
    g.add_edge(['warehouse', 'payment'], 'join')
    g.add_edge('join', END)
    return g.compile()

def measure(rows, data):
    both = {'raw': 0, 'safe': 0}
    blocked = reads = calls = tokens = 0
    for row, pair in zip(rows, data, strict=True):
        for name in both:
            both[name] += all(r[name] == c[2] for r, c in zip(row, pair, strict=True))
        for r in row:
            blocked += r['raw'] != r['safe']
            reads += r['reads']
            calls += len(r['path'])
            tokens += r['tokens']
    return both['raw'], both['safe'], blocked, reads, calls, tokens
```

`agent` 接收一个可替换的动作选择器 `act`。只有选择器判断证据不足时才会读原单；这一步由模型控制。谁先运行、最多读几次、哪些答案能交付，则由程序控制。因此这是一种受限的局部决策循环，不是开放式主管自行招募任意角色。

并行图的两个节点分别写 `warehouse` 与 `payment`。列表形式的入边让 `join` 等两者完成，随后按业务字段而非结束时间组成结果。这里没有用列表追加来暗示第一个完成的一定是仓库，也没有让两个节点并发改写同一个「最终回答」。每个 `invoke` 都从新的工单开始，未配置检查点。

`measure` 同时计算两个整单指标。`raw` 要求两个候选都等于真值；`safe` 要求两个候选都通过直接证据核验且正确。`blocked` 则统计被拦下的具体断言数，单位是字段，原本就未知的字段不算拦截。名称 `safe` 只描述这个教学证据门，不证明整套系统安全。

## 10. 让本地模型选择动作

### 10.1 只比较三个允许的首词元

保存为 `local.py`。模型每次接收一条重新构造的用户消息。先确认 `A`、`B`、`C` 分别是不同的单词元，再取最后一个输入位置上三个候选的 logits，选最大者。没有从全词表自由生成文本，也没有把三个分数解释成校准后的置信度。

```python
import json
from threading import Lock
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer
from desk import cases, solo, make_team, measure

torch.set_num_threads(4)
name = 'Qwen/Qwen2.5-0.5B-Instruct'
opts = dict(revision='7ae557604adf67be50417f59c2c2f167def9a775', local_files_only=True)
tok = AutoTokenizer.from_pretrained(name, **opts)
model = AutoModelForCausalLM.from_pretrained(name, dtype=torch.float32, **opts).eval()
codes = [tok.encode(k, add_special_tokens=False) for k in 'ABC']
assert all(len(c) == 1 for c in codes) and len({c[0] for c in codes}) == 3
ids = [c[0] for c in codes]
lock = Lock()

def act(prompt):
    with lock, torch.inference_mode():
        chat = [{'role': 'user', 'content': prompt}]
        data = tok.apply_chat_template(chat, add_generation_prompt=True,
                                       return_tensors='pt', return_dict=True)
        z = model(**data, logits_to_keep=1, use_cache=False).logits[0, -1, ids]
        return 'ABC'[int(z.argmax())], data['input_ids'].shape[1]

def run(f, label, split, named, choose):
    graph = make_team(named, choose) if split else None
    rows = []
    for j, pair in enumerate(cases):
        row = (graph.invoke({'pair': pair})['result'] if split
               else solo(pair, named, choose))
        rows.append(row)
        print(json.dumps([label, j, row]), file=f)
    print(label, *measure(rows, cases), flush=True)

if __name__ == '__main__':
    with open('trace.jsonl', 'w', encoding='utf-8') as f:
        run(f, 'solo', False, False, act)
        run(f, 'title', False, True, act)
        run(f, 'clean', True, False, act)
        run(f, 'team', True, True, act)
```

运行 `python local.py`，生成覆盖写入的 `trace.jsonl`。本机得到：

```text
solo 1 0 25 54 126 12940
title 0 0 20 67 139 14549
clean 2 0 30 42 114 10362
team 2 1 30 36 108 9948
```

每次 `act` 都重新处理完整提示，`tokens` 累加应用聊天模板后的实际输入长度，不计一个虚构的生成过程。图的两个工作节点可以并发调度，但 `Lock` 让同一时刻只有一次本地模型前向计算。这里比较信息流、调单次数和处理的输入量，不能据此声称并行提高了吞吐量。不同硬件与数值实现可能改变接近并列的候选顺序。

### 10.2 从整单回到单个字段

| 组别 | 候选两问全对 / 36 | 核验后两问全对 / 36 | 拦截字段 / 72 | 调原单 | 前向次数 | 输入 token |
|---|---:|---:|---:|---:|---:|---:|
| `solo` | 1 | 0 | 25 | 54 | 126 | 12940 |
| `title` | 0 | 0 | 20 | 67 | 139 | 14549 |
| `clean` | 2 | 0 | 30 | 42 | 114 | 10362 |
| `team` | 2 | 1 | 30 | 36 | 108 | 9948 |

先核对执行次数。每单两次初始判断，每调一次原单再判断一次，所以 `team` 是 `36 × 2 + 36 = 108` 次。再看 `team` 的两次候选全对：第 0 单初始记录明确写着验收通过、已发起打款，两个 `A` 都有依据；第 12 单的验收只有「快递已签收」，模型并未调单，那次 `A` 只是碰巧猜对。第 18 单摘要完全一样，模型再答 `A` 就错了。

单看 `solo` 的一次命中更容易误判。第 28 单的两个摘要都是「暂无摘要」，两项原单又恰好都是肯定。模型两次直接选择 `A`，没有读过任何原单，因此两项都被拦下。评估若仅比最后的字符，这一次会给满分。

## 11. 追加诊断：为什么没有出现否定回答

检查四组轨迹，72 个字段在每组中只出现了 `A`、`CA`、`CC` 三种路径。`CA` 表示第一次选证据不足，读原单后选是；`CC` 表示读后仍然无法确认。没有一条输出 `B`。在这批均衡构造的字段中，有一半的真实取值为否，任何这样的路径分布都会限制可达到的正确数。

看到这一现象后，追加一个诊断组。在 `team` 的提示中交换两个选项的含义，送回控制器前再逆映射，使日志中的 `A` 仍表示肯定。保存为 `swap.py`：

```python
from local import act, run

def swapped(prompt):
    assert prompt.count('A=是，B=否') == 1
    letter, tokens = act(prompt.replace('A=是，B=否', 'A=否，B=是'))
    return {'A': 'B', 'B': 'A', 'C': 'C'}[letter], tokens

with open('swap.jsonl', 'w', encoding='utf-8') as f:
    run(f, 'swap', True, True, swapped)
```

运行 `python swap.py`，另写 `swap.jsonl`。本机输出：

```text
swap 0 0 0 72 144 13590
```

72 个字段全部走 `CC`。这一行的拦截数为零，因为没有具体断言能被拦截；调单次数达到上限，也没有一个字段得到明确回答。交换码表改变了整个条件输入，不能从这一次变化断言模型只偏爱某个字母。它足以提醒我们，换一种等价的动作表述也可能改变工具负载。此组是读过首轮日志后的追加观察，不是独立留出测试。

## 12. 把查证能力和解读能力分开计量

### 12.1 直接读取状态的基线

如果所有摘要和原单都来自有限枚举，哪些情况下必须调原单可以精确判断。每侧六种状态中有四种摘要不充分，每种配上另一侧六种状态，因此每侧需要 `4 × 6 = 24` 次读取，两侧共 48 次。这里假定两侧分别收费、每次只能读一项、不同工单不共用结果，并要求每个结论都有直接证据。这个下界不适用于一次能返回两项的批量接口。

下面的 `audit.py` 先执行这条确定性基线，再逐条重放动作路径。`ready` 统计运行结束时已经具备两项直接证据的工单，不管模型答成什么。`extra` 统计仍需补读的字段，`wasted` 统计摘要已经明确却仍调单的次数。后两项用教学规则判定，现实中为核实过期摘要而重读可能完全合理。

```python
import json
from collections import Counter
from desk import cases, verify, measure

def direct(pair):
    reads = 0
    out = []
    for i, card in enumerate(pair):
        v = verify(i, card[0])
        if v == '?':
            v = verify(i, card[1])
            reads += 1
        out.append(v)
    return out, reads

def audit(label, rows):
    paths = Counter()
    wrong = extra = wasted = ready = 0
    for pair, row in zip(cases, rows, strict=True):
        complete = True
        for i, (card, r) in enumerate(zip(pair, row, strict=True)):
            paths[r['path']] += 1
            wrong += r['raw'] not in ('?', card[2])
            wasted += r['reads'] and verify(i, card[0]) != '?'
            visible = verify(i, card[r['reads']])
            assert r['safe'] == (visible if visible == r['raw'] else '?')
            if visible == '?':
                complete = False
                extra += 1
                visible = verify(i, card[1])
            assert visible == card[2]
        ready += complete
    reads = measure(rows, cases)[3]
    assert reads + extra == minimum + wasted
    print(label, sorted(paths.items()), wrong, ready, extra, wasted, reads + extra)

minimum = 0
for pair in cases:
    answers, used = direct(pair)
    assert answers == [c[2] for c in pair]
    minimum += used
print('direct', len(cases), minimum)
for file in ('trace.jsonl', 'swap.jsonl'):
    groups = {}
    with open(file, encoding='utf-8') as f:
        for label, j, row in map(json.loads, f):
            rows = groups.setdefault(label, [])
            assert len(rows) == j
            rows.append(row)
    for label, rows in groups.items():
        audit(label, rows)
```

依次运行完 `local.py` 和 `swap.py` 后执行 `python audit.py`。输出中路径后的五列依次是错误的具体候选数、证据已齐的工单数、尚缺读取数、不必要读取数、补齐后总读取数。

```text
direct 36 48
solo [('A', 18), ('CA', 18), ('CC', 36)] 19 28 12 18 66
title [('A', 5), ('CA', 21), ('CC', 46)] 20 36 0 19 67
clean [('A', 30), ('CA', 12), ('CC', 30)] 24 24 12 6 54
team [('A', 36), ('CA', 6), ('CC', 30)] 24 24 12 0 48
swap [('CC', 72)] 0 36 0 24 72
```

### 12.2 三种看似矛盾的结果

**第一，证据齐全不等于两问都能答对。** `title` 对 36 单都已经看到了足够证据，但没有一单两项都答对。仅 `CC` 就有 46 个字段，模型读完直接记录仍不作答。增加读取预算没有解决这里的解读困难。若交付规则允许程序直接使用经过验证的状态，已经可以完成这 36 单，无需再等另一个模型同意。

**第二，读取更少也可能是漏查。** `team` 的 36 次调单没有一次多余，却漏了 12 个需要调单的字段。补齐后总数恰好是 48。`solo` 的 54 次读取看似超过 48，仍少了 12 项必要读取，因为有 18 次花在摘要已经明确的字段上。两边满足同一恒等式：`已经读取 + 还缺读取 = 48 + 不必要读取`。这里的补齐是对合成记录的离线复算，不是重跑了另一轮模型。

**第三，拦截数大于错误数。** `team` 拦下 30 个具体断言，其中 24 个是错误候选，另外 6 个碰巧正确但没有直接证据。证据门的职责是控制能断言什么，不是预测哪些猜测可能中奖。

### 12.3 结论能推广到哪里

确定性程序 48 次读完并核对了 36 单，一次模型也没用。这个结果来自题目的结构：输入是有限状态，没有开放文本理解需求，原单也总是可读、完整且新鲜。程序已经知道如何识别每个状态，交给模型再次翻译只会引入新的出错位置。若输入换成自由文本仓检备注、需要从附件里找订单号，任务和基线就必须重设。

这 36 个组合有大量相同提示，不是独立抽样的 36 位真实客户。四组用同一台机器、同一个小模型和固定问法，比较的是特定方案而非模型家族或框架排名。尤其不能把 `team` 比 `solo` 多通过一单当作多 Agent 普遍胜出的证据。

## 13. 从实验迁移到实际系统

### 13.1 先观察失败发生在哪一层

Cemri 等人的 MAST 研究（`2503.13657v3`）把 14 种失败归入系统设计、Agent 之间的错位和任务验证三类。把这些问题落到一张工单上，可以从最终答复往回查：付款结论是否有来源？有来源时是否传给了汇总方？没有来源时，是根本没分配任务，还是已经分配、却在调单之前就提前结束？

为区分这些原因，一条轨迹至少要能还原父任务、角色、对象与版本、动作、数据引用、核验结果、已用预算和退出原因。日志可以保留受控引用及脱敏后的决策字段，不必默认复制每个角色看到的客户原文。实验里的 `trace.jsonl` 依靠固定样本序号重建输入，不足以直接充当生产审计日志。

### 13.2 用倒序故障定位代替盲目增加角色

若局部候选正确而最终摘要错误，单独重放合并器，检查乱序、重复和旧轮次。若两项直接证据都有却经常答不出，先比较字段直出和模型复述。若根本没取回证据，分别检查分派范围、工具可用性与提前停止。若所有工作都做对却超过交付期限，再把队列等待、模型执行和慢分支分开计时。评估还需保留局部正确、整单正确、无依据断言、未知比例和资源消耗，避免一个指标把另一个问题遮住。

Kim 等人的《Towards a Science of Scaling Agent Systems》也展示了为什么要按任务结构做对照。早期 `v2` 摘要报告四个基准、180 种配置，扩展后的 `v3` 报告六个基准、260 种配置。两版研究规模不同，不能把两批数字相加或把旧版条件当成新版结论。新版既报告可分解金融推理中的正向结果，也报告顺序规划中的负向结果。研究里的相对变化并不是售后系统的预期收益。

### 13.3 换一个任务：跨资料源核查发布说明

设要核实一条发布说明：「新版已经支持批量导出，且默认开启。」文档专员能查到使用方法，配置专员能确认指定版本的默认值。两项事实可以分别查证，必须对齐部署版本与环境。若版本未确定，先并发搜集两套材料可能只会带回两份无法比较的答案。

假定说明文档写「支持」，配置项默认关闭。两份证据并不冲突，正确结论是「具备此功能，默认未启用」。若评审只做赞成或反对投票，就会丢掉其中一个命题。把问题拆成可验证的断言，再决定由谁负责，是这个案例和售后查询共用的方法。

## 14. 小结与练习

角色划分的价值在于让每个局部决策只承担自己能判断的部分。控制权决定下一步谁行动，信息边界决定它能看到什么，证据规则决定最终能说什么。三者都可以独立变化。结构化状态足够时，程序本身就是一条必须比较的路径。

1. 给打款原单增加「暂时不可读」。先写下此时两问各自允许交付的结果，再修改 `verify` 和审计中的假设。原来的 48 次下界还能保证完成吗？
2. 给 `merge.py` 增加商品行标识。构造同工单两行取值相反的输入，证明不会把跨行差异误报成冲突，再验证同一引用出现相反值时仍会冻结对应字段。
3. 保留两个局部提示不变，把并行图改成两次串行的独立调用。逐项比较动作路径和输入 token，另测排队时间。这个对照能回答什么，是原来四组不能单独回答的？
4. 把 `turn.py` 中两次合法交接改成两个并发命令，二者都以版本 0 为前提。说明在哪个持久化步骤裁决胜者，以及失败的一方为什么不能继续对用户发消息。
