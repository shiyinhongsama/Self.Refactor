---
uid: 2026-12-31-0008
title: Java 线程与线程池源码解析：线程启动、任务取消与执行器终止
type: concept
domain: 源码阅读
stack: java
topic: 并发编程/线程与执行器
status: seed
created: 2026-12-31
updated: 2026-12-31
source:
  - "用户指派续写 Java 线程与线程池源码解析。依据固定版本 OpenJDK 类库与 HotSpot 源码、语言规范、JEP 和工具手册；文中注明哪些交错在本机 Temurin 25、8u 上重放。"
  - https://github.com/adoptium/jdk25u/commit/520406d871955300957ef01e406ac2acd0f9b75c
  - https://github.com/adoptium/jdk8u/commit/1358e1b273e29392787e6feb32732304befaf1da
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/man/java.md
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/Thread.java
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html
  - https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/lang/Thread.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/native/libjava/Thread.c
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/hotspot/share/prims/jvm.cpp
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/hotspot/share/runtime/javaThread.cpp
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/hotspot/os/linux/os_linux.cpp
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/hotspot/share/runtime/thread.cpp
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/hotspot/share/runtime/os.cpp
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/jdk/internal/misc/VM.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/locks/LockSupport.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/VirtualThread.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/ThreadLocal.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/InheritableThreadLocal.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/Executor.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ExecutorService.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/AbstractExecutorService.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/Executors.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/jdk/internal/vm/SharedThreadContainer.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/System.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadFactory.java
  - https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/concurrent/ThreadPoolExecutor.java
  - https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/concurrent/AbstractExecutorService.java
  - https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/concurrent/FutureTask.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/FutureTask.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/Future.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ScheduledThreadPoolExecutor.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ForkJoinTask.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ForkJoinPool.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ForkJoinWorkerThread.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/RecursiveTask.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/RecursiveAction.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPerTaskExecutor.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/ThreadBuilders.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/jdk/internal/vm/Continuation.java
  - https://openjdk.org/jeps/444
  - https://github.com/openjdk/jdk/blob/890adb6410dab4606a4f26a942aed02fb2f55387/src/java.base/share/classes/java/lang/Thread.java
  - https://github.com/openjdk/jdk/blob/890adb6410dab4606a4f26a942aed02fb2f55387/src/java.base/share/classes/java/lang/VirtualThread.java
  - https://openjdk.org/jeps/491
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/jdk.jdi/share/man/jdb.md
  - https://github.com/openjdk/jdk25u/commit/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a
  - https://github.com/openjdk/jdk8u/commit/4efe36434f44bafb854e602ccbbe1b5696fce1a2
  - https://github.com/openjdk/jdk/commit/890adb6410dab4606a4f26a942aed02fb2f55387
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/Callable.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/RunnableFuture.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/RejectedExecutionHandler.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/CountDownLatch.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/Semaphore.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/locks/AbstractQueuedSynchronizer.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/locks/ReentrantLock.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/atomic/AtomicInteger.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/TimeUnit.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ArrayBlockingQueue.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/LinkedBlockingQueue.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/SynchronousQueue.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/Object.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/jdk/internal/vm/ThreadContainer.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/jdk/internal/vm/ThreadContainers.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/BaseVirtualThread.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ScheduledExecutorService.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/package-info.java
related:
  - "[[Java 并发集合源码解析：ConcurrentHashMap、CopyOnWrite 与阻塞队列]]"
  - "[[Java 并发核心机制]]"
  - "[[Java 虚拟机工作原理：内存区域、对象生命周期与类加载]]"
  - "[[JVM 调优与故障定位：收集器选择、GC 日志与线上排查]]"
tags:
  - domain/源码阅读
  - stack/java
  - type/concept
  - status/seed
---

# Java 线程与线程池源码解析：线程启动、任务取消与执行器终止

## 1. 为什么线程池已经终止，等结果的线程还没有醒

一个单线程池接到两张工单。A 已经进入业务代码，B 正在队列里。服务准备关闭，管理线程调用 `shutdownNow()`，拿回一份只包含 B 的列表。A 响应中断，池最终报告 `isTerminated() == true`。这时再去读 B 的 `Future`，会拿到取消异常吗？

在本文的 `ThreadPoolExecutor` 实验里，不会。B 已从队列移除，既没人运行它，也没人替它调用 `cancel`。等待者如果使用无期限的 `get()`，就可能一直等下去。换一个实验，又能看到相反的情形：`get()` 已经抛出取消异常，业务代码却还在运行。

### 1.1 把一条调用链分成四个对象看

先读过 [[Java 并发核心机制]] 中的先行发生、监视器、CAS、AQS 和条件等待，再回顾 [[Java 并发集合源码解析：ConcurrentHashMap、CopyOnWrite 与阻塞队列]] 第 15 节的入队实验。上一篇把工作线程停住，观察线程池**怎样接收工作**。这一次跟着已经接收的任务，追踪它交到谁手里、结果保存在哪里，以及谁有权宣布结束。

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":20,"padding":9,"wrappingWidth":155}}}%%
flowchart TD
  A["提交 Callable"] --> B["包装成 FutureTask"]
  B --> C["execute 决定去向"]
  C --> D["作为首任务"]
  C --> E["进入工作队列"]
  D --> F["Worker 取到任务"]
  E --> F
  G["Thread 执行循环"] --> F
  F --> H["调用任务，发布结果"]
  H --> I["调用方从 get 返回"]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A,B,C,F,G path
  class D,E wait
  class H,I done
```

图只画普通线程池成功执行的路径。`Thread` 是一条执行线索，启动一次；`Worker` 是交给线程的长寿命 `Runnable`，可以依次处理多个任务；默认的 `FutureTask` 是某一次提交的执行体兼结果凭据；`ThreadPoolExecutor` 管理接纳、工作线程、队列与关闭。图中的两路输入分别代表任务来源和执行者：线程回调 `Worker.run()`，循环里的任务可以来自构造时交付的首任务，也可以来自队列。后文会分别查看这四个对象的状态，避免把一个对象的终态当成另一个的完成通知。

### 1.2 版本、路径与证据

- 主线：[openjdk/jdk25u](https://github.com/openjdk/jdk25u/commit/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a)，`jdk-25.0.4.1+1`，提交 `7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a`。Java 类库以 `src/java.base/share/classes/` 为基址；还会进入 `src/java.base/share/native/libjava/`、`src/hotspot/share/` 以及 `src/hotspot/os/linux/`。
- 旧版：[openjdk/jdk8u](https://github.com/openjdk/jdk8u/commit/4efe36434f44bafb854e602ccbbe1b5696fce1a2)，`jdk8u504-b01`，提交 `4efe36434f44bafb854e602ccbbe1b5696fce1a2`，类库基址 `jdk/src/share/classes/`。`Life`、`Hooks` 用相同的 class 文件分别在 25 和 8u 运行。
- 虚拟线程对照：[openjdk/jdk](https://github.com/openjdk/jdk/commit/890adb6410dab4606a4f26a942aed02fb2f55387)，`jdk-21-ga`，提交 `890adb6410dab4606a4f26a942aed02fb2f55387`。只静态对照 `Thread`、`VirtualThread` 和演进文档，没有在 21 上运行实验。

本机是 Linux x86_64，Temurin `25.0.4.1+1-LTS` 与 `1.8.0_504-b01`。发行版记录的 [25u 合并提交](https://github.com/adoptium/jdk25u/commit/520406d871955300957ef01e406ac2acd0f9b75c) 和 [8u 合并提交](https://github.com/adoptium/jdk8u/commit/1358e1b273e29392787e6feb32732304befaf1da) 与上游标签分开记录。核对过的主线 45 份、8u 四份 Java 文件与相应发行版 `src.zip` 逐字节一致。C/C++ 层按固定上游源码追踪，没有重编虚拟机，也没有把 Java 调试器的断点称为原生栈实测。

下文引用的行号默认指主线文件。**契约**来自规范与公开 API；**实现推导**描述该提交的分支、对象和状态；**本机标准输出**来自文内代码的实际重放。实验特意安排了工厂返回空、钩子抛异常、任务延迟响应中断等情况，目的是把失败窗口放大，并非生产实现范本。

### 1.3 实验约定

把各个同名文件放在同一空目录，无第三方依赖。使用 JDK 25 的 `javac`、`java` 和 `jdb`，把 `J8` 环境变量设为自己的 8u JDK 根目录。每个例子都与公共类一起编译，可独立执行。`--release 8` 的过时警告写入标准错误。两个跨版示例先输出 25 的结果，再输出 8u 的结果。[java 启动器手册](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/man/java.md) 中的 `--add-opens` 只对单个实验进程生效，用于观察内部字段或载体身份，不去改写内部状态。

**`Bench.java`**

```java
import java.util.concurrent.*;
import java.util.concurrent.locks.LockSupport;
import java.util.function.BooleanSupplier;

class Bench {
    static void check(boolean ok) { if (!ok) throw new AssertionError(); }
    static CountDownLatch gate() { return new CountDownLatch(1); }
    static void await(CountDownLatch g) {
        try { check(g.await(12, TimeUnit.SECONDS)); }
        catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new AssertionError(ex);
        }
    }
    static void until(BooleanSupplier ok) {
        long start = System.nanoTime();
        while (!ok.getAsBoolean()) {
            if (System.nanoTime() - start > TimeUnit.SECONDS.toNanos(5))
                throw new AssertionError("missing observation");
            LockSupport.parkNanos(100_000L);
        }
    }
    static <V> V read(Future<V> f) throws Exception {
        return f.get(5, TimeUnit.SECONDS);
    }
    static void finish(ExecutorService e) throws InterruptedException {
        e.shutdown();
        if (!e.awaitTermination(5, TimeUnit.SECONDS)) {
            e.shutdownNow(); throw new AssertionError("still running");
        }
    }
    static ThreadPoolExecutor pool() {
        return new ThreadPoolExecutor(1, 1, 0, TimeUnit.SECONDS, new LinkedBlockingQueue<>());
    }
}
```

门闩用来建立「已走到这里」和「可以继续」两条不同的边；`get` 把任务的成功或失败带回观察线程。`until` 只采样预期会保持一段时间的状态，超时算本次未取得证据。除了刻意检验超时语义的地方，五秒、十二秒都是失败保护，不属于被研究算法。调试驱动 `Walk` 则允许人在断点上停留，单独运行，不与前面的限时实验混用。

## 2. 从 `Thread.start()` 下到 Linux，再回到 `run()`

### 2.1 同一个 `Thread`，两条完全不同的入口

[Thread.java，239–246、1412–1489 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/Thread.java) 中，平台线程把构造时传入的任务放在 `holder.task`。默认 `run()` 读出任务，非空时经 `runWith` 调用它。直接调用这个方法，没有请求虚拟机创建新的执行线程。覆写了 `run` 的子类还可能完全不走默认委托逻辑。

公开的 `start()` 在 `synchronized (this)` 中检查 `holder.threadStatus`。零对应 `NEW`，非零则抛 `IllegalThreadStateException`。通过检查后进入本地方法 `start0()`。同步区用于协调对这个线程对象的启动尝试，不会包围业务代码的整个执行过程。已经结束的线程同样不能重新 `start`。线程池所谓的复用，是一次 `start` 进入一个有循环的 `run`，而不是反复启动已结束的线程。

**`Life.java`**

```java
class Life extends Bench {
    static int input, answer, calls;
    static String who;
    public static void main(String[] args) throws Exception {
        Thread t = new Thread(() -> {
            calls++; who = Thread.currentThread().getName(); answer = input + 1;
        }, "child");
        t.run();
        System.out.println("direct=" + who + " state=" + t.getState());
        input = 41;
        t.start(); t.join(5000);
        check(!t.isAlive() && answer == 42);
        System.out.println("started=" + who + " answer=" + answer + " state=" + t.getState());
        try { t.start(); throw new AssertionError(); }
        catch (IllegalThreadStateException expected) { }
        t.run();
        System.out.println("restart=rejected calls=" + calls);
    }
}
```

```bash
javac --release 8 -g Bench.java Life.java
java Life
"$J8/bin/java" Life
```

本机标准输出：

```text
direct=main state=NEW
started=child answer=42 state=TERMINATED
restart=rejected calls=3
direct=main state=NEW
started=child answer=42 state=TERMINATED
restart=rejected calls=2
```

第一行的 `main` 是这次启动器给主线程的名字。直接调用之后，目标对象仍为 `NEW`。随后主线程写入普通字段 `input`，子线程可读到 41；主线程等到子线程终止再读到 42。[Java 语言规范第 17 章，17.4.4–17.4.5](https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html) 给出了两个方向的先行发生关系：启动之前的动作传给被启动线程；线程中的动作传给成功检测到它终止的线程。例子还检查了限时 `join` 后确实已不存活。单凭等了一段时间，不能得到相同结论。

第三行的差异来自直接调用而非重新启动。[8u Thread.java，701–733、748–769 行](https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/lang/Thread.java) 的 `run` 读 `target`，`exit` 将它清空。主线的 `holder.task` 是 `final`，第 1494–1528 行的退出清理没有把它清空。在这两个构建上，退出后再直接调用 `run()`，25 多执行了一次旧任务，8u 没有。两次重新 `start()` 的尝试却都失败。这个对照揭示了对象保留引用的差异，不给应用提供「通过 run 重启线程」的协议。

### 2.2 `pthread_create` 成功后，谁先跑

[Thread.c，39 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/native/libjava/Thread.c) 注册 `start0 → JVM_StartThread`。跟进 [jvm.cpp，2757–2863 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/hotspot/share/prims/jvm.cpp)，常规平台线程路径在 `Threads_lock` 保护下检查已有原生关联，取得栈大小参数，构造 `JavaThread(&thread_entry, sz)`。这里的 `JavaThread` 是 HotSpot 的 C++ 对象，不是另一个 `java.lang.Thread`。若没有得到有效的 `OSThread`，会走创建失败的异常路径；成功才 `prepare(jthread)` 并在后面放行。资源不足导致的原生线程创建失败和任务队列满，是两类不同故障。

[javaThread.cpp，651–659、1705–1748 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/hotspot/share/runtime/javaThread.cpp) 的构造器保存入口，再调用 `os::create_thread`。Linux 版本在 [os_linux.cpp，836–899、1008–1156 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/hotspot/os/linux/os_linux.cpp) 准备线程属性，以 `thread_native_entry` 为原生起点调用 `pthread_create`。新线程先做运行环境初始化，设置 `INITIALIZED`、通知创建方，然后在启动锁上等候。创建方也会等它完成这一阶段。因此原生线程已经存在，与它获准进入 Java 用户代码是两件事。

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":20,"padding":9,"wrappingWidth":155}}}%%
flowchart TD
  A["start0 创建 JavaThread"] --> B["pthread_create"]
  B --> C["创建方等初始化"]
  B --> D["新线程初始化"]
  C --> F["prepare 绑定对象"]
  D -->|INITIALIZED| F
  D --> E["新线程等放行"]
  F --> G["标为 RUNNABLE"]
  G -->|通知| H["新线程进入 call_run"]
  E --> H
  H --> I["回调 Java 的 run"]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A,B,D,F,H path
  class C,E wait
  class G,I done
```

