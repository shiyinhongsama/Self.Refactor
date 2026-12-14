---
uid: 2026-12-14-0002
title: Java 函数式编程与现代语言特性（面试题）
type: interview
domain: 面试
stack: java
topic: 语言基础/现代特性
status: seed
created: 2026-12-14
updated: 2026-12-14
source:
  - 用户指派：根据学习笔记《Java 函数式编程与现代语言特性》（后端/Java/Java基础/）生成面试题与标准答案，按 AGENTS.md §2.3 通道一、§3.5 目录镜像规则产出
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
  - https://docs.oracle.com/en/java/javase/25/docs/api/preview-list.html
  - https://docs.oracle.com/en/java/javase/25/language/local-variable-type-inference.html
  - https://openjdk.org/jeps/126
  - https://openjdk.org/jeps/107
  - https://openjdk.org/jeps/213
  - https://openjdk.org/jeps/286
  - https://openjdk.org/jeps/323
  - https://openjdk.org/jeps/456
  - https://openjdk.org/jeps/485
  - https://openjdk.org/jeps/302
  - https://openjdk.org/projects/amber/guides/lvti-style-guide
  - https://openjdk.org/projects/amber/guides/lvti-faq
  - https://www.oracle.com/java/technologies/java-se-support-roadmap.html
related:
  - "[[Java 函数式编程与现代语言特性]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Java 函数式编程与现代语言特性]]"
tags:
  - domain/面试
  - stack/java
  - type/interview
  - status/seed
---

# Java 函数式编程与现代语言特性（面试题）

配套学习笔记：[[Java 函数式编程与现代语言特性]]（covers 关系：本篇 → 学习笔记）。

使用方式：先脱稿回答，再对照标准答案；代码题先预测输出，再写最小程序验证。题目按学习笔记章节组织，追问用于模拟连环深入。「实战复盘」段由本人在真实面试后补充。答案以 JLS SE 25 与 Java SE 25 javadoc 为准，涉及版本差异的地方单独标注。

## 1 Lambda 表达式

**Q1. Lambda 有自己的类型吗？为什么 `var f = s -> s.length();` 编译不过？**

标准答案：没有。Lambda 是 poly 表达式，类型完全由上下文决定。JLS §15.27 规定，lambda 与目标类型 T 兼容的条件是：T 是函数式接口类型，且表达式与 T 推导出的 ground target type 的函数类型一致。`var` 需要从初始化器推出类型，而 lambda 在没有目标类型时无法定型，所以编译失败。写成 `Function<String, Integer> f = s -> s.length();` 就可以。

追问：同一个 lambda 能赋给不同的接口吗？——能，只要函数类型匹配。`() -> System.out.println("hi")` 可以赋给 `Runnable`（void-compatible），`() -> "hi"` 可以赋给 `Supplier<String>`（value-compatible）。决定类型的是目标接口，不是 lambda 本身。

**Q2. 为什么 lambda 捕获的局部变量必须是 effectively final？**

标准答案：规范原文是「lambda 中使用但未声明的任何局部变量、形参或异常形参，必须是 `final` 或 effectively final」。根源是 lambda 可能被存起来、在别的线程执行，捕获可变量会让语义无法保证。

追问：需要累积状态怎么办？——用 `AtomicInteger` 之类的显式并发结构，或把逻辑挪进有状态的对象里。不要指望编译器替你捕获一个可变的局部变量；也不要用数组 `int[] counter = {0}` 绕过检查——语法上可行，但把并发责任从编译器转给了你自己。

**Q3. lambda 和匿名类的 `this` 有什么不同？**

标准答案：规范写明「与匿名类声明中出现的代码不同，lambda 体中出现的名字以及 `this`、`super` 的含义与外围上下文相同」。也就是说 lambda 里的 `this` 指向**外围对象**，匿名类里的 `this` 指向**匿名类实例**。

追问：还有哪些规范层面的差异？——匿名类可以添加字段、额外方法、实例初始化块，可以声明类型参数；lambda 生成的类不覆写目标函数式接口的其它方法（`Object` 的方法除外），且 lambda 不能声明类型参数。规范还写明「不同 lambda 表达式产生的对象不必属于不同的类」。

**Q4. 「Lambda 不生成 class 文件」这句话对吗？**

