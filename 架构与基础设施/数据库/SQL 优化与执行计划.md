---
uid: 2026-12-23-0001
title: SQL 优化与执行计划
type: concept
domain: 架构与基础设施
stack: mysql
topic: 数据库/SQL优化
status: seed
created: 2026-12-23
updated: 2026-12-23
source:
  - "用户指派学习专题「SQL 优化与执行计划」（自检清单阶段二 P0「SQL 优化：explain、索引失效、join 优化、深分页优化」条目）；按 AGENTS.md §2.3 通道一、§5.2、§5.3 产出，复用 架构与基础设施/数据库/ 目录"
  - "https://dev.mysql.com/doc/refman/8.4/en/explain.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/explain-output.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/explain-extended.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/explain-for-connection.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/using-explain.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/limit-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/order-by-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/group-by-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/distinct-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/range-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/index-merge-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/hash-joins.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/index-condition-pushdown-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/mrr-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/bnl-bka-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/nested-loop-joins.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/semijoins-antijoins.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/subquery-materialization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/derived-table-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/derived-condition-pushdown-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/outer-join-simplification.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/condition-filtering.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/row-constructor-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/table-scan-avoidance.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/is-null-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/where-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/constant-folding-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/multiple-column-indexes.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/column-indexes.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/mysql-indexes.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/index-extensions.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/invisible-indexes.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/descending-indexes.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/create-index.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/generated-column-index-optimizations.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/optimizer-statistics.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/analyze-table.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/innodb-performance-optimizer-statistics.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/cost-model.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/switchable-optimizations.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/optimizer-hints.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/index-hints.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/optimizer-tracing.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/slow-query-log.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/mysqldumpslow.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/performance-schema-statement-digests.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/sys-schema.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/internal-temporary-tables.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/aggregate-functions.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/type-conversion.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/select.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/server-system-variables.html"
  - "https://dev.mysql.com/doc/refman/8.0/en/mysql-nutshell.html"
  - "https://dev.mysql.com/doc/refman/9.7/en/mysql-releases.html"
  - "https://dev.mysql.com/doc/refman/9.7/en/which-version.html"
  - "https://dev.mysql.com/doc/refman/9.7/en/explain.html"
  - "https://dev.mysql.com/doc/refman/26.10/en/mysql-releases.html"
  - "https://dev.mysql.com/doc/relnotes/mysql/8.0/en/"
  - "https://downloads.mysql.com/docs/mysql-8.4.info.gz"
  - "https://www.oracle.com/support/lifetime-support/software.html"
  - "https://use-the-index-luke.com/sql/partial-results/fetch-next-page"
  - "https://use-the-index-luke.com/sql/partial-results/window-functions"
  - "https://github.com/percona/percona-toolkit/blob/3.x/bin/pt-query-digest"
  - "本机实测：MySQL Community Server 8.4.13（Docker 官方镜像 mysql:8.4，容器 mysql-opt-verify，innodb_buffer_pool_size=256M，performance_schema=ON，slow_query_log=ON，long_query_time=0.1，log_queries_not_using_indexes=ON）；数据集 orders 20 万行、users 5000 行、people 2 万行等；脚本 /tmp/sqllab/setup.sql、m1.sql–m8.sql、trace.sql，输出 /tmp/sqllab/*.out"
related:
  - "[[数据库索引与事务]]"
  - "[[SQL 优化与执行计划（面试题）]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/架构与基础设施
  - stack/mysql
  - type/concept
  - status/seed
---

# SQL 优化与执行计划

## 1 边界、版本与坐标系

### 1.1 这篇笔记解决什么问题

《数据库索引与事务》回答的是「索引和事务在存储引擎里长什么样」：B+ 树、聚簇索引、回表、覆盖索引、MVCC、锁。这篇笔记回答的是另一个问题：**给定一条已经写出来的 SQL，优化器打算怎么执行它，我凭什么判断这个计划好不好，以及改哪里能让它变好**。前者是结构知识，后者是诊断与改写知识。两篇笔记共用同一套 InnoDB 索引模型，但视角不同：前者从存储往上看，后者从查询往下看。

SQL 优化不是「背几条军规」。军规（不要 `SELECT *`、不要在索引列上做函数、最左前缀）之所以成立，是因为它们背后有可观察的执行机制。这篇笔记的写法是：先讲机制，再给判据，最后用本机实测把判据落到具体的 `EXPLAIN` 输出上。凡是「通常」「一般」这类无法判定的措辞，都尽量替换成可以在执行计划或状态变量里看到的现象。

优化的闭环可以画成下面这张图。它强调两件事：优化是从**证据**（慢日志、执行计划、实际执行统计）出发的，而不是从猜测出发；每一次改动都要回到**验证**，否则只是把问题换了个地方。

```mermaid
flowchart TD
    A["发现慢查询<br/>慢日志 / digest / sys 视图"] --> B["读执行计划<br/>EXPLAIN / FORMAT=TREE / JSON"]
    B --> C["实际执行验证<br/>EXPLAIN ANALYZE"]
    C --> D{"瓶颈在哪?"}
    D -->|"访问路径差"| E["改索引<br/>复合 / 覆盖 / 函数 / 降序"]
    D -->|"估算失真"| F["改统计<br/>ANALYZE / 直方图 / 成本模型"]
    D -->|"写法不利"| G["改写 SQL<br/>join / 子查询 / 分页 / 排序"]
    D -->|"计划选错"| H["hints / optimizer_switch<br/>最后手段"]
    E --> I["回归验证<br/>计划 + 实际耗时 + 业务正确性"]
    F --> I
    G --> I
    H --> I
    I --> J["持续监控<br/>digest / 慢日志 / 索引使用统计"]
    J --> A
    classDef entry fill:#1f6feb,stroke:#0b3d91,color:#ffffff
    classDef diag fill:#8250df,stroke:#4c2889,color:#ffffff
    classDef act fill:#2da44e,stroke:#116329,color:#ffffff
    classDef warn fill:#bf8700,stroke:#7d4e00,color:#ffffff
    class A,B,C entry
    class D diag
    class E,F,G act
    class H warn
    class I,J entry
```

### 1.2 版本基准：8.0 已 EOL，8.4 与 9.7 是 LTS，9.7 之后改日历版本

MySQL 的发布模型在 8.0 之后发生了根本变化，直接影响「这篇笔记以哪个版本为准」。官方《MySQL Releases: Innovation and LTS》把发布分成两条轨道：

- **LTS（长期支持）**：面向需要稳定特性集和更长支持期的环境。LTS 系列内**只做必要修复，不做功能删除**；功能只能在系列的第一个 LTS 版本（如 8.4.0）里增删。支持期遵循 Oracle Lifetime Support Policy，**5 年 Premier + 3 年 Extended**。
- **Innovation（创新）**：面向想要最新特性的环境。除了新功能，还会有行为变更（弃用功能移除、向 SQL 标准靠拢），可能影响 SQL 语法、保留字、查询执行与性能。支持只到**下一个 Innovation 发布**为止。

按这个模型，8.0 不是 LTS，它的发布说明已经停留在 **8.0.46（2026-04-21）**，官方不再提供后续 8.0 版本；8.0 的常规支持终点在 2026 年 4 月（具体日期以 Oracle Lifetime Support Policy 为准，本篇不把它写成精确到日的硬事实）。当前的两条 LTS 线是 **8.4**（8.4.0 GA 于 2024-04-30）和 **9.7**（9.7.0 GA 于 2026-04-21）。升级路径上，官方支持从 8.4.x LTS 升到 9.7.x LTS，但**不支持跳过 LTS**（例如不能从 8.4 直接跳到 9.7 之后的下一个 LTS）。

9.7 之后还有一个容易踩坑的变化：**版本号改成日历版本（CalVer）**。26.10 手册写明，自 26.7 起引入日历版本，格式为 `YY.M.P.U`（年后两位、月、补丁号、更新号）；**MySQL 26.7.0 是第一个合法的日历版本**（2026 年 7 月）。关键一句是：

> A calendar version does not determine whether a release is an Innovation or LTS release. Release maturity remains an explicit property of each release.

也就是说，**不能再从版本号推断是不是 LTS**。26.7 是 Innovation，26.10 也是 Innovation；某个日历版本是不是 LTS，要单独确认。升级能否跨 LTS 边界，由「compatibility lineage」（以 LTS 为锚点的兼容谱系）决定，而不是由日历年份决定。

本篇以 **MySQL 8.4 LTS** 为叙述基准（本机实测版本为 8.4.13），因为它是当前生产里最普遍的 LTS 线；涉及 8.0 的历史行为、9.7/26.x 的新变化时单独注明。读 older 博客时要先核对它针对的版本：很多「MySQL 优化军规」写于 5.7/8.0 早期，里面的 BNL join、`SQL_CALC_FOUND_ROWS`、查询缓存等结论在 8.4 已经过时。

### 1.3 与优化相关的版本坐标

下面这张表只列**直接影响执行计划与优化手段**的版本节点，来源是 8.0 手册「What Is New in MySQL 8.0」、8.4/9.7/26.10 手册对应章节。它不是完整 changelog。

| 能力 / 变化 | 版本节点 | 对优化的影响 |
|---|---|---|
| 降序索引、不可见索引、函数索引键部分 | 8.0 GA（函数键部分 8.0.13） | 混合方向排序可免 filesort；可安全「假删」索引；表达式可被索引 |
| `EXPLAIN FORMAT=TREE` | 8.0.16 | 迭代器视角的计划，比表格更贴近执行 |
| `EXPLAIN ANALYZE` | 8.0.18（8.0.21 起支持 `FORMAT=TREE` 显式写法） | 真正执行并给出 actual time/rows/loops |
| 哈希连接 | 8.0.18 引入；8.0.20 起 BNL 不再使用，凡原先 BNL 处一律哈希连接 | 无索引等值 join 不再退化成块嵌套循环 |
| `hash_join` 开关 / `HASH_JOIN` hint | 8.0.18 引入，8.0.19 起失效（保留但无效） | 控制哈希连接要用 `BNL`/`NO_BNL` 或 `block_nested_loop` |
| 直方图高效采样 | 8.0.19 | 大表建直方图成本下降 |
| 半连接扩展到 `EXISTS`、平凡相关等式去相关 | 8.0.16 | `EXISTS` 与 `IN` 享受同样的半连接策略 |
| `prefer_ordering_index` 开关 | 8.0.21 | 可关闭「为 ORDER BY+LIMIT 偏好有序索引」 |
| 派生表条件下推 | 8.0.22 | 外层 WHERE 可下推进物化派生表（含转 HAVING） |
| 哈希连接哈希表重写 | 8.0.23 | 修复 join buffer 只能用约 2/3 的问题，更省内存 |
| `GROUP BY` 不再隐式排序 | 8.4（8.3 及更低在某些条件下隐式排序） | 不再需要 `ORDER BY NULL` 抑制排序；要有序必须显式 `ORDER BY` |
| `EXPLAIN ... INTO`、`FOR SCHEMA`、索引级 hint 取代趋势 | 8.4 | JSON 计划可存变量；`JOIN_INDEX` 等将取代 `FORCE INDEX` |
| `EXPLAIN FORMAT=JSON` 版本 2 成为默认 | 9.5（8.4 默认仍为版本 1） | JSON 结构从 linear 改为 access-path，脚本解析要适配 |
| `EXPLAIN ANALYZE FORMAT=JSON INTO` | 9.x（9.7 手册语法） | ANALYZE 也能输出 JSON 并存变量 |
| 日历版本号 | 26.7 起 | 选版本不能只看编号 |

### 1.4 优化的度量口径

谈「快了多少」之前要先约定量什么。MySQL 里可用的度量至少有四层，越往下越接近真相，也越贵：

1. **估算层**：`EXPLAIN` 的 `rows`、`filtered`、`cost_info`。这是优化器的**预测**，不是事实。InnoDB 的 `rows` 是估计值，可能不准。
2. **实际执行层**：`EXPLAIN ANALYZE` 的 `actual time`（毫秒）、`rows`、`loops`。这是**真的跑了一遍**得到的事实。
3. **累计统计层**：`performance_schema.events_statements_summary_by_digest` 的 `COUNT_STAR`、`SUM_ROWS_EXAMINED`、`SUM_TIMER_WAIT`；`sys` 视图在其上做了可读封装。
4. **日志层**：慢查询日志的 `Query_time`、`Lock_time`、`Rows_sent`、`Rows_examined`。注意官方明确：**获取初始锁的时间不计入执行时间**，语句是在执行完、释放所有锁之后才写日志，所以日志顺序未必等于执行顺序。

一个常见错误是拿 `EXPLAIN` 的 `rows` 当实际扫描行数。`rows` 是「优化器认为要检查多少行」，`rows × filtered` 才是「估计传给下一张表的行数」。要核对实际扫了多少，看 `EXPLAIN ANALYZE` 的 `rows` 或慢日志的 `Rows_examined`。

## 2 执行计划的三种读法

### 2.1 EXPLAIN 的语法家族

`EXPLAIN` 与 `DESCRIBE`、`DESC` 是同义词。实践中 `DESCRIBE tbl` 用来看表结构，`EXPLAIN stmt` 用来看执行计划。8.4 的完整语法家族是：

```sql
{EXPLAIN | DESCRIBE | DESC} tbl_name [col_name | wild]

{EXPLAIN | DESCRIBE | DESC}
    [explain_type] [INTO variable]
    {[schema_spec] explainable_stmt | FOR CONNECTION connection_id}

{EXPLAIN | DESCRIBE | DESC} ANALYZE [FORMAT = TREE] [schema_spec] select_statement

explain_type: { FORMAT = format_name }
format_name: { TRADITIONAL | JSON | TREE }
schema_spec: FOR {SCHEMA | DATABASE} schema_name
```

可被解释的语句包括 `SELECT`、`TABLE`、`DELETE`、`INSERT`、`REPLACE`、`UPDATE`。几个要点：

- **FORMAT**：`TRADITIONAL` 是表格（默认）；`JSON` 给成本与条件细节；`TREE` 给迭代器树，描述比表格更精确，**是唯一能显示哈希连接的格式**，也是 `EXPLAIN ANALYZE` 唯一使用的格式。
- **`explain_format` 系统变量**（8.4）决定不带 `FORMAT` 时的默认输出格式，取值同 `FORMAT` 选项外加 `DEFAULT`（等价 `TRADITIONAL`）。显式 `FORMAT` 会覆盖它。
- **`INTO variable`**（8.4）：仅配合 `FORMAT=JSON`，把 JSON 计划存进用户变量，之后可用 `JSON_EXTRACT` 解析。不带显式 `FORMAT=JSON` 用 `INTO` 会报 `ER_EXPLAIN_INTO_IMPLICIT_FORMAT_NOT_SUPPORTED`。`INTO` 不支持 `FOR CONNECTION`；当 `explain_json_format_version=1` 时也不支持 `EXPLAIN ANALYZE`。
- **`FOR SCHEMA` / `FOR DATABASE`**（8.4）：让 EXPLAIN 表现得像语句在指定库里执行，便于跨库对比同名表的计划。
- **`FOR CONNECTION connection_id`**：解释**另一个连接正在执行**的语句的计划，需要 `PROCESS` 权限（若连接属于别的用户）。这是线上抓「正在跑的慢查询」计划的手段。
- **权限**：EXPLAIN 需要与被解释语句相同的权限，外加对视图的 `SHOW VIEW`。

