---
uid: 2026-12-13-0001
title: Java 并发核心机制
type: concept
domain: 后端
stack: java
topic: 并发
status: seed
created: 2026-12-13
updated: 2026-12-13
source:
  - 用户指派：《面试准备自检清单》阶段一 P0「并发：线程与线程池、synchronized 与 AQS、volatile、JMM、CAS」；新建目录 `后端/Java/Java并发`；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html
  - https://jcp.org/en/jsr/detail?id=133
  - https://gee.cs.oswego.edu/dl/jmm/cookbook.html
  - https://gee.cs.oswego.edu/dl/html/j9mm.html
  - https://openjdk.org/jeps/374
  - https://openjdk.org/jeps/491
  - https://bugs.openjdk.org/rest/api/2/issue/JDK-8256425
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.State.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ThreadLocal.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/InheritableThreadLocal.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ScopedValue.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/invoke/VarHandle.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/invoke/VarHandle.AccessMode.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/management/ThreadMXBean.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ExecutorService.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/Executors.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ScheduledThreadPoolExecutor.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/Future.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/CompletableFuture.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ForkJoinPool.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/StructuredTaskScope.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/BlockingQueue.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ArrayBlockingQueue.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/LinkedBlockingQueue.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/SynchronousQueue.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/CopyOnWriteArrayList.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ConcurrentLinkedQueue.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/LongAdder.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/AtomicStampedReference.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/AtomicMarkableReference.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/AtomicIntegerFieldUpdater.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/locks/package-summary.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/locks/AbstractQueuedSynchronizer.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/locks/ReentrantReadWriteLock.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/locks/StampedLock.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/locks/Lock.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/locks/Condition.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/Semaphore.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/CountDownLatch.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/CyclicBarrier.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/Phaser.html
  - https://docs.oracle.com/en/java/javase/25/core/virtual-threads.html
  - https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/jcmd.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/jstack.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/jfr.html
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/locks/AbstractQueuedSynchronizer.java
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/locks/ReentrantLock.java
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/Executors.java
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/java.base/share/classes/java/lang/ThreadLocal.java
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/atomic/AtomicInteger.java
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/atomic/AtomicLong.java
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/atomic/AtomicReference.java
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/atomic/Striped64.java
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/java.base/share/classes/jdk/internal/misc/Unsafe.java
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/jdk.unsupported/share/classes/sun/misc/Unsafe.java
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/hotspot/share/opto/c2_globals.hpp
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/hotspot/share/runtime/globals.hpp
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/hotspot/share/runtime/synchronizer.cpp
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/hotspot/share/runtime/objectMonitor.cpp
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-25%2B36/src/hotspot/share/opto/compile.cpp
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-17%2B35/src/java.base/share/classes/java/util/concurrent/locks/AbstractQueuedSynchronizer.java
  - https://raw.githubusercontent.com/openjdk/jdk/jdk-21%2B35/src/java.base/share/classes/java/util/concurrent/locks/AbstractQueuedSynchronizer.java
related:
  - "[[Java 基本语法与基本数据结构]]"
  - "[[Java 面向对象核心机制]]"
  - "[[Java 集合框架]]"
  - "[[Java 并发核心机制（面试题）]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/java
  - type/concept
  - status/seed
---

# Java 并发核心机制

并发要回答的不是「怎么让程序跑得更快」，而是「多个线程同时读写同一份数据时，结果是否仍然可解释」。单线程里语句按程序次序执行，读到的值要么是刚写的、要么是初始值；多线程里线程之间没有天然的先后，编译器和处理器还会重排指令，于是「读到旧值」「读到半成品」「读到别人写了一半的值」都成为可能。

Java 用三层机制回答这个问题。**语言规范层**是 JLS 第 17 章的 Java 内存模型（JMM），它规定哪些执行结果合法；**语言设施层**是 `synchronized`、`volatile` 与 `final` 字段语义，它们给出最小原语；**类库层**是 `java.util.concurrent` 的原子类、锁、线程池与并发集合，它们把原语组合成可复用的结构。三层各管一段：规范决定语义边界，设施给出原语，类库负责组合。本章按这个顺序展开：先把规范说清楚，再看设施，最后看类库与虚拟线程。

本章以 Java SE 25（LTS）为基准，实现细节以 OpenJDK `jdk-25+36` 源码为准，涉及 JDK 8、9、15、17、18、21、24 的差异会单独标注。JMM 的规范文本由 JSR-133 定稿（Final Release 2004-09-30，随 J2SE 5.0 交付），第 17 章的结构在 SE 25 中仍然保持；本章只在能核到一手来源时写「规范如此」，把 HotSpot 的实现选择与规范分开陈述。

## 1 并发的三个问题与 Java 内存模型

### 1.1 线程、共享内存与「动作」

JLS 把线程间交互建模为**动作**（action），每个动作是一个四元组 `<t, k, v, u>`：`t` 是执行动作的线程，`k` 是动作种类，`v` 是被读写的变量（`volatile` 变量、监视器、线程的唤醒与终止等），`u` 是读到的值或写出的值。动作分四类（§17.4.2）：

- **普通读 / 普通写**：对非 `volatile` 变量的读写；
- **同步动作**（synchronization action）：`volatile` 读、`volatile` 写、监视器的 lock 与 unlock、线程的合成首动作与末动作、启动线程的动作、检测线程终止的动作；
- **外部动作**（external action）：能被线程之外观察到的行为，例如写文件、打印；
- **线程分歧动作**（thread divergence action）：让线程不再有确定后续的行为，例如 `while (true)`。

规范关心的是同步动作，因为只有它们之间才能建立顺序关系。

### 1.2 同步顺序、synchronizes-with 与 happens-before

§17.4.4 定义**同步顺序**：所有同步动作上存在一个全序，并且与程序次序一致。同步动作之间由 **synchronizes-with** 边连接，边的源称为 release、目标称为 acquire，共六类：

1. 对监视器 `m` 的 unlock → 之后对 `m` 的 lock；
2. 对 `volatile` 变量 `v` 的写 → 之后对 `v` 的读；
3. 启动线程的动作 → 该线程的首个动作；
4. 默认值写（零值初始化）→ 每个线程的首个动作；
5. 线程 T1 的末动作 → 另一线程中检测到 T1 终止的动作（`isAlive()` / `join()`）；
6. T1 中断 T2 → 任何线程判定 T2 已中断的点。

§17.4.5 用四条**定义性规则**构造 happens-before：

1. **程序次序**：同一线程内按程序顺序执行的动作；
2. **构造器结束 → 该对象 finalizer 开始**（§12.6）；
3. **synchronizes-with**：上一节的六类边；
4. **传递性**。

常被引用的那些结论——unlock happens-before 后续 lock、`volatile` 写 happens-before 后续读、`start()` happens-before 线程内动作、`join()` happens-before 之后的动作、默认初始化 happens-before 线程首个动作——都是从这四条**派生**出来的，而不是并列的独立规则。不少资料把它们并称为「八大 happens-before 规则」，JLS 原文没有这样的编号列表。

```mermaid
flowchart LR
    subgraph T1["线程 T1（release 侧）"]
        A1[普通读写] --> A2["unlock m"]
        A2 --> A3["volatile 写 v"]
        A3 --> A4["start(T2)"]
        A4 --> A5[末动作]
    end
    subgraph T2["线程 T2（acquire 侧）"]
        B1[首动作] --> B2["volatile 读 v"]
        B2 --> B3["lock m"]
        B3 --> B4["join(T1) / isAlive()"]
    end
    A2 -.->|"unlock → 后续 lock"| B3
    A3 -.->|"volatile 写 → 后续读"| B2
    A4 -.->|"start → 首动作"| B1
    A5 -.->|"末动作 → 检测终止"| B4
    classDef release fill:#fde68a,stroke:#d97706,color:#78350f
    classDef acquire fill:#bfdbfe,stroke:#2563eb,color:#1e3a8a
    classDef plain fill:#e5e7eb,stroke:#6b7280,color:#1f2937
    class A2,A3,A4,A5 release
    class B1,B2,B3,B4 acquire
    class A1 plain
```

