---
uid: 2026-12-24-0002
title: Redis 核心机制：数据结构与编码、持久化、过期淘汰与集群（面试题）
type: interview
domain: 面试
stack: redis
topic: 缓存/核心机制
status: seed
created: 2026-12-24
updated: 2026-12-24
source:
  - "用户指派：根据学习笔记《Redis 核心机制：数据结构与编码、持久化、过期淘汰与集群》生成配套面试题（AGENTS.md §2.3 通道一、§3.5）；实战复盘与答不上来的点由用户后续补充"
  - "https://github.com/redis/docs/blob/main/content/develop/whats-new/8-12.md"
  - "https://github.com/redis/docs/blob/main/content/develop/whats-new/8-10.md"
  - "https://github.com/redis/docs/blob/main/content/develop/whats-new/8-8.md"
  - "https://github.com/redis/docs/blob/main/content/develop/whats-new/8-6.md"
  - "https://github.com/redis/docs/blob/main/content/develop/reference/eviction/index.md"
  - "https://github.com/redis/docs/blob/main/content/operate/oss_and_stack/management/persistence.md"
  - "https://github.com/redis/docs/blob/main/content/operate/oss_and_stack/management/replication.md"
  - "https://github.com/redis/docs/blob/main/content/operate/oss_and_stack/management/sentinel.md"
  - "https://github.com/redis/redis/blob/8.12.2/src/object.h"
  - "https://github.com/redis/redis/blob/8.12.2/src/object.c"
  - "https://github.com/redis/redis/blob/8.12.2/src/t_zset.c"
  - "https://github.com/redis/redis/blob/8.12.2/src/t_hash.c"
  - "https://github.com/redis/redis/blob/8.12.2/src/config.c"
  - "https://github.com/redis/redis/pull/15635"
  - "本机实测：Redis 8.12.2（Docker redis:8-alpine），关键结果见配套学习笔记第 14 节"
related:
  - "[[Redis 核心机制：数据结构与编码、持久化、过期淘汰与集群]]"
  - "[[数据库索引与事务（面试题）]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Redis 核心机制：数据结构与编码、持久化、过期淘汰与集群]]"
tags:
  - domain/面试
  - stack/redis
  - type/interview
  - status/seed
---

# Redis 核心机制：数据结构与编码、持久化、过期淘汰与集群（面试题）

配套学习笔记：[[Redis 核心机制：数据结构与编码、持久化、过期淘汰与集群]]（`架构与基础设施/缓存/`）。本篇按学习笔记的章节镜像组织，共 80 题，每题给标准答案与递进追问。基准版本 Redis 8.12.2，涉及 8.x 各 minor 的变化处单独注明。实战复盘与「答不上来的点」由用户后续补充。

## 1 版本坐标与对象模型

### Q1 Redis 8.x 的版本节奏是怎样的？8.12 有哪些和核心机制相关的变化？

**标准答案**：8.0 起统一发行，原本 Redis Stack 的模块并入同一发行包；之后大约每季度一个 minor，形成 8.0、8.2、8.4、8.6、8.8、8.10、8.12 的节奏，各分支并行维护补丁。8.12.0 发布于 2026-11-22，与核心机制相关的变化有四项：有序集合的大编码换成打包 B+ 树（PR 15635）；Roaring 位图与 `BITRANGEINTARRAY`；集合成员级过期 `SEXPIRE` 系列；`BLESS` 驱逐保护。另有 `SLOWLOG GET` 新增命令 CPU 时间字段。

**追问**：8.6、8.8、8.10 分别改了什么？——8.6 加了 `volatile-lrm` 与 `allkeys-lrm` 两种淘汰策略和 `HOTKEYS` 命令；8.8 加了 Array 数据类型与 `INCREX`；8.10 加了紧凑哈希（哈希模板）与 `HIMPORT`，以及基于多部分 AOF 的 `BACKUP` 命令。

### Q2 Redis 8.0 的「统一发行」和许可证变化是怎么回事？

**标准答案**：8.0 之前 Redis 与 Redis Stack 是两个发行物，Search、JSON、Time Series 等能力以模块形式单独提供；8.0 把这些能力并入同一个 Redis 发行包，官方表述是「no modules, no fragmentation」。同一版本起许可证改为三选一：RSALv2、SSPLv1、AGPLv3。对使用者的影响是选型与合规评估要按新许可做，不能再按 7.x 的 BSD 三条款理解。

**追问**：这对「核心机制」的学习有什么影响？——核心机制（对象、编码、过期、持久化、复制、集群）仍然在同一个代码库里，但模块能力会参与编码与命令族，比如 Array 类型带来新的 `sliced-array` 编码，JSON 与 Search 有各自的内存统计口径。

### Q3 `TYPE` 和 `OBJECT ENCODING` 的区别是什么？为什么要分两层？

**标准答案**：`TYPE` 返回用户看到的类型（string、list、hash、set、zset、stream 等），`OBJECT ENCODING` 返回实际存储实现（int、embstr、raw、listpack、quicklist、hashtable、intset、btree、skiplist、stream 等）。分两层是为了让同一个类型可以按数据特征选不同实现：全是整数的集合用 intset，混入字符串就换编码，而命令层不需要关心。这也是 Redis 能在小对象上省内存的根本原因。

**追问**：这种设计有什么代价？——编码选择与阈值耦合，阈值变了不会自动重算已有对象；不同编码下同一条命令的实现路径不同，排查性能问题时必须先看编码。

### Q4 8.12 里有哪些对象编码？哪些是 8.x 新增的？

**标准答案**：`object.h` 里登记的有 `raw`、`int`、`ht`、`btree`、`intset`、`skiplist`、`embstr`、`quicklist`、`stream`、`listpack`、`listpackex`、`sliced-array`、`template-listpack`、`template-array`、`bitmap-roaring`，另有 `zipmap` 与 `linkedlist` 两个已废弃的旧编码。8.x 新增的是：`listpackex`（哈希字段级 TTL 的承载）、`sliced-array`（8.8 的 Array 类型）、`template-listpack` 与 `template-array`（8.10 的紧凑哈希）、`bitmap-roaring`（8.12）、`btree`（8.12）。

**追问**：`skiplist` 还在吗？——还在。8.12 起有序集合溢出 listpack 后默认转 `btree`，但 `zsetConvert` 仍支持 listpack、skiplist、btree 三者互转，RDB 加载旧数据与部分聚合路径会用到 skiplist。

### Q5 为什么同一个类型要设计多套编码？选择规则是什么？

**标准答案**：小对象用紧凑结构省内存、提升缓存命中；大对象用便于查找的结构保证操作复杂度。选择遵循三条规则：先看能否用更省的表示（字符串能否表示为整数、长度是否够短）；超过阈值就升级且不可逆（哈希超过元素数或值长度阈值就转哈希表，删回一个字段也不会退回）；新编码优先服务省内存而不是省 CPU。

**追问**：阈值调低能让已有对象省内存吗？——不能。阈值只在对象创建与增长时生效，已有对象不会重新编码，要让它生效需要重建数据。

### Q6 编码升级为什么设计成不可逆？有什么工程影响？

**标准答案**：降级需要重新遍历并重建结构，代价与收益不匹配，而且很多操作依赖结构特征（哈希表的 O(1) 查找）。不可逆的工程影响是：删除大量字段后哈希仍占哈希表的内存；批量导入时如果先写大值再改小，编码已经升级。要优化只能重建键。

