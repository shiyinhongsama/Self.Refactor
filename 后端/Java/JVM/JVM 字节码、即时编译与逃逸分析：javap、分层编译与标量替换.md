---
uid: 2026-12-27-0003
title: JVM 字节码、即时编译与逃逸分析：javap、分层编译与标量替换
type: concept
domain: 后端
stack: java
topic: JVM/字节码与JIT
status: seed
created: 2026-12-27
updated: 2026-12-27
source:
  - 用户指派：自检清单阶段二 P1「字节码、JIT、逃逸分析」（2026-12-27 选定专题，复用 后端/Java/JVM/ 目录）；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
  - 本机实测环境：OpenJDK 25.0.4.1 LTS（Temurin，HotSpot），Linux 7.3.6-16-omarchy，22 核；实验程序为 ~/.local/share/kb-lab/jit/ 下的 BytecodeLab.java（分别用 javac 25 与 --release 8 编译后 javap 对照）、HugeLab.java（17879 字节的超大方法）与 JitLab.java（分层编译、OSR、去优化、内联、内建函数、逃逸分析）；参数默认值取自本机 java -XX:+PrintFlagsFinal -version
  - Java 虚拟机规范（Java SE 25）第 4 章（class 文件格式、方法访问标志、Code 与异常表、Signature、StackMapTable、BootstrapMethods 属性）https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-4.html
  - Java 虚拟机规范（Java SE 25）第 6 章（指令集：invokevirtual / invokeinterface / invokespecial / invokestatic / invokedynamic、new、checkcast、instanceof、athrow、monitorenter / monitorexit、tableswitch / lookupswitch、iinc、ldc）https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-6.html
  - JDK 25 java 命令手册（-XX:+PrintCompilation、-XX:+PrintInlining、-XX:+PrintAssembly、-XX:CompileCommand、-XX:-TieredCompilation、-XX:ReservedCodeCacheSize 默认 240 MB、-XX:MaxInlineSize 35、-XX:FreqInlineSize 325、-XX:InlineSmallCode、-XX:+DoEscapeAnalysis、-XX:+BackgroundCompilation、-XX:+SegmentedCodeCache、-Xint、-Xcomp、-Xbatch）https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html
  - JDK 8 java 命令手册（-XX:CompileThreshold 在分层编译启用时被忽略、-XX:+DoEscapeAnalysis、-XX:+Inline）https://docs.oracle.com/javase/8/docs/technotes/tools/unix/java.html
  - OpenJDK 源码 compiler_globals.hpp（CompLevel 枚举 0 到 4 的定义注释、Tier3 / Tier4 的调用与回边阈值、CompileThresholdScaling、DontCompileHugeMethods 与 HugeMethodLimit、OnStackReplacePercentage）https://github.com/openjdk/jdk/blob/master/src/hotspot/share/compiler/compiler_globals.hpp
  - OpenJDK 源码 compilerDefinitions.hpp（CompLevel 枚举：Interpreter、C1、C1 with counters、C1 with mdo、C2）https://github.com/openjdk/jdk/blob/master/src/hotspot/share/compiler/compilerDefinitions.hpp
  - OpenJDK 源码 c2_globals.hpp（DoEscapeAnalysis、EliminateAllocations、EliminateLocks「Coarsen locks when possible」、EliminateNestedLocks、EliminateAllocationArraySizeLimit 64、AutoBoxCacheMax 128、EscapeAnalysisTimeout 20、MaxInlineSize 35、FreqInlineSize、InlineSmallCode、MaxInlineLevel 15、PrintIntrinsics、UseSuperWord）https://github.com/openjdk/jdk/blob/master/src/hotspot/share/opto/c2_globals.hpp
  - OpenJDK 源码 globals.hpp（BackgroundCompilation、UseOnStackReplacement、InlineFrequencyRatio 0.25、UseTypeProfile、TypeProfileWidth 2、PrintCompilation、PrintInlining）https://github.com/openjdk/jdk/blob/master/src/hotspot/share/runtime/globals.hpp
  - OpenJDK 源码 c2_globals_x86.hpp（x86 平台 CompileThreshold 10000、OnStackReplacePercentage 140、FreqInlineSize 325、TieredCompilation 默认值）https://github.com/openjdk/jdk/blob/master/src/hotspot/cpu/x86/c2_globals_x86.hpp
  - OpenJDK 源码 escape.hpp（EscapeState：NoEscape 可被标量替换、ArgEscape、GlobalEscape）https://github.com/openjdk/jdk/blob/master/src/hotspot/share/opto/escape.hpp
related:
  - "[[JVM 字节码、即时编译与逃逸分析：javap、分层编译与标量替换（面试题）]]"
  - "[[Java 虚拟机工作原理：内存区域、对象生命周期与类加载]]"
  - "[[JVM 调优与故障定位：收集器选择、GC 日志与线上排查]]"
  - "[[Java 泛型、反射、注解与动态代理]]"
  - "[[Java 函数式编程与现代语言特性]]"
  - "[[Java 并发核心机制]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/java
  - type/concept
  - status/seed
---

# JVM 字节码、即时编译与逃逸分析：javap、分层编译与标量替换

> 这篇笔记沿着一段 Java 代码从源码到机器码的路径讲三件事：javac 把代码翻成什么样的字节码、HotSpot 怎样在运行时把热点代码从解释执行逐级编译成优化过的机器码、C2 又凭什么把一个 `new Point()` 从内存里彻底抹掉。所有带「本机实测」字样的结论都在 JDK 25 上用 `javap`、`-XX:+PrintCompilation`、`-XX:+PrintInlining`、`-XX:+PrintIntrinsics` 与 `ThreadMXBean.getThreadAllocatedBytes` 验证过，参数默认值直接读自本机 `-XX:+PrintFlagsFinal`，参数语义引自 JDK 手册页与 OpenJDK 源码里的定义注释。

