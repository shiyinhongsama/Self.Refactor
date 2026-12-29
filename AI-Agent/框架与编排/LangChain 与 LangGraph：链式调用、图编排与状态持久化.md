---
uid: 2026-12-29-0005
title: LangChain 与 LangGraph：链式调用、图编排与状态持久化
type: technique
domain: AI-Agent
stack: langgraph
topic: 框架与编排/链与状态图
status: seed
created: 2026-12-29
updated: 2026-12-29
source:
  - "用户指派：阶段三 P1 LangChain / LangGraph 专题。用本地 Qwen、Python LangChain 与 LangGraph、两个 SQLite 文件实测售后工单分类、并行汇合、人工审批和进程退出后的恢复。账本为合成数据，无真实支付。"
  - "https://docs.langchain.com/oss/python/langchain/overview"
  - "https://github.com/langchain-ai/langchain/blob/1203fe148d1cfbb3d2d1b98a3b3ea273ca22e17e/libs/langchain_v1/langchain/agents/factory.py"
  - "https://reference.langchain.com/python/langchain-core/runnables/base/RunnableSequence"
  - "https://reference.langchain.com/python/langchain-core/runnables/base/RunnableParallel"
  - "https://github.com/langchain-ai/langchain/blob/a561b67a812d4c5d4fb6fc2a108e7da8d6a1c68e/libs/core/langchain_core/runnables/base.py"
  - "https://github.com/langchain-ai/langchain/blob/a561b67a812d4c5d4fb6fc2a108e7da8d6a1c68e/libs/core/langchain_core/runnables/passthrough.py"
  - "https://github.com/langchain-ai/langchain/blob/a561b67a812d4c5d4fb6fc2a108e7da8d6a1c68e/libs/core/langchain_core/prompts/chat.py"
  - "https://github.com/langchain-ai/langchain/blob/a561b67a812d4c5d4fb6fc2a108e7da8d6a1c68e/libs/core/langchain_core/output_parsers/string.py"
  - "https://docs.langchain.com/oss/python/langgraph/graph-api"
  - "https://docs.langchain.com/oss/python/langgraph/functional-api"
  - "https://docs.langchain.com/oss/python/langgraph/pregel"
  - "https://docs.langchain.com/oss/python/langgraph/graph-api-state"
  - "https://docs.langchain.com/oss/python/langgraph/graph-api-control-flow"
  - "https://docs.langchain.com/oss/python/langgraph/graph-api-send-command"
  - "https://docs.langchain.com/oss/python/langgraph/graph-api-nodes"
  - "https://docs.langchain.com/oss/python/langgraph/persistence"
  - "https://docs.langchain.com/oss/python/langgraph/checkpointers"
  - "https://docs.langchain.com/oss/python/langgraph/interrupts"
  - "https://docs.langchain.com/oss/python/langgraph/fault-tolerance"
  - "https://docs.langchain.com/oss/python/langgraph/use-time-travel"
  - "https://docs.langchain.com/oss/python/langgraph/streaming"
  - "https://github.com/langchain-ai/langgraph/blob/1.3.6/libs/langgraph/langgraph/graph/state.py"
  - "https://github.com/langchain-ai/langgraph/blob/1.3.6/libs/langgraph/langgraph/graph/message.py"
  - "https://github.com/langchain-ai/langgraph/blob/1.3.6/libs/langgraph/langgraph/channels/last_value.py"
  - "https://github.com/langchain-ai/langgraph/blob/1.3.6/libs/langgraph/langgraph/channels/binop.py"
  - "https://github.com/langchain-ai/langgraph/blob/1.3.6/libs/langgraph/langgraph/pregel/main.py"
  - "https://github.com/langchain-ai/langgraph/blob/1.3.6/libs/langgraph/langgraph/types.py"
  - "https://github.com/langchain-ai/langgraph/blob/checkpointsqlite==3.2.0/libs/checkpoint-sqlite/langgraph/checkpoint/sqlite/__init__.py"
  - "https://github.com/python/cpython/blob/3.13/Doc/library/typing.rst"
  - "https://github.com/python/cpython/blob/3.13/Doc/library/sqlite3.rst"
  - "https://github.com/python/cpython/blob/3.13/Doc/library/os.rst"
  - "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/"
  - "https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/Transaction_Authorization_Cheat_Sheet.md"
  - "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct/tree/7ae557604adf67be50417f59c2c2f167def9a775"
  - "https://github.com/huggingface/transformers/blob/v4.57.6/src/transformers/generation/utils.py"
related:
  - "[[LangChain 与 LangGraph：链式调用、图编排与状态持久化（面试题）]]"
  - "[[大语言模型的能力边界与可靠性保障]]"
  - "[[Prompt 工程：结构化提示、示例学习与迭代优化]]"
  - "[[工具调用与 MCP：工具设计、参数校验、失败处理与协议]]"
  - "[[上下文组织：窗口预算、裁剪与压缩、记忆分层]]"
tags:
  - domain/AI-Agent
  - stack/langgraph
  - type/technique
  - status/seed
---

# LangChain 与 LangGraph：链式调用、图编排与状态持久化

> 一笔退款申请已经获得批准。程序扣减了可退额度，刚写完受理回执就退出了。重启后，工作流仍把「扣减额度」列为下一步。它记错了吗？

订单系统记住的是已经提交的业务事实，工作流记住的是上一次保存成功的执行进度。两个记录都可能正确，却落在同一次函数调用的两侧。理解为什么会出现这种差异，需要从一次函数调用开始，逐步看清值怎样传递、多个节点怎样交换数据、程序在哪里留下可恢复的记录。

本章继续使用售后工单。先用 LangChain 把文本变成候选意图，再用 LangGraph 描述一笔**已由用户明确发起**的申请怎样通过检查、等待人确认并提交。本地实验故意把分类与提交分开：误把「先别退款」识别为「申请」，不应产生一笔真实退款。

## 1. 链、工作流和 Agent

### 1.1 同一个应用里的三种控制方式

工单入口收到一段文本，去掉多余空白，构造消息，调用模型，校验标签。每一步的输出都有明确的下一位接收者。把这些可调用组件组合成一个可再次调用的对象，就得到一条链。链的结构直接表达了**值之间的依赖**。

