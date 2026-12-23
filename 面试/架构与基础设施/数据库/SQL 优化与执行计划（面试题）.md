---
uid: 2026-12-23-0002
title: SQL 优化与执行计划（面试题）
type: interview
domain: 面试
stack: mysql
topic: 数据库/SQL优化
status: seed
created: 2026-12-23
updated: 2026-12-23
source:
  - "用户指派：根据学习笔记《SQL 优化与执行计划》生成配套面试题（AGENTS.md §2.3 通道一、§3.5）；实战复盘与答不上来的点由用户后续补充"
  - "https://dev.mysql.com/doc/refman/8.4/en/explain.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/explain-output.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/limit-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/order-by-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/group-by-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/range-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/hash-joins.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/index-condition-pushdown-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/semijoins-antijoins.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/derived-condition-pushdown-optimization.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/optimizer-statistics.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/analyze-table.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/cost-model.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/optimizer-hints.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/index-hints.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/slow-query-log.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/aggregate-functions.html"
  - "https://dev.mysql.com/doc/refman/8.4/en/type-conversion.html"
  - "https://dev.mysql.com/doc/refman/8.0/en/mysql-nutshell.html"
  - "https://dev.mysql.com/doc/refman/9.7/en/mysql-releases.html"
  - "https://dev.mysql.com/doc/refman/26.10/en/mysql-releases.html"
  - "https://use-the-index-luke.com/sql/partial-results/fetch-next-page"
  - "https://github.com/percona/percona-toolkit/blob/3.x/bin/pt-query-digest"
  - "本机实测：MySQL 8.4.13（Docker mysql:8.4），orders 20 万行，脚本 /tmp/sqllab/"
related:
  - "[[SQL 优化与执行计划]]"
  - "[[数据库索引与事务（面试题）]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[SQL 优化与执行计划]]"
tags:
  - domain/面试
  - stack/mysql
  - type/interview
  - status/seed
---

# SQL 优化与执行计划（面试题）

配套学习笔记：[[SQL 优化与执行计划]]（`架构与基础设施/数据库/`）。本篇按学习笔记的章节镜像组织，共 80 题，每题给标准答案与递进追问。基准版本 MySQL 8.4 LTS（本机实测 8.4.13），涉及 8.0 历史行为与 9.7/26.x 变化处单独注明。实战复盘与「答不上来的点」由用户后续补充。

## 1 版本基准与优化方法论

### Q1 MySQL 现在的发布模型是什么？8.0、8.4、9.7 各是什么定位？

**标准答案**：8.0 之后分两条轨道。LTS（长期支持）面向需要稳定特性集的环境，系列内只做必要修复、不做功能删除（功能只能在系列第一个 LTS 版本增删），支持期遵循 Oracle Lifetime Support Policy，5 年 Premier + 3 年 Extended。Innovation（创新）面向想要最新特性的环境，除新功能外还有行为变更（弃用移除、向 SQL 标准靠拢），支持只到下一个 Innovation 发布。8.0 不是 LTS，发布说明已停留在 8.0.46（2026-04-21），常规支持终点在 2026 年 4 月。当前两条 LTS 线是 8.4（8.4.0 GA 2024-04-30）和 9.7（9.7.0 GA 2026-04-21）。官方支持 8.4.x → 9.7.x 升级，但不支持跳过 LTS。

**追问**：9.7 之后版本号有什么变化？——自 26.7 起改日历版本 `YY.M.P.U`，26.7.0 是第一个合法日历版本（2026 年 7 月）。关键：日历版本号**不决定**是不是 LTS，release maturity 是独立属性；升级能否跨 LTS 由 compatibility lineage（以 LTS 为锚点的兼容谱系）决定，不是看日历年份。

### Q2 SQL 优化的完整工作流是什么？为什么不能从「背军规」开始？

**标准答案**：证据链闭环：慢日志/digest/sys 视图找到贵查询 → EXPLAIN 看优化器打算怎么执行 → EXPLAIN ANALYZE 看实际怎么执行 → 对照估计与实际定位失真 → 改统计信息/索引/写法 → 回归验证（计划+实际耗时+业务正确性）→ 持续监控。军规（不要 SELECT *、最左前缀）之所以成立是因为背后有可观察机制；脱离证据背军规会在小表、低选择性、覆盖索引等场景误判。优化是从证据出发，不是从猜测出发。

**追问**：度量有哪几层？——估算层（EXPLAIN rows/filtered/cost）、实际执行层（EXPLAIN ANALYZE actual time/rows/loops）、累计统计层（digest 的 COUNT_STAR/SUM_ROWS_EXAMINED/SUM_TIMER_WAIT）、日志层（慢日志 Query_time/Lock_time/Rows_sent/Rows_examined）。越往下越接近真相也越贵。

### Q3 EXPLAIN 的 rows 和实际扫描行数是一回事吗？rows × filtered 是什么？

**标准答案**：不是。rows 是优化器**估计**要检查的行数，InnoDB 下是估计值可能不准。filtered 是表条件过滤后剩余百分比（100 表示无过滤）。rows × filtered 是估计传给下一张表的行数（前缀行数）。要核对实际扫了多少，看 EXPLAIN ANALYZE 的 actual rows 或慢日志 Rows_examined。

**追问**：rows=1000、filtered=50 意味着什么？——估计检查 1000 行，条件过滤后约 500 行传给下一表。若实际 ANALYZE 显示 rows=100000，说明统计失真，优先怀疑统计信息而非急着加 hint。

### Q4 慢日志的 Query_time 包含锁等待吗？日志顺序等于执行顺序吗？

**标准答案**：官方明确获取初始锁的时间**不计入**执行时间；语句在执行完、释放所有锁之后才写日志，所以日志顺序未必等于执行顺序。Lock_time 单独记录锁时间。Query_time 高但 Rows_examined 小，可能是锁/资源等待而非扫描；Lock_time 高要转锁诊断。

**追问**：副本的慢日志默认记复制来的查询吗？——默认不记，需开 log_slow_replica_statements；但 ROW 格式复制下该变量无效，只有 STATEMENT/MIXED 以语句格式记的才进副本慢日志。

### Q5 为什么「小表全表扫描」可能比走索引快？

**标准答案**：官方《Avoiding Full Table Scans》列出 ALL 的合理情形：表太小（少于 10 行、行短）扫表比键查找快；ON/WHERE 对索引列无可用限制；常量覆盖表中太大比例扫表更快；低基数键导致大量回表，优化器认为扫表更快。访问类型阶梯是选择性排序，不是耗时排序。判断快慢最终看实际执行。

**追问**：怀疑优化器错选扫表怎么办？——先 ANALYZE TABLE 更新键分布，再考虑 FORCE INDEX 或 max_seeks_for_key；不要一看到 ALL 就加索引。

### Q6 优化手段的优先级应该怎么排？

**标准答案**：(1) 修统计信息（ANALYZE TABLE/直方图）让优化器自己选对；(2) 改索引设计/改写 SQL 改变问题本身；(3) 调 optimizer_switch/成本模型（影响面大谨慎）；(4) hint（单点、临时、有明确证据才用，记录原因与复查时间）。hint 是把选择权拿过来自己负责，统计变化后今天正确的 hint 明天可能错误。

**追问**：成本模型调了为什么没生效？——server_cost/engine_cost 改后要 FLUSH OPTIMIZER_COSTS，且只对之后新建会话生效，已有会话不受影响；成本表是实例级不复制到副本。

## 2 EXPLAIN 三种格式与语法

### Q7 EXPLAIN 支持哪些语句？FORMAT 有几种，各擅长什么？

**标准答案**：支持 SELECT、TABLE、DELETE、INSERT、REPLACE、UPDATE。FORMAT 三种：TRADITIONAL 表格（默认），快速看访问类型/索引/Extra/join 顺序；JSON 给 cost_info、attached_condition、used_key_parts、rows_examined_per_scan 等细节，适合脚本比对；TREE 给迭代器树，最贴近执行器，是唯一显示哈希连接的格式，也是 EXPLAIN ANALYZE 唯一格式。8.4 的 explain_format 系统变量决定不带 FORMAT 时的默认格式，显式 FORMAT 覆盖它。