## 1. 边界：从源码到机器码的一条路

### 1.1 这篇笔记解决什么问题

- 字节码：读懂 `javap -c -v` 的输出，知道一条指令长什么样、方法调用有哪几种、`synchronized` 与异常在字节码里怎么表达、`invokedynamic` 为什么能把 lambda 和字符串拼接从编译器里解放出来。
- 即时编译：解释器、C1、C2 各自做什么，分层编译怎样按计数器升级，OSR 怎样把一个正在跑的长循环换成编译代码，去优化怎样把「猜错了」的编译代码作废重来，内联与内建函数为什么是其他优化的前提。
- 逃逸分析：C2 怎样判断一个对象有没有「逃出」方法或线程，不逃逸的对象如何被标量替换与锁消除抹掉，哪些写法会让逃逸分析失效。

三者的连接点：字节码是编译器的输入，分层编译决定了哪些优化在哪个层级发生，而内联与逃逸分析只在 C2 里才有，它们的效果又会被去优化收回。

### 1.2 一张图看执行路径

```mermaid
flowchart LR
    src["Java 源码"]
    bc["class 文件<br/>字节码 + 常量池 + 异常表"]
    interp["解释器<br/>Tier 0<br/>带 profiling 计数器"]
    c1s["C1 Tier 1<br/>无 profiling，快速生成"]
    c1p["C1 Tier 3<br/>带完整 profiling"]
    c2["C2 Tier 4<br/>内联、逃逸分析、向量化"]
    osr["OSR 编译<br/>替换正在运行的循环"]
    trap["去优化 uncommon trap<br/>回到解释器"]
    src -->|javac| bc --> interp
    interp -- "调用计数 / 回边计数超过阈值" --> c1p
    interp -. "Tier 2 带基本计数" .-> c1p
    c1p -- "热点计数再超阈值" --> c2
    interp -. "无需 profiling 时" .-> c1s
    interp -. "单次调用里的长循环" .-> osr
    c1p -. "循环回边溢出" .-> osr
    c2 -- "类型 profile 被打破" --> trap --> interp
    c2 -- "重编译" --> c2
    classDef stage fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef fast fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef opt fill:#f3e8ff,stroke:#9333ea,color:#581c87
    classDef bad fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class src,interp stage
    class c1s,c1p,osr fast
    class c2,bc opt
    class trap bad
```

文字结论：代码几乎总是从解释器开始，热点方法先由 C1 快速编译，真正热的方法再交给 C2 做重优化；循环里的回边计数能把一个还没返回的方法就地换成编译代码（OSR）；C2 的优化建立在「对类型行为的猜测」上，猜错就整段作废回到解释器。

### 1.3 实测环境与版本坐标

- 本机：OpenJDK 25.0.4.1（HotSpot），Linux 7.3.6，22 核；`javac 25` 与 `javac --release 8` 两套输出做版本对照。
- 验证手段：`javap -c -p -v` 读字节码与属性；`-XX:+PrintCompilation` 看编译层级与作废；`-XX:+UnlockDiagnosticVMOptions -XX:+PrintInlining` 看内联决策；`-XX:+PrintIntrinsics` 看内建函数；`com.sun.management.ThreadMXBean.getThreadAllocatedBytes` 量分配字节数；`-XX:+PrintCodeCache` 看代码缓存分段。
- 版本坐标：分层编译自 JDK 8 起默认开启；`invokedynamic` 字符串拼接自 JDK 9 起（本机用 `--release 8` 对照验证）；`CompLevel` 枚举与阈值引自 OpenJDK master 分支源码，与本机 JDK 25 的实际输出一致。

## 2. class 文件里有什么

### 2.1 结构概览

JVMS 第 4 章定义的 `ClassFile` 结构：魔数与版本、常量池、访问标志、类索引与父类索引、接口表、字段表、方法表、属性表。每个方法的方法表里有 `Code` 属性，`Code` 属性包含操作数栈最大深度、局部变量表最大长度、字节码数组与异常表；类级别的 `BootstrapMethods` 属性为 `invokedynamic` 指令提供引导方法。泛型签名、桥接方法、`Signature` 属性等已在 [[Java 泛型、反射、注解与动态代理]] 展开，这里只关注与执行直接相关的部分。

### 2.2 指令的形状

JVMS 6.4：一条指令由「指定操作的操作码」与「零个或多个操作数」组成，操作数在编译期嵌进指令，运行期则通过操作数栈提供。`javap -c` 每行输出「偏移: 助记符 操作数 // 常量池注释」，本机一个最简单的循环：

```text
1: istore_1          // 局部变量 1 = 0（s）
3: istore_2          // 局部变量 2 = 0（i）
4: iload_2           // 读 i
5: iload_0           // 读 n
6: if_icmpge     19  // i >= n 就跳到 19
9: iload_1          // 读 s
10: iload_2         // 读 i
12: istore_1         // s = s + i
13: iinc          2, 1   // i++：iinc 直接把局部变量加常量，不用经过操作数栈
16: goto          4
```

三种常量入栈指令按取值范围分工：`iconst_<n>` 覆盖 -1 到 5，`bipush` 带一个字节（-128 到 127），`sipush` 带两个字节；更宽的整数走 `ldc` 从常量池取。局部变量按槽访问，`aload_0` / `iload_1` / `istore_2` 这类带数字的是常用槽位的短格式。

