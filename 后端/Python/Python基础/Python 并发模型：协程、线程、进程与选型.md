---
uid: 2026-12-27-0001
title: Python 并发模型：协程、线程、进程与选型
type: concept
domain: 后端
stack: python
topic: 语言基础/并发模型
status: seed
created: 2026-12-27
updated: 2026-12-27
source:
  - 用户指派：自检清单阶段一 P1「协程 / 线程 / 进程：三种并发模型与选型」（2026-12-27 选定专题，复用 后端/Python/Python基础/ 目录）；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
  - 本机实测环境：Python 3.14.10（标准 GIL 构建）与 OpenJDK 25.0.4.1，Linux 7.3.6-16-omarchy，22 核，ulimit -s 8192 KB；实验程序为 ~/.local/share/kb-lab/conc/ 下的 conc_lab.py、gran.py 与 ThreadLab.java
  - Python 官方文档 threading（GIL 与适用场景、守护线程、join、stack_size、与 Java 线程模型的关系）https://docs.python.org/3/library/threading.html
  - Python 官方文档 concurrent.futures（ThreadPoolExecutor 默认 min(32, cpu+4)、ProcessPoolExecutor 默认处理器数、可 pickle 限制、主模块可导入要求、3.14 默认启动方式改为非 fork、InterpreterPoolExecutor、BrokenProcessPool、max_tasks_per_child）https://docs.python.org/3/library/concurrent.futures.html
  - Python 官方文档 Coroutines and tasks（Task 调度、事件循环只持弱引用、TaskGroup、asyncio.to_thread、run_in_executor）https://docs.python.org/3/library/asyncio-task.html
  - Python 官方文档 Glossary 的 global interpreter lock、CPU-bound、I/O-bound 词条（GIL 在 I/O 时释放、CPU 密集线程不加速）https://docs.python.org/3/glossary.html
  - Python 官方文档 What's New in Python 3.14（Unix 上 forkserver 取代 fork 成为默认启动方式）https://docs.python.org/3/whatsnew/3.14.html
  - Linux 手册页 pthreads(7)（线程共享全局内存与堆、各自有栈、NPTL 为 1:1 实现并基于 clone(2)、RLIMIT_STACK 决定新线程默认栈大小）https://man7.org/linux/man-pages/man7/pthreads.7.html
  - Linux 手册页 fork(2)（子进程是父进程的副本、内存空间分离、子进程只含调用 fork 的那个线程、多线程程序 fork 后子进程只能调 async-signal-safe 函数、写时复制）https://man7.org/linux/man-pages/man2/fork.2.html
  - JDK 25 java.lang.Thread 文档（平台线程 1:1 映射内核线程、虚拟线程是用户态线程并由载体线程承载、虚拟线程适合阻塞等待而不适合 CPU 密集、虚拟线程是守护线程且优先级固定、调度器 parallelism 与 maxPoolSize 默认值）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.html
related:
  - "[[Python 并发模型：协程、线程、进程与选型（面试题）]]"
  - "[[Python 进阶：元类、描述符、迭代器、生成器与 GIL]]"
  - "[[Python 异步编程与 asyncio]]"
  - "[[Python 闭包与装饰器]]"
  - "[[Java 并发核心机制]]"
  - "[[操作系统进程与内存管理]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/python
  - type/concept
  - status/seed
---

# Python 并发模型：协程、线程、进程与选型

> 并发模型回答三个问题：谁来调度、共享什么、切换一次要付多少代价。协程由用户态事件循环协作式调度，线程由内核抢占式调度并共享整个地址空间，进程各有独立的解释器与内存。这篇笔记先把三种模型的机制讲清，再用本机实测把它们各自的代价量出来，最后给出选型框架与 Java 虚拟线程的对照。所有带「本机实测」字样的结论都在 Python 3.14.10 与 JDK 25 上运行过验证程序。

## 1. 边界：三种模型回答同一个问题

### 1.1 这篇笔记解决什么问题

- 三种模型在操作系统与解释器层面各是什么：线程与进程的系统调用基础，协程为什么便宜，GIL 把线程限制到了什么程度。
- 它们的真实代价：创建一个要多久、占多少内存、切换一次多少微秒、进程之间传数据要付多少。
- 为什么同一个进程池在大任务上加速 2.6 倍、在微秒级任务上只剩 1.2 倍，分批（`chunksize`）为什么能把它拉回 3 倍。
- asyncio 里一个阻塞调用会毁掉什么，`to_thread` 与 `run_in_executor` 分别解决哪一类问题。
- 与 Java 的对照：平台线程与 Python 线程同构，虚拟线程则把「廉价阻塞线程」的思路做到了另一层。

