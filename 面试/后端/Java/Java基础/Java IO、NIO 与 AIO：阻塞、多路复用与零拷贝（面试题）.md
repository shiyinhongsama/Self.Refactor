---
uid: 2026-12-25-0002
title: Java IO、NIO 与 AIO：阻塞、多路复用与零拷贝（面试题）
type: interview
domain: 面试
stack: java
topic: Java基础/IO与NIO
status: seed
created: 2026-12-25
updated: 2026-12-25
source:
  - "用户指派：根据学习笔记《Java IO、NIO 与 AIO：阻塞、多路复用与零拷贝》生成配套面试题（AGENTS.md §2.3 通道一、§3.5）；实战复盘与答不上来的点由用户后续补充"
  - "https://man7.org/linux/man-pages/man7/epoll.7.html"
  - "https://man7.org/linux/man-pages/man2/sendfile.2.html"
  - "https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/channels/FileChannel.html"
  - "https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/channels/package-summary.html"
  - "本机实测：OpenJDK 25.0.4.1 与 Linux 7.3.6，关键结果见配套学习笔记第 14 节"
related:
  - "[[Java IO、NIO 与 AIO：阻塞、多路复用与零拷贝]]"
  - "[[操作系统进程与内存管理（面试题）]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Java IO、NIO 与 AIO：阻塞、多路复用与零拷贝]]"
tags:
  - domain/面试
  - stack/java
  - type/interview
  - status/seed
---

# Java IO、NIO 与 AIO：阻塞、多路复用与零拷贝（面试题）

配套学习笔记：[[Java IO、NIO 与 AIO：阻塞、多路复用与零拷贝]]（`后端/Java/Java基础/`）。本篇按学习笔记的章节镜像组织，共 80 题，每题给标准答案与递进追问。基准环境 OpenJDK 25.0.4.1 与 Linux 7.3.6。实战复盘与「答不上来的点」由用户后续补充。

## 1 五种 IO 模型与基本概念

### Q1 阻塞、非阻塞、多路复用、信号驱动、异步这五种 IO 模型的区别是什么？

**标准答案**：划分标准是「发起读之后线程在等什么」。阻塞 IO 等到数据到达并复制到用户空间；非阻塞 IO 立刻返回 EAGAIN 由应用轮询；多路复用让一个线程等内核通知哪个 fd 就绪，再去 read；信号驱动等 SIGIO 信号后自己 read；异步 IO 发起后立刻返回，内核把数据复制到用户缓冲区后才通知。前四种在数据复制阶段都会阻塞线程，属于同步 IO，只有异步是真正的异步。

**追问**：为什么说前四种都是同步的？——因为「数据从内核复制到用户空间」这一步都要线程自己完成并等待，异步 IO 的区别是这一步也由内核完成。

### Q2 同步与异步、阻塞与非阻塞是同一件事吗？

**标准答案**：不是。阻塞与非阻塞描述的是「发起 IO 后线程是否立刻返回」，同步与异步描述的是「数据复制由谁完成」。阻塞 IO 必然同步，非阻塞 IO 也是同步（复制阶段仍要自己等），异步 IO 必然非阻塞。这两个维度经常被混为一谈。

**追问**：NIO 的 N 是什么意思？——New IO（或 Non-blocking IO，两种说法都有），它是 JDK 1.4 引入的一套 API，包含 Buffer、Channel、Selector 三部分。

### Q3 什么是 IO 多路复用？解决了什么问题？

**标准答案**：用一个系统调用监视多个文件描述符，任一就绪就返回，应用再去读写。它解决的是「一个连接一个线程」的线程数爆炸：一个线程可以管理成千上万个连接。Linux 上是 select、poll、epoll，Java 的 Selector 在 Linux 上封装的就是 epoll。

**追问**：多路复用会让单次读写更快吗？——不会。read 本身还是阻塞的系统调用，多路复用的价值是减少线程数与上下文切换，不是提升单次 IO 速度。

### Q4 为什么需要 Buffer？直接用字节数组不行吗？

**标准答案**：Buffer 在字节数组之上加了四个索引（capacity、position、limit、mark）与一套状态机，解决了「读写位置管理」的问题。Channel 读写必须经过 Buffer，因为内核需要知道「从哪里开始读、读多少」，Buffer 的 position 与 limit 正好描述这个区间。直接用字节数组要自己维护偏移量，容易出错。

**追问**：直接内存的 Buffer 为什么不能 array()？——因为数据在堆外，没有对应的 Java 数组对象，只能通过 get 与 put 访问。

### Q5 就绪事件是「提示」还是「保证」？

**标准答案**：是提示。JDK 的 `java.nio.channels` 包文档明确说：「选择键表明它的通道对某个操作就绪，这是一个提示，而不是保证……执行多路复用 IO 的代码必须写成能在提示被证明错误时忽略它」。所以 `read()` 返回 0 或 -1 都要正常处理。

**追问**：什么情况下提示会「错」？——多个线程共享同一个 Selector、别的线程先读走了数据、虚假唤醒、或者连接被对端关闭。

### Q6 什么是用户空间与内核空间？为什么数据要在两者之间复制？

**标准答案**：操作系统把内存划分为用户空间与内核空间，用户进程不能直接访问内核内存。网卡收到的数据先进入内核缓冲区，应用要读必须复制到用户空间；应用写数据也要先复制到内核 socket 缓冲区才能发出去。这是保护机制，也是零拷贝技术要优化的对象。

