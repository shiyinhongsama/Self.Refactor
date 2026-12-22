---
uid: 2026-12-22-0003
title: Java 虚拟机工作原理：内存区域、对象生命周期与类加载
type: concept
domain: 后端
stack: java
topic: JVM/工作原理
status: seed
created: 2026-12-22
updated: 2026-12-22
source:
  - 用户指派：学习专题「JVM 工作原理：内存区域、对象创建与回收、类加载机制」，按 AGENTS.md §2.3 通道一、§5.3 书籍章节标准产出，存放目录新建 `后端/Java/JVM/`
  - https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-2.html
  - https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-5.html
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-12.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ClassLoader.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ref/package-summary.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ref/Reference.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ref/SoftReference.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ref/WeakReference.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ref/PhantomReference.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ref/Cleaner.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/nio/ByteBuffer.html
  - https://docs.oracle.com/en/java/javase/25/vm/java-hotspot-virtual-machine-performance-enhancements.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html
  - https://docs.oracle.com/en/java/javase/25/gctuning/available-collectors.html
  - https://docs.oracle.com/en/java/javase/25/gctuning/introduction-garbage-collection-tuning.html
  - https://docs.oracle.com/en/java/javase/25/gctuning/garbage-first-g1-garbage-collector1.html
  - https://docs.oracle.com/en/java/javase/25/gctuning/z-garbage-collector1.html
  - https://openjdk.org/jeps/158
  - https://openjdk.org/jeps/271
  - https://openjdk.org/jeps/421
  - https://openjdk.org/jeps/439
  - https://openjdk.org/jeps/450
  - https://openjdk.org/jeps/474
  - https://openjdk.org/jeps/490
  - https://openjdk.org/jeps/519
  - https://openjdk.org/jeps/521
  - https://openjdk.org/groups/hotspot/docs/RuntimeOverview.html
  - https://raw.githubusercontent.com/openjdk/jdk25u/master/src/hotspot/share/gc/shared/threadLocalAllocBuffer.inline.hpp
related:
  - "[[Java 基本语法与基本数据结构]]"
  - "[[Java 并发核心机制]]"
  - "[[Java 虚拟机工作原理：内存区域、对象生命周期与类加载（面试题）]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/java
  - type/concept
  - status/seed
---

# Java 虚拟机工作原理：内存区域、对象生命周期与类加载

写 Java 代码时，`new` 一个对象、访问一个静态字段、启动一个线程都非常顺手；但代码真正运行时，`javac` 生成的只是 class 文件，字节码要由 Java 虚拟机加载、验证、解释或编译，对象要在某块内存里分配，没人再引用的对象要由垃圾回收器回收，方法执行前还要确保所属类已经完成初始化。这条链路把**内存区域、对象生命周期、类加载、执行引擎**串成一个整体，也是理解 OOM、GC 停顿、类冲突、JIT 编译和诊断工具的入口。

本章讨论 JVM 的规范模型与 HotSpot 的典型实现，而不是某一门框架的用法。规范基准为 **Java SE 25**（JVMS 第 2 章与第 5 章、JLS 第 12 章、Java SE 25 API 文档与 `java` 命令手册）；本机实测环境为 **OpenJDK Temurin 25.0.4.1 LTS**（`javac 25.0.4.1`，mixed mode，sharing）。JVMS 明确说明自己规定的是抽象机器：它不强制堆的具体布局、GC 算法、对象内部表示或 JIT 优化策略，所以正文会把「规范要求」与「HotSpot 的做法」分开写，避免把某个实现的细节当成所有 JVM 的定律。

本章会多次引用已有笔记：Java 内存模型、线程与锁见 [[Java 并发核心机制]]；类型、数组、字符串与基本数据结构见 [[Java 基本语法与基本数据结构]]。

## 1 JVM 的抽象边界与版本基准

### 1.1 JVM 负责什么，不负责什么

JVMS 第 2 章开头把 JVM 定义为一台抽象机器，并明确它不描述任何具体实现。规范约束的是可观察行为与 class 文件语义，例如：

- 每个线程有私有的程序计数器与 JVM 栈，所有线程共享堆与方法区；堆里分配所有类实例与数组，由自动存储管理系统回收。
- 类或接口以「二进制名 + 定义类加载器」唯一确定；加载、链接、初始化有明确顺序与错误类型。
- 对象在堆中分配，字段先获得默认值，再按 JLS 规定的顺序执行构造；方法调用使用帧，帧里有局部变量数组、操作数栈和运行时常量池引用。
- 字节码校验保证结构安全，符号引用在解析后才变成直接引用；`<init>` 与 `<clinit>` 是两个有特殊语义的方法。

规范**没有**规定的内容同样重要：

- 堆是否连续、是否分代、对象在内存里怎么排布，由实现决定。JVMS §2.7 只说对象表示由实现决定，某些 Oracle 实现会使用句柄间接指向方法表与堆中对象数据。
- GC 用什么算法、是否移动对象、停顿多久，由实现决定。
- 解释器如何执行、何时触发 JIT、编译到哪一层、是否做逃逸分析，由实现决定。
- 方法区的位置和是否压缩、是否回收，规范不强制；逻辑上它属于堆，但简单实现可以不回收也不压缩。

这也是为什么「JVM 内存结构」这个说法有歧义：**JVMS 的运行时数据区**和 **HotSpot 的实际内存池**不是一张图。Metaspace、Code Cache、压缩类空间、直接内存这些名字来自 HotSpot 与 JDK API，不是 JVMS §2.5 直接使用的术语。后文会逐层对应。

### 1.2 本章使用的版本坐标

与内存和 GC 相关的关键版本变化，需要先说清楚：

- **JDK 9**：永久代移除，方法区元数据移到本地内存的 **Metaspace**；统一 JVM 日志（JEP 158）与统一 GC 日志（JEP 271）随 JDK 9 落地，`-Xlog` 取代旧的 `-XX:+PrintGC*` 系列作为主要观测方式；Compact Strings 默认开启。
- **JDK 7 起**：Tiered Compilation 默认用于 server VM；JDK 6u23 起 Escape Analysis 与 Compressed Oops 在 64 位 HotSpot 默认支持并默认启用（compressed oops 在堆小于约 32 GB 时生效）。
- **JDK 21**：Generational ZGC（JEP 439）作为可选模式引入。
- **JDK 23**：JEP 474 把 Generational ZGC 变成 `-XX:+UseZGC` 的默认模式。
- **JDK 24**：JEP 490 移除 non-generational ZGC；JEP 450 引入实验性的 Compact Object Headers。
- **JDK 25**：JEP 519 把 Compact Object Headers 从 experimental 转为 product，但仍默认关闭；JEP 521 把 Generational Shenandoah 从 experimental 转为 product，但 Shenandoah 默认仍是 single generation。

HotSpot 的 GC 默认值随版本和机器规格而变：Java 25 在 server-class 机器上默认 **G1**；小堆、单核等场景可能不同。所有 `-XX` 默认值都以 `java -XX:+PrintFlagsFinal -version` 或 `jcmd VM.flags` 在本机实际输出的为准，不能把某一台机器上的 ergonomic 结果当成跨环境常量。

## 2 运行时数据区与线程模型

### 2.1 JVMS §2.5 定义的六个区域

JVMS §2.5 把运行时数据区分为「随 JVM 启动创建、随 JVM 退出销毁」和「随线程创建、随线程结束销毁」两类。按线程归属整理如下：

| 区域 | 线程归属 | JVMS 定位 | 典型溢出/错误 |
|---|---|---|---|
| pc（程序计数器）寄存器 | 每线程私有 | 当前正在执行的 JVM 指令地址；正在执行 native 方法时值未定义 | 不抛 OOM |
| JVM 栈 | 每线程私有 | 存放帧；可固定大小，也可动态扩展收缩；不要求连续 | 栈溢出抛 `StackOverflowError`；初始栈或扩展内存不足抛 `OutOfMemoryError` |
| native method stacks | 通常每线程 | 服务于 native 方法；规范允许由常规 C 栈承担，属于可选结构 | 溢出 `StackOverflowError`，扩展失败 OOM |
| 堆（heap） | 所有线程共享 | 所有类实例与数组分配处；启动时创建；由 GC 回收；可固定或扩展收缩；不要求连续 | `OutOfMemoryError` |
| 方法区（method area） | 所有线程共享 | 存每类结构：运行时常量池、字段与方法数据、方法与构造器代码（含 `<init>`、`<clinit>`） | `OutOfMemoryError` |
| 运行时常量池 | 逻辑上随方法区 | 每个类或接口一份，来自 class 文件的 `constant_pool`，类创建时构造 | 类加载/解析中的 `OutOfMemoryError` 或链接错误 |

几个容易忽略的规范细节：

- **JVM 栈里的帧可以堆分配**。JVMS §2.5.2 明确说栈除了压帧和弹帧外不会被直接操作，因此帧可以在堆上分配，栈内存也不必连续。这解释了两个现象：栈深度受 `-Xss` 限制，但 `StackOverflowError` 不是 C 栈真的耗尽；大量线程的帧与线程栈本身也会占用本地内存。
- **方法区逻辑上属于堆**，但规范允许简单实现不回收、不压缩它。HotSpot 的实现选择是把类的元数据放到本地内存的 Metaspace，而不是 Java 堆里。
- **运行时常量池不等于字符串常量池**。前者是每个类/接口一份的 class 文件常量表映射；后者是 JVM 的全局字符串驻留机制。JVMS §5.1 规定字符串字面量对应的 `CONSTANT_String_info` 引用：若 `String.intern()` 已有相同码点序列的实例则复用，否则创建并 intern。二者在 HotSpot 里有不同存储位置，不能混为一谈。
- **堆不需要连续**，现代 GC 用分 region、分块的方式管理堆，完全不要求一整块连续地址。

### 2.2 规范区域与 HotSpot 内存池的对应

HotSpot 并不按 JVMS 的区域名逐一分配内存块。理解对应关系，才能读懂 `jcmd` 与 `VM.native_memory` 的输出：

```mermaid
flowchart TB
    subgraph proc["进程地址空间 / 本地内存 (native memory)"]
        subgraph jvm["HotSpot JVM"]
            HEAP["Java Heap<br/>对象实例与数组<br/>由 GC 管理"]
            META["Metaspace<br/>类元数据、方法数据<br/>本地内存"]
            CCS["Compressed Class Space<br/>压缩类指针空间"]
            CODEC["Code Cache<br/>JIT 编译后的机器码<br/>分段: non-nmethods / profiled / non-profiled"]
            TSTACK["Thread Stacks<br/>每个 Java 线程的栈<br/>-Xss 控制"]
            DIRECT["Direct Buffer Memory<br/>NIO direct buffer<br/>-XX:MaxDirectMemorySize 限制"]
            GCSTRUCT["GC / Compiler 结构<br/>卡表、标记位图、编译器缓冲等"]
        end
    end
    OBJ["对象头、字段、数组元素"] --> HEAP
    CLS["Class 元数据、运行时常量池"] --> META
    CLS --> CCS
    JIT["热点方法机器码"] --> CODEC
    THREAD["Java 线程"] --> TSTACK
    NIO["ByteBuffer.allocateDirect"] --> DIRECT
    ROOT["JVM 根对象"] --> HEAP

    classDef heap fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef meta fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef code fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    classDef native fill:#9B59B6,stroke:#4A235A,color:#FFFFFF;
    classDef data fill:#E67E22,stroke:#7A4100,color:#FFFFFF;
    class HEAP heap;
    class META,CCS meta;
    class CODEC code;
    class TSTACK,DIRECT,GCSTRUCT native;
    class OBJ,CLS,JIT,THREAD,NIO,ROOT data;
```

