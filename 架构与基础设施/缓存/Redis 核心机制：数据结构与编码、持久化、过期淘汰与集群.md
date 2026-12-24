---
uid: 2026-12-24-0001
title: Redis 核心机制：数据结构与编码、持久化、过期淘汰与集群
type: concept
domain: 架构与基础设施
stack: redis
topic: 缓存/核心机制
status: seed
created: 2026-12-24
updated: 2026-12-24
source:
  - 用户指派：自检清单阶段二 P0「Redis：数据结构与底层编码、持久化、过期与淘汰、集群与哨兵」（2026-12-24 选定专题并确认新建 架构与基础设施/缓存/ 目录）
  - 本机实测环境：Docker 镜像 redis:8-alpine，Redis server v=8.12.2，jemalloc-5.3.0，epoll，Linux 7.3.6-16-omarchy x86_64；实测分七批进行（编码、过期淘汰、持久化、复制、哨兵、集群、客户端与诊断），关键结果汇总在本文第 14 节；脚本与原始输出当时保存在临时目录 /tmp/redislab/，该目录为临时文件，不随库提交
  - 官方文档仓库 redis/docs（2026-12-21 提交）https://github.com/redis/docs
  - 版本更新概览 https://github.com/redis/docs/blob/main/content/develop/whats-new/_index.md
  - Redis 8.12 新特性 https://github.com/redis/docs/blob/main/content/develop/whats-new/8-12.md
  - Redis 8.10 新特性 https://github.com/redis/docs/blob/main/content/develop/whats-new/8-10.md
  - Redis 8.8 新特性 https://github.com/redis/docs/blob/main/content/develop/whats-new/8-8.md
  - Redis 8.6 新特性 https://github.com/redis/docs/blob/main/content/develop/whats-new/8-6.md
  - Redis 8.4 新特性 https://github.com/redis/docs/blob/main/content/develop/whats-new/8-4.md
  - Redis 8.2 新特性 https://github.com/redis/docs/blob/main/content/develop/whats-new/8-2.md
  - Redis 8.0 新特性 https://github.com/redis/docs/blob/main/content/develop/whats-new/8-0.md
  - 键空间与过期语义 https://github.com/redis/docs/blob/main/content/develop/using-commands/keyspace.md
  - 键淘汰策略 https://github.com/redis/docs/blob/main/content/develop/reference/eviction/index.md
  - 持久化 https://github.com/redis/docs/blob/main/content/operate/oss_and_stack/management/persistence.md
  - 复制 https://github.com/redis/docs/blob/main/content/operate/oss_and_stack/management/replication.md
  - 哨兵 https://github.com/redis/docs/blob/main/content/operate/oss_and_stack/management/sentinel.md
  - 协议规范 https://github.com/redis/docs/blob/main/content/develop/reference/protocol-spec.md
  - Redis Cluster 规范（redis-doc 仓库版本，2025-06 停更前）https://github.com/redis/redis-doc/blob/master/docs/reference/cluster-spec.md
  - Redis Cluster 教程（redis-doc 仓库版本）https://github.com/redis/redis-doc/blob/master/docs/management/scaling.md
  - 编码常量与对象模型 https://github.com/redis/redis/blob/8.12.2/src/object.h
  - 对象创建与编码转换 https://github.com/redis/redis/blob/8.12.2/src/object.c
  - 有序集合编码与 B+ 树转换 https://github.com/redis/redis/blob/8.12.2/src/t_zset.c
  - 有序集合 B+ 树实现 https://github.com/redis/redis/blob/8.12.2/src/zset_btree.c
  - 哈希与 compact hash 模板 https://github.com/redis/redis/blob/8.12.2/src/t_hash.c
  - 集合编码 https://github.com/redis/redis/blob/8.12.2/src/t_set.c
  - 列表与 quicklist https://github.com/redis/redis/blob/8.12.2/src/t_list.c
  - Stream 实现 https://github.com/redis/redis/blob/8.12.2/src/t_stream.c
  - Array 类型实现（8.8 新增）https://github.com/redis/redis/blob/8.12.2/src/t_array.c
  - 位图与 Roaring https://github.com/redis/redis/blob/8.12.2/src/bitops.c
  - Roaring 位图实现 https://github.com/redis/redis/blob/8.12.2/src/bitroar.c
  - 配置项定义与默认值 https://github.com/redis/redis/blob/8.12.2/src/config.c
  - 淘汰实现 https://github.com/redis/redis/blob/8.12.2/src/evict.c
  - 过期实现 https://github.com/redis/redis/blob/8.12.2/src/expire.c
  - 复制实现 https://github.com/redis/redis/blob/8.12.2/src/replication.c
  - 哨兵实现 https://github.com/redis/redis/blob/8.12.2/src/sentinel.c
  - 集群实现 https://github.com/redis/redis/blob/8.12.2/src/cluster.c
  - 集群协议实现 https://github.com/redis/redis/blob/8.12.2/src/cluster_legacy.c
  - 默认配置文件 https://github.com/redis/redis/blob/8.12.2/redis.conf
  - zset B+ 树引入 PR https://github.com/redis/redis/pull/15635
  - 8.12.0 发布说明 https://github.com/redis/redis/releases/tag/8.12.0
  - 8.12.2 发布说明 https://github.com/redis/redis/releases/tag/8.12.2
  - 命令参考：OBJECT ENCODING https://github.com/redis/docs/blob/main/content/commands/object-encoding.md
  - 命令参考：MEMORY USAGE https://github.com/redis/docs/blob/main/content/commands/memory-usage.md
  - 命令参考：BLESS https://github.com/redis/docs/blob/main/content/commands/bless.md
  - 命令参考：HOTKEYS https://github.com/redis/docs/blob/main/content/commands/hotkeys.md
  - 命令参考：BACKUP https://github.com/redis/docs/blob/main/content/commands/backup.md
related:
  - "[[Redis 核心机制：数据结构与编码、持久化、过期淘汰与集群（面试题）]]"
  - "[[SQL 优化与执行计划]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/架构与基础设施
  - stack/redis
  - type/concept
  - status/seed
---

# Redis 核心机制：数据结构与编码、持久化、过期淘汰与集群

> 本文以 Redis 8.12.2 为基准，按「对象与编码 → 过期 → 持久化 → 复制 → 哨兵 → 集群 → 客户端 → 内存与淘汰 → 观测」的顺序组织。所有结论都标注了版本，8.x 的新机制单独标出，避免把旧版本的印象当成当前行为。

## 1. 边界、版本坐标与本机实测环境

### 1.1 这篇笔记覆盖什么

Redis 的知识可以切成三层：**数据结构层**（对象、编码、底层容器）、**单机机制层**（过期、持久化、内存与淘汰、事件循环）、**分布式层**（复制、哨兵、集群）。本文按这三层展开，每层都落到「机制是什么、边界在哪、怎么观测」。不展开的内容：Redis 查询引擎（Search）、JSON、Time Series、概率类型与向量集的内部实现，这些属于统一发行版里的模块能力，和「核心机制」是两条线；本文只在涉及编码与命令族时点到为止。

写作基准是 Redis 8.12.2。选它不是因为它最新，而是因为 8.x 这条版本线把**编码体系**改得比较多：有序集合换了 B+ 树编码、哈希多了紧凑模板、位图多了 Roaring、集合多了成员级过期。这些变化直接影响「Redis 的数据结构到底怎么存」这个问题的答案，用 7.x 的记忆回答会出错。

### 1.2 8.x 的版本坐标

Redis 从 8.0 起采用「统一发行」：原本拆成 Redis Stack 的模块（Search、JSON、Time Series、概率类型等）并入同一个发行包，不再有 `redis-stack` 与 `redis` 之分。8.0 于 2025 年上半年发布，同时把许可证改为三选一（RSALv2 / SSPLv1 / AGPLv3）。此后每个季度一个 minor 版本，形成 8.0 → 8.2 → 8.4 → 8.6 → 8.8 → 8.10 → 8.12 的节奏，各 minor 分支并行维护补丁版本。

| 版本 | 时间 | 与本专题相关的要点 |
|---|---|---|
| 8.0 | 2025 年上半年 | 统一发行；向量集 beta；命令执行与复制性能优化 |
| 8.2 | 2025 年 | Stream 生命周期命令（XDELEX、XACKDEL）；位图新操作；每槽用量指标 |
| 8.4 | 2025 年末 | 原子槽迁移（CLUSTER MIGRATION）；DELEX、DIGEST；MSETEX；SET 的比较并交换扩展 |
| 8.6 | 2026 年一季度 | 新淘汰策略 `volatile-lrm` 与 `allkeys-lrm`；HOTKEYS 命令；Stream 幂等；哈希与有序集合内存优化；`cluster-slot-stats-enabled`、`key-memory-histograms` |
| 8.8 | 2026 年二季度 | 新 Array 数据结构；INCREX 限流器；哈希字段级通知；XNACK |
| 8.10 | 2026 年三季度 | Compact hashes（哈希模板）与 HIMPORT；BACKUP 命令；LMOVEM、BLMOVEM；SUNIONCARD、SDIFFCARD |
| 8.12 | 2026-11-22（8.12.0） | zset 的 B+ 树编码（PR 15635）；Roaring 位图与 BITRANGEINTARRAY；集合成员级过期（SEXPIRE 系列）；ZMOVE；BLESS 驱逐保护；SLOWLOG 的 CPU 时间字段；`tls-groups` |

这张表里的日期来自官方 whats-new 页面与 GitHub Releases：8.12.0 发布于 2026-11-22，8.12.2 发布于 2026-12-08；其余 minor 只标到季度，因为官方文档按季度归档，精确到日的发布日期以 GitHub Releases 页面为准。

### 1.3 本机实测环境

所有实测都在同一台机器上完成：Docker 镜像 `redis:8-alpine`，服务端 `Redis server v=8.12.2`，分配器 `jemalloc-5.3.0`，多路复用 `epoll`，宿主内核 Linux 7.3.6-16-omarchy。单机测试用 host 网络的 6399 端口，从库 6400，哨兵 26379 到 26381，集群节点 7001 到 7006。数据目录挂在 `/tmp/redislab/data`，所以 RDB、AOF 与备份文件都可以直接在宿主机上查看。