### 2.2 三种格式各自擅长什么

| 格式 | 擅长 | 局限 |
|---|---|---|
| TRADITIONAL | 快速看访问类型、用了哪个索引、`Extra` 标志；多表 join 顺序一目了然 | 不显示哈希连接细节；成本信息少；`rows` 是估计 |
| JSON | 看 `cost_info`（read_cost/eval_cost/prefix_cost）、`attached_condition`、`used_key_parts`、`rows_examined_per_scan`、`rows_produced_per_join`；适合脚本化比对 | 输出长；8.4 默认版本 1 与 9.5+ 版本 2 结构不同 |
| TREE | 看迭代器嵌套、哈希连接、物化、排序、Limit/Offset；最贴近执行器 | 传统列（如 `filtered`）不直接显示 |

`EXPLAIN` 之后紧跟 `SHOW WARNINGS` 可以看到**扩展输出**：优化器重写后的语句（限定名、子查询物化、半连接转换等）。注意扩展信息**只对 `SELECT` 产生**，对 `DELETE`/`INSERT`/`REPLACE`/`UPDATE` 的 `SHOW WARNINGS` 是空结果。这是判断「优化器到底把我的子查询改成了什么」的最直接证据。

下面这张图把「拿到一份计划」的路径整理出来。重点不是格式本身，而是**每种路径回答的问题不同**：估算问题查 EXPLAIN，事实问题查 ANALYZE，线上正在跑的问题查 FOR CONNECTION，重写问题查 SHOW WARNINGS。

```mermaid
flowchart TD
    Q["一条待诊断的 SQL"] --> S{"想知道什么?"}
    S -->|"优化器打算怎么执行"| E1["EXPLAIN<br/>TRADITIONAL / JSON / TREE"]
    S -->|"实际跑了多少行、多久"| E2["EXPLAIN ANALYZE<br/>真正执行, 仅 TREE"]
    S -->|"另一连接正在跑的语句"| E3["EXPLAIN FOR CONNECTION id<br/>需 PROCESS 权限"]
    S -->|"优化器把语句重写成了什么"| E4["EXPLAIN 后 SHOW WARNINGS<br/>仅 SELECT 有扩展输出"]
    S -->|"为什么选这个计划"| E5["optimizer_trace<br/>看 considered_execution_plans"]
    E1 --> R["对照 rows/filtered/cost<br/>与 actual time/rows/loops"]
    E2 --> R
    E3 --> R
    E4 --> R
    E5 --> R
    classDef q fill:#1f6feb,stroke:#0b3d91,color:#ffffff
    classDef path fill:#2da44e,stroke:#116329,color:#ffffff
    classDef out fill:#8250df,stroke:#4c2889,color:#ffffff
    class Q,S q
    class E1,E2,E3,E4,E5 path
    class R out
```

### 2.3 JSON 版本差异与解析陷阱

8.4 手册明确：JSON 输出有两个版本。**版本 1** 是 8.2 及更早一直使用的 linear 格式，在 8.4 仍是默认；**版本 2** 基于 access path，为兼容未来优化器而设计，用 `explain_json_format_version=2` 切换。到了 9.7 手册，措辞变成「版本 1 是 9.4 及更早使用的格式；版本 2 自 **9.5** 起成为默认」。

这意味着：写脚本解析 `EXPLAIN FORMAT=JSON` 时，**不能假设结构跨版本稳定**。8.4 上 `$.query_block.table.access_type` 能取到值，9.5+ 默认版本 2 的结构是 `query_plan`/`inputs`/`operation` 那一套。稳妥做法是显式设定 `explain_json_format_version`，或同时兼容两种结构。另外 `end_markers_in_json=ON` 会在闭合括号旁重复 key 便于人读，但**会让 JSON 非法**，`JSON_EXTRACT` 会报错——脚本场景不要开。

## 3 EXPLAIN 列与访问类型

### 3.1 十二列各自回答什么

TRADITIONAL 输出每行对应一张表，列顺序就是 MySQL 读取表的顺序。十二列与 JSON 对应名如下：

| 列 | JSON 名 | 含义 |
|---|---|---|
| `id` | `select_id` | SELECT 标识；UNION 结果行可为 NULL，`table` 显示 `<unionM,N>` |
| `select_type` | 无（部分有） | SIMPLE / PRIMARY / UNION / DEPENDENT UNION / UNION RESULT / SUBQUERY / DEPENDENT SUBQUERY / DERIVED / DEPENDENT DERIVED / MATERIALIZED / UNCACHEABLE SUBQUERY / UNCACHEABLE UNION |
| `table` | `table_name` | 表名，或 `<derivedN>`、`<subqueryN>`、`<unionM,N>` |
| `partitions` | `partitions` | 命中的分区；非分区表为 NULL |
| `type` | `access_type` | 访问类型（见 3.2） |
| `possible_keys` | `possible_keys` | 候选索引；**与表顺序无关**，某些候选在实际表序下未必可用 |
| `key` | `key` | 实际选用的索引；可能是 possible_keys 之外的覆盖索引 |
| `key_len` | `key_length` | 实际使用的键长度，可判断复合索引用了几列；可空列比 NOT NULL 多 1 字节 |
| `ref` | `ref` | 与索引比较的列或常量；`func` 表示用了函数/运算结果 |
| `rows` | `rows` | 估计要检查的行数；InnoDB 是估计值 |
| `filtered` | `filtered` | 表条件过滤后剩余百分比；`rows × filtered` 是传给下一表的估计行数 |
| `Extra` | 无（散在各属性） | 附加信息（见 3.3） |

两个容易误读的点：

- **`key` 可能不在 `possible_keys` 里**。当没有索引适合定位行、但某个索引覆盖了所有被选列时，优化器会选它做索引扫描（比扫表便宜）。InnoDB 二级索引天然带主键，所以即使查询还选了主键，二级索引也可能覆盖。
- **`DEPENDENT SUBQUERY` 与 `UNCACHEABLE SUBQUERY` 不同**：前者对外层每组不同的变量值重新求值一次；后者对外层**每一行**都重新求值。看到 DEPENDENT 要警惕相关子查询，看到 UNCACHEABLE 要警惕逐行重算。

### 3.2 访问类型阶梯

`type` 从好到坏的官方排序是：

```
system > const > eq_ref > ref > fulltext > ref_or_null
> index_merge > unique_subquery > index_subquery > range > index > ALL
```

逐个说清判据：

- **system**：表只有一行（系统表），是 const 的特例。
- **const**：主键或唯一索引的**所有部分**与常量比较，最多一行，查询开始时读一次，后续当常量。
- **eq_ref**：对前表的每种行组合，本表读一行；索引所有部分都被用到，且是主键或 `UNIQUE NOT NULL`，用 `=` 比较。是 join 里除 system/const 外最好的类型。
- **ref**：用索引的最左前缀、或非唯一索引做 `=`/`<=>` 匹配，读出所有匹配行。匹配行少时是好类型。
- **fulltext**：用全文索引。
- **ref_or_null**：类似 ref，但额外搜 NULL 行，常见于子查询解析（`key_column=expr OR key_column IS NULL`）。
- **index_merge**：索引合并，`key` 列是索引列表，`key_len` 是各索引最长键部分列表。
- **unique_subquery / index_subquery**：分别用主键/非唯一索引查找替换某些 `IN` 子查询。
- **range**：用索引取给定范围内的行；`ref` 为 NULL。可由 `=`、`<>`、`>`、`>=`、`<`、`<=`、`IS NULL`、`<=>`、`BETWEEN`、`LIKE`（常量且不以通配符开头）、`IN()` 触发。
- **index**：扫整棵索引树。两种情形：覆盖索引时只扫索引（`Extra: Using index`，通常比 ALL 快）；或按索引顺序回表读数据行（无 Using index）。
- **ALL**：全表扫描。作为第一张非 const 表通常不好，作为后续表通常很糟。

```mermaid
flowchart LR
    A["system / const<br/>唯一键=常量, 至多一行"] --> B["eq_ref<br/>join 用主键/唯一NOT NULL"]
    B --> C["ref / ref_or_null<br/>最左前缀或非唯一 ="]
    C --> D["range<br/>索引区间扫描"]
    D --> E["index<br/>全索引扫描(可能覆盖)"]
    E --> F["ALL<br/>全表扫描"]
    classDef good fill:#2da44e,stroke:#116329,color:#ffffff
    classDef mid fill:#bf8700,stroke:#7d4e00,color:#ffffff
    classDef bad fill:#cf222e,stroke:#82071e,color:#ffffff
    class A,B good
    class C,D mid
    class E mid
    class F bad
```

注意阶梯不是「越靠前越一定快」。小表全表扫描可能比走索引更快（官方明确：少于 10 行、行短的小表，扫表往往合适）。阶梯是**访问方式的选择性**排序，不是耗时排序。判断快慢最终要看实际执行。

### 3.3 Extra 标志清单

`Extra` 是诊断的金矿。官方列出的值很多，下面挑与优化最相关的，按「看到它该想什么」组织：

| Extra 值 | 含义 / 该想什么 |
|---|---|
| `Using index` | 覆盖索引，只读索引不读数据行。好事 |
| `Using where` | 存储引擎取回行后，server 层再用 WHERE 过滤。提示可能有条件下推空间 |
| `Using index condition` | ICP：把能用索引列判断的条件下推到引擎，先判索引项再回表。减少回表 |
| `Using MRR` | 多范围读：先收集索引项按主键排序再回表，把随机 IO 变顺序 |
| `Using join buffer (hash join)` | 哈希连接。8.0.20+ 无索引 join 的常态 |
| `Using join buffer (Batched Key Access)` | BKA：批量键访问 join，配合 MRR |
| `Using filesort` | 额外排序阶段。不一定落盘（可能内存排序），但提示排序没被索引消除 |
| `Using temporary` | 用了内部临时表（常见于 GROUP BY/DISTINCT/UNION）。关注是否落盘 |
| `Using index for group-by` | Loose Index Scan，GROUP BY 只读每组少量键。好事 |
| `Using index for skip scan` | Skip Scan：跳过复合索引前缀的每个distinct值做子范围扫描 |
| `Backward index scan` | 反向扫索引（降序索引或反向扫描） |
| `Using intersect(...)` / `Using union(...)` / `Using sort_union(...)` | 索引合并的三种算法 |
| `FirstMatch(tbl)` / `LooseScan(m..n)` | 半连接策略 |
| `Impossible WHERE` / `Impossible HAVING` | 条件恒假，不选任何行 |
| `const row not found` / `no matching row in const table` | const 表空或无匹配 |
| `Full scan on NULL key` | 子查询无法用索引查找时的回退策略 |
| `Select tables optimized away` | 仅用索引就能算出 MIN/MAX/COUNT 等，无需读表（见 §10.5） |

官方给了一条硬判据：**想尽量快，就盯 `Using filesort` 和 `Using temporary`**（JSON 里对应 `using_filesort`、`using_temporary_table` 为 true）。它们不是「错误」，但是「这里有额外工作」的信号。

### 3.4 key_len 怎么算

`key_len` 告诉你复合索引实际用了几列，是判断「最左前缀用到哪」的硬证据。算法是各使用列的存储长度之和，可空列每列 +1。常见长度：`INT` 4、`BIGINT` 8、`TINYINT` 1、`DATETIME` 5（8.0 起）、`VARCHAR(N)`  utf8mb4 下 `4N+2`（长度前缀 2 字节）。

本机实测（§13）：`orders` 上 `idx_user_created(user_id INT NOT NULL, created_at DATETIME NOT NULL)`，查询 `WHERE user_id=42 AND created_at>='2024-06-01'` 得到 `key_len=9`（4+5），说明两列都进了区间；而 `WHERE user_id=42` 的覆盖查询 `key_len=4`，只用第一列。若某列可空，同样条件会多 1。

## 4 EXPLAIN ANALYZE 与迭代器

### 4.1 它真的会执行

`EXPLAIN ANALYZE` **运行语句**，然后给出估计与实际的对照。每个迭代器提供：估计成本、估计返回行数、返回第一行的时间、执行本迭代器（含子迭代器、不含父迭代器）的毫秒时间（多 loop 时是每 loop 平均）、返回行数、loop 次数。输出**只用 TREE 格式**，可显式 `FORMAT=TREE`，其他格式不支持。

几条硬约束：

- 可用于 `SELECT`、多表 `UPDATE`/`DELETE`、`TABLE`。**对 DML 用它意味着真的改数据**，线上慎用。
- 可用 `KILL QUERY` 或 Ctrl-C 终止。
- 不能与 `FOR CONNECTION` 同用。
- `explain_format=JSON` 时，`EXPLAIN ANALYZE` 会报错，除非显式 `FORMAT=TREE`；显式 `FORMAT=TRADITIONAL`/`JSON` 与 ANALYZE 同用**总是报错**。
- 8.4 起数字格式有规则：0.001–999999.5 用十进制（小于 1000 三位有效数字，其余四到六位），范围外用工程计数（如 `1.23e+9`），不打印尾零，小于 `1e-12` 打印为 0。

### 4.2 怎么读迭代器树

TREE 输出里每个节点是一个迭代器，缩进表示父子。读法是从下往上、从内往外：最底层是数据访问（Table scan / Index range scan / Covering index scan / Single-row index lookup），往上依次是 Filter、Sort、Hash、Join、Materialize、Limit/Offset。

本机实测的深分页计划（§13.4）是个好例子：

```text
-> Limit/Offset: 10/190000 row(s)  (cost=18260 rows=10) (actual time=32.9..32.9 rows=10 loops=1)
    -> Index scan on orders using PRIMARY  (cost=18260 rows=190010) (actual time=0.0828..27.5 rows=190010 loops=1)
```

读出来三件事：底层索引扫描**实际返回 190010 行**（不是 10 行），Limit/Offset 迭代器拿到这 19 万行后只输出 10 行；`actual time=0.0828..27.5` 表示返回第一行用了 0.08ms、扫完用了 27.5ms；估计 `rows=190010` 与实际一致，说明优化器知道要扫这么多，只是 OFFSET 语义决定了它必须扫。

`actual time` 的两个数字是「首行时间..总时间」，单位毫秒。`loops` 大于 1 时，时间是每 loop 平均，总耗时要把 loops 乘进去。被短路、从未执行的迭代器会标 `never executed`。