**追问**：零拷贝是完全没有拷贝吗？——不是。sendfile 省掉的是用户空间那两次拷贝，内核内部仍有 DMA 拷贝；mmap 只省掉一次。

### Q7 一次 read 系统调用发生了什么？

**标准答案**：应用调用 read，陷入内核态；内核检查 fd 对应的缓冲区是否有数据，没有就阻塞（或返回 EAGAIN）；有数据就复制到用户缓冲区；返回字节数，切回用户态。整个过程有两次上下文切换与一次数据复制。

**追问**：上下文切换的代价是什么？——保存与恢复寄存器、切换页表、刷新缓存，开销在微秒级；连接数多时频繁切换会显著降低性能。

### Q8 阻塞 IO 的线程到底卡在哪一步？

**标准答案**：卡在「等待数据到达」这一步，也就是内核缓冲区还没有数据时。数据到达后的复制阶段很快，通常不是瓶颈。所以阻塞 IO 的问题不是「复制慢」，而是「等待时占着一个线程」。

**追问**：那虚拟线程为什么能改善这一点？——虚拟线程阻塞时会让出载体线程，不占用操作系统线程，所以「每连接一个虚拟线程」不会导致线程数爆炸。

## 2 Java IO 与阻塞模型

### Q9 java.io 的 Stream 有什么特点？

**标准答案**：单向、阻塞、按字节或字符读写。`InputStream` 与 `OutputStream` 按字节，`Reader` 与 `Writer` 按字符。流之间可以套装饰器，比如 `BufferedInputStream` 加缓冲、`InputStreamReader` 转字符流。装饰器让功能自由组合，但套太多层会增加拷贝次数。

**追问**：为什么要有 `BufferedInputStream`？——因为直接调用底层 read 每次可能只读很少数据，系统调用开销占比高；加缓冲后一次读一大块，减少系统调用次数。

### Q10 阻塞 IO 为什么是「每连接一线程」？

**标准答案**：因为 `read()` 会阻塞线程，一个线程只能服务一个连接，否则会被某个连接的读操作卡住。本机实测：基线 6 个线程，接 20 个连接后变成 26 个线程，多出 20 个 `IO-worker`。

**追问**：连接数到一万会怎样？——一万个线程，每个线程默认 1 MB 栈，内存先撑不住；上下文切换开销也会压垮 CPU。这就是 C10K 问题的本质。

### Q11 阻塞 IO 一定比 NIO 慢吗？

**标准答案**：不一定。连接数少、每连接活跃度高时，阻塞 IO 往往更快，因为没有事件轮询与 Selector 的开销。NIO 的优势在连接数多且活跃比例低时才体现——一个线程管理上万个连接，只有少量需要处理。

**追问**：那为什么主流框架默认用 NIO？——因为服务器要应对突发连接与慢客户端，连接数波动大；NIO 在高并发下更稳，不会因为线程耗尽而拒绝服务。

### Q12 `ServerSocket.accept()` 阻塞时会占用什么？

**标准答案**：占用调用它的线程。这个线程停在内核的 accept 系统调用里，等待新连接到来。所以阻塞模型需要单独一个线程专门 accept，再为每个连接开工作线程。

**追问**：NIO 怎么处理 accept？——把 `ServerSocketChannel` 设为非阻塞，注册 `OP_ACCEPT` 到 Selector，select 返回后调用 accept，不会阻塞。

### Q13 装饰器模式在 java.io 里是怎么用的？

**标准答案**：`FilterInputStream` 是装饰器基类，持有另一个 `InputStream`，子类在调用前后加逻辑。`BufferedInputStream` 加缓冲、`DataInputStream` 加基本类型读取、`PushbackInputStream` 加回退。它们可以层层嵌套，比如 `new DataInputStream(new BufferedInputStream(new FileInputStream(path)))`。

**追问**：嵌套太多层有什么问题？——每层都有自己的缓冲与拷贝，数据要经过多次复制；而且调试时不容易看清最终行为。

### Q14 阻塞模型下怎么处理超时？

**标准答案**：`Socket.setSoTimeout()` 设置读超时，超时抛 `SocketTimeoutException`；或者用 `ExecutorService` 加 `Future.get(timeout)`。本质都是「让阻塞的线程在一段时间后被唤醒」。

**追问**：NIO 怎么处理超时？——Selector 本身没有超时机制，需要在事件循环里维护一个定时任务队列，或者给 `select(long timeout)` 传超时值，自己记录每个连接的最后活动时间。

## 3 Buffer

### Q15 Buffer 的四个索引分别是什么？

**标准答案**：`capacity` 是容量，创建后不变；`position` 是下一个要读或写的位置；`limit` 是可读写的上界；`mark` 是备忘位置，可以 `reset()` 回去。它们满足 `0 <= mark <= position <= limit <= capacity`。

**追问**：position 在写模式和读模式下含义一样吗？——含义不同但字段是同一个。写模式下是下一个写入位置，读模式下是下一个读取位置，靠 `flip()` 与 `compact()` 切换。

### Q16 flip 做了什么？

**标准答案**：把 limit 设为当前 position，把 position 设为 0。作用是从写模式切到读模式，让读操作只能读到刚写入的那段数据。本机实测 `putInt` 后 position 是 4，`flip` 后 position 是 0、limit 是 4。

**追问**：忘记 flip 会怎样？——读模式会从 position 开始读到 capacity，读到的是旧数据或未初始化数据；这是 NIO 代码最常见的 bug 之一。