这张图只画双方握手的依赖，不表示同一个线程一路执行到底。[thread.cpp，400–412 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/hotspot/share/runtime/thread.cpp) 的 `Thread::start` 把对应 Java 线程状态设置为 `RUNNABLE`，经 [os.cpp，846–850 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/hotspot/share/runtime/os.cpp) 的 `os::start_thread` 修改操作系统线程包装对象的状态，再到 Linux 的 `pd_start_thread`（1233–1239 行）通知等待方。状态可运行，并不保证此时已获得 CPU，也不保证调用者一定先从 `start` 返回。

### 2.3 原生入口怎样找到 Java 任务

新线程离开启动等待，进入 `Thread::call_run`，经虚函数调用来到 `JavaThread::run → thread_main_inner`。后者在正常启动路径调用已保存的 `entry_point`，也就是 `jvm.cpp` 的 `thread_entry`。这里的 `JavaCalls::call_virtual` 根据线程对象执行 `run()`，所以覆写版本可以参与动态分派。到这一步，默认实现才会取出 `holder.task`。

反方向看，线程退出时 HotSpot 会给 Java 层清理和处理未捕获异常的机会。在 `javaThread.cpp` 的 `ensure_join`（791–804 行）中，虚拟机持有目标线程对象的锁，设置终止状态，清除与 VM 线程的关联，再通知等待者。[Thread.alive 与 join，1675–1685、1863–1891 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/Thread.java) 的平台实现分别检查 `eetop != 0`、在同步区内循环检查 `isAlive()` 并 `wait`。这解释了退出通知与 Java 等待端如何接合。终止后 Java 对象仍可能被集合引用，`isAlive()` 判断的不是它是否已被垃圾回收。

## 3. 阻塞、中断与等待终止

### 3.1 六个公开状态只能回答一部分问题

平台线程的 `getState()` 经 `threadState` 到 [VM.toThreadState，318–333 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/jdk/internal/misc/VM.java)，把内部状态位映射成公开枚举。`NEW` 和 `TERMINATED` 分别位于可执行生命周期的两端。`RUNNABLE` 不区分此刻正在核心上运行还是已可调度。`BLOCKED` 对应等待进入对象监视器，包括从对象等待返回时重新竞争监视器。`WAITING` 与 `TIMED_WAITING` 更多地反映等待有无期限，不告诉你业务在等谁。

例如，一名空闲工作线程在阻塞队列的条件上等待，一名业务线程在等另一项任务的 `Future`，都可能表现为 `WAITING`。前者可能正说明池有余量，后者却可能占着最后一个可用工作线程。要区分它们，需要继续看栈中是 `getTask`、`FutureTask.awaitDone` 还是别的入口，而非只数状态。

### 3.2 中断先改变信号，再由阻塞点解释

[Thread.interrupt、interrupted 和 isInterrupted，1592–1668 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/Thread.java) 的平台实现先写中断状态，再经 `interrupt0` 通知 VM；若另一个线程处于可中断 I/O，还要按阻塞器协议处理。`Thread.c` 第 46 行将该本地入口连到 `JVM_Interrupt`。在 `jvm.cpp` 第 2952 行起，VM 找到仍存活的接收方，调用 `JavaThread::interrupt`；`javaThread.cpp` 第 551–568 行分别为睡眠、JSR 166 的停车以及监视器相关等待发出唤醒。被唤醒不代表调用栈被强制弹掉。

`isInterrupted()` 读取指定线程的标志，不清除；静态 `Thread.interrupted()` 检查的是**当前**线程并清除标志。进入 `synchronized` 的竞争不提供「收到中断即抛异常」的出口。[LockSupport.park，216、365 行附近](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/locks/LockSupport.java) 可以因中断、许可或虚假返回而结束等待，本身不把中断翻译为 `InterruptedException`。`sleep` 则会在中断路径抛出该异常并清除标志。下例故意把这些动作连起来，不用睡眠时长猜测谁先执行。

**`States.java`**

```java
import java.time.Duration;
import java.util.concurrent.locks.LockSupport;

class States extends Bench {
    static int calls;
    static boolean inside, clear, again, parked, caught = true;
    public static void main(String[] args) throws Exception {
        var v = Thread.ofVirtual().unstarted(() -> calls++);
        v.join(1);
        try { v.join(Duration.ZERO); throw new AssertionError(); }
        catch (IllegalThreadStateException expected) { }
        v.run(); int direct = calls;
        v.start(); check(v.join(Duration.ofSeconds(5)));
        System.out.println("newJoin=rejected virtualDirect=" + direct + " virtualStart=" + calls);
        var monitor = new Object();
        Thread t = Thread.ofPlatform().unstarted(() -> {
            synchronized (monitor) {
                inside = Thread.currentThread().isInterrupted();
                clear = Thread.interrupted(); again = Thread.interrupted();
            }
        });
        synchronized (monitor) {
            t.start(); until(() -> t.getState() == Thread.State.BLOCKED);
            t.interrupt();
            System.out.println("blocked=" + t.getState() + " flag=" + t.isInterrupted()
                    + " timedJoin=" + t.join(Duration.ZERO));
        }
        check(t.join(Duration.ofSeconds(5)));
        System.out.println("inside=" + inside + " clear=" + clear + " again=" + again);
        Thread p = Thread.ofPlatform().start(() -> {
            while (!Thread.currentThread().isInterrupted()) LockSupport.park();
            parked = Thread.currentThread().isInterrupted();
            try { Thread.sleep(1000); }
            catch (InterruptedException expected) { caught = Thread.currentThread().isInterrupted(); }
        });
        until(() -> p.getState() == Thread.State.WAITING);
        p.interrupt(); check(p.join(Duration.ofSeconds(5)));
        System.out.println("park=" + parked + " sleepCatch=" + caught);
    }
}
```

```bash
javac -g Bench.java States.java
java States
```

本机标准输出：

```text
newJoin=rejected virtualDirect=0 virtualStart=1
blocked=BLOCKED flag=true timedJoin=false
inside=true clear=true again=false
park=true sleepCatch=false
```

主线程始终持有 `monitor`，确认另一个平台线程进入 `BLOCKED` 后才发中断。它在释放监视器之后才能进入同步区，第一次读取仍为真。连续两次清除式读取分别为真、假。停车实验用循环抵御提前返回，退出循环时标志为真，接着执行 `sleep` 走已中断路径，捕获时标志为假。程序没有测试所有 I/O 类型，更不能由这个结果推断每个阻塞 API 都会清除标志。

### 3.3 `join(0)` 与 `join(Duration.ZERO)` 不是同一个意思

`join(long)` 的零表示不限时等候，尚未启动时因不存活可以直接返回。`join(Duration)` 在主线第 1989–2011 行先区分 `NEW` 和 `TERMINATED`：前者抛异常，后者返回真；存活时遇非正期限返回假。上例第一行的 `newJoin=rejected` 只指 `Duration` 重载，之前的 `v.join(1)` 已正常返回。如果持有业务锁 `monitor` 的线程无限期 `join` 也需要该锁的目标线程，就会互等；等待目标线程对象不会释放另一个对象 `monitor` 的锁。

虚拟线程还有不同的完成通知。[VirtualThread.joinNanos 与结束通知，666–670、1003–1020 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/VirtualThread.java) 在需要时获取终止门闩并重新检查状态，以覆盖目标在准备等待时已经结束的窗口。直接 `v.run()` 没有执行业务，`v.start()` 才执行一次；真正的入口放在第 15 节追踪。

## 4. 线程复用之后，谁还记得上一张工单

### 4.1 `ThreadLocal` 这个键并不保存所有线程的值

[ThreadLocal.java，170–191、229、260–275 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/ThreadLocal.java) 从 `Thread.currentThread()` 取得当前线程。普通变量的表挂在该线程的 `threadLocals` 上，`ThreadLocal` 对象充当键。于是同一个静态键在两个线程上可以得到不同结果；反过来，同一个工作线程连续处理两份请求时，拿到的仍是同一张表。

`ThreadLocalMap.Entry`（358–375 行）弱引用键，`value` 字段仍是普通强引用。表长为二的幂，按 `threadLocalHashCode & (length - 1)` 定位，冲突时往后探测。若在探测链中间只挖一个空洞，后面的键就可能被查找逻辑误判为不存在。`expungeStaleEntry`（656 行起）清掉旧值与槽位之后，继续扫描到空槽，处理失效项并为仍存活的键重新定位。弱键只是让丢失外部引用的键有机会被回收，不会在请求结束时自动清值。下面的例子用始终存活的静态键，根本不需要依赖 GC 才能重现串值。

### 4.2 继承是在线程创建时，还是在任务提交时

平台线程构造路径 `Thread.java` 第 713–726 行判断是否允许继承。若允许且父线程有继承表，就用 `createInheritedMap` 创建子表。`ThreadLocalMap` 的复制构造器（445–462 行）逐项调用键的 `childValue`。[InheritableThreadLocal 的默认 childValue](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/InheritableThreadLocal.java) 返回父值本身；表是新表，不表示里面的可变对象已被深复制。线程池收到下一份任务时并没有重新执行线程构造器。

**`Context.java`**

```java
import java.util.concurrent.*;

class Context extends Bench {
    static final ThreadLocal<String> local = new ThreadLocal<>();
    static final InheritableThreadLocal<String> inherited = new InheritableThreadLocal<>();
    static String pair() { return local.get() + "/" + inherited.get(); }
    public static void main(String[] args) throws Exception {
        var p = pool(); var pre = pool(); var off = pool();
        try {
            inherited.set("seed"); check(pre.prestartCoreThread());
            off.setThreadFactory(Thread.ofPlatform().inheritInheritableThreadLocals(false).factory());
            inherited.set("A");
            String a = read(p.submit(() -> { local.set("A"); return pair(); }));
            inherited.set("B");
            String b = read(p.submit(() -> {
                check("A".equals(local.get()));
                try { local.set("B"); return pair(); }
                finally { local.remove(); }
            }));
            String clean = read(p.submit(Context::pair));
            System.out.println("worker=" + a + " then=" + b + " clean=" + clean + " caller=" + pair());
            System.out.println("prestarted=" + read(pre.submit(inherited::get))
                    + " disabled=" + read(off.submit(inherited::get)));
        } finally {
            local.remove(); inherited.remove(); finish(p); finish(pre); finish(off);
        }
    }
}
```

```bash
javac -g Bench.java Context.java
java Context
```

本机标准输出：

```text
worker=A/A then=B/A clean=null/A caller=null/B
prestarted=seed disabled=null
```

每一对值依次是普通本地变量和可继承变量。第一次提交触发创建线程，继承 A；第二次提交者已经改成 B，工作线程读到的继承值仍是 A。第二份任务还断言，在写自己的 B 之前竟能读到上一份任务遗留的普通值 A。`finally` 中移除之后，第三次读取的普通值才恢复为 `null`。预启动的对照池保留更早的 `seed`，禁用继承的工厂返回空。

这里让每个任务独占自己写入的普通键。若同一调用栈允许嵌套上下文，内层无条件 `remove()` 也可能抹掉外层上下文，退出时需要按协议恢复旧绑定。另一个容易忽略的变化来自拒绝策略：第 12 节的 `CallerRunsPolicy` 可以让任务在提交者线程里执行，此时清理的就是提交者那张表。

## 5. 线程池的控制字、队列与工作线程

### 5.1 `submit` 把什么交给了 `execute`

[Executor 的 execute 契约](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/Executor.java) 把提交工作和决定执行方式分开，接口本身不保证换线程。[ExecutorService.java，139–145、233–261 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ExecutorService.java) 增加结果和生命周期协议。下面限定为普通 `ThreadPoolExecutor`，且未改写 `newTaskFor` 或 `submit`。