图中实线是线程内的程序次序，虚线是跨线程的 synchronizes-with 边。happens-before 关系由「实线 + 虚线 + 传递性」共同得到：T1 在 `unlock m` 之前做的普通读写，通过 `unlock → lock` 这条边，对 T2 在 `lock m` 之后的代码可见。

### 1.3 数据竞争与「正确同步」

§17.4.1 定义**冲突访问**：两个访问同一变量、至少其中一个是写、且发生在不同线程。§17.4.5 定义**数据竞争**：两个冲突访问之间没有 happens-before 关系。规范给出的判定标准是：一个程序是**正确同步**的，当且仅当它在所有顺序一致（sequentially consistent）执行中都不出现数据竞争。

换句话说，happens-before 不是「线程实际运行的先后」，而是「规范允许你假设的先后」。只要两个访问之间没有这样的边，实现就可以让它们以任意顺序交错，编译器也可以在它们之间插入额外的读写。

### 1.4 原子性的边界：word tearing 与 long / double

规范对「一次读写是否原子」的界定比直觉窄：

- **word tearing**（§17.6）：每个字段与每个数组元素被视为独立变量，但规范同时指出「Some processors do not provide the ability to write to a single byte」，因此要求实现避免对 `byte` 数组相邻元素的 word tearing。
- **`long` / `double`**（§17.7）：对非 `volatile` 的 64 位 `long` / `double` 的一次写，规范允许实现当作对两个 32 位半部的两次写，此时并发读可能读到「一半新一半旧」；`volatile` 的 `long` / `double` 与所有引用类型的读写则始终原子。
- **`Thread.sleep` 与 `Thread.yield`**（§17.3）：二者「have no synchronization semantics」，不建立任何 happens-before 边。

这三条解释了很多看似「不可能」的现象：它们不是缺陷，而是规范允许的结果。

## 2 线程：生命周期、中断与线程本地状态

### 2.1 六种状态

`Thread.State`（Since 1.5）定义六种状态，javadoc 明确它们是「virtual machine states which do not reflect any operating system thread states」：

| 状态 | javadoc 的界定 |
|---|---|
| NEW | 尚未启动 |
| RUNNABLE | 正在 JVM 中执行，但可能在等待操作系统的其他资源 |
| BLOCKED | 阻塞等待监视器锁 |
| WAITING | 无限期等待：`Object.wait()` 无超时、`Thread.join()` 无超时、`LockSupport.park()` |
| TIMED_WAITING | 带超时的等待：`sleep`、`wait(long)`、`join(long)`、`parkNanos`、`parkUntil` |
| TERMINATED | 已终止 |

```mermaid
flowchart TD
    NEW["NEW<br/>尚未启动"] -->|start| RUN["RUNNABLE<br/>执行中或等待 OS 资源"]
    RUN -->|竞争监视器锁| BLK["BLOCKED"]
    BLK -->|获得锁| RUN
    RUN -->|"wait / join / park"| WT["WAITING"]
    WT -->|"notify / 目标线程结束 / unpark"| RUN
    RUN -->|"sleep / wait(long) / parkNanos"| TWT["TIMED_WAITING"]
    TWT -->|超时或被唤醒| RUN
    RUN -->|run 返回或异常终止| TER["TERMINATED"]
    classDef start fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef running fill:#bfdbfe,stroke:#2563eb,color:#1e3a8a
    classDef waiting fill:#fde68a,stroke:#d97706,color:#78350f
    classDef done fill:#fecaca,stroke:#dc2626,color:#7f1d1d
    class NEW start
    class RUN running
    class BLK,WT,TWT waiting
    class TER done
```

状态之间的迁移只发生在明确的调用上：进入 BLOCKED、WAITING、TIMED_WAITING 都需要某个阻塞调用，返回 RUNNABLE 需要对应的唤醒或超时。`jstack` 输出的线程状态名就来自这张表。

### 2.2 启动、守护、优先级与终止

`start()` 的 javadoc 写明「A thread can be started at most once」，重复启动抛 `IllegalThreadStateException`；`run()` 则「not intended to be invoked directly」，并且对虚拟线程直接调用 `run()` 不产生任何效果。线程在两种情况下终止：`run` 正常返回，或 `run` 异常终止且对应的未捕获异常处理器正常或异常地完成。

守护线程的身份在构造时继承：「marked as being a daemon thread if and only if the thread creating it is currently marked as a daemon thread」。`setDaemon` 的 javadoc 说明「shutdown sequence begins when all started non-daemon threads have terminated」——也就是说，守护线程不会阻止 JVM 退出。虚拟线程的 `isDaemon()` 恒为 `true` 且不可更改。

优先级同样是继承加裁剪：新线程的优先级取「the smaller of priority of the thread creating it and the maximum permitted priority of the thread group」；`setPriority` 对虚拟线程无效，始终是 `NORM_PRIORITY`。

### 2.3 中断：协作式取消

`interrupt()` 的 javadoc 列出四种行为：

1. 线程阻塞在 `wait` / `join` / `sleep` 上：中断状态被清除，并抛出 `InterruptedException`；
2. 阻塞在 `InterruptibleChannel` 上：通道被关闭，中断状态置位，抛出 `ClosedByInterruptException`；
3. 阻塞在 `Selector` 上：中断状态置位并立即返回，等同于 `wakeup`；
4. 其他情况：仅置中断状态。

`interrupted()`（静态）会**清除**中断状态，`isInterrupted()` 不改变状态。`sleep` 抛出 `InterruptedException` 时状态已被清除，且「does not lose ownership of any monitors」。JLS §17.2.4 补充了一句保证：「notifications cannot be lost due to interrupts」。对已经结束的线程调用 `interrupt()` 可以没有任何效果。

中断是协作式的：它只发出请求，是否停止由任务自己决定。`ExecutorService.shutdownNow` 的 javadoc 因此警告「any task that fails to respond to interrupts may never terminate」；`ThreadPoolExecutor.runWorker` 在取任务前会校正工作线程的中断状态——池正在停止则确保已中断，否则确保未被中断。

### 2.4 ThreadLocal：每线程副本与清理

`ThreadLocal` 的 javadoc 只承诺一件事：「Each thread holds an implicit reference to its copy of a thread-local variable」，线程结束后其副本「are subject to garbage collection」；`remove()` 之后再次读取会重新调用 `initialValue()`。javadoc 本身**没有**描述内存泄漏。

实现细节要看源码（`jdk-25+36` 的 `ThreadLocal.java`）：`ThreadLocalMap` 的 `Entry extends WeakReference<ThreadLocal<?>>`，键是弱引用，值 `Object value` 是强引用；类注释写明「entries use WeakReferences for keys. However, since reference queues are not used, stale entries are guaranteed to be removed only when the table starts running out of space」。也就是说，键被回收后条目会变成陈旧条目，但清理不是即时的，而是发生在表空间不足时；只要线程还活着且没有调用 `remove()`，值对象就可能被长期持有。

`InheritableThreadLocal` 在子线程创建时继承父线程的值，`childValue`「is called from within the parent thread before the child is started」；可以通过 `Thread` 的五参构造或 `Thread.Builder.inheritInheritableThreadLocals(boolean)` 选择退出继承。

虚拟线程放大了这个问题。官方文档提醒「you should carefully consider using them because a single JVM might support millions of virtual threads」，并建议不要在 `ThreadLocal` 里缓存可复用对象；JDK 提供了 `jdk.traceVirtualThreadLocals` 系统属性，在虚拟线程设置 `ThreadLocal` 时打印栈。

## 3 synchronized 与监视器锁

### 3.1 规范语义

JLS §17.1 给出监视器的定义：「Each object in Java is associated with a monitor, which a thread can lock or unlock. Only one thread at a time may hold a lock on a monitor.」同一线程可以重复加锁，每次 unlock 抵消一次 lock，这就是可重入；并且「If execution of the body is ever completed, either normally or abruptly, an unlock action is automatically performed on that same monitor」——正常退出与异常退出都会自动释放。

内存语义只有一条边：§17.4.4「An unlock action on monitor m synchronizes-with all subsequent lock actions on m」，§17.4.5 表述为「An unlock on a monitor happens-before every subsequent lock on that monitor」。这条边让锁不仅互斥，还为临界区内的所有读写建立了可见性保证。

### 3.2 等待通知：wait set