### 1.2 一张图看三种模型

```mermaid
flowchart LR
    subgraph 进程
        p1["进程 A<br/>独立解释器与内存"]
        p2["进程 B<br/>独立解释器与内存"]
        p1 -. "队列 / 管道 / 共享内存<br/>需要 pickle" .- p2
    end
    subgraph 一个进程内
        t1["线程 1<br/>自己的栈"] --> heap["共享堆与全局变量<br/>同一把 GIL"]
        t2["线程 2<br/>自己的栈"] --> heap
        loop["事件循环线程"] --> task1["协程 / Task 1"]
        loop --> task2["协程 / Task 2"]
    end
    kern["内核调度器<br/>抢占式，按时间片切换"]
    user["用户态调度<br/>协作式，只在 await 处切换"]
    kern -. "调度" .- t1
    kern -. "调度" .- t2
    user -. "驱动" .- loop
    classDef proc fill:#fef3c7,stroke:#d97706,color:#78350b
    classDef thread fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef coro fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef sched fill:#f3e8ff,stroke:#9333ea,color:#581c87
    class p1,p2 proc
    class t1,t2,heap thread
    class loop,task1,task2 coro
    class kern,user sched
```

文字结论：进程之间靠序列化通信，线程之间靠共享内存加锁通信，协程之间靠事件循环在同一栈上交替执行。隔离越强，通信越贵；切换越便宜，能开的数量越多。

### 1.3 实测环境与版本坐标

- 本机：Python 3.14.10（标准 GIL 构建）、OpenJDK 25.0.4.1、Linux 7.3.6、22 核、`ulimit -s` 8192 KB。
- 验证手段：`/proc/self/status` 的 RSS、VmSize 与上下文切换计数，`queue.Queue` / `asyncio.Queue` / `multiprocessing.Queue` 的乒乓计时，`ProcessPoolExecutor` 在不同任务粒度与 `chunksize` 下的对比，JDK 25 的平台线程与虚拟线程对比。
- 版本坐标：`asyncio.to_thread` 为 3.9；`TaskGroup` 为 3.11；`ThreadPoolExecutor` 默认 `min(32, (os.process_cpu_count() or 1) + 4)` 为 3.13；3.14 起 Unix 上 `forkserver` 取代 `fork` 成为默认启动方式、新增 `InterpreterPoolExecutor`；Java 虚拟线程为 JDK 21 正式特性。

## 2. 进程：隔离最彻底，通信最贵

### 2.1 系统调用层：`fork` 复制了什么

Linux 手册页 `fork(2)`：`fork()` 通过复制调用进程创建新进程，父子进程运行在「分离的内存空间」，`fork` 那一刻两边内容相同，之后的写入互不影响；Linux 用写时复制实现，代价只是「复制父进程页表并创建子进程任务结构」的时间和内存。子进程继承父进程打开文件描述符的副本，指向同一个打开文件描述，所以文件偏移量共享。

两条与 Python 直接相关的细节：

- 「子进程创建时只有一个线程，就是调用 `fork()` 的那个」；「多线程程序 `fork()` 之后，子进程在调用 `execve` 之前只能安全地调用 async-signal-safe 函数」。这就是 3.12 起带线程的程序用 `fork` 启动多进程会收到 `DeprecationWarning`、3.14 干脆换默认的原因。
- `fork` 之后父子各自的内存独立，本机实测子进程把字典改成 `{'n': 2}`，父进程看到的仍是 `{'n': 1}`。

### 2.2 Python 的三种启动方式

`multiprocessing` 的三种启动方式：`fork` 直接复制父进程，最快但继承父进程的一切状态（包括锁）；`spawn` 启动一个全新解释器并重新导入主模块，慢但干净，Windows 与 macOS 一直用它；`forkserver` 先启动一个干净的服务进程，之后所有子进程都从这个服务进程 `fork` 出来，兼顾速度与干净状态。Python 3.14 起 macOS 以外的 Unix 平台默认改为 `forkserver`（`ProcessPoolExecutor` 同样），原因是 `fork` 在多线程程序里只复制调用线程却继承了所有锁的状态，容易死锁。