从 [AbstractExecutorService.java，98–151 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/AbstractExecutorService.java) 展开 `submit(callable)`：先 `newTaskFor(callable)` 得到 `RunnableFuture<T>`，默认是 `FutureTask<T>`；再 `execute(ftask)`；最后返回 `ftask`。传入 `Runnable` 时可以附带固定的成功返回值，没有指定时为 `null`。`RunnableFuture` 同时是队列能够持有的 `Runnable` 和提交者可以等待的 `Future`。在此路径上，队列里的包装对象与提交者手中的凭据是同一个对象，而不是原始业务 `Callable`。

这个顺序决定了失败如何传回来。若 `execute` 抛出拒绝异常，`submit` 到不了最后的返回语句。若拒绝处理器什么都不做就返回，`submit` 反而会交出一个可能永远没有执行者的凭据。进入工作线程以后，究竟是谁调用用户代码，也将决定异常是穿透 `runWorker`，还是被记录为结果。

### 5.2 为什么把两个数塞进一个 `int`

[ThreadPoolExecutor.java，382–423 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java) 用一个 `AtomicInteger ctl` 同时记录池的运行状态与已占用的工作线程名额。`COUNT_BITS = 32 - 3 = 29`，低位掩码为 `0x1fffffff`。下面是按源码等价整理的表达式，省去类内修饰符，不是额外的公开 API。

```text
workerCount = ctl & 0x1fffffff
runState    = ctl & 0xe0000000
ctl         = runState | workerCount

RUNNING     111...   -536870912 + workerCount
SHUTDOWN    000...            0 + workerCount
STOP        001...    536870912 + workerCount
TIDYING     010...   1073741824 + workerCount
TERMINATED  011...   1610612736 + workerCount
```

把它当有符号数比较，所有 `RUNNING` 都小于 `SHUTDOWN`，同一状态内的名额数不会挤到下一段。若某线程刚判断池仍在运行，另一个线程却先发起关闭，以**旧控制字整体**为期望值的增员 CAS 就会失败，即便人数没变。它必须重读状态，再决定能不能继续。反过来，`advanceRunState` 更新状态时也要保留刚刚读到的低位。这避免把「基于什么状态作判断」和「先占一个名额」分成两次互不关联的写操作。

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":20,"padding":9,"wrappingWidth":155}}}%%
flowchart TD
  A["RUNNING：接收工作"] -->|shutdown| B["SHUTDOWN：排空"]
  A -->|shutdownNow| C["STOP：尝试中断"]
  B -->|shutdownNow| C
  B -->|队列空且人数为零| D["TIDYING：收尾"]
  C -->|人数为零| D
  D --> E["TERMINATED"]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A path
  class B,C,D wait
  class E done
```

`TIDYING` 与 `TERMINATED` 实际只在工作计数为零时出现。图上的人数专指控制字的低位；`getPoolSize()` 查的是另一处数据。`SHUTDOWN` 不再接新任务，但仍可能为了清空队列而新建一个没有首任务的工作线程。`STOP` 之后不再这样补员。

### 5.3 哪些状态不能靠控制字保护

`ctl` 没有记录具体线程是谁。`getPoolSize`（1771 行起）在 `TIDYING` 之前读取登记集合的大小，之后直接报告 0。第 464–480 行附近另有 `mainLock`、`workers` 集合、`termination` 条件和工作线程容器。登记、摘除工作线程、汇总退出线程的完成计数以及终止通知需要它们配合。队列则按自己的并发协议保存待取任务。应用任务不会在整个执行期间持有池的 `mainLock`，否则线程之间连执行业务都要串行。

每个 `Worker` 自己还有一个 AQS 状态，负责区分何时可以把它当作空闲工作线程中断。三个层次的观察分别是「还有名额吗」「登记了哪些工作线程」「这个工作线程正处在哪段循环」。第 7 节会在三个层次尚未对齐时读取它们。

## 6. 一次成功的 `offer`，为何最后仍可能被拒绝

### 6.1 三条接纳路径与一次复查

沿 [execute，1292–1329 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java) 追踪 `command`。当工作计数低于核心数时，先调用 `addWorker(command, true)`，成功就结束；失败则重读 `ctl`，不把一次增员失败直接等同于最终拒绝。接下来若池在运行且 `workQueue.offer(command)` 成功，就进入复查。若这一条件不成立，再尝试 `addWorker(command, false)`，使用最大数为界；连这一步也失败才走拒绝处理器。

这里比较的是工作计数，不是 `getActiveCount()`，也没有先做一次「所有线程是否忙碌」的遍历。入队调用是 `offer` 而非 `put`。至于 `offer` 是否需要等内部锁、无缓冲队列能否即时交接，是队列自己的问题。

成功入队后再读取 `ctl`：如果已经不再运行，且能从队列移除这个命令，就调用拒绝策略；否则若读到工作计数为零，尝试 `addWorker(null, false)`。前者处理关闭竞争，后者处理有队列任务却缺少消费者的窗口。补员没有把任务作为首任务再递交一次，因为它已经在队列里。

### 6.2 把时间停在队列已接受、提交者尚未返回的位置

下面的 `Queue.offer` 先完整调用 `super.offer`，确认元素入队后再停住提交者。暂停发生在底层队列已经释放内部锁之后，工作线程仍能取到它。池内只有一名工作线程，先由另一项工作占用。两组都在看到 `offered` 后执行普通关闭，唯一改变的是谁先获准继续。

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":20,"padding":9,"wrappingWidth":155}}}%%
flowchart TD
  A["任务已进队列"] --> B["暂停 offer 的返回"]
  B --> C["管理线程 shutdown"]
  C --> D["先放行提交者"]
  C --> E["先放行工作线程"]
  D --> F["移除成功，触发拒绝"]
  E --> G["工作线程取走并执行"]
  G --> H["复查时移除失败"]
  F --> I["提交抛出异常"]
  H --> J["提交正常返回"]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A,C,D,E path
  class B,F,H wait
  class G,I,J done
```

**`Race.java`**

```java
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

class Race extends Bench {
    static class Queue extends LinkedBlockingQueue<Runnable> {
        final CountDownLatch offered = gate(), resume = gate();
        public boolean offer(Runnable task) {
            boolean ok = super.offer(task);
            offered.countDown(); await(resume); return ok;
        }
    }
    static void run(boolean consume) throws Exception {
        var q = new Queue();
        var p = new ThreadPoolExecutor(1, 1, 0, TimeUnit.SECONDS, q);
        var busy = gate(); var free = gate(); var ran = new AtomicInteger();
        var took = gate();
        p.execute(() -> { busy.countDown(); await(free); });
        await(busy);
        var submitter = new FutureTask<String>(() -> {
            try {
                p.execute(() -> { ran.incrementAndGet(); took.countDown(); });
                return "accepted";
            } catch (RejectedExecutionException ex) { return "rejected"; }
        });
        try {
            Thread.ofPlatform().start(submitter); await(q.offered);
            check(q.size() == 1); p.shutdown();
            if (consume) { free.countDown(); await(took); }
            q.resume.countDown();
            String outcome = read(submitter);
            System.out.println("consumed=" + consume + " outcome=" + outcome
                    + " ran=" + ran + " queue=" + q.size());
        } finally { q.resume.countDown(); free.countDown(); finish(p); }
    }
    public static void main(String[] args) throws Exception { run(false); run(true); }
}
```

```bash
javac -g Bench.java Race.java
java Race
```

本机标准输出：

```text
consumed=false outcome=rejected ran=0 queue=0
consumed=true outcome=accepted ran=1 queue=0
```

第一组 `remove` 成功，默认 `AbortPolicy` 抛异常，任务没运行。第二组先让原工作线程在 `SHUTDOWN` 状态继续处理队列，等业务代码发出 `took` 后才让提交者复查，此时移除失败，提交正常返回。两组最后队列大小都为零。仅凭这个终态，无法推断发生了哪一种事情。

程序使用独立任务对象，不混入自定义的相等性语义。`remove(command)` 委托给队列，不能把这个实验外推成任意自定义队列都按对象身份删除。也不要把 `execute` 的返回时刻当成业务代码的最早开始时刻：第二组恰好先执行了业务。

### 6.3 工厂方法预先作了哪些决定

[Executors.java，88–93、187–193、211–215 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/Executors.java) 中，固定池让核心数等于最大数，配默认容量的 `LinkedBlockingQueue`；单线程执行器再加一层委托包装，不把可调整线程数的底层对象直接交给调用者。缓存池使用核心数 0、最大参数 `Integer.MAX_VALUE`、60 秒空闲保留和 `SynchronousQueue`。

同样的代码路径于是得到不同的压力表现：固定池在没有空闲线程时仍能积累大量待办，缓存池在没有等待接收者时更容易走增员。最大参数很大不意味着能真正创建这么多原生线程；控制字位宽、线程工厂、内存与操作系统资源都可能更早限制它。上面的工厂对照是构造参数与调用路径推导，不是一次负载压测。

## 7. `addWorker`：先占名额，再登记，最后启动

### 7.1 双层重试与失败回滚

[addWorker 与 addWorkerFailed，847–926 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java) 中，外层重试检查生命周期。至少进入 `SHUTDOWN` 后，只有尚未到 `STOP`、`firstTask` 为空且队列还有任务时，才允许为处理存量继续尝试。内层把本次采用的上限与 `COUNT_MASK` 做按位与，检查低位工作计数是否已到该值，再用 CAS 占一个名额。对普通正数配置这就是比较配置值；对超出 29 位的参数，这是截取低位，并非通用的饱和取小。`core` 只是这次比较选择 `corePoolSize` 还是 `maximumPoolSize` 的参数，不是写进 `Worker` 的永久身份。

取得名额后才 `new Worker(firstTask)`。构造器让线程工厂以 **Worker 自己** 为运行目标生成线程，不是让工厂直接运行传入的业务命令。拿到非空线程后，持有 `mainLock` 再查池状态与线程是否仍是 `NEW`，登记到 `workers` 并更新历史最大值。出锁之后才启动，启动没有完成时由 `finally` 进入 `addWorkerFailed`，移除可能已经登记的对象、减少低位计数并重查终止条件。工厂返回空和工厂直接抛异常都可能触发清理，但异常还可能向上传播，不能混为同一种调用结果。

主线启动位置是 `container.start(t)`。[SharedThreadContainer.start，144–148 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/jdk/internal/vm/SharedThreadContainer.java) 经 [System.java 的 JavaLangAccess 实现，2230–2232 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/System.java) 调到 `Thread.start(container)`，将线程关联到容器，处理作用域绑定和启动失败时的撤销。平台线程随后仍进入第 2 节的 `start0`。容器登记和执行器的工作名额是两套生命周期管理，不能只找一次 `Thread.start()` 字面调用。

### 7.2 三个计数为何可以不相等

把创建过程切开两次。第一次在工厂内部暂停，线程池已经为启动预留一个名额；第二次让工厂返回的线程启动后停在调用 `Worker.run` 之前。随后另建一个池，让工厂始终返回空，检查提交者是否看到了拒绝。

**`Slots.java`**

```java
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

class Slots extends Bench {
    static int workers(ThreadPoolExecutor p) throws Exception {
        var f = ThreadPoolExecutor.class.getDeclaredField("ctl");
        f.setAccessible(true);
        return ((AtomicInteger) f.get(p)).get() & ((1 << 29) - 1);
    }
    public static void main(String[] args) throws Exception {
        var p = pool(); var creating = gate(); var allow = gate();
        var launched = gate(); var enter = gate();
        p.setThreadFactory(job -> {
            creating.countDown(); await(allow);
            return new Thread(() -> { launched.countDown(); await(enter); job.run(); });
        });
        try {
            var starter = new FutureTask<Boolean>(p::prestartCoreThread);
            Thread.ofPlatform().start(starter); await(creating);
            var task = p.submit(() -> 42);
            System.out.println("reserved=" + workers(p) + " registered=" + p.getPoolSize()
                    + " queued=" + p.getQueue().size());
            allow.countDown(); await(launched); check(read(starter));
            System.out.println("registered=" + p.getPoolSize() + " active=" + p.getActiveCount()
                    + " ctl=" + workers(p));
            enter.countDown(); check(read(task) == 42);
        } finally { allow.countDown(); enter.countDown(); finish(p); }
        var q = pool(); var attempts = new AtomicInteger();
        q.setThreadFactory(job -> { attempts.incrementAndGet(); return null; });
        try {
            var f = q.submit(() -> 42);
            System.out.println("failedCalls=" + attempts + " workers=" + workers(q)
                    + " queued=" + q.getQueue().size() + " done=" + f.isDone());
            q.setThreadFactory(Executors.defaultThreadFactory());
            check(q.prestartCoreThread());
            System.out.println("recovered=" + read(f));
        } finally { finish(q); }
        var empty = new ThreadPoolExecutor(0, 3, 1, TimeUnit.MINUTES, new LinkedBlockingQueue<>());
        var inside = gate(); var release = gate();
        try {
            var f = empty.submit(() -> { inside.countDown(); await(release); return 42; });
            await(inside);
            System.out.println("zeroCore=" + empty.getCorePoolSize() + " workers=" + workers(empty)
                    + " queued=" + empty.getQueue().size());
            release.countDown(); check(read(f) == 42);
        } finally { release.countDown(); finish(empty); }
    }
}
```

```bash
javac -g Bench.java Slots.java
java --add-opens=java.base/java.util.concurrent=ALL-UNNAMED Slots
```

本机标准输出：

```text
reserved=1 registered=0 queued=1
registered=1 active=1 ctl=1
failedCalls=2 workers=0 queued=1 done=false
recovered=42
zeroCore=0 workers=1 queued=0
```