**追问**：TRADITIONAL 能看哈希连接吗？——不能看细节，只能看 Extra 的 Using join buffer (hash join)；TREE 才显示 Inner hash join 与 Hash 节点。

### Q8 EXPLAIN 之后 SHOW WARNINGS 能看到什么？有什么限制？

**标准答案**：扩展输出显示优化器重写后的语句（限定名、子查询物化、半连接转换等），是判断「优化器把子查询改成了什么」的直接证据。限制：扩展信息只对 SELECT 产生，对 DELETE/INSERT/REPLACE/UPDATE 的 SHOW WARNINGS 是空结果。

**追问**：怎么用它验证半连接转换？——EXPLAIN 一个 IN 子查询后 SHOW WARNINGS，能看到 `<in_optimizer>`/`<materialize>` 或半连接重写；若看到相关子查询逐行形式说明没转成半连接。

### Q9 EXPLAIN FOR CONNECTION 是干什么的？需要什么权限？

**标准答案**：解释另一个连接正在执行的语句的计划，用于线上抓正在跑的慢查询。需要 PROCESS 权限（若连接属于别的用户），外加被解释语句所需权限与视图的 SHOW VIEW。不能与 EXPLAIN ANALYZE 同用。

**追问**：和让业务方复现 SQL 再 EXPLAIN 比有什么优势？——直接拿线上真实计划，避免复现时参数/统计/会话变量不同导致计划不一致。

### Q10 8.4 的 EXPLAIN INTO 和 FOR SCHEMA 是什么？

**标准答案**：INTO variable 仅配合 FORMAT=JSON，把 JSON 计划存进用户变量，之后用 JSON_EXTRACT 解析；不带显式 FORMAT=JSON 用 INTO 报 ER_EXPLAIN_INTO_IMPLICIT_FORMAT_NOT_SUPPORTED；不支持 FOR CONNECTION；explain_json_format_version=1 时不支持 EXPLAIN ANALYZE。FOR SCHEMA/FOR DATABASE 让 EXPLAIN 表现得像语句在指定库执行，便于跨库对比同名表计划。

**追问**：end_markers_in_json=ON 有什么副作用？——在闭合括号旁重复 key 便于人读，但让 JSON 非法，JSON_EXTRACT 会报错，脚本场景不要开。

### Q11 EXPLAIN FORMAT=JSON 的结构跨版本稳定吗？

**标准答案**：不稳定。8.4 默认 JSON 版本 1（linear，8.2 及更早格式），版本 2 基于 access path 用 explain_json_format_version=2 切换；9.7 手册明确版本 2 自 9.5 起成为默认。8.4 上 $.query_block.table.access_type 能取值，9.5+ 默认是 query_plan/inputs/operation 结构。脚本要显式设定版本或兼容两种结构。

**追问**：9.x 的 EXPLAIN ANALYZE 有什么新语法？——9.7 手册语法支持 EXPLAIN ANALYZE FORMAT=JSON INTO variable，ANALYZE 也能输出 JSON 并存变量（8.4 不支持 ANALYZE 的 JSON）。

### Q12 EXPLAIN 的权限要求是什么？

**标准答案**：需要与被解释语句相同的权限，外加对任何被解释视图的 SHOW VIEW 权限。EXPLAIN FOR CONNECTION 若目标连接属于别的用户还需 PROCESS。

**追问**：EXPLAIN ANALYZE 对 DML 有什么风险？——它真的执行语句，对 UPDATE/DELETE 意味着真的改数据，线上慎用；可用 KILL QUERY 或 Ctrl-C 终止。

### Q13 select_type 有哪些值？DEPENDENT SUBQUERY 和 UNCACHEABLE SUBQUERY 区别？

**标准答案**：SIMPLE、PRIMARY、UNION、DEPENDENT UNION、UNION RESULT、SUBQUERY、DEPENDENT SUBQUERY、DERIVED、DEPENDENT DERIVED、MATERIALIZED、UNCACHEABLE SUBQUERY、UNCACHEABLE UNION。DEPENDENT 通常意味相关子查询。DEPENDENT SUBQUERY 对外层每组不同变量值重新求值一次；UNCACHEABLE SUBQUERY 对外层每一行都重新求值。看到 DEPENDENT 警惕相关子查询，看到 UNCACHEABLE 警惕逐行重算。

**追问**：table 列出现 `<derivedN>`、`<subqueryN>`、`<unionM,N>` 各是什么？——派生表结果、物化子查询结果、UNION 结果。

## 3 访问类型与 Extra

### Q14 访问类型从好到坏的顺序是什么？

**标准答案**：system > const > eq_ref > ref > fulltext > ref_or_null > index_merge > unique_subquery > index_subquery > range > index > ALL。system 是单行系统表（const 特例）；const 是主键/唯一索引所有部分与常量比较至多一行；eq_ref 是 join 用主键/UNIQUE NOT NULL 全部分等值；ref 是最左前缀或非唯一索引等值；range 是索引区间；index 是全索引扫描；ALL 是全表扫描。

**追问**：这个阶梯是耗时排序吗？——不是，是访问方式选择性排序。小表 ALL 可能比索引快，最终看实际执行。

### Q15 const 和 eq_ref 的区别？

**标准答案**：const 是本表主键/唯一索引所有部分与**常量**比较，查询开始读一次，后续当常量。eq_ref 是 join 中对本表用主键/UNIQUE NOT NULL 索引所有部分做 `=` 比较，比较值可以是常量或来自前表的表达式，对前表每种行组合读一行。eq_ref 是 join 里除 system/const 外最好的类型。

**追问**：ref 和 eq_ref 的关键差异？——eq_ref 至多一行（唯一键全匹配），ref 读所有匹配行（最左前缀或非唯一）。ref 匹配行少时也是好类型。

### Q16 range 和 index 的区别？index 一定慢吗？

**标准答案**：range 用索引取给定范围内的行（ref 为 NULL），由 =、<>、>、>=、<、<=、IS NULL、<=>、BETWEEN、LIKE（常量非通配开头）、IN() 触发。index 是扫整棵索引树：覆盖索引时只扫索引（Extra Using index，通常比 ALL 快，因为索引比表小）；或按索引序回表读行（无 Using index）。index 不一定慢，覆盖索引全扫常比全表扫快。

**追问**：key 可能不在 possible_keys 里吗？——可能。没有索引适合定位行、但某索引覆盖所有被选列时，优化器选它做索引扫描。InnoDB 二级索引天然带主键，即使选了主键也可能覆盖。

### Q17 key_len 怎么算？怎么用它判断复合索引用了几列？

**标准答案**：key_len 是实际使用键部分的存储长度之和，可空列每列 +1。常见：INT 4、BIGINT 8、TINYINT 1、DATETIME 5（8.0 起）、VARCHAR(N) utf8mb4 下 4N+2。复合索引 (user_id INT NOT NULL, created_at DATETIME NOT NULL)，WHERE user_id=42 AND created_at>=... 得 key_len=9（4+5）说明两列进区间；WHERE user_id=42 得 key_len=4 只用第一列。

**追问**：可空列为什么多 1？——键存储格式需要 NULL 标志位。key_len 是判断「最左前缀用到哪」的硬证据。

### Q18 Using index 和 Using index condition 的区别？

**标准答案**：Using index 是覆盖索引，只读索引不读数据行。Using index condition 是 ICP：把能用索引列判断的 WHERE 条件下推到存储引擎，先判索引项满足才回表，减少回表次数；仍要回表所以不是 Using index。ICP 适用于 range/ref/eq_ref/ref_or_null 且需回表，InnoDB 仅二级索引（聚簇索引整行已在缓冲池，ICP 不省 IO）。