对应的几个结论：

- **Java Heap** 受 `-Xmx` 等参数控制；堆内对象共享，所有线程都能访问，GC 负责回收。
- **Metaspace** 存类的元数据，JDK 8 起不再属于 Java 堆；`-XX:MaxMetaspaceSize` 默认不限制（本机显示无界），`-XX:MetaspaceSize` 是首次触发 GC 的阈值而不是硬上限。类加载泄漏（例如反复生成代理类）会先撑爆 Metaspace。
- **Compressed Class Space** 与 `-XX:+UseCompressedClassPointers` 配套，是压缩类指针能寻址的类元数据空间；本机在 `-Xmx128m` 下 `Class space` 的 reserved 约 1 GB 固定虚拟保留区，committed 只有几百 KB。
- **Code Cache** 存 JIT 生成的机器码，不是规范里的「方法代码」唯一位置——字节码本身在 class 元数据里，解释器也会执行字节码。JDK 25 默认 `ReservedCodeCacheSize` 约 240 MB，Tiered Compilation 下默认开启分段。
- **Thread Stacks** 是每个 Java 线程的本地栈；在 Linux/x64 上 `-Xss` 默认 1024 KB（Linux/Aarch64 与 macOS/Aarch64 默认 2048 KB）。创建线程时就需要为栈保留/提交内存，线程数过多可能先因本地内存不足抛 OOM，而不是堆不够。
- **Direct Buffer Memory** 是 NIO direct buffer 分配的空间，通常位于 GC 堆之外。`ByteBuffer` 文档提醒 direct buffer 的创建与释放成本较高、内存 footprint 不直观；它适合大、长生命周期、面向 native I/O 的缓冲。`-XX:MaxDirectMemorySize` 未显式设置时 JVM 自动选大小；显式设小可以快速复现 direct 内存 OOM。
- **GC / Compiler 结构** 也占本地内存，例如 G1 的卡表与 remembered set、标记位图、JIT 编译器缓冲。它们不体现在 `Runtime` 的堆使用量里，但会出现在 `NativeMemoryTracking` 的 `GC`、`Compiler` 分类里。

### 2.3 帧：局部变量、操作数栈与动态链接

方法调用时，JVM 为被调方法在当前线程的 JVM 栈里创建新帧；帧在方法正常结束或突然抛出异常后销毁。JVMS §2.6 规定帧包含三部分：

- **局部变量数组**：按槽（slot）索引。`int`、`float`、引用、`returnAddress` 各占一个槽；`long`、`double` 占两个连续槽，使用较小索引访问。实例方法的第 0 个槽固定是 `this`；参数按声明顺序从 0（或实例方法的 1）开始占用。局部变量数组的最大深度由编译期确定并写入 `Code` 属性。
- **操作数栈**：后进先出的求值栈；`long`、`double` 对栈深度的贡献是 2，其他类型贡献 1。最大深度同样编译期确定。
- **动态链接**：帧持有引用，指向当前方法所属类的运行时常量池；方法的符号引用在调用点附近解析，符号引用在首次解析后（按实现可能延迟）变成直接引用。

```mermaid
sequenceDiagram
    autonumber
    participant Caller as 调用者线程帧
    participant FrameA as 方法 A 的帧
    participant FrameB as 方法 B 的帧
    participant Pool as 运行时常量池
    Caller->>FrameA: invoke 指令压入参数
    FrameA->>Pool: 解析 B 的符号引用
    Pool-->>FrameA: 返回直接引用/方法定位结果
    FrameA->>FrameB: 创建帧：局部变量数组 + 操作数栈 + 动态链接
    FrameB->>FrameB: 执行字节码，读写操作数栈
    FrameB-->>FrameA: 正常返回：压回结果、恢复调用者 pc
    FrameA->>FrameA: 异常返回则清理帧、不压结果

    Note over FrameA,FrameB: 帧可分配在 JVM 栈上，也可由实现堆分配；规范只约束压帧与弹帧语义
```

方法返回时结果是否压入调用者操作数栈取决于返回指令；异常结束属于突然完成（abrupt completion），帧被移除且不产生返回值。理解帧的结构，才能解释栈帧里的局部变量为什么会影响对象的可达性（即使在方法末尾不再使用某个引用，本地变量槽也可能仍持有它，直到作用域结束或覆盖），这也是排查内存滞留时看堆转储要关注线程栈的原因之一。

### 2.4 JVM 生命周期与退出

JVM 启动时会创建初始类或接口，完成加载、链接、初始化后调用 `main`（JVMS §5.2）。启动参数中与本章相关的有 `-Xms`/`-Xmx`、`-Xss`、`-XX:MetaspaceSize`/`-XX:MaxMetaspaceSize`、`-XX:MaxDirectMemorySize`、GC 选择、`-Xlog` 与 `-XX:NativeMemoryTracking`。容器环境中 `-XX:+UseContainerSupport`（Linux 上默认开启）影响可用 CPU 与内存的感知，堆的 ergonomic 默认值会随容器限制变化。

退出时机除了 `main` 返回，还有最后一个非守护线程结束、`System.exit` 或异常终止；退出时不会保证执行未完成的 `finalize()` 或异步清理动作。`System.gc()` 只是建议触发 GC，是否执行、是否做 full GC 取决于实现。

## 3 对象的创建、初始化与内存布局

### 3.1 从 `new` 到构造器体：JLS 与 JVMS 的协作

一句 `new Foo(args)` 在 Java 源语言和虚拟机层面分为多个阶段。JLS §12.5 描述语言层顺序，JVMS 用 `new`、`invokespecial <init>` 等指令实现：

1. **类准备**：如果 `Foo` 尚未加载/验证/准备/初始化，先完成对应阶段；初始化触发规则见后文第 7 章。
2. **分配内存**：为新实例分配足够容纳本类及所有超类实例变量的空间，包括被隐藏的同名字段（子类若重新声明同名字段，对象里两份都占空间）。空间不足抛 `OutOfMemoryError`。
3. **默认值**：所有实例变量（含父类）先被统一设为默认值：数值为 0/0.0、`boolean` 为 false、引用为 null。
4. **构造器执行**：参数入局部变量 -> 处理显式 `this()`/`super()`（隐式则调用父类无参构造器）-> 按源码文本顺序执行本类的实例变量初始化器与实例初始化块 -> 执行构造器体剩余语句。
5. **返回引用**：对象初始化完毕，引用作为 `new` 表达式的结果返回。

```mermaid
flowchart TD
    START["执行 new Foo(args)"] --> CHECK{"Foo 已加载/链接/初始化?"}
    CHECK -- 否 --> LOAD["类加载、验证、准备、初始化"]
    CHECK -- 是 --> ALLOC
    LOAD --> ALLOC["分配对象空间<br/>对象头 + 实例字段 + 对齐填充"]
    ALLOC --> FAIL{"空间不足?"}
    FAIL -- 是 --> OOM["抛出 OutOfMemoryError"]
    FAIL -- 否 --> ZERO["所有实例字段写默认值"]
    ZERO --> CTOR["invokespecial Foo.<init>"]
    CTOR --> SUPER["递归执行父类构造器<br/>直到 Object()"]
    SUPER --> INIT["按文本顺序执行<br/>本类实例变量初始化器与实例初始化块"]
    INIT --> BODY["执行本类构造器体剩余语句"]
    BODY --> DONE["返回已初始化对象的引用"]

    classDef entry fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef action fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef error fill:#E74C3C,stroke:#7B241C,color:#FFFFFF;
    classDef decision fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    class START,CTOR entry;
    class LOAD,ALLOC,ZERO,SUPER,INIT,BODY,DONE action;
    class OOM error;
    class CHECK,FAIL decision;
```

两个由规范明确保证、却常被忽略的行为：

- **构造期间动态分派仍然生效**。JLS §12.5 的示例里，父类构造器调用一个被子类重写的方法，实际执行的是子类版本，而此时子类字段初始化器还没执行，读到的仍是默认值（示例先打印 `0`，构造完成后再调用该方法打印 `3`）。工程含义是：不要在构造器里调用可被子类重写的方法，否则子类看到的是「半初始化」状态。
- **初始化器按文本顺序作为块执行**。实例变量初始化器、实例初始化块、构造器体不是按「字段在前、块在中、构造器在后」这种粗略规则，而是按源码出现的文本顺序执行实例初始化器与实例初始化块，再执行构造器体的剩余部分；显式 `this()`/`super()` 决定了父类与本类初始化的先后。静态初始化的文本顺序同理（第 7 章）。

### 3.2 分配路径：TLAB 快速路径与慢路径

JLS 只规定必须分配出足够空间，HotSpot 把实际分配做得更细。典型路径是：

- 每个线程有一个 **TLAB（Thread Local Allocation Buffer）**，位于年轻代。正常小对象分配优先在自己线程的 TLAB 内进行，不需要全局锁；`-XX:+UseTLAB` 默认开启。
- OpenJDK `ThreadLocalAllocBuffer::allocate(size_t size)` 的核心就是比较 TLAB 剩余空间是否足够：`pointer_delta(end(), top()) >= size` 时把 `top` 向前移动 `size` 并返回旧 `top`，否则返回空指针走慢路径。这就是「指针碰撞（bump the pointer）」的快速路径。
- 慢路径会尝试在堆里分配新 TLAB、直接在共享分配区分配、或触发 GC 后再试；如果对象大小超过阈值（例如 G1 中大于等于 region 一半的大对象，属于 humongous），会绕过普通 TLAB 路径直接分配到老年代/大对象区域。
- 多线程共享同一个分配区时需要用 CAS 或锁保证指针推进的原子性；TLAB 的意义就是把这部分竞争移到线程私有区域。

注意这是 **HotSpot 的实现选择**，不是 JVMS 强制的分配算法。不同 JVM 或不同 GC 收集器的分配路径细节不同。

### 3.3 对象在 HotSpot 里的布局

JVMS §2.7 不规定对象内部结构。HotSpot 64 位实现下，一个普通对象通常由三部分组成：

1. **对象头**：包含 mark word（运行状态标记，如哈希码、GC 分代年龄、锁状态标记等）和类指针（klass pointer，指向元数据，用于确定类型）。数组对象还多一个 4 字节的数组长度字段。
2. **实例字段**：按字段类型与对齐要求排布（HotSpot 会对字段重排以减少填充；引用字段在压缩指针开启时是 4 字节）。
3. **对齐填充**：对象总大小按 8 字节对齐（`-XX:ObjectAlignmentInBytes` 默认 8，可设为 8 到 256 之间的 2 的幂）。

