---
uid: 2026-12-22-0005
title: JVM 调优与故障定位：收集器选择、GC 日志与线上排查
type: technique
domain: 后端
stack: java
topic: JVM/调优
status: seed
created: 2026-12-22
updated: 2026-12-22
source:
  - 用户指派：学习专题「JVM 调优与故障定位（推荐）」，覆盖自检清单阶段二 P0「JVM 调优：GC 算法与收集器选择、OOM 与 CPU 飙高定位」「JVM 工具：jps / jstat / jstack / jmap、MAT、Arthas」，按 AGENTS.md §2.3 通道一、§5.3 书籍章节标准产出，复用 `后端/Java/JVM/` 目录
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
  - "[[Java 虚拟机工作原理：内存区域、对象生命周期与类加载]]"
  - "[[Java 并发核心机制]]"
  - "[[JVM 调优与故障定位：收集器选择、GC 日志与线上排查（面试题）]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/java
  - type/technique
  - status/seed
---

# JVM 调优与故障定位：收集器选择、GC 日志与线上排查

线上 Java 服务出问题的方式大致只有几类：延迟变高、吞吐下降、进程被容器杀掉、抛出 `OutOfMemoryError`、CPU 持续打满、线程卡住不返回。这些症状背后可能是同一个 JVM 的不同子系统：堆与收集器、元空间与类加载器、直接内存与 native 内存、线程栈与锁、编译线程与日志 I/O。调优与故障定位的核心不是背参数，而是**建立证据链**：先看现象和指标，再形成假设，用 GC 日志、线程转储、堆直方图、堆转储、JFR 记录去证实或否证，最后只改一个变量并复测。

本篇是 [[Java 虚拟机工作原理：内存区域、对象生命周期与类加载]] 的姊妹篇：前一篇讲内存区域、对象生命周期、类加载与执行引擎的静态模型，本篇讲这些机制在运行时的可观测面与调优边界；并发锁、线程池与 `ThreadLocal` 的机制见 [[Java 并发核心机制]]。规范与参数口径以 **Oracle Java SE 25 官方文档**（`java` 命令手册、HotSpot GC Tuning 与 Troubleshooting Guide）为准，本机演示环境为 **OpenJDK Temurin 25.0.4.1+1-LTS**（22 vCPU，约 31 GB 内存）。本文中的本机数字只代表该环境的一次观察，不作为通用基准。

## 1 调优的边界与度量

### 1.1 先问「调什么」，再问「怎么调」

JVM 调优的输入永远是目标与约束，而不是「把参数调优」。常见目标有三类，彼此并不总是一致：

- **延迟**：关心单次 GC 停顿的 p99、长尾、Full GC 是否有发生、线程是否长时间阻塞。目标通常是 `MaxGCPauseMillis` 或更低停顿收集器。
- **吞吐**：关心应用线程占 CPU 的比例，GC 吞吐通常用 `GCTimeRatio` 表达（目标 GC 时间占比为 `1 / (1 + GCTimeRatio)`）。批量计算、离线任务更偏向吞吐。
- **内存占用（footprint）**：关心堆、元空间、直接内存、线程栈、JVM 自身结构的 committed 总量是否落在容器或机器预算内。容器化部署里，footprint 往往比延迟更先出问题。

官方 GC 调优文档说明，HotSpot 的 GC 通过分代、并行、并发与压缩整理在停顿、吞吐和内存之间做权衡；影响 GC 性能最重要的两个因素是**总可用内存**与**年轻代占比**。因此，大多数「GC 问题」的第一手药方是容量与工作集，而不是换一个冷门参数。

```mermaid
flowchart LR
    S["症状：延迟 / 吞吐 / OOM / CPU 高"] --> M["量化指标：SLO、GC 日志、JFR、监控"]
    M --> H["形成单一假设：容量 / 泄漏 / 收集器 / 锁 / I/O"]
    H --> E["采集证据：日志、dump、直方图、线程栈"]
    E --> C{"证据是否支持假设"}
    C -- "否" --> H
    C -- "是" --> R["一次只改一个变量：堆、收集器或业务代码"]
    R --> V["同负载复测并对比基线"]
    V --> K{"达到目标？"}
    K -- "否" --> H
    K -- "是" --> D["记录变更与回滚方案"]

    classDef metric fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef action fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef risk fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef tool fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class M,E metric
    class R,V,D action
    class S,H risk
    class C,K tool
```

### 1.2 可度量、可复现、可回滚

调优前必须留下基线与采集手段，否则任何改动都无法归因：

- **版本与参数基线**：记录 `java -version`、`java -XX:+PrintFlagsFinal -version` 中生效的 flag，以及启动命令。`-XX:+PrintCommandLineFlags` 会打印 JVM 根据环境自动选择的参数（例如默认收集器、堆上下限、GC 线程数），这比只看启动脚本更接近真实运行口径。
- **固定负载**：压测或回放要固定并发、请求分布、数据规模与预热时间。JVM 有 JIT 预热与自适应堆调整，冷启动前几十秒的 GC 日志通常不代表稳态。
- **一次一个变量**：同时改堆大小、收集器与年轻代比例，即使指标变好也无法知道是哪一项起效，回滚时也无法判断风险。
- **区分「症状缓解」与「根因修复」**：把堆从 4 GB 加到 8 GB 可能让 OOM 晚出现几小时，如果增长来自无界缓存泄漏，这只是拖延；真正修复要找到持有链。

### 1.3 常见症状与首选证据

| 症状 | 第一手证据 | 能回答的问题 |
|---|---|---|
| 延迟毛刺、接口超时 | GC 日志（`-Xlog:gc*:file=...`）、应用分位延迟 | 停顿是否来自 GC，哪类 GC，停多久，多久一次 |
| `OutOfMemoryError: Java heap space` | GC 日志、堆直方图、堆转储 | 是泄漏、容量不足还是瞬时峰值，谁占着堆 |
| 容器 OOM Kill（退出码 137） | 容器内存事件、NMT、RSS 曲线 | 堆外哪一部分把进程顶过 limit |
| `Metaspace` 或 `Compressed class space` OOM | `VM.metaspace`、类加载器统计、直方图 | 动态类生成还是 ClassLoader 泄漏 |
| CPU 持续打满 | `ps`/`top` 线程级 CPU、`jcmd Thread.print`、JFR | 哪些线程在烧 CPU，栈顶在做什么 |
| 线程挂起、接口无响应 | 多次 `Thread.print`、JFR、锁信息 | 是否死锁、是否阻塞在锁/IO/线程池 |
| 进程崩溃 | `hs_err_pid*.log`、core、启动参数 | 崩溃原因、线程栈、内存映射、动态库 |

## 2 版本基准与收集器选择

### 2.1 Java 25 的收集器版图

Oracle Java SE 25 的《Available Collectors》列出四种可由 `-XX:+UseXxxGC` 选择的收集器：

- **Serial**：单线程、分代、复制与标记整理，简单、内存开销小，适合小堆（文档给出的适用量级约 100 MB 左右及以下）或单核环境。
- **Parallel**：又称 throughput collector，分代算法与 Serial 类似，但年轻代回收与老年代回收默认都使用多线程并行。
- **G1**：面向服务端、以可预测停顿为目标的分代增量并发收集器；在 server-class 机器上是 Java 25 HotSpot 的默认收集器（本机 `UseG1GC=true` 实测一致）。堆被划分为等大小 region，分为 Young-Only 与 Space-Reclamation 两个阶段，绝大多数工作并行或以停顿方式完成。
- **ZGC**：以极低停顿为目标的并发收集器，暂停时间与堆大小基本无关；从 JDK 24 起只提供分代 ZGC，旧的 `ZGenerational` 选项已移除。Oracle 25 文档给出的适用规模从数百 MB 到 16 TB。

**Shenandoah** 不在 Oracle Java SE 25 这份收集器列表里；OpenJDK 发行版（包括本机 Temurin 25）可以支持 `-XX:+UseShenandoahGC`，本机用 32 MB 堆启动成功。是否可用以及默认行为应查具体发行版与版本，不能把「Oracle 文档未列」写成「Java 25 没有 Shenandoah」。

本机 Temurin 25 实测的收集器参数：

```text
java -XX:+PrintFlagsFinal -version     # 默认：UseG1GC=true，MaxHeapSize 约为物理内存 1/4，InitialHeapSize 约为 1/64
-XX:+UseSerialGC                        # 32m 堆运行成功
-XX:+UseParallelGC                      # 32m 堆运行成功
-XX:+UseG1GC                            # 32m / 64m 堆运行成功
-XX:+UseShenandoahGC                    # 32m 堆运行成功（OpenJDK 发行版支持）
-XX:+UseZGC -Xmx128m                    # 128m 堆运行成功；32m 堆在本机启动失败，原因未进一步核实，不当作通用下限
```

### 2.2 选择的判断顺序

收集器选择应当从「约束」出发，而不是从「哪个新」出发：

```mermaid
flowchart TD
    A["先确认约束：SLO、堆规模、CPU 核数、容器限值、JDK 发行版"] --> B{"堆是否很小（约百 MB 级）或单核？"}
    B -- "是" --> S["Serial：最低内存开销，简单可预测"]
    B -- "否" --> C{"延迟是否是硬约束？"}
    C -- "否，吞吐优先" --> P["Parallel：批处理 / 离线计算常用"]
    C -- "是" --> D{"堆是否超大（数十 GB 到 TB）或停顿要求极低？"}
    D -- "是" --> Z["ZGC：并发回收，停顿与堆大小基本无关"]
    D -- "否" --> G["G1：默认选择，先默认参数 + 合理堆 + 停顿目标"]
    G --> E{"观测到 Full GC / 停顿不达标，且确认不是泄漏 / 容量问题？"}
    E -- "否" --> F["先修泄漏或扩堆；收集器不是根因"]
    E -- "是" --> T["再按官方诊断项逐项调 G1，或评估 ZGC"]

    classDef action fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef risk fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef tool fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class S,P,Z,G action
    class B,C,D,E,F risk
    class A,T tool
```

G1 官方调优文档的「一般建议」非常克制：**先用默认设置**，最多给它一个停顿目标 `-XX:MaxGCPauseMillis` 和一个合理的 `-Xmx`（可选 `-Xms`）。G1 的默认权衡既不是最大吞吐也不是最低延迟，而是「较高吞吐下相对小且均匀的停顿」；它的增量回收与停顿控制本身有应用线程和空间回收效率两方面的开销。只有确认某个具体阶段出问题时才按诊断项调参。

迁移到 G1 时，官方建议先移除所有影响 GC 的旧参数（尤其是 `-Xmn`、`-XX:NewRatio` 这类固定年轻代大小的参数），只保留停顿目标与总堆大小。原因很直接：**年轻代大小是 G1 达成停顿目标的主要手段**，把年轻代固定成一个值，实际上覆盖并禁用了 G1 的停顿时间控制。

### 2.3 一个容易忽略的前提：先排除非 GC 问题

GC 停顿只是延迟的一部分。`jdk.SocketRead`、`jdk.FileRead`、`jdk.JavaMonitorWait`、线程池排队、下游超时同样会造成长尾。JFR 的「导致线程停顿的事件」正是把这些 API 调用作为事件记录下来，用来和 GC 停顿区分。看到延迟毛刺时，第一步是把延迟时间线与 GC 停顿日志对齐：若毛刺期间没有对应 GC 停顿，就不要继续调 GC 参数。

## 3 堆、分代与容器内存

### 3.1 堆大小与默认值

HotSpot 的堆大小遵循以下规则（官方 GC Tuning《Factors Affecting GC Performance》与 `java` 手册）：

- `-Xms`（等价 `-XX:InitialHeapSize`）是初始堆，合法值需大于 1 MB 且为 1024 的倍数；`-Xmx`（等价 `-XX:MaxHeapSize`）是最大堆，合法值需大于 2 MB。
- 未显式指定时，默认初始堆约为物理内存的 1/64，默认最大堆约为物理内存的 1/4；Parallel 文档描述的默认值也是最大堆物理内存 1/4、初始 1/64。在容器里，JVM 的「物理内存」会被容器内存限制修正（见 3.4）。
- 堆的地址空间可以预留（reserved）而只提交（committed）一部分。`-Xms` 与 `-Xmx` 相等会让堆从一开始就固定大小，增加可预测性，但 VM 无法再根据运行情况补偿一个错误的选择；server 部署常这样做。
- `-XX:MaxHeapSize` 应小于机器/容器可用内存，给元空间、直接内存、线程栈、Code Cache、GC 自身结构与操作系统缓存留出空间；否则会触发过多换页或进程被 OOM 杀。
- `-XX:MinHeapFreeRatio` 默认 40%，`-XX:MaxHeapFreeRatio` 默认 70%，控制每次 GC 后堆扩展/收缩的目标空闲比例；小堆想降低 footprint 时可把它们调低，但会影响分配性能与 GC 频率。

本机 Temurin 25 的实测默认值（22 vCPU、31 GB 内存）：

```text
MaxHeapSize=8241807360      # 约 7.68 GiB，约为物理内存 1/4
InitialHeapSize=515899392   # 约 492 MiB，约为物理内存 1/64
MinHeapFreeRatio=40
MaxHeapFreeRatio=70
MaxMetaspaceSize=18446744073709551615  # 默认不设上限
CompressedClassSpaceSize=1073741824     # 1 GiB
ThreadStackSize=1024                   # Linux x64 默认 1 MB（java 手册：Linux AArch64 为 2048 KB）
```

### 3.2 分代比例的语义

`-XX:NewRatio` 控制年轻代与老年代的比例，`-XX:SurvivorRatio` 控制 Eden 与单个 Survivor 的比例。官方文档用例子把语义钉死，避免常见的反向误读：

