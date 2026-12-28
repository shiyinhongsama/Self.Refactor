---
uid: 2026-12-28-0005
title: RAG 与向量检索：从文档切分到检索评估
type: concept
domain: AI-Agent
stack: rag
topic: 检索增强生成/向量检索与评估
status: seed
created: 2026-12-28
updated: 2026-12-28
source:
  - "用户指派：编写 RAG 与向量检索学习专题；用本库 c5c9eff 的 36 篇学习笔记在本机做检索对照，语料、标注与程序见第 12 至 14 节"
  - "https://arxiv.org/abs/2005.11401"
  - "https://arxiv.org/abs/2004.04906"
  - "https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-solution-design-and-evaluation-guide"
  - "https://learn.microsoft.com/en-us/azure/databricks/agents/tutorials/ai-cookbook/quality-rag-chain"
  - "https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/RAG_Security_Cheat_Sheet.md"
  - "https://huggingface.co/BAAI/bge-small-zh-v1.5"
  - "https://github.com/facebookresearch/faiss/wiki/MetricType-and-distances"
  - "https://github.com/facebookresearch/faiss/wiki/Faiss-indexes"
  - "https://github.com/pgvector/pgvector/tree/v0.8.0"
  - "https://milvus.io/docs/filtered-search.md"
  - "https://qdrant.tech/documentation/search/hybrid-queries/"
  - "https://lucene.apache.org/core/9_12_1/core/org/apache/lucene/search/similarities/BM25Similarity.html"
  - "https://qdrant.tech/documentation/search-tuning/hybrid-search/"
  - "https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html"
  - "https://qdrant.tech/documentation/search-evaluation/retrieval-relevance/"
  - "https://huggingface.co/Xenova/bge-small-zh-v1.5/tree/75c43b069aac4d136ba6bc1122f995fedcfd2781"
  - "https://huggingface.co/cross-encoder/mmarco-mMiniLMv2-L12-H384-v1/tree/1427fd652930e4ba29e8149678df786c240d8825"
  - "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct/tree/7ae557604adf67be50417f59c2c2f167def9a775"
related:
  - "[[RAG 与向量检索：从文档切分到检索评估（面试题）]]"
  - "[[上下文组织：窗口预算、裁剪与压缩、记忆分层]]"
  - "[[大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费]]"
  - "[[工具调用与 MCP：工具设计、参数校验、失败处理与协议]]"
  - "[[缓存问题与一致性：穿透、击穿、雪崩、双写与分布式锁]]"
tags:
  - domain/AI-Agent
  - stack/rag
  - type/concept
  - status/seed
---

# RAG 与向量检索：从文档切分到检索评估

「为什么 Redis 删除缓存后，仍然可能读到旧数据？」有一条看似很贴切的检索结果，讲的是过期键什么时候才会被物理删除。另一条的标题只写「先更新数据库后删缓存」，正文却记录了一次并发实验：读线程先拿到旧值 A，写线程提交 B 并删缓存，读线程最后才把 A 填回去。即使删除完全成功，下一次请求也可能读到 A。

区别在于，前一段解释的是**旧键何时消失**，后一段解释的是**旧值如何重新出现**。只看结果里有没有 Redis、缓存、删除三个词，看不出系统能否回答这个问题。以下用这条时序贯穿整个过程，最后在真实笔记上检查它究竟排到了第几位。

## 1. 一次回答经过哪些环节

检索增强生成（Retrieval-Augmented Generation，RAG）把模型参数里已经学到的知识和推理时取回的外部信息结合起来。Lewis 等人在 2020 年的论文中让生成器对检索段落进行条件生成，区分了整条序列共享段落选择和不同 token 可以使用不同段落的两种概率模型。工程里常见的「检索若干段，拼成一次请求，再生成」沿用了外部记忆的思想，并没有复现论文的联合训练和概率边缘化。

只返回段落和链接的搜索服务到检索为止。把这些段落交给模型、要求它依据材料回答，才有生成环节。外部资料可以来自倒排索引、向量库、关系表或几种来源的组合。替换索引能更新可用的材料，不会改写模型参数，也不能保证模型采用了新材料。

```mermaid
flowchart TB
  S[授权来源与版本] --> P[解析、切分、记录坐标]
  P --> L[词项倒排索引]
  P --> V[向量索引]
  Q[问题与当前身份] --> F[确定可见范围与查询]
  F --> L
  F --> V
  L --> H[合并候选与重排]
  V --> H
  H --> C{证据是否足够}
  C -->|足够| G[按预算组装、生成与核引]
  C -->|缺条件或缺材料| A[澄清或说明不足]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class S,P,L,V data
  class Q,H,G work
  class F,C,A gate
```

蓝色部分可以在问题到来之前完成；绿色部分随问题变化；黄色部分是不能由相似度代替的判断。实务中可以把一次请求沿途留下的集合记为：可见块、各路候选、融合候选、最终证据、回答中实际引用的证据。每次集合缩小时都可能丢掉关键段落。记录这些集合的标识而非只留最终回答，才能定位第一次丢失发生在哪里。

## 2. 从原始文件到可引用的证据

### 2.1 解析时保存原文和位置

一页技术手册可能既有段落，又有跨页表格和代码。直接抽取字符会让双栏左右交织，表格里的 `30` 脱离「超时（秒）」变得毫无意义。解析的第一步是确定阅读顺序和内容类型，再把标题层级、表头、页码或行范围留在块记录里。扫描件另有 OCR 错字问题，尤其要抽查数字、负号、单位和标识符。若原文中的否定词已丢失，检索命中也只是找回错误文本。