第一行，控制字已有 1，`getPoolSize()` 还是 0。新提交认为核心名额用完，走入队；复查也看到名额不为零，没有再启动一人。第二行，登记数与控制字都为 1，`getActiveCount()` 也为 1，但包装线程还没放行 `job.run()`，业务并没有开工。原因要到下一节的 AQS 初值里找。

第三、四行，[ThreadFactory.newThread 的返回约定](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadFactory.java) 允许以 `null` 表示未创建。第一次尝试携带首任务失败并回滚，队列接下命令；复查发现零人，再尝试一次空首任务增员，仍失败。该分支没有因第二次失败转而拒绝，方法返回一份未完成的 `Future`。换回正常工厂，再显式 `prestartCoreThread` 才得到 42。实验不制造真实资源耗尽，只检验有明确定义的工厂返回值。

最后一行把核心数改为 0、最大数设为 3，仍用默认容量的 `LinkedBlockingQueue`。这时不能把「无界队列最多只有核心数那么多线程」当成无条件上限。首个任务没有走核心增员，直接入队；正是 `execute` 在成功入队后看到工作计数为 0，才用 `addWorker(null, false)` 补出 1 名消费者。任务在门闩上暂停时，队列已空，工作线程仍在。这个例子也说明，补员路径不是可有可无的性能优化。

### 7.3 工作者自己为什么也是一把锁

[Worker，606–650 行；活动计数，1790–1802 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java) 用一个非重入的 AQS 独占状态。构造时 `setState(-1)`，`interruptIfStarted` 只会在状态非负时尝试中断；`runWorker` 接过首任务后先 `unlock`，使状态进入 0。正常取得任务后，从 0 CAS 为 1，完成一轮再释放。这里没有「同一线程重入时加一」的特判。

空闲中断路径 `interruptIdleWorkers` 尝试 `w.tryLock()`，拿到之后才中断并解锁。正在运行任务的 Worker 已经持有这把锁，普通关闭不会用这条路径打断它。`getActiveCount` 数的却是 `isLocked()` 为真的对象，底层判断为状态非零，包含初始化时的 `-1`。这正是第二行采到的窗口。监控数值适合描述趋势，不能当成每一张工单是否执行过的凭据。

## 8. `runWorker`：异常被谁看见，工作线程会不会换人

### 8.1 一轮任务的边界

[runWorker，1069–1105 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java) 先把 `w.firstTask` 搬到局部变量并将字段清空。循环优先处理这份首任务，后续才通过 `getTask()` 取工作。每轮取得 Worker 锁、处理线程中断状态、调用 `beforeExecute`、执行 `task.run()` 并触发后置钩子。最外层的每轮 `finally` 清掉任务引用、增加 `completedTasks`、解锁。计数描述循环中处理过的任务，未对照业务响应码，也不保证 `Future` 成功。

中断判断的短路顺序很重要。若已到 `STOP`，无需先清除标志，必要时补发中断。若尚未到 `STOP`，`Thread.interrupted()` 会检查并清除可能遗留的标志；如果它返回真，再查一次池状态，以免清掉恰在此时发生的停止请求。这段处理位于取到任务、持有工作锁之后，且在 `beforeExecute` 之前。它不会在用户钩子返回之后再自动执行一遍。

### 8.2 同一个异常的两条路线

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":20,"padding":9,"wrappingWidth":155}}}%%
flowchart TD
  A["Worker 调用 task.run"] --> B["普通 Runnable"]
  A --> C["FutureTask 包装"]
  B --> D["异常穿出 run"]
  D --> E["后置钩子收到异常"]
  E --> F["异常退出，尝试补员"]
  C --> G["捕获并发布异常结果"]
  G --> H["后置钩子收到 null"]
  G --> I["get 报告失败"]
  H --> J["可继续执行下一项"]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A,B,C path
  class D,E,F,I wait
  class G,H,J done
```

图中假定钩子正常返回。`execute` 传入一个会抛异常的普通 `Runnable` 时，异常直接穿透 `task.run()`；`submit` 的默认包装在内部捕获计算异常并正常从 `FutureTask.run` 返回。图左边如果换成 `execute(new FutureTask<>(...))`，也会变成右边的路径。决定因素是**实际交给 Worker 的对象**，不只是提交方法的名字。

### 8.3 把后置钩子自身的失败也纳入对照

**`Hooks.java`**

```java
import java.util.*;
import java.util.concurrent.*;

class Hooks extends Bench {
    static class Pool extends ThreadPoolExecutor {
        final List<String> log = new CopyOnWriteArrayList<>();
        final CountDownLatch end = gate();
        volatile Thread first;
        boolean failHook;
        Pool() {
            super(1, 1, 0, TimeUnit.SECONDS, new LinkedBlockingQueue<Runnable>());
            setThreadFactory(job -> {
                Thread t = new Thread(job);
                t.setUncaughtExceptionHandler((thread, ex) -> {
                    log.add("uncaught:" + ex.getClass().getSimpleName()); end.countDown();
                });
                return t;
            });
        }
        protected void beforeExecute(Thread t, Runnable r) {
            if (first == null) first = t;
            log.add("before");
        }
        protected void afterExecute(Runnable r, Throwable ex) {
            log.add("after:" + (ex == null ? "null" : ex.getClass().getSimpleName()));
            if (failHook && ex == null) throw new IllegalStateException();
            if (ex == null) end.countDown();
        }
    }
    public static void main(String[] args) throws Exception {
        Runnable fail = () -> { throw new IllegalArgumentException(); };
        Pool a = new Pool();
        try {
            a.execute(fail); await(a.end);
            String log = a.log.toString();
            System.out.println("execute=" + log + " replaced=" + (read(a.submit(Thread::currentThread)) != a.first));
        } finally { finish(a); }
        Pool b = new Pool();
        try {
            Future<?> f = b.submit(fail); await(b.end);
            try { read(f); throw new AssertionError(); }
            catch (ExecutionException e) {
                String log = b.log.toString();
                System.out.println("submit=" + log + " cause=" + e.getCause().getClass().getSimpleName()
                        + " replaced=" + (read(b.submit(Thread::currentThread)) != b.first));
            }
        } finally { finish(b); }
        Pool c = new Pool(); c.failHook = true;
        try {
            Future<Integer> f = c.submit(() -> 7); await(c.end);
            System.out.println("hook=" + c.log + " result=" + read(f));
        } finally { finish(c); }
    }
}
```

```bash
javac --release 8 -g Bench.java Hooks.java
java Hooks
"$J8/bin/java" Hooks
```

本机标准输出：

```text
execute=[before, after:IllegalArgumentException, uncaught:IllegalArgumentException] replaced=true
submit=[before, after:null] cause=IllegalArgumentException replaced=false
hook=[before, after:null, after:IllegalStateException, uncaught:IllegalStateException] result=7
execute=[before, after:IllegalArgumentException, uncaught:IllegalArgumentException] replaced=true
submit=[before, after:null] cause=IllegalArgumentException replaced=false
hook=[before, after:null, uncaught:IllegalStateException] result=7
```

第一组等待未捕获异常处理器记完日志才提交探针，排除了打印时序的干扰。后续探针运行在不同线程上。第二组的 `afterExecute` 收到 `null`，但 `get` 抛出的 `ExecutionException` 里仍有原来的原因；后续探针复用同一线程。[afterExecute 的 API 说明，1922–1971 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java) 特别指出包装任务不会把内部计算异常作为这个参数传出。检查结果时还要考虑 `Future` 是否已完成、是否被取消，不能在工作线程的钩子里对任意未完成对象做无限等待。

第三组的业务正常返回 7，偏偏在 `afterExecute(r, null)` 中抛出 `IllegalStateException`。主线第 1089–1095 行把 `task.run()` 和成功路径的后置钩子放在同一层 `try` 中，所以这次钩子异常也会进入 `catch (Throwable ex)`，再次调用 `afterExecute(r, ex)`，然后向外抛出。实验只在入参为 `null` 时制造故障，因此第二次有明确出口。`FutureTask` 已经发布的 7 没有因此被改写。

[8u ThreadPoolExecutor.runWorker，1127–1168 行](https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/concurrent/ThreadPoolExecutor.java) 把后置钩子放在 `finally`，所以这个输入只看到一次后置调用。旧版 [AbstractExecutorService，109–137 行](https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/concurrent/AbstractExecutorService.java) 同样通过 `newTaskFor` 包装提交，旧版 [FutureTask.run，255–288 行](https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/concurrent/FutureTask.java) 同样捕获计算异常。对照差异发生在钩子所处的异常处理范围里。不能把主线的两次回调当作接口承诺的重试机制。另一个边界是 `beforeExecute` 本身抛出：此时还没有进入调用任务的内层 `try`，任务及后置钩子均可能被跳过。这个分支来自源码推导，不在上面的三组输出里。

## 9. `FutureTask` 的完成协议：结果、等待者与取消

### 9.1 为什么已经开始计算，状态还是 `NEW`

回到 `submit` 返回的对象。[FutureTask.java，83–125、318–348 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/FutureTask.java) 把「谁在执行」和「有没有结果」放在不同字段里。`runner` 记录当前执行线程，`state` 决定结果能否再被改写，`outcome` 保存正常值或异常，`waiters` 指向等待结果的线程链。`callable` 则是准备执行的计算。

`run()` 先读 `state`，再用 CAS 把 `runner` 从空换成当前线程。两个线程同时对同一个新任务调用 `run()`，不能都取得这个位置。胜者取出 `callable`，在调用 `call()` 前还会复查 `state == NEW`。执行用户代码的整个过程都不必把 `state` 改成「运行中」。因此只看内部的 0，分不清任务尚在排队，还是正在计算。反过来，`runner` 不为空也不能证明用户代码一定已经开始。

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":20,"padding":9,"wrappingWidth":155}}}%%
flowchart TD
  A["NEW · 0"] -->|set 或 setException| B["COMPLETING · 1"]
  B --> C["NORMAL · 2"]
  B --> D["EXCEPTIONAL · 3"]
  A -->|取消，不中断| E["CANCELLED · 4"]
  A -->|取消，尝试中断| F["INTERRUPTING · 5"]
  F --> G["INTERRUPTED · 6"]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A path
  class B,F wait
  class C,D,E,G done
```

绿色表示该内部状态已经固定，并不意味着业务成功。多条分支竞争离开 `NEW` 时，只有一个能赢得状态转换。[Future 的公开状态，251–282 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/Future.java) 中没有 `COMPLETING` 或 `INTERRUPTING`；主线的 `FutureTask.state()` 把内部 0 映射为 `RUNNING`，把 2、3 分别映射为 `SUCCESS`、`FAILED`，把 4、5、6 都映射为 `CANCELLED`。遇到 1 则等结果写好。这两组状态都不是 `Thread.State`。

### 9.2 普通字段 `outcome` 怎样安全地交给另一条线程

正常返回时，`set(v)` 尝试从 0 改到 1。取得发布权后先写 `outcome = v`，再用 `STATE.setRelease` 把状态改成 2。`setException(t)` 使用同一套协议，只是写入异常、发布 3。`outcome` 本身不是易变字段；读取者通过易变的 `state` 确认发布已经完成，再由 `report` 读取结果。若看到 2 就返回值，包括合法的 `null`；若是 3 就包装为 `ExecutionException`；若已经进入取消分支则抛 `CancellationException`。

为什么不能从 0 直接写成 2 再填结果？假设读者在两次写之间读到 2，就无法区分还没写入的默认空值和真正的空结果。反过来，若两个竞争者都先无条件写结果、再争最后一次 CAS，落败者的写也可能污染获胜结果。中间状态先划出唯一写者，终态再表示数据就绪。`isDone()` 的具体判断只是 `state != NEW`；看到 1 时可以已经为真，`get()` 却还要等 1 变成 2 或 3。

在公开协议上，`ExecutorService` 和 `Future` 的内存一致性条款把提交前的动作、计算以及用 `get()` 取得结果后的动作联系起来。这里说的是取得计算结果，不能把一次超时、被中断的等待，或取消后仍在运行的代码，套进同一个「所有工作都已完成」推论。

### 9.3 等待者入栈和结果发布撞在一起会怎样

`get` 的快速路径读到已可报告的状态便直接返回。否则进入 [awaitDone、finishCompletion 与 removeWaiter，414–548 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/FutureTask.java)。等待节点保存当前线程和下一节点，使用 CAS 压到 `waiters` 链首。这是一个后进先出的等待者链，不是工作队列；完成方会遍历唤醒整条链，实际再次获得 CPU 的次序不由链表保证。

考虑两个临界窗口。若结果在读者准备节点时已经发布，等待循环下一轮会重读 `state`，不需要依赖一次将来的唤醒。若节点已经可见，完成方先取走等待链、调用 `unpark`，读者稍后才进入 `park`，这个许可也可以被消耗。虚假返回则回到循环再判断。限时路径按已经过去的时间计算剩余预算，超时或等待线程被中断时会尝试摘除失效节点。**停止这次等待，并不会替任务执行取消。**

完成方取得等待链、逐个唤醒之后才调用 `done()`；正常返回后再清掉 `callable`。而状态发布甚至早于这个唤醒过程。于是有两条独立路径可以让观察者先于回调结束拿到结果：原有等待者被唤醒，或后来调用 `get` 的线程直接读到终态。下面专门验证后一种。

### 9.4 让 `done()` 和任务体分别停下来

**`Completion.java`**

