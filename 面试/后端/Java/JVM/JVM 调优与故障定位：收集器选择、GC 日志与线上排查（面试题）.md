---
uid: 2026-12-22-0006
title: JVM 调优与故障定位：收集器选择、GC 日志与线上排查（面试题）
type: interview
domain: 面试
stack: java
topic: JVM/调优
status: seed
created: 2026-12-22
updated: 2026-12-22
source:
  - 用户指派：根据学习笔记《JVM 调优与故障定位：收集器选择、GC 日志与线上排查》（后端/Java/JVM/）生成面试题、标准答案与递进追问，按 AGENTS.md §2.3 通道一、§3.5 目录镜像规则产出
  - https://docs.oracle.com/en/java/javase/25/gctuning/introduction-garbage-collection-tuning.html
  - https://docs.oracle.com/en/java/javase/25/gctuning/available-collectors.html
  - https://docs.oracle.com/en/java/javase/25/gctuning/factors-affecting-garbage-collection-performance.html
  - https://docs.oracle.com/en/java/javase/25/gctuning/parallel-collector1.html
  - https://docs.oracle.com/en/java/javase/25/gctuning/garbage-first-g1-garbage-collector1.html
  - https://docs.oracle.com/en/java/javase/25/gctuning/garbage-first-garbage-collector-tuning.html
  - https://docs.oracle.com/en/java/javase/25/gctuning/z-garbage-collector1.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/jcmd.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/jfr.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/jstat.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/jps.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/jstack.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/jmap.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/jinfo.html
  - https://docs.oracle.com/en/java/javase/25/troubleshoot/prepare-java-troubleshooting.html
  - https://docs.oracle.com/en/java/javase/25/troubleshoot/diagnostic-tools.html
  - https://docs.oracle.com/en/java/javase/25/troubleshoot/troubleshooting-memory-leaks.html
  - https://docs.oracle.com/en/java/javase/25/troubleshoot/troubleshoot-performance-issues-using-jfr.html
  - https://docs.oracle.com/en/java/javase/25/troubleshoot/command-line-options1.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/ByteBuffer.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.html
  - https://eclipse.dev/mat/
  - https://github.com/alibaba/arthas
  - https://bugs.openjdk.org/browse/JDK-8152669
related:
  - "[[JVM 调优与故障定位：收集器选择、GC 日志与线上排查]]"
  - "[[Java 虚拟机工作原理：内存区域、对象生命周期与类加载]]"
  - "[[Java 虚拟机工作原理：内存区域、对象生命周期与类加载（面试题）]]"
  - "[[Java 并发核心机制]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[JVM 调优与故障定位：收集器选择、GC 日志与线上排查]]"
tags:
  - domain/面试
  - stack/java
  - type/interview
  - status/seed
---

# JVM 调优与故障定位：收集器选择、GC 日志与线上排查（面试题）

配套学习笔记：[[JVM 调优与故障定位：收集器选择、GC 日志与线上排查]]（covers 关系：本篇 → 学习笔记）。

使用方式：先脱稿回答，再对照标准答案；涉及版本与默认值的题目先说明口径（Oracle Java SE 25 官方文档与 `java` 命令手册，本机实测为 OpenJDK Temurin 25.0.4.1+1-LTS），本机数字只代表该环境观察。「实战复盘」段由本人在真实面试后补充。

## 1 调优边界与度量

**Q1. 线上 JVM 调优的第一步是什么？为什么不能上来就调参数？**

标准答案：先明确目标与约束（延迟、吞吐、footprint 哪个是主要矛盾）、采集基线与证据（GC 日志、监控、JFR），再形成假设、一次只改一个变量并同负载复测。原因是 GC 行为由工作集、分配速率、堆容量、容器资源共同决定；不测量就调参无法归因，也无法回滚。官方 GC 调优文档也把「总可用内存」和「年轻代占比」列为影响 GC 性能最重要的因素，多数问题应先从容量与工作集入手，而不是堆叠冷门参数。

追问：如果每次发布都要调一次参数，说明什么？——说明没有稳定的基线与容量模型，或者应用本身存在泄漏/峰值/缓存策略问题；应把 GC 日志、JFR、监控做成常规可观测性，定位根因而不是持续调参补偿。

**Q2. 如何建立一次可复现的调优基线？**

标准答案：记录 JDK 版本与厂商、启动命令、`-XX:+PrintCommandLineFlags` 与 `-XX:+PrintFlagsFinal` 的生效 flag；固定负载模型（并发、请求分布、数据规模、预热时间）；使用相同机器/容器配额；采集 GC 日志、延迟分位、CPU、RSS；在稳态时间段比较改动前后。JVM 有 JIT 预热和自适应堆，冷启动日志不代表稳态。

追问：为什么 `-XX:+PrintFlagsFinal` 比只查看启动脚本更可靠？——因为收集器默认值、堆上下限、GC 线程数、region 大小等很多参数是 ergonomics 自动选择的；脚本没写不代表运行值如此。容器环境还会按容器 CPU/内存修正。

**Q3. 延迟、吞吐与内存占用这三个目标如何取舍？**

标准答案：延迟关注单次停顿和长尾（如 `MaxGCPauseMillis`、Full GC 是否出现）；吞吐关注应用 CPU 占比（如 `GCTimeRatio`，GC 时间目标为 `1 / (1 + GCTimeRatio)`）；footprint 关注进程总内存是否在预算内。三者相互制约：更小停顿通常意味着更小年轻代、更频繁 GC 或额外并发开销，会牺牲吞吐与 CPU；更大堆降低 GC 频率但增加内存与停顿风险。需要按业务 SLO 定主次，而不是同时追求三者最优。

追问：批量离线任务和服务端 API 的取舍有何不同？——离线任务通常吞吐优先，可选 Parallel 或放宽停顿目标；API 服务更在意尾延迟与稳定性，通常用 G1 并设合理停顿目标，超大堆极低尾延迟可评估 ZGC。容器部署还要把 footprint 放在更前置的位置。

**Q4. 看到接口延迟毛刺，如何先判断是不是 GC 造成的？**

标准答案：把应用分位延迟时间线与 GC 日志时间戳对齐，看毛刺期间是否有对应的长停顿（Young/Mixed/Full）及其持续毫秒数；如果没有对应 GC 停顿，就不是 GC 问题，应查锁竞争、线程池排队、下游 socket 超时、文件 I/O、JIT 反优化或容器 CPU 限流。JFR 的线程停顿事件（Socket/File I/O、MonitorWait 等）可以帮助区分。

追问：GC 日志显示有 200 ms 停顿，但接口延迟毛刺是 2 s，能直接归因给 GC 吗？——不能。200 ms 只能解释部分；要看是否多个 GC 连续发生、是否有排队放大效应、是否同期下游变慢或线程池耗尽，需结合 JFR 与调用链时间线。

**Q5. 调优时为什么强调「一次只改一个变量」？**

标准答案：JVM 参数之间存在耦合，例如改堆大小会同时改变年轻代、老年代、GC 频率、RSet/GC 结构占用与暂停时间；同时改收集器、堆和年轻代比例，即使结果变好也无法知道哪项起效，出问题也无法回滚。一次只改一个变量，同负载复测并设回滚方案，才能建立因果证据。

追问：生产紧急止血时来不及做单变量实验怎么办？——先优先做可逆的缓解动作（扩容、重启、限流、回滚最近发布），同时保留日志与 dump；事后在预发/压测环境做单变量复现与根因修复，不能把临时缓解当成最终方案。

**Q6. 调优前哪些采集配置建议生产常备？**

标准答案：官方《Prepare Java for Troubleshooting》建议：使用最新 Java SE、启用 core 文件；`-XX:+HeapDumpOnOutOfMemoryError` 并配置 `HeapDumpPath`（无运行时开销，仅 Java 堆耗尽触发）；持续低开销 JFR；`-Xlog:gc*` 写独立文件并轮转；记录 JVM 版本与 flags；按需启用 JMX 远程监控；日志分级与轮转。线程转储、堆转储、JFR 可能含敏感信息，采集流程要脱敏。

追问：`-XX:+HeapDumpOnOutOfMemoryError` 一定能抓到所有 OOM 吗？——不能，它只在 JVM 因 Java 堆耗尽抛 OOM 时生成 HPROF；直接内存、Metaspace、native thread creation、应用自行 `new OutOfMemoryError()` 不会触发。需要对应 NMT、`VM.metaspace`、线程分析等手段。

## 2 收集器选择、堆与容器

**Q7. Java 25 HotSpot 支持哪些收集器？默认是哪个？**

标准答案：Oracle Java SE 25《Available Collectors》列出 Serial、Parallel、G1、ZGC，通过 `-XX:+UseSerialGC`、`-XX:+UseParallelGC`、`-XX:+UseG1GC`、`-XX:+UseZGC` 选择。server-class 机器默认 G1（本机 Temurin 25 `UseG1GC=true`）。Shenandoah 不在 Oracle 25 的列表里，但 OpenJDK 发行版（如本机 Temurin 25）可以支持 `-XX:+UseShenandoahGC`，需要按发行版确认。

