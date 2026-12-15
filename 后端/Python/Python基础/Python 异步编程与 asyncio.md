---
uid: 2026-12-15-0003
title: Python 异步编程与 asyncio
type: concept
domain: 后端
stack: python
topic: 语言基础/异步编程
status: seed
created: 2026-12-15
updated: 2026-12-15
source:
  - 用户指派：《面试准备自检清单》阶段一 P0「异步编程：asyncio、事件循环、async / await」；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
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
  - "[[Python 基础语法与核心数据结构]]"
  - "[[Python 闭包与装饰器]]"
  - "[[Java 并发核心机制]]"
  - "[[Python 异步编程与 asyncio（面试题）]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/python
  - type/concept
  - status/seed
---

# Python 异步编程与 asyncio

asyncio 的定义只有一句话：「asyncio 是一个用 async/await 语法写**并发**代码的库。」它「通常非常适合 I/O 密集型与高层**结构化**网络代码」，也是「多个 Python 异步框架——高性能网络与 Web 服务器、数据库连接库、分布式任务队列——的基础」。

从 Java 过来的读者最容易把它类比成线程池，但两者几乎相反：asyncio 的所有任务都跑在**同一个线程**里，靠「任务在等待时主动让出」来并发；操作系统可以随时打断线程，事件循环却「从不打断正在运行的任务」。理解这条差异，是理解后面一切（为什么阻塞调用是致命的、为什么取消只在 `await` 处发生、为什么同步原语不是线程安全的）的前提。

本章按出版书籍章节的标准写。先讲清 asyncio 解决什么问题，再逐层展开：协程函数、协程对象与可等待对象；事件循环如何调度；`asyncio.run` 与 `Runner`；Task；并发组合（`gather`、`TaskGroup`、`wait`、`as_completed`）；取消与超时；同步原语与队列；阻塞调用、线程与进程；异步迭代器与异步上下文管理器；调试与常见错误；与 Java 并发的对照；最后是一个综合示例。基准版本是 Python 3.15 文档（3.15.3）；文中「本机实测」来自 CPython 3.14.10，官方文档与实测不一致的地方单独标注。

## 1 并发、单线程与 I/O 等待

### 1.1 顺序等待与并发等待

官方 HOWTO《How asyncio works》的开篇例子：三个页面各需 2、1、3 秒的下载，顺序执行要 6 秒，用 `gather` 并发只要 3 秒——「即最慢那个的时间」。关键句是：「`fetch("a", 2)` 到达它的 `await` 时，事件循环切换到 `fetch("b", 1)`；后者到达 `await` 时又切到 `fetch("c", 3)`。此时三个请求都已发出，三个下载都在同时等待。」本机实测（两页各等 0.2 与 0.1 秒）：顺序 0.30 秒，并发 0.20 秒；`gather` 返回的结果顺序「与传入顺序一致，而不是完成的顺序」。

```python
import asyncio
import time

async def fetch(name, delay):
    print(f"{name}: request sent")
    await asyncio.sleep(delay)      # 模拟等待网络
    print(f"{name}: response received")
    return f"<page {name}>"

async def main():
    start = time.perf_counter()
    pages = await asyncio.gather(
        fetch("a", 0.2),
        fetch("b", 0.1),
        fetch("c", 0.3),
    )
    print(pages)                    # 按传入顺序：['<page a>', '<page b>', '<page c>']
    print(f"took {time.perf_counter() - start:.1f}s")   # 本机实测约 0.3 秒

asyncio.run(main())
```

### 1.2 协作式调度：事件循环从不打断

HOWTO 的原话：「asyncio 用事件循环作为调度器，通过在非阻塞 I/O 操作期间切换任务来实现高效的 I/O 密集型并发。一个事件循环的所有任务都在**单个线程**里运行。当运行中的任务必须等待某样东西（比如网络响应）时，事件循环切换到另一个已就绪的任务。」紧接着是最重要的一句：「要理解事件循环是一个**协作式**调度器。操作系统可以随时打断一个线程去运行另一个，而事件循环从不打断正在运行的任务。任务一直运行到它通过等待某物而挂起，只有那时事件循环才能运行下一个任务。」

这决定了三条铁律：

- **一个任务不让出，整个循环就停**：任务里的同步计算、`time.sleep`、阻塞 I/O 都会让其它任务、定时器、I/O 处理全部延后（第 10 节）。
- **取消只在挂起点生效**：「由于异常在 `await` 处抛出，任务只能在它挂起的地方被取消，两次挂起之间的代码永远不会被取消打断」（第 7 节）。
- **并发不等于并行**：所有任务在一个线程里，CPU 密集型任务无法靠 asyncio 变快，要交给线程、解释器或进程（第 10 节）。

```mermaid
flowchart TD
    subgraph loop["事件循环的一次迭代"]
        s1["1. 计算等待 I/O 的超时<br/>就绪队列非空则为 0，否则到最近定时器的时间"]
        s2["2. 等待被监听的套接字就绪<br/>（epoll / kqueue / IOCP）<br/>——循环唯一会阻塞的地方"]
        s3["3. 把就绪套接字与到期定时器的回调加入就绪队列"]
        s4["4. 逐个执行就绪队列里的回调<br/>执行期间新调度的回调留到下一轮"]
    end
    s1 --> s2 --> s3 --> s4 --> s1
    state["循环维护的三类状态：就绪队列 / 定时器 / I/O"]
    state -.-> s1
    classDef step fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef note fill:#fef3c7,stroke:#d97706,color:#78350f
    class s1,s2,s3,s4 step
    class state note
```

HOWTO 把循环的一次迭代拆成四步：计算超时；等待套接字就绪至多这么久——「这是事件循环唯一会阻塞的地方，所以无事可做时线程睡在这里，不占任何 CPU 时间」；把就绪的回调加入就绪队列；逐个执行。调度用的状态只有三类：「就绪队列：可以执行的回调；定时器：将在稍后执行的回调，按到期时间排序；I/O：事件循环正在监听的文件描述符（主要是套接字）及它们可读写时要执行的回调。」另一个容易忽略的事实：「事件循环只执行回调——它们是普通函数——它对协程一无所知。」协程是跑在回调之上的，下一节解释怎么跑。

## 2 协程函数、协程对象与可等待对象

### 2.1 调用协程函数不执行函数体

语言参考：「用 `async def` 语法定义的函数总是协程函数，即使它们不包含 `await` 或 `async` 关键字。」「在协程函数体内使用 `yield from` 表达式是 `SyntaxError`。」HOWTO：「调用用 `async def` 定义的函数不会执行它的函数体。它返回一个**协程对象**，其中保存着函数的状态；函数体直到协程被启动才执行。」文档特别提醒「协程」一词有两个含义：「协程函数：一个 `async def` 函数；协程对象：调用协程函数返回的对象。」

```python
async def main():
    return 42

print(type(main()).__name__)     # coroutine：只是创建了对象，什么都没执行
```