```java
import java.util.concurrent.*;

class Completion extends Bench {
    static void callback() throws Exception {
        var entered = gate(); var release = gate(); var left = gate();
        var f = new FutureTask<Integer>(() -> 42) {
            protected void done() { entered.countDown(); await(release); left.countDown(); }
        };
        var p = pool();
        try {
            p.execute(f); await(entered);
            System.out.println("value=" + read(f) + " doneFinished=" + (left.getCount() == 0));
        } finally { release.countDown(); finish(p); }
        check(left.getCount() == 0);
    }
    static void cancel(boolean interrupt) throws Exception {
        var p = pool(); var inside = gate(); var release = gate();
        var caught = gate(); var exited = gate();
        try {
            Future<Integer> f = p.submit(() -> {
                try {
                    inside.countDown();
                    try { check(release.await(12, TimeUnit.SECONDS)); }
                    catch (InterruptedException ex) { caught.countDown(); await(release); }
                    return 7;
                } finally { exited.countDown(); }
            });
            await(inside);
            try { f.get(0, TimeUnit.NANOSECONDS); throw new AssertionError(); }
            catch (TimeoutException expected) { check(!f.isDone()); }
            check(f.cancel(interrupt));
            if (interrupt) await(caught);
            try { read(f); throw new AssertionError(); }
            catch (CancellationException expected) { }
            System.out.println("interrupt=" + interrupt + " state=" + f.state()
                    + " caught=" + (caught.getCount() == 0) + " exited=" + (exited.getCount() == 0));
            release.countDown(); await(exited);
            check(f.isCancelled() && !f.cancel(true));
        } finally { release.countDown(); finish(p); }
    }
    public static void main(String[] args) throws Exception { callback(); cancel(false); cancel(true); }
}
```

```bash
javac -g Bench.java Completion.java
java Completion
```

本机标准输出：

```text
value=42 doneFinished=false
interrupt=false state=CANCELLED caught=false exited=false
interrupt=true state=CANCELLED caught=true exited=false
```

第一组等到 `done()` 发出 `entered`，让它停在 `release` 上。主线程此时才调用 `get`，立即读到 42，而回调的 `left` 还没有被触发。这里的证据是门闩次序，不是两行日志的先后。如果还要等待回调写完另一份记录，需要为那份记录提供自己的完成条件。

后两组先让计算进入 `call()`，用零期限的 `get` 验证此时无结果且未被取消，然后才调用 `cancel`。`cancel(false)` 仍可从 0 直接转到 4。返回的凭据已经不能读到 7，计算却没有收到中断，稍后可以执行到自己的 `return`。`cancel(true)` 则从 0 先到 5，读 `runner` 并在非空时调用 `interrupt()`，在 `finally` 中发布 6，再完成通知。程序故意在捕获中断后继续等一次；于是连 `caught=true` 都不能推出已经退出。两组在放行后都等到了任务体的 `finally`，且取消状态没有被后来的返回值覆盖。

### 9.5 中断不能追到下一张工单上

再看 `run()` 的 `finally` 及第 390–408 行。取消线程可能已经读出了旧 `runner`，却还没有发出中断。若执行线程不做协调就返回池内循环，那个迟来的中断就可能错投到下一次工作。实现先将 `runner` 置空，再重新读取状态；若仍处在 `INTERRUPTING`，就让出执行机会并等待取消方完成这段操作。这样取消方要么没有取到执行者，要么已结束这次中断传递。

这里没有无条件调用 `Thread.interrupted()` 清掉标志，因为它不能区分取消中断和业务自有的中断。第 8 节的 `runWorker` 还有自己在任务边界上的处理。一个协议负责这次取消与执行者解绑，另一个负责池的停止状态，两者不能相互代替。`cancel(true)` 最终也不需要等用户 `call` 返回；`INTERRUPTED` 是取消协议的内部名字，并不证明目标线程收到了中断，更不证明数据库写入已经回滚。

## 10. `getTask`：最后一个工作线程什么时候能走

### 10.1 空队列、超时与关闭是三种判断

一次任务完成后，`runWorker` 回到 [getTask，988–1025 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java)。先查生命周期：达到 `STOP`，或者处于 `SHUTDOWN` 且队列为空，就减少工作计数、返回 `null`。这时 `null` 是循环结束信号，不代表队列曾经保存了一个空任务。其余情况下计算 `timed = allowCoreThreadTimeOut || wc > corePoolSize`。为真时调用带期限的 `poll`，为假时调用 `take`。

`poll` 返回空只把局部变量 `timedOut` 置为真，并不当场退出。循环重读最新的控制字与配置。如果人数超过新的最大数，或本轮仍适用超时且上一轮确实超时，还要满足 `wc > 1 || workQueue.isEmpty()`，再尝试按旧控制字 CAS 减员。若别的工作线程抢先减掉了一个位置，落败者必须重读，不能让两个同时超时的人都以为「还有另一个人留下」。

假设核心数为 1、有两名空闲工作线程，同时限时等待。第一名成功把计数从 2 改成 1。第二名重试时，如果没有开启核心超时，就从限时等待转向 `take`。保留下来的是当时仍占名额的线程，未必是最早创建的那一个。再考虑定时队列：里面可以有任务，却因尚未到期无法被 `poll` 取出。检查队列是否为空，和查看一次限时取任务有没有成功，本来就不能合并。

### 10.2 让一个核心线程从 `take` 转到 `poll`

**`Idle.java`**

```java
import java.util.concurrent.*;

class Idle extends Bench {
    static class Probe extends LinkedBlockingQueue<Runnable> {
        final CountDownLatch took = gate(), polled = gate();
        public Runnable take() throws InterruptedException {
            took.countDown(); return super.take();
        }
        public Runnable poll(long n, TimeUnit u) throws InterruptedException {
            polled.countDown(); return super.poll(n, u);
        }
    }
    public static void main(String[] args) throws Exception {
        var q = new Probe();
        var p = new ThreadPoolExecutor(1, 1, 40, TimeUnit.MILLISECONDS, q);
        try {
            var t = read(p.submit(Thread::currentThread)); await(q.took);
            p.allowCoreThreadTimeOut(true); await(q.polled);
            until(() -> p.getPoolSize() == 0);
            int size = p.getPoolSize();
            var next = read(p.submit(Thread::currentThread));
            System.out.println("untimed=take timed=poll exit=" + size + " replacement=" + (t != next));
        } finally { finish(p); }
        var single = pool();
        try {
            var outer = single.submit(() -> {
                var child = single.submit(() -> 42);
                try { child.get(10, TimeUnit.MILLISECONDS); throw new AssertionError(); }
                catch (TimeoutException expected) { check(single.getQueue().contains(child)); }
                return child;
            });
            System.out.println("self=timeout child=" + read(read(outer)));
        } finally { finish(single); }
    }
}
```

```bash
javac -g Bench.java Idle.java
java Idle
```

本机标准输出：

```text
untimed=take timed=poll exit=0 replacement=true
self=timeout child=42
```

探针在调用父类前发信号，只证明进入了相应方法，并不声称已经在内核里睡眠。`allowCoreThreadTimeOut(true)` 要求正的保留时间，开启时还会中断空闲 Worker。即使中断发生在 `super.take()` 真正停车之前，可中断的取队列路径也能观察到它。`getTask` 捕获 `InterruptedException` 后把 `timedOut` 复位，回到顶部重新判断，所以这次中断没有被记作一次自然超时。

实验观察到限时 `poll`、登记人数降为 0，然后下一次提交用到了不同的 `Thread` 对象。40 毫秒只是配置值，没有断言精确回收时刻。主线程等的是池内登记消失，不是对旧 `Thread` 执行了 `join`。这两个时点的差别，下一节会人为放大。

### 10.3 正常退出与异常退出只减一次名额

`getTask` 返回 `null` 前已经减了计数，`runWorker` 将 `completedAbruptly` 设为假。异常穿透任务或钩子时，循环没有经过这个出口，[processWorkerExit，943–969 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java) 才补减一次。接着在 `mainLock` 下将该 Worker 的完成数汇入累计值，移除登记，再执行 `tryTerminate`。

如果仍早于 `STOP`，异常退出会尝试空首任务补员；正常退出则先算最低保留数，允许核心超时时取 0，否则取核心数。如果最低数是 0 但队列仍有任务，便把最低数抬至 1。最终是否能补上仍由 `addWorker` 复核。这正是第 8 节第一组会换线程、第二组却能继续用原线程的背景。新 Worker 接手的是后续任务，不会自动重放刚才抛异常的业务。

### 10.4 线程都还活着，为什么没有进展

`Idle` 的后半段让一个任务在单线程池里提交子任务，再限时等待它。唯一的 Worker 被父任务占着，子任务已经进入队列，`child.get` 也不会帮普通线程池执行队列中的任务。超时后程序确认队列仍含这个对象，父任务随后返回，把子任务凭据交给主线程。主线程连续取两层结果，最终得到 42。

本例的超时是**主动解除依赖**的出口，不能凭一次超时诊断死锁。真正的证据是资源关系：唯一的执行者在等只能靠自己腾出位置才能开始的任务。若改为无期限等待，且没有额外消费者、取消或中断，就无法靠池内这条路径获得进展。这类停滞可以没有任何一对相互持有的对象监视器。

## 11. 从 `shutdownNow` 到 `TERMINATED`，还有三道边界

### 11.1 停止接收，取回排队对象，通知工作线程

[shutdown 与 shutdownNow，1340–1381 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java) 都在 `mainLock` 内推进运行状态。`shutdown` 进入 `SHUTDOWN`，中断空闲工作线程、调用 `onShutdown`，出锁再试终止。正在执行任务的工作线程可以完成手头任务并继续处理存量。`shutdownNow` 推到 `STOP`，对已允许中断的 Worker 尝试中断，再调用 `drainQueue`。两者都没有在方法内部等待每个业务函数返回。

`drainQueue`（804–816 行）先 `drainTo`，若仍非空，再遍历剩余快照并逐个尝试 `remove`。第二步照顾了延时队列等不能一次排尽所有元素的实现。列表记录的是实际移出的 `Runnable`，不是已执行任务的执行报告，也不是给每项 `Future` 发送的取消命令。

**`Stop.java`**

```java
import java.util.concurrent.*;

class Stop extends Bench {
    static void run(boolean now) throws Exception {
        var p = pool(); var entered = gate(); var release = gate(); var saw = gate();
        try {
            var a = p.submit(() -> {
                entered.countDown();
                try { check(release.await(12, TimeUnit.SECONDS)); return "ok"; }
                catch (InterruptedException ex) {
                    saw.countDown(); await(release); return "interrupted";
                }
            });
            await(entered);
            var b = p.submit(() -> true);
            if (!now) {
                p.shutdown(); check(!p.isTerminated() && p.getQueue().contains(b));
                int pending = p.getQueue().size();
                release.countDown(); finish(p);
                System.out.println("graceful pending=" + pending + " queuedRan=" + read(b) + " outcome=" + read(a));
            } else {
                var left = p.shutdownNow(); await(saw);
                System.out.println("now drain=" + left.size() + " same=" + (left.get(0) == b)
                        + " activeDone=" + a.isDone() + " poolDone=" + p.isTerminated());
                release.countDown(); finish(p);
                System.out.println("after outcome=" + read(a) + " queuedDone=" + b.isDone()
                        + " poolDone=" + p.isTerminated());
                try { b.get(0, TimeUnit.NANOSECONDS); throw new AssertionError(); }
                catch (TimeoutException expected) { check(b.cancel(false)); }
            }
        } finally { release.countDown(); finish(p); }
    }
    public static void main(String[] args) throws Exception { run(false); run(true); }
}
```

```bash
javac -g Bench.java Stop.java
java Stop
```

本机标准输出：

```text
graceful pending=1 queuedRan=true outcome=ok
now drain=1 same=true activeDone=false poolDone=false
after outcome=interrupted queuedDone=false poolDone=true
```

普通关闭时，B 仍在排队，A 返回 `ok` 后 B 正常执行。第一行的 `pending=1` 是在 A 还不能返回时读到的队列长度，`shutdown()` 本身没有返回列表。立即关闭时，A 已捕获中断，但程序把它留在第二道门闩前。此时 A 的结果未就绪，池也未终止。列表里的唯一元素与 B 的凭据引用相同，说明这次取回的正是那个 `FutureTask`。

放开 A 后，它选择正常返回字符串 `interrupted`。这是一次成功结果，不是 `CancellationException`。等池终止后，B 依旧没有完成，零期限 `get` 抛 `TimeoutException`，最后由持有凭据的实验代码显式取消。若应用把 B 改作移交、重投或取消，必须分别定义旧凭据由谁结束、原任务是否已经产生副作用；在有包装或装饰的执行器里，也不能盲猜列表条目等于某个业务对象。

### 11.2 已离开队列，还没进入用户函数

还有一段容易漏掉的时间：Worker 已把任务拿在手里，但仍停在 `beforeExecute`。这时调用 `shutdownNow`，既不能把这项工作从队列中取走，也没有直接调用它的 `Future.cancel`。下面用两处人为停顿，一处在业务调用前，一处在线程工厂包装的 `Worker.run()` 之后。

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":20,"padding":9,"wrappingWidth":155}}}%%
flowchart TD
  A["首任务停在前置钩子"] --> B["调用 shutdownNow"]
  B --> C["管理线程拿到空列表"]
  B --> D["钩子捕获中断并等待"]
  C --> E["获准继续，运行任务"]
  D --> E
  E --> F["发布结果 ran"]
  F --> G["池终止，Worker 返回"]
  G --> H["工厂包装代码仍等待"]
  H --> I["放行后线程才终止"]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A,C,E path
  class B,D,H wait
  class F,G,I done