- `-XX:NewRatio=3` 表示**年轻代 : 老年代 = 1 : 3**，即 Eden 加两个 Survivor 共占堆的 1/4。默认 `NewRatio=2`，即年轻代占 1/3。
- `-XX:SurvivorRatio=6` 表示 **Eden : 单个 Survivor = 6 : 1**，每个 Survivor 是 Eden 的 1/6；因为有两个 Survivor，每个 Survivor 约占年轻代的 **1/8**，不是 1/7。
- 默认 `NewSize=1310 MB`、`MaxNewSize` 不限制、`SurvivorRatio=8`。`NewSize` 与 `MaxNewSize` 设成同值可固定年轻代，但 G1 下不要这么做。
- Survivor 太小会让对象在复制回收时直接溢出到老年代；太大则浪费空间。VM 会动态选择晋升阈值，使 Survivor 大约半满，可用 `-Xlog:gc,age` 观察年龄分布与阈值。
- 固定总堆时，增大年轻代会压缩老年代。老年代需要容纳存活数据加 **10% 到 20% 或更多**的余量，否则会频繁触发老年代回收。

这些比例参数主要对 Serial、Parallel 以及「显式固定年轻代」的用法有意义。对 G1，官方明确不建议用 `-Xmn`、`-XX:NewRatio` 固定年轻代；G1 的年轻代在 `-XX:G1NewSizePercent`（默认 5%）与 `-XX:G1MaxNewSizePercent`（默认 60%）之间自适应。

### 3.3 进程内存不等于堆内存

容器 OOM Kill 的常见误区是「堆没满，为什么进程被杀」。Java 进程的 RSS 由多块组成，堆只是其中最大的一块：

```mermaid
flowchart TB
    P["Java 进程 RSS（受 cgroup / 容器 limit 约束）"] --> H["Java Heap：-Xmx 上限，含 Eden / Survivor / Old / Humongous"]
    P --> M["Metaspace 与 Compressed Class Space：类元数据"]
    P --> D["Direct Memory：java.nio DirectByteBuffer 等"]
    P --> T["线程栈：每线程约 -Xss，Linux x64 默认 1 MB"]
    P --> C["Code Cache 与 JIT 编译器结构"]
    P --> G["GC 自身结构：Card Table、RSet、标记位图等"]
    P --> O["JVM Internal / Symbol / Module / 本地库 malloc"]

    classDef metric fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef action fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef risk fill:#ffebee,stroke:#c62828,color:#b71c1c
    class H,M,D,T,C,G,O metric
    class P risk
```

几个容易混淆的边界：

- **Metaspace** 在本地内存中存放类元数据，默认没有上限；`-XX:MaxMetaspaceSize` 可设上限。64 位平台默认开启 `UseCompressedClassPointers`，类元数据中的 `klass` 指针使用压缩类空间 `CompressedClassSpaceSize`（默认 1 GiB），这部分空间固定，超出会抛 `Compressed class space` OOM；其他元数据仍在 Metaspace。Metaspace 与 Java 堆共享地址空间，只有在 Java 堆空闲过多时减小堆才可能给 Metaspace 腾出空间。
- **直接内存**：`ByteBuffer.allocateDirect` 创建的 direct buffer 由 `-XX:MaxDirectMemorySize` 限制；`java` 手册说明未设置该参数时行为交由 JVM 自动选择（本地 `PrintFlagsFinal` 显示 0 是自动值，不是「零字节上限」）。ByteBuffer Javadoc 指出 direct buffer 分配与释放代价通常略高于 non-direct，内容可位于 GC 堆之外，适合大型、长寿命的 I/O buffer，并且应在有可测量收益时才使用。本机实测 `-Xmx32m -XX:MaxDirectMemorySize=32m` 下 `ByteBuffer.allocateDirect` 累计到 32 MB 后抛出 `Cannot reserve 1048576 bytes of direct buffer memory (allocated: 33554432, limit: 33554432)`。
- **线程栈**：`-Xss` 与 `-XX:ThreadStackSize` 类似。Linux/x64 默认约 1024 KB，Linux/AArch64 为 2048 KB。Thread Javadoc 说明构造参数 `stackSize` 只是提示，平台相关性很高：更小的栈可能让并发线程数更多而不抛 OOM，更大的栈可能提升递归深度避免 `StackOverflowError`，部分平台完全无效。
- **GC 自身结构**：G1 的 RSet、Card Table 等也是 native 内存，堆越大这部分通常越大。

### 3.4 容器感知与内存预算

Linux 上 HotSpot 默认开启容器支持（`-XX:+UseContainerSupport=true`），会自动检测容器内存限制与可用处理器数，并据此计算默认堆、元空间与 GC 线程数；可用 `-XX:-UseContainerSupport` 关闭（不推荐）。`-XX:ActiveProcessorCount=<N>` 可覆盖 VM 用来计算 GC、ForkJoinPool 等线程池大小的 CPU 数，即便关闭容器支持仍生效，适合在容器里进一步划分 CPU 配额。

容器里的 JVM 内存参数推荐按「总预算减去非堆」倒推：

```mermaid
flowchart LR
    L["容器 memory limit：例如 2 GiB"] --> B["预留：元空间 + 直接内存 + 线程栈 + Code Cache + GC 结构 + 本地库"]
    L --> H["堆预算：-Xms 与 -Xmx 同值"]
    B --> N["Metaspace 建议设 MaxMetaspaceSize；线程数受控；direct 显式评估"]
    H --> P["例如 limit 2 GiB，堆设 1.4~1.6 GiB，其余留给堆外"]
    N --> O["用 NMT + RSS 观测，不要只看堆使用率"]
    P --> O

    classDef action fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef metric fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef risk fill:#ffebee,stroke:#c62828,color:#b71c1c
    class L,O,B metric
    class H,P,N action
```

参数口径补充：

- `-XX:MaxRAM` 默认取 JVM 进程可见最大可用内存与 128 GB 中较小者；「可用内存」是机器物理内存与容器等环境约束的最小值。
- `-XX:MaxRAMPercentage` 默认 25%，`-XX:InitialRAMPercentage` 默认 1.5625%，`-XX:MinRAMPercentage` 默认 50%（在小堆时生效）。用百分比设置堆时同样要扣除堆外预算；百分比超过可寻址范围还可能禁用压缩指针（Compressed Oops）。
- 容器 CPU 限制会让 `Runtime.availableProcessors()`、GC 线程数、ForkJoinPool 公共池并行度随之变化；CPU 配额被节流时，GC 日志里的 `Real` 时间可能明显大于 `User + Sys`。
- Java 25 `java` 手册提供了 `-Xlog:os+container=trace` 观察容器检测结果（最大日志级别）；结合 `jcmd VM.info`、`jcmd VM.flags` 与 NMT 验证实际生效值。

## 4 统一日志 -Xlog 与 GC 日志读法

### 4.1 Unified Logging 语法

`-Xlog` 取代了旧的 `-XX:+PrintGCDetails`、`-verbose:gc` 等参数，语法为：

```text
-Xlog[:[what][:[output][:[decorators][:output-options]]]]
```

- **what**：`tag-set=level` 的组合。`tag-set` 可用 `+` 表示同时包含多个 tag（AND），用逗号分隔多个选择（OR），支持 `*` 通配；`level` 为 `off`、`trace`、`debug`、`info`、`warning`、`error`。省略 level 默认 `info`。`-Xlog:help` 会列出全部可用 tag 与 level。
- `-Xlog` 单独写等价于 `-Xlog:all=info:stdout:uptime,levels,tags`。
- `-Xlog:gc` 只把 `gc` tag 的 info 输出到 stdout，其他 tag 的默认 warning/error 仍会输出；要完全接管所有输出，可先 `-Xlog:disable` 再逐条打开需要的配置。`-Xlog:gc+ref=debug` 表示同时带 `gc` 与 `ref` 两个 tag；`-Xlog:gc,ref=debug` 是「gc 或 ref」的 OR，两者不同。
- **output**：`stdout`、`stderr`、`file=<filename>`。文件名支持 `%p`（PID）、`%t`（启动时间戳）、`%hn`（主机名）。
- **decorators**：`time`、`utctime`、`uptime`、`timemillis`、`uptimemillis`、`timenanos`、`uptimenanos`、`pid`、`tid`、`level`、`tags`。省略时默认 `uptime,level,tags`，例如 `[6.567s][info][gc,old] Old collection complete`。
- **output-options**：`filecount=<N>`、`filesize=<size>`、`filecount=0` 表示不轮转且可能覆盖已有文件；轮转参数是近似目标。文档说明默认最多 5 个轮转文件、目标约 20 MB。`-Xlog:gc=trace:file=gctrace.txt:uptimemillis,pid:filecount=5,filesize=1024` 是官方示例。
- **异步日志**：默认同步写；`-Xlog:async[:[stall|drop]]` 开启异步，中间有有界缓冲区，`drop`（默认）在队列满时丢弃消息且写操作非阻塞，`stall` 阻塞日志线程直到刷新；缓冲区字节预算由 `-XX:AsyncLogBufferSize` 控制。排查日志 I/O 导致的停顿毛刺时，异步日志是官方推荐的缓解方式之一。

### 4.2 推荐的采集配置

生产常用一套「能看清生命周期、又能轮转」的 GC 日志：

```text
-Xlog:gc*,gc+phases=debug,safepoint=info:file=/var/log/jvm/gc-%p.log:time,uptime,level,tags:filecount=5,filesize=20M
```

常用子集：

- `-Xlog:gc`：只记录每次 GC 的关键一行（收集器动作、停顿类型、前后堆占用、堆容量、停顿毫秒）。
- `-Xlog:gc*`：包含 `gc` 相关全部 tag，信息量更大，适合定位问题。
- `-Xlog:gc+phases=debug`：停顿的子阶段耗时，例如 G1 的 Merge Heap Roots、Scan Heap Roots、Object Copy、Reference Processing。
- `-Xlog:gc+heap=info`：每次 GC 后的堆使用概览，G1 下能看到 humongous region 数量。
- `-Xlog:gc+cpu=info`：每次 GC 的 `User`、`Sys`、`Real` 时间。
- `-Xlog:gc+ergo+cset=debug`：G1 收集集选择的预测信息。
- `-Xlog:gc,age`：年轻代对象年龄分布与晋升阈值（更适合 Serial/Parallel 的小堆分析）。
- `-Xlog:gc+metaspace=info`：元空间使用与类空间信息，本机 G1 日志中也可见到。
- `-Xlog:gc+ref=debug`：引用处理耗时，排查 `Reference Processing` 慢。
- `-Xlog:safepoint=info`：进入安全点的耗时与原因；`-Xlog:safepoint=trace` 更细但量很大。
- `-Xlog:class+load=info`、`-Xlog:class+unload=info`：类加载/卸载，辅助排查元空间增长与动态类。
- `-Xlog:os+container=trace`：容器内存与 CPU 检测结果。

### 4.3 一行 GC 日志怎么读

本机 64 MB 堆、G1 的一次普通年轻代回收：

```text
[2026-12-22T13:53:24.305+0800][0.045s][info][gc] GC(0) Pause Young (Normal) (G1 Evacuation Pause) 35M->1M(64M) 1.626ms
```

逐段拆开：

- `[time]`、`[uptime]`、`[level]`、`[tags]`：装饰器，`tags` 为 `[gc]`。
- `GC(0)`：GC 序号，便于把 `gc`、`gc,cpu`、`gc,phases` 等同一次 GC 的日志对齐。
- `Pause Young (Normal) (G1 Evacuation Pause)`：停顿类型。G1 的 Young GC 分 `Normal`、`Concurrent Start`、`Prepare Mixed` 等；括号里是触发/动作类型。
- `35M->1M(64M)`：回收前已用 -> 回收后已用（堆总容量）。回收后 1M 表示存活对象很少。
- `1.626ms`：停顿墙钟时间。

再看泄漏/堆满场景下的日志片段（本机 64 MB 堆，`TuneDemo leak` 每个循环保留 1 MB 数组）：

```text
GC(0) Pause Young (Concurrent Start) (G1 Humongous Allocation) 28M->27M(64M) 0.869ms
GC(3) Concurrent Mark Cycle
GC(3) Pause Remark 41M->41M(64M) 0.200ms
GC(3) Pause Cleanup 47M->47M(64M) 0.019ms
GC(4) Pause Young (Prepare Mixed) (G1 Humongous Allocation) (Evacuation Failure: Allocation) 61M->61M(64M) 0.639ms
GC(5) Pause Full (G1 Compaction Pause) 61M->61M(64M) 2.377ms
```

这段日志包含几个非常重要的诊断信号：

1. `G1 Humongous Allocation`：每次 1 MB 的 `byte[]` 在 64 MB 堆下以 1 MB 为 region，大于等于半个 region，被当作 humongous 对象直接分配在老年代，不经过年轻代晋升。
2. `GC(5) Pause Full (G1 Compaction Pause) 61M->61M`：发生了 **Full GC**，且回收前后堆占用几乎不变（61M -> 61M），说明这些对象仍然强可达，属于「活对象占满堆」，而不是「没有触发回收」。
3. `Evacuation Failure: Allocation`：年轻代疏散时目标区域不够，分配失败，是导致 Full GC 的常见原因；G1 的 evacuation failure 会回退标记为失败 region，靠 Full GC 补救。
4. `Pause Remark` 与 `Pause Cleanup` 属于并发标记周期中的停顿阶段。

### 4.4 GC 日志诊断流程