需要提前说明一个测量偏差：本文在比较「逐条调用」与「管道」时，逐条调用走的是每次 `docker exec` 起新客户端，单次开销里包含了容器进程启动，不等于 Redis 的真实往返延迟。真实的单命令延迟以 `redis-benchmark` 与 `latencystats` 为准。

### 1.4 一个贯穿全文的例子

后面每讲一个机制，都用同一组业务对象举例：用户会话（字符串，带 TTL）、用户资料（哈希）、待处理队列（列表）、标签集合（集合）、排行榜（有序集合）、事件流（Stream）。它们的共同点是「小对象、数量多、读写频繁」，恰好覆盖 Redis 编码选择的主要分叉。

## 2. 对象模型与编码体系

### 2.1 每个值都是一个 redisObject

Redis 不直接把值交给底层数据结构，而是包成 `redisObject`：记录类型（`type`）、编码（`encoding`）、引用计数（`refcount`）、LRU 时钟或 LFU 计数（`lru`）和一个指向真实数据的指针（`ptr`）。这样做的直接好处是**同一个类型可以有多套实现**：集合元素全是整数时用 intset，一旦混入字符串就换成 listpack 或哈希表，而命令层完全不用关心这件事。

类型是「用户看到的种类」，编码是「实际存储的实现」。`TYPE` 回答前者，`OBJECT ENCODING` 回答后者。8.12.2 的 `object.h` 里登记了这些编码：

| 编码常量 | 字符串名 | 用途 |
|---|---|---|
| `OBJ_ENCODING_RAW` | `raw` | 普通 SDS 字符串 |
| `OBJ_ENCODING_INT` | `int` | 可用 long 表示的整数 |
| `OBJ_ENCODING_EMBSTR` | `embstr` | 与对象头连续分配的短字符串 |
| `OBJ_ENCODING_HT` | `hashtable` | 哈希表（哈希、集合的大编码） |
| `OBJ_ENCODING_LISTPACK` | `listpack` | 紧凑列表包（哈希、集合、有序集合、列表节点） |
| `OBJ_ENCODING_LISTPACK_EX` | `listpackex` | 带元数据的 listpack，用于哈希字段级 TTL |
| `OBJ_ENCODING_QUICKLIST` | `quicklist` | listpack 组成的双向链表 |
| `OBJ_ENCODING_INTSET` | `intset` | 有序整数集合 |
| `OBJ_ENCODING_SKIPLIST` | `skiplist` | 跳表（有序集合的传统大编码） |
| `OBJ_ENCODING_BTREE` | `btree` | 打包的 B+ 树（8.12 起有序集合的大编码） |
| `OBJ_ENCODING_STREAM` | `stream` | 基数树加 listpack 的消息流 |
| `OBJ_ENCODING_SLICED_ARRAY` | `sliced-array` | 稀疏数组（8.8 起的 Array 类型） |
| `OBJ_ENCODING_TMPL_LP` | `template-listpack` | 共享字段名模板的紧凑哈希（8.10 起） |
| `OBJ_ENCODING_TMPL_ARRAY` | `template-array` | 共享模板、值存 SDS 数组（8.10 起） |
| `OBJ_ENCODING_BITMAP_ROARING` | `bitmap-roaring` | Roaring 位图（8.12 起） |
| `OBJ_ENCODING_ZIPMAP` / `OBJ_ENCODING_LINKEDLIST` | 无 | 已废弃的旧编码，源码注释写明 "No longer used" |

这张表本身就说明了一件事：**Redis 的「类型」远比「数据结构」稳定**。七种基本类型十年没变，编码却从 ziplist 时代一路演进到 listpack、quicklist、B+ 树、紧凑模板。面试里问「Redis 的底层结构」，问的其实是编码，而编码是带版本的。

### 2.2 编码选择的基本规则

编码选择遵循三条规则，理解这三条比背阈值更有用。

第一，**先看能不能用更省的表示**。字符串先判断能否表示为整数，能就用 `int`；长度不超过 44 字节就用 `embstr`，对象头与字符串一次分配；否则用 `raw`。集合先判断元素是否全是整数且数量未超 `set-max-intset-entries`，是就用 `intset`。

第二，**超过阈值就升级，升级不可逆**。哈希的元素数超过 `hash-max-listpack-entries`（默认 512）或某个值长度超过 `hash-max-listpack-value`（默认 64），就从 `listpack` 转成 `hashtable`；即使后来删到只剩一个字段，也不会退回 `listpack`。有序集合、集合同理。这条规则的工程含义是：**阈值只在对象创建和增长时生效，调低阈值不会让已有对象重新编码**。

第三，**新编码优先服务「省内存」而不是「省 CPU」**。8.10 的紧凑哈希把重复字段名抽成共享模板，8.12 的 B+ 树把有序集合的大编码从「跳表加哈希表」换成「打包 B+ 树」，出发点都是内存与缓存友好，代价是某些范围操作的实现更复杂。

```mermaid
flowchart TD
    A[命令写入一个值] --> B{类型是什么}
    B -->|字符串| C{能否表示为整数}
    C -->|能| D[int]
    C -->|否| E{长度 <= 44}
    E -->|是| F[embstr]
    E -->|否| G[raw]
    B -->|哈希| H{元素数 <= 512 且值 <= 64}
    H -->|是| I[listpack]
    H -->|否| J[hashtable]
    B -->|有序集合| K{元素数 <= 128 且成员 <= 64}
    K -->|是| L[listpack]
    K -->|否| M[btree 8.12 起默认]
    B -->|集合| N{全整数且数量 <= 512}
    N -->|是| O[intset]
    N -->|否| P{数量 <= 128 且成员 <= 64}
    P -->|是| Q[listpack]
    P -->|否| R[hashtable]

    classDef small fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a
    classDef big fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    classDef decide fill:#fef9c3,stroke:#a16207,color:#713f12
    class D,F,I,L,O,Q small
    class G,J,M,R big
    class B,C,E,H,K,N,P decide
```

### 2.3 观测编码的三种手段

`OBJECT ENCODING key` 最直接，返回上表里的字符串名。`MEMORY USAGE key` 返回这个键的近似内存占用，默认采样 5 个元素估算聚合类型。`DEBUG OBJECT key` 更底层，给出指针地址、引用计数、序列化长度、LRU 时钟与空闲秒数，但需要服务端开启调试命令（本机容器用 `--enable-debug-command yes` 启动，否则返回 `ERR DEBUG command not allowed`）。生产环境通常不开调试命令，所以前两个命令才是日常手段。

本机实测（8.12.2，默认阈值）：

| 操作 | `OBJECT ENCODING` | `MEMORY USAGE` |
|---|---|---|
| `SET k_int 12345` | `int` | 24 |
| `SET k_embstr hello` | `embstr` | 43 |
| `SET k_raw`（200 个字符） | `raw` | 248 |
| `HSET h1 f1 v1` | `listpack` | — |
| `HSET h1 f1 v1 f2 v2 f3 v3 f4 v4`（阈值调到 3） | `hashtable` | — |
| `SADD s1 1 2 3` | `intset` | — |
| `SADD s1 notanint` | `listpack` | — |
| `ZADD z1 1 a 2 b` | `listpack` | — |
| `ZADD z1 3 c`（阈值调到 3） | `btree` | — |
| `RPUSH l1 a b c` | `listpack` | — |
| `RPUSH l1 d e f`（单节点上限调到 3） | `quicklist` | — |
| `XADD st '*' f v` | `stream` | — |

这张表里最值得注意的是最后一行的 `stream` 与有序集合的 `btree`：前者说明 Stream 是独立编码而不是「列表加额外字段」，后者是 8.12 的行为，与 7.x 的 `skiplist` 不同。

## 3. 字符串与 SDS

### 3.1 三种字符串编码

字符串是 Redis 里唯一会被其它四种类型当作「元素」复用的类型：哈希的字段名与值、集合的成员、有序集合的成员、列表的元素，存进去的都是字符串对象。所以字符串编码的效率会被放大。

`int` 编码把整数直接存在 `ptr` 字段里，不需要额外分配。能共享的整数（0 到 9999）在服务启动时预建，多个键引用同一个对象，`OBJECT REFCOUNT` 会大于 1。`embstr` 把 `redisObject` 与 SDS 连续分配在一块内存里，一次 `malloc`、一次 `free`，对短字符串的缓存友好性更好；但它实际上是只读的，任何修改（`APPEND`、`SETRANGE`、`INCR`）都会先把它转成 `raw`。`raw` 则是对象头与 SDS 分开分配。

源码里的常量是 `OBJ_ENCODING_EMBSTR_SIZE_LIMIT`，值为 44，`object.c` 的注释解释了为什么选这个数：让最大的 embstr 对象仍然落在 jemalloc 的 64 字节 size class 里。但**常量不等于实际边界**。本机在 8.12.2 上逐长度实测：1、20、30、38 字节都是 `embstr`，39 字节开始就是 `raw`。差异来自 8.x 的键值对象合并分配——键名、值对象头与 SDS 头部一起计算后，39 字节的值已经挤不进 64 字节的 size class，于是直接走 `raw`。所以背「44」只能当来源说明，判断某个值到底用哪种编码，仍要 `OBJECT ENCODING` 实测。

### 3.2 SDS 做了什么

Redis 自己实现的字符串叫 SDS（Simple Dynamic String），而不是直接用 C 字符串。它解决四件事。

**二进制安全**：SDS 用长度字段而不是 `\0` 判断结尾，所以值里可以包含任意字节，图片、序列化结果都能存。

**O(1) 取长度**：长度存在头部，`STRLEN` 不需要遍历。

**减少重分配**：头部记录已分配容量与已用长度，追加时按策略扩容，避免每次 `APPEND` 都重新分配。

**头部按长度分级**：`sdshdr5`、`sdshdr8`、`sdshdr16`、`sdshdr32`、`sdshdr64` 分别用不同大小的长度与分配字段，短字符串只占几字节头部。这是 Redis 在小对象上省内存的典型手法，和 listpack 的压缩思路一脉相承。

### 3.3 字符串的常见用法与边界

字符串能表达的东西比「一段文本」多得多：缓存序列化后的 JSON、计数器（`INCR`/`INCRBY`）、分布式锁的持有者标识、位图（`SETBIT`/`GETBIT`，底层仍是字符串）。边界也要清楚：单个值上限 512 MB；`INCR` 要求值能解析为 64 位有符号整数，否则报 `ERR value is not an integer or out of range`；`SET` 默认会清除原有 TTL，需要保留时必须显式写 `KEEPTTL`，本机实测 `SET k3 v3new` 之后 `TTL k3` 从 100 变成 -1，加上 `KEEPTTL` 才保持。

