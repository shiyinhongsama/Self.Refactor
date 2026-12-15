---
uid: 2026-12-15-0004
title: Python 异步编程与 asyncio（面试题）
type: interview
domain: 面试
stack: python
topic: 语言基础/异步编程
status: seed
created: 2026-12-15
updated: 2026-12-15
source:
  - 用户指派：根据学习笔记《Python 异步编程与 asyncio》（后端/Python/Python基础/）生成面试题与标准答案，按 AGENTS.md §2.3 通道一、§3.5 目录镜像规则产出
  - https://docs.python.org/3/library/asyncio.html
  - https://docs.python.org/3/library/asyncio-runner.html
  - https://docs.python.org/3/library/asyncio-task.html
  - https://docs.python.org/3/library/asyncio-eventloop.html
  - https://docs.python.org/3/library/asyncio-sync.html
  - https://docs.python.org/3/library/asyncio-queue.html
  - https://docs.python.org/3/library/asyncio-exceptions.html
  - https://docs.python.org/3/library/asyncio-dev.html
  - https://docs.python.org/3/howto/asyncio.html
  - https://docs.python.org/3/reference/compound_stmts.html
  - https://docs.python.org/3/reference/datamodel.html
  - https://docs.python.org/3/reference/expressions.html
  - https://docs.python.org/3/library/functions.html
  - https://docs.python.org/3/library/inspect.html
related:
  - "[[Python 异步编程与 asyncio]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Python 异步编程与 asyncio]]"
tags:
  - domain/面试
  - stack/python
  - type/interview
  - status/seed
---

# Python 异步编程与 asyncio（面试题）

配套学习笔记：[[Python 异步编程与 asyncio]]（covers 关系：本篇 → 学习笔记）。

使用方式：先脱稿回答，再对照标准答案；代码题先预测输出，再写最小程序验证。题目按学习笔记章节组织，追问用于模拟连环深入。「实战复盘」段由本人在真实面试后补充。答案以 Python 3.15 文档（3.15.3）为准，凡属本机实测的地方单独标注。

## 1 基本概念

**Q1. 一句话说清 asyncio 是什么。它适合什么、不适合什么？**

标准答案：官方定义：「asyncio 是一个用 async/await 语法写**并发**代码的库。」它「通常非常适合 I/O 密集型与高层**结构化**网络代码」，是「多个 Python 异步框架——高性能网络与 Web 服务器、数据库连接库、分布式任务队列——的基础」。不适合 CPU 密集型任务：所有任务跑在同一个线程里，「事件循环从不打断正在运行的任务」，一个计算密集的协程会让所有任务停摆。

追问：它和线程池的本质区别？——线程由操作系统抢占式调度；asyncio 是协作式调度，任务只在 `await` 处让出。线程可以并行（受 GIL 限制），asyncio 只有并发没有并行。

**Q2. 「并发」和「并行」在 asyncio 里分别指什么？**

标准答案：并发是多个任务交替推进、在同一时间段内都在进行；并行是多个任务在同一时刻真正同时执行。HOWTO：「asyncio 用事件循环作为调度器，通过在非阻塞 I/O 操作期间切换任务来实现高效的 I/O 密集型并发。一个事件循环的所有任务都在**单个线程**里运行。」所以 asyncio 只有并发；并行要么靠多线程（受 GIL 限制），要么靠多进程，要么靠 free-threaded 构建。

追问：三个页面各需 2、1、3 秒，用 `gather` 并发要多久？——3 秒，即最慢那个的时间，而不是 6 秒。本机实测两页各 0.2 与 0.1 秒：顺序 0.30 秒、并发 0.20 秒。

**Q3. 为什么说事件循环是协作式调度器？这带来什么后果？**

标准答案：HOWTO 原话：「操作系统可以随时打断一个线程去运行另一个，而事件循环从不打断正在运行的任务。任务一直运行到它通过等待某物而挂起，只有那时事件循环才能运行下一个任务。」三个后果：一个任务不让出，整个循环就停；取消只在挂起点生效，「两次挂起之间的代码永远不会被取消打断」；CPU 密集型任务不能靠 asyncio 变快。

追问：长循环想让别的任务跑一下怎么办？——`await asyncio.sleep(0)`：「它挂起当前任务并在事件循环的下一轮恢复它。」文档说「把延迟设为 0 提供了一条让其它任务运行的优化路径」。

**Q4. 调用一个 `async def` 函数会发生什么？协程函数和协程对象是一回事吗？**

标准答案：不会执行函数体。HOWTO：「调用用 `async def` 定义的函数不会执行它的函数体。它返回一个协程对象，其中保存着函数的状态；函数体直到协程被启动才执行。」文档提醒「协程」有两个含义：「协程函数：一个 `async def` 函数；协程对象：调用协程函数返回的对象。」语言参考还规定「用 `async def` 语法定义的函数总是协程函数，即使它们不包含 `await` 或 `async` 关键字」。

追问：只调用不等待会怎样？——什么都不发生，只在垃圾回收时发一条 `RuntimeWarning: coroutine ... was never awaited`；调试模式下附带创建处的回溯。

**Q5. `await` 做了什么？三类可等待对象是什么？**

标准答案：语言参考：「在可等待对象上挂起协程的执行。只能在协程函数内使用。」HOWTO：「等待一个协程会立即作为调用方的一部分运行它，类似于普通的函数调用。协程只有在最内层被等待的对象 yield 时才被挂起。」任务文档：「如果一个对象可以在 `await` 表达式中使用，我们就说它是可等待对象……主要有三类可等待对象：协程、Task 和 Future。」