若用户决定申请退款，问题变成了另一种形式：余额与政策可以同时查，任一不满足都要终止，满足时要把确切的订单和金额交给人确认。人可能第二天才回复，审批期间余额也可能改变。此时程序除了计算结果，还要记住**哪些步骤已经完成、还允许发生哪些变化、下一次从哪里开始**。这是一条带状态的工作流。

如果用户问「上周买的两件东西怎么只退了一件的钱」，事先未必知道要查几次订单、几次退货物流和几笔支付记录。可以让模型根据中途观察在限定的工具集合中选择下一步。这段动态决策循环称为 Agent 的一部分。模型选出的动作仍是提议；工具的权限与参数校验见 [[工具调用与 MCP：工具设计、参数校验、失败处理与协议]]。

### 1.2 三个包的分工

Python 的 `langchain-core` 提供消息、提示模板、Runnable 和输出解析等抽象。`langchain` 1.x 提供 `create_agent`：典型情况下，模型返回工具调用，工具节点执行后把结果作为消息交还模型，直到模型不再请求工具或运行受到其他控制。这里已经有图运行时参与，`create_agent` 返回的是编译后的状态图。

`langgraph` 则允许应用显式定义节点、边、状态合并和恢复点。图里的节点可以只运行 Python 代码，不必调用模型；反过来，链中也能用条件分支和并行。两者的差别不能简单概括为「链只能走直线，图才有分支」。关键在于**哪些中间步骤要成为可观察、可单独恢复的调度单元**。

例如，把一个由三次远程调用组成的 Runnable 放进一个节点，图直接看到的是该节点有没有交回结果。若第三次调用抛错，重跑节点可能重复前两次调用。拆成三个有明确状态输出的串行节点，配合检查点，运行时就有机会跳过已完成的前两步。代价是更多状态传递、保存和版本兼容工作。

### 1.3 版本和复现范围

本机使用 Python 3.13.15、SQLite 3.53.1。下列命令在独立的空实验目录中执行。第 3 节需要本地模型，其余代码不需要模型、API Key 或网络服务。

```bash
uv venv --python 3.13 .venv
uv pip install 'langchain==1.7.1' 'langchain-core==1.9.8' 'langgraph==1.3.6' \
  'langgraph-checkpoint==4.4.2' 'langgraph-checkpoint-sqlite==3.2.0'
source .venv/bin/activate
export LANGSMITH_TRACING=false LANGCHAIN_TRACING_V2=false
```

以下用 Python Graph API。LangGraph 还提供 Functional API，以 `@entrypoint` 和 `@task` 包装普通函数、分支和循环。后者也能持久化和中断，但恢复时需要注意入口函数重放和任务结果匹配，不能把下面按图节点划分的执行轨迹直接套用过去。

## 2. LCEL：组合一条有输入输出契约的链

### 2.1 从一个 Runnable 到一条序列

`Runnable` 表示可以按统一接口执行的计算。`RunnableLambda(f)` 把普通可调用对象接入这套接口。LCEL（LangChain Expression Language）利用 Python 运算符表达组合：`a | b` 构造 `RunnableSequence`，调用时先运行 `a`，再把结果作为 `b` 的输入。构造序列时没有调用模型，也不会把两端的输入类型自动改成相容的形状。

例如，`str.strip` 需要字符串，提示模板里的 `{ticket}` 需要一份具名输入。把 `"  我要申请退款。"` 变成 `{"ticket": "我要申请退款。"}` 的步骤虽然短，却决定了下一步究竟看见什么。对接模型时还要区分代表一组消息的 `ChatPromptValue`、模型返回的 `AIMessage` 与最终的纯文本。若需要工具调用参数，只留下正文字符串就会丢掉结构化信息。

### 2.2 同一份输入可以走多条路径

`RunnableParallel` 把同一份输入交给多个具名分支，将结果组织成映射。`RunnablePassthrough` 在这里原样交回输入，以便输出同时包含工单和候选标签。在一条序列中，右边的字典也可以被转换成并行组合；独立的 Python 字典本身不会执行任何分支。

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
  I[工单文本] --> T[清理空白]
  T --> P[保留文本]
  T --> M[构造消息]
  M --> L[本地推理]
  L --> V[校验标签]
  P --> R[合并两字段]
  V --> R
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class I,P,R data
  class T,M,L work
  class V gate
```

这里保留的是清理空白后的文本。两个分支都从同一个值出发，后一个分支不会自动收到前一个分支的结果。输入如果是可变字典，把它当作共享的只读值能避免分支间通过原地修改发生隐式通信。

### 2.3 单条、批量、异步与流式是不同维度

| 接口 | 输入和返回 | 需要区分的边界 |
|---|---|---|
| `invoke` / `ainvoke` | 一条输入，返回一个结果 | 异步接口不等于底层一定有原生异步实现 |
| `batch` / `abatch` | 多条输入，返回与输入顺序对应的结果 | 默认并发执行不等于服务商的一次批量推理 |
| `batch_as_completed` | 按完成顺序给出原下标和结果 | 根据下标关联原请求，不能靠到达顺序 |
| `stream` / `astream` | 迭代接收输出片段 | 能调用流式接口不等于首个 token 能穿过整条链 |

`RunnableSequence.batch` 依次调用各阶段的批处理方法。`RunnableParallel` 解决的是一份输入的多个分支，`batch` 解决的是多份输入；两者能嵌套。并发上限放在 `config` 顶层的 `max_concurrency`，不是模型温度或图的线程标识。嵌套执行器、跨进程调用和服务商的限额又是各自独立的约束。

一条序列只有在相应组件能增量处理输入时，才会把上游的片段连续传到下游。普通的整串校验函数必须看到完整输出，遇到它时，之前的 token 流就需要先聚合。把 `invoke` 改写成 `stream` 不会让判断「整个字符串恰好等于一个合法标签」变成逐字符判定。

## 3. 实验一：用本地模型运行工单分类链

这里使用 [[Prompt 工程：结构化提示、示例学习与迭代优化]] 中的三个合成问句和同一模型快照。输入模板改为直接放入工单文本，不是对前一章完整实验的重跑。使用 CPU、FP32、四个计算线程和贪心解码；若已有完整缓存，跳过下载命令。

```bash
uv pip install --torch-backend cpu 'torch==2.9.1' 'transformers==4.57.6' 'tokenizers==0.22.2'
hf download Qwen/Qwen2.5-0.5B-Instruct --revision 7ae557604adf67be50417f59c2c2f167def9a775
```

保存为 `chain.py`。`local` 是针对本例的文本适配函数，只接受系统消息和用户消息，只返回完整结束的文本。它没有实现完整的聊天模型接口，不能用来声明支持工具绑定、多模态或逐 token 流式输出。

```python
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, GenerationConfig
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnableLambda, RunnableParallel, RunnablePassthrough