### 2.2 三种可等待对象

任务文档：「如果一个对象可以在 `await` 表达式中使用，我们就说它是**可等待对象**。许多 asyncio API 被设计为接受可等待对象。主要有三类可等待对象：**协程**、**Task** 和 **Future**。」

- **协程**：被 `await` 时由调用方直接驱动。「`await inner()` 本身并没有挂起 `outer()`。等待一个协程会立即作为调用方的一部分运行它，类似于普通的函数调用。只有当最内层被等待的对象 yield 时，协程才被挂起。」
- **Task**：「用来并发地调度协程。」第 5 节展开。
- **Future**：「一个特殊的**低层**可等待对象，表示一个异步操作的**最终结果**。」「Future 对象本身不做任何工作，它只存储在别处完成的工作的结果。」「通常**没有必要**在应用层代码里创建 Future 对象」——它是给库作者桥接回调式代码用的。

`await` 的语言参考只有一个句子：「在可等待对象上挂起协程的执行。只能在协程函数内使用。」它怎么挂起、怎么恢复：HOWTO 用一个 `__await__` 里 `yield` 的最小例子演示——「协程不能直接用 `yield` 挂起自己，因为那会使它变成异步生成器，因此等待这样一个对象是协程挂起的唯一方式」；协程完成时「迭代器抛出 `StopIteration`，异常的 `value` 属性持有返回值」（数据模型）。数据模型还写明：「3.5.2 起，对一个协程 `await` 多次是 `RuntimeError`。」

### 2.3 两个最常见的错误

忘记 `await` 或忘记调度：

```python
async def test():
    print("never scheduled")

async def main():
    test()          # 只创建了协程对象，函数体不会执行

asyncio.run(main())
# test.py:7: RuntimeWarning: coroutine 'test' was never awaited
```

开发文档说得很清楚：「当一个协程函数被调用但没有被等待（例如 `coro()` 而不是 `await coro()`），或者协程没有用 `asyncio.create_task()` 调度，asyncio 会发出 `RuntimeWarning`。通常的修法是要么等待这个协程，要么调用 `asyncio.create_task()`。」调试模式下还会打印协程创建处的回溯。本机实测：对同一个协程对象第二次 `await` 抛 `RuntimeError`；`await 42` 抛 `TypeError: 'int' object can't be awaited`。

## 3 事件循环

### 3.1 它是什么

事件循环文档：「事件循环是每个 asyncio 应用的核心。事件循环运行异步任务与回调、执行网络 I/O 操作、运行子进程。应用开发者通常应该使用高层 asyncio 函数，比如 `asyncio.run()`，很少需要引用循环对象或调用它的方法。本节主要面向需要更精细控制事件循环行为的低层代码、库与框架作者。」

### 3.2 获取循环

- `asyncio.get_running_loop()`（3.7）：返回当前 OS 线程中正在运行的循环，「如果没有正在运行的事件循环则抛出 `RuntimeError`。这个函数只能在协程或回调中调用。」本机实测在循环外调用报 `no running event loop`。
- `asyncio.get_event_loop()`：行为复杂——「在协程或回调中调用时总是返回正在运行的循环；没有运行中的循环时返回 `get_event_loop_policy().get_event_loop()` 的结果」。「3.14 起：没有当前事件循环时抛出 `RuntimeError`。」文档建议「在协程与回调中优先使用 `get_running_loop()`」，并考虑「用更高层的 `asyncio.run()` 代替手动创建与关闭循环」。
- 策略系统（policy）：「asyncio 策略系统已弃用，将在 Python 3.16 移除；从那时起需要一个显式的 `loop_factory` 来配置事件循环。」新代码不应再碰 `set_event_loop_policy`。

### 3.3 低层调度 API

| API | 作用（文档原话） |
|---|---|
| `loop.run_until_complete(future)` | 「运行直到 future 完成」；协程对象会被隐式包装成 Task |
| `loop.run_forever()` | 「运行事件循环直到 `stop()` 被调用」 |
| `loop.call_soon(callback, *args)` | 「在下一次事件循环迭代时调度回调」；「回调按注册顺序调用，每个回调恰好调用一次」；**不是线程安全的** |
| `loop.call_soon_threadsafe(...)` | 「从另一个线程调度回调时**必须**使用它，因为 `call_soon()` 不是线程安全的」 |
| `loop.call_later(delay, cb)` / `call_at(when, cb)` | 延迟 / 绝对时间调度；「为了性能，调度的回调可能提前最多一个时钟分辨率执行」 |
| `loop.time()` | 「按事件循环内部的单调时钟返回当前时间」 |
| `loop.create_task(coro)` | 「调度协程的执行，返回 Task 对象」 |
| `loop.run_in_executor(executor, func, *args)` | 在线程池 / 解释器池 / 进程池里执行阻塞代码（第 10 节） |

HOWTO 演示了纯回调用法：`call_soon(print, "first")`、`call_soon(print, "second")`、`call_later(0.2, print, "third")`，输出 `first second third (timer)`——「事件循环只执行回调，它对协程一无所知」。

### 3.4 协程是怎么跑在循环上的

HOWTO 用一个 25 行的 `MiniTask` 讲清机制：「Task 包装一个协程并在事件循环上运行它。协程一次运行一步，一步即运行协程直到它挂起。」

1. 创建时用 `loop.call_soon(self.step)` 调度第一步；
2. `step` 调用 `coro.send(None)`，协程运行到 `await asyncio.sleep(0.5)`——`sleep` 内部创建一个 Future、用定时器设置它的结果、然后等待它；这个 Future 被 yield 出来，由 `send` 返回；
3. `step` 把自己注册为该 Future 的完成回调，然后返回事件循环。协程现在挂起了，「任务不在就绪队列里，所以直到 Future 完成前不会再次执行」；
4. 定时器到期，设置 Future 的结果，这会把 `step` 再次调度；
5. 事件循环调用 `step`，协程从 `await` 之后继续。

「因此任务之间的切换只是一个任务的 `step` 返回事件循环、事件循环调用就绪队列里的下一个回调。等待中的任务不使用任何 CPU 时间，它只是一个被挂起的协程加上注册在 Future 上的一个回调。」

```mermaid
sequenceDiagram
    participant L as 事件循环
    participant T as Task
    participant C as 协程
    participant F as Future
    L->>T: call_soon(step)
    T->>C: send(None)
    C->>C: 运行到 await asyncio.sleep(0.5)
    C->>F: 创建 Future，注册定时器
    C-->>T: yield Future（协程挂起）
    T->>F: add_done_callback(step)
    T-->>L: step 返回，循环去跑别的回调
    Note over L: 等待 I/O / 定时器（唯一阻塞点）
    F-->>T: 定时器到期，set_result → 调度 step
    L->>T: call_soon(step)
    T->>C: send(None)
    C->>C: 从 await 之后继续
    C-->>T: StopIteration(value)
    T-->>L: 任务完成，结果可取
```