**追问**：那怎么判断一个键「实际用了多少内存」？——`MEMORY USAGE key` 给出估算值，聚合类型默认采样 5 个元素；想更准可以传更大采样数，但开销随之上升。

### Q7 `OBJECT ENCODING`、`MEMORY USAGE`、`DEBUG OBJECT` 各有什么限制？

**标准答案**：`OBJECT ENCODING` 只能对存在的键调用，返回编码名；`MEMORY USAGE` 返回近似内存占用，采样数可调；`DEBUG OBJECT` 给出指针、引用计数、序列化长度、LRU 时钟等底层信息，但需要服务端开启调试命令，否则报 `ERR DEBUG command not allowed`，生产环境通常不开。

**追问**：没有调试命令时怎么判断编码？——`OBJECT ENCODING` 足够；想看某类对象的分布可以用 `redis-cli --bigkeys` 与 `--keystats` 按类型抽样。

### Q8 8.8 新增的 Array 类型是什么？和列表有什么区别？

**标准答案**：Array 是独立的一等类型（`OBJ_ARRAY`），编码名 `sliced-array`，命令族以 `AR` 开头（`ARSET`、`ARGET`、`ARINSERT`、`ARLEN`、`ARSCAN`、`ARING` 等），面向「有序、可下标访问」的集合。与列表的区别是它支持按下标与区间访问，并针对稀疏场景做了结构优化；列表更适合两端的队列语义。

**追问**：什么场景该用它而不是列表？——需要按位置读写、且位置分布可能稀疏时（比如按序号存放的槽位），列表按下标访问是 O(N)，Array 的结构更合适。

## 2 字符串与 SDS

### Q9 字符串有哪三种编码？边界在哪？

**标准答案**：`int`（能表示为 long 的整数，直接存在对象指针字段里）、`embstr`（对象头与 SDS 连续分配）、`raw`（对象头与 SDS 分开分配）。源码常量 `OBJ_ENCODING_EMBSTR_SIZE_LIMIT` 是 44，注释说选 44 是为了让最大的 embstr 对象仍落在 jemalloc 的 64 字节 size class 里。但实际边界受键值对象合并分配影响：本机在 8.12.2 上实测 38 字节仍是 `embstr`，39 字节就变成 `raw`。

**追问**：那背 44 有意义吗？——只能当来源说明。判断某个值到底用哪种编码要 `OBJECT ENCODING` 实测；换版本或换键名长度，边界都可能变。

### Q10 为什么说 embstr 是「只读」的？

**标准答案**：embstr 把对象头与字符串放在一块连续内存里，修改字符串可能触发重新分配，而重新分配会破坏「对象头紧跟字符串」的布局。所以任何修改操作（`APPEND`、`SETRANGE`、`INCR`）都会先把它转成 `raw` 再改。本机实测对 embstr 执行 `APPEND` 后编码变成 `raw`。

**追问**：那 embstr 的价值是什么？——一次分配、一次释放，短字符串的内存布局更紧凑，缓存友好；写入一次、读取多次的小值最划算。

### Q11 SDS 解决了 C 字符串的哪些问题？

**标准答案**：四件事。二进制安全：用长度字段而不是 `\0` 判断结尾，值里可以含任意字节。O(1) 取长度：长度存在头部，`STRLEN` 不遍历。减少重分配：记录已分配容量与已用长度，追加按策略扩容。头部按长度分级：`sdshdr5` 到 `sdshdr64`，短字符串只占几字节头部。

**追问**：`sdshdr5` 为什么特殊？——它把长度藏进 flags 的字节里，连独立的长度字段都省掉，是 Redis 在极小对象上压榨内存的典型手法。

### Q12 什么是共享整数对象？`OBJECT REFCOUNT` 大于 1 说明什么？

**标准答案**：Redis 启动时预建一批整数对象（0 到 9999），值相同的整数键可以引用同一个对象，避免重复分配。`OBJECT REFCOUNT` 返回引用计数，大于 1 说明这个值对象被多处共享。但要注意：共享对象不能被单独编码优化，`tryObjectEncoding` 里明确跳过 `refcount > 1` 的对象。

**追问**：为什么 8.x 里很多整数的 refcount 是 1？——键值对象合并分配改变了共享的适用范围，是否共享取决于创建路径；以实测为准，不要假设「相同整数一定共享」。

### Q13 `SET` 会保留原来的 TTL 吗？`KEEPTTL` 是干什么的？

**标准答案**：默认不保留。`SET key value` 会清除该键原有的过期时间。需要保留时显式写 `SET key value KEEPTTL`。本机实测：`EXPIRE k3 100` 后 `TTL` 是 100，执行 `SET k3 v3new` 后变成 -1，改成 `SET k3 v3keep KEEPTTL` 才保持原 TTL。

**追问**：`GETEX` 和 `SET` 的 TTL 处理有什么不同？——`GETEX` 在读取的同时设置过期时间，不改变值；`SET` 是覆盖值并默认重置 TTL。

### Q14 字符串有哪些边界条件？

**标准答案**：单个值上限 512 MB。`INCR` 要求值能解析为 64 位有符号整数，否则报 `ERR value is not an integer or out of range`；对不存在的键 `INCR` 会从 0 开始创建。位图操作 `SETBIT` 底层仍是字符串，偏移量过大时会按需扩展字符串，可能造成大 key。

**追问**：`INCR` 一个超大整数会怎样？——超过 64 位有符号范围会报同一个错误；需要更大范围要换数据结构（比如存字符串自己算）。

## 3 集合类型编码与内存

### Q15 列表的编码是怎么演进的？`list-max-listpack-size` 的含义是什么？

**标准答案**：小列表用 `listpack`（连续存放、无指针开销），超过 `list-max-listpack-size` 转 `quicklist`（listpack 组成的双向链表）。默认值是 `-2`，负数表示「每个节点最多 8 KB」而不是元素个数；`list-compress-depth` 控制中间节点是否用 LZF 压缩，默认 0 表示不压缩。本机实测把单节点上限调到 3 后，`RPUSH` 到第 4 个元素就变成 `quicklist`。

**追问**：为什么不直接用链表或数组？——纯链表每个元素单独分配、指针开销大；纯数组两端插入要搬移数据。quicklist 是两者折中：节点内连续、节点间链表。

### Q16 哈希从 listpack 转成哈希表的条件是什么？

**标准答案**：两个条件任一满足就转：元素数超过 `hash-max-listpack-entries`（默认 512），或任一值长度超过 `hash-max-listpack-value`（默认 64）。本机实测把 entries 阈值调到 3，写入第 4 个字段后编码变成 `hashtable`；值长度从 64 变到 65 也会触发。

**追问**：字段名长度算不算在阈值里？——`hash-max-listpack-value` 限制的是值；字段名过长会占用 listpack 空间但不直接触发这个阈值，不过它会影响整体内存与 listpack 的实际大小。

### Q17 `listpackex` 是什么编码？什么时候会出现？

**标准答案**：带元数据的 listpack，用于承载哈希的字段级过期时间。`HEXPIRE` 系列命令给字段设置 TTL 后，哈希编码从 `listpack` 变成 `listpackex`。本机实测 `HSET h1 f1 v1 f2 v2` 是 `listpack`，`HEXPIRE h1 100 FIELDS 1 f1` 之后变成 `listpackex`。

**追问**：字段全部过期后键会怎样？——最后一个字段过期被删除后整个键被删除。本机实测单字段哈希的字段 1 秒过期后，`HGETALL` 为空、`HLEN` 为 0、`OBJECT ENCODING` 返回空。