标准答案：不对，至少不能当作语言保证。JLS §15.27.4 把类的分配与复用留给实现，只说不同 lambda 产生的对象不必属于不同的类。官方能核实的实现机制是 `LambdaMetafactory` 的 API Note：推荐的求值机制是把 lambda 体脱糖成一个方法，在调用点使用 `invokedynamic`，并返回实现目标类型的对象。

追问：那「同一个 lambda 反复创建只分配一次」能写进代码注释吗？——不能当作语言层面的承诺。它取决于实现细节，换实现或换 JIT 状态都可能变化。要强调的是 `invokedynamic` 让这个绑定可以延迟到运行时，而不是绑定一定只发生一次。

**Q5. lambda 的形参写法有哪几种？能不能混用？**

标准答案：三种——显式类型 `(String a, String b) -> ...`、推断类型 `(a, b) -> ...`、单个推断形参省略括号 `s -> ...`。JDK 11 起可以写 `var`（JEP 323），JDK 22 起可以写 `_` 表示未命名形参（JEP 456）。

追问：混用会怎样？——编译期错误。规范明确写：「如果一个 lambda 表达式同时声明了带显式类型的形参和带推断类型的形参，是编译期错误」。`(String a, b) -> ...` 这种写法不合法。

## 2 函数式接口

**Q6. 什么是函数式接口？SE 25 的定义有什么新变化？**

标准答案：JLS §9.8 的定义是「一个没有声明为 `sealed`、并且恰好只有一个抽象方法的接口（`Object` 的方法除外）」。SE 25 的新变化是把 `sealed` 接口排除在外。

追问：`Object` 的方法为什么不计入？——规范写明「函数式接口的定义排除了接口中同时也是 `Object` 的 public 方法的方法」。最典型的例子是 `Comparator` 声明了 `equals`，它仍然是函数式接口。默认方法与静态方法也不计入，因为它们有实现，不是抽象方法。

**Q7. `@FunctionalInterface` 是必须的吗？**

标准答案：不是。规范写明「无论是否标注 `@FunctionalInterface`，编译器都会把满足定义的接口当作函数式接口」。它的价值是把意图变成检查：标注了却不是函数式接口是编译期错误；后来有人加了第二个抽象方法，编译立刻失败。

追问：加了默认方法后标注还成立吗？——成立。规范说「因为默认方法有实现，它们不是抽象方法」，所以默认方法、静态方法、私有方法都不影响函数式接口的判定。

**Q8. `java.util.function` 的命名约定是什么？**

标准答案：包文档交代了四种基本形状——`Function`（T 到 R 的一元函数）、`Consumer`（T 到 void）、`Predicate`（T 到 boolean）、`Supplier`（产生 R 的零元函数）。原始类型特化用 `ToXxx` 前缀（如 `ToIntFunction`），类型参数按从左到右的顺序特化（如 `DoubleConsumer`、`ObjIntConsumer`）。

追问：九个基本接口分别是什么？——`Function<T,R>.apply(T)`、`BiFunction<T,U,R>.apply(T,U)`、`Consumer<T>.accept(T)`、`BiConsumer<T,U>.accept(T,U)`、`Supplier<T>.get()`、`Predicate<T>.test(T)`、`BiPredicate<T,U>.test(T,U)`，以及继承出来的 `UnaryOperator<T> extends Function<T,T>` 与 `BinaryOperator<T> extends BiFunction<T,T,T>`。全部 Since 1.8。

**Q9. `Function.andThen` 与 `compose` 的顺序差别是什么？**

标准答案：`andThen` 是「先对本函数求值，再对 `after` 函数求值」；`compose` 相反，是先执行 `before` 再执行本函数。写成代码就是 `f.andThen(g).apply(x) == g(f(x))`，`f.compose(g).apply(x) == f(g(x))`。

追问：`Predicate.and` 是短路的吗？——是。文档原文是「短路逻辑与——如果本谓词为 `false`，则 `other` 谓词不会被求值」。`or` 同理。`Predicate.not` 是静态方法，Since 11。

## 3 方法引用

**Q10. 方法引用有哪几种形式？**

标准答案：常见五类——静态方法 `Integer::parseInt`、绑定实例方法 `prefix::startsWith`、未绑定实例方法 `String::length`、构造器 `ArrayList::new`、数组构造器 `String[]::new`。JLS §15.13 的文法还有 `super::id` 与 `TypeName.super::id` 两种。

