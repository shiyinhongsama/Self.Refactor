---
uid: 2026-12-25-0001
title: Java IO、NIO 与 AIO：阻塞、多路复用与零拷贝
type: concept
domain: 后端
stack: java
topic: Java基础/IO与NIO
status: seed
created: 2026-12-25
updated: 2026-12-25
source:
  - 用户指派：自检清单阶段一 P1「IO、NIO、AIO：阻塞与非阻塞、多路复用、epoll、零拷贝」（2026-12-25 选定专题，复用 后端/Java/Java基础/ 目录）
  - 本机实测环境：OpenJDK 25.0.4.1 LTS（Temurin），Linux 7.3.6-16-omarchy；无 strace 与 perf，改用 /proc/self/io 的 syscr 与 syscw 统计读写系统调用次数，用 /proc/self/fd 与 /proc/self/maps 观察底层实现；实测程序为 ~/.local/share/kb-lab/IOLab.java（含 Sink 接收端 sink.py）
  - epoll(7) 手册页（LT 与 ET 的五步例子、ET 必须读到 EAGAIN、interest list 与 ready list、max_user_watches）https://man7.org/linux/man-pages/man7/epoll.7.html
  - sendfile(2) 手册页（内核态拷贝、in_fd 不能是 socket、最多 0x7ffff000 字节）https://man7.org/linux/man-pages/man2/sendfile.2.html
  - JDK 25 FileChannel 文档（transferTo 可能少于请求、不改变 position、map 对大文件更高效）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/channels/FileChannel.html
  - JDK 25 java.nio.channels 包文档（多路复用比线程阻塞模型更可伸缩、就绪只是提示不是保证、AIO 绑定 AsynchronousChannelGroup 与 ExecutorService）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/channels/package-summary.html
  - JDK 25 ByteBuffer 文档（capacity、position、limit、mark 与 flip、clear、compact、rewind）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/ByteBuffer.html
  - JDK 25 Selector 文档（select、selectNow、selectedKeys、wakeup）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/channels/Selector.html
  - JDK 25 AsynchronousSocketChannel 文档（Future 与 CompletionHandler 两种完成方式）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/channels/AsynchronousSocketChannel.html
related:
  - "[[Java IO、NIO 与 AIO：阻塞、多路复用与零拷贝（面试题）]]"
  - "[[操作系统进程与内存管理]]"
  - "[[Java 并发核心机制]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/java
  - type/concept
  - status/seed
---

# Java IO、NIO 与 AIO：阻塞、多路复用与零拷贝

> 本文把 Java 的三代 IO API 放回操作系统的上下文里讲：BIO 对应阻塞 read，NIO 对应 epoll 多路复用，AIO 在 Linux 上其实是用线程池模拟的异步。所有关键结论都在本机用 JDK 25 验证过，验证手段是 `/proc/self/io` 的系统调用计数与 `/proc/self/fd` 的 fd 类型，而不是靠记忆。

## 1. 边界、五个模型与实测环境

### 1.1 这篇笔记解决什么问题

Java 的 IO 面试题通常问三个层次：BIO、NIO、AIO 的区别；多路复用是怎么回事；零拷贝是什么。这三个问题其实分别对应操作系统里的三个概念——线程是否阻塞、谁来监视多个 fd、数据要不要经过用户空间。只背 API 名字答不到点上，必须回到系统调用与内核行为。

本文按「模型 → API → 内核 → 实测」的顺序展开，每一层都给出可验证的证据。

### 1.2 五种 IO 模型

POSIX 把 IO 分成五种模型，划分标准是「发起读之后，线程在等什么」。

**阻塞 IO**：调用 read，线程一直卡到数据到达并复制到用户空间缓冲区。

**非阻塞 IO**：fd 设为非阻塞，read 在没有数据时立即返回 EAGAIN，应用自己轮询。

**IO 多路复用**：用 select、poll 或 epoll 让一个线程监视多个 fd，任一就绪就返回，再去 read。read 本身仍是阻塞的。

**信号驱动 IO**：注册 SIGIO，数据就绪时内核发信号，应用在信号处理函数里 read。

**异步 IO**：发起读之后立刻返回，内核把数据复制到用户缓冲区后再通知应用。整个 IO 包括数据复制都由内核完成。

关键区分点：前四种在「数据从内核复制到用户空间」这个阶段都会阻塞线程，属于同步 IO；只有第五种是真正的异步。