### Q17 clear 会清空数据吗？

**标准答案**：不会。`clear()` 只是把 position 设为 0、limit 设为 capacity，数据还在内存里。它的语义是「重置索引」，不是「擦除数据」。名字容易误导。

**追问**：那怎么真正清空？——循环 put 零，或者直接放弃这个 buffer 让它被回收。

### Q18 compact 与 clear 的区别是什么？

**标准答案**：`compact()` 把 position 到 limit 之间的未读数据复制到开头，position 设为未读数据长度，limit 设为 capacity，适合「读了一部分还要继续写」；`clear()` 直接重置，未读数据会被后续写入覆盖。前者保留未读数据，后者不保留。

**追问**：什么时候用 compact？——循环读取时，比如一次读到 100 字节但只解析了 60 字节，剩下 40 字节要留着和下一批一起解析。

### Q19 mark 与 reset 是怎么配合的？

**标准答案**：`mark()` 记录当前 position，`reset()` 把 position 恢复到 mark 位置。适合「先试探读一段，不行就退回去」的场景。本机实测 mark 后 position 是 1，继续 get 到 2，reset 后回到 1。

**追问**：什么时候 mark 会失效？——position 被设到 mark 之前、limit 被设到 mark 之前、调用 clear 或 flip 之后，mark 都会被丢弃，此时 reset 抛 `InvalidMarkException`。

### Q20 什么是直接缓冲区与非直接缓冲区？

**标准答案**：`allocateDirect()` 分配在堆外，`allocate()` 分配在堆上。本机实测直接缓冲区 `isDirect()` 是 true、`hasArray()` 是 false；非直接的是 false 与 true。直接缓冲区在 socket IO 时少一次「堆内到堆外」的复制，但分配释放更贵。

**追问**：为什么 socket IO 需要堆外内存？——因为内核需要的是稳定的 native 地址，堆内对象可能被 GC 移动，所以 JVM 必须先复制到堆外。

### Q21 Buffer 的类型有哪些？

**标准答案**：`ByteBuffer` 是最基本的，其它七种（Char、Short、Int、Long、Float、Double）都是它的视图，通过 `asIntBuffer()` 之类的方法创建。还有 `MappedByteBuffer` 是文件映射到内存的特例。

**追问**：为什么只有 ByteBuffer 是「根」？——因为网络与文件 IO 都是字节流，其它类型都要在字节之上解释，字节序由 `ByteOrder` 控制。

### Q22 什么是字节序？Buffer 怎么处理？

**标准答案**：字节序是多字节数值的字节排列顺序，大端是高位在前，小端是低位在前。Buffer 默认用本机字节序（x86 是小端），可以用 `order(ByteOrder.BIG_ENDIAN)` 切换。网络协议通常是大端，所以解析协议时要显式设置。

**追问**：不设置会怎样？——在不同架构的机器上解析结果不同，出现「本机正常、线上错误」的诡异问题。

### Q23 Buffer 的容量怎么选？

**标准答案**：看场景。网络读写通常 4 KB 到 64 KB，太小系统调用多，太大内存浪费；文件传输用 8 KB 到 1 MB。Netty 默认的读缓冲区是 2048 字节起，会自适应增长。

**追问**：本机实测用 8 KB 缓冲传 64 MB 发生了什么？——`syscw` 是 8192 次，正好是 64 MB 除以 8 KB，说明每次 write 只写了 8 KB，系统调用次数可以直接算出来。

## 4 Channel 与非阻塞模式

### Q24 Channel 与 Stream 的区别是什么？

**标准答案**：Stream 单向，Channel 双向（`ByteChannel` 可同时读写）；Stream 直接对着数据源，Channel 必须经过 Buffer；Channel 可以设非阻塞模式并注册到 Selector，Stream 不行。

**追问**：Channel 能互相转换成 Stream 吗？——能，`Channels.newInputStream(channel)` 与 `Channels.newOutputStream(channel)` 提供互操作。

### Q25 常用的 Channel 有哪些？

**标准答案**：`FileChannel` 读写文件，`SocketChannel` 对应 TCP 连接，`ServerSocketChannel` 对应 TCP 监听，`DatagramChannel` 对应 UDP，`Pipe.SinkChannel` 与 `Pipe.SourceChannel` 是进程内管道，`AsynchronousSocketChannel` 是异步版本。

**追问**：哪些能注册到 Selector？——只有 `SelectableChannel` 的子类，主要是 socket 通道；`FileChannel` 不支持非阻塞，不能注册。

### Q26 非阻塞模式下 read 返回 0 是什么意思？

**标准答案**：表示当前没有数据可读，但连接没有关闭。应用应该回到事件循环等下一次就绪事件。返回 -1 才表示连接到达末尾（对端关闭）。

**追问**：把返回 0 当成错误会怎样？——会误判为连接异常并关闭连接，导致正常的慢客户端被踢掉。

### Q27 非阻塞模式下 write 返回 0 怎么办？

**标准答案**：表示 socket 发送缓冲区满了，数据没写出去。应用要把剩余数据缓存起来，注册 `OP_WRITE` 事件，等缓冲区有空间时继续写。这是 NIO 写半包的标准处理方式。

**追问**：如果不管它继续调 write 会怎样？——会一直返回 0，空转浪费 CPU；数据也可能乱序或丢失。

### Q28 什么是分散读与聚集写？

