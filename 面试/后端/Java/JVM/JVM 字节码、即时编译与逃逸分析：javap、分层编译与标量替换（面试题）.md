---
uid: 2026-12-27-0004
title: JVM 字节码、即时编译与逃逸分析：javap、分层编译与标量替换（面试题）
type: interview
domain: 面试
stack: java
topic: JVM/字节码与JIT
status: seed
created: 2026-12-27
updated: 2026-12-27
source:
  - "用户指派：根据学习笔记《JVM 字节码、即时编译与逃逸分析：javap、分层编译与标量替换》生成配套面试题（AGENTS.md §2.3 通道一、§3.5）；实战复盘与答不上来的点由用户后续补充"
  - "https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-4.html"
  - "https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-6.html"
  - "https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html"
  - "https://docs.oracle.com/javase/8/docs/technotes/tools/unix/java.html"
  - "https://github.com/openjdk/jdk/blob/master/src/hotspot/share/compiler/compiler_globals.hpp"
  - "https://github.com/openjdk/jdk/blob/master/src/hotspot/share/compiler/compilerDefinitions.hpp"
  - "https://github.com/openjdk/jdk/blob/master/src/hotspot/share/opto/c2_globals.hpp"
  - "https://github.com/openjdk/jdk/blob/master/src/hotspot/share/runtime/globals.hpp"
  - "https://github.com/openjdk/jdk/blob/master/src/hotspot/share/opto/escape.hpp"
  - "本机实测：OpenJDK 25.0.4.1，关键结果见配套学习笔记第 7 至 13 节"
related:
  - "[[JVM 字节码、即时编译与逃逸分析：javap、分层编译与标量替换]]"
  - "[[Java 虚拟机工作原理：内存区域、对象生命周期与类加载（面试题）]]"
  - "[[JVM 调优与故障定位：收集器选择、GC 日志与线上排查（面试题）]]"
  - "[[Java 泛型、反射、注解与动态代理（面试题）]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[JVM 字节码、即时编译与逃逸分析：javap、分层编译与标量替换]]"
tags:
  - domain/面试
  - stack/java
  - type/interview
  - status/seed
---

# JVM 字节码、即时编译与逃逸分析：javap、分层编译与标量替换（面试题）

配套学习笔记：[[JVM 字节码、即时编译与逃逸分析：javap、分层编译与标量替换]]（`后端/Java/JVM/`）。本篇按学习笔记的章节镜像组织，共 80 题，每题给标准答案与递进追问。基准环境 OpenJDK 25.0.4.1（HotSpot）、Linux 7.3.6、22 核。实战复盘与「答不上来的点」由用户后续补充。

## 1 字节码基础

### Q1 字节码和机器码是什么关系？

**标准答案**：字节码是 JVM 的中间表示，存在 class 文件的 `Code` 属性里，由解释器执行或被 JIT 翻成机器码；机器码在堆外的代码缓存里。一条 JVM 指令由操作码与零个或多个操作数组成（JVMS 6.4），操作数一部分在编译期嵌进指令，另一部分在运行期通过操作数栈提供。

**追问**：字节码和源码是一一对应的吗？——不是，`foreach`、字符串拼接、自动装箱、try-with-resources 都是编译器语法糖，一条源码语句往往对应多条指令。

### Q2 `javap -c` 的输出怎么读？

**标准答案**：每行是「偏移: 助记符 操作数 // 常量池注释」。偏移是字节码数组里的位置，分支指令的目标就是偏移；操作数可能是立即数（`bipush 10`）、局部变量槽号（`iload_1`）、常量池索引（`invokevirtual #12`）或跳转偏移（`goto 4`）。加 `-v` 还能看到常量池、异常表、`LineNumberTable`、`StackMapTable`、`BootstrapMethods` 等属性。

**追问**：`iconst_1`、`bipush`、`sipush`、`ldc` 有什么区别？——按常量取值范围分工：`iconst` 覆盖 -1 到 5，`bipush` 一个字节，`sipush` 两个字节，更宽的整数走 `ldc` 从常量池取。

### Q3 操作数栈和局部变量表是什么？

**标准答案**：每个栈帧有自己的操作数栈与局部变量表；指令大多从操作数栈弹操作数、把结果压回去，局部变量表按槽位索引存放参数与局部变量（实例方法的槽 0 是 `this`）。`long` 与 `double` 占两个槽。`iinc` 是少数直接修改局部变量而不经过操作数栈的指令，用于循环里的 `i++`。

**追问**：为什么 JVM 选择栈式架构？——指令紧凑、编译器实现简单，代价是指令条数多；HotSpot 的解释器与 C1/C2 会在内部把栈操作映射到寄存器，性能差距远小于字面上的「栈机」。

### Q4 `new` 一个对象在字节码里是几条指令？

**标准答案**：三条：`new` 分配并压入未初始化的引用，`dup` 复制栈顶引用（一份给构造器，一份留给调用者），`invokespecial <init>` 调用构造器。构造器用 `invokespecial` 是为了保证调用的是构造器本身而不是虚分派。

**追问**：`new` 与 `checkcast`、`instanceof` 的关系？——`checkcast` 检查引用是否可转成目标类型，失败抛 `ClassCastException`，对 `null` 不做任何事；`instanceof` 压入一个布尔结果而不是抛异常。

### Q5 异常表是什么？异常怎么匹配？

**标准答案**：`Code` 属性里的异常表每行是「from、to、target、type」。抛异常时 JVM 从当前方法里找第一条覆盖当前偏移且类型匹配的记录；找到就把 `pc` 重置到 target、清空操作数栈、把异常对象压回栈继续执行；找不到就弹出当前帧（若当前帧是 `synchronized` 方法，效果如同执行 `monitorexit`），恢复调用者帧并重新抛出（JVMS `athrow` 的描述）。

**追问**：`type` 为 `any` 的记录是干什么的？——匹配任何 `Throwable`，javac 用它实现 `finally` 与 `synchronized` 块的异常路径。

### Q6 try-with-resources 在字节码里长什么样？