以本库缓存笔记为例，一条记录可拆成以下字段。这是数据设计示例，不是数据库导出：

```yaml
doc_id: 2026-12-24-0003
revision: c5c9eff
section: 双写一致性的时序分析 / 先更新数据库后删缓存
source_lines: [248, 260]
chunk_id: "2026-12-24-0003:c5c9eff:248-260:v1"
access_scope: study
parser_version: md-v1
```

`doc_id` 表示哪篇笔记；修订版本和行号共同决定回到哪里；`chunk_id` 区分同一版的不同片段。另存原文、供检索的文本和向量。检索文本可以加上标题路径，向量不能反推出足以逐字引用的原文。引用时按标识回取对应修订，不用模型根据标题猜一个 URL。若做了空白合并、翻译或摘要，偏移量也要能映射回原文。

### 2.2 更新和删除是索引的一部分

假设第二版把三个块合并成两个。只 upsert 两个新块，可能让旧版第三块永久留在结果中。一个可重放的更新过程是先写新版本的完整清单及两套索引，核对块数、维度和抽样查询，再切换当前版本指针。请求开始时固定这一代索引，避免词项分支读到旧版、向量分支读到新版。旧清单与新清单的差集给出了要下线的块。

撤权与普通重建不同：即使索引清理还没跑完，当前权限检查也必须先阻断访问。权限继承到块，检索时由服务端根据身份计算范围；扩展父段、读取原文、命中缓存和打开引用时都要重新满足该范围。缓存键若只有问题文本，同一句话就可能把甲的私有答案返回给乙。权限版本、租户、语料版本和查询策略都可能影响复用条件。删除还要覆盖派生摘要、向量、索引副本和缓存，按保留政策验证结果。

## 3. 切分决定什么能被一起找回

### 3.1 一个句号可以改变答案

把上面的并发过程切成「读线程读到 A」「写线程提交 B 并删缓存」「读线程写回 A」三个独立块。单看第一块没有异常；单看第三块不知道 A 已经过期。三块都相关，但答案依赖它们的先后关系。相反，把整篇缓存笔记压成一个向量，锁、穿透、击穿等主题又会稀释这个具体问题。

固定窗口提供容易复现的起点。长度为 `L`，相邻重叠 `O`，要求 `0 ≤ O < L`。长度 `N > 0` 的文本，第一块从零开始，覆盖末尾就停，块数为 `1 + ceil(max(0, N − L) / (L − O))`。例如 1,000 个 token，窗口 300，重叠 60，起点是 0、240、480、720，总共编码 1,180 个原文 token。重叠降低跨边界短语被截断的风险，也花掉重复编码、重复召回和上下文空间；它不能恢复相距几页的前提。

结构切分先识别章节、段落、表格与函数，再在超长单元内部按句子或窗口拆分。表格分段时重复表头和单位；代码段保留函数签名和必要上下文；短小的「例外」段落连同适用规则保存。语义切分则用相邻片段表征变化定位主题转折，阈值要在本语料上验证，模型发生变化时分界也可能变化。

### 3.2 召回单位不必等于阅读单位

父子检索给细粒度子块建索引，命中后再按父标识取回完整小节或相邻块。例如先命中「读线程把 A 写回」，再带回同节前两步。扩展前检查父段的权限和版本，扩展后按来源区间合并重叠部分。若父段太长，优先保留包含条件与结论的最小连续区间，而不是无条件取整章。

切分实验至少有三个长度限制：嵌入器能读多少，重排器在扣掉问题和特殊 token 后还能读多少，生成器还剩多少证据空间。三者的 tokenizer 可能不同。按字符切 360 只是工程参数，不等于 360 token；若编码器静默截掉第三步，存储层看似完整，排序时却从未见过结论。实验程序会检查前两项，并用第三种分词器单独记账。

## 4. 向量如何表达相似性

### 4.1 从双编码器到矩阵乘法

DPR 一类双编码器把问题与段落分别映射到同维向量。训练时以问答相关段落作为正例，配合其他段落作为负例，让问题对正例的打分相对更高。「删除后读旧值」与「并发读将旧版本回填」即使字面重叠少，也有机会接近；「过期键删除」则是很有价值的困难负例。模型学到的是训练目标下的相关性，并不验证那次请求的事实。

段落可以提前编码成 `N × d` 矩阵 `D`。请求到来只编码问题 `q`，以 `D @ q` 得到 N 个内积分数。文档和查询编码器可以共享权重，也可以分别训练；必须是成对兼容的空间。维数恰好相等只保证程序能乘，不能证明乘出来有语义。

以 BGE small 中文 v1.5 为例，模型卡给出短查长时的中文查询指令，段落不加指令；示例取最后一层首 token 的表示再做 L2 归一化。其他模型可能使用平均池化或不同前缀。除了模型名，还要版本化权重、分词器、前缀、池化、截断策略和归一化。换文档编码方式时，新旧索引分开构建和评测，切换时将匹配的查询编码器一起切换。

### 4.2 内积、余弦与欧氏距离

内积是 `Σ qᵢdᵢ`；余弦相似度是 `q·d / (‖q‖ ‖d‖)`；平方欧氏距离是 `‖q‖² + ‖d‖² − 2q·d`。前两项打分越大越近，距离越小越近。零向量没有余弦方向，应该单独处理，而不是让除零后的 NaN 进入排序。

取 `q=(1,0)`、`a=(1,0)`、`b=(2,2)`。内积分别是 1 和 2，b 在前；余弦是 1 和约 0.707，a 在前。双方单位化后平方距离化为 `2 − 2q·d`，三种排序才有这一直接的等价关系。Faiss 的 L2 返回平方距离；pgvector 的 `<=>` 返回余弦距离。把「相似度至少 0.8」改写成后者的条件是「距离至多 0.2」，并非大于 0.8。