**追问**：ICP 哪些条件不能下推？——含子查询、存储函数、触发条件的条件；虚拟生成列上的二级索引不支持；含系统变量引用的派生表条件不能下推。

### Q19 Using filesort 一定落盘吗？怎么判断？

**标准答案**：不一定。filesort 可能完全内存排序，单表 ORDER BY 非索引列 LIMIT 这类常能内存完成；带 LIMIT 时常用优先队列（堆）只维护 Top-N。EXPLAIN 不区分内存/磁盘，要看 optimizer trace 的 filesort_summary（sort_mode、peak_memory_used、number_of_tmp_files）和 filesort_priority_queue_optimization。Sort_merge_passes 状态变量看合并临时文件次数。

**追问**：sort_mode 三种值各是什么？——<sort_key,rowid> 排键+行ID再回表；<sort_key,additional_fields> 排键+查询列直接读；<sort_key,packed_additional_fields> 附加列紧凑打包。

### Q20 Using temporary 提示什么？8.4 默认内存临时表引擎是什么？

**标准答案**：用了内部临时表，常见于 GROUP BY/DISTINCT/UNION。8.4 默认内存引擎是 TempTable（internal_tmp_mem_storage_engine=TempTable），支持 VARCHAR/VARBINARY/BLOB；tmp_table_size（默认 16MiB）限制单个内存临时表，超限转 InnoDB 磁盘临时表；全局资源由 temptable_max_ram、temptable_max_mmap 控制。sys.statements_with_temp_tables 按磁盘/内存临时表数排序找问题语句。

**追问**：官方给的硬判据是什么？——想尽量快就盯 Using filesort 和 Using temporary（JSON 里 using_filesort/using_temporary_table 为 true），它们是「这里有额外工作」的信号。

### Q21 Using index for group-by 和 Using index for skip scan 各是什么？

**标准答案**：前者是 Loose Index Scan，GROUP BY 只读每组少量键（条件：单表、GROUP BY 是索引最左前缀、聚合只用 MIN/MAX 同列且紧跟 GROUP BY 列、其余引用部分常量等值、全值索引非前缀）。后者是 Skip Scan，复合索引缺最左前缀条件时跳过前缀每个 distinct 值做子范围扫描（条件严格：单表、无 GROUP BY/DISTINCT、只引用索引列、前缀常量等值、合取范式、C 列范围条件）。

**追问**：skip scan 是首选吗？——不是，是「没有有效普通范围时的补救」。trace 里普通 range_scan_alternatives 为 no_valid_range_for_this_index 时才选 skip_scan；前缀 distinct 值越多越贵。

### Q22 Extra 里 Using join buffer (hash join) 和 (Batched Key Access) 各是什么？

**标准答案**：hash join 是哈希连接，8.0.20+ 无索引 join 的常态，build 侧建哈希 probe 侧探测，内存上限 join_buffer_size 超限落盘。Batched Key Access 是 BKA，join 时对被 join 表用索引+join buffer 批量键访问，配合 MRR 把随机回表变顺序；默认关闭，需 batched_key_access=on 且 mrr=on、mrr_cost_based=off。

**追问**：MRR 的 Extra 是什么？什么时候无收益？——Using MRR；覆盖索引不需回表时无收益。虚拟生成列二级索引不支持 MRR。

## 4 EXPLAIN ANALYZE 与迭代器

### Q25 EXPLAIN ANALYZE 和 EXPLAIN 的本质区别？

**标准答案**：EXPLAIN ANALYZE 真的运行语句，给出估计与实际对照：每个迭代器的估计成本、估计行数、首行时间、执行时间（含子不含父，多 loop 取平均）、实际行数、loop 次数。只用 TREE 格式。EXPLAIN 只给优化器的预测不执行。

**追问**：可用在哪些语句？——SELECT、多表 UPDATE/DELETE、TABLE。对 DML 真的改数据；可 KILL QUERY/Ctrl-C 终止；不能与 FOR CONNECTION 同用。

### Q26 actual time=0.0828..27.5 怎么读？loops>1 呢？

**标准答案**：两个数字是「返回首行时间..总时间」，单位毫秒。0.0828ms 出第一行，27.5ms 扫完。loops>1 时时间是每 loop 平均，总耗时要乘 loops。被短路从未执行的迭代器标 never executed。

**追问**：8.4 的数字格式规则？——0.001–999999.5 用十进制（<1000 三位有效数字，其余四到六位），范围外工程计数（1.23e+9），不打印尾零，<1e-12 打印 0。

### Q27 怎么读迭代器树？估计与实际不符时优先怀疑什么？

**标准答案**：从下往上、从内往外：底层数据访问（Table scan/Index range scan/Covering index scan/Single-row index lookup）→ Filter → Sort/Hash/Join/Materialize → Limit/Offset。估计与实际不符（rows 估 100 实际 100000）优先怀疑统计信息（ANALYZE/直方图），而非急着加 hint；估计准但慢是写法/索引问题；估计准计划合理但实际远超成本预期，可能是缓冲池未命中、锁等待或成本常数与硬件不符。

**追问**：explain_format=JSON 时跑 EXPLAIN ANALYZE 会怎样？——报错，除非显式 FORMAT=TREE；显式 FORMAT=TRADITIONAL/JSON 与 ANALYZE 同用总是报错。

## 5 统计信息、直方图与成本模型

### Q28 行数估计有哪三个来源？优先级如何？

**标准答案**：(1) 范围优化器+index dives：对索引列等值/范围在区间两端下潜 B+ 树估行，准但贵；(2) 索引统计：等值区间数达 eq_range_index_dive_limit（默认 200）时改用统计，快但粗；(3) 直方图：非索引列与常量比较用 column_statistics 估选择率。官方明确优化器更信范围优化器而非直方图；范围优化器适用就不用直方图；索引列等值可用 dives，直方图未必有用。

**追问**：eq_range_index_dive_limit 设 0 和设 N+1 各是什么？——0 永远下潜；N+1 允许最多 N 个等值区间用下潜。

### Q29 8.4 的 index dive skipping 是什么？

**标准答案**：8.4 起满足全部条件可跳过 index dives：单表查询、带单索引 FORCE INDEX、索引非唯一且非 FULLTEXT、无子查询等。跳过后 EXPLAIN FOR CONNECTION 传统输出 rows/filtered 为 NULL，JSON 不出现 rows_examined_per_scan/rows_produced_per_join。8.4 之前只能靠 eq_range_index_dive_limit 控制。

**追问**：为什么 FORCE INDEX 时可跳过下潜？——既然强制用某索引，下潜估算索引 usefulness 的额外开销没收益。

### Q30 InnoDB 持久统计信息怎么配置？存在哪？

**标准答案**：默认 innodb_stats_persistent=ON，跨重启保留计划更稳定。innodb_stats_auto_recalc 控制数据大幅变化后自动重算（默认 ON）；表级 STATS_PERSISTENT/STATS_AUTO_RECALC/STATS_SAMPLE_PAGES 逐表配置；innodb_stats_persistent_sample_pages 采样页数默认 20。统计存 mysql.innodb_table_stats 与 mysql.innodb_index_stats，可查 last_update，甚至手工改统计强制/测试计划。非持久统计重启后清空重算可能计划漂移。

**追问**：ANALYZE TABLE 需要什么权限？innodb_read_only 下会怎样？——需表的 SELECT 和 INSERT 权限，适用 InnoDB/NDB/MyISAM 不适用视图；innodb_read_only 开启时可能失败（统计字典表本身是 InnoDB）。

### Q31 直方图有哪两种类型？什么时候生成哪种？

**标准答案**：singleton（一桶一值，列 distinct 值数 ≤ 指定桶数时生成，桶含[值,累计频率]）；equi-height（一桶一值域，distinct 值数 > 桶数时生成，桶含[下界,上界,累计频率,域内distinct数]）。存数据字典 column_statistics，通过 INFORMATION_SCHEMA.COLUMN_STATISTICS 的 HISTOGRAM JSON 查看。