### Q18 紧凑哈希（compact hashes）解决什么问题？怎么实现？

**标准答案**：8.10 引入。大量哈希如果拥有完全相同的字段名集合，字段名就没必要在每个键里重复存。Redis 把字段名抽成共享模板，键里只存模板 ID 与值。两种编码：`template-listpack`（值能塞进 listpack）与 `template-array`（值较大，存成 SDS 数组）。模板在注册表里按「排序后的字段集」去重，多个键共享同一个模板。

**追问**：怎么确认模板生效了？——`INFO STATS` 的 `hash_templates` 与 `hash_template_keys`，`INFO MEMORY` 的 `used_memory_hash_templates`，`MEMORY STATS` 的 `hash.templates`。本机两个同字段集哈希时 `hash_templates` 为 1、`hash_template_keys` 为 2。

### Q19 紧凑哈希的模板在什么情况下会启用、什么情况下会回落？

**标准答案**：默认不启用，相关配置默认都是 0。`hash-min-template-entries` 与 `hash-max-template-entries` 划定启用模板的字段数区间；加载时的转换由 `hash-rdb-load-min-template-entries`、`hash-rdb-load-max-template-entries`、`hash-rdb-load-template-disassembly-threshold` 控制。字段数超出区间就不套模板，回落到普通 `listpack`。本机把区间设成 4 到 8，4 字段哈希变成 `template-listpack`，9 字段哈希仍是普通 `listpack`。

**追问**：值变大后会怎样？——`template-listpack` 会转成 `template-array`，模板引用保持。本机把某字段值改成 100 字节后，该键编码变成 `template-array`。

### Q20 集合有哪三种编码？intset 溢出后一定变 listpack 吗？

**标准答案**：`intset`（全是整数且数量不超过 `set-max-intset-entries`，默认 512）、`listpack`（数量与元素长度都在 `set-max-listpack-entries` 默认 128 与 `set-max-listpack-value` 默认 64 之内）、`hashtable`。intset 溢出后**不一定**变 listpack：本机把 intset 阈值调到 3、往全是整数的集合加第 4 个元素，结果直接是 `hashtable`。正确说法是「intset 只在全是整数时使用，溢出后按剩余配置与元素决定走哪条分支」。

**追问**：为什么集合不统一用哈希表？——intset 是有序整数数组，内存紧凑且支持二分查找；小集合用它能显著省内存，这正是编码分层的目的。

### Q21 有序集合的编码在 8.12 发生了什么变化？

**标准答案**：8.12 之前，有序集合超过 listpack 阈值后转成 `skiplist`（跳表加哈希表）。8.12 起默认转成 `btree`，即打包的 B+ 树，由 PR 15635 引入，随 8.12.0 于 2026-11-22 发布。它同时维护按分数有序的叶子序列（用于范围查询与排名）和成员到分数的索引（用于点查）。本机实测把 entries 阈值调到 3、加第 4 个成员后，`OBJECT ENCODING` 返回 `btree`。

**追问**：为什么从跳表换成 B+ 树？——出发点是内存与缓存友好。跳表每个节点有多层指针，B+ 树把键与分数打包在叶子里，大集合时内存占用更低；代价是范围操作的实现更复杂。

### Q22 跳表被删除了吗？什么情况下还会用到它？

**标准答案**：没有删除。`zsetConvert` 支持在 listpack、skiplist、btree 之间互转，RDB 加载旧数据、部分聚合操作以及某些 `SORT` 路径仍会落到 skiplist。8.12 的更新说明里还有一条修复：`SORT` 与 `SORT_RO` 不再把 listpack 编码的有序集合转成 B+ 树，避免无谓的内存增长。

**追问**：怎么判断线上某个 zset 用的是哪种？——`OBJECT ENCODING`；如果是 `btree`，说明是 8.12 之后新建或重建过的对象。

### Q23 Stream 的底层结构是什么？

**标准答案**：编码名就是 `stream`，底层是基数树（rax）加 listpack。每个 Stream 一棵 rax，key 是消息 ID，value 是一个 listpack 节点，节点里打包若干条消息。`stream-node-max-entries`（默认 100）与 `stream-node-max-bytes`（默认 4096）控制单节点大小。消费者组与 PEL 挂在 Stream 对象上，不进 rax。

**追问**：怎么观察节点分裂？——`XINFO STREAM` 里的 `radix-tree-keys` 与 `radix-tree-nodes`。本机把 `stream-node-max-entries` 调到 2 后写 4 条消息，`radix-tree-keys` 变成 2、`radix-tree-nodes` 变成 4。

### Q24 位图的编码是什么？8.12 的 Roaring 是怎么回事？

**标准答案**：位图底层是字符串，`SETBIT` 在字符串上做位操作，编码仍是 `raw`。8.12 集成 redis-roaring，开启 `bitmap-default-roaring`（默认关闭）后，新建位图可以用 `bitmap-roaring` 编码，配套命令 `BITRANGEINTARRAY` 返回某范围内被置位的偏移。`bitops.c` 里还有一条限制：这个开关只在非副本节点上生效，主库或带 `masterhost` 的节点不会启用，避免主从编码不一致。

**追问**：为什么默认关闭？——编码变化会影响主从与持久化兼容，官方选择让用户显式开启；已有位图不会自动转换。

### Q25 HyperLogLog 与地理坐标的编码是什么？

**标准答案**：HyperLogLog 用固定大小的稀疏与稠密表示，`PFADD` 少量元素后 `OBJECT ENCODING` 仍是 `raw`，编码名不单独暴露。地理坐标用有序集合存经纬度的 geohash 分值，`GEOADD` 之后 `ZSCORE` 能直接取到分值，说明它复用了 zset。

**追问**：HyperLogLog 的误差与内存是多少？——标准误差约 0.81%，每个键固定 12 KB（稠密表示）；稀疏表示在元素少时更省。它只适合去重计数，不能取出元素。

### Q26 什么是大 key？怎么发现？

**标准答案**：大 key 指单个键的值特别大（长字符串、元素极多的集合、超大的哈希或 zset），危害是单命令阻塞主线程、网络传输慢、迁移与删除时卡顿、主从同步压力集中。发现手段：`redis-cli --bigkeys` 按类型抽样找最大键，`--memkeys` 按内存排序，`--keystats` 给出大小分位数分布，`MEMORY USAGE key` 看单键估算，`SCAN` 配合业务侧统计。

**追问**：发现之后怎么处理？——拆分（按业务维度切成多个小键）、压缩（序列化后压缩）、异步删除（`lazyfree-lazy-*`）、必要时重建并调整编码阈值。

## 4 过期机制

### Q27 Redis 的过期时间存的是什么？停机期间会怎样？

**标准答案**：存的是到期的**绝对时间戳**（毫秒精度），不是剩余时长。所以过期信息可以随 RDB 与 AOF 持久化、随复制传播；Redis 停机期间时间照常流逝，重启后那些「本该在停机期间过期」的键会被判定为过期。`TTL` 与 `PTTL` 返回剩余时间，`EXPIRETIME` 与 `PEXPIRETIME` 返回绝对时间戳。

**追问**：`TTL` 返回 -1 和 -2 分别是什么？——-1 表示键存在但没有过期时间，-2 表示键不存在。

### Q28 过期键是到期瞬间删除的吗？两种删除机制怎么配合？