```mermaid
flowchart TD
    A["拿到 GC 日志"] --> B{"是否出现 Pause Full？"}
    B -- "是" --> C{"Full 后 used 是否明显下降？"}
    C -- "否，仍接近满" --> L["活对象占满堆：疑似泄漏或堆容量不足"]
    C -- "是" --> E["Full 能回收：检查触发原因 / Evacuation Failure / humongous / 显式 GC"]
    B -- "否" --> D{"停顿是否超过目标？"}
    D -- "否" --> OK["GC 不是当前瓶颈，继续查锁 / IO / 线程池"]
    D -- "是" --> F{"停顿类型是 Young 还是 Mixed？"}
    F -- "Young 太长" --> Y["看 Young 代大小与 Object Copy 子阶段"]
    F -- "Mixed 太长" --> M["看 G1 收集集预测、混合回收次数、存活阈值"]
    L --> H["jcmd GC.class_histogram / heap dump / MAT"]
    E --> I["检查 humongous region、IHOP、并发标记线程、System.gc"]
    Y --> J["对应 G1 延迟调优项"]
    M --> J

    classDef metric fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef action fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef risk fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef tool fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class A,OK metric
    class L,H,E,I,Y,M,J action
    class B,C,D,F risk
    class T tool
```

几个读日志的纪律：

- **不要只看 `GC` 次数，要看回收后的 used 趋势**。年轻代 GC 很频繁但每次回收后占用很低，是正常现象；Full GC 一次都不该频繁发生，如果每隔几秒一次且回收后仍高，就是容量或泄漏问题。
- **区分容量、泄漏与峰值**。同一服务每天固定时间 Full GC 一次、随后 used 下降，可能是批处理峰值；持续缓慢爬升且 Full 后不降，才是泄漏的典型信号。
- **对齐应用时间线**。GC 日志带时间戳，应与接口分位延迟、CPU 使用率、发布/配置变更时间对齐；很多「GC 导致超时」实际是同一时刻的流量峰值同时放大了 GC 与排队。
- **G1 日志初始化行也要读**。本机 `-Xlog:gc*` 开头会打印 `Using G1`、`Version`、`CPUs`、`Memory`、`Compressed Oops`、`Heap Region Size`、`Heap Min/Initial/Max Capacity`、`Pre-touch`、`Parallel Workers`、`Concurrent Workers`、`Concurrent Refinement Workers`、`Periodic GC`、`CardTable entry size` 等，这是核对「启动参数到底有没有生效」的最快方式。

## 5 G1 的内部模型与调优

### 5.1 G1 是什么

Oracle 文档对 G1 的定义包含几个关键词：**generational（分代）**、**incremental（增量）**、**parallel（并行）**、**mostly concurrent（大部分并发）**、**stop-the-world（有停顿）**、**evacuating（疏散式复制）**。它不是实时收集器，不保证停顿上限，只是以 `MaxGCPauseMillis` 为目标的启发式控制。

G1 的堆布局与回收周期：

- 堆被分成大小相等的 **region**；每个 region 可以属于 Eden、Survivor、Old、Humongous 之一。大小达到半个 region 及以上的对象是 **humongous** 对象，直接分配在 Old 的 humongous region（连续多个 region）。
- **Young-Only 阶段**：只回收年轻代 region；当老年代占用达到阈值（IHOP）后，结束该阶段并开始并发标记。
- **Space-Reclamation 阶段**：并发标记完成后，G1 在若干次混合 GC（Mixed）中同时回收年轻代与一部分老年代 region，直到不再划算或达到回收目标。
- **RSet（Remembered Set）**：记录跨 region 引用，粒度基于 512 字节的 Card；RSet 的更新有写屏障与并发 refinement（`G1ConcRefinementThreads` 控制），RSet 扫描是停顿成本的一部分。
- 并发标记使用 **SATB（Snapshot-At-The-Beginning）** 维护标记正确性；引用处理默认开启并行（`ParallelRefProcEnabled`）。
- **Evacuation Failure**：疏散时没有可用目标 region（常见原因 `Allocation` 或 `Pinned`），G1 会退回保护状态并由 Full GC 收拾残局。注意：**Full GC 日志里的 `Pause Full (G1 Compaction Pause)` 不是正常现象**，应视为需要调查的信号。

```mermaid
flowchart LR
    Y["Young-Only 阶段：年轻代回收"] -->|"老年代占用达到 IHOP"| M["并发标记：Remark / Cleanup"]
    M -->|"标记完成"| S["Space-Reclamation 阶段：多次 Mixed GC"]
    S -->|"回收完成或不再划算"| Y
    S -->|"疏散失败 / 分配失败"| F["Full GC（G1 Compaction Pause）"]
    F --> Y

    classDef action fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef metric fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef risk fill:#ffebee,stroke:#c62828,color:#b71c1c
    class Y,S action
    class M metric
    class F risk
```

### 5.2 默认参数表与含义

G1 的默认值与官方描述如下（《Garbage-First Garbage Collector》Tunable Defaults 表）：

| 参数 | 默认值 | 含义 |
|---|---|---|
| `-XX:MaxGCPauseMillis` | 200 | 停顿时间目标；是目标不是硬保证 |
| `-XX:GCPauseIntervalMillis` | ergo | 两次 GC 的最小间隔目标；默认略高于 `MaxGCPauseMillis`，G1 文档说明默认未设严格的吞吐间隔目标，极端情况下可背靠背 GC |
| `-XX:G1NewSizePercent` | 5 | 年轻代占当前堆使用量的最小百分比 |
| `-XX:G1MaxNewSizePercent` | 60 | 年轻代占当前堆使用量的最大百分比 |
| `-XX:G1HeapRegionSize` | ergo | 按最大堆约 2048 个 region 估算，ergo 上限 32 MB；用户指定须为 2 的幂，范围 1 到 512 MB |
| `-XX:InitiatingHeapOccupancyPercent` | 45 | 并发标记启动的老年代占用阈值；配合 `-XX:+G1UseAdaptiveIHOP` 默认开启，初始几轮用 45% |
| `-XX:G1ReservePercent` | 10（ergo/默认表中列出） | 为疏散预留的空闲空间比例；影响自适应 IHOP 的缓冲 |
| `-XX:G1HeapWastePercent` | 5 | 允许不回收的堆空间百分比；达到后停止把老年代 region 加入候选集 |
| `-XX:G1MixedGCCountTarget` | 8 | 期望在多少次 Mixed GC 中完成一轮 Space-Reclamation |
| `-XX:G1MixedGCLiveThresholdPercent` | 85 | 老年代 region 存活率高于此值不纳入 Mixed 回收候选集 |
| `-XX:GCTimeRatio` | 12 | GC 时间目标比例 `1 / (1 + 12)`，约 8% |
| `-XX:G1RSetUpdatingPauseTimePercent` | 10 | RSet 更新工作放到停顿里的目标比例 |
| `-XX:G1PeriodicGCInterval` | 0 | 周期性 GC 检查间隔，0 表示禁用 |
| `-XX:G1PeriodicGCSystemLoadThreshold` | 0.0 | 周期性 GC 的系统负载阈值 |
| `-XX:ParallelRefProcEnabled` | true | 并行处理 Reference 对象 |
| `-XX:ReferencesPerThread` | 1000 | 每 N 个 Reference 启一个处理线程，上限为 `ParallelGCThreads`；0 表示使用全部可用线程 |
| `-XX:UseStringDeduplication` | false | G1 字符串去重默认关闭 |
| `-XX:G1EagerReclaimHumongousObjects` | true | 及时回收不再使用的 humongous 对象 |
| `-XX:G1SummarizeRSetStatsPeriod` | 0 | RSet 统计周期，0 禁用 |

`-XX:ConcGCThreads` 的默认值约为 `ParallelGCThreads` 的 1/4（本机 22 vCPU 下实测 `ConcGCThreads=4`、`Parallel Workers=16`、`Concurrent Refinement Workers=16`）。`-XX:G1HeapRegionSize` 在本机 64 MB 堆下实测为 1 MB，在默认大堆上为 4 MB；它由堆大小与 ergonomics 决定，不能只看文档里的「上限 32 MB」当成实际值。

### 5.3 G1 调优原则：先默认，再看诊断项

G1 调优官方指南把「一般建议」放在最前面：用默认设置，按需给 `-Xmx` 与 `MaxGCPauseMillis`。调优分为延迟、吞吐、堆大小三条线，但每条都要求先通过日志确认瓶颈阶段：

```mermaid
flowchart TD
    Q["GC 指标不达标"] --> A{"是否 Full GC？"}
    A -- "是" --> F["排查 Full GC：Evacuation Failure / 并发标记太晚 / humongous / System.gc"]
    A -- "否" --> B{"延迟问题？"}
    B -- "是" --> L["看 gc+phases=debug 的停顿子阶段"]
    L --> L1{"Young-Only 太长？"}
    L1 -- "是" --> L1A["降低 G1NewSizePercent / G1MaxNewSizePercent"]
    L1 -- "否" --> L2{"Mixed 太长？"}
    L2 -- "是" --> L2A["增大 G1MixedGCCountTarget / 调低 G1MixedGCLiveThresholdPercent / 增大 G1HeapWastePercent"]
    L2 -- "否" --> L3{"Reference Processing 慢？"}
    L3 -- "是" --> L3A["调 -XX:ReferencesPerThread 或 -XX:-ParallelRefProcEnabled"]
    L3 -- "否" --> L4{"Merge/Scan Heap Roots 占比 > 60%？"}
    L4 -- "是" --> L4A["调 G1HeapRegionSize 或 G1CardSizeInBytes；必要时 -XX:-ReduceInitialCardMarks"]
    L4 -- "否" --> L5["看 gc+cpu=info：Sys 高查内存归还/THP/日志 I/O；Real 远大于 User+Sys 查机器过载"]
    B -- "否，吞吐问题" --> T["放松 MaxGCPauseMillis、增大堆或 G1MaxNewSizePercent，减少并发工作等方式"]

    classDef metric fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef action fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef risk fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef tool fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class Q,A,B,L metric
    class F,L1,L2,L3,L4,L5 risk
    class L1A,L2A,L3A,L4A,T action
```

### 5.4 Full GC 的定位

G1 下出现 `Pause Full (G1 Compaction Pause)` 时，官方给出的常见原因与对策：

- **Evacuation Failure（Allocation）**：疏散时目标空间不足。日志中 Full GC 之前常伴随 `Evacuation Failure: Allocation`。常见诱因包括并发标记启动太晚（老年代占用太快增长）、humongous 对象过多、堆本身不足以容纳活对象。可检查 `gc+heap=info` 的 `Humongous regions: X->Y`；增大 `G1HeapRegionSize` 可减少 humongous 数量；增大堆；显式增大 `ConcGCThreads` 让并发标记更早完成；增大 `G1ReservePercent` 扩大自适应 IHOP 缓冲、让标记更早启动；或者关闭自适应 IHOP（`-XX:-G1UseAdaptiveIHOP`）并用 `-XX:InitiatingHeapOccupancyPercent` 手动设置阈值。
- **Humongous 碎片**：即使总空闲内存足够，也可能找不到足够的**连续 region** 分配给 humongous 对象，导致 Full GC 后仍无法分配并退出 VM。只能减少 humongous 分配（避免超大数组、按块处理大对象）、增大 `G1HeapRegionSize` 或增大堆。
- **显式 Full GC**：应用或外部工具调用 `System.gc()` 时，如果无法改源码，可评估 `-XX:+ExplicitGCInvokesConcurrent`（改为并发 GC）或 `-XX:+DisableExplicitGC`（完全忽略）；外部工具（如某些监控/远程管理操作）请求的 Full GC 只能停止请求。注意 `ExplicitGCInvokesConcurrent` 与 `DisableExplicitGC` 会改变应用语义，使用前要确认依赖。

### 5.5 延迟调优

1. **停顿子阶段先定量**：`-Xlog:gc+phases=debug`。G1 会列出 `Merge Heap Roots`、`Scan Heap Roots`、`Object Copy`、`Reference Processing`、`Termination` 等阶段耗时。
2. **Young-Only 回收太长**：停顿大致正比于年轻代大小以及收集集中需要复制的存活对象数。若 `Evacuate Collection Set`（尤其 `Object Copy`）太久，**降低 `-XX:G1NewSizePercent`**（减小最小年轻代，允许更短停顿）；应用存活对象数量突然变化造成毛刺时，可**降低 `-XX:G1MaxNewSizePercent`** 限制最大年轻代。
3. **Mixed 回收太长**：官方给出三个选项——增大 `-XX:G1MixedGCCountTarget` 把老年代回收摊到更多次 GC；用 `-XX:G1MixedGCLiveThresholdPercent` 跳过存活率过高的老年代 region（它们通常复制成本高）；增大 `-XX:G1HeapWastePercent` 提前停止本轮回收。后两项会减少本轮可回收空间，可能影响后续持续运行的可用空间，需要复测。
4. **连续背靠背 GC**：默认 `GCPauseIntervalMillis` 略高于 `MaxGCPauseMillis`，可增大 `-XX:GCPauseIntervalMillis` 拉开 GC 间隔，避免应用长时间得不到执行时间。
5. **Reference Processing 太慢**：默认按 `-XX:ReferencesPerThread` 每 1000 个 Reference 启一个线程（上限 `ParallelGCThreads`）；设为 0 使用全部可用线程；`-XX:-ParallelRefProcEnabled` 完全禁用并行（通常反而更慢，只作对照）。
6. **Merge/Scan Heap Roots 占比超过 60%**：可调整 `-XX:G1HeapRegionSize`（更大 region 跨区引用更少，但单 region 存活对象可能更多、其他阶段变慢），或减小 `-XX:GCCardSizeInBytes` 细化 RSet；若大对象分配总伴随 Scan Heap Roots 尖峰，可尝试 `-XX:-ReduceInitialCardMarks`。
7. **`gc+cpu=info`**：输出每次 GC 的 `User`（VM 代码 CPU）、`Sys`（操作系统调用 CPU）、`Real`（墙钟）。官方指出高 `Sys` 常见来源：
   - VM 向 OS 申请或归还内存：可设 `-Xms` 等于 `-Xmx` 并考虑 `-XX:+AlwaysPreTouch`，把提交/触碰内存的工作移到启动阶段。
   - Linux Transparent Huge Pages（THP）在后台合并小页导致随机停顿：考虑禁用 THP。
   - 日志 I/O 停顿：日志放独立磁盘或内存文件系统，或使用 `-Xlog:async`。
   - `Real` 远大于 `User + Sys`：VM 没拿到足够 CPU，机器可能过载或 CPU 配额受限。