追问：Future 是给谁用的？——「一个特殊的低层可等待对象，表示一个异步操作的最终结果」「Future 对象本身不做任何工作，它只存储在别处完成的工作的结果」「通常没有必要在应用层代码里创建 Future 对象」，它是给库作者桥接回调式代码用的。

**Q6. 对同一个协程对象 `await` 两次会怎样？`await 42` 呢？**

标准答案：数据模型：「3.5.2 起，对一个协程 `await` 多次是 `RuntimeError`。」本机 3.14 实测报 `RuntimeError: coroutine is being awaited already`。`await 42` 本机实测报 `TypeError: 'int' object can't be awaited`——`await` 要求对象实现 `__await__()`，或者本身是协程。

## 2 事件循环

**Q7. 事件循环维护哪些状态？一次迭代做几件事？**

标准答案：HOWTO：「就绪队列：可以执行的回调；定时器：将在稍后执行的回调，按到期时间排序；I/O：事件循环正在监听的文件描述符（主要是套接字）及它们可读写时要执行的回调。」一次迭代四步：计算等待 I/O 的超时（就绪队列非空则为 0，否则到最近定时器）；等待套接字就绪至多这么久——「这是事件循环唯一会阻塞的地方，所以无事可做时线程睡在这里，不占任何 CPU 时间」；把就绪套接字与到期定时器的回调加入就绪队列；逐个执行，执行期间新调度的留到下一轮。

追问：底层靠什么等 I/O？——「事件循环利用平台特定的异步 I/O 支持，比如 Linux 上的 `epoll`、macOS 上的 `kqueue`、Windows 上的 `IOCP`」。

**Q8. 事件循环认识协程吗？协程是怎么跑在它上面的？**

标准答案：不认识。「事件循环只执行回调——它们是普通函数——它对协程一无所知。」协程由 Task 驱动：Task「一次运行一步，一步即运行协程直到它挂起」。`step` 调用 `coro.send(None)`，协程运行到 `await`，最内层被等待的 Future 被 yield 出来；Task 把自己注册为该 Future 的完成回调后返回循环；Future 完成（定时器到期、套接字就绪）时 `step` 再次被调度，协程从 `await` 之后继续。「等待中的任务不使用任何 CPU 时间，它只是一个被挂起的协程加上注册在 Future 上的一个回调。」

追问：协程怎么挂起自己？——不能直接 `yield`（那会变成异步生成器），只能 `await` 一个 `__await__()` 里会 `yield` 的对象；在 asyncio 里那个对象就是 Future。协程完成时「迭代器抛出 `StopIteration`，异常的 `value` 属性持有返回值」。

**Q9. `get_running_loop()` 和 `get_event_loop()` 的区别？**

标准答案：`get_running_loop()`（3.7）「返回当前 OS 线程中正在运行的循环。如果没有正在运行的事件循环则抛出 `RuntimeError`。这个函数只能在协程或回调中调用。」`get_event_loop()` 行为复杂——「在协程或回调中调用时总是返回正在运行的循环；没有运行中的循环时返回 `get_event_loop_policy().get_event_loop()` 的结果」——「3.14 起：没有当前事件循环时抛出 `RuntimeError`」。文档建议「在协程与回调中优先使用 `get_running_loop()`」。

追问：那怎么拿到循环去调低层 API？——应用代码「通常应该使用高层 asyncio 函数，比如 `asyncio.run()`，很少需要引用循环对象」；真要用，在协程里 `loop = asyncio.get_running_loop()`。

**Q10. 事件循环策略（policy）还能用吗？**

标准答案：不该再用。事件循环文档：「asyncio 策略系统已弃用，将在 Python 3.16 移除；从那时起需要一个显式的 `loop_factory` 来配置事件循环。」`asyncio.run()` 的说明也写明「推荐用 `loop_factory` 配置事件循环，而不是策略」。

追问：`loop_factory` 是什么？——3.12 加的参数，`asyncio.run(coro, loop_factory=...)`「如果不为 `None`，用它创建新的事件循环；否则使用 `asyncio.new_event_loop()`。循环在结束时关闭。」

**Q11. `call_soon` 和 `call_soon_threadsafe` 的区别？**

标准答案：`call_soon`「在下一次事件循环迭代时调度回调」，「回调按注册顺序调用，每个回调恰好调用一次」，但「与 `call_soon_threadsafe()` 不同，这个方法不是线程安全的」。`call_soon_threadsafe` 是「线程安全的变体。从另一个线程调度回调时**必须**使用它」。开发文档：「几乎所有 asyncio 对象都不是线程安全的」。

追问：从别的线程调度协程呢？——`asyncio.run_coroutine_threadsafe(coro, loop)`，「返回一个 `concurrent.futures.Future` 以从另一个 OS 线程等待结果」。要处理信号，事件循环必须在主线程运行。

## 3 运行 asyncio 程序

**Q12. `asyncio.run()` 做了什么？有什么限制？**

标准答案：「在 asyncio 事件循环中执行 coro 并返回结果。参数可以是任何可等待对象。这个函数运行该可等待对象，负责管理 asyncio 事件循环、完成异步生成器以及关闭执行器。」「这个函数不能在同一线程中已有另一个 asyncio 事件循环运行时被调用。」「应当用作 asyncio 程序的主入口点，理想情况下只调用一次。」执行器「有 5 分钟的超时时间来关闭；若未在该时间内完成，发出警告并关闭执行器。」3.7 加入；3.12 加 `loop_factory`；3.14 起参数可以是任何可等待对象。