**标准答案**：编译器把它展开成 try/catch/finally：正常路径调一次 `close()`，块体抛异常的路径先调 `close()` 再调 `Throwable.addSuppressed` 把 `close()` 的异常挂上，然后重新抛出原异常；本机 javap 里有两处 `invokevirtual close`、一处 `addSuppressed` 和两段 `Class java/lang/Throwable` 的异常表记录。

**追问**：为什么要 `addSuppressed` 而不是让 `close()` 的异常覆盖原异常？——保留真正的失败原因，`close()` 的异常作为被抑制异常挂在原异常上，调试时能同时看到两者。

### Q7 `switch` 在字节码里怎么实现？

**标准答案**：两种指令。`tableswitch` 按下标直接跳转，适合稠密的连续整数；`lookupswitch` 逐个比较键值，适合稀疏值。`String` 的 switch 先调 `hashCode` 做 `lookupswitch`，命中后再用 `equals` 确认以处理哈希碰撞（本机 javap 可见 `hashCode` → `lookupswitch` → `ldc` → `equals`）。

**追问**：枚举的 switch 呢？——编译器用一个合成数组按枚举序号映射，本质还是 `tableswitch`。

### Q8 循环在字节码里怎么表达？回边是什么？

**标准答案**：`for` 循环由条件比较（`if_icmpge`）、循环体、`iinc` 自增和 `goto` 跳回循环头组成。从循环末尾跳回循环头的那条 `goto` 就是回边，JVM 在回边上计数（`UseOnStackReplacement` 的源码说明：「循环里调用计数溢出时调用运行时」），回边计数溢出触发 OSR 编译。

**追问**：为什么要有独立的回边计数？——一个方法可能只被调用一次但循环 10 亿次，按调用次数永远达不到编译阈值；回边计数让这种循环也能被编译。

## 2 调用指令与 invokedynamic

### Q9 JVM 有几条方法调用指令？各有什么区别？

**标准答案**：五条。`invokevirtual` 按接收者运行时类型做虚分派；`invokeinterface` 按接口方法表分派；`invokespecial` 不做虚分派，用于构造器、`private` 方法和 `super.method()`；`invokestatic` 调静态方法；`invokedynamic` 由引导方法在首次执行时决定目标（JVMS 6.5）。

**追问**：`invokespecial` 为什么要存在？——构造器不该被子类覆写、`private` 方法不该参与虚分派、`super.method()` 必须精确调到父类实现；这些都需要「直接调用」语义。

### Q10 `invokevirtual` 和 `invokeinterface` 为什么分开？

**标准答案**：接口方法的接收者运行时类型可能是任何实现类，分派要走接口方法表而不是类虚方法表；`invokeinterface` 多一个 count 操作数， historically 用于接口表查找优化。现代 HotSpot 把两者都编译成内联缓存，性能差异已很小。

**追问**：字节码层面怎么区分？——看常量池里的方法符号引用指向类还是接口，`javap` 的注释会写 `InterfaceMethod` 或 `Method`。

### Q11 `invokedynamic` 的语义是什么？

**标准答案**：操作数指向常量池里动态计算调用点的符号引用。首次执行时「针对这条具体的 `invokedynamic` 指令」解析，得到一个 `CallSite` 实例并绑定到该指令；`CallSite` 指示目标 `MethodHandle`，参数弹出后调用它，效果等同于对 `MethodHandle.invokeExact` 的 `invokevirtual`。之后每次执行都走同一个已链接的调用点。

**追问**：引导方法从哪来？——类文件的 `BootstrapMethods` 属性，`javap -v` 可以看到每条 `invokedynamic` 对应的引导方法与参数。

### Q12 lambda 表达式编译成什么？

**标准答案**：一个合成方法加一条 `invokedynamic`。本机 javap：`Runnable lambda(int)` 里是 `invokedynamic #11, 0 // InvokeDynamic #1:run:(I)Ljava/lang/Runnable`，方法体被挪进 `private static void lambda$lambda$0(int)`，引导方法是 `LambdaMetafactory.metafactory`。没有生成匿名内部类的 class 文件。

**追问**：这比匿名内部类好在哪里？——不需要为每个 lambda 生成类文件，减少类加载与元空间占用；`LambdaMetafactory` 可以在运行时用 `invokedynamic` 的机制生成轻量的调用点，且 lambda 体作为普通方法可以被 JIT 内联。

### Q13 字符串拼接的字节码在 JDK 9 前后有什么变化？

**标准答案**：`--release 8` 下是 `new StringBuilder` → 多次 `invokevirtual append` → `toString`，配方在编译期写死；JDK 9 起是 `invokedynamic makeConcatWithConstants`，配方作为参数交给运行时的 `StringConcatFactory`，JDK 可以改进拼接策略而不改编译器。本机同一个类 `invokedynamic` 条数是 4 对 1。

**追问**：那循环里拼接字符串还要用 `StringBuilder` 吗？——要，`invokedynamic` 优化的是单次表达式的拼接，循环里每次迭代仍会创建新的拼接结果，显式 `StringBuilder` 仍然必要。

### Q14 什么是常量动态（constant dynamic）？

**标准答案**：JVMS 定义的「动态计算的常量」，`ldc` 首次解析时经过引导方法得到常量值，之后复用。它是 record、枚举等语言特性避免在类初始化时创建大量对象的机制。

**追问**：它和 `invokedynamic` 的关系？——共用引导方法机制与 `BootstrapMethods` 属性，区别是一个解析成常量、一个解析成调用点。

### Q15 自动装箱在字节码里是什么？

**标准答案**：`Integer x = 1;` 编译成 `invokestatic Integer.valueOf(I)`，拆箱是 `invokevirtual Integer.intValue()`；`foreach` 遍历 `List<Integer>` 是 `invokeinterface iterator/hasNext/next` 加 `checkcast Integer` 加 `intValue`。`valueOf` 的缓存（`AutoBoxCacheMax` 128）就是上一章泛型笔记里 `Integer` 享元的来源。

