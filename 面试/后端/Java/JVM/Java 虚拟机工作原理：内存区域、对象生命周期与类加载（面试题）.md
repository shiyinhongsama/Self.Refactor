---
uid: 2026-12-22-0004
title: Java 虚拟机工作原理：内存区域、对象生命周期与类加载（面试题）
type: interview
domain: 面试
stack: java
topic: JVM/工作原理
status: seed
created: 2026-12-22
updated: 2026-12-22
source:
  - 用户指派：根据学习笔记《Java 虚拟机工作原理：内存区域、对象生命周期与类加载》（后端/Java/JVM/）生成面试题与标准答案，按 AGENTS.md §2.3 通道一、§3.5 目录镜像规则产出
  - https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-2.html
  - https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-5.html
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-12.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ClassLoader.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ref/package-summary.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ref/Cleaner.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html
  - https://docs.oracle.com/en/java/javase/25/vm/java-hotspot-virtual-machine-performance-enhancements.html
  - https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html
  - https://docs.oracle.com/en/java/javase/25/gctuning/available-collectors.html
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
related:
  - "[[Java 虚拟机工作原理：内存区域、对象生命周期与类加载]]"
  - "[[Java 并发核心机制]]"
  - "[[Java 基本语法与基本数据结构]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Java 虚拟机工作原理：内存区域、对象生命周期与类加载]]"
tags:
  - domain/面试
  - stack/java
  - type/interview
  - status/seed
---

# Java 虚拟机工作原理：内存区域、对象生命周期与类加载（面试题）

配套学习笔记：[[Java 虚拟机工作原理：内存区域、对象生命周期与类加载]]（covers 关系：本篇 → 学习笔记）。

使用方式：先脱稿回答，再对照标准答案；涉及规范与实现差异的题目，先说清楚答的是 JVMS/JLS 规范口径还是 HotSpot 实现口径，版本以 Java SE 25 / OpenJDK 25 为基准（本机实测为 OpenJDK Temurin 25.0.4.1）。题目按学习笔记章节组织，追问用于模拟连环深入。「实战复盘」段由本人在真实面试后补充。

## 1 JVM 边界、运行时数据区与线程模型

**Q1. JVM 规范规定了什么、没规定什么？为什么要把「规范区域」和「HotSpot 内存池」分开说？**

标准答案：JVMS 定义的是抽象机器与可观察行为：线程私有/共享区域、类加载链接初始化语义、帧结构、对象分配与初始化规则、字节码校验与符号引用解析等。它不规定堆是否连续或分代、对象内部布局、GC 算法、JIT 优化策略、方法区具体位置。HotSpot 的 Metaspace、Code Cache、Compressed Class Space、direct memory 等是实现层面的内存池；JVMS 的「方法区」是逻辑概念。混用两者会导致把实现细节当成规范，例如误以为永久代等于方法区、或以为对象一定在堆内按固定布局分配。

追问：那「堆里分配所有实例和数组」是规范还是实现细节？——是规范：JVMS §2.5.3 规定堆是分配所有类实例和数组的运行时数据区，但堆的内部组织、回收策略由实现决定；HotSpot 的逃逸分析标量替换是优化后的可观察结果，不改变这一规范语义。

**Q2. JVMS 定义的运行时数据区有哪些？哪些线程私有、哪些共享？**

标准答案：每线程私有的是 pc（程序计数器）寄存器、JVM 栈、通常还有 native method stacks；所有线程共享的是堆、方法区；运行时常量池逻辑上属于方法区，每个类或接口一份。pc 保存当前 JVM 指令地址，执行 native 方法时其值未定义。JVM 栈存帧，可固定大小也可动态扩展，不能扩展抛 `StackOverflowError`，初始栈创建或扩展时内存不足抛 OOM。堆与方法区都在 JVM 启动时创建，可固定或扩展收缩，不要求连续，内存不足抛 OOM。

追问：`StackOverflowError` 和 `OutOfMemoryError` 在栈上怎么区分？——前者是计算需要的栈深度超过允许大小（如无限递归超过 `-Xss` 限制）；后者是创建初始栈时或动态扩展栈时内存不足，或者线程过多导致无法分配线程栈。

**Q3. JVM 栈帧里有什么？局部变量槽和操作数栈的规则是什么？**

标准答案：帧由 JVMS §2.6 规定，包含局部变量数组、操作数栈、当前方法所属类的运行时常量池引用（用于动态链接）。局部变量数组按槽索引：`int`、`float`、引用、`returnAddress` 占一个槽，`long`、`double` 占两个连续槽并用较小索引访问；实例方法 slot 0 是 `this`，参数依次排布。操作数栈是 LIFO，`long`/`double` 对深度贡献 2，其他类型贡献 1。两者的最大深度由编译期确定并写入方法的 `Code` 属性。帧在方法调用时创建，正常或异常返回后销毁；帧可堆分配，栈不要求连续。

追问：为什么局部变量槽会影响对象回收？——可达性分析会遍历线程栈帧的局部变量，如果某个局部引用变量还在作用域内，即使方法后面不再用它，该槽可能仍持有对象引用，对象仍强可达；需要时可把变量置 null 或缩小作用域，让槽不再引用。

**Q4. 运行时常量池和字符串常量池有什么区别？**

标准答案：运行时常量池是每个类或接口一份，来自 class 文件的 `constant_pool` 表，包含字面量与符号引用（类、字段、方法、方法句柄等），在类或接口创建时构造，逻辑上从方法区分配。字符串常量池是 JVM 全局的字符串驻留机制：JVMS §5.1 规定字符串字面量对应的字符串常量，如果 `String.intern()` 已有相同 Unicode 码点序列的实例则复用，否则创建新实例并 intern。二者存储位置与职责不同，不能把「运行时常量池」当成「字符串常量池」。

追问：为什么 `==` 比较字符串有时为 true？——这里混用了字符串常量池的概念：相同字面量在常量池通常复用同一实例，运行时 `+` 产生的字符串是新对象，`intern()` 后才可能与驻留实例相同；这属于语言/库语义而不是运行时常量池本身。

**Q5. HotSpot 中方法区对应什么？Metaspace 为什么会 OOM？**

标准答案：JDK 8 起 HotSpot 用 **Metaspace** 存类元数据（类结构、字段方法数据、运行时常量池等），它在本地内存而不是 Java 堆；`-XX:MaxMetaspaceSize` 控制上限，默认不限制，`-XX:MetaspaceSize` 是首次触发 GC 的阈值。类加载器不断定义类而不释放（如动态代理、脚本引擎、热部署泄露）、类元数据总量增长过快，就可能耗尽 Metaspace 或本地内存，抛出 `OutOfMemoryError: Metaspace`；此时即使 `-Xmx` 还有余量也会挂。

追问：Metaspace 满了怎么排查？——用 `-Xlog:class+load` / `class+unload` 观察类加载与卸载，`jcmd VM.native_memory summary` 看 Class/Metadata 分类，堆转储分析 ClassLoader 引用链；重点查重复创建类加载器、ThreadLocal 泄露、反射/代理类生成等。

**Q6. 堆外内存（direct memory）和 Java 堆是什么关系？为什么 `-Xmx` 限制不了它？**

标准答案：NIO direct buffer 分配的内存在通常的 GC 堆之外，由 `ByteBuffer.allocateDirect` 或 newDirectByteBuffer 申请，本地内存 footprint 更直接；它的生命周期借助堆内的 DirectByteBuffer 对象与 Cleaner 回收，`-XX:MaxDirectMemorySize` 控制其上限（未设置时 JVM 自动选择）。`-Xmx` 只限制 Java 堆，因此大量 direct buffer 会造成本地内存占用高甚至 `OutOfMemoryError: Direct buffer memory`，而堆使用率看起来正常。

追问：direct buffer 适合什么场景？——文档建议用于大、长生命周期、面向 native I/O 的缓冲：创建和释放成本较高，不适合大量短命小分配。短命 direct buffer 还容易因 GC 不及时触发 Cleaner 导致本地内存堆积。

**Q7. 为什么说 JVM 栈里存的是帧，但「栈上分配对象」并不是 HotSpot 的常规做法？**

标准答案：JVMS 规定 JVM 栈是帧的操作对象，帧可堆分配；它没有规定 Java 对象必须分配给某个具体栈。HotSpot 的对象实例正常在堆中分配（TLAB 也在堆的年轻代），逃逸分析做的是**标量替换**与锁消除，官方文档明确说明不会把不全局逃逸对象的堆分配替换成栈分配。若听到「HotSpot 把不逃逸对象分配在栈上」，这是常见误解。

追问：那逃逸分析到底优化掉什么？——它可能消除对象分配本身（把字段拆成标量在寄存器/栈上使用）并消除与对象关联的锁；效果依赖内联与对象使用范围，不是所有不逃逸对象都会被消除，也不是把对象搬到 Java 栈。

**Q8. 描述 JVM 从启动到执行 `main` 的粗略过程。**

标准答案：启动时创建虚拟机与运行时数据区（堆、方法区等），创建初始类或接口并加载、链接、初始化；随后按 `java` 命令定位主类并调用 `main` 方法。启动阶段还会加载启动所需的系统类与模块层（如 `java.base` 关联 bootstrap 加载器），初始化 GC、解释器/JIT 编译器、线程系统等。JVMS §5.2 规定的启动过程包括创建初始类/接口并链接、初始化，必要时实例化并调用 `main`；Java 25 的 `main` 入口形式比旧版更宽松（可 static 或实例等），但本质仍是启动类初始化后调用入口方法。

追问：`-XX:+UseContainerSupport` 和堆默认值有什么关系？——Linux 容器中默认开启容器支持，JVM 会感知容器 CPU/内存限制并据此计算 ergonomic 默认堆等参数；不感知容器限制会导致堆按宿主机内存计算、在容器内被 OOM kill。

## 2 对象创建、分配与内存布局

**Q9. `new Foo()` 在 JVM 层面经历了哪些步骤？**