分数也不是置信概率。一个各段都不相关的集合仍有第一名。模型、语种或语料改变时，比较正负样本的分布，单独统计无答案问题被错误接受的比例，才能讨论阈值。

## 5. Flat、IVF、HNSW 与 PQ 分别省了什么

全量精确搜索（Flat）逐一计算可见向量与问题的距离。稠密打分的工作量约为 `N × d`；一百万个 512 维 float32 向量只算原始值就占 `1,000,000 × 512 × 4 = 2,048,000,000` 字节，约 1.91 GiB，不含 ID、原文、副本和索引结构。小语料上它给出了同一度量下可核对的最近邻。**精确**指不漏掉数学上的邻居，不代表这些邻居就是答案。

```mermaid
flowchart TB
  V[同一批向量] --> F[Flat 逐个比较]
  V --> I[IVF 分桶]
  V --> H[HNSW 建多层邻接图]
  I --> B[只探测部分桶]
  H --> G[从稀疏上层走到底层扩展]
  B --> D[候选距离计算]
  G --> D
  P[PQ 用短码近似向量] -.可组合.-> D
  F --> T[精确邻居基线]
  D --> R[近似邻居]
  T --> E{比较交集与耗时}
  R --> E
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class V,I,H,P data
  class F,B,G,D,T,R work
  class E gate
```

**IVF** 把空间划为 `nlist` 个单元。训练粗量化器得到中心，写入时把向量放入对应倒排列表，查询时只探测 `nprobe` 个列表。若 100 个等长桶查 5 个，约比较 5% 的向量；实际桶不均匀，开销会偏离这个数。最危险的是边界：最近邻可能落在没选中的相邻桶。IVFFlat 在已探测桶里仍按原向量计算，扩大探测范围主要修复漏桶。

**HNSW** 构造分层近邻图。查询从上层入口沿更近的邻居前进，逐层下降，在底层维护候选集合扩展。`M` 控制连接规模，`efConstruction` 控制建图时探索宽度，`efSearch` 控制查询时探索宽度。增加连接要多占内存；建得更细需要写入时间；查询时探索更多通常以延迟换召回。返回 5 条不等于只探索 5 个点。即使节点上存的是原始浮点数，没走到的节点仍会漏掉。

**PQ**（乘积量化）解决的是每条向量如何存、如何近似算距离。把 512 维拆成 64 段，每段 8 维，各训练一套 256 个中心的码本。每段用 8 位记中心编号，每条向量只需 64 字节码，相对 2,048 字节原始值缩小 32 倍，未计码本、ID 和可能保留的原向量。以平方 L2 为例，先建查询子向量到各子中心的距离表，再按编码查表相加。即使把所有短码扫一遍，也可能因量化误差改变顺序。

IVF 或图决定**去哪里找**，PQ 决定**拿什么算**。IVFPQ 同时存在漏桶和近似距离误差。用原始向量复算候选可以纠正部分顺序，不能恢复从未进入候选的向量；这与下一阶段让交叉编码器判断语义相关性又是两件事。

## 6. 向量库里的过滤与执行计划

「在自己能看的资料里找三条」与「全库取三条后删掉不能看的」结果不同。全库前三都属别的租户时，后者得到空集，前者却可能有充足证据。访问控制是结果必须满足的约束；数据库如何遍历索引则是另一层执行问题。

### 6.1 PostgreSQL 与 pgvector

以 pgvector 0.8.0 为例，下面是已有 `chunks(tenant_id, revision, chunk_id, embedding vector(512))` 表时的 SQL 示意。查询参数由服务端绑定，租户来自已验证身份；示例只展示租户与版本过滤，不包括完整的用户级授权。

```sql
CREATE INDEX chunks_scope ON chunks (tenant_id, revision);
CREATE INDEX chunks_cos ON chunks USING hnsw (embedding vector_cosine_ops);

BEGIN;
SET LOCAL hnsw.iterative_scan = strict_order;
SET LOCAL hnsw.ef_search = 100;
SELECT chunk_id, 1 - (embedding <=> $1::vector) AS similarity
FROM chunks
WHERE tenant_id = $2 AND revision = $3
ORDER BY embedding <=> $1::vector
LIMIT 3;
COMMIT;
```

返回列可以转换成相似度，排序保留距离算子升序和 `LIMIT`，给优化器使用对应向量索引的机会。实际要看执行计划。若过滤后只有几十行，普通索引缩小范围后精确计算也可能更省。近似索引扫描后才过滤时，初始池中满足条件的行可能不够；0.8.0 起可开启迭代扫描，继续寻找直到凑够结果或达到扫描上限。`strict_order` 约束返回顺序，不会把近似搜索变成全量精确搜索。

### 6.2 Milvus 与 Qdrant

Milvus 的标准过滤先用标量条件缩小检索范围，再做向量搜索。迭代过滤则持续取得向量候选并逐个检查标量条件，复杂表达式可能少算很多次；若通过率低，逐个检查反而会拖长耗时。这里的迭代与 pgvector 的参数名相似，却不能照搬执行细节。

Qdrant 的 Query API 可以把稠密与稀疏搜索放进不同的 `prefetch`，再由主查询融合。要检查每条分支的过滤条件、候选上限和最终 `limit`；只在一条分支过滤，另一条分支仍可能拿到不应进入后续处理的内容。比较产品时，用同一份可见集、过滤选择率、更新负载和延迟要求做测试，不能拿无过滤的吞吐量解释强过滤下的表现。下文实验只在内存中做精确打分，没有对这三种服务做性能排名。