## 3. 方法调用的五条指令

JVMS 6.5 的「Operation」一行给出了五条调用指令的本质区别：

| 指令 | 规范里的操作 | 分派方式 | 本机 javap 里的例子 |
|---|---|---|---|
| `invokevirtual` | Invoke instance method; dispatch based on class | 按接收者的运行时类型查虚方法表 | `Integer.intValue`、`String.equals` |
| `invokeinterface` | Invoke interface method | 按接口方法表分派，多一计数操作数 | `List.iterator`、`Iterator.hasNext` |
| `invokespecial` | Invoke instance method; direct invocation of instance initialization methods and methods of the current class and its supertypes | 不做虚分派：构造器、`private`、`super.method()` | `Object."<init>"`、`StringBuilder."<init>"` |
| `invokestatic` | Invoke a class (static) method | 解析到具体类的静态方法 | `Integer.valueOf` |
| `invokedynamic` | Invoke a dynamically-computed call site | 由引导方法在首次执行时决定目标 | lambda、字符串拼接 |

用本机代码逐一验证：`for (int x : xs)` 编译成 `invokeinterface List.iterator` → `Iterator.hasNext` → `Iterator.next` → `checkcast Integer` → `invokevirtual Integer.intValue`；`return x;`（返回类型 `Integer`）编译成 `invokestatic Integer.valueOf`，这就是自动装箱与上一章缓存分析的交汇点；`(String) o` 编译成一条 `checkcast`。

### 3.1 `new` 的三步

创建对象在字节码里是三条指令：`new` 分配并压入未初始化的引用，`dup` 复制栈顶，`invokespecial <init>` 调用构造器（`invokespecial` 保证走的是构造器本身而不是虚分派）。`checkcast` 与 `instanceof` 的区别在规范「Notes」里：`checkcast` 失败抛 `ClassCastException`，`instanceof` 压入一个结果码，两者对 `null` 的处理也不同（`checkcast` 对 `null` 不做任何事）。

## 4. `invokedynamic`：把「调用什么」推迟到运行时

### 4.1 规范语义

JVMS 6.5 `invokedynamic`：操作数是指向常量池里「动态计算调用点」符号引用的索引，第三、四字节必须为零。解析「针对这条具体的 `invokedynamic` 指令」进行，得到一个 `java.lang.invoke.CallSite` 实例，该实例被视为「绑定到这条具体的 `invokedynamic` 指令」；`CallSite` 指示一个目标 `MethodHandle`，参数从操作数栈弹出后调用它，调用效果等同于对 `MethodHandle.invokeExact` 的 `invokevirtual`。简单说：第一次执行时跑引导方法决定目标，之后的执行都走同一个已链接的调用点。

```mermaid
flowchart LR
    ins["invokedynamic 指令<br/>常量池里是 CallSite 符号引用"]
    first["首次执行<br/>解析符号引用"]
    bs["BootstrapMethods 表里的引导方法<br/>StringConcatFactory.makeConcatWithConstants<br/>或 LambdaMetafactory.metafactory"]
    cs["返回 CallSite<br/>绑定目标 MethodHandle"]
    next["后续执行<br/>直接调用目标 MethodHandle<br/>不再经过引导方法"]
    ins -- "第 1 次" --> first --> bs --> cs --> next
    ins -- "第 2 次起" --> next
    classDef ins fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef boot fill:#fef3c7,stroke:#d97706,color:#78350b
    classDef run fill:#dcfce7,stroke:#16a34a,color:#14532d
    class ins,first ins
    class bs,cs boot
    class next run
```

### 4.2 两个本机实例

lambda：

```text
static java.lang.Runnable lambda(int);
   1: invokedynamic #11,  0   // InvokeDynamic #1:run:(I)Ljava/lang/Runnable;
   6: areturn
private static void lambda$lambda$0(int);     // 方法体被 javac 挪进一个合成方法
BootstrapMethods:
  1: REF_invokeStatic java/lang/invoke/LambdaMetafactory.metafactory(...)
```

lambda 表达式本身没有生成匿名内部类，而是变成「一个合成方法 + 一条 `invokedynamic`」，由 `LambdaMetafactory` 在运行时返回一个调用点，这就是 JVM 上 lambda 不需要为每个 lambda 生成 class 文件的原因。

字符串拼接的版本对照更能说明「推迟到运行时」的价值：

```text
javac 25：  2: invokedynamic #7,  0  // InvokeDynamic #0:makeConcatWithConstants:(Ljava/lang/String;I)Ljava/lang/String;
javac --release 8：
   0: new           #7            // class java/lang/StringBuilder
   4: invokespecial #9            // Method java/lang/StringBuilder."<init>":()V
   9: invokevirtual #12           // Method java/lang/StringBuilder.append:(Ljava/lang/String;)Ljava/lang/StringBuilder;
  ...（两次 append 后）
  22: invokevirtual #18           // Method java/lang/StringBuilder.append:(I)Ljava/lang/StringBuilder;
  25: invokevirtual #21           // Method java/lang/StringBuilder.toString:()Ljava/lang/String;
```

`--release 8` 把拼接翻成硬编码的 `StringBuilder` 链，配方（开多大的 StringBuilder、按什么顺序 append）在编译期写死；JDK 9 起改为 `makeConcatWithConstants` 的 `invokedynamic`，配方作为参数交给运行时，JDK 可以不断改进拼接策略而不必改编译器。本机同一个类里 `invokedynamic` 的条数是 4 对 1，差的就是三处拼接。

### 4.3 常量动态