**追问**：C2 会对装箱做什么？——`EliminateAutoBox` 默认开启，逃逸分析成立时装箱对象可以被标量替换。

### Q16 泛型在字节码里留下了什么？

**标准答案**：类型参数被擦除，只留下 `Signature` 属性与桥接方法；使用处的强转是 `checkcast`（如 `(String) o` 一条指令），`foreach` 里 `next()` 返回的 `Object` 也靠 `checkcast Integer` 变回具体类型。细节见泛型与反射专题。

**追问**：`checkcast` 有性能开销吗？——C2 内联后若类型信息足够，`checkcast` 常被消除或退化成一条廉价比较；只有在类型不确定的调用点上才是真实的运行时检查。

## 3 同步、异常与控制流

### Q17 `synchronized` 块编译成什么？

**标准答案**：`monitorenter` 进锁、`monitorexit` 出锁，外加一个 `any` 类型的异常处理器：块体抛异常时先 `monitorexit` 再 `athrow` 重抛，锁对象先 `astore` 到局部变量保证异常路径也能引用同一把锁（本机 javap 可见 `Exception table: 4 9 10 any` 与 `10 13 10 any`）。

**追问**：`synchronized` 方法也有这两条指令吗？——没有，它靠方法访问标志与返回指令隐式释放，JVMS `areturn` 的描述：「如果当前方法是 synchronized 方法，调用时进入或重入的监视器会被更新并可能退出，效果如同执行了一条 `monitorexit`」。

### Q18 `monitorenter` 失败会怎样？

**标准答案**：操作数栈顶必须是对象引用且非 null，null 抛 `NullPointerException`；锁被其他线程持有则阻塞；线程必须持有该对象的监视器才能执行 `monitorexit`，否则抛 `IllegalMonitorStateException`（JVMS 6.5）。

**追问**：锁的升级过程（偏向、轻量级、重量级）在哪里？——在 JVM 的 monitor 实现里，不在字节码里；偏向锁已退场，见并发专题。

### Q19 `finally` 在字节码里怎么实现？

**标准答案**：javac 把 `finally` 块的代码复制到每条正常返回路径之前，并加一条覆盖整个 try 的 `any` 异常处理器执行 `finally` 后重抛。所以 `finally` 里的 `return` 会吞掉异常、`finally` 里改基本类型局部变量不会影响返回值。

**追问**：`try-with-resources` 和 `finally` 的区别？——前者是编译器生成的 `close()` 与 `addSuppressed` 逻辑，后者是代码复制；两者可以叠加。

### Q20 `athrow` 之后发生了什么？

**标准答案**：异常对象出栈，在当前方法找匹配的处理器；找到就跳到处理器并清空操作数栈后压入异常；找不到就弹出当前帧，`synchronized` 方法如同 `monitorexit` 一样退出监视器，恢复调用者帧并重抛，直到有帧处理或线程退出（JVMS 6.5）。

**追问**：异常处理为什么慢？——填充栈轨迹（`fillInStackTrace`）、逐帧匹配异常表、解释器与编译代码之间的切换；C2 对热点异常路径有优化，但用异常做控制流仍然昂贵。

### Q21 `tableswitch` 与 `lookupswitch` 怎么选？

**标准答案**：编译器按 case 值的密度选：稠密连续值用 `tableswitch`（一次下标寻址），稀疏值用 `lookupswitch`（二分或线性比较）。0、1000、100000 三个 case 会用 `lookupswitch`，0、1、2 会用 `tableswitch`。

**追问**：`String` switch 为什么要两次比较？——`hashCode` 可能把不同字符串映射到同一桶，`lookupswitch` 命中后还要 `equals` 确认。

### Q22 条件分支在字节码里怎么表达？

**标准答案**：比较指令（`if_icmpge`、`if_icmpeq`、`ifnull`、`ifnonnull`、`if_acmpne` 等）带一个两字节的跳转偏移，条件成立就跳转；`goto` 无条件跳转；超过短偏移范围用 `goto_w`。三元表达式与短路逻辑都由这些指令组合而成。

**追问**：`if_icmpge 19` 里的 19 是什么？——目标指令在字节码数组里的偏移。

### Q23 `iinc` 为什么特殊？

**标准答案**：它直接把局部变量加上一个常量（`iinc 2, 1` 即 `i++`），不经过操作数栈，比 `iload` + `iconst_1` + `iadd` + `istore` 四条指令紧凑；`wide` 修饰后支持更大的索引与常量。

**追问**：`iinc` 对 `long` 有效吗？——没有 `linc`，`long` 自增只能走栈操作。

### Q24 回边计数与调用计数有什么区别？

**标准答案**：调用计数在方法入口累加，回边计数在循环跳回处累加；两者分别对应「方法被调用得够多」与「方法里的循环跑得够久」。分层编译里 Tier 3 / Tier 4 各有自己的调用阈值与回边阈值（本机 200 / 60000 与 5000 / 40000）。

**追问**：一个只调用一次但循环 10 亿次的方法会被编译吗？——会，靠回边计数触发 OSR 编译，本机 20 亿次迭代的单次调用在 25 毫秒内完成 C1 与 C2 的 OSR 升级。

## 4 分层编译与 OSR

### Q25 HotSpot 有哪些编译层级？

**标准答案**：`CompLevel` 枚举五个层级：0 解释器；1 C1 无 profiling；2 C1 带调用与回边计数；3 C1 带完整 profile（方法数据对象）；4 C2 全量优化。分层编译默认开启，热点方法先由 C1 快速出代码，再由 C2 重优化。

**追问**：为什么不让 C2 直接编译？——C2 编译慢、生成的代码在类型信息不足时优化质量差；C1 先顶上并收集 profile，C2 拿到「哪些类型真的出现」之后再做投机优化。

### Q26 Tier 3 和 Tier 4 的触发阈值是多少？