追问：在协程里再调 `asyncio.run()` 会怎样？——本机实测抛 `RuntimeError: asyncio.run() cannot be called from a running event loop`。

**Q13. `asyncio.Runner` 是什么？和 `asyncio.run` 有什么区别？**

标准答案：「一个上下文管理器，简化**同一上下文**中的**多次**异步函数调用。有时几个顶层异步函数应该在同一个事件循环和 `contextvars.Context` 中被调用。」3.11 加入；「`Runner` 使用惰性初始化策略，其构造函数不初始化底层的低层结构。内嵌的 loop 与 context 在进入 `with` 体或首次调用 `run()` / `get_loop()` 时创建。」`run(coro, *, context=None)`「如果是协程，会被包装成 Task」。

追问：`Runner.close()` 做什么？——「完成异步生成器、关闭默认执行器、关闭事件循环并释放内嵌的 `contextvars.Context`。」

**Q14. Ctrl-C 在 asyncio 程序里是怎么处理的？**

标准答案：默认 `SIGINT` 在主线程抛 `KeyboardInterrupt`，「但这对 asyncio 不起作用，因为它会打断 asyncio 内部并可能让程序挂住无法退出。」于是 `Runner.run()`（3.11 起）「在执行任何用户代码之前安装一个自定义的 `SIGINT` 处理器」，Ctrl-C 时「通过调用 `Task.cancel()` 取消主任务，这在主任务内抛出 `CancelledError`。这会让 Python 栈展开，`try/except` 与 `try/finally` 块可以用来清理资源。主任务被取消后，`Runner.run()` 抛出 `KeyboardInterrupt`。」若用户写了无法取消的紧循环，「第二次 Ctrl-C 会立即抛出 `KeyboardInterrupt`，不再取消主任务」。

## 4 Task

**Q15. Task 和协程的关系？**

标准答案：任务文档：「一个运行 Python 协程的类 Future 对象。不是线程安全的。Task 用于在事件循环中运行协程。如果协程在一个 Future 上等待，Task 挂起协程的执行并等待 Future 完成；Future 完成后，被包装的协程恢复执行。」「事件循环使用协作式调度：一个事件循环一次运行一个 Task。」「Task 继承了 Future 的所有 API，除了 `set_result()` 与 `set_exception()`。」「强烈不建议手动实例化 Task」，用 `asyncio.create_task()`、`TaskGroup.create_task()` 或 `loop.create_task()`。

追问：`await` 一个协程和 `await` 一个 Task 有什么不同？——HOWTO 的例子：先 `create_task(child("task"))` 再 `await child("coroutine")`，输出显示协程先运行。「`create_task()` 只是调度了任务，在 `main()` 挂起之前它无法开始执行。`await child("coroutine")` 作为当前任务的一部分立即运行该协程。」

**Q16. `create_task` 之后任务立刻开始执行了吗？**

标准答案：没有。「`create_task()` 只是调度了任务，在当前任务挂起之前它无法开始执行。」由此得出一条推论：「任务不一定在每个 `await` 处都挂起。等待一个不挂起的协程，或一个已完成的 future，会直接继续而不返回事件循环。」

追问：有没有办法让它立刻执行？——3.12 的 `asyncio.eager_task_factory`：「协程在 Task 构造期间同步开始执行。只有在阻塞时任务才被调度到事件循环上。」本机实测：默认工厂下顺序是 `['after-create', 'task']`，急切工厂下变成 `['task', 'after-create']`。文档警告这是「语义变化」，「任务执行顺序很可能改变」。

**Q17. 为什么要保存 `create_task` 的返回值？**

标准答案：文档加粗的「重要」提示：「保存这个函数结果的引用，避免任务在执行中途消失。事件循环只保留对任务的**弱引用**。没有在别处被引用的任务可能在任何时候被垃圾回收，甚至还没完成。」文档给的模式是放进集合、完成后 `add_done_callback(set.discard)`。

追问：这个模式有什么代价？——「它从不等待这些任务，所以如果某个任务失败，它的异常永远不会被取回，asyncio 会在任务被垃圾回收时记录一条『Task exception was never retrieved』消息。要避免这一点，使用 `asyncio.TaskGroup`，它保留对每个任务的强引用、等待它们并传播它们的异常。」

**Q18. 「Task exception was never retrieved」是什么意思？**

标准答案：开发文档：`asyncio.create_task(bug())` 而不等待，任务里的 `Exception` 永远不会传播到用户代码；「如果调用了 `Future.set_exception()` 但 Future 对象从未被等待，异常永远不会传播到用户代码。这种情况下，asyncio 会在 Future 对象被垃圾回收时发出一条日志消息。」调试模式（`asyncio.run(main(), debug=True)`）会附带任务创建处的回溯。

追问：正确的做法？——`await task`、`gather`，或用 `TaskGroup`。

**Q19. `create_task` 有哪些参数？**

标准答案：`asyncio.create_task(coro, *, name=None, context=None, eager_start=None)`——3.7 加入；`name` 3.8；`context` 3.11（「允许为 coro 指定自定义的 `contextvars.Context`，未提供时创建当前上下文的副本」）；`eager_start` 3.14（「允许指定任务在调用 create_task 期间急切执行还是稍后调度」）。`Task` 类本身的 `eager_start` 参数是 3.12 加的。「Task 在 `get_running_loop()` 返回的循环里执行，如果当前线程没有运行中的循环则抛出 `RuntimeError`。」

**Q20. 怎么查看当前有哪些任务？**