8. **吞吐调优**：增大 `-XX:MaxGCPauseMillis` 放宽停顿目标可减少停顿频率；若 `gc+heap=info` 显示 Eden + Survivor region 占比接近 `G1MaxNewSizePercent`，可增大它；必要时增大 `G1NewSizePercent`。`-XX:G1RSetUpdatingPauseTimePercent` 增大可把更多并发 refinement 挪进停顿（降低并发 CPU 占用，但增加停顿时间），减小则相反。`-XX:-G1UseConcRefinement` 完全禁用并发 refinement，仅适合停顿已很低且 Pending Cards / Scan Heap Roots 很小的场景。此外还有 `-XX:+UseLargePages`、`-Xms` 等于 `-Xmx` 配合 `AlwaysPreTouch`、`-XX:GCTimeRatio` 调整堆自动扩展目标等。

### 5.6 G1 参数与症状的映射

```mermaid
flowchart LR
    subgraph S["日志中观察到的症状"]
        S1["Pause Young 长"]
        S2["Mixed 停顿长"]
        S3["Full GC / Evacuation Failure"]
        S4["Humongous regions 多"]
        S5["Sys 时间高"]
        S6["GC 背靠背"]
    end
    subgraph P["对应的调优方向（一次只改一个）"]
        P1["降低 G1NewSizePercent / G1MaxNewSizePercent"]
        P2["增大 G1MixedGCCountTarget；调 G1MixedGCLiveThresholdPercent / G1HeapWastePercent"]
        P3["增大堆、G1ReservePercent、ConcGCThreads；检查 System.gc"]
        P4["增大 G1HeapRegionSize；减少大数组分配"]
        P5["Xms=Xmx + AlwaysPreTouch；查 THP；日志独立盘或 Xlog:async"]
        P6["增大 GCPauseIntervalMillis"]
    end
    S1 --> P1
    S2 --> P2
    S3 --> P3
    S4 --> P4
    S5 --> P5
    S6 --> P6

    classDef risk fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef action fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    class S1,S2,S3,S4,S5,S6 risk
    class P1,P2,P3,P4,P5,P6 action
```

## 6 其他收集器与选择边界

### 6.1 Serial

Serial 收集器单线程执行年轻代复制回收和老年代标记整理回收，所有应用线程在回收期间停止（stop-the-world）。它的优势是结构简单、内存占用小、在单核或小堆下往往比并行收集器更可预测。Oracle 文档说它适用于约 100 MB 左右及以下的堆。启用方式是 `-XX:+UseSerialGC`；在容器小内存、开发测试、嵌入式或单核环境里仍有价值。它的局限性也很清楚：堆稍大时单线程停顿时间不可接受，且停顿随存活对象规模线性增长。

### 6.2 Parallel

Parallel 收集器（throughput collector）分代方式与 Serial 类似，但年轻代与老年代默认都用多个 GC 线程并行回收。关键参数与规则：

- `-XX:+UseParallelGC` 启用。GC 线程数在硬件线程数 N 大于 8 时默认约为 N 的 5/8（N 小于 8 时使用 N；部分平台可能退到 5/16），可用 `-XX:ParallelGCThreads=<N>` 指定。单处理器上可能不如 Serial，两处理器略好，多处理器收益显著。
- 它有三个目标，按优先级顺序满足：**最大停顿时间目标**（`-XX:MaxGCPauseMillis=<N>`，默认没有上限；只是 hint，可能达不到且可能牺牲吞吐）、**吞吐目标**（`-XX:GCTimeRatio=<N>`，GC 时间占比目标 `1/(1+N)`，默认 99 即约 1%，例如设 19 表示允许约 5%）、**footprint 目标**（`-Xmx` 等）。如果前一个目标满足了，才会考虑下一个。
- 自适应调整：每代默认增长 20%、缩小 5%，由 `-XX:YoungGenerationSizeIncrement`、`-XX:TenuredGenerationSizeIncrement`、`-XX:AdaptiveSizeDecrementScaleFactor` 控制；显式 `System.gc()` 不计入统计和调整。
- 默认最大堆是物理内存 1/4、初始 1/64；年轻代最大可占堆 1/3（未显式设置 `Xms`/`Xmx` 时按机器内存计算）。`-XX:NewRatio`、`-XX:SurvivorRatio` 在此收集器上是有意义的调参旋钮。
- Parallel 收集器为晋升预留的 promotion buffers 可能造成碎片；减少 GC 线程或增大老年代可缓解碎片。
- 与 G1 相比，Parallel 只能整体压缩和回收老年代（Parallel 文档描述为 whole-generation 回收），停顿通常更长，但对纯吞吐、离线批处理很合适。
- 当应用超过 98% 的时间在 GC 且回收不到 2% 堆时，Parallel 会抛 `OutOfMemoryError: GC Overhead limit exceeded`，这是 GC overhead limit 的典型来源（可通过 `-XX:-UseGCOverheadLimit` 关闭检查，但不解决根本问题）。

### 6.3 ZGC

ZGC 的目标是极低停顿：所有昂贵工作（标记、重定位、引用处理等）基本都并发执行，官方文档给出的停顿目标是**不超过约 1 毫秒**，且停顿时间不随堆大小增长，支持数百 MB 到 16 TB 的堆。它适合超大堆、对尾延迟非常敏感、但能以一定 CPU 与吞吐开销换取停顿的服务。

- 启用 `-XX:+UseZGC`。自 JDK 24 起只提供分代 ZGC，`-XX:+ZGenerational` 选项已移除；本机 Temurin 25 的 `PrintFlagsFinal` 中确实没有 `ZGenerational`。
- ZGC 的主要调优项是 `-Xmx`；它自适应地调整内部参数，通常不需要改其他参数。`-XX:SoftMaxHeapSize` 是软上限，允许 GC 在堆未超过该值时少做回收以节省 CPU，压力上来时再扩张到 `-Xmx`。
- ZGC 默认会把未使用内存 uncommit 回系统（`-XX:-ZUncommit` 关闭），延迟由 `-XX:ZUncommitDelay`（默认 300 秒）控制；`-Xms` 等于 `-Xmx` 会隐式禁用 uncommit。低延迟场景可设相同 `Xms`/`Xmx` 并考虑 `-XX:+AlwaysPreTouch` 预触内存。
- 大页 `-XX:+UseLargePages` 可减少 TLB miss；THP 的行为在不同内核/发行版差异大，需要单独验证。
- 本机实测 `-XX:+UseZGC -Xmx128m` 可运行；`-Xmx32m` 启动失败。由于未核实该失败的具体原因（ZGC 的堆下限受平台、页面大小等影响），这只是本机事实记录，不能当作 ZGC 的通用最小堆结论。
- ZGC 不是「没有成本」：并发线程、读/写屏障、内存映射与 CPU 占用需要纳入评估；吞吐通常低于 Parallel/G1 的峰值。

### 6.4 Shenandoah

Shenandoah 是 OpenJDK 中的低停顿收集器，通过并发标记与并发疏散缩短停顿，其停顿目标同样不随堆大小线性增长。它不在 Oracle Java SE 25《Available Collectors》列表中，但 OpenJDK 发行版（如本机 Temurin 25）可支持 `-XX:+UseShenandoahGC`。是否可用、默认模板与参数要以具体发行版文档为准；在生产中选用前，应确认发行版支持状态、GC 日志格式与监控兼容性。

### 6.5 收集器对比不是选型终点

| 维度 | Serial | Parallel | G1 | ZGC |
|---|---|---|---|---|
| 停顿目标 | 小堆可接受，随堆增长 | 偏吞吐，停顿较长 | 可预测中等停顿（默认目标 200 ms） | 极低停顿（约 1 ms 级） |
| 并行/并发 | 单线程 STW | 并行 STW | 并行 + 部分并发 | 大部分并发 |
| 年轻代固定 | 支持 `Xmn`/`NewRatio` | 支持 | 不建议固定，禁用停顿控制 | 不靠固定年轻代调优 |
| 典型场景 | 约百 MB 级小堆、单核 | 批处理、离线吞吐 | 通用服务端默认 | 超大堆、极低尾延迟 |
| 主要成本 | 停顿长 | 停顿与碎片 | 复杂度、RSet 开销 | CPU/吞吐开销、内存屏障 |

选型只是起点：同样是 G1，堆从 2 GB 增到 8 GB、是否泄漏、对象分配速率如何，结果完全不同。**先确认工作集和泄漏是否存在，再谈收集器和参数**。

## 7 OutOfMemoryError 的分类与定位

### 7.1 异常消息是第一线索

不同 `OutOfMemoryError` 的 detail message 指向不同内存区域或不同失败原因，官方《Troubleshooting Memory Leaks》逐一列出了常见消息：

| 消息片段 | 含义 | 首要排查 |
|---|---|---|
| `Java heap space` | 对象无法分配到 Java 堆 | 堆大小、存活集增长、异常大的数组/集合、finalizer 队列是否堆积 |
| `GC Overhead limit exceeded` | GC 约 98% 时间且连续 5 次（编译期常量）回收不到 2% 堆 | 活对象几乎塞满堆；先判断泄漏或扩容，`-XX:-UseGCOverheadLimit` 只会延后报错 |
| `Requested array size exceeds VM limit` | 请求的数组大小超过 VM 实现限制 | 不是堆不够，而是代码申请了超出实现限制的数组长度 |
| `Metaspace` | 类元数据分配失败 | `-XX:MaxMetaspaceSize` 是否过小、动态类/ClassLoader 是否泄漏 |
| `Compressed class space` | 压缩类空间不足，通常 `CompressedClassSpaceSize` 默认 1 GiB 被占满 | 动态生成类过多、ClassLoader 泄漏；可评估增大 `CompressedClassSpaceSize` 或关闭 `UseCompressedClassPointers`（代价另算） |
| `request size bytes for reason. Out of swap space?` | 本地内存分配失败/接近耗尽，看起来像 OOM，实际是 native memory 问题 | 操作系统工具、NMT、交换分区与容器限制；JVM 会生成 fatal error log |
| `reason stack_trace (Native method)` | native 方法/JNI 中分配失败 | native 库内存、JNI 引用/句柄泄漏 |
| `unable to create native thread` | 无法创建本地线程（栈或系统限制） | 线程数、`-Xss`、系统 `ulimit`/`threads-max`、线程池无界创建 |

`detail message` 可能为空或经过应用包装；`-XX:+HeapDumpOnOutOfMemoryError` 只在 JVM 因 **Java 堆耗尽**抛出 OOM 时生成 HPROF 转储，**不覆盖**应用代码自己 `new OutOfMemoryError()`、也不覆盖 native thread creation 等非堆 OOM。`-XX:+ExitOnOutOfMemoryError` 在首次 OOM 时退出进程（适合由编排系统重启）；`-XX:+CrashOnOutOfMemoryError` 在 OOM 时生成崩溃文件，便于事后分析（JDK-8152669 说明了这两个参数的语义）。

### 7.2 OOM 定位决策树

```mermaid
flowchart TD
    O["OutOfMemoryError"] --> M{"detail message 是什么？"}
    M -->|"Java heap space"| H["看 GC 日志：Full 后 used 是否持续增长？"]
    H -- "是" --> HL["堆直方图 + heap dump + MAT 找支配对象与 GC Roots"]
    H -- "否" --> HH["检查堆容量与瞬时峰值；扩堆或优化对象占用"]
    M -->|"GC Overhead limit"| GH["活对象占比过高：查泄漏；临时关闭检查只作缓解"]
    M -->|"Metaspace / Compressed class space"| MS["jcmd VM.metaspace / VM.classloader_stats；查动态类与 ClassLoader"]
    M -->|"Direct buffer memory"| DB["统计 ByteBuffer.allocateDirect 持有者；检查 MaxDirectMemorySize"]
    M -->|"unable to create native thread"| TH["统计线程数、-Xss、系统线程限制与容器 PID 限制"]
    M -->|"其余 / native"| NH["NMT、pmap、hs_err、容器内存事件与 native 库"]

    classDef metric fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef action fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef risk fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef tool fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class O,M metric
    class HL,HH,GH,MS,DB,TH,NH action
```

### 7.3 堆内 OOM：容量、泄漏还是峰值

`Java heap space` 不必然等于内存泄漏。官方文档强调它是「对象无法分配到堆」，可能只是 `-Xms`/`-Xmx` 太小，也可能是长寿命应用持有不该持有的引用，还可能是 finalizer 队列处理不及时导致对象堆积。判断方式：

- 如果 Full GC 后 used 回落很多、只在业务峰值时 OOM：优先看峰值流量、单次大查询/导出的对象占用、扩容或分批处理。
- 如果 Full GC 后 used 仍接近堆上限且长期上升：优先怀疑泄漏（见第 8 章）。
- 如果 OOM 出现在频繁创建小对象、集合无限增长的路径：堆直方图会显示某个业务类/大集合占主导。

### 7.4 元空间与类空间 OOM