追问：如何确认当前进程实际用的是哪个收集器？——看 `java -XX:+PrintFlagsFinal -version`、`jcmd <pid> VM.flags`；GC 日志开头也会打印 `Using G1`（或其他收集器）及 `gc,init` 信息，本机 `-Xlog:gc*` 可见。

**Q8. Serial、Parallel、G1、ZGC 的定位分别是什么？**

标准答案：Serial 单线程 STW，分代复制/标记整理，内存开销小，适合约百 MB 级小堆或单核；Parallel 分代算法类似 Serial 但年轻代与老年代默认多线程并行，偏吞吐，适合批处理/离线；G1 面向服务端的增量、并行、大部分并发、疏散式收集器，region 化、目标停顿，通用服务端默认；ZGC 以极低停顿为目标，多数昂贵工作并发，停顿约 1 ms 级且基本不随堆大小增长，面向数百 MB 到 16 TB 与极低尾延迟。Shenandoah 是 OpenJDK 生态的另一种低停顿并发收集器，是否可用看发行版。

追问：如果堆只有几十 MB 的容器服务，一定要用 G1 吗？——不一定。G1 的 region、RSet 等有额外开销；小堆单核下 Serial 可能更简单可预测。但要看容器 CPU、延迟目标与实测结果，不能只凭堆大小，也要验证容器默认识别与收集器行为。

**Q9. 什么是 server-class 机器与 ergonomics？**

标准答案：JVM 根据 CPU 核数、内存等环境自动选择运行参数（默认收集器、默认堆大小、GC 线程数、region 大小等）的机制叫 ergonomics。例如未见显式收集器参数时，server-class 默认 G1；默认最大堆约为可用内存 1/4、初始堆约 1/64；G1 默认 region 按最大堆约 2048 个估算（ergo 上限 32 MB）。容器中「可用内存/CPU」会被 cgroup 限制修正。

追问：为什么要看 `-XX:+PrintCommandLineFlags`？——它会打印 ergonomics 最终选定的参数，帮助你确认默认值或容器识别结果，避免误以为没有参数就没有调整。

**Q10. `-Xms`、`-Xmx` 设置相同有什么好处和风险？**

标准答案：好处是堆大小固定、避免运行时扩缩与向 OS 申请/归还内存带来的开销和停顿抖动，行为更可预测；G1 延迟调优在 `gc+cpu=info` 显示高 Sys 时也建议 `-Xms` 等于 `-Xmx` 并配合 `-XX:+AlwaysPreTouch`，把触碰内存的成本移到启动。风险是如果初始选择错误，VM 无法再自动补偿；堆过大可能触发换页或容器超限，堆过小则无法自适应。另外设相同不会减少对象回收本身，存活集失控仍会频繁 GC。

追问：`-XX:+AlwaysPreTouch` 有什么代价？——启动时提交并预触所有堆页会延长启动时间、初期 RSS 直接接近上限；适合对运行期延迟确定性要求高、能接受启动成本的服务。

**Q11. `-XX:NewRatio` 与 `-XX:SurvivorRatio` 的语义是什么？**

标准答案：按官方文档例子，`-XX:NewRatio=3` 表示年轻代:老年代 = 1:3，即 Eden 加两个 Survivor 占堆的 1/4；默认 `NewRatio=2`（年轻代占 1/3）。`-XX:SurvivorRatio=6` 表示 Eden:单个 Survivor = 6:1，每个 Survivor 是 Eden 的 1/6，因有两个 Survivor，每个 Survivor 约占年轻代 1/8（不是 1/7）；默认 `SurvivorRatio=8`。Survivor 太小会导致对象直接晋升老年代，太大则空间浪费。

追问：G1 下用 `-Xmn` 或 `-XX:NewRatio` 固定年轻代有什么问题？——官方明确说这会覆盖并实际禁用 G1 的停顿时间控制；年轻代大小是 G1 达成 `MaxGCPauseMillis` 的主要手段，G1 用 `G1NewSizePercent`（默认 5%）和 `G1MaxNewSizePercent`（默认 60%）在范围内自适应。

**Q12. 堆大小默认值与 `MinHeapFreeRatio` / `MaxHeapFreeRatio` 如何理解？**

标准答案：Oracle 文档默认最大堆约为物理内存/可用内存的 1/4，初始堆约 1/64（Parallel 文档同样描述）；`-Xms`/`-Xmx` 显式设置后以此为准。`-XX:MinHeapFreeRatio` 默认 40%、`-XX:MaxHeapFreeRatio` 默认 70%：每次 GC 后若空闲低于 40% 则扩展，若高于 70% 则收缩，并受 `Xms`/`Xmx` 限定。小堆想降低 footprint 可调低这两个比例。

追问：为什么最大堆要小于机器/容器可用内存？——需要给 Metaspace、直接内存、线程栈、Code Cache、GC 结构、JNI 本地库和操作系统留空间；否则容易 page faults/thrashing 或被 OOM Kill。

**Q13. Java 进程内存由哪些部分组成？为什么堆没满还会被容器 OOM Kill？**

标准答案：进程 RSS 包含 Java Heap（Eden/Survivor/Old/Humongous）、Metaspace 与 Compressed Class Space、直接内存（DirectByteBuffer 等）、线程栈（Linux x64 每线程默认约 1 MB）、Code Cache、GC 自身结构（Card Table/RSet/位图）、JVM Internal/Symbol/Module 以及 JNI/本地库 malloc。容器 limit 限制的是整个进程 RSS（以及 cgroup 其他内存），不是只看堆；堆外任一部分超预算都可能导致退出码 137。

追问：如何定位是哪部分堆外内存增长？——先用 NMT（`-XX:NativeMemoryTracking=summary`、`jcmd VM.native_memory`/`baseline`/`summary.diff`）看 Java Heap、Class、Thread、Code、GC、Internal 等分类；再查 DirectByteBuffer/线程数/Metaspace/classloader；NMT 不覆盖 JVM 外 native 库，需用 `pmap`、容器监控、native 工具补充。

**Q14. Metaspace 与 Compressed Class Space 是什么关系？各自如何限制？**

标准答案：Metaspace 在本地内存中存放类元数据，默认没有大小上限；`-XX:MaxMetaspaceSize` 可设上限。64 位平台默认 `UseCompressedClassPointers=true`，类元数据中的 `klass` 指针使用 `CompressedClassSpaceSize`（默认 1 GiB，合法范围约 1 MB 到 3 GiB），超出抛 `Compressed class space` OOM；其他元数据仍在 Metaspace。Metaspace 与 Java 堆共享地址空间，只有在 Java 堆空闲过多时减小堆才可能给 Metaspace 留地址空间。

追问：Metaspace 一直涨怎么查？——`jcmd <pid> VM.metaspace`、`VM.classloader_stats`/`jmap -clstats`、`GC.class_histogram` 看 `ClassLoader`/`Class`，结合 `-Xlog:class+load`、`class+unload` 判断是否动态生成类且 ClassLoader 未回收（热部署/动态代理/脚本引擎常见）。

**Q15. 直接内存（Direct Memory）怎么限制？`MaxDirectMemorySize=0` 是什么意思？**

标准答案：`java.nio.ByteBuffer.allocateDirect` 等分配的 direct buffer 由 `-XX:MaxDirectMemorySize=<size>` 限制。`java` 手册说明未设置该 flag 时 JVM 自动选择大小，本地 `PrintFlagsFinal` 显示 `MaxDirectMemorySize=0` 是默认/自动值，不是「0 字节上限」或「禁止分配」。ByteBuffer Javadoc 说明 direct buffer 分配/释放成本通常略高，内容可在 GC 堆外，适合大型长寿命 I/O buffer，并应在有可测收益时使用。

追问：DirectByteBuffer 为什么堆直方图里能看到但内存不在堆里？——DirectByteBuffer 对象本身在 Java 堆中，底层 direct buffer 内存是 native；对象被回收时通过 Cleaner 释放底层内存，如果持有者没释放或 Cleaner 清理不及时，native 内存会持续增长。

**Q16. 容器里如何配置 JVM 内存与 CPU？容器感知相关参数有哪些？**

标准答案：Linux 上 HotSpot 默认开启容器支持（`-XX:+UseContainerSupport=true`），自动按容器内存/CPU 限制计算默认堆与线程数；可用 `-XX:-UseContainerSupport` 关闭。`-XX:ActiveProcessorCount=<N>` 强制 VM 使用的 CPU 数（用于 GC/ForkJoinPool 等），关闭容器支持后仍有效。`-XX:MaxRAM` 默认取 JVM 最大可用内存与 128 GB 较小者（可用内存受物理内存与容器约束影响）；`-XX:MaxRAMPercentage` 默认 25%，`InitialRAMPercentage` 默认 1.5625%，`MinRAMPercentage` 默认 50%。建议按容器 limit 倒推：堆 + 元空间 + 直接内存 + 线程栈 + Code Cache + GC 结构 + 本地库，留出余量；`-Xms`/`-Xmx` 同值并用 NMT、RSS 验证。

追问：如何查看容器识别结果？——`-Xlog:os+container=trace`（官方最大日志级别）、`jcmd VM.info`、`jcmd VM.flags`；同时检查 cgroup 的 `cpu.stat`/`cpu.max` 限流情况，因为 CPU 配额不足会让 GC 日志 `Real` 远大于 `User + Sys`。

## 3 统一日志与 GC 日志分析