## 4 运行 asyncio 程序：`asyncio.run` 与 `Runner`

### 4.1 `asyncio.run`

3.15 文档把它放在独立的「Runners」页：「在 asyncio 事件循环中执行 coro 并返回结果。参数可以是任何可等待对象。这个函数运行该可等待对象，负责管理 asyncio 事件循环、**完成异步生成器**以及**关闭执行器**。这个函数不能在同一线程中已有另一个 asyncio 事件循环运行时被调用。」「这个函数应当用作 asyncio 程序的主入口点，理想情况下只调用一次。」执行器「有 5 分钟的超时时间来关闭；若未在该时间内完成，发出警告并关闭执行器。」3.7 加入；3.12 加 `loop_factory`；3.14 起参数可以是任何可等待对象。

本机实测：在运行中的循环里再调 `asyncio.run()` 抛 `RuntimeError: asyncio.run() cannot be called from a running event loop`。

### 4.2 `asyncio.Runner`

「一个上下文管理器，简化**同一上下文**中的**多次**异步函数调用。有时几个顶层异步函数应该在同一个事件循环和 `contextvars.Context` 中被调用。」3.11 加入；「`Runner` 使用惰性初始化策略，其构造函数不初始化底层的低层结构。内嵌的 loop 与 context 在进入 `with` 体或首次调用 `run()` / `get_loop()` 时创建。」`run(coro, *, context=None)`「在嵌入的事件循环中执行 coro……如果是协程，会被包装成 Task」。本机实测：`with asyncio.Runner() as runner: runner.run(...)` 连续两次运行返回 `1 2`。

### 4.3 Ctrl-C 怎么处理

「处理键盘中断」一节（3.11）：默认情况下 `SIGINT` 在主线程抛 `KeyboardInterrupt`，「但这对 asyncio 不起作用，因为它会打断 asyncio 内部并可能让程序挂住无法退出。」于是 `Runner.run()` 「在执行任何用户代码之前安装一个自定义的 `SIGINT` 处理器」，Ctrl-C 时「通过调用 `Task.cancel()` 取消主任务，这在主任务内抛出 `CancelledError`。这会让 Python 栈展开，`try/except` 与 `try/finally` 块可以用来清理资源。主任务被取消后，`Runner.run()` 抛出 `KeyboardInterrupt`。」如果用户写了一个无法被取消的紧循环，「紧接着的第二次 Ctrl-C 会立即抛出 `KeyboardInterrupt`，不再取消主任务」。

## 5 Task：把协程交给事件循环

### 5.1 Task 是什么

任务文档：「一个运行 Python 协程的类 Future 对象。**不是线程安全的**。Task 用于在事件循环中运行协程。如果协程在一个 Future 上等待，Task 挂起协程的执行并等待 Future 完成；Future 完成后，被包装的协程恢复执行。事件循环使用协作式调度：一个事件循环一次运行一个 Task。当 Task 等待 Future 完成时，事件循环运行其它 Task、回调或执行 I/O 操作。」「Task 继承了 Future 的所有 API，除了 `set_result()` 与 `set_exception()`。」「强烈不建议手动实例化 Task」，用 `asyncio.create_task()`、`TaskGroup.create_task()` 或低层的 `loop.create_task()`。

### 5.2 `create_task` 只调度、不运行

`asyncio.create_task(coro, *, name=None, context=None, eager_start=None)`（3.7；`name` 3.8；`context` 3.11；`eager_start` 3.14）：「把 coro 包装成 Task 并调度其执行，返回 Task 对象。」「Task 在 `get_running_loop()` 返回的循环里执行，如果当前线程没有运行中的循环则抛出 `RuntimeError`。」

HOWTO 的例子说明「调度」不等于「运行」：

```python
async def child(name):
    print(f"{name}: running")

async def main():
    task = asyncio.create_task(child("task"))
    print("main: created the task")
    await child("coroutine")
    print("main: awaited the coroutine")
    await task
    print("main: awaited the task")

asyncio.run(main())
# main: created the task
# coroutine: running          ← 先于 task
# main: awaited the coroutine
# task: running
# main: awaited the task
```

「Task 先被创建，但它在协程之后运行。`create_task()` 只是调度了任务，在 `main()` 挂起之前它无法开始执行。`await child("coroutine")` 作为当前任务的一部分立即运行该协程；由于它里面没有挂起点，事件循环没机会运行，被调度的任务只能等着。`await task` 等待一个尚未完成的 future，于是 `main()` 被挂起，事件循环才去执行那个任务。」由此得出一条推论：「任务不一定在每个 `await` 处都挂起。等待一个不挂起的协程，或一个已完成的 future，会直接继续而不返回事件循环。如果长循环需要让其它任务运行，可以用 `await asyncio.sleep(0)`，它会挂起当前任务并在事件循环的下一轮恢复它。」

### 5.3 必须保存 Task 的引用

`create_task` 文档里加粗的「重要」提示：「保存这个函数结果的引用，避免任务在执行中途消失。事件循环只保留对任务的**弱引用**。没有在别处被引用的任务可能在任何时候被垃圾回收，甚至还没完成。对于可靠的『发后不管』后台任务，把它们收集到一个集合里：」

```python
background_tasks = set()

for i in range(10):
    task = asyncio.create_task(some_coro(param=i))
    background_tasks.add(task)                   # 强引用
    task.add_done_callback(background_tasks.discard)   # 完成后自动移除
```

文档接着指出这种做法的局限：「它从不等待这些任务，所以如果某个任务失败，它的异常永远不会被取回，asyncio 会在任务被垃圾回收时记录一条『Task exception was never retrieved』消息。要避免这一点，使用 `asyncio.TaskGroup`，它保留对每个任务的强引用、等待它们并传播它们的异常。」

### 5.4 急切任务工厂（3.12）

`asyncio.eager_task_factory`：「使用这个工厂时（通过 `loop.set_task_factory(asyncio.eager_task_factory)`），协程在 `Task` 构造期间**同步**开始执行。只有在阻塞时任务才被调度到事件循环上。对于采用缓存或记忆化、能避免实际 I/O 的协程，这是一种性能提升。」文档同时警告：「协程的立即执行是一次**语义变化**。如果协程返回或抛出，任务永远不会被调度到事件循环。这可能给现有应用带来行为变化，例如任务执行顺序很可能改变。」

本机实测（3.14）：默认工厂下 `create_task` 后立即检查 `task.done()` 为 `False`，顺序是 `['after-create', 'task']`；设置急切工厂后同一个任务在 `create_task` 返回时已完成，顺序变成 `['task', 'after-create']`。要用它，在协程里 `asyncio.get_running_loop().set_task_factory(asyncio.eager_task_factory)`，或通过 `loop_factory` 创建一个预设了任务工厂的循环——`eager_task_factory` 本身是任务工厂，不能直接传给 `asyncio.run(loop_factory=...)`（本机实测会报参数缺失）。

