---
uid: 2026-12-14-0001
title: Java 函数式编程与现代语言特性
type: concept
domain: 后端
stack: java
topic: 语言基础/现代特性
status: seed
created: 2026-12-14
updated: 2026-12-14
source:
  - 用户指派：《面试准备自检清单》阶段一 P0「Java 8 之后新特性：Lambda、Stream、Optional、var、record、sealed、虚拟线程」；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html#jls-15.27
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html#jls-15.13
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-9.html#jls-9.8
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-9.html#jls-9.4
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html#jls-8.4.8
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-14.html
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-3.html#jls-3.9
  - https://docs.oracle.com/javase/specs/jls/se10/html/jls-3.html#jls-3.9
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/FunctionalInterface.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/invoke/LambdaMetafactory.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/function/package-summary.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/package-summary.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/Stream.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/BaseStream.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/Collectors.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/Gatherer.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/Gatherers.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Spliterator.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Collection.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Optional.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/String.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/preview-list.html
  - https://docs.oracle.com/en/java/javase/25/language/local-variable-type-inference.html
  - https://docs.oracle.com/javase/tutorial/java/javaOO/methodreferences.html
  - https://openjdk.org/jeps/126
  - https://openjdk.org/jeps/107
  - https://openjdk.org/jeps/109
  - https://openjdk.org/jeps/213
  - https://openjdk.org/jeps/286
  - https://openjdk.org/jeps/323
  - https://openjdk.org/jeps/361
  - https://openjdk.org/jeps/378
  - https://openjdk.org/jeps/394
  - https://openjdk.org/jeps/395
  - https://openjdk.org/jeps/409
  - https://openjdk.org/jeps/440
  - https://openjdk.org/jeps/441
  - https://openjdk.org/jeps/455
  - https://openjdk.org/jeps/456
  - https://openjdk.org/jeps/485
  - https://openjdk.org/jeps/302
  - https://openjdk.org/projects/amber/guides/lvti-style-guide
  - https://openjdk.org/projects/amber/guides/lvti-faq
  - https://openjdk.org/projects/jdk/24/
  - https://openjdk.org/projects/jdk/25/
  - https://openjdk.org/projects/jdk/
  - https://www.oracle.com/java/technologies/java-se-support-roadmap.html
  - https://www.oracle.com/java/technologies/javase/11-relnote-issues.html
related:
  - "[[Java 基本语法与基本数据结构]]"
  - "[[Java 面向对象核心机制]]"
  - "[[Java 集合框架]]"
  - "[[Java 并发核心机制]]"
  - "[[Java 函数式编程与现代语言特性（面试题）]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/java
  - type/concept
  - status/seed
---

# Java 函数式编程与现代语言特性

Java 8 之后，语言和核心库沿着同一个方向改造：**把行为当成值来传递，把「怎么做」改写成「要什么」**。Lambda 让一段代码可以脱离类单独存在，函数式接口给它一个类型，方法引用把已有的方法直接当成值，Stream 把集合上的循环改写成声明式管道，Optional 把「可能没有值」写进类型，`var` 把局部变量的类型交给编译器推断。

本章以 Java SE 25 为基准（当前最新的 LTS）。JDK 26 于 2026 年 3 月 17 日发布、JDK 27 于 2026 年 9 月 15 日发布，两者都是非 LTS；Oracle 的支持路线图写明 LTS 为 Java SE 8、11、17、21、25，并计划每两年一个 LTS，下一个计划中的 LTS 是 2027 年 9 月的 Java 29。本章的语言规则以 JLS SE 25 为准，库行为以 Java SE 25 javadoc 为准，涉及版本差异的地方单独标注。

本章只讲 Lambda、函数式接口、方法引用、接口默认/静态/私有方法、Stream、Optional 与 `var`。`record` 与 `sealed` 已在《Java 面向对象核心机制》§11.2、§11.3 展开，虚拟线程已在《Java 并发核心机制》§12.1 展开，本章只在第 12 节给出衔接与版本坐标。

## 1 Lambda 表达式：把行为当作值

### 1.1 语法：形参、箭头与两种方法体

JLS §15.27 把 lambda 的形式定得很简单：`LambdaParameters -> LambdaBody`。规范原文是「lambda 表达式就像一个方法：它提供一个形参列表和一个方法体——可以是一个表达式，也可以是一个块」。

方法体有两种：

- **表达式体**：`() -> 42`。它的值就是表达式的值，不需要 `return`。
- **块体**：`{ ...; return 42; }`。需要显式 `return`，且可以声明局部变量。

规范区分两种「兼容」：返回 `void` 的函数式接口可以用表达式体（只要表达式是语句表达式），需要返回值时则要求表达式体的类型能赋给目标类型。

形参有三种写法：

```java
Comparator<String> byLength = (String a, String b) -> Integer.compare(a.length(), b.length()); // 显式类型
Comparator<String> inferred = (a, b) -> Integer.compare(a.length(), b.length());               // 推断类型
Function<String, Integer> concise = s -> s.length();                                           // 单个推断形参可省括号
```

规范有一条容易踩的硬规则：**一个 lambda 里不能混用显式类型和推断类型的形参**（编译期错误）。JDK 11 起形参还可以写成 `var`（JEP 323），JDK 22 起可以写成 `_` 表示未命名形参（JEP 456）。

### 1.2 目标类型：Lambda 永远是 poly 表达式

Lambda 没有自己的类型，它的类型**由上下文决定**。规范的说法是：lambda 表达式在赋值上下文、调用上下文或强制类型转换上下文中，与目标类型 T 兼容的条件是——T 是函数式接口类型，并且该表达式与 T 推导出的**ground target type** 的函数类型一致。规范同时写明「lambda 表达式永远是 poly 表达式」。

这解释了两个常见现象：

```java
var f = s -> s.length();            // 编译错误：没有目标类型
Function<String, Integer> g = s -> s.length();   // 可以：目标类型是 Function<String, Integer>
```

同一个 lambda 可以赋给不同的函数式接口，只要函数类型匹配：

```java
Runnable r = () -> System.out.println("hi");   // void-compatible
Supplier<String> s = () -> "hi";               // value-compatible
```

### 1.3 捕获：effectively final

规范规定：lambda 中使用但未声明的任何局部变量、形参或异常形参，**必须是 `final` 或 effectively final**。effectively final 指变量虽然没写 `final`，但初始化之后从未被重新赋值。