```mermaid
flowchart TD
    A[应用发起读] --> B{线程在哪一步等待}
    B -->|等到数据到达并复制完| C[阻塞 IO]
    B -->|立刻返回 EAGAIN 自己轮询| D[非阻塞 IO]
    B -->|等内核说哪个 fd 就绪| E[多路复用<br/>select poll epoll]
    B -->|等信号再自己读| F[信号驱动 IO]
    B -->|不等 内核复制完才通知| G[异步 IO]
    C --> H[同步 IO]
    D --> H
    E --> H
    F --> H
    G --> I[真正的异步]

    classDef sync fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a
    classDef async fill:#dcfce7,stroke:#15803d,color:#14532d
    class C,D,E,F,H sync
    class G,I async
```

### 1.3 实测环境与手段

本机是 OpenJDK 25.0.4.1（Temurin），内核 Linux 7.3.6。没有 strace、perf、bpftrace，所以系统调用次数改用 `/proc/self/io` 统计——这个文件里有 `syscr`（读系统调用次数）、`syscw`（写系统调用次数）、`rchar`、`wchar`，在操作前后各读一次相减，就能看出某种写法到底调用了多少次 read 与 write。

底层实现则看 `/proc/self/fd` 与 `/proc/self/maps`：前者能看到 `anon_inode:[eventpoll]` 这样的 fd 类型，后者能确认文件是否真的被映射进地址空间。

## 2. Java IO：阻塞模型与装饰器

### 2.1 Stream 抽象

`java.io` 的核心是流：`InputStream` 与 `OutputStream` 按字节读写，`Reader` 与 `Writer` 按字符读写。流是单向的、阻塞的：调用 `read()` 时如果没数据，线程就卡在那里，直到有数据、到达末尾或抛异常。

流之间可以套装饰器：`BufferedInputStream` 加缓冲、`DataInputStream` 读基本类型、`InputStreamReader` 把字节流转成字符流。装饰器模式让功能可以自由组合，但也容易套太多层，每层都有一次数据拷贝。

### 2.2 每连接一线程的代价

阻塞模型下，一个连接必须占一个线程，否则这个连接的读操作会卡住别人。本机实测：基线线程数 6，接 20 个连接后变成 26 个线程，多出来的 20 个是 `IO-worker-0` 到 `IO-worker-19`。

这个模型在连接数少、每连接活跃度高时很简单高效；连接数上万时，线程栈内存与上下文切换会成为瓶颈。这也正是 NIO 出现的原因。

## 3. NIO 三件套

### 3.1 Buffer、Channel、Selector

`java.nio` 把 IO 抽象成三件事：**Buffer** 是数据容器，**Channel** 是数据通道，**Selector** 是多路复用器。

JDK 的包文档对这套设计的定位说得很清楚：「多路复用、非阻塞 IO 比面向线程的阻塞 IO 可伸缩得多，它由选择器、可选择通道与选择键提供」。换句话说，NIO 的价值不是「更快」，而是「用更少的线程支撑更多的连接」。

### 3.2 一个必须记住的警告

包文档里有一句话值得原样记住：「选择键表明它的通道对某个操作就绪，这是一个提示，而不是保证……执行多路复用 IO 的代码必须写成能在提示被证明错误时忽略它」。

意思是 `select()` 说可读，不代表 `read()` 一定能读到数据——可能被别的线程读走了，可能是虚假唤醒。所以 `read()` 返回 0 或 -1 都要正常处理，不能假设「就绪就一定有数据」。

### 3.3 与 Stream 的区别

Stream 是单向的，Channel 是双向的（实现 `ByteChannel` 的可以同时读写）。Stream 的读写直接对着数据源，Channel 的读写必须经过 Buffer。Channel 可以设为非阻塞模式，Stream 不行。

## 4. Buffer 的四个索引

### 4.1 索引含义

`ByteBuffer` 有四个索引：`capacity` 是容量，创建后不变；`position` 是下一个要读或写的位置；`limit` 是可读写的上界；`mark` 是一个备忘位置，可以 `reset()` 回去。

四个索引满足 `0 <= mark <= position <= limit <= capacity`。

### 4.2 状态流转

本机实测，`allocate(8)` 之后逐个操作：