Metaspace 存放类元数据，大小受 `-XX:MaxMetaspaceSize` 限制（默认不限）。`Compressed class space` 在 64 位且 `UseCompressedClassPointers` 开启（默认）时使用，大小由 `-XX:CompressedClassSpaceSize` 决定，默认 1 GiB；官方文档给的合法范围示例为 1048576 到 3221225472 字节，超过上限会报错。只有 `-klass` 元数据占压缩类空间，其余元数据在 Metaspace。

常见原因：热部署/动态代理/CGLIB/脚本引擎反复生成类，类加载器却没有被回收；或者 ClassLoader 泄漏导致类元数据与静态状态一起无法释放。排查：

- `jcmd <pid> VM.metaspace` 看 Metaspace 与 class space 的 used/committed/reserved 及各 ClassLoader 占用。
- `jcmd <pid> VM.classloader_stats` 或 `jmap -clstats` 看 ClassLoader 数量、每个加载器的类数与 ChunkSz/BlockSz；如果 ClassLoader 实例数持续增长，很可能每次重部署都新建了 ClassLoader 而旧实例被某处静态引用持有。
- `jcmd <pid> GC.class_histogram` 或堆转储看 `ClassLoader`、`Class`、动态代理类的实例数。
- `-Xlog:class+load=info` 与 `class+unload=info` 观察是否只有加载没有卸载。

### 7.5 直接内存与其他堆外内存

Direct buffer OOM 的消息通常是 `Cannot reserve ... bytes of direct buffer memory (allocated: ..., limit: ...)`，由 `-XX:MaxDirectMemorySize` 限制。ByteBuffer Javadoc 提醒 direct buffer 适合大型长寿命 I/O buffer，并且使用前应确认有可测量的性能收益；常见泄漏点是 Netty、NIO 通道、缓存 buffer 未 release 或未关闭。排查方式：

- `jcmd <pid> GC.class_histogram` 看 `DirectByteBuffer`、`Cleaner` 等对象数量；堆转储中用 MAT 查看 DirectByteBuffer 的 `cleaner`/`att` 与引用链（DirectByteBuffer 对象本身在堆上，底层内存是 native）。
- 如果堆内直方图占比不高但 RSS 持续上升，启用 NMT 看 `Internal`、`Other` 等分类；不过官方明确 NMT **不跟踪 JVM 外部 non-JVM 代码**（如 JNI 库、原生库自行 malloc）的内存，这部分需要 `pmap`、Valgrind、系统内存工具或 native 层日志定位。
- 本机验证：`-Xmx32m -XX:MaxDirectMemorySize=32m` 下分配 32 个 1 MB direct buffer 后抛出上述 OOM。

### 7.6 线程无法创建

`unable to create native thread` 通常是线程数太多或每个线程栈/本地内存耗尽，而不是 Java 堆不足。排查：

- 统计线程数与状态：`jcmd <pid> Thread.print`、`jstack`，关注线程池是否无界创建、是否每次请求新建线程、是否有大量 `WAITING`/`TIMED_WAITING` 线程堆积。
- 检查 `-Xss` 是否过大；Linux 上线程栈默认 1 MB 虚拟地址空间，但实际驻留按需；虚拟线程（Project Loom）默认轻量但也不能替代对平台线程池的管理。
- 检查系统限制：`ulimit -u`、`/proc/sys/kernel/threads-max`、容器 `pids.max`、`vm.max_map_count` 等；容器里线程数限制常被忽略。
- Thread Javadoc 说明：更小的栈大小可能允许并发更多线程而不抛出 OOM；更大的栈可支持更深的递归，`stackSize` 只是平台相关的提示。

## 8 内存泄漏的证据链

### 8.1 什么算泄漏

Java 的「内存泄漏」通常不是内存丢失，而是**本应被回收的对象仍然强可达**：某个长寿命对象（静态集合、缓存、线程、类加载器、监听器注册表、`ThreadLocal`、`ThreadLocalMap` 等）持续持有对短命对象的引用，导致 GC 无法回收，堆中存活集随时间增长。官方《Troubleshooting Memory Leaks》给出的判定主线是：**在稳定负载和稳态之后，观察 Full GC 后的 live set（Java 堆或 Metaspace 使用量）是否持续增长**。

```mermaid
flowchart LR
    A["监控指标：GC 后 used / live set 持续上升"] --> B["GC 日志确认 Full GC 后 used 不降"]
    B --> C["jcmd GC.class_histogram 看大头类"]
    C --> D["生成 heap dump：jcmd GC.heap_dump 或 jmap -dump"]
    D --> E["MAT / JMC 分析：Dominator Tree、Histogram、Leak Suspects、GC Roots 路径"]
    E --> F["定位持有者：静态集合 / 缓存无界 / ThreadLocal / 监听器 / ClassLoader"]
    F --> G["修复并复测：加入容量或 TTL、关闭资源、消除静态引用"]
    G --> H["回归：GC 后 used 曲线企稳，压测后回落"]

    classDef metric fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef action fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef risk fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef tool fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class A,B,C metric
    class D,E tool
    class F,G,H action
```

### 8.2 证据采集：从轻到重

1. **GC 日志**：`-Xlog:gc*` 或官方示例 `-Xlog:gc*,gc+phases=debug:gc.log`。看 Full GC 前后占用、是否频繁 Full GC、老年代/堆使用是否单调上升。
2. **类直方图（heap histogram）**：`jcmd <pid> GC.class_histogram` 或 `jmap -histo:live <pid>`。关注实例数量与总字节数排名靠前的类，常见异常项是业务 DTO、`byte[]`、`char[]`、`HashMap$Node`、`ConcurrentHashMap$Node`、集合类。`jcmd` 的 `GC.class_histogram` 默认会先触发一次 Full GC（可用 `help GC.class_histogram` 查看选项），因此更接近存活对象统计。
3. **堆转储（heap dump）**：
   - 运行时：`jcmd <pid> GC.heap_dump filename=/path/heap.hprof`（`%p` 可替换 PID），或 `jmap -dump:format=b,file=heap.hprof <pid>`。
   - 崩溃/OOM 时：启动加 `-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/path/`（默认生成当前目录 `java_pid<pid>.hprof`），只在 Java 堆耗尽时自动触发。
   - 事后从 core 提取：`jhsdb jmap --histo --exe <java> --core <core>`（官方 Memory Leaks 文档给出用于 histogram 的路径）。
4. **分析**：Eclipse MAT 是官方文档提到的 Java heap analyzer，可计算 retained size、找阻止 GC 回收的对象、自动生成 leak suspects 报告；JMC、JProfiler/YourKit 等也能分析。分析顺序一般先看 Leak Suspects / Dominator Tree 找最大 retained size 的对象，再沿 GC Roots 的最短路径找持有者。
5. **ClassLoader 统计**：`jcmd <pid> VM.classloader_stats`、`jmap -clstats`、`jcmd VM.metaspace`，辅助 Metaspace 与类加载器泄漏。
6. **NMT**：堆外内存怀疑时开启 `-XX:NativeMemoryTracking=summary`（或 `detail`），早期 `jcmd <pid> VM.native_memory baseline`，之后 `jcmd <pid> VM.native_memory summary.diff` / `detail.diff`。官方说明 NMT 会带来约 **5% 到 10% 的 JVM 性能下降**，并且每个 malloc 增加 2 个机器字的头，NMT 自身内存也被跟踪，因此主要用于问题定位而不是长期常开。
7. **JFR**：JFR 的 `Heap Statistics`、`Old Object Sample` 可提供分配时间、分配栈与 GC Roots 路径，但 Heap Statistics 默认关闭，开启会在记录开始和结束时触发 old GC，额外增加停顿；延迟敏感环境不要随意开启。默认 `default.jfc` 低开销，`profile.jfc` 有更多数据但开销更高，可能触发 GC。

### 8.3 常见泄漏模式与边界

- **静态集合/无界缓存**：静态 `Map` 只增不删，key 是请求 ID、用户对象或大字符串。治理方式是容量上限、TTL、LRU/弱引用；用堆转储可以直接看到该 Map 的大小与增长趋势。
- **ThreadLocal**：线程池中的线程长期存活，`ThreadLocal.set` 后未 `remove` 会让值随线程活着；`ThreadLocalMap` 的 key 是弱引用但 value 是强引用，key 被回收后 value 仍可能占用内存直到后续清理逻辑执行。常见修复是 `try/finally` 中 `remove()`。
- **监听器/回调注册未注销**：事件总线、MBean、NIO selector 注册的 listener 被全局容器持有。
- **ClassLoader 泄漏**：热部署、Spring Boot DevTools 重启、脚本引擎加载类时，旧 ClassLoader 被静态线程或框架缓存引用，导致类元数据、静态变量和关联对象都不释放；表现为 Metaspace 与 `Compressed class space` 增长、`ClassLoader` 实例增多。
- **连接/流/直接缓冲未释放**：JDBC 连接、InputStream/OutputStream、NIO Channel、DirectByteBuffer、Netty ByteBuf 未 close/release。
- **finalizer 与 Cleaner**：大量依赖 finalize 的对象可能造成 finalizer 队列堆积，官方 Memory Leaks 文档确认这也是 heap OOM 的一个可能原因；应使用 try-with-resources / Cleaner 替代 finalizer。
- **「操作系统的内存没还」不等于 Java 泄漏**：JVM 归还内存到操作系统的行为因收集器与参数而异（例如 G1/ZGC 的 uncommit、`MaxHeapFreeRatio`）；容器 RSS 高也可能只是堆外内存或页面缓存。判断泄漏要看 Full GC 后的 live set 与 NMT 分类趋势，而不是看进程 RSS 单点值。

## 9 CPU 飙高与热点线程定位

### 9.1 先区分「JVM 进程高」与「整机高」

CPU 飙高可能是某个 Java 线程死循环/高频计算（本机 `TuneDemo cpu` 两个自旋线程一度让进程占用约 200% CPU），也可能是 GC 线程持续回收、JIT 编译线程、JNI 本地库、其他进程抢占，或者容器 CPU 配额不足/被限流。定位顺序：

```mermaid
flowchart TD
    A["CPU 告警"] --> B["进程级：top / ps 看 java 进程 CPU 与整机 CPU"]
    B --> C{"整机高但 JVM 不高？"}
    C -- "是" --> O["排查其他进程、容器宿主、CPU 配额/限流"]
    C -- "否" --> D["线程级：top -H -p pid / ps -L 找高 CPU 的 tid"]
    D --> E["tid 转十六进制（printf %x）：在 Thread.print 中定位同名线程栈"]
    E --> F{"高 CPU 线程类型？"}
    F -- "GC 线程" --> G["看 GC 日志与 jstat：是否频繁 GC / 回收不动"]
    F -- "业务线程" --> H["看栈顶方法：忙循环、正则、序列化、加密、死锁自旋"]
    F -- "JIT/VM 线程" --> I["排查代码缓存、编译队列、日志/JNI"]
    H --> J["JFR 采样 Hot Methods 与调用树确认热点"]
    G --> J
    J --> K["修复代码或调整容量，复测 CPU 与延迟"]

    classDef metric fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef action fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef tool fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef risk fill:#ffebee,stroke:#c62828,color:#b71c1c
    class A,B,D,E metric
    class F,G,H,I,J,K action
    class C,O tool
```

### 9.2 线程级定位步骤

Linux 上的经典流程：

```bash
# 1. 找到 Java 进程 PID
jps -lvm
# 或 ps -ef | grep java

# 2. 找进程中 CPU 最高的线程
top -H -p <pid>                 # 记下 TID（十进制）
ps -L -p <pid> -o tid,pcpu,comm --sort=-pcpu

# 3. 将 TID 转为十六进制（nid）
printf '%x\n' <tid>

# 4. 抓线程转储并搜索 nid
jcmd <pid> Thread.print > /tmp/thread.txt
jstack -l <pid> > /tmp/thread.txt
grep -n "nid=0x<hex>" /tmp/thread.txt -A 30
```

注意 `jstack`/`jcmd Thread.print` 中的 Java 线程 ID `nid` 是十六进制；操作系统 TID 是十进制，必须换算。若是虚拟线程，平台线程转储可能看不到虚拟线程栈，需要相应工具与 JFR 中的虚拟线程事件；本机演示针对平台线程。

本机实测：`TuneDemo cpu` 启动两个自旋线程 `hot-1`、`hot-2` 后，`ps -L` 显示一个 java 线程 `pcpu=200` 左右；`jcmd <pid> JFR.start name=cpu duration=3s filename=/tmp/jvm-run/cpu.jfr settings=profile` 后用 `jfr view hot-methods /tmp/jvm-run/cpu.jfr`，输出 `TuneDemo.lambda$cpu$0() 592 100.00%`，与线程栈顶一致。这个例子说明 JFR 可以直接给出热点方法聚合结果，而不必手工对齐每个线程。

### 9.3 JFR 在 CPU 定位中的作用

官方《Troubleshoot Performance Issues Using JFR》指出：

- 固定时长的 profiling 记录对多数应用开销 **小于 2%**；标准连续记录通常没有明显或可测量的性能影响。但 Heap Statistics 默认关闭，打开会在开始和结束触发 old GC，延迟敏感环境不要开。
- 导致线程停顿（thread-stalling）的事件包括 `jdk.FileRead`、`jdk.FileWrite`、`jdk.SocketRead`、`jdk.SocketWrite`、`jdk.JavaErrorThrow`、`jdk.JavaExceptionThrow`、`jdk.JavaMonitorEnter`、`jdk.JavaMonitorWait`、`jdk.ThreadStart`、`jdk.ThreadEnd`、`jdk.ThreadSleep`、`jdk.ThreadPark`；默认多数只记录超过 20 ms 的事件，可调阈值。
- CPU 分析看 `jdk.CPULoad`（JVM 与整机）、`jdk.ThreadCPULoad`、Hot Methods、Call Tree。`jdk.ThreadCPULoad` 基于采样，只能看到运行中的线程，样本少时不够准确。如果 JVM CPU 低而整机 CPU 高，要排查其他进程或外部负载。
- 用 `jfr print`、`jfr view hot-methods` 等命令选择 Recording 分析；JMC 提供 Automated Analysis Results、Java Application、Threads、Memory、Method Profiling、JVM Internals、Environment 等视图。