```mermaid
flowchart LR
    main["主进程<br/>已有线程与锁状态"]
    fork["fork<br/>复制父进程全部状态"]
    spawn["spawn<br/>新解释器 + 重新导入主模块"]
    fs["forkserver 服务进程<br/>干净状态，常驻"]
    child_fork["子进程<br/>继承了锁与线程快照<br/>多线程下易死锁"]
    child_spawn["子进程<br/>干净，启动最慢"]
    child_fs["子进程<br/>从干净服务进程 fork<br/>快且干净"]
    main -- "默认（3.13 及以前 Unix）" --> fork --> child_fork
    main -- "Windows / macOS 默认" --> spawn --> child_spawn
    main -- "3.14 起 Unix 默认" --> fs --> child_fs
    classDef bad fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef good fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef neutral fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    class main,fs,child_fs neutral
    class fork,child_fork bad
    class spawn,child_spawn good
```

### 2.3 进程的代价：创建慢、内存大、通信要序列化

本机实测：200 个 `forkserver` 子进程创建加启动 228 ms，平均每个 1.1 ms；每个子进程 RSS 约 16.6 MB，200 个合计 3250 MB。两个进程用 `multiprocessing.Queue` 乒乓一次 40.4 µs，是线程的 4 倍多——每次都要 pickle、写管道、对方再读出来。`concurrent.futures` 文档也强调：`ProcessPoolExecutor` 绕开了 GIL，但「只有可 pickle 的对象能被执行和返回」，函数与参数必须可 pickle，REPL 里定义的函数与 lambda 不能用；主模块必须能被子进程导入，所以交互式解释器里用不了。

## 3. 线程：内核调度、共享内存、受 GIL 约束

### 3.1 线程是什么

`pthreads(7)`：一个进程可以包含多个线程，它们「共享相同的全局内存（数据段与堆段），但每个线程有自己的栈」；进程 ID、打开文件描述符、当前目录等是进程级属性，线程 ID、信号掩码、`errno` 等是线程私有的。Linux 的 NPTL 是「1:1 实现，每个线程映射到一个内核调度实体」，线程用 `clone(2)` 创建，同步原语基于 `futex(2)`。新线程的默认栈大小由 `RLIMIT_STACK` 决定，本机 `ulimit -s` 为 8192 KB。

### 3.2 Python 的 `threading`

`threading` 文档说明它在底层 `_thread` 模块上构造高层接口，设计「松散地基于 Java 的线程模型」，区别是 Java 把锁与条件变量做成每个对象的基本行为，Python 里它们是独立对象。核心 API：

- `Thread(target, args)`，`start()` 只能调用一次，`run()` 结束即不再存活。
- `join(timeout)` 阻塞调用方直到目标线程结束；带超时时返回 `None`，要再用 `is_alive()` 判断是否超时。
- `daemon`：「只剩守护线程存活时整个 Python 程序退出」；文档提醒守护线程在关闭时被突然停止，资源可能没释放，想优雅停止就用非守护线程加 `Event`。
- `Lock` 不属于任何线程、不能重入；`RLock` 可被同一线程多次获取；`Condition` 必须持锁调用 `wait()` / `notify()`，`wait()` 会释放锁并在醒来后重新获取；`Semaphore`、`Event`、`Barrier` 各管一种协调模式。
- `threading.stack_size()` 返回新线程栈大小，0 表示平台默认；文档建议用 `with` 而不是手动 `acquire()` / `release()`。

### 3.3 GIL 下的线程

`threading` 文档的 CPython 实现细节：「由于全局解释器锁，同一时刻只有一个线程能执行 Python 代码」，要利用多核应改用 `multiprocessing` 或 `ProcessPoolExecutor`，「但线程仍适合同时运行多个 I/O 密集任务」。3.13 起自由线程构建可以关掉 GIL，但默认不可用。上一章实测的结论在这里继续成立：纯 Python 的 CPU 密集任务，多线程 1.00x。

### 3.4 线程的代价：创建快、栈预留大、切换要进内核

本机实测：2000 个线程创建加启动 116 ms，每个 58 µs；RSS 增加 41.4 MB，平均每个线程约 21 KB 实际占用；VmSize 增加 16.9 GB，是每个线程预留的 8 MB 栈地址空间，只是预留、没有真的分配物理内存。两个线程用 `queue.Queue` 乒乓一次 9.3 µs，`/proc/self/status` 显示主线程在这 2 万次乒乓里发生了 21350 次自愿上下文切换——每一次都是真的进内核让出再被调度回来。