追问：数组构造器有什么限制？——数组类型必须是可具体化（reifiable）的。`int[]::new` 可以，`List<String>[]::new` 不行。

**Q11. `ReferenceType::id` 的重载解析为什么比较特殊？**

标准答案：规范写明会考虑 n 与 n-1 两种元数，「以考虑这种形式可能指向一个 `static` 方法，也可能指向一个实例方法」。所以 `String::length` 这种写法既能匹配接收一个参数的 `Function<String, Integer>`，也能匹配无参形式对应的实例方法场景。

追问：能指定要匹配的签名吗？——不能。规范原文是「无法指定要匹配的签名，例如 `Arrays::sort(int[])`」。重载完全由目标函数式接口决定，方法引用和 lambda 一样是 poly 表达式。

**Q12. `super::id` 有什么限制？**

标准答案：如果 E 是 `Object` 类或是一个接口，`super::id` 是编译期错误。`TypeName.super::id` 则要求 `TypeName` 是词法上的外围类或直接超接口。

追问：什么时候会想用 `TypeName.super::`？——在实现类里需要显式调用某个超接口的默认方法时。`InterfaceName.super.method()` 是 §9.4.1.1 规定的访问被覆写默认方法的唯一方式。

## 4 接口的默认方法、静态方法与私有方法

**Q13. 默认方法解决什么问题？冲突怎么解决？**

标准答案：默认方法让接口可以在不破坏既有实现的前提下演进——Java 8 能给 `Collection` 加 `stream()` 靠的就是它。冲突解决三条：类优先于接口（超类方法可覆写超接口方法）；接口之间签名 override-equivalent 时是编译期错误，必须在实现类里显式覆写；被覆写的默认方法用 `InterfaceName.super.method()` 显式调用。

追问：默认方法能覆写 `Object` 的方法吗？——不能。§9.4.1.2 明确规定「如果一个默认方法与 `Object` 类的某个非 `private` 方法 override-equivalent，是编译期错误」。所以接口不能用默认方法实现 `equals`、`hashCode`、`toString`。

**Q14. 接口的静态方法和私有方法能被继承吗？**

标准答案：不能。§9.4.1 写「接口不从其超接口继承 `private` 或 `static` 方法」，§8.4.8 写「类不从其超接口类型继承私有或静态方法」。因此接口静态方法只能 `InterfaceName.method()` 调用。

追问：接口私有方法有什么用？——在多个默认方法之间共享实现，避免把辅助逻辑暴露成 public API。接口方法声明可以同时含 `private` 与 `static`，两者都有方法体；私有接口方法是 Java 9 的 JEP 213。

## 5 Stream 管道

**Q15. Stream 管道由哪几部分组成？**

标准答案：包文档的定义是「一个流管道由一个源（如 `Collection`、数组、生成器函数或 I/O 通道）组成；后跟零个或多个中间操作，如 `Stream.filter` 或 `Stream.map`；以及一个终端操作，如 `Stream.forEach` 或 `Stream.reduce`」。

追问：没有终端操作会怎样？——什么都不会发生。中间操作是惰性的，没有终端操作就没有任何计算，也不会遍历源。

**Q16. 惰性求值具体是什么含义？**

标准答案：三句官方表述——「中间操作永远是惰性的」；「在管道的终端操作被执行之前，不会开始遍历管道的源」；「流是惰性的；只有当终端操作被发起时才会对源数据执行计算，并且源元素只按需被消费」。最后一句意味着它不只是「晚点执行」，还包括「只算用得到的部分」。

追问：能在 `filter` 里加日志验证吗？——能。声明完管道后先打印一行，再调用终端操作，会看到日志在终端操作之后才出现。

**Q17. 短路操作分哪两类？**

标准答案：包文档区分得清楚——中间操作是短路的，如果「面对无限输入时，它可能产生一个有限的流」；终端操作是短路的，如果「面对无限输入时，它可能在有限时间内终止」。`limit`、`takeWhile` 属于前者，`findFirst`、`anyMatch`、`allMatch`、`noneMatch`、`findAny` 属于后者。