```mermaid
flowchart TD
    L["Limit/Offset: 10/190000<br/>actual rows=10"] --> I["Index scan on orders using PRIMARY<br/>actual rows=190010"]
    I --> T["InnoDB 聚簇索引 B+ 树<br/>按主键顺序逐行读"]
    L -.->|"丢弃前 190000 行"| W["OFFSET 的代价:<br/>扫了不用"]
    classDef iter fill:#1f6feb,stroke:#0b3d91,color:#ffffff
    classDef store fill:#2da44e,stroke:#116329,color:#ffffff
    classDef waste fill:#cf222e,stroke:#82071e,color:#ffffff
    class L,I iter
    class T store
    class W waste
```

### 4.3 估计与实际不符时怎么办

ANALYZE 的价值在于暴露**估算失真**。如果 `rows` 估计 100 而实际 100000，优化器很可能选错 join 顺序或访问路径。这时优先怀疑统计信息（§5），而不是急着加 hint。如果估计与实际接近但计划仍慢，那是写法或索引设计问题（§6–§10）。如果估计准、计划也合理，但实际时间远超成本预期，可能是缓冲池未命中、锁等待、或成本模型常数与本机硬件不符（§5.4）。

## 5 优化器决策：统计信息、成本模型与直方图

### 5.1 行数估计从哪来

优化器选计划靠成本比较，成本比较靠行数估计。行数估计有三个来源，优先级不同：

1. **范围优化器（range optimizer）+ index dives**：对索引列的等值/范围条件，优化器在区间两端「下潜」B+ 树估算行数。`COL IN (10,20,30)` 有三个等值区间，每个区间两次下潜。下潜准但贵。
2. **索引统计信息**：当等值区间数量达到 `eq_range_index_dive_limit`（默认 200）时，改用已有索引统计而非下潜，更快但更粗。设为 0 则永远下潜；设为 N+1 允许最多 N 个等值区间用下潜。
3. **直方图**：对**非索引列**的常量比较，用 `column_statistics` 里的直方图估算选择率。

官方明确：**优化器更信任范围优化器的估计，而不是直方图**。如果范围优化器适用，就不用直方图；索引列的等值比较可用 index dives，直方图未必有用。直方图主要价值在非索引列。

8.4 还有一个新行为：满足全部条件时可**跳过 index dives**——单表查询、带单索引 `FORCE INDEX`、索引非唯一且非 FULLTEXT、无子查询等。跳过下潜后，`EXPLAIN FOR CONNECTION` 的传统输出 `rows`/`filtered` 为 NULL，JSON 输出不出现 `rows_examined_per_scan`/`rows_produced_per_join`。这是 8.4 之前没有的（之前只能靠 `eq_range_index_dive_limit`）。

### 5.2 InnoDB 持久统计信息

InnoDB 默认用**持久统计信息**（`innodb_stats_persistent=ON`），跨重启保留，计划更稳定。相关控制：

- `innodb_stats_auto_recalc`：表数据大幅变化后是否自动重算（默认 ON）。
- 表级 `STATS_PERSISTENT` / `STATS_AUTO_RECALC` / `STATS_SAMPLE_PAGES` 子句可逐表配置。
- `innodb_stats_persistent_sample_pages`：持久统计采样页数（默认 20）。采样越多越准但 ANALYZE 越慢。
- 统计存在 `mysql.innodb_table_stats` 与 `mysql.innodb_index_stats`，可查 `last_update` 看上次更新时间，甚至手工改统计来强制/测试计划（不改表结构）。

非持久统计在重启和某些操作后清空、下次访问重算，可能导致计划漂移。`ANALYZE TABLE` 手动重算键分布；它需要表的 `SELECT` 和 `INSERT` 权限，适用于 InnoDB/NDB/MyISAM，不适用于视图。`innodb_read_only` 开启时 ANALYZE 可能失败（统计字典表本身是 InnoDB）。

本机实测（§13.6）：`orders` 的 `innodb_table_stats.n_rows=199643`（20 万行的估计），`idx_status` 的 `n_diff_pfx01=4`（status 实际 5 个值，估计 4）。这解释了为什么低基数列的估计天然粗糙。

### 5.3 直方图

直方图存在数据字典 `column_statistics`，通过 `INFORMATION_SCHEMA.COLUMN_STATISTICS` 查看（`HISTOGRAM` 是 JSON）。两种类型：

- **singleton**：一个桶一个值，当列的 distinct 值数 ≤ 指定桶数时生成。桶含 [值, 累计频率]。
- **equi-height**：一个桶一个值域，当 distinct 值数 > 桶数时生成。桶含 [下界, 上界, 累计频率, 域内 distinct 数]。

管理语法：

```sql
ANALYZE TABLE t UPDATE HISTOGRAM ON col [, col2] WITH N BUCKETS;  -- N 取 1..1024, 默认 100
ANALYZE TABLE t UPDATE HISTOGRAM ON col USING DATA 'json';        -- 手工指定
ANALYZE TABLE t DROP HISTOGRAM ON col;
ANALYZE TABLE t UPDATE HISTOGRAM ON col WITH 32 BUCKETS AUTO UPDATE;  -- 8.4: 自动更新
```

`AUTO UPDATE`（8.4）让 `ANALYZE TABLE` 与 InnoDB 后台统计线程在重算持久统计时一并更新直方图；`MANUAL UPDATE` 是默认。直方图适用的谓词是列与**常量**的比较：`= <> != > < >= <= IS NULL IS NOT NULL BETWEEN NOT BETWEEN IN NOT IN`，常量包括 `ABS()`、`FLOOR()` 这类常量函数。

直方图与索引的取舍：索引随数据修改而维护，直方图只在按需生成时更新、修改数据零开销，但会越来越旧。统计旧了可能反而误导，可用 `ANALYZE TABLE` 重生成，或 `DROP HISTOGRAM` 删除，或关 `condition_fanout_filter`（会连带关掉其他优化）。

本机实测（§13.5）：`t_hist(val)` 无索引，`WHERE val<24` 建直方图前 `filtered=33.33`，建 32 桶 equi-height 直方图后 `filtered=2.40`（val 取 0..999，<24 约占 2.4%）。这就是直方图把「拍脑袋的 1/3」修正成「接近真实选择率」的效果。

### 5.4 成本模型

优化器用一组成本常数估算操作代价。除了编译内置默认值，还可配置 `mysql.server_cost` 与 `mysql.engine_cost` 两张表：

- 启动时读入内存，运行时用内存值；表中非 NULL 值覆盖内置默认，NULL 表示用默认。
- 动态加载引擎或 `FLUSH OPTIMIZER_COSTS` 时重读。
- **改表后要 `FLUSH OPTIMIZER_COSTS` 才生效**；且只对**之后新建的会话**生效，已有会话不受影响。
- 成本表是实例级的，**不复制到副本**。

这意味着调成本模型是「影响全实例后续会话」的重手段，不是单查询工具。单查询要影响计划，优先用 hints（§12）。

### 5.5 搜索空间控制

join 顺序搜索是贪心 + 剪枝。两个变量控制搜索深度：

- `optimizer_prune_level`（默认 1）：按已估行数剪枝。设 0 关闭剪枝，搜索更彻底但更慢；官方提到关掉 `duplicateweedout` 时偶尔因贪心剪枝产生远非最优的计划，可用 `optimizer_prune_level=0` 规避。
- `optimizer_search_depth`（默认 62）：控制穷举深度。

```mermaid
flowchart TD
    P["谓词: 列与常量比较"] --> Q{"列有可用索引<br/>且范围优化器适用?"}
    Q -->|"是"| R["index dives / 索引统计<br/>eq_range_index_dive_limit 切换"]
    Q -->|"否"| S{"有直方图?"}
    S -->|"是"| H["直方图选择率<br/>condition_fanout_filter"]
    S -->|"否"| D["默认启发式估计<br/>filtered 常为 33.33 / 11.11 等"]
    R --> C["成本模型<br/>server_cost / engine_cost"]
    H --> C
    D --> C
    C --> J["join 顺序搜索<br/>optimizer_prune_level / search_depth"]
    J --> PL["选定执行计划"]
    classDef src fill:#1f6feb,stroke:#0b3d91,color:#ffffff
    classDef est fill:#8250df,stroke:#4c2889,color:#ffffff
    classDef out fill:#2da44e,stroke:#116329,color:#ffffff
    class P,Q,S src
    class R,H,D,C,J est
    class PL out
```

## 6 索引设计与失效场景

### 6.1 复合索引与最左前缀

复合索引最多 16 列，可理解为「把各列值拼接后排序的数组」。优化器能用它的最左前缀：`(col1,col2,col3)` 提供 `(col1)`、`(col1,col2)`、`(col1,col2,col3)` 三种查找能力。`WHERE col2=...` 或 `WHERE col2=... AND col3=...` **不构成最左前缀，不能用于查找**。

范围条件会**截断**后续列的区间使用。官方规则：优化器沿索引列推进，只要比较是 `=`、`<=>`、`IS NULL` 就继续用下一列；一旦遇到 `>`、`<`、`>=`、`<=`、`!=`、`<>`、`BETWEEN`、`LIKE`，就用它但**不再考虑后续列**。例如 `KEY_PART1='foo' AND KEY_PART2>=10 AND KEY_PART3>10`，区间只用到前两列，第三列不进区间（但可能经 ICP 在索引项上过滤）。

这推出复合索引列序的经验法则：**等值列在前，范围列在后，排序列再后**，并尽量让查询覆盖。但这是经验不是定理——最终要看 `key_len` 与实际计划。

### 6.2 覆盖索引与索引扩展

覆盖索引：查询所需列全在索引里，只扫索引不回表（`Using index`）。InnoDB 有一个常被忽略的加成：**每个二级索引自动追加主键列**（索引扩展）。例如主键 `(i1,i2)`、二级索引 `k_d(d)`，内部当作 `(d,i1,i2)`。优化器在 ref/range/index_merge、Loose Index Scan、join 与排序、MIN/MAX 优化时都会考虑扩展列。

本机实测（§13.1）：`orders` 主键 `id`，`idx_user_created(user_id,created_at)` 扩展后含 `id`，所以 `SELECT id,user_id FROM orders WHERE user_id=42` 是覆盖索引（`Using index`，`key_len=4`），无需把 `id` 显式加进索引。

### 6.3 前缀索引

字符串列可用 `COL_NAME(N)` 只索引前 N 个字符，BLOB/TEXT **必须**指定前缀。前缀限制按字节算：InnoDB REDUNDANT/COMPACT 行格式 767 字节，DYNAMIC/COMPRESSED 3072 字节；MyISAM 1000 字节。注意 `CREATE INDEX` 里非二进制字符串的 N 按**字符**解释，二进制串按字节，多字节字符集要换算。

前缀索引的代价：搜索词超过前缀长度时，索引只能排除非匹配行，剩余行仍需检查；**前缀索引不能用于覆盖索引、ORDER BY、GROUP BY、Loose Index Scan**（官方明确前缀列无法完全决定排序）。所以前缀索引是省空间的折中，不是万能。

### 6.4 函数 / 表达式索引与生成列

在索引列上做函数或运算（`WHERE ABS(col)=...`、`WHERE col+1>9`、`WHERE DATE(created_at)=...`）通常让索引无法用于查找，因为索引存的是列值不是表达式值。两条正路：

1. **函数索引键部分**（8.0.13+）：`CREATE INDEX idx ON t ((col1+col2))`，表达式必须加括号，不能只是列名，不能引用列前缀，不能用于外键。函数索引实现为**隐藏虚拟生成列**，受生成列限制（不能用子查询、参数、变量、存储函数等），且计入表列数上限。
2. **生成列 + 索引**：`gc INT AS (f1+1) STORED, INDEX(gc)`。优化器即使查询没直接引用 `gc`，只要 WHERE/ORDER BY/GROUP BY 里的表达式**匹配生成列定义**，就会考虑该索引（把表达式替换成生成列名）。

本机实测（§13.1）：`t_func` 上 `KEY idx_ab((a+b))`，`WHERE a+b>100` 走 `range`、`key=idx_ab`。这就是「索引列上做运算」的正确解法——把运算搬进索引定义，而不是在查询里对列做运算。

### 6.5 隐式类型转换

官方《Type Conversion in Expression Evaluation》给了硬结论：

> For comparisons of a string column with a number, MySQL cannot use an index on the column to look up the value quickly.

原因是能转成数字 1 的字符串有很多（`'1'`、`' 1'`、`'1a'`），索引无法定位。所以 `WHERE str_col=1`（str_col 是索引字符串列）不能用索引查找；`WHERE str_col='1'` 可以。反过来，数字列与字符串常量比较时，字符串被转成数字，索引仍可用。

本机实测（§13.1）有个细节值得注意：`t_str(code VARCHAR)` 上 `WHERE code=123` 并没有变成 `ALL`，而是 `type=index`（全索引扫描）+ `Using where; Using index`。因为查询只选 `code`，覆盖索引扫描比全表扫描便宜，优化器选了扫整棵索引。**索引仍没能用于「查找」（无 ref/range），只是被当作更小的扫描对象**。这提醒我们：「索引失效」要区分「不能定位」与「完全不用索引」两件事。

### 6.6 LIKE 与通配符

范围优化器对 `LIKE` 的规则：参数是**常量字符串且不以通配符开头**时，可作范围条件。`LIKE 'abc%'` 走 range；`LIKE '%abc'` 或 `LIKE '%abc%'` 不能用于范围定位。本机实测（§13.1）：`code LIKE 'abc1%'` 是 `range`，`code LIKE '%abc1'` 退化为 `index`（全索引扫描，possible_keys 为 NULL）。

注意 ICP 可以在前导通配时减少回表：`zipcode='95054' AND lastname LIKE '%etrunia%'`，zipcode 定位范围，lastname 条件经 ICP 在索引项上先判，避免大量回表（§7.3）。

### 6.7 OR 与索引合并

`OR` 连接的条件若各自能用不同索引，可能走 index_merge（§7.4）。但官方也指出：复合索引 `(col1,col2)` 存在时，`WHERE col1=... AND col2=...` 直接用它；只有单列索引时才尝试 index_merge 或选最有选择性的索引。`WHERE last_name='Jones' OR first_name='John'` 在 `(last_name,first_name)` 索引上**不能用该索引查找**（first_name 不是最左前缀）。深层 AND/OR 嵌套若计划不佳，可用分配律展开：`(X AND Y) OR Z => (X OR Z) AND (Y OR Z)`。

### 6.8 IS NULL 可以用索引