每个对象除了监视器还有一个 **wait set**（§17.2），「Wait sets are manipulated solely through the methods Object.wait, Object.notify, and Object.notifyAll」。

- **必须持锁**：设 `n` 为当前线程持有且未配对 unlock 的 lock 次数，§17.2.1 / §17.2.2 规定「If n is zero … then an IllegalMonitorStateException is thrown」。
- **wait 的锁行为**：线程加入 wait set 并「performs n unlock actions on m」，被唤醒后「performs n lock actions on m」恢复原状；javadoc 补充「only the locks on this object are relinquished」，线程在其他对象上持有的锁不会释放。
- **虚假唤醒**：§17.2.1 原文「Implementations are permitted, although not encouraged, to perform 'spurious wake-ups'」，并指出「this provision necessitates the Java coding practice of using wait only within loops that terminate only when some logical condition that the thread is waiting for holds」。`Object.wait` 的 javadoc 也把「在 `while` 循环里检查条件」称为 recommended approach。
- **notify 与 notifyAll**：`notify` 的选择「There is no guarantee about which thread in the wait set is selected」，javadoc 补充「The choice is arbitrary and occurs at the discretion of the implementation」；被唤醒的线程只有在通知方完全释放监视器之后才可能获得锁。`notifyAll` 把所有等待线程移出 wait set，但它们仍要逐个竞争锁。

需要说明的是，常见资料里的「lost wakeup」一词，在 JLS SE 25 第 17 章、`Object` / `Condition` / AQS 的 javadoc 与源码中都**没有出现**；规范只保证「notifications cannot be lost due to interrupts」。本章提到「通知丢失」时，指的是「条件未成立就进入等待」这类写法造成的漏通知，而不是规范定义的术语。

### 3.3 HotSpot 的锁实现现状

规范不规定锁怎么实现。HotSpot 的现状是：

- **偏向锁已退场**。JEP 374《Deprecate and Disable Biased Locking》（Release 15）写明「Prior to JDK 15, biased locking is always enabled and available. With this JEP, biased locking will no longer be enabled when HotSpot is started unless `-XX:+UseBiasedLocking` is set」，并废弃了 `BiasedLockingStartupDelay`、`BiasedLockingBulkRebiasThreshold` 等一批选项。JDK-8256425《Obsolete Biased Locking in JDK 18》（fixVersion 18）把这些选项标记为 obsolete 并计划移除；`jdk-25+36` 的 `runtime/globals.hpp` 中已经检索不到任何 `biased` 字样。
- **默认走轻量级锁**。`globals.hpp` 中的 `product(int, LockingMode, LM_LIGHTWEIGHT, "(Deprecated) Select locking mode: 0: (Deprecated) monitors only (LM_MONITOR), 1: (Deprecated) monitors & legacy stack-locking (LM_LEGACY), 2: monitors & new lightweight locking (LM_LIGHTWEIGHT, default)")` 说明默认路径是「轻量级锁 + 竞争时膨胀为 `ObjectMonitor`」，而 `LockingMode` 本身已标注 Deprecated。`synchronizer.cpp` 的膨胀入口按原因区分：`inflate_cause_monitor_enter`、`inflate_cause_wait`、`inflate_cause_notify`、`inflate_cause_hash_code`、`inflate_cause_jni_enter`、`inflate_cause_jni_exit`、`inflate_cause_nof`。

### 3.4 JIT 与运行时的锁优化（实现细节）

这些优化只存在于 HotSpot，不属于语言规范：

- **逃逸分析**：`opto/c2_globals.hpp` 中 `product(bool, DoEscapeAnalysis, true, …)`，配套 `EscapeAnalysisTimeout`、`PrintEscapeAnalysis`。
- **锁消除**：`product(bool, EliminateLocks, true, …)` 与 `product(bool, EliminateNestedLocks, true, …)`，对象未逃逸时其锁与嵌套锁可以被消除。
- **锁粗化**：`opto/compile.cpp` 的 `do_locks_coarsening()`、`add_coarsened_locks()`、`remove_useless_coarsened_locks()`，失败时「Bailout: Recompile without locks coarsening」。
- **适应性自旋**：`runtime/objectMonitor.cpp` 的 `ObjectMonitor::try_spin(JavaThread* current)`，注释自称「Dumb, brutal spin. Good for comparative measurements against adaptive spinning.」，使用 `_SpinDuration`、`Knob_PreSpin`、`Knob_FixedSpin`。JDK 25 的 `globals.hpp` 中**没有** `-XX:+UseAdaptiveSpin` 这个 product 开关，写启动参数时不要引用它。

### 3.5 虚拟线程与 synchronized 的 pinning

虚拟线程阻塞时会从载体线程上卸载（unmount），让载体线程去跑别的虚拟线程。JDK 21 的实现把监视器所有权记在**载体线程**上，于是虚拟线程在 `synchronized` 块内阻塞时无法卸载——这就是 pinning。JEP 491《Synchronize Virtual Threads without Pinning》（Release 24）把根因写得很直接：「it tracks which platform thread holds the monitor, not which virtual thread」。

修复后的行为（JEP 491 原文）：

- 「virtual threads can acquire, hold, and release monitors, independently of their carriers」；
- 「Blocking to acquire a monitor will unmount a virtual thread and release its carrier」；
- 「The `Object.wait()` method, and its timed-wait variants, will similarly unmount a virtual thread when waiting and blocking to re-acquire a monitor.」

仍然会 pin 的情形是：「if a virtual thread calls native code, either through a native method or the Foreign Function & Memory API, and that native code calls back to Java code that performs a blocking operation or blocks on a monitor, then the virtual thread will be pinned.」JEP 的 Future Work 另列三类：符号引用解析时的类加载阻塞、类初始化器内阻塞、等待其他线程初始化类。

诊断方式随之改变：`jdk.tracePinnedThreads` 被移除，「setting it on the command line will have no effect」；`jdk.VirtualThreadPinned` JFR 事件保留并增强，携带 pin 原因与载体线程身份。JEP 491 还指出，一旦 `synchronized` 不再 pin 虚拟线程，「such migration will no longer be necessary」——JDK 21 时代「把 `synchronized` 换成 `ReentrantLock`」的做法在 JDK 24 及之后不再必要。

口径差异需要说明：JEP 491 的措辞是「native 代码**回调** Java 且发生阻塞」才会 pin，而部分二手资料（如 Quarkus 指南、InfoQ 中文文章）表述为「native frame / JNI / FFM 仍会 pin」，范围更宽。本章以 JEP 原文为准。

## 4 volatile：可见性与有序性

### 4.1 规范给了什么

§8.3.1.4 的一句话是：「the Java Memory Model ensures that all threads see a consistent value for the variable (§17.4)」，并给出示例 8.3.1.4-1，保证对共享值的访问「exactly as many times, and in exactly the same order, as they appear to occur during execution of the program text by each thread」。另外，`final` 变量同时声明 `volatile` 是编译期错误。

落到 happens-before 上，`volatile` 只有**一条**边：§17.4.4「A write to a volatile variable v synchronizes-with all subsequent reads of v by any thread」，§17.4.5 对应「A write to a volatile field happens-before every subsequent read of that field」。这条边的源是 release、目标是 acquire。

### 4.2 与监视器锁的差别

`volatile` 的边是「写 → 后续读」，锁的边是「unlock → 后续 lock」，两条边互不蕴含：持锁的读不保证看到别的线程用 `volatile` 写的最新值（除非自己也读写该 `volatile` 变量），`volatile` 读也不等于获取了锁。Doug Lea 在《Using JDK 9 Memory Order Modes》中指出，Volatile 模式的访问是全序（顺序一致）的，而 Release/Acquire 模式下 Dekker / Store Buffering 这类例子里 `rx`、`ry` 可能同时为 0。

### 4.3 它不保证什么

`volatile` 保证单次读写的可见性与顺序，**不**把复合操作变成原子操作。JLS 没有「volatile 不保证原子性」这句原话，可核验的只有两件事：happens-before 只覆盖单次读写（§17.4.5），以及 §17.6 / §17.7 对原子性的界定。Doug Lea 的表述更直接：「no choice of mode will fix check-then-act errors of the form `if (v != null) use(v)`」。因此 `count++` 这类「读-改-写」在 `volatile int` 上仍然会丢更新，需要原子类或锁。