标准答案：`asyncio.current_task()`（3.7）「返回当前运行的 Task 实例，没有任务运行时返回 `None`」；`asyncio.all_tasks()`（3.7）「返回循环运行的尚未完成的 Task 对象的集合」。HOWTO 说每个线程的事件循环各管各的任务集合，「多个线程可以各自运行自己的事件循环」。`Task.get_stack()` / `print_stack()` 可打印挂起协程的栈。

## 5 并发组合

**Q21. `gather` 的结果顺序是什么？**

标准答案：「如果所有可等待对象都成功完成，结果是返回值的聚合列表。结果值的顺序对应 aws 中可等待对象的顺序。」HOWTO：「按传入顺序返回它们的结果，而不是按完成的顺序。」

追问：`gather` 里有协程对象会怎样？——「如果 aws 里的任何可等待对象是协程，它会被自动调度为 Task。」

**Q22. `gather` 里一个任务抛异常，其它任务会被取消吗？**

标准答案：不会（默认情况下）。「如果 `return_exceptions` 为 `False`（默认），第一个抛出的异常立即传播给等待 `gather()` 的任务。aws 序列中的其它可等待对象**不会被取消**，会继续运行。」「如果 `return_exceptions` 为 `True`，异常被当作与成功结果一样处理，聚合在结果列表里。」本机实测：`gather(boom(), ok())` 抛 `ValueError`，同时运行的另一个任务照常跑完；`return_exceptions=True` 时返回 `[ValueError('boom'), 'ok']`。

追问：想让失败时取消兄弟任务怎么办？——用 `TaskGroup`。文档原话：「`TaskGroup` 为调度嵌套的子任务提供了比 `gather` 更强的安全保证：如果一个任务（或子任务，即由任务调度的任务）抛出异常，`TaskGroup` 会取消其余被调度的任务，而 `gather` 不会。」

**Q23. `gather` 本身被取消，或者其中一个子任务被取消，分别会怎样？**

标准答案：「如果 `gather()` 被取消，所有已提交的（尚未完成的）可等待对象也被取消。」「如果 aws 序列中的任何 Task 或 Future 被取消，它被视为抛出了 `CancelledError`——此时 `gather()` 调用**不会**被取消。这是为了防止一个被提交的 Task / Future 的取消导致其它 Task / Future 被取消。」文档还有一条注解：`return_exceptions=False` 时，`gather` 因传播异常被标记完成后，再调 `gather.cancel()` 不会取消任何已提交的可等待对象。

追问：3.7 改了什么？——「如果 gather 本身被取消，取消会传播，与 `return_exceptions` 无关。」

**Q24. `TaskGroup` 怎么用？它保证什么？**

标准答案：`asyncio.TaskGroup`（3.11）：「一个持有任务组的异步上下文管理器。可以用 `create_task()` 向组里添加任务。上下文管理器退出时所有任务都会被等待。」失败语义：「组内任何一个任务首次因 `CancelledError` 以外的异常失败时，组内其余任务被取消。」「一旦所有任务结束，如果有任务因 `CancelledError` 以外的异常失败，这些异常被合并到一个 `ExceptionGroup` 或 `BaseExceptionGroup` 中抛出。」

```python
async def main():
    async with asyncio.TaskGroup() as tg:
        task1 = tg.create_task(some_coro(...))
        task2 = tg.create_task(another_coro(...))
    print(f"Both tasks have completed now: {task1.result()}, {task2.result()}")
```

追问：`async with` 的体本身抛异常呢？——「这被视为与其中一个任务失败一样：其余任务被取消并等待，非取消异常被分组成异常组抛出。传入 `__aexit__()` 的异常，除非是 `CancelledError`，也包含在异常组里。」

**Q25. `TaskGroup` 对 `KeyboardInterrupt` 和 `SystemExit` 怎么处理？**

标准答案：「两个基异常被特殊对待：任何任务因 `KeyboardInterrupt` 或 `SystemExit` 失败，任务组仍会取消并等待其余任务，但随后重新抛出最初的 `KeyboardInterrupt` / `SystemExit`，而不是 `ExceptionGroup` 或 `BaseExceptionGroup`。」3.15 起对 `async with` 体还有一个特例：若体抛 `GeneratorExit` 且没有其它任务异常要报告，`GeneratorExit` 被重新抛出。

**Q26. `TaskGroup.cancel()` 是什么？**

标准答案：3.15 新增。「取消任务组。这是任务组生命期的一次非异常的提前退出——在组的目标已达成或其服务不再需要时很有用。组内任何尚未完成的任务以及组的父（体）都会被调用 `cancel()`。任务组上下文管理器会在**不**抛出 `CancelledError` 的情况下退出。」「幂等，可以在任务组退出后调用。」如果还没进组就调用，「进入时组会被取消」——这让一段代码能把一个未使用的 `TaskGroup` 实例传给另一段代码，从而获得取消其中一切的能力。

追问：3.13 改了什么？——「改善了同时发生的内部与外部取消的处理，并正确保留取消计数。」

**Q27. `wait` 和 `as_completed` 与 `gather` 的区别？**

标准答案：`wait(aws, *, timeout, return_when)` 返回 `(done, pending)` 两个集合，「注意这个函数不抛 `TimeoutError`。超时发生时未完成的 Future / Task 只是出现在第二个集合里。」「与 `wait_for()` 不同，`wait()` 在超时时不会取消 future。如果 `wait()` 被取消，aws 中的 future 不会被取消并继续运行。」3.11 起禁止直接传协程对象。`as_completed(aws)`「返回的对象可以迭代以在可等待对象完成时获得结果」；3.13 起既可作异步迭代器（产出原始 Task / Future）也可作普通迭代器（产出一个可等待的协程）；「不取消运行所提供可等待对象的任务」。