## 4. 协程：用户态调度，切换只是函数调用

### 4.1 Task 是什么

asyncio 文档：「Task 用来并发地调度协程」，`asyncio.create_task()` 把协程包进 Task 并安排它尽快执行；事件循环对 Task 只持有弱引用，不加引用的任务可能在执行中被垃圾回收，需要后台任务集合或改用 `TaskGroup`（3.11，比 `gather` 有更强的安全保证：一个任务失败会取消其余任务）。协程的调度完全发生在用户态，`await` 是唯一的让出点，没有内核参与。

### 4.2 协程的代价：几乎为零的创建与切换

本机实测：10 万个 Task 创建 212 ms，每个 2.1 µs；RSS 只增加 8 MB，单个 Task 对象 200 字节；两个 Task 用 `asyncio.Queue` 乒乓一次 4.8 µs，没有一次内核上下文切换。与线程相比，创建便宜 25 倍，切换便宜一倍，内存便宜两个数量级。

### 4.3 协程的代价：阻塞调用会卡住一切

协作式调度的代价是「协作」：任何一个协程不让出，其他协程全都停摆。本机实测把 `time.sleep(0.3)` 直接写进协程，另一个每 0.1 秒打点的 `ticker` 直到 0.30 秒才打出第一个点；改成 `await asyncio.to_thread(time.sleep, 0.3)` 后，`ticker` 每 0.1 秒准时打点。`to_thread` 的文档说明：它「在单独的线程里异步运行函数」，把当前 `contextvars.Context` 带过去，「主要用于执行 I/O 密集的函数或方法，否则它们在主线程里运行会阻塞事件循环」。

```mermaid
flowchart TD
    loop["事件循环线程<br/>一次只跑一个协程"]
    a["协程 A：ticker<br/>await asyncio.sleep(0.1)"]
    b1["协程 B：time.sleep(0.3)<br/>同步阻塞，不让出"]
    b2["协程 B：await to_thread(time.sleep)<br/>把阻塞交给线程池"]
    b3["协程 B：await run_in_executor(进程池)<br/>把 CPU 任务交给别的进程"]
    stuck["A 的第一个点推迟到 0.30 s<br/>整个循环停摆"]
    ok1["A 每 0.1 s 准时打点<br/>B 在 0.30 s 结束"]
    ok2["A 每 0.1 s 准时打点<br/>CPU 任务在别的核上跑"]
    loop --> a
    loop --> b1 --> stuck
    loop --> b2 --> ok1
    loop --> b3 --> ok2
    classDef loopc fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef good fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef bad fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef fix fill:#fef3c7,stroke:#d97706,color:#78350b
    class loop,a loopc
    class ok1,ok2 good
    class b1,stuck bad
    class b2,b3 fix
```

## 5. 本机实测：创建成本、内存与切换成本

| 实验 | 线程 | 进程 | Task |
|---|---|---|---|
| 创建并启动 | 58 µs / 个（2000 个 116 ms） | 1138 µs / 个（200 个 228 ms） | 2.1 µs / 个（10 万个 212 ms） |
| 实际内存（RSS） | 约 21 KB / 个，2000 个 +41.4 MB | 约 16.6 MB / 个，200 个合计 3250 MB | 10 万个 +8 MB，单个对象 200 字节 |
| 地址空间（VmSize） | 每个预留 8 MB 栈（`ulimit -s`） | 每个独立地址空间 | 同一栈，按需增长 |
| 乒乓一次 | 9.3 µs，2 万次发生 21350 次自愿切换 | 40.4 µs，含 pickle 与管道 | 4.8 µs，无内核切换 |
| 隔离 | 共享堆，需要锁 | 独立内存，需要序列化 | 共享栈，只在 `await` 处交错 |

三条结论：

1. 协程在每个维度都便宜一到三个数量级，代价是「必须协作」——任何同步阻塞都会让它的优势归零。
2. 线程的 8 MB 是预留而非占用，真正吃掉的只是用到的几页栈；但 2000 个线程已经让 RSS 涨了 41 MB，而 10 万个 Task 才 8 MB。
3. 进程的内存是独立的解释器本身，每个 16 MB 起，而且通信成本是线程的四倍以上，这决定了它只适合「任务本身足够重」的场合。

## 6. 本机实测：CPU 密集与任务粒度

### 6.1 大任务：进程并行，线程原地踏步

