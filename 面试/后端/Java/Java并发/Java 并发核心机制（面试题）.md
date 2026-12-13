---
uid: 2026-12-13-0002
title: Java 并发核心机制（面试题）
type: interview
domain: 面试
stack: java
topic: 并发
status: seed
created: 2026-12-13
updated: 2026-12-13
source:
  - 用户指派：根据学习笔记《Java 并发核心机制》（后端/Java/Java并发/）生成面试题与标准答案，按 AGENTS.md §2.3 通道一、§3.5 目录镜像规则产出
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html
  - https://jcp.org/en/jsr/detail?id=133
  - https://gee.cs.oswego.edu/dl/jmm/cookbook.html
  - https://gee.cs.oswego.edu/dl/jmm/ordering.html
  - https://openjdk.org/jeps/374
  - https://openjdk.org/jeps/491
  - https://bugs.openjdk.org/browse/JDK-8256425
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.State.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ThreadLocal.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/InheritableThreadLocal.html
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
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/AtomicIntegerFieldUpdater.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/AtomicStampedReference.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/AtomicMarkableReference.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/LongAdder.html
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
  - https://docs.oracle.com/en/java/javase/25/docs/core-libs/java/lang/virtual-threads.html
  - https://docs.oracle.com/en/java/javase/21/core-libs/java/lang/virtual-threads.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/jcmd.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/jstack.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/jfr.html
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/locks/AbstractQueuedSynchronizer.java
  - https://github.com/openjdk/jdk/blob/jdk-21%2B35/src/java.base/share/classes/java/util/concurrent/locks/AbstractQueuedSynchronizer.java
  - https://github.com/openjdk/jdk/blob/jdk-17%2B35/src/java.base/share/classes/java/util/concurrent/locks/AbstractQueuedSynchronizer.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/locks/ReentrantLock.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/Executors.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/atomic/Striped64.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/atomic/AtomicInteger.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/jdk/internal/misc/Unsafe.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/sun/misc/Unsafe.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/hotspot/share/runtime/globals.hpp
related:
  - "[[Java 并发核心机制]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Java 并发核心机制]]"
tags:
  - domain/面试
  - stack/java
  - type/interview
  - status/seed
---

# Java 并发核心机制（面试题）

配套学习笔记：[[Java 并发核心机制]]（covers 关系：本篇 → 学习笔记）。

使用方式：先脱稿回答，再对照标准答案；涉及版本差异的题目，先说清自己答的是哪个 JDK。题目按学习笔记章节组织，追问用于模拟连环深入。「实战复盘」段由本人在真实面试后补充。

## 1 并发的三个问题与 Java 内存模型

**Q1. 什么是 happens-before？规范给出了哪些边？**

标准答案：happens-before 是 JMM 里用来判断「一个动作的结果是否对另一个动作可见」的偏序关系。规范本身只定义了几条基本规则：程序次序规则（同一线程内按程序顺序）、监视器锁规则（unlock 先于后续对同一锁的 lock）、`volatile` 规则（对同一 `volatile` 变量的写先于后续读）、线程启动规则（`start()` 先于该线程内的任何动作）、线程终止规则（线程内的所有动作先于其它线程从 `join()` 返回）、中断规则、以及对象终结规则。其余结论由这些规则推导而来，而不是靠「时间上先发生」。

追问：「时间上先发生」和 happens-before 是一回事吗？——不是。规范明确说 happens-before 是偏序且不要求与时间顺序一致，两个动作没有 happens-before 关系时可能发生数据竞争，即使它们在时间上先后执行。

**Q2. 什么是数据竞争？「正确同步」的条件是什么？**

标准答案：数据竞争指两个或多个线程访问同一个非 `volatile` 变量、至少有一个访问是写、且这些访问之间没有 happens-before 关系。规范规定：程序正确同步，则所有动作表现为按一个全局顺序执行（顺序一致）；程序未正确同步，则可能出现数据竞争，行为只受 happens-before 约束。

追问：把一个变量声明成 `volatile` 就消除数据竞争了吗？——对**该变量**的读写而言是；对其它共享变量，如果它们之间仍没有边，照样存在数据竞争。

**Q3. 64 位的 `long` 和 `double` 读写是原子的吗？**

标准答案：不一定。规范规定非 `volatile` 的 `long` 与 `double` 的读写可能被拆成两次 32 位访问，因此不是按位原子的，可能出现 word tearing（读到一个「一半新一半旧」的值）。声明为 `volatile` 的 `long` / `double` 则保证按位原子。规范同时说明：实际实现中 64 位 JVM 上普通 `long` / `double` 读写通常是原子的，但**不应依赖**这一点。

追问：word tearing 只影响 `long` / `double` 吗？——规范把 word tearing 定义为「对一个 `volatile` 或非 `volatile` 变量的读写被视为单个动作的程度」，对引用类型和不超过 32 位的基本类型是按位原子的；`long` / `double` 是被特别点名的例外。

**Q4. `Thread.sleep` 和 `Thread.yield` 有同步语义吗？**

标准答案：没有。规范明确写出：sleep 与 yield 都不提供任何同步语义，具体来说它们不会在内存上建立 happens-before 关系，也不保证「唤醒后能看到别人写的数据」。要建立可见性，必须用 `volatile`、`synchronized`、原子类或 `java.util.concurrent` 里的工具。

追问：那 `Thread.sleep` 会释放它持有的监视器锁吗？——不会。`Object.wait()` 才会释放锁；`sleep` 在持有锁时睡眠，其它线程拿不到锁。

## 2 线程：生命周期、中断与线程本地状态

**Q5. Java 线程有哪几种状态？它们和操作系统线程状态是什么关系？**