追问：`wait` 的 `return_when` 有哪些？——`FIRST_COMPLETED`、`FIRST_EXCEPTION`（「如果没有 future 抛异常则等价于 `ALL_COMPLETED`」）、`ALL_COMPLETED`。

**Q28. 什么是结构化并发？asyncio 里怎么体现？**

标准答案：结构化并发指并发任务的生命期被限定在一个明确的作用域里，作用域退出时保证所有子任务都结束、异常不会丢失。asyncio 的 `TaskGroup` 是官方实现：`async with` 退出时等待所有任务，任一失败取消其余并以 `ExceptionGroup` 报告；文档称它「利用结构化并发……允许以强安全保证等待一组相关任务」。Java 侧的对应物是预览中的 `StructuredTaskScope`（《Java 并发核心机制》§12.2）。

追问：`asyncio.timeout()` 也算吗？——它和 `TaskGroup` 一样「内部用取消实现」，靠 `Task.uncancel()` 把取消隔离在结构化块内，文档把它们并称为「启用结构化并发的 asyncio 组件」。

## 6 取消与超时

**Q29. `Task.cancel()` 做了什么？它保证任务一定被取消吗？**

标准答案：「请求取消 Task。如果 Task 已完成或已取消，返回 `False`，否则返回 `True`。该方法安排在事件循环的下一个周期向被包装的协程抛入 `CancelledError`。」「如果被取消的 Task 正在等待一个类 future 对象，那个被等待的对象也会被取消。这种取消沿整条被等待对象的链传播。」不保证：「与 `Future.cancel()` 不同，`Task.cancel()` 不保证 Task 会被取消，尽管完全抑制取消并不常见且被强烈反对。」

追问：怎么判断任务真的被取消了？——`task.cancelled()`「当用 `cancel()` 请求取消、且被包装的协程传播了抛入它的 `CancelledError` 时」为 `True`；`task.cancelling()` 返回待处理的取消请求数。

**Q30. 取消在协程的哪个位置生效？**

标准答案：只在挂起点。HOWTO：「由于异常在 `await` 处抛出，任务只能在它挂起的地方被取消，两次挂起之间的代码永远不会被取消打断。」机制上「用 `throw()` 而不是 `send()`」把 `CancelledError` 抛进协程。「异常穿过等待中的协程，所以 `try … finally` 块和上下文管理器能够清理。清理之后，协程应该重新抛出 `CancelledError` 而不是吞掉它。」

追问：一个不 `await` 的紧循环能被取消吗？——不能，这正是 Ctrl-C 处理里「第二次 Ctrl-C 立即抛出 `KeyboardInterrupt`，不再取消主任务」的原因。

**Q31. `CancelledError` 为什么是 `BaseException`？捕获后该怎么办？**

标准答案：异常文档：「3.8 起 `CancelledError` 现在是 `BaseException` 的子类，而不是 `Exception`。」「这个异常可以被捕获以在 asyncio Task 被取消时执行自定义操作。在几乎所有情况下该异常必须被重新抛出。」任务文档：「`CancelledError` 直接继承 `BaseException`，所以大多数代码不需要感知它」——`except Exception` 不会误吞取消。任务文档进一步说：「启用结构化并发的 asyncio 组件，如 `TaskGroup` 和 `timeout()`，内部用取消实现，如果协程吞掉 `CancelledError` 可能行为异常。」

追问：真的想抑制取消怎么办？——「除了捕获异常还需要调用 `Task.uncancel()`」。

**Q32. `uncancel()` 和 `cancelling()` 是做什么的？**

标准答案：`uncancel()`（3.11）「递减该 Task 的取消请求数，返回剩余的取消请求数。这个方法由 asyncio 内部使用，不期望终端用户代码使用。」用途是隔离取消：超时块内的代码可能被取消，「块外的 `unrelated_code()` 即使超时也应继续运行。这是用 `uncancel()` 实现的。`TaskGroup` 上下文管理器以类似方式使用 `uncancel()`。」3.13 起「递减到零时撤销待处理的取消请求」。`cancelling()`「返回该 Task 待处理的取消请求数，即 `cancel()` 调用次数减去 `uncancel()` 调用次数」。

追问：任务组怎么用它？——「任务组保留 `Task.cancelling()` 报告的取消计数」，以区分自己用来唤醒 `__aexit__()` 的内部取消与外部对宿主任务的取消。

**Q33. `asyncio.timeout` 怎么用？`TimeoutError` 能在块内捕获吗？**

标准答案：不能。「如果 `long_running_task` 超过 10 秒才完成，上下文管理器会取消当前任务并在内部处理由此产生的 `CancelledError`，把它转换成可以捕获处理的 `TimeoutError`。」「`timeout()` 上下文管理器正是把 `CancelledError` 转换成 `TimeoutError` 的东西，这意味着 `TimeoutError` 只能在上下文管理器**之外**被捕获。」3.11 加入；`delay` 可以是 `None`（不限时）；返回的 `Timeout` 对象可用 `reschedule()` 改截止时间、`when()` 读截止时间、`expired()` 判断是否过期；「超时上下文管理器可以安全嵌套」。

追问：为什么要在块外？——因为块内的 `CancelledError` 被 `__aexit__` 消费并转换，离开块时才以 `TimeoutError` 抛出。

**Q34. `wait_for` 和 `timeout` 的区别？**