追问：能举个无限流的例子吗？——`Stream.iterate(1, x -> x + 1).limit(10)` 能在有限时间内完成；去掉 `limit` 换成 `sorted()` 就会一直缓冲、无法终止。

**Q18. 有状态操作和无状态操作有什么区别？**

标准答案：包文档说「无状态操作（如 `filter` 和 `map`）不保留先前见过的元素的状态……有状态操作（如 `distinct` 和 `sorted`）在处理新元素时可能会结合先前见过的元素的状态」。

追问：对并行有什么影响？——包文档指出有状态操作「可能需要对数据做多趟处理，或需要缓冲大量数据」。这是并行流不一定更快的主要原因之一。

**Q19. encounter order 是什么？`unordered()` 有什么用？**

标准答案：流「可能有、也可能没有已定义的 encounter order」。`unordered()` 返回一个等价的无序流，包文档说它「可能提升某些有状态操作或终端操作的并行性能」。

追问：有序流上 `distinct` 和 `sorted` 稳定吗？——稳定。而 `limit` 在有序流上可能需要缓冲以保证顺序，这会削弱并行的收益（`Spliterator` 文档明确提到这一点）。

**Q20. 一个流能消费几次？**

标准答案：一次。`Stream` 文档写明「一个流只应被操作（调用中间或终端流操作）一次……如果流实现检测到流被复用，它可以抛 `IllegalStateException`」。已经 `close()` 之后再操作同样抛 `IllegalStateException`。

追问：需要复用怎么办？——把 `Supplier<Stream<T>>` 存起来每次 `get()` 新流，或者先把结果收集成集合再处理。不要指望复用同一个 `Stream` 变量。

**Q21. Stream 是线程安全的吗？**

标准答案：官方**没有断言** Stream 是否线程安全。最接近的两条官方表述是：`Spliterator` 文档说「spliterators 不预期是线程安全的」；`peek` 与 `forEach` 文档说「如果该操作修改共享状态，它有责任提供所需的同步」。所以答案是：不要假设它线程安全，并行流内部会自己处理，但你的行为参数里的共享状态要自己同步。

追问：包文档对副作用是什么态度？——明确不鼓励：「流操作的行为参数中的副作用通常是不被鼓励的，因为它们常常会在无意中违反无状态性要求，并带来其它线程安全隐患」。实现甚至可以整段省略某些操作（`forEach` 与 `forEachOrdered` 除外）。

## 6 Stream 的操作

**Q22. `peek` 能用来改状态吗？**

标准答案：不能。文档写明「这个方法的存在主要是为了支持调试」，并且在可以被优化掉的情况下「该操作不会被调用」。想改状态用 `map` 或 `forEach`。

追问：为什么说它可能被优化掉？——因为惰性 + 省略优化。如果中间操作的结果没被用到，实现可以整段跳过。典型例子是接 `count()`，见下一题。

**Q23. `stream.peek(System.out::println).count()` 会打印吗？**

标准答案：不一定。`Stream.count` 的 API Note 写明，实现可以直接从源计算出计数，「不会遍历任何源元素，也不会求值任何中间操作」。所以 `peek` 可能根本不执行。

追问：那 `filter` 之后的 `count()` 呢？——`filter` 改变了元素个数，计数无法直接从源得出，必须遍历。所以是否省略取决于管道是否可优化，不能靠「我加了 `peek`」来保证副作用发生。

**Q24. `forEach` 和 `forEachOrdered` 怎么选？**

标准答案：`forEach` 文档写明它「明确是非确定性的」，并行流上元素处理顺序不保证。需要顺序时用 `forEachOrdered`。

追问：为什么并行流的 `forEach` 更快？——因为它不需要跨线程保序，可以各自直接写出结果。代价就是顺序不确定。

**Q25. `Stream.toList()` 返回的列表能改吗？**

标准答案：不能。文档写明「返回的 `List` 是不可修改的；调用任何修改方法都会导致 `UnsupportedOperationException`」，并且「不保证实现类型或可序列化性」。

追问：它和 `Collectors.toList()` 有什么区别？——`Collectors.toList()` 文档说「对返回的 `List` 的类型、可变性、可序列化性或线程安全性不作保证」，也就是可能可改。两者 javadoc 都**没有**写明是否允许 null；只有 `Collectors.toUnmodifiableList`（Since 10）明确不允许 null 值、会抛 `NullPointerException`。