标准答案：`Thread.State` 有六种：`NEW`（已创建未启动）、`RUNNABLE`（正在运行或等待 CPU）、`BLOCKED`（等待获取监视器锁）、`WAITING`（无限期等待另一个线程的特定动作，如 `wait()`、`join()`、`LockSupport.park()`）、`TIMED_WAITING`（带超时的等待，如带参的 `wait` / `sleep` / `join` / `parkNanos`）、`TERMINATED`（已退出）。这六种是 JVM 层面的状态，与操作系统调度状态不是一一对应。

追问：`RUNNABLE` 包含「就绪」吗？——包含。规范把「正在执行」与「等待被调度」都归入 `RUNNABLE`，所以看状态是 `RUNNABLE` 不代表它真的在 CPU 上跑。

**Q6. 同一个 `Thread` 对象能 `start()` 两次吗？直接调用 `run()` 会怎样？**

标准答案：`start()` 只能调用一次，第二次抛 `IllegalThreadStateException`；`run()` 只是普通方法，直接调用会在**当前线程**里同步执行，不会启动新线程。对虚拟线程而言，`run()` 直接调用不起作用——虚拟线程的 `run()` 不做任何事。

追问：守护线程与优先级如何继承？——新线程默认继承创建者的守护属性与优先级；虚拟线程则固定是守护线程、优先级固定为 `NORM_PRIORITY`，不受父线程影响。

**Q7. 中断的语义是什么？`interrupted()` 与 `isInterrupted()` 有什么区别？**

标准答案：中断只是一个协作信号，被中断的线程可以自己决定如何响应。响应方式分四类：阻塞在 `Object.wait` / `Thread.join` / `Thread.sleep` 时抛 `InterruptedException` 并**清除**中断状态；`InterruptibleChannel` 的操作会关闭通道并置中断状态；`Selector` 会提前返回；其它情况下只是把中断状态置位，线程需要主动检查。`interrupted()` 是静态方法，会**清除**中断状态；`isInterrupted()` 是实例方法，不清除。

追问：捕获 `InterruptedException` 后该怎么做？——要么向上抛出，要么调用 `Thread.currentThread().interrupt()` 恢复中断状态，否则中断信号就丢了。`ThreadPoolExecutor` 在 `runWorker` 里就是按这个原则重新置位。

**Q8. `ThreadLocal` 为什么可能内存泄漏？`InheritableThreadLocal` 的 `childValue` 在哪个线程执行？**

标准答案：`ThreadLocalMap.Entry extends WeakReference<ThreadLocal<?>>`，键是弱引用、值是强引用。线程结束后 ThreadLocalMap 会随线程一起回收，但**线程长期存活**（典型是线程池里的核心线程）时，键被回收后留下的「值强引用」就没人清理——源码里只有当表空间不够时才会顺手清理过期条目，所以长时间存活的线程上大量使用 `ThreadLocal` 会有风险。`InheritableThreadLocal.childValue` 在**父线程**中调用，用于决定子线程拿到的初始值；是否继承由 `Thread.inheritInheritableThreadLocals` 控制。

追问：虚拟线程上用 `ThreadLocal` 有什么不同？——虚拟线程数量可以很大，每个线程一份 ThreadLocalMap 的开销会被放大，官方文档对此有专门提醒，并提供了 `jdk.traceVirtualThreadLocals` 用于追踪；`ScopedValue` 是 JDK 25 提供的替代方案（见 Q48）。

## 3 synchronized 与监视器锁

**Q9. `Object.wait` / `notify` 的规范语义是什么？和 `sleep` 的差别在哪？**

标准答案：每个对象都有一个监视器和一个等待集（wait set）。`wait()` 必须在持有该对象监视器时调用，否则抛 `IllegalMonitorStateException`；调用后线程释放监视器并进入等待集，直到被 `notify` / `notifyAll` 唤醒、被中断、或超时。唤醒后线程要**重新竞争并获取**监视器才能从 `wait()` 返回，所以返回并不代表条件成立，必须用 `while` 循环重新检查条件。`sleep` 不释放锁，也不涉及等待集。

追问：为什么用 `notifyAll` 而不是 `notify`？——`notify` 只唤醒等待集里的一个线程，如果被唤醒的线程发现条件不成立而继续等待，其它本可以继续的线程可能永远不被唤醒（信号丢失）；`notifyAll` 让所有等待者重新竞争并各自检查条件，避免这种丢失。

**Q10. 偏向锁现在还存在吗？**

标准答案：不存在了。JEP 374（JDK 15）把偏向锁置为默认关闭并废弃，JDK-8256425 把它标记为 obsolete；到 JDK 25 的 HotSpot 源码里已经没有 `biased` 相关的全局参数，`LockingMode` 的默认值是 `LM_LIGHTWEIGHT`（轻量级锁，且该值本身也标了 Deprecated）。所以「偏向锁」只应作为历史背景出现，不能再说它是默认锁策略。

追问：为什么去掉？——JEP 374 给出的理由是偏向锁的撤销需要安全点、与现代大量使用原子操作的并发类库交互时收益有限、且带来实现复杂度。

**Q11. 锁消除、锁粗化、锁膨胀这些优化各自在做什么？**

标准答案：

- **锁消除**：JIT 确认锁对象不会被其它线程共享时（典型是逃逸分析证明对象不逃逸），直接去掉加解锁开销，由 `-XX:+EliminateLocks` 控制。
- **锁粗化**：把相邻的多次加解锁合并成一次，减少重复开销，由 `do_locks_coarsening` 相关逻辑决定。
- **锁膨胀**：轻量级锁竞争失败后升级为重量级锁（`ObjectMonitor`），之后竞争者会先尝试自旋（`ObjectMonitor::try_spin`）再阻塞。
- 嵌套锁消除（`EliminateNestedLocks`）与逃逸分析（`DoEscapeAnalysis`）配合处理嵌套同步块。

追问：JDK 25 还有 `-XX:+UseAdaptiveSpin` 这个参数吗？——没有，在 JDK 25 的源码里找不到该参数；自适应自旋由运行时内部逻辑决定。