**标准答案**：源码默认值：Tier 3 在 `Tier3InvocationThreshold` 200 次调用或 `Tier3CompileThreshold` 2000 时触发；Tier 4 在 `Tier4InvocationThreshold` 5000 或 `Tier4CompileThreshold` 15000 时触发；回边阈值分别是 60000 与 40000。`CompileThresholdScaling` 可按比例缩放全部阈值。

**追问**：`-XX:CompileThreshold` 还有效吗？——分层编译下被忽略（JDK 8 手册页原话），它只用于非分层模式（x86 C2 默认 10000）。

### Q27 `PrintCompilation` 的输出怎么读？

**标准答案**：时间戳、编译 id、标志位、层级、方法名与字节码大小；带 `%` 的是 OSR 编译，`@ 偏移` 指出回边位置；`made not entrant` 表示该 nmethod 被作废，原因有 `not used`（被高层版本替换）、`OSR invalidation of lower level`（高层 OSR 接管循环）、`uncommon trap`（编译假设被打破）。

**追问**：一条 `79 3 JitLab::isPrime` 后面紧跟 `80 4 JitLab::isPrime` 再紧跟 `79 3 ... made not entrant: not used` 说明了什么？——C1 先编译、C2 随后接管、C1 版本作废，这是正常的层级升级。

### Q28 什么是 OSR？

**标准答案**：On-Stack Replacement，栈上替换。回边计数溢出时 JVM 编译一个「从循环中间开始执行」的版本，把正在解释执行的循环帧替换成编译代码继续跑；当前这次调用就受益，不必等下次调用。本机 20 亿次迭代的单次调用里出现了 `78 % 3` 与 `80 % 4` 两条 OSR 记录。

**追问**：OSR 代码的局限？——只在特定循环阶段有效，循环结束后会 `uncommon trap`；常规编译版本要等下次调用才用上，所以日志里 OSR 与非 OSR 版本总是成对出现。

### Q29 `-Xint`、`-Xcomp`、`-XX:TieredStopAtLevel`、`-XX:-TieredCompilation` 分别做什么？

**标准答案**：`-Xint` 只解释不编译；`-Xcomp` 首次调用就编译（测试用，手册页说不要在生产用）；`-XX:TieredStopAtLevel=n` 在第 n 层停下（0 到 4），`1` 相当于只有 C1；`-XX:-TieredCompilation` 关掉分层只用 C2（代码缓存默认从 240 MB 降为 48 MB）。

**追问**：什么场景用 `-XX:TieredStopAtLevel=1`？——短命进程或追求启动速度时，C1 编译快、代码质量够用；长时间运行的服务不应这么设。

### Q30 本机实测解释器比 C2 慢多少？

**标准答案**：200 万次质数计数与 5000 万次开方求和：分层默认 222 ms 与 85 ms，`-Xint` 1337 ms 与 621 ms，慢 6 到 7 倍；不是传说中的一百倍。`primes` 在 C1 与 C2 下几乎一样快，`sqrtSum` 差 3.3 倍。

**追问**：为什么差距没有想象中大？——解释执行的开销主要在取指与分派，这个负载里除法与开方本身占大头；`sqrtSum` 的差距来自 C2 对 `Math.sqrt` 的内建函数处理与向量化。

### Q31 `PrintCompilation` 里 `made not entrant` 很多正常吗？

**标准答案**：层级升级时每个热点方法都会有一两条，正常；同一个方法短时间内反复出现 `uncommon trap` 则说明类型 profile 不稳定（例如调用点在两个类型间来回切换），每次 trap 都要回到解释器并重编译，是性能问题的信号。

**追问**：怎么定位是哪个调用点在反复 trap？——`-XX:+UnlockDiagnosticVMOptions -XX:+LogCompilation` 生成 `hotspot.log`，里面有每次编译与 trap 的原因与位置。

### Q32 分层编译对启动速度有什么影响？

**标准答案**：C1 编译快、机器码质量一般，能在启动早期就替代解释器；C2 在后台线程慢慢编译，`BackgroundCompilation` 默认 true（源码说明：「请求编译的线程在编译期间不被阻塞」）。`-Xbatch` 让编译在前台进行，便于测试但不利于延迟。

**追问**：预热（warm-up）是什么意思？——程序启动后需要跑一段时间的负载让计数器溢出、JIT 完成编译；基准测试必须先预热再计时，否则测的是解释器。

## 5 内联与内建函数

### Q33 内联是什么？为什么重要？

**标准答案**：把被调用方法的字节码复制进调用者的编译单元，省掉调用开销，更重要的是让后续优化（逃逸分析、常量传播、去虚化）跨方法进行。本机 `PrintInlining` 显示 `small (4 bytes) inline (hot)`。

**追问**：内联的代价？——代码缓存占用增加、编译时间增加、方法体过大时指令缓存局部性变差；所以有大小与层级上限。

### Q34 内联的大小阈值有哪些？

**标准答案**：`MaxInlineSize` 35（冷方法最大字节码）、`FreqInlineSize` 325（热点方法）、`InlineSmallCode` 2500（已编译方法的机器码大小）、`MaxInlineLevel` 15（嵌套层数，C1 为 9）、`MaxTrivialSize` 6（平凡方法无条件内联）。

**追问**：一个 114 字节的方法会被内联吗？——冷阶段 `callee is too large`，热点后 `inline (hot)`（放宽到 325）；把 `FreqInlineSize` 压到 20 则永远 `too big`，本机实测如此。

### Q35 什么样的方法不会被内联？

**标准答案**：超过阈值的；被 `-XX:CompileCommand=dontinline` 排除的；`-XX:-Inline` 全局关闭的；递归超过 `MaxRecursiveInlineLevel` 的；接收者类型不确定导致无法静态绑定的（先要靠 profile 去虚化）。

**追问**：`synchronized` 方法能内联吗？——`InlineSynchronizedMethods` 默认 true，可以。

### Q36 什么是内建函数（intrinsic）？

**标准答案**：JIT 对特定方法不编译方法体，直接生成对应的机器指令或 JVM 桩。`PrintIntrinsics` 本机输出：`Math::sqrt (5 bytes) (intrinsic)`、`Integer::bitCount (53 bytes) (intrinsic)`、`Integer::numberOfLeadingZeros (79 bytes) (intrinsic)`、`System::arraycopy (0 bytes) (intrinsic)`。