## 6 并发组合：`gather`、`TaskGroup`、`wait`、`as_completed`

### 6.1 `gather`

`asyncio.gather(*aws, return_exceptions=False)`：「并发地运行 aws 序列中的可等待对象。如果 aws 里的任何可等待对象是协程，它会被自动调度为 Task。如果所有可等待对象都成功完成，结果是返回值的聚合列表。结果值的顺序对应 aws 中可等待对象的顺序。」

异常语义是最容易答错的地方：

- 「如果 `return_exceptions` 为 `False`（默认），第一个抛出的异常立即传播给等待 `gather()` 的任务。aws 序列中的**其它可等待对象不会被取消**，会继续运行。」
- 「如果 `return_exceptions` 为 `True`，异常被当作与成功结果一样处理，聚合在结果列表里。」
- 「如果 `gather()` 被取消，所有已提交的（尚未完成的）可等待对象也被取消。」
- 「如果 aws 序列中的任何 Task 或 Future 被取消，它被视为抛出了 `CancelledError`——此时 `gather()` 调用**不会**被取消。这是为了防止一个被提交的 Task / Future 的取消导致其它 Task / Future 被取消。」

本机实测：`gather(boom(), ok())` 抛出 `ValueError`，但同时运行的另一个任务照常跑完；`gather(boom(), ok(), return_exceptions=True)` 返回 `[ValueError('boom'), 'ok']`。

### 6.2 `TaskGroup`：结构化并发

`asyncio.TaskGroup`（3.11）：「一个持有任务组的异步上下文管理器。可以用 `create_task()` 向组里添加任务。**上下文管理器退出时所有任务都会被等待。**」

```python
async def main():
    async with asyncio.TaskGroup() as tg:
        task1 = tg.create_task(some_coro(...))
        task2 = tg.create_task(another_coro(...))
    print(f"Both tasks have completed now: {task1.result()}, {task2.result()}")
```

失败语义：「组内任何一个任务首次因 `CancelledError` 以外的异常失败时，组内其余任务被取消。此时不能再添加任务。如果 `async with` 语句的体仍然活跃，直接包含 `async with` 语句的那个任务也被取消；由此产生的 `CancelledError` 会中断一个 `await`，但不会从 `async with` 语句冒出去。」「一旦所有任务结束，如果有任务因 `CancelledError` 以外的异常失败，这些异常被合并到一个 `ExceptionGroup` 或 `BaseExceptionGroup` 中抛出。」「两个基异常被特殊对待：任何任务因 `KeyboardInterrupt` 或 `SystemExit` 失败，任务组仍会取消并等待其余任务，但随后重新抛出最初的 `KeyboardInterrupt` / `SystemExit`，而不是异常组。」

`TaskGroup.cancel()`（**3.15 新增**）：「取消任务组。这是任务组生命期的一次非异常的提前退出——在组的目标已达成或其服务不再需要时很有用。组内任何尚未完成的任务以及组的父（体）都会被调用 `cancel()`。任务组上下文管理器会在**不**抛出 `CancelledError` 的情况下退出。」「幂等，可以在任务组退出后调用。」

文档对 `gather` 与 `TaskGroup` 的取舍有一句总结：「`TaskGroup` 为调度嵌套的子任务提供了比 `gather` 更强的安全保证：如果一个任务（或子任务，即由任务调度的任务）抛出异常，`TaskGroup` 会取消其余被调度的任务，而 `gather` 不会。」

本机实测：任务组里一个任务抛 `ValueError`，另一个任务被取消（打印 `victim cancelled`），`except* ValueError as eg` 捕获到 `eg.exceptions == (ValueError('boom'),)`。

### 6.3 `wait` 与 `as_completed`

`asyncio.wait(aws, *, timeout=None, return_when=ALL_COMPLETED)`：「并发运行 aws 中的 Future 与 Task 实例并阻塞直到 `return_when` 指定的条件。返回两个集合：`(done, pending)`。」`return_when` 取 `FIRST_COMPLETED`、`FIRST_EXCEPTION`、`ALL_COMPLETED`。「注意这个函数不抛 `TimeoutError`。超时发生时未完成的 Future / Task 只是出现在第二个集合里。」「与 `wait_for()` 不同，`wait()` 在超时时不会取消 future。如果 `wait()` 被取消，aws 中的 future 不会被取消并继续运行。」3.11 起禁止直接传协程对象。

`asyncio.as_completed(aws, *, timeout=None)`：「并发运行 aws 中的可等待对象。返回的对象可以迭代以在可等待对象完成时获得结果。」3.13 起既可作异步迭代器（产出原始的 Task / Future）也可作普通迭代器（产出一个可等待的协程）。「`as_completed()` 不取消运行所提供可等待对象的任务：如果超时或迭代被取消，其余任务继续运行。」

```mermaid
flowchart TD
    subgraph gather["gather(*aws)"]
        g1["所有任务并发运行"] --> g2{有任务抛异常?}
        g2 -->|否| g3["返回列表<br/>按传入顺序"]
        g2 -->|是 默认| g4["第一个异常立即传播<br/>其它任务继续运行"]
        g2 -->|是 return_exceptions=True| g5["异常作为结果放进列表"]
    end
    subgraph tg["async with TaskGroup()"]
        t1["所有任务并发运行"] --> t2{有任务抛异常?}
        t2 -->|否| t3["退出时全部完成<br/>task.result() 可取"]
        t2 -->|是| t4["取消其余任务<br/>等待它们结束<br/>退出时抛 ExceptionGroup"]
    end
    classDef ok fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef bad fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef decide fill:#fef3c7,stroke:#d97706,color:#78350f
    class g1,g2,g3,t1,t2,t3 ok
    class g2,t2 decide
    class g4,g5,t4 bad
```

## 7 取消：协作式的、只在 `await` 处发生

### 7.1 `cancel` 做了什么

`Task.cancel(msg=None)`：「请求取消 Task。如果 Task 已完成或已取消，返回 `False`，否则返回 `True`。该方法安排在事件循环的**下一个周期**向被包装的协程抛入 `CancelledError`。」「如果被取消的 Task 正在等待一个类 future 对象，那个被等待的对象也会被取消。这种取消沿整条被等待对象的链传播。」

HOWTO 解释为什么只能在挂起点取消：「一个挂起的任务没有在运行，所以无法直接打断它。调用 `Task.cancel()` 时，任务被调度再运行一步，在这一步里 `CancelledError` 在协程挂起的那个 `await` 处被抛出。这是用 `throw()` 而不是 `send()` 完成的。」「异常像其它异常一样穿过等待中的协程，所以 `try … finally` 块和上下文管理器能够清理。」「清理之后，协程应该重新抛出 `CancelledError` 而不是吞掉它。`asyncio.timeout()` 和 `TaskGroup` 这类高层 API 依赖它来正确取消任务。」