重排序规则本身不在 JLS 正文里，而在 Doug Lea 的《JSR-133 Cookbook》——该页开头已声明「now of historical interest only」，并指向《Using JDK 9 Memory Order Modes》作为现行参考；其中 volatile 读 / MonitorEnter、volatile 写 / MonitorExit 不得与前后的普通读写重排。

### 4.4 典型用法

两类用法有规范支撑：

- **状态标志**：一个线程写、多个线程读，且写方不依赖读到的旧值（`volatile boolean stop`）。写方对标志的写入 happens-before 读方对它的读取，读方随后看到的是写入前的全部状态。
- **安全发布**：把构造完成的对象引用通过 `volatile` 字段发布。读方读到引用后，能通过「构造中的写入 → 引用写入 → 引用读取 → 读方后续代码」这条 happens-before 链看到构造过程中的全部写入。

双重检查锁定是这两类用法的组合：引用用 `volatile` 声明，判断与创建放在锁内。它依赖的正是 §17.4.5 的那条边，而不是「`synchronized` 已经足够」——去掉 `volatile` 时，其他线程可能读到「非 null 但构造尚未完成」的引用。

## 5 final 字段与安全发布

### 5.1 构造器结束时的 freeze

§17.5 把「completely initialized」定义为构造器结束，并规定只有在此之后才能看到引用的线程，才保证看到 `final` 字段的正确初始化值。使用模型只有两句话：`final` 字段在构造器中赋值；**不得在构造器结束前把被构造对象的引用写到其他线程可见的位置**——也就是 `this` 逃逸会破坏这个保证。

§17.5.1 规定 freeze 动作在构造器「exits, either normally or abruptly」时发生；如果一个构造器调用另一个构造器、由后者设置 `final` 字段，freeze 发生在被调用构造器的末尾。Doug Lea 在《Using JDK 9 Memory Order Modes》中补充了实现层面的解释：`final` 字段通常在构造器返回时发出 Release 形式的栅栏，StoreStoreFence 就足够，而前提同样是构造器不泄漏引用。

### 5.2 安全发布的形式

「安全发布」指的是让其他线程看到引用时，引用指向的对象已经完成构造。可以依赖的边都来自 §17.4.5：

- 把引用写入 `volatile` 字段（`volatile` 写 → 后续读）；
- 在监视器锁保护下写入引用（unlock → 后续 lock）；
- 通过 `Thread.start()` 传递：启动线程之前写入的状态，对新线程可见；
- 通过 `join()` 传递：线程结束前的写入，对 `join()` 返回之后的代码可见；
- 把字段声明为 `final`，并保证构造器不泄漏 `this`。

这些形式的共同点是它们各自提供了一条 happens-before 边；缺少任何一条边时，读方看到的对象可能处于「构造中」的状态。

### 5.3 record 与 final

record 的组件字段天然满足 §17.5 的前提：§8.10 规定「A record class is implicitly `final`」，嵌套 record 隐式 `static`；§8.10.1 说明组件对应「a `private` field declared implicitly, and a `public` accessor method」；§8.10.3 进一步明确「A component field is `private`, `final`, and non-`static`.」——组件字段是 `final`，因此适用 §17.5 的初始化安全保证。

### 5.4 反射与受保护字段

§17.5.3 定义了反射修改 `final` 字段时的 final-field-safe context，§17.5.4 规定了 write-protected fields（`System.in` / `System.out` / `System.err`）。这两节说明：`final` 的初始化安全保证有明确边界，反射写入与系统流不属于普通字段语义覆盖的范围。

## 6 CAS、原子类与 VarHandle

### 6.1 CAS 在并发里的角色

条件原子更新是同步器与原子类的共同基础。Doug Lea 在《JSR-133 Cookbook》里描述了硬件层面的两类实现：x86 / ia64 使用 `cmpxchg`，arm / ppc / alpha 使用 LL/SC（`ldrex`/`strex`、`ldarx`/`stwcx`、`ldx_l`/`stx_c`），并指出「Locking and/or unlocking usually entail the use of atomic conditional update operations CompareAndSwap (CAS) or LoadLinked/StoreConditional (LL/SC) that have the semantics of performing a volatile load followed by a volatile store」；在 x86 上 CAS 隐含前后的完整 StoreLoad。这份文档自述「now of historical interest only」，处理器描述已经过时，但它对 CAS 语义的概括仍然成立：一次 CAS 等价于「一次 volatile 读 + 一次 volatile 写」。

### 6.2 VarHandle：JDK 9 起的内存序入口

`VarHandle` 是 `public abstract sealed class VarHandle extends Object implements Constable`，Since 9，可以引用静态字段、非静态字段、数组元素以及 off-heap 结构的组件。它把访问分成五类模式：read、write、atomic update、numeric atomic update、bitwise atomic update；`VarHandle.AccessMode` 共 **31 个枚举常量**（Since 9），每个常量提供 `methodName()`，并可由 `valueFromMethodName(String)` 反查。

各模式的语义由弱到强：

- **Plain**：只对引用与不超过 32 位的基本类型保证按位原子；
- **Opaque**：按位原子，并对同一变量的访问保持相干有序；
- **Acquire / Release**：在按位原子之上追加因果序；
- **Volatile**：全序（顺序一致）。

一条容易忽略的规则是：「Access modes will override any memory ordering effects specified at the declaration site of a variable」——字段即使声明为 `volatile`，用 Plain 模式的 `get` 访问也按 Plain 处理，声明处的内存序不生效。

`VarHandle` 还提供 `fullFence()`、`acquireFence()`、`releaseFence()`、`loadLoadFence()`、`storeStoreFence()` 五个栅栏方法。只读（`final` 字段）的 `VarHandle` 在写模式与原子更新模式下抛 `UnsupportedOperationException`；`hasInvokeExactBehavior()` 自 JDK 16 起可用。Doug Lea 的 j9mm 文档把模式强弱排为 Plain < Opaque < Release/Acquire < Volatile，并把共识层级分为 Consensus-1（volatile / fence）、Consensus-2（`getAndSet` / `getAndAdd` 等读改写）与 universal（CAS / compareAndExchange），同时指出原子类中的 `setRelease` 取代了命名不当的 `lazySet`。

### 6.3 原子类家族

`AtomicInteger` 的版本轨迹能说明这一族类的演进：Since 1.5 提供基本操作；`lazySet` Since 1.6；`getAndUpdate` / `updateAndGet` / `getAndAccumulate` / `accumulateAndGet` Since 1.8；Since 9 增加 `getPlain` / `setPlain` / `getOpaque` / `setOpaque` / `getAcquire` / `setRelease` / `compareAndExchange(+Acquire/Release)` / `weakCompareAndSetPlain|Volatile|Acquire|Release`，同时把旧的 `weakCompareAndSet(int, int)` 标为 `@Deprecated(since="9")`，理由是「plain memory effects but the method name implies volatile memory effects」。类文档要求读者「See the `VarHandle` specification for descriptions of the properties of atomic accesses」。

`AtomicIntegerFieldUpdater` 通过反射工作，只能作用于指定类的 `volatile int` 字段；它的 javadoc 明示其 `compareAndSet` 的保证弱于其他原子类——只对同一个 updater 的 `compareAndSet` / `set` 保证原子性。

`AtomicStampedReference`（引用 + `int` stamp）与 `AtomicMarkableReference`（引用 + `boolean` mark bit）都是 Since 1.5，实现说明里都提到内部使用「boxed」对，方法分别是 `compareAndSet(V, V, int, int)` / `attemptStamp` 与 `compareAndSet(V, V, boolean, boolean)` / `attemptMark` / `isMarked`。它们针对的是 CAS 的固有局限：CAS 只比较值，无法感知值在中间发生过什么变化（常见称呼是 ABA 问题，这两个类的 javadoc 中都没有出现该术语，本章按现象描述）。

### 6.4 LongAdder 与 Striped64

`LongAdder`（Since 1.8）用多个变量共同维护一个初值为 0 的 `long` 和；发生竞争时变量集合「may grow dynamically to reduce contention」，javadoc 给出的取舍是「under high contention, expected throughput of this class is significantly higher, at the expense of higher space consumption」。两个方法有明确限制：`sum()` 是「NOT an atomic snapshot」，`reset()` 是「intrinsically racy」。