**Q12. 虚拟线程在 `synchronized` 里阻塞会怎样？JDK 24 之后有什么变化？**

标准答案：JDK 21 的文档列出两种 pinning——在 `synchronized` 块内阻塞，以及调用 native / foreign 函数时阻塞；被 pin 住时载体线程无法卸载，虚拟线程的优势就失效了。JEP 491（JDK 24）改变了这一点：根因是监视器被记录在**平台线程**上，改造后虚拟线程可以获取、持有、释放监视器，并在阻塞获取监视器或调用 `Object.wait()` 时卸载。剩下的 pinning 只来自 native 代码回调进 Java 时阻塞。

追问：JEP 491 之后还需要把 `synchronized` 改写成 `ReentrantLock` 吗？——不需要，JEP 明确说无需为虚拟线程迁移到 `ReentrantLock`；它还依赖 Java 23 对 JVM TI `GetObjectMonitorUsage` 的改动，并移除了 `jdk.tracePinnedThreads`，改用增强后的 `jdk.VirtualThreadPinned` JFR 事件。

## 4 volatile：可见性与有序性

**Q13. `volatile` 保证什么，不保证什么？**

标准答案：保证两件事：对同一 `volatile` 变量的写 happens-before 后续的读，因此写的结果对后续读可见；`volatile` 读写具有顺序一致性语义，不能被重排。它**不保证**复合操作的原子性（`count++` 仍然是读-改-写三步）、不保证多个 `volatile` 变量之间的原子性、也不保证依赖之前写入的普通变量一定可见（除非那条路径上有边）。

追问：`volatile` 变量能用于 `long` / `double` 的原子性吗？——能，声明为 `volatile` 的 64 位基本类型保证按位原子（对应 Q3）。

**Q14. 有了 `volatile` 为什么还需要锁？**

标准答案：两者提供的保证不同。`volatile` 只给单个变量的可见性与有序性，不给互斥；锁提供互斥与「临界区内所有写入都受保护」的语义。用锁保护一个对象时，临界区内对**任何**变量的写入都对后续获取同一锁的线程可见，而 `volatile` 只对它自己那一个变量生效。

追问：锁的内存语义由什么保证？——`Lock` 接口的 javadoc 规定所有 `Lock` 实现必须强制执行与内置监视器锁相同的内存同步语义。

**Q15. 双重检查锁定为什么必须给引用加 `volatile`？**

标准答案：因为 `new` 一个对象至少包含「分配内存、初始化构造器、把引用赋给字段」这几步，没有 happens-before 边时这些步骤可以被重排，其它线程可能读到「非 null 但构造尚未完成」的引用。`volatile` 提供了「写入引用 → 后续读到该引用」这条边，从而保证读到引用时构造已经完成。只靠 `synchronized` 是不够的，因为第一次判空在锁外。

追问：单例还有别的写法吗？——用静态初始化器（类初始化过程本身是线程安全的）、用枚举、或者用 `final` 字段加安全发布（见下一章），都可以避开 DCL 的双重检查。

## 5 final 字段与安全发布

**Q16. `final` 字段提供了什么保证？什么情况下保证会失效？**

标准答案：规范 §17.5 规定，对象「完全初始化」= 构造器结束；在此之后才能看到该对象引用的线程，保证能看到 `final` 字段的正确初始化值。实现上在构造器退出（正常或异常）时发生 freeze 动作。保证失效的典型情况是 **this 逃逸**——构造器结束前把被构造对象的引用写到了其它线程可见的位置，此时其它线程可能在 freeze 之前就拿到引用。

追问：构造器委托时会怎样？——若一个构造器调用另一个构造器、由后者设置 `final` 字段，freeze 发生在被调用构造器的末尾。

**Q17. 常见的「安全发布」有哪几种形式？**

标准答案：都依赖一条 happens-before 边：把引用写入 `volatile` 字段；在监视器锁保护下写入引用；通过 `Thread.start()` 传递（启动前的写入对新线程可见）；通过 `Thread.join()` 传递（线程结束前的写入对 `join()` 返回后的代码可见）；把字段声明为 `final` 且构造器不泄漏 `this`。缺少任何一条边时，读方可能看到构造中的对象。

追问：「把对象放进 `ConcurrentHashMap` 就安全了吗」？——`ConcurrentHashMap` 自身的写有 happens-before 保证，但对象**构造完成**这件事仍取决于构造过程本身是否有边；如果构造器里泄漏了 `this`，放进并发容器并不能补救。

**Q18. record 的组件字段在并发上有什么优势？**

标准答案：规范规定 record 类隐式 `final`，组件对应隐式声明的 `private` 字段与 `public` 访问器，且组件字段是 `private`、`final`、非 `static`——因此适用 §17.5 的 `final` 字段初始化安全保证。配合「构造器不泄漏 `this`」，record 是天然适合跨线程传递的值载体。

追问：反射能改 record 的组件字段吗？——不能。`sun.misc.Unsafe` 的 `objectFieldOffset` 对 record class 直接抛 `UnsupportedOperationException`；规范里 §17.5.3 定义了反射修改 `final` 字段时的 final-field-safe context，但它不覆盖 record 的不可变语义。

## 6 CAS、原子类与 VarHandle

**Q19. CAS 的语义是什么？为什么会有 ABA 问题？**

标准答案：一次 CAS 等价于「一次 volatile 读 + 一次 volatile 写」的原子条件更新：在硬件上 x86 用 `cmpxchg`、arm 用 LL/SC。ABA 指的是值从 A 变成 B 又变回 A，CAS 只比较当前值，无法感知中间发生过变化，可能错误地认为「没人动过」。JDK 提供 `AtomicStampedReference`（引用 + `int` 版本号）与 `AtomicMarkableReference`（引用 + `boolean` 标记）来携带额外信息；这两个类的 javadoc 里并没有使用「ABA」这个术语。