### 9.4 常见高 CPU 原因

- **业务代码忙等/死循环**：栈顶停在业务方法、`Thread.onSpinWait()`、自旋锁或无限重试；检查条件变量、退出条件与阻塞队列使用。
- **GC 线程高**：`jstat -gcutil` 显示 YGC/FGC 频繁或老年代接近满，GC 日志显示 `Pause Young`/`Pause Full` 密集；此时 CPU 高是内存问题的表现，应回到第 7、8 章处理堆与泄漏，而不是只降 GC 线程数。
- **锁竞争与上下文切换**：大量 `BLOCKED` 线程或 `Unsafe.park`，往往 CPU 未必高但延迟高；JFR 的 `jdk.JavaMonitorEnter` 可找到争用锁。
- **线程过多**：大量线程上下文切换消耗 CPU；`vmstat`、`pidstat -w -t`、`Thread.print` 线程计数与状态分布可判断。
- **JNI/本地库**：JFR 采样可能只看到 native 帧或 `Unsafe`，需要 native 工具/perf 与本地库日志。
- **容器 CPU 限流**：`cpu.max`/`cpu.stat` 的 throttling 指标上升时，JVM 看似「跑不满」但延迟升高；JFR 的 `container-cpu-throttling`、`cpu-load` 视图可辅助确认（本机 `jfr view --help` 可见这些视图）。

## 10 死锁、挂起与线程转储

### 10.1 线程转储能回答什么

线程转储（thread dump）是所有 Java 线程的栈快照，包含线程名、ID、状态、栈帧（完整类名、方法名、字节码索引、行号）、锁信息（`-l` 或 `-e` 可显示更多锁）。官方《Diagnostic Tools》说明：

- 触发方式：Linux 上 `Ctrl+\` 或 `kill -QUIT <pid>` 触发 Control+Break 处理器；Windows 上 Control+Break；也可用 `jcmd <pid> Thread.print`（支持 `-l`、`-e`）、`jstack -l <pid>`。
- Control+Break 处理器不会终止应用；Java 层死锁检测会输出 `Found one Java-level deadlock` 和涉及线程栈；`-XX:+PrintConcurrentLocks` 额外输出并发锁；`-XX:+PrintClassHistogram` 会生成类直方图。
- 线程状态包括 `NEW`、`RUNNABLE`、`BLOCKED`、`WAITING`、`TIMED_WAITING`、`TERMINATED`。

### 10.2 线程状态与常见栈的读法

```mermaid
flowchart LR
    R["RUNNABLE：执行中或等待 CPU / 本地调用"] --> B["BLOCKED：等待进入 synchronized 监视器锁"]
    R --> W["WAITING：Object.wait / join / LockSupport.park"]
    R --> T["TIMED_WAITING：sleep / wait(timeout) / parkNanos"]
    B --> R
    W --> R
    T --> R

    classDef metric fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef action fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef risk fill:#ffebee,stroke:#c62828,color:#b71c1c
    class R metric
    class W,T action
    class B risk
```

读线程转储的经验：

- **先看线程数与状态分布**：几百个 `WAITING` 可能来自正常线程池闲置，也可能来自下游连接池耗尽；要结合线程名（如 `http-nio-8080-exec-*`、`pool-1-thread-*`）与业务并发设置。
- **看栈顶**：`TIMED_WAITING (sleeping)` 是休眠；`WAITING (parking)` 常见于 `LockSupport.park`/AQS；`BLOCKED (on object monitor)` 可能是锁竞争；`RUNNABLE` 的栈顶在 socket read 也可能是阻塞 IO（取决于实现与原生状态）。
- **多次采样**：一次线程转储只是一个瞬间。要判断「卡住」还是「慢」，间隔几秒抓 2 到 3 次，比较同一线程栈是否不变；如果每次都在同一位置才是持续阻塞，频繁变化可能是正常执行。
- **死锁检测只覆盖 Java 层**：`Found one Java-level deadlock` 是 JVM 对 `synchronized`/`ReentrantLock` 的检测；JNI、数据库锁、外部资源死锁需要额外证据。

### 10.3 死锁复现与输出

本机用 `TuneDemo deadlock` 两个线程以相反顺序持有两把对象锁，`jcmd <pid> Thread.print` 输出：

```text
Found one Java-level deadlock:
=============================
"deadlock-A":
  waiting to lock monitor 0x00007fbaec0016c0 (object 0x00000000ffdd8ac0, a java.lang.Object),
  which is held by "deadlock-B"
"deadlock-B":
  waiting to lock monitor 0x00007fbae0001100 (object 0x00000000ffdd8ab0, a java.lang.Object),
  which is held by "deadlock-A"

Java stack information for the threads listed above:
===================================================
...
```

定位到 `waiting to lock` 与 `locked` 链后，修复方向是统一锁顺序、避免嵌套锁、使用带超时的锁（`tryLock(timeout)`）并确保失败可恢复；不要用 `Thread.stop` 等废弃机制。

### 10.4 挂起（hung）与锁竞争排查

- **请求线程全部等待**：看线程池线程栈是否都停在某个下游调用（`SocketRead`、HTTP client）、数据库连接获取、`synchronized` 锁或 `ReentrantLock`。JFR 的 `jdk.JavaMonitorWait` 事件可以列出争用锁与等待栈，`jdk.SocketRead`/`jdk.SocketWrite`/`jdk.FileRead`/`jdk.FileWrite` 可定位 I/O 瓶颈。
- **线程池耗尽**：核心线程都在等下游，队列无界导致请求堆积；线程转储中线程名和栈可以确认，JFR 与监控有队列长度、活跃线程数。
- **进程挂起但无 Java 死锁**：可能是 safepoint 操作（GC、偏向锁撤销在旧版本、类重定义、dump heap）长时间停顿；`-Xlog:safepoint=info` 可看安全点等待；也可能是 JNI 阻塞或容器 CPU 完全被耗尽。
- **标准排查材料**：官方《Prepare Java for Troubleshooting》建议挂起时收集多次 `jcmd <pid> Thread.print`、dump Flight Recording、必要时强制生成 core file；准备阶段启用 `-XX:+HeapDumpOnOutOfMemoryError`、持续 JFR、`-Xlog:gc*` 轮转日志、启用 core `ulimit -c unlimited`、记录 JVM 版本与 flags、开启 JMX 远程监控等。

### 10.5 线程转储工具的注意点

- `jstack`、`jmap`、`jinfo` 在 Java 25 手册中被标记为 **experimental/unsupported**，官方建议优先使用 `jcmd` 对应命令；`jcmd` 的 `Thread.print` 对应线程栈，`GC.heap_dump` 对应堆转储，`VM.flags` 对应 flag 查询。
- `jcmd` 需要与目标 JVM 同机、同有效用户（effective uid/gid）；容器/多实例环境中要进入目标进程的命名空间或用编排侧工具（如 `kubectl exec`）执行。
- 抓线程转储前可先 `jcmd <pid> Thread.print -l` 保留锁信息；做死锁分析时不要只截取几十行，应保留完整输出并用工具或脚本搜索 `Found one Java-level deadlock`、`BLOCKED`、`waiting to lock`。

## 11 诊断工具链：JDK 工具、JFR 与 Arthas

### 11.1 工具地图

| 工具 | 作用 | 关键用法 | 注意点 |
|---|---|---|---|
| `jps` | 列出有权限的 HotSpot JVM | `jps -lvm` | experimental，只列 instrumented HotSpot JVM；不要脚本解析输出 |
| `jstat` | JVM 统计（GC、类加载、编译） | `jstat -gcutil -t <pid> 1000 10`、`-gc`、`-gccause`、`-gcmetacapacity` | experimental；列名与含义随版本可能变化 |
| `jcmd` | 统一诊断命令行 | `help`、`GC.heap_info`、`GC.class_histogram`、`GC.heap_dump`、`Thread.print`、`VM.flags`、`VM.native_memory`、`JFR.*` | 同机同用户；优先于 jstack/jmap/jinfo |
| `jstack` | 线程栈 | `jstack -l <pid>` | experimental；-l 输出锁信息；可 `c++filt` 处理 C++ 符号 |
| `jmap` | 直方图、堆转储、类加载器统计 | `jmap -histo:live <pid>`、`-dump:format=b,file=... <pid>`、`-clstats <pid>` | experimental；`-histo:live` 会触发 Full GC 前先查看影响 |
| `jinfo` | 查看/修改 flag 与系统属性 | `jinfo -flags <pid>`、`-flag <name>`、`-sysprops <pid>` | experimental；不是所有 flag 都支持运行时修改 |
| `jfr` | JFR 记录的打印/汇总/视图 | `jfr summary`、`jfr view gc-pauses file`、`jfr view hot-methods file`、`jfr print` | JDK 自带；视图名称随版本变化，先 `jfr view --help` |
| JFR（`-XX:StartFlightRecording` / `jcmd JFR.start`） | 低开销运行时事件记录 | 见 11.3 | Heap Statistics 默认关闭，打开会触发 old GC |
| JConsole / JMC | JMX 监控与图形分析 | JConsole attach、JMC 分析 JFR | JMC 不在标准 JDK 内，需单独获取 |
| Eclipse MAT | 堆转储分析 | 打开 `.hprof`、Dominator Tree、Leak Suspects | 分析大 dump 需足够内存 |
| Arthas | 在线诊断（阿里开源） | `arthas-boot.jar` attach，命令见 11.5 | 需具备 attach 权限；原生库/虚拟线程等细节以官方文档为准 |
| NMT | JVM 内部 native 内存跟踪 | `-XX:NativeMemoryTracking=summary` + `jcmd VM.native_memory` | 约 5% 到 10% 性能下降，不跟踪 JVM 外 native 内存 |
| `jhsdb` | 从 core/进程读取 JVM 信息 | `jhsdb jmap --histo --exe ... --core ...` | 需要匹配的可执行文件与 core |

### 11.2 jcmd 常用命令速查

`jcmd <pid> help` 会列出当前版本支持的全部诊断命令，以下为常用项：

```text
jcmd                          # 列出 Java 进程
jcmd <pid> VM.version         # JVM 版本与厂商
jcmd <pid> VM.flags           # 所有生效 flags（含默认/ergonomic）
jcmd <pid> VM.command_line    # 启动参数
jcmd <pid> VM.uptime          # 运行时间
jcmd <pid> VM.system_properties
jcmd <pid> VM.info            # 系统与 JVM 综合信息
jcmd <pid> GC.heap_info       # 堆使用概况（G1 会输出 region 分布）
jcmd <pid> GC.class_histogram # 类直方图（默认会请求 Full GC）
jcmd <pid> GC.heap_dump filename=/tmp/heap.hprof   # 生成堆转储
jcmd <pid> GC.run             # 触发 Full GC（仅用于诊断/触发统计，不等同调优）
jcmd <pid> Thread.print -l    # 线程栈与锁
jcmd <pid> VM.metaspace       # Metaspace / class space 详情
jcmd <pid> VM.classloader_stats
jcmd <pid> VM.native_memory summary       # NMT
jcmd <pid> VM.native_memory baseline
jcmd <pid> VM.native_memory summary.diff
jcmd <pid> VM.set_flag <flag> <value>     # 部分 manageable flag 可运行时修改
jcmd <pid> JFR.start name=rec duration=30s filename=/tmp/rec.jfr settings=profile
jcmd <pid> JFR.check
jcmd <pid> JFR.dump name=rec filename=/tmp/rec.jfr
jcmd <pid> JFR.stop name=rec
```

`jcmd` 的输出在脱敏或脚本化时要小心：`VM.system_properties`、`VM.command_line` 可能包含密码/密钥/JVM 参数，不要直接贴到公共渠道。

### 11.3 JFR 采集与查看

JFR（JDK Flight Recorder）是 JDK 内置的低开销事件记录机制，可以按固定时长或持续滚动收集 GC、线程、锁、文件/网络 I/O、异常、CPU 负载、原生内存使用等事件。

启动方式：

```text
# 启动固定时长记录（官方示例风格）
-XX:StartFlightRecording:delay=20s,duration=60s,name=myrecording,filename=/tmp/myrecording.jfr,settings=profile

# 启动连续滚动记录（保留最近 6 小时，仓库放 /tmp）
-XX:StartFlightRecording:disk=true,maxage=6h,settings=default -XX:FlightRecorderOptions=repository=/tmp