```

中断被捕获和管理线程拿到空列表之间没有规定先后，实验等两件事都发生后才放行。图中四个里程碑分别由 `started`、任务凭据、池状态和 `Thread` 状态观察。钩子捕获中断后故意继续，工厂在 Worker 返回后也故意保留一段线程寿命。它们用来构造反例，不代表默认工厂通常会在这些位置长时间等待。

**`Exit.java`**

```java
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class Exit extends Bench {
    public static void main(String[] args) throws Exception {
        var before = gate(); var interrupted = gate(); var allowBody = gate();
        var tail = gate(); var leave = gate(); var started = new AtomicBoolean();
        var thread = new AtomicReference<Thread>();
        var p = new ThreadPoolExecutor(1, 1, 0, TimeUnit.SECONDS, new LinkedBlockingQueue<>()) {
            protected void beforeExecute(Thread t, Runnable task) {
                before.countDown();
                try { allowBody.await(12, TimeUnit.SECONDS); throw new AssertionError(); }
                catch (InterruptedException ex) {
                    interrupted.countDown(); await(allowBody); t.interrupt();
                }
            }
        };
        p.setThreadFactory(w -> new Thread(() -> {
            thread.set(Thread.currentThread());
            w.run();
            Thread.interrupted(); tail.countDown(); await(leave);
        }));
        try {
            var f = p.submit(() -> {
                started.set(true); check(Thread.currentThread().isInterrupted()); return "ran";
            });
            await(before); var drain = p.shutdownNow(); await(interrupted);
            System.out.println("drain=" + drain.size() + " started=" + started
                    + " interrupted=" + (interrupted.getCount() == 0));
            allowBody.countDown(); await(tail);
            System.out.println("body=" + read(f) + " poolDone=" + p.isTerminated()
                    + " threadAlive=" + thread.get().isAlive());
        } finally { allowBody.countDown(); leave.countDown(); finish(p); }
        thread.get().join(5000);
        System.out.println("joined=" + thread.get().getState());
    }
}
```

```bash
javac -g Bench.java Exit.java
java Exit
```

本机标准输出：

```text
drain=0 started=false interrupted=true
body=ran poolDone=true threadAlive=true
joined=TERMINATED
```

在 `shutdownNow()` 返回并且钩子确认中断之后，用户函数仍未开始。钩子重新设置标志并正常返回，`runWorker` 没有跳过接下来的 `task.run()`。`FutureTask` 仍处在 `NEW`，因此调用了用户函数，函数入口甚至断言了当前线程确实带着中断标志。这与「停止处理队列中等待的任务」并不矛盾：对池而言，这一项已经交给 Worker。

第二个观察点在 `w.run()` 返回以后。`tail` 发信号时池已经报告终止，外面那层 `Thread` 仍然存活；最后放行它，`join` 后才读到 `TERMINATED`。这里的额外寿命来自自定义包装，并不意味着池终止后还有未退出的 Worker 在偷偷取任务。

### 11.3 谁负责最后一次状态转换

进入 [tryTerminate，684–714 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java)，先排除仍在运行、已经开始收尾、或者普通关闭但队列仍非空的情况。若有工作名额，尝试中断一个空闲工作线程以传播关闭信号，随后返回。最后使条件成立的可能是关闭调用者、退出的 Worker，也可能是触发队列删除后重查的线程。没有一个专职的终止线程一直在旁边轮询。

工作计数为零后，竞争者在 `mainLock` 下用 CAS 进入 `TIDYING`，获胜者调用 `terminated()`。**在这个名字已经是过去式的钩子里，`isTerminated()` 仍然为假。** `finally` 才写入 `TERMINATED`、在 `termination` 条件上 `signalAll` 并关闭容器。第 16 节会直接读到钩子中的控制字。终止条件里没有检查所有交出去的 `Future`，所以 B 的状态不会阻止这一步。

### 11.4 选对需要等待的事件

`awaitTermination` 在持锁循环里测试池是否达到 `TERMINATED`，否则按剩余时间等待条件；它自己不发起关闭。默认的 [ExecutorService.close，379–407 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ExecutorService.java) 则会发起普通关闭并循环等待。等待中第一次被中断时尝试 `shutdownNow`，之后继续等到终止，再恢复调用者的中断标志。循环中使用的一天是一次等待的时长，不是总关闭期限。不要把 `try` 资源块退出误读成有固定时间上限的停机操作。

所以，想知道**某项结果**，查它的凭据；想确认**某段业务清理**结束，等待那段清理自己的完成信号；想确认**池**不再有工作名额并完成终止钩子，等待池；想知道特定**线程**已退出，等待线程。若还需要知道远端是否实际处理了请求，那是另一条业务确认链，这四种本地信号都不能替代它。

## 12. 用 216 组配置核对四种拒绝策略

### 12.1 先算每个任务应该去哪

[四种内置拒绝处理器，1980–2097 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java) 的区别可以用同一串输入放大。设核心数为 `c`、最大数为 `m`、数组队列容量为 `q`。让工作线程一进入任务就等在门闩前，提交线程则不等待。这样在放行前，没有一个忙碌的 Worker 能回去取队列。以 0 为起点，前 `c` 项直接成为首任务，接下来的 `q` 项排队，再有 `m - c` 项成为新增 Worker 的首任务。分界点是 `m + q`，并不是任意负载下线程池总能接受的固定提交数量。

例如 `c=1, m=2, q=2`，提交 0 至 5。0 和 3 直接交给工作线程，1、2 等在队列，4、5 到达拒绝处理器。`AbortPolicy` 抛异常，4、5 的 `submit` 没有返回凭据；`CallerRunsPolicy` 在尚未关闭时直接在提交者上执行 4、5；`DiscardPolicy` 丢下 4、5；`DiscardOldestPolicy` 先让 4 替掉队首的 1，再让 5 替掉 2。最后一种留下的未完成凭据对应早先已被接受的工作，而不是最新两次提交。

### 12.2 不只检查个数，还核对对象身份

**`Policies.java`**

```java
import java.util.*;
import java.util.concurrent.*;

class Policies extends Bench {
    static int cases, attempted, worker, caller, rejected, unfinished;
    static final RejectedExecutionHandler[] handlers = {
        new ThreadPoolExecutor.AbortPolicy(), new ThreadPoolExecutor.CallerRunsPolicy(),
        new ThreadPoolExecutor.DiscardPolicy(), new ThreadPoolExecutor.DiscardOldestPolicy()
    };
    static void run(int core, int max, int cap, int extra, int mode) throws Exception {
        var p = new ThreadPoolExecutor(core, max, 1, TimeUnit.MINUTES,
                new ArrayBlockingQueue<>(cap), handlers[mode]);
        var owner = Thread.currentThread(); var release = gate();
        int limit = max + cap;
        List<Future<String>> fs = new ArrayList<>();
        var survivors = new ArrayDeque<Integer>();
        try {
            for (int i = 0; i < limit + extra; i++) {
                attempted++;
                if (i >= core && i < core + cap) survivors.addLast(i);
                if (i >= limit && mode == 3) { survivors.removeFirst(); survivors.addLast(i); }
                try {
                    fs.add(p.submit(() -> {
                        if (Thread.currentThread() == owner) return "caller";
                        await(release); return "worker";
                    }));
                } catch (RejectedExecutionException e) {
                    check(mode == 0 && i >= limit); fs.add(null);
                }
            }
            check(p.getPoolSize() == max && p.getQueue().size() == cap);
            var indices = survivors.iterator();
            for (var r : p.getQueue()) check(r == fs.get(indices.next()));
        } finally { release.countDown(); finish(p); }
        for (int i = 0; i < fs.size(); i++) {
            Future<String> f = fs.get(i);
            boolean started = i < core || (i >= core + cap && i < limit);
            if (started || survivors.contains(i)) {
                check("worker".equals(read(f))); worker++;
            } else if (mode == 0) { check(f == null); rejected++; }
            else if (mode == 1) { check("caller".equals(read(f))); caller++; }
            else { check(!f.isDone() && f.cancel(false)); unfinished++; }
        }
        cases++;
    }
    public static void main(String[] args) throws Exception {
        for (int c = 1; c <= 3; c++) for (int m = c; m <= c + 2; m++)
            for (int q = 1; q <= 3; q++) for (int n = 1; n <= 2; n++)
                for (int h = 0; h < handlers.length; h++) run(c, m, q, n, h);
        check(worker + caller + rejected + unfinished == attempted);
        System.out.println("cases=" + cases + " attempted=" + attempted + " worker=" + worker
                + " caller=" + caller + " rejected=" + rejected + " unfinished=" + unfinished);
    }
}
```

```bash
javac -g Bench.java Policies.java
java Policies
```

本机标准输出：

```text
cases=216 attempted=1404 worker=1080 caller=81 rejected=81 unfinished=162
```

程序用一个普通双端队列保存预期仍在排队的提交序号，在工作线程尚未放行时，逐项用 `==` 对照真实队列和 `submit` 返回的凭据。终止后再检查每项的结果来自工作线程还是提交者，或它究竟是没有返回、还是返回了始终未完成的对象。最后一类先读状态再显式取消，不把它们留给无期限的 `get`。

### 12.3 从输出反算，不把丢弃叫作执行失败

配置数是 `3 × 3 × 3 × 2 × 4 = 216`。平均核心数为 2，平均额外名额为 1，平均队列容量为 2，所以每组平均由 Worker 执行 5 项，共 1080 项。每种策略有 27 种容量搭配，各追加一次和两次，合计 `27 × (1 + 2) = 81` 个超出容量的位置。因此总提交数为 `1080 + 4 × 81 = 1404`。其中 81 项由调用者完成，81 次直接抛异常，另两种策略合计留下 162 份未完成凭据。`rejected` 这一栏专门数**抛出拒绝异常**的次数；进入拒绝处理器的次数比它多。

这个模型要求池持续运行、队列有正容量且为 FIFO、工厂成功、实验期间没有其他提交者或消费者。`CallerRunsPolicy` 在关闭后不会执行任务，直接运行时也不会经过池内的 Worker 钩子。`DiscardOldestPolicy` 的源码是 `poll` 后重新 `execute`，不是一个原子的替换操作；如果队列根本没有可移除的头元素，反复提交可能继续遭拒。本实验没有运行无界递归或枚举任意并发交错。它检验的是这些前提下的接纳与结果归属，不是吞吐量排名。

## 13. 定时线程池：任务已经运行过，为什么结果还未完成

### 13.1 把执行资格写进队列元素

普通线程池的首任务可以绕过队列。一个延后十分钟才允许运行的任务，不能因为此刻有核心名额就直接交给新线程。[ScheduledThreadPoolExecutor.java，343–370、540–567、677–721 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ScheduledThreadPoolExecutor.java) 因而改变了进入执行器的路线。连普通 `execute` 和 `submit` 也会走零延时调度。`schedule` 构造 `ScheduledFutureTask`，经过 `decorateTask`，由 `delayedExecute` 先入队、复查关闭条件，必要时调用 `ensurePrestart` 补一个**没有首任务**的消费者。

内部的 `DelayedWorkQueue` 把数组当作最小堆。默认元素之间先比较基于 `System.nanoTime()` 的 `time`，相同时再用 `sequenceNumber` 排序。先到期表示先具备被取走的资格，不保证操作系统让它准点开始，更不保证多线程下用户日志按这个顺序出现。相对延迟也不等于日历时间。`triggerTime` 在主线第 525–534 行将负的初始延迟按零处理，并限制加到当前时间上的延迟；周期和固定间隔则要求为正。

`offer` 插入后向上调整；若新任务成为堆顶，就撤销原来的 `leader` 标记并通知等待者重新判断。`take`（1147 行起）在锁内循环：空堆等信号，堆顶到期就移出并向下调整；尚未到期时，如果已有领等者，其他人可以只等信号，否则本线程充当 `leader`，按堆顶剩余时间限时等待。退出时必要的话再通知下一人。这样不必让所有空闲线程都为同一个触发时间设置一次定时等待。

### 13.2 两种周期不是同一条时间轴

默认 `ScheduledFutureTask` 继承 `FutureTask`。`period` 为零代表一次任务，正数代表固定频率，负数的绝对值代表固定延迟。[setNextRunTime 与 run，284–315、603–668 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ScheduledThreadPoolExecutor.java) 在前一种周期中执行 `time += period`，在后一种周期中执行 `time = triggerTime(-period)`。前一个以旧计划时刻为基准，后一个从本轮计算结束后重新取时。

例如第一次计划在 0 秒触发，周期 5 秒，实际到 8 秒才结束。固定频率的下一次计划仍是第 5 秒，重新入队时已经过期，有机会立即执行；固定延迟则要到约第 13 秒才再次具备资格。这是代入公式的例子，不是一次计时实测。同一项周期任务的不同轮次不会并发重叠，前一次执行的效果先行发生于下一次，即使执行线程发生了变化。

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":20,"padding":9,"wrappingWidth":155}}}%%
flowchart TD
  A["堆顶到期，取出任务"] --> B{"检查执行资格"}
  B -->|不允许| C["取消"]
  B -->|允许单次| D["正常或异常结果"]
  B -->|允许周期| E["runAndReset"]
  E -->|异常或取消| F["不再重排"]
  E -->|成功且仍为 NEW| G["计算下一时刻"]
  G --> H["复查关闭策略并入队"]
  H -->|允许继续| A
  H -->|不再允许| C
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A,B,E,G path
  class H wait
  class C,D,F done
```