标准答案：`wait_for(aw, timeout)`：「等待 aw 在超时内完成。如果发生超时，它取消 aw 并抛出 `TimeoutError`。为防止 aw 被取消，用 `shield()` 包装它。该函数会等待直到 future 真正被取消，所以总等待时间可能超过 timeout。如果取消期间发生异常，异常被传播。」版本变化：3.7 起等待真正取消；3.11 起抛内建 `TimeoutError`；3.12 起「用 `asyncio.timeout()` 实现，`timeout` 为正时传给 aw 的协程不再被包装成 Task」。`timeout` 是上下文管理器，适合包裹一段代码；`wait_for` 是函数，适合等单个可等待对象。

追问：`asyncio.TimeoutError` 和内建 `TimeoutError`？——「3.11 起这个类成为 `TimeoutError` 的别名」，本机实测 `asyncio.TimeoutError is TimeoutError`。

**Q35. `shield` 保护的是什么？调用方会被取消吗？**

标准答案：「如果包含它的协程被取消，运行 `something()` 的 Task **不会**被取消。从 `something()` 的角度看，取消没有发生。虽然它的调用方仍被取消，所以 `await` 表达式仍抛出 `CancelledError`。」「如果 `something()` 通过其它方式（即从它自身内部）被取消，那也会取消 `shield()`。」「如果想完全忽略取消（不推荐），`shield()` 应与 `try/except` 子句结合。」本机实测：`wait_for(shield(task), 0.1)` 超时后 `task.done()` 仍为 `False`，之后能 `await` 到结果。

追问：`shield` 传协程会怎样？——「如果 aw 是协程，它被自动调度为 Task」，同样有「保存引用」的问题。

## 7 阻塞、线程与进程

**Q36. 在协程里调用 `time.sleep(1)` 会怎样？**

标准答案：阻塞整个事件循环 1 秒。HOWTO：「由于事件循环是协作式调度器，一个不挂起的任务会阻塞事件循环。它运行期间，没有其它任务被执行、没有定时器触发、没有 I/O 被处理。」开发文档：「阻塞代码，无论是 CPU 密集型还是 I/O 密集型，都不应从事件循环线程直接调用。例如，如果一个函数执行 1 秒的 CPU 密集计算，所有并发的 asyncio Task 与 I/O 操作都会被延迟 1 秒。」本机实测：`time.sleep(0.3)` 期间每 0.1 秒的心跳停了；改成 `await asyncio.to_thread(time.sleep, 0.3)` 后心跳照常。

追问：怎么发现这类问题？——调试模式。「耗时超过 100 毫秒的回调会被记录」，`loop.slow_callback_duration` 可调阈值；开启方式有 `PYTHONASYNCIODEBUG=1`、Python 开发模式、`asyncio.run(debug=True)`、`loop.set_debug()`。

**Q37. `asyncio.to_thread` 做什么？GIL 对它有什么影响？**

标准答案：「在单独的线程中异步运行函数 func。」「当前的 `contextvars.Context` 会被传播，允许在单独的线程中访问来自事件循环线程的上下文变量。」「主要用于执行 I/O 密集型的函数 / 方法，它们若在主线程运行会阻塞事件循环。」3.9 加入。GIL：「启用 GIL 时，两个线程轮流运行 Python 代码，运行 CPU 密集型函数的线程会拖慢事件循环。当函数处于释放 GIL 的调用中时（长时间的原生代码调用通常会释放），事件循环不会被拖慢。在 free-threaded 构建中禁用 GIL 时，两个线程不必轮流，多个 CPU 密集型函数可以与事件循环并行推进。」

追问：CPU 密集型任务该用什么？——`loop.run_in_executor()` 配合 `InterpreterPoolExecutor` 或 `ProcessPoolExecutor`；HOWTO：「全局解释器锁限制了 Python 代码跨线程的真正并行执行……即使任务被卸载，它们仍要争抢 GIL。」

**Q38. 怎么从另一个线程把协程提交给事件循环？**

标准答案：`asyncio.run_coroutine_threadsafe(coro, loop)`：「把协程提交到给定的事件循环。线程安全。返回一个 `concurrent.futures.Future` 以从另一个 OS 线程等待结果。这个函数旨在从不同于事件循环所在线程的另一个 OS 线程调用。」回调则用 `loop.call_soon_threadsafe()`。HOWTO：「事件循环及其 future 与 task 不是线程安全的，应只在运行事件循环的线程里使用。」

追问：能从另一个进程调度吗？——「目前没有办法直接从另一个进程调度协程或回调」；可以用子进程 API 或 `run_in_executor(ProcessPoolExecutor)`。

**Q39. 事件循环和线程的关系是什么？每个线程能有几个循环？**

标准答案：开发文档：「事件循环在一个线程（通常主线程）里运行，并在该线程里执行所有回调与 Task。当一个 Task 在事件循环里运行时，没有其它 Task 能在同一线程里运行。当 Task 执行 `await` 表达式时，运行中的 Task 被挂起，事件循环执行下一个 Task。」HOWTO：「每个线程一次只能运行一个事件循环」，asyncio 为每个运行循环的线程记录三类状态：当前循环、任务集合、当前任务。「多个线程可以各自运行自己的事件循环，每个线程只看到自己的状态。」`asyncio.run()` 说明：「不能在同一线程中已有另一个 asyncio 事件循环运行时被调用。」

追问：多线程各自 `asyncio.run()` 行不行？——本机 HOWTO 的例子就是这么做的（三个线程各跑一个循环，各有一个任务）；但 GIL 阻止多个循环真正并行，free-threaded 构建才可以。

**Q40. 调试模式能帮你发现什么？**