**追问**：`UseAES`、`UseFMA` 是什么？——同样机制，为支持相应指令集的硬件启用硬件内建函数（手册页）。

### Q37 内联和去虚化的关系？

**标准答案**：`invokevirtual` 的目标在运行时才知道，JIT 靠 profile 记录接收者类型：只见一种类型就按单态处理，内联具体实现并加一个类型检查；两种类型用双态内联；更多就退回虚分派。`TypeProfileWidth` 2 是记录的接收者类型数。

**追问**：类型检查失败会怎样？——`uncommon trap`，作废编译代码回到解释器，用新的 profile 重编译。

### Q38 逃逸分析依赖内联吗？

**标准答案**：依赖。对象只有在内联之后的编译单元里才可能被判定为不逃逸；如果创建对象的方法没有被内联进调用者，这个对象对调用者来说就是「从调用返回的」，无法被调用者的逃逸分析消除。

**追问**：所以方法太大不只影响自己的内联？——对，它会阻断调用者的逃逸分析与常量传播，连锁放大。

### Q39 怎么看一个方法有没有被内联？

**标准答案**：`-XX:+UnlockDiagnosticVMOptions -XX:+PrintCompilation -XX:+PrintInlining`，在被调用方编译记录下面缩进打印每个调用点的决策：`inline (hot)`、`inline`、`too big`、`callee is too large`、`already compiled into a big method`、`intrinsic`。

**追问**：`PrintInlining` 为什么要先解锁诊断参数？——它是 DIAGNOSTIC 级参数（源码标注），需要 `-XX:+UnlockDiagnosticVMOptions`。

### Q40 JIT 对 `Math.sqrt` 这类方法为什么不用 Java 源码？

**标准答案**：硬件有开方指令，JIT 直接生成它；源码里的 `StrictMath.sqrt` 是纯 Java 的参考实现，用于结果可复现与不支持指令集的平台。读源码推性能时要把内建函数算进去。

**追问**：`StrictMath` 与 `Math` 的区别？——`StrictMath` 保证所有平台结果一致（bit-for-bit），`Math` 允许平台 intrinsic 与近似，JIT 下通常更快。

## 6 去优化

### Q41 什么是去优化（deoptimization）？

**标准答案**：JIT 编译的代码基于假设（如调用点单态、字段恒为 null、循环不越界）；假设被打破时 JVM 触发 `uncommon trap`，保存当前状态、把编译代码标记为 `made not entrant`、回到解释器（或用重编译的版本）继续执行。

**追问**：trap 的代价？——一次状态重建与解释执行，微秒级；反复 trap 才是问题。

### Q42 本机怎么复现去优化？

**标准答案**：接口 `Shape` 的 `total(Shape s, int n)` 先用 `Circle` 预热 20 轮，C2 按单态编译；传入 `Square` 后日志出现 `JitLab::total (28 bytes) made not entrant: uncommon trap`，紧接着 `Square::area` 被编译、`total` 重编译为多态版本。

**追问**：重编译后的代码和原来有什么不同？——不再内联单个实现，改成带类型检查的双态分派或虚分派，性能可能下降但正确。

### Q43 哪些情况会触发去优化？

**标准答案**：类型 profile 被打破；检查溢出的整数运算不再溢出（或开始溢出）；数组边界假设失效；分支从未走过但现在走了（uncommon branch）；空值假设失效；类加载导致接口从单实现变多实现（去虚化失效）；OSR 代码在循环结束后失效。

**追问**：类加载也会导致去优化？——会，C2 若按「接口只有一个实现」做了去虚化，新实现类加载时相关代码必须作废。

### Q44 `made not entrant` 的代码会被立刻清除吗？

**标准答案**：不会立刻。标记后新调用不再进入它，但已经在栈上的帧可能还在执行；代码缓存清理（sweep）在安全点根据活跃状态回收，`UseCodeCacheFlushing` 控制编译器关闭前的清理。

**追问**：怎么知道缓存里有多少死代码？——`-XX:+PrintCodeCache` 看 used 与 total_blobs；JFR 有代码缓存相关事件。

### Q45 去优化和异常有什么区别？

**标准答案**：去优化是 JVM 内部机制，对程序透明，不抛异常，只是执行路径从编译代码切回解释器；异常是程序语义的一部分。两者都可能从编译代码跳到运行时，但目的完全不同。

**追问**：异常会触发去优化吗？——编译代码里未走过的异常分支被走到时可能触发 `uncommon trap` 去构造异常栈轨迹，但这是优化决策，不是异常本身的语义。

### Q46 去优化对性能调优有什么启示？

**标准答案**：避免让热点调用点的类型在多种类型间反复切换（例如同一个接口的两个实现在循环里交替出现）；避免在热点路径上加载新类；预热要覆盖真实负载的类型分布，否则生产环境第一次遇到新类型就要 trap。

**追问**：怎么预热才对？——用生产环境真实的输入分布跑足够长的时间，让 profile 覆盖所有常见类型与分支。

### Q47 `-XX:+PrintCompilation` 能看出反复 trap 吗？

**标准答案**：能。同一个方法在短时间内多次出现 `made not entrant: uncommon trap` 并多次重编译，就是反复 trap；配合 `-XX:+LogCompilation` 可以看到每次 trap 的原因。

**追问**：`-XX:TraceDeoptimization` 为什么用不了？——它是 develop 级参数，正式版 JDK 没有；产品版只能用 `PrintCompilation` 与 `LogCompilation`。

### Q48 去优化与 OSR 的关系？

**标准答案**：OSR 代码是针对某个循环的特定入口编译的，循环结束后它就失效，日志里常见 `made not entrant: uncommon trap`；高层 OSR 接管时低层 OSR 版本也会作废（`OSR invalidation of lower level`）。