| 操作 | capacity | position | limit | 说明 |
|---|---|---|---|---|
| `allocate(8)` | 8 | 0 | 8 | 写模式 |
| `putInt(0x01020304)` | 8 | 4 | 8 | 写了 4 字节 |
| `flip()` | 8 | 0 | 4 | 切到读模式，limit 设为原 position |
| `get()` | 8 | 1 | 4 | 读到 0x01 |
| `compact()` | 8 | 3 | 8 | 未读数据前移，切回写模式 |
| `clear()` | 8 | 0 | 8 | 清空（只是重置索引，不擦数据） |
| `put` 3 字节后 `flip` | 8 | 0 | 3 | 准备读 |
| `get` 一次后 `mark()` | 8 | 1 | 3 | 标记当前位置 |
| 再 `get` 一次 | 8 | 2 | 3 | 读到第 2 字节 |
| `reset()` | 8 | 1 | 3 | 回到 mark 位置 |
| `position(99)` | — | — | — | 抛 IllegalArgumentException |

几个容易混的点：`clear()` 不删除数据，只把 position 设 0、limit 设 capacity，所以叫 clear 但其实是「重置」；`compact()` 把未读数据复制到开头，适合「读了一部分还要继续写」的场景；`rewind()` 把 position 设 0 但不动 limit，适合「重读一遍」。

```mermaid
stateDiagram-v2
    [*] --> write: allocate
    write --> write: put
    write --> read: flip（limit=position，position=0）
    read --> read: get
    read --> write: clear（position=0，limit=capacity）
    read --> write: compact（未读数据前移）
    read --> read: rewind（position=0）
    read --> read: mark / reset
    write --> [*]
    read --> [*]

    classDef w fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a
    classDef r fill:#dcfce7,stroke:#15803d,color:#14532d
    class write w
    class read r
```

## 5. Channel 与两种模式

### 5.1 常用 Channel

`FileChannel` 读写文件，`SocketChannel` 与 `ServerSocketChannel` 对应 TCP，`DatagramChannel` 对应 UDP。`FileChannel` 不能设非阻塞模式（文件 IO 在 Linux 上总是阻塞的），只有 socket 通道才能注册到 Selector。

### 5.2 阻塞与非阻塞

`configureBlocking(false)` 把通道设为非阻塞：`read()` 没数据时立即返回 0 而不是卡住，`write()` 缓冲区满时返回 0 而不是等。非阻塞模式是 Selector 的前提——如果 read 会卡住，单线程事件循环就没意义了。

代价是应用要自己处理「读到 0」「写到 0」这些情况，代码比阻塞模型复杂得多。

### 5.3 分散读与聚集写

`ScatteringByteChannel.read(ByteBuffer[])` 把数据依次填进多个 buffer（分散读），`GatheringByteChannel.write(ByteBuffer[])` 把多个 buffer 的数据依次写出（聚集写）。这在「头部和主体分开存放」的协议里很有用，还能减少一次内存复制。

## 6. Selector 与 epoll

### 6.1 API 与流程

`Selector.open()` 创建选择器，`channel.register(selector, ops)` 注册并声明感兴趣的事件，`selector.select()` 阻塞到有就绪事件，`selector.selectedKeys()` 拿到就绪键集合，处理完要手动 `remove()`，否则下次会重复处理。

### 6.2 底层就是 epoll

本机实测：`Selector.open()` 返回的实现类是 `sun.nio.ch.EPollSelectorImpl`，`/proc/self/fd` 里能看到 `anon_inode:[eventpoll]` 与 `anon_inode:[eventfd]`。这确认了 Linux 上的 Selector 就是 epoll 封装。

epoll(7) 手册页描述了三个系统调用：`epoll_create` 创建实例，`epoll_ctl` 往 interest list 里添加或修改 fd，`epoll_wait` 从 ready list 里取就绪的 fd。手册页还提到「epoll 可以作为边缘触发或水平触发接口使用，并且对大量被监视的 fd 伸缩性很好」。

### 6.3 为什么 epoll 比 select 快

`select` 每次调用都要把整个 fd 集合从用户空间拷到内核，返回后还要遍历所有 fd 找出就绪的，复杂度是 O(n)。`epoll` 用 `epoll_ctl` 一次性注册，内核维护红黑树与就绪链表，`epoll_wait` 只返回就绪的 fd，复杂度与就绪数量相关而不是总数相关。

手册页还提到一个细节：每个被监视的 fd 在 64 位内核上大约占 160 字节，系统用 `/proc/sys/fs/epoll/max_user_watches` 限制每个用户能注册的 fd 总数。