```java
int base = 10;
IntUnaryOperator add = x -> x + base;   // 可以：base 是 effectively final
base = 20;                               // 编译错误：base 不再 effectively final
```

这条规则的根源是 lambda 可能被存起来、在别的线程里执行，捕获的若是可变量，语义就无法保证。需要在 lambda 里累积状态时，要么用 `AtomicInteger` 之类的显式并发结构，要么把逻辑挪进一个有状态的对象里——而不是指望编译器替你捕获一个可变的局部变量。

### 1.4 Lambda 与匿名类的边界

《Java 面向对象核心机制》§10.5 已经给出选择原则：需要命名类型、构造器、状态或额外方法时用局部类、匿名类或嵌套类；只是把一段行为传给函数式接口时用 lambda。这里补充规范层面的差异：

| | Lambda | 匿名类 |
|---|---|---|
| `this` / `super` 的含义 | 与外围上下文相同 | 指向匿名类实例 |
| 名字解析 | 与外围上下文相同 | 独立作用域 |
| 目标类型 | 必须是函数式接口 | 可以是任意类或接口 |
| 实现的其它方法 | 生成类不覆写目标接口的其它方法（`Object` 的方法除外） | 可以添加字段、额外方法、实例初始化块 |
| 能否声明类型参数 | 不能 | 能（作为类的一部分） |

规范明确写：与匿名类不同，lambda 体内出现的名字以及 `this`、`super` 的含义与外围上下文相同。

### 1.5 实现方式：脱糖 + invokedynamic

「Lambda 不生成 class 文件」是流传很广的说法，但它**不是语言规范的保证**。JLS §15.27.4 把类的分配与复用留给实现，只说「不同 lambda 表达式产生的对象不必属于不同的类」。

官方能核实的是实现机制：`LambdaMetafactory` 的 API Note 写明，推荐的求值机制是把 lambda 体**脱糖成一个方法**，在调用点使用 `invokedynamic`，并返回一个实现目标类型的对象。因此「同一个 lambda 反复创建只分配一次」这类性能结论取决于实现细节，不应当写成语言层面的承诺。

## 2 函数式接口

### 2.1 定义：恰好一个抽象方法

JLS §9.8 在 SE 25 的定义是：**函数式接口是一个没有声明为 `sealed`、并且恰好只有一个抽象方法的接口（`Object` 的方法除外）**。

三个细节值得记住：

1. **默认方法与静态方法不计入**：它们有实现，不是抽象方法；
2. **`Object` 的 public 方法不计入**：所以 `Comparator` 声明了 `equals` 仍然是函数式接口；
3. **`sealed` 接口不是函数式接口**：这是 SE 25 相对早期版本新增的排除条件。

### 2.2 `@FunctionalInterface` 的作用

这个注解不是必需的——规范写明「无论是否标注 `@FunctionalInterface`，编译器都会把满足定义的接口当作函数式接口」。它的价值在于**把意图变成检查**：标注了却不是函数式接口，是编译期错误；后来有人给它加了第二个抽象方法，编译立刻失败。

### 2.3 `java.util.function` 的四种基本形状

包文档用一句话交代了命名约定：「有几种基本的函数形状，包括 `Function`（从 T 到 R 的一元函数）、`Consumer`（从 T 到 void 的一元函数）、`Predicate`（从 T 到 boolean 的一元函数）和 `Supplier`（产生 R 的零元函数）」；原始类型特化用 `ToXxx` 前缀（如 `ToIntFunction`），类型参数按从左到右的顺序特化（如 `DoubleConsumer`、`ObjIntConsumer`）。

| 接口 | 抽象方法 | 形状 |
|---|---|---|
| `Function<T, R>` | `R apply(T)` | 一元变换 |
| `BiFunction<T, U, R>` | `R apply(T, U)` | 二元变换 |
| `Consumer<T>` | `void accept(T)` | 消费一个值 |
| `BiConsumer<T, U>` | `void accept(T, U)` | 消费两个值 |
| `Supplier<T>` | `T get()` | 产生一个值 |
| `Predicate<T>` | `boolean test(T)` | 判定 |
| `BiPredicate<T, U>` | `boolean test(T, U)` | 二元判定 |
| `UnaryOperator<T>` | 继承 `Function<T, T>` | 同类型一元变换 |
| `BinaryOperator<T>` | 继承 `BiFunction<T, T, T>` | 同类型二元归约 |

这九个接口与它们的原始类型特化（`IntFunction`、`ToIntFunction`、`ObjIntConsumer` 等）全部 Since 1.8。**特化接口的抽象方法签名本章没有逐页核实**，需要精确签名时请查对应 javadoc。

### 2.4 组合：把函数接起来

函数式接口的真正威力在于默认方法提供的组合能力：

```java
Function<Integer, Integer> doubleIt = x -> x * 2;
Function<Integer, Integer> increment = x -> x + 1;

Function<Integer, Integer> doubleThenIncrement = doubleIt.andThen(increment); // 先 doubleIt，再 increment
Function<Integer, Integer> incrementThenDouble = doubleIt.compose(increment); // 先 increment，再 doubleIt
Function<String, String> identity = Function.identity();

Predicate<String> nonEmpty = s -> !s.isEmpty();
Predicate<String> shortEnough = s -> s.length() <= 8;
Predicate<String> valid = nonEmpty.and(shortEnough);   // 短路：前一个为 false 时不再求值后一个
Predicate<String> invalid = valid.negate();
```

`Predicate.and` 的官方表述是「短路逻辑与——如果本谓词为 `false`，则 `other` 谓词不会被求值」；`Consumer.andThen` 是「按顺序先执行本操作，再执行 `after` 操作」。`Predicate.not` 是静态方法，Since 11。

```mermaid
flowchart LR
    L[一段行为<br/>Lambda 或方法引用] --> T{目标类型}
    T -->|函数式接口| F[Function&lt;T,R&gt;]
    T -->|函数式接口| C[Consumer&lt;T&gt;]
    T -->|函数式接口| P[Predicate&lt;T&gt;]
    T -->|函数式接口| S[Supplier&lt;T&gt;]
    F --> FA[andThen / compose<br/>identity]
    P --> PA[and / or / negate<br/>not / isEqual]
    C --> CA[andThen]
    S --> SA[无组合方法]
    classDef value fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef iface fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef compose fill:#fef3c7,stroke:#d97706,color:#78350f
    class L,T value
    class F,C,P,S iface
    class FA,PA,CA,SA compose
```