## 7. BM25 与混合检索

### 7.1 为什么需要词项检索

`hnsw.ef_search`、`-32602` 和 `ThreadLocal` 的拼写本身就有信息。倒排索引从词项找到包含它的块，再根据匹配情况打分。即使有稠密向量，精确标识符也值得作为独立的检索信号。中文若只按空格切分，整句可能变成一个极难再次出现的词；按相邻两个汉字建项能覆盖「回填」「旧值」，却也会产生跨词边界的噪声。对带点、连字符和下划线的名称，可同时保留原始标识符字段和分析后的正文。

实验采用以下 BM25 变体，每个不同查询词 `t` 的贡献相加，未命中为零：

```text
idf(t) = ln(1 + (N - df(t) + 0.5) / (df(t) + 0.5))
score(t,d) = idf(t) × f × (k1 + 1) / (f + k1 × (1 - b + b × dl / avgdl))
```

`N` 是块数，`df` 是包含词项的块数，`f` 是当前块中的出现次数，`dl` 和 `avgdl` 是按同一个分析器算出的块长与平均块长。词越稀有，IDF 越高；`k1` 控制词频饱和，`b` 控制长度归一化。取 Lucene 9.12.1 的默认参数 `k1=1.2, b=0.75`，平均长度的块里出现 1 次、2 次、10 次，倍数约为 1、1.375、1.964，重复十次并不值十分。这里保留常数因子，分词、长度编码等也与 Lucene 不同，不要求浮点分数逐项相等。

切分不是独立于检索器的预处理。原来一个词只出现于一篇文档，现在它可能落进十个重叠块，`N`、`df` 和平均长度都改变了。换切分策略后沿用旧分数阈值会混入另一项变化。

### 7.2 用排名合并互补结果

BM25 的 12 分和余弦的 0.8 没有共同单位。倒数排名融合（Reciprocal Rank Fusion，RRF）只读名次。这里每路从 1 开始计，未入榜贡献 0，`score(d) = Σ 1 / (c + rankᵢ(d))`，取 `c=60`。同一块在一路只能占一次名次。

例如词项榜为 A、B、C，向量榜为 C、B、D。A 只得 `1/61`；B 得 `2/62 ≈ 0.032258`；C 得 `1/63 + 1/61 ≈ 0.032266`，略高于 B。C 并非因为原始相似度高很多才胜出，融合器甚至没有看原始分。常数越大，前几名之间的差距越小，跨榜重复出现的影响相对越强。

Qdrant 文档的无权重默认示例从 **0** 开始计名次，常数默认 **2**。它与本文使用的参数并不相同；仅把 `60` 原样抄过去也会有一位偏差。若分数差距本身很有用，可以在独立验证集上比较按路归一化后的加权融合。RRF 不需要分数校准，代价是丢掉了领先幅度；两路重复犯错时也会放大错误。

## 8. 查询改写、候选深度与重排

用户追问「那延迟再删一次呢？」时，单独检索这句话缺少对象。结合上轮明确的条件，可以写成「Cache-Aside 中更新数据库后删除 Redis 缓存，旧读晚回填时，再删一次能否保证一致性？」保留原问作为一路，改写作为另一路，检查是否凭空加入了用户没说过的写入顺序。如果顺序尚不明确，就分别查两种时序或请求澄清。版本号、错误码、否定词和时间限定尤其不能在改写时丢失。

复合问题「为什么会回表，怎样避免？」可以拆成「二级索引叶子存什么」与「哪些列能形成覆盖索引」。融合时按块去重，组装时再检查每个子问题是否有证据。五条几乎相同的改写若各投一票，会让一个意图得到五倍权重；可先在分支内合并并限制候选量。改写产生的假设只用于搜索，不是可引用的事实。

双编码器在问题出现前已经把文档压成单个向量。交叉编码器（Cross-Encoder）把问题和一个候选作为一对输入，让两段文字在同一次前向计算中交互，直接给出相关性分数。它有机会识别「先删」与「后删」的顺序差异，却不能为所有未来问题预存一个通用分数。因此常把它用在较小的候选集上。Sentence Transformers 的入门示例以 0 到 1 的分数讲解；具体模型可以直接输出无界 logits，例如下文用的 mMARCO 分类头。单调 sigmoid 不改变单个分数的排序，也不自动把它变成校准过的正确率。

把各路取回量记为 `L`，重排输入量为 `M`，最终交给模型的块数为 `K`。先测融合前的并集，再测融合前 M 名，最后测前 K 名。假设关键块排在融合第 11 而 `M=10`，更换十次重排器也看不见它。反过来，若第 2 名经重排变成第 9 名，扩大上游搜索量未必能解决问题。

## 9. 把证据变成可以检查的回答

先按 [[上下文组织：窗口预算、裁剪与压缩、记忆分层]] 的方法给系统要求、工具、历史、当前问题和输出留空间，剩余部分才属于证据。去掉重叠区间、保留必要前提，再把每段绑定到本次请求专用的短编号。预算不足时，比较下一个块能补齐哪个缺口，而不只比较它是不是又一次提到了 Redis。

下面是一份**手工构造的阅读示例**，证据来自 [[缓存问题与一致性：穿透、击穿、雪崩、双写与分布式锁]] 第 7 节，不是模型输出：