**标准答案**：`ScatteringByteChannel.read(ByteBuffer[])` 按顺序把数据填进多个 buffer，前一个填满才填下一个（分散读）；`GatheringByteChannel.write(ByteBuffer[])` 按顺序把多个 buffer 的数据写出（聚集写）。适合「头部和主体分开存放」的协议。

**追问**：它减少了什么开销？——减少了一次内存复制与一次系统调用，不用把多个 buffer 的内容先合并成一个大数组。

### Q29 怎么判断一个 Channel 是否支持非阻塞？

**标准答案**：看它是否继承 `SelectableChannel`，并调用 `isBlocking()` 查询当前模式。`FileChannel` 不是 `SelectableChannel`，调用 `configureBlocking(false)` 会抛异常。

**追问**：为什么文件 IO 不支持非阻塞？——Linux 上普通文件的 read 总是阻塞的（数据在页缓存里或要读磁盘），没有「就绪」这个概念；真正的异步文件 IO 需要 `io_uring` 或 `aio`。

### Q30 SocketChannel 的 connect 怎么处理非阻塞？

**标准答案**：非阻塞模式下 `connect()` 可能立刻返回 false，表示连接进行中。应用要注册 `OP_CONNECT`，等就绪后调用 `finishConnect()` 完成连接。这是 NIO 客户端的标准流程。

**追问**：直接调 connect 不处理会怎样？——可能抛 `ConnectionPendingException`，或者以为连上了其实还没连上就写数据，导致异常。

## 5 Selector 与 epoll

### Q31 Selector 的作用是什么？

**标准答案**：多路复用器，让一个线程监视多个 Channel 的就绪事件。`Selector.open()` 创建，`register()` 注册并声明感兴趣的事件，`select()` 阻塞到有事件，`selectedKeys()` 拿到就绪键集合。

**追问**：JDK 文档怎么定位它？——「多路复用、非阻塞 IO 比面向线程的阻塞 IO 可伸缩得多」，价值是减少线程数，不是提升单次 IO 速度。

### Q32 四种感兴趣的事件是什么？

**标准答案**：`OP_ACCEPT` 有新连接可接受，`OP_CONNECT` 连接完成，`OP_READ` 可读，`OP_WRITE` 可写。可以用位或组合，比如 `OP_READ | OP_WRITE`。

**追问**：为什么通常不注册 OP_WRITE？——因为 socket 缓冲区大部分时候是可写的，一直注册会让 select 不停返回，浪费 CPU；只在写不动时临时注册，写完就取消。

### Q33 selectedKeys 为什么要手动 remove？

**标准答案**：因为就绪集合不会自动清除。`select()` 返回后，就绪键被加入 selected set；如果处理完不 remove，下一次 select 时它仍在集合里，会被重复处理，可能导致重复读取或空读。

**追问**：本机实测怎么验证的？——客户端连上后 select 返回 1，处理 accept 后 remove，再 select 不会重复拿到这个键。

### Q34 Selector 在 Linux 上底层是什么？

**标准答案**：epoll。本机实测 `Selector.open()` 返回 `sun.nio.ch.EPollSelectorImpl`，`/proc/self/fd` 里出现 `anon_inode:[eventpoll]` 与 `anon_inode:[eventfd]`。

**追问**：eventfd 是干什么用的？——用于 `wakeup()`：另一个线程调用 wakeup 时，往 eventfd 写一个字节，让阻塞在 epoll_wait 的线程醒来。

### Q35 epoll 的三个系统调用是什么？

**标准答案**：`epoll_create` 创建 epoll 实例并返回 fd；`epoll_ctl` 往 interest list 添加、修改或删除被监视的 fd；`epoll_wait` 等待事件，从 ready list 取就绪的 fd。

**追问**：interest list 与 ready list 是什么？——interest list 是进程注册要监视的 fd 集合（内核用红黑树维护），ready list 是已经就绪的 fd 集合（链表），内核在 IO 事件发生时把 fd 放进 ready list。

### Q36 epoll 为什么比 select 快？

**标准答案**：select 每次调用都要把整个 fd 集合从用户空间拷到内核，返回后还要遍历所有 fd 找就绪的，复杂度 O(n)；epoll 用 epoll_ctl 一次注册，内核维护结构，epoll_wait 只返回就绪 fd，复杂度与就绪数量相关。epoll 还避免了重复拷贝。

**追问**：那 select 什么时候更快？——fd 数量很少（比如十几个）且大部分活跃时，select 的简单结构开销更小，epoll 的红黑树与回调反而是负担。

### Q37 epoll 的 max_user_watches 是什么？

**标准答案**：`/proc/sys/fs/epoll/max_user_watches` 限制一个用户能在所有 epoll 实例上注册的 fd 总数。epoll(7) 手册页说每个被监视的 fd 在 64 位内核上大约占 160 字节，32 位约 90 字节。

**追问**：超过会怎样？——`epoll_ctl` 返回 ENOSPC，注册失败。大量连接的服务要调大这个值。

### Q38 Selector 的 select、selectNow、select(long) 有什么区别？

**标准答案**：`select()` 无限期阻塞到有事件；`select(long timeout)` 最多阻塞 timeout 毫秒；`selectNow()` 立刻返回，没有事件就返回 0。

**追问**：`selectNow` 什么时候用？——配合定时任务做非阻塞轮询，或者在不希望阻塞事件循环时使用；但频繁调用会空转浪费 CPU。

### Q39 wakeup 是干什么的？