「IS NULL 走不了索引」是误解。官方《IS NULL Optimization》明确：MySQL 对 `col IS NULL` 可做与 `col=常量` 相同的优化，能用索引和范围搜 NULL；`col=expr OR col IS NULL` 可走 `ref_or_null`。对 `NOT NULL` 列的 `IS NULL` 条件会被优化掉（除非列来自 LEFT JOIN 右侧可能产生 NULL）。本机实测（§13.1）：`t_inv WHERE i IS NULL` 走 `ref`、`key=i_idx`。

### 6.9 低选择性、小表与统计过期

全表扫描不一定是错。官方《Avoiding Full Table Scans》列出 ALL 的合理情形：表太小（少于 10 行、行短）扫表比键查找快；ON/WHERE 对索引列无可用限制；常量覆盖表中太大比例，扫表更快；低基数键导致大量回表，优化器认为扫表更快。

怀疑优化器错选扫表时，先 `ANALYZE TABLE` 更新键分布，再考虑 `FORCE INDEX` 或 `max_seeks_for_key`。不要一看到 ALL 就加索引。

### 6.10 降序索引与不可见索引

**降序索引**（8.0+，仅 InnoDB）：`DESC` 不再被忽略，而是真的降序存储键值。混合方向排序（`ORDER BY c1 ASC, c2 DESC`）需要对应混合方向的索引才能免 filesort；同方向索引可反向扫（`Backward index scan`）。限制：含降序列的二级索引不支持 change buffering；InnoDB 全文索引的 FTS_DOC_ID 不能用降序。本机实测（§13.1）：`idx2(c1 ASC,c2 DESC)` 让 `ORDER BY c1 ASC,c2 DESC` 正向扫、`ORDER BY c1 DESC,c2 ASC` 反向扫，均无 filesort。

**不可见索引**（8.0+）：`ALTER TABLE t ALTER INDEX idx INVISIBLE` 让优化器完全不用它，但索引照常维护。用途是**安全地测试删索引的影响**——大表删了再加很贵，而改可见性是快速原地操作。`use_invisible_indexes=on` 可临时让优化器看见不可见索引。主键（显式或隐式）不能不可见。本机实测（§13.1）：`j_idx INVISIBLE` 时 `WHERE j=1` 是 ALL；开 `use_invisible_indexes` 后变 ref。

### 6.11 冗余索引与索引取舍

索引不是越多越好：每个索引都要随写操作维护，占空间，还可能误导优化器。`sys.schema_redundant_indexes` 列出被其他索引覆盖的冗余索引，`sys.schema_unused_indexes` 列出无使用事件的索引（后者要在服务器跑了足够久、负载有代表性后才有意义）。删索引前先用不可见索引观察一段时间，是 8.0 给的安全网。

```mermaid
flowchart TD
    W["WHERE / ORDER BY / GROUP BY 条件"] --> A{"列上有函数或运算?"}
    A -->|"是"| A1["索引不能定位<br/>改函数索引/生成列, 或把运算移到常量侧"]
    A -->|"否"| B{"字符串列 = 数字?"}
    B -->|"是"| B1["隐式转换, 索引不能定位<br/>常量写成字符串"]
    B -->|"否"| C{"LIKE 以通配符开头?"}
    C -->|"是"| C1["不能范围定位<br/>考虑 ICP / 全文 / 改写"]
    C -->|"否"| D{"满足最左前缀?"}
    D -->|"否"| D1["不能用于查找<br/>调整索引列序或新建索引"]
    D -->|"是"| E{"范围条件之后还有列?"}
    E -->|"是"| E1["后续列不进区间<br/>等值列前置, 范围列后置"]
    E -->|"否"| F{"选择性足够 / 统计新鲜?"}
    F -->|"否"| F1["可能仍扫表<br/>ANALYZE TABLE / 直方图 / 复核索引"]
    F -->|"是"| G["索引可用<br/>核对 key_len 与 Extra"]
    classDef bad fill:#cf222e,stroke:#82071e,color:#ffffff
    classDef warn fill:#bf8700,stroke:#7d4e00,color:#ffffff
    classDef good fill:#2da44e,stroke:#116329,color:#ffffff
    class A1,B1,C1,D1 bad
    class E1,F1 warn
    class G good
```

## 7 WHERE 与范围优化

### 7.1 范围条件如何被提取

范围优化器对每个候选索引尝试从 WHERE 提取区间。提取过程：不能用于范围的条件被替换成 TRUE（不是直接删，以免漏行），重叠区间合并，空区间移除。官方例子：

```sql
WHERE (key1 < 'abc' AND (key1 LIKE 'abcde%' OR key1 LIKE '%b'))
   OR (key1 < 'bar' AND nonkey = 4)
   OR (key1 < 'uux' AND key1 > 'z')
```

`nonkey=4` 与 `key1 LIKE '%b'` 不能用于范围，替换为 TRUE；`key1<'uux' AND key1>'z'` 恒假移除；最终化简为 `key1<'abc' OR key1<'bar'` 再合并。理解这个过程，就知道为什么「加了索引但计划没走」有时是条件本身无法构成区间。

单列索引的范围条件：BTREE/HASH 都支持 `=`、`<=>`、`IN()`、`IS NULL`、`IS NOT NULL`；BTREE 额外支持 `>`、`<`、`>=`、`<=`、`BETWEEN`、`!=`、`<>` 以及不以通配符开头的常量 `LIKE`。多列索引按 §6.1 的截断规则推进。

### 7.2 Skip Scan

复合索引 `(f1,f2)`，查询只有 `WHERE f2>300`（缺最左前缀 f1），通常不能范围扫描。Skip Scan 的思路：跳过 f1 的每个 distinct 值，对每个值构造 `f1=该值 AND f2>300` 的子范围扫描。适用条件严格：单表、无 GROUP BY/DISTINCT、只引用索引内列、前缀部分是常量等值（含 IN）、合取范式、C 列上有范围条件等。`Extra` 显示 `Using index for skip scan`。

本机实测（§13.2）：`t_skip(f1,f2)` 主键，`WHERE f2>300` 走 skip scan；optimizer trace 里 `best_skip_scan_summary.chosen=true`，而普通 `range_scan_alternatives` 是 `no_valid_range_for_this_index`。这说明 skip scan 是「没有有效普通范围时的补救」，不是首选；f1 的 distinct 值越多，skip scan 越贵。

### 7.3 ICP（Index Condition Pushdown）

无 ICP 时：引擎按索引定位行、回表读整行、交给 server 层判 WHERE。有 ICP 时：若 WHERE 的一部分能只用索引列判断，server 把这部分下推给引擎，引擎**先判索引项，满足才回表**。减少回表次数与 server/engine 交互次数。

适用条件：range/ref/eq_ref/ref_or_null 且需要回表；InnoDB/MyISAM（含分区）；**InnoDB 仅二级索引**（聚簇索引整行已在缓冲池，ICP 不省 IO）；虚拟生成列上的二级索引不支持；含子查询、存储函数、触发条件的条件不能下推。`Extra` 显示 `Using index condition`（不是 `Using index`，因为仍要回表）。默认开启，`index_condition_pushdown` 开关控制。

官方例子：`INDEX(zipcode,lastname,firstname)`，`WHERE zipcode='95054' AND lastname LIKE '%etrunia%' AND address LIKE '%Main Street%'`。zipcode 定位范围，lastname 条件经 ICP 在索引项上先判，避免为所有 zipcode 匹配行回表。本机实测（§13.1）people 表正是这个模式，`Extra: Using index condition`。

### 7.4 索引合并

Index Merge 用多个范围扫描合并结果，**只合并单表的扫描**，不跨表。三种算法：

- **intersection**：多个 AND 条件，每个是「N 部分索引的全部 N 列等值」或 InnoDB 主键上的范围。同时扫各索引取行序列交集。若所有被用列都被索引覆盖，可不回表（`Using index`）。
- **union**：多个 OR 条件，每个满足 intersection 的条件或是 InnoDB 主键范围。取并集。
- **sort_union**：OR 条件但不满足 union（如范围条件），先取所有行 ID 排序再返回。

`type=index_merge`，`key` 是索引列表，`Extra` 是 `Using intersect/union/sort_union(...)`。开关 `index_merge`、`index_merge_intersection`、`index_merge_union`、`index_merge_sort_union` 默认全 on。限制：不适用于全文索引；深层 AND/OR 嵌套计划不佳时用分配律展开。本机实测（§13.1）：`t_or WHERE k1=1 OR k2=2` 走 `Using union(i1,i2)`。

### 7.5 MRR 与 BKA

**MRR（Disk-Sweep Multi-Range Read）**：二级索引范围扫描会引发大量随机回表 IO。MRR 先只扫索引收集键，按主键（行 ID）排序，再按主键顺序回表，把随机 IO 变顺序。`Extra: Using MRR`。覆盖索引时不需要回表，MRR 无收益。开关 `mrr`（默认 on）与 `mrr_cost_based`（默认 on，按成本决定用不用；off 则尽可能用）。缓冲大小参考 `read_rnd_buffer_size`。虚拟生成列二级索引不支持。

**BKA（Batched Key Access）**：join 时对被 join 表用索引访问 + join buffer，批量提交键访问，配合 MRR 提高效率。支持 inner/outer/semijoin。开关 `batched_key_access` 默认 **off**，要用需开启并配合 `mrr=on,mrr_cost_based=off`。`Extra: Using join buffer (Batched Key Access)`。本机实测（§13.2）：开启后 users join orders 出现 BKA。

### 7.6 范围优化的内存上限

`range_optimizer_max_mem_size`（默认 8388608=8MiB，0 表示无限制）限制范围优化器考虑的内存。超限则**放弃范围访问，改用其他方法（含全表扫描）**，并产生警告 3170：

```text
Warning 3170 Memory capacity of N bytes for 'range_optimizer_max_mem_size' exceeded.
Range optimization was not done for this query.
```

对 UPDATE/DELETE，若因此回退全表扫描且 `sql_safe_updates` 开启，会**报错**而非警告（因为没用键定位要改的行）。估算内存：单候选键下每个 OR 谓词约 230 字节。本机实测（§13.5）：把上限设成 1024 字节后，20 个值的 IN 列表回退 ALL 并出现警告 3170。大 IN 列表计划突然变全表扫描时，先查这个变量。

### 7.7 常量折叠与 WHERE 化简

优化器在准备/优化阶段做大量自动化简：去多余括号、常量折叠（`(a<b AND b=c) AND a=5` → `b>5 AND b=c AND a=5`）、恒真/恒假条件移除、索引用的常量表达式只求值一次、越界常量比较折叠（`TINYINT UNSIGNED c < 256` → `WHERE 1`）。8.0.16 起常量折叠能在优化期处理越界/边界比较，而非逐行执行期。

实践含义：**不要为了「帮优化器」而手工做这些化简**，优化器自己会做，手工反而降低可读性。把精力放在它做不到的事上：索引设计、统计信息、写法改写。

## 8 JOIN 优化

### 8.1 嵌套循环与哈希连接

MySQL 的 join 基础是嵌套循环：从第一张表读一行，到第二张表找匹配，再到第三张表，处理完回溯。当被 join 表无可用索引时，8.0.18 之前用 Block Nested-Loop（BNL，把外表行攒进 join buffer 再扫内表），8.0.18 引入哈希连接，**8.0.20 起 BNL 不再使用，凡原先 BNL 处一律哈希连接**，即使没有等值条件（笛卡尔积也用哈希连接）。

哈希连接的条件与行为（8.4 手册）：

- 默认尽可能用哈希连接。控制用 `BNL`/`NO_BNL` hint 或 `block_nested_loop=on/off`（注意：`hash_join` 开关与 `HASH_JOIN`/`NO_HASH_JOIN` hint 自 8.0.19 起失效，保留但无效）。
- 每个 join 有等值条件且无索引可用于 join 条件时用哈希连接；有索引仅用于单表谓词时也可用。
- 多表 join 只要每对表至少一个等值条件即可；非等值条件在内连接里作为 join 后的 Filter，在外连接/半连接/反连接里作为 join 的一部分打印。
- 支持 inner 非等值、semijoin、antijoin、left/right outer（right 一律重写为 left）、笛卡尔积。
- 内存上限 `join_buffer_size`；超限用磁盘文件。若磁盘文件数超过 `open_files_limit`，join 可能失败——增大 `join_buffer_size` 或 `open_files_limit`。
- join buffer 增量分配，小查询不会一下占满；但**外连接会分配整个 buffer**。
- 8.0.23 重写哈希表，修复只能用约 2/3 join buffer 的问题，更省内存、更快。

TRADITIONAL 里哈希连接显示为 `Using join buffer (hash join)`；TREE 里显示 `Inner hash join (...)` 与 `Hash` 节点。本机实测（§13.2）：两张无索引表 join，TREE 给出 `Inner hash join` + 两个 `Table scan` + `Hash`。

```mermaid
flowchart TD
    J["两表 join"] --> K{"join 列有可用索引?"}
    K -->|"有"| L["Nested loop + 索引查找<br/>eq_ref / ref"]
    K -->|"无"| M{"有等值条件?"}
    M -->|"有"| N["Inner hash join<br/>build 侧建哈希, probe 侧探测"]
    M -->|"无"| O["Inner hash join (no condition)<br/>笛卡尔积也走哈希"]
    L --> P{"被 join 表批量键访问划算?"}
    P -->|"是且开启 BKA"| Q["Batched Key Access + MRR"]
    P -->|"否"| L
    N --> R{"join_buffer_size 够?"}
    R -->|"不够"| S["落盘哈希连接<br/>受 open_files_limit 限制"]
    R -->|"够"| N
    classDef idx fill:#2da44e,stroke:#116329,color:#ffffff
    classDef hash fill:#1f6feb,stroke:#0b3d91,color:#ffffff
    classDef warn fill:#bf8700,stroke:#7d4e00,color:#ffffff
    class L,Q idx
    class N,O hash
    class S warn
```

### 8.2 半连接与反连接

`IN`/`= ANY`/`EXISTS` 子查询若只关心「有没有匹配」而非匹配次数，优化器在准备期把它转成**半连接**（每行外层只返回一次）。`NOT IN`/`NOT EXISTS`/`IN ... IS NOT TRUE`/`EXISTS ... IS FALSE` 等否定形式转成**反连接**（无匹配才返回）。8.0.16 起 `EXISTS` 与 `IN` 享受同样转换，并会去相关「平凡相关等式」。

半连接候选策略（按成本选）：

- **table pullout**：把子查询表拉到外层做 inner join。
- **Duplicate Weedout**：先当普通 join 跑，再用临时表去重。
- **FirstMatch**：扫内表时遇到同一值组的多个实例只取一个，短路扫描。
- **LooseScan**：用索引从每个值组取一个值。
- **Materialization**：把子查询物化成带索引的临时表再 join，索引去重并加速查找。