**Q26. `takeWhile` / `dropWhile` 与 `filter` 的区别是什么？**

标准答案：`filter` 无状态，对每个元素独立判定；`takeWhile` 有状态，一旦遇到第一个不满足条件的元素就停止（短路），`dropWhile` 则丢弃开头连续满足条件的那一段。两者都是 Since 9。

追问：`takeWhile` 是短路操作吗？——是。它「面对无限输入时可能产生一个有限的流」。但注意它是**有状态**的短路操作，与 `limit` 同类。

## 7 reduce 与 Collectors

**Q27. `reduce` 的两种形式分别适合什么场景？**

标准答案：带身份值的 `reduce(identity, op)` 直接得到结果值，适合归约到「空集合也有意义」的结果；不带身份值的 `reduce(op)` 返回 `Optional`，把「可能为空」交给类型表达。

追问：并行流上 `reduce` 有什么额外要求？——归约函数必须满足结合律，否则并行下的分治会得到不确定的结果。`identity` 还必须是归约的幺元。

**Q28. `Collectors.toMap` 遇到重复键会怎样？**

标准答案：文档写明「如果映射出的键包含重复（按 `Object.equals` 判定），在执行收集操作时会抛 `IllegalStateException`」。需要合并时用带合并函数的重载：`(a, b) -> a.amount() >= b.amount() ? a : b`。

追问：带合并函数的版本在并行流上正确吗？——正确，只要合并函数满足结合律。合并函数就是 `reduce` 里的二元操作，语义相同。

**Q29. `groupingBy` 与 `partitioningBy` 怎么选？**

标准答案：键的类型决定。`partitioningBy` 的键固定为 `Boolean`，只有两个桶，效率高于通用的 `groupingBy`；键是任意值时用 `groupingBy`。两者都支持传入下游收集器。

追问：分组时想同时统计数量和金额总和，要遍历几次？——一次。`groupingBy(Order::customerId, Collectors.summingLong(Order::amount))` 就是一次遍历。

**Q30. `Collectors` 里哪些方法是 Java 9 之后加的？**

标准答案：`filtering` 与 `flatMapping` 是 Since 9；`toUnmodifiableList` / `toUnmodifiableSet` / `toUnmodifiableMap` 是 Since 10（不允许 null 值，会抛 NPE）；`teeing` 是 Since 12。其余 `toList` / `toSet` / `toMap` / `groupingBy` / `partitioningBy` / `joining` / `counting` / `summingInt` / `averagingInt` / `mapping` / `collectingAndThen` / `reducing` 都是 Since 1.8。

追问：`teeing` 解决什么问题？——一次遍历产出两个结果，避免为了两个统计量把源遍历两遍。

## 8 并行流与 Spliterator

**Q31. `parallel()` 放在管道的哪个位置有区别吗？**

标准答案：没有。包文档写明「最近一次的顺序或并行模式设置，作用于整个流管道的执行」。所以 `stream.parallel().filter(...)` 与 `stream.filter(...).parallel()` 等价。

追问：`Collection.parallelStream()` 一定返回并行流吗？——不一定。文档原文是「返回一个可能并行的 `Stream`，以本集合为源；本方法允许返回一个顺序流」。`BaseStream.parallel()` 也写明「可能返回它自身」。

**Q32. 官方点名了哪些「并行反而更慢」的场景？**

标准答案：四类——有状态中间操作（需要多趟处理或大量缓冲）；`groupingBy` 之类的合并型收集器（合并步骤可能很昂贵，文档说「实际上可能适得其反」）；`limit()`（为保证顺序可能需要缓冲）；不可分割或分割极不均衡的 `Spliterator`（文档说「不太可能从并行中获益」，`trySplit` 的 API Note 还提到「平衡性的大幅偏差和/或过于低效的 `trySplit` 机制通常导致并行性能不佳」）。

追问：那并行什么时候值得用？——数据量大、源容易拆分（如 `ArrayList`、数组）、操作无状态或无需保序、收集器可以高效合并。反过来，小数据集、难拆分的源（如 `LinkedList`）、需要保序的 `limit` 都是反例。

**Q33. Spliterator 是什么？有哪些特征？**