## 3 方法引用

### 3.1 五种形式

方法引用是「已经存在的方法」的简写形式。JLS §15.13 的文法给出七种产生式，去掉 `super` 的两种，常见的是这五类：

| 形式 | 例子 | 含义 |
|---|---|---|
| 静态方法 | `Integer::parseInt` | 调用静态方法 |
| 绑定实例方法 | `prefix::startsWith` | 在**特定对象**上调用实例方法 |
| 未绑定实例方法 | `String::length` | 参数的第一个作为接收者 |
| 构造器 | `ArrayList::new` | 调用构造器 |
| 数组构造器 | `String[]::new` | 创建数组 |

```java
Function<String, Integer> parse = Integer::parseInt;   // 静态方法
Predicate<String> starts = "pre"::startsWith;          // 绑定实例方法
Function<String, Integer> length = String::length;     // 未绑定实例方法
Supplier<List<String>> factory = ArrayList::new;       // 构造器
Function<Integer, String[]> arrays = String[]::new;    // 数组构造器
```

规范对数组构造器有一条限制：数组类型必须是**可具体化**（reifiable）的。

### 3.2 解析规则：两次搜索，目标类型决定重载

方法引用与 lambda 一样是 poly 表达式：它与目标类型 T 兼容的条件是 T 是函数式接口且表达式与 ground target type 的函数类型一致。

两条解析规则容易被忽略：

1. **`ReferenceType::id` 会做两次最具体方法搜索**——元数 n 与 n-1 各一次。规范原文解释了原因：「要考虑这种形式可能指向一个 `static` 方法，也可能指向一个实例方法」。
2. **重载由目标函数式接口决定，且不能指定签名**。规范明确写：「无法指定要匹配的特定签名，例如 `Arrays::sort(int[])`」。

还有一条 `super` 的限制：`super::id` 中，如果 E 是 `Object` 类或是一个接口，是编译期错误。

### 3.3 等价 Lambda 与使用建议

JLS 没有逐条给出等价式，Oracle 官方教程给出的是四类对应关系，例如 `Person::compareByAge` 等价于 `(a, b) -> Person.compareByAge(a, b)`，`String::compareToIgnoreCase` 等价于 `a.compareToIgnoreCase(b)`。

实践上的判断标准很简单：**方法引用读起来比等价的 lambda 更短更直白时用方法引用**，否则用 lambda。`(a, b) -> a.compareTo(b)` 不如 `String::compareTo`；而 `x -> x.getName().trim()` 就没有现成方法可引。

## 4 接口的默认方法、静态方法与私有方法

### 4.1 默认方法与「类优先」

JLS §9.4 的定义是：默认方法是接口中用 `default` 修饰符声明的实例方法。它让接口可以在不破坏既有实现的前提下演进——这正是 Java 8 能给 `Collection`、`Iterable` 加上 `stream()`、`forEach()` 的前提。

冲突解决的三条规则（规范原文）：

1. **类优先于接口**：§8.4.8 与 §9.4.1.2 规定，从超类继承的方法可以覆写从超接口继承的方法；
2. **接口之间冲突必须显式覆写**：§9.4.1.3 规定「如果接口 I 继承了一个默认方法，其签名与 I 继承的另一个方法 override-equivalent，则发生编译期错误」；
3. **显式调用要限定接口名**：§9.4.1.1 规定「被覆写的默认方法可以通过包含 `super` 关键字且由超接口名限定的方法调用表达式访问」，即 `InterfaceName.super.method()`。

《Java 面向对象核心机制》§7.4 已经展开过第 2、3 条的写法，这里只补一条容易漏掉的边界：

### 4.2 不能默认实现 `Object` 的方法

§9.4.1.2 明确规定：**如果一个默认方法与 `Object` 类的某个非 `private` 方法 override-equivalent，是编译期错误**。也就是说，接口不能用默认方法去实现 `equals`、`hashCode`、`toString`。

```java
public interface Named {
    default String toString() { return "named"; }   // 编译错误
}
```

### 4.3 静态方法与私有方法

- 接口**可以**声明静态方法（Java 8）；
- 接口方法声明**可以同时**含 `private` 与 `static`（Java 9，JEP 213）；
- `private` 与 `static` 的接口方法都有方法体；
- **接口不从其超接口继承 `private` 或 `static` 方法**（§9.4.1），**类也不从其超接口继承私有或静态方法**（§8.4.8）。

最后一条决定了接口静态方法的调用方式：只能 `InterfaceName.method()`，不能通过实现类或子接口调用。私有方法则主要用来在多个默认方法之间共享实现，避免把辅助逻辑暴露成 public API。

## 5 Stream：声明式的数据处理管道

### 5.1 管道的三段

包文档的定义很精确：「一个流管道由一个源（如 `Collection`、数组、生成器函数或 I/O 通道）组成；后跟零个或多个中间操作，如 `Stream.filter` 或 `Stream.map`；以及一个终端操作，如 `Stream.forEach` 或 `Stream.reduce`。」

```mermaid
flowchart LR
    SRC[源<br/>Collection / 数组 / 生成器 / I/O 通道] --> M1[中间操作<br/>filter / map]
    M1 --> M2[中间操作<br/>distinct / sorted / limit]
    M2 --> T[终端操作<br/>collect / reduce / forEach]
    T --> R[结果]
    M1 -.->|惰性：不执行| T
    M2 -.->|有状态：可能需要缓冲| T
    classDef source fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef inter fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef term fill:#fef3c7,stroke:#d97706,color:#78350f
    class SRC,R source
    class M1,M2 inter
    class T term
```

### 5.2 惰性求值

包文档写了两句关键的话：「中间操作永远是惰性的」；「在管道的终端操作被执行之前，不会开始遍历管道的源」。`Stream` 文档补了一句更细的：「流是惰性的；只有当终端操作被发起时才会对源数据执行计算，并且源元素只按需被消费。」

```java
Stream<String> stream = List.of("a", "bb", "ccc").stream()
        .filter(s -> { System.out.println("filter: " + s); return s.length() > 1; });

System.out.println("终端操作之前");   // 这里什么都不打印
List<String> result = stream.toList();  // 到这里才开始遍历
```

### 5.3 短路

短路的官方定义分两种：

- **中间操作**是短路的，如果「面对无限输入时，它可能产生一个有限的流」；
- **终端操作**是短路的，如果「面对无限输入时，它可能在有限时间内终止」。