**追问**：一个方法同时有 OSR 版本与常规版本，调用时用哪个？——从方法入口进入用常规版本，循环回边溢出时从 OSR 入口切入 OSR 版本。

## 7 逃逸分析

### Q49 什么是逃逸分析？

**标准答案**：C2 的分析，判断一个对象是否「逃出」方法或线程。源码定义三种状态：`NoEscape`（不逃出方法或线程、未传给调用，可被替换为标量）、`ArgEscape`（不逃出但作为参数传递且调用期间不逃逸）、`GlobalEscape`（逃出方法或线程）。

**追问**：逃逸分析在哪个层级做？——只有 C2（Tier 4），C1 不做；相关参数都标注为 C2 product。

### Q50 什么是标量替换？

**标准答案**：`NoEscape` 的对象不真正分配，被拆成若干个标量（字段变成局部变量与寄存器），`EliminateAllocations`「用逃逸分析消除分配」。本机 500 万次 `new Point` 在循环内创建并读取，分配 0 字节；关闭 `DoEscapeAnalysis` 后分配 120000000 字节，每个 24 字节。

**追问**：对象头与字段在标量替换后去哪了？——对象头根本不存在，字段变成寄存器里的值；没有初始化、没有内存写、没有 GC 根。

### Q51 什么样的对象会逃逸？

**标准答案**：存入字段、数组、静态变量或集合（本机 `escapes` 把 `Point` 存入数组，分配回到每个 24 字节）；作为参数传给未内联的调用并在被调用方逃逸；被其他线程访问；作为方法返回值返回给未知调用者。

**追问**：返回一个小对象一定逃逸吗？——如果调用者被内联进来且返回值不被存储，C2 可以把它当作不逃逸；所以「返回不可变小对象」在 JIT 下不一定分配。

### Q52 什么是锁消除与锁粗化？

**标准答案**：锁消除：锁住的对象不逃逸时，`synchronized (p)` 整段被删除（`EliminateNestedLocks`「消除同一对象的嵌套锁」）；锁粗化：相邻的加锁解锁合并为一次（`EliminateLocks`「尽可能粗化锁」）。本机 500 万次对不逃逸对象加锁耗时 1.3 ms，关闭 `EliminateLocks` 后 95.1 ms 且分配回到 120 MB。

**追问**：为什么关掉锁消除后分配也回来了？——保留锁意味着对象必须真实存在（监视器需要对象头），不能再被拆成标量。

### Q53 逃逸分析对 `StringBuffer` / `Vector` 这类老式同步容器有什么影响？

**标准答案**：局部的 `StringBuffer` 不逃逸时，它的 `synchronized` 方法在 C2 下被内联并消除锁，性能与 `StringBuilder` 接近；但一旦它逃逸（被返回、存入集合）就恢复为真实加锁。所以「局部临时对象用 `StringBuffer`」在 JIT 下未必慢，但这是依赖 JIT 行为的脆弱优化。

**追问**：那为什么还推荐 `StringBuilder`？——语义更清晰、不依赖逃逸分析、C1 或解释执行下也没有锁开销。

### Q54 逃逸分析的参数有哪些？

**标准答案**：`DoEscapeAnalysis`（总开关，默认 true）、`EliminateAllocations`（消除分配）、`EliminateLocks`（锁粗化）、`EliminateNestedLocks`（嵌套锁消除）、`EliminateAllocationArraySizeLimit` 64（可标量替换的数组元素上限）、`EliminateAutoBox`（自动装箱消除）、`EscapeAnalysisTimeout` 20 秒（分析超时放弃）。

**追问**：本机关闭 `EliminateAllocations` 后分配仍为 0，怎么解释？——在 JDK 25 上这个负载的消除由逃逸分析本身完成；真正决定生死的是 `DoEscapeAnalysis`，单独关闭某个子开关不一定生效。

### Q55 逃逸分析什么时候会失效？

**标准答案**：对象逃逸（上一题）；方法太大无法内联；嵌套内联超过 15 层；编译单元过大触发 `EscapeAnalysisTimeout`；对象数组超过 64 个元素；C1 代码（不做逃逸分析）。

**追问**：怎么确认对象有没有被消除？——用 `com.sun.management.ThreadMXBean.getThreadAllocatedBytes` 在预热后量分配量，对比 `-XX:-DoEscapeAnalysis` 的结果。

### Q56 逃逸分析与 GC 有什么关系？

**标准答案**：被消除的对象不进入新生代，不参与 minor GC；本机 500 万次分配从 120 MB 变为 0，相当于每秒省下几百 MB 的分配速率。分配速率降低直接减少 GC 频率，这也是 Java 核心库大量使用小不可变对象而性能尚可的原因。

**追问**：那还需要对象池吗？——对于真正逃逸的大对象或昂贵资源（连接、缓冲区）仍需要；对小对象，池化反而让对象变成 `GlobalEscape` 并增加同步开销。

### Q57 为什么 C1 不做逃逸分析？

**标准答案**：逃逸分析需要全局数据流分析，代价高；C1 的目标是快速出代码、收集 profile，所以只做简单优化。逃逸分析、向量化、去虚化等重型优化都在 C2。

**追问**：那 `-XX:TieredStopAtLevel=1` 下局部对象的分配量？——每个对象都会真实分配，本机 `noEscape` 在 C1 下也会分配 24 字节/次。

### Q58 逃逸分析与内联的关系是什么？

**标准答案**：逃逸分析在内联之后的编译单元上进行；没有内联，调用者看到的对象只能来自被调用方的返回值或参数，无法判断是否逃逸。方法大小超限导致不能内联，就会同时阻断逃逸分析。

**追问**：怎么让关键的小方法被内联？——控制方法字节码在 35 字节内（冷）或 325 字节内（热），拆分大方法，避免在循环里调用超长方法。

## 8 超大方法、代码缓存与调优

### Q59 超大方法为什么不编译？