[FutureTask.runAndReset，359–385 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/FutureTask.java) 在正常完成一轮时不调用 `set` 发布普通成功结果，释放 `runner` 后只有计算成功且仍为 `NEW` 才返回真。抛异常则走 `setException`。下一轮要等这次返回真才会排入，重排用的是 `outerTask`，从而保留外部装饰。取消还可以与重排竞争，所以必须在入队前后复查执行资格。正常周期任务的凭据表示整个重复安排，不代表某一轮的返回值。

### 13.3 检验下次触发时刻，而不是猜调度抖动

**`Timers.java`**

```java
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

class Timers extends Bench {
    static long time(Object f) throws Exception {
        var field = f.getClass().getDeclaredField("time");
        field.setAccessible(true); return field.getLong(f);
    }
    static boolean next(boolean rate) throws Exception {
        var p = new ScheduledThreadPoolExecutor(1);
        var entered = gate(); var resume = gate();
        Runnable body = () -> { entered.countDown(); await(resume); };
        try {
            var f = rate ? p.scheduleAtFixedRate(body, 0, 1, TimeUnit.HOURS)
                         : p.scheduleWithFixedDelay(body, 0, 1, TimeUnit.HOURS);
            await(entered); long initial = time(f);
            long lower = System.nanoTime(); resume.countDown();
            until(() -> p.getQueue().contains(f));
            long upper = System.nanoTime(); long base = time(f) - TimeUnit.HOURS.toNanos(1);
            check(!f.isDone() && f.cancel(false));
            return rate ? base == initial : base - lower >= 0 && upper - base >= 0;
        } finally { resume.countDown(); finish(p); }
    }
    public static void main(String[] args) throws Exception {
        System.out.println("rate fixed=" + next(true) + " delay fromFinish=" + next(false));
        var p = new ScheduledThreadPoolExecutor(1); var count = new AtomicInteger();
        try {
            var f = p.scheduleAtFixedRate(() -> {
                if (count.incrementAndGet() == 2) throw new IllegalStateException();
            }, 0, 1, TimeUnit.MILLISECONDS);
            try { read(f); throw new AssertionError(); }
            catch (ExecutionException e) {
                System.out.println("periodic runs=" + count + " cause=" + e.getCause().getClass().getSimpleName());
            }
            for (boolean remove : new boolean[]{false, true}) {
                p.setRemoveOnCancelPolicy(remove);
                var g = p.schedule(() -> {}, 1, TimeUnit.HOURS);
                check(g.cancel(false));
                System.out.println("remove=" + remove + " retained=" + p.getQueue().contains(g));
                p.purge(); check(!p.getQueue().contains(g));
            }
            var once = p.schedule(() -> {}, 1, TimeUnit.HOURS);
            var loop = p.scheduleAtFixedRate(() -> {}, 1, 1, TimeUnit.HOURS);
            p.shutdown();
            System.out.println("shutdown delayed=" + p.getQueue().contains(once)
                    + " periodic=" + p.getQueue().contains(loop));
            check(loop.isCancelled() && once.cancel(false));
        } finally { p.setExecuteExistingDelayedTasksAfterShutdownPolicy(false); finish(p); }
    }
}
```

```bash
javac -g Bench.java Timers.java
java --add-opens=java.base/java.util.concurrent=ALL-UNNAMED Timers
```

本机标准输出：

```text
rate fixed=true delay fromFinish=true
periodic runs=2 cause=IllegalStateException
remove=false retained=true
remove=true retained=false
shutdown delayed=true periodic=false
```

两组都把间隔设为一小时，但并不真的等一小时。第一次执行时先读内部 `time`，在释放门闩前后取得一个覆盖重排基准的时间区间。等任务再次出现在队列后，用新 `time` 减去一小时。固定频率组准确得到原触发值，固定延迟组落在放行前和观察到重排后之间。这验证的是重排依据，不是实际唤醒精度。另一项周期任务第 2 次抛异常，`get` 报告原因为 `IllegalStateException`，前一次正常返回没有提前完成这份凭据。

### 13.4 取消凭据、移除元素和关闭后是否执行

取消一小时后的任务，两组 `cancel(false)` 都成功，队列成员关系却不同。默认不要求立即删除；开启 `setRemoveOnCancelPolicy(true)` 后，默认任务会利用 `heapIndex` 尝试移除自己。堆的上移和下移都维护这个索引，删除时还会核对位置与对象是否相符。默认元素可以省掉先遍历全堆的查找，调整堆仍需沿树高移动；换了装饰对象则不能一概假定这种快速定位存在。对照组使用 `purge` 清掉已取消项。

普通关闭的默认策略保留未到期的一次性任务，不继续周期任务。`onShutdown` 遍历快照并移除、取消不应再运行的元素。若设置不保留已有延时任务，还要看一次任务是否已经到期；`canRunInCurrentRunState` 并没有把普通关闭和 `STOP` 合并处理。实验最后主动取消保留的一次任务，避免它让关闭等待一小时。这里能看到定时执行器自己的取消逻辑，不能反推第 11 节普通池的 `drainQueue` 也会自动取消。

## 14. `ForkJoinPool`：等待子任务的线程能做什么

### 14.1 从一个共享队列换成多条双端队列

第 10 节的单线程池里，父任务占住了唯一的工作线程。分治计算经常要在父任务里派生子任务、等待结果。[ForkJoinTask.fork，642–653 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ForkJoinTask.java) 先区分当前调用者。如果已经是 `ForkJoinWorkerThread`，就把任务压进该工作线程所属池的本地 `WorkQueue`；普通外部线程直接调用 `fork()`，则走公共池的外部提交队列。想把根任务交给某个专用池，`pool.submit(root)` 与在外面直接 `root.fork()` 不是同一个入口。

[ForkJoinPool.WorkQueue，1203–1210、1281–1371 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ForkJoinPool.java) 用 `base` 和 `top` 表示两端，逻辑下标按数组长度掩码折回物理槽位。推入从 `top` 侧进行。默认本地取任务偏向 `top - 1`，即刚压入的工作；异步模式对没有被显式汇合的本地任务偏向 `base`。这样默认模式下本地可以先深入最近的子问题，而其他工作线程从另一侧拿较早的待办。两端分离降低了有多项工作时争同一槽位的机会，不代表完全没有竞争。

最直接的竞争发生在只剩一项时。本地线程原子交换槽位取出任务，其他工作线程也可能正在尝试把同一个非空引用 CAS 成 `null`。只有取得引用的一方有资格执行它；另一方要根据槽位和新下标重试或换方向。只比较两个整数而不观察槽中引用的归属，无法解释这个边界。

### 14.2 从扫描、取走到执行

[ForkJoinWorkerThread.run，180–194 行附近](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ForkJoinWorkerThread.java) 注册工作线程后进入池自己的 `runWorker`。这个方法与 `ThreadPoolExecutor.runWorker` 同名，但不是继承关系。主线 `ForkJoinPool.java` 第 1975–2028 行以变化的起点和奇数步长扫描队列，观察候选队列 `base` 对应的槽位，校验基址并竞争移除引用。成功后推进来源队列的 `base`，记录来源，必要时通知其他工作线程，再进入 `topLevelExec`。

`topLevelExec` 调用 `task.doExec()`，再按本地模式继续取任务。[ForkJoinTask.doExec，507–518 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ForkJoinTask.java) 以状态是否已经完成为前提调用 `exec`，异常走异常记录路径，返回真才标记普通完成。[RecursiveTask.exec，109–112 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/RecursiveTask.java) 将 `compute()` 的结果存到字段里；[RecursiveAction.exec，193–196 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/RecursiveAction.java) 调用无结果的 `compute()`。同一套调度骨架因此可以处理两种分治工作。

### 14.3 `join` 不等于把普通 `Future.get()` 换个名字

`ForkJoinTask.join()` 若任务已经完成，直接检查异常标记并返回原始结果。否则进入 `awaitDone(false, 0)`。第 485–501 行区分当前工作线程、外部线程以及 `CountedCompleter` 等路径。对可帮助的普通任务，[helpJoin，2246 行起](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ForkJoinPool.java) 可以先尝试从队列移出目标并自行执行，再沿工作来源寻找能推进依赖的工作；确实需要等待时还涉及 `tryCompensate` 对活跃度与可用工作线程的调整。这些都是有条件的尝试，不保证每次 `join` 都会新建线程。

`join` 不以抛出 `InterruptedException` 的方式提前结束，异常结果的报告方式也与 `get` 包一层 `ExecutionException` 不同。能帮助推进子任务并不能消除循环依赖；如果两个计算各自要求对方先完成，单靠换调度器仍无法满足依赖关系。

**`Forks.java`**

```java
import java.util.concurrent.*;

class Forks extends Bench {
    static void order(boolean async) throws Exception {
        var p = new ForkJoinPool(1, ForkJoinPool.defaultForkJoinWorkerThreadFactory, null, async);
        var done = new CountDownLatch(3); var log = new StringBuffer();
        try {
            p.execute(() -> {
                for (String name : new String[]{"A", "B", "C"}) {
                    Runnable r = () -> { log.append(name); done.countDown(); };
                    ForkJoinTask.adapt(r).fork();
                }
            });
            await(done); System.out.println("async=" + async + " order=" + log);
        } finally { finish(p); }
    }
    public static void main(String[] args) throws Exception {
        order(false); order(true);
        var p = new ForkJoinPool(2);
        try {
            var f = p.submit(() -> {
                var parent = Thread.currentThread(); var started = gate();
                Callable<Integer> job = () -> {
                    check(Thread.currentThread() != parent); started.countDown(); return 41;
                };
                var child = ForkJoinTask.adapt(job).fork();
                await(started); return child.join() + 1;
            });
            System.out.println("otherWorker=true result=" + read(f));
        } finally { finish(p); }
    }
}
```

```bash
javac -g Bench.java Forks.java
java Forks
```

本机标准输出：

```text
async=false order=CBA
async=true order=ABC
otherWorker=true result=42
```

前两组刻意使用并行度 1，在同一个根任务内按 A、B、C 顺序 `fork`，不对这三项调用 `join`。默认模式观察到 CBA，异步模式观察到 ABC。这个约束消除了另一个工作线程先拿走某一项的影响，并不保证任意并行度下的全局次序。

最后一组并行度为 2，父任务先等子任务从不同线程发出信号，之后才 `join`。由此证实另一名工作线程执行了子任务；返回 42 本身不足以证明这一点。这个交错也刻意排除了父线程在 `join` 内自行执行子任务的解释。没有逐指令观测扫描顺序或补偿次数，前述 `helpJoin` 的其余路径是源码推导。

## 15. 虚拟线程：任务不复用，载体可以复用

### 15.1 每任务一线程的执行器到底维护什么

[Executors.newVirtualThreadPerTaskExecutor，248–266 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/Executors.java) 取 `Thread.ofVirtual().factory()` 并交给 `newThreadPerTaskExecutor`。[ThreadPerTaskExecutor.java，95–142、195–329 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPerTaskExecutor.java) 没有把提交的工作放进一个让固定 Worker 反复消费的业务队列。`execute` 以 `TaskRunner` 作为新线程目标；`submit(Callable)` 则构造一个继承 `FutureTask` 的 `ThreadBoundFuture`，在构造时就绑定一个尚未启动的线程。

执行器将线程加入集合，再查是否仍在运行，调用 `JLA.start(thread, this)`，启动失败时撤掉登记。两种运行包装都在 `finally` 中调用 `taskComplete` 移除对应线程。关闭后集合为空，执行器才尝试从 `SHUTDOWN` 转到 `TERMINATED` 并通知等待者。注意 `ThreadBoundFuture` 把移除放在 `super.run()` 外层的 `finally`，而不是把取消凭据当作线程已经退出的通知。

`shutdownNow()` 在这里尝试中断集合中的线程并返回空列表；这不等于所有用户函数此时都已经开始。执行器没有普通线程池那种业务等待队列，但调度器仍然可能有尚未运行的虚拟线程续体。第 11 节的「排队对象由谁收回」必须先说明是哪一层的队列。

### 15.2 从启动提交到挂载

[ThreadBuilders.newVirtualThread，398–410 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/ThreadBuilders.java) 在支持续体的平台上走 `VirtualThread` 路径，不支持时另有绑定平台线程的实现。下文限定为本机走到的前者。[VirtualThread.java，216–254、689–726 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/VirtualThread.java) 在构造时准备 `VThreadContinuation` 与 `this::runContinuation`。`start(container)` 用 CAS 从 `NEW` 到 `STARTED`，关联容器，提交运行续体的工作；直接调用的公开 `run()` 却是空方法。第 3 节的 `virtualDirect=0` 和 `virtualStart=1` 因而不矛盾。

调度器的执行单元进入 `runContinuation`（267–307 行）。当前载体必须是平台线程；初始状态须为刚启动、已获停车许可、阻塞条件解除或主动让出后的可运行状态之一。只有成功切换至 `RUNNING` 的一方才会挂载。`mount` 记录载体、协调中断标志，并用 `carrier.setCurrentThread(this)` 使业务代码所见的 `Thread.currentThread()` 成为虚拟线程。挂载之后执行 `cont.run()`，在 `finally` 里卸载并恢复载体身份。续体完成就走 `afterDone`，否则进入 `afterYield` 判断下一步。前者在载体已卸载的情况下设置 `TERMINATED`、通知终止门闩，再处理容器和线程本地引用的清理。这是虚拟线程自己的结束路径，与上一节执行器集合的 `taskComplete` 是不同的通知。

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":20,"padding":9,"wrappingWidth":155}}}%%
flowchart TD
  A["STARTED：提交续体"] --> B["RUNNING：载体挂载"]
  B --> C["业务代码运行"]
  C -->|等待且无许可| D["PARKING：尝试让出"]
  D -->|让出成功| E["卸载，进入 PARKED"]
  E -->|获得许可| F["UNPARKED：待调度"]
  F --> B
  D -->|无法让出| G["PINNED：占用载体"]
  G -->|恢复| C
  C -->|执行完毕| H["卸载并完成终止通知"]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A,B,C,F path
  class D,E,G wait
  class H done