```mermaid
flowchart LR
    subgraph app[应用线程]
        S[Selector.select]
        K[selectedKeys]
        H[逐个处理就绪键]
    end
    subgraph kernel[内核]
        IL[interest list<br/>红黑树]
        RL[ready list<br/>就绪链表]
    end
    S -->|epoll_wait| RL
    RL -->|返回就绪 fd| S
    S --> K --> H
    H -->|read/write| IL
    H -->|处理完 remove| K

    classDef a fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a
    classDef k fill:#dcfce7,stroke:#15803d,color:#14532d
    class S,K,H a
    class IL,RL k
```

## 7. 水平触发与边缘触发

### 7.1 手册页的五步例子

epoll(7) 用一个管道例子讲清两者区别：读端注册到 epoll；写端写入 2 KB；`epoll_wait` 返回读端就绪；读端只读了 1 KB；再次 `epoll_wait`。

如果用边缘触发（EPOLLET），第二次 `epoll_wait` 可能一直阻塞，即使缓冲区里还有 1 KB 数据。原因是边缘触发只在「状态变化」时产生事件：写操作产生了一次事件，被第一次 `epoll_wait` 消费掉了，后续读走 1 KB 不会产生新事件。

如果用水平触发（默认），epoll 的语义等同于 poll，只要缓冲区还有数据就一直报告就绪。

### 7.2 边缘触发的两条规矩

手册页明确说，使用 EPOLLET 应该：使用非阻塞 fd；等到 read 或 write 返回 EAGAIN 之后再等下一个事件。原因就是上面那个例子——如果只读一部分就回去等事件，可能永远等不到。

### 7.3 本机实测

本机用 Java NIO（默认水平触发）做了验证：客户端发 16 字节，服务端每次只读 4 字节，连续三次 `select` 都立即就绪，最后读完剩余 4 字节。这正是水平触发的行为——数据没读完就一直通知。

如果换成边缘触发，第一次 `select` 就绪后只读 4 字节就回去等，第二次 `select` 会阻塞，直到客户端再发新数据。这也是 Netty 在 Linux 上用 native epoll 加边缘触发时，必须循环读到返回 0 的原因。

### 7.4 EPOLLONESHOT

手册页还提到 `EPOLLONESHOT`：事件触发后自动禁用该 fd，需要用 `epoll_ctl` 的 `EPOLL_CTL_MOD` 重新武装。它适合多线程场景——避免多个线程同时被同一个 fd 唤醒。

## 8. 零拷贝的三种层次

### 8.1 传统 read 加 write

读文件再写到 socket，传统写法是 `read` 把数据从内核页缓存复制到用户缓冲区，`write` 再把用户缓冲区复制到内核 socket 缓冲区。数据在用户空间与内核空间之间来回两次，还有四次上下文切换。

本机实测 64 MB 文件、8 KB 缓冲区：`syscr` 增加 8199 次，`syscw` 增加 8192 次（64 MB 除以 8 KB 正好 8192），耗时 35 毫秒。

### 8.2 sendfile

`FileChannel.transferTo` 在 Linux 上对应 `sendfile` 系统调用。sendfile(2) 手册页的描述是：「sendfile 在两个文件描述符之间复制数据。因为复制是在内核里完成的，sendfile 比需要把数据传到用户空间再传回来的 read 加 write 组合更高效」。

本机实测同样的 64 MB：`syscr` 只增加 4 次，`syscw` 只增加 1 次，耗时 14 毫秒。系统调用次数从一万六千多次降到五次，这就是零拷贝的直接证据。

sendfile 有几个限制要记住：`in_fd` 必须支持 mmap 类操作，不能是 socket；Linux 2.6.33 之后 `out_fd` 可以是任意文件，之前必须是 socket；单次最多传输 0x7ffff000 字节（约 2 GB），所以大文件要循环调用。

JDK 的 `transferTo` 文档也提醒：「一次调用可能传输、也可能不传输全部请求的字节」，文件不够长或目标通道非阻塞且缓冲区不足时都会少传，所以必须循环直到传完。它还说明「这个方法不改变本通道的 position」。

### 8.3 mmap

`FileChannel.map` 把文件区域直接映射进地址空间，之后读写内存就是读写文件，缺页时内核才去读磁盘。JDK 文档说「对大文件，这通常比调用普通的 read 或 write 高效得多」。