在默认配置下，普通对象头通常是 12 字节（8 字节 mark word + 4 字节压缩类指针），因此一个没有字段的 `new Object()` 为了 8 字节对齐会变成 16 字节。启用 **Compact Object Headers**（JEP 450 在 JDK 24 experimental，JEP 519 在 JDK 25 product，默认关闭）后，对象头压缩为 8 字节，类指针被压进对象头；JEP 519 说明该特性不与旧的 stack locking 同时启用，并要求压缩类指针。JOL 0.17 的输出里把这个布局标为 `(Lilliput)`，这是工具沿用的历史称呼，笔记中仍按 JEP 的正式名称 Compact Object Headers 表述。

**压缩普通对象指针（Compressed Oops）** 与类指针压缩相关但不同：

- 64 位 HotSpot 默认启用 `-XX:+UseCompressedOops`（JDK 6u23+ 默认支持并启用，堆小于约 32 GB 时 ergonomic 生效）。堆中字段里保存的 managed pointer 使用 32 位偏移表示：由于堆中对象按 8 字节对齐，32 位偏移可以表示约 4 GB 个对象单位，即大约 32 GB 堆范围；取地址时把偏移乘以 8 再加 heap base。
- Zero-Based Compressed Oops 尝试把 Java 堆映射到虚拟地址 0，从而省掉加 heap base 的一步；堆小于 4 GB 时还可以直接用字节偏移省掉乘 8。
- `-XX:ObjectAlignmentInBytes` 增大对齐会减少对象大小上限与堆上限的换算空间：堆上限约为 `4GB * ObjectAlignmentInBytes`，同时对象间空隙变大。
- 对象头里的 class pointer 压缩由 `-XX:+UseCompressedClassPointers` 控制，需要专门的 Compressed Class Space；它与 compressed oops 不是同一个开关。

### 3.4 本机实测：JOL 对象布局

在 `/tmp/jvm-run` 下用 JOL 0.17 对几个类做 `ClassLayout.parseInstance(...).toPrintable()`，JDK 25.0.4.1 默认配置下的结果节选如下：

| 对象 | 默认布局 | 启用 `-XX:+UseCompactObjectHeaders` | 说明 |
|---|---|---|---|
| `new Object()` / 无字段空类 | 16 bytes | 8 bytes | 默认 12 字节头 + 4 字节对齐填充；compact 后 8 字节头 |
| 一个引用字段 | 16 bytes | 16 bytes | 默认头 12 + 引用 4；compact 头 8 + 引用 4 + 对齐 4 |
| 两个 `int` 字段 | 24 bytes | 16 bytes | compact 头 8 + 8 字节字段正好对齐 |
| `int` + `long` + `byte` + 引用混合类 | 32 bytes | 32 bytes | HotSpot 重排字段：默认 `long` 放 16、`int` 放 12、`byte` 放 24、引用放 28；compact 下 `long` 放 8、`int` 放 16、`byte` 放 20、引用放 24 |
| `new int[0]` | 16 bytes | 16 bytes | 数组头 8 + 类指针 4 + 长度 4 |
| `new int[4]` | 32 bytes | 32 bytes | 数组头 12 + 长度 4 + 4 * 4 字节 |

JOL 默认布局中 `Object` 的打印片段：

```text
LayoutDemo$Empty object internals:
OFF  SZ   TYPE DESCRIPTION               VALUE
  0   8        (object header: mark)     0x0000000000000001 (non-biasable; age: 0)
  8   4        (object header: class)    0x01040210
 12   4        (object alignment gap)
Instance size: 16 bytes
```

这些数字说明三件事：对象大小会因字段重排与对齐而变化，不能简单用「字段之和 + 固定头」推算；压缩指针让引用字段通常只占 4 字节；Compact Object Headers 确实能降低小对象 footprint，但 JEP 519 明确说 **non-goal 不是把 compact 布局改成默认**，JDK 25 需要显式加 `-XX:+UseCompactObjectHeaders` 才启用。JEP 519 给出的测试数据（例如 SPECjbb2015 某配置下 heap 减少 22%、CPU time 减少 8%）是测试观察而非性能承诺，跨版本应自行验证。

## 4 对象存活、引用与清理

### 4.1 可达性，而不是「有没有指针」

垃圾回收器管理堆内存的前提是回答「哪些对象还活着」。JLS §12.6 与 `java.lang.ref` 包文档用**可达性（reachability）**而不是「引用计数为零」来定义：

- **强可达（strongly reachable）**：存在一条从 GC roots 出发、不经过任何 `Reference` 对象（即不穿过 reference 的 referent 链）的强引用路径，则该对象强可达。GC root 的集合由实现决定，典型包括各线程栈帧中的局部变量、静态字段、JNI 全局引用、已加载类的静态数据、同步监视器等。
- **软可达（softly reachable）**：不是强可达，但可以通过一个 soft reference 到达。`SoftReference` 会在内存需求压力下由 GC 决定清除，通常用于内存敏感缓存；规范保证在 JVM 抛 `OutOfMemoryError` 之前，所有指向软可达对象的软引用都已被清除。
- **弱可达（weakly reachable）**：不是强可达也不是软可达，但可以通过 weak reference 到达。`WeakReference` 不阻止 referent 被 finalize 与回收，通常用于规范化映射（如 `WeakHashMap`）或「可有可无的关联对象」。
- **幻象可达（phantom reachable）**：不是以上任意一种，对象已经 finalized，并且某些 phantom reference 指向它。`PhantomReference` 的 `get()` 永远返回 null，用于对象被回收前的清理调度。
- **不可达（unreachable）**：以上都不是，对象可以被回收。

```mermaid
stateDiagram-v2
    [*] --> 强可达: GC roots 经强引用到达
    强可达 --> 软可达: 强引用断开，仅 soft reference 指向
    软可达 --> 弱可达: 内存压力清除 soft reference
    强可达 --> 弱可达: 强引用断开，仅 weak reference 指向
    弱可达 --> 幻象可达: weak reference 清除、对象已 finalize
    幻象可达 --> 不可达: phantom reference 入队并完成清理
    强可达 --> 不可达: 强引用断开且无其他可达路径
    不可达 --> [*]: 内存被回收复用

    note right of 弱可达
        weak reference 清除后对象可进入 finalization
        （如果类定义了 finalize 且 finalization 仍启用）
    end note
    note right of 幻象可达
        PhantomReference.get() 恒为 null
        Cleaner 的 cleaning action 在 phantom 可达后执行
    end note
```

这里有一个和「引用计数」的根本区别：循环引用（A 引用 B、B 引用 A）在引用计数下永远归零不了，但如果没有 GC root 能到达它们，两者都是不可达的，可以被回收。**可达性分析从 GC roots 出发做图遍历**，不依赖引用计数。

### 4.2 三种 Reference 与 ReferenceQueue

`java.lang.ref` 包中 `Reference` 是 sealed 类，只允许 `SoftReference`、`WeakReference`、`PhantomReference` 三个直接子类；它们相比普通强引用多了一层与 GC 的协作：

- 创建引用时可以传入一个 `ReferenceQueue<? super T>`。当 GC 判定 referent 的可达性发生变化并清除引用时，会把该 `Reference` 对象加入队列；程序可以 `poll()`/`remove()` 取出并做后续处理。
- `ReferenceQueue` **不反向持有**引用对象；如果引用对象自身已经不可达，就不会被放入队列（也不会被清理线程看到），这是使用队列做资源回收时需要注意的陷阱。
- `Reference.get()` 返回 referent（phantom 永远返回 null）；`clear()` 主动断开；`refersTo(T)` 判断当前是否仍指向给定对象；`reachabilityFence(Object)` 强制调用点之前对象保持强可达。
- 内存一致性：`reachabilityFence(x)` 之前的动作 happens-before GC 清除/入队/清理动作；GC 清除先于入队，入队先于出队，出队先于 Cleaner 的清理动作。这组 happens-before 是引用 API 能安全协作的基础。

`clear()` 与 GC 之间存在竞态：如果线程判断对象不再使用并调用 `clear()`，编译器或 CPU 可能提前认为对象已死；`Reference.reachabilityFence(x)` 用来阻止「对象提前不可达」。在需要把对象生命周期与 native 资源释放严格绑定的场景，这比仅调用 `clear()` 更可靠。

`Cleaner`（Java 9 引入）是 `finalize()` 的替代方案之一：

- `Cleaner.register(obj, action)` 注册一个清理动作；对象进入 phantom 可达状态后，由 Cleaner 线程调用一次（除非已经显式调用了 `clean()`）。
- Cleaner 使用守护线程处理队列；清理动作不能捕获或强引用被清理对象，否则对象永远无法变成 phantom 可达。
- 清理动作可能与显式关闭并发：`Cleaner.clean()` 调用后通常不会重复执行同一个清理动作；依赖清理动作做「及时释放」仍然不可靠，因为 GC 何时运行不可控。需要确定性释放时仍应使用 `try-with-resources` 或显式 `close()`。

`ByteBuffer.allocateDirect` 的 direct buffer 的回收就依赖这类机制：堆内对象很小，但真正占内存的是堆外 direct memory，必须依靠 Cleaner 或显式释放路径回收，因此大量创建短命 direct buffer 很容易造成本地内存耗尽。

### 4.3 finalize 的退场

JLS §12.6 仍然描述 finalization 语义：不可达对象如果可被 finalize，可能在回收前被调度执行 `finalize()`，执行后如果对象没有「复活」则可被回收。但现代 Java 明确不鼓励使用它：

- `Object.finalize()` 自 Java 9 起标注 `@Deprecated(since="9", forRemoval=true)`；JEP 421（JDK 18 交付）把 finalization 标记为「弃用并计划移除」，并提供 `--finalization=disabled` 用于提前测试禁用；如果 future release 禁用或移除 finalization，GC 就不会调用 `finalize()`。
- 即使启用，`finalize()` 的调用时机也不确定，可能无限延迟；`finalize()` 可以复活对象；它运行在未指定的线程上、顺序任意；对 GC 性能与安全都是负担（JEP 421 列举了资源泄漏、安全、性能、可靠性、编程模型等问题）。
- 需要清理资源时优先用 `try-with-resources`；不方便显式关闭的 native 资源用 Cleaner（或 `java.lang.foreign` 的 `Arena` 等现代资源管理机制）；不要用 finalize 做业务逻辑。

### 4.4 类卸载

JLS §12.7 规定类/接口的卸载由实现决定：**实现可以卸载类，但前提是其定义类加载器（defining class loader）可以被 GC 回收**。由 bootstrap class loader 加载的类不得卸载。卸载对应用透明，同一个类在后续可以被重新加载。

由此可以推出常见的实践判断：

- 自定义类加载器加载的类，只要该 ClassLoader 实例还被引用、其加载的类还有实例可达或Class 对象被引用，类就无法卸载。
- 应用服务器、热部署、动态代理、脚本引擎反复生成类时，如果持有旧 ClassLoader 的引用泄漏，Metaspace 会持续上涨；排查时要能分析类加载器引用链（MAT、`jcmd GC.class_stats` 等工具）。

## 5 垃圾回收基础与分代模型

### 5.1 GC 要做的四件事与基本算法

Oracle Java 25 GC Tuning 文档把 GC 的职责概括为：向操作系统申请与归还内存、把内存分给应用、判断哪些内存仍在使用、回收不再使用的部分。HotSpot 收集器采用的技术包括：分代回收与年龄晋升、多线程并行、与应用并发执行后台工作、压缩存活对象以回收连续空间。