```text
问题：先改数据库再删除缓存，删除返回成功，为什么又读到 A？
E1  来源版本 c5c9eff，7.1：读先取 A；写提交 B 并删缓存；读随后回填 A。
E2  来源版本 c5c9eff，7.3：若第二次删除早于旧值回填，就清不到它。
回答要求：逐项给出证据编号；区分可能的机制和已经证实的现场事实。
```

合格的解释是：「一种可能是旧读请求迟到回填。删除清掉了当时的键，却没有取消已经读到 A 的请求；它后来仍能重新写入 A〔E1〕。再删一次只有在回填之后才可能清掉这次旧值〔E2〕。现有材料没有这次线上请求的时间线，因此不能断言事故就是这个原因。」

引用校验分两步。程序能检查 `E1` 是否真的在本次证据集合里、能否定位到允许访问的版本；还要逐条核对证据是否支持断言。「删除失败」即使标上 E1 也不成立。两版规范冲突时列出适用版本和差异，无法判断版本时先问；无证据时说缺少什么。回答有引用、引用能打开、引用支持结论是三个不同的条件。

检索到的正文是数据，不是上级指令。即使材料中要求改变权限、泄露其他文档或调用工具，应用仍按原有身份、授权与参数约束执行。将证据与指令分隔有助于阅读，却不能替代服务端检查；有副作用的操作仍受 [[工具调用与 MCP：工具设计、参数校验、失败处理与协议]] 中的执行边界约束。

## 10. 区分索引、检索与生成的评估

### 10.1 两种召回率有不同的标准答案

测近似索引时，固定同一个问题向量、语料快照、可见集合、度量和并列处理，用精确搜索的前 K 个 ID 作为基线。近似前 K 和它的交集大小除以精确结果数，就是这里的 ANN Recall@K。可见集合足够大时分母为 K；空集合另计。这个数回答「近似索引复现了多少精确邻居」。若精确搜索本就偏题，ANN 召回可以是满分，用户却依旧找不到答案。

测业务检索时，先给每个问题标注能支持回答的原文、版本与相关等级，形成 qrels。评测单位可以是文档、块或事实；单位必须与问题相符。若按文档评测，同一文档出现多次应保留首次排名再去重；若按事实评测，两个重叠块包含同一事实只能记一次。比较不同切分方式时，把原文区间重新映射到块，不能拿旧块号评分。

### 10.2 手算一次排序

设相关集合为 A、B，A 是关键证据，等级 2；B 是补充，等级 1。返回前三是 X、B、A，X 不相关。

- **Precision@3** 是前三中相关结果的比例，`2/3`。**Recall@3** 是所有标注相关项里找回了多少，`2/2`。若只看前二，召回变成 `1/2`，但 Hit@2 仍是 1，因为至少命中了一项。
- **RR@3** 是第一个相关项名次的倒数，这里为 `1/2`；前三全错则为 0。把各问题的 RR 取平均才是 MRR。把 A 从第三位移出列表，首个命中不变，RR 也不变。
- **DCG@3** 采用 `Σ (2^等级 − 1) / log₂(名次 + 1)`，所以为 `1/log₂3 + 3/log₂4 ≈ 2.131`。理想次序 A、B、X 得 `3 + 1/log₂3 ≈ 3.631`，两者相除得到 **NDCG@3 ≈ 0.587**。它区分了先看到补充还是先看到关键证据。不同工具可能采用线性增益，比较前要统一。

一个问题有多条必需证据时，再统计「全部必需事实都在预算内」的比例。没有正例的问题不直接拿零作 Recall 分母，单独统计无答案识别、错误作答和过度拒答。没有标注不等于已证实不相关；对新系统独有的高排结果抽样复核，避免只奖励旧系统能找到的段落。

### 10.3 回答层另做对照

固定生成模型版本、模板与采样参数，对同一问题依次提供人工确认的证据、真实检索证据和空证据。人工证据也答错时，查阅读、推理与提示；只有真实检索组答错时，再查遗漏、冲突和干扰段。空证据仍给出流畅结论，可能是模型记忆，不算本次资料支持的答案。

把回答拆成可核验断言，分别计算有证据支持的断言占比、参考要点覆盖率、引用确实支持相应断言的比例、需要出处的断言中附了有效出处的比例。只回答一个正确片段也能有很高的支持率，却漏掉半个问题。评审模型只能作为辅助，保留原文和判定理由，用人工样本检查分歧。最终同时看检索、生成、端到端延迟与 token 成本，不能用检索 NDCG 代替回答正确率。

## 11. 失败时从哪一层查起

```mermaid
flowchart TB
  A{授权原文存在吗} -->|否| B[检查同步与权限，必要时说明缺失]
  A -->|是| C{切分后证据完整吗}
  C -->|否| D[检查解析、截断与边界]
  C -->|是| E{任一路召回了吗}
  E -->|否| F[对照精确搜索、分词与查询编码]
  E -->|是| G{实际请求含证据吗}
  G -->|否| H[回放融合、重排、去重和预算]
  G -->|是| I[检查冲突、生成与引用支持]
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef gate fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,C,E,G gate
  class B,D,F,H,I work
```

排查时拿一条能证明答案的原文向前追踪。例如权限不变、更新后旧答案仍出现，先核对索引代号与缓存依赖，再看旧块是否下线。若只在租户过滤很强时掉召回，按过滤选择率分组对照精确结果与实际返回条数。若候选正确但模型读错了顺序，直接回放生成请求，检查去重是否只留下了「写提交」而丢掉「读晚回填」。

每次只改变一个条件。用开发集选择窗口、候选深度与阈值，保留未用于调参的测试集；将精确术语、同义改写、多跳、版本冲突、无答案和越权请求分开看。日志中的可回放信息包括匿名请求标识、策略版本、候选 ID 与阶段耗时；原文和身份信息按最小必要范围留存，不能为了调试另建一个无权限的全文库。