本机实测：映射 64 MB 文件后遍历，`syscr` 只增加 25 次（缺页不计入 read 系统调用），`/proc/self/maps` 里能确认映射存在；但把映射内容写到 socket 时仍然是一次 `write`，`syscw` 增加 1 次。这说明 mmap 省掉的是「内核到用户空间」这一次拷贝，写出去的那一次仍然要拷贝。

### 8.4 三者对比

| 方式 | 用户空间拷贝次数 | 系统调用（本机 64 MB） | 适用场景 |
|---|---|---|---|
| read 加 write | 2 | 8199 次读、8192 次写 | 通用，需要处理数据 |
| mmap 加 write | 1 | 25 次读、1 次写 | 大文件随机访问、需要修改 |
| transferTo（sendfile） | 0 | 4 次读、1 次写 | 文件原样传输到 socket |

```mermaid
flowchart LR
    subgraph traditional[传统 read 加 write]
        D1[磁盘页缓存] -->|read 拷贝| U1[用户缓冲区]
        U1 -->|write 拷贝| S1[socket 缓冲区]
    end
    subgraph mm[Mmap 加 write]
        D2[磁盘页缓存] -->|映射 无拷贝| U2[用户地址空间]
        U2 -->|write 拷贝| S2[socket 缓冲区]
    end
    subgraph sf[Sendfile]
        D3[磁盘页缓存] -->|内核内直接传输| S3[socket 缓冲区]
    end

    classDef two fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    classDef one fill:#fef9c3,stroke:#a16207,color:#713f12
    classDef zero fill:#dcfce7,stroke:#15803d,color:#14532d
    class U1,S1 two
    class U2,S2 one
    class D3,S3 zero
```

## 9. mmap 与 MappedByteBuffer

### 9.1 怎么用

`FileChannel.map(MapMode, position, size)` 返回 `MappedByteBuffer`。三种模式：`READ_ONLY` 只读，`READ_WRITE` 读写且改动写回文件，`PRIVATE` 写时复制，改动只在内存里不落盘。

映射建立后，访问这块内存就是访问文件。本机实测在 `/proc/self/maps` 里能看到该文件的映射区域，遍历 64 MB 只触发 25 次 read 系统调用，说明缺页不经过 read。

### 9.2 代价与陷阱

**释放时机不可控**：`MappedByteBuffer` 没有显式的 unmap 方法，释放依赖 GC 触发 Cleaner。映射区域在 GC 之前一直占着虚拟地址空间，频繁映射大文件可能耗尽地址空间。

**缺页开销**：第一次访问某一页时触发缺页中断，开销比普通 read 高。顺序遍历大文件时缺页密集，性能可能不如预读。

**文件被截断**：如果映射后文件被其它进程截断，访问越界部分会抛 `SIGBUS`，JVM 层面对应 `RuntimeException`。

**不适合小文件**：映射本身有开销（页表、VMA 结构），几 KB 的小文件用普通 read 更快。

### 9.3 适合什么

大文件、随机访问、需要反复读写同一区域、多个进程共享同一文件。典型例子是数据库的缓冲池、Kafka 的日志段索引、RocketMQ 的 CommitLog。

## 10. 直接内存

### 10.1 堆内与堆外

`ByteBuffer.allocate()` 在堆上分配，`allocateDirect()` 在堆外分配。本机实测两者的关键差异：`allocateDirect(16).isDirect()` 是 true、`hasArray()` 是 false；`allocate(16)` 则是 false 与 true。

`hasArray()` 为 false 意味着不能直接通过 `array()` 拿到字节数组，只能用 `get` 与 `put`，或者 `duplicate()`、`slice()` 派生新 buffer。

### 10.2 为什么要有直接内存

Socket 读写时，内核需要的是一块连续的 native 内存地址。如果 buffer 在堆上，JVM 必须先把堆内数据复制到堆外临时缓冲区，再交给内核；用直接缓冲区就省掉这一次复制。高吞吐的网络框架（Netty）大量使用直接内存，就是为了避免这次复制。

代价是分配与释放更贵：分配要走 `malloc`，释放依赖 Cleaner，不受 `-Xmx` 约束而受 `-XX:MaxDirectMemorySize` 约束。

### 10.3 观测

直接内存的使用量可以通过 JMX 的 `BufferPoolMXBean` 查，name 是 `direct`。本机实测：分配 8 个 1 MB 直接缓冲区后，direct pool 已用 8192 KB；释放引用并 GC 后回到 0，说明 Cleaner 生效了。