四种算法是理解所有收集器的共同基础：

| 算法 | 基本做法 | 优点 | 主要代价 |
|---|---|---|---|
| 标记-清除（mark-sweep） | 从 GC roots 标记存活对象，清除未标记对象 | 不需要移动对象，存活对象多时也有基础可用 | 产生内存碎片；清除阶段需要遍历整个堆 |
| 复制（copying / scavenging） | 把存活对象复制到另一块空间，原空间整块回收 | 分配快（指针碰撞）、无碎片 | 需要预留空间；存活率高时复制成本大 |
| 标记-压缩（mark-compact） | 标记后将存活对象向一端移动压缩 | 无碎片，适合老年代 | 移动对象与修正引用有成本 |
| 分代收集（generational） | 按对象年龄分区，多数新对象在小块年轻代回收，老对象在老年区回收 | 利用「大多数对象朝生夕死」的经验假设，用较小代价回收大量垃圾 | 需要处理跨代引用（记忆集/卡表）、晋升与停顿 |

「弱分代假设」不是说所有对象都短命，而是说年轻对象中垃圾比例通常远高于老对象，因此频繁、廉价地回收年轻代最划算。HotSpot 的 G1、Parallel、Serial 都是分代收集器；ZGC 从 JDK 21 起有 generational 模式，JDK 24 后默认也是 generational；Shenandoah 的 generational 模式在 JDK 25 转 product，但默认仍为 single generation。

### 5.2 GC Roots、安全点与并发正确性

「从 GC roots 出发做标记」听起来简单，难点在于应用线程一边改引用、一边分配对象，GC 如何得到一致的图。关键机制包括：

- **安全点（safepoint）**：HotSpot 的许多 VM 操作（包括许多 GC 停顿点）要求所有 Java 线程到达安全点后暂停。HotSpot 采用协作式轮询（cooperative polling）：线程执行到安全点轮询位置时检查是否需要阻塞；VMThread 发起操作，线程在安全点停住后 VM 才继续。native 代码中的线程可以继续执行，但回到 Java 时要检查。长时间不返回 safepoint 的原生代码或死循环会造成其他线程等待（safepoint 停顿异常）。
- **write barrier / read barrier**：并发或增量回收时，应用线程在读写引用时要执行额外检查或记录，保证 GC 能看到「标记期间新建立的引用」或维护记忆集。ZGC 使用 load barrier 与 store barrier；G1 使用写屏障维护卡表和 SATB 标记等。
- **卡表与 remembered set**：分代回收只需要扫描年轻代时，如何知道老年代有没有指向年轻代的引用？用记忆集记录潜在引用；G1 用 card（默认 512 字节的堆逻辑分区）表示近似位置，remembered set 条目是这些卡的压缩引用；ZGC 的 remembered set 用精确位图记录 potential field 地址，双缓冲切换。
- **停顿类型**：stop-the-world（STW）表示暂停所有应用线程；「并发（concurrent）」表示 App 线程与 GC 线程同时运行；「并行（parallel）」表示多个 GC 线程同时工作。GC 日志里的 `Pause Young` / `Pause Full` 是 STW 停顿点，收集器在两次停顿之间做并发标记、引用处理、清理等工作。

### 5.3 分代收集的典型流程

以典型的分代模型（不是 G1 特有）为例：

```mermaid
flowchart LR
    NEW["新建对象"] --> EDEN["Eden<br/>TLAB 分配"]
    EDEN -->|Young GC 后存活| SURV["Survivor 区<br/>年龄 +1"]
    SURV -->|再次 Young GC 存活| SURV
    SURV -->|年龄达到阈值<br/>或 Survivor 空间不足| OLD["老年代"]
    EDEN -->|Young GC 未标记| FREE["回收复用"]
    SURV -->|未存活| FREE
    OLD -->|Old / Mixed / Full GC<br/>标记后存活| OLD
    OLD -->|未标记| FREE

    classDef young fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef old fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef gc fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    class EDEN,SURV young;
    class NEW,OLD old;
    class FREE gc;
    subgraph 年轻代 Young
        EDEN
        SURV
    end
    subgraph 老年代 Old
        OLD
    end
```

- 对象出生在 Eden，TLAB 也位于 Eden。Eden 满触发 Young GC（evacuation）：从 roots 找到存活对象并复制到 Survivor 或老年代；未被标记的对象直接回收。
- Survivor 中的对象每经历一次 GC 年龄增长；年龄达到晋升阈值后进入老年代，或者 Survivor 空间不足以容纳存活对象时按实现策略晋升。
- 老年代满时触发老年代相关收集：不同收集器叫法不同（G1 有 Concurrent Start / Remark / Cleanup、Mixed collection，必要时退化为 Full GC；Parallel/Serial 有 Full GC）。
- 大对象策略因收集器而异：G1 把大小大于等于 region 一半的对象视为 humongous，直接分配到老年代；ZGC generational 允许大对象分配在年轻代。不要把「大对象一定直接进入老年代」当成跨收集器定律。

## 6 HotSpot GC 收集器与 Java 25 边界

### 6.1 Java 25 可选的收集器

Oracle Java 25 GC Tuning 的 collectors 文档列出四种主要选择（并说明 Shenandoah 在 OpenJDK 中的存在与 JEP 521 的演进）：

| 收集器 | 定位与典型机制 | 适合场景 | 主要开关 |
|---|---|---|---|
| Serial | 单线程执行全部 GC 工作，无线程通信开销；分代、复制/标记压缩 | 单处理器、小数据集（约 100 MB 以内），停顿要求不严格 | `-XX:+UseSerialGC` |
| Parallel | 多线程吞吐量收集器，分代，类似 Serial 的算法但并行加速 | 多处理器、中等到大数据集，吞吐优先，可接受约 1 秒级停顿 | `-XX:+UseParallelGC` |
| G1 | 默认收集器；分 region 的分代收集器，增量、并行、大多并发、STW 的 evacuation 收集器；有 pause-time goal | 从较小机器到多 GB 大内存的广泛场景，希望较高概率满足停顿目标同时保持吞吐 | `-XX:+UseG1GC`（通常默认） |
| ZGC | 低延迟收集器，大部分昂贵工作与 App 并发，停顿通常在 1 毫秒内、与堆大小基本无关；JDK 24 起只保留 generational 模式 | 响应时间优先、堆从数百 MB 到多 TB，愿意牺牲一些吞吐换取极短停顿 | `-XX:+UseZGC` |
| Shenandoah | OpenJDK 的低延迟收集器；JDK 21 起有 single generation 默认模式，JEP 521（JDK 25）把 generational 模式转为 product | 低延迟场景的另一个选择，具体取决于发行版与堆需求 | `-XX:+UseShenandoahGC`；generational 模式在 JDK 25 不再需要 `-XX:+UnlockExperimentalVMOptions` |

选型上，Oracle 文档给出的建议是：先让 JVM 自己选；必要时先调堆大小与分代，再考虑换收集器。数据量 ≤100 MB 且单核可用 Serial；峰值吞吐优先、能接受较长停顿可用 Parallel 或默认收集器；响应时间比吞吐重要且停顿要短选 G1；延迟要求极高选 ZGC。默认收集器不是「性能最好的收集器」，它是在吞吐、停顿与资源占用之间的默认折中。

### 6.2 G1 的结构与一次回收周期

Oracle Java 25 G1 文档的核心要点：

- **Region 划分**：堆被划分为大小相等的连续虚拟内存区域 region（大小范围 1 MB 到 512 MB，具体由 ergonomics 决定，常见默认在 1 MB 到 32 MB 之间）；region 是分配与回收的单位。逻辑上分为年轻代（Eden regions、Survivor regions）、老年代（Old regions），以及跨多个 region 的 humongous regions。
- **应用分配**：普通对象分配到年轻代 Eden regions；humongous 对象（大小 ≥ region 一半）直接分配到老年代连续的 region 序列，最后剩下的空间在对象回收前浪费。
- **停顿与 Evacuation**：G1 在 STW 停顿中完成回收：把 collection set 里存活的对象从源 region 复制到目标 region（年轻代目标取决于年龄，可到 Survivor 或 old；老年代到 old；humongous 通常不移动，只有死亡才回收，极端 Full GC 才可能移动），并修正引用。Evacuation failure 时无法及时移动对象，会触发补救：保留失败 region、重新调度，必要时退化为 in-place STW 压缩的 Full GC。
- **Concurrent marking 与周期**：G1 的周期由 young-only 与 space-reclamation 两部分组成。年轻代普通回收（Normal Young）在 Eden 满时发生；随着晋升增加老年代占用，达到阈值后触发 Concurrent Start 开始并发标记；Remark 完成标记、引用处理、类卸载、回收空 region；Cleanup 决定是否进入 space-reclamation；随后 Mixed collections 同时回收年轻代与部分老年代 region；直到候选 region 清空再回到 young-only。如果应用在收集活跃度信息期间就耗尽了内存，backup 是 Full GC（整个堆的 STW 压缩）。
- **Remembered Set**：G1 用卡表记录跨区域引用。remembered set 条目是 card 的压缩引用；card 默认是 **512 字节**的堆逻辑分区。G1 按 region group 管理 remembered set，回收前先合并成完整 remembered set 去重、裁剪。young region 始终维护 remembered set，其他 region 大多惰性创建。
- **Collection Set**：一次回收要清理的源 region 集合。包含年轻代 region、humongous region、老年代候选 region。候选的收集效率由活跃数据量（live data 越少越优先）与连接度（连接度低优先）估算；区分必须收集的 mandatory 与时间允许时收集的 optional，space-reclamation 的回收量由停顿时间目标限制。

```mermaid
flowchart TD
    YO["Young-Only Phase<br/>年轻代回收大量进行"] -->|老年代占用达到阈值| CS["Concurrent Start<br/>开始并发标记<br/>(可被 concurrent mark undo)"]
    CS --> REM["Remark<br/>完成标记 / 引用处理<br/>类卸载 / 回收空 region"]
    REM --> CL["Cleanup<br/>决定是否进入 space-reclamation"]
    CL -->|空间充足/无需老年代回收| YO
    CL -->|需要回收老年代| PM["Prepare Mixed<br/>准备 mixed young collection"]
    PM --> SR["Space-Reclamation Phase<br/>Mixed Collections<br/>回收年轻代 + 部分老年代 region"]
    SR -->|候选 region 清空| YO
    SR -.->|Evacuation Failure / 空间耗尽| FGC["Full GC<br/>in-place STW 压缩全堆"]
    FGC --> YO

    classDef young fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef concurrent fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef cleanup fill:#9B59B6,stroke:#4A235A,color:#FFFFFF;
    classDef fallback fill:#E74C3C,stroke:#7B241C,color:#FFFFFF;
    class YO,PM young;
    class CS,REM,SR concurrent;
    class CL cleanup;
    class FGC fallback;
```

G1 的「高概率满足 pause-time goal」不代表每次停顿都绝对达标；官方文档明确它不提供硬实时保证。`-XX:MaxGCPauseMillis` 是目标不是承诺，调小目标会让 G1 选择更少的 region 进行回收、可能更早触发并发周期，并不一定降低总吞吐。