标准答案：先确保 `Foo` 类已加载、验证、准备并初始化；然后为新实例分配内存，空间要容纳本类及所有超类的实例字段（包括被隐藏字段）；分配可能因空间不足抛 OOM。随后所有实例变量初始化为默认值（0/false/null）；接着执行 `<init>`：处理参数与显式 `this()`/`super()`，递归执行超类构造器，按源码文本顺序执行本类实例变量初始化器与实例初始化块，再执行构造器体；最后返回对象引用。JVM 用 `new` 指令分配空间，用 `invokespecial <init>` 执行实例初始化。

追问：分配内存和默认值写入、构造器执行之间有没有可能 GC 看到未初始化对象？——不会把未初始化对象暴露给其他线程；对象在构造完成前只有当前线程能通过局部变量访问，构造函数中泄露 `this` 到其他线程除外（这是程序错误）。

**Q10. 构造器执行顺序是怎样的？父类构造器调用被子类重写的方法会发生什么？**

标准答案：顺序是分配并默认值化 -> 父类构造器（直到 `Object`）-> 本类实例变量初始化器与实例初始化块（按文本顺序）-> 本类构造器体。JLS §12.5 规定构造期间的动态分派依然生效：父类构造器调用被子类重写的方法时执行子类版本，但此时子类字段初始化器尚未执行，字段仍是默认值。JLS 示例中先打印 `0`，构造完成后再调用同一方法打印 `3`。因此不应在构造器中调用可被子类重写的方法。

追问：实例初始化块和构造器体谁先？——实例变量初始化器与实例初始化块按源码文本顺序合并执行，然后执行构造器体中剩余的语句；如果构造器用 `this()` 调用本类另一个构造器，则先递归执行那个构造器的初始化，完成后再继续当前构造器体。

**Q11. HotSpot 的对象在内存里怎么布局？**

标准答案：HotSpot 64 位实现通常包含对象头、实例字段、对齐填充。对象头包含 mark word（哈希码、GC 分代年龄、锁状态标记等）和类指针（klass pointer，指向元数据确定类型）；数组对象还多 4 字节数组长度。实例字段按类型与对齐重排（HotSpot 会重排字段减少填充）；引用字段在压缩指针下通常 4 字节。整个对象按 8 字节对齐（`-XX:ObjectAlignmentInBytes` 默认 8，可设 8 到 256 的 2 的幂）。默认压缩类指针时普通对象头通常 12 字节，无字段的 `new Object()` 对齐后 16 字节；启用 Compact Object Headers 后头压缩为 8 字节。

追问：为什么字段会被重排？——为了减少对齐填充、缩小对象体积；JOL 实测里 `int`+`long`+`byte`+引用混合类字段被放到能紧凑对齐的位置，总大小 32 字节。重排不改变语言语义，但意味着不能按源码声明顺序去推算字段偏移。

**Q12. 什么是 TLAB？为什么它能让分配变快？**

标准答案：TLAB 是 Thread Local Allocation Buffer，HotSpot 为每个线程在年轻代 Eden 中划分的私有分配缓冲，`-XX:+UseTLAB` 默认开启。线程分配小对象时先在自己的 TLAB 里做「指针碰撞」：OpenJDK `ThreadLocalAllocBuffer::allocate(size)` 检查剩余空间 `pointer_delta(end(), top()) >= size`，足够就把 `top` 加 size 返回旧 top，不需要全局锁/CAS；空间不足或对象过大则走慢路径（申请新 TLAB、共享区分配、GC 后重试、humongous 直接老年代等）。这样把线程间分配竞争隔离到线程私有区域。

追问：TLAB 在哪个代？对象能不能绕过 TLAB？——TLAB 位于年轻代（Eden）；大对象或慢路径可能绕过 TLAB 分配，G1 中大小达到 region 一半的对象是 humongous，直接分配到老年代连续 region。

**Q13. 压缩指针（Compressed Oops）解决了什么问题？有什么限制？**

标准答案：64 位 JVM 中普通引用 8 字节会显著增加对象体积。Compressed Oops 在堆小于约 32 GB 时用 32 位偏移表示堆内 managed pointer：对象 8 字节对齐，32 位偏移表示约 4G 个对象单位，取地址时偏移乘 8 加 heap base，因此堆内引用字段可缩为 4 字节。JDK 6u23+ 默认支持并启用，`-XX:-UseCompressedOops` 可关闭。Zero-Based 模式尝试把堆映射到地址 0 省去加 base；压缩类指针（`UseCompressedClassPointers` + Compressed Class Space）是另一个独立机制。

追问：`-XX:ObjectAlignmentInBytes` 调大有什么后果？——堆上限约按 `4GB * ObjectAlignmentInBytes` 扩大（可支持更大堆），但对象间对齐空隙增加、内存利用率下降，对象大小可能变大；默认 8 是最常见权衡。

**Q14. Compact Object Headers 是什么？JDK 25 默认开启吗？**

标准答案：它把 HotSpot 64 位对象的对象头从通常 12 字节（或 16 字节，未压缩类指针）压缩到 8 字节，把 mark 信息、类指针等压入一个 64 位字，降低对象 footprint。JEP 450 在 JDK 24 作为 experimental 引入（需解锁实验选项）；JEP 519 在 JDK 25 转为 product，但仍**默认关闭**，需显式 `-XX:+UseCompactObjectHeaders` 启用。JEP 519 明确 non-goal 不是改成默认布局，并说明需要压缩类指针、与旧 stack locking 不兼容、>8 TB 非 ZGC 堆会禁用它。本机 JDK 25 JOL 实测空对象从 16 字节变 8 字节，`int+long+byte+引用` 混合类仍为 32 字节（字段重排与对齐决定）。

追问：开启后性能一定更好吗？——JEP 519 给出的 SPECjbb2015 等数据是测试观察与规模提示（如某配置 heap 减少 22%、CPU time 减少 8%），不是保证；官方预期未来可能默认并最终唯一模式，但当前需自行验证。

**Q15. 对象头里的 mark word 存哪些信息？**

标准答案：在 HotSpot 中 mark word 是一个多状态复用的机器字，用于编码对象运行状态：无锁/偏向/轻量级锁/重量级锁的标记位与相关指针（如指向锁记录的 displaced mark word）、GC 分代年龄、身份哈希码等。不同锁状态复用同一字空间，因此同一时刻并不是所有信息都共存。具体位布局取决于版本/平台/是否启用 Compact Object Headers（compact 布局下 lock 记录方式也有差异），排查时以对应 JDK 的 HotSpot 源码/工具输出为准。

追问：为什么 GC 年龄需要存在对象头里？——分代回收按对象经历 GC 的次数决定晋升；对象头可快速读取/递增年龄，若存在外部表会带来额外开销。年龄阈值（如 `MaxTenuringThreshold`）影响对象何时从 Survivor 晋升老年代。

**Q16. 数组对象和普通对象的布局有什么区别？**

标准答案：数组对象在对象头基础上多一个 4 字节的数组长度字段，然后是元素数据（基本类型数组直接存值，引用数组存压缩后的引用或完整引用），最后按 8 字节对齐填充。本机 JDK 25 JOL 实测 `new int[0]` 16 字节（对象头 8 + 类指针 4 + 长度 4），`new int[4]` 32 字节（再加 16 字节元素）；启用 Compact Object Headers 后 `int[0]` 仍 16 字节、`int[4]` 仍 32 字节，因为头部压缩后的空间被对齐和长度/元素占据。

追问：数组长度存在哪里？——HotSpot 存在对象头的长度字段里，JVM 直接用它做边界检查（`arraylength` 指令）；不是另开一个 Java 字段。

**Q17. 大对象在堆里怎么处理？**

标准答案：取决于收集器。G1 把大小大于等于 region 一半的对象视为 humongous，直接分配到老年代连续 region 序列；对象从第一个 region 起始位置开始，末尾 region 剩余空间在对象回收前无法分配；humongous 对象通常不移动，只有确认死亡才回收，极端 Full GC 才移动。ZGC 的 generational 模式允许大对象分配在年轻代（因为可按 region 疏散/原地 aging），不再需要为了防昂贵搬移而强制老年代。Parallel/Serial 有大对象直接进入老年代/tenured 的策略。不能笼统说「所有大对象都在老年代」。

追问：G1 里 humongous 分配为什么可能提前触发 GC？——大量不足以填满 region 的大对象占用连续 region 并浪费末尾空间，老年代占用上升可能提前触发并发标记或 Full GC；日志里可见 `G1 Humongous Allocation`。调整 region 大小（`-XX:G1HeapRegionSize`）会改变什么算 humongous。

**Q18. 分配对象时可能抛出哪些错误？如何给错误处理路径留余量？**

标准答案：堆空间不足抛 `java.lang.OutOfMemoryError: Java heap space`；直接内存不足抛 `OutOfMemoryError: Direct buffer memory`；栈溢出抛 `StackOverflowError`；Metaspace/本地内存不足抛对应 OOM；线程创建无法分配栈可能抛 `OutOfMemoryError: unable to create native thread`。本机 `-Xmx16m` 的无界保留对象测试得到 `Java heap space`；而如果在 catch 里再创建字符串/对象，堆已满时错误处理本身也可能再次 OOM。排查与处理时应避免在低内存路径做大分配，关闭部分资源后再记录，或使用预先保留的应急空间。

追问：`OutOfMemoryError` 能 catch 吗？——它是 `Error` 的 Throwable 子类，技术上可 catch，但捕获后继续运行通常不可靠（对象可能处于不一致状态、堆仍满）；一般用于优雅清理、记录最小信息与退出，而不是吞掉继续服务。

## 3 对象存活、引用与清理

**Q19. JVM 如何判断对象可以回收？为什么不使用引用计数？**

标准答案：HotSpot 使用可达性分析：从 GC roots（线程栈局部变量、静态字段、JNI 引用、监视器等）做图遍历，能到达的对象存活，不能到达的不可达可回收。引用计数无法处理循环引用（A<->B 互相引用且无外部引用时计数不为零），且每次引用赋值都维护计数有成本/并发正确性问题。可达性分析有「根集合 + 遍历」的成本，但能正确处理循环并支持移动/压缩对象。