**标准答案**：`DontCompileHugeMethods` 默认 true，「不编译大于 `HugeMethodLimit` 的方法」，上限 8000 字节（develop 参数）。本机 17879 字节的方法在 `PrintCompilation` 里没有记录，2000 万次调用 142978 ms，与 `-Xint` 的 137563 ms 一样慢；`-XX:-DontCompileHugeMethods` 后被编译，47 ms，差 3000 倍。

**追问**：这类方法从哪来？——代码生成器、超长 `switch`、自动展开的校验或映射逻辑；症状是「明明是热点却从不被编译」。

### Q60 代码缓存是什么？多大？

**标准答案**：JIT 代码放在堆外的代码缓存（code cache），`ReservedCodeCacheSize` 默认 240 MB（本机 251662336），关闭分层编译时默认 48 MB。分层编译开启且缓存至少 240 MB 时默认分段（`SegmentedCodeCache`）：非方法代码、带 profile 的方法、不带 profile 的方法各占一段。

**追问**：为什么要分段？——手册页：更好的内存占用控制、更少的代码碎片、更好的 iTLB 局部性。

### Q61 代码缓存满了会怎样？

**标准答案**：JIT 停止编译新方法，已编译的代码继续运行；`UseCodeCacheFlushing` 默认开启，会让长时间未使用的代码被清理以腾出空间。症状是「跑了一段时间后性能持续下降」。本机一个短进程只用了 1366 Kb。

**追问**：怎么监控？——`-XX:+UnlockDiagnosticVMOptions -XX:+PrintCodeCache` 退出时打印；JFR 的代码缓存事件；`jcmd Compiler.codecache`。

### Q62 `-XX:ReservedCodeCacheSize` 怎么调？

**标准答案**：长寿的大型应用按实际热点代码量留足余量，默认 240 MB 够大多数服务；容器里为了省内存可以调小，但要确认放得下所有热点代码，否则性能断崖下降；关闭分层编译时 48 MB 默认值通常偏小。

**追问**：怎么知道热点代码有多少？——看稳定运行后的 `PrintCodeCache` 的 used，留 30% 到 50% 余量。

### Q63 哪些 JIT 参数值得在容器里关注？

**标准答案**：`ReservedCodeCacheSize`（内存配额）；`CICompilerCount`（编译线程数，默认按 CPU 与内存自动选，容器里可能偏多）；`TieredStopAtLevel`（启动敏感的短命任务可以只到 C1）；`ActiveProcessorCount`（容器里 CPU 配额与 `os.process_cpu_count()`）。

**追问**：编译线程太多有什么问题？——占用 CPU 与内存，与业务线程争抢；C2 编译是计算密集型任务。

### Q64 怎么确认 JIT 是否正常工作？

**标准答案**：`-XX:+PrintCompilation` 看热点方法是否被编译、层级是否升级到 4、有没有反复 `made not entrant`、超大方法是否被跳过；`-XX:+PrintCodeCache` 看缓存用量；基准测试先预热再计时。

**追问**：没有 `PrintCompilation` 权限时怎么办？——JFR 的方法采样与编译事件，或 `jcmd Compiler.queue`、`Compiler.codecache`。

## 9 综合与排错

### Q65 一个方法很慢，怎么判断是 JIT 的问题？

**标准答案**：先看它有没有被编译（`PrintCompilation`）；再看是否反复 trap；再看是否超大被跳过；再看内联是否被阻断（`PrintInlining` 的 `too big`）；最后看逃逸分析是否失效（分配量）。

**追问**：如果方法已经被 C2 编译但仍慢？——那就是算法或 I/O 的问题，不是 JIT；用 profiler 看时间花在哪。

### Q66 怎么用一个数字证明逃逸分析在工作？

**标准答案**：`ThreadMXBean.getThreadAllocatedBytes` 前后差值。本机 `noEscape` 预热后 500 万次循环分配 0 字节，`-XX:-DoEscapeAnalysis` 下 120000000 字节；`escapes` 存入数组后 140000016 字节。分配量是逃逸分析最直接的证据。

**追问**：为什么必须先预热？——C1 与解释器不做逃逸分析，预热让 C2 完成编译后再量。

### Q67 字节码层面的 `synchronized` 开销怎么观察？

**标准答案**：字节码里只有 `monitorenter` / `monitorexit`，看不到锁的状态；运行时开销取决于锁膨胀（无竞争的锁在 JIT 下常被消除或退化为 CAS）。用 `-Xlog:monitorinflation` 看锁膨胀，用 `PrintInlining` 看 `synchronized` 方法是否被内联。

**追问**：不逃逸对象上的锁在解释执行下会被消除吗？——不会，锁消除是 C2 优化；解释执行下每次都是真实的 `monitorenter`。

### Q68 怎么判断一个方法是不是太大？

**标准答案**：`javap -c` 看最后一条指令的偏移（近似方法字节码大小），`PrintCompilation` 的括号里也印着字节码大小（如 `JitLab::isPrime (67 bytes)`）。超过 35 字节冷态不内联，超过 325 字节热态也不内联，超过 8000 字节不编译。

**追问**：一个方法 100 字节，调用很频繁，会被内联吗？——冷态不内联，热起来后 `FreqInlineSize` 325 放行，本机 114 字节的 `big` 在热点后 `inline (hot)`。

### Q69 解释器、C1、C2 各适合什么场景？

**标准答案**：解释器适合启动与极少执行的代码（编译不划算）；C1 适合快速编译、收集 profile、启动敏感的短命进程；C2 适合长时间运行的热点代码。分层编译让三者按计数器自动接力。

**追问**：`-Xcomp` 为什么不该在生产用？——首次调用就编译，没有 profile，C2 优化质量差且编译开销集中在启动期；手册页明确说它是测试模式。

### Q70 内联缓存（inline cache）是什么？

**标准答案**：JIT 在调用点上记录上次见过的接收者类型，下次调用先比较类型，相同就直接调用已内联的目标，不同就走 trap 或慢路径。单态（一种类型）最快，多态（两种）次之，超多态退回虚分派。它和 `TypeProfileWidth` 2 的 profile 机制配合。