**标准答案**：让阻塞在 `select()` 里的线程立刻返回。实现是往 eventfd 写一个字节，epoll_wait 检测到可读就返回。多个线程共享同一个 Selector 时，一个线程改了注册关系要调 wakeup 让另一个线程重新 select。

**追问**：不调 wakeup 会怎样？——另一个线程可能一直阻塞在 select，看不到新的注册事件，表现为「注册了但永远不触发」。

### Q40 一个 Selector 能被多个线程用吗？

**标准答案**：技术上可以，但要非常小心。常见模式是一个线程负责 select 与注册，其它线程只通过 `wakeup()` 与队列通信。如果多个线程同时 select，就绪键会被分摊，处理逻辑要线程安全。

**追问**：Netty 怎么做的？——每个 EventLoop 独占一个 Selector 与一个线程，注册与事件处理都在这个线程里做，避免锁竞争。

## 6 水平触发与边缘触发

### Q41 水平触发与边缘触发的区别是什么？

**标准答案**：水平触发（LT）只要缓冲区还有数据就一直报告就绪；边缘触发（ET）只在状态变化时报告一次，之后即使还有数据也不再通知。epoll(7) 用「写 2 KB、读 1 KB、再 epoll_wait」的例子说明：ET 下第二次 wait 可能一直阻塞，因为事件已经被消费。

**追问**：Java NIO 默认是哪种？——水平触发。Netty 在 Linux 上用 native epoll 加边缘触发。

### Q42 边缘触发为什么必须读到 EAGAIN？

**标准答案**：因为 ET 只通知一次，如果不把数据读完，剩余数据不会再触发事件，连接就「卡住」了。所以必须用非阻塞 fd 循环 read，直到返回 EAGAIN（Java 里是返回 0）。

**追问**：读到 EAGAIN 之后还有数据来了会怎样？——会再次触发事件，因为这是新的状态变化。

### Q43 水平触发下只读一部分会怎样？

**标准答案**：下一次 `epoll_wait` 仍会报告就绪，因为缓冲区还有数据。本机实测：客户端发 16 字节，服务端每次只读 4 字节，连续三次 select 都立即就绪。

**追问**：这有什么坏处？——如果某个连接数据一直读不完，它会一直占用事件循环，造成其它连接饥饿（starvation）。

### Q44 什么是 EPOLLONESHOT？

**标准答案**：事件触发后自动禁用该 fd，需要用 `epoll_ctl` 的 `EPOLL_CTL_MOD` 重新武装。适合多线程场景——避免多个线程被同一个 fd 唤醒，也能保证一个 fd 在处理期间不被重复分发。

**追问**：Java NIO 有对应机制吗？——没有直接暴露。Netty 的 native epoll 实现用了它。

### Q45 边缘触发一定比水平触发性能好吗？

**标准答案**：不一定。ET 减少了重复通知，但要求应用循环读到 EAGAIN，代码更复杂，也更容易出错。LT 语义简单，多数场景够用。选择取决于你能否正确实现 ET 的读取循环。

**追问**：Netty 为什么选 ET？——因为它要极致性能，减少 epoll_wait 的返回次数，且它已经实现了完整的读取循环。

### Q46 什么是惊群？epoll 怎么解决？

**标准答案**：多个线程阻塞在同一个 epoll fd 上，某个 fd 就绪时所有线程都被唤醒，但只有一个能处理，其余白白醒来。epoll(7) 手册页说「如果多个线程阻塞在同一个 epoll fd 上，一个标记为边缘触发的 fd 就绪时，只有一个线程被唤醒」，这就是 ET 对惊群的缓解。

**追问**：LT 下怎么避免惊群？——用 `EPOLLONESHOT`，或者只让一个线程 select。

## 7 零拷贝

### Q47 什么是零拷贝？解决了什么问题？

**标准答案**：零拷贝指减少甚至消除「数据在用户空间与内核空间之间复制」的技术。传统 read 加 write 要复制两次、切换四次上下文；mmap 减少一次复制；sendfile 完全不经过用户空间。它解决的是大文件传输时的 CPU 与内存带宽浪费。

**追问**：零拷贝是完全不拷贝吗？——不是，sendfile 省掉的是用户空间那两次，内核内部仍有 DMA 拷贝；mmap 只省掉一次。

### Q48 传统 read 加 write 的数据路径是什么？

**标准答案**：read 把数据从内核页缓存复制到用户缓冲区，write 把用户缓冲区复制到内核 socket 缓冲区，再由内核发出去。数据在用户空间与内核空间之间来回两次，有四次上下文切换。

**追问**：本机实测数据是多少？——64 MB 文件用 8 KB 缓冲，`syscr` 增加 8199 次，`syscw` 增加 8192 次，耗时 35 毫秒。

### Q49 sendfile 是怎么工作的？

**标准答案**：sendfile(2) 手册页说它「在两个文件描述符之间复制数据，因为复制是在内核里完成的，比需要把数据传到用户空间再传回来的 read 加 write 组合更高效」。应用只调用一次 sendfile，数据在内核里从文件页缓存直接送到 socket 缓冲区。

**追问**：本机实测呢？——同样 64 MB，`syscr` 只增加 4 次，`syscw` 只增加 1 次，耗时 14 毫秒，系统调用次数从一万六千多降到五次。

### Q50 sendfile 有什么限制？

**标准答案**：手册页列出几条：`in_fd` 必须支持 mmap 类操作，不能是 socket；Linux 2.6.33 之前 `out_fd` 必须是 socket，之后可以是任意文件；单次最多传 0x7ffff000 字节（约 2 GB），大文件要循环；`out_fd` 不能有 O_APPEND 标志。