`ldc` 一族从常量池取常量；JVMS 还定义了「动态计算的常量」（constant dynamic），让常量的首次解析也经过引导方法。它是 record、嵌套枚举等语言特性背后的机制，这里只记结论。

## 5. 同步与异常的字节码

### 5.1 `synchronized` 块

本机 `synchronized (lock) { return x * 2; }` 的输出：

```text
 0: aload_0          // lock
 2: astore_2         // 存到局部变量 2，保证 finally 里还能拿到同一把锁
 3: monitorenter
 4: iload_1
 6: imul
 7: aload_2
 8: monitorexit
 9: ireturn
10: astore_3         // 异常处理器：保存异常
11: aload_2
12: monitorexit      // 释放锁
13: aload_3
14: athrow           // 重新抛出
Exception table:
   from    to  target type
      4     9    10   any
     10    13    10   any
```

JVMS 6.5：`monitorenter` 要求操作数栈顶的对象引用非 null，进入失败抛 `NullPointerException`，线程必须持有该对象的监视器才能执行 `monitorexit`。javac 把块体复制一份放进「any」类型的异常处理器，保证异常路径也会释放锁；`synchronized` 方法不加这两条指令，而是靠方法访问标志与 `areturn` 等返回指令隐式释放（规范 `areturn` 描述：「如果当前方法是 synchronized 方法，调用时进入或重入的监视器会被更新并可能退出，效果如同执行了一条 `monitorexit`」）。

### 5.2 异常表与 `athrow`

异常表每行是「from、to、target、type」，抛异常时 JVM 从当前方法里找第一条覆盖当前偏移且类型匹配的记录；JVMS `athrow` 的描述：找到处理器就把 `pc` 重置到处理器位置、清空操作数栈、把异常对象压回栈继续执行；找不到就弹出当前帧，若当前帧是 `synchronized` 方法则如同执行 `monitorexit` 一样退出监视器，然后恢复调用者的帧并重新抛出。

try-with-resources 是编译器语法糖的两个证据：本机输出里有两处 `invokevirtual ByteArrayInputStream.close`，一处 `invokevirtual Throwable.addSuppressed`，异常表里两段 `Class java/lang/Throwable` 记录，分别处理块体抛异常时的 `close()` 与 `close()` 自己抛异常时的抑制。

## 6. 控制流：switch、循环与回边

### 6.1 两种 switch

```text
int switch：  1: tableswitch   { // 0 to 2
                     default: 37
String switch： 5: invokevirtual String.hashCode:()I
                8: lookupswitch  { // 3
                     default: 83
               45: ldc  // String a
               47: invokevirtual String.equals
```

`tableswitch` 按下标直接跳转，适合稠密的连续整数；`lookupswitch` 逐个比较键值，适合稀疏值。`String` 的 switch 先调 `hashCode` 做 `lookupswitch`，命中后再用 `equals` 确认（处理哈希碰撞）。

### 6.2 循环与回边

`for` 循环的 `iinc` 与 `goto` 已在第 2 节看过。JVM 在循环的回边（`goto` 跳回循环头）上计数：OpenJDK `globals.hpp` 对 `UseOnStackReplacement` 的说明是「Use on stack replacement, calls runtime if invoc. counter overflows in loop」，`OnStackReplacePercentage` 是「NON_TIERED 模式下以 `CompileThreshold` 的百分比表示的方法调用 / 分支次数，超过后重新编译 OSR 代码」（本机 140）。分层模式下由 `Tier3BackEdgeThreshold` 60000 与 `Tier4BackEdgeThreshold` 40000 决定。回边计数溢出的意义是：一个还没返回的方法也能被换成编译代码继续跑，这就是 OSR。

## 7. 分层编译：CompLevel 0 到 4

OpenJDK `compilerDefinitions.hpp` 的 `CompLevel` 枚举给出了五个层级的权威定义：

| 层级 | 枚举名 | 源码注释 | 做什么 |
|---|---|---|---|
| 0 | `CompLevel_none` | Interpreter | 解释执行，带 profiling 计数器（`TypeProfileWidth` 记录 2 种接收者类型） |
| 1 | `CompLevel_simple` | C1 | C1 快速编译，不做 profiling，生成代码快但优化少 |
| 2 | `CompLevel_limited_profile` | C1, invocation & backedge counters | C1 带调用与回边计数，不带 profile 数据 |
| 3 | `CompLevel_full_profile` | C1, invocation & backedge counters + mdo | C1 带完整 profile（方法数据对象），为 C2 收集类型信息 |
| 4 | `CompLevel_full_optimization` | C2 | C2 全量优化：内联、逃逸分析、向量化 |

升级阈值（`compiler_globals.hpp`，本机默认）：Tier 3 在调用次数超过 `Tier3InvocationThreshold` 200 或 `Tier3CompileThreshold` 2000 时触发；Tier 4 在 `Tier4InvocationThreshold` 5000 或 `Tier4CompileThreshold` 15000 时触发；`CompileThresholdScaling` 是缩放因子，源码注释写明「0.0 等价于 `-Xint`」。`-XX:CompileThreshold`（x86 C2 默认 10000）只在非分层模式下起作用，JDK 8 手册页明确说明「分层编译启用时该选项被忽略」。`TieredStopAtLevel` 的范围是 0 到 4，用来在某一层停下；`-XX:-TieredCompilation` 则完全关掉 C1 直接用 C2。

### 7.1 读 `PrintCompilation`