追问：什么时候必须用带版本号的原子引用？——当「值相同但语义已变」会造成错误结果时，例如无锁栈的节点复用、缓存条目被替换后又回到同一个值。

**Q20. `VarHandle` 的访问模式有哪些？字段声明为 `volatile` 后用 Plain 模式访问会怎样？**

标准答案：`VarHandle`（Since 9）把访问分成五类：read、write、atomic update、numeric atomic update、bitwise atomic update，`VarHandle.AccessMode` 共 31 个枚举常量。内存序由弱到强是 Plain（仅保证引用与 ≤32 位基本类型按位原子）< Opaque（按位原子且对同一变量相干有序）< Release/Acquire（追加因果序）< Volatile（全序）。关键规则是：「Access modes will override any memory ordering effects specified at the declaration site of a variable」——字段声明为 `volatile`，用 Plain 模式的 `get` 访问就按 Plain 处理，声明处的内存序**不生效**。

追问：`VarHandle` 还有什么能力？——提供 `fullFence` / `acquireFence` / `releaseFence` / `loadLoadFence` / `storeStoreFence` 五个栅栏方法；对只读（`final` 字段）的 VarHandle 做写或原子更新会抛 `UnsupportedOperationException`；`hasInvokeExactBehavior()` 自 JDK 16 起可用。

**Q21. `AtomicInteger` 的 API 演进说明了什么？`weakCompareAndSet(int, int)` 为什么被废弃？**

标准答案：`AtomicInteger` Since 1.5 出现，`lazySet` Since 1.6，`getAndUpdate` / `updateAndGet` / `getAndAccumulate` / `accumulateAndGet` Since 1.8，Since 9 新增 `getPlain` / `setPlain` / `getOpaque` / `setOpaque` / `getAcquire` / `setRelease` / `compareAndExchange(+Acquire/Release)` / `weakCompareAndSetPlain|Volatile|Acquire|Release`。旧的三参数重载 `weakCompareAndSet(int, int)` 被标为 `@Deprecated(since="9")`，官方理由是「plain memory effects but the method name implies volatile memory effects」——方法名暗示了 volatile 语义，实现却只有 plain 语义。类文档要求读者去看 `VarHandle` 规范了解各种原子访问的属性。

追问：`AtomicIntegerFieldUpdater` 的保证一样强吗？——更弱。它的 javadoc 明示其 `compareAndSet` 只对**同一个 updater** 的 `compareAndSet` / `set` 保证原子性，且只能作用于指定类的 `volatile int` 字段。

**Q22. `LongAdder` 为什么快？`sum()` 能当精确值用吗？**

标准答案：`LongAdder`（Since 1.8）用多个变量共同维护一个和，发生竞争时变量集合会动态增长以降低竞争，javadoc 的取舍是「高竞争下预期吞吐显著更高，代价是更高的空间消耗」。`Striped64` 的实现细节是：无竞争时全部更新 `base`；首次竞争（`base` CAS 失败）时表初始化为 2，之后翻倍直到不少于 CPU 数；表大小保持 2 的幂，索引用每线程哈希；`Cell` 用 `@Contended` 填充避免相邻 Cell 共享缓存行；`cellsBusy` 是自旋锁。`sum()` **不是原子快照**，`reset()` 是「intrinsically racy」，都不能当精确值用。

追问：计数场景该选 `AtomicLong` 还是 `LongAdder`？——取决于是否需要精确读数：需要精确值时用 `AtomicLong`；只需要最终近似统计、且写多读少、竞争激烈时用 `LongAdder`。

**Q23. `Unsafe` 现在是什么状态？原子类还在用吗？**

标准答案：有两个类。`jdk.internal.misc.Unsafe`（JDK 25）提供 `compareAndSetInt` / `compareAndExchangeInt(+Acquire/Release)` / `weakCompareAndSetIntPlain|Acquire|Release` / `getAndAddInt` 等，方法名里已没有 `compareAndSwapXxx`。`sun.misc.Unsafe`（`jdk.unsupported` 模块）保留 `compareAndSwapObject/Int/Long`，但全部标为 `@Deprecated(since="23", forRemoval=true)`，内存访问由系统属性 `sun.misc.unsafe.memory.access`（`allow` / `warn` / `debug` / `deny`）控制，`objectFieldOffset(Field)` 等自 18 起废弃。原子类方面，JDK 25 的 `AtomicInteger` / `AtomicLong` **仍在用** `jdk.internal.misc.Unsafe`，源码注释写着「This class intended to be implemented using VarHandles, but there are unresolved cyclic startup dependencies.」；`AtomicReference` 与 `Striped64` 则已改用 `VarHandle`。所以这一族类在 JDK 25 是混合实现。

追问：这说明什么？——「原子类全部基于 VarHandle」是常见但不准确的说法；回答时应说明版本差异。

## 7 AQS：同步器框架

**Q24. AQS 提供了什么？子类要实现什么？**

标准答案：三样东西。一个状态字段 `private volatile int state`（访问器 `getState` / `setState` / `compareAndSetState` 是 `protected final`）；一个等待队列，字段是 `volatile Node head` 与 `volatile Node tail`，`Node` 是 `abstract static class`，有 `prev` / `next` / `waiter` / `status` 四个字段，状态位为 `WAITING = 1`、`CANCELLED = 0x80000000`、`COND = 2`，具体子类是 `ExclusiveNode` / `SharedNode` / `ConditionNode`；一组模板方法 `tryAcquire` / `tryRelease` / `tryAcquireShared` / `tryReleaseShared` / `isHeldExclusively`，默认实现都抛 `UnsupportedOperationException`，其余方法都是 `final`。源码注释说明队列是 CLH 队列的变体，用显式的 `prev` / `next` 链接加上 `status` 字段把自旋锁队列改造成阻塞同步器的队列。