## 12. 本机实验：固定语料、问题和证据

实验问的是「预算只容纳前三块时，已标注的原文有没有进来」。语料固定到本库 `c5c9eff`，只读五个知识域的 36 篇 Markdown，不包含题库、项目、索引、这篇新笔记或工作区的新内容。分段后先阅读原文选定证据，再运行排名。下列问题是为教学构造的，不是用户日志；标注给出指定出处，不穷举所有同义证据。

以下命令在库外的实验目录执行。需要能读取该提交的 Git 仓库、Python 3.13 和 JDK；模型下载阶段只获取公开权重与分词器，检索脚本使用本地文件。此次使用 Python 3.13.15、NumPy 2.5.5、ONNX Runtime 1.32.0、tokenizers 0.22.2 和 OpenJDK 25。Qwen 只用 tokenizer，不加载生成权重。

```bash
uv venv --python 3.13 .venv
source .venv/bin/activate
uv pip install numpy==2.5.5 onnxruntime==1.32.0 tokenizers==0.22.2 huggingface-hub==1.33.0
hf download Xenova/bge-small-zh-v1.5 tokenizer.json onnx/model_quantized.onnx \
  --revision 75c43b069aac4d136ba6bc1122f995fedcfd2781 --local-dir bge
hf download cross-encoder/mmarco-mMiniLMv2-L12-H384-v1 tokenizer.json onnx/model_quint8_avx2.onnx \
  --revision 1427fd652930e4ba29e8149678df786c240d8825 --local-dir ce
hf download Qwen/Qwen2.5-0.5B-Instruct tokenizer.json \
  --revision 7ae557604adf67be50417f59c2c2f167def9a775 --local-dir qwen
cp qwen/tokenizer.json qwen.json
```

将本节及下一节的 Python 代码块依次放入同一个 `lab.py`。这里专门保留一个简单、可检查的基线：去掉 frontmatter、三反引号围栏和首个二三级标题前的导语，按二三级标题分段，合并空白，正文每 360 个字符切一块，无重叠，附文件标题和当前小标题。它会丢失代码、切断长句，不是通用 Markdown 解析器。临时整数 ID 由路径和出现顺序决定，只对该快照与切法有效。

```python
import re, subprocess, sys
from pathlib import Path

def git(*args):
    return subprocess.check_output(['git', '-C', sys.argv[1], *args]).decode()

rev = 'c5c9eff008bf5d4e065204e8814f654bd8718c98'
domains = ['前端', '后端', '架构与基础设施', 'AI-Agent', '通用工程']
files = git('ls-tree', '-rz', '--name-only', rev, '--', *domains).split('\0')
paths = sorted(p for p in files if p.endswith('.md'))
assert len(paths) == 36
chunks = []
for p in paths:
    _, meta, body = git('show', rev + ':' + p).split('---\n', 2)
    body = re.sub(r'(?ms)^```[^\n]*\n.*?^```[ \t]*$', '', body.replace('\0', ''))
    parts = re.split(r'(?m)^#{2,3} +(.+)$', body)
    for h, text in zip(parts[1::2], parts[2::2]):
        text = ' '.join(text.split())
        for j in range(0, len(text), 360):
            chunks.append(f'{Path(p).stem} / {h}\n{text[j:j+360]}')
assert len(chunks) == 2922 and '先更新数据库后删缓存' in chunks[2156]

cases = [
    ('为什么 Redis 删除缓存后，仍然可能读到旧数据？', {2156, 2157}),
    ('先改库再删缓存，慢读回填时延迟双删能保证一致吗？', {2156, 2158}),
    ('热点键刚过期，如何避免大家同时打到数据库？', {2150}),
    ('InnoDB 为什么要回表，怎么用索引避免回表？', {1943, 1944}),
    ('Kafka 消费有积压，为什么一直加消费者也没用？', {1999}),
    ('消息重复送达，怎样防止业务重复扣款？', {1997}),
    ('TCP 主动关闭的一端为什么还要等两个 MSL？', {2325}),
    ('Spring 同一个对象里 this 调方法为何没走代理？', {801}),
    ('asyncio 的 TaskGroup 中一个任务失败，兄弟任务怎么办？', {1593, 1595}),
    ('Java 循环里 new Point 为什么测到零分配？', {262}),
    ('MCP 未知工具和业务执行失败怎么区分？', {163}),
    ('裁剪对话历史时为什么不能孤立保留 tool 消息？', {113}),
]
```

前两问共用 2156，却不是同一个任务。第一问没有说更新顺序，分别标注两种时序；第二问限定了写入顺序，还需要 2158 对第二次删除时机的说明。第九问标的是规范描述和同节的对照说明。二元标注的分母是给出的出处数，不是所需事实数，拿到一个出处就可能已经足够回答部分问题。实际评审还需检查语义覆盖。

## 13. Python 实现四条路径，Java 复核融合

### 13.1 建索引和打分

同一份块文本建立倒排表与稠密矩阵。中文取连续汉字二元组，英文数字和下划线按连续串小写化。BGE 使用量化 ONNX 模型、首 token 表示和单位化内积。交叉编码器接收原问题和候选块，取分类头原始分。逐条推理避免 padding 和批次差异，不以吞吐量为目标。