### 6.3 ZGC 与 Generational ZGC

ZGC 的目标是极低停顿。Oracle Java 25 ZGC 文档和 JEP 439 的描述可以整理为：

- ZGC 把最昂贵的工作（标记、重定位/压缩、引用处理）与应用线程**并发**执行，停顿通常短于 1 毫秒，且停顿时间与堆大小无关；适合堆大小从数百 MB 到多 TB 且响应时间优先的场景，代价是部分吞吐。Oracle 文档说明 ZGC 通常只需配置 `-Xmx` 等少量参数，默认自动调整线程数与晋升策略。
- **Generational ZGC（JEP 439，JDK 21 交付）** 把堆分为 young 与 old 两个逻辑代，各自独立回收，让年轻对象被更频繁、更廉价地回收。它实现了两个核心挑战：
  - **Colored pointers**：堆中对象字段里的引用是带元数据的 64 位指针，低位保存标记/重定位等状态，高位是对象地址；JVM 栈与寄存器中保存的是不带颜色的 colorless pointer，由屏障负责转换。
  - **Load barrier / Store barrier**：在应用读写引用时插入。Store barrier 负责着色、维护 remembered set（记录 old-to-young 潜在引用，JDK 25 的 generational ZGC 使用每个 potential field 一 bit 的位图并用双缓冲切换，而不是 G1 式卡表）、以及 SATB 标记（记录被覆盖掉的旧引用）；Load barrier 负责去除颜色、修复被移动对象留下的 stale pointer。这样标记工作从 load barrier 转移到 store barrier，优化了执行更频繁的 load barrier 快路径。
  - ZGC 的年轻代回收不是「一次 pass 就搬走所有存活对象」的 scavenging 模式，而是先标记存活、再重定位两个 pass；因此可以先得到完整活跃信息，在没有空闲 region 时也能压缩到已搬空的区域，并且按 region 密度决定哪些 region 原地 aging、哪些值得疏散。它也允许大对象直接分配在年轻代。
  - JEP 439 指出非分代 ZGC 曾用多映射内存降低 load barrier 开销，会把同一堆映射到三段虚拟地址，使 `ps` 显示约三倍内存；Generational ZGC 不再使用多映射内存，改为在屏障里显式处理 colorless/colored 指针转换，从而内存报告更直观，也为更大堆上限留出空间。
- **版本边界**：JEP 474（JDK 23）把 `-XX:+UseZGC` 的默认模式改为 generational；JEP 490（JDK 24）移除非分代 ZGC，`-XX:+UseZGC` 只剩 generational 模式，`-XX:+/-ZGenerational` 变为 obsolete 并在设置时打印警告（Oracle 25 文档称该选项被移除，以 JEP 490 的「obsolete warning」口径为准，二者的实际可观察差异是旧配置可能只警告或未来版本不再识别）。ZGC 的 `-Xmx` 与 `-XX:SoftMaxHeapSize` 影响堆上限与软上限，默认会 uncommit 未使用内存（`-XX:-ZUncommit` 禁用，默认 `-XX:ZUncommitDelay=300s`）；`-Xms` 与 `-Xmx` 相等时 uncommit 被隐式禁用。

### 6.4 本机 GC 日志观察

同一段分配 32 KB 数组、共 4000 轮、每 40 轮保留一个（最终保留 100 个 chunk）的 `GcDemo`，在 `-Xmx64m` 下分别使用四种收集器，`-Xlog:gc` 输出形态差异明显（JDK 25.0.4.1，节选）：

```text
$ java -Xmx64m -Xlog:gc -cp out GcDemo
[0.002s][info][gc] Using G1
[0.031s][info][gc] GC(0) Pause Young (Normal) (G1 Evacuation Pause) 35M->2M(64M) 0.918ms
[0.034s][info][gc] GC(1) Pause Young (Normal) (G1 Evacuation Pause) 30M->2M(64M) 0.447ms
[0.038s][info][gc] GC(2) Pause Young (Normal) (G1 Evacuation Pause) 37M->3M(64M) 1.003ms
retained=100 chunks

$ java -XX:+UseZGC -Xmx64m -Xlog:gc -cp out GcDemo
[0.002s][info][gc] Using The Z Garbage Collector
... GC(3) Minor Collection (Allocation Rate) 28M(44%)->14M(22%) 0.001s

$ java -XX:+UseParallelGC -Xmx64m -Xlog:gc -cp out GcDemo
[0.002s][info][gc] Using Parallel
... Pause Young (Allocation Failure) 17M->1M(61M) 0.506ms

$ java -XX:+UseSerialGC -Xmx64m -Xlog:gc -cp out GcDemo
[0.002s][info][gc] Using Serial
... Pause Young (Allocation Failure) 18M->1M(61M) 0.655ms
```

这段输出只用于展示日志语义：G1 显示 `Pause Young (Normal) (G1 Evacuation Pause)`；ZGC 显示 `Minor Collection` 以秒为单位（毫秒级停顿）；Parallel/Serial 显示 `Pause Young (Allocation Failure)`。日志中的 `35M->2M(64M)` 表示回收前/回收后堆使用量与当前容量；不同版本与 JDK build 的措辞可能略有差异。日志开关历史：JDK 9 起统一日志（JEP 158）取代了旧 GC 日志 flag，JEP 271 把 GC 日志迁到 `-Xlog:gc` 体系，`-Xloggc` 等价于 `-Xlog:gc:file=...`，旧 flag 不再保证兼容旧解析器。

## 7 类加载生命周期与初始化

### 7.1 加载、链接、初始化

JVMS 第 5 章把一个类或接口的生命周期分为：

```mermaid
flowchart TD
    START["类加载器发起加载"] --> LOADED["已加载<br/>找到字节码、defineClass"]
    LOADED --> VERIFY["验证中<br/>格式与字节码约束"]
    VERIFY -->|通过| PREP["已准备<br/>静态字段默认值、加载约束"]
    PREP --> RESOLVE["解析中<br/>符号引用解析（可延迟/可提前）"]
    RESOLVE -->|链接完成| READY["可初始化"]
    PREP -->|实现延迟解析| READY
    READY --> INIT["初始化中<br/>首次主动使用，执行 <clinit>"]
    INIT -->|正常完成| DONE["已初始化"]
    INIT -->|抛出异常| ERROR["错误态<br/>ExceptionInInitializerError"]
    ERROR -->|后续主动使用| NCDEF["抛出 NoClassDefFoundError"]
    LOADED -->|加载/派生失败| LOADFAIL["ClassFormatError / NoClassDefFoundError 等"]
    VERIFY -->|失败| VFAIL["VerifyError"]
    RESOLVE -->|失败| RFAIL["LinkageError 子类"]

    classDef loaded fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef inprogress fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    classDef ready fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef failed fill:#E74C3C,stroke:#7B241C,color:#FFFFFF;
    class LOADED,PREP loaded;
    class VERIFY,RESOLVE,INIT inprogress;
    class READY,DONE ready;
    class ERROR,LOADFAIL,VFAIL,RFAIL,NCDEF failed;
```

各阶段的关键语义：

- **加载（Loading）**：JVM 根据二进制名找到一个类的 class 文件字节码表示，并由此创建类或接口。类/接口由「二进制名 + 定义类加载器」唯一确定；数组类由 JVM 直接创建，不是由某个非数组类加载出来——引用类型数组的定义加载器是组件类型的定义加载器，基本类型数组由 bootstrap 加载器定义。
- **验证（Verification，§5.4.1）**：确保二进制表示结构正确，满足静态与结构约束；不满足抛 `VerifyError`。验证失败后，后续再次验证同一类总是以同一错误失败。
- **准备（Preparation，§5.4.2）**：为类变量（static 字段）分配内存并设默认值，**不执行**它们的显式初始化器（那些在初始化阶段执行）；可预计算方法表，并施加加载约束。`static final` 的编译期常量在准备/解析阶段就与常量值关联，不在 `<clinit>` 里赋值。
- **解析（Resolution，§5.4.3）**：把运行时常量池里的符号引用动态解析为具体实体（类、字段、方法、方法句柄、动态常量、调用点等）。实现可选择延迟解析（首次使用时逐个解析）或提前解析（验证时批量解析）；解析失败抛 `IncompatibleClassChangeError` 子类（如 `NoSuchMethodError`、`NoSuchFieldError`、`IllegalAccessError`、`InstantiationError`）或 `LinkageError` 等；native 方法绑定缺失抛 `UnsatisfiedLinkError`。
- **初始化（Initialization，§5.5）**：执行 JVM 调用 `<clinit>` 的过程，按 JLS §12.4 的触发规则与加锁流程进行。

加载/派生阶段常见错误类型（JVMS §5.3.5）：`ClassFormatError`、`UnsupportedClassVersionError`（class 文件版本高于 VM 支持）、`NoClassDefFoundError`、`ClassCircularityError`、`IncompatibleClassChangeError`、`LinkageError`；`ClassNotFoundException` 是加载器找不到类时抛出的受检异常，若加载失败发生在 JVM 请求加载类的过程中，JVM 侧可能包装为 `NoClassDefFoundError`。

### 7.2 `<init>` 与 `<clinit>`

JVMS §2.9 区分两种特殊方法：

- **`<init>`（实例初始化方法）**：定义在类（不是接口）中、名为 `<init>`、返回 `void`；对应 Java 源语言的构造器。它只能由 `invokespecial` 在未初始化实例上调用；不能用普通方法调用指令直接调用。
- **`<clinit>`（类/接口初始化方法）**：每个类或接口至多一个，名为 `<clinit>`、返回 `void`；class 文件版本 51.0（Java 7）及以上要求带 `ACC_STATIC` 且无参数（Java 9 起要求无参）。多条静态初始化语句和静态字段初始化器被编译器合并为一个 `<clinit>`，按文本顺序执行。

`<clinit>` 必须显式声明 `static` 的要求由 Java 7 引入，无参要求由 Java 9 引入。`javac` 生成 class 时还会把类是否是接口、有无构造器、字段初值、常量折叠等体现在 class 文件中；不要用 `static` 关键字直接推断字节码里一定存在 `<clinit>`——没有静态初始化内容时编译器可以不生成 `<clinit>`。

### 7.3 何时会触发初始化：JLS §12.4.1

一个类或接口 T 会在以下「主动使用」首次发生时初始化（初始化前完成验证和准备）：

1. T 是类且创建 T 的新实例（`new T()`）。
2. 调用 T 声明的 `static` 方法。
3. 赋值 T 声明的 `static` 字段（`putstatic`）。
4. 使用 T 声明的 `static` 字段且该字段**不是编译期常量变量**（`getstatic`），包括读取；接口中非常量字段同样触发。
5. 调用 `java.lang.reflect` 的某些反射方法（如 `Class.forName(name, true, loader)`、`Method.invoke` 等；具体方法 JLS §12.4.1 列表为准）。
6. T 的子类初始化时（类初始化先初始化其超类，以及声明了至少一个 default 方法的超接口；但接口初始化不主动初始化其超接口）。
7. 某个超接口声明了 default 方法且类初始化需要该接口时（同上一条）。

以及几个**不触发**的情况：

