---
uid: 2026-12-31-0007
title: Java 并发集合源码解析：ConcurrentHashMap、CopyOnWrite 与阻塞队列
type: concept
domain: 源码阅读
stack: java
topic: 并发编程/并发集合
status: seed
created: 2026-12-31
updated: 2026-12-31
source:
  - "用户指派续写 Java 并发集合源码解析，按技术专题合篇。依据下列固定版本的 OpenJDK 源码、随源码发布的 API 说明和工具手册；另在本机 Temurin 25 与 8u 做文内标明的实验。"
  - https://github.com/openjdk/jdk25u/commit/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a
  - https://github.com/openjdk/jdk8u/commit/4efe36434f44bafb854e602ccbbe1b5696fce1a2
  - https://github.com/adoptium/jdk25u/commit/520406d871955300957ef01e406ac2acd0f9b75c
  - https://github.com/adoptium/jdk8u/commit/1358e1b273e29392787e6feb32732304befaf1da
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/man/java.md
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/jdk.jdi/share/man/jdb.md
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/package-info.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/jdk/internal/misc/Unsafe.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentMap.java
  - https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/concurrent/ConcurrentHashMap.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/atomic/Striped64.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/atomic/LongAdder.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/CopyOnWriteArrayList.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/CopyOnWriteArraySet.java
  - https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/concurrent/CopyOnWriteArrayList.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/BlockingQueue.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ArrayBlockingQueue.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/locks/AbstractQueuedSynchronizer.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/locks/Condition.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/LinkedBlockingQueue.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/atomic/AtomicInteger.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/SynchronousQueue.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/LinkedTransferQueue.java
  - https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/concurrent/SynchronousQueue.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/TransferQueue.java
  - https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/concurrent/LinkedTransferQueue.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/PriorityBlockingQueue.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/DelayQueue.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/Delayed.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/Thread.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/Future.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/FutureTask.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/CyclicBarrier.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/CountDownLatch.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/TimeUnit.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/reflect/Field.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/locks/LockSupport.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/invoke/VarHandle.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/invoke/MethodHandles.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/RejectedExecutionException.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadLocalRandom.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/locks/Lock.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/locks/ReentrantLock.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Arrays.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/List.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/PriorityQueue.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/AbstractQueue.java
  - https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Map.java
related:
  - "[[Java 集合框架源码解析：数据结构、核心算法与设计实现]]"
  - "[[Java 并发核心机制]]"
  - "[[Java 集合框架]]"
  - "[[常见数据结构与并发构件的手写实现]]"
tags:
  - domain/源码阅读
  - stack/java
  - type/concept
  - status/seed
---

# Java 并发集合源码解析：ConcurrentHashMap、CopyOnWrite 与阻塞队列

## 1. 一个写操作，什么时候算完成

有十个键都落在同一个桶里。写线程插入最后一个键，方法还没返回；读线程已经取到了这个键的值，主线程确认读完，紧接着查询 `size()`，却只得到 9。若把这两次读取当成一个时刻的照片，第十个键好像凭空多了出来。

要解释这个现象，只需要追踪三个时刻：新节点什么时候能被找到，红黑树什么时候完成调整，计数什么时候增加。第 5 节会把线程停在这三件事之间。沿同样的思路再看两个常见场景：监听器从注册表中移除后，一次正在进行的通知还能不能调用它？线程池接收了工作，提交方究竟知道任务已经入队、已经被取走，还是已经做完？

### 1.1 带着三种读法进入源码

假定已经了解 [[Java 集合框架源码解析：数据结构、核心算法与设计实现]] 中的桶寻址、红黑树与堆，以及 [[Java 并发核心机制]] 中的监视器、CAS、可见性与条件等待。下面的「发布」指把先前准备好的状态交给其他线程观察；「原子」针对指定操作，表示其效果不能被拆成外界可分别干预的几个步骤。二者都不表示调用者的整段业务逻辑受到保护。

第一种读法是看**契约**。[并发包说明，215–300 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/package-info.java) 和各类的类注释规定线程间能依赖什么。例如，将对象放进并发集合之前的操作，先行发生于另一线程从该集合访问或移除这个对象后的操作。先写好事件内容、再入队，可以借助这条关系发布内容；入队后生产者继续随意修改同一个对象，并不在这条保证之内。

第二种读法是看**这个版本的实现**。`ConcurrentHashMap`（下文简称 CHM）让读取沿着已发布的节点走，`CopyOnWriteArrayList`（下文简称 COW 列表）让一次遍历持有一个数组版本，阻塞队列则要协调两端什么时候可以推进。后文未另标版本的文件、行号和分支推导都以主线为准。链接指向固定文件，行号和符号名一起给出。

第三种读法是看**观测证据**。标为本机输出的是实际执行结果。门闩固定前后关系，线程栈、字段与最终值互相校验。栈采样不是同步协议，打印结果也不能证明其他交错不可能发生。文中的公式、状态图和调用链是推导，不是逐指令的运行日志。

### 1.2 上游版本与本机运行时