`-XX:+PrintCompilation` 每编译一个方法打印一行：时间戳（ms）、编译 id、标志位、层级、方法名与字节码大小；带 `%` 的是 OSR 编译（`@ 偏移` 标出回边位置）。本机一个 200 万次质数计数加 5000 万次开方求和，一共产生 190 行编译记录，其中 JitLab 自己的方法 13 行：

```text
24   79       3       JitLab::isPrime (67 bytes)                 ← 先由 C1（Tier 3）编译
24   80       4       JitLab::isPrime (67 bytes)                 ← 紧接着 C2（Tier 4）编译
25   79       3       JitLab::isPrime (67 bytes)   made not entrant: not used   ← Tier 3 版本作废
27   81 %     3       JitLab::primes @ 7 (37 bytes)             ← OSR：替换正在运行的循环
28   82       3       JitLab::primes (37 bytes)
29   83 %     4       JitLab::primes @ 7 (37 bytes)
30   81 %     3       JitLab::primes @ 7 (37 bytes)   made not entrant: OSR invalidation of lower level
233   83 %     4       JitLab::primes @ 7 (37 bytes)   made not entrant: uncommon trap
```

三种「made not entrant」的原因都在这段输出里：`not used` 是高层版本替换了低层版本；`OSR invalidation of lower level` 是高层 OSR 代码接管了循环、低层 OSR 版本作废；`uncommon trap` 是编译时的某个假设被打破（这里是循环结束，OSR 代码只在特定循环阶段有效），JVM 回到解释器或用新编译的版本继续。

### 7.2 OSR 实测

单独跑一个 20 亿次迭代的单次调用，日志里出现了四条带 `%` 的记录：

```text
25   78 %     3       JitLab::osr @ 5 (33 bytes)
25   79       3       JitLab::osr (33 bytes)
25   80 %     4       JitLab::osr @ 5 (33 bytes)
25   78 %     3       JitLab::osr @ 5 (33 bytes)   made not entrant: OSR invalidation of lower level
3277   80 %     4       JitLab::osr @ 5 (33 bytes)   made not entrant: uncommon trap
```

方法只被调用了一次，`osr (33 bytes)` 的常规编译在当前这次调用里根本用不上（要等下次调用才生效），真正起作用的是两条 OSR 版本：先 C1 后 C2，25 毫秒内完成两次升级，这个循环剩下的 20 多亿次迭代都在 C2 代码里跑。

## 8. 本机实测：解释器、C1、C2 的差距

同一个负载（200 万以内质数计数，5000 万次 `Math.sqrt` 累加）：

| 模式 | primes | sqrtSum |
|---|---|---|
| 默认分层（0 到 4） | 222 ms | 85 ms |
| `-Xint`（只解释） | 1337 ms | 621 ms |
| `-XX:TieredStopAtLevel=1`（只到 C1） | 218 ms | 280 ms |
| `-XX:TieredStopAtLevel=3`（到带 profile 的 C1） | 232 ms | 284 ms |
| `-XX:-TieredCompilation`（只有 C2） | 209 ms | 82 ms |

三条结论：

1. 解释器比 C2 慢 6 到 7 倍，不是传说中的一百倍。这个负载里有大量 `long` 除法与开方，解释执行的开销主要在取指与分派，占比如今的硬件上远小于算术本身。
2. `primes` 在 C1 与 C2 下几乎一样快，`sqrtSum` 却差 3.3 倍。C2 多出来的东西在这个负载里体现为对 `Math.sqrt` 的内建函数处理与向量化（`UseSuperWord`「把标量运算转换成超字（向量）运算」），而 `isPrime` 里的循环依赖除法结果，没有向量化空间。
3. 只有 C2 的模式与分层模式打平，说明这个负载在 2 亿次迭代里早已升到 Tier 4；分层编译的价值在启动速度与短命进程，不在这种跑满的循环里。

## 9. 内联：其他优化的前提

### 9.1 阈值

C2 的内联决策由几个参数共同决定（源码注释）：

- `MaxInlineSize` 35：「高层编译器内联方法的最大字节码大小」，冷方法超过就不内联。
- `FreqInlineSize` 325（x86）：「高频方法内联的最大字节码大小」，热点方法放宽到 325。
- `InlineSmallCode` 2500（本机）：「只有已编译代码大小小于此值的已编译方法才被内联」，针对的是已经有 nmethod 的被调用方。
- `MaxInlineLevel` 15：「高层编译器内联的嵌套调用最大层数」；C1 对应的 `C1MaxInlineLevel` 是 9。
- `InlineFrequencyRatio` 0.25：「调用点执行次数与调用者方法调用次数之比」，决定一个调用点是否算「高频」。
- `InlineSynchronizedMethods` 默认 true：带 `synchronized` 的方法也可以被内联。

### 9.2 `PrintInlining` 实测

一个调用点同时调用 4 字节的 `small` 与 114 字节的 `big`：

```text
默认阈值（MaxInlineSize=35, FreqInlineSize=325）
 @ 11   JitLab::small (4 bytes)   inline (hot)
 @ 19   JitLab::big (114 bytes)   inline (hot)                  ← 超过 35 字节，但热点方法放宽到 325
 @ 19   JitLab::big (114 bytes)   failed to inline: callee is too large   ← 冷启动阶段的决策
压低阈值（MaxInlineSize=20, FreqInlineSize=20）
 @ 19   JitLab::big (114 bytes)   failed to inline: too big     ← 热点也不再内联
```

同一个调用点在不同阶段给出不同决策：冷阶段「callee is too large」，热起来之后 `inline (hot)`；把 `FreqInlineSize` 压到 20 之后热点也内联不了。内联的意义不只是省掉一次调用，更在于内联之后方法体进入调用者的编译单元，逃逸分析、常量传播、去虚化才有机会跨方法进行。