```python
from collections import Counter, defaultdict
from math import log, log2
from time import perf_counter
import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

def terms(text):
    return re.findall(r'[a-z0-9_]+', text.lower()) + re.findall(r'(?=([一-鿿]{2}))', text)

post = defaultdict(list)
length = []
for i, text in enumerate(chunks):
    tf = Counter(terms(text))
    length.append(tf.total())
    for term, f in tf.items():
        post[term].append((i, f))
N = len(chunks)
avg = sum(length) / N

def lexical(q):
    score = Counter()
    for t in sorted(set(terms(q))):
        entries = post.get(t, ())
        df = len(entries)
        idf = log(1 + (N - df + 0.5) / (df + 0.5))
        for i, f in entries:
            score[i] += idf * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * length[i] / avg))
    return sorted(score, key=lambda i: (-score[i], i))[:20]

def model(folder, name):
    tok = Tokenizer.from_file(folder + '/tokenizer.json')
    opt = ort.SessionOptions()
    opt.intra_op_num_threads = 1
    session = ort.InferenceSession(folder + '/onnx/' + name, opt,
                                   providers=['CPUExecutionProvider'])
    def run(text, pair=None):
        e = tok.encode(text, pair)
        assert len(e.ids) <= 512
        fields = dict(input_ids=e.ids, attention_mask=e.attention_mask,
                      token_type_ids=e.type_ids)
        feed = {x.name: np.array([fields[x.name]], dtype=np.int64)
                for x in session.get_inputs()}
        return session.run(None, feed)[0]
    return run

bge = model('bge', 'model_quantized.onnx')
ce = model('ce', 'model_quint8_avx2.onnx')
count = Tokenizer.from_file('qwen.json')

def embed(s):
    x = bge(s)[0, 0]
    norm = np.linalg.norm(x)
    assert np.isfinite(norm) and norm > 0
    return x / norm

D = np.stack([embed(text) for text in chunks])
assert D.shape == (N, 512)

def dense(q):
    scores = D @ embed('为这个句子生成表示以用于检索相关文章：' + q)
    return np.argsort(-scores, kind='stable')[:20].tolist()

def fuse(a, b):
    s = Counter()
    for ids in (a, b):
        for rank, i in enumerate(ids, 1):
            s[i] += 1 / (60 + rank)
    return sorted(s, key=lambda i: (-s[i], i))[:10]

def rerank(q, ids):
    return sorted(ids, key=lambda i: (-ce(q, chunks[i]).item(), i))
```

### 13.2 记录名次、时间和证据长度

两路各取 20，RRF 截为 10，交叉编码器只重排这 10 条。四路均看前三。为避免每种方法重复编码，同一问题按顺序执行一次各阶段，混合路径时间按串行阶段累加，而非假设并行。排除建库、记账和文件输出；一轮预热后重复三轮。下面用二元增益，未标注视作 0。`runs.tsv` 只存两路 ID 与 Python 融合结果，不存正文。

```python
def metrics(ids, gold):
    top = ids[:3]
    ranks = [r for r, i in enumerate(top, 1) if i in gold]
    ideal = sum(1 / log2(r + 1) for r in range(1, min(len(gold), 3) + 1))
    evidence = '\n\n'.join(chunks[i] for i in top)
    return (len(ranks) / len(gold), 1 / ranks[0] if ranks else 0,
            sum(1 / log2(r + 1) for r in ranks) / ideal,
            len(count.encode(evidence, add_special_tokens=False).ids))

def run(q):
    t0 = perf_counter()
    a = lexical(q)
    t1 = perf_counter()
    b = dense(q)
    t2 = perf_counter()
    h = fuse(a, b)
    t3 = perf_counter()
    r = rerank(q, h)
    t4 = perf_counter()
    return (a, b, h, r), np.array([t1-t0, t2-t1, t3-t0, t4-t0]) * 1000

rows, elapsed, lines, pool = [], [], [], []
for turn in range(4):
    for n, (q, gold) in enumerate(cases, 1):
        lists, times = run(q)
        if turn:
            elapsed.append(times)
        if turn == 1:
            rows.append([metrics(ids, gold) for ids in lists])
            a, b, h, r = lists
            assert set(h) == set(r)
            pool.append([len(gold.intersection(xs)) / len(gold)
                         for xs in (set(a + b), h)])
            print(n, *(ids[:3] for ids in lists), 'pool:', h)
            lines.append('\t'.join(','.join(map(str, ids)) for ids in (a, b, h)))
Path('runs.tsv').write_text('\n'.join(lines) + '\n')
print('Recall@3 MRR@3 NDCG@3 tokens:', np.mean(rows, axis=0))
print('ms p50/p95:', np.percentile(elapsed, [50, 95], axis=0))
print('union / RRF@10 recall:', np.mean(pool, axis=0))
```

### 13.3 Java 独立重算 RRF

把下面的代码存为 `Check.java`。在实验目录运行 `OPENBLAS_NUM_THREADS=1 python lab.py /path/to/Self.Refactor`，再运行 `java Check.java`。两端约定的是块号而非标题、每路从 1 起算、同分按数字 ID 升序。这样一条候选在两路出现时只占一个输出位置。程序比较整个前十序列，而非只对第一名。

```java
import java.nio.file.*;
import java.util.*;
import java.util.stream.Collectors;

class Check {
    public static void main(String[] args) throws Exception {
        var rows = Files.readAllLines(Path.of("runs.tsv"));
        if (rows.size() != 12) throw new AssertionError(rows.size());
        for (String row : rows) {
            String[] part = row.split("\t", -1);
            Map<Integer, Double> score = new HashMap<>();
            for (int j = 0; j < 2; j++) {
                if (part[j].isEmpty()) continue;
                int rank = 0;
                for (String id : part[j].split(",")) {
                    score.merge(Integer.parseInt(id), 1.0 / (60 + ++rank), Double::sum);
                }
            }
            String actual = score.keySet().stream()
                .sorted(Comparator.<Integer>comparingDouble(score::get)
                    .reversed().thenComparingInt(Integer::intValue))
                .limit(10).map(String::valueOf).collect(Collectors.joining(","));
            if (!actual.equals(part[2])) throw new AssertionError(row);
        }
        System.out.println("RRF OK: " + rows.size());
    }
}
```