开关：`semijoin` 总开关，`firstmatch`/`loosescan`/`duplicateweedout`/`materialization` 细粒度，默认全 on。`duplicateweedout` 关闭时除非其他策略也都关否则不用它；关掉它偶尔因贪心剪枝产生差计划，可 `optimizer_prune_level=0`。

子查询能转半连接的条件：在 WHERE/ON 顶层（可 AND 项）、单 SELECT 无 UNION、无 HAVING、无聚合、无 LIMIT、外层不用 STRAIGHT_JOIN、表数不超上限等。`DISTINCT`/`GROUP BY`（无聚合时）/`ORDER BY` 允许但被忽略。

**反连接的 NULL 陷阱**：官方明确「被比较表达式可空时，反连接转换多数情况下不能应用」。更根本的是 SQL 三值逻辑：`NOT IN (子查询含 NULL)` 结果为 UNKNOWN，**一行都不返回**。本机实测（§13.2）：`t_nullsub` 含一个 NULL，`class WHERE class_num NOT IN (SELECT order_id FROM t_nullsub)` 返回 0 行，而等价 `NOT EXISTS` 返回 98 行。这是「NOT IN 改 NOT EXISTS」背后的真实语义差异，不只是性能。

**STRAIGHT_JOIN 的副作用**：强制 join 顺序会**禁用半连接转换**。本机实测（§13.2）：`SELECT STRAIGHT_JOIN ... WHERE class_num IN (SELECT ...)` 的计划退化为 `DEPENDENT SUBQUERY`（index_subquery），不再半连接。所以 STRAIGHT_JOIN 不是无害的「固定顺序」，它可能让子查询逐行重算。

### 8.3 子查询物化

物化把子查询结果生成临时表（通常内存），首次需要时物化，之后复用；可建哈希索引去重并加速查找。太大则落盘。开关 `materialization`。物化避免把非相关子查询重写成相关子查询逐行执行。适用谓词包括 `(OE1,...) [NOT] IN (SELECT ...)`（内外表达式不可空时多列）、单列可空 `OE [NOT] IN (SELECT IE)`、以及 IN/NOT IN 结果为 UNKNOWN 的情形。

### 8.4 派生表、视图、CTE：合并还是物化

优化器对派生表/视图/CTE 有两种策略：**合并**进外层查询块，或**物化**成内部临时表。能合并就合并（避免无谓物化、便于条件下推）。合并后外层引用超过 61 张基表则改物化。

派生表里的 ORDER BY 只有满足全部条件才传播到外层：外层无分组/聚合、无 DISTINCT/HAVING/ORDER BY、且该派生表是 FROM 唯一来源。否则忽略。

控制手段：`MERGE`/`NO_MERGE` hint，`derived_merge` 开关。

### 8.5 派生表条件下推（8.0.22+）

派生表无法合并（如含聚合）时，外层 WHERE 可下推进物化派生表，减少要处理的行：

- 派生表无聚合/窗口函数：外层 WHERE 直接下推（含 AND/OR 组合）。
- 有 GROUP BY 无窗口函数：引用非 GROUP BY 列的条件转成 **HAVING** 下推。
- 有 GROUP BY：引用 GROUP BY 列的条件直接下推为 WHERE；混合时前者下推 WHERE、后者下推 HAVING。

开关 `derived_condition_pushdown` 默认 on；hint `DERIVED_CONDITION_PUSHDOWN`/`NO_DERIVED_CONDITION_PUSHDOWN`。本机实测（§13.2）：`SELECT * FROM (SELECT user_id,SUM(amount) s FROM orders GROUP BY user_id) d WHERE d.s>10000` 的 TREE 里，`Filter: sum(orders.amount)>10000` 出现在 Materialize 内部、Group aggregate 之上——条件确实下推了。

### 8.6 外连接化简与 join 顺序

解析期 RIGHT JOIN 一律转 LEFT JOIN；inner join 表达式转成表列表 + WHERE 合取。外连接计划只考虑「外表先于内表访问」的顺序（嵌套循环算法要求）。若 WHERE 里有对内表的强限制条件，优化器可能把外连接化简为内连接（因为 NULL 补齐行会被 WHERE 过滤掉）。

join 顺序由优化器按成本决定，倾向把前缀行数小的表放前面（condition filtering，§5）。可用 hint 干预：`JOIN_ORDER`、`JOIN_PREFIX`、`JOIN_SUFFIX`、`JOIN_FIXED_ORDER`。本机实测（§13.2）：`JOIN_ORDER(orders,users)` 强制 orders 先扫，计划变成 orders 全扫 + users 主键单行查找，成本远高于优化器自选的 users 先 ref。这印证「hint 是最后手段」——强制顺序常常更差。

## 9 ORDER BY、GROUP BY、DISTINCT 与 LIMIT

### 9.1 索引满足 ORDER BY 的条件

索引能消除排序的前提：ORDER BY 列是某索引的最左前缀，或 unused 部分与额外 ORDER BY 列在 WHERE 里是常量。若索引不覆盖查询所有列，只有索引访问比其他方式便宜时才用。官方给出的可用情形包括：`ORDER BY key_part1,key_part2`；`WHERE key_part1=常量 ORDER BY key_part2`；混合方向但索引方向匹配（或反向扫）；`WHERE key_part1>常量 ORDER BY key_part1 ASC` 等。

不能用索引消除排序的情形：ORDER BY 用了不同索引；用了索引的非连续部分；取行索引与排序索引不同；ORDER BY 是表达式（`ABS(key)`、`-key`）；多表 join 且 ORDER BY 列不全来自第一张非 const 表；ORDER BY 与 GROUP BY 表达式不同；只索引了列前缀；HASH 索引不存序。

别名陷阱：`SELECT ABS(a) AS a FROM t ORDER BY a` 里的 `a` 指别名（即 ABS(a)），索引不可用；`SELECT ABS(a) AS b FROM t ORDER BY a` 里的 `a` 指原列，索引可用。

### 9.2 filesort 的三种 sort_mode

索引消不掉排序时做 filesort。`sort_buffer_size`（默认 256KiB）按需增量分配，结果集太大则用临时磁盘文件。optimizer trace 的 `filesort_summary` 给出 `sort_mode`：

- `<sort_key, rowid>`：排序元组 = 排序键 + 行 ID，排完按 rowid 回表读行。
- `<sort_key, additional_fields>`：元组含排序键 + 查询引用的列，排完直接从元组读列。
- `<sort_key, packed_additional_fields>`：同上但附加列紧凑打包（非定长编码）。

`peak_memory_used` 是排序峰值内存（≤ sort_buffer_size）。`Sort_merge_passes` 状态变量看合并临时文件的次数。`max_sort_length`（默认 1024）影响长字符串列在排序缓冲里占的大小。`read_rnd_buffer_size` 影响按 rowid 回表批量。`tmpdir` 可指到专用文件系统（多路径轮询，要不同物理盘）。

**filesort 不一定落盘**。单表 `ORDER BY 非索引列 LIMIT [M,]N` 这类查询常能完全内存排序。`EXPLAIN` 不区分内存/磁盘 filesort，要看 trace 的 `filesort_priority_queue_optimization`。

### 9.3 LIMIT 与优先队列

LIMIT 让优化器提前终止：

- 只取少量行时，可能用索引而非全表扫描。
- `LIMIT + ORDER BY`：找到前 ROW_COUNT 行就停止排序，而非排完全部。若用索引排序极快；若必须 filesort，则选出所有匹配行、排大部分，找到前 ROW_COUNT 后不再排剩余。
- `LIMIT + DISTINCT`：找到 ROW_COUNT 个唯一行就停。
- `GROUP BY` 按索引序读时，LIMIT 不算多余的组。
- 发送够行数就中止查询（除非 `SQL_CALC_FOUND_ROWS`）。
- `LIMIT 0` 快速返回空集（可验证查询合法性/取列类型）。
- 无索引排序但有 LIMIT 时，可能用内存 filesort 避免合并文件。

带 LIMIT 的 ORDER BY 常用**优先队列**（堆）而非全排序：只维护 Top-N。本机实测（§13.3）trace 的 `filesort_summary` 里 `unpacked_addon_fields: "using_priority_queue"`、`sort_algorithm: "std::sort"`、`num_rows_found: 40`，说明 40 行里取 Top-10 用了优先队列。

### 9.4 排序的非确定性与 prefer_ordering_index

官方明确：ORDER BY 列值相同的行，返回顺序**不确定**，可能随计划（含 LIMIT）变化。要保证稳定顺序，ORDER BY 要加唯一列做 tie-breaker（如 `ORDER BY category, id`）。分页场景尤其重要——否则翻页可能重复或漏行。

`prefer_ordering_index`（默认 on，8.0.21+）：有 ORDER BY/GROUP BY + LIMIT 时，优化器默认偏好有序索引以加速。设 off 可关闭。官方例子：`WHERE id2>3 ORDER BY id1 LIMIT 2`，on 时走 PRIMARY（有序）+ Using where，off 时走 i（含 id2）+ filesort。本机实测（§13.3）在 100 行小表上两种设置计划相同（都走 PRIMARY），说明该开关的效果依赖数据分布与成本，不是开关一拨计划就变。

### 9.5 GROUP BY：Loose 与 Tight Index Scan

GROUP BY 最通用做法是全扫 + 临时表分组。能用索引时避免临时表，前提：GROUP BY 列都来自同一索引，且索引有序（BTREE 而非 HASH）。两种方式：

- **Loose Index Scan**：只读每组少量键。条件：单表；GROUP BY 是索引最左前缀且无其他列；聚合只用 MIN/MAX 且同一列、紧跟 GROUP BY 列；索引其余被引用部分须常量等值；列须全值索引非前缀。`Extra: Using index for group-by`。也支持 `AVG(DISTINCT)`/`SUM(DISTINCT)`/`COUNT(DISTINCT)`。
- **Tight Index Scan**：先范围扫描再分组，不要求 GROUP BY 是最左前缀的全部，但需索引能覆盖范围条件。

本机实测（§13.3）：`SELECT user_id,MIN(created_at) FROM orders GROUP BY user_id` 走 Loose Index Scan（`Using index for group-by`，type=range）；`SELECT status,COUNT(*) FROM orders GROUP BY status` 走 idx_status 全索引扫描（type=index，Using index），无临时表。

**8.4 重要变化**：8.3 及更低 GROUP BY 在某些条件下隐式排序，8.4 不再如此。所以 8.4 里 `ORDER BY NULL` 抑制隐式排序已无必要；要有序必须显式 ORDER BY。从 8.0 升 8.4 时，依赖 GROUP BY 隐式排序的查询结果顺序可能变。

### 9.6 DISTINCT 与内部临时表

DISTINCT 在很多情况下可转成 GROUP BY 的松散索引扫描。需要临时表时，8.4 默认内存引擎是 **TempTable**（`internal_tmp_mem_storage_engine=TempTable`），支持 VARCHAR/VARBINARY/BLOB；`tmp_table_size`（默认 16MiB）限制单个内存临时表，超限转 InnoDB 磁盘临时表；全局 TempTable 资源由 `temptable_max_ram`、`temptable_max_mmap` 控制。`Using temporary` 提示用了临时表，`sys.statements_with_temp_tables` 按磁盘/内存临时表数排序找问题语句。

```mermaid
flowchart TD
    O["ORDER BY / GROUP BY"] --> P{"列是某有序索引最左前缀<br/>或常量补齐?"}
    P -->|"是且覆盖或够便宜"| Q["索引序读取<br/>无 filesort / 无临时表"]
    P -->|"否"| R{"GROUP BY?"}
    R -->|"是, 满足 Loose 条件"| S["Loose Index Scan<br/>Using index for group-by"]
    R -->|"否或不满足"| T["filesort / 内部临时表"]
    T --> U{"有 LIMIT?"}
    U -->|"是"| V["优先队列 Top-N<br/>内存 filesort"]
    U -->|"否"| W["全量排序<br/>sort_buffer_size 不够则落盘"]
    Q --> X["稳定顺序需 tie-breaker"]
    S --> X
    V --> X
    W --> X
    classDef good fill:#2da44e,stroke:#116329,color:#ffffff
    classDef mid fill:#bf8700,stroke:#7d4e00,color:#ffffff
    classDef bad fill:#cf222e,stroke:#82071e,color:#ffffff
    class Q,S good
    class T,V mid
    class W bad
    class X mid
```

## 10 深分页与 Top-N

### 10.1 OFFSET 为什么越翻越慢

`LIMIT N OFFSET M` 的语义是「按序生成前 M+N 行，丢弃前 M 行，返回 N 行」。数据库**不能跳到第 M+1 行**，只能逐行计数跳过。所以 OFFSET 越大，扫了不用的行越多，成本随偏移线性增长。这与「有没有索引」是两回事：索引能加速定位与有序读取，但消不掉「必须数过前 M 行」的语义。

本机实测（§13.4，orders 20 万行）把这件事量化了：

| 写法 | 计划要点 | actual time（首行..总） | 实际扫描行数 |
|---|---|---|---|
| `ORDER BY id LIMIT 10 OFFSET 190000` | Index scan on PRIMARY + Limit/Offset | 32.9..32.9 ms | 190010 |
| `WHERE id>190000 ORDER BY id LIMIT 10`（keyset） | Index range scan over (190000<id) + Limit | 0.0587..0.0616 ms | 10 |
| 延迟关联（子查询取 id 再 join 回表） | Covering index scan 190010 + 10 次主键单行查找 | 21.7..21.7 ms | 190010 索引项 + 10 回表 |
| `ORDER BY created_at,id LIMIT 10 OFFSET 190000` | Table scan 200000 + Sort（优先队列）+ Limit/Offset | 81.5..81.5 ms | 200000 |
| 二级索引延迟关联 | Covering index scan idx_created 190010 + 10 次主键查找 | 17.7..17.7 ms | 190010 索引项 + 10 回表 |
| 覆盖索引深分页（只取索引列） | Covering index scan idx_created + Limit/Offset | 18..18 ms | 190010 |

读法：keyset 把 19 万行的扫描变成 10 行，耗时从 32.9ms 降到 0.06ms；延迟关联仍要扫 19 万索引项，但只回表 10 次，比 `SELECT *` 直接 OFFSET 便宜；二级索引 OFFSET 甚至触发全表扫描 + 排序（优化器认为扫表 + 优先队列比走 idx_created 回表 19 万次便宜），延迟关联用覆盖索引把回表压到 10 次后降到 17.7ms。

### 10.2 keyset / seek 分页

keyset（游标/seek）分页不问「跳过多少行」，而问「从上一页最后一条之后取」。单列唯一有序键（通常主键）：

```sql
-- 第一页
SELECT * FROM orders ORDER BY id LIMIT 10;
-- 下一页：记住上一页最后一条 id
SELECT * FROM orders WHERE id > :last_id ORDER BY id LIMIT 10;
```