**Q17. `-Xlog` 的基本语法和常用标签是什么？**

标准答案：语法 `-Xlog[:[what][:[output][:[decorators][:output-options]]]]`。`what` 是 `tag-set=level`，level 可为 off/trace/debug/info/warning/error，默认 info；`+` 表示同时要求多个 tag，逗号分隔多个选择（OR），支持 `*` 通配。常用 tag：`gc`、`gc+phases`、`gc+heap`、`gc+cpu`、`gc+metaspace`、`gc+ref`、`gc+ergo+cset`、`safepoint`、`class+load`、`class+unload`、`os+container`。`-Xlog:help` 列全部 tag。

追问：`-Xlog:gc+ref=debug` 与 `-Xlog:gc,ref=debug` 有什么区别？——前者是 AND：同时带 gc 与 ref tag 的日志；后者是 OR：gc 或 ref 任一匹配。写错会看到完全不同的日志量与内容。

**Q18. `-Xlog` 的输出、轮转与装饰器如何配置？**

标准答案：output 可 `stdout`、`stderr`、`file=<filename>`，文件名支持 `%p`、`%t`、`%hn`；装饰器有 `time`、`utctime`、`uptime`、`timemillis`、`uptimemillis`、`pid`、`tid`、`level`、`tags`，省略默认 `uptime,level,tags`。output-options 支持 `filecount`、`filesize`，`filecount=0` 不轮转且可能覆盖已有文件；默认约 5 个轮转文件、目标 20 MB。`-Xlog:async` 可异步写日志，默认 `drop` 模式在有界队列满时丢弃，`stall` 会阻塞日志线程；缓冲区由 `-XX:AsyncLogBufferSize` 控制。

追问：生产上 GC 日志怎么写比较合适？——独立磁盘/目录、带时间 pid、轮转与磁盘告警，例如 `-Xlog:gc*,gc+phases=debug:file=/var/log/jvm/gc-%p.log:time,uptime,level,tags:filecount=5,filesize=20M`；如怀疑日志 I/O 停顿可评估 `-Xlog:async` 与独立盘。

**Q19. 一行 G1 日志 `GC(0) Pause Young (Normal) (G1 Evacuation Pause) 35M->1M(64M) 1.626ms` 各段含义？**

标准答案：`GC(0)` 是 GC 序号；`Pause Young` 是年轻代 STW 停顿，`(Normal)` 是 G1 年轻代停顿类型之一（另有 Concurrent Start、Prepare Mixed 等），`(G1 Evacuation Pause)` 是动作/触发类型；`35M->1M(64M)` 表示回收前已用 35M、回收后已用 1M、堆容量 64M；`1.626ms` 是停顿时长。前面方括号是装饰器（时间、uptime、级别、tags）。

追问：本机 64 MB 堆运行 10 秒出现 46 次 Young GC、每次回收后约 1 MB，是问题吗？——不是。说明短命对象多但回收后存活集很小，属于正常年轻代回收；判断 GC 是否健康要看停顿是否可接受、回收后 used 趋势、Full GC 是否频繁，而非只看次数。

**Q20. 日志里出现 `G1 Humongous Allocation` 和 `Evacuation Failure: Allocation` 说明什么？**

标准答案：`G1 Humongous Allocation` 表示分配的对象大小达到或超过半个 region，被当作 humongous 对象直接放入老年代的连续 region；它绕过年轻代，回收成本高且易造成碎片。`Evacuation Failure: Allocation` 表示 G1 疏散（Evacuate）时没有可用目标 region 承接复制，常见于存活对象太多或分配过快，G1 会进入保护状态并由 Full GC 补救。

追问：本机 64 MB 堆每次分配 1 MB `byte[]` 为何大量出现 humongous？——因为 region 为 1 MB，1 MB 数组大于等于半个 region（0.5 MB），满足 humongous 阈值；增大 `G1HeapRegionSize` 可让同样数组不再 humongous，但同时需评估 region 变大对停顿/其他阶段的影响。

**Q21. G1 的 Full GC 日志长什么样？为什么说它是需要调查的信号？**

标准答案：G1 Full GC 日志形如 `Pause Full (G1 Compaction Pause)`，前后堆占用如 `61M->61M(64M)`。G1 设计目标是避免 Full GC，出现它通常意味着并发标记太晚、疏散失败、humongous 碎片或显式 `System.gc()` 等；尤其回收后 used 不降，说明对象存活或碎片无法回收，需要排查泄漏、容量或 humongous。

追问：如何从日志区分「Full GC 有效」与「Full GC 无效」？——看前后 used：若明显下降（例如大量 garbage 被整理回收），可能只是触发时机或显式调用；若几乎不变且反复发生，则活对象占满或分配失败，属于容量/泄漏/碎片问题，要查堆直方图/堆转储与 humongous。

**Q22. 如何用 GC 日志判断内存泄漏还是容量不足？**

标准答案：核心看 Full GC 后的 live set 趋势。若 Full GC 后 used 随时间持续上升，稳定负载下不回落，倾向泄漏；若 Full GC 后 used 下降明显，但业务峰值/批处理时超堆，倾向容量或瞬时峰值；两者都要用堆直方图/堆转储确认持有者。官方 Memory Leaks 文档建议监控 Full GC 后的 Java heap/Metaspace 使用量是否在稳态后持续增长。

追问：只看 Full GC 次数够不够？——不够。频繁 Young GC 但回收后 used 低是正常的；偶发 Full GC 且回收有效也未必是泄漏。必须看回收后 live set 变化、停顿时间、对象分布与业务时间线。

**Q23. `-Xlog:gc+cpu=info` 中的 User、Sys、Real 怎么读？**

标准答案：`User` 是 VM 消耗的 CPU 时间（用户态），`Sys` 是系统调用时间，`Real` 是墙钟时间。高 `Sys` 的官方常见原因：VM 向 OS 申请/归还内存（可用 `-Xms=-Xmx` + `AlwaysPreTouch` 把成本移到启动）、Linux THP 后台合并导致随机停顿（考虑禁用 THP）、日志 I/O 停顿（独立盘/内存文件系统或 `-Xlog:async`）。`Real` 远大于 `User + Sys` 常说明 VM 没拿到足够 CPU（机器过载或容器 CPU 配额/限流）。

追问：`Real` 很大但 `User + Sys` 很小，优先查什么？——先查机器负载、其他进程、容器 CPU 限流与调度；不一定是 GC 算法本身问题，CPU 供给不足时 GC 墙钟被拉长。

**Q24. 除了 `gc`，还有哪些日志 tag 对定位有用？**

标准答案：`gc+phases=debug` 看停顿子阶段（Merge/Scan Heap Roots、Object Copy、Reference Processing 等）；`gc+heap=info` 看堆使用与 G1 humongous regions；`gc+metaspace=info` 看元空间/类空间；`gc+ref=debug` 看引用处理；`gc+ergo+cset=debug` 看 G1 收集集预测；`safepoint=info` 看安全点等待；`class+load`/`class+unload` 看类加载卸载；`os+container=trace` 看容器检测；`gc,age` 看对象年龄分布与晋升阈值（Serial/Parallel 小堆分析常用）；`gc+exit` 本机 G1 退出时输出堆与元空间摘要。

追问：日志量太大影响生产怎么办？——按需选择 tag 与 level，使用轮转与独立磁盘、异步日志、短时开启细粒度日志（如 phases/cset debug），并做磁盘配额与脱敏；不要把 trace 级日志长期全开。

## 4 G1 内部机制与调优

**Q25. 简述 G1 的堆布局与回收周期。**

标准答案：G1 把堆划分为等大小 region，每个 region 动态扮演 Eden、Survivor、Old 或 Humongous；大小达到半个 region 及以上的对象是 humongous，直接分配在老年代连续 region。G1 有两个主要阶段：Young-Only 阶段只回收年轻代；当老年代占用达到 IHOP 后进入并发标记，标记完成后进入 Space-Reclamation 阶段，在多次 Mixed GC 中同时回收年轻代与部分老年代 region，直到回收不划算或完成。

追问：G1 的「mostly concurrent」是指哪些工作并发？——并发标记（Remark/Cleanup 等短暂停顿外的大部分标记）、RSet refinement 等与 mutator 并发；对象疏散复制（Evacuate）是 STW 停顿，因此停顿时间与收集集大小/存活对象数相关。G1 不是实时收集器，`MaxGCPauseMillis` 是目标不是硬保证。

**Q26. G1 的 RSet 与 Card Table 是什么？为什么会影响性能？**

标准答案：G1 用 Remembered Set（RSet）记录跨 region 引用，粒度基于 512 字节的 Card（Card Table 标记脏卡）。暂停时通过扫描 RSet 找到需要处理的对象；写屏障和并发 refinement 线程（`G1ConcRefinementThreads`）维护 RSet。RSet 占用 native 内存，维护和扫描消耗 CPU/停顿；跨 region 引用多、region 划分不合理时 Merge/Scan Heap Roots 可能成为瓶颈。