标准答案：包文档一句话点明「spliterator 是 `Iterator` 的并行对应物……在最低层，所有流都由 spliterator 驱动」。特征有 `ORDERED`（定义了 encounter order）、`DISTINCT`（任意两个元素 `!x.equals(y)`）、`SIZED`（`estimateSize()` 返回精确计数）、`SUBSIZED`（`trySplit()` 得到的 spliterator 都是 `SIZED` 且 `SUBSIZED`）、`NONNULL`（源保证不为 null）、`IMMUTABLE`（源不能被结构性修改）、`CONCURRENT`（源可安全并发修改），另有 `SORTED`（可用 `getComparator()` 取出比较器）。

追问：为什么 `SUBSIZED` 对并行重要？——它保证拆分后每一片的大小也是精确的，任务切分与统计代价可以预估。`SIZED` 只保证自己准，`SUBSIZED` 保证拆出来的也准。

**Q34. 并发归约需要什么条件？**

标准答案：包文档给出三个条件：流是并行的、收集器具有 `CONCURRENT` 特征，并且流是无序的或收集器具有 `UNORDERED` 特征。缺任何一条，合并阶段都要自己处理同步。

追问：普通 `groupingBy` 满足吗？——不满足。它不是 `CONCURRENT`，并行时每个线程各建一个 `Map` 再合并，这正是 Q32 里说的「合并步骤可能很昂贵」。

## 9 Gatherer

**Q35. `Gatherer` 是哪个版本转正的？解决什么问题？**

标准答案：JDK 24 转正（JEP 485，`Gatherer`、`Gatherers`、`Stream.gather` 均标注 Since 24，Java SE 25 的 preview 清单里不包含它们）。它让开发者可以自己定义中间操作，填补内置中间操作覆盖不到的空缺。

追问：它由哪四个函数组成？——官方描述是「创建一个新的、可能可变的状态（`initializer()`）；整合一个新的输入元素（`integrator()`）；把两个状态合并成一个（`combiner()`）；执行一个可选的收尾动作（`finisher()`）」。`Integrator` 的职责是接收元素并处理，可选地使用提供的状态，并可选地向下游发送增量结果。

**Q36. Java 25 的 `Gatherers` 有哪些内置实现？**

标准答案：五个——`windowFixed`、`windowSliding`、`fold`、`scan`、`mapConcurrent`。其中 `mapConcurrent` 使用虚拟线程，并保持流的顺序。

追问：`windowLeading` 和 `windowTrailing` 存在吗？——在 Java 25 的 javadoc 中**不存在**。它们的预览历史只见于二手资料，不能当作事实。

**Q37. `flatMap`、`mapMulti`、`gather` 三者怎么选？**

标准答案：`flatMap` 把一个元素展开成零个或多个，但每个元素都要先包成 `Stream`，展开数量很少时开销明显；`mapMulti`（Since 16）改成由调用方直接向下游 `accept`，省掉中间流的分配；`gather` 更进一步，允许自定义操作带状态，这是前三者都做不到的。

追问：给个 `gather` 才做得到的例子？——定长窗口、滑动窗口、累计扫描这类需要跨元素保留状态的变换。`Gatherers.windowFixed(2)`、`windowSliding`、`scan` 都是这类。

## 10 Optional

**Q38. `Optional` 的设计意图是什么？官方口径说到哪一步？**

标准答案：API Note 原文是「`Optional` 主要用作方法返回类型——在明显需要表示『没有结果』、且使用 `null` 很可能导致错误的场合。一个类型为 `Optional` 的变量本身永远不应为 `null`；它应始终指向一个 `Optional` 实例」。官方能核实的只有这两点。

追问：那「不要把 `Optional` 用作字段或参数」呢？——Java 25 的 javadoc **没有**这句话。它出自 Brian Goetz 的邮件列表与《Java 8 实战》等二手资料。回答时应当说明这是社区约定而非官方规范。

**Q39. `Optional` 是值类型吗？能序列化吗？**

标准答案：它是 value-based class——文档写明「应把相等的实例视为可互换，且不应把实例用于同步」。它**没有实现 `Serializable`**（类声明为 `public final class Optional<T> extends Object`）。

追问：`equals` 的判定规则是什么？——要求「对方也是一个 `Optional`，并且两者都没有值，或者两者的值通过 `equals()` 相等」。`hashCode` 是「有值时返回该值的哈希码，否则返回 `0`」；`toString` 的格式「未指定，可能因实现与版本而异」，所以不要依赖它做断言或解析。