```python
async def worker():
    try:
        print("worker: waiting")
        await asyncio.sleep(3600)
    except asyncio.CancelledError:
        print("worker: cancelled, cleaning up")
        raise                       # 必须重新抛出
    finally:
        print("worker: finally")

async def main():
    task = asyncio.create_task(worker())
    await asyncio.sleep(0.1)
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        print("main: worker was cancelled")

asyncio.run(main())
```

### 7.2 `CancelledError` 是 `BaseException`

异常文档：「这个异常可以被捕获以在 asyncio Task 被取消时执行自定义操作。在几乎所有情况下该异常必须被重新抛出。3.8 起：`CancelledError` 现在是 `BaseException` 的子类，而不是 `Exception`。」任务文档：「`CancelledError` 直接继承 `BaseException`，所以大多数代码不需要感知它」——这意味着 `except Exception` 不会误吞取消。

`cancel()` 「不保证 Task 会被取消」：「协程有机会清理、甚至通过 `try … except CancelledError … finally` 块抑制异常来拒绝请求。因此与 `Future.cancel()` 不同，`Task.cancel()` 不保证 Task 会被取消，尽管完全抑制取消并不常见且被强烈反对。如果协程仍决定抑制取消，除了捕获异常还需要调用 `Task.uncancel()`。」

### 7.3 `uncancel` 与 `cancelling`（3.11）

`Task.uncancel()`：「递减该 Task 的取消请求数，返回剩余的取消请求数。这个方法由 asyncio 内部使用，不期望终端用户代码使用。」它的用途是让结构化并发块「隔离」取消：超时块内的代码可能因超时被取消，但「块外的 `unrelated_code()` 即使超时也应继续运行。这是用 `uncancel()` 实现的。`TaskGroup` 上下文管理器以类似方式使用 `uncancel()`。」`Task.cancelling()` 返回「该 Task 待处理的取消请求数，即 `cancel()` 调用次数减去 `uncancel()` 调用次数」。任务文档的总结：「启用结构化并发的 asyncio 组件，如 `TaskGroup` 和 `timeout()`，内部用取消实现，如果协程吞掉 `CancelledError` 可能行为异常。同样，用户代码一般不应调用 `uncancel`。但是，如果确实想抑制 `CancelledError`，必须同时调用 `uncancel()` 来完全移除取消状态。」

## 8 超时：`timeout`、`wait_for`、`shield`

### 8.1 `asyncio.timeout`（3.11）

「返回一个异步上下文管理器，可用于限制等待某物的时间。`delay` 可以是 `None`……`None` 表示不设时间限制，这在创建上下文管理器时还不知道延迟的情况下很有用。」机制：「如果 `long_running_task` 超过 10 秒才完成，上下文管理器会取消当前任务并在内部处理由此产生的 `CancelledError`，把它转换成可以捕获处理的 `TimeoutError`。」注意：「`timeout()` 上下文管理器正是把 `CancelledError` 转换成 `TimeoutError` 的东西，这意味着 `TimeoutError` 只能在上下文管理器**之外**被捕获。」「超时上下文管理器可以安全嵌套。」返回的 `Timeout` 对象可以在创建后用 `reschedule()` 改截止时间，用 `when()` 读截止时间，用 `expired()` 判断是否已过期。

```python
async def main():
    try:
        async with asyncio.timeout(10):
            await long_running_task()
    except TimeoutError:                       # 必须在 async with 之外
        print("The long operation timed out, but we've handled it.")
    print("This statement will run regardless.")
```

### 8.2 `wait_for`

`asyncio.wait_for(aw, timeout)`：「等待 aw 在超时内完成。如果发生超时，它取消 aw 并抛出 `TimeoutError`。为防止 aw 被取消，用 `shield()` 包装它。该函数会等待直到 future 真正被取消，所以总等待时间可能超过 timeout。如果取消期间发生异常，异常被传播。如果等待本身被取消，future aw 也被取消。」版本变化：3.7 起超时时等待 aw 真正取消；3.11 起抛内建 `TimeoutError`；3.12 起「用 `asyncio.timeout()` 实现，`timeout` 为正时传给 aw 的协程不再被包装成 Task」。异常文档：「3.11 起这个类成为 `TimeoutError` 的别名」——本机实测 `asyncio.TimeoutError is TimeoutError` 为 `True`。

### 8.3 `shield`

`asyncio.shield(aw)`：「保护一个可等待对象不被取消。如果 aw 是协程，它被自动调度为 Task。」「如果包含它的协程被取消，运行 `something()` 的 Task **不会**被取消。从 `something()` 的角度看，取消没有发生。虽然它的调用方仍被取消，所以 `await` 表达式仍抛出 `CancelledError`。」「如果 `something()` 通过其它方式（即从它自身内部）被取消，那也会取消 `shield()`。」「如果想完全忽略取消（不推荐），`shield()` 应与 `try/except` 子句结合。」

本机实测：`wait_for(shield(task), 0.1)` 超时抛 `TimeoutError`，但 `task.done()` 仍为 `False`，之后 `await task` 拿到结果。

```mermaid
sequenceDiagram
    participant M as main（被 timeout 包裹）
    participant T as 被等待的任务
    M->>T: await T
    Note over M: 超时到期：timeout 取消 main
    M-->>T: CancelledError 沿 await 链传播
    T->>T: 在挂起的 await 处收到 CancelledError
    T->>T: finally 清理，重新 raise
    T-->>M: CancelledError 传回
    M->>M: timeout.__aexit__ 捕获 CancelledError<br/>转换成 TimeoutError
    M-->>M: async with 之外 except TimeoutError
```

## 9 同步原语与队列

### 9.1 两条警告

同步原语文档：「asyncio 同步原语被设计为与 `threading` 模块的类似，但有两个重要警告：asyncio 原语**不是线程安全的**，因此不应把它们用于 OS 线程同步（那应该用 `threading`）；这些原语的方法**不接受 `timeout` 参数**；要带超时地执行操作，用 `asyncio.wait_for()` 函数。」

### 9.2 六种原语

| 原语 | 文档要点 |
|---|---|
| `Lock` | 「为 asyncio 任务实现互斥锁。不是线程安全的。」「首选用法是 `async with` 语句」；「获取锁是**公平**的：继续执行的协程将是最早开始等待该锁的协程」 |
| `Event` | 「可用于通知多个 asyncio 任务某个事件已发生」；`wait()` 「如果事件已设置立即返回 `True`，否则阻塞直到另一个任务调用 `set()`」 |
| `Condition` | 「本质上是 `Event` 与 `Lock` 功能的组合」；`wait()` 会释放锁再阻塞，「注意任务**可能**从此调用中虚假返回，所以调用方应总是重新检查状态并准备再次 `wait()`」，或改用 `wait_for(predicate)` |
| `Semaphore` | 「管理一个内部计数器……计数器永远不会低于零」；「与 `BoundedSemaphore` 不同，`Semaphore` 允许 `release()` 调用多于 `acquire()` 调用」 |
| `BoundedSemaphore` | 「在 `release()` 使内部计数器超过初始值时抛出 `ValueError`」 |
| `Barrier`（3.11） | 「允许阻塞直到 _parties_ 个任务在等待」；`wait()` 返回 0 到 parties-1 的整数「可用于选择一个任务做特殊清理工作」 |