## 10. 去优化：猜错了就重来

C2 的很多优化建立在 profile 给出的「猜测」上：这个调用点只见过 `Circle`，就把 `Circle.area` 内联进来并省掉类型检查。本机让 `total(Shape s, int n)` 先用 `Circle` 预热 20 轮，再传入 `Square`：

```text
33   85       4       JitLab::total (28 bytes)            ← 用 Circle 预热后编译的 Tier 4 版本
>>> 现在传入 Square，调用点从单态变为多态
48   85       4       JitLab::total (28 bytes)   made not entrant: uncommon trap   ← 单态假设被打破
49  103       3       JitLab$Square::area (10 bytes)
49  104       4       JitLab::total (28 bytes)                                     ← 立即重编译成多态版本
49   84 %     4       JitLab::total @ 5 (28 bytes)   made not entrant: uncommon trap
```

```mermaid
flowchart TD
    prof["解释器 / C1 Tier 3 收集 profile<br/>调用点只见 Circle"]
    compile["C2 Tier 4 编译<br/>按单态处理：内联 Circle.area、去掉类型检查"]
    run["执行编译代码"]
    check["调用点来了 Square<br/>类型检查失败"]
    trap["uncommon trap<br/>保存状态、作废 nmethod<br/>回到解释器"]
    recompile["重新编译为多态版本<br/>或退回虚分派"]
    prof --> compile --> run --> check -- "假设成立" --> run
    check -- "假设被打破" --> trap --> recompile --> run
    classDef guess fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef ok fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef bad fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef again fill:#f3e8ff,stroke:#9333ea,color:#581c87
    class prof,compile guess
    class run,check ok
    class trap bad
    class recompile again
```

这就是「投机优化」：编译器赌一把，赌赢了全速跑，赌输了付出一次 trap 与重编译的代价。性能调优时要警惕的不是 trap 本身，而是反复 trap（例如调用点在两个类型之间来回切换），`PrintCompilation` 里大量 `made not entrant` 就是信号。相关排查工具见 [[JVM 调优与故障定位：收集器选择、GC 日志与线上排查]]。

## 11. 内建函数：JVM 直接生成机器指令

有些方法 JIT 不会真的编译方法体，而是直接生成对应的机器指令，`-XX:+UnlockDiagnosticVMOptions -XX:+PrintIntrinsics` 的输出：

```text
 @ 26   java.lang.Math::sqrt (5 bytes)                    (intrinsic)
 @ 34   java.lang.Integer::bitCount (53 bytes)            (intrinsic)
 @ 45   java.lang.Integer::numberOfLeadingZeros (79 bytes) (intrinsic)
 @ 58   java.lang.System::arraycopy (0 bytes)             (intrinsic)
```

`Math.sqrt` 变成一条开方指令，`bitCount` 与 `numberOfLeadingZeros` 用上 CPU 的位计数指令，`System.arraycopy` 进入 JVM 的数组拷贝桩。`UseAES`、`UseFMA` 这些参数也是同一机制（手册页：「为支持该指令集的硬件启用硬件内建函数」）。`bitCount` 源码里那一长串位运算在 C2 下根本不会执行，读源码推性能时要把这一点算进去。

## 12. 逃逸分析：对象的生死判定

### 12.1 三种状态

`escape.hpp` 定义的 `EscapeState`：

- `NoEscape`：「对象不逃出方法或线程，也没有被传给调用，可以被替换为标量。」
- `ArgEscape`：「对象不逃出方法或线程，但作为参数传给调用或被参数引用，且在调用期间不逃逸。」
- `GlobalEscape`：「对象逃出了方法或线程。」

只有 `NoEscape` 的对象才可能被标量替换：对象被拆成若干个局部标量（在这里是寄存器），分配彻底消失。相关的 C2 参数：`DoEscapeAnalysis`「Perform escape analysis」，`EliminateAllocations`「Use escape analysis to eliminate allocations」，`EliminateLocks`「Coarsen locks when possible」，`EliminateNestedLocks`「Eliminate nested locks of the same object when possible」，`EliminateAllocationArraySizeLimit` 64「标量替换的数组大小上限」，`EscapeAnalysisTimeout` 20 秒（超时就放弃分析）。

```mermaid
flowchart TD
    alloc["C2 看到一处 new Point()"]
    q1{"引用是否存入字段、数组、<br/>静态变量或传给其他线程？"}
    q2{"引用是否作为参数传给<br/>不可内联的调用？"}
    no["NoEscape<br/>可标量替换：拆成标量放进寄存器<br/>分配消失，锁也可消除"]
    arg["ArgEscape<br/>在当前编译单元内可拆<br/>调用边界上仍需保留"]
    glob["GlobalEscape<br/>保留分配，保留锁"]
    alloc --> q1
    q1 -- 是 --> glob
    q1 -- 否 --> q2
    q2 -- 是 --> arg
    q2 -- 否 --> no
    classDef q fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef good fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef mid fill:#fef3c7,stroke:#d97706,color:#78350b
    classDef bad fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class q1,q2 q
    class no good
    class arg mid
    class glob,alloc bad
```

### 12.2 标量替换实测

用 `ThreadMXBean.getThreadAllocatedBytes` 量 500 万次循环的分配量，三个方法都先预热 30 轮让 C2 编译完成：