`WHERE id>:last_id` 是范围条件，索引直接定位起点，耗时与页深无关。代价：**不能随机跳到第 N 页**，只能连续翻；反向翻要反转比较与排序方向。适合无限滚动、列表流。

复合排序键（如 `ORDER BY created_at DESC, id DESC`）要用行值比较或展开式。这里有一个**来源冲突**，按 §5.2 并列写出：

- 《Use The Index, Luke》「Paging Through Results」写：MySQL 能正确求值行值表达式，但**不能把行值用作索引访问谓词**（ranges supported 一栏 MySQL 为否），并给出展开近似写法。
- MySQL 8.4 官方《Range Optimization》写：优化器能对 `(col1,col2) IN (('a','b'),('c','d'))` 这类**行值 IN** 应用范围扫描（条件：仅 IN 非 NOT IN、左侧仅列引用、右侧仅运行时常量、右侧多于一个行值）。

两者并不完全矛盾：官方支持的是**行值 IN 的等值范围**，而《Use The Index, Luke》说的是**行值 `<`/`>` 比较**用作访问谓词。本机实测（§13.4）验证了后者在 8.4.13 仍成立：

```text
-- 行值比较: WHERE (created_at,id) > ('2024-06-01 00:00:00', 100000)
-> Index scan on orders using idx_created  (actual time=0.0235..33.5 rows=41658 loops=1)
   -- 全索引扫描, 逐行 Filter, 扫到第 41658 行才凑够 10 行, 35.3ms

-- 展开式: WHERE created_at > '2024-06-01' OR (created_at='2024-06-01' AND id>100000)
-> Index range scan on orders using idx_created over (...) with index condition  (actual time=0.224..0.225 rows=10 loops=1)
   -- 真正的范围扫描 + ICP, 0.225ms
```

结论：在 MySQL 8.4 做复合键 keyset，**用展开式（OR + AND）而不是行值 `<`/`>`**，才能拿到范围扫描。行值 IN 的多点等值查找则可用范围。

### 10.3 延迟关联与覆盖索引子查询

必须支持跳页、又必须返回全字段时，用延迟关联（late row lookup）：先用覆盖索引子查询取出目标页的主键，再 join 回原表取全字段。

```sql
SELECT o.*
FROM orders o
JOIN (SELECT id FROM orders ORDER BY created_at, id LIMIT 190000, 10) x
  ON o.id = x.id;
```

子查询只扫索引（覆盖），回表只发生 10 次。它没有消除 OFFSET 的 O(M) 扫描，但把「扫 M 行整行」降成「扫 M 个索引项 + 回表 N 次」，在宽表/二级索引排序场景收益明显（实测 81.5ms → 17.7ms）。若查询本就只取索引列，直接覆盖索引深分页即可（18ms）。

### 10.4 分页的一致性

OFFSET 分页在并发写入下不稳定：两次翻页之间插入/删除行会让结果偏移，导致重复或漏行。keyset 用值定位，天然稳定（只要游标键不被更新）。产品上必须跳页时，常见折中是前几页用 OFFSET、深页切 keyset，或限制最大页数、缓存热点页。排序键务必加唯一 tie-breaker（§9.4），否则即使没有并发写，相同排序值的行顺序也不确定。

### 10.5 COUNT、FOUND_ROWS 与 ORDER BY RAND()

**COUNT(*) 的 InnoDB 行为**（官方《Aggregate Functions》）：InnoDB 不保存表行数（并发事务看到的行数不同），`COUNT(*)` 只数当前事务可见的行。无 WHERE/GROUP BY 时，InnoDB **遍历最小的可用二级索引**（除非 hint 指定别的索引）；无二级索引则扫聚簇索引。索引记录不在缓冲池时会慢。要更快可用计数表（但高并发更新同一计数行扩展性差），近似值可用 `SHOW TABLE STATUS`。**`COUNT(*)` 与 `COUNT(1)` InnoDB 处理方式相同，无性能差异**。本机实测（§13.5）：`SELECT COUNT(*) FROM orders` 走 `idx_status`（最小二级索引，key_len=1），type=index、Using index。

**SQL_CALC_FOUND_ROWS / FOUND_ROWS() 已弃用**（8.0 手册 SELECT 章节明确 deprecated，预期未来移除）。分页总数不要再用它；官方建议的替代是单独跑一条 COUNT 查询。

**ORDER BY RAND()** 会给每行算随机值再排序，无法用索引消除排序，大表上极贵。取随机样本应改用其他方法（如先取主键范围再随机、或应用层抽样），不要在大表上 `ORDER BY RAND() LIMIT N`。

```mermaid
flowchart TD
    P["分页需求"] --> Q{"需要随机跳页?"}
    Q -->|"否, 连续翻/无限滚动"| K["keyset: WHERE 键 > 游标<br/>复合键用展开式, 加 tie-breaker"]
    Q -->|"是"| R{"页深?"}
    R -->|"浅"| O["OFFSET + 覆盖索引<br/>限制最大页数"]
    R -->|"深"| L["延迟关联: 覆盖子查询取主键<br/>再 join 回表"]
    K --> S["稳定且与页深无关"]
    L --> T["仍 O(M) 扫描索引项<br/>但回表只 N 次"]
    O --> U["并发写下可能重复/漏行"]
    classDef good fill:#2da44e,stroke:#116329,color:#ffffff
    classDef mid fill:#bf8700,stroke:#7d4e00,color:#ffffff
    classDef warn fill:#cf222e,stroke:#82071e,color:#ffffff
    class K,S good
    class L,T,O mid
    class U warn
```

## 11 慢查询定位工作流

### 11.1 慢查询日志

慢日志记录执行超过 `long_query_time`（默认 10s，最小 0，可微秒级）且检查行数至少 `min_examined_row_limit`（默认 0）的语句。默认关闭，`--slow_query_log[=0|1]` 开启，`slow_query_log_file` 指定文件（默认 `host_name-slow.log`，数据目录），`log_output` 指定 FILE/TABLE。

判定顺序（官方）：

1. 非管理语句，或 `log_slow_admin_statements` 开启（管理语句含 ALTER/ANALYZE/CHECK/CREATE INDEX/DROP INDEX/OPTIMIZE/REPAIR）。
2. 执行时间 ≥ long_query_time，或 `log_queries_not_using_indexes` 开启且语句未用索引做行查找（少于 2 行的表即使开也不记）。
3. 检查行数 ≥ min_examined_row_limit。
4. 未被 `log_throttle_queries_not_using_indexes` 限流（默认 0 不限；正值是每分钟上限，首个此类查询开 60s 窗口，超限抑制，窗口结束记一条汇总）。

`log_timestamps` 控制文件日志时区（不影响日志表，表里可用 CONVERT_TZ 转）。副本默认不记复制来的慢查询，`log_slow_replica_statements` 开启，但 ROW 格式复制下无效（只有 STATEMENT/MIXED 以语句格式记的才进副本慢日志）。`--log-short-format` 少记信息。**获取初始锁的时间不计入执行时间**，语句执行完释放锁后才写日志，日志顺序未必等于执行顺序。

本机实测（§13.6）慢日志原文片段：

```text
# Query_time: 0.082049  Lock_time: 0.000002 Rows_sent: 1  Rows_examined: 390010
EXPLAIN ANALYZE SELECT * FROM orders ORDER BY created_at, id LIMIT 10 OFFSET 190000;
# Query_time: 0.028627  Lock_time: 0.000001 Rows_sent: 1  Rows_examined: 200000
SELECT COUNT(*) FROM orders WHERE remark LIKE '%99999%';
```

`Rows_examined` 远大于 `Rows_sent` 是「扫了不用」的直接证据。注意本机开了 `log_queries_not_using_indexes`，所以连快查询也进了日志——生产开这个开关要配合限流，否则日志暴涨。

### 11.2 汇总工具：mysqldumpslow 与 pt-query-digest

**mysqldumpslow**（随 MySQL 发行版）解析慢日志并汇总，把数字/字符串抽象成 N/'S'，按相似查询分组。`-s t` 按总时间排序、`-t N` 取前 N 条。本机容器镜像未含 Perl，故未运行 mysqldumpslow；慢日志原文已捕获，工具用法以官方手册为准。

**pt-query-digest**（Percona Toolkit）分析慢日志、general log、binlog，也能分析 `SHOW PROCESSLIST` 与 tcpdump 抓的 MySQL 协议数据。默认按 **fingerprint** 分组、按查询时间降序报告（最慢在前）。报告含 Query_time、Lock_time、Rows_sent、Rows_examined 等属性的分布与方差，可用 `--order-by`、`--limit`、`--outliers`、`--filter` 定制。它比 mysqldumpslow 更适合做趋势分析与离群查询定位。来源是 Percona Toolkit 源码内嵌 POD（`bin/pt-query-digest`）。

### 11.3 Performance Schema digest 与 sys 视图

语句消化（digest）在解析器里把 SQL 归一化并算 SHA-256，相似语句归为一组，每组存一个代表性样本。`max_digest_length` 决定归一化可用字节，超出截断（之后不同的语句会被视为相同）。`events_statements_summary_by_digest` 按 digest 累计 `COUNT_STAR`、`SUM_ROWS_EXAMINED`、`SUM_TIMER_WAIT` 等，是找「哪类查询总体最贵」的主表。

`sys` schema 在其上封装了可读视图，优化常用：

| 视图 | 用途 |
|---|---|
| `sys.statements_with_full_table_scans` | 做过全表扫描的归一化语句，按全扫时间占比与总延迟降序 |
| `sys.statements_with_runtimes_in_95th_percentile` | 运行时间在 95 分位的语句，按平均延迟降序 |
| `sys.statements_with_sorting` | 做过排序的语句，按总延迟降序 |
| `sys.statements_with_temp_tables` | 用过临时表的语句，按磁盘/内存临时表数降序 |
| `sys.schema_tables_with_full_table_scans` | 哪些表被全扫，按扫描行数降序 |
| `sys.schema_index_statistics` | 索引使用统计，按索引总延迟降序 |
| `sys.schema_unused_indexes` | 无使用事件的索引（需负载有代表性） |
| `sys.schema_redundant_indexes` | 冗余/被覆盖的索引 |

本机实测（§13.6）：`sys.statements_with_full_table_scans` 把深分页 EXPLAIN ANALYZE 排在前面（rows_examined_avg=390010）；digest 表里 INSERT...SELECT 建数据语句因 SUM_ROWS_EXAMINED 大排在前面——这提醒我们 digest 排序要看业务查询，建数据/运维语句要排除。

### 11.4 optimizer trace

trace 回答「为什么选这个计划」。用法：

```sql
SET optimizer_trace='enabled=on';
-- 执行目标语句（只能 trace 当前会话的语句）
SELECT TRACE FROM INFORMATION_SCHEMA.OPTIMIZER_TRACE\G
SET optimizer_trace='enabled=off';
```

trace 里能看到 `range_analysis`（potential_range_indexes、range_scan_alternatives、skip_scan、chosen_range_access_summary）、`considered_execution_plans`（各 join 顺序的成本比较）、`filesort_summary`、`join_optimization` 等。`optimizer_trace_max_mem_size`（默认 1MiB）限制 trace 内存。trace 格式与内容**跨版本可能变**，脚本解析要谨慎。

本机实测（§13.2）skip scan 的 trace：`best_skip_scan_summary` 的 `type=skip_scan`、`index=PRIMARY`、`key_parts_used_for_access=["f1","f2"]`、`range=["300 < f2"]`、`chosen=true`；而 `range_scan_alternatives` 是 `no_valid_range_for_this_index`。这就是「为什么走 skip scan 而不是普通 range」的直接证据。

### 11.5 线上正在跑的慢查询

`SHOW PROCESSLIST` / `performance_schema.threads` 找正在执行的连接，`EXPLAIN FOR CONNECTION id` 拿它的计划（需 PROCESS 权限）。本机实测（§13.6）：对一个 `SELECT SLEEP(8) FROM orders LIMIT 1` 的连接执行 `EXPLAIN FOR CONNECTION`，拿到 type=index、key=idx_status 的计划。这比让业务方复现 SQL 再 EXPLAIN 更直接。

区分「执行慢」与「等锁慢」：慢日志 `Lock_time` 高而 `Query_time` 也高，可能是锁等待；`Query_time` 高但 `Rows_examined` 小，可能是锁/资源等待而非扫描。锁等待要看 `performance_schema.data_locks`/`data_lock_waits`、`sys.innodb_lock_waits`，那是《数据库索引与事务》的锁章节范畴，本篇不展开。

```mermaid
flowchart TD
    A["告警 / 用户反馈慢"] --> B{"有慢日志或 digest?"}
    B -->|"有"| C["pt-query-digest / sys 视图<br/>找最贵 fingerprint"]
    B -->|"没有, 正在跑"| D["SHOW PROCESSLIST<br/>EXPLAIN FOR CONNECTION"]
    C --> E["EXPLAIN + EXPLAIN ANALYZE<br/>估计 vs 实际"]
    D --> E
    E --> F{"Rows_examined >> Rows_sent?"}
    F -->|"是"| G["访问路径 / 索引 / 分页问题<br/>§6 §7 §10"]
    F -->|"否"| H{"Lock_time 高?"}
    H -->|"是"| I["锁等待 / 并发问题<br/>转锁与事务诊断"]
    H -->|"否"| J["排序 / 临时表 / 资源<br/>§9 §11.3"]
    G --> K["optimizer trace 看决策<br/>改后回归验证"]
    I --> K
    J --> K
    classDef entry fill:#1f6feb,stroke:#0b3d91,color:#ffffff
    classDef diag fill:#8250df,stroke:#4c2889,color:#ffffff
    classDef act fill:#2da44e,stroke:#116329,color:#ffffff
    class A,B,F,H entry
    class C,D,E diag
    class G,I,J,K act
```

## 12 改写与 hints 工具箱

### 12.1 optimizer hints 与 index hints 的区别

两套 hint 机制不同：

- **optimizer hints**：写在 `/*+ ... */` 注释里，紧跟语句初始关键字（SELECT/INSERT/REPLACE/UPDATE/DELETE）。作用域分全局、查询块、表级、索引级。可影响 join 顺序、半连接策略、索引选择、MRR/ICP/BKA、派生表合并、执行时间、会话变量等。
- **index hints**：写在表名后，`USE/IGNORE/FORCE INDEX [FOR JOIN|ORDER BY|GROUP BY] (index_list)`。只影响索引选择。

两者可单独或同时用。

### 12.2 常用 optimizer hints