**追问**：JDK 的 transferTo 怎么处理这些限制？——`FileChannel.transferTo` 在 Linux 上调用 sendfile，但文档说「一次调用可能传输、也可能不传输全部请求的字节」，所以必须循环直到传完。

### Q51 mmap 是怎么减少拷贝的？

**标准答案**：`mmap` 把文件区域映射进进程地址空间，访问这块内存就是访问文件，缺页时内核才去读磁盘。读数据不再需要「内核到用户空间」的复制，因为用户空间与内核共享同一份页缓存。JDK 文档说「对大文件，这通常比普通的 read 或 write 高效得多」。

**追问**：本机实测 mmap 的表现是什么？——遍历 64 MB 只触发 25 次 read 系统调用（缺页不计入 syscr），`/proc/self/maps` 里能看到映射；但写到 socket 仍是一次 write，`syscw` 增加 1 次。

### Q52 mmap 与 sendfile 的区别是什么？

**标准答案**：mmap 把文件映射进地址空间，应用可以直接读写内存，适合需要修改数据或随机访问的场景；sendfile 只能「原样传输」，应用看不到数据，适合静态文件发送。mmap 省一次拷贝，sendfile 省两次。

**追问**：什么时候不能用 sendfile？——需要修改内容、需要加密、需要拼接协议头、或者源不是普通文件时。

### Q53 transferTo 不改变 position 是什么意思？

**标准答案**：JDK 文档明确说「这个方法不修改本通道的 position」。也就是说调用 transferTo 之后，再对这个 FileChannel 调用 read 仍会从原来的位置读。这与 read 不同，read 会推进 position。

**追问**：那它怎么知道从哪里读？——transferTo 有一个显式的 position 参数，从这个位置开始传 count 个字节，不影响通道自身的位置。

### Q54 transferTo 为什么要循环？

**标准答案**：因为一次调用可能传不完。文档说「文件不够长、或目标通道非阻塞且输出缓冲区不足」时都会少传。所以标准写法是记录已传字节数，循环调用直到传完或返回 0。

**追问**：本机实测循环了吗？——用了循环，`pos` 累加直到等于文件长度；64 MB 实际只循环了很少次，因为 loopback 缓冲区大。

### Q55 Netty 的零拷贝与操作系统的零拷贝是一回事吗？

**标准答案**：不是。Netty 的「零拷贝」更多是应用层面的：`CompositeByteBuf` 把多个 ByteBuf 逻辑上合并而不复制、`slice` 与 `duplicate` 共享底层内存、`FileRegion` 封装 transferTo。操作系统的零拷贝指 sendfile、splice、mmap 这些内核机制。

**追问**：Netty 的 FileRegion 对应什么？——对应 `FileChannel.transferTo`，底层是 sendfile。

### Q56 零拷贝对性能的提升有多大？

**标准答案**：取决于文件大小与网络速度。本机 64 MB 文件，传统方式 35 毫秒、一万六千次系统调用；sendfile 14 毫秒、五次系统调用，耗时减少约 60%，系统调用减少三个数量级。真实网络环境下提升更明显，因为 CPU 可以省下来处理别的事。

**追问**：为什么耗时不是减少 100%？——因为磁盘读取与网络传输本身的时间还在，零拷贝只省掉了复制与系统调用的开销。

## 8 mmap 与直接内存

### Q57 MappedByteBuffer 的三种模式是什么？

**标准答案**：`READ_ONLY` 只读，写入抛 `ReadOnlyBufferException`；`READ_WRITE` 读写，改动会写回文件；`PRIVATE` 写时复制，改动只在内存里，不写回文件。本机实测用的是 READ_ONLY。

**追问**：PRIVATE 模式适合什么？——读文件后要在内存里做临时修改但不想污染原文件，比如解析配置后做本地调整。

### Q58 MappedByteBuffer 怎么释放？

**标准答案**：没有公开 API，只能等 GC。`MappedByteBuffer` 在被回收时触发 Cleaner 调用 unmap。这导致两个问题：释放时机不可控，映射区域在 GC 前一直占着虚拟地址空间；频繁映射大文件可能耗尽地址空间。

**追问**：JDK 25 有改进吗？——`FileChannel.map` 有一个接受 `Arena` 的重载，可以用 `Arena.ofAuto()` 或 `Arena.ofShared()` 显式管理生命周期， arena 关闭时释放映射。

### Q59 mmap 的缺页是什么？有什么代价？

**标准答案**：映射建立时并没有真正读文件，第一次访问某一页时触发缺页中断，内核才把那一页从磁盘读进页缓存。缺页开销比普通 read 高，因为它要走中断处理流程。顺序遍历大文件时缺页密集，性能可能不如预读。

**追问**：怎么减少缺页开销？——用 `madvise` 的 MADV_SEQUENTIAL 提示顺序访问，或者先顺序访问一遍预热页缓存。

### Q60 文件被截断后访问映射区域会怎样？

**标准答案**：访问超出文件当前大小的部分会触发 `SIGBUS`，JVM 层面表现为 `RuntimeException` 或进程崩溃。这是 mmap 的固有风险，因为映射时记录的是当时的文件大小，之后文件变小不会通知映射方。

**追问**：怎么避免？——映射前确认文件不会再被截断，或者把映射大小限制在安全范围内，或者用普通 read 代替 mmap。