包文档给的例子是「`limit(n)` 或 `findFirst()` 这类短路操作可以让无限流上的计算在有限时间内完成」。`takeWhile`、`dropWhile`、`anyMatch`、`allMatch`、`noneMatch`、`findAny` 同属这一类。

### 5.4 有状态与无状态

包文档的区分是：「无状态操作（如 `filter` 和 `map`）不保留先前见过的元素的状态……有状态操作（如 `distinct` 和 `sorted`）在处理新元素时可能会结合先前见过的元素的状态。」

有状态操作对并行流有直接影响——包文档指出它们「可能需要对数据做多趟处理，或需要缓冲大量数据」。

### 5.5 顺序与 encounter order

流「可能有、也可能没有已定义的 encounter order」。`unordered()` 返回一个等价的无序流，包文档说它「可能提升某些有状态操作或终端操作的并行性能」。

对有序流，`distinct` 与 `sorted` 是**稳定**的；`limit` 在有序流上可能需要缓冲以保证顺序，这会削弱并行的收益。

### 5.6 只能消费一次

`Stream` 文档写明：「一个流只应被操作（调用中间或终端流操作）一次……如果流实现检测到流被复用，它可以抛 `IllegalStateException`。」已经 `close()` 之后再操作同样抛 `IllegalStateException`。

### 5.7 副作用与线程安全

包文档对副作用的态度很明确：「流操作的行为参数中的副作用通常是不被鼓励的，因为它们常常会在无意中违反无状态性要求，并带来其它线程安全隐患。」实现甚至可以整段省略某些操作（`forEach` 与 `forEachOrdered` 除外）。

关于线程安全，需要说清楚边界：**javadoc 没有断言 Stream 是否线程安全**。最接近的官方表述有两条——`Spliterator` 文档说「spliterators 不预期是线程安全的」；`peek` 与 `forEach` 文档说「如果该操作修改共享状态，它有责任提供所需的同步」。

## 6 Stream 的操作

### 6.1 中间操作

| 操作 | since | 性质 |
|---|---|---|
| `filter` / `map` / `flatMap` | 1.8 | 无状态 |
| `distinct` / `sorted` | 1.8 | 有状态（有序流上稳定） |
| `limit` | 1.8 | 短路 + 有状态 |
| `skip` | 1.8 | 有状态 |
| `peek` | 1.8 | 无状态，主要用于调试 |
| `takeWhile` / `dropWhile` | 9 | 有状态（`takeWhile` 短路） |
| `mapMulti`（及 `mapMultiToInt/Long/Double`） | 16 | 无状态 |
| `gather(Gatherer)` | 24 | 取决于 gatherer |

### 6.2 终端操作

| 操作 | since | 说明 |
|---|---|---|
| `forEach` / `forEachOrdered` | 1.8 | `forEach` 明确是「非确定性的」 |
| `toArray` / `reduce` / `collect` | 1.8 | |
| `min` / `max` / `count` | 1.8 | |
| `anyMatch` / `allMatch` / `noneMatch` | 1.8 | 短路 |
| `findFirst` / `findAny` | 1.8 | 短路 |
| `toList()` | 16 | 返回**不可修改**列表 |

### 6.3 四个容易误用的操作

**`peek`**：文档说「这个方法的存在主要是为了支持调试」，并且在可以被优化掉的情况下「该操作不会被调用」。因此**不要用 `peek` 产生副作用**——想改状态就用 `map` 或 `forEach`。

**`count()`**：`Stream` 的 API Note 指出，实现可以直接从源计算出计数，「不会遍历任何源元素，也不会求值任何中间操作」。也就是说 `stream.peek(...).count()` 里的 `peek` 可能根本不执行。

**`forEach`**：文档说它「明确是非确定性的」，并行流上元素处理顺序不保证。需要顺序时用 `forEachOrdered`。

**`toList()`**：文档写明「返回的 List 是不可修改的；调用任何修改方法都会导致 `UnsupportedOperationException`」，并且「不保证实现类型或可序列化性」。

```java
List<String> names = List.of("banana", "apple", "cherry", "apple");

List<String> top = names.stream()
        .filter(s -> s.length() >= 5)   // banana, apple, cherry, apple
        .distinct()                      // 有状态，去重后保持首次出现顺序
        .sorted()                        // 有状态，稳定排序
        .limit(2)                        // 短路
        .toList();                       // [apple, banana]，不可修改
```

## 7 reduce 与 Collectors

### 7.1 `reduce` 的两种形式

```java
int total = List.of(1, 2, 3).stream().reduce(0, Integer::sum);          // 带身份值，直接得到 int
Optional<Integer> max = List.of(1, 2, 3).stream().reduce(Integer::max); // 不带身份值，得到 Optional
```

带身份值的版本适合归约到「空集合也有意义」的结果；不带身份值的版本把「可能为空」交给 `Optional` 表达。两者都要求归约函数满足结合律，否则并行流上的结果无法保证。

### 7.2 `Collectors` 常用工厂

| 收集器 | since | 用途 |
|---|---|---|
| `toList` / `toSet` | 1.8 | 收集成列表或集合 |
| `toMap` | 1.8 | 收集成映射 |
| `groupingBy`（3 个重载） | 1.8 | 分组 |
| `partitioningBy`（2 个重载） | 1.8 | 按谓词二分 |
| `joining`（3 个重载） | 1.8 | 拼接字符串 |
| `counting` / `summingInt` / `averagingInt` | 1.8 | 统计 |
| `mapping` / `collectingAndThen` / `reducing` | 1.8 | 组合与后处理 |
| `filtering` / `flatMapping` | 9 | 分组时的过滤与展平 |
| `toUnmodifiableList` / `toUnmodifiableSet` / `toUnmodifiableMap` | 10 | 不可修改结果，**不允许 null 值**（抛 `NullPointerException`） |
| `teeing` | 12 | 一次遍历产出两个结果 |

### 7.3 `toMap` 的重复键

`Collectors.toMap` 的文档写明：「如果映射出的键包含重复（按 `Object.equals` 判定），在执行收集操作时会抛 `IllegalStateException`。」带合并函数的重载则改为合并：

```java
// 键重复时抛 IllegalStateException
Map<String, Order> byId = orders.stream()
        .collect(Collectors.toMap(Order::id, o -> o));

// 键重复时合并：保留金额更大的
Map<String, Order> byIdMerged = orders.stream()
        .collect(Collectors.toMap(Order::id, o -> o, (a, b) -> a.amount() >= b.amount() ? a : b));
```