**追问**：管理语法？——ANALYZE TABLE t UPDATE HISTOGRAM ON col WITH N BUCKETS（N 1..1024 默认 100）；DROP HISTOGRAM ON col；UPDATE HISTOGRAM ON col USING DATA 'json' 手工指定；8.4 的 AUTO UPDATE 让 ANALYZE 与后台统计线程重算时一并更新直方图，MANUAL UPDATE 是默认。

### Q32 直方图适用哪些谓词？和索引怎么取舍？

**标准答案**：列与常量比较：= <> != > < >= <= IS NULL IS NOT NULL BETWEEN NOT BETWEEN IN NOT IN，常量含 ABS()/FLOOR() 等常量函数。主要价值在非索引列。取舍：索引随数据修改维护，直方图按需更新、修改零开销但会越来越旧；统计旧了可能误导，可重生成或 DROP，或关 condition_fanout_filter（连带关其他优化）。

**追问**：本机实测效果？——t_hist(val) 无索引，WHERE val<24 建 32 桶 equi-height 直方图前 filtered=33.33，建后 2.40（val 0..999，<24 约 2.4%）。

### Q33 成本模型怎么工作？改了为什么没生效？

**标准答案**：优化器用成本常数估操作代价，除内置默认还可配 mysql.server_cost/engine_cost。启动读入内存，非 NULL 覆盖默认、NULL 用默认；动态加载引擎或 FLUSH OPTIMIZER_COSTS 重读。改表后要 FLUSH OPTIMIZER_COSTS 才生效，且只对之后新建会话生效，已有会话不受影响；成本表实例级不复制到副本。

**追问**：单查询想影响计划用什么？——hints，不是改成本表（那是影响全实例后续会话的重手段）。

### Q34 optimizer_prune_level 和 optimizer_search_depth 是什么？

**标准答案**：join 顺序搜索是贪心+剪枝。optimizer_prune_level（默认 1）按已估行数剪枝，设 0 关闭剪枝搜索更彻底但更慢；optimizer_search_depth（默认 62）控制穷举深度。官方提到关掉 duplicateweedout 时偶尔因贪心剪枝产生远非最优计划，可用 optimizer_prune_level=0 规避。

**追问**：condition filtering 是什么？——优化器用未被访问方法考虑的额外 WHERE 条件改进前缀行数估计；条件须引用当前表、依赖常量或前表列、未被访问方法计入。rows×filtered 即前缀行数。

### Q35 统计信息过期会导致什么？怎么发现？

**标准答案**：估算失真 → 选错 join 顺序或访问路径（如该 ref 却 ALL、该小表驱动却大表驱动）。发现：EXPLAIN ANALYZE 对照估计与实际 rows 差异大；mysql.innodb_table_stats/index_stats 的 last_update 很旧；低基数列 n_diff 估计粗糙（如 status 5 值估 4）。处理：ANALYZE TABLE 重算，必要时调采样页数或建直方图。

**追问**：为什么低基数列估计天然粗糙？——持久统计采样页数有限（默认 20），distinct 值少时采样误差相对大；且低基数列本身选择性差，优化器可能本就倾向扫表。

## 6 索引设计与失效

### Q36 复合索引的最左前缀规则是什么？范围条件为什么会截断？

**标准答案**：(col1,col2,col3) 提供 (col1)、(col1,col2)、(col1,col2,col3) 查找能力；WHERE col2=... 不构成最左前缀不能查找。范围截断：优化器沿索引列推进，比较是 =、<=>、IS NULL 就继续用下一列；遇到 >、<、>=、<=、!=、<>、BETWEEN、LIKE 就用它但不再考虑后续列。如 KEY_PART1='foo' AND KEY_PART2>=10 AND KEY_PART3>10 区间只用前两列。

**追问**：列序经验法则？——等值列在前、范围列在后、排序列再后，尽量覆盖。但这是经验不是定理，最终看 key_len 与实际计划。

### Q37 什么是覆盖索引？InnoDB 索引扩展是什么？

**标准答案**：覆盖索引指查询所需列全在索引里，只扫索引不回表（Using index）。InnoDB 每个二级索引自动追加主键列（索引扩展），如主键 (i1,i2)、二级 k_d(d) 内部当 (d,i1,i2)。优化器在 ref/range/index_merge、Loose Index Scan、join 排序、MIN/MAX 时考虑扩展列。

**追问**：本机实测例子？——orders 主键 id，idx_user_created(user_id,created_at) 扩展含 id，SELECT id,user_id WHERE user_id=42 是覆盖索引（key_len=4），无需把 id 显式加进索引。

### Q38 前缀索引有什么限制？

**标准答案**：COL_NAME(N) 只索引前 N 字符，BLOB/TEXT 必须指定前缀。前缀限制按字节：InnoDB REDUNDANT/COMPACT 767、DYNAMIC/COMPRESSED 3072，MyISAM 1000。CREATE INDEX 里非二进制串 N 按字符、二进制串按字节，多字节要换算。代价：搜索词超前缀长度时索引只能排除非匹配行剩余仍需检查；前缀索引不能用于覆盖索引、ORDER BY、GROUP BY、Loose Index Scan。

**追问**：为什么前缀索引不能消除排序？——前缀无法区分超过前缀长度的值，不能完全决定排序顺序。

### Q39 索引列上做函数/运算为什么失效？正解是什么？

**标准答案**：索引存列值不是表达式值，WHERE ABS(col)=...、col+1>9、DATE(created_at)=... 让索引不能定位。正解：(1) 函数索引键部分（8.0.13+）CREATE INDEX idx ON t ((col1+col2))，表达式加括号、不能只是列名、不能引用列前缀、不能用于外键，实现为隐藏虚拟生成列受生成列限制；(2) 生成列+索引，优化器即使查询没引用生成列名，只要表达式匹配定义就考虑该索引。

**追问**：本机实测？——t_func 上 KEY idx_ab((a+b))，WHERE a+b>100 走 range、key=idx_ab。把运算搬进索引定义，而不是在查询里对列做运算。

### Q40 字符串列 = 数字为什么索引失效？一定全表扫描吗？

**标准答案**：官方明确字符串列与数字比较时索引不能用于快速查找，因为能转成该数字的字符串很多（'1'、' 1'、'1a'）。WHERE str_col=1 不能定位，WHERE str_col='1' 可以。但不一定全表扫描：若查询只选索引列，覆盖索引全扫（type=index）比全表扫便宜，优化器选扫整棵索引。要区分「不能定位」与「完全不用索引」。

**追问**：数字列 = 字符串常量呢？——字符串被转成数字，索引仍可用。本机实测 code=123 是 type=index+Using index（全索引扫），code='123' 是 type=ref。

### Q41 LIKE 什么时候能用索引？前导通配怎么办？

**标准答案**：LIKE 参数是常量字符串且不以通配符开头时可作范围条件（LIKE 'abc%' 走 range）；LIKE '%abc' 或 '%abc%' 不能范围定位。前导通配时 ICP 可在索引项上先判减少回表（如 zipcode 定位范围 + lastname LIKE '%x%' 经 ICP）；业务允许时改前缀匹配或全文索引。

**追问**：本机实测？——code LIKE 'abc1%' 是 range；code LIKE '%abc1' 退化为 index（possible_keys=NULL）。people 表 zipcode='95054' AND lastname LIKE '%etrunia%' 是 Using index condition。

### Q42 OR 一定让索引失效吗？

**标准答案**：不一定。OR 连接的条件若各自能用不同索引可能走 index_merge（union/intersect/sort_union）。但复合索引 (col1,col2) 存在时 WHERE col1=... AND col2=... 直接用它；只有单列索引才尝试 index_merge 或选最有选择性索引。WHERE last_name='Jones' OR first_name='John' 在 (last_name,first_name) 上不能用该索引查找（first_name 非最左前缀）。