## 4. 集合类型的编码与内存

### 4.1 列表：listpack 到 quicklist

列表的小编码是 `listpack`，元素连续存放、没有指针开销；超过 `list-max-listpack-size` 就转成 `quicklist`——一个双向链表，每个节点仍是一个 listpack。默认值是 `-2`，含义是「每个节点最多 8 KB」，负数表示按字节而不是元素数限制。`list-compress-depth` 控制中间节点是否用 LZF 压缩，默认 0 表示不压缩。

这个设计是在两种极端之间取折中：纯链表每个元素都要单独分配、指针开销大；纯数组在两端插入删除要搬移数据。quicklist 把两者拼起来，节点内连续、节点间用链表串联，两端操作只影响首尾节点。

### 4.2 哈希：listpack、listpackex 与紧凑模板

哈希的小编码是 `listpack`，字段名与值交替存放。给字段设置过期时间（`HEXPIRE` 系列，7.4 起）会把编码变成 `listpackex`——同样是 listpack，但每个条目带上了过期时间元数据。本机实测：`HSET h1 f1 v1 f2 v2` 得到 `listpack`，执行 `HEXPIRE h1 100 FIELDS 1 f1` 后变成 `listpackex`；字段过期后再看，整个键因为最后一个字段过期而被删除（`HLEN` 为 0，`OBJECT ENCODING` 返回空）。

8.10 引入的紧凑哈希是另一种思路：如果大量哈希拥有**完全相同的字段名集合**，字段名就没必要在每个键里重复存。Redis 把字段名抽成一个共享模板，键里只存模板 ID 和值。两个编码分别对应「值能塞进 listpack」的 `template-listpack` 和「值较大、存成 SDS 数组」的 `template-array`。

模板不是默认开启的。相关配置默认都是 0：`hash-min-template-entries`、`hash-max-template-entries` 控制启用模板的字段数区间，`hash-rdb-load-min-template-entries`、`hash-rdb-load-max-template-entries`、`hash-rdb-load-template-disassembly-threshold` 控制从 RDB 加载时的转换。本机把区间设成 4 到 8 之后，两个同字段集的 4 字段哈希都变成了 `template-listpack`，`INFO STATS` 里 `hash_templates` 为 1、`hash_template_keys` 为 2，`INFO MEMORY` 里 `used_memory_hash_templates` 为 1440；把某个值改成 100 字节后，该键转成 `template-array`；字段数超过上限（9 个字段）则回落到普通 `listpack`。`MEMORY USAGE` 报告的是「键自身内存加模板内存的分摊」，所以模板化后的单键内存会比朴素计算更小。

`HIMPORT` 是配套的批量导入命令，用来高吞吐地写入紧凑哈希。

### 4.3 集合：intset、listpack 与哈希表

集合的编码选择最讲究「元素类型」。全是整数且数量不超过 `set-max-intset-entries`（默认 512）时用 `intset`，一个有序整数数组，二分查找；混入非整数元素后，如果数量与元素长度都在 `set-max-listpack-entries`（默认 128）和 `set-max-listpack-value`（默认 64）之内，用 `listpack`；否则用 `hashtable`。

本机实测有一个容易误判的点：把 `set-max-intset-entries` 调到 3，再往全是整数的集合里加第 4 个元素，结果直接是 `hashtable` 而不是 `listpack`。原因是 intset 溢出后的转换路径不保证经过 listpack，具体走哪条分支由当时的配置与元素决定。所以「intset 之后一定是 listpack」这句话不成立，正确说法是「intset 只在全是整数时使用，溢出后按剩余配置决定」。

### 4.4 有序集合：listpack、B+ 树与跳表

有序集合的小编码是 `listpack`，按分数与成员排序存放。超过 `zset-max-listpack-entries`（默认 128）或成员长度超过 `zset-max-listpack-value`（默认 64）时，8.12 之前转成 `skiplist`（跳表加哈希表），8.12 起默认转成 `btree`。

B+ 树编码由 PR 15635「Reduce large sorted set memory with a packed B+ tree」引入，随 8.12.0 于 2026-11-22 发布。源码 `object.h` 对它的注释是 "Sorted set as a packed B+ tree"。它同时维护两套索引：一套按分数有序的叶子序列，用于范围查询与排名；一套成员到分数的索引，用于 `ZSCORE` 这类点查。`zset_btree.c` 里还能看到为迭代器、主动碎片整理和预留容量准备的接口，说明它不是临时方案。

跳表编码仍然存在：`zsetConvert` 支持在 listpack、skiplist、btree 三者之间转换，RDB 加载旧数据、某些聚合操作和 `SORT` 的路径都可能落到 skiplist。8.12 的更新说明里还有一条相关修复：`SORT` 与 `SORT_RO` 不再把 listpack 编码的有序集合转成 B+ 树，避免无谓的内存增长。所以准确的说法是「8.12 起大编码默认是 B+ 树，跳表仍在源码中并用于特定路径」，而不是「跳表被删除了」。

### 4.5 Stream：基数树加 listpack

Stream 的编码名就是 `stream`，底层是**基数树（rax）加 listpack**：每个 Stream 有一个 rax，key 是消息 ID，value 是一个 listpack 节点，节点里 packed 若干条消息。`stream-node-max-entries`（默认 100）与 `stream-node-max-bytes`（默认 4096）控制单个节点的大小。

本机实测 `XINFO STREAM` 能看到 `radix-tree-keys`、`radix-tree-nodes`、`last-generated-id`、`max-deleted-entry-id`、`entries-added`、`recorded-first-entry-id`、`groups` 等字段；把 `stream-node-max-entries` 调到 2 之后连续写 4 条消息，`radix-tree-keys` 变成 2、`radix-tree-nodes` 变成 4，说明节点确实在按阈值分裂。消费者组、PEL 这些状态挂在 Stream 对象上，不进 rax。

### 4.6 位图、HyperLogLog、地理坐标与新类型

位图底层是字符串，`SETBIT` 在字符串上做位操作，编码仍是 `raw`。8.12 起，开启 `bitmap-default-roaring`（默认关闭）后，新建位图可以用 `bitmap-roaring` 编码，即 Roaring 位图；配套命令 `BITRANGEINTARRAY` 返回某范围内被置位的偏移。`bitops.c` 里还有一条限制：`bitmap_default_roaring` 只在非副本节点上生效，主库或者带 `masterhost` 的节点不会启用，避免主从编码不一致。

HyperLogLog 用固定大小的稀疏与稠密表示，`PFADD` 少量元素后 `OBJECT ENCODING` 仍是 `raw`（它的编码名不单独暴露）。地理坐标用有序集合存经纬度的 geohash 分值，`GEOADD` 之后 `ZSCORE` 能直接取到分值，说明它复用了 zset。

8.8 新增的 Array 类型是独立的一等类型（`OBJ_ARRAY`），编码名 `sliced-array`，命令族以 `AR` 开头（`ARSET`、`ARGET`、`ARINSERT`、`ARLEN`、`ARSCAN`、`ARING` 等）。它面向「有序、可下标访问」的集合，和列表的区别是支持按区间与稀疏语义访问。本文只做命令族盘点，不展开其内部稀疏数组的实现细节。

```mermaid
stateDiagram-v2
    [*] --> listpack: 创建小对象
    listpack --> listpackex: HEXPIRE 设置字段 TTL
    listpackex --> listpack: 字段 TTL 被清除且无其他字段带 TTL
    listpack --> hashtable: 元素数或值长度超阈值
    listpack --> template_listpack: 启用模板且字段集重复
    template_listpack --> template_array: 值超过 listpack 限制
    hashtable --> [*]: 不可逆
    template_array --> [*]: 不可逆

    classDef small fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a
    classDef mid fill:#dcfce7,stroke:#15803d,color:#14532d
    classDef big fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    class listpack small
    class listpackex mid
    class template_listpack mid
    class hashtable big
    class template_array big
```

## 5. 过期机制

### 5.1 过期时间存的是绝对时间

Redis 为每个键记录的是**到期的绝对时间戳**（毫秒精度），而不是「还剩多久」。这带来两个重要性质：过期信息可以随 RDB 与 AOF 持久化，也可以随复制传播；Redis 停机期间时间照常流逝，重启后那些「在停机期间本该过期」的键会被立即判定为过期。

`TTL` 与 `PTTL` 返回剩余时间，`EXPIRETIME` 与 `PEXPIRETIME` 返回绝对时间戳。两个特殊返回值要记牢：`-1` 表示键存在但没有过期时间，`-2` 表示键不存在。本机实测 `SET k3 v3` 后 `TTL` 是 -1，`EXPIRE k3 100` 后是 100，`SET k3 v3new` 覆盖值之后又回到 -1，只有写 `SET k3 v3keep KEEPTTL` 才保留。

### 5.2 惰性删除与定期删除

过期键不会在到期那一瞬间被删除，而是靠两种机制配合。

**惰性删除**：客户端访问某个键时，服务器先判断它是否过期，过期就删除并返回不存在。好处是零额外开销，坏处是再也没人访问的过期键会一直占着内存。

**定期删除**：服务器在事件循环里周期性抽样 expires 字典，删除其中已过期的键。触发频率由 `hz` 控制（默认 10，即每秒 10 次），每次投入的工作量由 `active-expire-effort` 控制（默认 1，范围 1 到 10）。`INFO STATS` 里的 `expired_keys_active` 记录定期删除的数量，`expired_stale_perc` 估计已过期但仍未删除的比例，`expired_time_cap_reached_count` 记录定期删除因为时间上限而提前结束的次数，`expire_cycle_cpu_milliseconds` 记录累计 CPU 时间。

本机实测（200000 个键，其中 100000 个设为 2 秒后过期，`hz` 调到 1 以放大观测效果）：

| 时间点 | `dbsize` | `expired_keys` | `expired_stale_perc` | `expire_cycle_cpu_milliseconds` |
|---|---|---|---|---|
| 立即 | 200000 | 0 | 0.00 | 0 |
| 1 秒后 | 200000 | 0 | 0.00 | 0 |
| 3 秒后（effort=1） | 101471 | 98529 | 5.00 | 38 |
| 7 秒后（effort=1） | 100000 | 100000 | 9.96 | 39 |
| 3 秒后（effort=4，另一次运行） | 100144 | 199856（累计） | 13.91 | 78 |