追问：子类需要自己写队列逻辑吗？——不需要。子类只实现 `try*` 模板方法并定义 `state` 的含义，入队、阻塞、唤醒都由 AQS 的 `final` 方法完成。

**Q25. 独占模式与共享模式有什么区别？`tryAcquireShared` 的返回值怎么解读？**

标准答案：AQS 支持独占、共享或两者兼有，两种模式**共用同一条 FIFO 队列**。`tryAcquireShared` 的返回值有三种含义：负数表示获取失败；0 表示本次成功但后续的共享获取不会成功；正数表示成功且后续共享获取可能成功。独占模式用 `tryAcquire` / `tryRelease`，共享模式用 `tryAcquireShared` / `tryReleaseShared`。

追问：为什么共享模式需要「后续是否还能成功」这个信息？——因为共享模式允许多个线程同时通过，唤醒时需要判断是否继续向后传播。

**Q26. `Condition` 是怎么把等待线程转移回同步队列的？**

标准答案：AQS 内部类 `ConditionObject` 实现 `Condition` 与 `Serializable`，维护 `private transient ConditionNode firstWaiter` 与 `lastWaiter` 两条引用。唤醒时的转移逻辑在 `private void doSignal(ConditionNode first, boolean all)`，注释是「Removes and transfers one or all waiters to sync queue.」——核心是 `first.getAndUnsetStatus(COND)` 之后调用 `enqueue(first)` 把节点挂回同步队列。配套方法还有 `enableWait`、`canReacquire`、`unlinkCancelledWaiters`、`newConditionNode`，以及唤醒辅助 `signalNext` 与 `signalNextIfShared`。

追问：`await` 之前必须持锁吗？——必须。`Condition` 的 `await` / `signal` 在未持锁时抛 `IllegalMonitorStateException`；`ReentrantLock.newCondition()` 的 javadoc 还说明等待线程按 FIFO 顺序被唤醒。

**Q27. 很多资料说 AQS 的节点状态是 `waitStatus` 加 `SIGNAL` / `CONDITION` / `PROPAGATE`，这还准确吗？**

标准答案：按当前源码已经**不准确**。在 `jdk-17+35`、`jdk-21+35`、`jdk-25+36` 的 AQS 源码里都找不到 `transferForSignal`、`transferAfterCancelledWait`、`Node.waitStatus`，也找不到 `SIGNAL` / `CONDITION` / `PROPAGATE` 常量，只有 `CANCELLED = 0x80000000`。现代 AQS 的节点状态是 `status` 字段加 `WAITING` / `COND` / `CANCELLED`。

追问：这次重写是哪个版本落地的？——本次检索未能定位确切版本，回答时应说明「按当前源码如此，教材描述的是旧实现」。

## 8 显式锁与同步器

**Q28. `Lock` 与 `synchronized` 的核心差别是什么？**

标准答案：`synchronized` 强制加解锁都发生在块结构里，块结束自动释放；`Lock` 没有块结构，因此**没有自动释放**，必须在 `finally` 里 `unlock()`。作为补偿，`Lock` 提供 `tryLock()`、`lockInterruptibly()`、`tryLock(long, TimeUnit)`。规范层面要求所有 `Lock` 实现强制执行与内置监视器锁相同的内存同步语义。

追问：`tryLock()` 失败后该怎么处理？——`tryLock()` 立即返回，失败时不能进临界区；不要把它当成 `lock()` 的替代品，否则等于把「拿不到锁」当成正常路径。

**Q29. `ReentrantLock` 默认公平吗？`tryLock()` 会守公平吗？**

标准答案：默认**非公平**，`ReentrantLock()` 等价于 `ReentrantLock(false)`。公平性有代价：javadoc 写明多线程访问公平锁的程序整体吞吐可能更低（甚至低很多），换来的是获取锁的时间方差更小与无饥饿保证。`tryLock()` **不守公平**：即使构造时选了公平策略，`tryLock()` 只要锁可用就会立即获取，不管是否有其它线程在等待，javadoc 把这种行为称为 barging；而带超时的 `tryLock(long, TimeUnit)` 在公平锁下不会抢在等待线程之前获取。

追问：`tryLock(long, TimeUnit)` 期间被中断会怎样？——中断优先于超时与重入；`lockInterruptibly()` 同样「优先响应中断而不是正常或重入获取」。

**Q30. `ReentrantReadWriteLock` 支持锁降级吗？支持锁升级吗？**

标准答案：支持降级，不支持升级。javadoc 写明：写锁持有者可以获取读锁，反之不行——读锁持有者尝试获取写锁**永远不会成功**；重入允许通过「先拿写锁、再拿读锁、然后释放写锁」实现降级，而从读锁升级到写锁是不可能的。另外，读锁的 `newCondition()` 抛 `UnsupportedOperationException`。

追问：默认公平吗？——默认非公平（Non-fair mode (default)）。

**Q31. `StampedLock` 和前两种锁有什么本质不同？**

标准答案：`StampedLock`（Since 1.8）有三种模式：Writing、Reading、Optimistic Reading。乐观读用 `tryOptimisticRead()` 拿一个 stamp，用完 `validate(long)` 判断自拿到该 stamp 以来是否有写锁获取过——`validate` 返回 `true` 表示期间没有写锁。它的两条特殊约定是：**不可重入**，以及**没有所有权概念**——一个线程获取的锁可以在另一个线程释放或转换。它不直接实现 `Lock` / `ReadWriteLock`，而是通过 `asReadLock()` / `asWriteLock()` / `asReadWriteLock()` 提供视图（前两者的 `newCondition()` 抛 `UnsupportedOperationException`）；`isWriteLockStamp` / `isReadLockStamp` / `isLockStamp` / `isOptimisticReadStamp` 自 JDK 10 起可用。

追问：乐观读失败后怎么办？——`validate` 返回 `false` 说明数据可能已被修改，需要改用悲观读锁重新读取并重新校验。