追问：GC roots 是否包含 native 代码引用？——包含 JNI 全局引用/局部引用等由运行时登记的 native 根；线程在 native 代码执行时，其在 safepoint 的处理有特殊规则，native 线程不能随意移动/回收其持有的引用。

**Q20. 强、软、弱、幻象可达分别是什么？**

标准答案：强可达是从 GC roots 出发不经过任何 Reference 对象即可到达；软可达是非强可达、但可通过 soft reference 到达，内存需求压力下 GC 可清除，通常用于内存敏感缓存，规范保证 OOM 前会先清除软引用；弱可达是非强/软、可经 weak reference 到达，GC 可清除且不阻止对象 finalize/reclaim，常用于规范化映射（如 WeakHashMap）；幻象可达是非以上、对象已 finalized 且有 phantom reference 指向它，`PhantomReference.get()` 恒 null，用于回收后的清理调度；都不可达才可回收。

追问：`WeakHashMap` 如何实现自动清理？——键使用弱引用，键对象仅被 WeakHashMap 的弱引用持有时可被 GC，GC 清除后会通过 ReferenceQueue 通知，WeakHashMap 在操作时处理队列移除对应条目；如果键还被外部强引用则不会清除。

**Q21. `ReferenceQueue` 有什么用？有哪些使用陷阱？**

标准答案：创建 Reference 时传入 ReferenceQueue，GC 在判定可达性变化并清除引用后把 Reference 对象入队，程序可 `poll()`/`remove()` 处理清理或移除缓存项。陷阱：队列不反向持有 Reference，如果 Reference 对象自身不可达就不会入队（不能以为一定会收到清理通知）；对象可能仍被强引用导致迟迟不清除；清除/入队是异步的，不能保证及时；`clear()` 与 GC 存在竞态需要 `reachabilityFence` 保护。内存一致性上达到某点后 happen-before 关系保证清队、入队、出队与清理动作的顺序。

追问：为什么 `Reference.reachabilityFence(x)` 有用？——JIT 可能认为对象最后一次使用已过而提前判定不可达，导致清理动作在方法仍在用它时执行（如 native 资源被释放）；在方法末尾调用 `reachabilityFence(x)` 让 x 在此之前保持强可达，保证 GC 不会提前清除/回收，常用在 final/cleaner 依赖 native 状态的对象中。

**Q22. `Cleaner` 和 `finalize()` 有什么区别？为什么推荐 Cleaner？**

标准答案：`Cleaner`（Java 9）通过注册一个 cleaning action 在对象 phantom 可达时由 Cleaner 线程调用（或显式 `clean()` 取消调度）；清理动作不能强引用对象，避免复活，且可被显式清理/取消，创建后才注册因此不会处理未初始化对象。`finalize()` 已 `@Deprecated(since="9", forRemoval=true)`，JEP 421 指出其缺陷：时机不可预测甚至可能不调用、可复活对象、运行线程/顺序未指定、显著性能与安全负担；若 VM 禁用 finalization 则 GC 根本不会调用 `finalize()`。替代方案是 try-with-resources、显式 close、Cleaner。

追问：Cleaner 适合做及时资源释放吗？——不适合。Cleaner 仍由 GC 调度，可能无限延迟；需要确定性释放时用 try-with-resources/显式 close。Cleaner 更适合作为不安全网兜底或无法提供 close 的 API 的 native 内存管理。

**Q23. 什么是对象复活？finalize 如何处理它？**

标准答案：对象不可达后进入 finalization 候选；如果类定义 `finalize()` 且 finalization 仍启用，GC 可能调度 `finalize()`，它在执行中可以把 `this` 赋给静态变量或传入其他可达结构，让对象重新变得强可达，这就是复活。复活的对象如果之后再次不可达，通常不会再被 finalize（finalize 最多调用一次），下一轮可直接回收。规范不保证 finalize 何时调用；对象复活与不受控行为是 finalize 被弃用的原因之一。

追问：Cleaner 能复活对象吗？——不能，cleanup action 拿不到被清理对象（设计上不保留对象引用），且 PhantomReference 的 referent 已不可用，从源头避免复活问题。

**Q24. 直接内存（direct buffer）为什么容易造成内存泄漏？如何正确释放？**

标准答案：DirectByteBuffer 的 `ByteBuffer.allocateDirect` 分配的是堆外内存，堆内对象很小；释放依赖 Cleaner（或内部显式释放路径）在 DirectByteBuffer 不可达后执行。如果 DirectByteBuffer 对象一直强可达、或大量短命 buffer 等待 GC 不及时触发 Cleaner，堆外内存会迅速堆积直到 `Direct buffer memory` OOM；`-Xmx` 看不到它。确定性释放应尽量显式调用对应资源的 close/释放（NIO buffer 本身无公开 close，但底层 API 如 FileChannel、Arena 等应关闭），`-XX:MaxDirectMemorySize` 用于限制上限并尽早暴露问题，`-Xlog:gc` 与 NativeMemoryTracking 可用于观测。

追问：为什么要给 `-XX:MaxDirectMemorySize` 设上限？——默认未设让 JVM 自动选择，某些场景会任由 direct memory 增长；显式设限可以在异常增长时快速失败并定位（例如 Netty 等框架还会使用自己的池化 direct memory 并自管释放）。

**Q25. 类什么时候可以被卸载？为什么 Metaspace 会持续增长？**

标准答案：JLS §12.7：实现可以卸载类，前提是定义类加载器可以被 GC 回收；bootstrap 加载的类不得卸载。一个类卸载还与它的实例、Class 对象、类加载器引用可达性有关；只要旧 ClassLoader 仍然可达（被线程、ThreadLocal、静态字段、JDK 缓存等引用），或其加载的类实例/Class 可达，类就留着，元数据也留在 Metaspace。动态代理/脚本/热部署反复新建 ClassLoader 且泄漏引用，就会让旧类与其元数据积累到 `Metaspace` OOM。

追问：怎么确认是 ClassLoader 泄漏还是类加载数量增长？——用 `-Xlog:class+load` 与 `-Xlog:class+unload` 统计加载/卸载差，`jcmd GC.class_stats` 看类占用，堆转储里从 Class 对象/to ClassLoader 的 GC root 引用链找持有者。

**Q26. 为什么不能用 `System.gc()` 作为资源释放手段？**

标准答案：`System.gc()` 只是对 JVM 发起 GC 的建议，具体是否执行、是否 Full GC 由实现决定；它不保证对象立即回收，不保证 finalize 被调用（甚至可能已禁用），也不保证类卸载或 Cleaner 及时执行。依赖它做资源释放会让正确性受 GC 调度影响；确定性资源管理要用 try-with-resources/close 等。

追问：禁用显式 GC 有参数吗？——有 `-XX:+DisableExplicitGC`（一些服务用它避免第三方代码调用 `System.gc()` 引起 Full GC），但它只让 `System.gc()` 无效，不解决资源管理设计问题；对 direct buffer/Cleaner 的依赖仍需按资源自身生命周期设计。

**Q27. `finalize()` 执行时抛异常会怎样？**

标准答案：`finalize()` 抛出的异常通常被 JVM 忽略，不会像普通方法一样向上传播到调用者；线程的未捕获异常处理器可能看到它（规范/实现的细节），但对象仍会被处理为 finalized 并在后续可回收；异常不会阻止 GC 流程，也不会把类标记为错误。这也是 finalize 不可靠的另一个原因：错误容易被吞掉。

追问：对象 finalize 期间还恢复可达，之后还能再次 finalize 吗？——通常不会：一个对象的 finalize 最多被调用一次；复活后再次不可达时通常直接回收，不再触发 finalize。这也是「finalize 只能做一次」生态建议的一部分。

## 4 垃圾回收基础与分代模型

**Q28. 常见 GC 算法有哪些？各自优缺点是什么？**

标准答案：标记-清除（mark-sweep）：标记存活、清除未标记，不移动对象，但产生碎片、清除遍历成本高；复制（copying/scavenging）：存活对象复制到目标空间后整块回收原空间，分配快无碎片，但需要牺牲空间、存活率高时成本大；标记-压缩（mark-compact）：标记后把存活对象向一端压缩，消除碎片但移动与修引用成本高；分代收集（generational）：按对象年龄分区，利用弱分代假设频繁低成本回收年轻代、较少回收老年代，需要记忆集处理跨代引用。现代 HotSpot 收集器组合使用这些技术。

追问：为什么年轻代常用复制、老年代常用标记压缩/清除？——年轻代垃圾比例高、存活少，复制少量存活对象很划算且天然无碎片；老年代存活率高，复制全部存活成本高，用标记清除/压缩更合适（G1 则在 region 级别按效率选 collection set）。

**Q29. 什么是弱分代假设？分代收集怎么处理跨代引用？**

标准答案：弱分代假设是「大多数对象朝生夕死，老对象倾向于长期存活」的经验观察；分代收集因此把堆分成年轻代与老年代，对年轻代做频繁、低成本的回收，老年代只偶尔回收，并根据对象年龄晋升。处理跨代引用（特别是老->新）时使用记忆集/卡表：老年代发生变化时通过写屏障记录可能指向年轻代的区域（G1 用 512 字节 card 的压缩集合，ZGC 用位图），年轻代回收时扫描这些记录作为 GC roots 的一部分，避免每次都扫描整个老年代。

追问：为什么还需要年轻代->老年代指针的处理？——不同收集器策略不同：老年代回收时年轻代对象可能指向老年代，通常通过把年轻代作为 root 集一起扫描/或追踪跨代引用；G1 在 mixed collection/并发标记中维护对应信息，ZGC 则通过 Store barrier 跟踪 old->young、年轻代作为 old 根等专门机制处理，不能简单一概而论。

**Q30. 什么是 GC Roots？包含哪些典型来源？**