### 7.4 `groupingBy` 与 `partitioningBy`

```java
Map<String, List<Order>> byCustomer = orders.stream()
        .collect(Collectors.groupingBy(Order::customerId));

Map<Boolean, List<Order>> split = orders.stream()
        .collect(Collectors.partitioningBy(o -> o.amount() > 100));

Map<String, Long> countByCustomer = orders.stream()
        .collect(Collectors.groupingBy(Order::customerId, Collectors.counting()));
```

`groupingBy` 支持传入下游收集器，这是它比「先 `toMap` 再处理」更灵活的原因。`partitioningBy` 的键固定为 `Boolean`，因此只有两个桶，效率高于通用的 `groupingBy`。

### 7.5 `Stream.toList()` 与 `Collectors.toList()`

两者差别是明确的：

- `Collectors.toList()`：「对返回的 `List` 的类型、可变性、可序列化性或线程安全性不作保证」；
- `Stream.toList()`：返回**不可修改**列表，且可能是 value-based 的。

两者 javadoc **都没有**写明是否允许 null；只有 `toUnmodifiableList` 明确「不允许 null 值，会抛 `NullPointerException`」。

## 8 并行流与 Spliterator

### 8.1 `parallel()` 与 `parallelStream()`

`BaseStream.parallel()`：「返回一个等价的并行流，可能返回它自身。」`Collection.parallelStream()`：「返回一个可能并行的 `Stream`，以本集合为源；本方法允许返回一个顺序流。」

包文档补充了一条关键规则：「最近一次的顺序或并行模式设置，作用于整个流管道的执行。」也就是说，`parallel()` 放在管道的哪个位置，效果都一样。

### 8.2 官方列出的「并行可能适得其反」

包文档与 `Spliterator` 文档直接点名了几类场景：

- **有状态中间操作**：「可能需要对数据做多趟处理，或需要缓冲大量数据」；
- **`groupingBy` 之类的合并型收集器**：「实际上可能适得其反……合并步骤（按 key 把一个 `Map` 并入另一个）可能很昂贵」；
- **`limit()`**：「可能需要缓冲以保证正确的顺序，从而削弱并行的收益」；
- **不可分割或分割极不均衡的 `Spliterator`**：「使用无法分割、或以高度不均衡或低效方式分割的 Spliterator 的操作，不太可能从并行中获益」；`trySplit` 的 API Note 进一步说「平衡性的大幅偏差和/或过于低效的 `trySplit` 机制通常导致并行性能不佳」。

### 8.3 Spliterator 的角色与特征

包文档一句话点明：「spliterator 是 `Iterator` 的并行对应物……在最低层，所有流都由 spliterator 驱动。」

特征（各取一句官方定义）：

| 特征 | 官方含义 |
|---|---|
| `ORDERED` | 为元素定义了 encounter order |
| `DISTINCT` | 任意两个遇到的元素 `x`、`y` 满足 `!x.equals(y)` |
| `SIZED` | `estimateSize()` 返回精确计数 |
| `SUBSIZED` | `trySplit()` 得到的全部 spliterator 都是 `SIZED` 且 `SUBSIZED` |
| `NONNULL` | 源保证遇到的元素不为 `null` |
| `IMMUTABLE` | 元素源不能被结构性修改 |
| `CONCURRENT` | 元素源可以被安全地并发修改，无需外部同步 |

另有 `SORTED`，可通过 `getComparator()` 取出比较器。

### 8.4 并发归约的条件

包文档给出了并发归约（无需额外同步地合并结果）成立的三个条件：流是并行的、收集器具有 `CONCURRENT` 特征，并且流是无序的或收集器具有 `UNORDERED` 特征。缺任何一条，合并阶段都要自己处理同步。

## 9 Gatherer：自定义中间操作

### 9.1 四个函数

`Gatherer` 是 JDK 24 正式发布的 API（`Gatherer`、`Gatherers`、`Stream.gather` 均标注 Since 24，JEP 485；Java SE 25 的 preview 清单里**不包含**它们）。它让开发者可以自己定义中间操作，填补了「内置中间操作覆盖不到」的空缺。

官方描述的四个组成部分是：「创建一个新的、可能可变的**状态**（`initializer()`）；**整合**一个新的输入元素（`integrator()`）；把两个状态**合并**成一个（`combiner()`）；执行一个可选的**收尾**动作（`finisher()`）」。其中 `Integrator` 的职责是「接收元素并处理，可选地使用提供的状态，并可选地向下游发送增量结果」。

```java
List<List<Integer>> windows = List.of(1, 2, 3, 4, 5).stream()
        .gather(Gatherers.windowFixed(2))
        .toList();   // [[1, 2], [3, 4], [5]]
```

### 9.2 内置的五个 gatherer

Java 25 的 `Gatherers` 只提供五个内置实现：`windowFixed`、`windowSliding`、`fold`、`scan`、`mapConcurrent`。其中 `mapConcurrent` 使用虚拟线程，并**保持流的顺序**。

需要说明的是：`windowLeading` 与 `windowTrailing` 在 Java 25 的 javadoc 中**不存在**；它们的预览历史只见于二手资料，本章不作为事实陈述。

### 9.3 与 `mapMulti` / `flatMap` 的关系

`flatMap` 用来把一个元素展开成零个或多个元素，但每个元素都要先包成 `Stream`，在展开数量很少时开销明显。`mapMulti`（Since 16）改成由调用方直接向下游 `accept`，省掉了中间流的分配。`gather` 则更进一步：它允许自定义操作**带状态**，这是 `map` / `flatMap` / `mapMulti` 都做不到的。

## 10 Optional：把「可能没有值」写进类型

### 10.1 设计意图与边界

`Optional` 的 API Note 原文是：「`Optional` 主要用作方法返回类型——在明显需要表示『没有结果』、且使用 `null` 很可能导致错误的场合。一个类型为 `Optional` 的变量本身永远不应为 `null`；它应始终指向一个 `Optional` 实例。」

需要说清边界：**Java 25 的 javadoc 并没有写「不要把 `Optional` 用作字段或方法参数」**。这句流传很广的规则出自 Brian Goetz 的邮件列表与《Java 8 实战》等二手资料。官方能核实的只有「主要用作返回类型」和「`Optional` 变量本身不为 `null`」两点。

另外两个事实：

- `Optional` 是 **value-based class**：「应把相等的实例视为可互换，且不应把实例用于同步」；
- `Optional` **没有实现 `Serializable`**（类声明为 `public final class Optional<T> extends Object`）。