`Striped64` 的源码解释了它如何做到这一点：无竞争时所有更新都落在 `base` 上；首次竞争（`base` 的 CAS 失败）时表初始化为 2，之后翻倍直到不少于 CPU 数（`NCPU = Runtime.getRuntime().availableProcessors()`）；表大小保持为 2 的幂，索引使用每线程哈希（`ThreadLocalRandom` 的 probe）；`Cell` 用 `@jdk.internal.vm.annotation.Contended` 填充，避免相邻 `Cell` 共享缓存行；`cellsBusy` 是一把自旋锁；扩容失败后的重试使用双重哈希（Marsaglia XorShift）。

### 6.5 Unsafe 的现状

`jdk.internal.misc.Unsafe`（JDK 25）提供 `@IntrinsicCandidate public final native boolean compareAndSetInt(Object o, long offset, int expected, int x)`，另有 `compareAndExchangeInt(+Acquire/Release)`、`weakCompareAndSetIntPlain/Acquire/Release`、`getAndAddInt(+Acquire/Release)`、`getAndSetInt`、`objectFieldOffset(Class<?>, String)`；方法名里已经没有 `compareAndSwapXxx`。

`sun.misc.Unsafe`（位于 `jdk.unsupported` 模块）仍保留 `compareAndSwapObject/Int/Long`，但全部标为 `@Deprecated(since="23", forRemoval=true)`，实现为 `beforeMemoryAccess(); return theInternalUnsafe.compareAndSetInt(...)`；内存访问是否放行由系统属性 `sun.misc.unsafe.memory.access`（`allow` / `warn` / `debug` / `deny`）控制。`objectFieldOffset(Field)` / `staticFieldOffset` / `staticFieldBase` 标为 `@Deprecated(since="18", forRemoval=true)`，并且对 hidden class 与 record class 抛 `UnsupportedOperationException`。

原子类的实现现状与常见说法不同：JDK 25 的 `AtomicInteger` 与 `AtomicLong` 仍然使用 `jdk.internal.misc.Unsafe`，源码注释写着「This class intended to be implemented using VarHandles, but there are unresolved cyclic startup dependencies.」；而 `AtomicReference` 与 `Striped64` 的 `Cell` / `BASE` / `CELLSBUSY` 用 `MhUtil.findVarHandle(...)` 取得 `VarHandle`（例如 `VALUE.weakCompareAndSetRelease`）。也就是说，这一族类在 JDK 25 处于「混合实现」状态。

## 7 AQS：同步器框架

### 7.1 state、队列与模板方法

`AbstractQueuedSynchronizer`（AQS）是 `java.util.concurrent.locks` 里多数同步器的基类，它只提供三样东西：

- **一个状态字段**：`private volatile int state`，访问器 `getState()` / `setState(int)` / `compareAndSetState(int, int)` 是 `protected final`。子类用它的含义表达「是否被持有」「持有几次」「还剩多少许可」。
- **一个等待队列**：字段是 `private transient volatile Node head` 与 `private transient volatile Node tail`。`Node` 的定义是 `/** CLH Nodes */ abstract static class Node { volatile Node prev; volatile Node next; Thread waiter; volatile int status; }`，状态位为 `WAITING = 1`、`CANCELLED = 0x80000000`、`COND = 2`；具体子类有 `ExclusiveNode`、`SharedNode`、`ConditionNode`（实现 `ForkJoinPool.ManagedBlocker`，带 `ConditionNode nextWaiter`）。源码注释说明这是 CLH 队列的变体：「The wait queue is a variant of a 'CLH' (Craig, Landin, and Hagersten) lock queue. CLH locks are normally used for spinlocks. We instead use them for blocking synchronizers by including explicit ('prev' and 'next') links plus a 'status' field …」。
- **一组模板方法**：`tryAcquire(int)`、`tryRelease(int)`、`tryAcquireShared(int)`、`tryReleaseShared(int)`、`isHeldExclusively()`，默认实现都抛 `UnsupportedOperationException`；javadoc 说明「All other methods are declared `final`」。

### 7.2 独占模式与共享模式

javadoc 写明：「This class supports either or both a default *exclusive* mode and a *shared* mode. … Threads waiting in the different modes share the same FIFO queue.」两种模式共用一条 FIFO 队列，区别只在获取语义：`tryAcquireShared` 的返回值有三种含义——负数表示失败，0 表示本次成功但后续的共享获取不会成功，正数表示成功且后续的共享获取可能成功。

```mermaid
flowchart TD
    S["线程请求获取（独占）"] --> A{"state 可用<br/>或已由本线程持有"}
    A -->|是| B["CAS 更新 state<br/>获取成功"]
    A -->|否| C["包装为 Node 挂到 tail"]
    C --> D{"前驱是否已让出<br/>且状态允许推进"}
    D -->|否| E["park 阻塞<br/>Node.status = WAITING"]
    E --> D
    D -->|是| F["再次尝试 tryAcquire"]
    F -->|成功| B
    F -->|失败| E
    B --> G["执行临界区"]
    G --> H["释放：state 递减"]
    H --> I{"state 是否回到 0"}
    I -->|否| J["仍是重入持有<br/>不唤醒后继"]
    I -->|是| K["signalNext(head)<br/>唤醒后继节点"]
    classDef fast fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef queue fill:#fde68a,stroke:#d97706,color:#78350f
    classDef park fill:#fecaca,stroke:#dc2626,color:#7f1d1d
    class A,B,G fast
    class C,D,F,H,I,K queue
    class E,J park
```

这张图是按 `jdk-25+36` 源码逻辑画的示意：`state` 的含义、Node 的入队与唤醒都按真实字段名标注，但省略了取消节点清理、共享模式传播等分支。真实的调用入口是 AQS 的 `final` 方法（`acquire` / `release` 等），子类只实现 `try*` 系列。

### 7.3 Condition

`ConditionObject` 是 `public class ConditionObject implements Condition, java.io.Serializable`，字段为 `private transient ConditionNode firstWaiter` 与 `lastWaiter`。唤醒时的转移逻辑在 `private void doSignal(ConditionNode first, boolean all)`，注释是「Removes and transfers one or all waiters to sync queue.」，核心是 `first.getAndUnsetStatus(COND)` 之后调用 `enqueue(first)`。配套方法还有 `enableWait(ConditionNode)`、`canReacquire(ConditionNode)`、`unlinkCancelledWaiters(...)`、`newConditionNode()`、`OOME_COND_WAIT_DELAY`，以及唤醒辅助 `signalNext(Node h)` 与 `signalNextIfShared(Node h)`。

### 7.4 与教材描述的差异

按 `jdk-25+36` 源码，AQS 中**不存在** `transferForSignal`、`transferAfterCancelledWait`、`Node.waitStatus`，也没有 `SIGNAL` / `CONDITION` / `PROPAGATE` 这些常量；在 `jdk-17+35` 与 `jdk-21+35` 中同样只命中 `CANCELLED = 0x80000000`。许多教材与博客描述的节点状态机（`waitStatus` 加上 `SIGNAL`、`CONDITION`、`PROPAGATE`）在现代 AQS 中已被重写为 `status` 字段加 `WAITING` / `COND` / `CANCELLED`。重写落地的确切 JDK 版本本次未能定位，读源码时应以当前版本为准。

## 8 显式锁与同步器

### 8.1 Lock 接口与 synchronized 的差别

`Lock` 接口的 javadoc 把差别说得很清楚：`synchronized`「forces all lock acquisition and release to occur in a block-structured way」，而「The absence of block-structured locking removes the automatic release of locks that occurs with `synchronized` methods and statements」——显式锁不会自动释放，必须在 `finally` 里 `unlock()`。作为补偿，`Lock` 提供 `tryLock()`、`lockInterruptibly()`、`tryLock(long, TimeUnit)`，并且规定「All `Lock` implementations *must* enforce the same memory synchronization semantics as provided by the built-in monitor lock」——内存语义与内置监视器锁一致。

### 8.2 ReentrantLock