这组数据说明三件事：过期清理是渐进的，不是到期瞬间完成；`effort` 越大清理越快，CPU 时间也越多；`expired_stale_perc` 是「估计还有多少没清」的比例，会随采样波动。

### 5.3 字段级过期与成员级过期

哈希的字段可以单独设置过期时间：`HEXPIRE`、`HPEXPIRE`、`HEXPIREAT`、`HEXPIRETIME`、`HTTL`、`HPTTL`、`HPERSIST`。设置后编码变成 `listpackex`。当哈希的最后一个字段过期被删除时，整个键会被删除。

集合的成员级过期是 8.12 的新能力：`SEXPIRE`、`SPEXPIRE`、`SEXPIREAT`、`SPEXPIREAT`、`STTL`、`SPTTL`、`SEXPIRETIME`、`SPEXPIRETIME`、`SPERSIST`。本机实测 `SADD s1 a b c` 得到 `listpack`，`SEXPIRE s1 100 MEMBERS 1 a` 之后编码变成 `listpackex`；把成员 b 设为 1 秒过期，2 秒后 `SMEMBERS` 只剩 a 和 c，`SCARD` 变成 2。

这两类「子键过期」把过期粒度从键下沉到字段与成员，适合「一行记录里某些列有时效」的场景，避免为了给一个字段设 TTL 而拆成多个键。代价是编码升级（`listpackex`）与额外的元数据开销，字段很多时内存收益要具体测算。

### 5.4 复制中的过期键

主从架构下，过期键的处理有一条容易忽略的规则：**从库不会主动删除过期键，而是等主库传播删除命令**；但从库在读取时会判断键是否过期，过期就返回不存在。这样设计是为了保证主从数据最终一致，同时避免从库因为时钟偏差提前删除数据。

本机实测：主库 `SET ex_key v EX 1`，从库能读到 `v`；2 秒后主库与从库的 `EXISTS` 都返回 0，`TTL` 返回 -2。这说明主库的定期删除触发了删除，并把删除命令传播给了从库。

### 5.5 键空间通知

`notify-keyspace-events` 控制是否发布键空间事件。常用字符：`E` 发布事件通知（`__keyevent@<db>__:<event>`），`K` 发布键空间通知（`__keyspace@<db>__:<key>`），`A` 表示 `g$xyzels` 的别名（通用命令、字符串、列表、集合、有序集合、哈希、过期、淘汰），`d` 与 `h` 分别是 DEL 与 HSET 类事件，`n` 是新键事件，`m` 是 miss 事件。本机把配置设成 `Ex` 后订阅 `__keyevent@0__:expired`，设置一个 100 毫秒过期的键，收到了 `pmessage` 与键名。

通知是「发后即忘」的：订阅端不在线就收不到，也不会重放。它适合失效缓存、统计等辅助场景，不适合当作可靠消息队列。

```mermaid
stateDiagram-v2
    [*] --> alive: SET k v EX 100
    alive --> expired: 到达绝对过期时间
    expired --> gone: 惰性删除（被访问）
    expired --> gone: 定期删除（activeExpireCycle）
    expired --> stale: 无人访问且未被采样到
    stale --> gone: 下次采样命中
    alive --> gone: DEL / FLUSHALL / 淘汰

    classDef ok fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a
    classDef warn fill:#fef9c3,stroke:#a16207,color:#713f12
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    class alive ok
    class expired,stale warn
    class gone bad
```

## 6. RDB 快照

### 6.1 生成方式与写时复制

RDB 是某一时刻的内存快照。`SAVE` 同步生成，阻塞主线程；`BGSAVE` fork 出子进程，由子进程把数据写到临时文件，完成后原子替换旧文件。fork 采用写时复制：子进程共享父进程的内存页，父进程修改某页时才复制那一页。所以 BGSAVE 的代价主要是两块：fork 本身的停顿（与内存大小相关），以及复制被修改页带来的内存放大。

`INFO PERSISTENCE` 里的 `rdb_last_cow_size` 记录最近一次 BGSAVE 期间复制的字节数，`rdb_saves` 是成功次数，`rdb_last_bgsave_time_sec` 是耗时，`rdb_last_bgsave_status` 是结果。本机实测 50000 个键的 BGSAVE 用时 0 秒，`rdb_last_cow_size` 为 438272 字节。

自动保存由 `save` 配置控制，格式是「秒数 变更次数」，可以有多条。本机容器的默认值是 `3600 1 300 100 60 10000`，含义是 1 小时内至少 1 次变更、5 分钟内至少 100 次、1 分钟内至少 10000 次变更就触发 BGSAVE。`stop-writes-on-bgsave-error` 默认 yes，BGSAVE 失败后拒绝写入，避免用户以为数据已经落盘。

### 6.2 RDB 文件长什么样

RDB 文件以 `REDIS` 开头，后跟四位版本号。本机实测头部是 `REDIS0017`，即 RDB 版本 17；文件尾部有校验和。`rdbcompression` 默认 yes，对字符串做 LZF 压缩；`rdbchecksum` 默认 yes，写入 CRC64 校验。`DEBUG RELOAD` 会用当前 RDB 重新加载数据，常用于验证快照可用性。

`DUMP` 与 `RESTORE` 是键级别的序列化。`DUMP key` 返回该键的二进制 payload，`RESTORE key ttl payload` 把它写回。本机实测一个短字符串的 payload 是 34 字节，`RESTORE` 之后能正常 `GET`。要注意 `redis-cli` 在输出二进制 payload 时会追加换行符，直接拿去 `RESTORE` 会报 `ERR DUMP payload version or checksum are wrong`；正确做法是去掉尾部换行，或者用 `redis-cli -x` 从标准输入读取 payload。非法 payload 的报错也是同一句，所以看到这个错要先怀疑传输环节，而不是数据本身。

### 6.3 RDB 的取舍

官方文档把 RDB 的优点概括为「父进程只负责 fork，不做磁盘 I/O」，缺点是「fork 在数据集大时可能造成毫秒到秒级的停顿，且两次快照之间的写入会丢失」。这两句话决定了 RDB 的定位：**适合做备份与全量同步的载体，不适合单独承担持久化**。

## 7. AOF 与多部分 AOF

### 7.1 三种 fsync 策略

AOF 记录的是**写命令**而不是数据本身。命令执行后被追加到 AOF 缓冲区，再按策略落盘。三种策略的差别就是「什么时候 fsync」。

`appendfsync always`：每次写入后都 fsync。官方文档强调，命令是在一批命令（可能来自多个客户端或一个管道）执行完之后才追加并 fsync，所以一次写入对应一次 fsync，而不是每个客户端命令一次。最安全，也最慢。

`appendfsync everysec`：每秒 fsync 一次。性能接近纯 RDB，故障时最多丢 1 秒数据。这是默认值，也是绝大多数场景的选择。

`appendfsync no`：从不主动 fsync，交给操作系统。Linux 通常每 30 秒刷一次，具体取决于内核参数。最快，最不安全。

### 7.2 多部分 AOF 的结构

Redis 7.0 起，AOF 不再是单个文件，而是拆成三部分放在独立目录里。

**base 文件**：记录最近一次重写完成时的数据集，至多一个。

**incremental 文件**：记录 base 之后累积的写命令，可以有多个。

**manifest 文件**：记录当前生效的 base 与 incr 文件名、序号与类型。

本机实测（8.12.2，`CONFIG SET appendonly yes` 后）目录里出现三个文件：`appendonly.aof.1.base.rdb`、`appendonly.aof.1.incr.aof`、`appendonly.aof.manifest`。manifest 的内容是两行：

```
file appendonly.aof.1.base.rdb seq 1 type b
file appendonly.aof.1.incr.aof seq 1 type i startoffset 0
```

`type b` 表示 base，`type i` 表示增量。base 文件以 `REDIS0017` 开头，说明它是 RDB 格式——这就是 `aof-use-rdb-preamble`（默认 yes）的效果：base 用 RDB 存，加载快、体积小；关掉之后 base 变成纯 AOF 命令流，本机实测文件名变成 `appendonly.aof.3.base.aof`，头部不再是 `REDIS`。

### 7.3 重写是怎么发生的

AOF 会越写越大，因为里面记录的是命令而不是状态：同一个计数器被加了一百次，AOF 里就有一百条 `INCR`。重写（rewrite）的做法是 fork 子进程，按当前内存数据生成一份新的 base，期间父进程继续把新写入追加到一个**新开的 incr 文件**，子进程完成后用临时 manifest 原子替换旧 manifest，再清理旧 base 与不再需要的 incr。

触发条件由 `auto-aof-rewrite-percentage`（默认 100）与 `auto-aof-rewrite-min-size`（默认 64 MB）共同决定：当前 AOF 大小超过上次重写后大小的百分比阈值，且不小于最小体积，就触发后台重写。`BGREWRITEAOF` 可以手动触发。

本机实测 `BGREWRITEAOF` 之后，目录里出现 `appendonly.aof.2.base.rdb` 与新的 `appendonly.aof.2.incr.aof`，manifest 的序号从 1 变成 2，旧文件被清理。`INFO PERSISTENCE` 里 `aof_rewrites` 从 1 变成 2，`aof_base_size` 与 `aof_current_size` 更新。

```mermaid
sequenceDiagram
    autonumber
    participant C as 客户端
    participant M as 主进程
    participant K as 子进程
    participant D as 磁盘

    C->>M: 写命令
    M->>D: 追加到当前 incr 文件
    M->>M: 触发重写（体积阈值或 BGREWRITEAOF）
    M->>K: fork()
    M->>D: 新开一个 incr 文件继续写
    K->>D: 写新 base 文件
    K-->>M: 完成
    M->>D: 临时 manifest 原子替换旧 manifest
    M->>D: 清理旧 base 与多余 incr
    M-->>C: 继续服务
```

### 7.4 加载优先级与截断处理

当 RDB 与 AOF 同时存在时，Redis 优先加载 AOF。本机实测：先 `BGSAVE` 生成 `dump.rdb`，再以 `--appendonly yes` 重启，启动日志显示 `DB loaded from base file appendonly.aof.3.base.aof`、`DB loaded from incr file appendonly.aof.3.incr.aof`，`INFO PERSISTENCE` 里 `rdb_last_load_keys_loaded` 为 0，说明 RDB 根本没被读。原因是 AOF 通常比 RDB 更新，优先 AOF 能减少丢失。