| 类别 | hint | 用途 |
|---|---|---|
| join 顺序 | `JOIN_ORDER`、`JOIN_PREFIX`、`JOIN_SUFFIX`、`JOIN_FIXED_ORDER` | 指定/固定 join 顺序 |
| 表级 | `BNL`/`NO_BNL`（控制哈希连接）、`BKA`/`NO_BKA`、`MRR`/`NO_MRR`、`ICP`/`NO_ICP`、`MERGE`/`NO_MERGE`、`SEMIJOIN`/`NO_SEMIJOIN`（含 FIRSTMATCH/LOOSESCAN/MATERIALIZATION/DUPSWEEDOUT 策略）、`SKIP_SCAN`/`NO_SKIP_SCAN`、`DERIVED_CONDITION_PUSHDOWN`/`NO_...` | 开关具体优化 |
| 索引级 | `INDEX`/`NO_INDEX`、`JOIN_INDEX`/`NO_JOIN_INDEX`、`GROUP_INDEX`/`NO_GROUP_INDEX`、`ORDER_INDEX`/`NO_ORDER_INDEX`、`INDEX_MERGE`/`NO_INDEX_MERGE` | 8.4 起取代 FORCE/USE/IGNORE INDEX 的趋势 |
| 子查询 | `SUBQUERY(INTOEXISTS/MATERIALIZATION)`、`SEMIJOIN` 策略 | 控制子查询转换 |
| 执行 | `MAX_EXECUTION_TIME(ms)` | 仅 SELECT，超时中断（错误 3024） |
| 变量 | `SET_VAR(var=value)` | 语句级临时改系统变量 |
| 查询块 | `QB_NAME(name)` | 给查询块命名，供其他 hint 定位 |
| 资源组 | `RESOURCE_GROUP(name)` | 绑定资源组 |

`HASH_JOIN`/`NO_HASH_JOIN` 自 8.0.19 起无效（保留但不起作用），控制哈希连接用 `BNL`/`NO_BNL`。

hint 冲突与重复有确定规则：同一 hint 重复出现取最后一个；冲突 hint（如 `MRR(idx) NO_MRR(idx)`）按官方规则处理；无法应用的 hint 被忽略并可能产生警告。`EXPLAIN` 后的 `SHOW WARNINGS` 能看到 hint 是否被采纳。

### 12.3 index hints 的语义与陷阱

- `USE INDEX(list)`：只用列出的索引找行；**省略 list 表示「不用任何索引」**。
- `IGNORE INDEX(list)`：不用列出的索引；省略 list 是语法错误。
- `FORCE INDEX(list)`：类似 USE，但**假定全表扫描非常贵**，只有没法用列出索引时才扫表。
- `FOR JOIN|ORDER BY|GROUP BY` 限定作用阶段；无 FOR 则作用于全部阶段。
- 同一表混用 USE 与 FORCE 是错误；同名索引可重复出现。
- 索引名可用无歧义前缀；主键用名字 `PRIMARY`。
- 全文自然语言模式搜索的 index hint 被静默忽略；布尔模式的 FOR ORDER BY/GROUP BY hint 被静默忽略。

**8.4 趋势**：索引级 optimizer hint（`JOIN_INDEX`/`GROUP_INDEX`/`ORDER_INDEX`/`INDEX` 及对应 NO_）等价于并 intended to supersede `FORCE INDEX`；`NO_*` 等价于并取代 `IGNORE INDEX`。官方预期 `USE/FORCE/IGNORE INDEX` 未来弃用并最终移除。新代码优先用索引级 optimizer hint。

本机实测（§13.6）：`IGNORE INDEX FOR ORDER BY (idx_user_created)` 后，`WHERE user_id=42 ORDER BY created_at` 仍用 idx_user_created 做 ref 查找（FOR ORDER BY 不影响 JOIN 阶段），但排序改走 filesort。这精确展示了 FOR 子句的作用域。`MAX_EXECUTION_TIME(1)` 让一条 LIKE 全扫查询超时，报错误 3024。

### 12.4 什么时候不该用 hint

hint 是**把优化器的选择权拿过来自己负责**。统计信息会随数据变化，今天正确的 hint 明天可能错误；强制 join 顺序可能禁用半连接（§8.2）；FORCE INDEX 可能让优化器跳过本可用的更优路径。优先级应该是：

1. 修统计信息（ANALYZE TABLE / 直方图）——让优化器自己选对。
2. 改索引设计 / 改写 SQL——改变问题本身。
3. 调 optimizer_switch / 成本模型——影响面大，谨慎。
4. hint——单点、临时、有明确证据时才用，并记录原因与复查时间。

### 12.5 常见改写清单

| 症状 | 改写方向 | 依据 |
|---|---|---|
| 索引列上做函数/运算 | 函数索引 / 生成列；或把运算移到常量侧 | §6.4 |
| 字符串列 = 数字 | 常量写成字符串 | §6.5 |
| 前导通配 LIKE | ICP 减回表 / 全文索引 / 业务改前缀匹配 | §6.6 §7.3 |
| 深 OFFSET | keyset（展开式）/ 延迟关联 / 覆盖索引 | §10 |
| NOT IN 子查询含 NULL | 改 NOT EXISTS（语义不同，先确认业务） | §8.2 |
| 相关子查询逐行执行 | 改 join / 半连接 / 物化 | §8.2 §8.3 |
| 派生表含聚合外层过滤 | 确认条件下推；必要时手工下推 HAVING | §8.5 |
| ORDER BY 表达式 | 生成列索引 / 改排序键 | §9.1 |
| GROUP BY 后隐式排序依赖 | 显式 ORDER BY（8.4 不再隐式排序） | §9.5 |
| 分页总数 SQL_CALC_FOUND_ROWS | 单独 COUNT 查询 | §10.5 |
| 大表 ORDER BY RAND() | 应用层抽样 / 主键范围随机 | §10.5 |
| 大 IN 列表突然全扫 | 查 range_optimizer_max_mem_size / eq_range_index_dive_limit | §7.6 §5.1 |

## 13 本机实测

### 13.0 环境与数据集

- MySQL Community Server **8.4.13**（Docker 官方镜像 `mysql:8.4`，容器 `mysql-opt-verify`）。
- 启动参数：`--innodb-buffer-pool-size=256M --performance-schema=ON --slow-query-log=ON --long-query-time=0.1 --log-queries-not-using-indexes=ON`。
- 主表 `orders` 20 万行：`id BIGINT PK AUTO_INCREMENT`、`user_id INT`（1..5000）、`status TINYINT`（0..4）、`amount DECIMAL(10,2)`、`created_at DATETIME`、`remark VARCHAR(200)`；索引 `idx_user_created(user_id,created_at)`、`idx_status(status)`、`idx_created(created_at)`。
- 辅助表：`users`（5000 行，idx_city）、`people`（2 万行，zlf(zipcode,lastname,firstname)）、`t_str`（code VARCHAR + idx_code）、`t_skip(f1,f2 PK)`、`t_or(k1,k2 各单列索引)`、`t_join1/t_join2`（无索引）、`class/roster`、`t_nullsub`（含 NULL）、`t_func`（函数索引 idx_ab((a+b))）、`t_hist(val 无索引)`、`t_inv(j_idx INVISIBLE)`、`t_order(idx1 ASC ASC, idx2 ASC DESC)`、`t_row(c1,c2,c3 PK)`、`t_pref`。
- 数据由 `seq` 倍增 + 确定性伪随机生成，建表后 `ANALYZE TABLE`。脚本与原始输出在 `/tmp/sqllab/`。
- 耗时为单次 `EXPLAIN ANALYZE` 的 actual time，容器与宿主共享 CPU，数值仅用于同一数据集内的相对比较，不作为通用基准。

### 13.1 访问类型与索引使用

```text
-- const: 主键等值
EXPLAIN SELECT * FROM orders WHERE id=1;
type=const  key=PRIMARY  key_len=8  ref=const  rows=1  Extra=NULL

-- range + ICP: 复合索引两列进区间
EXPLAIN SELECT * FROM orders WHERE user_id=42 AND created_at>='2024-06-01';
type=range  key=idx_user_created  key_len=9  rows=32  Extra=Using index condition

-- 覆盖索引: 只用第一列, 不回表
EXPLAIN SELECT user_id, created_at FROM orders WHERE user_id=42;
type=ref  key=idx_user_created  key_len=4  ref=const  rows=40  Extra=Using index

-- 索引扩展: 选 id 也覆盖 (二级索引含主键)
EXPLAIN SELECT id, user_id FROM orders WHERE user_id=42;
type=ref  key_len=4  Extra=Using index

-- ICP: 前导通配在索引项上先判
EXPLAIN SELECT * FROM people WHERE zipcode='95054' AND lastname LIKE '%etrunia%';
type=ref  key=zlf  key_len=43  rows=10128  filtered=11.11  Extra=Using index condition

-- 隐式转换: 字符串列 = 数字, 索引不能定位, 退化为全索引扫描
EXPLAIN SELECT * FROM t_str WHERE code=123;
type=index  key=idx_code  key_len=83  rows=10375  filtered=10.00  Extra=Using where; Using index
EXPLAIN SELECT * FROM t_str WHERE code='123';
type=ref  key=idx_code  key_len=83  ref=const  rows=1  Extra=Using index

-- LIKE: 前缀范围 vs 前导通配
EXPLAIN SELECT * FROM t_str WHERE code LIKE 'abc1%';   -- type=range
EXPLAIN SELECT * FROM t_str WHERE code LIKE '%abc1';   -- type=index, possible_keys=NULL

-- OR 索引合并
EXPLAIN SELECT * FROM t_or WHERE k1=1 OR k2=2;
type=index_merge  key=i1,i2  key_len=5,5  Extra=Using union(i1,i2); Using where

-- 函数索引
EXPLAIN SELECT * FROM t_func WHERE a+b>100;
type=range  key=idx_ab  key_len=9  Extra=Using where

-- 降序索引: 混合方向免 filesort
EXPLAIN SELECT * FROM t_order ORDER BY c1 ASC, c2 DESC LIMIT 5;
type=index  key=idx2  Extra=Using index
EXPLAIN SELECT * FROM t_order ORDER BY c1 DESC, c2 ASC LIMIT 5;
type=index  key=idx2  Extra=Backward index scan; Using index

-- 不可见索引
EXPLAIN SELECT * FROM t_inv WHERE j=1;                 -- type=ALL, key=NULL
SET optimizer_switch='use_invisible_indexes=on';
EXPLAIN SELECT * FROM t_inv WHERE j=1;                 -- type=ref, key=j_idx

-- IS NULL 可用索引
EXPLAIN SELECT * FROM t_inv WHERE i IS NULL;
type=ref  key=i_idx  key_len=5  Extra=Using index condition
```

### 13.2 JOIN 与子查询

```text
-- 无索引等值 join: 哈希连接
EXPLAIN SELECT * FROM t_join1 JOIN t_join2 ON t_join1.c1=t_join2.c1;
-- 第二行 Extra=Using where; Using join buffer (hash join)
EXPLAIN FORMAT=TREE ...;
-> Inner hash join (t_join2.c1 = t_join1.c1)  (cost=2.5e+6 rows=2.5e+6)
    -> Table scan on t_join2
    -> Hash
        -> Table scan on t_join1

-- 半连接 / 反连接
EXPLAIN FORMAT=TREE SELECT * FROM class WHERE class_num IN (SELECT class_num FROM roster);
-> Nested loop semijoin
    -> Table scan on class
    -> Covering index lookup on roster using idx_class (class_num=class.class_num)
EXPLAIN FORMAT=TREE SELECT * FROM class WHERE NOT EXISTS (SELECT 1 FROM roster WHERE roster.class_num=class.class_num);
-> Nested loop antijoin  (同上结构)

-- NOT IN 含 NULL 的语义陷阱
SELECT COUNT(*) FROM class WHERE class_num NOT IN (SELECT order_id FROM t_nullsub);  -- 0
SELECT COUNT(*) FROM class WHERE NOT EXISTS (SELECT 1 FROM t_nullsub WHERE t_nullsub.order_id=class.class_num);  -- 98

-- STRAIGHT_JOIN 禁用半连接
EXPLAIN SELECT STRAIGHT_JOIN * FROM class WHERE class_num IN (SELECT class_num FROM roster);
-- 第二行 select_type=DEPENDENT SUBQUERY, type=index_subquery

-- 派生表条件下推: Filter 进入 Materialize 内部
EXPLAIN FORMAT=TREE SELECT * FROM (SELECT user_id, SUM(amount) AS s FROM orders GROUP BY user_id) d WHERE d.s>10000;
-> Table scan on d
    -> Materialize
        -> Filter: (sum(orders.amount) > 10000)
            -> Group aggregate: sum(orders.amount)
                -> Index scan on orders using idx_user_created

-- BKA (需开启 batched_key_access + mrr_cost_based=off)
SET optimizer_switch='mrr=on,mrr_cost_based=off,batched_key_access=on';
EXPLAIN SELECT * FROM users JOIN orders ON users.id=orders.user_id WHERE users.city='Beijing';
-- orders 行 Extra=Using join buffer (Batched Key Access)

-- JOIN_ORDER hint 强制顺序反而更差
EXPLAIN FORMAT=TREE SELECT /*+ JOIN_ORDER(orders, users) */ * FROM users JOIN orders ON users.id=orders.user_id WHERE users.city='Beijing';
-> Nested loop inner join  (cost=90024 rows=39929)
    -> Table scan on orders  (rows=199643)
    -> Filter: (users.city = 'Beijing')
        -> Single-row index lookup on users using PRIMARY

-- skip scan 的 optimizer trace
best_skip_scan_summary: {"type":"skip_scan","index":"PRIMARY","key_parts_used_for_access":["f1","f2"],"range":["300 < f2"],"chosen":true}
range_scan_alternatives: [{"index":"PRIMARY","chosen":false,"cause":"no_valid_range_for_this_index"}]
```

### 13.3 排序、分组与 LIMIT

```text
-- 索引序免 filesort
EXPLAIN SELECT * FROM orders WHERE user_id=42 ORDER BY created_at LIMIT 10;
type=ref  key=idx_user_created  Extra=NULL

-- 非索引列排序: filesort
EXPLAIN SELECT * FROM orders WHERE user_id=42 ORDER BY amount LIMIT 10;
type=ref  key=idx_user_created  Extra=Using filesort

-- 优先队列 (optimizer trace filesort_summary)
{"key_size":5,"row_size":830,"sort_mode":"<fixed_sort_key, additional_fields>",
 "num_rows_found":40,"sort_algorithm":"std::sort","memory_available":262144,
 "peak_memory_used":9218,"unpacked_addon_fields":"using_priority_queue",
 "num_initial_chunks_spilled_to_disk":0}

-- Loose Index Scan
EXPLAIN SELECT user_id, MIN(created_at) FROM orders GROUP BY user_id;
type=range  key=idx_user_created  key_len=4  rows=5044  Extra=Using index for group-by

-- Tight Index Scan (全索引扫描, 无临时表)
EXPLAIN SELECT status, COUNT(*) FROM orders GROUP BY status;
type=index  key=idx_status  key_len=1  rows=199643  Extra=Using index

-- 行值构造器: 改写后用满索引
EXPLAIN SELECT * FROM t_row WHERE c1=1 AND (c2,c3)>(1,1);
type=ref  key_len=4   -- 只用 c1
EXPLAIN SELECT * FROM t_row WHERE c1=1 AND (c2>1 OR (c2=1 AND c3>1));
type=range  key_len=12  -- 用满 c1,c2,c3

-- 行值 IN 的范围扫描
EXPLAIN SELECT * FROM t_row WHERE (c1,c2) IN ((1,1),(2,2),(3,3));
type=range  key=PRIMARY  key_len=8
```