排查直接内存泄漏时，除了看这个指标，还可以用 `-XX:NativeMemoryTracking=summary` 加 `jcmd VM.native_memory summary` 看更细的分布。

## 11. AIO 的真实实现

### 11.1 API

Java 7 引入的 NIO.2 提供了 `AsynchronousSocketChannel`、`AsynchronousServerSocketChannel`、`AsynchronousFileChannel`。每个操作有两种完成方式：返回 `Future` 让调用者轮询或等待，或者传 `CompletionHandler` 让回调在完成时执行。

包文档说明了资源模型：「异步通道绑定到一个异步通道组以共享资源。组关联一个 ExecutorService，任务被提交到它来处理 IO 事件并分派完成处理器」。

### 11.2 Linux 上是模拟的

本机实测：`AsynchronousServerSocketChannel` 的 accept 完成回调与 read 完成回调，都跑在名为 `InnocuousThread-24` 的线程上。这个线程属于 JDK 内部线程，不是调用者线程，也不是 ForkJoinPool。

这说明 Linux 上的 AIO 并不是内核层面的异步 IO（Linux 的原生 AIO 即 `io_setup`/`io_submit` 主要用于文件且限制多），而是 JDK 用 epoll 加线程池模拟出来的：一个线程负责 epoll_wait，事件就绪后由线程池执行实际读写，再调用完成处理器。

Windows 上则是真正的 IOCP（I/O Completion Port）。所以「AIO 比 NIO 快」这个说法在 Linux 上通常不成立，只是编程模型不同。

包文档也承认实现是可替换的：「异步通道的实现可以通过插入 AsynchronousChannelProvider 的替代定义或实例来替换……主要是让高级用户在需要极高性能时利用操作系统特定的异步 IO 机制」。

### 11.3 为什么 AIO 没有流行

三个原因：Linux 上没有性能优势（本质是 epoll 加线程池）；回调模型导致代码难读、异常难处理、上下文难传递；Netty 选择了 NIO 加自己的事件模型，生态没有往 AIO 走。

JDK 21 之后虚拟线程出现，阻塞模型重新变得可用，「每连接一个虚拟线程」的写法既简单又能支撑高并发，AIO 的定位更加尴尬。

```mermaid
sequenceDiagram
    autonumber
    participant App as 应用线程
    participant Ch as AsynchronousServerSocketChannel
    participant G as AsynchronousChannelGroup<br/>ExecutorService
    participant K as 内核 epoll

    App->>Ch: accept(null, handler)
    Ch->>G: 注册到 group
    Note over App: 立刻返回，线程可继续
    K-->>G: 有新连接（epoll_wait 返回）
    G->>G: 在线程池里执行 accept
    G->>App: handler.completed(channel)
    App->>Ch: channel.read(buffer, handler)
    K-->>G: 数据就绪
    G->>G: 在线程池里执行 read
    G->>App: handler.completed(bytesRead)
```

## 12. 线程模型的演进

### 12.1 四个阶段

**BIO**：一个连接一个线程。代码最简单，连接数受限于线程数。本机 20 连接占 20 个线程。

**NIO**：一个或少量线程跑事件循环，用 Selector 管理所有连接，业务处理交给线程池。代码复杂，但连接数不再受线程数限制。本机 20 连接仍是 6 个线程。

**AIO**：发起操作立刻返回，完成后回调。代码是回调风格，Linux 上底层仍是 epoll 加线程池。

**虚拟线程**：JDK 21 正式特性（JEP 444），阻塞写法加海量并发。每个连接一个虚拟线程，阻塞时不占用操作系统线程。

### 12.2 虚拟线程改变了什么

虚拟线程让「阻塞模型」重新变得可行：代码像 BIO 一样直白，并发能力接近 NIO。它的代价是调度开销与 pinning 问题（在 synchronized 块里阻塞会把载体线程钉住，JDK 24 已修复大部分场景）。

对多数业务应用，虚拟线程比手写 NIO 更合适；只有在需要极致吞吐、需要精细控制事件循环、或者要实现协议解析器时，才需要直接用 NIO 或 Netty。