- 通过子类名访问父类的静态字段/方法时，只初始化实际声明该字段/方法的类，不会初始化子类。
- 引用的静态字段是**编译期常量变量**（`static final` 基本类型或 String 的字面量初始化器），且编译器做了常量折叠时，不会触发该类初始化。注意：用 `new` 或运行时表达式初始化的 `static final` 不是编译期常量，会触发初始化。
- 访问数组的 `length`、创建数组类型、调用 `Class` 对象上的某些不涉及初始化的方法（如 `Class.forName(name, false, loader)`）都不触发初始化。
- `Class.forName(name, false, loader)` 加载但不初始化；`Class.forName(name, true, loader)` 在加载后初始化。
- 初始化不会在 JLS §12.4.1 列出的其他情况下主动发生，包括使用类变量以外的途径、调用静态方法所在类已经被初始化等。

### 7.4 初始化的并发细节：唯一锁、递归与失败记忆

JLS §12.4.2 给出了一个相当具体的并发过程。每个类或接口 C 有一个唯一的初始化锁 `LC`，Class 对象状态分为四种：已验证并准备但未初始化、正在由某线程初始化、已初始化、错误态。初始化 C 的步骤：

1. 获取 `LC`。
2. 若另一个线程正在初始化 C，释放锁并阻塞等待初始化完成的通知，然后重新检查。
3. 若**当前线程**正在初始化 C（递归请求，例如 A 的 `<clinit>` 里通过 B 又回到 A），释放锁并正常完成本次初始化请求（不会死锁）。
4. 若 C 已初始化完成，释放锁，无需动作。
5. 若 C 处于错误态，释放锁并抛 `NoClassDefFoundError`。
6. 否则记录当前线程正在初始化 C，释放锁。
7. 先初始化 C 的常量变量。
8. 若 C 是类，先递归初始化其超类，以及所有「声明了至少一个 default 方法」的超接口，顺序按直接实现接口的 `extends`/`implements` 枚举（左到右、递归地先枚举父接口再枚举自身）。若某个 S 初始化突然中断，则 C 被标记为错误态、通知等待线程并重新抛出同一个异常。
9. 判断是否启用断言。
10. 按源码文本顺序执行类变量初始化器与静态初始化块（对接口则是字段初始化器）。
11. 正常完成则把 C 标记为已初始化并通知所有等待线程；若抛出异常 E：如果 E 不是 `Error` 子类，创建 `ExceptionInInitializerError` 包装它并改抛该错误（若创建都 OOM 则改抛 OOM），把 C 标记为错误态、通知等待线程，抛出替换后的异常。

由此得到几个实践结论：

- **同一个类只会成功初始化一次**，多线程同时触发时一个线程执行，其余线程等待；失败也会被记住，后续使用直接抛 `NoClassDefFoundError` 而不是重新执行 `<clinit>`。
- **超接口只有在声明 default 方法时才会被主动初始化**；只含常量的接口不会因为实现类初始化而被初始化。
- **递归初始化不死锁**，当前线程再次请求自己正在初始化的类时直接继续。但不同类的初始化顺序如果跨线程相互等待，仍然可能出现复杂的死锁；`<clinit>` 中启动线程并等待其使用本类就是典型风险。
- 实现可以在确定类已初始化后省略锁获取与释放，但必须保持相同的 happens-before 内存可见性；JIT 也可生成快速路径跳过已初始化的检查。

### 7.5 本机实测：初始化触发顺序

`InitOrder` 在同一类中声明了 `Parent.value`（非编译期常量静态字段）、`Parent.CONST`（`static final int CONST = 7`，编译期常量）、`Child extends Parent`、`DefaultIface`（含 default 方法与非常量字段）、`PlainIface`（只有常量字段）、`Impl implements DefaultIface, PlainIface`、`Lazy`。运行结果（JDK 25.0.4.1）：

```text
1) use compile-time constant Child.CONST=7
<clinit> Parent
2) access Parent.value=1
3) new Child()
<clinit> Child
4) new Impl()
  <clinit> DefaultIface
<clinit> Impl
5) Class.forName(Lazy, false)
   loaded=InitOrder$Lazy
6) Class.forName(Lazy, true)
<clinit> Lazy
```

逐条对应规范：

- 第 1 步通过子类名访问父类的编译期常量，编译器已把 `Child.CONST` 折叠为 `7`，**没有**触发 `Parent` 或 `Child` 的初始化。
- 第 2 步首次访问 `Parent.value`（非编译期常量），触发 `Parent` 初始化，打印 `<clinit> Parent`。
- 第 3 步 `new Child()` 触发 `Child` 初始化，同时递归初始化父类（父类已完成），打印 `<clinit> Child`。
- 第 4 步 `new Impl()` 触发 `Impl` 初始化，并因 `DefaultIface` 声明了 default 方法而先初始化它；`PlainIface` 只有常量字段，没有被初始化。因此只打印 `DefaultIface` 与 `Impl` 两行。
- 第 5 步 `Class.forName(name, false, loader)` 只加载不初始化；第 6 步 `initialize=true` 才打印 `<clinit> Lazy`。

## 8 类加载器与双亲委派

### 8.1 类加载器的作用与内建层次

JVMS §5.3 规定每个类都有**定义类加载器（defining class loader）**，它直接调用 `defineClass` 创建该类；发起加载请求的加载器叫**发起类加载器（initiating class loader）**。一个类可以由发起加载器委托给父加载器加载，最终由某个父加载器定义；JVM 记录的是定义加载器。两个类「名字相同但是否相等」取决于二进制名 + 定义加载器是否都相同。

`java.lang.ClassLoader` 文档描述的 JDK 9+ 内建加载器（本机 `ClassLoadDemo` 验证）：

| 加载器 | 角色 | 加载范围 | 本机 `getClassLoader()` 观察 |
|---|---|---|---|
| Bootstrap | VM 内建，通常表示为 `null`，无 parent | 核心 Java SE 运行时类（`java.base` 等，实现相关） | `String.class.getClassLoader()` 为 `null` |
| Platform | 加载平台类：JDK SE API、实现类与 JDK 专属运行时类 | 可由 JDK 定义或安装为 platform loader 或其祖先 | `ClassLoader.getPlatformClassLoader()` 打印 `jdk.internal.loader.ClassLoaders$PlatformClassLoader@...`；`java.sql.Driver` 由它加载 |
| System / Application | 通常加载 class path、module path 与 JDK 工具类 | 平台加载器是它的父/祖先 | `ClassLoadDemo.class.getClassLoader()` 与 `ClassLoader.getSystemClassLoader()` 都是 `jdk.internal.loader.ClassLoaders$AppClassLoader@...` |
| 自定义 ClassLoader | 继承 `ClassLoader` 并覆写 `findClass` 等 | 由实现决定（热部署、插件、脚本引擎等） | `FileLoader` 示例显示 `sample.Hello` 由两个不同实例分别定义 |

JDK 9 引入模块系统后，每个运行时包与运行时模块、类加载器之间存在绑定关系：一个类恰好属于一个运行时包与一个运行时模块；一个类加载器可以创建多个运行时模块的类，但同一个包不能被多个模块「split」。Java SE 25 的 VM 启动层（boot layer）把 `java.base` 关联到 bootstrap class loader；用户可创建自定义 `ModuleLayer`。这部分在类加载器上层增加了可见性约束，但双亲委派仍是类查找的基本策略。

### 8.2 默认双亲委派算法

`ClassLoader.loadClass(String name, boolean resolve)` 的默认实现顺序是：

1. 调用 `findLoadedClass(name)` 检查是否已经加载过该类。
2. 如果有 parent，调用 parent 的 `loadClass(name, false)`；如果 parent 为 `null`，委托给 VM 内建的 bootstrap 加载器。
3. 如果父加载器找不到，再调用自己的 `findClass(name)` 去查找并定义类。
4. 若找到且 `resolve` 为 true，调用 `resolveClass` 解析。
5. 未覆写 `loadClass` 时，整个过程同步在 `getClassLoadingLock(name)` 返回的锁上，保证同一个类不会并发定义两次。

```mermaid
flowchart TD
    REQ["loadClass(name)"] --> LOADED{"findLoadedClass<br/>已加载?"}
    LOADED -- 是 --> RETURN["返回 Class 对象"]
    LOADED -- 否 --> PARENT{"parent 是否存在?"}
    PARENT -- 否 --> BOOT["委托 bootstrap 加载器"]
    PARENT -- 是 --> PLOAD["parent.loadClass(name) 委派"]
    BOOT --> FOUND{"父加载器找到?"}
    PLOAD --> FOUND
    FOUND -- 是 --> RETURN
    FOUND -- 否 --> FIND["自己 findClass(name)<br/>读取字节码 + defineClass"]
    FIND --> RESOLVE{"resolve=true?"}
    RESOLVE -- 是 --> RES["resolveClass 解析符号引用"]
    RESOLVE -- 否 --> RETURN
    RES --> RETURN

    classDef entry fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef action fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef decision fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    classDef result fill:#9B59B6,stroke:#4A235A,color:#FFFFFF;
    class REQ,FIND action;
    class LOADED,PARENT,FOUND,RESOLVE decision;
    class BOOT,PLOAD,RES entry;
    class RETURN result;
```

为什么需要双亲委派？它让核心类始终由可信的 bootstrap/platform 加载，避免应用自己写一个 `java.lang.String` 就替换掉核心类；也让父类加载器加载的类与子类加载器共享一份定义。自定义类加载器应优先覆写 `findClass` 而不是 `loadClass`，这样默认委派链仍然生效；只有明确要打破委派（例如 SPI、热部署、隔离容器）才覆写 `loadClass`，并需要自己处理重复加载与依赖可见性。

### 8.3 并行加载、线程安全与约束

- **parallel capable**：支持并发加载的类加载器应在类初始化时调用 `ClassLoader.registerAsParallelCapable()`；`ClassLoader` 自身默认注册，自定义子类需要自己注册。非 parallel capable 的加载器在同一把锁上同步，若自定义类加载器之间存在循环委托，可能发生死锁。
- **加载约束（loading constraints，JVMS §5.3.4）**：为了类型安全，当同一个类名要由两个不同的定义加载器分别解析时，JVM 要求 `N^L1 = N^L2`；违反时抛 `LinkageError`。这也是为什么「两个自定义加载器各加载同一个类」会出现 `ClassCastException: X cannot be cast to X`——运行时它们是两个不同的 `Class` 对象，`a == b` 为 false。
- **JVM 调用哪个加载器**：解析类引用时，JVM 使用发起加载请求/当前类的定义加载器的 `loadClass`；不是由线程上下文类加载器自动决定。线程上下文类加载器（`Thread.getContextClassLoader()`）是库约定的可见性入口（例如 SPI 让父加载器通过线程上下文去调用子加载器加载的实现），并不是 JVM 解析符号引用的默认规则。

### 8.4 本机实测：双亲委派与命名空间

`ClassLoadDemo` 定义了一个 `FileLoader extends ClassLoader`，覆写 `findClass` 读取指定目录的 class 文件并 `defineClass`；它的 parent 设置为 `ClassLoadDemo.class.getClassLoader()`（即应用类加载器）。测试类 `sample.Hello` 先放进一个独立目录 `/tmp/jvm-run/classes`，然后：