**Q40. `orElse` 与 `orElseGet` 的差别是什么？`orElse` 的实参一定求值吗？**

标准答案：`orElse(other)`「如果有值则返回该值，否则返回 `other`」（`other` 可以为 `null`）；`orElseGet(supplier)`「否则返回由供给函数产生的结果」。关于「`orElse` 的实参是否总是求值」——**javadoc 没有明说**，只能由签名推断：参数是值，调用时必然已经求值；参数是函数，只在无值时才调用。

追问：什么时候这个差别要紧？——实参开销大或有副作用时。`opt.orElse(expensiveDefault())` 无论有没有值都会执行 `expensiveDefault()`；需要惰性求值就用 `orElseGet`。

**Q41. `get()` 还能用吗？**

标准答案：能用但不推荐。文档写明「本方法的首选替代是 `orElseThrow()`」，无值时抛 `NoSuchElementException`。无参的 `orElseThrow()` 是 Since 10。

追问：`Optional` 各方法的 since 版本怎么记？——1.8：of / ofNullable / empty / get / map / flatMap / filter / ifPresent / orElse / orElseGet / orElseThrow(Supplier) / equals / hashCode / toString；9：ifPresentOrElse / or / stream；10：无参 `orElseThrow()`；11：`isEmpty`。注意 `Optional.ofNullable` 是 1.8，`Stream.ofNullable` 才是 9。

**Q42. `Optional.stream()` 有什么价值？**

标准答案：它让「可能为空的单个元素」无缝接入流管道——有值时产生一个元素的流，无值时产生空流，因此不需要额外的判空分支。

追问：不用它的话要写多少？——`if (order.isPresent()) { ... }` 加 `get()`，或者 `order.map(...).orElse(...)` 之后再接流。前者把流管道打断成两段，后者需要额外包一层。

## 11 var

**Q43. `var` 能用在哪些位置？不能用在哪些位置？**

标准答案：可用——块内局部声明、基本 `for` 头、增强 `for` 头、try-with-resources 资源说明、模式。不可用——字段、方法形参、构造器形参、方法返回类型、catch 形参。JEP 286 原文是「它不适用于方法形参、构造器形参、方法返回类型、字段、catch 形参，或任何其它种类的变量声明」。catch 形参在语法上就做不到：`CatchFormalParameter` 的产生式里没有 `LocalVariableType`，`var` 无处可放。

追问：`var` 用在 try-with-resources 是哪个版本？——**Java 10** 就已可用（JLS SE 10 §3.9 已把 §14.20.3 列为 `var` 的合法位置）。而 lambda 形参的 `var` 是 **Java 11**（JEP 323）。这两个版本常被记混。

**Q44. `var` 有哪些编译期错误？**

标准答案：§14.4 与 §14.4.1 规定——列出了多于一个 `VariableDeclarator`；`VariableDeclaratorId` 带方括号对；缺少初始化器；初始化器是数组初始化器；初始化器中引用了该变量本身；初始化器是 null 类型（`var g = null;`）；初始化器是 lambda 或方法引用（poly 表达式无法定型）。

追问：为什么 lambda 作初始化器不行？——因为 lambda 是 poly 表达式，类型完全由目标类型决定，而 `var` 恰恰是要从初始化器推出类型。两边互相等对方先给答案。

**Q45. `var list = new ArrayList<>();` 推断成什么类型？**

标准答案：`ArrayList<Object>`。LVTI FAQ 明确写了这一点。风格指南 G6 也警告「与菱形操作符或泛型方法一起用 `var` 时要小心」，并给出反例 `// DANGEROUS: infers as PriorityQueue<Object>`。

追问：`var d = new Object() {};` 呢？——推断为匿名类类型。JLS §14.4.1 的例子就是 `var d = new Object() {}; // d has the type of the anonymous class`。这可以让匿名类上定义的额外方法被直接调用，代价是类型无法命名、难以重构。

**Q46. `var` 是关键字吗？**