**追问**：深层 AND/OR 嵌套计划不佳怎么办？——用分配律展开：(X AND Y) OR Z => (X OR Z) AND (Y OR Z)；(X OR Y) AND Z => (X AND Z) OR (Y AND Z)。index_merge 不适用全文索引。

### Q43 IS NULL 走不了索引是真的吗？

**标准答案**：是误解。官方《IS NULL Optimization》明确 MySQL 对 col IS NULL 可做与 col=常量相同优化，能用索引和范围搜 NULL；col=expr OR col IS NULL 可走 ref_or_null。NOT NULL 列的 IS NULL 条件被优化掉（除非来自 LEFT JOIN 右侧可能产生 NULL）。

**追问**：ref_or_null 怎么工作？——先按参考键读，再单独搜 NULL 键值；只能处理一个 IS NULL 层级。本机实测 t_inv WHERE i IS NULL 走 ref、key=i_idx。

### Q44 降序索引解决什么问题？有什么限制？

**标准答案**：8.0+ 仅 InnoDB，DESC 不再被忽略而是真降序存储键值。混合方向排序（ORDER BY c1 ASC,c2 DESC）需对应混合方向索引才能免 filesort；同方向索引可反向扫（Backward index scan）。限制：含降序列的二级索引不支持 change buffering；InnoDB 全文 FTS_DOC_ID 不能降序。

**追问**：本机实测？——idx2(c1 ASC,c2 DESC) 让 ORDER BY c1 ASC,c2 DESC 正向扫、ORDER BY c1 DESC,c2 ASC 反向扫，均无 filesort。

### Q45 不可见索引有什么用？怎么安全删索引？

**标准答案**：ALTER TABLE t ALTER INDEX idx INVISIBLE 让优化器完全不用它但索引照常维护，用于安全测试删索引影响——大表删了再加很贵，改可见性是快速原地操作。use_invisible_indexes=on 临时让优化器看见。主键（显式/隐式）不能不可见。安全删索引流程：先置不可见观察一段时间（配合 sys.schema_unused_indexes），确认无影响再 DROP。

**追问**：本机实测？——j_idx INVISIBLE 时 WHERE j=1 是 ALL；开 use_invisible_indexes 后变 ref。sys.schema_redundant_indexes 找冗余索引，schema_unused_indexes 找无使用事件索引（需负载有代表性）。

### Q46 索引是不是越多越好？

**标准答案**：不是。每个索引随写操作维护、占空间、可能误导优化器。用 sys.schema_redundant_indexes 找被覆盖的冗余索引，sys.schema_unused_indexes 找无使用索引（服务器跑足够久后才有意义）。删前先用不可见索引观察。复合索引一个可能服务多种查询（最左前缀），优于多个单列索引。

**追问**：什么时候单列索引仍有价值？——查询模式确实只按该列过滤、且复合索引无法覆盖时；或 index_merge 需要多个单列索引做 union/intersect。但要权衡写放大。

### Q47 索引失效的排查清单是什么？

**标准答案**：依次查：列上有函数/运算（改函数索引/生成列）→ 字符串列=数字（常量写字符串）→ LIKE 前导通配（ICP/全文/改前缀）→ 满足最左前缀否（调列序/新建）→ 范围条件后还有列否（等值前置范围后置）→ 选择性足够/统计新鲜否（ANALYZE/直方图/复核索引）。每步用 key_len 与 Extra 核对，最终 EXPLAIN ANALYZE 验证。

**追问**：为什么不能一看到 ALL 就加索引？——小表/低选择性/常量覆盖大比例时扫表可能更快；先 ANALYZE 更新统计，再判断是否真需要索引。

## 7 WHERE 与范围优化

### Q48 范围优化器怎么从 WHERE 提取区间？

**标准答案**：对每个候选索引尝试提取区间：不能用于范围的条件替换成 TRUE（不是直接删以免漏行），重叠区间合并，空区间移除。如 (key1<'abc' AND (key1 LIKE 'abcde%' OR key1 LIKE '%b')) OR (key1<'bar' AND nonkey=4) OR (key1<'uux' AND key1>'z')，nonkey=4 与 LIKE '%b' 替 TRUE，恒假移除，化简为 key1<'abc' OR key1<'bar' 再合并。

**追问**：单列索引哪些运算符构成范围条件？——BTREE/HASH 都支持 =、<=>、IN()、IS NULL、IS NOT NULL；BTREE 额外 >、<、>=、<=、BETWEEN、!=、<> 及非通配开头常量 LIKE。

### Q49 Skip Scan 的原理和适用条件？

**标准答案**：复合索引 (f1,f2) 只有 WHERE f2>300 时，跳过 f1 每个 distinct 值，对每个值构造 f1=该值 AND f2>300 子范围扫描。条件严格：单表、无 GROUP BY/DISTINCT、只引用索引列、前缀部分常量等值（含 IN）、合取范式、C 列范围条件、D 列条件须与 C 合取。Extra 显示 Using index for skip scan。

**追问**：trace 里怎么确认？——best_skip_scan_summary.chosen=true、type=skip_scan、key_parts_used_for_access；普通 range_scan_alternatives 为 no_valid_range_for_this_index。前缀 distinct 越多越贵，是补救不是首选。

### Q50 ICP 的原理、适用条件和限制？

**标准答案**：无 ICP 引擎按索引定位回表读整行交 server 判 WHERE；有 ICP 把能只用索引列判断的条件下推引擎，先判索引项满足才回表，减少回表与交互。适用 range/ref/eq_ref/ref_or_null 且需回表，InnoDB/MyISAM 含分区，InnoDB 仅二级索引。限制：虚拟生成列二级索引不支持；含子查询/存储函数/触发条件的条件不能下推；含系统变量引用的派生表条件不能下推。默认开，index_condition_pushdown 控制。

**追问**：为什么 InnoDB 聚簇索引不用 ICP？——整行已读进缓冲池，ICP 不减少 IO。Extra 是 Using index condition 不是 Using index（仍回表）。

### Q51 索引合并的三种算法各适用什么？

**标准答案**：intersection：多个 AND 条件，每个是 N 部分索引全 N 列等值或 InnoDB 主键范围，同时扫各索引取交集；被用列全覆盖可不回表。union：多个 OR 条件，每个满足 intersection 条件或 InnoDB 主键范围，取并集。sort_union：OR 但不满足 union（如范围条件），先取所有行 ID 排序再返回。type=index_merge，key 是索引列表，Extra 是 Using intersect/union/sort_union。只合并单表扫描不跨表，不适用全文。

**追问**：开关？——index_merge、index_merge_intersection、index_merge_union、index_merge_sort_union 默认全 on；可关 index_merge 只开特定算法。本机实测 t_or WHERE k1=1 OR k2=2 走 Using union(i1,i2)。

### Q52 MRR 和 BKA 各解决什么？默认开启吗？

**标准答案**：MRR（Disk-Sweep Multi-Range Read）把二级索引范围扫描的随机回表变顺序：先收集索引项按主键排序再回表。Extra Using MRR，覆盖索引时无收益，read_rnd_buffer_size 参考缓冲。mrr 默认 on、mrr_cost_based 默认 on（按成本决定）。BKA join 时批量键访问+join buffer 配合 MRR，支持 inner/outer/semijoin，batched_key_access 默认 off，需开启并 mrr_cost_based=off。

**追问**：本机实测 BKA？——SET optimizer_switch='mrr=on,mrr_cost_based=off,batched_key_access=on' 后 users join orders 出现 Using join buffer (Batched Key Access)。

### Q53 大 IN 列表突然全表扫描可能是什么原因？

**标准答案**：(1) range_optimizer_max_mem_size（默认 8MiB，0 无限）超限，范围优化器放弃范围访问改全扫，产生警告 3170；UPDATE/DELETE 若 sql_safe_updates 开启会报错而非警告。(2) eq_range_index_dive_limit 切换了估算策略（等值区间数达阈值改用统计）。估算内存：单候选键每个 OR 谓词约 230 字节。