### 10.2 创建

```java
Optional<String> a = Optional.of("x");        // 传入 null 抛 NullPointerException
Optional<String> b = Optional.ofNullable(maybeNull);
Optional<String> c = Optional.empty();
```

`Optional.ofNullable` 是 **Since 1.8**（不是 9）；`Stream.ofNullable` 才是 Since 9。

### 10.3 取值：`get` / `orElse` / `orElseGet` / `orElseThrow`

- `get()`：文档写明「本方法的首选替代是 `orElseThrow()`」，无值时抛 `NoSuchElementException`；
- `orElse(other)`：「如果有值则返回该值，否则返回 `other`」（`other` 可以为 `null`）；
- `orElseGet(supplier)`：「否则返回由供给函数产生的结果」；
- `orElseThrow()`：无参版本 **Since 10**。

关于「`orElse` 的实参是否总是求值」——**javadoc 没有明说**，只能由签名推断：`orElse` 的参数是值，调用时必然已经求值；`orElseGet` 的参数是函数，只在无值时才调用。需要惰性求值时用 `orElseGet`。

### 10.4 转换

| 方法 | since | 语义 |
|---|---|---|
| `map` / `flatMap` / `filter` | 1.8 | 转换与过滤 |
| `ifPresent` | 1.8 | 有值时执行 |
| `ifPresentOrElse` | 9 | 有值、无值两条分支 |
| `or` | 9 | 无值时用另一个 `Optional` 兜底 |
| `stream` | 9 | 转成 `Stream`，无缝接入流管道 |
| `isEmpty` | 11 | 判空 |

```java
Optional<Order> order = repository.find(id);

String customer = order.map(Order::customerId).orElse("unknown");
order.ifPresentOrElse(this::render, this::renderEmpty);
Optional<Order> withFallback = order.or(() -> repository.findDefault());
List<Order> asList = order.stream().toList();
```

`Optional.stream()` 是它与 Stream 衔接的关键：有值时产生一个元素的流，无值时产生空流，因此「先查可能为空、再继续做流处理」不需要额外的判空分支。

### 10.5 `equals` / `hashCode` / `toString`

`equals` 要求「对方也是一个 `Optional`，并且两者都没有值，或者两者的值通过 `equals()` 相等」；`hashCode` 是「有值时返回该值的哈希码，否则返回 `0`」；`toString` 的格式「未指定，可能因实现与版本而异」——所以不要依赖 `toString` 的输出做断言或解析。

## 11 `var`：局部变量类型推断

### 11.1 语义与必须初始化

JLS §14.4.1 的规则是：如果局部变量类型是 `var`，则令 T 为初始化器表达式的类型（当作它不在赋值上下文中出现、即独立表达式时的类型），局部变量的类型是 T 关于其提及的所有合成类型变量的**向上投影**。

**必须带初始化器**，而且限制很具体。§14.4 规定，以下任一情况都是编译期错误：

- 列出了多于一个 `VariableDeclarator`；
- `VariableDeclaratorId` 带了一个或多个方括号对；
- 缺少初始化器；
- 初始化器是数组初始化器（`{...}`）；
- 初始化器中引用了该变量本身。

规范给的例子：`var e; // Illegal: no initializer`、`var d[] = new int[4]; // Illegal: extra bracket pairs`。

### 11.2 不能用的位置

JEP 286 的原文很干脆：「它不适用于方法形参、构造器形参、方法返回类型、字段、catch 形参，或任何其它种类的变量声明。」catch 形参在语法上就做不到——`CatchFormalParameter` 的产生式里没有 `LocalVariableType`，`var` 无处可放。

**可用**的位置是：块内局部声明、基本 `for` 头、增强 `for` 头、try-with-resources 资源说明、模式。

### 11.3 推断的边界

§14.4.1 还规定了两类错误：

- **null 类型**：`var g = null; // Illegal: null type`；
- **lambda 或方法引用作初始化器**：会报错——因为它们是 poly 表达式，没有目标类型就无法定型。

两个容易踩的推断结果：

```java
var list = new ArrayList<>();   // 推断为 ArrayList<Object>，不是 ArrayList<String>
var flags = 0;                  // 推断为 int，不是你想要的 long 或 byte
var d = new Object() {};        // 推断为匿名类类型
```

### 11.4 `var` 在 lambda 形参与 try-with-resources

- **lambda 形参**：JLS §15.27.1 的产生式是 `LambdaParameterType: UnannType | var`，JEP 323「Local-Variable Syntax for Lambda Parameters」Release **11**。JDK 11 的 release notes 写明「保留类型名 `var` 现在可以用于声明 lambda 表达式的形参」。
- **try-with-resources**：**Java 10 就已可用**（JLS SE 10 §3.9 已把 §14.20.3 列为 `var` 的合法位置）；LVTI FAQ 写明「`var` 可用于声明局部变量，包括 for 循环的索引变量和 try-with-resources 语句的资源变量」。

### 11.5 `var` 是不是关键字：三处官方口径不同

这是一个必须并列说明的点，因为官方文档自身不一致：

- **JEP 286 与 Oracle SE 25 语言指南**：「标识符 `var` 不是关键字；它是一个保留类型名」；
- **JLS SE 10 §3.9**：「`var` 不是关键字，而是一个在局部变量声明的类型位置上具有特殊含义的标识符」；
- **JLS SE 25 §3.9 已改口径**：把 `var` 归入 `ContextualKeyword`，并说明「对于 `var`，当它在 `LocalVariableType`（§14.4）或 `LambdaParameterType`（§15.27.1）中作为终结符被识别时」。

结论是：`var` 在 SE 25 的规范里已经是**上下文关键字**，但在语言指南与 JEP 里仍沿用「保留类型名」的说法。回答「`var` 是不是关键字」时，应当说明这一差异，而不是只引其中一处。

### 11.6 官方风格建议

LVTI 风格指南（Stuart Marks）的总原则是：「没有一条包罗万象的规则规定它什么时候该用、什么时候不该用。」几条可操作的条目：