**标准答案**：不是。惰性删除在客户端访问键时判断是否过期并删除；定期删除在事件循环里周期性抽样 expires 字典删除已过期的键。前者零额外开销但会留下无人访问的过期键，后者能主动清理但消耗 CPU。`INFO STATS` 的 `expired_keys_active` 记录定期删除数量，`expired_stale_perc` 估计已过期但未删除的比例。

**追问**：一个键到期后再也没人访问，它会被删掉吗？——会，但取决于定期删除是否采样到它。`expired_stale_perc` 就是衡量「还有多少没清掉」的指标。

### Q29 `hz`、`active-expire-effort`、`expired_stale_perc` 分别控制什么？

**标准答案**：`hz` 是事件循环每秒运行次数（默认 10），决定定期删除的触发频率；`active-expire-effort` 是每次投入的工作量（默认 1，范围 1 到 10）；`expired_stale_perc` 是采样估计的「已过期未删除比例」，不是配置而是观测值。另有 `expired_time_cap_reached_count` 记录定期删除因时间上限提前结束的次数，`expire_cycle_cpu_milliseconds` 记录累计 CPU 时间。

**追问**：effort 调大有什么代价？——清理更快但 CPU 占用更高。本机 10 万键 2 秒过期的实验里，effort=1 时 3 秒清掉 98529、CPU 38 毫秒；effort=4 时 3 秒后只剩 144 个、CPU 78 毫秒。

### Q30 为什么过期键可能长期占用内存？怎么排查？

**标准答案**：因为它既没被访问（惰性删除不触发），也没被定期删除采样到。排查看 `INFO STATS` 的 `expired_stale_perc` 与 `expired_time_cap_reached_count`：前者高说明积压多，后者增长说明每次清理时间不够用。可以适当调高 `hz` 或 `active-expire-effort`，或者主动 `SCAN` 一遍触发惰性删除。

**追问**：调高 `hz` 有什么副作用？——事件循环更频繁地跑后台任务，CPU 占用上升；Redis 还有 `dynamic-hz` 可以根据延迟自适应调整。

### Q31 哈希字段级过期怎么用？键什么时候被删除？

**标准答案**：`HEXPIRE`、`HPEXPIRE`、`HEXPIREAT`、`HEXPIRETIME`、`HTTL`、`HPTTL`、`HPERSIST` 给字段设置或查询 TTL。设置后编码变成 `listpackex`。当哈希的最后一个字段过期被删除时，整个键被删除。它适合「一行记录里某些列有时效」的场景，避免为单个字段拆键。

**追问**：字段级 TTL 会复制到从库吗？——会，过期信息随命令传播；从库读取时也会判断字段是否过期。

### Q32 集合成员级过期（8.12）怎么用？

**标准答案**：`SEXPIRE`、`SPEXPIRE`、`SEXPIREAT`、`SPEXPIREAT` 设置成员 TTL，`STTL`、`SPTTL`、`SEXPIRETIME`、`SPEXPIRETIME` 查询，`SPERSIST` 移除。设置后编码变成 `listpackex`。本机实测 `SADD s1 a b c` 后对成员 b 设 1 秒过期，2 秒后 `SMEMBERS` 只剩 a 与 c，`SCARD` 变成 2。

**追问**：成员过期和键过期能同时用吗？——可以。键级 TTL 到期整个键消失；成员级只影响具体成员，两者独立判断。

### Q33 主从架构下过期键是怎么处理的？

**标准答案**：从库不主动删除过期键，而是等主库传播删除命令；但从库在读取时会判断键是否过期，过期就返回不存在。这样保证主从最终一致，同时避免从库因时钟偏差提前删数据。本机实测主库 `SET ex_key v EX 1`，从库能读到 `v`，2 秒后两边 `EXISTS` 都是 0、`TTL` 都是 -2。

**追问**：为什么不让从库自己删？——各节点时钟可能不一致，各自删除会导致数据不一致；由主库统一决定删除时机更安全。

### Q34 键空间通知可靠吗？怎么配置？

**标准答案**：通知是「发后即忘」的，订阅端不在线就收不到，也不会重放，适合失效缓存、统计等辅助场景，不适合当可靠消息队列。`notify-keyspace-events` 用字符组合控制：`E` 发布 `__keyevent@<db>__:<event>`，`K` 发布 `__keyspace@<db>__:<key>`，`A` 是 `g$xyzels` 的别名，另有 `d`、`h`、`n`、`m` 等。本机设成 `Ex` 后订阅 `__keyevent@0__:expired`，收到了过期事件。

**追问**：集群下通知怎么传播？——发布订阅在集群里是全节点广播，任一节点发布，所有节点都能收到；代价是广播开销，频道多时要谨慎。

## 5 持久化

### Q35 RDB 是怎么生成的？fork 与写时复制的代价是什么？

**标准答案**：`SAVE` 同步生成、阻塞主线程；`BGSAVE` fork 子进程，由子进程写临时文件、完成后原子替换。fork 采用写时复制，子进程共享父进程内存页，父进程修改某页时才复制。代价有两块：fork 本身的停顿（与内存大小相关）与被修改页的内存放大。`INFO PERSISTENCE` 的 `rdb_last_cow_size` 记录复制字节数，`rdb_last_bgsave_time_sec` 记录耗时。

**追问**：数据集很大时 BGSAVE 会影响服务吗？——会，fork 停顿可能从毫秒级到秒级，取决于内存大小与机器性能；官方文档明确把这一点列为 RDB 的缺点。

### Q36 RDB 文件格式有什么特征？

**标准答案**：以 `REDIS` 开头，后跟四位版本号。本机 8.12.2 实测头部是 `REDIS0017`，即 RDB 版本 17；文件尾部有校验和。`rdbcompression` 默认 yes，对字符串做 LZF 压缩；`rdbchecksum` 默认 yes，写入 CRC64 校验。

**追问**：`DEBUG RELOAD` 是做什么的？——用当前 RDB 重新加载数据，常用于验证快照可用性；它要求调试命令开启。

### Q37 `save` 规则怎么读？`stop-writes-on-bgsave-error` 是什么？

**标准答案**：`save` 的格式是「秒数 变更次数」，可以有多条，任一条件满足就触发 BGSAVE。本机容器默认是 `3600 1 300 100 60 10000`，含义是 1 小时内至少 1 次变更、5 分钟内至少 100 次、1 分钟内至少 10000 次变更就触发。`stop-writes-on-bgsave-error` 默认 yes，BGSAVE 失败后拒绝写入，避免用户误以为数据已落盘。

**追问**：把 `save` 设成空字符串会怎样？——禁用自动 RDB，只保留手动 `SAVE`/`BGSAVE` 与 AOF；本机容器就是用 `--save ''` 启动的。

### Q38 `DUMP` 与 `RESTORE` 有什么陷阱？

**标准答案**：`DUMP key` 返回键的二进制 payload，`RESTORE key ttl payload` 写回。`redis-cli` 输出二进制 payload 时会追加换行符，直接拿去 `RESTORE` 会报 `ERR DUMP payload version or checksum are wrong`。正确做法是去掉尾部换行，或者用 `redis-cli -x` 从标准输入读取 payload。非法 payload 也是同一句报错，所以看到这个错要先怀疑传输环节。

**追问**：`RESTORE` 支持 `REPLACE` 与 `ABSTTL` 吗？——支持。`REPLACE` 覆盖已有键；`ABSTTL` 表示 ttl 参数是绝对时间戳而不是相对秒数。