**追问**：本机实测？——上限设 1024 字节后 20 值 IN 回退 ALL 并出现 Warning 3170 "Memory capacity of 1024 bytes ... exceeded. Range optimization was not done"。

### Q54 常量折叠是什么？需要手工帮优化器化简吗？

**标准答案**：优化器在准备/优化期自动去多余括号、常量折叠（(a<b AND b=c) AND a=5 → b>5 AND b=c AND a=5）、恒真/恒假移除、索引常量表达式只求值一次、越界比较折叠（TINYINT UNSIGNED c<256 → WHERE 1）。8.0.16 起常量折叠在优化期处理越界/边界比较。不需要手工做这些，优化器自己会做，手工反降可读性；精力放在它做不到的：索引设计、统计、写法改写。

**追问**：8.0.14 和 8.0.16 各改了什么？——8.0.14 平凡 WHERE 条件在准备期移除（利于外连接化简）；8.0.16 常量折叠处理越界/边界比较。

## 8 JOIN 与子查询

### Q55 哈希连接什么时候用？怎么控制？

**标准答案**：8.0.18 引入，8.0.20 起 BNL 不再使用、凡原先 BNL 处一律哈希连接（即使无等值条件、笛卡尔积也用）。每个 join 有等值条件且无索引可用于 join 条件时用；有索引仅用于单表谓词也可用。控制用 BNL/NO_BNL hint 或 block_nested_loop=on/off；hash_join 开关与 HASH_JOIN/NO_HASH_JOIN hint 自 8.0.19 起失效（保留但无效）。TRADITIONAL 显示 Using join buffer (hash join)，TREE 显示 Inner hash join + Hash。

**追问**：内存不够怎么办？——join_buffer_size 限制内存，超限落盘；磁盘文件数超 open_files_limit 可能失败，增大 join_buffer_size 或 open_files_limit。join buffer 增量分配但外连接分配整个 buffer。8.0.23 重写哈希表修复只能用约 2/3 buffer 的问题。

### Q56 哈希连接支持哪些 join 类型？非等值条件怎么处理？

**标准答案**：支持 inner 等值/非等值、semijoin、antijoin、left/right outer（right 一律重写为 left）、笛卡尔积。多表 join 每对表至少一个等值条件即可。非等值条件在内连接里作为 join 后 Filter，在外连接/半连接/反连接里作为 join 的一部分打印。

**追问**：TREE 里 Inner hash join (no condition) 是什么？——笛卡尔积或非等值 join，先哈希连接再 Filter。本机实测两无索引表 join 给出 Inner hash join + 两个 Table scan + Hash。

### Q57 半连接是什么？有哪些策略？

**标准答案**：IN/=ANY/EXISTS 子查询若只关心有没有匹配而非次数，准备期转半连接（每行外层只返回一次）。策略按成本选：table pullout（拉子查询表到外层做 inner join）、Duplicate Weedout（先 join 再临时表去重）、FirstMatch（同值组取一个短路）、LooseScan（索引每组取一值）、Materialization（物化成带索引临时表再 join）。开关 semijoin 总开关 + firstmatch/loosescan/duplicateweedout/materialization 默认全 on。

**追问**：子查询转半连接的条件？——WHERE/ON 顶层（可 AND 项）、单 SELECT 无 UNION、无 HAVING、无聚合、无 LIMIT、外层不用 STRAIGHT_JOIN、表数不超上限。DISTINCT/GROUP BY（无聚合）/ORDER BY 允许但忽略。8.0.16 起 EXISTS 与 IN 同样转换并去相关平凡相关等式。

### Q58 NOT IN 和 NOT EXISTS 等价吗？

**标准答案**：不等价。子查询含 NULL 时 NOT IN 因三值逻辑结果为 UNKNOWN，一行都不返回；NOT EXISTS 不受 NULL 影响。反连接转换在表达式可空时多数不能应用。本机实测 t_nullsub 含一个 NULL，class WHERE class_num NOT IN (...) 返回 0 行，等价 NOT EXISTS 返回 98 行。改之前先确认业务语义。

**追问**：哪些形式转反连接？——NOT IN、NOT EXISTS、IN ... IS NOT TRUE、EXISTS ... IS NOT TRUE、IN ... IS FALSE、EXISTS ... IS FALSE。(... NOT IN ...) IS NOT FALSE 及其等价 (... IN ...) IS NOT TRUE 是可空时的例外可转。

### Q59 STRAIGHT_JOIN 有什么副作用？

**标准答案**：强制 join 顺序会禁用半连接转换，可能让子查询退化为逐行相关子查询。本机实测 SELECT STRAIGHT_JOIN ... WHERE class_num IN (SELECT ...) 计划退化为 DEPENDENT SUBQUERY（index_subquery），不再半连接。所以 STRAIGHT_JOIN 不是无害的固定顺序。

**追问**：join 顺序 hint 一定更好吗？——不一定。本机实测 JOIN_ORDER(orders,users) 强制大表先扫，成本 90024 远高于优化器自选 users 先 ref。hint 是最后手段。

### Q60 子查询物化解决什么？

**标准答案**：把子查询结果生成临时表（通常内存）首次物化后复用，可建哈希索引去重加速查找，太大落盘。避免把非相关子查询重写成相关子查询逐行执行。开关 materialization。适用 (OE1,...) [NOT] IN (SELECT ...)（内外不可空时多列）、单列可空 OE [NOT] IN (SELECT IE)、IN/NOT IN 结果 UNKNOWN 情形。

**追问**：和半连接 Materialization 策略关系？——半连接策略之一就是把子查询物化成带索引临时表再 join；子查询物化是更广义的机制，谓词可出现在 select list/WHERE/ON/GROUP BY/HAVING/ORDER BY。

### Q61 派生表/视图/CTE 合并还是物化？怎么控制？

**标准答案**：能合并就合并（避免无谓物化、便于条件下推），合并后外层引用超 61 张基表改物化。派生表 ORDER BY 只有外层无分组/聚合、无 DISTINCT/HAVING/ORDER BY、且该派生表是 FROM 唯一来源时才传播，否则忽略。控制：MERGE/NO_MERGE hint、derived_merge 开关。

**追问**：派生表条件下推（8.0.22+）是什么？——无法合并时外层 WHERE 下推进物化派生表：无聚合/窗口直接下推；有 GROUP BY 无窗口时非 GROUP BY 列条件转 HAVING 下推；GROUP BY 列条件直接下推 WHERE。开关 derived_condition_pushdown 默认 on，hint DERIVED_CONDITION_PUSHDOWN/NO_。本机实测 SUM(amount) 派生表外层 WHERE s>10000 的 Filter 进入 Materialize 内部。

### Q62 外连接化简是什么？join 顺序由什么决定？

**标准答案**：解析期 RIGHT JOIN 一律转 LEFT JOIN，inner join 转表列表+WHERE 合取。外连接计划只考虑外表先于内表（嵌套循环要求）；WHERE 对内表有强限制时可能化简外连接为内连接（NULL 补齐行被过滤）。join 顺序由优化器按成本决定，倾向前缀行数小的表先（condition filtering）。可用 JOIN_ORDER/JOIN_PREFIX/JOIN_SUFFIX/JOIN_FIXED_ORDER 干预。

**追问**：为什么强制顺序常常更差？——优化器按统计与成本选的顺序通常更优；强制顺序可能让大表先扫、禁用半连接。本机实测 JOIN_ORDER 强制 orders 先扫成本远高于自选。

### Q63 BNL 和哈希连接的关系？现在还能用 BNL 吗？

**标准答案**：BNL（Block Nested-Loop）是 8.0.18 之前无索引 join 的算法（外表行攒 join buffer 再扫内表）。8.0.18 引入哈希连接，8.0.20 起 BNL 不再使用，凡原先 BNL 处一律哈希连接。block_nested_loop 开关现在控制的是哈希连接（名字保留），BNL/NO_BNL hint 同理。所以「现在用 BNL」的说法已过时。