追问：RSet 更新太占停顿/CPU 时有哪些调优方向？——吞吐场景可调 `-XX:G1RSetUpdatingPauseTimePercent`（把更多并发更新挪进停顿，降并发 CPU 增停顿）、限制 `G1ConcRefinementThreads`、`-XX:-G1UseConcRefinement`（通常只在停顿很低且 Pending Cards 少的场景）；延迟场景则看 Merge/Scan Heap Roots 是否超过 60%，调 `G1HeapRegionSize` 或 `GCCardSizeInBytes`。

**Q27. G1 为什么不应固定年轻代大小？默认年轻代范围是多少？**

标准答案：G1 通过自适应调整年轻代大小来达成 `MaxGCPauseMillis`；使用 `-Xmn`、`-XX:NewRatio` 等固定年轻代实际上覆盖并禁用了停顿时间控制。G1 默认年轻代占当前堆使用量的 5% 到 60%（`-XX:G1NewSizePercent=5`、`-XX:G1MaxNewSizePercent=60`），按需在范围内伸缩。

追问：那 G1 下什么情况才动这些百分比？——只有通过日志确认年轻代大小导致问题时：Young-Only 停顿太长可降低 `G1NewSizePercent`，存活对象数量突变造成毛刺可降低 `G1MaxNewSizePercent`；吞吐不足且 `gc+heap=info` 显示 Eden+Survivor 接近上限时可增大 `G1MaxNewSizePercent` 或必要时增大 `G1NewSizePercent`。

**Q28. G1 下出现 `Pause Full (G1 Compaction Pause)` 的常见原因与处理步骤？**

标准答案：常见原因包括 Evacuation Failure（Allocation/Pinned，疏散目标空间不足）、并发标记启动太晚、humongous 过多/碎片、应用或外部工具显式 Full GC。处理：看 gc+heap/gc+phases 日志确认是否伴随 Evacuation Failure、Humongous regions 数量、并发标记是否完成；业务/代码层减少大对象与泄漏、增大堆；调优层可增大 `G1HeapRegionSize`（减少 humongous）、显式增大 `ConcGCThreads`、增大 `G1ReservePercent` 让自适应 IHOP 更早标记，或 `-XX:-G1UseAdaptiveIHOP` + 手动 `InitiatingHeapOccupancyPercent`；若为 `System.gc()` 则评估 `ExplicitGCInvokesConcurrent` 或 `DisableExplicitGC`；外部工具请求只能停止请求。

追问：为什么增大 `G1ReservePercent` 能让标记更早开始？——它增大自适应 IHOP 计算的缓冲，降低触发 Space-Reclamation 的占用目标（或说预留更多空间给疏散），让并发标记有更充裕的时间完成，减少疏散失败概率。

**Q29. G1 的 `MaxGCPauseMillis` 与 `GCPauseIntervalMillis` 分别控制什么？**

标准答案：`-XX:MaxGCPauseMillis` 默认 200，是停顿时间目标（启发式，不保证每次达到）；G1 根据它调整年轻代大小与收集集。`-XX:GCPauseIntervalMillis` 是两次 GC 的最小间隔目标，默认未设严格目标/略高于 MaxGCPauseMillis；极端情况下 G1 会背靠背 GC，若观察到连续 GC 导致应用得不到执行时间，可增大 `GCPauseIntervalMillis` 拉开间隔。

追问：把 `MaxGCPauseMillis` 从 200 调到 20 会发生什么？——G1 会更激进地缩小年轻代/减少每次回收量，GC 频率上升，CPU 与掉吞吐风险增加；如果对象分配速率很高，可能仍然达不到 20 ms。调参要基于日志与负载复测。

**Q30. G1 的 `InitiatingHeapOccupancyPercent`（IHOP）与自适应 IHOP 是什么？**

标准答案：`-XX:InitiatingHeapOccupancyPercent` 默认 45，是老年代占用达到多少时开始并发标记的阈值；`-XX:+G1UseAdaptiveIHOP` 默认开启，前几轮用 45% 作为初始值，之后根据标记与回收情况自适应调整启动时机（避免标记太晚导致疏散失败）。`G1ReservePercent` 影响自适应 IHOP 的缓冲；也可关闭自适应手动设 IHOP。

追问：为什么调大 IHOP 可能适得其反？——IHOP 越高，并发标记启动越晚，若老年代增长快，标记还没完成堆就满，容易触发 Evacuation Failure 和 Full GC；除非确认标记过于频繁、并发标记占用导致吞吐下降，否则不要盲目调高。

**Q31. 如何根据 `gc+phases=debug` 定位 G1 停顿中的耗时阶段？**

标准答案：日志按阶段列出 `Merge Heap Roots`、`Scan Heap Roots`、`Object Copy`、`Reference Processing`、`Termination` 等耗时。Young-Only 停顿主要看 `Evacuate Collection Set` 尤其 `Object Copy`（与年轻代大小、存活对象数相关）；Mixed 停顿看收集集预测与老年代 region 存活率；`Merge/Scan Heap Roots` 合计超过 60% 时看 region 大小/RSet；`Reference Processing` 慢则看引用处理并行度。

追问：Merge/Scan Heap Roots 超过 60% 怎么调？——官方建议可调整 `G1HeapRegionSize` 降低跨区引用数量（注意更大 region 可能让单 region 存活对象更多，拖慢其他阶段），或减小 `GCCardSizeInBytes` 细化 RSet；若大对象分配总伴随尖峰可尝试 `-XX:-ReduceInitialCardMarks`。

**Q32. Young-Only GC 停顿过长如何调优？**

标准答案：年轻代停顿大致与年轻代大小及需要复制的存活对象数成正比。若 `Evacuate Collection Set`/`Object Copy` 太长，降低 `-XX:G1NewSizePercent` 减小最小年轻代，允许更短停顿；若应用存活对象数量突然变化造成停顿尖峰，降低 `-XX:G1MaxNewSizePercent` 限制最大年轻代。前提是日志确认停顿发生在 young evacuation 而不是 Mixed 或引用处理。

追问：降低年轻代大小有什么副作用？——GC 会更频繁、部分对象更早晋升老年代，可能增加老年代压力与 Mixed GC 成本；需要复测吞吐与整体延迟，不能只看单次停顿下降。

**Q33. Mixed GC 停顿过长有哪些调优选项？**

标准答案：官方给出三条：增大 `-XX:G1MixedGCCountTarget` 把老年代回收分散到更多次 Mixed GC；用 `-XX:G1MixedGCLiveThresholdPercent` 避免把存活率过高的老年代 region 放入收集集（它们复制成本高）；增大 `-XX:G1HeapWastePercent` 提前停止本轮老年代回收。后两项会减少当前可回收空间，可能影响后续持续运行空间，需要权衡并复测。

追问：Mixed GC 为什么会「越回收越忙」？——如果老年代存活率高、可回收空间少，G1 每轮能回收的 region 有限，可能需要更多轮或触发 Full GC；调高 waste/live threshold 只是把高成本 region 留给后续，若根本问题是堆不足或泄漏，应扩容或修泄漏。

**Q34. G1 的 `Reference Processing` 慢如何调？**

标准答案：默认 G1 在引用处理子阶段并行：每 `-XX:ReferencesPerThread`（默认 1000）个 Reference 启动一个线程，最多 `ParallelGCThreads` 个；设 `-XX:ReferencesPerThread=0` 表示使用全部可用线程；设 `-XX:-ParallelRefProcEnabled` 完全禁用并行（通常更慢，只作对照）。如果引用对象（软/弱/虚引用、Finalizer、Cleaner）特别多，除了调线程，还要从代码上减少不必要的引用对象与 finalizer 使用。

追问：为什么 `-XX:ReferencesPerThread=0` 可能更好或更坏？——0 相当于用满并行线程，引用处理多时可能更快，但也可能抢占其他阶段或造成线程/CPU 开销；应结合日志中的 Reference Processing 耗时与整体停顿实测。

**Q35. 什么是 G1 的 humongous 对象与 humongous 碎片问题？**

标准答案：对象大小达到或超过半个 region 即为 humongous，分配在连续的老年代 humongous region；如果总空闲内存足够但找不到足够连续 region，G1 可能触发 Full GC 后仍无法分配并退出 VM。只能减少 humongous 分配（拆分大数组/流式处理）、增大 `G1HeapRegionSize` 或增大堆。日志中 `gc+heap=info` 可见 `Humongous regions: X->Y`。

追问：为什么本机 `leak` 实验 1 MB 数组会成为 humongous？——因为 64 MB 堆下 G1 region 为 1 MB，1 MB 大于等于半个 region；同样数组在大堆（例如 region 4 MB）下就不是 humongous。region 大小随堆与 ergonomics 变化，不能假设固定。

**Q36. G1 吞吐调优与延迟调优的方向为什么相反？**

标准答案：延迟调优要缩短单次停顿（更小年轻代、更细收集集、更多停顿次数、把 RSet 更新挪出或调小等）；吞吐调优希望减少总 GC 时间与频率、降低并发开销（放宽 `MaxGCPauseMillis`、增大堆或年轻代、把更多 RSet 更新挪进停顿以降低并发 CPU、限制并发 refinement、使用大页与 AlwaysPreTouch、调整 `GCTimeRatio`）。二者取舍要按目标选择，一次只改一个并复测。