- **P1**：读代码比写代码更重要；
- **P3**：代码的可读性不应依赖 IDE；
- **G1**：起能提供有用信息的变量名；
- **G2**：最小化局部变量的作用域；
- **G3**：当**初始化器已经向读者提供了足够信息**时考虑 `var`（推荐写法：`var outputStream = new ByteArrayOutputStream();`）；
- **G5**：对局部变量不必太在意「面向接口编程」；
- **G6**：与菱形操作符或泛型方法一起用 `var` 时要小心（`var list = new ArrayList<>();` 推断成 `ArrayList<Object>`）；
- **G7**：与字面量一起用 `var` 时要小心（`var flags = 0;` 全部推断成 `int`）。

FAQ 的补充是：「合理地相当频繁地使用 `var` 是可以的，但不要用于大多数局部变量声明。」Oracle SE 25 语言指南的措辞是「凭判断力使用这个特性；关于何时该用、何时不该用，没有严格规则」。

## 12 与其它现代特性的衔接

### 12.1 已在本库其它笔记展开的部分

| 特性 | 去哪看 | 与本章的关系 |
|---|---|---|
| `record` | 《Java 面向对象核心机制》§11.2 | 常与 `var`、模式匹配一起用在数据载体上 |
| `sealed` | 《Java 面向对象核心机制》§11.3 | SE 25 起 `sealed` 接口不再算函数式接口（§2.1） |
| 匿名类与 Lambda 的边界 | 《Java 面向对象核心机制》§10.5 | 本章 §1.4 补充了规范层面的差异 |
| 默认方法冲突解决 | 《Java 面向对象核心机制》§7.4 | 本章 §4.1 补充了 `Object` 方法的限制 |
| 虚拟线程 | 《Java 并发核心机制》§12.1 | `Gatherers.mapConcurrent` 用到虚拟线程（§9.2） |

### 12.2 版本坐标

| 特性 | JEP | 版本 |
|---|---|---|
| Lambda、方法引用、默认方法 | 126 | 8 |
| Stream API | 107 + 109 | 8 |
| 接口私有方法 | 213 | 9 |
| `var` 局部变量类型推断 | 286 | 10 |
| `var` 用于 lambda 形参 | 323 | 11 |
| switch 表达式 | 361 | 14 |
| 文本块 | 378 | 15 |
| `instanceof` 模式匹配 | 394 | 16 |
| `record` | 395 | 16 |
| `sealed` 类 | 409 | 17 |
| record 模式 | 440 | 21 |
| switch 模式匹配 | 441 | 21 |
| 未命名变量与模式（lambda 形参 `_`） | 456 | 22 |
| Stream Gatherers | 485 | 24 |
| 原始类型模式 | 455 → 488 → 507 → 530 → 532 | 23–27，**始终是预览** |

需要单独说明的两点：

1. **原始类型模式至今仍是预览**：JEP 455（23，首次预览）→ 488（24，第二次）→ 507（25，第三次）→ 530（26，第四次）→ 532（27，第五次），截至 JDK 27 仍需 `--enable-preview`。
2. **`Optional` 没有专属 JEP**；它的 `@since` 是 1.8。

顺带一组与本主题相邻的库方法版本：`String.strip()` / `isBlank()` / `lines()` / `stripLeading()` / `stripTrailing()` / `repeat(int)` 是 Since 11，`indent(int)` 是 Since 12。

### 12.3 在途提案

JEP 302「Lambda Leftovers」仍是 Candidate 状态，没有 Release 字段。它想改善的是：方法上下文中函数表达式的消歧、完成下划线字符的「 rehabilitate 」、以及允许 lambda 形参遮蔽外围作用域的变量。JDK 25/26/27 已交付的 JEP 里**没有** Lambda / Stream / Optional / `var` 的专项改动。

## 13 选型与综合实践

### 13.1 什么时候用什么

```mermaid
flowchart TD
    S[一段逻辑] --> Q1{只是把行为传给<br/>函数式接口?}
    Q1 -->|是| Q2{已有同名方法可直接引用?}
    Q2 -->|是| MR[方法引用<br/>Type::method]
    Q2 -->|否| L[Lambda 表达式]
    Q1 -->|否| Q3{对集合做多步处理?}
    Q3 -->|是| ST[Stream 管道]
    Q3 -->|否| Q4{结果可能为空?}
    Q4 -->|是| OP[Optional 返回值]
    Q4 -->|否| Q5{类型从初始化器<br/>一眼可读?}
    Q5 -->|是| V[var]
    Q5 -->|否| EX[显式类型]
    ST --> Q6{需要自定义<br/>有状态中间操作?}
    Q6 -->|是| G[Gatherer]
    Q6 -->|否| Q7{数据量大且<br/>易拆分、无需保序?}
    Q7 -->|是| PL[parallelStream]
    Q7 -->|否| SEQ[顺序流]
    classDef decide fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef pick fill:#dcfce7,stroke:#16a34a,color:#14532d
    class Q1,Q2,Q3,Q4,Q5,Q6,Q7 decide
    class MR,L,ST,OP,V,EX,G,PL,SEQ pick
```

几条来自官方口径的取舍：

- **副作用不要放进流操作**（§5.7）：需要改状态就用 `forEach` 或显式循环，不要用 `peek`；
- **并行不是免费的**（§8.2）：有状态操作、`groupingBy`、`limit`、难拆分的源，都可能让并行比顺序更慢；
- **`Optional` 的定位是返回值**（§10.1）：官方口径是「主要用作方法返回类型」，不要指望它承担字段或参数的职责；
- **`var` 看初始化器是否自解释**（§11.6 G3）：`var outputStream = new ByteArrayOutputStream();` 好，`var flags = 0;` 差。

### 13.2 一个综合示例

下面这段代码把本章的几条规则串起来：方法引用、`Optional.stream()` 接入管道、`groupingBy` 带下游收集器、`Collectors.toMap` 的合并函数、`Stream.toList()` 的不可修改结果。

```java
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

public final class OrderReport {

    public record Order(String id, String customerId, long amount) {}

    public Map<String, Long> totalByCustomer(List<Order> orders) {
        return orders.stream()
                .collect(Collectors.groupingBy(
                        Order::customerId,                 // 分组键用方法引用
                        Collectors.summingLong(Order::amount)));
    }

    public Map<String, Order> largestByCustomer(List<Order> orders) {
        return orders.stream()
                .collect(Collectors.toMap(
                        Order::customerId,
                        order -> order,
                        (a, b) -> a.amount() >= b.amount() ? a : b));  // 键重复时合并
    }

    public List<String> customersOf(Optional<Order> order) {
        return order.stream()                     // 有值一个元素，无值空流
                .map(Order::customerId)
                .distinct()
                .sorted()
                .toList();                        // 不可修改
    }

    public long totalAmount(List<Order> orders) {
        return orders.stream()
                .mapToLong(Order::amount)
                .reduce(0L, Long::sum);
    }
}
```