### 13.4 深分页（orders 20 万行，OFFSET 190000）

```text
-- (a) 主键 OFFSET: 扫 190010 行
-> Limit/Offset: 10/190000 row(s)  (actual time=32.9..32.9 rows=10 loops=1)
    -> Index scan on orders using PRIMARY  (actual time=0.0828..27.5 rows=190010 loops=1)

-- (b) 主键 keyset: 只扫 10 行
-> Limit: 10 row(s)  (actual time=0.0587..0.0616 rows=10 loops=1)
    -> Filter: (orders.id > 190000)  (actual time=0.0579..0.0604 rows=10 loops=1)
        -> Index range scan on orders using PRIMARY over (190000 < id)  (actual time=0.0457..0.0474 rows=10 loops=1)

-- (c) 主键延迟关联: 覆盖扫 190010 索引项 + 10 次回表
-> Nested loop inner join  (actual time=21.7..21.7 rows=10 loops=1)
    -> Table scan on x  (actual time=21.6..21.6 rows=10 loops=1)
        -> Materialize  (actual time=21.6..21.6 rows=10 loops=1)
            -> Limit/Offset: 10/190000 row(s)  (actual time=21.6..21.6 rows=10 loops=1)
                -> Covering index scan on orders using PRIMARY  (actual time=1.21..17.6 rows=190010 loops=1)
    -> Single-row index lookup on o using PRIMARY (id=x.id)  (actual time=0.00261..0.00264 rows=1 loops=10)

-- (d) 二级索引 OFFSET: 优化器选全表扫 + 排序
-> Limit/Offset: 10/190000 row(s)  (actual time=81.5..81.5 rows=10 loops=1)
    -> Sort: orders.created_at, orders.id, limit input to 190010 row(s) per chunk  (actual time=71.5..78.5 rows=190010 loops=1)
        -> Table scan on orders  (actual time=0.023..33.5 rows=200000 loops=1)

-- (e) 二级索引延迟关联: 覆盖扫 idx_created + 10 次回表
-> Nested loop inner join  (actual time=17.7..17.7 rows=10 loops=1)
    ... -> Covering index scan on orders using idx_created  (actual time=0.263..14.3 rows=190010 loops=1)
    -> Single-row index lookup on o using PRIMARY (id=x.id)  (actual time=0.00314..0.00316 rows=1 loops=10)

-- (f) 复合键 keyset 行值比较: 不能范围定位, 全索引扫到游标位置
-> Limit: 10 row(s)  (actual time=35.3..35.3 rows=10 loops=1)
    -> Filter: ((orders.created_at,orders.id) > ('2024-06-01 00:00:00',100000))  (actual time=35.3..35.3 rows=10 loops=1)
        -> Index scan on orders using idx_created  (actual time=0.0235..33.5 rows=41658 loops=1)

-- (g) 复合键 keyset 展开式: 范围扫描 + ICP
-> Limit: 10 row(s)  (actual time=0.225..0.227 rows=10 loops=1)
    -> Index range scan on orders using idx_created over (created_at = '2024-06-01 00:00:00' AND 100000 < id) OR ('2024-06-01 00:00:00' < created_at), with index condition: (...)  (actual time=0.224..0.225 rows=10 loops=1)

-- (h) 覆盖索引深分页 (只取索引列)
-> Limit/Offset: 10/190000 row(s)  (actual time=18..18 rows=10 loops=1)
    -> Covering index scan on orders using idx_created  (actual time=0.268..14.6 rows=190010 loops=1)
```

### 13.5 统计信息、直方图与范围内存

```text
-- 直方图修正 filtered
EXPLAIN SELECT * FROM t_hist WHERE val<24;          -- filtered=33.33 (无直方图)
ANALYZE TABLE t_hist UPDATE HISTOGRAM ON val WITH 32 BUCKETS;
EXPLAIN SELECT * FROM t_hist WHERE val<24;          -- filtered=2.40
-- COLUMN_STATISTICS: histogram-type=equi-height, buckets=32

-- 范围优化内存上限: 超限回退全扫 + 警告 3170
SET range_optimizer_max_mem_size=1024;
EXPLAIN SELECT * FROM t_or WHERE k1 IN (1,2,...,20);
type=ALL  key=NULL  rows=20244  filtered=50.00
SHOW WARNINGS;
-- Warning 3170: Memory capacity of 1024 bytes for 'range_optimizer_max_mem_size' exceeded.
--               Range optimization was not done for this query.

-- COUNT(*) 走最小二级索引
EXPLAIN SELECT COUNT(*) FROM orders;
type=index  key=idx_status  key_len=1  rows=199643  Extra=Using index

-- EXPLAIN FORMAT=JSON INTO (8.4)
EXPLAIN FORMAT=JSON INTO @plan SELECT * FROM orders WHERE id=2;
SELECT JSON_EXTRACT(@plan,'$.query_block.table.access_type');  -- "const"
SELECT JSON_EXTRACT(@plan,'$.query_block.cost_info.query_cost'); -- "1.00"
```

### 13.6 慢日志、sys、digest、trace 与线上计划

```text
-- 慢日志原文 (long_query_time=0.1, log_queries_not_using_indexes=ON)
# Query_time: 0.082049  Lock_time: 0.000002 Rows_sent: 1  Rows_examined: 390010
EXPLAIN ANALYZE SELECT * FROM orders ORDER BY created_at, id LIMIT 10 OFFSET 190000;
# Query_time: 0.028627  Lock_time: 0.000001 Rows_sent: 1  Rows_examined: 200000
SELECT COUNT(*) FROM orders WHERE remark LIKE '%99999%';

-- sys.statements_with_full_table_scans (按全扫占比/总延迟排序)
query: EXPLAIN ANALYZE SELECT * FROM ... LIMIT ? OFFSET ?
exec_count: 1  total_latency: 82.07 ms  rows_examined_avg: 390010

-- performance_schema digest (建数据语句因 rows_examined 大排前, 业务分析需排除)
DIGEST_TEXT: INSERT INTO `orders` ... SELECT ... FROM `seq` WHERE `n` < ?
COUNT_STAR: 1  SUM_ROWS_EXAMINED: 200000  total_sec: 2.097

-- EXPLAIN FOR CONNECTION: 抓正在跑的 SLEEP 查询计划
EXPLAIN FOR CONNECTION 20;
type=index  key=idx_status  key_len=1  rows=199643  Extra=Using index

-- MAX_EXECUTION_TIME 超时中断
SELECT /*+ MAX_EXECUTION_TIME(1) */ COUNT(*) FROM orders WHERE remark LIKE '%zzz%';
-- ERROR 3024 (HY000): Query execution was interrupted, maximum statement execution time exceeded

-- index hint FOR ORDER BY 的作用域
EXPLAIN SELECT * FROM orders IGNORE INDEX FOR ORDER BY (idx_user_created) WHERE user_id=42 ORDER BY created_at LIMIT 5;
type=ref  key=idx_user_created  Extra=Using filesort   -- 查找仍用索引, 排序不用

-- InnoDB 持久统计
mysql.innodb_table_stats: orders n_rows=199643 last_update=2026-12-23 01:51:40
mysql.innodb_index_stats: idx_status n_diff_pfx01=4 (status 实际 5 值)
```

### 13.7 实测的边界

- 所有耗时是 20 万行、256MiB 缓冲池、容器单次执行的结果，**只用于同一数据集内相对比较**。换数据量、缓冲池命中率、硬件，绝对值会变，但「OFFSET 扫 M 行、keyset 扫 N 行」「行值比较不能范围定位、展开式可以」这类结构性结论不变。
- `prefer_ordering_index` 在 100 行小表上未改变计划，说明开关效果依赖成本与数据分布，不能保证「一拨就变」。
- 二级索引 OFFSET 触发全表扫 + 排序而非走 idx_created，是优化器按成本选择的结果（回表 19 万次 vs 扫表 + 优先队列），不是 bug；延迟关联正是针对这种情形的改写。
- 本机容器镜像未含 Perl，mysqldumpslow 未运行；其用法以官方手册为准，慢日志原文已捕获。
- 8.0 EOL 的精确日期未在本机核验，本篇只写「2026 年 4 月、8.0.46 为最后版本」，以 Oracle Lifetime Support Policy 与官方发布说明为准。

## 14 常见误解

1. **「EXPLAIN 的 rows 是实际扫描行数」**——是估计值。实际看 EXPLAIN ANALYZE 的 rows 或慢日志 Rows_examined。
2. **「type=ALL 一定是坏事」**——小表、低选择性、常量覆盖大比例时扫表可能更快。先看表大小与选择性。
3. **「Using filesort 一定落盘」**——可能完全内存排序，带 LIMIT 时常用优先队列。看 trace 的 filesort_summary。
4. **「IS NULL 走不了索引」**——可以，官方有 IS NULL Optimization，ref_or_null 也是常见类型。
5. **「索引列上做函数只是慢一点」**——通常让索引不能定位。正解是函数索引/生成列，或把运算移到常量侧。
6. **「字符串列 = 数字会全表扫描」**——不一定全表扫，可能全索引扫描（覆盖时）；但索引确实不能用于查找。区分「不能定位」与「完全不用索引」。
7. **「LIKE '%x%' 一定没救」**——不能范围定位，但 ICP 可在索引项上先判减少回表；业务允许时改前缀匹配或全文。
8. **「OR 一定让索引失效」**——可能走 index_merge union/intersect/sort_union；复合索引最左前缀才是关键。
9. **「加索引就能解决深分页」**——索引消不掉 OFFSET 必须数过前 M 行的语义。要 keyset 或延迟关联。
10. **「复合键 keyset 用行值比较 (a,b)>(x,y) 就能范围扫描」**——MySQL 8.4 下行值 `<`/`>` 不能作访问谓词（实测全索引扫），要用展开式；行值 IN 的等值范围则可用。
11. **「NOT IN 和 NOT EXISTS 等价」**——子查询含 NULL 时 NOT IN 返回空，NOT EXISTS 不然。先确认语义再谈性能。
12. **「STRAIGHT_JOIN 只是固定顺序，无害」**——它禁用半连接转换，可能让子查询退化为逐行相关子查询。
13. **「COUNT(*) 比 COUNT(1) 慢」**——InnoDB 两者处理方式相同，无性能差异。
14. **「SQL_CALC_FOUND_ROWS 是分页总数的好办法」**——已弃用，预期移除。用单独 COUNT。
15. **「GROUP BY 自带排序」**——8.4 起不再隐式排序。要有序必须显式 ORDER BY。
16. **「hint 是优化捷径」**——hint 把选择权拿过来自己负责，统计变化后可能反而更差。优先修统计、改索引、改写。
17. **「FORCE INDEX 永远比 USE INDEX 好」**——FORCE 假定扫表极贵，可能逼优化器走更差路径；8.4 起索引级 optimizer hint 是取代趋势。
18. **「直方图能替代索引」**——直方图只帮估算，不帮访问；优化器更信范围优化器，索引列上直方图未必有用。
19. **「大 IN 列表突然全扫是索引坏了」**——可能是 range_optimizer_max_mem_size 超限回退（警告 3170），或 eq_range_index_dive_limit 切换了估算策略。
20. **「版本号能看出是不是 LTS」**——26.7 起日历版本不决定成熟度，要单独确认 release maturity。

## 15 小结与练习

### 15.1 小结

SQL 优化的主线是一条证据链：**慢日志/digest 找到贵查询 → EXPLAIN 看优化器打算怎么执行 → EXPLAIN ANALYZE 看实际怎么执行 → 对照估计与实际定位失真 → 改统计/索引/写法 → 回归验证**。访问类型阶梯、Extra 标志、key_len 是读计划的词汇；范围优化、ICP、MRR、索引合并、哈希连接、半连接、派生表下推是优化器的工具箱；filesort、临时表、LIMIT 提前终止、Loose Index Scan 是排序分组的机制；OFFSET 的语义决定了深分页必须换写法。hints 与 optimizer_switch 是最后手段，不是起点。

版本上以 8.4 LTS 为基准，记住几个分水岭：8.0.18 哈希连接与 EXPLAIN ANALYZE、8.0.20 BNL 退场、8.0.22 派生表条件下推、8.4 GROUP BY 不再隐式排序与 EXPLAIN INTO/索引级 hint 趋势、9.5 JSON v2 默认、26.7 日历版本。读旧资料先核对版本。

### 15.2 练习

1. 在 orders 上写出 `WHERE user_id=42 AND created_at>='2024-06-01' AND amount>100` 的计划，解释 key_len 为什么是 9 而不是含 amount 的长度，amount 条件在哪一层被判断。
2. 把 `WHERE code=123`（code 为索引 VARCHAR）改成能定位的写法，并解释为什么原写法在只选 code 时是 type=index 而非 ALL。
3. 用 EXPLAIN ANALYZE 对比 `ORDER BY id LIMIT 10 OFFSET 190000` 与 `WHERE id>190000 ORDER BY id LIMIT 10` 的 actual rows，说明差异来自语义还是索引。
4. 把复合键 keyset `WHERE (created_at,id)>(x,y)` 改写成能走范围扫描的展开式，并用 EXPLAIN ANALYZE 验证 actual rows 从数万降到 10。
5. 构造一个 NOT IN 子查询含 NULL 的例子，对比 NOT EXISTS 的结果行数，解释三值逻辑。
6. 给 t_hist 建 32 桶直方图，记录 `WHERE val<24` 的 filtered 变化；再 DROP HISTOGRAM，观察 filtered 回到什么值。
7. 把 range_optimizer_max_mem_size 设成 1024，跑一个 20 值 IN 列表，记录警告 3170 与访问类型变化；恢复默认后对比。
8. 用 optimizer trace 找出 skip scan 被选中的证据（best_skip_scan_summary.chosen），并说明为什么普通 range_scan_alternatives 是 no_valid_range。
9. 对一条正在执行的慢查询用 EXPLAIN FOR CONNECTION 抓计划，说明需要什么权限、为什么不能与 EXPLAIN ANALYZE 同用。
10. 用 sys.statements_with_full_table_scans 与 sys.schema_unused_indexes 各找一条可优化项，给出「改索引/改写/修统计」中你选择哪一档及理由。