torch.set_num_threads(4)
name = "Qwen/Qwen2.5-0.5B-Instruct"
opts = dict(revision="7ae557604adf67be50417f59c2c2f167def9a775", local_files_only=True)
tok = AutoTokenizer.from_pretrained(name, **opts)
model = AutoModelForCausalLM.from_pretrained(name, dtype=torch.float32, **opts).eval()
cfg = GenerationConfig(max_new_tokens=12, do_sample=False, num_beams=1,
                       eos_token_id=tok.eos_token_id, pad_token_id=tok.pad_token_id)


@torch.inference_mode()
def local(prompt):
    roles = {"system": "system", "human": "user"}
    messages = [{"role": roles[m.type], "content": m.content} for m in prompt.to_messages()]
    data = tok.apply_chat_template(messages, add_generation_prompt=True,
                                   return_tensors="pt", return_dict=True)
    ids = model.generate(**data, generation_config=cfg)[0, data["input_ids"].shape[1]:].tolist()
    return tok.decode(ids[:-1]) if ids and ids[-1] == tok.eos_token_id else ""


def label(text):
    code = text.strip()
    return code if code in {"申请", "进度", "其他"} else "无效"


prompt = ChatPromptTemplate.from_messages([
    ("system", "给售后工单分类。只能输出一个标签：申请、进度、其他。不要解释。"),
    ("human", "{ticket}")
])
classify = prompt | RunnableLambda(local) | StrOutputParser() | RunnableLambda(label)
chain = RunnableLambda(str.strip) | RunnableParallel(
    text=RunnablePassthrough(), candidate=RunnableLambda(lambda x: {"ticket": x}) | classify
)
for result in chain.batch(["  我要申请退款。", "退款单 R17 还在审核吗？", "先别退款，帮我换个颜色。"],
                          config={"max_concurrency": 1}):
    print(result["text"], result["candidate"])
```

执行 `HF_HUB_OFFLINE=1 python chain.py`，本机输出：

```text
我要申请退款。 申请
退款单 R17 还在审核吗？ 其他
先别退款，帮我换个颜色。 进度
```

这三条的目标依次是申请、进度、其他。三次都返回了合法枚举，只有第一条符合目标。`StrOutputParser` 在这里接到的已经是字符串，作用只是统一文本输出接口，业务上的合法性检查来自 `label`，语义正确性则需要对照任务标注。`max_concurrency=1` 是为了避免多条请求同时驱动同一个本地模型，本实验不测并发加速比。

若将它接入售后页面，可以把 `candidate` 用作预选入口，仍让用户主动选择具体操作。下面的程序从这个选择之后开始，金额来自明确输入，审批结果来自外部回复。即使不安装模型依赖，也能逐步验证工作流。

## 4. StateGraph：把流程写成状态转换

### 4.1 状态、节点和边

`StateGraph` 是构图器。把状态想成一组有名字的字段，每个字段都有自己的更新规则。节点读取当前状态，返回要更新的部分；边决定哪些节点在后续得到执行机会。`START` 和 `END` 是入口与终点标记，不承担查询或写账工作。`compile()` 检查入口、边引用等结构条件，生成可以执行的图。编译不会证明所有业务分支都可达，也不能证明循环必然结束。

本例中只有一笔合成订单 O9，初始可退 10,000 分，单笔申请上限 8,000 分。申请号 R17 用作这次意图的稳定标识。查询额度和检查单笔政策没有相互依赖；汇合之后，审批人看到确切的申请号、订单、金额和订单版本。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 32
    nodeSpacing: 22
    padding: 10
---
flowchart TB
  S[明确申请] --> B[读取额度]
  S --> P[检查政策]
  B --> G{允许申请}
  P --> G
  G -->|否| E[结束]
  G -->|是| R[等待审批]
  R -->|再问一次| R
  R -->|拒绝或无效| E
  R -->|批准| A[复核并提交]
  A --> E
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class S,E data
  class B,P,A work
  class G,R gate
```

图中结束的路径不止一条。`blocked` 是未通过申请条件，`rejected` 是人拒绝了申请，`invalid` 是连续两次回复无效，`stale` 是执行时原条件已经变化，`accepted` 才是本地账本已受理。执行引擎到达终点并不能说明业务成功。

### 4.2 输入、内部状态、输出与运行上下文

| 边界 | 本例中的值 | 所解决的问题 |
|---|---|---|
| 输入 `Request` | `op`、`cents` | 发起方声明本次申请是什么 |
| 内部 `State` | 另含 `available`、`version`、`allowed`、`attempts`、`phase` | 下一步判断还需要哪些已知事实 |
| 图输出 | 本例保留完整状态以便在本机观察 | 对外接口可另设 `output_schema` 或显式映射公开字段 |
| 运行配置 | `configurable.thread_id`、`recursion_limit` | 选择执行历史并限制本次运行 |
| 运行上下文 | 通过 `context_schema` 和 `context=` 注入的依赖 | 给节点提供本次运行的服务或身份上下文 |

`TypedDict` 描述字段形状，运行时的值仍然是普通字典。`total=False` 在后面的 `State` 里只使新增字段可缺省，刚进入图时还没有 `version`。金额是否合法、调用者是否取得授权，都不是写了一个类型注解就自动成立。输入、输出模式限定图接口；也不能假设调试事件、内部检查点会随输出投影一起脱敏。