```mermaid
flowchart TD
    A[IO 线程模型] --> B[BIO<br/>每连接一线程]
    A --> C[NIO<br/>事件循环加 Selector]
    A --> D[AIO<br/>回调加线程池]
    A --> E[虚拟线程<br/>阻塞写法加海量并发]
    B --> B1[简单<br/>连接数受限]
    C --> C1[复杂<br/>连接数不受限]
    D --> D1[回调难写<br/>Linux 无性能优势]
    E --> E1[简单且高并发<br/>有 pinning 注意点]

    classDef old fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    classDef nio fill:#dbeafe,stroke:#1d4ed8,color:#1e3a8a
    classDef vt fill:#dcfce7,stroke:#15803d,color:#14532d
    class B,B1 old
    class C,C1,D,D1 nio
    class E,E1 vt
```

## 13. 工程实践中的选择

### 13.1 常见框架用什么

Tomcat 支持三种连接器：BIO（已废弃）、NIO（默认）、APR（native，本质也是 epoll）。Netty 在 Linux 上用 native epoll 加边缘触发，在其它平台退回 Java NIO。Kafka 的网络层用 Java NIO，日志传输用 `transferTo`。

### 13.2 怎么选

业务应用用 Spring Boot 加默认 Tomcat，底层是 NIO，不需要自己写 Selector。需要长连接、推送、网关、IM 这类场景，用 Netty。需要把文件快速发出去，用 `FileChannel.transferTo`。

自己手写 Selector 的场景很少，除非是在做框架或中间件。

### 13.3 一个常见的优化顺序

先看线程模型（是不是每连接一线程），再看缓冲区（是不是每次都新建、是不是用了直接内存），最后看系统调用（是不是有零拷贝空间）。顺序反过来容易过早优化。

## 14. 本机实测汇总

环境：OpenJDK 25.0.4.1、Linux 7.3.6。系统调用次数来自 `/proc/self/io` 的 `syscr` 与 `syscw`。

| 主题 | 操作 | 结果 |
|---|---|---|
| 线程模型 | 阻塞 IO 接 20 连接 | 线程从 6 变成 26，多出 IO-worker-0 到 19 |
| 线程模型 | NIO Selector 接 20 连接 | 线程仍是 6，注册 21 个键（1 个 accept 加 20 个 read） |
| Selector | `Selector.open()` | 实现类 `sun.nio.ch.EPollSelectorImpl` |
| Selector | `/proc/self/fd` | 出现 `anon_inode:[eventpoll]` 与 `anon_inode:[eventfd]` |
| Selector | 客户端连上后 `select` | 返回 1，就绪键 1，`isAcceptable` 为 true |
| Buffer | `allocate(8)` 后 `putInt` | position 0 到 4，limit 8 |
| Buffer | `flip` | position 0，limit 4 |
| Buffer | `compact` | 未读数据前移，position 3，limit 8 |
| Buffer | `clear` | position 0，limit 8（数据未擦除） |
| Buffer | `mark` 后 `reset` | position 回到 mark 位置 |
| Buffer | `position(99)` | 抛 IllegalArgumentException |
| 零拷贝 | 64 MB 用 8 KB 缓冲 read 加 write | syscr 加 8199，syscw 加 8192，35 毫秒 |
| 零拷贝 | 64 MB 用 `transferTo` | syscr 加 4，syscw 加 1，14 毫秒 |
| 零拷贝 | 64 MB 用 mmap 遍历再 write | syscr 加 25，syscw 加 1，33 毫秒 |
| mmap | 检查 `/proc/self/maps` | 存在该文件的映射区域 |
| 水平触发 | 客户端发 16 字节，每次读 4 字节 | 连续 3 次 select 就绪，最后读完剩余 4 字节 |
| AIO | accept 与 read 完成回调 | 都跑在 `InnocuousThread-24` |
| 直接内存 | 分配 8 个 1 MB | direct pool 8192 KB，`hasArray` 为 false |
| 直接内存 | 释放引用并 GC | direct pool 回到 0 |

## 15. 常见误解