- 当 `sample.Hello` **不在** classpath 中（`-cp out`）时，两个 `FileLoader` 实例分别加载：
  - `loader-1 defines sample.Hello` 与 `loader-2 defines sample.Hello` 各打印一次；
  - `a` 与 `b` 的定义加载器分别是 `ClassLoadDemo$FileLoader@...` 的不同实例；
  - `a == b` 输出 `false`；
  - 各自 `newInstance()` 时分别执行一次 `<clinit>`（各自打印 `sample.Hello <clinit> executed`），互相独立。
- 当 `sample.Hello` **在** classpath 中（`-cp out:classes`）时，应用类加载器先找到它，两个 `FileLoader` 都委派给父加载器，`a == b` 输出 `true`，`<clinit>` 只执行一次。

相关输出节选：

```text
bootstrap String.class.getClassLoader() = null
java.sql.Driver loader = jdk.internal.loader.ClassLoaders$PlatformClassLoader@...
application ClassLoadDemo loader = jdk.internal.loader.ClassLoaders$AppClassLoader@...
system class loader = jdk.internal.loader.ClassLoaders$AppClassLoader@...
platform class loader = jdk.internal.loader.ClassLoaders$PlatformClassLoader@...

loader-1 defines sample.Hello
loader-2 defines sample.Hello
loader-1 class = class sample.Hello, defining loader = ClassLoadDemo$FileLoader@...
loader-2 class = class sample.Hello, defining loader = ClassLoadDemo$FileLoader@...
a == b: false
instantiate a:
  sample.Hello <clinit> executed
  greet => hello
instantiate b:
  sample.Hello <clinit> executed
  greet => hello
```

配合 `-Xlog:class+load=info` 可以观察类从哪个来源加载：自定义 `defineClass` 加载的类显示 `source: __JVM_DefineClass__`，从文件路径加载的类会显示具体来源路径。其意义在于：**类身份不是「全限定名」而是「全限定名 + 定义类加载器」**；排查 `ClassCastException`、`NoSuchMethodError`、同一份代码在不同 ClassLoader 下行为不一致时，先确认两个 `Class` 对象的加载器是否相同。

## 9 执行引擎与 JIT

### 9.1 解释器与编译执行的协作

class 文件里的字节码是栈式指令集，不能直接在 CPU 上运行。HotSpot 执行方法时有两条路径：

- **解释器**：逐条执行字节码。HotSpot 当前使用模板解释器（template-based interpreter），为每个字节码生成对应机器码模板；解释器与运行时协作完成方法调用、异常、同步等。解释执行启动快，但每条字节码都有解释开销。
- **JIT 编译器（C1 / C2）**：方法/循环执行足够热后，JIT 把字节码编译成本地机器码，后续执行直接跑编译版本；运行过程中还会根据 profiling 信息做优化（内联、去虚化、循环优化、逃逸分析等），并可能在反优化（deoptimization）时退回解释执行。

HotSpot 默认使用 **Tiered Compilation**（JDK 7 起 server VM 默认开启）：

- **C1（client compiler）** 先快速编译并插入轻量 profiling，用于快速从解释器升级，减少启动阶段的纯解释执行时间，并收集分支、类型等 profile。
- **C2（server compiler）** 基于 profile 做激进优化并生成高质量代码；它在更热的层级触发。JDK 25 默认 `TieredStopAtLevel=4`，即允许达到 C2；可以用 `-XX:TieredStopAtLevel=1` 限制只到 C1，或用 `-XX:-TieredCompilation` 关闭分层。
- 编译后的机器码存入 **Code Cache**。JDK 25 在启用 tiered 且 ReservedCodeCacheSize 足够大时默认启用 **Segmented Code Cache**（`-XX:+SegmentedCodeCache`），分为 non-methods（编译器缓冲、解释器辅助等）、profiled methods（轻优化、带 profiling、生命周期较短）、non-profiled methods（全优化、无 profiling、生命周期较长）三类 heap，避免短命编译结果把长命代码挤出代码缓存。
- 方法可能在运行时被重新编译、替换或标记为 `made not entrant`（不可再进入），例如 C1 编译版本因升级到 C2 或反优化失效。

### 9.2 本机 `-XX:+PrintCompilation` 观察

`JitDemo` 让 `sum` 在循环中反复调用，运行：

```text
$ java -XX:+PrintCompilation -cp out JitDemo
14    8       3       JitDemo::sum (25 bytes)
15    9       4       JitDemo::sum (25 bytes)
17    8       3       JitDemo::sum (25 bytes)   made not entrant: not used
18   10 %     3       JitDemo::main @ 4 (34 bytes)
18   11       3       JitDemo::main (34 bytes)
19   12 %     4       JitDemo::main @ 4 (34 bytes)
21   10 %     3       JitDemo::main @ 4 (34 bytes)   made not entrant: OSR invalidation of lower level
```

输出字段依次包括：任务序号/时间、编译级别（3 或 4 表示 C1 分层层级，4 通常对应 C2 编译）、方法名与字节码大小；带 `%` 的是 **OSR（On-Stack Replacement）** 编译——方法还在循环中执行时，JIT 为循环入口生成编译代码并替换当前栈上执行。`made not entrant` 表示旧编译版本不再接受新调用（这里是低层版本被更高层版本替换/失效）。开关本身默认关闭，需在启动时加 `-XX:+PrintCompilation`；`-XX:+LogCompilation` 和 `-XX:+PrintInlining` 需要 `-XX:+UnlockDiagnosticVMOptions` 解锁诊断选项后才能使用。

### 9.3 逃逸分析与「并非栈上分配」

Oracle HotSpot Performance Enhancements 文档对 Escape Analysis 的描述很值得逐条记住：

- Server Compiler 通过分析对象的使用范围，判断一个对象是否逃逸出方法/线程，从而决定是否必须在 Java 堆上分配。
- 它采用的是 flow-insensitive 算法（基于 Choi 1999 的工作），把对象状态分为三类：`GlobalEscape`（逃逸出方法/线程，例如赋给静态字段、传给未知方法、被其他线程可见）、`ArgEscape`（作为参数传入调用但不全局逃逸）、`NoEscape`（不逃逸出方法/线程）。
- 状态为 `NoEscape` 的对象是 **scalar replaceable（可标量替换）**：它的字段可以被拆成标量，分配与关联的锁可以被消除；`ArgEscape` 对象的部分锁也可能被消除（同步消除）。
- 官方原文特别澄清：**"It does not replace a heap allocation with a stack allocation for objects that do not globally escape."** 也就是说，逃逸分析不是「不逃逸就放到栈上」；HotSpot 做的是标量替换与锁消除，而不是把 Java 对象真的挪到 C 栈。把它记成「栈上分配」是常见误解。
- `-XX:+DoEscapeAnalysis` 在本机 JDK 25 的 C2 默认开启，`-XX:-DoEscapeAnalysis` 可关闭（关闭通常是诊断或对照用）。
- 逃逸分析的效果依赖 JIT 看到的代码范围：内联后才知道对象没有逃逸；被同步块/未知 native 调用/反射阻断时，优化可能不生效。对象分配被消除还说不上是「GC 压力彻底消失」的通用保证，实际收益需在具体负载上用 profiler/GC 日志验证。

### 9.4 代码缓存与编译器线程

- **Code Cache** 大小由 `-XX:ReservedCodeCacheSize` 控制；本机 JDK 25 默认约 240 MB（`251662336` 字节），禁用 tiered 时分段默认行为与大小会改变。Code Cache 满了会停止编译新方法或触发清理，极端情况下性能下降并出现相关日志。
- **编译器线程**：HotSpot 默认启用 `-XX:+UseDynamicNumberOfCompilerThreads`，按 CPU 与内存动态调整 C1/C2 线程数；本机 `CICompilerCount=12`（在 `-Xmx128m` 运行实例的 `jcmd VM.flags` 中观察到），不同机器不同。
- **Safepoint 与编译**：编译线程本身也会在 safepoint 处停顿，但编译工作整体在后台进行；`-XX:+PrintCompilation` 输出里的时间戳是相对启动的秒数，方法何时进入编译、在哪一层编译受方法调用计数、回边计数、`-XX:TieredStopAtLevel`、`-XX:CompileThresholdScaling` 等影响。

## 10 全链路联动与观测方法

### 10.1 一次对象从创建到回收的完整链路

把前几章串起来看，一个 `new` 对象会经过：

```mermaid
flowchart TD
    A["类首次主动使用<br/>触发加载/链接/初始化"] --> B["类元数据写入 Metaspace<br/>运行时常量池、方法代码"]
    B --> C["new 分配实例<br/>优先 TLAB 指针碰撞"]
    C --> D["写 mark word/类指针<br/>字段默认值 + 构造器初始化"]
    D --> E["方法执行：解释器 -> C1 -> C2<br/>机器码进入 Code Cache"]
    E --> F["引用从 GC roots 可达<br/>线程栈/静态字段/JNI 等"]
    F -->|强引用断开且无软/弱路径| G["不可达<br/>GC 标记阶段未标记"]
    G --> H["GC 回收/复制/压缩<br/>更新引用与卡表/记忆集"]
    H --> I["内存归还/复用<br/>必要时归还 OS"]
    F -->|ClassLoader 不再可达| J["类可卸载<br/>Metaspace 回收类元数据"]
    E -->|native 资源需清理| K["Cleaner / close<br/>try-with-resources"]

    classDef load fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef exec fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef gc fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    classDef release fill:#9B59B6,stroke:#4A235A,color:#FFFFFF;
    classDef danger fill:#E74C3C,stroke:#7B241C,color:#FFFFFF;
    class A,B load;
    class C,D,E,F exec;
    class G,H,I gc;
    class J,K release;
```

这条链路上任何一段出问题，症状不同：

- 类加载/元数据问题：`NoClassDefFoundError`、`NoSuchMethodError`、`VerifyError`、`LinkageError`、Metaspace OOM、`ClassCastException`（不同加载器）。
- 堆分配问题：`java.lang.OutOfMemoryError: Java heap space`、GC overhead limit exceeded、频繁 Full GC。
- 线程/栈问题：`StackOverflowError`、线程过多导致本地内存 OOM（`unable to create native thread`）。
- 本地/代码缓存问题：`OutOfMemoryError: Direct buffer memory`、`Metaspace`、Code Cache 满导致的编译警告与性能下降。

### 10.2 本机实测：内存池与本地内存

在 `/tmp/jvm-run` 运行 `MemoryAreas`（`-Xmx128m -XX:NativeMemoryTracking=summary`，程序申请 8 MB direct buffer 后休眠），用 `jcmd` 观察：