标准答案：GC Roots 是可达性分析的起点集合，具体由实现定义；典型包括各线程栈帧中被引用的局部变量/参数、类静态字段、运行时常量池中的引用、JNI 全局/局部引用、同步监视器持有的对象、JVM 内部数据结构（如某些系统类、类加载器、异常对象等）。HotSpot 在 safepoint 由线程栈扫描建立根集合；现代收集器还会把记忆集中的跨代引用作为额外根/扫描来源。

追问：为什么栈上的局部变量槽也算 root？——JVM 无法只靠「当前作用域之后不再用」的源码判断；线程栈是保守/精确扫描的根来源之一，槽中仍存的引用对象被视为可达，因此方法内变量作用域/置 null 会影响可达性。

**Q31. 什么是安全点（safepoint）？为什么需要它？**

标准答案：许多 VM 级操作（包括 GC 停顿）需要所有 Java 线程处于已知一致状态后暂停，这样的点叫安全点。HotSpot 采用协作式轮询：线程执行到 poll 检查点发现需要 safepoint 就停住；VMThread 发起操作并等待所有线程到达；native 线程在退出 native/回到 Java 时检查。安全点让栈扫描、对象移动、引用修正、类卸载等操作在一致的根集合与帧状态下进行；线程长时间不到达安全点（大循环缺少 safepoint poll、长 native 调用）会造成 safepoint 停顿拉长（`-Xlog:safepoint` 可观察）。

追问：STW 和 safepoint 是一回事吗？——不完全：stop-the-world 靠 safepoint 暂停线程，但 safepoint 也用于非 GC 的 VM 操作（如线程 dump、去优化、偏向锁撤销、停线程等）；GC 停顿是 safepoint 最常见用途之一。

**Q32. 写屏障（write barrier）解决什么问题？G1 和 ZGC 的屏障为什么不同？**

标准答案：并发/增量/分代 GC 在应用线程修改引用图的同时运行，必须捕获新建立或断开的引用，否则漏标或记忆集不准。写屏障是编译器在引用写操作前后插入的检查：G1 用写屏障维护卡表/回忆集与 SATB 标记等；ZGC 的 Store barrier（写屏障）负责给引用着色、维护精确 remembered set、做 SATB 标记，Load barrier 负责在读引用时修彩色指针/处理重定位等。不同收集器因并发算法、是否使用彩色指针、如何跟踪跨代引用不同而需要不同的屏障组合；屏障会影响应用吞吐，必须尽量精简快路径。

追问：为什么 ZGC 还要读屏障？——ZGC 并发移动对象，应用读到的字段可能是指向旧地址的彩色/stale 指针；load barrier 解释指针颜色并修复地址，把调用者看到的引用变成可用对象，这在不长期停顿停顿应用线程的情况下保证正确性。JDK 25 的 generation ZGC 将标记工作转移到 store barrier 以优化 load barrier 快路径。

**Q33. 配置年轻代大一些一定更好吗？**

标准答案：增大年轻代减少 Young GC 频率，但每次回收扫描/复制的对象与停顿时间可能变化，而且老年代可用堆空间相应缩小、可能更早触发老年代 GC/Full GC；过大的年轻代增加晋升到老年代的对象数量/空间压力，增大 GC 时堆占用与晋升成本。调参目标是总 GC 开销与停顿在目标内，需要结合 `-Xlog:gc` 的回收前后占用、停顿时间、晋升量观察，而非固定比例。分代大小通常由收集器配合 `-Xms/-Xmx`、`-XX:MaxGCPauseMillis`、`-XX:NewRatio`/`-Xmn` (仅供了解，G1 不完全适用) 等控制，具体需参考对应收集器文档与可用选项。

追问：G1 下还需要设置 `-Xmn` 吗？——G1 默认自适应调整年轻代大小以逼近 `-XX:MaxGCPauseMillis` 目标；通常建议只设置 `-Xms/-Xmx`（及足够 `-XX:MaxGCPauseMillis` 目标），手动固定年轻代大小会限制 G1 调整空间，可能导致停顿目标无法满足或吞吐下降，除非有明确理由。

**Q34. GC 日志里 `Pause Young (Normal) (G1 Evacuation Pause) 35M->2M(64M) 0.918ms` 怎么读？**

标准答案：这是 JDK 9+ 统一日志 `-Xlog:gc` 格式：`Pause Young` 表示 Young GC 停顿，`Normal` 是 G1 的年轻代 normal collection 场景，`G1 Evacuation Pause` 说明是疏散（复制存活对象）类型的回收；`35M->2M(64M)` 是回收前堆使用量 35 MB、回收后存活/已用 2 MB、当前堆容量 64 MB；`0.918ms` 是这次 STW 停顿时间（不含并发阶段）。`GC(0)` 是第 0 次 GC 编号；`[0.002s]` 是启动后相对时间。

追问：为什么 ZGC 日志是 `Minor Collection (... ) 0.001s` 而不是 `ms`？——统一 GC 日志中 ZGC 等收集器的停顿/周期以秒为单位输出，看到 `Minor Collection` 说明 generational ZGC 在回收年轻代；不同收集器类型、阶段命名不同，但都可看回收前后占用与耗时，并结合 `-Xlog:gc*` 看详细信息（JDK 9+ 推荐统一日志，不再依赖旧 `PrintGCDetails` 解析器）。

**Q35. 什么情况下会发生 Full GC？**

标准答案：不同收集器触发条件不同，常见包括：老年代空间不足且无法通过并发/混合回收解决；晋升失败（promotion failure）；Evacuation Failure 无法移动对象；元空间不足/类加载相关的元空间 GC；`System.gc()` 建议（若未禁用）；Heap Dump 前的等。G1 的 Full GC 是 in-place STW 压缩全堆，是并发收集失败后的兜底，通常比 Young/Mixed 停顿长得多；频繁 Full GC 要看日志触发原因（to-space exhausted、allocation failure、System.gc 等）并定位是内存泄漏、堆太小还是收集器参数/对象分配率问题。

追问：ZGC 还会 Full GC 吗？——ZGC 设计目标是大部分工作并发、极短停顿，但仍有 GC 周期与偶发停顿；在分配压力或显式调用下也可能需要分配停顿/回收周期。看具体 GC 日志与选项；不要把「ZGC 低延迟」理解为从不发生任何停顿或不会退化。

**Q36. `-Xlog:gc` 与旧 `-XX:+PrintGC` / `-XX:+PrintGCDetails` 的关系是什么？**

标准答案：JDK 9 引入统一 JVM 日志（JEP 158）与统一 GC 日志（JEP 271），`-Xlog:gc` 提供统一 tag 语法，类似旧 `-XX:+PrintGC` 的一条 GC 摘要；`-Xlog:gc*` 相当于接近 `-XX:+PrintGCDetails` 的详细信息。统一日志支持按 tag、级别、装饰器、输出文件等组合，如 `-Xlog:gc=debug:file=gc.txt:none`、`-Xlog:class+load=info`；旧 GC flag 大部分被映射/废弃，解析器不保证兼容旧日志格式。JDK 9+ 工具与文档应以 `-Xlog` 为准。

追问：怎么把 GC 日志写到文件？——`-Xlog:gc:file=gc.log`（或带时间戳/pid 装饰器），也可用 `jcmd VM.log` 动态管理日志输出；`-Xloggc` 在统一日志下映射到 `-Xlog:gc:file` 一类配置，具体版本以 `java --help-extra` / 手册为准。

## 5 HotSpot 收集器与 Java 25 版本边界

**Q37. Java 25 有哪些主要收集器？默认是哪一个？**

标准答案：Oracle Java 25 文档列出 Serial、Parallel、G1、ZGC；OpenJDK 发行版还可选 Shenandoah（JDK 25/JEP 521 将 generational Shenandoah 转 product，但默认仍 single generation）。server-class 机器上默认 G1（`-XX:+UseG1GC`）；可用 `-XX:+UseSerialGC`、`-XX:+UseParallelGC`、`-XX:+UseZGC`、`-XX:+UseShenandoahGC` 选择。最终默认值受机器规格、容器限制和版本影响，用 `java -XX:+PrintFlagsFinal -version` 或 `jcmd VM.flags` 确认。

追问：能背下所有 flag 默认值吗？——不能把 ergonomic 值当常量；`-Xmx`、GC、线程栈等都随物理内存/CPU/容器变化（例如本机 25.0.4.1 上 `MaxHeapSize` 约 8.2 GB、`ThreadStackSize=1024` KB、`UseG1GC=true`）。面试中答知识点与版本口径，比死记某一台机器的默认值更可靠。

**Q38. Serial、Parallel、G1 的定位有什么区别？**

标准答案：Serial 单线程完成全部 GC 工作，无并行通信开销，适合单处理器、小数据集（约 ≤100 MB）；Parallel 是多线程吞吐量收集器，分代，用多线程加速，适合多处理器、中到大数据集且可接受约 1 秒级停顿的场景；G1 是默认的 mostly concurrent 分 region 收集器，部分昂贵工作与应用并发，兼顾吞吐与 pause-time goal，适合从较小机器到大内存的广泛范围，高概率满足停顿目标（不是硬保证）。选择先按响应时间/吞吐需求与资源，再配合停顿日志验证。

追问：`-XX:+UseParallelGC` 和 `-XX:+UseSerialGC` 在日志上最直观的差别？——Parallel 日志开头 `Using Parallel`，年轻代是 `Parallel Scavenge`/多线程回收日志；Serial `Using Serial`；两者都会出现 `Pause Young (Allocation Failure)` 等，但收集器名称与线程行为不同。本机 -Xmx64m 测试中 Parallel 停顿日志约 0.5ms、Serial 约 0.65ms，只用于展示日志格式，不是性能对比结论。

**Q39. G1 的 region 是什么？一次 G1 回收周期包含哪些阶段？**