### 9.3 `asyncio.Queue`

队列文档：「asyncio 队列被设计为与 `queue` 模块的类类似。虽然 asyncio 队列**不是线程安全的**，它们专门为在 async/await 代码中使用而设计。注意 asyncio 队列的方法没有 `timeout` 参数；要用超时做队列操作，使用 `asyncio.wait_for()`。」

- `Queue(maxsize=0)`：「先进先出队列。如果 `maxsize` 小于等于零，队列大小无限。」「与标准库线程 `queue` 不同，队列的大小总是已知的，可以通过 `qsize()` 返回。」
- `join()`：「阻塞直到队列中所有项都已被接收并处理。未完成任务计数在每次向队列添加项时增加；每当消费者协程调用 `task_done()` 表示该项已被取走且其上的所有工作已完成时减少。计数降到零时 `join()` 解除阻塞。」`task_done()` 调用次数多于放入的项会抛 `ValueError`。
- `shutdown(immediate=False)`（3.13）：让队列进入关闭模式，之后的 `put()` 抛 `QueueShutDown`；默认情况下已放入的任务仍可被 `get()` 取走并正常 `task_done()`。
- `PriorityQueue`「按优先级顺序（最小优先）检索条目」，`LifoQueue`「后进先出」。

文档的工作分发模式——多个 worker 共享一个队列、`await queue.join()` 等全部完成、再取消 worker：本机实测 3 个 0.1 秒的任务交给 3 个 worker 总耗时 0.10 秒。

```python
async def worker(name, queue):
    while True:
        sleep_for = await queue.get()
        await asyncio.sleep(sleep_for)
        queue.task_done()

async def main():
    queue = asyncio.Queue()
    for _ in range(3):
        queue.put_nowait(0.1)
    tasks = [asyncio.create_task(worker(f"worker-{i}", queue)) for i in range(3)]
    await queue.join()                           # 等全部处理完
    for task in tasks:
        task.cancel()
    await asyncio.gather(*tasks, return_exceptions=True)

asyncio.run(main())                              # 本机实测：3 个 0.1 秒的任务交给 3 个 worker，总耗时约 0.1 秒
```

## 10 阻塞调用、线程与进程

### 10.1 阻塞事件循环

HOWTO：「由于事件循环是协作式调度器，一个不挂起的任务会阻塞事件循环。它运行期间，没有其它任务被执行、没有定时器触发、没有 I/O 被处理。」文档的例子是一个每秒打印的心跳任务，在 `time.sleep(3)` 期间「三秒没有打印任何心跳。任何耗时长的调用都会如此：阻塞的网络或文件 I/O、阻塞的数据库驱动、CPU 密集型计算。」本机实测：`time.sleep(0.3)` 期间心跳停了；改成 `await asyncio.to_thread(time.sleep, 0.3)` 后心跳照常。

### 10.2 `asyncio.to_thread`（3.9）

「在单独的线程中异步运行函数 func。」「当前的 `contextvars.Context` 会被传播，允许在单独的线程中访问来自事件循环线程的上下文变量。」「这个协程函数主要用于执行 I/O 密集型的函数 / 方法，它们若在主线程运行会阻塞事件循环。」

文档的 GIL 说明：「`to_thread()` 让事件循环在 func 于另一个线程运行时继续运行。启用 GIL 时，两个线程轮流运行 Python 代码，运行 CPU 密集型函数的线程会拖慢事件循环。当函数处于释放 GIL 的调用中时（长时间的原生代码调用通常会释放），事件循环不会被拖慢。在 free-threaded 构建中禁用 GIL 时，两个线程不必轮流，多个 CPU 密集型函数可以与事件循环**并行**推进。」

### 10.3 线程、解释器、进程

HOWTO：「由于一个事件循环的所有任务都在单个线程里运行，原本会阻塞事件循环的 CPU 密集型任务通常被卸载到单独的线程。然而全局解释器锁限制了 Python 代码跨线程的真正并行执行。因此即使任务被卸载，它们仍要争抢 GIL。GIL 也阻止多个事件循环在不同线程里并行运行。free-threaded 构建移除了 GIL……多个事件循环可以在不同线程里并行运行。」

开发文档：「`loop.run_in_executor()` 方法可以与 `concurrent.futures.ThreadPoolExecutor` 或 `InterpreterPoolExecutor` 一起使用，在不阻塞事件循环所在 OS 线程的情况下于另一个 OS 线程执行阻塞代码。」「目前没有办法直接从另一个进程调度协程或回调」；`run_in_executor()` 也可与 `ProcessPoolExecutor` 配合「在另一个进程里执行代码」。

### 10.4 跨线程调度

开发文档：「事件循环在一个线程（通常是主线程）里运行，并在该线程里执行所有回调与 Task。当一个 Task 在事件循环里运行时，没有其它 Task 能在同一线程里运行。当 Task 执行 `await` 表时，运行中的 Task 被挂起，事件循环执行下一个 Task。」「几乎所有 asyncio 对象都不是线程安全的。」「要从另一个 OS 线程调度回调，应使用 `loop.call_soon_threadsafe()`」；「要从另一个 OS 线程调度协程对象，应使用 `run_coroutine_threadsafe()` 函数。它返回一个 `concurrent.futures.Future` 以访问结果。」「要处理信号，事件循环必须在主线程中运行。」

```mermaid
flowchart LR
    subgraph main["主线程：事件循环"]
        t1["Task A<br/>await 网络"] --> t2["Task B<br/>await 定时器"] --> t3["回调、I/O 轮询"]
    end
    t1 -. "await asyncio.to_thread(blocking_io)" .-> pool["线程池<br/>（默认执行器）"]
    pool -. "结果 Future 完成 → 调度回调" .-> t1
    t2 -. "await loop.run_in_executor(process_pool, cpu_bound)" .-> proc["进程池 / 解释器池"]
    proc -. "跨进程序列化结果" .-> t2
    other["其它 OS 线程"] -. "call_soon_threadsafe /<br/>run_coroutine_threadsafe" .-> main
    classDef loopcls fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef offload fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef ext fill:#fef3c7,stroke:#d97706,color:#78350f
    class t1,t2,t3 loopcls
    class pool,proc offload
    class other ext
```

## 11 异步迭代器与异步上下文管理器

### 11.1 `async for` 与 `async with`