标准答案：「许多非线程安全的 asyncio API（如 `loop.call_soon()` 与 `loop.call_at()`）在从错误线程调用时抛异常；I/O 选择器的执行时间若过长会被记录；耗时超过 100 毫秒的回调会被记录。」此外，从未等待的协程和从未取回的异常都会附带创建处的回溯。HOWTO 的心跳例子就是用 `asyncio.run(main(), debug=True)` 定位到 `time.sleep` 的。

追问：日志去哪了？——「asyncio 使用 `logging` 模块，所有日志通过 `"asyncio"` 记录器执行。默认日志级别是 `logging.INFO`。」「网络日志可能阻塞事件循环。建议用单独的线程处理日志或使用非阻塞 I/O。」

## 8 同步原语与队列

**Q41. asyncio 的锁和 `threading.Lock` 有什么区别？**

标准答案：两条官方警告：「asyncio 原语不是线程安全的，因此不应把它们用于 OS 线程同步（那应该用 `threading`）；这些原语的方法不接受 `timeout` 参数；要带超时地执行操作，用 `asyncio.wait_for()` 函数。」用法上「首选用法是 `async with` 语句」，等价于 `await lock.acquire()` + `try/finally: lock.release()`。`Lock` 的获取是公平的：「继续执行的协程将是最早开始等待该锁的协程。」

追问：`Semaphore` 和 `BoundedSemaphore`？——「与 `BoundedSemaphore` 不同，`Semaphore` 允许 `release()` 调用多于 `acquire()` 调用」；`BoundedSemaphore`「在 `release()` 使内部计数器超过初始值时抛出 `ValueError`」。

**Q42. `Condition.wait()` 有什么坑？**

标准答案：「注意任务**可能**从此调用中虚假返回，所以调用方应总是重新检查状态并准备再次 `wait()`。因此，你可能更愿意使用 `wait_for()`。」`Condition.wait()` 会「释放底层锁，然后阻塞直到被 `notify()` 或 `notify_all()` 唤醒。一旦唤醒，Condition 重新获取锁，方法返回 `True`」；调用 `wait()` 时必须已持有锁，否则 `RuntimeError`。

追问：`Barrier` 是哪个版本加的？——3.11。「允许阻塞直到 _parties_ 个任务在等待」；`wait()` 返回 0 到 parties-1 的整数「可用于选择一个任务做特殊清理工作」。

**Q43. `asyncio.Queue` 和 `queue.Queue` 的区别？**

标准答案：「asyncio 队列被设计为与 `queue` 模块的类类似。虽然 asyncio 队列**不是线程安全的**，它们专门为在 async/await 代码中使用而设计。注意 asyncio 队列的方法没有 `timeout` 参数；要用超时做队列操作，使用 `asyncio.wait_for()`。」「与标准库线程 `queue` 不同，队列的大小总是已知的，可以通过 `qsize()` 返回。」「如果 `maxsize` 小于等于零，队列大小无限。」

追问：`join()` 和 `task_done()` 怎么配合？——`join()`「阻塞直到队列中所有项都已被接收并处理。未完成任务计数在每次向队列添加项时增加；每当消费者协程调用 `task_done()` 表示该项已被取走且其上的所有工作已完成时减少。计数降到零时 `join()` 解除阻塞。」`task_done()` 调用多于放入的项抛 `ValueError`。

**Q44. 怎么优雅地关闭一个工作队列？**

标准答案：`Queue.shutdown(immediate=False)`（3.13）：「让 Queue 实例进入关闭模式。队列不能再增长。之后的 `put()` 抛 `QueueShutDown`。」「如果 `immediate` 为假（默认），队列可以正常收尾：用 `get()` 取出已加载的任务；对每个剩余任务调用 `task_done()`，挂起的 `join()` 会正常解除阻塞。队列空后，之后的 `get()` 抛 `QueueShutDown`。」「如果 `immediate` 为真，队列立即终止……对 `join()` 使用 `immediate` 要谨慎：即使没有对任务做任何工作它也会解除 join，违反了 join 的通常不变量。」

追问：文档里的经典 worker 模式怎么结束？——`await queue.join()` 等全部处理完，再对每个 worker `task.cancel()`，最后 `await asyncio.gather(*tasks, return_exceptions=True)`。

**Q45. `PriorityQueue` 和 `LifoQueue` 的顺序？**

标准答案：`PriorityQueue`「按优先级顺序（最小优先）检索条目。条目通常是 `(priority_number, data)` 形式的元组」；`LifoQueue`「检索最近添加的条目（后进先出）」。

## 9 异步迭代器与异步上下文管理器

**Q46. `async for` 和 `async with` 各要求对象实现什么？**

标准答案：语言参考：「异步可迭代对象提供 `__aiter__` 方法，直接返回一个异步迭代器，后者可以在 `__anext__` 方法里调用异步代码。」「异步上下文管理器是能够在 enter 与 exit 方法中挂起执行的上下文管理器」，即 `__aenter__()` / `__aexit__()` 可以 `await`。两者在协程函数外使用都是 `SyntaxError`。内建的 `aiter()` / `anext()`（3.10）是异步版的 `iter()` / `next()`。

追问：`async for` 的等价展开？——`iter = ITER.__aiter__()`，循环 `await iter.__anext__()`，捕获 `StopAsyncIteration` 结束。

**Q47. 异步生成器有哪三条最佳实践？**