**Q32. `Semaphore`、`CountDownLatch`、`CyclicBarrier`、`Phaser` 各自解决什么问题？**

标准答案：

| 工具 | 定位 | 关键语义 |
|---|---|---|
| `Semaphore` | 计数信号量 | 维护一组许可，`acquire()` 在无许可时阻塞；`Semaphore(int permits)` 是非公平设置 |
| `CountDownLatch` | 一次性倒计数门闩 | 让一个或多个线程等待其它线程完成一组操作；「This is a one-shot phenomenon」，计数到 0 后不可重置 |
| `CyclicBarrier` | 可重用屏障 | 让一组线程互相等待到同一个屏障点；支持 `barrierAction` 与 `reset()` |
| `Phaser` | 更灵活的屏障 | 支持动态注册参与者与 phase number |

追问：为什么会有两种屏障？——`CountDownLatch` 的等待方向是「等别人完成」（一次性），`CyclicBarrier` 是「等所有人到齐」（可重复）；`Phaser` 在后者基础上支持参与者动态增减。

## 9 线程池与 Executor 框架

**Q33. `ThreadPoolExecutor` 的构造参数有哪些？状态与线程数是怎么编码的？**

标准答案：七参数构造器：核心线程数、最大线程数、空闲存活时间与单位、任务队列、线程工厂、拒绝策略；参数非法（负数，或最大线程数小于核心线程数）抛 `IllegalArgumentException`；线程工厂缺省 `Executors.defaultThreadFactory()`，拒绝策略缺省 `AbortPolicy`。内部用 `ctl` 一个 `int` 同时编码状态与线程数：`COUNT_BITS = Integer.SIZE - 3`，状态常量是 `RUNNING = -1 << COUNT_BITS`、`SHUTDOWN = 0`、`STOP = 1`、`TIDYING = 2`、`TERMINATED = 3 << COUNT_BITS`，工作线程数上限是 2^29 − 1。

追问：状态怎么迁移？——`RUNNING` 经 `shutdown()` 到 `SHUTDOWN`、经 `shutdownNow()` 到 `STOP`；`SHUTDOWN` 队列清空且工作线程为 0 时到 `TIDYING`；`STOP` 工作线程为 0 时到 `TIDYING`；`TIDYING` 执行完 `terminated()` 钩子到 `TERMINATED`。

**Q34. 队列选型如何影响线程池行为？**

标准答案：javadoc 给出三种策略。直接传递（`SynchronousQueue`）：任务不排队，提交时必须有线程接手，否则新建线程，配合很大的 `maximumPoolSize` 可避免排队。无界队列（如默认容量的 `LinkedBlockingQueue`）：核心线程忙时任务进队列，此时 `maximumPoolSize` **不起作用**，线程池最多创建 `corePoolSize` 个线程。有界队列（如 `ArrayBlockingQueue`）：队列满才创建超过核心数的线程直到 `maximumPoolSize`，队列长度与最大线程数之间需要权衡。

追问：为什么「无界队列 + 固定线程数」容易出问题？——任务会在队列里无限堆积，内存持续增长直到 OOM，而且处理延迟随队列长度线性增长。

**Q35. 四种内置拒绝策略分别做什么？**

标准答案：`AbortPolicy`（默认）抛 `RejectedExecutionException`；`CallerRunsPolicy` 由提交任务的线程直接执行（执行器已关闭时丢弃任务）；`DiscardPolicy` 静默丢弃；`DiscardOldestPolicy` 丢弃队列中最老的未处理任务后重试，javadoc 明确指出这种策略在实践中很少可取。

追问：为什么 `DiscardOldestPolicy` 很少可取？——它会静默丢掉别人已经排队的任务，且丢弃发生在提交方不知情的情况下，任务语义可能不再成立。

**Q36. `execute` 与 `submit` 有什么区别？`shutdown` 与 `shutdownNow` 有什么区别？**

标准答案：`execute(Runnable)` 直接执行任务；`submit` 提交可返回值的任务并返回 `Future`，任务被 `FutureTask` 包装，任务内部抛出的异常会被捕获进 `Future`，不会交给线程的未捕获异常处理器。`shutdown()` 让已提交的任务继续执行完、不再接受新任务；`shutdownNow()` 尝试停止正在执行的任务、不再启动等待中的任务并返回等待执行的任务列表，但 javadoc 提醒「There are no guarantees beyond best-effort attempts to stop processing actively executing tasks.」`awaitTermination` 阻塞直到任务全部完成、超时或当前线程被中断。

追问：线程池里的线程会响应中断吗？——只有 `shutdownNow` 与 `Future.cancel(true)` 这类显式路径会中断；`shutdown()` 不会中断正在执行的任务。

**Q37. `Executors` 的工厂方法各是什么参数组合？它们在生产中有什么问题？**

标准答案：源码里的参数组合是：`newFixedThreadPool(n)` = `(n, n, 0L, MILLISECONDS, new LinkedBlockingQueue<>())`；`newSingleThreadExecutor()` = `(1, 1, 0L, MILLISECONDS, LinkedBlockingQueue)` 并外包 `AutoShutdownDelegatedExecutorService`；`newCachedThreadPool()` = `(0, Integer.MAX_VALUE, 60L, SECONDS, SynchronousQueue)`；`newWorkStealingPool()` = `new ForkJoinPool(parallelism, defaultForkJoinWorkerThreadFactory, null, true)`；`newScheduledThreadPool()` = `new ScheduledThreadPoolExecutor(...)`；`newThreadPerTaskExecutor()` = `ThreadPerTaskExecutor.create(...)`；`newVirtualThreadPerTaskExecutor()` = `Thread.ofVirtual().factory()`。前两个用无界队列，后一个最大线程数是 `Integer.MAX_VALUE`。`defaultThreadFactory()` 创建非守护、`NORM_PRIORITY`、名字形如 `pool-N-thread-M` 的线程；`privilegedThreadFactory()` 自 JDK 17 起废弃。