- 主线：[openjdk/jdk25u](https://github.com/openjdk/jdk25u/commit/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a)，标签 `jdk-25.0.4.1+1`，完整提交 `7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a`。类库基址为 `src/java.base/share/classes/`，核心实现位于 `java/util/concurrent/`。
- 对照：[openjdk/jdk8u](https://github.com/openjdk/jdk8u/commit/4efe36434f44bafb854e602ccbbe1b5696fce1a2)，标签 `jdk8u504-b01`，完整提交 `4efe36434f44bafb854e602ccbbe1b5696fce1a2`。对照文件在 `jdk/src/share/classes/java/util/concurrent/`。仅 `Hits` 和 `Handoff` 在两个运行时上执行，COW 写锁的变化只对照源码。

本机为 Linux x86_64，Temurin `25.0.4.1+1-LTS` 与 `1.8.0_504-b01`。发行版 `release` 的来源分别指向 Adoptium 的 [25u 构建来源](https://github.com/adoptium/jdk25u/commit/520406d871955300957ef01e406ac2acd0f9b75c) 和 [8u 构建来源](https://github.com/adoptium/jdk8u/commit/1358e1b273e29392787e6feb32732304befaf1da)。它们不是上述两个上游标签的提交号。主线抽取的 44 份 Java 文件与本机 `lib/src.zip`、对照的 CHM、COW 列表、`SynchronousQueue`、`LinkedTransferQueue` 四份文件与旧版 `src.zip` 均逐字节一致。这个核对范围不包括整个虚拟机。

### 1.3 怎样重放一个交错

把本文各个同名 Java 文件放在同一空目录，无包声明、无外部依赖。使用 JDK 25 的 `javac`、`java` 和 `jdb`，将环境变量 `J8` 指向自己的 8u JDK 根目录。按章节从 `Hits` 开始运行；单跑其他实验时先用 `javac --release 8 -g Lab.java` 编译公共类。`--release 8` 的过时警告在标准错误，不属于下文的标准输出。两个跨版实验都用同一份字节码，先 25、后 8u。

[java 启动器手册](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/man/java.md) 中的 `--add-opens` 只在需要查看私有字段的隔离进程上使用。`Move` 还固定 JVM 看到的处理器数，便于算出迁移分片。反射只读，不用修改内部字段来制造结果。

**`Lab.java`**

```java
import java.lang.reflect.Field;
import java.util.concurrent.*;
import java.util.concurrent.locks.LockSupport;
import java.util.function.BooleanSupplier;

class Lab {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }
    static void gate(CountDownLatch l) {
        try { check(l.await(15, TimeUnit.SECONDS)); }
        catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AssertionError(e);
        }
    }
    static void until(BooleanSupplier ok) {
        long start = System.nanoTime();
        while (!ok.getAsBoolean()) {
            if (System.nanoTime() - start > TimeUnit.SECONDS.toNanos(5))
                throw new AssertionError("observation timed out");
            LockSupport.parkNanos(100_000);
        }
    }
    static Object field(Object o, String name) {
        try {
            Field f = o.getClass().getDeclaredField(name);
            f.setAccessible(true);
            return f.get(o);
        } catch (ReflectiveOperationException e) { throw new AssertionError(e); }
    }
    static class Job<V> extends FutureTask<V> {
        final Thread thread;
        Job(Callable<V> action) {
            super(action);
            thread = new Thread(this);
            thread.setDaemon(true);
            thread.start();
        }
        V result() throws Exception { return get(5, TimeUnit.SECONDS); }
        boolean at(Thread.State state, String method) {
            if (thread.getState() != state) return false;
            for (StackTraceElement f : thread.getStackTrace())
                if (f.getMethodName().equals(method)) return true;
            return false;
        }
    }
}
```

`gate` 等待明确的事件，`until` 在有限时间内找观测窗口，`Job.result` 通过 `FutureTask.get` 把工作线程的失败带回主线程。`BLOCKED` 用于识别争抢对象监视器；在显式锁、条件或 `park` 上等待可能看到 `WAITING` 或 `TIMED_WAITING`，因此还核对调用栈。两个采样并不原子。等待超时应判为本次未取得证据，不能把超时当成「一定阻塞」。实验故意把回调或键比较停住，正常的键比较不需要这样的门闩。

## 2. ConcurrentHashMap：一次查找穿过哪些发布点

### 2.1 表引用、槽位和节点是三层状态

从 [ConcurrentHashMap.java，637–680、707–781、788–826 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java) 开始。`table` 是易变的数组引用；即使数组引用没有变，某个槽也可能从空变成普通节点，或从链表头变成转发节点。声明 `volatile Node[] table` 不会让每个数组元素自动获得 `volatile` 语义。

所以源码把槽位访问集中在三个小方法中。`tabAt` 用 `getReferenceAcquire` 读取，`casTabAt` 按期望引用做原子比较并替换，`setTabAt` 用 `putReferenceRelease` 发布。它们的地址由数组基址 `ABASE` 和索引左移 `ASHIFT` 得到。继续看 [Unsafe.java，1427、2168、2232 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/jdk/internal/misc/Unsafe.java) 可以核对三个底层入口。业务代码无需计算对象地址，后面的观测程序用数组元素 `VarHandle` 做 acquire 读取。

进到一个普通 `Node`，`hash` 和 `key` 是 `final`，`val` 和 `next` 是 `volatile`。一次替换可能只更新 `val`；一次链尾插入可能只更新前驱的 `next`。这解释了为什么只看 `table` 有没有换地址，甚至只看桶首有没有换地址，都无法判断内容有没有变化。`final` 固定了键的引用，并没有冻结键内部参与散列的字段。

### 2.2 正常哈希与负数标记

`spread` 的计算式是 `(h ^ (h >>> 16)) & 0x7fffffff`。折入高位以后清掉符号位，普通节点的内部散列非负。容量 `n` 是二的幂，槽位为 `(n - 1) & spread(h)`。下文选小的非负整数作键，高 16 位都是零，直接看低位就能复算下标。负数标记来自容器内部，不是把用户传入的负哈希当成特殊节点。

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":18,"padding":9,"wrappingWidth":150}}}%%
flowchart TD
  A["get：定位槽位"] --> B{"桶首是什么？"}
  B -->|空| C["返回 null"]
  B -->|普通| D["查首键和链表"]
  B -->|负散列| E["分派到 find"]
  E --> H["−3 占位"]
  E --> F["−1 转发"]
  E --> G["−2 树桶"]
  D --> J["返回值或 null"]
  H --> K["返回 null"]
  F --> I["去新表查找"]
  G --> L["查树或链表"]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A,B,D,E,F,G,I,L path
  class H wait
  class C,J,K done
```

图中最容易混淆的是占位与转发。前者表示这里还没有能交付的映射；后者表示这个旧地址已经不用了，映射可能仍在别处。颜色在下文保持一致：蓝色是处理路径，黄色是等待或需要额外判断的状态，绿色是已经得到的结果。

### 2.3 `get` 不去帮忙搬桶

沿 [get，946–964 行；两种特殊节点的 find，2247–2291 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java) 走一遍。先将表引用读到局部变量，检查容量和槽位；普通桶首同时比散列和键，命中直接读 `val`，未命中沿 `next` 继续。负散列则交给具体节点的 `find`。`ForwardingNode` 自己保存目标表的引用，在新容量下重新算位置。如果再遇转发节点，就用外层循环继续，不需要递归层层增长。`ReservationNode.find` 直接返回 `null`。树桶的两个入口留到第 5 节。

这条路径没有获取普通桶首监视器，也没有调用 `helpTransfer`。它仍可能执行用户提供的 `hashCode`、`equals` 或比较逻辑，不能由此推出任意一次 `get` 都有固定时延。CHM 不允许空键、空值，所以 `null` 可以表达这次没有读到映射。按该类 87–106 行的契约，某键的更新先行发生于报告该更新值的非空读取；它没把两次不同的读取合成快照。

## 3. 从 `put` 到 `computeIfAbsent`：竞争发生在哪里

### 3.1 第一次插入时才建表

[构造器，852、904–914 行；initTable，2307–2327 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java) 中，单参构造器把参数交给三参版本，默认负载因子为 `0.75f`、这里的并发度参数为 1。先把初始数量抬到至少等于 `concurrencyLevel`，再用 `1.0 + initialCapacity / loadFactor` 的计算结果截成整数，在上限以内向上取二的幂。因此 `new ConcurrentHashMap<>(16)` 在第一次插入时通常得到 32 个槽，参数 32 则得到 64 个槽。无参构造走另一条路径，首次默认分配 16 个槽。构造时的负载因子参与初始估算，不是后面每次翻倍都会读取的独立字段。

未初始化时，`sizeCtl` 的正值可表示准备分配的长度，0 表示走默认值。`initTable` 以 CAS 把它改成 `-1`，获胜者再查一次表是否已存在；其他初始化者看到负值会让出执行机会并重试。建表后写入 `n - (n >>> 2)`，长度 64 对应 48。开始扩容后这个字段还有第三种编码。源码里确实能搜到 `Segment`，但第 1394–1426 行附近为序列化兼容保留的结构不在这条写路径上，不能按 `concurrencyLevel` 画出同样数目的常驻段锁。

### 3.2 先观测，再决定怎样取得修改权

[putVal，1022–1088 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java) 循环处理几个互斥情形。空桶时把新节点从 `null` CAS 进去，成功即可转去记账，失败回到循环，不能用原先的空桶判断去覆盖赢家。碰到 `MOVED` 时调用 `helpTransfer`，再到目标表重试。`putIfAbsent` 传入 `onlyIfAbsent=true`，在主线版本中若普通桶首本身命中并读到非空值，可以直接返回旧值。普通 `put` 不能借这个出口跳过替换。

其余非空桶的关键步骤是 `synchronized (f)` 后再验证 `tabAt(tab, i) == f`。设线程甲先读到头节点 F，乙恰好移除了 F，原来的第二个节点 G 已晋升为桶首。甲即使成功锁住 F，也没有锁住正在被其他写者使用的 G。身份核验失败时必须重新定位。由此可见，锁保护的是**当前仍代表这个桶的对象**，不是某个下标永远绑定一把锁。

在有效的普通链中，已有键只替换 `val`，新键经 `pred.next` 接到尾部；树桶交给 `putTreeVal`。另一个入口 [replaceNode，1124–1190 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java) 同时服务替换和删除：`cv` 表示要求匹配的旧值，`value` 表示新值，内部用空的新值表示删除。删除中间节点改前驱，删除头节点要改槽位。`remove(k, expected)` 的旧值检查与删除处在同一段保护中；先 `get` 核对、再无条件 `remove` 则可能删掉后来换上的值。旧值比较允许相等而非同一对象，若还要区分两次内容相同的登记，值中需要有可区分的版本信息。

### 3.3 空桶计算为何要先放一个不能读取的节点

[ConcurrentMap.java，325–333 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentMap.java) 的默认 `computeIfAbsent` 先 `get`，算候选值，最后用 `putIfAbsent` 竞争安装。两个线程可以各算出一个候选，只有一个装入。CHM 覆盖了这个方法，不能拿接口的默认代码来推断它会调用几次函数。

[CHM 的约定与实现，1687–1793 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java) 把空桶路径分为三步。先创建 `ReservationNode` 并进入它的监视器，再 CAS 把它放进空槽，只有赢得槽位的调用才在这里执行函数。函数返回非空就构造普通节点；返回空或抛异常时局部变量 `node` 仍为空。`finally` 负责用 `node` 覆盖占位，之后正常路径才可能增加计数。其他读者不必进入这个监视器，其他需要同桶写入的线程却可能等待它。

已有普通链时并不另插一个占位节点。桶首快路径未命中，就在有效桶首的监视器内查找，确认缺失后才计算。`compute` 则对存在的键也执行重映射，返回空可以删除已有映射。函数不能在计算期间修改这张表。源码能识别并抛出 `IllegalStateException` 的递归更新只是部分情形，不是任意回调依赖环的检测器。

### 3.4 对照实验：同桶、不同键，同键、不同入口

把 1 和 33 按此顺序放入长度 32 的表。`1 & 31` 与 `33 & 31` 都是 1。先让 `compute(33, ...)` 持有桶首监视器，停在返回新值 330 之前。然后分别查 33、在另一个桶计算 2、对 1 和 33 调用 `computeIfAbsent`。后两者都已经存在，区别只在于命中位置。

**`Hits.java`**

```java
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

class Hits extends Lab {
    static String phase(Job<Integer> job) {
        until(() -> job.isDone() || job.at(Thread.State.BLOCKED, "computeIfAbsent"));
        return job.isDone() ? "done" : "blocked";
    }
    public static void main(String[] args) throws Exception {
        ConcurrentHashMap<Integer,Integer> m = new ConcurrentHashMap<>(16);
        m.put(1, 1); m.put(33, 33);
        CountDownLatch inside = new CountDownLatch(1), release = new CountDownLatch(1);
        AtomicInteger calls = new AtomicInteger();
        Job<Integer> owner = new Job<>(() -> m.compute(33, (k, v) -> {
            inside.countDown(); gate(release); return 330;
        }));
        gate(inside);
        Job<Integer> head = new Job<>(() -> m.computeIfAbsent(1, k -> calls.incrementAndGet()));
        Job<Integer> tail = new Job<>(() -> m.computeIfAbsent(33, k -> calls.incrementAndGet()));
        try {
            int read = new Job<>(() -> m.get(33)).result();
            int other = new Job<>(() -> m.computeIfAbsent(2, k -> k)).result();
            System.out.println("read=" + read + " other=" + other
                    + " head=" + phase(head) + " tail=" + phase(tail));
        } finally { release.countDown(); }
        check(owner.result() == 330);
        System.out.println("after=" + head.result() + "," + tail.result() + " calls=" + calls.get());
    }
}
```

```bash
javac --release 8 -g Lab.java Hits.java
java Hits
"$J8/bin/java" Hits
```

本机标准输出：

```text
read=33 other=2 head=done tail=blocked
after=1,330 calls=0
read=33 other=2 head=blocked tail=blocked
after=1,330 calls=0
```

主线的 `get(33)` 可以读出原值 33，而另一个桶也能完成写入。第 1736–1739 行在获取桶锁前检查首节点，`head` 完成；`tail` 需要进入第 1742 行附近的同步区，释放门闩后才读到 330。两次命中都没运行传入的函数。[8u 的 ConcurrentHashMap.java，1643–1677 行](https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/concurrent/ConcurrentHashMap.java) 在排除空桶和迁移后进入 `synchronized (f)`，没有主线这里的首节点出口，所以两者都等。8u 的 `putVal`（1010 行起）也已使用空桶 CAS 与桶首同步，并不是这里从段锁切到了桶锁。

这个对照没有量吞吐。它只隔离了一个原因：同一个慢回调能挡住同桶其他键的一部分操作，即使那一次操作最后根本不需要执行自己的函数。把远程请求放进这种回调，锁占用时间就可能包含网络等待。

## 4. 链表树化：第八项、第九项与一次没有新增的替换

### 4.1 数的是走到了哪里

读 CHM 源码时，把 `TREEIFY_THRESHOLD = 8` 直接念成「插入第八项就树化」会漏掉三个判断：从几开始计数，什么时候检查计数，以及当前数组够不够大。

在主线 `putVal` 的普通链分支，站在第一个旧节点时 `binCount = 1`。每走到下一个旧节点加一；在旧尾巴追加新节点后直接退出循环。因此连续插入不同的碰撞键时，插入第八项只走过七个旧节点，插入第九项才数到 8。`computeIfAbsent` 的普通链也从 1 开始，回调非空且一直没有匹配时同样如此。上一篇 `HashMap` 两个入口的计数方式不能直接搬过来。

还有一条容易漏读的路径：`putVal` 在第 1078–1083 行先按 `binCount` 判断是否调用 `treeifyBin`，随后才在 `oldVal != null` 时返回。命中一条八节点链的最后一项也会数到 8。于是，**只替换值，不增加元素，也可能改变桶的形态**。

### 4.2 短表为什么从 16 变成了 128

[treeifyBin，2681–2704 行；tryPresize，2404–2433 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java) 先看表长。若小于 `MIN_TREEIFY_CAPACITY = 64`，传给 `tryPresize` 的是 `n << 1`。注意它是预估请求量，不是目标表长。以 `n = 16` 为例，请求量 32 再经 `32 + (32 >>> 1) + 1 = 49`，向上取二的幂得到 `c = 64`。循环退出条件比较的是 `c <= sizeCtl`，不是 `c <= table.length`。

在无并发写入、未达上限且分配成功时，表长 16、32、64、128 的通常阈值依次是 12、24、48、96。到 64 个槽时阈值还只有 48，循环继续，直到 128 个槽才满足 `64 <= 96`。这一轮原本的 `treeifyBin` 已经选择了扩容分支，返回前不会重新走一遍树化分支。

**`Bins.java`**

```java
import java.util.concurrent.*;

class Bins extends Lab {
    static String state(ConcurrentHashMap<Integer,Integer> m) {
        Object[] t = (Object[]) field(m, "table");
        return m.size() + "/" + t.length + "/" + t[1].getClass().getSimpleName();
    }
    static void fill(ConcurrentHashMap<Integer,Integer> m, int n) {
        for (int i = 0; i < n; i++) m.put(1 + 128 * i, i);
    }
    public static void main(String[] args) {
        var small = new ConcurrentHashMap<Integer,Integer>(8);
        fill(small, 8);
        String a = state(small);
        small.put(1025, 8);
        String b = state(small);
        small.put(1153, 9);
        System.out.println("grow=" + a + " -> " + b + " -> " + state(small));
        var full = new ConcurrentHashMap<Integer,Integer>(32);
        fill(full, 8);
        String old = state(full);
        check(full.put(897, 70) == 7 && full.get(897) == 70);
        System.out.println("replace=" + old + " -> " + state(full));
    }
}
```

```bash
javac -g Bins.java
java --add-opens=java.base/java.util.concurrent=ALL-UNNAMED Bins
```

本机标准输出：

```text
grow=8/16/Node -> 9/128/Node -> 10/128/TreeBin
replace=8/64/Node -> 8/64/TreeBin
```

键以 128 为间隔，扩大到 128 后仍在同一桶。第一行分别记录映射数、表长、桶首类型。第九项让表经历多次迁移，第十项才在足够长的表上建树。第二组一开始就有 64 个槽；`897 = 1 + 7 × 128` 是第八个旧键。替换后数组不变、数量不变，但桶首变成 `TreeBin`。中间各次翻倍来自循环推导，程序直接采样的是每次调用返回后的状态。

### 4.3 从链表到两套链接

表长足够时，`treeifyBin` 重新获取有效桶首的监视器，按旧链顺序创建 `TreeNode`，维护 `prev`、`next`，然后用这些节点构造 `TreeBin` 并发布到槽位。`TreeBin` 自身是散列为 `-2` 的管理节点，真正的键值在它所管理的树节点里。

构造时，哈希不等先按哈希分支；相等时尝试利用可比较键的次序，仍分不出方向才用 `tieBreakOrder` 帮助插入。新建的树要靠着色和旋转维持平衡。[TreeNode.findTreeNode 与 TreeBin，2749–2861 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java) 显示，查询遇到同散列且没有可用比较次序时，可能需要检查另一棵子树。树高受约束不意味着所有键的查找只走一条根到叶的路径。除此之外，即使键完全可比较，读线程也可能主动改走链表。

## 5. TreeBin：为什么第十个键可见，计数却还是 9

### 5.1 两种互斥保护不同的东西

对一个树桶，外层写者仍然先进入 `synchronized (f)`，此时 `f` 是 `TreeBin`。它把针对当前桶的写者串行化。普通 `get` 不取得这把锁，所以还得处理读者正沿树向下走、写者却要旋转树的情况。

[TreeBin.lockState、contendedLock 与 find，2788–2796、2865–2931 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java) 把树根协调信息编码在一个整数中：`WRITER = 1`、`WAITER = 2`，每位在树上查询的读者加 `READER = 4`。这些是位和增量，并非顺序枚举。4 表示一位树读者；6 表示这一位还没退出，同时有写者在等。6 不表示六位读者，也不表示写者已经独占树。

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":18,"padding":9,"wrappingWidth":150}}}%%
flowchart TD
  A["读者甲：CAS 加 4"] --> B["沿 root 查树"]
  B --> C["暂留在键比较"]
  D["写者：持桶首监视器"] --> E["接入新 first 和子链接"]
  E --> F["申请根锁，登记等待"]
  C --> G["lockState = 6"]
  F --> G
  G --> H["读者乙：沿 first 查找"]
  H --> I["乙取到 10，主线程读到大小为 9"]
  I --> J["放行甲，唤醒写者"]
  J --> K["调整树、解锁、记账"]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A,B,D,E,H,J path
  class C,F,G wait
  class I,K done
```

图中展示的是本次实验安排的顺序：乙读完且主线程采样计数后，才放行甲。没有这道门闩，两条路径可以很快交错，最后很可能只看到 10。

### 5.2 写者何时真正需要树根锁

`putTreeVal`（第 2937–2991 行附近）遇到已存在的键时返回原节点，外层可以只替换值。新增节点时，它先将新节点接到 `first` 前面，再把它挂在父节点的一侧。如果父节点是黑色，只需把新节点标红；父节点为红色时，才进入本例的 `lockRoot → balanceInsertion → unlockRoot` 路径。对树的写并非每次都经历一次树根独占。

`lockRoot` 先尝试把 0 改为 1。若有树读者，`contendedLock` 置等待位、记录等待线程，在条件仍未满足时 `park`。此后到来的 `find` 只要看到 `WAITER` 或 `WRITER`，就尝试沿 `first`、`next` 比较，避免继续增加这次树调整要等待的读者数。状态允许时，读取循环仍有机会转回树路径。已经进入树的读者在 `finally` 中减 4；若旧状态恰为 6，且等待线程已登记，就唤醒它。被唤醒的线程仍要重新竞争状态。

### 5.3 把读者停在比较函数里

构造同散列、按编号可比较的键，按 1 到 9 的次序建树。查询用一个新的等值键，只有这个查询键在 `equals` 中等待，避免把写者或第二个读者一起停住。接着插入 10，要求在 `contendedLock` 的栈上观测到等待，再由另一个线程查 10。若换一组插入顺序，父节点颜色可能不同，实验的等待前提也会消失。

**`Tree.java`**

```java
import java.util.concurrent.*;

class Tree extends Lab {
    static final CountDownLatch inside = new CountDownLatch(1), release = new CountDownLatch(1);
    static final class Key implements Comparable<Key> {
        final int id;
        final boolean pause;
        Key(int id, boolean pause) { this.id = id; this.pause = pause; }
        public int hashCode() { return 1; }
        public int compareTo(Key other) { return Integer.compare(id, other.id); }
        public boolean equals(Object o) {
            if (pause) { inside.countDown(); gate(release); }
            return o instanceof Key k && id == k.id;
        }
    }
    static Object head(Object m) { return ((Object[]) field(m, "table"))[1]; }
    static int fill(ConcurrentHashMap<Key,Integer> m, boolean compute) {
        for (int i = 1; i <= 16; i++) {
            var k = new Key(i, false);
            if (compute) m.computeIfAbsent(k, x -> x.id);
            else m.put(k, i);
            if (head(m).getClass().getSimpleName().equals("TreeBin")) return i;
        }
        throw new AssertionError();
    }
    public static void main(String[] args) throws Exception {
        var m = new ConcurrentHashMap<Key,Integer>(32);
        System.out.println("put=" + fill(m, false) + " compute=" + fill(new ConcurrentHashMap<>(32), true));
        Object bin = head(m);
        var reader = new Job<>(() -> m.get(new Key(1, true)));
        gate(inside);
        int before = (int) field(bin, "lockState");
        var writer = new Job<>(() -> m.put(new Key(10, false), 10));
        try {
            until(() -> writer.at(Thread.State.WAITING, "contendedLock"));
            int state = (int) field(bin, "lockState");
            int observed = new Job<>(() -> m.get(new Key(10, false))).result();
            System.out.println("before=" + before + " waiting=" + state
                    + " get10=" + observed + " size=" + m.size());
        } finally { release.countDown(); }
        check(reader.result() == 1 && writer.result() == null && m.get(new Key(10, false)) == 10);
        System.out.println("after=" + field(bin, "lockState") + " size=" + m.size());
    }
}
```

```bash
javac -g Tree.java
java --add-opens=java.base/java.util.concurrent=ALL-UNNAMED Tree
```

本机标准输出：

```text
put=9 compute=9
before=4 waiting=6 get10=10 size=9
after=0 size=10
```

输出的 `compute` 指 `computeIfAbsent`。两个入口连续添加不同键均在第九项树化。接下来的证据形成闭环：甲已经把状态推进到 4，写者停在 6；乙在写者尚未返回时就拿到 10，计数却是 9。此时新节点已由 `first` 发布，而 `putVal` 末尾的 `addCount` 还没有执行。放行甲并等待两个任务成功结束，状态回到 0，计数为 10。这个实验展示了一次符合契约的交错，不是 `size()` 永久少算，也不能据此认定所有 `put` 的可见时刻都是写 `first`。

### 5.4 删除为何不能只把后继的内容抄过来

[removeTreeNode，2994–3025 行起](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java) 先解开被删节点的遍历链接。链已空时清根；否则检查根、右子树、左子树和左侧更下一层的形状，太小时通知调用者改回普通链。保留树时才继续在根锁下调整。仍有读者可能持有链上的节点引用，二子节点删除要安排树链接交换，不能任意交换节点里的键值来改变这些引用的含义。这里的形状检查与扩容时按两侧节点数决定退化是两处不同的代码。

## 6. 协作扩容：一张旧表怎样逐桶交给新表

### 6.1 先分配工作，再发布结果

`s = 48`、`sizeCtl = 48`、`n = 64`，先假定第 48 个新增走到了扩容检查。[addCount、helpTransfer 与 transfer，2340–2397、2440–2499 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java) 计算 `resizeStamp(n)`，把容量相关的标记移到高 16 位，记为 `rs`。对 64，前导零为 25，标记是 `0x8019`，左移后是 `0x80190000`。发起者尝试把阈值改成 `rs + 2`。高位使它成为有符号负数，低位带有协议偏移量，不能把整个负数直接取反当工作线程数。

发起者分配两倍长的目标表，设置 `nextTable` 和 `transferIndex`。其他写者在旧桶碰到 `MOVED` 时可以进入 `helpTransfer`。要成为协作者，还要核对旧表、目标表、控制字、参与上限和是否还有区间可领；成功把控制字加一才去迁移。即使不再参与，也可能拿到目标表继续原来的操作。与此相对，`get` 沿转发节点查找，不承担这项分工。

`transferIndex` 初始为旧表长度，线程用 CAS 从高向低领取左闭右开的区间。多处理器时步长按 `(n >>> 3) / NCPU` 计算，再取至少 16。本例 `NCPU = 2`，算出来是 4，实际取 16。第一位领取 `[48, 64)`，在区间内从 63 走向 48。此时游标已变成 48，它表示**还没被领取的区间上界**，而不是尚未搬完的桶数。

### 6.2 用一个真实的桶推导 `lastRun`

对长度 64 的旧表，键 `63 → 127 → 191 → 319` 都在桶 63。新表多看一位，`hash & 64` 依次为 `0、64、0、0`。低侧仍在 63，高侧在 `63 + 64 = 127`。

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":18,"padding":9,"wrappingWidth":150}}}%%
flowchart TD
  A["旧槽 63"] --> B["旧 63"] --> C["旧 127"] --> D["191"] --> E["319"]
  F["新槽 63"] --> G["新 63"] --> D
  H["新槽 127"] --> I["新 127"]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A,B,C path
  class D,E wait
  class F,G,H,I done
```

图中黄色是同一批仍被两条路径引用的对象，不是两份键值相等的副本。旧槽表示迁移前保存的入口；迁移完成后，旧槽本身将被转发节点替换。

[transfer 的普通链分支，2499–2529 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java) 扫描相邻节点的分流位，每变一次就将 `lastRun` 更新为当前节点。第一次变到 127，第二次变到 191，最后一段 `191 → 319` 整体留在低侧。这个后缀已经满足要求，可以原样复用。前缀从头遍历，按侧新建节点并头插。旧链不必被破坏，因此已经拿到旧入口的读者仍能继续走。前缀若有多个节点落到同侧，它们的相对次序可能反转。

注意发布顺序：先写两个新槽，最后才把旧槽写成 `ForwardingNode`。空桶没有链可复制，直接尝试把空槽 CAS 成转发节点；若有并发插入抢先成功，迁移线程要回去处理实际出现的内容。树桶分支（2532–2567 行）沿 `first` 拆成低、高两组；每侧不超过 6 个时转成普通链。超过 6 个且另一侧也非空时建新的树桶，另一侧为空时有机会复用原树桶。

### 6.3 为什么游标已经归零，`table` 还没换

先写入 43 个连续整数和上面的四个键，合计 47。让一个 `computeIfAbsent(48, ...)` 放好占位后等待。另一个线程插入 44，触发第 48 次记账。在它从 63 搬到 48 时，48 上的占位监视器仍被计算线程持有。再让第三个线程更新已迁移的键 63。程序只在停住迁移发起者后启动第三个线程，这样才知道余下的桶是谁搬的。

**`Move.java`**

```java
import java.util.concurrent.*;
import java.lang.invoke.*;

class Move extends Lab {
    static final VarHandle SLOT = MethodHandles.arrayElementVarHandle(Object[].class);
    static Object[] table(Object m, String name) { return (Object[]) field(m, name); }
    static String kind(Object[] t, int i) {
        return SLOT.getAcquire(t, i).getClass().getSimpleName();
    }
    public static void main(String[] args) throws Exception {
        check(Runtime.getRuntime().availableProcessors() == 2);
        var m = new ConcurrentHashMap<Integer,Integer>(32);
        for (int i = 1; i <= 43; i++) m.put(i, i);
        int[] keys = {63, 127, 191, 319};
        for (int i : keys) m.put(i, i);
        Object[] old = table(m, "table");
        Object head = old[63];
        Object suffix = field(field(head, "next"), "next");
        System.out.println("cap=" + old.length + " ctl=" + field(m, "sizeCtl"));
        var inside = new CountDownLatch(1);
        var release = new CountDownLatch(1);
        var hold = new Job<>(() -> m.computeIfAbsent(48, k -> {
            inside.countDown(); gate(release); return k;
        }));
        gate(inside);
        var grow = new Job<>(() -> m.put(44, 44));
        try {
            until(() -> grow.at(Thread.State.BLOCKED, "transfer"));
            System.out.println("cursor=" + field(m, "transferIndex")
                    + " moved=" + kind(old, 63) + " hold=" + kind(old, 48)
                    + " get=" + m.get(63) + ", " + m.get(48));
            Object[] next = table(m, "nextTable");
            Object low = SLOT.getAcquire(next, 63);
            Object high = SLOT.getAcquire(next, 127);
            check(low != head && field(low, "next") == suffix && (int) field(suffix, "key") == 191);
            check((int) field(high, "key") == 127 && field(high, "next") == null);
            var help = new Job<>(() -> m.put(63, 6300));
            check(help.result() == 63);
            System.out.println("cursor=" + field(m, "transferIndex")
                    + " old=" + (old == table(m, "table"))
                    + " next=" + table(m, "nextTable").length + " read=" + m.get(63));
            check(kind(old, 1).equals("ForwardingNode"));
            check((int) field(head, "val") == 63 && (int) field(low, "val") == 6300);
        } finally { release.countDown(); }
        check(hold.result() == 48 && grow.result() == null);
        for (int k = 1; k <= 44; k++) check(m.get(k) == k);
        for (int k : keys) check(m.get(k) == (k == 63 ? 6300 : k));
        check(m.get(48) == 48 && field(m, "nextTable") == null && m.size() == 49);
        System.out.println("cap=" + table(m, "table").length + " ctl=" + field(m, "sizeCtl")
                + " size=" + m.size() + " checked=49");
    }
}
```

```bash
javac -g Move.java
java --add-opens=java.base/java.util.concurrent=ALL-UNNAMED -XX:ActiveProcessorCount=2 Move
```

本机标准输出：

```text
cap=64 ctl=48
cursor=48 moved=ForwardingNode hold=ReservationNode get=63, null
cursor=0 old=true next=128 read=6300
cap=128 ctl=96 size=49 checked=49
```

第一处停顿能同时读到转发与占位：旧桶 63 已经指向新表，所以 `get(63)` 返回 63；`get(48)` 返回 `null`，还没有第 49 个完成的映射。数组身份断言检查了 63 的节点已重建、191 起的后缀仍为同一对象，127 单独落到高侧。

帮助线程返回时游标从 48 变成 0，旧桶 1 也出现转发标记。全局 `table` 仍是旧数组，`get(63)` 却已读到目标表里的 6300。程序还核对了被保留的旧头节点仍是 63。区间全被领走，并不等于所有区间都完成；这时 `[48, 64)` 还有一个桶在等。

放行后，计算线程在退出监视器前先用真实节点替换占位。迁移者取得旧监视器时，槽位身份已经改变，所以重新处理这个桶。源码里的 `ReservationNode` 异常分支要求在同步区内重新核对后仍然是该节点；正常等待别的线程完成计算并不等于递归更新。

### 6.4 最后一个参与者要做什么

`transfer` 在第 2479–2492 行将参与计数减一。不是最后退出者就返回；最后一位进入 `finishing`，从头安排一次收尾复查，确认旧槽都处理过，最后清 `nextTable`、切换 `table`、写入 `(n << 1) - (n >>> 1)`，也就是 96。程序在所有任务结束后逐键核对 49 份映射。旧数组没有继续作为全局入口，但只要仍被读者或本实验的 `old` 变量引用，就不能仅凭切表认定已经回收。

## 7. 计数、复合更新和遍历：三个不同的一致性问题

### 7.1 `baseCount` 为什么还需要同伴

如果所有桶的成功写入最后都要争抢同一个计数位置，桶之间的并行会在这里重新汇合。`addCount` 在没有计数单元数组时先尝试 CAS 更新 `baseCount`；竞争失败或已有单元时，按照线程探针选择一个 `CounterCell`。[sumCount 与 fullAddCount，2586–2674 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java) 展示了初始化探针、安装缺失单元、碰撞后换探针和有限扩展的路径。`cellsBusy` 用来协调单元数组的结构变更，并不包围每次对单元值的更新。可与 [Striped64 的 Cell、base 与 cellsBusy](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/atomic/Striped64.java) 对读；CHM 有自己的计数字段，并非内部持有一个 `LongAdder` 实例。

`sumCount` 先取基数，再把当时能读到的各个 `value` 相加。单个读是可见的，跨多个时刻的加法却没有一次全局冻结。`size` 把结果限制到非负 `int` 范围，`mappingCount` 返回非负的 `long` 估计值。第 5 节还展示了更早的窗口：节点已被找到，写者甚至还没开始记账。

`addCount` 的第二个参数也很关键。进入 `fullAddCount` 后本次可以直接返回；在已有单元上更新成功而 `check <= 1` 时也可直接返回。不能把阈值画成每次插入都一定精确触发的报警线。这里没有实测某轮究竟分配了几个 `CounterCell`，也没有用多线程耗时猜测其数量。

### 7.2 八次加一为什么只得到一

`get` 和 `put` 分别安全，不代表二者之间没人改值。让八个线程先读到 0，在屏障处等齐后再写，分开的读改写只能留下 1。对照组仍过同一道屏障，但真正的旧值由 `merge` 在更新时取得。[merge，2042–2129 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java) 对缺失键直接安装传入值，对已有键才运行二元函数；函数返回空则删除。这与 `compute` 在缺失时把空旧值交给函数不同。

**`Counts.java`**

```java
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

class Counts extends Lab {
    static int count(boolean merge) throws Exception {
        var m = new ConcurrentHashMap<String,Integer>();
        m.put("A", 0);
        var start = new CyclicBarrier(8);
        var jobs = new ArrayList<Job<Integer>>();
        for (int i = 0; i < 8; i++) jobs.add(new Job<>(() -> {
            int old = m.get("A");
            start.await(5, TimeUnit.SECONDS);
            return merge ? m.merge("A", 1, Integer::sum) : m.put("A", old + 1);
        }));
        for (var j : jobs) j.result();
        return m.get("A");
    }
    public static void main(String[] args) throws Exception {
        System.out.println("split=" + count(false) + " merge=" + count(true));
        var m = new ConcurrentHashMap<Integer,Integer>();
        var calls = new AtomicInteger();
        m.computeIfAbsent(1, k -> { calls.incrementAndGet(); return null; });
        try {
            m.computeIfAbsent(1, k -> { calls.incrementAndGet(); throw new IllegalStateException(); });
        } catch (IllegalStateException expected) { check(!m.containsKey(1)); }
        m.computeIfAbsent(1, k -> { calls.incrementAndGet(); return 7; });
        m.computeIfAbsent(1, k -> { throw new AssertionError(); });
        System.out.println("callbacks=" + calls.get() + " value=" + m.get(1));
        var totals = new ConcurrentHashMap<String,LongAdder>();
        var a = totals.computeIfAbsent("A", k -> new LongAdder());
        check(totals.remove("A", a));
        totals.put("A", new LongAdder());
        a.increment();
        System.out.println("detached=" + a.sum() + " current=" + totals.get("A").sum());
        m.put(2, 2);
        var it = m.keySet().iterator();
        var seen = new ArrayList<Integer>();
        seen.add(it.next());
        m.remove(1); m.put(3, 3);
        it.forEachRemaining(seen::add);
        System.out.println("iterator=" + seen + " final=" + new TreeSet<>(m.keySet()));
    }
}
```

```bash
javac -g Counts.java
java Counts
```

本机标准输出：

```text
split=1 merge=8
callbacks=3 value=7
detached=1 current=0
iterator=[1, 2, 3] final=[2, 3]
```

`callbacks=3` 对应四次调用：第一次返回空，第二次抛异常，第三次安装 7，第四次命中。CHM 在一次调用中按是否缺失决定是否执行函数，不是一个键在整个进程里只能计算一次。计算失败不会替调用方撤回函数中已经完成的外部动作。

`detached=1` 展开了常见的 `computeIfAbsent(...).increment()`。前半段取得累加器，后半段是在另一个对象上执行方法。如果两步之间键被移除又重新登记，旧对象仍然能够增加，但当前映射指向另一个累加器。即便不删除，[LongAdder.sum，112–130 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/atomic/LongAdder.java) 也明确不提供并发更新中的原子快照。按键累计频率和用余额决定是否准许扣款，对读数的要求不同。

### 7.3 同一个迭代器，能看见从未共存的键

实验最后先得到 1，删除 1 之后才插入 3，仍收到了 `[1, 2, 3]`。整个过程中不存在一个同时拥有这三个键的时刻。这里甚至不需要第二个线程，交错发生在两次调用之间。`TreeSet` 只用来把最终集合按数值输出，不能据此假定 CHM 有排序契约。

[Traverser.advance、pushState、recoverState 和 KeyIterator，3372–3481 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java) 中，迭代器会预取后续节点。返回 1 时已找到 2，继续从 2 推进时还有机会遇到新桶 3。碰到树桶按 `first` 遍历；碰到转发节点时，`TableStack` 保存旧表、旧长度与下标，进入新表，再按旧长度跨到同一个旧桶的另一侧，完成后恢复原来的遍历进度。这个栈记录的是地址与进度，不是创建迭代器时的键值集合。弱一致迭代不因这些更新抛出 `ConcurrentModificationException`，但也没有让同一个迭代器变成多线程共用游标。

## 8. CopyOnWriteArrayList：固定的是数组版本

### 8.1 一次通知到底读哪一批监听器

设通知线程已经取得迭代器，这时另一个线程注销 A、注册 B。若迭代器沿着正在变化的容器继续走，必须定义哪些变化可以被它看见。COW 列表采用不同于 CHM 的办法：迭代器从始至终握着创建时的那一个数组，写者另行准备下一版。

[CopyOnWriteArrayList.java，104–127、447–476 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/CopyOnWriteArrayList.java) 有两个承担不同职责的字段。`lock` 是写者之间的监视器。如果两个追加都从 `[A]` 出发，各自生成 `[A, B]` 和 `[A, C]`，只用可见的引用替换会让后发布的一方盖掉前者。将读旧版本、构造新版本、发布串行化，后一个写者才能接在前一个结果之后。`volatile Object[] array` 则把准备好的版本交给不取得这把锁的读者。

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":18,"padding":9,"wrappingWidth":150}}}%%
flowchart TD
  A["旧迭代器"] --> B["v0：同引用 set 后复用"]
  B --> D["旧对象 a"]
  F["v1：等值新引用 set 后"] --> G["新对象 a′"]
  F -. 追加 B .-> I["v2：两个槽"]
  I --> G
  I --> J["对象 B"]
  K["当前列表"] --> I
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A,F path
  class B,D wait
  class G,I,J,K done
```

`add` 读取当前数组，使用 `Arrays.copyOf` 准备长度加一的新数组，在末尾写入引用，最后 `setArray`。读者不会读到这次追加尚未填好的末槽。`get(i)` 一次从取到的数组中按下标读；分开调用 `size()` 和 `get(i)` 却可能跨版本。例如刚算出末尾下标就发生删除，下一次 `get` 可能越界。不要把单次调用的版本稳定性延伸到整个下标循环。

### 8.2 `set` 不一定复制，快照也不是深拷贝

同一份 `CopyOnWriteArrayList.java` 里有两种看似冲突的说法。类注释（第 62–82 行）把所有修改概括为复制底层数组，强调的是已有迭代器不会看到所持数组被改写。若把这句话理解为每次调用都必然分配并复制，`set`（447–459 行）和 `clear`（818–822 行）的具体实现却给出反例：前者可以重新发布原数组，后者直接发布共享的空数组 `EMPTY_ELEMENTDATA`。快照承诺约束的是旧版本的内容，不是每次分配的对象数量。

`set` 比较的是 `oldValue != element`。不同引用才克隆数组并改槽位；同一引用仍执行 `setArray(es)`，保留一次易变写。两份内容相等、引用不同的列表走复制路径。这个判断既不是 `equals` 比较，也不是检查元素的内部字段自上次发布以来有没有改变。

[iterator 与 COWIterator，1121、1176–1249 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/CopyOnWriteArrayList.java) 把数组引用存到 `snapshot`，`next` 只推进本地游标，`remove`、`set`、`add` 不支持。迭代器固定的是一排引用，引用指向的监听器仍是原来的对象。注销只能改变后续版本，已经取得快照的分发仍可能调用旧监听器。如果业务要求注销返回后再也没有回调执行，还要另外协调正在进行的分发。

### 8.3 `subList` 为什么会抛出并发修改异常

[subList 与 COWSubList，1255–1307、1477 行附近](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/CopyOnWriteArrayList.java) 创建的是回写到原列表的视图。它记录 `offset`、`size` 和 `expectedArray`。在需要核验版本时，视图把当前数组与预期引用相比较。经由视图自身做允许的修改时，它可以更新自己的预期；绕过视图改原列表，接口说明已经不再定义该视图的语义。下面出现的 `ConcurrentModificationException`（输出简写 `CME`）是这个版本的检查结果，不是所有版本都必须抛出的契约。

**`Copies.java`**

```java
import java.util.*;
import java.util.concurrent.*;

class Copies extends Lab {
    static int race(int mode) throws Exception {
        var list = new CopyOnWriteArrayList<String>();
        var set = new CopyOnWriteArraySet<String>();
        var start = new CyclicBarrier(8);
        var jobs = new ArrayList<Job<Boolean>>();
        for (int i = 0; i < 8; i++) jobs.add(new Job<>(() -> {
            boolean missing = mode == 0 && !list.contains("A");
            start.await(5, TimeUnit.SECONDS);
            return switch (mode) {
                case 0 -> missing && list.add("A");
                case 1 -> list.addIfAbsent("A");
                default -> set.add("A");
            };
        }));
        int wins = 0;
        for (var j : jobs) if (j.result()) wins++;
        check(wins == (mode == 2 ? set.size() : list.size()));
        return wins;
    }
    public static void main(String[] args) throws Exception {
        var a = new ArrayList<>(List.of("A"));
        var list = new CopyOnWriteArrayList<List<String>>();
        list.add(a);
        var it = list.iterator();
        var sub = list.subList(0, 1);
        Object first = field(list, "array");
        list.set(0, a);
        boolean same = first == field(list, "array");
        check(sub.get(0) == a);
        list.set(0, new ArrayList<>(a));
        boolean equal = first == field(list, "array");
        try { sub.size(); throw new AssertionError(); }
        catch (ConcurrentModificationException expected) { }
        list.add(List.of("B"));
        a.set(0, "A!");
        var old = it.next();
        check(!it.hasNext());
        try { it.remove(); throw new AssertionError(); }
        catch (UnsupportedOperationException expected) { }
        System.out.println("reusedSame=" + same + " reusedEqual=" + equal + " snapshot=" + old
                + " view=CME now=" + list.stream().map(x -> x.get(0)).toList());
        System.out.println("contains+add=" + race(0) + " addIfAbsent=" + race(1) + " set=" + race(2));
    }
}
```

```bash
javac -g Copies.java
java --add-opens=java.base/java.util.concurrent=ALL-UNNAMED Copies
```

本机标准输出：

```text
reusedSame=true reusedEqual=false snapshot=[A!] view=CME now=[A, B]
contains+add=8 addIfAbsent=1 set=1
```

第一次 `set` 后数组身份仍相同，本机的视图读取成功。第二次用等值的新列表替换，数组身份改变，立刻对视图调用 `size()` 就得到异常，尚未发生后续追加。旧迭代器没有见到 B，却看到了旧对象被原地改成 `A!`。这里在同一线程中修改旧对象以排除数据竞争；若多线程同时读写元素，元素自身还需要同步。

一次普通追加要复制长度为 `n` 的引用序列。从空表单个追加 `m` 次，单看旧引用复制量就是 `0 + 1 + … + (m - 1)`。持有旧迭代器也会让相应旧数组和它仍引用的对象继续可达。[addAll，835–854 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/CopyOnWriteArrayList.java) 能将一批追加合在一次发布中；目标为空、来源正好是特定类型时还有复用已取得数组的路径。因此写入成本要区分单个追加、批量追加、同引用替换和没有发生变更的调用。

## 9. CopyOnWriteArraySet：一次查重为什么要看两份数组

### 9.1 从 `Set.add` 跟到列表

`Copies` 的第二行暴露了一个与 `get` 加 `put` 类似的缝隙。八个线程都在屏障前确认普通列表缺少 A，屏障后各自执行 `add`，得到八次成功。列表保证每次追加都被保留，它从未承诺排除重复。换用 `addIfAbsent` 或 `CopyOnWriteArraySet.add` 都只有一次成功。后两组的屏障只对齐方法调用前的起点，不保证八个线程都在内部读到了同一个旧数组。

[CopyOnWriteArraySet.java，268–270、338 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/CopyOnWriteArraySet.java) 将单个新增交给 `al.addIfAbsent(e)`，批量新增交给 `al.addAllAbsent(c)`。它没有按 `hashCode` 定位的桶。通常查找要线性比较；对很小且经常完整遍历的集合，遍历可以直接读连续的引用数组。集合里的相等性来自元素比较，不是引用版本号。

### 9.2 用一次受控的过期读取检验二次检查

[indexOfRange 与两层 addIfAbsent，199、684–713 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/CopyOnWriteArrayList.java) 先无锁扫描 `snapshot`，若已存在就返回 `false`。缺失只是继续尝试的依据。进入写锁再读 `current`，如果数组没变，先前的缺失结论仍可复用；如果换了数组，必须复查。这里假定参与相等性判断的内容保持稳定。

对两数组的公共长度 `common`，只在对应元素引用不同时重新比较；当前数组若更长，再扫描 `[common, current.length)`。只有这两部分都没找到，才能从 `current` 而非过期的 `snapshot` 复制并追加。一个是替换、插入、移动可能影响的旧区间，另一个是旧搜索根本没有覆盖的新区间。

**`Recheck.java`**

```java
import java.util.concurrent.*;

class Recheck extends Lab {
    static class Key {
        final int id;
        final CountDownLatch entered = new CountDownLatch(1), resume = new CountDownLatch(1);
        int comparisons;
        Key(int id) { this.id = id; }
        public int hashCode() { return id; }
        public boolean equals(Object obj) {
            if (++comparisons == 1) { entered.countDown(); gate(resume); }
            return obj instanceof Key k && k.id == id;
        }
    }
    static void run(String mode) throws Exception {
        var list = new CopyOnWriteArrayList<Key>();
        list.add(new Key(1));
        Key query = new Key(2);
        var job = new Job<>(() -> list.addIfAbsent(query));
        gate(query.entered);
        try {
            if (mode.equals("prefix")) list.set(0, new Key(2));
            if (mode.equals("suffix")) list.add(new Key(2));
        } finally { query.resume.countDown(); }
        boolean added = job.result();
        check(list.stream().filter(k -> k.id == 2).count() == 1);
        System.out.println(mode + " added=" + added + " comparisons=" + query.comparisons);
    }
    public static void main(String[] args) throws Exception {
        run("unchanged"); run("prefix"); run("suffix");
    }
}
```

```bash
javac -g Recheck.java
java Recheck
```

本机标准输出：

```text
unchanged added=true comparisons=1
prefix added=false comparisons=2
suffix added=false comparisons=2
```

查询键的第一次比较针对旧数组中的编号 1。等待期间，主线程分别不改、把编号 1 替换为 2、在末尾添加 2。比较函数只记录次数和等待，判等始终由 `id` 决定。第一组一次比较后成功追加。第二组长度未变，若只看长度就会重复；第三组原位置引用未变，若只看公共前缀同样会重复。两组均发生第二次比较并拒绝新增，最后都只有一个 2。这里在两个不同的键上做相等判断，不是重复比较同一对对象。

### 9.3 批量去重的成本与跨版差异

`addAllAbsent`（第 788–811 行）把输入放进工作数组，持锁后对每个候选依次查原有列表和已经接受的候选前缀。只有两边都缺失才向前压紧；最后一次性分配目标数组并发布。原列表长度 `n`、输入长度 `m` 时，在比较成本固定的前提下，最坏比较工作量可达 `O(mn + m²)`，只发布一次不等于只查重一次。

[8u 的 CopyOnWriteArrayList.java，98–101、406–445 行](https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/concurrent/CopyOnWriteArrayList.java) 使用 `ReentrantLock` 和 `try/finally`；主线追加与替换使用 `synchronized (lock)`。两者都通过易变数组引用交付版本，旧版的同引用 `set` 也保留 `setArray`。这里比较的是源码路径，没有据此判断哪一版的锁性能更好。

## 10. ArrayBlockingQueue：环形数组与两组等待者

### 10.1 同一个容量约束，四种接口

[BlockingQueue.java，45–119、164–170 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/BlockingQueue.java) 将满队列时的选择分开：`add` 抛 `IllegalStateException`，`offer` 返回 `false`，`put` 可等到有位置，带超时的 `offer` 可以放弃。取出侧对应 `remove()`、`poll()`、`take()` 和带超时的 `poll`。空队列上前两种分别抛 `NoSuchElementException`、返回 `null`。`element` 和 `peek` 则只查看、不移除。禁止插入空元素，使 `null` 可以明确表示没有结果。

「立即失败」说的是没有容量时不排队等待容量条件，并不代表整个操作没有任何内部锁竞争。下文用 `offer` 的零超时形式单独测这一点。`remainingCapacity` 返回的数也没有为读取它的线程预留位置，实际能否入队仍以这一次操作为准。

### 10.2 同一个下标，怎样区分满和空

[ArrayBlockingQueue.java，103–130、180–210、257–282 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ArrayBlockingQueue.java) 的 `items` 是定长数组，`takeIndex` 指向下一次取的位置，`putIndex` 指向下一次放的位置。二者都在到达数组长度时回到零。容量为 3 时，连续放 A、B、C，`putIndex` 回到 0，而 `takeIndex` 从未动过。两者相等可能是满也可能是空，`count` 才能区分。不必像某些环形队列那样牺牲一个槽。

`enqueue` 写槽、推进写指针、增加计数，最后 `notEmpty.signal()`；`dequeue` 取值、清空已读槽、推进读指针、减少计数，并在必要时维护迭代器信息，最后 `notFull.signal()`。清空槽位让容器不再经该槽强引用已出队的对象。两端操作持有同一把 `ReentrantLock`，不需要让三个整数各自承担跨线程交接。

### 10.3 通知不是把位置直接交给等待者

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":18,"padding":9,"wrappingWidth":150}}}%%
flowchart TD
  A["put：取得锁"] --> B{"还有空位？"}
  B -->|没有| C["notFull.await 释放锁"]
  C --> D["重新取得锁"] --> B
  B -->|有| E["写入并增加 count"]
  E --> F["通知 notEmpty"]
  G["take：取得锁"] --> H{"有元素？"}
  H -->|没有| I["notEmpty.await 释放锁"]
  I --> J["重新取得锁"] --> H
  H -->|有| K["取走并减少 count"]
  K --> L["通知 notFull"]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A,B,D,G,H,J path
  class C,I wait
  class E,F,K,L done
```

`put` 与 `take`（365–376、416–426 行）先 `lockInterruptibly`，随后在 `while` 中检查条件，通知后在 `finally` 中解锁。[AbstractQueuedSynchronizer.ConditionObject，1546–1619、1734–1770 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/locks/AbstractQueuedSynchronizer.java) 把等待者登记到条件队列，保存同步状态并释放锁。`signal` 将符合条件的等待节点转回同步队列，等待者在返回前还得重新取得锁。期间可能有其他线程先用了这个位置；[Condition.await 的契约](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/locks/Condition.java) 也允许虚假唤醒。因此返回后重新检查谓词，不能用单次 `if` 替代循环。

构造器的 `fair` 传给 `ReentrantLock`，影响争用下的锁获取策略；这与数组中元素的 FIFO 关系不同，更不承诺任意任务按入队顺序完成。下面把数组版和链表版放在相同输入下，先看它们共同履行的条件语义。

**`Bounds.java`**

```java
import java.util.concurrent.*;

class Bounds extends Lab {
    static void run(String label, BlockingQueue<String> q) throws Exception {
        q.put("A");
        boolean offered = q.offer("X");
        boolean timed = q.offer("X", 2, TimeUnit.MILLISECONDS);
        check(!offered && !timed);
        try { q.add("X"); throw new AssertionError(); }
        catch (IllegalStateException expected) { }
        var sender = new Job<>(() -> { q.put("B"); return true; });
        until(() -> sender.at(Thread.State.WAITING, "put"));
        check(q.remove().equals("A") && sender.result());
        String resumed = q.remove();
        var receiver = new Job<>(() -> {
            try { q.take(); return false; }
            catch (InterruptedException expected) {
                check(!Thread.currentThread().isInterrupted());
                Thread.currentThread().interrupt();
                return true;
            }
        });
        until(() -> receiver.at(Thread.State.WAITING, "take"));
        receiver.thread.interrupt();
        boolean interrupted = receiver.result();
        check(interrupted && q.isEmpty());
        System.out.println(label + " offerWhenFull=" + offered + " timed=" + timed
                + " resumed=" + resumed + " interrupted=" + interrupted);
    }
    public static void main(String[] args) throws Exception {
        run("array", new ArrayBlockingQueue<>(1));
        run("linked", new LinkedBlockingQueue<>(1));
    }
}
```

```bash
javac -g Bounds.java
java Bounds
```

本机标准输出：

```text
array offerWhenFull=false timed=false resumed=B interrupted=true
linked offerWhenFull=false timed=false resumed=B interrupted=true
```

容量一，A 占满。两个 `offer` 都失败，`add` 的异常由程序捕获。B 的生产者确实在 `put` 栈上等待过，主线程取走 A 后它才完成。主线程再取走 B，另一个线程在空队列 `take` 时被中断。这个没有同时生产元素的交错中，捕获 `InterruptedException` 时中断状态已被清除，代码显式恢复标志再结束。若通知和中断同时竞争，AQS 还区分取消是否抢在信号之前，不能将这一条结果推广成中断总是优先。

## 11. LinkedBlockingQueue：两把锁如何共同维护一条链

### 11.1 尾部接入，头部移动哨兵

[LinkedBlockingQueue.java，85–114、173–237、244–264 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/LinkedBlockingQueue.java) 的 `head` 是一个不交付数据的哨兵，`last` 指向尾部，空队列时二者指向同一个节点。`enqueue` 在 `putLock` 下把新节点链接到 `last.next`，再让 `last` 前进。`dequeue` 在 `takeLock` 下读 `head.next`，让旧头自链接，把第一个数据节点提升为新哨兵，取走并清空它的 `item`。

这不是每次都分配一个新哨兵。假设只有 A，消费 A 之后，承载过 A 的节点同时是 `head` 和 `last`。下一次生产从这里继续接链。让旧头指向自己可以截断它对存活长链的引用，弱一致迭代器遇到这种自链接时需要从当前队列找回进度。按对象删除等需要跨两端操作的路径会 `fullyLock`，先 `putLock` 后 `takeLock`，释放时顺序相反。

### 11.2 为什么两端看得见对方

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":18,"padding":9,"wrappingWidth":150}}}%%
flowchart TD
  A["生产者：putLock"] --> B["尾部接好节点"]
  B --> C["原子加一，取旧值 c"]
  C --> D["释放 putLock"]
  D -->|原来为空| E["取 takeLock 通知 notEmpty"]
  F["消费者：takeLock"] --> G["读 count，取队首"]
  G --> H["原子减一，取旧值 c"]
  H --> I["释放 takeLock"]
  I -->|原来已满| J["取 putLock 通知 notFull"]
  C -. 发布节点 .-> G
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A,B,D,F,G,I path
  class C,H wait
  class E,J done
```

如果生产和消费只各自取得自己的锁，`putLock` 的释放和 `takeLock` 的获取不是同一把锁上的交接。这里还有一个两端共享的 `AtomicInteger count`。生产者先接好节点，再原子增加 `count`；消费者持有 `takeLock` 并读到相应数量，才能依此访问已发布的节点。类内 98–104 行的实现说明明确区分通过两把锁读取和通过 `takeLock` 加计数读取的可见性路径。可对照 [AtomicInteger.java，86–92、183–209 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/atomic/AtomicInteger.java) 的读和原子读改写语义。

两端不必为每次普通操作都同时持有两把锁，但每个成功操作仍会触及计数，而且每次入链都涉及节点管理。数组队列在连续存储上用同一把锁更新；链表队列允许部分生产与消费重叠。单凭锁数推不出任意负载下的吞吐排名。默认构造器的容量是 `Integer.MAX_VALUE`，这不是提前分配这么多节点，也不是内存足以支撑这么多元素的保证。

### 11.3 队列从空到非空时，谁负责叫醒下一个人

沿 `put`（326–354 行）推导。令 `c` 为 `getAndIncrement` 返回的**旧值**。若 `c + 1 < capacity`，当前生产者还可以在持有 `putLock` 时通知另一个 `notFull` 等待者，表示放完仍有余量。若 `c == 0`，则在释放 `putLock` 后，经 `signalNotEmpty` 获取 `takeLock`，通知另一端。前一个是同侧接力，后一个是跨越空边界。

`take`（427–447 行）恰好对称。`c > 1` 意味着取完还有元素，可以继续通知同侧；`c == capacity` 意味着刚从满变成不满，需要释放 `takeLock` 后去通知生产端。例子中，容量 3 的队列从 0 连续进到 2：第一次入队负责跨端唤醒，第二次无需再次跨端。被唤醒者若在此后取到第一个，旧值为 2，它会接力叫醒另一名消费者。通知不是数据本身，真正决定能否取走的仍是循环内的计数判断。

## 12. `drainTo`：用一个慢目标分辨两种锁的覆盖范围

### 12.1 让目标集合停在 `add` 里面

设两个队列容量都是 3，内部已有 A、B。线程甲执行 `drainTo(sink, 1)`，目标集合的 `add(A)` 在真正添加前等待。线程乙执行 `offer(C, 0, NANOSECONDS)`。我们明知仍有一个空位，故意排除了「因为满而等待」的解释。问题变成：乙是否需要甲正持有的锁？

**`Drain.java`**

```java
import java.util.*;
import java.util.concurrent.*;

class Drain extends Lab {
    static void overlap(String label, BlockingQueue<String> q) throws Exception {
        q.add("A"); q.add("B");
        var inside = new CountDownLatch(1);
        var release = new CountDownLatch(1);
        var sink = new ArrayList<String>() {
            public boolean add(String s) {
                inside.countDown(); gate(release);
                return super.add(s);
            }
        };
        var drainer = new Job<>(() -> q.drainTo(sink, 1));
        gate(inside);
        var offer = new Job<>(() -> q.offer("C", 0, TimeUnit.NANOSECONDS));
        String phase;
        try {
            until(() -> offer.isDone() || offer.at(Thread.State.WAITING, "offer"));
            phase = offer.isDone() ? "done" : "waiting";
        } finally { release.countDown(); }
        int moved = drainer.result();
        check(offer.result() && sink.equals(List.of("A")));
        System.out.println(label + " offer=" + phase + " moved=" + moved + " remaining=" + q);
    }
    static void fail(String label, BlockingQueue<String> q) {
        q.addAll(List.of("A", "B", "C"));
        var sink = new ArrayList<String>() {
            public boolean add(String s) {
                if (s.equals("B")) throw new IllegalArgumentException("B");
                return super.add(s);
            }
        };
        try { q.drainTo(sink); throw new AssertionError(); }
        catch (IllegalArgumentException expected) { check("B".equals(expected.getMessage())); }
        System.out.println(label + " partial=" + sink + " remaining=" + q);
    }
    public static void main(String[] args) throws Exception {
        overlap("array", new ArrayBlockingQueue<>(3));
        overlap("linked", new LinkedBlockingQueue<>(3));
        fail("array", new ArrayBlockingQueue<>(3));
        fail("linked", new LinkedBlockingQueue<>(3));
    }
}
```

```bash
javac -g Drain.java
java Drain
```

本机标准输出：

```text
array offer=waiting moved=1 remaining=[B, C]
linked offer=done moved=1 remaining=[B, C]
array partial=[A] remaining=[B, C]
linked partial=[A] remaining=[B, C]
```

[数组版 drainTo，709–748 行；限时 offer，386–402 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ArrayBlockingQueue.java) 持有唯一的锁调用 `c.add(e)`。乙在 `lockInterruptibly()` 处等待，**即使超时参数为零**。只有取得锁之后且队列仍然满，代码才会检查剩余纳秒数并决定返回 `false`。本次释放后有空间，乙成功。限时条件等待的预算不能直接当作包含所有锁竞争与调度的端到端时限。

[链表版 drainTo，698–733 行；限时 offer，365–389 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/LinkedBlockingQueue.java) 只在 `takeLock` 下确定要处理的数量并逐项交付。乙能拿到 `putLock`，原计数为 2，小于容量；追加后旧计数不为零，也不需要去竞争 `takeLock` 做跨端通知，所以在甲释放前就已经返回。若起初队列满了，或调用的是要同时锁两端的操作，结论可能不同。两组最后都留下 `[B, C]`，只检查终态区分不出锁的覆盖范围。

### 12.2 第二次添加失败，第一项会回来吗

后两行是另一个实验。目标已收下 A，在收 B 之前抛异常。数组实现将成功次数保存在局部变量中，在 `finally` 里恢复读下标、计数与通知；链表实现逐步推进局部头指针，最后提交 `head` 并以 `getAndAdd(-i)` 调整共享计数。两者都保留本次已经完成的第一步，没有把 A 放回原队列。

不能据此给任意目标承诺「失败时恰好移动完整前缀」。[BlockingQueue.drainTo，326–374 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/BlockingQueue.java) 明确允许目标添加失败时出现更广泛的结果。一个先保存 B 再抛异常的目标，可能在源头尚未移除 B 时就有了自己的那份引用。源容器内部保持结构一致，与两个容器之间的原子交付，是不同的要求。

## 13. SynchronousQueue 与 LinkedTransferQueue：等待的是接收方

### 13.1 容量为零，为什么内部还有节点

如果把一个事件交给另一条线程，存在三种不同的完成条件：事件已经有地方保存，另一端已经接收，另一端已经完成业务处理。普通带缓冲队列的 `put` 可以在第一步返回；`SynchronousQueue.put` 要求交接；两者都没有承诺最后一步。接收者可以取走事件，随后在处理时失败。

[SynchronousQueue.java，143–267、302–383、454 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/SynchronousQueue.java) 的 `size()` 和 `remainingCapacity()` 都返回 0，`peek()` 返回空。等待者仍需要一个地方记录「我有数据」或「我需要数据」。因此物理上存在等待节点，逻辑上却没有一个可以先存放、稍后再由生产者之外的线程决定何时接收的缓冲槽。没有接收方时，普通 `offer` 不会为下次 `take` 留下元素。

### 13.2 `DualNode` 的两个方向

主线 `SynchronousQueue.Transferer` 继承 `LinkedTransferQueue`。公平模式复用 FIFO 的 `xfer`，非公平模式走 `xferLifo`。两条路径都使用 [LinkedTransferQueue.DualNode，358–469 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/LinkedTransferQueue.java) 的 `isData`、`item`、`next` 与 `waiter`。`isData` 固定节点本来的方向，`item` 的变化才表示交接进度。

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":18,"padding":9,"wrappingWidth":150}}}%%
flowchart TD
  A["数据节点：item 为 X"] --> B{"谁先改掉 X？"}
  C["请求节点：item 为空"] --> D{"谁先改掉空值？"}
  B -->|消费者| E["改为空，完成接收"]
  B -->|发送者| F["改为空，撤回数据"]
  D -->|生产者| G["填入 X，完成交付"]
  D -->|接收者| H["指向自身，撤回请求"]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A,C path
  class B,D,F,H wait
  class E,G done
```

`matched()` 测试 `isData != (item != null)`，所以数据节点从有值变空、请求节点从空变成非空都会停止作为待匹配节点。该谓词同时覆盖成功和取消，仅靠它不能解释用户调用返回了什么。`cmpExItem` 用 `compareAndExchange` 返回操作前观察到的值。匹配者只有观察到自己预期的旧值才赢得这次交接，然后才安排唤醒。另一个竞争者不能再次消费同一个待匹配状态。

看 `DualNode.await` 的取消路径：若中断或期限到达，发送方尝试将自己的数据改为 `null`，请求方尝试把 `null` 改为节点自身作为标记。操作返回旧值，等待者据此区分是自己先取消还是对方已经匹配。仅仅观察到超时条件成立，不等于一定成功撤回。清除等待线程、断开引用或稍后扫除失效节点，是交接决定之后的维护工作。`unpark` 是推进手段，不能单独作为交接成功的凭据。

### 13.3 FIFO、LIFO 与异步留存

[FIFO 的 xfer，574–618 行与公开入口，1145–1276 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/LinkedTransferQueue.java) 查找互补节点并尝试匹配；没有匹配时，是否挂入队尾、挂上后是否等候，取决于参数。`put` 使用负的等待参数，可异步留存；无超时参数的 `tryTransfer` 传 0，只接受立即匹配；`transfer` 使用 `Long.MAX_VALUE` 表示不限时等待；限时版传递等待预算。`take` 从另一方向传入空的待交付值。`head`、`tail` 是找路的起点，更新可能滞后，不能把「某节点还在链上」当成「它仍可匹配」。

`SynchronousQueue` 不使用该异步留存模式。非公平的 `xferLifo` 把 `head` 当成栈顶，跳过已失效的节点，尝试匹配互补的顶节点；无匹配且允许等待时才把自己压上去。公平模式按照排队次序为已等待者提供 FIFO 访问。非公平模式的接口约定是顺序未指定，以下 `BA` 只是在这个受控排列中观察到的实现行为。

**`Handoff.java`**

```java
import java.util.concurrent.*;

class Handoff extends Lab {
    static void pair(boolean fair) throws Exception {
        SynchronousQueue<String> q = new SynchronousQueue<>(fair);
        check(!q.offer("X") && q.poll() == null);
        Job<Boolean> a = new Job<>(() -> { q.put("A"); return true; });
        until(() -> a.at(Thread.State.WAITING, "put"));
        Job<Boolean> b = new Job<>(() -> { q.put("B"); return true; });
        until(() -> b.at(Thread.State.WAITING, "put"));
        check(q.size() == 0 && q.remainingCapacity() == 0 && q.peek() == null);
        String order = q.poll(5, TimeUnit.SECONDS) + q.poll(5, TimeUnit.SECONDS);
        check(a.result() && b.result());
        System.out.println("fair=" + fair + " order=" + order + " size=" + q.size());
    }
    public static void main(String[] args) throws Exception {
        pair(true); pair(false);
        LinkedTransferQueue<String> q = new LinkedTransferQueue<>();
        q.put("A");
        int buffered = q.size();
        check(q.remove().equals("A") && !q.tryTransfer("B") && q.isEmpty());
        Job<Boolean> send = new Job<>(() -> { q.transfer("X"); return true; });
        until(() -> send.at(Thread.State.WAITING, "transfer"));
        String x = q.poll(5, TimeUnit.SECONDS);
        check(send.result());
        boolean cancelled = !q.tryTransfer("Y", 2, TimeUnit.MILLISECONDS);
        check(q.poll() == null);
        System.out.println("transfer buffered=" + buffered + " matched=" + x + " cancelled=" + cancelled);
    }
}
```

```bash
javac --release 8 -g Lab.java Handoff.java
java Handoff
"$J8/bin/java" Handoff
```

本机标准输出：

```text
fair=true order=AB size=0
fair=false order=BA size=0
transfer buffered=1 matched=X cancelled=true
fair=true order=AB size=0
fair=false order=BA size=0
transfer buffered=1 matched=X cancelled=true
```

先确认 A 已在 `put` 等待，再启动 B，确认 B 也在等，主线程才连续接收。输出顺序按接收值记录，不按两个发送线程被调度回来打印的顺序记录。等待期间也检查了大小、剩余容量和 `peek`。两版都得到公平 `AB`、非公平 `BA`。后半段，普通 `put` 留下了一项，没有接收方的 `tryTransfer` 没留下 B；X 在 `transfer` 等到接收者，限时交接 Y 失败后也没有遗留值。这个程序没有让超时和成功匹配同时竞争。

[8u 的 SynchronousQueue.java，168、211、526、865 行](https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/concurrent/SynchronousQueue.java) 则按 `fair` 构造两套独立实现，分别为 `TransferQueue` 与 `TransferStack`，节点类型相应是 `QNode`、`SNode`。这里的内部 `TransferQueue` 不是公开的 [TransferQueue 接口](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/TransferQueue.java)。[8u 的 LinkedTransferQueue.java，607、1169–1268 行](https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/concurrent/LinkedTransferQueue.java) 用含 `haveData`、`how`、`nanos` 的另一版 `xfer`。两个运行时的输出一致，不意味着旧断点还能原样命中新实现。

## 14. PriorityBlockingQueue 与 DelayQueue：堆顶能否立即取出

### 14.1 先把优先级关系写完整

普通 FIFO 以进入队列的先后决定出队次序。优先级队列将有序关系交给比较器，只维护父节点不大于子节点的堆序。若两个任务比较结果为零，优先级规则并没有说明谁先走；即使给堆的操作加锁，也不会自动补上稳定性。下面显式以 `rank` 升序、再以 `seq` 升序区分。序号由输入提供，不假设它等于多线程抢到锁的先后。

[PriorityBlockingQueue.java，288–331、349–425、464–540 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/PriorityBlockingQueue.java) 的 `offer` 在锁下将元素放到逻辑尾部并向上筛选，随后通知 `notEmpty`。`dequeue` 保存根，把最后一个位置清空，若仍有元素则拿原末项向下筛选。两个方向都按自然顺序和外部比较器分出具体方法。没有扩容时，比较次数的量级至多为堆高；一次扩容还要复制数组。遍历底层堆不等于反复删除最小项。

初始数组长度不是队列容量上限。`put` 调用 `offer`，无需等待腾出固定容量，但仍可能等内部锁或因资源耗尽失败。取出侧 `take` 在无元素时等待 `notEmpty`。`remainingCapacity()` 返回 `Integer.MAX_VALUE`，不能把它当成 JVM 还放得下多少个任务的测量值。

### 14.2 `tryGrow` 为什么中途解锁

数组已满时，`tryGrow` 先释放主锁，用 `allocationSpinLock` 的 CAS 协调分配者。小于 64 时首选增加 `oldCap + 2`，否则首选增加旧容量的一半；最终长度还受最小增长和数组长度边界限制。抢到分配资格也要确认观察到的数组仍是当前数组。重新取得主锁后又查一次 `queue == array`，仍然成立才安装并复制。另一个分配者可能已经更换了数组，期间消费者也可能取走了元素，故 `offer` 需要在循环中重读当前状态。释放锁的是可能较慢的数组分配阶段，不能推断调整堆时也不持锁。

### 14.3 延时队列多了一个时间条件

[DelayQueue.java，103–129、167–181、215–269 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/DelayQueue.java) 在普通最小堆 `PriorityQueue` 外层加锁。`peek` 返回当前堆顶；`poll()` 要求堆顶存在且其 `getDelay(NANOSECONDS) <= 0`。这使「队列非空」和「当前能取走任务」成为两个条件。`remove()` 无参取头与 `remove(Object)` 指定删除也不等价，后者可用来移除尚未到期的项。

[Delayed.java，40–59 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/Delayed.java) 要求排序与延迟一致。本例用同一单调时钟下的截止点排序，`getDelay` 再把差值转换为请求单位。用纳秒差判断先后只处理相距小于半个 `long` 计数周期的截止点，不混用墙上时钟时间戳。若按客户等级而不是截止点排序，一个尚早的堆顶就可能把已经到期的项压在下面，`take` 只检查堆顶，并不会扫描全表救出它。

### 14.4 新任务更早到期，旧的等待怎么办

`take` 在堆为空时等待信号。若堆顶尚早且已有 `leader`，后来的普通 `take` 等待者不必各设一个相同的定时器；否则当前线程成为 `leader`，对 `available` 做一次限时等待，返回后仅在自己仍为负责人时清除身份。离开 `take` 时，若无人负责且堆仍非空，还会通知另一个等待者。

当 `offer` 发现 `q.peek() == e`，它清空原 `leader` 并发信号。被叫醒的不一定是原先那位，关键在于有人能按新的堆顶重算等待时间。失去身份的旧等待者也可能暂时还在定时等待，`leader` 不是「系统中绝对只有一条有超时的等待线程」的计数器。带超时的 `poll` 还需考虑调用者自己的期限。

**`Timing.java`**

```java
import java.util.*;
import java.util.concurrent.*;

class Timing extends Lab {
    record Task(String name, int rank, long seq) {}
    record Due(String name, long deadline) implements Delayed {
        public long getDelay(TimeUnit unit) {
            return unit.convert(deadline - System.nanoTime(), TimeUnit.NANOSECONDS);
        }
        public int compareTo(Delayed other) {
            return Long.compare(deadline - ((Due) other).deadline, 0L);
        }
    }
    public static void main(String[] args) throws Exception {
        var byRank = Comparator.comparingInt(Task::rank).thenComparingLong(Task::seq);
        var p = new PriorityBlockingQueue<Task>(1, byRank);
        p.put(new Task("A", 2, 0));
        p.put(new Task("C", 1, 2));
        p.put(new Task("B", 1, 1));
        var names = new ArrayList<String>();
        while (!p.isEmpty()) names.add(p.remove().name());
        System.out.println("heap=" + names + " space=" + p.remainingCapacity());
        var q = new DelayQueue<Due>();
        q.put(new Due("late", System.nanoTime() + TimeUnit.HOURS.toNanos(1)));
        System.out.println("delay peek=" + q.peek().name() + " poll=" + q.poll() + " size=" + q.size());
        var taker = new Job<>(q::take);
        until(() -> taker.at(Thread.State.TIMED_WAITING, "take"));
        q.put(new Due("early", System.nanoTime()));
        System.out.println("take=" + taker.result().name() + " remaining=" + q.peek().name());
    }
}
```

```bash
javac -g Timing.java
java Timing
```

本机标准输出：

```text
heap=[B, C, A] space=2147483647
delay peek=late poll=null size=1
take=early remaining=late
```

初始长度为 1 的优先队列收下三项。C 先于 B 插入，却因次序键分别为 2 和 1 而在 B 之后取出。延时队列的 `late` 约一小时后才到期，`peek` 有结果、`poll` 没结果、大小为 1。等取线程进入定时等待后插入已经到期的 `early`，在实验的五秒保护期限内先取到了它，`late` 留在原处。实验验证了重算时机，没有测量定时精度或多个等待者之间的公平性。

## 15. 队列接到线程池之后：同样四次提交，三种结果

### 15.1 `execute` 用的是哪一个入队方法

[ThreadPoolExecutor.java，1292–1329 行](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/concurrent/ThreadPoolExecutor.java) 首先读取 `ctl`，其中包含运行状态与工作线程计数。工作线程数小于核心数时，先尝试 `addWorker(command, true)`，把当前命令作为新工作线程的首个任务。若没有这样接收，再检查池是否仍运行，并调用 **`workQueue.offer(command)`**，不是 `put`。在这里使用容量一的阻塞队列，不会自动让所有提交者在队列满时等待空位。

```mermaid
%%{init: {"layout":"dagre","themeCSS":"* { transition-property: none; }","flowchart":{"rankSpacing":28,"nodeSpacing":18,"padding":9,"wrappingWidth":150}}}%%
flowchart TD
  A["execute"] --> B{"核心名额内增员成功？"}
  B -->|是| C["首任务交给新 worker"]
  B -->|否| D{"运行中且入队成功？"}
  D -->|是| E["复查状态和线程数"]
  D -->|否| F{"上限内增员成功？"}
  F -->|是| C
  F -->|否| G["调用拒绝策略"]
  E -->|已关闭且能移除| G
  E -->|否则，无工作线程| H["尝试补工作线程"]
  E -->|其余| I["保留已接收任务"]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:1.4px
  classDef wait fill:#fef3c7,stroke:#b45309,color:#451a03,stroke-width:1.4px
  classDef done fill:#d1fae5,stroke:#047857,color:#022c22,stroke-width:1.4px
  class A,B,D,E,F path
  class G wait
  class C,H,I done
```

成功入队后为何还要再看一次？在第一次检查到 `offer` 成功这段时间里，线程池可能已经关闭。如果复查发现不再运行且能把刚才的任务移除，就调用拒绝策略。若已经被工作线程拿走，`remove` 不一定成功。另一条补救路径是队列已有任务却没有工作线程，此时尝试 `addWorker(null, false)`，让新线程从队列取活。上图是控制流，空首任务补线程本身仍可能失败。

### 15.2 把消费速度固定为零，再比较入队策略

设置核心数 1、最大数 2、拒绝策略 `AbortPolicy`。第一项开始执行后停在门闩，后续启动的任务也不能在采样前完成。主线程连续再提交三项，先记录线程数和队列长度，再放行、关闭并等待终止，最后核对完成数与拒绝数之和。

**`Pools.java`**

```java
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

class Pools extends Lab {
    static void run(String label, BlockingQueue<Runnable> queue) throws Exception {
        var release = new CountDownLatch(1);
        var inside = new CountDownLatch(1);
        var done = new AtomicInteger();
        var pool = new ThreadPoolExecutor(1, 2, 1, TimeUnit.MINUTES, queue,
                new ThreadPoolExecutor.AbortPolicy());
        Runnable work = () -> { inside.countDown(); gate(release); done.incrementAndGet(); };
        int rejected = 0, workers, queued;
        try {
            pool.execute(work); gate(inside);
            for (int i = 0; i < 3; i++) {
                try { pool.execute(work); }
                catch (RejectedExecutionException ex) { rejected++; }
            }
            workers = pool.getPoolSize(); queued = queue.size();
        } finally {
            release.countDown(); pool.shutdown();
            if (!pool.awaitTermination(5, TimeUnit.SECONDS)) {
                pool.shutdownNow(); throw new AssertionError();
            }
        }
        check(done.get() + rejected == 4);
        System.out.println(label + " workers=" + workers + " queued=" + queued
                + " rejected=" + rejected + " completed=" + done.get());
    }
    public static void main(String[] args) throws Exception {
        run("array", new ArrayBlockingQueue<>(1));
        run("linked", new LinkedBlockingQueue<>());
        run("sync", new SynchronousQueue<>());
    }
}
```

```bash
javac -g Pools.java
java Pools
```

本机标准输出：

```text
array workers=2 queued=1 rejected=1 completed=3
linked workers=1 queued=3 rejected=0 completed=4
sync workers=2 queued=0 rejected=2 completed=2
```

数组队列只接住第二项，第三项入队失败，作为另一个工作线程的首任务被接收，第四项既排不进队也加不了人，`AbortPolicy` 抛出 `RejectedExecutionException`。注意，先进入 FIFO 队列的第二项可能比绕过队列的第三项更晚开始。实验没有记录任务起跑次序，这里说的是控制流允许的情况。

默认链表队列收下后三项，所以只使用一个工作线程。同步队列没有正在等待取任务的空闲线程，第二项触发增员，第三、四项都被拒绝。`queued=0` 与两名工作线程都在忙完全相容。换成其他拒绝处理器、允许任务在提交过程中结束，或事先启动工作线程并让它们等待接收，都会改变这个对照的前提。这里没有比较三种队列的性能，也没有覆盖关闭与提交竞争的所有时序。

## 16. 交叉验证：断点、有限枚举与证据边界

### 16.1 在发布前后停下来

前面用线程交错把正常人很难看清的时间窗口放大。现在改成只有一个驱动线程的程序，在方法内部直接看槽、计数和数组长度，避免调试器暂停所有线程时与门闩互等。使用与主线上游文件对应的本机运行时；不同发行构建的行号表、局部变量调试信息可能不同。

**`Walk.java`**

```java
import java.util.concurrent.*;

class Walk {
    static int load(ConcurrentHashMap<Integer,Integer> m, int k) { return k + 1; }
    static void install(ConcurrentHashMap<Integer,Integer> m) {
        m.computeIfAbsent(1, k -> load(m, k));
    }
    static void append(CopyOnWriteArrayList<Integer> a) { a.add(2); }
    static void send(ArrayBlockingQueue<Integer> q) throws Exception {
        q.put(1); q.take();
    }
    public static void main(String[] args) throws Exception {
        var m = new ConcurrentHashMap<Integer,Integer>();
        install(m);
        var a = new CopyOnWriteArrayList<Integer>();
        a.add(1); append(a);
        var q = new ArrayBlockingQueue<Integer>(1);
        send(q);
        if (m.get(1) != 2 || a.size() != 2 || !q.isEmpty()) throw new AssertionError();
        System.out.println("done");
    }
}
```

```bash
javac -g Walk.java
java Walk
```

本机标准输出：

```text
done
```

使用 [jdb 手册](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/jdk.jdi/share/man/jdb.md) 中的延迟断点、栈回溯和表达式求值。在上面编译所在的目录运行 `jdb -J-Duser.language=en -classpath . Walk`。以下是交互输入；每次 `run` 或 `cont` 后都等它停住再继续，最后一个 `cont` 让程序退出。先停在自己的方法里再装 JDK 断点，免得先截住初始化期间其他容器的调用。

```text
stop in Walk.load
run
where
print m.table[1].hash
print m.baseCount
stop in Walk.append
cont
stop in java.util.concurrent.CopyOnWriteArrayList.setArray
cont
where
print this.array.length
print a.length
clear java.util.concurrent.CopyOnWriteArrayList.setArray
stop in Walk.send
cont
stop at java.util.concurrent.ArrayBlockingQueue:188
stop at java.util.concurrent.ArrayBlockingQueue:207
cont
where
print this.count
print this.putIndex
print this.items[0]
cont
where
print this.count
print this.takeIndex
print this.items[0]
cont
```

本机实际停住六次。`Walk.append` 和 `Walk.send` 是安装后续断点的入口，另外四处给出下面的现场。括号中的行号对应主线 JDK 文件，不是 `Walk.java` 的行号。

- `Walk.load`：`where` 向上经过回调，命中 `ConcurrentHashMap.computeIfAbsent`（1724）。`m.table[1].hash = -3`，`m.baseCount = 0`。这是空桶被占而尚未安装映射的现场。本例没有计数单元，不能在一般情况下只读 `baseCount` 判断大小。
- `CopyOnWriteArrayList.setArray`（126）：上一层 `add`（474）。赋值前 `this.array.length = 1`，参数 `a.length = 2`。新数组已经准备好，字段尚未指向它。随后清除这个常用方法的断点。
- `ArrayBlockingQueue.enqueue`（188）：上一层 `put`（372）。到达 `notEmpty.signal()` 前，`count = 1`、`putIndex = 0`、`items[0]` 被调试器显示为 `"1"`，实际元素类型为 `Integer`。
- `ArrayBlockingQueue.dequeue`（207）：上一层 `take`（422）。到达 `notFull.signal()` 前，`count = 0`、`takeIndex = 0`、`items[0] = null`。容量为一，读写下标都绕回原点，只有计数与内容揭示了方向。

### 16.2 后缀复用是否只在那四个键上成立

第 6 节的 `lastRun` 有一个可单独检验的推论：对六节点旧链，若每个节点任取低侧或高侧，复用区间应当恰好等于结尾连续同侧的那一段。验证程序用从末尾反向数的办法独立计算预期范围，不复刻实现里从头扫、遇到变化就更新起点的循环。`j` 作为值标识原位置，`63 + 128 × j` 保证同旧桶，再按模式选择是否加 64。41 个其他键加六个测试键恰好到 47，插入 42 触发迁移。六节点长度避免进入树化分支。

对另一组问题，用普通列表作为单线程 FIFO 规格模型。对容量 1 至 4 的两种阻塞队列，逐个穷举十步 `offer` 与 `poll` 序列，包括反复对满队列放入、对空队列取出、环形下标回绕等情况。每步核对返回值、剩余容量和从头到尾的全部元素。

**`Sweep.java`**

```java
import java.util.*;
import java.util.concurrent.*;

class Sweep extends Lab {
    static int split(int mask) {
        var m = new ConcurrentHashMap<Integer,Integer>(32);
        for (int k = 1; k <= 41; k++) m.put(k, k);
        for (int j = 0; j < 6; j++) m.put(63 + 128 * j + 64 * ((mask >>> j) & 1), j);
        Object[] old = (Object[]) field(m, "table");
        check(old.length == 64 && m.size() == 47);
        Object[] nodes = new Object[6];
        Object p = old[63];
        for (int j = 0; j < 6; j++) {
            nodes[j] = p;
            check((int) field(p, "val") == j);
            p = field(p, "next");
        }
        check(p == null);
        int start = 5;
        while (start > 0 && ((mask >>> (start - 1)) & 1) == (mask >>> 5)) start--;
        m.put(42, 42);
        Object[] next = (Object[]) field(m, "table");
        check(next.length == 128 && m.size() == 48);
        int seen = 0;
        for (int bucket : new int[]{63, 127}) {
            for (p = next[bucket]; p != null; p = field(p, "next")) {
                int j = (int) field(p, "val"), key = (int) field(p, "key");
                check((seen & (1 << j)) == 0 && (key & 127) == bucket);
                check(key == (int) field(nodes[j], "key") && m.get(key) == j);
                check((nodes[j] == p) == (j >= start));
                seen |= 1 << j;
            }
        }
        check(seen == 63);
        return 6 - start;
    }
    static void trace(BlockingQueue<Integer> q, int cap, int mask) {
        var model = new ArrayList<Integer>();
        for (int i = 0; i < 10; i++) {
            if ((mask & (1 << i)) == 0) {
                boolean ok = model.size() < cap;
                check(q.offer(i) == ok);
                if (ok) model.add(i);
            } else {
                Integer x = model.isEmpty() ? null : model.remove(0);
                check(Objects.equals(q.poll(), x));
            }
            check(q.remainingCapacity() == cap - model.size());
            check(new ArrayList<>(q).equals(model));
        }
    }
    public static void main(String[] args) {
        int[] hist = new int[6];
        for (int mask = 0; mask < 64; mask++) hist[split(mask) - 1]++;
        System.out.println("suffix=" + Arrays.toString(hist));
        int traces = 0;
        for (int cap = 1; cap <= 4; cap++) {
            for (int mask = 0; mask < 1024; mask++) {
                trace(new ArrayBlockingQueue<>(cap), cap, mask);
                trace(new LinkedBlockingQueue<>(cap), cap, mask);
                traces += 2;
            }
        }
        System.out.println("traces=" + traces + " transitions=" + 10 * traces);
    }
}
```

```bash
javac -g Sweep.java
java --add-opens=java.base/java.util.concurrent=ALL-UNNAMED Sweep
```

本机标准输出：

```text
suffix=[32, 16, 8, 4, 2, 2]
traces=8192 transitions=81920
```

六位模式共 64 种。最后两位不同就只复用一项，共 32 种；恰好两位同侧、再前面不同有 16 种，依此递减。全部同侧有两种，因此长度从一到六的直方图以 `2, 2` 结束。程序不仅比较键和值，还用 `==` 逐项检查迁移前后的引用身份。队列共有 `2 × 4 × 2¹⁰ = 8192` 条操作轨迹、81920 次状态核对。它们覆盖的是有限顺序输入，不是并发线性化证明，也没有穷尽所有树形、超时竞态或内存模型下的执行。

### 16.3 回到开头的三个问题

对 CHM，读者可能沿 `TreeBin.first` 找到已经接入的新节点，而写者还在等树读者退出。结构发布、重新平衡和聚合计数有不同的观察窗口。分析中途状态时先找到具体键的读取路径，再检查计数采样的位置。[[Java 集合框架]] 中的桶和树仍然是基础，但现在还要追踪节点身份和迁移标记。

对 COW，通知线程持有的是创建迭代器时的一组引用。另一个线程成功注销，只能说明当前版本已经变更；旧迭代器仍持有那些引用，元素的内部状态也不属于数组快照。若要让「已注销」与「绝不会再被调用」等价，必须把正在进行的调用也纳入协议。

对队列，先确定本次操作等的是空位、数据、时间还是接收者。取走不等于处理完成，线程池接纳也不等于已经开始运行。回看 [[常见数据结构与并发构件的手写实现]] 的生产者与消费者、延时队列两节，可以尝试在手写版本里标出谓词、唤醒、重新检查和退出各在何处，再用前面的满队列、中断和提前到期输入检查它们。

以上结论限定于列出的接口契约、固定源文件及实验前提。没有把 `size()` 用作准入票据，没有由一次 `BA` 推断非公平模式保证后进先出，也没有从几组受控交错推算生产延迟。跨版本复核时，先保留可观测问题，再重新定位实现它的符号：`Handoff` 的行为可以相同，支撑它的内部类却已经换过。