```text
默认（DoEscapeAnalysis=true, EliminateAllocations=true, EliminateLocks=true）
noEscape(5000000)         分配 0 字节           ← Point 在循环内创建并读取，不逃逸
escapes(5000000)          分配 140000016 字节   ← Point 存入数组，逃逸，每次迭代 28 字节（24 字节对象 + 4 字节引用）
lockedNoEscape(5000000)  分配 0 字节，耗时 1.3 ms   ← synchronized (p) 的锁也被消除
-XX:-DoEscapeAnalysis
noEscape                  分配 120000000 字节   ← 每个 Point 24 字节
lockedNoEscape            分配 120000000 字节，耗时 90.9 ms   ← 分配回来了，锁也是真的
-XX:-EliminateLocks -XX:-EliminateNestedLocks
lockedNoEscape            分配 120000000 字节，耗时 95.1 ms   ← 锁消除关掉后，分配也无法消除
-XX:TieredStopAtLevel=1（只有 C1）
noEscape                  分配 120000000 字节
lockedNoEscape            分配 120000000 字节，耗时 86.7 ms   ← C1 不做逃逸分析
```

四条结论：

1. 逃逸分析生效时，500 万次 `new Point` 的分配是 0 字节：对象被拆成两个 `int` 标量，在寄存器里完成加法后直接消失，既没有堆分配，也没有 GC 压力。
2. 对象一旦存入数组就逃逸，分配回到每个 24 字节（对象头 12 字节加两个 int 8 字节，对齐到 24）。
3. 锁消除依赖逃逸分析：锁住的 `p` 不逃逸，`synchronized (p)` 整段被删掉，500 万次加锁解锁的 90 毫秒变成 1.3 毫秒；`-XX:-EliminateLocks` 关掉后不只是锁回来了，分配也一起回来，因为保留锁的对象不能再被拆成标量。
4. 本机 JDK 25 上 `-XX:-EliminateAllocations` 单独关闭时分配仍为 0，说明这个负载的消除由逃逸分析本身完成；真正决定生死的是 `DoEscapeAnalysis`。
5. 逃逸分析只在 C2 里发生：停在 Tier 1 的 C1 代码下同样的循环分配 120000000 字节、带锁版本 86.7 ms，与关掉逃逸分析的结果相同。

### 12.3 逃逸分析失效的常见写法

- 对象被存进集合、数组或对象的字段（`escapes` 的写法）。
- 对象作为参数传给没有被内联的方法，而且在被调用方里逃逸（`ArgEscape` 以上）。
- 对象被另一个线程看到（`GlobalEscape`）。
- 方法太大或内联层次太深，分析超时（`EscapeAnalysisTimeout` 20 秒）。
- 数组元素超过 `EliminateAllocationArraySizeLimit` 64 的数组分配不会被替换。

工程含义：局部的小对象在 C2 下几乎免费，这也是 Java 核心库大量使用小不可变对象（`Map.Entry`、`Optional`、迭代器）而性能尚可的原因；真正该避免的是把短命对象塞进长寿结构，让它们从 `NoEscape` 变成 `GlobalEscape`。

## 13. 超大方法与代码缓存

### 13.1 超大方法不编译

`DontCompileHugeMethods` 默认 true，「不编译大于 `HugeMethodLimit` 的方法」，`HugeMethodLimit` 是 8000 字节（develop 参数）。本机生成一个 17879 字节的方法（3000 条 `s += 常量;`），默认模式下 `PrintCompilation` 里没有它的任何记录，2000 万次调用耗时 142978 ms；`-Xint` 下 137563 ms，两者一样慢，证明它确实一直在解释执行。加上 `-XX:-DontCompileHugeMethods` 之后，它被 C1 再 C2 编译，同样 2000 万次调用只要 47 ms，差 3000 倍。

这类方法在业务代码里通常来自代码生成器、超长的 `switch` 或自动展开的校验逻辑，症状是「方法明明在热点里却从不被编译」。`PrintCompilation` 里找不到它，就是证据。

### 13.2 代码缓存

JIT 代码放在堆外的代码缓存里，`ReservedCodeCacheSize` 默认 240 MB（本机 251662336 字节），关闭分层编译时默认 48 MB；分层编译开启且缓存至少 240 MB 时默认分段（`SegmentedCodeCache`）：非方法代码、带 profile 的方法、不带 profile 的方法各占一段，好处是更好的内存占用控制、更少的碎片与更好的 iTLB 局部性。本机 `-XX:+PrintCodeCache`：

```text
CodeHeap 'non-profiled nmethods': size=119168Kb used=43Kb
CodeHeap 'profiled nmethods':     size=119168Kb used=57Kb
CodeHeap 'non-nmethods':          size=7428Kb   used=1266Kb
CodeCache: size=245764Kb, used=1366Kb, total_blobs=463, nmethods=105, adapters=263
```

两个 nmethods 段各 116 MB，`non-nmethods` 段放适配器与桩；一个只跑了十几秒的进程只用了 1.3 MB，缓存满是非常长寿的进程才会遇到的问题，满了之后 JIT 会停止编译、`UseCodeCacheFlushing` 会让未使用的代码被清走。容器里把缓存调小要谨慎，调到放不下所有热点代码时性能会断崖式下降。

## 14. 常见误解