配置、上下文和状态的生命周期不同。审批时需要对照的金额和版本要随状态保存。数据库连接、访问令牌和当前登录凭据不属于要跨进程恢复的业务值。下次恢复时重新建立依赖、核对当前身份，才能处理审批期间发生的权限变化。

### 4.3 业务状态机与图的执行位置

业务状态机可以写成「当前阶段 + 事件 → 新阶段」。例如 `waiting + yes → approved`，`approved + 版本不匹配 → stale`。它描述合法的业务变化。图的 `next` 则描述将要执行哪些节点，可以是多个，也可以为空。`interrupts` 表明其中有哪些任务在等外部输入。

第一次进 `review` 之前和在 `review` 内暂停之后，业务字段都可能是 `waiting`。真正需要答复的是有待处理中断的那一次。同样，`approved` 说明已经收到了肯定答复，不说明账本已经扣减。仅靠一个 `phase` 字符串恢复程序，容易丢失这些区别。

## 5. 超步、并行与状态合并

### 5.1 同一步运行的节点看见什么

LangGraph 的 Pregel 运行时把执行分成离散的超步（super-step）。每一步先根据就绪条件选出任务，然后运行它们，最后把结果写入相应的状态通道，供下一步读取。本步某个任务先完成，并不意味着同一步的其他任务立刻就能从图状态读到它的新值。

以 8,000 分申请为例，`balance` 读到额度 10,000、版本 1，`policy` 得到 `allowed=True`。前者返回 `{"available": 10000, "version": 1}`，后者只返回 `{"allowed": True}`。它们读同一份起始状态，写不同的键，下一步的 `gate` 才同时看见三项结果。假如政策判断需要读取最新可退额度，它就不再是独立分支，必须调整依赖关系。

这种隔离描述的是图管理的通道更新。两个节点仍然能访问同一个文件、数据库或 Python 可变对象。给共享对象原地追加元素、在并行分支直接写账，都不会因为存在超步就获得事务隔离。

### 5.2 默认覆盖与 reducer

对于默认的单值字段，后一个超步可以覆盖前一个超步的值；在同一个超步，两条分支同时给这个字段写值，即使它们给出的内容相同，也可能触发 `InvalidUpdateError`。默认通道没有规定「谁晚完成谁获胜」。

`Annotated[list[str], operator.add]` 为字段选择加法合并器（reducer）。原来有 `['received']`，节点返回 `['checked']`，合并后变成 `['received', 'checked']`。如果节点返回已经拼过的完整列表，旧的 `received` 会被再加一次。返回空列表也不会清空历史，它只是把零个新元素合并进去。当前版本提供 `Overwrite` 显式替换带 reducer 的值，同一步不能有两个分支分别强制覆盖同一个键。

列表拼接满足结合律，但不满足交换律，也不幂等。若结果要按原始工单顺序展示，分支应返回带原始序号的明细，在汇合处排序；去重还需要稳定的明细标识。消息也并非永远只能追加：`add_messages` 对同 ID 消息可以更新已有项，这与普通列表加法不同。

### 5.3 汇合边为什么要写成列表

`add_edge(["balance", "policy"], "gate")` 表达的是等待两个指定前驱完成。分别写两条到 `gate` 的边，在两个分支恰好同一步完成时看起来一样。一旦政策分支多出一步，短分支可能先触发一次汇合，长分支结束又触发一次。

下面把「长」定义为多经过一个节点，不靠 `sleep` 模拟。保存为 `join.py`：

```python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class Mark(TypedDict, total=False):
    a: int
    b: int
    c: int
    count: int

for barrier in [False, True]:
    builder = StateGraph(Mark)
    builder.add_node('fast', lambda s: {'a': 1})
    builder.add_node('slow', lambda s: {'b': 1})
    builder.add_node('extra', lambda s: {'c': 1})
    builder.add_node('join', lambda s: {'count': s['count'] + 1})
    builder.add_edge(START, 'fast')
    builder.add_edge(START, 'slow')
    builder.add_edge('slow', 'extra')
    if barrier:
        builder.add_edge(['fast', 'extra'], 'join')
    else:
        builder.add_edge('fast', 'join')
        builder.add_edge('extra', 'join')
    builder.add_edge('join', END)
    print(barrier, builder.compile().invoke({'count': 0})['count'])
```

本机 `python join.py` 输出 `False 2` 和 `True 1`。第一种图中 `fast` 和 `slow` 同步出发，下一步 `join` 与 `extra` 同时就绪，随后 `extra` 又激活一次 `join`。第二种图里 `fast` 完成只是满足了两项条件之一。若一条条件路径根本不会执行 `extra`，这个列表屏障就无法凑齐，不能用固定屏障表达一组可选任务的完成条件。

## 6. 条件路由、循环与动态任务

### 6.1 将业务判断和调度判断分开

`gate` 先根据金额和检查结果返回新的 `phase`，`add_conditional_edges` 再读取这个值，把 `waiting` 映射到 `review`，把 `blocked` 映射到 `END`。路由函数返回的是路径键或目标，不是下一份状态。把可能的返回值列在映射里，还能逐一检查是否遗漏了某个结束分支。

如果一个节点既要写入字段又要决定去向，也可返回 `Command(update={"phase": "approved"}, goto="apply")`。`goto` 增加了动态调度目标，不会抹掉从该节点画出的普通边。假设审批节点原先就有一条无条件提交边，再为拒绝分支返回一个到终点的命令，提交仍可能被调度。本例让每个有选择的节点只使用条件边，执行节点还要独立核对审批状态。

### 6.2 循环必须消耗某种有限资源

`review` 收到 `yes` 就提交，收到 `no` 就拒绝。第一次无效回复写入 `attempts=1`，再次进入同名节点，产生新的中断；第二次无效回复写入 `attempts=2` 并终止。这里计数的是**已经处理的回复**，不是节点入口打印了多少次。暂停后重入原节点不应该消耗一次新的业务机会。