60 万以内质数计数分 4 片：顺序 2.77 s，`ThreadPoolExecutor(4)` 2.77 s（1.00x），`ProcessPoolExecutor(4)` 1.08 s（2.58x）。线程毫无加速是 GIL 的直接后果，进程加速不到 4 倍是进程启动与结果回传的开销。

### 6.2 任务粒度：分发开销什么时候占主导

同一台机器上把任务切小：

```text
64 个中等任务（每个约 15 ms）：   顺序 973 ms  | 进程池 307 ms
1000 个小任务（每个约 0.5 ms）：  顺序 540 ms  | 进程池 168 ms
5000 个微任务（每个约 109 µs）：  顺序 544 ms  | 进程池 chunksize=1 441 ms（1.23x）| chunksize=100 169 ms（3.21x）
5000 个微任务（每个约 418 µs）：  顺序 2088 ms | 进程池 chunksize=1 871 ms（2.40x）| chunksize=100 797 ms（2.62x）
```

进程池每分发一次的代价在本机约 0.1 到 0.2 ms：任务 15 ms 时可以忽略，0.5 ms 时开始明显，109 µs 时逐个分发只剩 1.23 倍收益，把 100 个任务打包成一次分发后又回到 3.21 倍。`Executor.map` 的 `chunksize` 参数只对 `ProcessPoolExecutor` 生效，文档说明「对很长的可迭代对象，用大的 chunksize 比默认的 1 能显著提升性能」。任务本身再小下去（微秒级以下），进程池会比顺序执行还慢，这时要么在调用方自己分批，要么干脆不用进程。

### 6.3 一条判断准则

用进程池的收益约等于「任务耗时 × 并行度」减去「分发次数 × 0.1 到 0.2 ms」再减去「进程池启动」。任务总耗时不到几百毫秒，或者单个任务不到 0.1 ms 且不方便分批，进程池通常不划算。

## 7. 本机实测：IO 密集

50 个各 0.05 秒的 `sleep`：顺序 2504 ms；`ThreadPoolExecutor()` 默认 `max_workers` 在本机为 26（`min(32, 22 + 4)`），耗时 104 ms；asyncio 51 ms。线程池比 asyncio 慢一倍是因为 50 个任务超过 26 个线程，要分两轮；文档对默认值的解释正是「为 I/O 密集任务至少保留 5 个工作线程，为会释放 GIL 的 CPU 密集任务最多利用 32 个核，并避免在多核机器上隐式占用大量资源」。

两种写法都把等待重叠了，差别在规模：10 万个连接线程池开不出来，asyncio 开得出来（第 5 节的 10 万 Task 只要 8 MB）。

## 8. 本机实测：asyncio 里的阻塞调用与三种解法

```text
[阻塞调用直接写在协程里]
阻塞任务结束 @ 0.30s（time.sleep 占住了事件循环）
ticker 0 @ 0.30s ...
[改用 asyncio.to_thread]
ticker 0 @ 0.10s  ticker 1 @ 0.20s  to_thread 任务结束 @ 0.30s  ticker 2 @ 0.30s
[CPU 任务交给进程池 run_in_executor]
ticker 0 @ 0.10s  ticker 1 @ 0.20s  ticker 2 @ 0.30s  进程池里跑 CPU 任务 @ 0.31s，结果 25997
```

三种情况的处置：

- 阻塞的 I/O 调用（旧库的同步客户端、`time.sleep`、阻塞的数据库驱动）：`await asyncio.to_thread(fn, ...)`，把阻塞交给线程池，事件循环继续跑别的协程。
- CPU 密集调用：`await loop.run_in_executor(process_pool, fn, ...)`，交给进程池，否则即使放到线程里也会和事件循环争 GIL。
- 两者都不做：协程里的同步阻塞会让所有任务一起等，这是 asyncio 最常见的线上事故。

## 9. Java 对照：平台线程、虚拟线程与线程池

### 9.1 两种线程

JDK 25 `Thread` 文档：平台线程「通常 1:1 映射到操作系统调度的内核线程」，「通常有很大的栈和由操作系统维护的其他资源」，适合所有类型的任务但可能是有限资源；虚拟线程「通常是由 Java 运行时而不是操作系统调度的用户态线程」，「一个 JVM 可能支持数百万个虚拟线程」，适合「大部分时间在阻塞等待 I/O 的任务」，「不适合长时间 CPU 密集操作」。虚拟线程「通常使用一小组平台线程作为载体线程，加锁与 I/O 操作是载体线程可能从一个虚拟线程被重新调度到另一个虚拟线程的例子」，虚拟线程里的代码不知道底层载体是谁。虚拟线程都是守护线程，优先级固定不可改，默认没有名字；调度器的并行度默认等于可用处理器数，载体线程池上限默认 256。