四处刻意的选择：

1. `Collectors.groupingBy` 带下游 `summingLong`，一次遍历同时完成分组与求和；
2. `toMap` 传了合并函数，因为同一客户可能有多笔订单——不传会抛 `IllegalStateException`；
3. `Optional.stream()` 让「可能为空」的输入直接进入管道，不需要先 `isPresent()` 再 `get()`；
4. `toList()` 返回不可修改列表，调用方无法反向修改内部状态。

### 13.3 版本演进与判断

回看这条主线：Java 8 给出 Lambda、函数式接口、方法引用、默认方法与 Stream；Java 9 补上接口私有方法、`takeWhile` / `dropWhile` / `Stream.ofNullable`；Java 10 给出 `var`；Java 11 让 `var` 可用于 lambda 形参并补上 `Optional.isEmpty`；Java 16 给出 `Stream.toList` 与 `mapMulti`；Java 22 允许未命名形参 `_`；Java 24 给出 `Gatherer`。

趋势是清楚的：**语言层面向「少写样板」推进，库层面向「把常见管道操作内建」推进**。判断一个新特性值不值得用，可以看三件事：它是否已转正（预览 API 需要 `--enable-preview`，不应进生产代码）、它是否改变了可读性（`var` 用错会降低可读性）、它是否带来新的语义负担（并行流的顺序与合并代价）。

## 本章小结

这一章可以收拢为四条主线：

1. **行为可以当值传**：Lambda 是 poly 表达式，类型由目标函数式接口决定；捕获的局部变量必须 effectively final；方法引用是已有方法的简写，重载由目标类型决定、且不能指定签名。实现上走 `LambdaMetafactory` 的脱糖 + `invokedynamic`，但这是实现方式而非语言保证。
2. **接口可以演进**：默认方法让接口加方法不破坏实现，规则是「类优先、接口冲突必须显式覆写、不能默认实现 `Object` 的方法」；静态与私有方法不被继承。
3. **集合处理可以声明式**：Stream 管道由源、中间操作、终端操作组成，中间操作惰性执行、只能消费一次；短路与有状态操作决定了并行是否划算；`Collectors` 负责把流收成集合，`toMap` 遇到重复键要靠合并函数。
4. **类型系统可以表达「可能没有」**：`Optional` 的官方定位是方法返回类型，`var` 把局部变量类型交给编译器推断，但两者都有明确的边界——`Optional` 不为 null 且未实现 `Serializable`，`var` 必须有初始化器、不能用于字段与形参。

面对一段用了这些特性的代码，可以按这个顺序提问：目标类型是什么、副作用在哪、是否有状态、并行是否划算、`Optional` 与 `var` 是否越过了各自的边界。

## 练习

1. 写一段代码验证 lambda 捕获的局部变量必须是 effectively final：先声明变量、在 lambda 中使用、再重新赋值，观察编译错误并说明原因。
2. 写一个 `@FunctionalInterface` 接口，先只留一个抽象方法，再加一个默认方法与一个静态方法，验证它仍是函数式接口；再加第二个抽象方法，观察编译错误。
3. 用 `Function.andThen` 与 `compose` 各组合一次同样的两个函数，打印结果并说明顺序为何不同。
4. 写一个 `sealed` 接口并尝试用 lambda 实现它，验证 SE 25 的函数式接口定义已经排除了 `sealed`。
5. 把一段 `for` 循环改写成 Stream 管道，再把管道里的 lambda 换成方法引用，比较两者的可读性。
6. 验证「中间操作是惰性的」：在 `filter` 里打印日志，观察终端操作之前是否有输出。
7. 构造一个无限流（`Stream.iterate`），分别用 `limit`、`findFirst`、`anyMatch` 取出有限结果，验证短路；再用 `sorted` 观察会发生什么。
8. 验证流只能消费一次：同一个 `Stream` 变量调用两次终端操作，记录抛出的异常类型。
9. 写一段代码对比 `peek` 与 `forEach`：在 `peek` 里打印，再接 `count()`，观察 `peek` 是否被执行，并对照 `Stream.count` 的 API Note 解释。
10. 用 `Collectors.toMap` 收集一个键会重复的列表，先不传合并函数观察异常，再传合并函数验证结果。
11. 分别用 `Collectors.toList()` 与 `Stream.toList()` 收集同一个流，尝试对结果 `add`，记录两者的差别。
12. 用 `groupingBy` 加下游收集器统计每个分组的数量与金额总和，验证只需一次遍历。
13. 写一个并行流示例，对比顺序流与并行流在「难拆分的源」（如 `LinkedList`）上的耗时，用 §8.2 的官方结论解释结果。
14. 用 `Gatherers.windowSliding` 处理一个整数列表，打印滑动窗口，与 `windowFixed` 的结果对比。
15. 写一个返回 `Optional` 的方法，分别用 `orElse`、`orElseGet`、`orElseThrow` 取值，并在 `orElse` 的实参里打印日志，验证求值时机。
16. 用 `Optional.stream()` 把「可能为空的单个元素」接进 Stream 管道，与先 `isPresent()` 再 `get()` 的写法对比。
17. 写一段代码验证 `var` 的三条编译错误：缺初始化器、`null` 初始化器、lambda 初始化器；再验证 `var list = new ArrayList<>();` 推断出的实际类型。
18. 用 `var` 改写一段代码，对照 LVTI 风格指南的 G3、G6、G7，指出哪些地方改写后反而更难读。
19. 验证接口静态方法不能通过实现类调用，并说明 §9.4.1 与 §8.4.8 的规定。
20. 查 JDK 25 的 preview 清单，确认 `Gatherer` 已转正、原始类型模式仍是预览，并说明两者在生产代码中的可用性差别。

---

> 本章由 Agent 按用户指派产出（`status: seed`），依据上述 JLS SE 25、Java SE 25 javadoc、OpenJDK JEP 与 Amber 官方指南整理，待用户审阅后自行调整状态。`var` 是否为关键字在 JEP 286、Oracle 语言指南与 JLS SE 25 §3.9 三处口径不同，已在 11.5 节并列写出；`Optional`「不得用作字段或参数」、Stream 是否线程安全、`orElse` 实参是否总求值等说法未在官方文档中找到，已按「官方口径 + 二手资料」分开表述。