追问：`G1RSetUpdatingPauseTimePercent` 增大是延迟调优还是吞吐调优？——它把更多 RSet 更新从并发放到停顿里，降低并发 CPU（利吞吐），但增加停顿时间（不利延迟）；官方吞吐调优里提到它可用来减少并发工作，延迟调优里则要谨慎。

## 5 其他收集器

**Q37. Parallel 收集器的 GC 线程数如何决定？**

标准答案：`-XX:+UseParallelGC` 启用。硬件线程数 N 大于 8 时默认 GC 线程数约为 N 的 5/8（N 小于 8 用 N；部分平台可能退到 5/16），可用 `-XX:ParallelGCThreads=<N>` 控制。单处理器可能不如 Serial，两处理器略优，多处理器显著更好。线程过多可能带来晋升缓冲区碎片问题，减少线程或增大老年代可缓解。

追问：容器里 `ParallelGCThreads` 会受 cgroup CPU 影响吗？——会，HotSpot 容器支持按容器可用处理器数计算，也可用 `-XX:ActiveProcessorCount` 覆盖；实际值用 `jcmd VM.flags`/GC 日志确认。

**Q38. Parallel 收集器的三个目标与优先级是什么？相关参数如何计算？**

标准答案：优先级依次为最大停顿时间目标（`-XX:MaxGCPauseMillis=<N>`，默认无上限，是 hint 可能达不到且可能降吞吐）、吞吐目标（`-XX:GCTimeRatio=<N>`，GC 时间占比目标 `1/(1+N)`，默认 99 约 1%，例如设 19 约 5%）、footprint 目标（`-Xmx` 等）。只有前一个目标满足后才考虑下一个。自适应调整默认每代增长 20%、缩小 5%，由 `YoungGenerationSizeIncrement`、`TenuredGenerationSizeIncrement`、`AdaptiveSizeDecrementScaleFactor` 控制；显式 `System.gc()` 不计入统计和调整。

追问：默认堆与年轻代大小是多少？——文档描述默认最大堆物理内存 1/4、初始 1/64；年轻代最大占堆 1/3；显式指定 `Xms`/`Xmx` 后不再按机器内存推导。`NewRatio`、`SurvivorRatio` 在 Parallel 下是有意义的参数。

**Q39. Parallel 的 `GC Overhead limit exceeded` 是怎么触发的？**

标准答案：官方 Memory Leaks 文档说明当 GC 大约 98% 的时间都在回收，且连续 5 次（编译期常量）回收不到 2% 堆时抛出 `OutOfMemoryError: GC Overhead limit exceeded`；通常意味着活对象几乎塞满堆（泄漏或容量不足）。可通过 `-XX:-UseGCOverheadLimit` 关闭检查，但只是把 OOM 延后，不解决根因；应增大堆、减少存活对象或修复泄漏。

追问：G1 下也会遇到这个错误吗？——GC overhead limit 是 HotSpot 通用的保护机制（Parallel 文档专门描述其触发行），G1 也可能因活对象占满堆触发；重点仍是看 Full GC 后 live set 与对象分布，而非关掉检查。

**Q40. ZGC 的核心特点与关键参数是什么？**

标准答案：ZGC 所有昂贵工作（标记、重定位等）基本并发，暂停时间目标约不超过 1 ms，且与堆大小基本无关，支持数百 MB 到 16 TB；自 JDK 24 起只提供分代 ZGC，`ZGenerational` 选项已移除（本机 Temurin 25 的 flags 中无该选项）。主要调优项是 `-Xmx`；`-XX:SoftMaxHeapSize` 软上限；默认 uncommit 未使用内存（`-XX:-ZUncommit` 关闭，`-XX:ZUncommitDelay` 默认 300 秒，`Xms=Xmx` 会隐式禁用）。低延迟场景可设 `Xms=Xmx` + `AlwaysPreTouch`，大页 `-XX:+UseLargePages`。

追问：ZGC 是否一定比 G1 好？——不是。ZGC 用额外并发线程、内存屏障/读写屏障与一定吞吐开销换取极低停顿，适合超大堆、极低尾延迟；普通中小堆服务用 G1 默认往往更平衡。需要按 SLO、CPU 预算与实测选择。

**Q41. 本机 ZGC 在 32 MB 堆启动失败、128 MB 成功，能得出什么结论？**

标准答案：只能得出「在该环境（Temurin 25、该机器平台）该堆大小下启动失败、128 MB 可运行」的观察；ZGC 的最小堆受平台、页面大小、版本及配置影响，具体失败原因未核实，不能写成 ZGC 的通用最小堆结论。生产选型应在目标环境实测，并查看启动错误信息与官方文档。

追问：为什么不能把本机默认值、本机最小堆等写成通用结论？——JVM ergonomics 与平台强相关（CPU 核数、内存、页大小、发行版、容器限制都不同）；文档给的是机制与默认规则，具体数值需 `PrintFlagsFinal`、GC 日志与实测验证。

**Q42. Serial 和 Shenandoah 分别在什么场景考虑？**

标准答案：Serial 单线程 STW，内存开销小、结构简单，适合约百 MB 级小堆、单核、开发测试或资源受限环境；堆大或停顿敏感时不合适。Shenandoah 是 OpenJDK 生态的低停顿并发收集器，通过并发标记与并发疏散缩短停顿；它不在 Oracle Java SE 25 Available Collectors 列表中，是否可用取决于发行版（本机 Temurin 25 支持 `-XX:+UseShenandoahGC`），生产使用前确认发行版支持、文档、监控与 GC 日志兼容性。

追问：为什么选收集器前要先确认真实工作集与是否存在泄漏？——因为收集器只改变回收方式与停顿分布，不能回收强引用泄漏对象；泄漏或工作集超限时换收集器只会改变症状形态（例如从频繁 Young GC 变成长时间高占用），根因仍在容量或引用持有。

**Q43. 收集器切换时最容易犯什么错误？**

标准答案：带着旧收集器的调优参数迁移（例如从 Parallel 带到 G1 的 `-Xmn`、`NewRatio`、`SurvivorRatio`），可能覆盖新收集器的自适应机制或降低性能。官方建议迁移到 G1 时先移除所有影响 GC 的选项，只保留 `-Xmx`（可选 `-Xms`）与 `MaxGCPauseMillis`，再根据日志逐步调；同时要重新评估停顿、吞吐与内存。

追问：切换后怎么确认新收集器真正生效？——看 GC 日志初始化行（`Using G1`/`Using ZGC` 等）、`-XX:+PrintCommandLineFlags`、`jcmd VM.flags`，并确认没有冲突参数导致回退或报错。

**Q44. 如何比较两个收集器在同一服务上的优劣？**

标准答案：固定机器/容器配额、JDK 版本、负载模型、预热时间、数据规模与日志/监控采集；分别记录延迟分位（尤其 p99/p999）、GC 停顿分布与 Full GC 次数、吞吐/QPS、CPU 使用率与限流、RSS/堆外内存；避免只看平均停顿或单次启动时间；还要评估稳定性、运维复杂度与回滚成本。小堆短时实验（如本机 32 MB 跑 10 秒）不足以评估生产收集器优劣。

追问：为什么 GC 日志采集本身可能干扰对比？——细粒度日志或同步写文件可能带来 I/O 开销，JFR Heap Statistics 等会触发额外 GC；对比时应统一采集配置，必要时评估 `-Xlog:async` 或把日志写到独立盘，避免测量工具改变被测行为。

## 6 OOM 与内存泄漏定位

**Q45. 常见的 `OutOfMemoryError` 消息有哪些？分别指向什么问题？**

标准答案：`Java heap space` 指对象无法分配到 Java 堆；`GC Overhead limit exceeded` 指 GC 时间约 98% 且连续 5 次回收不到 2% 堆；`Requested array size exceeds VM limit` 指数组长度超过 VM 实现限制；`Metaspace` 指类元数据分配失败；`Compressed class space` 指压缩类空间不足；`request size bytes for reason. Out of swap space?` 是本地内存分配失败（看似 OOM 实为 native 问题）；`reason stack_trace (Native method)` 是 JNI/native 方法分配失败；`unable to create native thread` 是线程创建失败。

追问：为什么先看 detail message 这么重要？——不同消息对应不同内存区域/失败机制：堆内 OOM 查堆与对象持有，Metaspace 查类加载/ClassLoader，direct buffer 查 `allocateDirect` 持有者，线程创建失败查线程数与系统限制；搞错方向会浪费大量时间抓错转储。

**Q46. `Java heap space` OOM 的排查顺序是什么？**

标准答案：先看影响与是否已有 `-XX:+HeapDumpOnOutOfMemoryError`/GC 日志；从 GC 日志判断是容量不足、瞬时峰值还是泄漏（Full GC 后 used 是否下降）；用 `jcmd GC.class_histogram` 看对象大头，生成 heap dump 用 MAT 分析 Dominator Tree、Leak Suspects、GC Roots 引用链与重复对象；结合业务变更、缓存策略、大查询/导出、资源关闭等定位根因；短期可扩容/重启/限流，长期修代码或容量模型。

追问：Full GC 后 used 下降很多但仍 OOM，是泄漏吗？——不一定，可能是峰值分配超过堆容量（例如大查询一次性加载大量数据、批处理峰值），也可能是异常路径再分配导致二次 OOM；需要看峰值时段分配来源与对象类型，必要时分批/流式处理或扩容。