- `Runtime`：堆 max/total 约 131072 KB；非堆 `Non-heap memory` committed 约 8512 KB、max 显示为 `-1`（无上限）。
- 内存池包括 `CodeHeap 'non-nmethods'`、`Metaspace`、`CodeHeap 'profiled nmethods'`、`Compressed Class Space`、`G1 Eden Space`、`G1 Old Gen`、`G1 Survivor Space`、`CodeHeap 'non-profiled nmethods'`；`G1 Eden Space` 有约 2048 KB 使用量，`G1 Old Gen` max 约 131072 KB。
- direct buffer：`direct count=1 used=8192 KB`。它通过 `Buffer.address` 打印出 non-null 地址，说明 direct memory 不在 Java Heap 的 `Heap memory used` 中；`-XX:MaxDirectMemorySize=8m` 下继续分配会得到 `OutOfMemoryError: Cannot reserve ... bytes of direct buffer memory (allocated: ..., limit: ...)`。
- `jcmd <pid> VM.native_memory summary` 显示：`Java Heap` committed 131072 KB、`Class` committed 293 KB（reserved 约 1 GB）、`Thread` committed 988 KB、`Code` committed 7812 KB、`GC` committed 68672 KB、`Compiler` 219 KB；`total reserved` 约 1.6 GB、`committed` 约 242 MB。这里 `Class` 的 reserved 大块包含压缩类空间保留区，并不等于实际使用。
- `-Xss256k` 的无限递归示例在 depth 2445 处抛 `StackOverflowError`；`-Xmx16m` 的无限保留对象示例得到 `OutOfMemoryError: Java heap space`（在 catch 里再打印/分配新字符串可能再次触发 OOM，排查时要给错误处理路径留出堆空间）。

这些数字是特定运行参数与机器下的观测值，**不是固定常量**；但分类关系有普遍意义：Heap、Metaspace/Class、CodeCache、Thread Stack、Direct Buffer、GC/Compiler 结构是分别核算的，排查 OOM 时不能只盯着 `-Xmx`。

### 10.3 常用观测命令速查

| 目标 | 命令/开关 | 看什么 |
|---|---|---|
| 查看默认/最终 flag | `java -XX:+PrintFlagsFinal -version`、`jcmd <pid> VM.flags` | `UseG1GC`、`UseCompressedOops`、`MaxHeapSize`、`ThreadStackSize`、`TieredCompilation` 等实际值 |
| GC 日志 | `-Xlog:gc`、`-Xlog:gc*` | 收集器名称、Young/Old/Full 停顿类型、回收前后堆占用、停顿耗时（JDK 9+ 统一日志） |
| 堆形状 | `jcmd <pid> GC.heap_info` | 当前收集器的 region/空间使用、region 数量与大小 |
| 本地内存 | `-XX:NativeMemoryTracking=summary` + `jcmd <pid> VM.native_memory summary` | Heap / Class / Thread / Code / GC / Compiler 分类保留与提交 |
| 类加载日志 | `-Xlog:class+load=info`、`-Xlog:class+unload=info` | 类来源路径、自定义 defineClass、卸载事件 |
| 类初始化日志 | `-Xlog:class+init=info` | 哪些类被初始化、何时初始化 |
| 编译日志 | `-XX:+PrintCompilation`、`-Xlog:jit+compilation` | 方法层级、OSR、`made not entrant`、编译器线程活动 |
| 异常/OOM 类型 | 堆转储 `-XX:+HeapDumpOnOutOfMemoryError`、`jcmd <pid> GC.heap_dump` | 堆内存、类加载器、线程栈与引用链 |

## 11 常见误解与边界

1. **「JVM 内存就是堆 + 栈」**。JVMS 的运行时数据区还包含方法区、运行时常量池、pc、native 栈；HotSpot 实际还多了 Metaspace、Code Cache、Direct Buffer、GC/Compiler 结构等本地内存。只调 `-Xmx` 不能限制全部内存占用。
2. **「方法区就是永久代」**。JDK 8 起 HotSpot 用元空间（Metaspace）取代永久代，方法区是 JVMS 概念，Metaspace 是 HotSpot 实现；永久代不再存在于现代 HotSpot。另外 Metaspace 是本地内存，不受 `-Xmx` 限制，而受 `-XX:MaxMetaspaceSize`（若设置）限制。
3. **「运行时常量池就是字符串常量池」**。前者是每个类/接口的 class 文件常量表映射，后者是 JVM 全局字符串 intern 机制；字符串字面量/`intern` 的结果复用规则见 JVMS §5.1。
4. **「对象一定在堆上分配」**。JVMS 说对象实例与数组分配在堆中；HotSpot 的逃逸分析可以把不逃逸对象**标量替换**——标量不是堆对象，但官方明确这不是「把堆分配换成栈分配」。TLAB 也仍在堆的年轻代内。
5. **「对象头固定 12 字节、引用固定 8 字节」**。取决于是否开启压缩指针、是否开启 Compact Object Headers、堆大小与对齐参数；本机 JOL 实测默认空对象 16 字节、compact 后 8 字节，引用字段在压缩指针下 4 字节。算法与实现版本也会改变布局。
6. **「GC 靠引用计数判断垃圾」**。HotSpot 使用可达性分析（从 GC roots 遍历），循环引用不会被引用计数回收，但在可达性分析下可回收。finalize 与 PhantomReference/Cleaner 是可达性状态机的补充，不是引用计数。
7. **「System.gc() 会立即回收所有垃圾」**。它只是建议；JVM 可忽略或只做部分收集。不保证执行 finalize，也不保证对象立即被回收或被 unload。
8. **「调小 `-XX:MaxGCPauseMillis` 就能让 G1 停顿更短」**。它是目标而非硬保证；G1 会通过减少一次收集的 region 数、提前开始并发周期等方式尝试逼近，太过激进可能增加 GC 频率、降低吞吐，甚至触发 Full GC。
9. **「G1 的 `G1 Humongous Allocation` 只说明对象大」**。对象大小 ≥ region 一半即 humongous，会直接分配到老年代连续 region；跨多个 region 的对象会占用连续空间，末尾 region 的剩余空间在回收前浪费，可能提前触发并发标记/Full GC。对象是否 humongous 取决于 region 大小，不只是对象绝对大小。
10. **「ZGC 停顿为零」**。官方口径是停顿通常短于 1 毫秒、与堆大小基本无关，但仍有极短 STW 阶段与屏障/内存带宽/吞吐代价；不是零停顿也不是无成本。
11. **「JDK 8 的 `-XX:+UseConcMarkSweepGC` 在 Java 25 还能用」**。CMS 已在后续版本移除；Java 25 可用的低延迟选择是 G1、ZGC，OpenJDK 发行版视构建可选 Shenandoah。引用版本差异时必须先确认目标 JDK 与发行版。
12. **「类加载器加载了一个类，就一定能卸载」**。只有定义类加载器本身可被 GC 回收时类才可能卸载；bootstrap 加载的类不得卸载。应用中持有旧 ClassLoader、线程上下文类加载器、ThreadLocal 变量等都可能阻止卸载。
13. **「`Class.forName(name)` 只是加载」**。单参数 `Class.forName(name)` 默认 `initialize=true`，会触发初始化；`Class.forName(name, false, loader)` 才只加载不初始化。`ClassLoader.loadClass(name)` 默认也不初始化（只加载/链接解析），初始化发生在主动使用时。
14. **「通过子类访问父类静态字段会初始化子类」**。JLS §12.4.1 规定只初始化实际声明该字段的类；第 7 章实测中 `Child.CONST` 甚至不触发父类初始化，因为它是编译期常量。
15. **「finalize 可以用来保证资源释放」**。它已 deprecated for removal，禁用后根本不会调用，启用也时机不确定；应使用 try-with-resources / close / Cleaner。

## 12 小结

- JVM 规范定义的是抽象机器：运行时数据区与线程模型是规范约束，对象布局、GC 算法、JIT 优化是实现的自由空间；HotSpot 用堆、Metaspace、Code Cache、线程栈、direct memory、GC/Compiler 结构等本地内存实现这些职责。
- 对象创建由类初始化、堆分配、默认值写入、构造器（先父类后本类、文本顺序）组成；HotSpot 用 TLAB 指针碰撞加速分配，对象布局受压缩指针、对齐与 Compact Object Headers 影响。
- 存活由可达性而非引用计数定义：强/软/弱/幻象四种可达性对应 `Reference` 系列与 `Cleaner`；finalize 已退场，类卸载取决于定义类加载器是否可回收。
- GC 分代基于弱分代假设；安全点、写屏障、卡表/记忆集保证并发扫描与跨代引用的正确性。Java 25 默认 G1，另有 Serial、Parallel、ZGC 与（OpenJDK 发行版）Shenandoah；G1 以 region 为单位、按停顿目标选择 collection set，ZGC 以并发与低停顿为目标。
- 类生命周期分为加载、验证、准备、解析、初始化；`<init>` 初始化实例，`<clinit>` 初始化类/接口；触发条件由 JLS §12.4.1 限定，初始化加锁、递归与错误态记忆由 §12.4.2 规定。
- 类身份是「二进制名 + 定义类加载器」；默认双亲委派让父加载器优先，自定义加载器要打破委派时必须自行处理命名空间、并发加载与链接约束。
- 执行引擎是解释器与 C1/C2 分层 JIT 的协作；逃逸分析是标量替换与锁消除，不是栈上分配；Code Cache 与编译日志让 JIT 行为可观察。
- 观测要分工：`-Xlog:gc` 看收集器行为，`jcmd GC.heap_info` 看堆形状，`NativeMemoryTracking` 看本地内存分类，`-Xlog:class+load` / `-Xlog:class+init` 看类加载与初始化，`-XX:+PrintCompilation` 看 JIT。

## 练习

1. 用 `java -XX:+PrintFlagsFinal -version` 查看你机器上的 `UseG1GC`、`UseCompressedOops`、`ThreadStackSize`、`MaxHeapSize`、`UseCompactObjectHeaders` 与 `TieredCompilation` 的实际值，并解释哪些是 ergonomic（随机器/版本变化）而不是固定值。
2. 写一个类验证 JLS §12.4.2 的初始化顺序：父类/子类静态初始化块、包含 default 方法的接口、只含常量的接口、通过子类访问父类编译期常量；把 `Class.forName` 的 `initialize` 参数分别设为 false 与 true 对照。
3. 用 JOL 或 `jcmd` 观察一个空对象、含引用字段对象与 `int[4]` 的大小；分别开启/关闭 `-XX:+UseCompactObjectHeaders`，解释大小变化来自哪部分。
4. 写一个程序让强引用断开后分别通过 `SoftReference`、`WeakReference`、`PhantomReference` + `ReferenceQueue` 观察 referent 状态；用 `reachabilityFence` 修正提前被判定不可达的问题。
5. 分别用 `-Xmx64m -Xlog:gc` 运行同一分配程序，切换 G1、Parallel、Serial、ZGC（若 JDK 发行版支持），记录日志中的收集器名称、停顿类型与停顿耗时；解释为什么日志措辞不同但都在描述同一类事件。
6. 自定义一个 `FileLoader extends ClassLoader` 覆写 `findClass`，用同一份 class 字节码分别由两个加载器定义，验证 `a == b` 与 `ClassCastException`；再把 class 放进 classpath 观察双亲委派如何让两个实例共享同一个 `Class`。
7. 用 `-XX:+PrintCompilation` 运行一个热循环方法，解释输出中的编译级别、`%`（OSR）与 `made not entrant`；再开启/关闭 `-XX:+DoEscapeAnalysis`，结合 `-XX:+PrintInlining`（需解锁诊断选项）观察一个只在方法内使用的对象是否消除分配。