### Q39 AOF 的三种 fsync 策略有什么区别？

**标准答案**：`always` 每次写入后 fsync，最安全最慢；`everysec` 每秒 fsync，性能接近纯 RDB，故障最多丢 1 秒；`no` 从不主动 fsync，交给操作系统，Linux 通常每 30 秒刷一次。`everysec` 是默认值。官方强调 `always` 是在一批命令（可能来自多个客户端或一个管道）执行完后才追加并 fsync，所以一次写入对应一次 fsync。

**追问**：`no-appendfsync-on-rewrite` 是干什么的？——重写期间如果设成 yes，会暂缓 fsync，避免与子进程的磁盘 I/O 竞争；代价是这段时间的持久性下降。

### Q40 多部分 AOF 的结构是什么？manifest 里有什么？

**标准答案**：Redis 7.0 起 AOF 拆成三部分放在独立目录：base 文件（至多一个，记录最近一次重写后的数据集）、incremental 文件（可多个，记录 base 之后的写命令）、manifest 文件（记录当前生效的文件与序号）。本机实测开启 AOF 后目录里有 `appendonly.aof.1.base.rdb`、`appendonly.aof.1.incr.aof`、`appendonly.aof.manifest`，manifest 内容是 `file appendonly.aof.1.base.rdb seq 1 type b` 与 `file appendonly.aof.1.incr.aof seq 1 type i startoffset 0`。

**追问**：`type b` 与 `type i` 分别是什么？——base 与 incremental。序号用于区分重写前后的文件代际。

### Q41 AOF 重写的过程是怎样的？为什么说是原子替换？

**标准答案**：fork 子进程按当前内存数据生成新 base；期间父进程把新写入追加到一个新开的 incr 文件；子进程完成后用临时 manifest 原子替换旧 manifest，再清理旧 base 与多余 incr。触发条件由 `auto-aof-rewrite-percentage`（默认 100）与 `auto-aof-rewrite-min-size`（默认 64 MB）共同决定，也可以用 `BGREWRITEAOF` 手动触发。本机实测重写后序号从 1 变成 2，旧文件被清理。

**追问**：重写期间写入会丢吗？——不会，写进了新开的 incr 文件，manifest 切换后它成为当前增量。

### Q42 `aof-use-rdb-preamble` 的作用是什么？

**标准答案**：决定 base 文件用 RDB 格式还是纯命令流。默认 yes，base 是 RDB，加载快、体积小；设成 no 时 base 变成纯 AOF 命令流，文件名从 `.base.rdb` 变成 `.base.aof`，头部不再是 `REDIS`。本机实测两种形态都验证过。

**追问**：什么情况下会关掉它？——需要 base 文件可读、可人工审计，或者要兼容只认纯 AOF 的工具链时；代价是加载变慢、体积变大。

### Q43 RDB 与 AOF 同时存在时谁优先？AOF 截断了怎么办？

**标准答案**：以 `appendonly yes` 启动时优先加载 AOF。本机实测先 `BGSAVE` 生成 `dump.rdb`，再以 AOF 开启重启，日志显示先读 base 再读 incr，`INFO PERSISTENCE` 里 `rdb_last_load_keys_loaded` 为 0，说明 RDB 没被读。AOF 尾部不完整时，`aof-load-truncated` 默认 yes，Redis 会截掉尾部不完整的那条命令并继续加载，日志给出警告；设成 no 则拒绝启动。修复用 `redis-check-aof --fix`。

**追问**：为什么 AOF 优先？——AOF 通常比 RDB 更新，优先它能把丢失窗口压到最小。

### Q44 `BACKUP` 命令（8.10）解决什么问题？怎么用？

**标准答案**：把备份做成服务端能力，底层依赖多部分 AOF。`BACKUP START` 开始一次备份，状态从 `idle` 变成 `incrementing`，期间正常写入会继续累积到备份目录；`BACKUP SEAL` 冻结为 `sealed`；`BACKUP LIST` 列出被固定的文件；`BACKUP CLEANUP` 删除文件并回到 `idle`；`BACKUP ABORT` 取消未 seal 的备份。备份目录由 `backupdirname` 指定。本机实测完整流程通过，seal 后得到 base、incr 与 manifest 三个文件。

**追问**：和直接复制 RDB 文件比有什么优势？——备份期间服务不中断，seal 后得到的是自洽的 AOF 快照集合，可直接用于恢复；复制 RDB 需要处理「复制期间文件被替换」的问题。

## 6 复制

### Q45 Redis 主从复制有哪三种工作方式？

**标准答案**：命令传播（连接正常时主库把写命令以协议文本传播给从库，从库回放）；部分重同步（连接断开后从库带上 `replid` 与 `offset` 重连，主库若在 backlog 里还保留缺失的那段，就只补发这一段）；全量重同步（部分重同步不可行时，主库生成 RDB 通过专用连接发给从库，从库清空旧数据后加载，再继续接收命令流）。

**追问**：复制是同步还是异步？——异步。主库执行完命令就回复客户端，不等待从库确认；所以主从之间总有短暂延迟，故障切换时可能丢失未传播的写入。

### Q46 `replid`、`replid2`、`offset`、`backlog` 是什么关系？

**标准答案**：`replid` 标识一段数据历史，从库握手后继承主库的 `replid`；`offset` 是命令流的全局字节偏移，主库记 `master_repl_offset`，从库记 `slave_repl_offset`，两者之差就是复制延迟；`backlog` 是主库保留的环形缓冲区（`repl-backlog-size` 默认 1 MB），用于部分重同步；`replid2` 是从库被提升为主库时记住的「上一段历史」，用于旧主重连时判断能否部分重同步。

**追问**：`offset` 差很大说明什么？——从库处理不过来或网络拥塞。持续扩大要查从库负载、网络与主库写入速率。

### Q47 部分重同步的触发条件是什么？怎么验证？

**标准答案**：需要两个条件同时满足：`replid` 匹配，且从库缺失的那段 offset 仍在主库 backlog 里。本机实测用 `CLIENT KILL TYPE replica` 断开复制连接、写入 200 KB 后让从库重连，主库日志出现 `Partial resynchronization request from 127.0.0.1:6400 accepted. Sending 0 bytes of backlog starting from offset 2401836`，从库偏移量直接追平。

**追问**：怎么让它退化成全量？——断开时间足够长、写入量超过 backlog，或者改变 `replid`（比如执行 `REPLICAOF NO ONE`）。

### Q48 从库执行 `REPLICAOF NO ONE` 之后再连回原主，为什么变成全量重同步？

**标准答案**：因为 `REPLICAOF NO ONE` 会让从库生成新的 `replid`。它再连回原主时带着新 id，原主日志报 `Partial resynchronization not accepted: Replication ID mismatch`，只能全量。本机第一次尝试时就撞上了这个现象。正确做法是走故障切换语义：新主把自己的旧 id 记进 `replid2`，旧主以从身份连新主时双方能认出同一段历史。

**追问**：`replid2` 的具体作用是什么？——让「被提升的从库」与「降级的旧主」互相识别，避免不必要的全量同步。本机实测旧主连新主后 `master_replid` 与 `master_replid2` 都正确对上，连接状态 `up`。

### Q49 无盘复制是什么？`repl-diskless-load` 有哪些取值？