**Q47. `Metaspace` 或 `Compressed class space` OOM 怎么查？**

标准答案：查 `-XX:MaxMetaspaceSize` 是否过小；`jcmd VM.metaspace` 看 Metaspace 与 class space 使用；`jcmd VM.classloader_stats`/`jmap -clstats` 看 ClassLoader 数量与每个加载器的类数、ChunkSz/BlockSz；`GC.class_histogram`/heap dump 看 `ClassLoader`、`Class`、动态代理类数量；`-Xlog:class+load`/`class+unload` 看是否只加载不卸载。常见根因是热部署/动态代理/CGLIB/脚本引擎反复生成类，旧 ClassLoader 被静态引用持有导致泄漏。压缩类空间默认 `CompressedClassSpaceSize=1G`，可评估增大或关闭 `UseCompressedClassPointers`（代价另算）。

追问：为什么 Metaspace 满不一定是 Metaspace 泄漏？——大量正常类加载、反射/动态代理、增大依赖都可能需要更多元空间；要区分正常增长与 ClassLoader 泄漏（后者 ClassLoader 实例/类数量持续增长且不卸载）。

**Q48. 直接内存 OOM 如何定位？**

标准答案：异常消息通常是 `Cannot reserve ... bytes of direct buffer memory (allocated: ..., limit: ...)`，由 `-XX:MaxDirectMemorySize` 限制。排查：升级/调整上限前先找持有者（Netty/NIO/缓存 buffer 是否未 release/close）；`GC.class_histogram` 与 heap dump 看 `DirectByteBuffer`、`Cleaner` 实例与引用链（DirectByteBuffer 对象在堆上，底层内存是 native）；监控 RSS 与 NMT 分类；注意 `HeapDumpOnOutOfMemoryError` 只覆盖 Java 堆 OOM，direct OOM 需单独观测。ByteBuffer Javadoc 建议 direct buffer 用于大型长寿命 I/O buffer，确实有收益才用。

追问：为什么 `MaxDirectMemorySize` 不是唯一因素？——direct memory 还可能受进程/容器总 RSS 限制、JVM 自动选择默认值、以及 JNI/native 分配影响；即使未超过 Java 层 direct 限制，整体 native 内存超限也会被系统或容器杀。

**Q49. 如何判断是否存在内存泄漏？**

标准答案：官方建议在稳定负载和稳态后监控 Full GC 后的 live set（Java heap 或 Metaspace 使用量）是否持续增长；结合 GC 日志看 Full 后 used 趋势，配合堆直方图、堆转储（MAT/JMC）、JFR Heap Statistics/Old Object Sample（注意开启代价）、类加载器统计与 NMT（堆外）。一次快照不能定性，要看时间序列与持有链。

追问：为什么 JFR 的 Heap Statistics 不能随便开？——它默认关闭，开启会在记录开始和结束时触发 old GC，带来额外停顿；延迟敏感环境不要用，可在测试或灰度短时使用。`Old Object Sample` 可提供分配时间、栈与 GC Root 路径，但 `path-to-gc-roots=true` 开销类似 Full GC。

**Q50. 堆转储怎么生成？MAT 如何帮助定位持有链？**

标准答案：运行时用 `jcmd <pid> GC.heap_dump filename=/path/heap.hprof`（支持 `%p`）或 `jmap -dump:format=b,file=... <pid>`；OOM 前用 `-XX:+HeapDumpOnOutOfMemoryError` 与 `-XX:HeapDumpPath`；core 可用 `jhsdb jmap --histo --exe ... --core ...`（histo 官方示例）。Eclipse MAT 可计算 retained size、查看 Dominator Tree、Leak Suspects、沿 GC Roots 找引用路径；分析时先找 retained 最大的对象/集合，再查谁持有它。

追问：生产环境抓堆转储有什么风险和注意事项？——抓 dump 会暂停应用（`jcmd GC.heap_dump` 默认先请求 Full GC，可用 `-all` 调整语义），大堆 dump 写入耗时且文件很大；要预留磁盘、避开高峰、注意脱敏与文件传输安全，必要时用 `-gz`/并行选项评估。

**Q51. ThreadLocal 为什么容易导致泄漏？**

标准答案：线程池中的线程长期存活；`ThreadLocalMap` 的 key 是 ThreadLocal 的弱引用，但 value 是强引用。若 ThreadLocal 实例不再被引用而 key 被 GC 回收，value 仍可能被线程的 ThreadLocalMap 持有直到清理；如果线程不结束且不清理，value（常是请求上下文、大对象）会长期占用内存。修复是使用后在 `try/finally` 中 `remove()`，并避免把大对象放进 ThreadLocal。

追问：为什么用弱引用 key 还会泄漏？——弱引用只解决 key 自身可回收，value 仍强可达；而且 `ThreadLocalMap` 的过期清理不是在所有操作路径上必然立即执行；线程长期存活时，未 `remove` 的 value 就可能造成泄漏或上下文串用。

**Q52. ClassLoader 泄漏如何识别和修复？**

标准答案：表现是 Metaspace/Compressed class space 增长、`ClassLoader` 实例与类数量持续增长且 `class+unload` 不出现。识别：`jcmd VM.classloader_stats`/`VM.metaspace`、`jmap -clstats`、heap dump 中看 ClassLoader 与 Class 实例的 GC Roots 路径，常见是静态缓存/线程/框架注册表持有旧 ClassLoader 或其中类实例。修复：释放静态引用、注销监听器与线程、停止热部署旧实例、避免缓存 Class/反射对象跨 ClassLoader；修复后复测类卸载与元空间曲线。

追问：动态代理或脚本引擎为什么常见类加载器泄漏？——它们常动态生成新类并配新 ClassLoader，如果生成的类/实例被全局缓存、线程上下文类加载器或监听器持有，旧 ClassLoader 无法回收；大量不重复的类生成会迅速耗尽 Metaspace/Compressed class space。

**Q53. 堆外内存泄漏怎么查？NMT 能覆盖哪些？**

标准答案：NMT 跟踪 JVM 内部 native 内存（Java Heap、Class、Thread、Code、GC、Compiler、Internal、Symbol、Module、NMT 等），用 `-XX:NativeMemoryTracking=summary` 或 `detail`，先 `jcmd VM.native_memory baseline`，再 `summary.diff`/`detail.diff`。它不跟踪 JVM 外部 non-JVM 代码（JNI/本地库 malloc），那部分需 `pmap` 对比内存段、Valgrind/Purify/UMDH、native 库日志或 core/gdb。注意 NMT 开启会导致约 5% 到 10% 的 JVM 性能下降，且 NMT 自身内存也被跟踪，适合短期定位。

追问：为什么 NMT 显示 Java Heap 之外增长缓慢但仍被 OOM Kill？——可能是未被 NMT 跟踪的 native 库、容器页缓存或其他进程；也可能是增长量大时 NMT diff 时间窗口/基线选择不对，需要用容器监控、`pmap`、RSS 曲线与系统日志交叉验证。

**Q54. finalizer 队列堆积为什么可能导致 OOM？**

标准答案：官方 Memory Leaks 文档把 finalizer 队列处理不及时列为 `Java heap space` OOM 的可能原因之一：依赖 `finalize()` 的对象在可回收前需要经过 finalizer 队列，如果 finalizer 执行慢或阻塞，对象及关联内存无法及时回收，堆积后可能耗尽堆；同时 finalizer 线程阻塞还可能导致对象持续累积。应使用 try-with-resources、显式 close 或 Cleaner 代替 finalize，并监控 finalizer 队列。

追问：Cleaner 与 finalizer 相比有什么改进？——Cleaner（`java.lang.ref.Cleaner`）是基于 PhantomReference 的显式清理机制，可注册清理动作，不依赖 `Object.finalize()` 的重写与特殊队列语义；但仍需正确管理强引用，否则清理时机与资源释放依然不可靠。

**Q55. 如何用 GC 日志区分「容量不足」与「内存泄漏」？**

标准答案：两者都可能频繁 Full GC 并在 Full 后 high used，但容量不足通常在 Full 后 used 明显下降（活对象本来没那么多，只是峰值/堆小），或只在峰值时间发生；泄漏表现为稳定负载下 Full 后 used 仍持续上升/高位不降，live set 单调增长。日志提供趋势与 GC 类型，最终定性还需堆直方图/堆转储找持有者与业务变更时间线。

追问：容器 OOM Kill 时 GC 日志可能什么都没有，为什么？——容器 OOM Kill 是 cgroup 内存超限触发内核杀死进程（SIGKILL，退出码 137），可能发生在堆外内存、native 或整个进程 RSS 超限时，与 Java 堆 GC 无直接关系，因此 JVM 来不及写 OOM 日志或堆转储；应查容器事件、dmesg/cgroup 计数、NMT、RSS 与进程内存构成。

**Q56. OOM 后如何保留现场并做正确的事后分析？**