`recursion_limit` 是运行时超步保护，超限会产生 `GraphRecursionError`。它既不是 Python 递归栈深度，也不等于本次申请可重试几次。尤其在多次恢复之间，业务计数需要保存在状态中。无人答复时图已暂停，并没有不停消耗步数；审批到期则需要应用另外判断时限。

### 6.3 分支数量在运行时才知道

若一次申请有多件商品，每件都要各自核验，可以让条件路由返回一组 `Send("check_item", {"index": i, "item": item})`。每一个 `Send` 指定目标节点及本次调用的局部输入，因此即使目标名称相同，分支处理的商品也不同。返回的明细需要汇合规则，例如合并列表后按 `index` 排序。空商品列表应显式路由到无效申请，不能把「没有任何失败记录」误认作「所有商品都已检查」。

这里有三种容易混淆的并行：`RunnableParallel` 是同一份输入交给固定组件；普通图边让多个不同节点在同一超步就绪；`Send` 可以给同一节点动态分派多份不同的输入。是否要在失败后分别恢复各项任务，也是选择执行粒度的依据。

## 7. 检查点究竟保存了什么

### 7.1 执行历史的坐标

构图器只定义规则，运行时需要一个 checkpointer 保存图进度。调用配置中的 `thread_id` 选中一条持续积累的执行历史。它不是操作系统里的线程，也不是授权凭据。`checkpoint_ns` 区分根图和子图的检查点命名空间，`checkpoint_id` 标识具体的历史位置。若使用文件型 SQLite 保存器，下次进程还必须打开同一个数据库文件。

`graph.get_state(cfg)` 返回 `StateSnapshot`。`values` 是当前各字段，`next` 是下一批节点名，`tasks` 可以包含任务错误和中断，`interrupts` 给出待处理中断，`metadata` 记录来源和步号。`config` 带有具体检查点坐标，`parent_config` 可用来追溯父位置。`get_state_history(cfg)` 从较新的记录开始遍历。

与检查点不同，Store 让应用按命名空间和键保存跨线程复用的资料，例如用户语言偏好。偏好可以跨申请使用，上一笔申请的批准决定不应沿用。至于业务额度和已受理事实，它们还有独立的权威账本。[[上下文组织：窗口预算、裁剪与压缩、记忆分层]] 中的模型输入窗口只是其中一次调用看见的部分；保存在检查点里的字段不会自动全部送给模型。

### 7.2 同一个线程，四种不同意图

| 意图 | Python Graph API 调用 | 恢复时需要核对的条件 |
|---|---|---|
| 提交新输入 | `graph.invoke(payload, cfg)` | 现有线程会按 reducer 合并，不会自动清空 |
| 答复正在等待的审批 | `graph.invoke(Command(resume=answer), cfg)` | 身份、待办、输入约束与中断是否匹配 |
| 继续未完成的执行 | `graph.invoke(None, cfg)` | 当前有待做的工作，不是在等一份人工答复 |
| 从过去的位置重放 | `graph.invoke(None, snapshot.config)` | 指定历史检查点，后续动作可能再次发生 |

省略 `checkpoint_id` 通常是为了取这条历史的最新位置。传入带历史 ID 的 `snapshot.config` 意味着刻意回到那里。读取历史本身不执行节点，重放则可能再次调用模型、访问工具和触发审批。对外部系统已经产生的效果，回到旧检查点不会自动撤销。

### 7.3 三种持久化时机

Python LangGraph 1.3.6 的 `durability="sync"` 在进入下一步之前等待本步检查点持久化；`"async"` 允许写检查点和后一步计算重叠，是本版本的默认值；`"exit"` 在执行退出时保存，包括正常结束、受处理的运行错误和中断退出，不保证进程突然消失时保留中间进度。

若生成业务操作号的节点刚结束，下一节点马上发出付款请求，异步保存尚未完成时发生进程故障，就可能丢失原先的号。把稳定标识放在已经持久化的边界之前可以缩小这个窗口。但即使用 `sync`，**业务数据库提交**与**节点完成被图记录**之间仍然可能失败。第 11 节将强制停在这个位置。

## 8. 实验二：同一步的一条分支失败后，谁会重跑

检查点记录整步状态，保存器还能记录已完成任务的中间写入（pending writes）。两条并行分支中，一条成功，另一条失败，图不会把这一步当作所有前驱都已完成来调度后续汇合。恢复时如果成功分支的任务结果已经保存，就不需要为这一次恢复重新计算它。

保存为 `fan.py`。第一组让两个分支写同一个普通键，第二组给该键设置合并器，同时让右分支第一次抛出超时。计数器位于图外，只用于观察实际调用次数。

```python
from operator import add
from typing import Annotated, TypedDict
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.errors import InvalidUpdateError
from langgraph.graph import START, END, StateGraph


class Plain(TypedDict):
    parts: list[str]


class Merged(TypedDict):
    parts: Annotated[list[str], add]


def probe(schema, fail):
    counts = {"left": 0, "right": 0}

    def left(s):
        counts["left"] += 1
        return {"parts": ["balance"]}

    def right(s):
        counts["right"] += 1
        if fail and counts["right"] == 1:
            raise TimeoutError("policy")
        return {"parts": ["policy"]}

    b = StateGraph(schema)
    for name, node in [("left", left), ("right", right)]:
        b.add_node(name, node)
        b.add_edge(START, name)
        b.add_edge(name, END)
    graph = b.compile(checkpointer=InMemorySaver())
    cfg = {"configurable": {"thread_id": "one"}}
    try:
        out = graph.invoke({"parts": []}, cfg, durability="sync")
    except TimeoutError:
        out = graph.invoke(None, cfg, durability="sync")
    print(sorted(out["parts"]), counts)


try:
    probe(Plain, False)
except InvalidUpdateError as e:
    print(type(e).__name__)
probe(Merged, True)
```

本机 `python fan.py` 的输出：

```text
InvalidUpdateError
['balance', 'policy'] {'left': 1, 'right': 2}
```

第一组没有任何网络错误，失败原因是两个任务的合法结果无法写入同一个单值字段。第二组在同一个进程中重新调用图，左边进入一次，右边进入两次。输出时显式排序，因此这个结果不能用来推断并行完成顺序。若成功分支还没有结束或写入尚未保存，不能凭这个实验保证它永远不重跑。`InMemorySaver` 也无法在程序重启后找回这里的进度。