**追问**：join buffer 管理有什么细节？——支持 regular/incremental 两种 buffer，incremental 只存第二操作数行+对前 buffer 行的引用，省拷贝；NULL 值不额外占字节，VARCHAR 最小字节。第一个 join 的 buffer 总是 regular。

### Q64 怎么判断 join 计划好不好？

**标准答案**：看驱动表是否选择性高（前缀行数小）、被驱动表访问类型（eq_ref/ref 优于 ALL）、是否哈希连接（无索引时正常）、join buffer 是否落盘、Extra 有无 Using temporary/filesort、EXPLAIN ANALYZE 的 actual rows×loops 是否爆炸。估计与实际不符先修统计；强制顺序前先用 trace 看 considered_execution_plans 的成本比较。

**追问**：Using join buffer (hash join) 是坏事吗？——无索引等值 join 的常态，不是坏事；但若本可建索引走 eq_ref/ref 却走哈希连接，要权衡建索引收益与写放大。

## 9 排序分组与深分页

### Q65 索引什么时候能消除 ORDER BY？

**标准答案**：ORDER BY 列是某索引最左前缀，或 unused 部分与额外 ORDER BY 列在 WHERE 是常量；索引不覆盖所有列时只有索引访问比其他方式便宜才用。可用情形：ORDER BY key_part1,key_part2；WHERE key_part1=常量 ORDER BY key_part2；混合方向但索引匹配或反向扫；WHERE key_part1>常量 ORDER BY key_part1 ASC 等。

**追问**：哪些情形不能消除？——ORDER BY 用不同索引、非连续部分、取行索引与排序索引不同、表达式（ABS(key)、-key）、多表 join 且列不全来自第一张非 const 表、ORDER BY 与 GROUP BY 表达式不同、只索引列前缀、HASH 索引。别名陷阱：SELECT ABS(a) AS a ORDER BY a 用别名（索引不可用），SELECT ABS(a) AS b ORDER BY a 用原列（可用）。

### Q66 filesort 的三种 sort_mode？怎么调优？

**标准答案**：<sort_key,rowid> 排键+行ID再回表；<sort_key,additional_fields> 排键+查询列直接读；<sort_key,packed_additional_fields> 附加列紧凑打包。调优：增大 sort_buffer_size（默认 256KiB，增量分配）让结果集 fit；注意 max_sort_length（默认 1024）影响长字符串占的大小；增大 read_rnd_buffer_size 批量回表；tmpdir 指专用文件系统（多路径轮询要不同物理盘）；Sort_merge_passes 看合并次数。

**追问**：filesort 一定落盘吗？——不一定，单表 ORDER BY 非索引列 LIMIT 常内存完成，带 LIMIT 用优先队列。EXPLAIN 不区分，看 trace filesort_summary 与 filesort_priority_queue_optimization。

### Q67 LIMIT 为什么能加速排序？优先队列是什么？

**标准答案**：LIMIT+ORDER BY 找到前 ROW_COUNT 行就停止排序而非排完全部；用索引序极快，必须 filesort 时选出所有匹配行排大部分找到前 N 后不再排剩余。带 LIMIT 的 ORDER BY 常用优先队列（堆）只维护 Top-N。本机实测 trace filesort_summary 的 unpacked_addon_fields="using_priority_queue"、num_rows_found=40 取 Top-10。

**追问**：LIMIT 还有哪些提前终止？——少量行时可能用索引而非全扫；LIMIT+DISTINCT 找到 N 个唯一行停；GROUP BY 按索引序读时不算多余组；发送够行就中止（除非 SQL_CALC_FOUND_ROWS）；LIMIT 0 快速返回空集。

### Q68 ORDER BY 列值相同的行顺序确定吗？分页要注意什么？

**标准答案**：不确定。官方明确 ORDER BY 列值相同的行返回顺序随计划（含 LIMIT）变化。要保证稳定须加唯一列 tie-breaker（ORDER BY category,id）。分页尤其重要，否则翻页重复或漏行。OFFSET 分页在并发写下还会因插入/删除偏移；keyset 用值定位天然稳定（游标键不被更新）。

**追问**：prefer_ordering_index 是什么？——默认 on（8.0.21+），有 ORDER BY/GROUP BY+LIMIT 时偏好有序索引加速；设 off 关闭。效果依赖数据分布与成本，本机 100 行小表上两种设置计划相同，不是「一拨就变」。

### Q69 GROUP BY 的 Loose 和 Tight Index Scan 区别？

**标准答案**：Loose Index Scan 只读每组少量键，条件：单表、GROUP BY 是索引最左前缀且无其他列、聚合只用 MIN/MAX 同列且紧跟 GROUP BY 列、其余引用部分常量等值、全值索引非前缀；Extra Using index for group-by；也支持 AVG/SUM/COUNT(DISTINCT)。Tight Index Scan 先范围扫描再分组，不要求 GROUP BY 是最左前缀全部但需索引覆盖范围条件。前提都是 GROUP BY 列来自同一有序索引（BTREE 非 HASH）。

**追问**：8.4 GROUP BY 有什么重要变化？——8.3 及更低某些条件下隐式排序，8.4 不再如此；ORDER BY NULL 抑制隐式排序已无必要，要有序必须显式 ORDER BY。从 8.0 升 8.4 依赖隐式排序的查询结果顺序可能变。本机实测 user_id,MIN(created_at) GROUP BY user_id 走 Loose（type=range），status,COUNT(*) GROUP BY status 走 idx_status 全索引扫无临时表。

### Q70 OFFSET 深分页为什么越翻越慢？加索引能解决吗？

**标准答案**：LIMIT N OFFSET M 语义是按序生成前 M+N 行丢弃前 M 行返回 N 行，数据库不能跳到第 M+1 行只能逐行计数跳过，成本随偏移线性增长。索引能加速定位与有序读取但消不掉「必须数过前 M 行」的语义。本机实测 orders 20 万行 ORDER BY id LIMIT 10 OFFSET 190000 扫 190010 行 32.9ms；keyset WHERE id>190000 只扫 10 行 0.06ms。

**追问**：二级索引 OFFSET 一定走索引吗？——不一定。本机实测 ORDER BY created_at,id OFFSET 190000 优化器选全表扫 200000+优先队列排序（81.5ms），因为回表 19 万次比扫表+排序贵。这是成本选择不是 bug。

### Q71 keyset 分页怎么写？复合键有什么坑？

**标准答案**：单列唯一有序键：第一页 ORDER BY id LIMIT 10，下一页 WHERE id>:last_id ORDER BY id LIMIT 10，范围定位与页深无关。代价：不能随机跳页只能连续翻，反向要反转比较与排序。复合键（ORDER BY created_at DESC,id DESC）要用展开式而非行值比较：WHERE created_at>x OR (created_at=x AND id>y)。

**追问**：为什么不用行值 (a,b)>(x,y)？——来源冲突：《Use The Index, Luke》说 MySQL 不能把行值用作索引访问谓词；官方 8.4 说行值 IN 等值可范围扫描。两者不矛盾：官方支持行值 IN 等值范围，行值 </> 比较仍不能作访问谓词。本机实测行值比较全索引扫到游标位置（rows=41658，35.3ms），展开式范围扫描+ICP（rows=10，0.225ms）。

### Q72 延迟关联是什么？什么时候用？

**标准答案**：必须跳页又必须返回全字段时，先用覆盖索引子查询取目标页主键再 join 回原表：SELECT o.* FROM orders o JOIN (SELECT id FROM orders ORDER BY created_at,id LIMIT 190000,10) x ON o.id=x.id。子查询只扫索引，回表只 N 次。没消除 OFFSET 的 O(M) 扫描，但把「扫 M 行整行」降成「扫 M 索引项+回表 N 次」，宽表/二级索引排序收益明显。

**追问**：本机实测效果？——二级索引 OFFSET 81.5ms → 延迟关联 17.7ms（覆盖扫 idx_created 190010+10 次主键查找）；主键 OFFSET 32.9ms → 延迟关联 21.7ms。若只取索引列直接覆盖深分页 18ms。