AOF 文件尾部可能因为宕机而不完整。`aof-load-truncated` 默认 yes，Redis 会截掉尾部不完整的那条命令并继续加载，同时在日志里给出警告；设成 no 则直接拒绝启动。官方文档给出的修复路径是：备份 AOF，用 `redis-check-aof --fix` 修复。这个工具在镜像里随服务端一起提供。

### 7.5 BACKUP：基于多部分 AOF 的节点侧备份

8.10 新增 `BACKUP` 命令，把「备份」做成了服务端能力，底层依赖多部分 AOF 的结构。本机实测完整流程：

`BACKUP STATUS` 初始是 `idle`；`BACKUP START` 之后变成 `incrementing`，此时备份目录开始累积 base 与 incr；`BACKUP SEAL` 把当前状态冻结成 `sealed`；`BACKUP LIST` 列出被固定的文件，本机是 `/data/backupdir/appendonly.aof.4.base.rdb`、`appendonly.aof.4.incr.aof` 与 `appendonly.aof.manifest`；`BACKUP CLEANUP` 删掉文件并回到 `idle`。还有 `BACKUP ABORT` 用于取消尚未 seal 的备份。

备份目录由 `backupdirname` 指定（默认 `backupdir`），`backup-sealed-ttl` 控制 sealed 备份的保留时间。这套流程的价值在于：备份期间服务不中断，seal 之后得到的是一个自洽的、可直接用于恢复的 AOF 快照集合。

## 8. 主从复制

### 8.1 复制的三种工作方式

Redis 复制是异步的。主库把写命令转换成协议文本传播给从库，从库回放命令，从而保持数据一致。官方文档把复制过程概括成三步：连接正常时命令传播；连接断开后尝试部分重同步；部分重同步不可行时退化为全量重同步。

**命令传播**：主库记录一个全局偏移量 `master_repl_offset`，每传播一个命令就增加相应字节数；从库记录自己已处理的 `slave_repl_offset`。两者的差就是复制延迟的字节数。本机实测写入 20 个键之后主从偏移量都是 744，`slave0` 的 `lag` 为 0。

**部分重同步**：从库重连时用 `PSYNC` 带上自己记住的 `replid` 与 `offset`。如果主库的 backlog（默认 `repl-backlog-size` 1 MB）里还保留着从库缺失的那段命令流，就只补发这一段。本机实测用 `CLIENT KILL TYPE replica` 断开复制连接、写入 200 KB 之后再让从库重连，主库日志出现 `Partial resynchronization request from 127.0.0.1:6400 accepted. Sending 0 bytes of backlog starting from offset 2401836`，从库的偏移量直接追平。

**全量重同步**：主库 fork 出子进程生成 RDB，通过专用连接（rdb-channel）发给从库，从库清空旧数据后加载，再继续接收命令流。本机日志里能看到 `Full resync requested by replica 127.0.0.1:6400 (rdb-channel)`、`Starting BGSAVE for SYNC with target: replicas sockets`、`BGSAVE done, 50007 keys saved`。

### 8.2 replication ID 为什么有两个

每个主库有一个 `replid`，代表「这份数据的历史」。从库握手后继承主库的 `replid`。当从库被提升为主库（`REPLICAOF NO ONE`）时，它会生成新的 `replid`，同时把旧的 `replid` 记进 `replid2`。

这个设计的意义在故障切换时体现：旧主恢复后想以从库身份重新加入，它记住的是旧 `replid`；新主的 `replid2` 恰好记录了这个旧值，于是双方能认出「我们属于同一段历史」，可以走部分重同步而不是全量。本机实测完整验证了这条链路：从库执行 `REPLICAOF NO ONE` 后 `master_replid` 变成 `f388...`、`master_replid2` 是原主的 `3aa99...`；旧主执行 `REPLICAOF 127.0.0.1 6400` 后，`master_replid` 变成 `f388...`、`master_replid2` 仍是 `3aa99...`，连接状态 `up`。

反过来，如果从库执行 `REPLICAOF NO ONE` 之后再直接连回原主，日志会报 `Partial resynchronization not accepted: Replication ID mismatch`，然后退化成全量重同步。本机第一次尝试时就撞上了这个现象。

### 8.3 无盘复制与只读

`repl-diskless-sync` 默认 yes，主库不把 RDB 落盘，而是边生成边通过 socket 发给从库，省掉一次磁盘写入。`repl-diskless-load` 默认 disabled，从库不使用无盘加载；可选值还包括 `swapdb` 与 8.6 新增的 `flushdb`，区别在于加载期间是保留旧数据供读还是清空。`repl-diskless-sync-delay` 默认 5 秒，目的是等更多从库连上来一起同步，避免为每个从库各 fork 一次。

从库默认只读：`replica-read-only` 默认 yes，写命令返回 `READONLY You can't write against a read only replica.`。`replica-serve-stale-data` 默认 yes，主从断开期间从库继续用旧数据响应读请求；设成 no 则报错。

### 8.4 复制中的过期与内存淘汰

主库删除过期键、因内存淘汰而删除键，这些动作都会作为命令传播给从库，所以从库的数据会跟着变化。但要注意：`maxmemory` 在主从上要分别设置，从库的输入缓冲区与 backlog 也占内存。官方文档建议在开启复制或持久化时给 `maxmemory` 留出余量，因为复制缓冲区与 AOF 缓冲区不算在数据集里，却被计入内存占用。

```mermaid
stateDiagram-v2
    [*] --> connecting: REPLICAOF host port
    connecting --> full_sync: 无 replid 或 offset 不可用
    connecting --> partial_sync: replid 匹配且 offset 在 backlog 内
    full_sync --> streaming: RDB 传输完成
    partial_sync --> streaming: backlog 补发完成
    streaming --> connecting: 连接断开
    streaming --> promoted: REPLICAOF NO ONE
    promoted --> streaming: 旧主以从身份重连（replid2 匹配）

    classDef sync fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a
    classDef ok fill:#dcfce7,stroke:#15803d,color:#14532d
    classDef warn fill:#fef9c3,stroke:#a16207,color:#713f12
    class connecting sync
    class full_sync,partial_sync sync
    class streaming,ok ok
    class promoted warn
```

## 9. 哨兵

### 9.1 哨兵解决什么问题

主从复制只解决了「数据有副本」，没有解决「主库挂了谁来顶上」。哨兵是一组独立进程，负责监控主库、判断下线、选举领导者、执行故障转移，并把新主地址告诉客户端。

三个概念要分清。**主观下线**（sdown）：单个哨兵在 `down-after-milliseconds` 内没收到主库有效回复，就自己认为它下线了。**客观下线**（odown）：足够多的哨兵（达到 `quorum`）都认为它下线，才标记为客观下线。**领导者选举**：真正执行故障转移需要某个哨兵被多数派哨兵投票选为领导者，这一步用的是类似 Raft 的投票过程，与 quorum 是两件事。

官方文档明确区分了这两层：quorum 只用于「检测失败」，实际 failover 需要「多数哨兵授权」。这也是为什么官方不推荐只部署两个哨兵——quorum 设成 1 时看似能工作，但一旦其中一个哨兵挂掉，就凑不齐多数派。

### 9.2 一次故障转移的实际过程

本机用 3 个哨兵（26379、26380、26381）监控 1 主 1 从，`quorum 2`、`down-after-milliseconds 3000`、`failover-timeout 15000`。停掉主库后，哨兵日志按顺序出现这些事件：

```
+sdown master mymaster 127.0.0.1 6399
+new-epoch 1
+vote-for-leader d6cf58... 1
+odown master mymaster 127.0.0.1 6399 #quorum 3/2
+config-update-from sentinel d6cf58... 127.0.0.1 26381 @ mymaster 127.0.0.1 6399
+switch-master mymaster 127.0.0.1 6399 127.0.0.1 6400
+slave slave 127.0.0.1:6399 127.0.0.1 6399 @ mymaster 127.0.0.1 6400
```

从 `+sdown` 到 `+switch-master` 只用了约半秒。新主的 `master_replid` 变了，`master_replid2` 记下旧主，旧主被登记为新主的从库。`SENTINEL GET-MASTER-ADDR-BY-NAME mymaster` 返回 `127.0.0.1 6400`。

`parallel-syncs` 控制故障转移后同时向新主同步的从库数量，默认 1，调小可以减轻新主压力但拉长整体收敛时间。`failover-timeout` 是一次故障转移的总超时。哨兵还会把当前配置写回自己的配置文件，本机实测 `sentinel.conf` 里被追加了 `myid`、`config-epoch`、`known-replica`、`known-sentinel` 等行，`monitor` 行也被改成新主地址。

### 9.3 客户端该怎么用哨兵

客户端不应该把主库地址写死。正确做法是连任意一个哨兵，调用 `SENTINEL GET-MASTER-ADDR-BY-NAME` 或订阅 `+switch-master` 事件获取当前主库；同时用 `SENTINEL SENTINELS` 获取其它哨兵地址做容灾。`SENTINEL REPLICAS` 与 `SENTINEL MASTER` 可以拿到从库列表与主库详情（包括 `num-slaves`、`num-other-sentinels`、`config-epoch`）。

一个实际坑点：本机在故障转移后立刻执行 `SENTINEL FAILOVER`，日志出现 `+failover-state-select-slave` 紧接着 `-failover-abort-no-good-slave`。原因是此时唯一的从库（原主）刚被转为从库、还没完成同步，哨兵认为没有「好从库」可用。手动故障转移要挑从库健康的时候做。

```mermaid
sequenceDiagram
    autonumber
    participant M as 主库 6399
    participant R as 从库 6400
    participant S1 as 哨兵 1
    participant S2 as 哨兵 2
    participant S3 as 哨兵 3

    S1->>M: PING 超时
    S1->>S1: +sdown master（主观下线）
    S1->>S2: 询问是否也认为下线
    S1->>S3: 询问是否也认为下线
    S2-->>S1: 是
    S3-->>S1: 是
    S1->>S1: +odown（quorum 3/2）
    S1->>S1: +new-epoch 1，发起投票
    S3-->>S1: 当选领导者
    S3->>R: 提升为新主
    R-->>S3: 确认
    S3->>S1: +switch-master 6399 → 6400
    S3->>S2: +switch-master 6399 → 6400
    Note over M,R: 旧主恢复后被登记为从库
```