语言参考：「用 `async def` 定义的函数总是协程函数……`await` 表达式、`async for` 与 `async with` 只能在协程函数体内使用。」「异步可迭代对象提供 `__aiter__` 方法，直接返回一个异步迭代器，后者可以在 `__anext__` 方法里调用异步代码。」「异步上下文管理器是能够在 enter 与 exit 方法中挂起执行的上下文管理器。」两者在协程函数外使用都是 `SyntaxError`。规范给出的等价展开：

```text
# async for TARGET in ITER: SUITE   等价于
iter = (ITER).__aiter__()
running = True
while running:
    try:
        TARGET = await iter.__anext__()
    except StopAsyncIteration:
        running = False
    else:
        SUITE

# async with EXPRESSION as TARGET: SUITE   等价于
manager = (EXPRESSION)
aenter = manager.__aenter__
aexit = manager.__aexit__
value = await aenter()
hit_except = False

try:
    TARGET = value
    SUITE
except:
    hit_except = True
    if not await aexit(*sys.exc_info()):   # __aexit__ 返回真值则吞掉异常
        raise
finally:
    if not hit_except:
        await aexit(None, None, None)
```

内建的 `aiter()` / `anext()`（3.10）是 `iter()` / `next()` 的异步版本。规范给出的等价展开（示意代码，`SUITE` 代表循环体或语句块，不能直接运行）：

```python
class Countdown:
    def __init__(self, n): self.n = n
    def __aiter__(self): return self
    async def __anext__(self):
        if self.n <= 0:
            raise StopAsyncIteration
        self.n -= 1
        await asyncio.sleep(0)           # 这里可以 await
        return self.n + 1

class Track:
    async def __aenter__(self):
        print("enter"); return "value"
    async def __aexit__(self, *exc):
        print("exit", exc[0]); return False

async def demo():
    async for i in Countdown(3):
        print("tick", i)                 # 3 2 1
    async with Track() as v:
        print("got", v)

asyncio.run(demo())
```

### 11.2 异步生成器的三条最佳实践

开发文档专门有一节「异步生成器最佳实践」：

1. **显式关闭**：「建议手动关闭异步生成器。如果生成器提前退出——例如 `async for` 循环体内抛了异常——它的异步清理代码可能在意外的上下文中运行。这可能发生在它依赖的任务完成之后，或事件循环关闭期间。为避免这一点，显式调用其 `aclose()` 方法，或使用 `contextlib.aclosing()` 上下文管理器。」
2. **只在事件循环运行时创建**：「建议只在事件循环创建之后再创建异步生成器」——循环用 `sys.set_asyncgen_hooks()` 登记活跃的异步生成器，「如果迭代在事件循环创建前开始，事件循环将无法把生成器加入其活跃列表」，因而无法在需要时终止它。
3. **不要并发迭代与关闭同一个生成器**：「异步生成器可能在另一个 `__anext__()` / `athrow()` / `aclose()` 调用进行中被重入。这可能导致异步生成器状态不一致并引发错误。」——实测报 `RuntimeError: anext(): asynchronous generator is already running`。

## 12 调试与常见错误

### 12.1 调试模式

「默认情况下 asyncio 以生产模式运行。为便于开发，asyncio 有一个调试模式。」开启方式：「把 `PYTHONASYNCIODEBUG` 环境变量设为 `1`；使用 Python 开发模式；给 `asyncio.run()` 传 `debug=True`；调用 `loop.set_debug()`。」开启后：「许多非线程安全的 asyncio API（如 `loop.call_soon()` 与 `loop.call_at()`）在从错误线程调用时抛异常；I/O 选择器的执行时间若过长会被记录；**耗时超过 100 毫秒的回调会被记录**。`loop.slow_callback_duration` 属性可用于设置被视为『慢』的最小执行时长。」最后这一条是发现阻塞调用的主要工具——HOWTO 的心跳例子就是用 `asyncio.run(main(), debug=True)` 定位到 `time.sleep` 的。

### 12.2 两类「静默失败」

- **从未等待的协程**：`RuntimeWarning: coroutine 'test' was never awaited`（第 2.3 节）。
- **从未取回的异常**：开发文档的例子——`asyncio.create_task(bug())` 而不等待，任务里的 `Exception` 永远不会传播到用户代码，「asyncio 会在 Future 对象被垃圾回收时发出一条日志消息」：`Task exception was never retrieved`。调试模式下会附带任务创建处的回溯。

### 12.3 日志

「asyncio 使用 `logging` 模块，所有日志通过 `"asyncio"` 记录器执行。默认日志级别是 `logging.INFO`。」「网络日志可能阻塞事件循环。建议用单独的线程处理日志或使用非阻塞 I/O。」

### 12.4 内省

`asyncio.current_task()`（3.7）返回当前运行的 Task；`asyncio.all_tasks()`（3.7）返回循环里所有未完成的 Task；`Task.get_stack()` / `print_stack()` 可以打印挂起协程的栈。3.15 文档还列出了「内省 API」：检查任务的「异步调用图」，以及「用命令行工具在另一个正在运行的 Python 进程里检查任务」。

## 13 与 Java 并发的对照

《Java 并发核心机制》第 12 节讲过虚拟线程（JDK 21 转正）与结构化并发（`StructuredTaskScope`，预览）。两边解决的是同一类问题——用廉价的并发单元承接大量 I/O 等待——但路线不同：

| 维度 | Python asyncio | Java（见《Java 并发核心机制》） |
|---|---|---|
| 并发单元 | Task：单线程内的协程，等待时主动让出 | 虚拟线程：由 JVM 调度的轻量线程，阻塞时自动卸载载体线程 |
| 调度方式 | 协作式，「事件循环从不打断正在运行的任务」 | 抢占式，JVM 在阻塞点自动切换 |
| 阻塞调用的后果 | 阻塞整个事件循环，所有任务停摆 | 虚拟线程阻塞只挂起自己，其它虚拟线程照常 |
| CPU 密集型 | 必须卸载到线程 / 解释器 / 进程，受 GIL 限制 | 真正并行，平台线程池或虚拟线程均可 |
| 结构化并发 | `TaskGroup`（3.11，正式） | `StructuredTaskScope`（预览） |
| 异常传播 | `TaskGroup` 把子任务异常合并成 `ExceptionGroup` | `StructuredTaskScope` 按策略处理子任务异常 |
| 取消 | 协作式，只在 `await` 处生效；`CancelledError` 是 `BaseException` | `Thread.interrupt()` + `InterruptedException`，受检异常 |
| 超时 | `asyncio.timeout` / `wait_for` | `Future.get(timeout)` / `orTimeout` |

从 Java 过来最该改的两个习惯：第一，不要以为「并发」等于「并行」，asyncio 里一个 CPU 密集的协程会卡住所有人；第二，不要以为 `async def` 里的代码会自动并发——顺序 `await` 两个协程仍然是顺序执行，并发来自 `gather` / `TaskGroup` / `create_task`。

## 14 综合实践：带限流与超时的并发抓取