追问：「`Executors` 不建议用于生产」是官方说法吗？——不是。`Executors` 的 javadoc 里没有这句话；问题只能从参数组合本身推出来（无界队列的堆积风险、几乎无上限的线程数），回答时说清依据即可。

**Q38. `ScheduledThreadPoolExecutor` 有哪几个容易踩的默认值？**

标准答案：核心线程数固定、队列无界，因此 `maximumPoolSize` 没有实际作用。三个开关的默认值：`setRemoveOnCancelPolicy` 默认 `false`（已取消的任务仍留在队列中），`ExecuteExistingDelayedTasksAfterShutdownPolicy` 默认 `true`，`ContinueExistingPeriodicTasksAfterShutdownPolicy` 默认 `false`。

追问：取消的任务留在队列里会怎样？——`removeOnCancelPolicy` 为 `false` 时，已取消的延迟任务不会被立即移除，会一直占着队列直到到期，长期运行会积压内存。

## 10 Future、CompletableFuture 与异步编排

**Q39. `Future.cancel` 的语义是什么？`get()` 可能抛哪些异常？**

标准答案：`cancel(boolean mayInterruptIfRunning)` 尝试取消计算：任务已完成时返回 `false`；`mayInterruptIfRunning` 为 `true` 时应中断正在执行该任务的线程。`isDone()` 在正常完成、异常完成或取消后都为 `true`。`get()` 阻塞直到完成，可能抛 `InterruptedException`、`ExecutionException`、`CancellationException`。JDK 19 起新增 `resultNow()`、`exceptionNow()`、`state()` 三个不阻塞的方法。

追问：取消后 `get()` 会一直等吗？——不会，任务被取消后 `get()` 抛 `CancellationException`。

**Q40. `CompletableFuture` 的默认执行器是什么？`get` 与 `join` 抛的异常一样吗？**

标准答案：不带 `async` 的依赖动作在完成该 `Future` 的线程中执行（已完成则在调用者线程执行）；带 `async` 的动作缺省用 `ForkJoinPool.commonPool()`，`defaultExecutor()` 返回的就是它。异常类型不同：`get()` 抛 `ExecutionException`，`join()` 与 `getNow()` 抛 `CompletionException`。`cancel` 的实现是 `completeExceptionally(new CancellationException())`——它**不会**中断底层任务。超时用 `orTimeout` / `completeOnTimeout`。

追问：为什么 `cancel` 不中断任务？——`CompletableFuture` 只是完成状态的一层封装，它不持有执行任务的线程引用，所以只能把完成状态改成异常完成。

**Q41. `ForkJoinPool.commonPool()` 能被关闭吗？默认并行度是多少？**

标准答案：不能。公共池是静态的、全局共享的，对它调用 `shutdown()` 不起作用。并行度默认等于可用处理器数，可用系统属性 `common.parallelism` 调整，但 javadoc 注明「Usage is discouraged」；`common.maximumSpares` 默认 256，运行线程数上限 32767。

追问：在公共池里跑阻塞任务有什么问题？——公共池的并行度按 CPU 数设置，阻塞会占住工作线程；阻塞任务应放到自定义池或用 `ForkJoinPool.ManagedBlocker`。

## 11 阻塞队列与并发集合

**Q42. `BlockingQueue` 的四组行为分别是什么？为什么不接受 `null`？**

标准答案：同一组操作有四种行为——抛异常（`add` / `remove` / `element`）、返回特殊值（`offer` / `poll` / `peek`）、阻塞（`put` / `take`）、超时（`offer(e, time, unit)` / `poll(time, unit)`）。队列不允许 `null`，因为 `null` 被保留用作「操作失败」的哨兵值。`remainingCapacity()` 返回剩余容量；批量操作（`addAll`、`removeAll`、`retainAll`、`containsAll`）**不保证原子性**；接口没有 `close`，所以「生产结束」的信号通常用毒丸约定实现。

追问：为什么批量操作不保证原子性很重要？——在并发场景下用 `addAll` 往阻塞队列里塞一批数据，其它线程可能看到部分元素，不能把它当成「要么全进要么全不进」的原子操作。

**Q43. 主要阻塞队列实现的容量特性是什么？**

标准答案：`ArrayBlockingQueue` 有界、构造时可指定公平性，公平策略通常降低吞吐；`LinkedBlockingQueue` 容量可选，不指定时是 `Integer.MAX_VALUE`（无界），javadoc 的对比是吞吐更高但可预测性更差；`SynchronousQueue` 零容量，`size()` 与 `remainingCapacity()` 都返回 0，只做直接交接，默认非公平；`PriorityBlockingQueue` 无界、按优先级出队。其余还有 `DelayQueue`、`LinkedBlockingDeque`、`LinkedTransferQueue`。

追问：怎么实现「有界且背压」的生产者-消费者？——用 `ArrayBlockingQueue` 或指定容量的 `LinkedBlockingQueue` 配合 `put` / `take`，让生产者在队列满时阻塞，而不是用 `offer` 丢弃。

**Q44. `CopyOnWriteArrayList` 与 `ConcurrentLinkedQueue` 的迭代语义分别是什么？**

标准答案：`CopyOnWriteArrayList` 每次变更都复制出新数组，迭代器是**快照**——不抛 `ConcurrentModificationException`，也不反映创建之后的增删改，迭代器上的 `remove` / `set` / `add` 抛 `UnsupportedOperationException`；批量操作代价高。`ConcurrentLinkedQueue` 是无界非阻塞队列，`size()` 是 O(n) 遍历，批量操作同样不保证原子性。并发容器的迭代器都是**弱一致**的。

追问：写多的场景能用 `CopyOnWriteArrayList` 吗？——不能，每次修改都要复制整个数组，代价不可接受；它适合读远多于写的场景。