```

图画的是非限时停车主路径，省略了已持有许可、已经中断、定时器和监视器竞争等分支。重新挂载时恢复的是原来的逻辑执行进度，不会重新从用户函数第一行开始，也不要求分配到原来的载体。

### 15.3 许可在卸载过程中到达，会不会丢失

看 `park`（734 行起）和 [Continuation.yield，349 行起](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/jdk/internal/vm/Continuation.java)。如果已经有许可就消耗它；已有中断也可以直接返回。否则先写 `PARKING`，再尝试让出续体。让出成功时，载体在 `afterYield` 中将状态落到 `PARKED`。若让出失败，虚拟线程仍挂载，可走 `parkOnCarrierThread`，这时等待会占住载体。

假设 `unpark` 恰好发生在 `PARKING` 与 `PARKED` 之间。`unpark`（851 行起）先设置许可，若已经是 `PARKED` 就尝试改为 `UNPARKED` 并提交；若状态还没到，`afterYield` 在设置停车状态之后会再查一次许可，并竞争同一次状态转换。这两个检查覆盖了先通知与后通知。若看到的是 `PINNED`，则要核实载体身份和状态，唤醒实际被停住的载体。限时 `parkNanos` 使用对应的 `TIMED_PARKING` 和 `TIMED_PARKED`，还需安排超时通知，恢复时取消先前的超时任务。

### 15.4 只给一个载体，另一条虚拟线程还能不能运行

主线 `createDefaultScheduler`（1432–1459 行）使用独立的 `ForkJoinPool`，载体工厂创建 `CarrierThread`，开启异步 FIFO 模式。未显式指定时，并行度取可用处理器数，最大池大小取 `max(parallelism, 256)`，并非不论配置都固定为 256。实验在新 JVM 里同时把并行度与最大数设为 1。只设第一个值，仍可能留下扩充载体这一解释。

**`Loom.java`**

```java
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class Loom extends Bench {
    static Thread carrier() throws Exception {
        var m = Thread.class.getDeclaredMethod("currentCarrierThread");
        m.setAccessible(true); return (Thread) m.invoke(null);
    }
    static void monitor(ExecutorService p) throws Exception {
        var owner = new AtomicReference<Thread>(); var held = gate(); var release = gate();
        var local = new ThreadLocal<String>(); var lock = new Object();
        var a = p.submit(() -> {
            synchronized (lock) {
                local.set("A"); owner.set(carrier()); held.countDown(); await(release);
                check(Thread.holdsLock(lock)); return local.get();
            }
        });
        try {
            await(held);
            var b = p.submit(() -> "otherVirtual=" + Thread.currentThread().isVirtual()
                    + " sameCarrier=" + (owner.get() == carrier()) + " local=" + local.get());
            System.out.println("monitor=held " + read(b));
        } finally { release.countDown(); }
        check("A".equals(read(a)));
    }
    public static void main(String[] args) throws Exception {
        var p = Executors.newVirtualThreadPerTaskExecutor();
        var release = gate(); var started = new CountDownLatch(8); var two = new CountDownLatch(2);
        var seen = ConcurrentHashMap.<Thread>newKeySet(); var limit = new Semaphore(2);
        var peak = new AtomicInteger(); var inside = new AtomicInteger();
        var jobs = new ArrayList<Future<Integer>>();
        try {
            monitor(p);
            for (int i = 0; i < 8; i++) jobs.add(p.submit(() -> {
                seen.add(Thread.currentThread()); started.countDown(); limit.acquire();
                try {
                    peak.accumulateAndGet(inside.incrementAndGet(), Math::max);
                    two.countDown(); await(release); return 1;
                } finally { inside.decrementAndGet(); limit.release(); }
            }));
            await(started); await(two); check(inside.get() == 2); release.countDown();
            int sum = 0;
            for (var f : jobs) sum += read(f);
            System.out.println("threads=" + seen.size() + " permits=2 peak=" + peak + " completed=" + sum);
        } finally { release.countDown(); finish(p); }
    }
}
```

```bash
javac -g Bench.java Loom.java
java --add-opens=java.base/java.lang=ALL-UNNAMED -Djdk.virtualThreadScheduler.parallelism=1 -Djdk.virtualThreadScheduler.maxPoolSize=1 Loom
```

本机标准输出：

```text
monitor=held otherVirtual=true sameCarrier=true local=null
threads=8 permits=2 peak=2 completed=8
```

第一项工作在 `synchronized (lock)` 内写入线程本地变量、记下载体、发出信号，然后等待主线程放行。主线程必须先得到第二项工作的结果，才会放开第一项。第二项没有争用同一把锁；它确认自己是虚拟线程、当前载体引用就是第一项记录的对象，却读不到第一项的普通本地变量。第一项恢复后检查仍持有锁且值仍为 A。等待的是门闩，不是 `lock.wait()`；让出载体没有把临界区的互斥权交给第二项。

这里实际发生的是限时 `await`，因此和上一幅非限时图的对应点是 `TIMED_PARKING` 分支。没有用线程名称替代引用比较，也没有靠「在若干毫秒内跑完」来判断是不是换了载体。它只验证这个受控窗口里载体可被复用，没观察到每一个内部状态的精确切换时刻。

第二组先等 8 个独立虚拟线程进入各自任务，再检查有 2 个拿到许可。其余任务可以等许可，已进入的两个也都在等门闩。放行后 8 项全部完成，观察到的受限区峰值为 2。这里的 2 是持有资源许可的逻辑并发，不是两个 CPU 核同时执行指令。[JEP 444](https://openjdk.org/jeps/444) 区分了大量并发请求与有限的下游资源；给资源单独设限，并没有限制创建多少份任务或等待者内存总量。

### 15.5 把 JDK 21、24、25 的证据分开

在 21 GA 的 [Thread.java，1521、2054 行起](https://github.com/openjdk/jdk/blob/890adb6410dab4606a4f26a942aed02fb2f55387/src/java.base/share/classes/java/lang/Thread.java) 里已经能看到平台启动和虚拟线程等待的分派。[VirtualThread.java，213–230、295–329、436–454、581–605 行](https://github.com/openjdk/jdk/blob/890adb6410dab4606a4f26a942aed02fb2f55387/src/java.base/share/classes/java/lang/VirtualThread.java) 的 `runContinuation` 调用 `cont.run`，首次挂载放在 `run(Runnable)`，让出时 `yieldContinuation` 负责卸载及恢复挂载。25 主线则把 `mount → cont.run → unmount` 集中到 `runContinuation` 周围。这是两版 Java 源文件可直接对照的差异，不能仅凭方法位置变化解释 VM 监视器所有权。

JDK 21 的历史背景由 JEP 444 说明。[JEP 491，JDK 24 交付](https://openjdk.org/jeps/491) 让虚拟线程能够独立于载体持有和释放监视器，改变了「持有 `synchronized` 时阻塞就必须占住载体」的前提。该文还列出了原生代码回调 Java 后阻塞、类加载和类初始化等仍需区分的场景。上面的同载体实验只在 25 上运行，没有在 21 上声称观察到超时，也没有在 24 上运行、采集 JFR 事件或覆盖全部不能卸载的情况。监视器可以跨卸载保留，仍不意味着别的线程可以同时取得同一个监视器。

## 16. 把 42 从工作线程追到终止钩子

### 16.1 一次能够停住的普通提交

最后回到最短的成功路径。下面只有一个工作线程、一次 `submit` 和一个结果。`afterExecute` 内另加一道门闩，主线程拿到结果后先发起普通关闭，再放开它。这样工作线程不会先回到队列，且主线程不必先等池终止才能发出信号。调试时不要把 `close()` 移到 `countDown()` 前面，否则退出本身就会形成等待环。

**`Walk.java`**

```java
import java.util.concurrent.*;

class Walk extends ThreadPoolExecutor {
    Walk() {
        super(1, 1, 0, TimeUnit.SECONDS, new LinkedBlockingQueue<>(),
                r -> new Thread(r, "lab"));
    }
    protected void beforeExecute(Thread t, Runnable r) { super.beforeExecute(t, r); }
    final CountDownLatch exit = new CountDownLatch(1);
    protected void afterExecute(Runnable r, Throwable e) {
        super.afterExecute(r, e);
        try { exit.await(); }
        catch (InterruptedException ex) { Thread.currentThread().interrupt(); }
    }
    protected void terminated() { super.terminated(); }
    static int answer() { return 42; }
    public static void main(String[] args) throws Exception {
        var p = new Walk();
        int result;
        try { result = p.submit(Walk::answer).get(); }
        finally { p.shutdown(); p.exit.countDown(); p.close(); }
        System.out.println("result=" + result);
    }
}
```

```bash
javac -g Bench.java Walk.java
java Walk
```

本机标准输出：

```text
result=42
```

在上述编译文件所在目录执行 `jdb -J-Duser.language=en -classpath . Walk`。按 [jdb 手册](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/jdk.jdi/share/man/jdb.md) 使用方法断点；每次等提示符重新出现再输入下一行。初次 `run` 前的断点可以延迟到类加载时生效。到达 `beforeExecute` 之后才设置 `FutureTask.set`，缩小命中其他任务的范围。`up` 切到调用帧读取 `runWorker` 的局部变量，`down` 回到钩子本身。

```text
stop in Walk.beforeExecute
stop in Walk.answer
stop in Walk.afterExecute
stop in Walk.terminated
run
where
print this.ctl.value
print r.state
up
print w.firstTask
print w.completedTasks
print w.state
down
stop in java.util.concurrent.FutureTask.set
cont
where
cont
print this.state
print v
print this.outcome
cont
where
print r.state
print r.outcome
print e
up
print w.completedTasks
cont
where
print this.ctl.value
print this.completedTaskCount
cont
```

### 16.2 五个断点，四种完成条件

**第一站 `Walk.beforeExecute`。** 本机 `where` 显示调用方向是 `Thread.run → Thread.runWith → Worker.run → ThreadPoolExecutor.runWorker → Walk.beforeExecute`。钩子里 `this.ctl.value = -536870911`，即 `RUNNING + 1`；`r.state = 0`。上移一帧看到 `w.firstTask = null`、`w.completedTasks = 0`、`w.state = 1`。首任务已经从字段搬到局部变量，Worker 已上锁，任务凭据尚未发布结果。

**第二站 `Walk.answer`。** 栈里有 `FutureTask.run` 第 328 行和 `ThreadPoolExecutor.runWorker` 第 1090 行。此时用户函数由 `Callable.call` 路径进入，调用者不是提交该任务的主线程。这里可能显示编译器生成的适配方法名，判断时看前后两层稳定的框架帧。

**第三站 `FutureTask.set`。** 进入第 293 行时 `this.state = 0`、`v = "42"`、`this.outcome = null`。调试器用引号显示装箱对象的值，此处结果类型是 `Integer`。计算已经返回，结果发布权还没拿到。第 9 节的取消竞争正是以这个状态为界；本次调试没有发起取消。

**第四站 `Walk.afterExecute`。** `r.state = 2`、`r.outcome = "42"`、`e = null`，但调用帧的 `w.completedTasks` 仍为 0。结果已经发布，`runWorker` 每轮 `finally` 的计数还没发生。不能用一次完成计数采样来断言某份凭据必定尚未就绪。

**第五站 `Walk.terminated`。** `where` 向上是 `tryTerminate → processWorkerExit → runWorker`，说明这次由退出的 Worker 执行终止钩子。此时 `this.completedTaskCount = 1`，`this.ctl.value = 1073741824`。对照第 5 节，低 29 位为 0，高位表示 `TIDYING`，不是 `TERMINATED`。继续运行才得到最后的 `result=42`；主线程在 `close` 返回后才打印它。

### 16.3 从现象反查源码的顺序

遇到「调用方还在等」，先确认等的是任务结果、工作线程的退出，还是池终止。若是 `FutureTask`，沿 `state → runner → 队列或 Worker 局部任务` 追踪执行权，别只看队列长度。若是池，先看运行状态和人数，再看 `getTask` 的等待条件、工作锁和终止钩子。若一条线程仍然存活，就要确定它还在运行用户函数、卡在退出清理，还是已经离开了执行器的控制范围。

把这条路径放回 [[Java 虚拟机工作原理：内存区域、对象生命周期与类加载]]，就能区分一个仍可达的 Java 对象、一条仍存活的平台线程和一次可以在不同载体恢复的计算。再结合 [[JVM 调优与故障定位：收集器选择、GC 日志与线上排查]] 看现场，多次栈样本能帮助定位等待关系，但谁已接收任务、谁还欠一次结果通知，要靠对象身份和事件顺序来确认。

开头的 B 正是这样一项工作：队列不再持有它，Worker 没有得到它，负责终止池的条件也没有检查它。程序若仍把这份凭据交给等待者，就还欠一次明确的处置。反过来，看到凭据取消，也不能替仍在执行的代码宣布退出。两种看似相反的故障，源头都是把一方的完成信号用来回答了另一方的问题。