还可以给节点配置 `RetryPolicy`，在一次执行中对选定的异常自动重试，`max_attempts` 包含首次尝试。上面的第二组没有使用自动重试，而是让失败传到调用者，再显式继续。业务拒绝、人工中断与技术异常应采用不同路径：拒绝本来就是一次合法的终态，人尚未操作则需要等待输入。

## 9. 人工中断怎样跨过一次函数调用

### 9.1 第一次没有返回值的函数

`reply = interrupt(payload)` 第一次运行到这里时，框架用特殊的控制异常暂停当前任务，把 `payload` 暴露给调用者。这次节点没有走到 `return`。使用 `version="v2"` 时，`invoke` 返回的 `GraphOutput` 有 `.value` 和 `.interrupts`；默认 v1 形式则可从结果的 `__interrupt__` 读取。这里的版本参数描述返回格式，不是模型版本。

外部程序保存必要的待办关联，释放进程。审批人稍后回复，应用用原 `thread_id` 和同一个保存器位置，调用 `graph.invoke(Command(resume="yes"), cfg, ...)`。运行时从**被中断节点的开头**执行，原来的 `interrupt()` 这次取得恢复值，后面的 Python 语句才开始运行。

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
  A[首次进入审批] --> I[触发中断]
  I --> W[保存待办]
  W -->|人回复| B[再次进入审批]
  B --> R[取得回复]
  R --> D[返回状态更新]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class W,R data
  class A,B,D work
  class I gate
```

等待期间没有一个必须活着的 Python 调用栈。若 `interrupt()` 前有一条打印语句，一次正常审批能看到两次打印。若前面是发送短信或扣减额度，就要面对重复副作用。把这些操作拆到有清楚输入和持久化边界的节点，并在执行方识别重复意图，才能分别解决重入和提交不确定性。

### 9.2 一份回复对应哪个问题

同一节点多次调用 `interrupt()` 时，恢复值与节点内的调用顺序相关。若恢复前插入新的条件判断，使原先的第二问变成第一问，就可能让回复与问题错位。并行分支各有中断时，可以传 `Command(resume={中断ID: 回复, ...})` 按 ID 对应。不能依赖两个窗口哪个先收到消息。

中断载荷使用简单可序列化的值，避免用宽泛的异常处理包住中断。生产审批入口还要校验当前操作者、待办版本、有效期和回复本身。特别是字符串 `"no"` 在 Python 中也是真值，`if reply:` 会把明确的拒绝当作同意。本章只接受精确的 `yes` 或 `no`，其余回复进入有界的澄清流程。

## 10. 实验三：一条可关闭进程的退款审批工作流

### 10.1 数据与故障边界

在空实验目录保存下面的 `flow.py`。脚本只维护本地订单 O9，单币种，所有金额按分计。`graph.db` 保存执行检查点，`ledger.db` 保存额度、版本和受理回执。两个文件相互独立。每执行一条命令都会启动新的 Python 进程，因此后续操作没有机会借用上一次的内存对象。

这是一份独立的空账本，`R17` 在此用作新申请的业务操作号，不是对第 3 节那条查询工单再次发起退款。`refund/R17` 是从操作号派生的执行历史标识。每个操作只允许一次 `start`。脚本把本机操作者视作同一可信测试人员，串行执行命令；没有实现登录、多租户隔离、并发审批仲裁或外部支付。命令行里给出一个操作号并不构成真实授权。

### 10.2 完整程序

```python
import os
import re
import sqlite3
import sys
from contextlib import closing
from typing import TypedDict
from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.graph import START, END, StateGraph
from langgraph.types import Command, interrupt

LIMIT = 8000


class Request(TypedDict):
    op: str
    cents: int


class State(Request, total=False):
    available: int
    version: int
    allowed: bool
    attempts: int
    phase: str


def ledger():
    return closing(sqlite3.connect("ledger.db"))


def setup():
    with ledger() as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, available INTEGER, v INTEGER)")
        db.execute("INSERT OR IGNORE INTO orders VALUES('O9', 10000, 1)")
        db.execute("CREATE TABLE IF NOT EXISTS receipts(op TEXT PRIMARY KEY, cents INTEGER, v INTEGER)")


def balance(s):
    with ledger() as db:
        funds, version = db.execute("SELECT available, v FROM orders WHERE id='O9'").fetchone()
    return {"available": funds, "version": version}


def policy(s):
    return {"allowed": 0 < s["cents"] <= LIMIT}


def gate(s):
    ok = s["allowed"] and s["cents"] <= s["available"]
    return {"phase": "waiting" if ok else "blocked", "attempts": 0}


def review(s):
    print("enter review", s["op"], flush=True)
    reply = interrupt({"order": "O9", "op": s["op"], "cents": s["cents"], "v": s["version"]})
    n = s["attempts"] + 1
    if reply == "yes":
        phase = "approved"
    elif reply == "no":
        phase = "rejected"
    else:
        phase = "waiting" if n < 2 else "invalid"
    return {"attempts": n, "phase": phase}


def apply_refund(s):
    op, amount, version = s["op"], s["cents"], s["version"]
    if s["phase"] != "approved":
        raise ValueError("not approved")
    with ledger() as db, db:
        db.execute("BEGIN IMMEDIATE")
        old = db.execute("SELECT cents, v FROM receipts WHERE op=?", (op,)).fetchone()
        if old is not None:
            if old != (amount, version):
                raise ValueError("operation conflict")
            print("reuse", op)
            return {"phase": "accepted"}
        if not 0 < amount <= LIMIT:
            return {"phase": "blocked"}
        changed = db.execute("UPDATE orders SET available=available-?, v=v+1 "
                             "WHERE id='O9' AND v=? AND available>=?", (amount, version, amount))
        if changed.rowcount != 1:
            return {"phase": "stale"}
        db.execute("INSERT INTO receipts VALUES(?, ?, ?)", (op, amount, version))
    print("insert", op, flush=True)
    if os.getenv("FAIL_AFTER_COMMIT") == "1":
        os._exit(73)
    return {"phase": "accepted"}