```mermaid
flowchart LR
    subgraph carriers["载体线程池<br/>默认并行度 = 处理器数"]
        c1["载体线程 1"]
        c2["载体线程 2"]
    end
    v1["虚拟线程 1"] -. "挂载" .- c1
    v2["虚拟线程 2"] -. "挂载" .- c2
    v3["虚拟线程 3<br/>等待 I/O，未挂载"]
    v4["虚拟线程 4<br/>等待 I/O，未挂载"]
    v1 -. "阻塞时卸载，载体让给别的虚拟线程" .- c2
    classDef carrier fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef virtual fill:#dcfce7,stroke:#16a34a,color:#14532d
    class c1,c2 carrier
    class v1,v2,v3,v4 virtual
```

### 9.2 本机实测

```text
5000 个平台线程：创建+启动 337 ms（每个 67 µs），RSS +156.1 MB，VmSize +5.2 GB，睡眠期间存活平台线程数 5001
5000 个虚拟线程：创建+启动 22 ms（每个 4 µs），RSS +13.1 MB，VmSize +0.0 GB，睡眠期间存活平台线程数 1
两个线程 Exchanger 乒乓 20000 次：平台线程 0.7 µs/次，虚拟线程 0.6 µs/次
虚拟线程 isVirtual=true，isDaemon=true，getName=''
```

Java 的平台线程与 Python 线程同构（1:1 内核线程，`-Xss1m` 下每个预留 1 MB 栈，本机 5000 个预留 5.2 GB 地址空间、实际占 156 MB），创建成本 67 µs 与 Python 的 58 µs 在同一量级。虚拟线程把创建降到 4 µs、栈放在堆上按需增长（VmSize 增量 0），与 Python 的 Task 同一思路：M:N 调度，用户态切换。两点差异：Java 没有 GIL，虚拟线程里的 CPU 工作能真正并行，只是官方仍不推荐长时间占用；Java 的线程切换本身只有 0.7 µs，比 Python 的 9.3 µs 低一个量级，因为 Python 的乒乓开销主要在解释器执行队列操作而不是内核切换。

### 9.3 三者的对应关系

| | Python 线程 | Python Task | Java 平台线程 | Java 虚拟线程 |
|---|---|---|---|---|
| 调度者 | 内核，抢占式 | 事件循环，协作式 | 内核，抢占式 | JDK 调度器，协作式（阻塞时让出载体） |
| 能否并行执行 CPU 工作 | 不能（GIL） | 不能（单线程） | 能 | 能，但不推荐长 CPU 任务 |
| 创建成本（本机） | 58 µs | 2.1 µs | 67 µs | 4 µs |
| 阻塞 I/O 的代价 | 释放 GIL，别的线程跑 | 必须用 `to_thread` 或异步库 | 内核线程睡眠 | 卸载，载体线程去跑别的虚拟线程 |
| 适合 | 少量阻塞 I/O 任务 | 大量异步 I/O | 所有任务 | 大量阻塞 I/O 任务 |

## 10. 选型框架

```mermaid
flowchart TD
    q0{"任务主要是 CPU 计算<br/>还是等待 I/O？"}
    cpu["CPU 密集"]
    io["IO 密集"]
    heavy{"单个任务够重吗？<br/>（远大于 0.1 到 0.2 ms 的分发开销）"}
    light["任务太碎：先在调用方分批<br/>或改成顺序执行"]
    proc["ProcessPoolExecutor<br/>chunksize 按任务大小调"]
    src{"调用的库有异步接口吗？"}
    aio["asyncio<br/>TaskGroup 管理任务"]
    sync["阻塞库：用线程<br/>ThreadPoolExecutor 或 to_thread"]
    count{"并发量大吗？<br/>成千上万？"}
    thr["ThreadPoolExecutor<br/>默认 min(32, cpu+4)"]
    mix["asyncio + to_thread<br/>或 asyncio + 进程池"]
    q0 -- CPU --> cpu --> heavy
    heavy -- 否 --> light
    heavy -- 是 --> proc
    q0 -- IO --> io --> src
    src -- 有 --> aio
    src -- 没有 --> count
    count -- 否 --> thr
    count -- 是 --> mix
    classDef question fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef answer fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef warn fill:#fef3c7,stroke:#d97706,color:#78350b
    class q0,cpu,io,heavy,src,count question
    class proc,aio,thr,mix answer
    class light warn
```