把本章的几条规则组合起来：`TaskGroup` 保证失败时取消兄弟任务，`Semaphore` 限制并发数，`timeout` 限制总时长，`to_thread` 承接一个阻塞的「写结果」函数。

```python
import asyncio
import time

async def fetch(name, delay, fail=False):
    print(f"{name}: request sent")
    await asyncio.sleep(delay)              # 模拟网络等待
    if fail:
        raise ConnectionError(f"{name} failed")
    print(f"{name}: response received")
    return f"<page {name}>"

def save(results):                            # 阻塞的同步函数
    time.sleep(0.1)
    print(f"saved {len(results)} pages")

async def bounded_fetch(sem, name, delay, fail=False):
    async with sem:                           # 最多 concurrency 个同时进行
        return await fetch(name, delay, fail)

async def main():
    sem = asyncio.Semaphore(2)
    start = time.perf_counter()
    async with asyncio.TaskGroup() as tg:
        tasks = [
            tg.create_task(bounded_fetch(sem, "a", 0.2)),
            tg.create_task(bounded_fetch(sem, "b", 0.1)),
            tg.create_task(bounded_fetch(sem, "c", 0.3)),
        ]
    pages = [t.result() for t in tasks]
    await asyncio.to_thread(save, pages)      # 阻塞函数放线程里，不卡循环
    print(f"took {time.perf_counter() - start:.2f}s")

asyncio.run(main())
# 最多两个同时进行：a、b 先出发，b 回来后 c 才出发，抓取阶段约 0.4 秒（0.1 + 0.3）；
# 加上落盘 0.1 秒，总计约 0.5 秒。若顺序执行则是 0.6 + 0.1 秒。
```

四处选择：`Semaphore(2)` 放在 `bounded_fetch` 内部用 `async with` 包住 `fetch`，让信号量只覆盖真正并发的部分；`TaskGroup` 而不是 `gather`，任何一个页面失败都会取消其余请求并以 `ExceptionGroup` 报告；`save` 是同步阻塞函数，交给 `to_thread`，调用方只是 `await`，循环不被卡；总时长可以再套一层 `async with asyncio.timeout(1.0)`，超时会在循环外被转成 `TimeoutError`。

## 本章小结

1. **asyncio 是单线程的协作式并发**：所有任务跑在一个线程里，事件循环从不打断正在运行的任务；任务只在 `await` 处让出，也只在 `await` 处被取消。
2. **调用协程函数不执行函数体**：它返回协程对象；要么 `await` 它，要么用 `create_task` 调度，否则只有一条 `RuntimeWarning`。三类可等待对象是协程、Task、Future；Future 是低层对象，应用代码一般不直接创建。
3. **事件循环只执行回调**：它维护就绪队列、定时器、I/O 三类状态，每轮「算超时 → 等 I/O → 收回调 → 跑回调」；Task 把协程一步步推进，等待中的任务只是「一个挂起的协程加一个注册在 Future 上的回调」，不占 CPU。
4. **`create_task` 只调度不运行**，且事件循环只持有弱引用，必须保存 Task；`gather` 出错不取消兄弟任务，`TaskGroup` 会——新代码优先 `TaskGroup`。
5. **取消与超时都建立在 `CancelledError` 上**：`cancel()` 在下一个循环周期的挂起点抛入异常；清理后必须重新抛出；`timeout()` 把它转成 `TimeoutError`，所以 `TimeoutError` 只能在块外捕获；`shield()` 能保住任务但保不住调用方。
6. **阻塞调用是头号敌人**：同步 I/O 与 CPU 密集计算都要卸载——I/O 用 `to_thread`，CPU 密集用解释器池或进程池，受 GIL 约束；用调试模式的「慢回调」日志去发现它们。
7. **原语与队列不是线程安全的**：它们只在同一个事件循环内协调任务，不带 `timeout` 参数，跨线程要用 `call_soon_threadsafe` / `run_coroutine_threadsafe`。

## 练习

1. 把第 1.1 节的例子改成顺序 `await` 三个 `fetch`，对比总耗时；再把 `gather` 的返回顺序与完成顺序打印出来，验证「结果按传入顺序」。
2. 写一个不带 `await` 的 `async def`，在循环外调用它并观察 `RuntimeWarning`；再用 `asyncio.create_task` 修复。
3. 用 HOWTO 的 `MiniTask` 思路，手写一个只支持 `send` 与 `StopIteration` 的最小 Task，跑一个 `countdown` 协程，观察任务如何交替执行。
4. 复现「`create_task` 只调度不运行」：创建任务后立即 `await` 一个不挂起的协程，打印顺序；再加一行 `await asyncio.sleep(0)` 对比。
5. 写一个发后不管的后台任务，不保存引用；再用 `background_tasks` 集合 + `add_done_callback(discard)` 改写；最后用 `TaskGroup` 改写并比较异常处理。
6. 分别用 `gather` 与 `TaskGroup` 运行三个任务，其中一个抛异常，观察另一个长任务是否被取消、异常如何报告。
7. 用 `asyncio.timeout` 包住一个会超时的任务，分别在 `async with` 块内、外捕获 `TimeoutError`，验证只能在块外捕获。
8. 用 `shield` 保护一个任务，在 `wait_for` 超时后检查 `task.done()`，再 `await task` 拿到结果。
9. 写一个被取消时在 `finally` 里打印的任务，分别测试 `cancel()` 在它挂起时与在同步计算中调用，验证「只在 `await` 处取消」。
10. 启动一个每 0.1 秒打印的心跳任务，在主任务里分别执行 `time.sleep(0.5)` 与 `await asyncio.to_thread(time.sleep, 0.5)`，对比心跳是否中断；再开启 `debug=True` 看慢回调日志。
11. 用 `asyncio.Queue` 实现「生产者—三个 worker」，`join()` 后取消 worker；再给一个 worker 加 `task_done()` 缺失的 bug，解释 `join()` 为什么永远不返回。
12. 写一个带 `__aiter__` / `__anext__` 的异步迭代器，在 `async for` 里提前 `break`，分别用 `aclose()` 与 `contextlib.aclosing()` 清理。
13. 设置 `asyncio.eager_task_factory`，复现任务在 `create_task` 时同步完成、执行顺序改变的现象。
14. 用 `asyncio.Runner` 在同一个循环里运行两个协程，验证它们共享同一个事件循环与上下文。

---

> 本章由 Agent 按用户指派产出（`status: seed`），依据 Python 3.15.3 官方文档（`asyncio` 各子模块、HOWTO《How asyncio works》、语言参考、内建函数、`inspect`）整理，待用户审阅后自行调整状态。文中标注「本机实测」的结果来自 CPython 3.14.10；3.15 新增的 `TaskGroup.cancel()` 与 3.13 新增的 `Queue.shutdown()` 未在本机验证，仅按文档转述。流（streams）、子进程、传输与协议、Future 的低层 API 未在本章展开。