`ReentrantLock` 的 javadoc 定位是：「A reentrant mutual exclusion `Lock` with the same basic behavior and semantics as the implicit monitor lock accessed using `synchronized` methods and statements, but with extended capabilities.」

- **默认非公平**：`ReentrantLock()`「This is equivalent to using `ReentrantLock(false)`」，源码构造器直接 `sync = new NonfairSync()`。
- **公平的代价**：javadoc 写明「Programs using fair locks accessed by many threads may display lower overall throughput (i.e., are slower; often much slower) than those using the default setting, but have smaller variances in times to obtain locks and guarantee lack of starvation.」
- **重入计数**：源码注释「Uses AQS state to represent the number of holds on the lock」；`NonfairSync.initialTryLock()` 中有 `if (++c < 0) throw new Error("Maximum lock count exceeded")`，javadoc 对应「This lock supports a maximum of 2147483647 recursive locks by the same thread.」
- **`tryLock()` 不守公平**：即使构造时选了公平策略，「a call to `tryLock()` *will* immediately acquire the lock if it is available, whether or not other threads are currently waiting for the lock」，javadoc 把这种行为称为 'barging'。
- **`tryLock(long, TimeUnit)` 守公平**：公平锁下「an available lock *will not* be acquired if any other threads are waiting for the lock」；并且中断优先于超时与重入。
- **`lockInterruptibly()`**：「preference is given to responding to the interrupt over normal or reentrant acquisition of the lock.」
- **`newCondition()`**：「Waiting threads are signalled in FIFO order.」未持锁调用 `await` / `signal` 抛 `IllegalMonitorStateException`。

源码结构上，`ReentrantLock` 内部是 `abstract static class Sync extends AbstractQueuedSynchronizer`（含 `abstract boolean initialTryLock()`）；`NonfairSync.initialTryLock()` 的注释是「first attempt is unguarded」，直接 `compareAndSetState(0, 1)`；`FairSync.initialTryLock()` 用 `!hasQueuedThreads()`，`FairSync.tryAcquire` 用 `!hasQueuedPredecessors()`。这就是非公平锁「插队」的来源：第一次尝试不检查队列。

### 8.3 ReentrantReadWriteLock

读写锁的默认模式同样是「Non-fair mode (default)」。它有两条不对称规则：「a writer can acquire the read lock, but not vice-versa. … If a reader tries to acquire the write lock it will never succeed.」锁降级被明确支持：「Reentrancy also allows downgrading from the write lock to the read lock, by acquiring the write lock, then the read lock and then releasing the write lock. However, upgrading from a read lock to the write lock is *not* possible.」读锁的 `newCondition()` 抛 `UnsupportedOperationException`；同一线程的重入上限是 `Integer.MAX_VALUE` 次。

### 8.4 StampedLock

`StampedLock`（Since 1.8）提供三种模式：Writing（`writeLock()` / `unlockWrite(long)`）、Reading（`readLock()` / `unlockRead(long)`）与 Optimistic Reading（`tryOptimisticRead()` + `validate(long)`，「returns true if the lock has not been acquired in write mode since obtaining a given stamp」）。它与前两种锁的区别写在 javadoc 里：「They are not reentrant」，以及「StampedLocks have no notion of ownership. Locks acquired in one thread can be released or converted in another.」它不直接实现 `Lock` 或 `ReadWriteLock`，而是通过 `asReadLock()` / `asWriteLock()` / `asReadWriteLock()` 提供视图（前两者的 `newCondition()` 抛 `UnsupportedOperationException`）；`isWriteLockStamp` / `isReadLockStamp` / `isLockStamp` / `isOptimisticReadStamp` 自 JDK 10 起可用。

### 8.5 同步器家族

| 工具 | javadoc 的定位 | 关键语义 |
|---|---|---|
| `Semaphore` | 「A counting semaphore.」 | 维护一组许可，`acquire()` 在没有许可时阻塞；`Semaphore(int permits)` 是非公平设置 |
| `CountDownLatch` | 「allows one or more threads to wait until a set of operations being performed in other threads completes.」 | 一次性：「This is a one-shot phenomenon」，计数到 0 后不能重置 |
| `CyclicBarrier` | 「allows a set of threads to all wait for each other to reach a common barrier point.」 | 可重复使用，支持 `barrierAction`，可 `reset()` |
| `Phaser` | 「A reusable synchronization barrier, similar in functionality to `CyclicBarrier` and `CountDownLatch` but supporting more flexible usage.」 | 支持动态注册参与者与 phase number |

这四种工具在 `java.util.concurrent` 里同属同步辅助类，都提供「等待某个条件成立」的语义，差别在于能否重置、是否支持动态增减参与者，以及等待的方向（等别人完成，还是等所有人到齐）。

## 9 线程池与 Executor 框架

### 9.1 ThreadPoolExecutor 的构造

`ThreadPoolExecutor` 的完整构造器是七参数的：核心线程数 `corePoolSize`、最大线程数 `maximumPoolSize`、空闲存活时间 `keepAliveTime` 与时间单位、任务队列 `workQueue`、线程工厂 `threadFactory`、拒绝策略 `handler`。构造器会对参数做校验——核心线程数、最大线程数、空闲存活时间任一为负，或者最大线程数小于核心线程数，都抛 `IllegalArgumentException`。`threadFactory` 缺省是 `Executors.defaultThreadFactory()`，`handler` 缺省是 `AbortPolicy`。

线程池内部用一个 `int` 同时编码运行状态与工作线程数：`ctl` 的高位是状态、低位是线程数，`COUNT_BITS = Integer.SIZE - 3`，因此工作线程数上限是 2^29 − 1；状态常量是 `RUNNING = -1 << COUNT_BITS`、`SHUTDOWN = 0`、`STOP = 1`、`TIDYING = 2`、`TERMINATED = 3 << COUNT_BITS`。

```mermaid
stateDiagram-v2
    [*] --> RUNNING
    RUNNING --> SHUTDOWN: shutdown()
    RUNNING --> STOP: shutdownNow()
    SHUTDOWN --> STOP: shutdownNow()
    SHUTDOWN --> TIDYING: 队列已空且工作线程为 0
    STOP --> TIDYING: 工作线程为 0
    TIDYING --> TERMINATED: terminated() 钩子执行完
    TERMINATED --> [*]
    classDef live fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef draining fill:#fde68a,stroke:#d97706,color:#78350f
    classDef gone fill:#fecaca,stroke:#dc2626,color:#7f1d1d
    class RUNNING live
    class SHUTDOWN,STOP,TIDYING draining
    class TERMINATED gone
```

### 9.2 三种排队策略

`ThreadPoolExecutor` 的 javadoc 把队列策略分成三种，它们决定了 `corePoolSize` 与 `maximumPoolSize` 各自起什么作用：

- **直接传递**（`SynchronousQueue`）：任务不排队，提交时必须有线程能立刻接手，否则新建线程；配合很大的 `maximumPoolSize` 可以避免任务排队。
- **无界队列**（如不带容量的 `LinkedBlockingQueue`）：核心线程忙时任务进队列，此时 `maximumPoolSize` 不起作用——线程池最多只会创建 `corePoolSize` 个线程。
- **有界队列**（如 `ArrayBlockingQueue`）：队列满了才创建超过核心数的线程，直到 `maximumPoolSize`；队列长度与最大线程数之间需要权衡。

### 9.3 四种拒绝策略

队列已满且线程数达到 `maximumPoolSize` 时，提交动作由 `RejectedExecutionHandler` 决定。JDK 内置四种：

| 策略 | 行为 |
|---|---|
| `AbortPolicy`（默认） | 抛 `RejectedExecutionException` |
| `CallerRunsPolicy` | 由提交任务的线程直接执行；若执行器已关闭则丢弃任务 |
| `DiscardPolicy` | 静默丢弃被拒绝的任务 |
| `DiscardOldestPolicy` | 丢弃队列中最老的未处理任务，再重试提交；javadoc 明确指出这种策略在实践中很少可取 |

### 9.4 execute、submit 与关闭

`execute(Runnable)` 直接执行任务；`submit` 提交可返回值的任务并返回 `Future`，任务被包装成 `FutureTask`，任务内部抛出的异常会被捕获进 `Future`，不会交给线程的未捕获异常处理器。