五条经验：

1. 先问「CPU 还是 I/O」。CPU 密集且任务够重，用进程池；I/O 密集，线程或 asyncio 都能重叠等待。
2. 任务粒度决定进程池是否划算。任务不到 0.1 ms 又不能分批，进程池的分发开销会吃掉全部收益。
3. asyncio 的前提是整条链路都是异步的。只有一处同步阻塞，要么用 `to_thread` 包起来，要么换回线程模型。
4. 线程的数量上限由内存与内核限制决定，不是由并发数决定。本机每个线程实际约 21 KB、预留 8 MB 地址空间，几千个线程已经要小心 `ulimit -u` 与 `threads-max`。
5. 进程池隔离最彻底，故障只毁一个工作进程（`BrokenProcessPool` 会告诉你），代价是每次通信都要 pickle，不适合频繁交换大对象。

## 11. 混合模式

- asyncio 事件循环 + 线程池（`to_thread`）：处理阻塞库调用，线程池默认就是 `ThreadPoolExecutor`。
- asyncio 事件循环 + 进程池（`run_in_executor(process_pool, ...)`）：处理 CPU 密集片段，本机实测 ticker 不受影响。
- 进程池里的每个工作进程各自跑一个事件循环：Web 服务常见的「多 worker 预分叉」就是这种形态——进程提供隔离与多核，worker 内部用 asyncio 承接大量连接。
- 3.14 新增的 `InterpreterPoolExecutor` 介于线程池与进程池之间：文档说明「每个工作线程有自己的解释器」，「每个解释器有自己的 GIL，所以一个解释器里的代码能跑在一个核上，另一个解释器的代码不受阻塞地跑在另一个核上」，代价与进程池相同——可变对象不能跨解释器共享，参数与返回值都要 pickle。

## 12. 常见坑

- `fork` 后子进程只有一个线程，父进程里其他线程持有的锁在子进程里永远不会释放；3.12 起 `os.fork()` 在多线程程序里会发 `DeprecationWarning`，3.14 默认不再用 `fork`。
- `forkserver` 与 `spawn` 会重新导入主模块：脚本缺 `if __name__ == "__main__":` 保护时子进程会把主模块再跑一遍，上一章的实验脚本第一次就因此被 `RuntimeError` 拦下；传给进程池的函数必须是模块顶层定义，lambda 与 REPL 里的函数不行。
- `ProcessPoolExecutor` 里调用 `Executor` 或 `Future` 的方法会死锁，文档原话；`ThreadPoolExecutor` 里任务等待另一个 `Future` 的结果同样会死锁（文档给了 `max_workers=2` 互相等待的例子）。
- 守护线程在解释器退出时被突然停止，文件与数据库事务可能来不及收尾。
- `asyncio.create_task` 的返回值不被引用时任务可能被垃圾回收；`gather` 在一个任务失败时不取消其他任务，`TaskGroup` 会。
- 在事件循环线程里调用 `time.sleep`、同步 HTTP 客户端、阻塞的数据库驱动、甚至一个很重的纯 Python 循环，都会卡住所有协程。
- `join(timeout)` 超时后只返回 `None`，必须再用 `is_alive()` 判断。
- `Executor.map` 的 `iterables` 默认会立刻全部消费（除非给 `buffersize`），巨大生成器会被一次性读完。
- 进程池默认 `max_workers` 等于处理器数（本机 22），在容器里可能远超 cgroup 的 CPU 配额；需要时显式传入。

## 13. 常见误解