标准答案：G1 把堆划分为固定大小的相等 region，region 是分配与回收单位；逻辑上分为 Eden/Survivor（年轻代）与 Old（老年代），另有跨多个 region 的 humongous region。周期包括：Young-Only 阶段（Normal young collection，Eden 满触发，存活对象晋升）；达到老年代阈值后 Concurrent Start 开始并发标记；Remark 完成标记、引用处理、类卸载、回收空 region；Cleanup 决定是否进入 space-reclamation；Prepare Mixed 后进入 Space-Reclamation 阶段的 Mixed collections，同时回收年轻代与部分老年代 region；候选 region 清空后再回 Young-Only。若收集活跃信息时堆耗尽或疏散失败，兜底是 in-place STW 压缩的 Full GC。

追问：G1 的并发标记为什么能「提前」做？——G1 在老年代占用达到阈值后启动并发标记，与应用线程并发运行，为后续 Mixed collection 生成各 region 的 liveness 信息，避免等老年代满时才 STW 做全堆分析；期间的 `Concurrent Mark` 是后台工作，日志中可见，但主要停顿仍是 Remark 等 STW 阶段。

**Q40. G1 的 remembered set 和 card 是什么？512 字节从哪来？**

标准答案：G1 回收 collection set 的 region 时，需要知道外部（其他 region）哪些位置引用了 collection set 内的对象，否则漏扫根。remembered set 记录这些引用位置；为降低维护成本，G1 用 card 近似表示位置，默认每个 card 是堆的 512 字节逻辑分区；remembered set 条目是这些 card 的压缩引用，按 region group 管理，回收前先合并、去重、裁剪。年轻代 region 始终维护 remembered set，其他 region 大多惰性创建。512 字节是 G1 文档给出的默认 card 大小，不是 JVM 堆大小的固定比例；不同收集器机制不同（例如 ZGC 用位图，不是卡表）。

追问：remembered set 会不会成为内存开销？——会，G1 的 remembered set、卡表等占用本地内存（NativeMemoryTracking 的 GC 分类可见），跨 region 引用多、大堆、many regions 时开销可观；G1 用懒创建、region group 汇总、连续引用压缩、清理时裁剪来减少开销，G1 还有 `-XX:G1HeapRegionSize` 等调节 region 数影响相关开销。

**Q41. G1 如何选择 collection set？什么是 humongous？**

标准答案：collection set 是一次回收要处理的源 region 集合，包括年轻代、humongous、老年代候选 region。老年代候选按收集效率选择：活跃数据少（垃圾多）优先、与其他 region 连接度低优先；分 mandatory（必须收）与 optional（时间允许再收）；space-reclamation 阶段根据停顿时间目标决定收多少老年代 region。humongous 是大小达到或超过 region 一半的对象，分配到老年代连续 region；通常不移动，仅死亡时回收，极端最后手段 Full GC 才搬移。Evacuation failure 的 region 也会成为候选。

追问：为什么 humongous 会造成空间浪费？——每个 humongous 占一组连续 region，对象从第一个 region 起始位置放，最后一个 region 的剩余空间无法再分配给其他对象（直到对象被回收），且大对象可能促使老年代占用上升提前触发 GC。

**Q42. ZGC 的核心目标和实现手段是什么？**

标准答案：目标是把 GC 停顿控制在极低水平（Oracle Java 25 文档与 JEP 439 口径：停顿通常短于 1 毫秒，与堆大小基本无关），主要工作（标记、重定位/压缩、引用处理）与应用线程并发执行，代价是部分吞吐；适合响应时间优先、堆从数百 MB 到多 TB 的场景。实现手段包括彩色指针（colored pointers，对象字段中的引用带元数据位）、load/store barriers、并发标记与重定位、region 管理等；Generational ZGC（JEP 439，JDK 21 交付）增加 young/old 两代独立回收，利用弱分代假设更频繁回收年轻代，并让大对象可分配在年轻代。

追问：ZGC 为什么暂停可以很短？——大部分重活并发做，暂停只做必要的根处理/阶段切换等；JEP 439 说明 ZGC 的年轻代先标记再重定位两阶段、region 原地 aging 与按密度选择疏散，避免需要事先预留大量空间或全堆 STW 压缩；具体暂停时间仍受 workload/资源影响，不是严格零。

**Q43. Generational ZGC 的彩色指针和写屏障/读屏障是怎么工作的？**

标准答案：堆中对象字段里的引用存为 64 位彩色指针，包含元数据位（对象状态/重定位标记等，JEP 439 说明低阶位放元数据、高阶位放地址）；JVM 栈和 CPU 寄存器里是无元数据位的 colorless pointer。Load barrier 在应用读引用时解释颜色、去除元数据、必要时修复被移动对象的地址；Store barrier 在写引用时着色、维护 remembered set（记录 old->young 潜在引用，用每个 potential field 一 bit 的位图、双缓冲避免应用线程等待清空）、并做 SATB 标记（记录被覆盖的旧值）。JEP 439 把标记工作从 load barrier 移到 store barrier 以减少读屏障快路径开销。

追问：为什么 `ps` 以前会看到堆占用约三倍？——非分代 ZGC 使用 multi-mapped memory，把同一堆映射到三段虚拟地址以降低读屏障开销；Generational ZGC 改用屏障显式转换 colorless/colored 指针、不再多映射，内存测量更直观；JEP 439 也指出这为更大堆上限留出空间。

**Q44. ZGC 的版本演进：JDK 21、23、24 分别发生了什么？**

标准答案：JEP 439（JDK 21）引入 Generational ZGC 作为可选模式；JEP 474（JDK 23）把 generational 变成 `-XX:+UseZGC` 的默认模式；JEP 490（JDK 24）移除非分代 ZGC，只保留 generational。Oracle Java 25 文档称 `ZGenerational` 选项被移除，而 JEP 490 表述为设置 `-XX:+/-ZGenerational` 时变为 obsolete 并打印警告；笔记采取 JEP 490 口径并提示差异，以具体版本 `java -version`/`java --help-extra` 与实测为准。JEP 490 指出未来版本可能不再识别导致 JVM 拒绝启动，配置迁移时应去掉该旧 flag。

追问：ZGC 还有哪些常用调优项？——通常主要是 `-Xmx`（足够堆以让并发回收跑赢应用分配）与 `-XX:SoftMaxHeapSize`；默认未使用内存会 uncommit（`-XX:-ZUncommit` 禁用，`-XX:ZUncommitDelay` 默认 300s），`-Xms=-Xmx` 会隐式禁用 uncommit；大页 `-XX:+UseLargePages` 等按部署场景使用，Oracle 文档建议多数情况下先通过增大堆满足并发回收余量，而不是堆砌选项。

**Q45. Shenandoah 与 JEP 521 的版本边界是什么？**

标准答案：Shenandoah 是 OpenJDK 的低延迟收集器，是否可用取决于发行版构建（Oracle JDK 文档不一定列出）。JDK 24 前后 generational Shenandoah 为 experimental；JEP 521（JDK 25）把 generational mode 从 experimental 转为 product，但明确 non-goal 不改变 Shenandoah 默认模式，默认仍是 single generation；JDK 24 启用 generational 需 `-XX:+UseShenandoahGC -XX:+UnlockExperimentalVMOptions -XX:ShenandoahGCMode=generational`，JDK 25 只需去掉 `UnlockExperimentalVMOptions`；其他选项与默认值不变，已有用户无需改动。

追问：能说 Java 25 默认使用 generational Shenandoah 吗？——不能。JEP 521 只把 generational 模式转为 product，默认仍是 single generation；而且 Shenandoah 本身不是所有 JDK 发行版的默认收集器（server-class 上通常 G1），不要和 ZGC 的 JEP 474/490 混淆。

**Q46. Oracle 对收集器选型的建议是什么？**

标准答案：Oracle Java 25 GC Tuning 文档建议顺序是：先让 JVM 自行选择；有明确目标时先调堆大小与分代，再考虑换收集器；小数据集（约 ≤100 MB）用 Serial；单处理器且无停顿要求可用 Serial；峰值吞吐第一且可接受 ≥1 秒停顿用默认或 Parallel；响应时间比吞吐重要、停顿要较短用 G1；响应时间高度优先选 ZGC（fully concurrent）。这些是选型起点而非硬规则，最终以实际负载的 GC 日志、停顿/吞吐指标验证。

追问：为什么不能只追「低延迟」？——低延迟收集器（ZGC）通常有一些吞吐成本（额外屏障、并发线程占用 CPU/内存），应用需要足够 CPU 与堆才能让并发回收跟上分配；如果业务更看重批处理吞吐，Parallel/默认 G1 可能更合适。要先定义 SLA 与资源约束再选。

**Q47. 为什么 `-XX:MaxGCPauseMillis` 调小后 GC 反而更频繁？**

标准答案：G1 把它当目标而非保证：为了把单次停顿压到目标内，G1 会选择更少的 region 进入 collection set，回收量减少，于是需要更频繁地触发后续 Young/Mixed collection，并发标记也可能更早启动；总吞吐可能下降，极端时空间不足还会触发 Full GC。合理做法是给可接受的停顿目标（通常要留出裕量），同时给足堆，并通过 `-Xlog:gc*` 观察实际停顿分布与 Full GC 原因。

追问：如果把 `-Xmx` 设得太小会怎样？——可用堆不足增加 GC 频率甚至 Full GC；GC 后存活对象仍占大部分时会持续回收失败；ZGC 并发回收没有足够 CPU/堆余量也可能跟不上分配导致停顿或退化。堆要结合容器限制、存活集与吞吐/停顿目标设定。

## 6 类加载生命周期与初始化

**Q48. 类加载的生命周期包含哪些阶段？**

标准答案：加载（Loading）、链接（验证 Verification、准备 Preparation、解析 Resolution）、初始化（Initialization）。加载是通过类加载器找到 class 字节码表示并创建类/接口；验证保证二进制表示结构合法、抛 `VerifyError`；准备为静态字段创建并设默认值（不执行显式初始化器）；解析把运行时常量池的符号引用解析为直接引用，可由实现延迟或提前；初始化执行 `<clinit>`。类或接口必须加载完成才能链接，必须完成验证和准备才能初始化；解析可能在初始化之后继续（延迟解析）。之后类可以被使用、卸载（条件满足时）。