标准答案：生产常备 `-XX:+HeapDumpOnOutOfMemoryError` + `HeapDumpPath`（Java 堆 OOM 自动 dump）、`-Xlog:gc*` 轮转日志、JFR 记录、JVM flags 与版本记录；如有 core 文件收集 core、`hs_err_pid*.log`（`-XX:ErrorFile` 指定路径）；记录应用日志、变更与监控时间线。事后分析先确认 OOM 类型与内存区域，再用 MAT/直方图/线程转储/JFR 定位根因；`-XX:+ExitOnOutOfMemoryError` 适合让编排尽快重启实例（牺牲现场但保可用性），`-XX:+CrashOnOutOfMemoryError` 可生成 crash 文件便于分析，二者要与保留 dump 的策略配合。

追问：为什么 `ExitOnOutOfMemoryError` 与 `HeapDumpOnOutOfMemoryError` 可以一起用？——前者决定 OOM 后进程退出策略，后者决定 Java 堆 OOM 时先写堆转储；组合可以在保留证据后快速退出让编排重启，避免进程半死不活。但需确认 dump 目录、磁盘空间与启动时间，以及非堆 OOM 不会触发 dump。

## 7 CPU 飙高、死锁与线程转储

**Q57. CPU 飙高的排查步骤是什么？**

标准答案：先区分进程/整机：`top`/`ps` 看 java 进程 CPU 与整机 CPU；整机高但 JVM 不高时查其他进程、容器宿主/CPU 限流。确认是 JVM 后做线程级定位：`top -H -p <pid>` 或 `ps -L -p <pid> -o tid,pcpu,comm --sort=-pcpu` 找高 CPU TID，`printf '%x\n' <tid>` 转十六进制，在 `jcmd <pid> Thread.print`/`jstack` 中按 `nid=0x...` 找线程栈。结合 JFR `hot-methods`/`CPULoad` 聚合热点方法；区分 GC 线程、业务线程、JIT/VM 线程。最后按栈顶根因修复（死循环、正则、序列化、GC 频繁、锁竞争等）并复测。

追问：只抓一次线程栈够吗？——不够。高 CPU 线程可能在某方法内循环/调不同方法，需多次采样或 JFR 固定时长 profiling 做热点聚合；本机 `TuneDemo cpu` 用 JFR 3 秒 `profile` 后 `jfr view hot-methods` 直接显示自旋方法占 100% 采样，比手工对应更快。

**Q58. JFR 如何帮助定位 CPU 与 I/O 瓶颈？有哪些低开销注意事项？**

标准答案：JFR 记录 `jdk.CPULoad`（JVM 与整机）、`jdk.ThreadCPULoad`（按线程采样）、方法执行采样（Hot Methods/Call Tree）、以及 thread-stalling 事件：`jdk.SocketRead`、`jdk.SocketWrite`、`jdk.FileRead`、`jdk.FileWrite`、`jdk.JavaMonitorEnter`、`jdk.JavaMonitorWait`、`jdk.ThreadPark`、`jdk.ThreadSleep`、异常抛出等；默认多数只记录超过 20 ms 的事件。固定时长 profiling 对多数应用开销小于 2%，连续默认记录通常影响很小；但 `Heap Statistics` 默认关闭，打开会在起止触发 old GC，`path-to-gc-roots=true` 开销可能等同 Full GC，`profile.jfc` 比 `default.jfc` 开销高。延迟敏感生产不要随意开 Heap Statistics。

追问：`jdk.ThreadCPULoad` 为什么可能不准？——它基于采样，只能记录运行中线程，样本少时统计不稳定；对短时/低占用线程容易漏采，应结合方法事件、Call Tree 与更长时间采样判断。

**Q59. 如何用线程转储定位死锁？JVM 会检测哪些死锁？**

标准答案：`jcmd <pid> Thread.print` 或 `jstack -l <pid>` 输出中查找 `Found one Java-level deadlock`，后面列出互相等待的线程、monitor 地址、持有者与栈信息；也可从大量 `BLOCKED`/`- waiting to lock`/`- locked` 人工分析锁循环。JVM 自动检测 Java 层 `synchronized`/`ReentrantLock` 等导致的死锁；JNI、数据库锁、分布式锁、外部资源死锁不在其覆盖范围，需要业务与外部系统证据。

追问：修复死锁的常见方法？——统一锁获取顺序、避免嵌套锁、使用 `tryLock(timeout)` 并设计失败回退、缩小锁粒度与持锁时间、避免在持锁时调用外部服务；线上紧急可先保留线程转储再重启/隔离，事后加回归测试。

**Q60. 线程转储中 `RUNNABLE`、`BLOCKED`、`WAITING`、`TIMED_WAITING` 分别意味着什么？**

标准答案：`RUNNABLE` 表示正在执行或等待 CPU/处于本地调用（如 socket read 也可能显示 RUNNABLE 取决于实现）；`BLOCKED` 表示等待进入 synchronized 监视器锁；`WAITING` 表示无限期等待（`Object.wait`、`Thread.join`、`LockSupport.park` 等）；`TIMED_WAITING` 表示带超时等待（`Thread.sleep`、`wait(timeout)`、`parkNanos` 等）；另有 `NEW`、`TERMINATED`。要结合栈顶方法与线程名判断是正常池等待还是阻塞问题。

追问：线程栈全在 `TIMED_WAITING (sleeping)` 正常吗？——可能正常（空闲线程池、定时任务、轮询），也可能异常（大量请求线程在 sleep 或等待下游超时）；要看线程数量、业务并发配置、请求是否被卡住及多次采样栈是否变化。

**Q61. 线程挂起（hung）如何排查？**

标准答案：先确认是全部请求慢还是部分；准备阶段保留多次 `jcmd <pid> Thread.print`（间隔几秒，比较栈是否固定）、JFR 记录（看 MonitorWait/SocketRead/FileRead 等停顿事件）、必要时 core；一次 dump 可能只是瞬间。常见原因：Java 死锁、线程池耗尽/队列堆积、下游阻塞、JNI 阻塞、安全点操作（GC/类重定义/堆 dump）、容器 CPU 耗尽、外部资源不可用。对 JFR 的 `jdk.JavaMonitorWait` 可找到争用锁与等待线程栈。

追问：为什么需要多次线程转储而不是一次？——一次只是快照，无法区分「正在慢执行」与「卡在同一位置」。多次采样若同一线程栈持续不变，更可能是持续阻塞（锁/IO/等待）；若栈在变化则可能是正常慢或 CPU 不足。

**Q62. 日志里的 I/O 停顿如何用 JFR 定位？**

标准答案：JFR 的 thread-stalling 事件中 `jdk.SocketRead`/`jdk.SocketWrite` 记录网络读写耗时，`jdk.FileRead`/`jdk.FileWrite` 记录文件读写；通过 `jfr print --events` 或 JMC 查看事件持续时间与调用栈，可找到是哪个下游连接、文件路径或日志写入导致阻塞；结合 `jdk.JavaMonitorWait`（锁争用，日志框架中的锁常是意外瓶颈）与 GC 停顿对比，判断延迟是否来自 I/O/锁而非 GC。

追问：JFR 默认只记录超过 20 ms 的事件，短于 20 ms 的 I/O 堆积怎么办？——可调事件阈值（具体通过 JFR 配置/设置），或结合应用指标、火焰图与多次采样；注意降低阈值会增加事件量，影响开销与磁盘/缓冲；先确认业务 SLO 与量级再调整。

## 8 工具链、JFR、Arthas 与综合排查

**Q63. `jps`、`jstat`、`jstack`、`jmap`、`jinfo` 的定位是什么？为什么优先 `jcmd`？**

标准答案：`jps` 列 Java 进程；`jstat` 看 GC/类/编译统计；`jstack` 输出线程栈与锁；`jmap` 看直方图、堆转储、类加载器统计；`jinfo` 查/改 flag 与系统属性。它们都标记为 experimental/unsupported（jps/jstat/jstack/jmap/jinfo 手册均如此），输出可能变化；`jcmd` 是官方推荐的统一入口，提供 `GC.heap_info`、`GC.class_histogram`、`GC.heap_dump`、`Thread.print`、`VM.flags`、`VM.metaspace`、`VM.native_memory`、`JFR.*` 等，且需同机同用户 attach。现代排查优先 `jcmd` + JFR，老工具用于熟悉场景或兼容。

追问：为什么不能把 `jstat` 输出直接作为脚本接口？——官方手册明确 experimental/unsupported，列名和格式可能随版本变化；自动化应使用 JMX、JFR、Micrometer 等稳定 API，`jstat` 用于人工诊断更合适。

**Q64. `jstat -gcutil`、`-gc`、`-gccause`、`-gcmetacapacity` 各看什么？**

标准答案：`-gcutil` 按百分比显示 S0、S1、E、O、M、CCS 使用率与 YGC/YGCT、FGC/FGCT、CGC/CGCT、GCT；`-gc` 显示各区域容量、使用量、GC 次数与耗时；`-gccause` 额外显示上次/当前 GC 原因（LGCC/GCC）；`-gcmetacapacity` 看 Metaspace/MinMetaspace/MaxMetaspace 与当前使用；还有 `-gcnew`、`-gcold`、`-gcclass`、`-compiler` 等。用间隔与次数（如 `jstat -gcutil -t <pid> 1000 10`）观察趋势，而不是单次快照。

追问：`jstat -gcutil` 中 `M=94.76`、`CCS=80.21` 是否危险？——`M` 是 Metaspace 使用百分比，`CCS` 是压缩类空间使用百分比，默认 Metaspace 无上限，单看百分比接近 100% 不一定危险；要结合是否配置 `MaxMetaspaceSize`、类数量/卸载、增长趋势判断。本机 64 MB 堆运行时同样看到高 M/CCS，进程正常。