## 10. Redis Cluster

### 10.1 槽是集群的基本单位

Redis Cluster 把键空间切成 16384 个槽，每个主节点负责一部分。键到槽的映射是 `CRC16(key) mod 16384`，用的是 CRC16 输出的 14 位。选 16384 而不是更大的数，官方文档解释是心跳包需要携带槽位图，16384 个槽用 2 KB 就能表示，节点多时这个开销可以接受。

本机用 `redis-cli --cluster create` 建了 3 主 3 从，输出显示三个主节点分别负责 `0-5460`、`5461-10922`、`10923-16383`，并确认 `All 16384 slots covered`。

**hash tag** 是多键操作的基础：键名里第一个 `{` 到第一个 `}` 之间的内容会被当作哈希输入，其余部分忽略。本机实测 `{user:1000}.profile`、`{user:1000}.cart`、`user:1000` 三个键的槽都是 1649，而 `user:2000` 是 7597。所以同一用户的多个键可以放进同一槽，从而支持 `MGET`、`MSET`、事务与 Lua 中的多键操作。

空花括号的处理有细节：`{}a` 的槽是 10875，`{a}` 是 15495，`{{a}}` 是 10276——空标签不生效，第一个非空 `{...}` 才生效。

### 10.2 MOVED 与 ASK

客户端向不负责该槽的节点发命令，会收到 `MOVED slot ip:port`，含义是「槽已经永久迁走，请改连新节点」。`redis-cli -c` 会自动跟随重定向，不加 `-c` 则直接把错误打印出来。本机实测在 7001 上 `SET k1 v1` 返回 `MOVED 12706 127.0.0.1:7003`，加 `-c` 之后写入成功，`k1` 实际落在 7003。

`ASK` 与 `MOVED` 的区别在于持续性：槽正在迁移时，源节点对尚未迁走的键返回 `ASK`，客户端应当只对这一次请求跟随重定向，不要更新本地槽映射；迁移完成后才返回 `MOVED`。官方文档把这两种重定向称为「redirection errors」，并说明客户端库通常已经封装了处理逻辑。

### 10.3 集群总线与故障转移

节点之间通过集群总线通信，端口是服务端口加 10000（本机是 17001 到 17006）。总线用二进制协议与 gossip 传播节点状态、槽分配、故障信息。

故障检测分两级：`pfail`（疑似下线）是单个节点认为对方超时，`fail` 是多数主节点都认为它下线。判定超时的参数是 `cluster-node-timeout`，本机设成 5000 毫秒。主节点被判 `fail` 后，它的某个从库会发起选举，获得多数主节点投票后提升为新主，整个过程通常在秒级完成。

本机实测停掉 7001 之后，`CLUSTER INFO` 显示 `cluster_state:fail`、`cluster_slots_fail:5461`，7001 被标记 `master,fail`；几秒后 7006 提升为 master 并接管 `0-5460`，`cluster_current_epoch` 从 6 变成 7。重启 7001 后它自动成为 7006 的从库（`role:slave`、`master_port:7006`），说明集群自己完成了「旧主回归」的改配。

集群的可用性边界要记牢：**少数派分区不可用**。因为选举需要多数主节点同意，被隔离在少数派一侧的节点既不能提升从库，也不能接受写入；客户端连到少数派会持续收到 `CLUSTERDOWN` 类错误。

### 10.4 多键操作的限制

跨槽的多键命令会报 `CROSSSLOT Keys in request don't hash to the same slot`。本机实测 `MGET key:1 key:2 key:3` 报错，而 `MSET {u:1}.a 1 {u:1}.b 2` 成功；`EVAL` 传两个不同槽的键也报同样的错。事务里的多条命令同样要求落在同一槽。

发布订阅在集群下是全节点广播：任一节点 `PUBLISH`，消息会转发到所有节点，订阅端在哪个节点都能收到。代价是广播风暴，节点多、频道多时要谨慎。

### 10.5 8.x 的集群变化

8.4 引入**原子槽迁移**（Atomic Slot Migration），通过 `CLUSTER MIGRATION` 把槽与数据一次性迁走，消除迁移期间的短暂不可用；8.12 又加了 `CLUSTER MIGRATION STATUS` 报告快照与增量两个阶段的进度。`redis-cli --cluster reshard` 与 `rebalance` 在 8.10 之后默认走服务端原子迁移。

安全默认值也变了：8.12 启动集群节点时，如果没配 TLS 又没有显式确认，会直接拒绝启动，报错说明 `cluster-bus-port-protected-mode` 已启用但 `tls-cluster` 未启用，集群总线端口未认证。实验环境需要显式写 `--cluster-bus-port-protected-mode no`，生产环境应当配 TLS。本机第一次建集群就是被这个默认值拦住的。

```mermaid
flowchart LR
    subgraph client[客户端]
        C[redis-cli / 客户端库]
    end
    subgraph cluster[集群]
        N1[节点 7001<br/>槽 0-5460]
        N2[节点 7002<br/>槽 5461-10922]
        N3[节点 7003<br/>槽 10923-16383]
    end
    C -->|SET k1| N1
    N1 -->|MOVED 12706| C
    C -->|跟随重定向| N3
    N3 --> N3[写入成功]
    N1 <-->|gossip 总线 17001| N2
    N2 <-->|gossip 总线 17002| N3

    classDef node fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a
    classDef cli fill:#dcfce7,stroke:#15803d,color:#14532d
    classDef err fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    class N1,N2,N3 node
    class C cli
```

## 11. 客户端与协议

### 11.1 RESP2 与 RESP3

Redis 协议叫 RESP。RESP2 用行首字节区分类型：`+` 简单字符串、`-` 错误、`:` 整数、`$` 批量字符串、`*` 数组。RESP3 在此基础上增加了映射（`%`）、集合（`~`）、推送（`>`）、双精度（`,`）、布尔（`#`）、大数（`(`）等类型，并把「订阅通知」这类服务端主动消息统一成 push 类型。

客户端用 `HELLO 3` 协商 RESP3。本机实测返回里包含 `server`、`version`（8.12.2）、`proto`（3）、`id`、`mode`（standalone）、`role`、`modules` 等字段；`HELLO 2` 则返回扁平数组。`CLIENT LIST` 里的 `resp=` 字段能直接看到每个连接用的协议版本。

`CLIENT SETINFO lib-name <name> lib-ver <ver>` 让客户端把自己的名字与版本登记到服务端，`CLIENT LIST` 与 `INFO` 里就能看到，便于排查是哪个客户端库在打满服务端。

### 11.2 管道与批量

Redis 是「请求-响应」模型，网络往返往往是主要开销。管道（pipeline）把多条命令一次性发出，再一次性读回所有响应，把 N 次往返压成 1 次。

本机实测：1000 条 `GET` 用管道一次发送耗时 73 毫秒；同样 200 条命令逐条调用（每次新建客户端）耗时 11111 毫秒。后一个数字被容器进程启动开销放大了，不能当作 Redis 的真实延迟，但它直观展示了「往返次数」的代价。`redis-benchmark` 在本机给出 `SET` 约 18 万次/秒、`GET` 约 22 万次/秒，p50 约 0.11 毫秒，这才是更可信的基线。

`redis-cli --pipe` 是另一种批量方式：把协议文本直接灌进去，适合批量导入。本机 20000 条 `SET` 用 `--pipe` 耗时 85 毫秒，输出 `errors: 0, replies: 20000`。

### 11.3 事务

Redis 事务是「把多条命令排队，然后一次性、按顺序执行」，不提供回滚。

`MULTI` 开启队列，之后的命令返回 `QUEUED`，`EXEC` 一次性执行。本机实测 `MULTI` 里两条 `INCR` 让计数从 1 变到 3。

两类错误要分清。**编译期错误**：命令本身不合法（比如未知命令），在入队时就报错，`EXEC` 会返回 `EXECABORT Transaction discarded because of previous errors.`，整条队列都不执行。本机实测 `MULTI` 里放 `NOSUCHCOMMAND`，后面的 `SET k2 v2` 也没生效。**运行期错误**：命令语法正确但执行失败（比如对字符串 `INCR`），`EXEC` 会返回错误，但队列里其它命令照常执行。本机实测 `INCR s1` 报 `ERR value is not an integer or out of range`，而 `SET s2`、`SET s3` 都成功了。

`WATCH key` 提供乐观锁：从 `WATCH` 到 `EXEC` 期间，如果键被其它客户端修改，`EXEC` 返回 nil。本机实测让 A 客户端 `WATCH tx` 后停顿 1 秒，B 客户端把 `tx` 改成 42，A 再 `MULTI`、`SET tx 100`、`EXEC`，结果 `EXEC` 返回空，`tx` 仍是 42。

`DISCARD` 放弃队列并退出事务状态。

### 11.4 Lua 与 Functions

`EVAL script numkeys key... arg...` 在服务端原子执行脚本。脚本的原子性来自「执行期间不插入其它命令」，但**不提供回滚**：脚本执行到一半报错，前面已经执行的写入会保留。本机实测：先 `SET non_int_key notint`，再执行 `EVAL "redis.call('set','a2','1'); redis.call('incr','non_int_key'); return 1" 0`，命令报错，但 `EXISTS a2` 返回 1。

`SCRIPT LOAD` 把脚本缓存起来并返回 SHA1，之后用 `EVALSHA` 调用，省掉每次传输脚本的带宽。`SCRIPT EXISTS` 检查缓存，`SCRIPT FLUSH` 清空。

Functions 是脚本的上层封装（7.0 起）：把一组函数打包成库，用 `FUNCTION LOAD` 加载、`FCALL` 调用，库持久化在 RDB 与 AOF 里，重启后不需要重新加载。本机实测加载了一个名为 `mylib` 的库，包含 `myfunc` 与标记 `no-writes` 的 `echo`，`FCALL myfunc 1 fkey argval` 返回 `fkey:argval`。`EVAL_RO` 与只读函数可以在从库上执行。

```mermaid
sequenceDiagram
    autonumber
    participant C as 客户端
    participant S as 服务端

    C->>S: HELLO 3
    S-->>C: proto=3, server, role, modules
    C->>S: SUBSCRIBE ch1
    S-->>C: push 类型消息（订阅确认）
    C->>S: GET k
    S-->>C: 批量字符串
    Note over C,S: 另一客户端 PUBLISH ch1
    S-->>C: push 类型消息（频道内容）
```