关闭有两条路径：`shutdown()` 让已提交的任务继续执行完，不再接受新任务；`shutdownNow()` 尝试停止正在执行的任务、不再启动等待中的任务，并返回等待执行的任务列表，javadoc 同时提醒「There are no guarantees beyond best-effort attempts to stop processing actively executing tasks.」——它不保证一定能停掉。`awaitTermination` 阻塞直到所有任务执行完、超时或当前线程被中断。`allowCoreThreadTimeOut(true)` 允许核心线程也因空闲超时而被回收。

`getQueue()` 的 javadoc 写得很直白：「This method is intended to be used only for debugging and monitoring. It is strongly discouraged to use this method for any other purpose.」

### 9.5 Executors 工厂方法

`Executors` 的各个工厂方法在源码里就是 `ThreadPoolExecutor` 的参数组合：

| 工厂方法 | 源码中的参数 |
|---|---|
| `newFixedThreadPool(n)` | `(n, n, 0L, MILLISECONDS, new LinkedBlockingQueue<>())` |
| `newSingleThreadExecutor()` | `(1, 1, 0L, MILLISECONDS, LinkedBlockingQueue)`，外包 `AutoShutdownDelegatedExecutorService` |
| `newCachedThreadPool()` | `(0, Integer.MAX_VALUE, 60L, SECONDS, SynchronousQueue)` |
| `newWorkStealingPool()` | `new ForkJoinPool(parallelism, defaultForkJoinWorkerThreadFactory, null, true)`，无参重载用 `availableProcessors()` |
| `newScheduledThreadPool()` | `new ScheduledThreadPoolExecutor(...)` |
| `newThreadPerTaskExecutor()` | `ThreadPerTaskExecutor.create(...)` |
| `newVirtualThreadPerTaskExecutor()` | `Thread.ofVirtual().factory()` |

`defaultThreadFactory()` 创建的是非守护线程、优先级 `NORM_PRIORITY`，线程名形如 `pool-N-thread-M`；`privilegedThreadFactory()` 自 JDK 17 起废弃。需要说明的是：`Executors` 的 javadoc 里**没有**「不建议用于生产环境」这类表述，工厂方法的问题只能从上面这些参数组合本身读出来（例如 `newFixedThreadPool` 与 `newSingleThreadExecutor` 用的是无界队列，`newCachedThreadPool` 的最大线程数是 `Integer.MAX_VALUE`）。

### 9.6 ScheduledThreadPoolExecutor

`ScheduledThreadPoolExecutor` 的核心线程数固定，使用无界队列，因此 `maximumPoolSize` 没有实际作用。三个开关的默认值值得记下来：`setRemoveOnCancelPolicy` 默认 `false`（已取消的任务仍留在队列里），`ExecuteExistingDelayedTasksAfterShutdownPolicy` 默认 `true`，`ContinueExistingPeriodicTasksAfterShutdownPolicy` 默认 `false`。

## 10 Future、CompletableFuture 与异步编排

### 10.1 Future

`Future` 代表一次异步计算的结果。`cancel(boolean mayInterruptIfRunning)` 尝试取消：任务已完成时返回 `false`；`mayInterruptIfRunning` 为 `true` 时，应中断正在执行该任务的线程。`isDone()` 在正常完成、异常完成或被取消后都返回 `true`。`get()` 阻塞直到计算完成，可能抛 `InterruptedException`、`ExecutionException`、`CancellationException`。自 JDK 19 起新增三个无需阻塞的方法：`resultNow()`、`exceptionNow()` 与 `state()`。

### 10.2 CompletableFuture

`CompletableFuture` 把「完成」本身变成可以串联的事件。几个容易被忽略的语义：

- 不带 `async` 的依赖动作在完成该 `Future` 的线程中执行（若已完成则在调用者线程执行）；带 `async` 的动作在执行器中执行，缺省执行器是 `ForkJoinPool.commonPool()`，`defaultExecutor()` 返回的就是它。
- `cancel` 的实现是 `completeExceptionally(new CancellationException())`——它不会中断底层任务。
- 异常类型不同：`get()` 抛 `ExecutionException`，而 `join()` / `getNow()` 抛 `CompletionException`。
- 超时由 `orTimeout` 与 `completeOnTimeout` 提供。

### 10.3 ForkJoinPool.commonPool

公共池是一个静态的、全局共享的池，对它的 `shutdown()` 不起作用。并行度默认等于可用处理器数，可通过系统属性 `common.parallelism` 调整，但 javadoc 注明「Usage is discouraged」；`common.maximumSpares` 默认 256，运行线程数上限是 32767。

## 11 阻塞队列与并发集合

### 11.1 BlockingQueue 的四组行为

`BlockingQueue` 对同一组操作提供四种行为：

| 操作 | 抛异常 | 返回特殊值 | 阻塞 | 超时 |
|---|---|---|---|---|
| 入队 | `add(e)` | `offer(e)` | `put(e)` | `offer(e, time, unit)` |
| 出队 | `remove()` | `poll()` | `take()` | `poll(time, unit)` |
| 查看队首 | `element()` | `peek()` | — | — |

几条通用约束：队列不允许 `null`（`null` 被保留用作「操作失败」的哨兵）；`remainingCapacity()` 返回剩余容量；批量操作（`addAll`、`removeAll`、`retainAll`、`containsAll`）**不保证原子性**；接口里没有 `close` 方法，所以「生产者结束后通知消费者」通常用毒丸（poison pill）约定实现。

### 11.2 主要实现

- **`ArrayBlockingQueue`**：有界，构造时可指定公平性；javadoc 说明公平策略通常会降低吞吐。
- **`LinkedBlockingQueue`**：容量可选，不指定时是 `Integer.MAX_VALUE`（即无界）；javadoc 的对比是吞吐更高但可预测性更差。
- **`SynchronousQueue`**：零容量，`size()` 与 `remainingCapacity()` 都返回 0，默认非公平；它只做直接交接。
- **`PriorityBlockingQueue`**：无界，按优先级出队。
- 其余还有 `DelayQueue`、`LinkedBlockingDeque`、`LinkedTransferQueue`。

### 11.3 并发集合的定位

`ConcurrentHashMap` 的结构与实现已在《Java 集合框架》里讲过，这里只补并发容器各自的定位：

- **`ConcurrentSkipListMap`**：可排序的并发映射，基于跳表。
- **`CopyOnWriteArrayList`**：每次变更都复制出新数组，迭代器是快照，迭代过程中不支持变更操作；`removeAll` 之类的批量操作代价高。
- **`ConcurrentLinkedQueue`**：无界非阻塞队列，`size()` 是 O(n) 的遍历，批量操作同样不保证原子性。

并发容器的迭代器都是弱一致性的：它反映构造迭代器时或之后某个时刻的状态，不抛 `ConcurrentModificationException`。

## 12 虚拟线程、结构化并发与 ScopedValue

### 12.1 虚拟线程

虚拟线程是 JDK 21 正式发布的 API，它是调度在载体线程（carrier thread）上的用户态线程。几个由 JVM 决定的默认值：调度器并行度由 `jdk.virtualThreadScheduler.parallelism` 控制，缺省等于可用处理器数；调度器线程池上限由 `jdk.virtualThreadScheduler.maxPoolSize` 控制，缺省 256。虚拟线程没有默认名字，创建时需要自己命名；官方文档明确建议不要池化虚拟线程，需要限流时用 `Semaphore` 控制并发数。

pinning 的范围随版本收窄：JDK 21 的文档列出两种会固定载体线程的情况——在 `synchronized` 块内阻塞，以及调用 native / foreign 函数时阻塞；JDK 25 的文档只剩 native / foreign 这一种。JFR 事件里，`jdk.VirtualThreadStart` 与 `jdk.VirtualThreadEnd` 默认关闭，`jdk.VirtualThreadPinned` 默认开启且阈值 20 ms，`jdk.VirtualThreadSubmitFailed` 默认开启。

### 12.2 StructuredTaskScope