1. **「字节码是机器码」**。字节码是 JVM 的中间表示，由解释器执行或被 JIT 翻成机器码；机器码在代码缓存里，不在 class 文件里。
2. **「`javap -c` 看到的方法调用就是真实的调用开销」**。内联之后调用根本不发生，字节码只能说明「源码层发生了调用」。
3. **「lambda 会生成匿名内部类」**。本机 javap 显示 lambda 是一个合成方法加一条 `invokedynamic`，没有新的 class 文件。
4. **「字符串拼接是 `StringBuilder`」**。JDK 9 起是 `invokedynamic makeConcatWithConstants`，本机 `--release 8` 与 25 的对照证明了这一点；拼接策略由运行时决定。
5. **「`synchronized` 方法也有 `monitorenter`」**。只有同步块用这两条指令，同步方法靠访问标志与返回指令隐式释放。
6. **「解释执行比编译执行慢一百倍」**。本机只慢 6 到 7 倍；差距取决于指令分派占整体耗时的比例。
7. **「JVM 一启动就是 C2」**。代码从 Tier 0 开始，热点才升级；本机 `isPrime` 在第 24 毫秒才先由 C1 再由 C2 编译。
8. **`-XX:CompileThreshold` 能调热身速度」**。分层编译下它被忽略（JDK 8 手册页原话），要调分层阈值用 `CompileThresholdScaling` 或 Tier 3 / 4 的阈值参数。
9. **「OSR 是个冷门特性」**。本机 20 亿次迭代的单次调用里，起作用的正是 OSR 版本；所有「一次调用里的长循环」都靠它。
10. **「`made not entrant` 是出错」**。它是正常的层级替换或假设失效；只有大量反复出现才值得查。
11. **「去优化很罕见」**。类型 profile 被打破就会发生，多态调用点在真实系统里很常见；代价是一次 trap 与重编译，不是灾难。
12. **「方法大小不影响内联，热点总会被内联」**。超过 `FreqInlineSize` 325 字节的热点方法也不会被内联，本机压低阈值后 114 字节的 `big` 立刻变成 `too big`。
13. **「`Integer.bitCount` 的 Java 源码就是执行的全部」**。它是内建函数，C2 直接生成位计数指令。
14. **「逃逸分析能消除所有局部对象」**。对象进集合、数组、字段或传给未内联的调用就逃逸；本机 `escapes` 的分配量回到每个 24 字节。
15. **「锁消除靠的是锁优化而不是逃逸分析」**。锁住的对象不逃逸是前提；关掉逃逸分析后锁与分配一起回来。
16. **「方法再大也会被 JIT 编译」**。超过 8000 字节的方法默认不编译，本机 17879 字节的方法跑了 143 秒，放开限制后 47 毫秒。
17. **「代码缓存满了会自动扩容」**。它不会，满了之后 JIT 停止编译并尝试清理，长寿进程要监控 `PrintCodeCache` 或 JFR 的代码缓存事件。
18. **「`-XX:+PrintCompilation` 只在调试时有用」**。它也是判断「热点有没有被编译、有没有反复作废、超大方法有没有被跳过」的第一手段。

## 15. 小结与练习

这篇笔记的主线是「一段 Java 代码从源码到机器码要走过的三层」。字节码层：方法表里是 `Code` 属性，指令由操作码与操作数组成，调用分 `invokevirtual` / `invokeinterface` / `invokespecial` / `invokestatic` / `invokedynamic` 五条，同步块靠 `monitorenter` / `monitorexit` 加异常表，异常处理靠异常表与 `athrow`，循环靠回边与 `iinc`，`invokedynamic` 把 lambda 与字符串拼接的决定权交给运行时的引导方法。编译层：解释器 Tier 0 带计数器，C1 的 Tier 1 到 3 快速出代码并收集 profile，C2 的 Tier 4 做内联、逃逸分析与向量化，`PrintCompilation` 的层级、`%` 与 `made not entrant` 是观察窗口；OSR 让长循环就地换代码，去优化让猜错的编译代码作废重来，内联是其余优化的前提，内建函数直接生成机器指令。优化层：逃逸分析把对象分成 `NoEscape` / `ArgEscape` / `GlobalEscape`，不逃逸的对象被拆成标量、锁被删除，本机 500 万次 `new Point` 的分配从 120 MB 变成 0 字节；超过 8000 字节的方法默认不编译，代码缓存默认 240 MB 且分层分段。

练习：

1. 用 `javap -c -p -v` 看一个 `try-with-resources` 方法，找出两处 `close()` 调用、`addSuppressed` 与两段异常表。
2. 把 `greet` 方法里的 `+` 改成 `StringBuilder` 手写拼接，再用 `javac --release 8` 与 `javac 25` 各编译一次，对比字节码。
3. 写一个 `switch` 用 0、1000、100000 三个 case，`javap` 看它用 `tableswitch` 还是 `lookupswitch`，解释原因。
4. 用 `-XX:+PrintCompilation` 跑一个带长循环的程序，找出带 `%` 的行并说出它们与普通编译行的区别。
5. 用 `-XX:TieredStopAtLevel=1` 与 `-XX:-TieredCompilation` 各跑一次同一个微基准，对比耗时与 `PrintCompilation` 的层级。
6. 复现本机第 10 节的去优化实验：先只用一个实现预热，再传入第二个实现，找出 `made not entrant: uncommon trap` 那一行。
7. 用 `-XX:MaxInlineSize=10` 启动一个频繁调用小方法的程序，`PrintInlining` 里找出 `too big`。
8. 写一个 `synchronized` 包住不逃逸对象的方法，用 `-XX:-EliminateLocks` 对比耗时，再用 `-XX:-DoEscapeAnalysis` 看分配量变化。
9. 把一个方法用代码生成器撑到 9000 字节以上，`PrintCompilation` 里确认它不存在，再用 `-XX:-DontCompileHugeMethods` 对比耗时。
10. 用 `-XX:+PrintCodeCache` 在一个长寿进程退出时打印缓存用量，并用 `-XX:ReservedCodeCacheSize=48m` 观察分段是否还启用。