## 12 虚拟线程、结构化并发与 ScopedValue

**Q45. 虚拟线程有哪些由 JVM 决定的默认值？为什么不能池化？**

标准答案：调度器并行度由 `jdk.virtualThreadScheduler.parallelism` 控制，缺省等于可用处理器数；调度器线程池上限由 `jdk.virtualThreadScheduler.maxPoolSize` 控制，缺省 256。虚拟线程没有默认名字，创建时需要自己命名；固定是守护线程、优先级 `NORM_PRIORITY`。官方文档明确建议**不要池化**虚拟线程——创建成本很低，池化只会引入借还开销与生命周期管理；需要限流时用 `Semaphore` 控制并发数。

追问：虚拟线程适合做什么？——阻塞式 I/O 密集的任务；CPU 密集任务用虚拟线程没有收益，因为载体线程数等于 CPU 数。

**Q46. 虚拟线程的 pinning 在不同版本上范围一样吗？怎么观测？**

标准答案：不一样。JDK 21 的文档列出两种：在 `synchronized` 块内阻塞，以及调用 native / foreign 函数时阻塞；JDK 25 的文档只剩 native / foreign 一种（JEP 491 之后）。观测手段是 JFR：`jdk.VirtualThreadStart` 与 `jdk.VirtualThreadEnd` 默认关闭，`jdk.VirtualThreadPinned` 默认开启且阈值 20 ms，`jdk.VirtualThreadSubmitFailed` 默认开启。

追问：还有别的排查入口吗？——`jcmd` 的 `Thread.vthread_scheduler` 与 `Thread.vthread_pollers` 可以看调度器状态；`jdk.tracePinnedThreads` 在 JEP 491 中已被移除。

**Q47. `StructuredTaskScope` 的使用约束有哪些？**

标准答案：它是 `public sealed interface StructuredTaskScope<T, R> extends AutoCloseable`，Since 21，其中 `open()` / `open(Joiner, …)` / `fork` / `join` / `isCancelled` / `close` 等方法 Since 25，**整体仍是 preview API**。约束包括：默认使用未命名的虚拟线程、没有超时；`join` 只能调用一次；`fork` 之后不 `join` 就 `close` 抛 `IllegalStateException`；从错误线程调用抛 `WrongThreadException`。`Joiner` 的三个工厂方法是 `awaitAllSuccessfulOrThrow()`、`allSuccessfulOrThrow()`、`anySuccessfulResultOrThrow()`；`Subtask.State` 有 `UNAVAILABLE`、`SUCCESS`、`FAILED` 三态。

追问：JDK 25 里有 `throwIfFailed()` 吗？——没有，失败处理通过 `Joiner` 表达。

**Q48. `ScopedValue` 相比 `ThreadLocal` 解决了什么问题？**

标准答案：`ScopedValue` 是 `public final class ScopedValue<T>`，Since 25，已转正。它的 API Note 列出 `ThreadLocal` 的三个缺点——值可变、生命周期不受约束、继承开销——并给出替代：绑定通过 `ScopedValue.where(...).run(...)` / `.call(...)` 建立，只在作用域内可见；`get()` 在未绑定时抛 `NoSuchElementException`，另有 `orElse` / `orElseThrow` / `isBound`。相关默认值：`java.lang.ScopedValue.cacheSize` 默认 16，`jdk.preserveScopedValueCache` 默认 `true`。值只通过 `StructuredTaskScope` 继承给子任务，不随普通线程创建自动继承。

追问：它会替代 `ThreadLocal` 吗？——`ScopedValue` 适合「上下文在调用链上只读传递」的场景；需要可变状态或跨线程共享时仍要用 `ThreadLocal` 或并发容器。

## 13 并发问题的观测与排查

**Q49. 排查并发问题有哪些入口？**

标准答案：`jcmd` 提供 `Thread.print`（`-e` 扩展信息、`-l` 锁信息）与 `Thread.dump_to_file`（`-overwrite`、`-format`），以及虚拟线程的 `Thread.vthread_scheduler`、`Thread.vthread_pollers`；JFR 通过 `JFR.check` / `JFR.configure` / `JFR.dump` / `JFR.start` / `JFR.stop` / `JFR.view` 控制，`JFR.configure` 可设 `samplethreads=true`、`stackdepth=64`、`thread_buffer_size=8k`，`JFR.start` 常用 `default.jfc` 与 `profile.jfc`。`jstack` 是实验性工具，官方注明不受支持，排查时应优先用 `jcmd Thread.print`。`jfr metadata` 与 `jfr print --events` 用于离线分析，默认栈深度是 5。

追问：只看栈够吗？——不够。栈只能看到瞬时状态，等待分布、pinning、锁竞争时长需要 JFR 事件；`Thread.print -l` 能看到锁持有关系但看不到时间维度。

**Q50. `ThreadMXBean` 能查虚拟线程的死锁吗？它的能力边界在哪？**

标准答案：不能。`ThreadMXBean` **不支持虚拟线程**——`getThreadInfo` 对虚拟线程返回 `null`，涉及虚拟线程的死锁环也查不出来。死锁检测有两个方法：`findMonitorDeadlockedThreads()` 只找监视器锁形成的环；`findDeadlockedThreads()`（Since 1.6）还会检查 ownable synchronizers，可能抛 `UnsupportedOperationException`。线程争用监控默认关闭，且 javadoc 明确说明这些接口「not for synchronization control」。

追问：既然 `findDeadlockedThreads` 更全，为什么还要 `findMonitorDeadlockedThreads`？——后者只依赖监视器锁，不需要 ownable synchronizers 支持，在实现不支持的平台上仍可用。

## 实战复盘

> 本段由本人在真实面试后补充：记录被问到的题目、当时答不上来的点、以及需要回到学习笔记补强的位置。

（暂无。）