追问：验证失败后还会重新验证吗？——JVMS §5.4.1 规定如果验证因 LinkageError（或子类）失败，后续尝试验证同一类总是以相同错误失败；错误状态会被记住。

**Q49. 准备阶段做了什么？`static final` 常量在哪个阶段赋值？**

标准答案：准备阶段为类变量创建静态字段并初始化为默认值（0/false/null 等），**不执行** Java 层的显式初始化器；显式初始化器属于初始化阶段，编译进 `<clinit>` 按文本顺序执行。而 `static final` 的编译期常量变量（有常量表达式的字面量/可折叠表达式）在编译器常量折叠、解析/准备相关阶段就与 ConstantValue 关联，使用时通常不触发类初始化（除非不是编译期常量，如 `new` 或运行时方法调用）。准备阶段还可以施加加载约束、预计算方法表等；`static final` 未初始化为编译期常量时仍在 `<clinit>` 里赋值。

追问：`static int a = 1;` 和 `static final int B = 2;` 在类初始化上的区别？——前者是非编译期常量字段：读取 `a` 触发类初始化；`B` 是编译期常量：通过 `B` 访问被编译器折叠为常量，不会触发类初始化。若写成 `static final Integer B = 2;` 或 `static final int C = Runtime...` 则不是编译期常量，会触发初始化（Boxing 或方法调用在初始化时执行）。

**Q50. 什么是主动使用？哪些情况会触发类初始化？**

标准答案：按 JLS §12.4.1，主动使用包括：创建类的实例（`new`）；调用类声明的静态方法；赋值类声明的静态字段；使用类声明的非编译期常量静态字段（读取）；反射调用某些方法（如 `Class.forName(name, true, loader)`、相关 `java.lang.reflect` 方法）；子类初始化时先初始化其超类以及声明至少一个 default 方法的超接口（接口初始化不主动初始化其超接口）。访问父类静态成员只初始化实际声明类；编译期常量不触发；`Class.forName(name, false, loader)` 只加载不初始化；数组创建/`length` 等不触发。

追问：通过子类名访问父类静态方法会初始化子类吗？——不会。编译器/字节码中该静态成员引用解析到实际声明类（父类），初始化的是声明该成员的类，子类不会被初始化；JLS §12.4.1 明确只初始化实际声明的类。

**Q51. `<init>` 和 `<clinit>` 有什么区别？**

标准答案：`<init>` 是实例初始化方法，定义在类中（非接口）、名 `<init>`、返回 void，对应 Java 构造器，只能由 `invokespecial` 在未初始化实例上调用；`<clinit>` 是类/接口初始化方法，每个类/接口至多一个，名 `<clinit>`、返回 void，class 文件版本 51.0（Java 7）起必须 `ACC_STATIC` 且无参（Java 9 起无参），由编译器合并静态字段初始化器与静态初始化块按文本顺序生成。`<init>` 在 `new` 后初始化实例；`<clinit>` 在类首次主动使用时由 JVM 初始化流程调用，且只调用一次（失败也记住状态）。

追问：接口能有 `<init>` 吗？——不能。接口没有实例构造器，JVMS §2.9.1 说接口中名为 `<init>` 的方法不是实例初始化方法且会被格式检查拒绝；接口可以有 `<clinit>` 用于字段初始化（接口字段默认 public static final，常量变量通常无 `<clinit>`）。

**Q52. 类初始化是怎么保证线程安全的？递归初始化会死锁吗？**

标准答案：JLS §12.4.2 为每个类/接口定义唯一初始化锁 `LC`，状态有：已验证准备未初始化、某线程正在初始化、已初始化、错误态。线程获取锁后，若其他线程正在初始化则释放锁并等待通知再重试；若当前线程正在初始化（递归请求）则释放锁并正常返回；已初始化则直接返回；错误态则抛 `NoClassDefFoundError`；否则标记当前线程初始化中、释放锁，再初始化父类/default 接口、执行初始化器，成功后加锁标记已初始化并通知，失败则标记错误态并通知，再抛 `ExceptionInInitializerError` 或原 Error。因此同一类并发初始化有锁保护且只成功一次；同线程递归初始化返回，**不会因子类/超类递归初始化而死锁**。

追问：有没有初始化相关的死锁风险？——有：不同类在不同线程间互相等待（例如 A 的 `<clinit>` 启动线程并 join 等待其使用本类，或两个类初始化器跨线程互相等待）可能导致死锁；递归自我请求不会死锁，但跨类跨线程的初始化依赖仍要设计谨慎，避免在 `<clinit>` 中阻塞等待可能反向依赖的线程。

**Q53. 类初始化失败后再次使用会发生什么？**

标准答案：如果初始化器抛出异常，类会被标记为错误态，通知等待线程，并把异常包装为 `ExceptionInInitializerError`（如果原始异常不是 Error；若创建包装对象时 OOM 则用 OOM 替代）抛出；后续任何主动使用该类会直接抛 `NoClassDefFoundError`，不会重新执行初始化。若初始化因父类/default 接口初始化失败而 aborted，同样标记本类错误态并传播同一异常。这意味着一次配置/静态初始化失败会影响后续整个进程对该类的使用，定位时先找最初的异常根因。

追问：为什么有时看到 `ExceptionInInitializerError` 而有时 `NoClassDefFoundError`？——第一次初始化失败通常抛包装后的 `ExceptionInInitializerError`（或原始 Error），后续再次主动使用因为错误态直接抛 `NoClassDefFoundError`；有些加载/链接失败本身也会直接是 `NoClassDefFoundError`，需看异常 cause 与栈定位。

**Q54. 静态代码块、静态字段初始化、构造器的执行顺序如何？**

标准答案：类首次主动使用时执行 `<clinit>`：按源码文本顺序执行静态变量初始化器与静态初始化块（同时在父类初始化完成后、超接口 default 方法接口之后；具体顺序见 JLS §12.4.2 步骤：先父类与声明 default 方法的超接口，再按文本顺序执行本类 static 初始化器）。实例创建时在分配并写默认值后，先执行父类构造流程，再执行本类实例变量初始化器与实例初始化块（按文本顺序），最后执行构造器体；构造器里的 `super(...)`/`this(...)` 决定递归调用路径。静态初始化按类层次先绑后子，实例初始化也是先父后子，但每一层的初始化器与块都按文本顺序。

追问：静态字段在 `<clinit>` 中的文本顺序为什么容易踩坑？——例如 `static int a = b + 1; static int b = 2;` 按文本顺序执行时 `a` 读到的 `b` 还是默认值 0（得到 1），之后 `b` 才被赋 2；`static` 声明顺序会真实影响结果，重排字段/初始化块可能改变语义。

**Q55. 编译期常量的判定和类初始化有什么关系？能举实测例子吗？**

标准答案：`static final` 字段若用编译期常量表达式初始化（基本类型/String 字面量或可在编译期折叠的表达式），是常量变量；引用它时编译器会把值直接嵌入调用方字节码，运行时不涉及目标类的符号引用，因此不触发目标类初始化。本机 `InitOrder` 实测：`Child.CONST` 是父类 `Parent` 的 `static final int CONST = 7`，打印 `Child.CONST=7` 时没有出现 `<clinit> Parent` 或 `<clinit> Child`；而首次访问非编译期常量的 `Parent.value` 才打印 `<clinit> Parent`。类似地，接口里的常量字段也不会因其被访问而初始化声明接口（只含常量的接口不会因为类的实现而初始化）。

追问：`static final String S = new String("x")` 是编译期常量吗？——不是，`new` 是运行期创建，不是常量表达式；读取 `S` 会触发类初始化并在 `<clinit>` 执行赋值（而且创建的是新 String 对象，不同于字面量驻留）。只有字面量或编译期可折叠的常量表达式才是常量变量。

**Q56. Class.forName 的各个重载与 ClassLoader.loadClass 在初始化上的区别是什么？**

标准答案：`Class.forName(String)` 默认使用调用方类加载器并且 `initialize=true`，加载并初始化类；`Class.forName(name, initialize, loader)` 允许指定是否初始化与加载器：`false` 只加载不初始化（JVMS §5.3 的加载），`true` 加载后初始化。`ClassLoader.loadClass(String)` 默认 `resolve=false`，只查找/加载（并可能链接）不初始化；初始化发生在首次主动使用（或显式 `Class.forName(..., true, ...)`/反射调用触发）时。本机 `InitOrder` 第 5、6 步验证：`Class.forName("InitOrder$Lazy", false, ...)` 仅输出 `loaded=...`，不加 false/第二遍为 true 时才打印 `<clinit> Lazy`。

追问：JDBC 驱动加载为什么常用 `Class.forName("driver")`？——早期 JDBC 驱动在静态初始化块中向 DriverManager 注册自身，所以用 `Class.forName` 触发驱动类初始化完成注册；JDBC 4+ 支持 ServiceLoader 自动发现驱动，不一定需要显式 `Class.forName`，但旧代码/框架仍可见这种写法，需注意 `initialize=true` 的语义。

## 7 类加载器与双亲委派

**Q57. 类加载器有哪些？JDK 9+ 的内建层次是什么？**

标准答案：JDK 9+ 内建主要有 Bootstrap、Platform、System/Application（通常称应用类加载器）三种：Bootstrap 加载核心 Java SE 运行时类（VM 内建，通常表示为 `null`，无 parent）；Platform 加载 JDK SE API/实现与 JDK 专属运行时类，可作为 parent；System/Application 通常加载 class path、module path 与 JDK 工具，parent/祖先链包含 Platform。之后是用户自定义 `ClassLoader` 子类。本机实测 `String.class.getClassLoader()` 为 `null`；`java.sql.Driver` 的加载器为 `PlatformClassLoader`；`ClassLoadDemo`/系统加载器为 `AppClassLoader`。

追问：为什么 `String.class.getClassLoader()` 返回 `null`？——Bootstrap 加载器由 VM 内建、在 Java API 中通常用 `null` 表示（不是没有加载器），用 `null` 表示「bootstrap」以便与用户可见的 ClassLoader 对象区分。