标准答案：开发文档：一，「建议手动关闭异步生成器」——提前退出时它的异步清理「可能在意外的上下文中运行」，用 `aclose()` 或 `contextlib.aclosing()`；二，「建议只在事件循环创建之后再创建异步生成器」——循环靠 `sys.set_asyncgen_hooks()` 登记活跃生成器，「如果迭代在事件循环创建前开始，事件循环将无法把生成器加入其活跃列表」；三，「避免并发迭代与关闭同一个生成器」——「可能导致异步生成器状态不一致并引发错误」，实测报 `RuntimeError: anext(): asynchronous generator is already running`。

追问：协程能用 `yield` 挂起自己吗？——不能，「那会使它变成异步生成器」；协程只能 `await` 一个 `__await__()` 里会 `yield` 的对象。

**Q48. `asyncio.run()` 会帮你关闭异步生成器吗？**

标准答案：会。`asyncio.run()` 的说明：「负责管理 asyncio 事件循环、完成异步生成器以及关闭执行器。」事件循环的 `shutdown_asyncgens()` 文档也说「使用 `asyncio.run()` 时不需要调用这个函数」。

追问：手动管理循环时呢？——`try: loop.run_forever() finally: loop.run_until_complete(loop.shutdown_asyncgens()); loop.close()`。

## 10 版本坐标与对照

**Q49. 本章涉及的 API 分别在哪个版本加入？**

标准答案：

| API / 特性 | 版本 |
|---|---|
| `async` / `await` 语法、`async for` / `async with` | 3.5（3.7 起成为真正的关键字） |
| `asyncio.run()` | 3.7（3.12 加 `loop_factory`，3.14 参数可为任何可等待对象） |
| `asyncio.get_running_loop()` / `create_task()` / `current_task()` / `all_tasks()` | 3.7 |
| `CancelledError` 改为继承 `BaseException` | 3.8 |
| `asyncio.to_thread()` | 3.9 |
| `aiter()` / `anext()` | 3.10 |
| `asyncio.Runner`、`TaskGroup`、`timeout()`、`timeout_at()`、`Task.uncancel()` / `cancelling()`、`Barrier`、Ctrl-C 处理 | 3.11 |
| `eager_task_factory`、`Task(eager_start=...)` | 3.12 |
| `Task.uncancel()` 到零时撤销待处理取消；`wait_for` 改用 `timeout` 实现 | 3.13（前者）/ 3.12（后者） |
| `create_task(eager_start=...)` | 3.14 |
| `TaskGroup.cancel()` | 3.15 |
| `get_event_loop()` 无当前循环时抛 `RuntimeError` | 3.14；策略系统 3.16 移除 |

**Q50. asyncio 和 Java 的虚拟线程有什么本质区别？**

标准答案：并发单元与调度方式不同。asyncio 的 Task 是单线程内的协程，「事件循环从不打断正在运行的任务」，阻塞调用会卡住整个循环；Java 的虚拟线程由 JVM 调度，「阻塞时自动卸载载体线程」（见《Java 并发核心机制》§12.1），阻塞只挂起自己。CPU 密集型任务在 asyncio 里必须卸载到线程、解释器或进程并受 GIL 限制；Java 里可以真正并行。结构化并发两边都有：`TaskGroup` 已是正式 API（3.11），`StructuredTaskScope` 在 Java 里仍是预览。

追问：取消机制的区别？——asyncio 是协作式，只在 `await` 处生效，`CancelledError` 是 `BaseException`；Java 是 `Thread.interrupt()` + `InterruptedException`，受检异常。

**Q51. 新代码该用 `gather` 还是 `TaskGroup`？**

标准答案：`TaskGroup`。任务文档：「`TaskGroup` 为调度嵌套的子任务提供了比 `gather` 更强的安全保证：如果一个任务（或子任务，即由任务调度的任务）抛出异常，`TaskGroup` 会取消其余被调度的任务，而 `gather` 不会。」`create_task` 的说明也称 `TaskGroup.create_task()` 是「利用结构化并发的新替代方案……允许以强安全保证等待一组相关任务」，并保留强引用、传播异常。`gather` 仍适合「结果按传入顺序排列」与「允许部分失败、用 `return_exceptions=True` 收集」的场景。

**Q52. 常见的三个 asyncio 错误是什么？**

标准答案：一，只调用协程函数不等待、不调度——只有一条 `RuntimeWarning`，函数体从未执行；二，在协程里直接调用阻塞函数——所有任务、定时器、I/O 一起停摆；三，`create_task` 后不保存引用——「事件循环只保留对任务的弱引用」，任务可能中途被垃圾回收，异常也永远不会被取回。

追问：还有一个隐蔽的？——以为 `async def` 里的代码自动并发：顺序 `await` 两个协程仍是顺序执行，并发来自 `gather` / `TaskGroup` / `create_task`。

**Q53. 面试官问「asyncio 为什么快」，怎么三句话说清？**

标准答案：第一句：它不快在每个任务本身，而快在「等待时不占资源」——等待中的任务「只是一个被挂起的协程加上注册在 Future 上的一个回调」，不占 CPU、不占线程栈，成千上万个并发连接只靠一个线程和一次 `epoll` 等待承接；第二句：并发来自任务在 `await` 处主动让出，三个各需 2、1、3 秒的 I/O 用 `gather` 只要 3 秒；第三句：代价是协作式——任何不让出的同步代码都会卡住所有人，所以阻塞 I/O 用 `to_thread`、CPU 密集用进程池，CPU 密集场景本来就不该用 asyncio。

## 实战复盘

> 本段由本人在真实面试后补充：记录被问到的题目、当时答不上来的点、以及需要回到学习笔记补强的位置。

（暂无。）