1. **「NIO 比 BIO 快」**。NIO 的优势是「用更少线程支撑更多连接」，不是单次读写更快；连接少且活跃时 BIO 往往更快，因为没有事件轮询开销。
2. **「NIO 就是非阻塞 IO」**。NIO 是 New IO，包含 Buffer、Channel、Selector 三部分；非阻塞只是其中一个特性。
3. **「select 返回了就一定能读到数据」**。JDK 文档明确说就绪是提示不是保证，`read` 返回 0 或 -1 都要处理。
4. **「Java 的 Selector 是 poll」**。Linux 上是 epoll，本机实测实现类是 `EPollSelectorImpl`，fd 里能看到 eventpoll。
5. **「epoll 一定比 select 快」**。fd 数量少时 select 的拷贝开销可以忽略，epoll 的红黑树与回调反而更复杂；epoll 的优势在 fd 数量大且活跃比例低时才明显。
6. **「边缘触发比水平触发高级」**。边缘触发要求读到 EAGAIN，编程更复杂；Java NIO 默认水平触发，Netty 在 Linux 上用边缘触发。
7. **「零拷贝就是没有拷贝」**。sendfile 省掉的是用户空间那两次拷贝，内核内部仍有 DMA 拷贝；mmap 只省掉一次。
8. **「mmap 一定比 read 快」**。小文件、顺序读、只读一遍的场景，read 加页缓存可能更快；mmap 的缺页与映射开销不容忽视。
9. **「MappedByteBuffer 可以手动释放」**。没有公开 API，只能等 GC 触发 Cleaner。
10. **「直接内存不占内存」**。它不占堆，但占进程的 native 内存，受 `-XX:MaxDirectMemorySize` 限制，泄漏时会 OOM。
11. **「AIO 是真正的异步 IO」**。Windows 上是 IOCP，Linux 上是 epoll 加线程池模拟，本机实测回调跑在 InnocuousThread 上。
12. **「AIO 比 NIO 快」**。Linux 上没有性能优势，只是编程模型不同。
13. **「虚拟线程能替代 NIO」**。多数业务场景可以，但需要极致吞吐或精细事件控制时仍要用 NIO 或 Netty。
14. **`clear()` 会清空数据**。它只重置索引，数据还在，所以叫 clear 但语义是「重置」。
15. **「Buffer 的 position 就是读取位置」**。position 在写模式下是下一个写入位置，在读写模式间靠 flip 与 compact 切换。
16. **「FileChannel 也能注册到 Selector」**。不能，文件通道不支持非阻塞模式，只有 socket 通道能注册。
17. **「一次 transferTo 就能传完整个文件」**。JDK 文档说可能少于请求数，必须循环；sendfile 单次上限约 2 GB。
18. **「IO 模型只是 API 差异」**。它决定线程数、上下文切换次数、内存拷贝次数，是性能问题的常见根源。

## 16. 小结与练习

这篇笔记的主线是「Java 的三代 IO API 对应操作系统的三种机制」。BIO 对应阻塞 read，简单但每连接一线程；NIO 对应 epoll 多路复用，用事件循环换线程数；AIO 在 Linux 上是 epoll 加线程池的模拟，不是真正的异步。零拷贝有三层：read 加 write 两次拷贝，mmap 一次拷贝，sendfile 零次用户空间拷贝。Buffer 的四个索引与 flip、compact、clear 是 NIO 代码出错的常见来源。最后，虚拟线程让阻塞写法重新可用，多数业务不需要手写 Selector。

练习：

1. 用 `ByteBuffer.allocate(8)` 走一遍 put、flip、get、compact、clear，每次打印 capacity、position、limit，解释每一步的变化。
2. 写一个阻塞 IO 服务器接 20 个连接，用 `Thread.getAllStackTraces()` 统计线程数；再改成 Selector 版本，对比线程数。
3. 用 `/proc/self/fd` 确认 Selector 创建后出现了 `anon_inode:[eventpoll]`，并解释这个 fd 的作用。
4. 客户端发 16 字节，服务端每次只读 4 字节，连续三次 select 观察是否持续就绪，说明这是水平触发。
5. 用 `/proc/self/io` 统计 64 MB 文件的三种发送方式的 `syscr` 与 `syscw`，填出第 8 节的表格。
6. 把 `transferTo` 改成只调用一次，观察是否传完；再改成循环，解释为什么 JDK 文档说「可能少于请求数」。
7. 用 `FileChannel.map` 映射一个 64 MB 文件，在 `/proc/self/maps` 里找到映射区域，并统计遍历时的 `syscr`。
8. 分配 8 个 1 MB 直接缓冲区，用 JMX 的 `BufferPoolMXBean` 观察 direct pool 变化，释放后 GC 再看一次。
9. 用 `AsynchronousServerSocketChannel` 写一个回显服务器，打印完成回调所在的线程名，确认它不在调用者线程上。
10. 把同一台服务器分别用虚拟线程与固定线程池实现，逐步增加并发连接数，观察吞吐与线程数的变化。