**标准答案**：`repl-diskless-sync` 默认 yes，主库不把 RDB 落盘，而是边生成边通过 socket 发给从库，省一次磁盘写入；本机日志里能看到 `Full resync requested by replica ... (rdb-channel)` 与 `Starting BGSAVE for SYNC with target: replicas sockets`。`repl-diskless-load` 默认 disabled，从库不使用无盘加载；可选值还有 `swapdb` 与 8.6 新增的 `flushdb`，区别在于加载期间是保留旧数据供读还是清空。

**追问**：`repl-diskless-sync-delay` 为什么默认 5 秒？——等更多从库连上来一起同步，避免为每个从库各 fork 一次。

### Q50 从库是只读的吗？断开主库后还能读吗？

**标准答案**：`replica-read-only` 默认 yes，写命令返回 `READONLY You can't write against a read only replica.`。`replica-serve-stale-data` 默认 yes，主从断开期间从库继续用旧数据响应读请求；设成 no 则报错。是否允许陈旧读取决于业务对一致性的要求。

**追问**：为什么默认只读？——从库写入不会传播回主库，会造成主从不一致；除了一些运维脚本，业务不应写从库。

### Q51 复制延迟怎么看？

**标准答案**：主库 `INFO REPLICATION` 的 `master_repl_offset` 减去从库的 `slave_repl_offset`，得到尚未同步的字节数；`slave0` 行里的 `lag` 是从库汇报的延迟秒数。本机实测写入 20 个键后主从偏移量都是 744，`lag` 为 0。也可以用 `INFO STATS` 的 `master_repl_offset` 配合监控采集。

**追问**：延迟高会影响什么？——读写分离时读到旧数据；故障切换时丢失更多未传播写入； Sentinel 的选主会比较 offset，延迟大的从库不容易被选中。

### Q52 复制场景下 `maxmemory` 应该怎么设？

**标准答案**：主从都要设，并留出余量。复制缓冲区、backlog、客户端缓冲区不算在数据集里，但计入内存占用；主库达到 `maxmemory` 后如果策略是 `noeviction` 会拒绝写入，如果策略会淘汰键，淘汰命令也会传播到从库。官方文档建议在开启复制或持久化时给 `maxmemory` 留余量。

**追问**：从库的内存为什么可能比主库高？——从库要维护输入缓冲区、backlog，重写或全量同步期间还有临时缓冲；如果从库规格低于主库，容易出现内存先到上限。

## 7 哨兵

### Q53 哨兵解决什么问题？它和主从复制是什么关系？

**标准答案**：主从复制只提供数据副本，不解决「主库挂了谁来顶上」。哨兵是一组独立进程，负责监控主库、判断下线、选举领导者、执行故障转移，并把新主地址告诉客户端。哨兵不承担数据流量，只做协调。

**追问**：没有哨兵的主从能高可用吗？——不能自动切换，需要人工介入或客户端自己实现切换逻辑；哨兵把这套流程标准化了。

### Q54 `quorum` 和「多数派」是一回事吗？

**标准答案**：不是。`quorum` 只用于判定客观下线：达到这个数量的哨兵都认为主库不可达，才标记 odown。真正执行故障转移需要某个哨兵被**多数派**哨兵投票选为领导者，这一步用的是类似 Raft 的投票过程。官方文档明确区分这两层，并因此不推荐只部署两个哨兵。

**追问**：5 个哨兵、quorum 设成 2 会怎样？——2 个认为下线就能标记 odown，但选领导者仍需要至少 3 票（多数派）。检测门槛低、执行门槛高，这是两套独立的判断。

### Q55 主观下线与客观下线怎么区分？`down-after-milliseconds` 控制什么？

**标准答案**：主观下线（sdown）是单个哨兵在 `down-after-milliseconds` 内没收到有效回复，自己认为对方下线；客观下线（odown）是达到 quorum 的哨兵都这么认为。本机实测 3 个哨兵、quorum 2、`down-after-milliseconds 3000`，停主库后日志依次出现 `+sdown master`、`+odown master ... #quorum 3/2`。

**追问**：`down-after-milliseconds` 设得太小或太大会怎样？——太小容易误判（网络抖动就切换），太大会拉长故障检测时间；要根据网络质量与业务容忍度调。

### Q56 一次故障转移的实际过程是怎样的？`config-epoch` 是干什么的？

**标准答案**：本机实测的事件链是 `+sdown master` → `+new-epoch 1` → `+vote-for-leader` → `+odown #quorum 3/2` → `+config-update-from sentinel` → `+switch-master mymaster 127.0.0.1 6399 127.0.0.1 6400` → `+slave slave 127.0.0.1:6399 ...`。从 sdown 到 switch-master 约半秒。`config-epoch` 是配置纪元，用于区分不同故障转移产生的配置版本，纪元更大的配置胜出，防止旧配置覆盖新配置。

**追问**：`parallel-syncs` 与 `failover-timeout` 分别控制什么？——前者是故障转移后同时向新主同步的从库数量（默认 1），后者是一次故障转移的总超时。

### Q57 客户端应该怎么使用哨兵？

**标准答案**：不要把主库地址写死。连任意一个哨兵，调用 `SENTINEL GET-MASTER-ADDR-BY-NAME` 获取当前主库，或者订阅 `+switch-master` 事件感知切换；用 `SENTINEL SENTINELS` 获取其它哨兵地址做容灾；`SENTINEL REPLICAS` 与 `SENTINEL MASTER` 可以拿到从库列表与主库详情（含 `num-slaves`、`num-other-sentinels`、`config-epoch`）。

**追问**：哨兵自己挂了怎么办？——哨兵是多实例部署，客户端应缓存多个哨兵地址并轮询；只要还有一个哨兵存活，就能拿到当前主库信息。

### Q58 手动执行 `SENTINEL FAILOVER` 什么时候会失败？

**标准答案**：没有健康的从库时会失败。本机在自动故障转移刚完成后立刻执行手动 failover，日志出现 `+failover-state-select-slave` 紧接着 `-failover-abort-no-good-slave`，因为当时唯一的从库（原主）刚被转为从库、还没完成同步。手动切换要挑从库健康、复制正常的时候做。

**追问**：怎么判断从库是否「健康」？——看 `master_link_status` 是否为 up、`slave_repl_offset` 是否接近主库、`master_last_io_seconds_ago` 是否足够小。

## 8 集群

### Q59 Redis Cluster 为什么是 16384 个槽？槽怎么计算？

**标准答案**：键到槽的映射是 `CRC16(key) mod 16384`，用 CRC16 输出的 14 位。选 16384 是因为心跳包需要携带槽位图，16384 个槽用 2 KB 就能表示，节点多时开销可接受。槽是集群的基本单位：每个主节点负责一部分，数据不跨节点移动（除非 reshard）。

**追问**：集群最多能有多少主节点？——理论上限 16384，实际受心跳与网络开销限制，官方建议远小于这个数。

### Q60 hash tag 是什么？空标签怎么处理？

**标准答案**：键名里第一个 `{` 到第一个 `}` 之间的内容会被当作哈希输入，其余部分忽略，这样可以让相关键落在同一槽，支持多键操作。本机实测 `{user:1000}.profile`、`{user:1000}.cart`、`user:1000` 的槽都是 1649，`user:2000` 是 7597。空花括号不生效：`{}a` 的槽是 10875，`{a}` 是 15495，`{{a}}` 是 10276。

**追问**：hash tag 会导致数据倾斜吗？——会。同一个 tag 下的键都在同一槽，如果某个用户的数据量特别大，就会造成槽倾斜；设计时要避免热点 tag。

### Q61 `MOVED` 和 `ASK` 有什么区别？