def build(saver):
    b = StateGraph(State, input_schema=Request)
    for name, fn in [("balance", balance), ("policy", policy), ("gate", gate),
                     ("review", review), ("apply", apply_refund)]:
        b.add_node(name, fn)
    b.add_edge(START, "balance")
    b.add_edge(START, "policy")
    b.add_edge(["balance", "policy"], "gate")
    b.add_conditional_edges("gate", lambda s: s["phase"], {"waiting": "review", "blocked": END})
    b.add_conditional_edges("review", lambda s: s["phase"],
                            {"waiting": "review", "approved": "apply", "rejected": END, "invalid": END})
    b.add_edge("apply", END)
    return b.compile(checkpointer=saver)


def main(action, op, *args):
    if not re.fullmatch(r"R[0-9]{1,8}", op):
        raise SystemExit("bad operation id")
    setup()
    cfg = {"configurable": {"thread_id": "refund/" + op}, "recursion_limit": 12}
    with SqliteSaver.from_conn_string("graph.db") as saver:
        graph = build(saver)
        before = graph.get_state(cfg)
        if action == "start" and len(args) == 1 and not before.values:
            if not re.fullmatch(r"[1-9][0-9]{0,7}", args[0]):
                raise SystemExit("bad amount")
            data = {"op": op, "cents": int(args[0])}
        elif action == "answer" and len(args) == 1 and len(before.interrupts) == 1:
            data = Command(resume=args[0])
        elif action == "recover" and not args and before.next == ("apply",) and not before.interrupts:
            data = None
        elif action == "status" and not args and before.values:
            pass
        else:
            raise SystemExit("invalid transition")
        if action != "status":
            result = graph.invoke(data, cfg, durability="sync", version="v2")
            for stop in result.interrupts:
                print("ask", stop.value)
        snap = graph.get_state(cfg)
        print(snap.values["phase"], list(snap.next), len(snap.interrupts))
        with ledger() as db:
            print("ledger", *db.execute("SELECT available, v, (SELECT count(*) FROM receipts) "
                                        "FROM orders WHERE id='O9'").fetchone())


if __name__ == "__main__":
    main(*sys.argv[1:])
```

### 10.3 三个容易看错的位置

首先，`review` 从 `interrupt` 收到外部回复之后才更新 `attempts`，并不在进入节点时计数。其次，`apply_refund` 在受理新申请前查看是否已经存在相同回执。原因是成功的第一次提交本身就改变了版本和额度。如果先检查旧版本，连合法的重复投递也会被误判为申请失效。

最后，`with ledger() as db, db:` 使用两层上下文：外层 `closing` 负责关连接，内层 SQLite 连接上下文在正常退出时提交打开的事务，出错时回滚。订单的条件更新和回执插入属于同一个本地事务。`os._exit(73)` 刻意位于这个上下文之后、返回节点更新之前。它立即结束当前测试进程，不依赖正常清理；打印 `insert` 用了 `flush=True`，以免缓冲遮住观察点。

脚本只实现一种故障的 `recover`：审批已记录、下一节点是 `apply`，没有未答复的中断。它不是任意图的通用恢复器。在另一个节点发生异常时，需要根据该节点的任务、输入和副作用另行判定。`status` 读取已有图状态，不提交新输入。

## 11. 逐进程验证：批准一次，提交节点进入两次

### 11.1 先让两笔申请停在同一个版本

依次执行以下命令，保持工作目录不变。第二个参数是操作号，最后一个数字是申请金额（分）。需要重做实验时，换一个空目录并沿用同一虚拟环境，以免混入旧回执或历史线程。

```bash
python flow.py start R17 8000
python flow.py start R18 1000
python flow.py start R19 8001
python flow.py start R20 500
python flow.py answer R20 no
python flow.py start R21 200
python flow.py answer R21 unclear
python flow.py answer R21 unclear
```

第一次启动 R17 得到：

```text
enter review R17
ask {'order': 'O9', 'op': 'R17', 'cents': 8000, 'v': 1}
waiting ['review'] 1
ledger 10000 1 0
```

倒数第二行依次是业务阶段、下一步节点、待处理中断数；最后一行是当前可退额度、订单版本、账本回执总数。R18 也在版本 1 暂停。R19 超过单笔上限，停在 `blocked`，没有待办。R20 明确回复 `no`，进入 `rejected`。R21 首次无效回复后仍为 `waiting`，第二次变为 `invalid`。到这里账本始终是 `10000 1 0`。

R21 第一次处理 `unclear` 时，在同一个进程输出了两行 `enter review R21`。第一行来自恢复旧中断的节点重入，第二行来自条件边把执行送回 `review`，开始等下一份回复。前者是运行时重放，后者是业务循环，两者都能让同名函数再次出现。

### 11.2 在提交之后终止进程

下一条命令专门用于这个隔离的本地实验。使用 `||` 检查预期退出码，使故障之后仍可运行状态查询。

```bash
FAIL_AFTER_COMMIT=1 python flow.py answer R17 yes || test "$?" -eq 73
python flow.py status R17
python flow.py recover R17
python flow.py answer R18 yes
```

四个进程的本机输出按顺序列出，空行用于区分命令：

```text
enter review R17
insert R17

approved ['apply'] 0
ledger 2000 2 1

reuse R17
accepted [] 0
ledger 2000 2 1

enter review R18
stale [] 0
ledger 2000 2 1
```

第一次提交进程以 73 退出时，业务文件里已有一张回执，但图没有拿到 `apply` 的返回值。`status` 如实呈现两套视图：图还要调度 `apply`，账本却只剩 2,000 分。恢复时 `graph.invoke(None, cfg)` 再次进入提交节点，命中 R17 的相同金额与原版本，返回既有受理结果，没有第二次扣减。图和账本重新一致。

R18 是另一笔独立的申请。虽然现有 2,000 分仍足以覆盖这笔 1,000 分申请，它所确认的版本 1 已经过期，因此条件更新影响零行，返回 `stale`。这条用例特意让额度足够，排除了「仅仅因为余额不足」的解释。若已过期的确认要重新办理，必须重新展示并确认当前条件，不能把原回执挪给另一笔申请。

### 11.3 从保存的历史重建执行过程

在相同目录保存为 `history.py`，运行 `python history.py`。它只读取 R17 的历史，不再次提交申请。

```python
from flow import SqliteSaver, build