## 12. 内存管理与淘汰

### 12.1 maxmemory 与策略

`maxmemory` 是数据集的内存上限，默认 0 表示不限制。达到上限后按 `maxmemory-policy` 决定行为。8.12 一共有 10 种取值，`CONFIG SET` 传非法值时会把清单原样报出来：

```
volatile-lru, volatile-lfu, volatile-random, volatile-ttl, volatile-lrm,
allkeys-lru, allkeys-lfu, allkeys-random, allkeys-lrm, noeviction
```

`noeviction` 是默认值：不淘汰，写命令直接报 `OOM command not allowed when used memory > 'maxmemory'.`。本机实测把 `maxmemory` 设成 8 MB、写入两个 3 MB 的值后，第三个写命令与 `SET small v`、`INCR counter` 都返回 OOM。

`allkeys-*` 在所有键里选淘汰对象，`volatile-*` 只在设了过期时间的键里选。官方文档特别提醒：`volatile-*` 在没有任何键带过期时间时，行为等同于 `noeviction`。本机实测 `volatile-lru` 下写入两个无 TTL 的 3 MB 值后，再写带 TTL 的值直接 OOM，而无 TTL 的键仍然存在。

### 12.2 近似 LRU、LFU 与 LRM

Redis 的 LRU 不是精确 LRU，而是**采样近似**：每次需要淘汰时随机采 `maxmemory-samples` 个键（默认 5），淘汰其中空闲最久的。采样数越大越接近真实 LRU，CPU 开销也越大。本机实测 `allkeys-lru` 下 `maxmemory-samples` 为 5 时 `evicted_keys` 为 19307，调成 10 后继续写入，`evicted_keys` 增长到 20002。

LFU 用概率计数器估计访问频率，并用衰减让「过去很热」的键逐渐降温。`lfu-log-factor`（默认 10）控制计数增长速度，`lfu-decay-time`（默认 1，单位分钟）控制衰减周期。`OBJECT FREQ` 能看到计数，但**只有在 LFU 策略生效时才记录**；策略不是 LFU 时执行会报 `ERR An LFU maxmemory policy is not selected`。反过来，`OBJECT IDLETIME` 在 LFU 策略下会报 `ERR An LFU maxmemory policy is selected, idle time not tracked`。两者互斥，这是实际排查时容易踩的点。

LRM（Least Recently Modified）是 8.6 新增的策略，只在**写操作**时更新时间戳，读操作不影响。适合「读很多但写很少」的数据——这类数据在 LRU 下会被误判为热数据而长期占内存。本机实测 `allkeys-lrm` 下，四个 2 MB 的键写满 8 MB 后，被重写过的 `m1` 存活下来，较早写入的 `m2` 被淘汰。

### 12.3 BLESS：把键保护起来

8.12 新增 `BLESS` 命令，用于保护指定键不被淘汰。`BLESS SET key NO-EVICT` 加保护，`BLESS GET key` 查询，`BLESS SCAN cursor NO-EVICT` 迭代受保护的键，`BLESS CLEAR key NO-EVICT` 解除。`INFO STATS` 里的 `blessed_keys` 记录当前受保护的键数量。

本机实测：先写入 3 MB 的 `protected` 并加保护，再 `DEBUG POPULATE 20000` 加三个 3 MB 的值把内存写满，`protected` 仍然存在，`BLESS GET` 返回 `NO-EVICT`，期间 `evicted_keys` 涨到 34647；解除保护后继续写入，`protected` 很快被淘汰。这个能力适合「基础配置、限流规则」这类一旦被淘汰就会引发故障的键。

### 12.4 碎片与内存观测

`INFO MEMORY` 里最容易误读的是 `mem_fragmentation_ratio`。它是 `used_memory_rss / used_memory`，大于 1 表示进程占用的物理内存比 Redis 自己统计的多，通常来自分配器碎片、复制缓冲区或内存未归还。本机在一次压力测试后看到这个比值到 8.11，同时 `allocator_frag_ratio` 只有 1.04、`rss_overhead_ratio` 到 1.75——说明碎片主要不是分配器造成的，而是进程 RSS 与分配器持有内存之间的差。

更准确的字段是 `allocator_allocated`、`allocator_active`、`allocator_resident` 以及 `allocator_frag_ratio`、`allocator_rss_ratio`。`MEMORY DOCTOR` 会给出诊断建议，本机提示「High process RSS overhead」，建议检查 Lua 或模块。`MEMORY STATS` 给出分项，`MEMORY USAGE key` 给出单键估算。`MEMORY PURGE` 可以让分配器尝试归还内存。

异步释放由一组 `lazyfree-lazy-*` 配置控制：`lazyfree-lazy-eviction`、`lazyfree-lazy-expire`、`lazyfree-lazy-server-del`、`lazyfree-lazy-user-del`。默认都是 no，删除大对象时会阻塞主线程；对大集合开启后可以交给后台线程。

```mermaid
flowchart TD
    A[写入命令到达] --> B{used_memory + 本次写入 > maxmemory?}
    B -->|否| C[正常执行]
    B -->|是| D{maxmemory-policy}
    D -->|noeviction| E[返回 OOM 错误]
    D -->|volatile-*| F{存在带 TTL 的键?}
    F -->|否| E
    F -->|是| G[按策略采样并淘汰]
    D -->|allkeys-*| G
    G --> H{被淘汰键是否被 BLESS 保护}
    H -->|是| I[跳过，继续采样]
    H -->|否| J[删除并 evicted_keys+1]
    J --> K{内存仍然超限?}
    K -->|是| G
    K -->|否| L[执行写入]

    classDef normal fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a
    classDef danger fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    classDef decide fill:#fef9c3,stroke:#a16207,color:#713f12
    classDef evict fill:#fae8ff,stroke:#7e22ce,color:#581c87
    class C,L normal
    class E danger
    class B,D,F,H,K decide
    class G,I,J evict
```

## 13. 观测与诊断

### 13.1 INFO 的分区

`INFO` 返回多个分区，8.12 的分区包括 `Server`、`Clients`、`Memory`、`Persistence`、`Threads`、`Stats`、`Replication`、`CPU`、`Hotkeys`、`Modules`、`Errorstats`、`Cluster`、`Keyspace`、`Keysizes`。`INFO commandstats` 按命令统计调用次数、总耗时、平均耗时、被拒绝与失败次数；`INFO latencystats` 给出 p50、p99、p99.9；`INFO errorstats` 按错误类型计数。这三个分区合起来，基本能回答「哪个命令慢、慢在哪个分位、错在哪」。

### 13.2 慢日志与延迟监控

`slowlog-log-slower-than` 控制记录阈值（微秒，默认 10000，即 10 毫秒），`slowlog-max-len` 控制队列长度。`SLOWLOG GET` 返回每条记录，8.12 在第八个字段新增了**命令的 CPU 时间**，用来区分「真的算得慢」和「被别人挤占 CPU 才慢」；配套配置是 `off-cpu-tracking`。

`LATENCY MONITOR` 是另一套机制：`latency-monitor-threshold` 设成 1 毫秒后，超过阈值的事件会被记录，`LATENCY LATEST` 看最近事件，`LATENCY HISTORY` 看历史，`LATENCY DOCTOR` 给诊断建议。本机 `DEBUG SLEEP 0.2` 之后 `LATENCY LATEST` 出现 `command` 事件，耗时 200 毫秒。

### 13.3 SCAN 与 KEYS

`KEYS pattern` 一次性遍历整个键空间，O(N) 且阻塞，生产环境禁止使用。`SCAN cursor MATCH pattern COUNT n` 用游标分批遍历，每次只占一小段时间。

本机在 10 万个键上实测：`redis-cli --scan --count 100` 与 `--count 10000` 都在几十毫秒内完成，`KEYS *` 也只有 0.03 秒。这说明在键数量不大、机器空闲时，阻塞不明显；但键数量到千万级或主线程正在处理大查询时，`KEYS` 的阻塞会被放大。`COUNT` 只是「每次扫描的桶数建议」，不是返回条数上限，实际返回可能多于或少于它。

`SCAN` 的保证是：从遍历开始到结束一直存在的键一定会被返回；遍历期间新增或删除的键不保证。游标返回 0 表示遍历结束。

### 13.4 大键、内存与热点键

`redis-cli --bigkeys` 按类型抽样找最大的键，`--memkeys` 按内存排序，`--keystats`（8.x）给出键大小的分位数分布。本机 `--bigkeys` 输出各类型的数量与平均大小，`--keystats` 给出 21 B、27 B、32 B、40 B 处的累计百分比与均值、标准差。

`HOTKEYS` 是 8.6 的热点键检测：`HOTKEYS START METRICS <1|2> [CPU] [NET]` 开始采集，`HOTKEYS GET` 返回采样信息，`HOTKEYS STOP` 停止，`HOTKEYS RESET` 释放资源。本机实测 `HOTKEYS START METRICS 1 CPU` 之后访问若干键，`HOTKEYS GET` 返回 `tracking-active`、`sample-ratio`、`selected-slots`（0 到 16383）、`all-commands-all-slots-us`、`net-bytes-all-commands-all-slots` 等字段，`INFO HOTKEYS` 里 `hotkeys-tracking-active` 为 1。注意 `METRICS` 的参数是指标数量，只能是 1 或 2，写成 10 会报 `ERR METRICS count must be > 0 and <= 2`。

### 13.5 OBJECT 与 MEMORY 的边界

`OBJECT ENCODING`、`OBJECT REFCOUNT`、`OBJECT IDLETIME`、`OBJECT FREQ` 各自依赖不同的策略：`IDLETIME` 需要 LRU 类策略，`FREQ` 需要 LFU 类策略，两者互斥；策略切换后需要一段时间让数据重新积累。`MEMORY USAGE` 是估算值，聚合类型默认只采样 5 个元素，想更准可以传更大的采样数，但开销也随之上升。

## 14. 本机实测汇总

下表把散落在各节的数据集中起来，便于对照。环境统一为 Redis 8.12.2、jemalloc-5.3.0、Docker host 网络。