### Q61 直接内存为什么能提升 IO 性能？

**标准答案**：因为内核需要的是稳定的 native 地址。堆内对象可能被 GC 移动，JVM 必须先把堆内数据复制到堆外临时缓冲区再交给内核；直接缓冲区本身就在堆外，省掉这次复制。网络框架大量使用直接内存就是为了这个。

**追问**：代价是什么？——分配要走 malloc，释放依赖 Cleaner，比堆内分配贵；而且不受 `-Xmx` 约束，泄漏时会 native OOM。

### Q62 直接内存的大小怎么控制与观测？

**标准答案**：`-XX:MaxDirectMemorySize` 控制上限，默认与 `-Xmx` 相同。观测用 JMX 的 `BufferPoolMXBean`，name 是 `direct`；本机实测分配 8 个 1 MB 后已用 8192 KB，GC 后回到 0。更细的分布用 `-XX:NativeMemoryTracking=summary` 加 `jcmd VM.native_memory summary`。

**追问**：怎么排查直接内存泄漏？——看 direct pool 的内存是否持续增长、GC 后不下降；再用 NMT 看是哪部分在增长；常见原因是忘记释放 `DirectByteBuffer` 或者缓冲区被静态变量持有。

### Q63 什么时候该用直接内存？

**标准答案**：网络 IO 的读写缓冲、需要频繁在堆内外传递数据的场景、缓存大对象避免 GC 压力。不适合生命周期短、频繁创建销毁的小缓冲区，因为分配释放开销大。

**追问**：Netty 怎么管理直接内存？——用 `PooledByteBufAllocator` 做池化，避免频繁 malloc 与 free；用引用计数管理生命周期，`release()` 归还池里。

### Q64 堆内 Buffer 与直接 Buffer 怎么转换？

**标准答案**：堆内转直接要复制：创建一个直接 buffer，把堆内数据 put 进去，或者用 `channel.write(heapBuffer)` 时由 JDK 内部复制。直接转堆内也要复制：创建等大的堆内 buffer，循环 get。两者不能直接共享内存。

**追问**：那 `hasArray()` 为 false 的 buffer 怎么读数据？——用 `get(index)` 绝对读取，或者 `duplicate()`、`slice()` 派生新 buffer，或者 `asCharBuffer()` 之类创建视图。

## 9 AIO 与线程模型

### Q65 Java 的 AIO 是什么？

**标准答案**：JDK 7 引入的 NIO.2，包含 `AsynchronousSocketChannel`、`AsynchronousServerSocketChannel`、`AsynchronousFileChannel`。每个操作返回 `Future` 或接受 `CompletionHandler`，发起后立刻返回，完成时回调。

**追问**：两种完成方式怎么选？——`Future` 适合需要顺序等待结果的场景，`CompletionHandler` 适合事件驱动的异步流水线；后者更常用，因为不会阻塞调用线程。

### Q66 Linux 上 AIO 是真正的异步 IO 吗？

**标准答案**：不是。本机实测 accept 与 read 的完成回调都跑在 `InnocuousThread-24` 上，这是 JDK 内部线程。Linux 上 JDK 用 epoll 加线程池模拟异步：一个线程 epoll_wait，就绪后由线程池执行实际读写，再调用完成处理器。Windows 上才是真正的 IOCP。

**追问**：Linux 的原生 AIO 为什么不用？——`io_setup`/`io_submit` 主要用于文件且限制多（需要 O_DIRECT、不支持 socket），不适合网络 IO。

### Q67 AsynchronousChannelGroup 是干什么的？

**标准答案**：异步通道的资源组，绑定一个 `ExecutorService` 用来处理 IO 事件与分派完成处理器。包文档说「异步通道绑定到一个异步通道组以共享资源」。可以在创建通道时指定组，不指定就用默认组。

**追问**：默认组用的是什么线程池？——本机实测回调跑在 `InnocuousThread` 上，是 JDK 内部管理的线程；自定义组可以传自己的线程池。

### Q68 AIO 为什么没有流行起来？

**标准答案**：三个原因。Linux 上没有性能优势（本质是 epoll 加线程池）；回调模型让代码难读、异常难处理、上下文难传递；Netty 选择了 NIO 加自己的事件模型，生态没有往 AIO 走。JDK 21 之后虚拟线程出现，阻塞模型重新可用，AIO 的定位更尴尬。

**追问**：AIO 有适合的场景吗？——文件 IO 的异步读写、Windows 上的高并发网络服务；但 Java 服务端主要跑在 Linux 上，所以实际很少用。

### Q69 BIO、NIO、AIO 的线程模型分别是什么？

**标准答案**：BIO 每连接一线程；NIO 少量线程跑事件循环加 Selector，业务交给线程池；AIO 发起后立刻返回，完成后由线程池回调。本机实测：20 连接时 BIO 是 26 个线程，NIO 仍是 6 个。

**追问**：AIO 的线程数呢？——回调跑在 group 的线程池里，线程数取决于池的大小，与连接数无直接关系。

### Q70 虚拟线程改变了什么？

**标准答案**：JDK 21 的 JEP 444 让「每连接一个虚拟线程」变得可行：代码像 BIO 一样直白，阻塞时让出载体线程，不占用操作系统线程。并发能力接近 NIO，代码复杂度接近 BIO。

**追问**：虚拟线程有什么注意点？——在 `synchronized` 块里阻塞会 pinning 住载体线程（JDK 24 已修复大部分场景）；不适合 CPU 密集型任务；线程本地变量要谨慎使用。