with SqliteSaver.from_conn_string("graph.db") as saver:
    graph = build(saver)
    cfg = {"configurable": {"thread_id": "refund/R17"}}
    for s in graph.get_state_history(cfg):
        print(s.metadata["step"], s.values.get("phase", "-"), s.next, len(s.interrupts))
```

```text
4 accepted () 0
3 approved ('apply',) 0
2 waiting ('review',) 1
1 - ('gate',) 0
0 - ('balance', 'policy') 0
-1 - ('__start__',) 0
```

从下往上读，`-1` 和 `0` 对应运行时输入和入口处理。`balance` 与 `policy` 一起出现在下一步列表里；完成两项检查后，下一步只剩 `gate`。步号 2 的中断与步号 3 的批准之间可以相隔很久。虽然 `apply` 进入了两次，历史里只有一份最终完成的状态。检查点不是每次函数调用的逐行日志，审计调用次数要另看事件或业务记录。

### 11.4 还有哪些失败需要区分

| 操作 | 本机观察 | 产生结果的机制 |
|---|---|---|
| 正在等 R17 回复时执行 `recover R17` | `invalid transition` | 命令行入口不把等待审批当成故障恢复 |
| 对等待中的 R17 再次 `start` | `invalid transition` | 应用拒绝在已有历史上重复发起 |
| R17 完成后再次 `answer` 或 `recover` | `invalid transition` | 已无待办和未完成提交 |
| 以 R17 原操作号但不同金额直接测试提交函数 | `operation conflict` | 回执参数不匹配，原记录和余额不变 |
| 另起 R22 申请 1,800 分并同意 | `accepted`，账本 `200 3 2` | 新申请使用版本 2，正常走完一次提交 |

这些保护来自应用代码和账本约束，不是 `thread_id` 自动提供的。只靠 `get_state()` 后再 `invoke()` 也无法阻止两个工作进程同时看见同一份待办。对外提供审批接口，还需原子领取或版本条件更新、操作者授权、绑定中断与申请内容、过期检查，以及针对重复回复的处理。

## 12. 从本地恢复推到真实服务

### 12.1 四类标识不能互相替代

本例刻意让一个操作号对应一个线程。真实应用的一次客服会话可能包含多笔退款；同一笔操作也可能跨进程或跨入口继续。`thread_id` 选择哪条图历史，`checkpoint_id` 选择哪次快照，中断 ID 选择正在回答的待办，业务操作号则让执行端识别是否已办理过这次意图。把节点尝试次数或每次调用随机生成的值当成去重键，会让同一笔重试看起来像一笔新业务。

本地账本把扣减和记录回执放在同一数据库事务里，效果只限该订单、该数据库和既定操作号作用域。若换成外部支付机构，SQLite 事务无法把对方一起提交。请求可能已被对方受理而本地尚无回执，此时要依赖执行方接受的稳定幂等键、原号查询或对账，必要时保留结果未知。相关失败时序见 [[大语言模型的能力边界与可靠性保障]]。

### 12.2 流式观察与恢复凭据

`graph.stream(data, cfg, stream_mode=["updates", "values"], version="v2")` 可以同时观察节点更新和状态值。在这套 v2 流式格式中，事件包含 `type`、`ns` 和 `data`。`updates` 能定位哪个节点交回了哪些字段，`values` 呈现合并后的状态；中断时可以从相应的 `values` 事件查看 `interrupts`。本机观察到 `policy` 和 `balance` 分别给出更新，合并后的状态同时包含 `allowed`、`available` 和 `version`，随后才出现 `gate` 的阶段更新。

流式事件是当时的观察，不是外部事务回执。客户端断开后不能凭最后一个收到的片段重提整笔申请。重新拉取线程快照、待处理中断及业务回执，才能决定继续显示、等待输入还是允许恢复。详细状态仅在受控环境中展示，用户界面不需要暴露全部内部字段。

### 12.3 上线时还要照顾昨天暂停的图

`SqliteSaver` 适用于本地、轻量、同步实验，异步代码有单独的 `AsyncSqliteSaver`。换成共享持久化后端可以让不同进程访问相同历史，并不会自动处理同一待办的竞争。存储保留期也要与最长审批时间、审计和业务去重期限协调。清理图历史不能同时消灭仍然需要对账的业务凭据。

假设昨天许多线程停在 `review`，今天把这个节点改名为 `approval`。新请求也许全部通过测试，但旧快照的 `next` 仍然引用 `review`。改变节点内中断顺序、给旧状态增加无默认值的必读字段，或改变金额单位，同样可能破坏恢复。验证新版本时需要保留旧版的暂停样本，使用隔离账本恢复，并检查同意、拒绝和提交后崩溃三条路径。历史重放会再次执行后续步骤，不能把真实写权限带进调试实验。

## 13. 小结与练习

链组织一次计算中的值传递，图把需要独立调度和保存进度的步骤显式化。超步说明状态何时可见，合并器说明并发更新怎样相遇，检查点记录可以从哪里继续。至于上一次执行究竟有没有产生外部效果，仍由执行系统的业务记录回答。

1. 在 `join.py` 中删去 `extra` 这一步，让两个分支等长。比较两种接线的执行次数，再解释为什么等长用例不足以验证汇合正确性。
2. 将 `fan.py` 的左分支改为返回已经拼接过的完整历史，并在初始 `parts` 中放入一条记录。先手算该记录最终出现几次，再观察返回增量和返回整个状态的差异。
3. 在新的实验目录里，用 `start R17 8000`、`answer R17 unclear`、`answer R17 yes` 跑完整条路径。对照入口打印、保存的 `attempts` 和回执数，分别解释这三个计数。
4. 将故障点移到事务开始以前，再重复原来的故障恢复步骤。比较 `status` 中的图位置、账本版本和最终回执，说明为什么只看图位置无法区分两次故障。