**追问**：为什么双态比三态快？——双态可以有专门的两路比较代码，超过 `TypeProfileWidth` 记录的类型数就不再按类型特化。

### Q71 `final` 类或方法对 JIT 有什么帮助？

**标准答案**：`final` 方法不会被覆写，调用它不需要 profile 就能确定目标，可以稳定内联；`final` 类让去虚化更可靠。但即使不写 `final`，JIT 也会按 profile 做投机去虚化，只是在类加载新实现时要 trap。

**追问**：所以到处加 `final` 能提升性能吗？——对多数代码没有可测差异；只在类层次会动态变化的热点调用点上有意义，更重要的是避免在运行时加载新实现类。

### Q72 用三句话总结这篇专题，并各说一个常见坑。

**标准答案**：字节码是 JVM 的中间表示，调用分五条指令、同步靠监视器指令加异常表、`invokedynamic` 把 lambda 与拼接的决定权交给运行时，坑是读 `javap` 时把语法糖当成真实执行路径；分层编译让解释器、C1、C2 按计数器接力，OSR 处理长循环、去优化收回猜错的代码，坑是反复 trap 与超大方法不编译；逃逸分析把不逃逸的对象拆成标量、把锁删掉，坑是对象进集合或传给未内联的调用就逃逸。

**追问**：怎么验证这些结论？——`javap -c -v` 读字节码，`PrintCompilation` 看层级与作废，`PrintInlining` 看内联，`PrintIntrinsics` 看内建函数，`getThreadAllocatedBytes` 量分配，本机数据见配套学习笔记第 7 至 13 节。

### Q73 为什么 `javap` 看到的 `StringBuilder` 不代表运行时真的用了它？

**标准答案**：`javap` 只反映编译输出；JIT 可能把它内联、消除分配或做其他优化。本机 `--release 8` 的拼接字节码里确实有 `StringBuilder`，但 JDK 9 起同样的源码编译成 `invokedynamic makeConcatWithConstants`，运行时的拼接策略由 `StringConcatFactory` 决定。

**追问**：那读字节码还有什么用？——它是理解语义最可靠的入口（语法糖、异常表、分派方式），只是不能直接推出运行时性能。

### Q74 一个热点方法从不被编译，可能的原因有哪些？

**标准答案**：超过 8000 字节（本机 17879 字节的方法 143 秒）；被 `CompileCommand=exclude` 排除；编译队列被更热的任务占满；代码缓存满；方法含 JIT 不支持的结构导致 bailout（如异常处理过于复杂）。

**追问**：怎么排除代码缓存满？——`PrintCodeCache` 看 used 接近 size 就是满了。

### Q75 `-XX:+PrintCompilation` 与 `-XX:+LogCompilation` 的区别？

**标准答案**：`PrintCompilation` 把每次编译打印到控制台，适合快速观察；`LogCompilation` 把详细信息（内联树、trap 原因、编译耗时）写入 `hotspot.log`（可用 `-XX:LogFile` 改路径），适合深入分析，需要 `UnlockDiagnosticVMOptions`。

**追问**：`hotspot.log` 怎么读？——XML 格式，可用 JITWatch 可视化，看每个方法的编译任务、内联决策与去优化原因。

### Q76 逃逸分析与对象年龄、GC 调优有什么关系？

**标准答案**：被消除的对象不分配，不进入 Eden，不参与 GC，也就不产生「短命对象污染新生代」的问题；逃逸分析失效时大量短命对象会抬高分配速率与 minor GC 频率。调优时要分清「必要分配」与「可被 JIT 消除的分配」。

**追问**：怎么降低短命对象的 GC 压力？——让它们不逃逸（不要塞进集合或数组）、缩小对象、复用缓冲区（对大对象），而不是盲目扩大新生代。

### Q77 C2 的向量化（`UseSuperWord`）是什么？

**标准答案**：「把标量运算转换成超字（向量）运算」，C2 把连续的标量加法、乘法合并成 SIMD 指令处理多个数据。本机 `sqrtSum` 在 C2 下比 C1 快 3.3 倍，部分来自 `Math.sqrt` 内建函数与向量化；`isPrime` 因为循环依赖除法结果无法向量化，C1 与 C2 一样快。

**追问**：什么样的循环容易向量化？——无循环依赖、连续数组访问、简单的算术或位运算；有分支与方法调用的循环很难。

### Q78 解释器里的 profiling 会拖慢程序吗？

**标准答案**：会有一点，但很轻：计数器溢出与类型记录是几个额外操作，远小于编译带来的收益。分层编译的 Tier 0 解释器带 profiling，Tier 1 C1 不带 profiling，两者分工。

**追问**：能关掉 profiling 吗？——`-XX:-UseTypeProfile` 关掉类型 profile，但 C2 的去虚化就失去依据，通常不划算。

### Q79 预热时间怎么估算？

**标准答案**：看 `PrintCompilation` 里热点方法升到 Tier 4 的时间戳：本机 `isPrime` 在 24 毫秒升到 Tier 4，一个真实服务通常需要几秒到几分钟的负载。更可靠的方法是基准测试跑到耗时稳定为止。

**追问**：可以用 `CompileThresholdScaling` 缩短预热吗？——可以，小于 1 的值让计数器更早溢出，但 C2 拿到的 profile 更少、优化质量可能下降；0.0 等价于 `-Xint`。

### Q80 从字节码到 C2，哪一层的开销最容易被忽视？

**标准答案**：内联。字节码里的调用是否真的发生、逃逸分析能否进行、去虚化是否可靠，都取决于内联；方法超过 325 字节就内联不了，连带阻断调用者的一切跨方法优化。本机 114 字节的方法在默认阈值下热点后能内联，压低阈值后立刻变成 `too big`，一个参数就能改变整条优化链。

**追问**：工程上怎么控制？——热点路径上的小方法保持简短、拆分大方法、避免在循环体里调用超长方法，用 `PrintInlining` 验证关键调用点的决策。

## 实战复盘

（由用户补充：每场面试后把答不上来的点、被追问到的细节、实际项目里踩过的坑写在这里。）