**Q58. 什么是双亲委派？默认 `loadClass` 的步骤是什么？**

标准答案：委派模型是每个 ClassLoader 有一个关联 parent；加载类时通常先委托 parent 搜索，parent 找不到再由自己找。`ClassLoader.loadClass(name, resolve)` 默认步骤：`findLoadedClass` 检查已加载；若有 parent 调用 parent.loadClass(name, false)，parent 为 null 时委托 VM 内建 bootstrap；父级找不到再调用自己的 `findClass(name)`（通常读字节码并 `defineClass`）；若找到且 resolve=true 调用 `resolveClass` 解析。未覆写 `loadClass` 时整个过程同步在 `getClassLoadingLock(name)` 的锁上。官方建议子类覆写 `findClass` 而不是 `loadClass`，以保留默认委派与并发锁语义。

追问：双亲委派带来什么安全性？——核心类由父/ bootstrap 优先加载，应用无法用自己写的 `java.lang.String` 覆盖已加载的核心类，也保证同一父加载器下核心类身份唯一；它还能避免子加载器重复加载父加载器已加载的类。

**Q59. 如何打破双亲委派？什么时候需要？**

标准答案：覆写 `loadClass`（不再先调用 parent 的 loadClass，或自定义 delegate 顺序）即可改变委派策略；JDK 9+ 模块/平台加载器、SPI 机制（父加载器通过线程上下文类加载器委托子加载器加载实现）、应用服务器/容器类隔离、热部署/插件、OSGi、脚本引擎等场景可能需要打破或定制委派。打破后要自行处理：类重复定义与命名空间、依赖类的可见性、并发加载安全（parallel capable 或自己的锁）、缓存、`defineClass` 的保护域与模块约束，以及资源关闭/泄漏问题。

追问：线程上下文类加载器（TCCL）和双亲委派是什么关系？——TCCL 是 JDK 提供的约定入口，让父加载器加载的库在运行时请求子加载器去加载实现（常见 SPI、JNDI、JDBC）；JVM 解析符号引用默认仍按类定义加载器语义，不会自动用 TCCL，除非库代码显式调用 `Thread.currentThread().getContextClassLoader()`。所以 TCCL 可以配合打破「父加载器无法看见子类」的限制，但不是 JVM 默认委派规则的替代。

**Q60. 为什么同一个类被两个类加载器加载后无法相互转型？**

标准答案：类的运行时身份由「二进制名 + 定义类加载器」共同决定。两个不同 ClassLoader 各自 `defineClass("sample.Hello", ...)` 会产生两个不同的 `Class` 对象，`a == b` 为 false；从 `a` 创建的对象不能赋给从 `b` 加载的 `Hello` 类型变量，强转会抛 `ClassCastException`（消息中两个同名类看起来荒谬）。本机 `ClassLoadDemo` 在 `sample.Hello` 不在 classpath 时验证：两个 `FileLoader` 分别定义，`a == b: false`，各自初始化一次；当它在 classpath 时应用类加载器先找到，两个 FileLoader 委派给父加载器，`a == b: true`，初始化只发生一次。排查时可打印 `obj.getClass().getClassLoader()` 与目标 Class 的加载器比较。

追问：`NoSuchMethodError`/`LinkageError` 与类加载器有关吗？——可能有关：同名类被不同加载器加载、或同一类被不同版本 jar 被不同加载器加载，会导致符号引用解析到不同形态/缺失成员，进而抛 `NoSuchMethodError`、`NoSuchFieldError`、`IncompatibleClassChangeError` 或加载约束违例的 `LinkageError`；排查依赖冲突和类加载器层次是关键。

**Q61. 什么是并行加载（parallel capable）？不注册会怎样？**

标准答案：`ClassLoader` 文档说明，支持并发加载的类加载器需在类初始化时调用 `ClassLoader.registerAsParallelCapable()`；`ClassLoader` 自身默认注册，但自定义子类需自己注册（且父类链上的资格规则见 javadoc）。未注册的加载器在同一把锁上同步整个加载过程；若自定义类加载器之间有非层次/循环委托，非 parallel capable 的锁可能造成死锁。默认 `loadClass` 还通过 `getClassLoadingLock(name)` 给每个类名取锁（在 parallel capable 时是细粒度按名锁），避免并发重复定义。

追问：一定要注册吗？——不是所有自定义加载器都需要、但如果你实现并行/并发加载、或可能被多线程同时加载且存在委托/资源初始化开销，官方建议按 javadoc 注册并正确使用 `getClassLoadingLock`；不注册时并发加载会串行化，增大死锁风险。注册需要子类在静态初始化块/构造前合适时机调用（`registerAsParallelCapable` 是 protected static 方法，通常放在子类静态初始化块中）。

**Q62. 什么是加载约束（loading constraints）？违反会怎样？**

标准答案：JVMS §5.3.4 为保证类型安全定义加载约束：当同一个类名 N 需要被两个不同定义加载器 L1、L2 分别表示（例如一个方法声明/反写检查涉及跨加载器类型）时，必须满足 `N^L1 = N^L2`，即同一个运行时类才是合法的。违反约束会在链接/解析阶段抛 `LinkageError`（或其子类），防止类型系统被加载器隔离破坏。这是双亲委派和一致类加载器层次如此重要的规范原因之一。

追问：实际中违反约束的常见场景？——同一个库的类被不同 ClassLoader 反复加载（尤其涉及公共接口/参数类型跨越两个加载器生成的代理、反射调用），或应用服务器/web 容器部署多个应用共享接口却各自加载实现，跨上下文调用时会触发链接错误；需要把共享接口放到共同父加载器/模块层或用统一 ClassLoader 加载。

**Q63. Java 9+ 模块/层对类加载有什么影响？**

标准答案：JVMS §5.3 与 ClassLoader 文档说明：JDK 9+ 引入运行时模块与层（`ModuleLayer`）。每个类和接口在单个运行时包中，运行时包关联到一个运行时模块，一个模块隐式绑定一个类加载器，但一个类加载器可以创建多个模块的类；同一个运行时包不能分裂到多个模块。启动时 boot layer 把 `java.base` 等模块关联到 bootstrap 等内建加载器；用户可创建自定义层与 `ModuleLoader`/`defineModules` 来组合模块与加载器。模块的读取/导出关系影响访问控制（解析失败可能抛 `IllegalAccessError`/`InaccessibleObjectException` 等），类加载委托关系需要与新模块系统的可见性匹配（自定义层多加载器时委派由创建者负责）。普通 classpath 上的类落入 classpath 加载器的未命名模块，默认读取所有模块并从自身导出所有包。

追问：模块后还需要 ClassLoader 隔离吗？——需要，模块系统解决可见性与封装，类加载器仍决定类定义与运行时身份；热部署/容器隔离、多版本类共存、插件体系依然依赖 ClassLoader，模块层可与自定义加载器组合但要遵循层的委托与包归属约束。

**Q64. 如何选择正确的类加载器来加载一个类？动态加载时要注意什么？**

标准答案：首先明确要加载的类应该在哪个命名空间/哪个依赖层：JDK 核心类交给 bootstrap；平台 API 在 platform；应用 classpath/module path 用 system/application 或当前类 loader；插件/热部署用对应自定义 loader。API 层面 `Class.forName(name, initialize, loader)` 可显式指定定义/发起加载器，`ClassLoader.loadClass` 可指定 loader；注意选择的 loader 的 parent 链决定可见性，`initialize` 决定是否触发 `<clinit>`。自定义 loader 要正确实现字节码来源与 `findClass`、保持双亲委派（除非明确隔离需求）、处理并发加载（parallel capable）、关闭资源并避免静态字段/ThreadLocal 持有旧 loader 造成卸载泄漏。

追问：线程上下文类加载器应该在什么时候设置/恢复？——在需要打破父加载器看不到子实现的库边界时，执行前临时设置 TCCL 为目标 loader、finally 恢复原值；不要假设 TCCL 会自动被所有库使用，框架应显式传递或使用 API 的 loader 参数；线程池线程会复用，忘记恢复会污染后续任务的类加载行为。

## 8 执行引擎与 JIT

**Q65. JVM 执行字节码有哪两种方式？HotSpot 默认如何分层？**

标准答案：解释执行（HotSpot 用模板解释器，为每个字节码生成机器码模板）与 JIT 编译执行（C1/C2 把热点方法/循环编译成本地机器码存入 Code Cache）。HotSpot server VM 默认启用 Tiered Compilation：C1 先快速编译并插入轻量 profiling 帮助尽快从解释器升级，C2 基于 profile 做更激进优化生成高质量代码；JDK 25 默认 `TieredStopAtLevel=4` 允许到 C2；可用 `-XX:TieredStopAtLevel=1` 限制或 `-XX:-TieredCompilation` 关闭分层；编译后的代码可能被重新编译/替换，旧版本标记 `made not entrant`。

追问：为什么不一开始就 C2 编译所有方法？——编译本身消耗 CPU 和时间，启动阶段大多数方法执行次数少，全量编译不划算；分层先用 C1 快速获得可接受性能并收集 profile，再对真正热点用 C2 做高投入优化，兼顾启动性能与峰值性能。解释器则避免了启动时编译等待。

**Q66. 什么是 OSR（On-Stack Replacement）？PrintCompilation 输出里的 `%` 是什么？**

标准答案：OSR 是「在栈上替换」：当一个方法还在执行一个很长的循环时，JIT 为循环/方法生成优化编译版本，并把当前仍在循环中的执行切换到编译版本，而不是等方法返回到新调用才用编译代码；`-XX:+PrintCompilation` 输出里方法名后的 `%` 表示 OSR 编译。本机 `JitDemo` 输出中可见 `JitDemo::main @ 4 (34 bytes)` 带 `%` 的 3/4 级编译；普通方法入口编译则不带 `%`。OSR 对不能拆成可重入调用点的长循环（如大部分时间在一次方法调用内）很重要。