`StructuredTaskScope` 是 `public sealed interface StructuredTaskScope<T, R> extends AutoCloseable`，Since 21，其中 `open()`、`open(Joiner, …)`、`fork`、`join`、`isCancelled`、`close` 等方法 Since 25，**整体仍是 preview API**。它的核心约束是「任务的生命周期不超出作用域」：默认使用未命名的虚拟线程、没有超时；`join` 只能调用一次；`fork` 之后若不 `join` 就 `close` 会抛 `IllegalStateException`；从错误线程调用会抛 `WrongThreadException`。`Joiner` 的三个工厂方法是 `awaitAllSuccessfulOrThrow()`、`allSuccessfulOrThrow()` 与 `anySuccessfulResultOrThrow()`；`Subtask.State` 有 `UNAVAILABLE`、`SUCCESS`、`FAILED` 三态。JDK 25 的 API 中**没有** `throwIfFailed`。

### 12.3 ScopedValue

`ScopedValue` 是 `public final class ScopedValue<T>`，Since 25，已转正。它的 API Note 列出 `ThreadLocal` 的三个缺点（可变、生命周期不受约束、继承开销），并给出替代形式：绑定通过 `ScopedValue.where(...).run(...)` / `.call(...)` 建立；`get()` 在未绑定时抛 `NoSuchElementException`，另有 `orElse` / `orElseThrow` / `isBound` 三个查询方法。相关默认值：`java.lang.ScopedValue.cacheSize` 默认 16，`jdk.preserveScopedValueCache` 默认 `true`。值只在作用域内可见，并且只通过 `StructuredTaskScope` 继承给子任务，不随普通线程创建自动继承。

## 13 并发问题的观测与排查

### 13.1 jcmd 与 jfr

`jcmd` 提供了线程与 JFR 的诊断入口：

- `Thread.print`（`-e` 打印扩展信息，`-l` 打印锁信息）、`Thread.dump_to_file`（`-overwrite`、`-format`）；
- 虚拟线程相关：`Thread.vthread_scheduler`、`Thread.vthread_pollers`；
- JFR：`JFR.check`、`JFR.configure`、`JFR.dump`、`JFR.start`、`JFR.stop`、`JFR.view`；`JFR.configure` 可设 `samplethreads=true`、`stackdepth=64`、`thread_buffer_size=8k`；`JFR.start` 常用 `default.jfc` 与 `profile.jfc` 两个配置。

`jstack` 是实验性工具，官方文档注明不受支持，排查时应优先用 `jcmd Thread.print`。`jfr` 命令行另有 `jfr metadata` 与 `jfr print --events`，默认栈深度是 5。

```mermaid
flowchart TD
    A["发现并发问题"] --> B{"现象是什么"}
    B -->|线程卡住 / 死锁| C["jcmd Thread.print -l"]
    B -->|虚拟线程被 pin| D["JFR: jdk.VirtualThreadPinned"]
    B -->|性能与等待分布| E["JFR.start + profile.jfc"]
    B -->|程序内部查询| F["ThreadMXBean"]
    C --> G["读线程状态与锁持有关系"]
    D --> G
    E --> G
    F --> H["findDeadlockedThreads<br/>含 ownable synchronizers"]
    H --> G
    classDef entry fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef virt fill:#e9d5ff,stroke:#9333ea,color:#581c87
    classDef probe fill:#fde68a,stroke:#d97706,color:#78350f
    classDef out fill:#dcfce7,stroke:#16a34a,color:#14532d
    class A,B entry
    class D virt
    class C,E,F probe
    class G,H out
```

### 13.2 ThreadMXBean 的边界

`ThreadMXBean` **不支持虚拟线程**：`getThreadInfo` 对虚拟线程返回 `null`，涉及虚拟线程的死锁环也查不出来。死锁检测有两个方法：`findMonitorDeadlockedThreads()` 只找监视器锁形成的环；`findDeadlockedThreads()`（Since 1.6）还会检查 ownable synchronizers，可能抛 `UnsupportedOperationException`。线程争用监控默认是关闭的，且 javadoc 明确说明这些接口「not for synchronization control」——不能拿监控结果去控制程序行为。

## 小结

Java 并发的知识可以分成三层，规范层给的是可推理的语义，设施层给的是 JVM 的实现选择，类库层给的是可直接用的工具。

规范层的核心是 JMM：动作、同步顺序、happens-before、数据竞争。`synchronized` 与 `volatile` 各自提供一条边，`final` 提供构造期安全，线程的启动与 `join` 提供跨线程的传递。规范不承诺「读到的就是最新值」，只承诺「有边则可见」。

设施层的变化集中在锁：偏向锁已退场，轻量级锁成为默认，锁消除、锁粗化与自旋仍由 JIT 决定；JEP 491 让虚拟线程可以在 `synchronized` 中卸载。

类库层的结构是「AQS 提供 state + 队列 + 模板方法，其上长出锁与同步器」，再往上是线程池、异步编排、阻塞队列与并发集合，虚拟线程与结构化并发把「线程很贵」这一前提换掉。

读这一章时最值得留意的是版本差异：同一段代码在 JDK 8、17、21、25 下的行为与实现并不相同，凡涉及实现细节的结论都应回到当前版本的源码与 javadoc 核对。

## 练习

1. 用 §17.4.5 的边解释：为什么 `volatile` 引用 + 锁内初始化（双重检查锁定）是安全的，而去掉 `volatile` 之后不安全？请指明每一步依赖的是哪一条边。
2. 写一个 `volatile` 计数器与一个 `AtomicLong` 计数器，各用 8 个线程自增 100 万次，比较结果；再把 `AtomicLong` 换成 `LongAdder`，解释 `sum()` 为什么不是原子快照。
3. 用 `VarHandle` 分别以 Plain、Opaque、Release/Acquire、Volatile 四种模式访问同一个字段，写一段说明它们各自保证什么、不保证什么。
4. 实现一个最小的 AQS 子类（非可重入互斥锁），只实现 `tryAcquire` / `tryRelease` / `isHeldExclusively`，然后用它保护一个共享计数器，并说明 `state` 在你的实现里表示什么。
5. 用 `ReentrantLock` 的公平与非公平两种构造各跑一次 8 线程竞争，观察并解释吞吐差异的来源（提示：看 `NonfairSync.initialTryLock` 与 `FairSync.initialTryLock`）。
6. 构造一个 `ThreadPoolExecutor`：有界队列 + 自定义拒绝策略，让提交方在队列满时阻塞等待；验证 `shutdown()` 与 `shutdownNow()` 的差别。
7. 用 `CompletableFuture` 编排三个并行任务，要求任意一个失败时整体快速失败；分别用 `get()` 与 `join()` 观察异常类型的差别。
8. 写一段代码让虚拟线程在 `synchronized` 中阻塞（pinning），用 JFR 的 `jdk.VirtualThreadPinned` 事件确认它在 JDK 25 下是否仍会被记录；再对照 JDK 21 的文档说明差异。
9. 用 `StructuredTaskScope` 的 `Joiner` 实现「全部成功才继续」与「任意一个成功就继续」两种编排，并解释为什么 `fork` 之后必须 `join`。
10. 用 `jcmd Thread.print -l` 与 `ThreadMXBean.findDeadlockedThreads()` 分别排查一次人为构造的死锁，说明两者的覆盖范围差别。

---

> 本篇由 Agent 按用户指派产出（§2.3 通道一），`status` 固定为 `seed`，待用户审阅后自行调整状态。
> 写作前已联网检索并核对来源（见 frontmatter `source`）。需要说明的保留意见：
> 1. AQS 的节点状态机在 `jdk-17+35`、`jdk-21+35`、`jdk-25+36` 中都已是 `status` 字段加 `WAITING` / `COND` / `CANCELLED`，重写落地的确切 JDK 版本本次未能定位，因此第 7 章按当前源码描述，不按旧教材的状态机描述。
> 2. JEP 491 的说法是虚拟线程可以在 `synchronized` 中卸载，剩余的 pinning 只来自调用 native / foreign 函数时阻塞；部分二手资料（InfoQ、Quarkus 等）仍称 native 栈帧会 pin。本篇采用 JEP 原文。
> 3. `Executors` 的 javadoc 中没有「不建议用于生产环境」的表述，第 9.5 节只按源码参数组合说明，不引用该说法。
> 4. 第 8.5 节与第 11.3 节的定位描述均取自各类的 javadoc 原文，不含「应该用哪个」这类判断。