**标准答案**：客户端向不负责该槽的节点发命令会收到 `MOVED slot ip:port`，表示槽已经**永久**迁走，客户端应当更新本地槽映射并改连新节点。`ASK` 出现在槽正在迁移时，表示这个键暂时在目标节点，客户端只对这一次请求跟随重定向，不要更新映射。本机实测在 7001 上 `SET k1 v1` 返回 `MOVED 12706 127.0.0.1:7003`，加 `-c` 后自动跟随。

**追问**：客户端不处理重定向会怎样？——直接拿到错误响应，业务失败；主流客户端库都实现了重定向处理，但自研客户端必须自己处理。

### Q62 集群总线是什么？端口怎么分配？

**标准答案**：节点之间通过集群总线通信，端口是服务端口加 10000（本机 7001 到 7006 对应 17001 到 17006）。总线用二进制协议与 gossip 传播节点状态、槽分配、故障信息，也用于故障转移时的投票。8.12 起 `cluster-bus-port-protected-mode` 默认启用，如果没配 TLS 又没有显式确认，节点会拒绝启动，报错说明集群总线端口未认证。

**追问**：为什么要在意这个默认值？——集群总线如果被未授权节点接入，对方就能冒充节点、干扰槽分配与故障判断；生产环境应当配 TLS，实验环境才显式关闭保护。

### Q63 集群的故障检测与故障转移是怎样的？

**标准答案**：分两级：`pfail` 是单个节点认为对方超时（疑似下线），`fail` 是多数主节点都认为它下线。判定超时的参数是 `cluster-node-timeout`。主节点被标记 fail 后，它的某个从库发起选举，获得多数主节点投票后提升为新主。本机实测停掉 7001 后 `CLUSTER INFO` 显示 `cluster_state:fail`、`cluster_slots_fail:5461`，7001 被标记 `master,fail`；几秒后 7006 提升接管 `0-5460`，`cluster_current_epoch` 从 6 变成 7。

**追问**：旧主恢复后会怎样？——自动成为新主的从库。本机重启 7001 后它的 `role` 变成 slave、`master_port` 是 7006，说明集群自己完成了改配。

### Q64 集群下多键操作有什么限制？

**标准答案**：多键命令要求所有键落在同一槽，否则报 `CROSSSLOT Keys in request don't hash to the same slot`。本机实测 `MGET key:1 key:2 key:3` 报错，`MSET {u:1}.a 1 {u:1}.b 2` 成功；`EVAL` 传两个不同槽的键也报同样的错。事务里的多条命令同样要求同槽。解决办法是用 hash tag 把相关键放进同一槽。

**追问**：事务在集群下还有别的限制吗？——`WATCH` 的键与事务涉及的键必须同槽；跨槽事务无法保证原子性。

### Q65 为什么少数派分区不可用？

**标准答案**：故障转移需要多数主节点投票，被隔离在少数派一侧的节点既凑不齐选票，也无法确认集群状态；为了避免脑裂造成数据丢失，少数派一侧会停止接受写入，客户端收到 `CLUSTERDOWN` 类错误。官方文档明确说明：少数派侧集群不可用，多数派侧在 `NODE_TIMEOUT` 加几秒后恢复。

**追问**：这样设计牺牲了什么？——牺牲了少数派侧的可用性，换取一致性。如果业务更看重可用性，需要在客户端做降级与重试。

### Q66 8.x 的集群有哪些变化？

**标准答案**：8.4 引入原子槽迁移（Atomic Slot Migration），通过 `CLUSTER MIGRATION` 把槽与数据一次性迁走，消除迁移期间的短暂不可用；8.12 加了 `CLUSTER MIGRATION STATUS` 报告快照与增量两阶段进度。`redis-cli --cluster reshard` 与 `rebalance` 在 8.10 之后默认走服务端原子迁移。安全默认值方面，8.12 要求集群总线要么配 TLS、要么显式确认未认证风险。

**追问**：原子槽迁移解决了什么老问题？——传统 reshard 期间部分键已经迁走、部分还在，客户端会收到 `ASK`，迁移窗口内可能出现短暂不可用；原子迁移把整个槽作为一次操作完成。

## 9 客户端、事务与脚本

### Q67 RESP2 与 RESP3 的区别是什么？

**标准答案**：RESP2 用行首字节区分类型（`+` 简单字符串、`-` 错误、`:` 整数、`$` 批量字符串、`*` 数组）。RESP3 增加了映射（`%`）、集合（`~`）、推送（`>`）、双精度（`,`）、布尔（`#`）、大数（`(`）等类型，并把服务端主动消息统一成 push 类型。客户端用 `HELLO 3` 协商。

**追问**：RESP3 的 push 类型解决了什么问题？——把订阅通知这类「服务端主动发来的消息」与普通响应区分开，客户端可以在同一条连接上处理响应与推送，不必靠位置猜。

### Q68 `HELLO` 命令是做什么的？`CLIENT SETINFO` 有什么用？

**标准答案**：`HELLO [protover]` 用于协商协议版本并返回服务端信息。本机 `HELLO 3` 返回 `server`、`version`（8.12.2）、`proto`（3）、`id`、`mode`、`role`、`modules` 等字段。`CLIENT SETINFO lib-name <name> lib-ver <ver>` 让客户端把自己登记到服务端，`CLIENT LIST` 与 `INFO` 里能看到，便于排查是哪个客户端库在打满服务端。

**追问**：不协商会怎样？——默认用 RESP2，功能上够用，但拿不到 push 类型与更丰富的回复结构。

### Q69 管道（pipeline）为什么能提速？实测数据怎么解读？

**标准答案**：Redis 是请求-响应模型，网络往返是主要开销；管道把多条命令一次发出、一次读回，把 N 次往返压成 1 次。本机实测 1000 条 `GET` 用管道耗时 73 毫秒；200 条命令逐条调用（每次新建客户端）耗时 11111 毫秒。后一个数字包含容器进程启动开销，不等于 Redis 真实延迟；`redis-benchmark` 在本机给出 `SET` 约 18 万次每秒、`GET` 约 22 万次每秒，p50 约 0.11 毫秒，这才是可信基线。

**追问**：管道有大小限制吗？——服务端会占用输出缓冲区，一次塞太多可能触发客户端输出缓冲区限制；建议分批，每批几百到几千条。

### Q70 Redis 事务会回滚吗？编译期错误和运行期错误有什么区别？

**标准答案**：不回滚。`MULTI` 开启队列，命令依次入队返回 `QUEUED`，`EXEC` 一次性按顺序执行。编译期错误（比如未知命令）在入队时就报错，`EXEC` 返回 `EXECABORT`，整个队列都不执行；运行期错误（比如对字符串 `INCR`）在 `EXEC` 时报错，但队列里其它命令照常执行。本机实测 `INCR s1` 报错后 `SET s2`、`SET s3` 仍然成功。

**追问**：为什么 Redis 不做回滚？——官方理由是事务里的错误通常是编程错误，回滚不能避免它，反而会让正常路径变慢；需要条件执行就用 `WATCH`。

### Q71 `WATCH` 的语义是什么？

**标准答案**：乐观锁。从 `WATCH key` 到 `EXEC` 期间，如果键被其它客户端修改，`EXEC` 返回 nil，事务不执行。本机实测 A 客户端 `WATCH tx` 后停顿 1 秒，B 客户端把 `tx` 改成 42，A 再 `MULTI`、`SET tx 100`、`EXEC`，结果 `EXEC` 返回空，`tx` 仍是 42。