**Q65. `jcmd GC.class_histogram` 和 `GC.heap_dump` 有什么区别与代价？**

标准答案：`GC.class_histogram` 输出按类聚合的实例数与字节数（行数通常较少），适合快速看大头；`GC.heap_dump` 生成完整 HPROF 堆转储用于 MAT 等分析对象图/持有链，文件大且耗时。`jcmd` 的 `GC.class_histogram` 与 `GC.heap_dump` 默认会请求一次 Full GC 以获得存活对象视角（`help` 可看 `-all` 等选项语义）；对有停顿敏感的服务要评估影响与时间窗口。

追问：只看直方图能定位泄漏吗？——通常不够：直方图告诉你哪类对象多，但不能告诉你谁持有它们；需要堆转储 + MAT 的 Dominator Tree/GC Roots 路径，或结合代码与业务变更判断持有者。

**Q66. JFR 如何启动、查看？固定时长记录与连续记录有什么区别？**

标准答案：启动：启动参数 `-XX:StartFlightRecording:delay=...,duration=...,name=...,filename=...,settings=default|profile`，等价 `jcmd JFR.start`；运行时 `jcmd <pid> JFR.start name=... duration=... filename=... settings=profile`，配合 `JFR.check`/`JFR.dump`/`JFR.stop`。查看：`jfr summary`、`jfr view gc-pauses file`、`jfr view hot-methods file`、`jfr print --events ...`，或用 JMC。固定时长记录有明确开始/结束与低开销（多数 <2%）；连续记录用全局环形缓冲保存最近一段时间，空间满丢最旧数据，默认模板不采集 heap statistics/allocation profiling，开销低但数据窗口受限。

追问：为什么连续记录会丢数据？——默认 JFR 连续记录使用全局缓冲区，缓冲区满后丢弃最旧数据以保持低开销；要保留关键窗口可调大 `maxage`/`maxsize` 或手动在问题发生时 `JFR.dump`。

**Q67. JFR 的 `jdk.GCPhasePause`、`gc-pauses`、`hot-methods` 等视图怎么用？**

标准答案：`jfr view gc-pauses file` 汇总总停顿、次数、最小/中位/平均/P90/P95/P99 等（具体列随版本）；`jfr view hot-methods file` 汇总热点方法采样；`jfr view types file` 列出录制包含的事件类型；`jfr print --events jdk.GCPhasePause --stack-depth 20 file` 打印具体事件含栈。先 `jfr view --help` 查看当前版本可用视图（不同 JDK 版本视图名称与集合会变化）。

追问：本机 `jfr view gc-pauses` 某次 P90/P95 输出看起来异常，应该怎么处理？——不要直接引用可疑分位数，先用 `jfr print` 查看原始事件或重新录制确认；工具视图在小样本/特定版本下可能有显示或计算差异，正式结论应以可核验原始数据为准。

**Q68. NMT 的用法、开销与边界是什么？**

标准答案：启动加 `-XX:NativeMemoryTracking=summary`（或 `detail`）；`jcmd <pid> VM.native_memory summary` 或 `detail` 看分类（Java Heap、Class、Thread、Code、GC、GCCardSet、Compiler、Internal、Other、Symbol、NMT、Arena Chunk、Logging、Arguments、Module）；先 `baseline`，之后 `summary.diff`/`detail.diff` 看增量。开销：官方文档称启用 NMT 会导致约 5% 到 10% 的 JVM 性能下降，每个 malloc 增加 2 个机器字头，NMT 自身内存也被跟踪，适合短期定位。边界：不跟踪 JVM 外部 non-JVM 代码（如 JNI 库）的内存；arena 按整体跟踪；reserved 只是地址空间，committed 才是实际占用。

追问：为什么 reserved 很大不必恐慌？——例如堆预留 1 GB 但初始只提交 100 MB，地址空间预留不等于实际物理内存；真正导致换页/OOM 的是 committed/RSS 增长。排查要结合 committed 与容器 RSS，而不是只看 reserved。

**Q69. `jhsdb` 与 core 文件在事后诊断中有什么用？**

标准答案：进程崩溃或已退出时，可用 core 文件与匹配的 JDK 可执行文件做死后分析；官方 Memory Leaks 文档给出 `jhsdb jmap --histo --exe <java> --core <core_file>` 从 core 获取堆直方图；`jhsdb jinfo`/`jmap`/`jstack` 可读取其他信息。需要启用 core（Linux `ulimit -c unlimited`）、注意磁盘空间、core 包含内存敏感数据需脱敏；`hs_err_pid*.log` 记录致命错误现场（线程、内存映射、动态库、VM 信息），`-XX:ErrorFile` 可指定位置。

追问：core 文件和 heap dump 有什么区别？——core 是操作系统进程完整内存映像（含 native 内存、线程、映射与 Java 堆），体积大、需要匹配工具；HPROF heap dump 是 JVM 导出的 Java 堆对象图，适合 MAT 分析 Java 对象而通常不含 native 细节。

**Q70. Arthas 常用命令与适用场景是什么？**

标准答案：Arthas 是阿里开源 Java 诊断工具，官方 README 称无需修改代码/重启即可在线排查，4.x 支持 JDK 8+（含 JDK 17/21/25）。常用：`dashboard` 系统/JVM 概览；`thread -n 3` 按 CPU 排线程并显示栈；`jvm` 看 JVM 信息；`trace`/`watch`/`stack`/`monitor`/`tt` 做方法耗时、入参返回值、调用栈与调用统计；`jad` 反编译；`classloader` 看类加载器；`sc` 搜索类；`profiler start/stop` 生成火焰图；`vmtool --action getInstances --className ...` 查堆内实例；`heapdump` 等命令按官方文档提供堆转储能力。通过 `java -jar arthas-boot.jar` attach 到目标进程。

追问：生产使用 Arthas 有什么风险？——需要 attach 权限；部分命令（trace/watch 等）通过字节码增强实现，会带来性能影响并可能受类结构/版本限制；增强应控制范围和时长、先在预发验证；另外诊断输出可能包含敏感数据，需脱敏和审计。

**Q71. 如何把 GC、JFR、线程转储、NMT 组合成一次完整排查？**

标准答案：以「延迟升高 + 容器偶发退出 137」为例：先对齐 GC 日志、应用延迟与容器事件时间线；GC 日志若有 Full GC/长停顿，用 `jstat -gcutil`、`GC.heap_info` 看实时趋势，Full 后 used 仍高则 `GC.class_histogram` + `GC.heap_dump` + MAT 找持有者；若 GC 正常，用 JFR 看 thread-stalling 事件（Socket/File/MonitorWait）与 CPU 热点；同时用 NMT + RSS 对比堆外（Metaspace、Direct、线程、Code、GC 结构）；无论哪条线，最后用业务变更、线程数、对象分布与修复后复测闭环。

追问：为什么有时先做容量预算再抓 dump？——如果容器 limit 明显小于堆 + 堆外需求，或堆本身配置远超容器，先修正预算可能立即止血且避免 dump 暂停导致二次故障；但怀疑泄漏时仍需保留 dump/日志作为证据。

**Q72. 说说 JVM 调优与故障定位中最容易踩的坑（至少列五个）。**

标准答案：① 不看基线与负载就调参，或同时改多个变量；② 把 GC 日志中正常 Young GC 频繁当作泄漏，或只看 GC 次数不看 Full 后 live set 趋势；③ G1 下用 `-Xmn`/`NewRatio` 固定年轻代导致停顿控制失效；④ 误读 `NewRatio`/`SurvivorRatio` 语义；⑤ 把 heap 当进程全部内存，忽视 Metaspace、Direct、线程栈、Code Cache 与 native 库导致容器 OOM Kill；⑥ 开了 `HeapDumpOnOutOfMemoryError` 以为所有 OOM 都能抓 dump（不覆盖非堆 OOM）；⑦ 把 `MaxDirectMemorySize=0` 误认为禁止 direct buffer；⑧ 在生产随意开 JFR Heap Statistics / 长时间高频日志 / NMT 的较高开销而不评估；⑨ 依赖 experimental 的 `jstat`/`jmap` 输出做自动化解析；⑩ 在 `jcmd`/attach 时拿错 PID（如把 shell 子进程 PID 当 Java PID）导致 attach 失败；⑪ 把本机观察（如 ZGC 小堆启动失败、某 JDK 默认收集器）当通用结论；⑫ 一次 dump 就下死锁/挂起结论。正确做法是明确版本与环境口径、保留证据、分类型排查、改一个变量并复测。

追问：如果线上已经发生 OOM，但你只能立刻重启恢复，怎么保留现场？——优先在重启前尽量抓取轻量证据：保存 GC 日志与线程转储/多次 dump、尝试 `jcmd GC.heap_dump`（视时间与磁盘）、JFR dump；若无法保留，则记录重启时间、版本、参数、监控与容器事件，后续在预发复现；把 `HeapDumpOnOutOfMemoryError`、JFR、日志轮转做成常备配置，减少下次依赖临场操作。

## 实战复盘

（暂无。）