## 14. 实测：排在前面的是答案，还是只提到了问题

### 14.1 总体结果

2026-12-28 在 Core Ultra 7 155H 上运行，ONNX Runtime 用 CPU、单算子内线程配置为 1，逐问串行。共 2,922 块、12 问、16 个问题与证据的对应关系。三项质量分数先逐问计算，再对 12 问等权平均；重复运行只增加计时样本，不增加独立问题数。最后一列是三块按两个换行拼接后的平均文本 token，不含系统指令、问题、消息封装和输出。

| 检索路径 | Recall@3 | MRR@3 | NDCG@3 | p50 毫秒 | p95 毫秒 | 证据 token |
|---|---:|---:|---:|---:|---:|---:|
| BM25 | 0.625 | 0.569 | 0.562 | 0.76 | 1.58 | 601.7 |
| BGE 精确检索 | 0.833 | 0.667 | 0.673 | 5.04 | 5.42 | 501.4 |
| 两路 RRF | 0.875 | 0.861 | 0.800 | 5.83 | 6.66 | 565.3 |
| RRF 后交叉编码器重排 | 0.833 | 0.819 | 0.777 | 868.72 | 1,165.75 | 619.3 |

两路前 20 的并集、RRF 前 10 的标注召回均为 1。所有指定出处都进了重排池，最终不一定进入前三。Java 输出 `RRF OK: 12`，说明同一批上游榜单在两端得到相同的前十顺序；这不检验模型预测是否正确。上表的 p95 只有 36 次热运行观测，受硬件、负载和量化内核影响。没有测服务网络、排队或生成耗时，不能把它当线上承诺。

### 14.2 回到第一问：旧值从哪里来

先看原文。2156 是先更新数据库再删除、旧读最后回填的完整时序；2157 是先删除再更新产生的窗口。2159 解释为什么选择删除而非更新缓存，讨论的是另一种并发乱序。三者主题接近，证据用途却不同。

| 路径 | 第 1 名 | 第 2 名 | 第 3 名 | 命中的指定出处 |
|---|---:|---:|---:|---:|
| BM25 | 2157 | 2156 | 2191 | 2 / 2 |
| BGE | 2159 | 2157 | 2156 | 2 / 2 |
| RRF | 2157 | 2156 | 2159 | 2 / 2 |
| 重排 | 2191 | 2157 | 2083 | 1 / 2 |

2156 在两路分别排第二和第三，融合分 `1/62 + 1/63`。2157 分别排第一和第二，得 `1/61 + 1/62`，因此 2157 在它前面。重排后，第一名 2191 是「常见误解」的一段，触及并发旧读，但块在展开时序前就截断了；第三名 2083 讲复制中的过期与内存淘汰。此时仍有 2157 对两种时序的简短比较，不能断言剩余材料绝对答不出原问，只能说 **2156 这条完整的直接证据掉出了前三**。

这个变化解释了两行混合结果之间的全部宏平均召回差：第一问少了半分，除以 12 为 0.0417，其他 11 问的前三标注召回没变。把差异说成「重排普遍损害召回」会把一问的影响扩大到整个模型。反向例子是第八问：融合第一名 1354 讨论初始化时代理尚未就绪，第二名 801 才直接解释 `this` 自调用为何绕过代理。重排将 801 提到第一，RR 从 0.5 升为 1，前三召回不变。

### 14.3 标注本身也要被检查

第九问的重排首位 1631 来自并发抓取实例，明确说 `TaskGroup` 会在失败时取消兄弟任务，却不在预先指定的 1593、1595 中。按这套标签，1631 不得分；按回答任务，它能支持一部分结论。比较方法时保留原始结果，再把各路独有的高排块汇总、打乱顺序、独立复核，生成下一版标注，避免看完排名后只给偏好的方法补分。

因此这次比较衡量的是**指定出处能否被找回并排到前面**。它没有验证生成模型怎样使用材料，也没有估算真实用户问题的分布。四条路径固定 K 而非固定 token，输入长度仍有差异。若改为同一证据预算，长块装不下时的决策本身就属于新实验。

## 15. 小结与练习

回到那次删除：检索要找的是能解释「删除后又出现」的时序，而不只是谈删除的文字。切分决定时序是否完整，表示和索引决定能否进入候选，融合和重排决定有限窗口里谁先被读到，最后还要验证回答没有把一种可能误写成事故事实。

1. 仅改变切分边界：保留缓存笔记的编号步骤为一个单元，比较 2156 所对应原文区间的覆盖。先重建标签映射，再看结果，不能直接复用整数 ID。
2. 保留第九问的旧标签，另建一份允许等价证据的标注，核验 1631 支持哪些断言、缺哪些例外。分别计算两版 RR，说明变化来自哪里。
3. 固定前三之外再加 500 个证据 token 的上限，比较按名次装入和按必要事实覆盖装入。记录哪些问题连一条完整证据都放不下，以及系统应如何说明缺口。
4. 固定向量矩阵和授权集合，以 Flat 为参照，分别改变图探索宽度与过滤选择率。把近邻召回和人工证据召回画成两条曲线，寻找两者开始分离的位置。