| 主题 | 操作 | 观测结果 |
|---|---|---|
| 字符串编码 | `SET` 整数 / 5 字符 / 200 字符 | `int` / `embstr` / `raw`，`MEMORY USAGE` 24 / 43 / 248 |
| 哈希编码 | 1 字段 / 超 `hash-max-listpack-entries` | `listpack` → `hashtable` |
| 哈希字段 TTL | `HEXPIRE` 后 | 编码变 `listpackex`；最后字段过期则键被删 |
| 集合编码 | 全整数 / 混入字符串 | `intset` → `listpack` |
| 有序集合编码 | 超 `zset-max-listpack-entries` | `listpack` → `btree`（8.12 行为） |
| 列表编码 | 超单节点上限 | `listpack` → `quicklist` |
| 紧凑哈希 | 字段数 4 到 8、两个同字段集哈希 | `template-listpack`，`hash_templates=1`、`hash_template_keys=2` |
| 紧凑哈希 | 值改成 100 字节 | `template-array` |
| 紧凑哈希 | 字段数 9（超上限） | 回落 `listpack` |
| 主动过期 | 10 万键 2 秒过期，`hz=1`、effort=1 | 3 秒后清掉 98529，7 秒后清完 |
| 主动过期 | effort=4 复测 | 3 秒后剩余 144 个，CPU 时间 78 毫秒 |
| 集合成员过期 | `SEXPIRE` 成员 1 秒 | 编码 `listpackex`，成员消失，`SCARD` 减 1 |
| noeviction | 8 MB 上限写 3 个 3 MB | 第三个起全部 OOM |
| allkeys-lru | 写满后继续写 | `evicted_keys` 19307 → 20002 |
| volatile-lru | 只有两个无 TTL 大键 | 带 TTL 写入直接 OOM，无 TTL 键存活 |
| allkeys-lrm | 4 个 2 MB 键写满，重写 m1 | m1 存活，m2 被淘汰 |
| BLESS | 保护键后写满内存 | `protected` 存活，`evicted_keys` 34647 |
| RDB | `BGSAVE` 5 万键 | `REDIS0017`，`rdb_last_cow_size` 438272 |
| 多部分 AOF | 开启 AOF | `base.rdb` + `incr.aof` + `manifest`，base 为 RDB 格式 |
| AOF 重写 | `BGREWRITEAOF` | 序号 1 → 2，旧文件清理 |
| AOF 优先加载 | 以 AOF 开启重启 | 日志先读 base 再读 incr，`rdb_last_load_keys_loaded=0` |
| BACKUP | START → SEAL → LIST → CLEANUP | `idle` → `incrementing` → `sealed` → `idle` |
| 部分重同步 | `CLIENT KILL TYPE replica` 后写 200 KB | 日志 `Partial resynchronization ... accepted` |
| replid2 | 从库提升后旧主重连 | 双方 `replid2` 指向同一段历史，连接 `up` |
| 哨兵 | 停主库 | `+sdown` → `+odown #quorum 3/2` → `+switch-master 6399→6400` |
| 集群 | `CLUSTER KEYSLOT` | `{user:1000}` 系列同槽 1649，`user:2000` 为 7597 |
| 集群 | 错节点写入 | `MOVED 12706 127.0.0.1:7003` |
| 集群 | 跨槽 `MGET` | `CROSSSLOT Keys in request don't hash to the same slot` |
| 集群 | 停主节点 7001 | `cluster_slots_fail=5461`，7006 提升接管 `0-5460` |
| 集群 | 重启 7001 | 自动成为 7006 的从库 |
| 管道 | 1000 条 `GET` | 73 毫秒（逐条容器调用 200 条为 11111 毫秒） |
| 批量导入 | 20000 条 `--pipe` | 85 毫秒，`errors: 0` |
| 事务 | `WATCH` 后被他人改写 | `EXEC` 返回空，值保持 42 |
| 事务 | 入队非法命令 | `EXECABORT`，整队不执行 |
| 事务 | 运行期 `INCR` 字符串 | 报错但其余命令生效 |
| 脚本 | 中途报错 | 已写入的键保留，不回滚 |
| Functions | 加载 `mylib` | `FCALL` 返回 `fkey:argval` |
| 慢日志 | `slowlog-log-slower-than 0` | `SLOWLOG GET` 记录命令，8.12 含 CPU 字段 |
| 延迟监控 | `DEBUG SLEEP 0.2` | `LATENCY LATEST` 出现 200 毫秒事件 |
| 热点键 | `HOTKEYS START METRICS 1 CPU` | `HOTKEYS GET` 返回槽范围与采样指标 |

## 15. 常见误解

1. **「Redis 有五种类型，所以有五种底层结构」**。类型与编码是两层概念，同一个类型在不同条件下用不同编码，8.x 还新增了 B+ 树、紧凑模板、Roaring 等编码。
2. **「有序集合底层就是跳表」**。8.12 起大编码默认是打包 B+ 树，跳表仍在源码里用于特定路径；7.x 及以前才是跳表加哈希表。
3. **「intset 溢出后一定变 listpack」**。溢出后走哪条分支取决于当时的配置与元素，实测可能直接到 `hashtable`。
4. **「调低 listpack 阈值能省内存」**。阈值只在对象创建与增长时生效，已有对象不会重新编码；要让它生效需要重建数据。
5. **「过期键到期就立刻消失」**。过期靠惰性删除与定期删除配合，`expired_stale_perc` 就是在度量「还没清掉的比例」。
6. **「从库会自己删过期键」**。从库等主库传播删除，但读取时会判断过期并返回不存在。
7. **`SET` 会保留原来的 TTL****。默认不保留，必须写 `KEEPTTL`。
8. **「AOF 是单个文件」**。7.0 起是多部分 AOF：base、incr、manifest 三类文件放在独立目录。
9. **「开了 AOF 就一定加载 AOF」**。只有以 `appendonly yes` 启动时才优先加载 AOF；以 no 启动时读 RDB。
10. **「`aof-use-rdb-preamble` 只是压缩选项」**。它决定 base 文件是 RDB 格式还是纯命令流，影响加载速度与可读性。
11. **「部分重同步只看 offset」**。还要 `replid` 匹配；`REPLICAOF NO ONE` 会改变 `replid`，之后连回原主只能全量。
12. **「哨兵的 quorum 就是选举票数」**。quorum 只用于判定客观下线，真正执行故障转移需要多数派哨兵投票选领导者。
13. **「两个哨兵够用」**。官方明确不推荐，因为挂掉一个就凑不齐多数派。
14. **「集群下任意键都能多键操作」**。多键必须同槽，跨槽报 `CROSSSLOT`；靠 hash tag 把相关键放进同一槽。
15. **「MOVED 和 ASK 一样处理」**。MOVED 是永久迁移，要更新本地槽映射；ASK 是迁移中的临时重定向，不要更新映射。
16. **「`maxmemory` 到了就一定淘汰」**。`noeviction` 直接报 OOM；`volatile-*` 在没有带 TTL 的键时也等同于 noeviction。
17. **「`OBJECT FREQ` 随时能看」**。只有 LFU 策略生效时才记录频率，LRU 策略下会报错；`OBJECT IDLETIME` 反之。
18. **「`mem_fragmentation_ratio` 高就是内存碎片」**。它混入了复制缓冲区、客户端缓冲区与 RSS 开销，要结合 `allocator_frag_ratio`、`rss_overhead_ratio` 一起看。
19. **「事务会回滚」**。运行期错误不回滚，已执行的命令保留；只有入队阶段的编译期错误会丢弃整个队列。
20. **「`KEYS` 在测试环境快，生产也能用」**。它是 O(N) 阻塞，键多或主线程忙时会放大；生产用 `SCAN`。

## 16. 小结与练习

这篇笔记的主线是「同一个类型可以有多套实现，机制的选择取决于版本与场景」。编码体系在 8.x 变化最大：有序集合换了 B+ 树、哈希多了紧凑模板、位图多了 Roaring、哈希与集合多了子键过期。过期与淘汰是一组权衡：惰性删除省 CPU 但留垃圾，定期删除清得快但耗 CPU；LRU 看访问、LRM 看修改、LFU 看频率，BLESS 则给关键键开后门。持久化从单文件 AOF 演进到多部分 AOF，加载优先级、截断处理与 BACKUP 都建立在这个结构上。复制靠 `replid` 与 backlog 决定能否部分重同步，哨兵靠 quorum 与多数派两层判断完成故障转移，集群靠 16384 个槽与重定向把数据切开。客户端与观测是把这些机制落地的那一层：RESP3、管道、事务、脚本、INFO 分区、慢日志、延迟监控、SCAN、HOTKEYS。

练习：

1. 在 8.12 上把 `zset-max-listpack-entries` 调成 3，插入 4 个成员，用 `OBJECT ENCODING` 确认编码；再把阈值调回 128，说明为什么编码没有退回去。
2. 把 `hash-min-template-entries` 与 `hash-max-template-entries` 设成 4 与 8，写入两个同字段集哈希，观察 `hash_templates` 与 `used_memory_hash_templates`；再把其中一个值改到 100 字节，解释编码为何变成 `template-array`。
3. 用 100000 个键做实验，比较 `hz=1`、`active-expire-effort=1` 与 `effort=4` 下清理速度与 `expire_cycle_cpu_milliseconds` 的差异。
4. 给哈希的两个字段分别设置 1 秒与 100 秒 TTL，观察 1 秒后 `HLEN` 与 `OBJECT ENCODING`，解释为什么键还在。
5. 用 `SLOWLOG GET` 与 `INFO latencystats` 分别定位一条慢命令，说明两者的信息有什么不同。
6. 在 8 MB 的 `maxmemory` 下分别用 `noeviction`、`allkeys-lru`、`volatile-lru`、`allkeys-lrm` 写入数据，记录 `evicted_keys` 与剩余键集合。
7. 用 `BLESS SET` 保护一个键，写满内存后验证它是否存活；再 `BLESS CLEAR` 后继续写入，验证它是否被淘汰。
8. 开启 AOF，执行一次 `BGREWRITEAOF`，对照 `appendonlydir` 里的文件名与 `manifest` 序号，说明 base 与 incr 的关系。
9. 以 `appendonly yes` 重启，从日志里找出加载 base 与 incr 的两行，解释为什么 `rdb_last_load_keys_loaded` 是 0。
10. 用 `CLIENT KILL TYPE replica` 制造一次断连，写入小于 backlog 的数据后让从库重连，从日志里找到部分重同步的证据；再执行 `REPLICAOF NO ONE` 后连回原主，解释为什么这次变成了全量。