### Q73 COUNT(*) 在 InnoDB 怎么执行？COUNT(1) 更快吗？

**标准答案**：InnoDB 不保存表行数（并发事务可见行数不同），COUNT(*) 只数当前事务可见行。无 WHERE/GROUP BY 时遍历最小可用二级索引（除非 hint 指定），无二级索引则扫聚簇索引；索引不在缓冲池会慢。COUNT(*) 与 COUNT(1) InnoDB 处理方式相同无性能差异。要更快用计数表（高并发更新同一行扩展性差），近似值用 SHOW TABLE STATUS。

**追问**：本机实测？——SELECT COUNT(*) FROM orders 走 idx_status（最小二级索引 key_len=1），type=index、Using index。MyISAM 无 WHERE 单表 COUNT(*) 直接读存储的精确行数极快，COUNT(1) 仅当第一列 NOT NULL 才同样优化。

### Q74 SQL_CALC_FOUND_ROWS 和 ORDER BY RAND() 为什么不该用？

**标准答案**：SQL_CALC_FOUND_ROWS 与 FOUND_ROWS() 已弃用（8.0 手册明确 deprecated 预期移除），分页总数改用单独 COUNT 查询。ORDER BY RAND() 给每行算随机值再排序，无法用索引消除排序，大表极贵；取随机样本改应用层抽样或主键范围随机。

**追问**：分页一致性怎么保证？——排序键加唯一 tie-breaker；并发写下 OFFSET 会偏移重复/漏行，keyset 用值定位稳定；必须跳页时前几页 OFFSET 深页 keyset，或限最大页数/缓存热点页。

## 10 慢查询定位与 hints

### Q75 慢查询日志怎么配置？判定顺序是什么？

**标准答案**：默认关闭，--slow_query_log 开启，long_query_time 默认 10s（最小 0 可微秒），min_examined_row_limit 默认 0，log_output FILE/TABLE，slow_query_log_file 默认 host_name-slow.log。判定顺序：非管理语句或 log_slow_admin_statements 开 → 时间≥long_query_time 或 log_queries_not_using_indexes 开且未用索引查找（<2 行表不记）→ 检查行数≥min_examined_row_limit → 未被 log_throttle_queries_not_using_indexes 限流（默认 0 不限，正值每分钟上限，60s 窗口超限抑制记汇总）。

**追问**：log_queries_not_using_indexes 生产要注意什么？——日志可能暴涨，配合 log_throttle_queries_not_using_indexes 限流。本机开了它连快查询也进日志。log_timestamps 控制文件时区不影响日志表。

### Q76 mysqldumpslow 和 pt-query-digest 各做什么？

**标准答案**：mysqldumpslow（随 MySQL 发行版）解析慢日志汇总，数字/字符串抽象成 N/'S' 按相似查询分组，-s t 按总时间排序 -t N 取前 N。pt-query-digest（Percona Toolkit）分析慢/general/binlog、SHOW PROCESSLIST、tcpdump 协议数据，默认按 fingerprint 分组按查询时间降序，报告 Query_time/Lock_time/Rows_sent/Rows_examined 分布与方差，--order-by/--limit/--outliers/--filter 定制，更适合趋势与离群定位。

**追问**：digest 是什么？——解析器把 SQL 归一化算 SHA-256，相似语句归一组存代表样本；max_digest_length 决定归一化字节超出截断（之后不同语句视为相同）。events_statements_summary_by_digest 按 digest 累计 COUNT_STAR/SUM_ROWS_EXAMINED/SUM_TIMER_WAIT。

### Q77 sys schema 哪些视图用于 SQL 优化？

**标准答案**：statements_with_full_table_scans（全扫语句按全扫占比/总延迟降序）、statements_with_runtimes_in_95th_percentile（95 分位运行时间按平均延迟降序）、statements_with_sorting（排序语句按总延迟）、statements_with_temp_tables（临时表语句按磁盘/内存数）、schema_tables_with_full_table_scans（哪些表被全扫按扫描行数）、schema_index_statistics（索引使用按总延迟）、schema_unused_indexes（无使用事件索引需负载代表性）、schema_redundant_indexes（冗余索引）。

**追问**：本机实测要注意什么？——digest 排序里建数据 INSERT...SELECT 因 SUM_ROWS_EXAMINED 大排前，业务分析要排除运维/建数据语句。schema_unused_indexes 要服务器跑足够久才有意义。

### Q78 optimizer trace 怎么用？能看到什么？

**标准答案**：SET optimizer_trace='enabled=on' → 执行目标语句（只能 trace 当前会话）→ SELECT TRACE FROM INFORMATION_SCHEMA.OPTIMIZER_TRACE → SET enabled=off。能看到 range_analysis（potential_range_indexes/range_scan_alternatives/skip_scan/chosen_range_access_summary）、considered_execution_plans（各 join 顺序成本比较）、filesort_summary、join_optimization。optimizer_trace_max_mem_size 默认 1MiB。格式跨版本可能变脚本谨慎。

**追问**：本机实测 skip scan 证据？——best_skip_scan_summary type=skip_scan、index=PRIMARY、key_parts_used_for_access=["f1","f2"]、range=["300 < f2"]、chosen=true；range_scan_alternatives 为 no_valid_range_for_this_index。

### Q79 optimizer hints 和 index hints 的区别？常用有哪些？

**标准答案**：optimizer hints 写 /*+ ... */ 紧跟初始关键字，作用域全局/查询块/表级/索引级，影响 join 顺序、半连接、索引、MRR/ICP/BKA、派生表合并、执行时间、会话变量。index hints 写表名后 USE/IGNORE/FORCE INDEX [FOR JOIN|ORDER BY|GROUP BY]，只影响索引选择。常用：JOIN_ORDER/JOIN_PREFIX/JOIN_SUFFIX/JOIN_FIXED_ORDER、BNL/NO_BNL、BKA/NO_BKA、MRR/NO_MRR、ICP/NO_ICP、MERGE/NO_MERGE、SEMIJOIN/NO_SEMIJOIN、SKIP_SCAN、INDEX/NO_INDEX/JOIN_INDEX/GROUP_INDEX/ORDER_INDEX、MAX_EXECUTION_TIME、SET_VAR、QB_NAME。

**追问**：HASH_JOIN hint 还有用吗？——8.0.19 起失效（保留但无效），控制哈希连接用 BNL/NO_BNL。8.4 索引级 optimizer hint（JOIN_INDEX 等）等价并 intended to supersede FORCE INDEX，NO_* 取代 IGNORE INDEX，官方预期 USE/FORCE/IGNORE INDEX 未来弃用移除。

### Q80 index hints 的语义陷阱？什么时候不该用 hint？

**标准答案**：USE INDEX 省略 list 表示不用任何索引；IGNORE/FORCE 省略 list 是语法错误；FORCE 假定扫表极贵只有没法用列出索引才扫表；FOR 子句限定作用阶段（无 FOR 作用全部）；同表混用 USE 与 FORCE 是错误；主键用名字 PRIMARY；全文自然语言模式 hint 静默忽略。本机实测 IGNORE INDEX FOR ORDER BY 后查找仍用索引但排序走 filesort（FOR 只影响 ORDER BY 阶段）。不该用 hint 的情形：统计可修、索引/写法可改时优先那些；hint 把选择权拿过来自己负责，统计变化后可能更差，强制顺序可能禁用半连接。

**追问**：MAX_EXECUTION_TIME 实测？——SELECT /*+ MAX_EXECUTION_TIME(1) */ COUNT(*) ... LIKE 全扫超时报 ERROR 3024 "Query execution was interrupted, maximum statement execution time exceeded"，仅对 SELECT 有效。hint 是否被采纳可 EXPLAIN 后 SHOW WARNINGS 看。

## 实战复盘

（暂无。由用户补充真实项目里的慢查询定位与改写案例：现象 → 计划证据 → 改了什么 → 量化结果，以及答不上来的点。）