**追问**：`WATCH` 之后一定要 `MULTI` 吗？——是的，`WATCH` 只是监视，真正的条件执行靠 `MULTI`/`EXEC`；`DISCARD` 会取消监视并清空队列。

### Q72 Lua 脚本的原子性怎么理解？会回滚吗？

**标准答案**：脚本在服务端原子执行，执行期间不插入其它命令，所以不会出现「执行到一半被别的命令插入」的问题。但它**不回滚**：脚本执行到一半报错，前面已经执行的写入会保留。本机实测先 `SET non_int_key notint`，再执行包含 `SET a2 1` 与 `INCR non_int_key` 的脚本，命令报错，但 `EXISTS a2` 返回 1。

**追问**：脚本里能执行写命令吗？——默认可以；标记为只读的脚本（`EVAL_RO` 或 Functions 里的 `no-writes` 标志）可以在从库执行。

### Q73 `SCRIPT LOAD` 与 Functions 有什么区别？

**标准答案**：`SCRIPT LOAD` 把脚本缓存起来返回 SHA1，之后用 `EVALSHA` 调用，省掉传输脚本的带宽，但脚本缓存不持久化，重启后要重新加载。Functions 是脚本的上层封装：把一组函数打包成库，用 `FUNCTION LOAD` 加载、`FCALL` 调用，库会持久化到 RDB 与 AOF，重启后不需要重新加载。本机实测加载 `mylib` 后 `FCALL myfunc 1 fkey argval` 返回 `fkey:argval`。

**追问**：什么时候用 Functions 而不是 EVAL？——需要长期复用、版本化管理、重启后自动可用时用 Functions；临时一次性逻辑用 EVAL 更轻。

### Q74 集群下的发布订阅是什么语义？

**标准答案**：全节点广播。任一节点 `PUBLISH`，消息会转发到所有节点，订阅端在哪个节点都能收到。代价是广播开销，节点多、频道多时要谨慎。本机实测在一个节点发布，另一个节点订阅成功收到。

**追问**：集群下订阅有槽限制吗？——没有，频道不按槽划分；这也是它和键空间操作的重要区别。

## 10 内存淘汰与观测

### Q75 Redis 有哪些淘汰策略？`volatile-*` 在什么情况下会退化？

**标准答案**：8.12 有 10 种：`noeviction`、`allkeys-lru`、`allkeys-lfu`、`allkeys-random`、`allkeys-lrm`、`volatile-lru`、`volatile-lfu`、`volatile-random`、`volatile-ttl`、`volatile-lrm`。`volatile-*` 只在设了过期时间的键里选淘汰对象，如果没有任何键带 TTL，行为等同于 `noeviction`，写命令直接报 OOM。本机实测 `volatile-lru` 下两个无 TTL 的大键占满内存后，带 TTL 的写入直接 OOM。

**追问**：`noeviction` 是默认值吗？——是。它的语义是「不淘汰，写入报错」，适合把 Redis 当持久数据库用的场景。

### Q76 Redis 的 LRU 是精确的吗？`maxmemory-samples` 控制什么？

**标准答案**：不是精确 LRU，而是采样近似：每次需要淘汰时随机采 `maxmemory-samples` 个键（默认 5），淘汰其中空闲最久的。采样数越大越接近真实 LRU，CPU 开销也越大。本机实测 `allkeys-lru` 下采样数 5 时 `evicted_keys` 为 19307，调成 10 后继续写入增长到 20002。

**追问**：为什么不做精确 LRU？——精确 LRU 需要维护全局链表，每次访问都要移动节点，开销大；采样近似在多数场景下已经足够接近。

### Q77 LFU 是怎么实现的？`OBJECT FREQ` 与 `OBJECT IDLETIME` 为什么互斥？

**标准答案**：LFU 用概率计数器（Morris counter）估计访问频率，并用衰减让「过去很热」的键逐渐降温。`lfu-log-factor`（默认 10）控制计数增长速度，`lfu-decay-time`（默认 1，单位分钟）控制衰减周期。`OBJECT FREQ` 只在 LFU 策略生效时才记录，LRU 策略下会报 `ERR An LFU maxmemory policy is not selected`；`OBJECT IDLETIME` 反之，在 LFU 策略下报 `ERR An LFU maxmemory policy is selected, idle time not tracked`。

**追问**：策略切换后数据会立刻准吗？——不会，报错信息里就提示了「switching between policies at runtime LRU and LFU data will take some time to adjust」，需要一段时间重新积累。

### Q78 LRM（8.6）与 BLESS（8.12）分别解决什么问题？

**标准答案**：LRM（Least Recently Modified）只在写操作时更新时间戳，读操作不影响，适合「读很多但写很少」的数据——这类数据在 LRU 下会被误判为热数据而长期占内存。本机实测 `allkeys-lrm` 下四个 2 MB 键写满 8 MB 后，被重写过的 `m1` 存活，较早写入的 `m2` 被淘汰。BLESS 用来保护指定键不被淘汰：`BLESS SET key NO-EVICT` 加保护，`BLESS GET` 查询，`BLESS SCAN` 迭代，`BLESS CLEAR` 解除。本机实测受保护的键在写满内存后仍然存活。

**追问**：BLESS 适合保护什么？——基础配置、限流规则、字典数据这类一旦被淘汰就会引发故障的键；但保护过多会让淘汰失效，导致内存压力转移到写入报错上。

### Q79 `mem_fragmentation_ratio` 应该怎么解读？

**标准答案**：它是 `used_memory_rss / used_memory`，大于 1 表示进程占用的物理内存比 Redis 自己统计的多，可能来自分配器碎片、复制缓冲区、客户端缓冲区或内存未归还。它混入了多种因素，不能直接等同于「碎片率」。更准确的是结合 `allocator_frag_ratio`、`allocator_rss_ratio`、`rss_overhead_ratio` 一起看，必要时用 `MEMORY DOCTOR` 与 `MEMORY STATS` 分项定位。本机一次压力测试后该比值到 8.11，但 `allocator_frag_ratio` 只有 1.04，说明碎片主要不在分配器。

**追问**：`MEMORY PURGE` 能释放内存吗？——它让分配器尝试归还内存给操作系统，效果取决于分配器实现与碎片状况，不是每次都明显。

### Q80 慢日志、延迟监控、SCAN、HOTKEYS 各适合什么场景？

**标准答案**：慢日志（`SLOWLOG GET`）记录超过阈值的命令，8.12 在第八个字段新增命令 CPU 时间，用来区分「真的算得慢」和「被挤占 CPU 才慢」；延迟监控（`LATENCY LATEST`、`LATENCY DOCTOR`）记录超过阈值的事件，适合发现主线程卡顿；`SCAN` 是生产环境替代 `KEYS` 的游标遍历，保证「遍历期间一直存在的键一定被返回」；`HOTKEYS`（8.6）用于检测热点键，`HOTKEYS START METRICS 1 CPU` 开始采集，`HOTKEYS GET` 返回采样信息。

**追问**：本机 10 万键下 `KEYS` 与 `SCAN` 差别大吗？——实测都在几十毫秒内，因为键数量不大、机器空闲；但 `KEYS` 是 O(N) 阻塞，键到千万级或主线程忙时会被放大，生产环境仍然应该用 `SCAN`。

## 实战复盘

（由用户补充：每场面试后把答不上来的点、被追问到的细节、实际项目里踩过的坑写在这里。）