追问：`made not entrant` 是什么意思？——旧编译版本不再接受新的调用（enter），通常因为被更高层编译版本替换、反优化、依赖失效等；已在该版本执行中的栈帧可能继续完成或按规则迁移，后续调用进入新版本。看到它并不等于 bug，是 JIT 正常的版本管理现象。

**Q67. 什么是逃逸分析？HotSpot 会做「栈上分配」吗？**

标准答案：逃逸分析判断对象的使用范围是否超出当前方法/线程：`GlobalEscape`（逃逸出方法/线程，如赋静态字段、返回、传入未知方法）、`ArgEscape`（作为参数传递但不全局逃逸）、`NoEscape`（不逃逸）。Oracle HotSpot 文档说明服务器编译器采用 flow-insensitive 分析决定是否必须在 Java 堆上分配；`NoEscape` 对象是 scalar replaceable，其分配与关联锁可被消除，`ArgEscape` 的锁也可消除。但官方明确：**不会把不全局逃逸对象的堆分配替换成栈分配**——做的是标量替换/锁消除，不是搬到 Java 栈。`-XX:+DoEscapeAnalysis` 本机默认开启（C2），`-XX:-DoEscapeAnalysis` 可关闭用于对照。

追问：为什么面试里常说「栈上分配」？——这是对逃逸分析优化效果的通俗但误导的说法：优化后对象可能不再以完整堆对象存在（字段拆为标量），看起来像栈上局部变量，但 JVM 并未把 Java 对象分配到线程栈上；描述时应说「标量替换/分配消除」，避免与规范/实现不符。

**Q68. Code Cache 是什么？满了会怎样？**

标准答案：JIT 编译生成的本地机器码存放在 Code Cache（不是类元数据/Metaspace），由 `-XX:ReservedCodeCacheSize` 控制保留大小；JDK 25 本机默认约 240 MB（251662336 字节），Tiered Compilation 下通常默认启用分段（`-XX:+SegmentedCodeCache`，分 non-nmethods、profiled、non-profiled）。满时 JVM 可能停止编译新方法、进行代码缓存清理或出现编译警告，导致应用吞吐/延迟退化（一些方法只能停留在解释/未优化执行）。诊断看 `-Xlog:jit+compilation`、编译日志或 CodeCache 相关警告，并评估是否因大量动态生成方法/方法过多占用。

追问：为什么分段 Code Cache？——方法生命周期与 profile 相关：profiled methods 是带 profiling 的轻优化代码、生命周期短；non-profiled 是高度优化无 profiling、生命周期长；non-methods 存编译器缓冲/解释器辅助等。分段避免短命的 profiled 编译结果驱逐长生命周期的高优化代码，减少抖动，Oracle Java 25 文档描述了这三类 heap 与对应大小 flag。

**Q69. JIT 有哪些常见优化？为什么说优化依赖 profiling？**

标准答案：常见优化包括方法内联、去虚化/单态内联缓存、循环优化（展开、不变量外提）、公共子表达式消除、逃逸分析与标量替换/锁消除、死代码消除、分支预测布局等（具体随 C1/C2 版本变化）。Tiered Compilation 下 C1 收集分支、类型、循环等 profile，C2 依据 profile 做投机优化并插入守卫，若假设失效触发去优化（deoptimization）回退到解释/较低层编译代码，再重新优化。这也是为什么同一代码运行足够热后才变快，以及为什么基准测试要预热。

追问：为什么基准测试要预热（JMH 等）？——JIT 编译有阈值与阶段，需要几千到数万次调用/循环才达到 C2，profile 与内联/去虚化也需运行中收集；未预热就计时会混入解释执行与编译时间，结果不可靠。JMH 通过多轮预热、fork 隔离和测量统计控制这些因素。

**Q70. `-XX:+PrintCompilation`、`-XX:+LogCompilation`、`-XX:+PrintInlining` 分别看什么？有什么开关前置条件？**

标准答案：`-XX:+PrintCompilation` 默认关闭，启动时开启后每次方法编译输出一行（时间、编译级别、方法、大小、OSR `%`、made not entrant 等），不需要解锁诊断选项；`-XX:+PrintInlining` 打印内联决策，需要 `-XX:+UnlockDiagnosticVMOptions`；`-XX:+LogCompilation` 生成详细 XML/日志，需要 `-XX:+UnlockDiagnosticVMOptions`（并配合 file 输出等）。JDK 9+ 也有统一日志 `-Xlog:jit+compilation` 等 tag；日常看编译概览用 PrintCompilation，排查内联/优化失败用 PrintInlining/LogCompilation 配合工具分析。

追问：生产可以直接开 PrintCompilation 吗？——它是诊断选项，输出量随编译数量增长，长期开启会有 I/O 与日志量成本，可能影响性能；通常用于压测/预发或短时排查，或用 `-XX:+LogCompilation` 输出分析。生产长期观测优先使用统一日志与采样/JFR 等更低开销手段，并确认具体版本支持。

## 9 综合观测与排查

**Q71. 线上出现 `java.lang.OutOfMemoryError: Java heap space`，你的排查顺序是什么？**

标准答案：先确认现象、影响与是否 OOM 前有 `-XX:+HeapDumpOnOutOfMemoryError`/GC 日志；查看 GC 日志是否频繁 Full GC、回收前后是否仍有存活对象占满堆（先判断是内存泄漏还是堆容量不足/瞬时高峰）；查看是否有大对象 humongous、并发收集失败、直接内存/线程/元空间等其他 OOM 类型混杂；有堆转储则用 MAT 等分析支配树、最大对象、gc roots 引用链与重复对象/ClassLoader 泄漏；结合业务变更、请求量、缓存无界增长、资源未关闭等定位根因；短期缓解可调整堆/收集器/重启，长期需修复泄漏或合理容量/淘汰策略。

追问：GC 日志显示回收后存活对象占满堆，一定是泄漏吗？——不一定，也可能是正常工作集确实超过堆（需要扩容/优化对象占用），也可能是泄漏；判断看长期趋势（Full GC 后 used 是否持续增长）、对象类型分布、是否存在不合理长期缓存/未释放资源，不能只看一次 OOM。另外注意本机测试中在 catch 里再分配字符串可能再次 OOM，错误处理路径也要留余量。

**Q72. `StackOverflowError` 和线程无法创建的 OOM 如何区分和定位？**

标准答案：`StackOverflowError` 通常是单线程递归过深/栈帧过大超过 `-Xss` 限制（本机 `-Xss256k` 测试在 depth 2445 处抛出）；定位看栈顶调用栈是否递归或深调用链，检查是否有无终止递归、巨大局部变量/数组导致帧大、代理/AOP 递归、正则/解析递归等。线程无法创建的 OOM（常见消息 `unable to create native thread`）是创建新线程时本地内存无法分配线程栈（或达到系统线程/进程限制），不是堆不行；检查线程数、`-Xss` 大小、线程池无界创建、系统 `ulimit`/`vm.max_map_count` 等限制。两者都可通过异常消息与栈区分。

追问：JVM 栈帧大为什么更容易栈溢出？——每个调用占的帧大小（局部变量数组/操作数栈/实现开销）随方法和参数增多而增大，相同 `-Xss` 下能递归的深度更小；帧布局与最大深度编译期确定在 `Code` 属性里，但实际映射到线程栈的方式由实现决定。

**Q73. `NativeMemoryTracking` 能观察什么？为什么堆没满也会被容器 OOM Kill？**

标准答案：`-XX:NativeMemoryTracking=summary/detail` 开启后，`jcmd <pid> VM.native_memory summary` 按 Java Heap、Class、Thread、Code、GC、Compiler、Internal 等分类报告 reserved/committed 和部分 used；能看出堆外内存（Metaspace、CodeCache、线程栈、GC 结构、direct buffer 部分）是否增长。容器 OOM Kill 通常是进程的 RSS 达到 cgroup 内存上限被内核杀掉，可能因为堆外（Metaspace/线程栈/direct memory/GC 结构）增长、或 JVM ergonomic 未正确感知容器限制、或堆外大量 native 库分配；即使 `-Xmx` 没满也会发生。排查：容器内存限制与 JVM 内存参数对照、NMT、`-Xlog:gc`、线程与 direct buffer 用量、容器事件/内核日志。

追问：开了 NMT 有什么代价？——NMT 有运行时开销（元数据与跟踪成本，summary 比 detail 低），通常用于定位问题时短时开启；同时 `UseContainerSupport` 在 Linux 默认开启，可确保堆默认按容器限制计算，但仍要单独管理堆外内存。

**Q74. 如何用 `-Xlog:class+load`、`-Xlog:class+init` 和 `-Xlog:gc` 联合定位类加载与 GC 问题？**

标准答案：`-Xlog:class+load=info` 看类从哪个来源加载（文件路径、模块、`__JVM_DefineClass__` 自定义定义等）与加载顺序/数量；`-Xlog:class+unload=info` 看卸载事件，判断是否反复加载/卸载（动态代理/热部署）；`-Xlog:class+init=info` 看初始化发生时机与顺序（本机 `InitOrder` 可验证编译期常量不触发初始化、default 接口初始化顺序）；`-Xlog:gc` / `gc*` 看停顿类型、堆回收前后占用与触发原因。联合起来：类数量增长但无卸载 + Metaspace/Class 本地内存涨 -> 类加载器泄漏；频繁初始化/类加载发生在请求路径 -> 动态生成类/代理问题；GC 后存活高 + Full GC -> 堆内存泄漏或容量/对象占用问题。日志量大时按 tag/级别过滤并配合时间戳对齐应用日志。

追问：如何给 Maven/Gradle 项目中的 JVM 增加这些日志而不污染生产？——在启动脚本/容器入口通过 `JAVA_TOOL_OPTIONS` 或 `JAVA_OPTS` 追加需要的 `-Xlog`/NMT 参数，先在预发/压测或短时灰度开启并采集日志，确认问题后关闭诊断项；避免把大量调试日志长期留在高吞吐生产环境，且注意容器采集路径与日志切分。

## 实战复盘

（暂无。）