1. **「进程比线程高级，所以能不用线程就不用」**。进程的创建、内存、通信成本都高一个量级以上，只适合 CPU 密集且任务够重的场合。
2. **「多线程能加速 Python 代码」**。纯 Python 的 CPU 密集任务在本机 1.00x；只有释放 GIL 的扩展或 I/O 等待才能从多线程获益。
3. **「线程占 8 MB 内存，所以只能开一千个」**。8 MB 是地址空间预留，本机 2000 个线程实际只占 41 MB；真正的上限是内核的线程数限制与调度开销。
4. **「协程比线程快，所以协程总能替代线程」**。协程的优势只在「全程异步」下成立，一处同步阻塞就让所有协程一起等。
5. **「`asyncio.to_thread` 能加速 CPU 任务」**。它只是把阻塞搬到线程里，GIL 仍在；CPU 任务要用进程池的 `run_in_executor`。
6. **「进程池对任何任务都能并行加速」**。微秒级任务逐个分发只剩 1.23x，比任务本身还小的分发开销会吃掉收益。
7. **「`chunksize` 对线程池也有效」**。文档说明它只对 `ProcessPoolExecutor` 生效，线程池与解释器池忽略它。
8. **「`ThreadPoolExecutor` 默认开 cpu 个线程」**。默认是 `min(32, cpu + 4)`，本机 26 个，为的是 I/O 密集任务也至少有 5 个线程。
9. **「守护线程会在主线程结束时优雅退出」**。它们是被突然停止的，资源不一定释放。
10. **「`multiprocessing` 默认还是 `fork`」**。3.14 起 Unix 上默认是 `forkserver`，子进程的父进程是 forkserver 服务进程而不是主进程（本机实测 ppid 不同）。
11. **「Java 虚拟线程能加速 CPU 密集任务」**。官方说明它们适合阻塞等待，不适合长时间 CPU 密集操作。
12. **「Java 虚拟线程有线程名、可以设优先级」**。虚拟线程默认没有名字，优先级固定不可改，而且都是守护线程。
13. **「`gather` 和 `TaskGroup` 一样」**。一个任务失败时 `gather` 不取消其他任务，`TaskGroup` 会取消并抛异常组。
14. **「在协程里调用阻塞函数只影响这个协程」**。它影响同一个事件循环上的所有协程，本机 ticker 被推迟到 0.30 秒。

## 14. 小结与练习

这篇笔记的主线是「三种模型在调度者、共享方式、切换代价上各取一点」。进程用 `fork` 复制出独立地址空间，隔离最彻底，代价是每个进程 16 MB 起步、通信一次 40 µs、只能传可 pickle 的对象；3.14 起 Unix 默认用 `forkserver` 启动，子进程从干净的服务进程派生，脚本必须有主入口保护。线程由内核 1:1 调度，共享堆与全局变量，每个预留 8 MB 栈、实际占 21 KB、创建 58 µs、切换 9 µs；GIL 让它们只能轮流执行 Python 字节码，I/O 等待时才让出。协程由事件循环在用户态协作式调度，创建 2 µs、切换 5 µs、10 万个才 8 MB，代价是任何同步阻塞都会卡住一切，要用 `to_thread` 或 `run_in_executor` 把阻塞与 CPU 任务挪出去。选型先看 CPU 还是 I/O，再看任务粒度：进程池每次分发 0.1 到 0.2 ms，任务不够重时分批或不用进程；I/O 密集看库是否有异步接口与并发规模。Java 的平台线程与 Python 线程同构，虚拟线程与 Python Task 同构，只是没有 GIL、切换更便宜。

练习：

1. 把本机第 5 节的线程创建实验改成 `threading.stack_size(256 * 1024)` 后再跑，比较 VmSize 的增量。
2. 用 `multiprocessing.get_context("fork")` 与 `"spawn"` 各启动 50 个子进程，比较创建时间，并用 `/proc/<pid>/status` 看子进程的 ppid。
3. 写一个两个线程互相等待对方 `Future` 结果的 `ThreadPoolExecutor(max_workers=2)` 程序，复现文档里的死锁。
4. 把第 6 节的微任务实验改成 `chunksize=500`，看收益是否继续上升，并解释为什么不能无限增大。
5. 用 `asyncio.to_thread` 包装一个 `time.sleep(1)` 的调用，同时起一个 ticker，验证 ticker 不受影响；再把 `to_thread` 换成直接调用，观察差异。
6. 在事件循环里用 `run_in_executor` 跑 `count_primes(300000)` 两份，与顺序执行两份比较总耗时。
7. 把第 7 节的 50 个 sleep 改成 500 个，分别用默认线程池、`ThreadPoolExecutor(500)` 与 asyncio 跑，记录耗时与线程数。
8. 用 JDK 25 分别起 10 万个虚拟线程与 1 万个平台线程各睡 1 秒，比较创建时间与 RSS。
9. 在 `ProcessPoolExecutor` 的任务里调用 `executor.submit`，复现文档所说的死锁或异常。
10. 把本机第 2 节的子进程实验改成 `multiprocessing.Value` 共享计数器，验证父进程能看到子进程的修改。