标准答案：官方文档自身口径不一致，应当并列说明——JEP 286 与 Oracle SE 25 语言指南说「标识符 `var` 不是关键字；它是一个保留类型名」；JLS SE 10 §3.9 说「`var` 不是关键字，而是一个在局部变量声明的类型位置上具有特殊含义的标识符」；而 JLS SE 25 §3.9 已把它归入 `ContextualKeyword`，并说明「对于 `var`，当它在 `LocalVariableType`（§14.4）或 `LambdaParameterType`（§15.27.1）中作为终结符被识别时」。

追问：所以该怎么答？——说明 SE 25 的规范里它已是上下文关键字，但语言指南与 JEP 仍沿用「保留类型名」的说法。只引其中一处会给出不完整的答案。

**Q47. 官方对 `var` 的使用有什么风格建议？**

标准答案：LVTI 风格指南（Stuart Marks）的总原则是「没有一条包罗万象的规则规定它什么时候该用、什么时候不该用」。可操作的条目有：P1 读代码比写代码更重要；P3 代码的可读性不应依赖 IDE；G1 起能提供有用信息的变量名；G2 最小化作用域；G3 当初始化器已经向读者提供了足够信息时考虑 `var`（推荐 `var outputStream = new ByteArrayOutputStream();`）；G5 对局部变量不必太在意「面向接口编程」；G6 与菱形操作符或泛型方法一起用时要小心；G7 与字面量一起用时要小心（`var flags = 0;` 全部推断成 `int`）。

追问：FAQ 怎么总结使用频率？——「合理地相当频繁地使用 `var` 是可以的，但不要用于大多数局部变量声明。」Oracle SE 25 语言指南的措辞是「凭判断力使用这个特性；关于何时该用、何时不该用，没有严格规则」。

## 12 版本坐标与衔接

**Q48. Lambda、方法引用、默认方法分别对应哪个 JEP？**

标准答案：JEP 126「Lambda Expressions & Virtual Extension Methods」（Release 8）同时覆盖 lambda、方法引用、增强类型推断与默认方法（规范里叫 virtual extension methods）。Stream API 对应 JEP 107「Bulk Data Operations for Collections」与 JEP 109「Enhance Core Libraries with Lambda」。

追问：常被记错的 JEP 有哪些？——JEP 101 是「Generalized Target-Type Inference」，**不是**默认方法；`Optional` 没有专属 JEP（它的 `@since` 是 1.8）；JEP 302「Lambda Leftovers」仍是 Candidate 状态，没有 Release 字段。

**Q49. 给一份 Java 8 之后这条主线的版本坐标。**

标准答案：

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
| Stream Gatherers | 485 | **24** |
| 原始类型模式 | 455 → 488 → 507 → 530 → 532 | 23–27，**始终是预览** |

追问：两个容易答错的点？——JEP 485 是 **JDK 24** 转正，不是 25；原始类型模式从 JEP 455 到 532 连续五次预览，截至 JDK 27 仍需 `--enable-preview`，不应进生产代码。

**Q50. 当前最新的 LTS 是哪个？下一条 LTS 是什么时候？**

标准答案：最新 LTS 是 JDK 25（2025 年 9 月 16 日 GA）。JDK 26（2026 年 3 月 17 日）与 JDK 27（2026 年 9 月 15 日）都是非 LTS。Oracle 的支持路线图写明 LTS 为 Java SE 8、11、17、21、25，并计划每两年一个 LTS，下一个计划中的 LTS 是 2027 年 9 月的 Java 29。

追问：JDK 25/26/27 有本主题的新特性吗？——没有 Lambda / Stream / Optional / `var` 的专项 JEP，只有原始类型模式的连续预览（507 / 530 / 532）。

**Q51. 面试时该怎么答「这个特性是哪个版本加的」这类问题？**

标准答案：给三层信息——JEP 编号、Release 版本、是否已转正。举例：「Stream Gatherers 是 JEP 485，JDK 24 转正，Java 25 的 preview 清单里已经没有它」。对预览特性要主动说明需要 `--enable-preview`，并说明它不应进生产代码。

追问：如果只记得「大概 Java 25」怎么办？——说「我记得是 24 或 25 附近，确切版本需要查 JEP 页面」，不要编。版本坐标是可核验的事实，答错比答不知道更糟。

## 实战复盘

> 本段由本人在真实面试后补充：记录被问到的题目、当时答不上来的点、以及需要回到学习笔记补强的位置。

（暂无。）