### Q71 虚拟线程能替代 NIO 吗？

**标准答案**：多数业务场景可以。Spring Boot 加虚拟线程就能支撑高并发，不需要手写 Selector。但在需要极致吞吐、精细控制事件循环、实现协议解析器、或者要与 native 库交互时，仍然要用 NIO 或 Netty。

**追问**：Netty 会因为虚拟线程被淘汰吗？——不会。Netty 提供的是完整的网络框架（编解码、粘包拆包、背压、内存池），这些不是虚拟线程能替代的。

### Q72 怎么判断该用 BIO、NIO 还是虚拟线程？

**标准答案**：连接数少（几十）且活跃度高用 BIO 或虚拟线程；连接数多（上万）且大部分时间空闲用 NIO 或虚拟线程；需要实现网络协议或极致优化用 Netty。默认建议虚拟线程，因为代码最简单且并发够用。

**追问**：虚拟线程在什么情况下不如 NIO？——需要精细控制读写事件、需要零拷贝、需要处理半包与粘包、或者单个连接需要非常高的吞吐。

## 10 工程实践与排错

### Q73 Tomcat 用的是哪种 IO 模型？

**标准答案**：默认 NIO（`Http11NioProtocol`），底层是 Java NIO 加 Selector。还有 NIO2（AIO 实现，实际很少用）与 APR（native，本质也是 epoll）。BIO 连接器在 Tomcat 8.5 之后已被移除。

**追问**：怎么切换？——在 `server.xml` 的 Connector 里改 `protocol` 属性，或者用 Spring Boot 的 `server.tomcat.protocol` 配置。

### Q74 Netty 为什么在 Linux 上用 native epoll？

**标准答案**：为了用边缘触发、`EPOLLONESHOT`、`SO_REUSEPORT` 等Java NIO 没有暴露的特性，以及减少一层封装开销。Netty 会检测平台，有 native 库就用 native，没有就退回 Java NIO。

**追问**：边缘触发带来什么好处？——减少 epoll_wait 的返回次数，同一个连接的多次读事件合并成一次，降低系统调用开销。

### Q75 怎么排查 IO 性能问题？

**标准答案**：先看线程数与状态（`jstack`），是不是大量线程卡在 read；再看系统调用（`strace` 或 `/proc/<pid>/io`），是不是读写次数异常；再看缓冲区（是不是每次新建、是不是用了直接内存）；最后看网络（`ss` 看连接状态、重传、缓冲区）。

**追问**：本机没有 strace 怎么办？——用 `/proc/<pid>/io` 的 `syscr` 与 `syscw` 统计系统调用次数，本机实测就是这样做的。

### Q76 什么是半包与粘包？

**标准答案**：TCP 是字节流，没有消息边界。一次 read 可能读到半条消息（半包），也可能读到多条消息（粘包）。解决办法是在应用层定义消息边界：固定长度、分隔符、长度前缀（最常用）。

**追问**：NIO 里怎么处理？——维护一个累积缓冲区，每次读到数据追加进去，尝试按协议解析，解析出完整消息就处理并移除，剩余留着等下一批。

### Q77 什么是背压？NIO 里怎么实现？

**标准答案**：背压是「下游处理不过来时，上游要慢下来」。NIO 里通过控制 OP_WRITE 实现：读到的数据写不出去时停止读（取消 OP_READ），等写出去了再恢复。这样对端的发送缓冲区满了，TCP 流量控制会自然让它慢下来。

**追问**：不处理背压会怎样？——内存里堆积大量待写数据，最终 OOM。

### Q78 IO 线程模型对 GC 有什么影响？

**标准答案**：每连接一线程时，线程栈占内存但不算堆；NIO 用少量线程，但缓冲区可能大量分配在堆上，增加 GC 压力；用直接内存可以把这部分移出堆，但要有池化管理，否则频繁 malloc。Netty 的池化 ByteBuf 就是为了减少 GC 与分配开销。

**追问**：怎么观测？——看 GC 日志里的分配速率，看 JMX 的 BufferPool，用 NMT 看 native 内存分布。

### Q79 一次网络 IO 的完整路径是什么？

**标准答案**：网卡收到数据放入内核缓冲区，内核通知 socket 可读（epoll 就绪），应用调用 read 把数据复制到用户缓冲区，应用处理，调用 write 把结果复制到内核 socket 缓冲区，内核发出去。中间可能经过零拷贝（sendfile 省掉用户空间那两次）。

**追问**：哪一步最容易成为瓶颈？——通常是「等待数据」这一步（网络延迟），其次是「复制」与「系统调用」（零拷贝优化对象），最后是应用处理。

### Q80 怎么验证一个 IO 优化是否生效？

**标准答案**：用可量化的指标对比：系统调用次数（`/proc/<pid>/io` 的 syscr/syscw）、上下文切换次数（`vmstat` 的 cs）、线程数（`jstack`）、吞吐与延迟（压测工具）、CPU 使用率。本机验证零拷贝就是对比三种方式的 syscr/syscw 与耗时。

**追问**：为什么要看系统调用次数而不只看耗时？——因为耗时受磁盘缓存、网络缓冲区、机器负载影响波动大；系统调用次数是确定性的，更能反映机制差异。

## 实战复盘

（由用户补充：每场面试后把答不上来的点、被追问到的细节、实际项目里踩过的坑写在这里。）