# 运行时对已运行进程启动
jcmd <pid> JFR.start name=profile duration=4s filename=/tmp/profile.jfr settings=profile
```

`-XX:StartFlightRecording` 等价于 `jcmd JFR.start`；常用参数包括 `delay`、`disk`（默认 true）、`dumponexit`（默认 false，若为 true 进程退出时转储）、`duration`（`0s` 表示持续）、`filename`、`maxage`、`maxsize`、`name`、`path-to-gc-roots`、`settings`（`default` / `profile` 等）。`jcmd JFR.start` 与 `JFR.dump`/`JFR.stop` 配合可以在问题窗口手动抓取。

查看：

```text
jfr summary /tmp/rec.jfr
jfr view gc-pauses /tmp/rec.jfr
jfr view hot-methods /tmp/rec.jfr
jfr view types /tmp/rec.jfr
jfr print --events jdk.GCPhasePause --stack-depth 20 /tmp/rec.jfr
```

本机 10 秒 `alloc` 运行生成的 JFR 中，`jfr summary` 显示 Duration 10s、Chunks 3、事件类型涵盖 `jdk.GCPhaseParallel`、`jdk.GCPhasePauseLevel1`、`jdk.NativeMemoryUsage`、`jdk.TenuringDistribution` 等；`jfr view gc-pauses` 汇总了总停顿时间、次数、最小/中位/平均/p99 等（本机某次输出 P90/P95 数值看起来异常，引用时以实际观察为准，不把这一项当稳定指标）。JFR 视图名称随 JDK 版本变化，应先 `jfr view --help` 查看可用列表。

JFR 的两个重要边界（官方《Diagnostic Tools》与《Troubleshoot Performance Issues Using JFR》）：

- `default.jfc` 是低开销默认配置；`profile.jfc` 采集更多数据、开销更高，可能触发 GC。固定时长 profiling 记录多数应用开销小于 2%，但仍应在生产灰度验证。
- 连续记录是全局环形缓冲，空间满时丢弃最旧数据；默认模板不采集 heap statistics 与 allocation profiling；`path-to-gc-roots=true` 的开销可能相当于一次 Full GC。

### 11.4 JDK 工具输出的典型样例

本机对一个运行中的 `TuneDemo`（`-Xms64m -Xmx64m -XX:NativeMemoryTracking=summary`）实测：

```text
$ jps -lvm
649972 TuneDemo alloc -Xms64m -Xmx64m ... -XX:NativeMemoryTracking=summary ...

$ jcmd 649972 VM.version
OpenJDK 64-Bit Server VM version 25.0.4.1+1-LTS
JDK 25.0.4.1

$ jcmd 649972 GC.heap_info
garbage-first heap   total reserved 65536K, committed 65536K, used 6937K [...]
 region size 1024K, 4 young (4096K), 1 survivors (1024K)

$ jcmd 649972 Thread.print
"main" ... java.lang.Thread.State: TIMED_WAITING (sleeping)
    at java.lang.Thread.sleep(java.base@25.0.4.1/Native Method)
    at TuneDemo.alloc(TuneDemo.java:...)

$ jstat -gcutil 649972 500 3
  S0     S1     E      O      M     CCS    YGC     YGCT    FGC    FGCT    CGC    CGCT     GCT
  -      0.39   2.70   14.51  94.76  80.21  49      0.021   0      0.000   0      0.000    0.021

$ jcmd 649972 GC.class_histogram
 num     #instances         #bytes  class name (module)
-------------------------------------------------------
   1:        17824        1080360  [B (java.base@25.0.4.1)
   2:        16828         403872  java.lang.String (java.base@25.0.4.1)
   3:         2444         318864  java.lang.Class (java.base@25.0.4.1)
   ...

$ jcmd 649972 VM.native_memory baseline
Baseline taken

$ jcmd 649972 VM.native_memory summary.diff
Native Memory Tracking:
Total: reserved=1556982KB -14531KB, committed=183006KB -12271KB
-                 Java Heap (reserved=65536KB, committed=65536KB)
-                     Class (reserved=...KB, committed=...KB) (classes #2037 +68)
-                    Thread (reserved=...KB, committed=...KB)
-                      Code (reserved=...KB, committed=...KB)
-                        GC (reserved=...KB, committed=...KB)
...
```

这里 `jstat -gcutil` 的 `M=94.76` 是 Metaspace 已使用百分比（不是 OOM 指示），`CCS=80.21` 是压缩类空间使用率；不同 JDK 输出列可能与版本略有差异，脚本解析要谨慎。`GC.heap_info` 显示的 `garbage-first heap`、`region size 1024K` 与启动时 `G1HeapRegionSize=1048576` 吻合。

### 11.5 Arthas 的定位与常用能力

Arthas 是阿里开源的 Java 诊断工具，官方 README 描述它可在不修改代码、不重启服务的前提下排查生产问题，以观察者身份工作；4.x 支持 JDK 8 及以上（包括 JDK 17、21、25）。启动方式是下载 `arthas-boot.jar` 后用 `java -jar arthas-boot.jar` attach 到目标进程，或用 `as.sh`。官方 README 与命令文档给出的常用能力包括：

- `dashboard`：系统与 JVM 概览（线程、内存、GC 等）。
- `thread -n 3`：按 CPU 使用率列出最忙的前几个线程及栈，用于快速定位高 CPU 线程。
- `jvm`：JVM 信息与诊断指标。
- `memory`、`heapdump`：内存与堆转储相关诊断；具体参数以官方命令页为准。
- `trace`、`watch`、`stack`、`monitor`、`tt`：方法耗时追踪、调用观测、调用栈、调用统计、方法调用现场记录；适合定位「某个方法慢/入参异常」而不是全局 GC 问题。
- `jad`、`mc`、`retransform`、`sc`、`classloader`：反编译、内存编译、重转换、类搜索与 ClassLoader 统计，辅助动态类与 jar 冲突排查。
- `profiler start` / `profiler stop`：基于 async-profiler 的火焰图采样。
- `vmtool --action getInstances --className java.lang.String --limit 10`：从堆中取指定类的实例（官方 README 示例）。

Arthas 适合在无法重启、需要在线观测方法行为的场景补充 `jcmd`/JFR；但它本身会 attach JVM 并通过字节码增强实现部分命令（如 `trace`/`watch`），对性能敏感的服务应控制增强范围与时长，并在预发验证。Arthas 的官方文档入口为 `https://arthas.aliyun.com/doc/en` 与 GitHub 仓库 README；命令细节以对应版本文档为准。

### 11.6 排障前准备清单

官方《Prepare Java for Troubleshooting》给出的准备项可以直接作为服务上线规范：

1. 使用最新的 Java SE 版本（避免已知 bug）。
2. 启用 core 文件（Linux 常见 `ulimit -c unlimited`，注意 core 可能占很大磁盘）。
3. JVM 启动加 `-XX:+HeapDumpOnOutOfMemoryError`（无运行时开销，适合生产常备）并配置 `-XX:HeapDumpPath` 到独立磁盘与备份目录。
4. 持续 JFR 记录（低开销模板）或至少能在问题发生时立即 `jcmd JFR.start`。
5. 开启 `-Xlog:gc*` 并写独立文件、配置轮转。
6. 记录 JVM 版本与 flags（`java -version`、`-XX:+PrintFlagsFinal`、`-XX:+PrintCommandLineFlags`），便于版本对比。
7. 配置 JMX 远程监控（`com.sun.management.jmxremote.port=<port>`），文档称其无额外开销；注意只在内网/认证保护下开放。
8. 日志框架分级与轮转配置正确，避免故障时日志本身打满磁盘或阻塞应用。
9. 准备 `-XX:ErrorFile=<path>` 指定 fatal error log 位置（默认工作目录 `hs_err_pid<pid>.log`）；`-XX:OnError` 可在不可恢复错误时执行命令（如收集 core），`-XX:+ShowMessageBoxOnError` 可让进程在崩溃时暂停等待调试器（图形环境/测试环境）。
10. 明确采集与脱敏流程：线程转储、堆转储、JFR、`VM.system_properties` 可能包含敏感信息。

## 12 综合排查流程与本机实测

### 12.1 一个完整案例：延迟告警到根因

假设某服务接口 p99 升高、容器偶发 OOM Kill，排查可以按如下顺序推进：

```mermaid
flowchart TD
    A["告警：p99 升高 + 偶发退出码 137"] --> B["对齐时间线：GC 日志、应用日志、容器事件、CPU 监控"]
    B --> C["GC 日志：是否有 Full GC / 长停顿 / 回收后 used 高"]
    C --> D{"GC 正常？"}
    D -- "正常" --> E["查非 GC：JFR 线程停顿事件、锁、Socket/File I/O、下游"]
    D -- "异常" --> F["jstat -gcutil / GC.heap_info 看实时趋势"]
    F --> G{"Full 后 used 持续升？"}
    G -- "是" --> H["class_histogram + heap dump + MAT 找持有者"]
    G -- "否" --> I["看容器内存：NMT / RSS / Direct / 线程 / Metaspace"]
    I --> J{"堆外哪块增长？"}
    J -- "Direct/线程/Metaspace/Code" --> K["对应缓冲区/线程数/类加载器排查"]
    J -- "都不明显但 RSS 高" --> L["pmap / native 库 / 容器缓存 / THP；NMT 不覆盖 JVM 外"]
    H --> M["修代码或配置，复测 GC 与内存曲线"]
    K --> M
    L --> M
    E --> N["按 JFR 热点与调用树修锁/IO/线程池"]
    N --> M

    classDef metric fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef action fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef tool fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef risk fill:#ffebee,stroke:#c62828,color:#b71c1c
    class A,B,C,F,H,I,J,K,L,E,N,M metric
    class D,G risk
```

真正的根因通常落在三类之一：**泄漏**（持有链未释放）、**容量配置**（堆/堆外/线程数/容器 limit 不匹配）、**非 GC 延迟**（锁、I/O、下游或线程池耗尽）。收集器选择与参数调优只在确认是 GC 停顿问题且不是泄漏/容量问题时才进入。

### 12.2 本机实测：正常分配

环境：OpenJDK Temurin 25.0.4.1+1-LTS，22 vCPU，约 31 GB 内存。示例程序为 `/tmp/jvm-run/TuneDemo.java`（不进入知识库）；`alloc` 模式在 10 秒内循环分配 16 KB 临时对象，最终保留一个 4 MB 数组；`leak` 模式不断向静态 `ArrayList` 添加 1 MB 数组；`direct` 模式不断 `ByteBuffer.allocateDirect(1MB)`；`cpu` 模式启动两个自旋线程；`deadlock` 模式构造两线程反向加锁。

正常分配命令与日志抽样：

```bash
java -XX:+UseG1GC -Xms64m -Xmx64m \
  -Xlog:gc*:file=/tmp/jvm-run/gc-g1.log:time,uptime,level,tags:filecount=0 \
  -cp out TuneDemo alloc
```

日志 689 行，开头初始化信息包含：

```text
[gc,init] CardTable entry size: 512
[gc] Using G1
Version: 25.0.4.1+1-LTS (release)
CPUs: 22 total, 22 available
Memory: 31435M
Compressed Oops: Enabled (32-bit)
Heap Region Size: 1M
Heap Min Capacity: 64M
Heap Initial Capacity: 64M
Heap Max Capacity: 64M
Pre-touch: Disabled
Parallel Workers: 16
Concurrent Workers: 4
Concurrent Refinement Workers: 16
Periodic GC: Disabled
```

中途抽样：

```text
GC(0) Pause Young (Normal) (G1 Evacuation Pause) 35M->1M(64M) 1.626ms
GC(1) Pause Young (Normal) (G1 Evacuation Pause) 30M->1M(64M) 0.740ms
GC(2) Pause Young (Normal) (G1 Evacuation Pause) 37M->1M(64M) 0.761ms
GC(3) Pause Young (Normal) (G1 Evacuation Pause) 38M->1M(64M) 0.499ms
```

结尾统计：

```text
GC(46) Pause Young (Normal) (G1 Evacuation Pause) 38M->1M(64M) 0.228ms
[gc,cpu] GC(46) User=0.00s Sys=0.00s Real=0.00s
garbage-first heap total reserved 65536K, committed 65536K, used 16701K
region size 1024K, 11 young (11264K), 1 survivors (1024K)
Metaspace used 440K, committed 640K, reserved 1114112K
class space used 29K, committed 128K, reserved 1048576K
```

观察点：64 MB 小堆下 region 为 1 MB；GC 大量发生但每次回收后 used 回到约 1 MB，属于正常短命对象分配；`User/Sys/Real=0.00s` 是日志微秒级耗时的秒级显示；`Metaspace reserved 1114112K` 是地址空间预留，不是实际占用。

### 12.3 本机实测：泄漏与 Full GC

```bash
java -Xms64m -Xmx64m \
  -Xlog:gc:file=/tmp/jvm-run/gc-leak.log:time,uptime,level,tags:filecount=0 \
  -cp out TuneDemo leak
```

日志共 26 行（到 OOM 结束），关键行见 4.3 节。补充事实：`leak` 模式每次保留 1 MB 数组，在 64 MB 堆、1 MB region 下属于 humongous 分配，所以日志带 `G1 Humongous Allocation`，并较快出现 `Evacuation Failure: Allocation` 与 `Pause Full (G1 Compaction Pause)`；多次 Full 后 `63M->63M` 不下降，最后 OOM。这个实验同时演示了 humongous 分配、疏散失败与 Full GC，但不能代表所有泄漏形态（普通老年代对象泄漏通常先缓慢增长再触发空间回收阶段）。

堆转储实测：

```bash
java -Xmx48m -XX:+HeapDumpOnOutOfMemoryError \
  -XX:HeapDumpPath=/tmp/jvm-run/heap.hprof \
  -cp out TuneDemo leak
```

输出包含：

```text
java.lang.OutOfMemoryError: Java heap space
Dumping heap to /tmp/jvm-run/heap.hprof ...
Heap dump file created [28125770 bytes in 0.018 secs]
```

堆转储约 27 MB，异常栈顶位于 `TuneDemo.leak` 添加 1 MB 数组处。注意 `-Xmx32m` 的小堆下曾出现 `OutOfMemoryError thrown from the UncaughtExceptionHandler`，属于错误处理路径再次分配失败的现象，不是通用输出样例。

直接内存实测：

```bash
java -Xmx32m -XX:MaxDirectMemorySize=32m -cp out TuneDemo direct
```

输出：

```text
Direct OOM after 32 MB: Cannot reserve 1048576 bytes of direct buffer memory (allocated: 33554432, limit: 33554432)
```

元空间实验说明：用 `-Xmx32m -XX:MaxMetaspaceSize=16m` 运行 `TuneDemo leak` 时先发生了 `Java heap space`，没有独立复现 Metaspace OOM；因此本篇关于 Metaspace / Compressed class space OOM 的机制依据官方文档，不声称本机已复现。实时采集 Metaspace 时曾因 `cd ... && java ... &` 得到的是子 shell PID，`jcmd` 报 `AttachNotSupportedException`；这属于实验脚本问题，实际排查中应确保拿到真正的 Java 进程 PID（`jps -lvm` 或 `pgrep -f` 配合核验）。

### 12.4 本机实测：JFR、死锁与高 CPU

- 运行 `TuneDemo alloc` 并附加 `-XX:StartFlightRecording=name=svc,dumponexit=true,filename=/tmp/jvm-run/svc.jfr,settings=default`，进程退出后 `jfr summary /tmp/jvm-run/svc.jfr` 显示 JFR Version 2.1、Chunks 3、Duration 10s，以及大量 `jdk.GCPhaseParallel`、`jdk.GCPhasePauseLevel1`、`jdk.NativeMemoryUsage`、`jdk.TenuringDistribution` 等事件；`jfr view gc-pauses` 给出 50 次停顿、总停顿约 27.9 ms、平均约 0.558 ms、P99 约 6.97 ms（数值随运行变化）。
- 在线 `jcmd <pid> JFR.start name=profile duration=4s filename=/tmp/jvm-run/profile.jfr settings=profile` 返回 `Started recording 2. The result will be written to: ...`，说明可以在不重启服务的情况下抓取固定时长记录。
- 死锁：`TuneDemo deadlock` 运行后 `jcmd <pid> Thread.print` 检测到 `Found one Java-level deadlock` 并打印两线程互相等待的 monitor 地址与持有者。
- CPU 高：`TuneDemo cpu` 运行后 `ps -L -p <pid> -o tid,pcpu,comm --sort=-pcpu` 显示 java 线程约 200% CPU；`jcmd` 抓取 3 秒 `profile` 记录后 `jfr view hot-methods` 直接显示 `TuneDemo.lambda$cpu$0()` 占 100% 采样。

### 12.5 收集器切换矩阵实测

固定 `TuneDemo alloc`（10 秒分配）在 Temurin 25 上测试：

| 参数 | 结果 |
|---|---|
| `-XX:+UseSerialGC -Xms32m -Xmx32m` | 运行成功 |
| `-XX:+UseParallelGC -Xms32m -Xmx32m` | 运行成功 |
| `-XX:+UseG1GC -Xms32m -Xmx32m` | 运行成功 |
| `-XX:+UseShenandoahGC -Xms32m -Xmx32m` | 运行成功 |
| `-XX:+UseZGC -Xmx32m` | 本机启动失败（未核实具体原因） |
| `-XX:+UseZGC -Xms128m -Xmx128m` | 运行成功，输出 `allocated loops=17582000 retainedChunks=1` |

这些数字仅说明「在该环境该堆大小下能否启动并完成同负载」，不能直接横向比较各收集器的停顿或吞吐优劣：没有统一预热、未固定 GC 日志分析、且 32 MB 堆对现代服务端收集器的参数空间没有代表性。

## 13 常见误解与边界

### 13.1 参数类误解

- **「把 `-Xms` 和 `-Xmx` 设成一样就不会有 GC 调整问题」**：设相同确实避免扩缩带来的可预测性问题和部分系统调用停顿（G1 延迟调优也建议配合 `AlwaysPreTouch`），但它不会减少对象分配与回收；如果年轻代/存活集失控，频繁 GC 仍然存在。
- **「手动调 `-Xmn` 能让 G1 更稳定」**：G1 官方明确说固定年轻代会实际禁用停顿时间控制。G1 用 `G1NewSizePercent`/`G1MaxNewSizePercent` 控制范围而不是固定值。
- **「`-XX:MaxGCPauseMillis` 是硬上限」**：文档称它是目标（hint），不保证每次停顿都不超过；设置过小会让 G1 缩小年轻代、增加 GC 频率，可能降低吞吐甚至适得其反。
- **「`-XX:NewRatio=3` 表示老年代占 1/4」**：正好相反。官方定义 `NewRatio=3` 是 young:old = 1:3，年轻代占 1/4；`SurvivorRatio=6` 时每个 survivor 占年轻代 1/8，不是 1/7。
- **「`-XX:MaxDirectMemorySize=0` 表示禁止直接内存」**：本机 `PrintFlagsFinal` 显示默认 `MaxDirectMemorySize=0`，而 `java` 手册说明未设置该 flag 时由 JVM 自动选择分配大小；0 是 flag 的默认显示值，不代表不可分配。
- **「把 `-XX:+HeapDumpOnOutOfMemoryError` 打开就能抓到所有 OOM 的 dump」**：它只在 Java 堆耗尽导致的 OOM 时触发，不覆盖应用直接 `new OutOfMemoryError()`、native thread creation 失败、元空间或直接内存 OOM；这些需要对应诊断手段。
- **「JDK 25 的 ZGC 可以用 `-XX:+ZGenerational` 控制分代」**：JDK 24 起 ZGC 只有分代模式，该选项已移除；继续传会报无法识别。应以当前版本 `java -XX:+PrintFlagsFinal -version` 验证。
- **「`-Xlog:gc` 禁用其他所有日志」**：其他 tag 的默认 warning/error 仍会输出；要完全只保留目标日志，需要 `-Xlog:disable` 再显式启用。`-Xlog:gc+ref=debug` 与 `-Xlog:gc,ref=debug` 的 AND/OR 语义也不同。
- **「日志轮转默认会保留无限历史」**：不是，默认约 5 个轮转文件、目标 20 MB，需要显式配置 `filecount`、`filesize`；生产要放到独立磁盘并监控磁盘占用；`-Xlog:async` 可减轻日志 I/O 停顿但可能丢消息（默认 `drop`）。

### 13.2 诊断类误解

- **「Full GC 一次都不能有」**：偶发一次显式或外部触发可能可接受，但频繁 Full GC、尤其是 G1 的 `Pause Full (G1 Compaction Pause)` 且回收后占用不降，是需要调查的信号；不能简单把 Full GC 数当唯一健康指标。
- **「Java 堆没满，所以不是 JVM 内存问题」**：容器 OOM Kill 看的是进程 RSS 与 cgroup limit，Metaspace、直接内存、线程栈、Code Cache、GC 结构、native 库都可能超限；需要 NMT 与容器监控配合。
- **「NMT 显示正常就没有 native 泄漏」**：NMT 只跟踪 JVM 内部 native 内存，不跟踪 JNI 或外部 native 库的分配；此时需要 `pmap`、Valgrind、系统工具或本地库日志。
- **「`jmap -histo` 数字就是泄漏证据」**：直方图是某一刻的对象分布快照；需要结合长期趋势、Full GC 后 live set 变化、堆转储支配树与 GC Roots 路径判断，不能只看某类实例数量大就下结论（框架缓存、连接池等正常对象也可能很大）。
- **「JFR 是 profiling 工具、只能在测试用」**：JFR 设计目标就是低开销生产可用；默认连续记录通常影响很小，但 `Heap Statistics`、`path-to-gc-roots`、`profile.jfc` 等配置会增加开销或触发 GC，必须按场景选择。
- **「线程 dump 只抓一次就能判断死锁/卡死」**：一次 dump 是快照；死锁可用 JVM 检测输出，但慢调用、线程池堆积、间歇阻塞需要多次采样与 JFR 时间线；不要把一次 dump 中处于 `WAITING` 的线程都当作问题。
- **「`jstack`/`jmap` 输出稳定可用于脚本解析」**：这些工具在 Java 25 手册中标记 experimental/unsupported，输出格式可能变化；自动化优先用 JMX、JFR、Micrometer 等稳定接口，诊断时再人工看文本。
- **「`System.gc()` 能解决内存问题」**：显式 GC 只是提前触发回收，若存在强引用泄漏它回收不了；频繁调用还会造成停顿。G1 下如需缓解外部显式 Full GC，应评估 `ExplicitGCInvokesConcurrent` 或 `DisableExplicitGC` 的语义影响。

### 13.3 版本与发行版边界

- 本文档的 GC Tuning 与 Troubleshooting 口径基于 Oracle Java SE 25 文档；不同 JDK 发行版（Temurin、Oracle JDK、各云厂商 OpenJDK 构建）在收集器默认值、可用收集器、`CompressedClassSpaceSize` 上限、日志格式细节上可能有差异。
- 本机 Temurin 25 支持 Shenandoah、ZGC，而 Oracle 25 的 Available Collectors 只列 Serial、Parallel、G1、ZGC；不能把「本机支持」泛化为「所有 Java 25 都支持」，也不能把「Oracle 文档未列」说成「不存在」。
- 本机 ZGC 在 32 MB 堆启动失败、128 MB 成功，只作为本机观察记录；不同平台页大小与 JDK 配置可能不同，需要实测。
- 新版本移除或改变的 flag（如 `ZGenerational`、偏向锁相关历史参数、旧 GC 日志参数 `-XX:+PrintGCDetails` 已被统一日志取代）要通过 `java -XX:+PrintFlagsFinal -version`、`java -Xlog:help` 和对应版本文档确认，不要照搬旧文章。
- 本机 `jfr view gc-pauses` 某次输出中 P90/P95 数值看起来不一致，说明工具视图在特定小样本或版本下可能有显示差异；正式报告指标前应核对原始事件或使用 `jfr print` 复核。

## 14 小结

本篇围绕「如何让 JVM 在给定资源下稳定运行，并在出问题时快速定位」组织了三条主线：

1. **调什么**：先定义延迟、吞吐、footprint 的目标与基线，一次只改一个变量；调优的第一手药方是容量与工作集，而不是堆参数堆叠。收集器选择按约束走：小堆/单核可选 Serial，吞吐离线可选 Parallel，通用服务端默认 G1，超大堆极低停顿考虑 ZGC（并按发行版确认 Shenandoah 可用性）。Java 25 默认 G1，G1 调优先用默认参数加 `-Xmx` 与 `MaxGCPauseMillis`，不要固定年轻代。
2. **怎么看**：统一日志 `-Xlog` 是 GC 诊断的基础，要读懂一行 `Pause Young`/`Pause Mixed`/`Pause Full`、堆前后占用、Evacuation Failure 与 humongous 分配；G1 的 Full GC、停顿子阶段、`gc+cpu=info` 的 User/Sys/Real 分别指向不同问题；容器环境别把堆当全部内存，要预算 Metaspace、直接内存、线程栈、Code Cache、GC 结构与 native 库。
3. **怎么查**：`OutOfMemoryError` 先看 detail message 分类型；堆内 OOM 用 GC 日志判断容量/泄漏/峰值，再用 `jcmd GC.class_histogram`、`GC.heap_dump`、MAT 找持有链；堆外用 NMT、Thread/ClassLoader/ByteBuffer/容器监控；CPU 高用线程级 CPU 加 `Thread.print`/JFR `hot-methods` 定位热点；死锁用 `Thread.print` 的 Java 级死锁检测；挂起与慢调用用多次线程转储加 JFR 的停顿事件。工具优先 `jcmd` 与 JFR，`jstack`/`jmap`/`jinfo` 为 experimental，JFR 默认低开销但 Heap Statistics 等选项会带来额外停顿；Arthas 适合不重启条件下的在线方法追踪与诊断。

调优与排查最终要落到**可复测、可回滚、可解释**的变更：参数改动记录理由与基线，代码修复配套回归验证，线上诊断数据做好脱敏与留存。下一篇面试题笔记会把本篇的机制与操作要点转成问题与递进追问，方便自检。

## 练习

1. 在一台测试机上用 `-Xms64m -Xmx64m -Xlog:gc*:file=gc.log:time,uptime,level,tags:filecount=0` 运行一个持续分配临时对象的程序，找出日志中 `Heap Region Size`、`Parallel Workers`、`Concurrent Workers`，并解释为什么 GC 频繁但回收后 used 很低仍属正常。
2. 构造一个静态 `ArrayList` 持续添加 1 MB 数组的程序，分别加 `-XX:+HeapDumpOnOutOfMemoryError` 与 `-Xlog:gc` 运行，观察是否出现 `G1 Humongous Allocation`、`Evacuation Failure: Allocation` 与 `Pause Full (G1 Compaction Pause)`，说明每个信号的含义。
3. 用 `ByteBuffer.allocateDirect` 写一个小程序，在 `-XX:MaxDirectMemorySize` 限制下触发 OOM，记录异常消息格式，并说明为什么 `-XX:+HeapDumpOnOutOfMemoryError` 不一定能帮助定位它。
4. 对一个运行中的 Java 进程分别执行 `jps -lvm`、`jcmd <pid> VM.flags`、`jcmd <pid> GC.heap_info`、`jstat -gcutil <pid> 500 3`、`jcmd <pid> Thread.print`，把各部分输出对应的诊断问题写成一张表。
5. 写一个两线程反向加锁的死锁程序和一个自旋消耗 CPU 的程序，用 `jcmd Thread.print` 与 JFR（`JFR.start` + `jfr view hot-methods`）分别定位，比较两种方法的适用场景。
6. 假设容器 memory limit 为 2 GiB，服务需要运行 200 个平台线程、使用 Netty 直接内存和一定量 Metaspace，请给出一组 `-Xms/-Xmx`、`-XX:MaxMetaspaceSize`、`-XX:MaxDirectMemorySize`、`-Xss` 的初始预算方案，并说明如何用 `-XX:NativeMemoryTracking=summary` 与 RSS 监控验证与迭代。
7. 阅读一段包含 `GC(4) Pause Young (Prepare Mixed) ... (Evacuation Failure: Allocation)` 与 `GC(5) Pause Full (G1 Compaction Pause) 61M->61M` 的日志，写出你的假设、下一步要收集的证据以及优先排查的 G1 参数或业务问题。
