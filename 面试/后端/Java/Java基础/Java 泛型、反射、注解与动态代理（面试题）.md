---
uid: 2026-12-25-0004
title: Java 泛型、反射、注解与动态代理（面试题）
type: interview
domain: 面试
stack: java
topic: Java基础/泛型与反射
status: seed
created: 2026-12-25
updated: 2026-12-25
source:
  - "用户指派：根据学习笔记《Java 泛型、反射、注解与动态代理》生成配套面试题（AGENTS.md §2.3 通道一、§3.5）；实战复盘与答不上来的点由用户后续补充"
  - "https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html"
  - "https://docs.oracle.com/javase/specs/jls/se25/html/jls-9.html"
  - "https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-4.html"
  - "https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/reflect/AccessibleObject.html"
  - "https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/reflect/Proxy.html"
  - "https://docs.oracle.com/javase/tutorial/java/generics/restrictions.html"
  - "https://docs.spring.io/spring-framework/reference/core/aop/proxying.html"
  - "https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/generics-as-qualifiers.html"
  - "本机实测：OpenJDK 25.0.4.1 与 ByteBuddy 1.18.17，关键结果见配套学习笔记"
related:
  - "[[Java 泛型、反射、注解与动态代理]]"
  - "[[Java 面向对象核心机制（面试题）]]"
  - "[[Spring 核心机制：IoC、AOP 与事务（面试题）]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Java 泛型、反射、注解与动态代理]]"
tags:
  - domain/面试
  - stack/java
  - type/interview
  - status/seed
---

# Java 泛型、反射、注解与动态代理（面试题）

配套学习笔记：[[Java 泛型、反射、注解与动态代理]]（`后端/Java/Java基础/`）。本篇按学习笔记的章节镜像组织，共 80 题，每题给标准答案与递进追问。基准环境 OpenJDK 25.0.4.1、ByteBuddy 1.18.17、Spring Framework 文档 7.1.1。实战复盘与「答不上来的点」由用户后续补充。

## 1 泛型基础与类型系统

### Q1 Java 为什么要引入泛型？解决了什么问题？

**标准答案**：Java 5 之前集合只持有 `Object`，取值要强转，类型错误被推迟到运行时且离出错位置很远。泛型让编译器在编译期检查元素类型，并在读取处自动插入 `checkcast`，把错误前移到编译期。本机验证 `names.add(2)` 直接编译错误，`names.get(0)` 不需要手写强转。

**追问**：泛型是运行时机制还是编译期机制？——编译期机制。运行期只有一个 `ArrayList` 类，`List<String>` 与 `List<Integer>` 实例的 `getClass()` 相同。

### Q2 为什么 Java 的泛型用擦除实现，而不是像 C++ 模板或 C 那样具化？

**标准答案**：JLS 4.7 称这是「最关键也最有争议的设计决定」。目标是迁移兼容：让既有非泛型代码逐步用上泛型，而不要求独立开发的模块同时改动。代价是泛型类型系统无法做到完整且健全的具化，所以不能 `new T()`、不能 `instanceof List<String>`、不能创建泛型数组。

**追问**：迁移兼容和平台兼容有什么区别？——平台兼容要求二进制层面完全不变，无法让一个无处不在的新特性落地；迁移兼容允许旧代码继续与泛型库交互，原生类型就是为此留的口子。

### Q3 泛型的不变性是什么意思？`List<Integer>` 能赋给 `List<Number>` 吗？

**标准答案**：不能。JLS 4.10.2 的直接超类型规则：`C<T>` 的直接超类型包括 `C<S>`，要求 `T <= S`；没有通配符时包含关系退化为类型相同，所以 `List<Integer>` 与 `List<Number>` 没有子类型关系。数组则是协变的，`Integer[]` 可赋给 `Number[]`，存 `String` 会在运行时抛 `ArrayStoreException`（本机实测）；泛型选择不变正是为了把这类错误挡回编译期。

**追问**：`C<String>` 是原生类型 `C` 的子类型吗？——是，JLS 4.10.2 明确，这是为迁移兼容留的口子。

### Q4 `? extends T` 和 `? super T` 的区别？什么是 PECS？

**标准答案**：`? extends Number` 是协变，能读出 `Number`，写只能写 `null`（本机实测 `add(null)` 成功、其他编译错误）；`? super Integer` 是逆变，能写 `Integer` 及其子类，读出来只能当 `Object`。PECS：生产者（从中读）用 extends，消费者（往里写）用 super。典型例子是 `Collections.addAll(Collection<? super T> c, T... elements)`。

**追问**：`Collections.copy(List<? super T> dest, List<? extends T> src)` 为什么这样设计？——dest 只写所以 super，src 只读所以 extends；否则 `copy(new ArrayList<Number>(), new ArrayList<Integer>())` 无法通过编译。

### Q5 `List<?>` 为什么不能 `add`？怎么解决？

**标准答案**：`?` 是未知类型，编译器无法保证写入元素类型兼容，所以除 `null` 外都不允许。解决方法是捕获转换（JLS 5.1.10）：把 `List<?>` 传给泛型辅助方法 `<E> void helper(List<E> list)`，编译器在调用时把 `?` 捕获成新鲜的类型变量 `E`，就能 set 与 get。`Collections.swap` 就是这样实现的，本机对 `List<?>` 调 swap 成功。

**追问**：为什么不直接在 `swap(List<?> list, int i, int j)` 里写 `list.set(i, list.set(j, list.get(i)))`？——`list.get(i)` 的静态类型是 `Object`，`set` 需要的是捕获类型，编译器拒绝。

### Q6 类型参数的上界怎么写？多重上界有什么规则？

**标准答案**：`<T extends Bound>`；多重上界用 `&`，如 `<T extends CharSequence & Comparable<T>>`。类或类型变量只能放第一个位置，接口放后面；各上界擦除后必须两两不同；类型变量的擦除是最左侧上界的擦除（JLS 4.6），无上界时擦成 `Object`。

**追问**：`<T extends Comparable<T>>` 这种递归上界有什么用？——要求 T 的实例只能与同类型比较，`TreeSet<T>`、`max(Collection<T>)` 都靠它；本机反射读到的上界是 `[CharSequence, Comparable<T>]`。

### Q7 泛型方法怎么声明？类型推断是怎么发生的？

**标准答案**：类型参数写在返回类型之前，如 `<U extends Number & Runnable> U genericMethod(...)`，作用域只覆盖该方法。Java 8 起推断有目标类型阶段，`List<String> l = Collections.emptyList()` 能推出 `String`；菱形 `new ArrayList<>()` 靠目标类型补齐；必要时用 `Repo.<Long>genericMethod(...)` 显式指定。

**追问**：`var list = new ArrayList<>();` 推断出什么？——没有目标类型可参考，推断结果是 `ArrayList<Object>`，不会根据后面的 `add` 推断。

### Q8 什么是可具化类型？哪些类型可具化？

**标准答案**：运行期信息完整的类型。JLS 4.7 列六类：非泛型类或接口；所有实参都是无界通配符的参数化类型（`List<?>`）；原生类型；基本类型；元素类型可具化的数组；各段都可具化的嵌套类型。交叉类型不可具化。只有可具化类型才能用于 `instanceof`。

**追问**：`X<?>.Y<?>` 可具化吗？`X<?>.Y<String>` 呢？——前者可具化（每段都可具化），后者不可（`Y<String>` 不可具化）。

## 2 类型擦除、桥接方法与堆污染

### Q9 类型擦除的具体规则是什么？

**标准答案**：JLS 4.6：参数化类型 `G<T1,...,Tn>` 擦成 `G`；嵌套类型 `T.C` 擦成「T 的擦除.C」；数组 `T[]` 擦成「T 的擦除[]」；类型变量擦成最左侧上界的擦除；其他类型不变。方法签名的擦除只擦形参类型，签名本身不含返回类型（JLS 8.4.2）。

**追问**：`<T extends Number> T pick(T a, T b)` 擦除后描述符是什么？——`pick(Number, Number)` 返回 `Number`；调用方插入 `checkcast` 转到具体类型。

### Q10 什么是桥接方法？为什么需要它？

**标准答案**：子类覆写父类泛型方法时，两边擦除后的描述符不同（`setData(Integer)` 与 `setData(Object)`），不构成覆写。javac 在子类里合成一个 `setData(Object)`，带 `ACC_BRIDGE | ACC_SYNTHETIC` 标志，内部 `checkcast Integer` 后调用真正的 `setData(Integer)`。本机 javap 看到 `flags: (0x1041) ACC_PUBLIC, ACC_BRIDGE, ACC_SYNTHETIC`，以及 `checkcast Integer`、`invokevirtual setData(Integer)`。

**追问**：用原生类型 `Node rawNode = mn; rawNode.setData("str")` 会怎样？——进桥接方法，在 checkcast 处抛 `ClassCastException`，栈顶是 `MyNode.setData(GenLab.java:12)`，第 12 行是类声明行而不是任何真实语句（LineNumberTable 把桥接方法归到类头）。

### Q11 泛型信息在运行期完全丢失了吗？

**标准答案**：没有。描述符被擦除，但 javac 把泛型签名写进 `Signature` 属性（JVMS 4.7.9），`Field.getGenericType()`、`Class.getGenericSuperclass()`、`Method.getGenericReturnType()` 能读到。只有静态声明处才有（字段、方法签名、泛型父类），`new ArrayList<String>()` 创建的对象本身不携带 `String`，所以 `l1.getClass() == l2.getClass()` 为 true。

**追问**：HotSpot 什么时候检查 Signature 属性的格式？——不在类加载或链接时检查，由暴露泛型签名的类库方法在使用时解析（JVMS 4.7.9 原文）。

### Q12 什么是堆污染？举两个例子。

**标准答案**：参数化类型的变量引用了不属于该类型参数的对象。例一：`List raw = strs; raw.add(42);` 之后 `strs.get(2)` 在编译器插入的 checkcast 处抛 `ClassCastException`（本机实测）。例二（Oracle 教程）：`faultyMethod(List<String>... l)` 里 `Object[] arr = l; arr[0] = Arrays.asList(42); String s = l[0].get(0);`，因为 `List<String>...` 擦成 `Object[]`，写入不被拦住，读取时才失败。

**追问**：怎么避免？——保证编译时没有 unchecked 警告（教程结论），不用原生类型，用 `@SafeVarargs` 前确认方法体不会把泛型数组暴露或写入。

### Q13 `@SafeVarargs` 和 `@SuppressWarnings("unchecked")` 的区别？

**标准答案**：JLS 9.6.4.7：`@SafeVarargs` 是程序员断言「方法体不会错误处理可变参数」，抑制声明处**和调用处**的 unchecked 警告（非局部效果）；`@SuppressWarnings("unchecked")` 只抑制声明处（局部效果）。`@SafeVarargs` 只能标在 static、final 或 private 的可变参数方法或构造器上，标在固定参数方法或可被覆写的方法上是编译错误。

**追问**：为什么限制在这几种？——注解继承只对类生效，方法、接口、构造器都不继承；static / final / private / 构造器恰好都是不会被覆写的场合，不会出现「父类标了、子类覆写后失效」。

### Q14 泛型有哪些限制？

**标准答案**：七条：不能用基本类型作类型实参（要装箱）；不能 `new T()`；不能声明 `static T` 字段（static 字段被所有参数化实例共享）；不能对参数化类型用 instanceof、通常不能强转（`instanceof ArrayList<?>` 合法，`(ArrayList<String>) list` 当编译器确信类型参数合法时可以）；不能创建泛型数组（否则 `ArrayStoreException` 失效）；不能 `catch (T e)`、泛型类不能继承 `Throwable`，但 `throws T` 可以；擦除后签名相同的方法不能重载。

**追问**：不能 `new T()` 时怎么创建 T 的实例？——传入 `Class<T>` 后 `cls.getDeclaredConstructor().newInstance()`，这正是依赖注入容器和序列化框架的做法。

### Q15 什么是原生类型？用它会有什么后果？

**标准答案**：JLS 4.8：把参数化类型的擦除当类型用，如 `List list`。它的成员类型按擦除处理（构造器、实例方法、非 static 字段的类型擦成上界；static 成员与继承自非泛型超类型的成员不擦除），对成员的调用产生 unchecked 警告，且可能把堆污染带进泛型代码。

**追问**：`C<String>` 与原生类型 `C` 之间是什么关系？——`C<String>` 是 `C` 的子类型，所以泛型实例可以赋给原生引用，反过来要 unchecked 转换。

### Q16 `instanceof` 和强转对泛型类型有什么规定？

**标准答案**：`x instanceof List<String>` 编译错误，`x instanceof List<?>` 合法（instanceof 要求可具化类型）。强转：通常不能转成参数化类型，`List<Number> ln = (List<Number>) li` 编译错误；但编译器知道类型参数总合法时允许，如 `ArrayList<String> l2 = (ArrayList<String>) l1`（教程原例）。

**追问**：`Object o = list; List<String> s = (List<String>) o;` 呢？——通过但给 unchecked 警告，运行时不会检查类型实参，错误推迟到读取处的 checkcast。

## 3 反射 API 与访问控制

### Q17 `getMethod` 与 `getDeclaredMethod`、`getField` 与 `getDeclaredField` 的区别？

**标准答案**：`getXxx` 找本类及父类的 public 成员；`getDeclaredXxx` 只找本类声明的成员，含 private，不含继承。本机：`getMethod("inheritedPub")` 返回声明类为 Base 的方法，`getDeclaredMethod("inheritedPub")` 抛 `NoSuchMethodException`；`getDeclaredMethods` 能找到 private 的 `secret`。

**追问**：想拿到父类的 private 方法怎么办？——沿 `getSuperclass()` 逐层 `getDeclaredMethod`。

### Q18 `Class.forName` 和 `Class.class` 字面量有什么区别？

**标准答案**：字面量在编译期解析，只加载不初始化；`Class.forName(String)` 在运行期按二进制名查找并**初始化**类（执行静态初始化块），找不到抛 `ClassNotFoundException`。`ClassLoader.loadClass` 只加载不初始化。

**追问**：JDBC 为什么要 `Class.forName("com.mysql.cj.jdbc.Driver")`？——为了触发驱动类的静态初始化块向 `DriverManager` 注册自己。

### Q19 `Method.invoke` 抛出的异常怎么处理？

**标准答案**：目标方法抛出的任何异常被包进 `InvocationTargetException`，用 `getCause()` 取原始异常；反射自身的错误直接抛：`NoSuchMethodException`、`IllegalAccessException`、`IllegalArgumentException`（参数不匹配）。本机 `boom.invoke(s)` 捕获到 `InvocationTargetException`，cause 是 `IllegalStateException`。

**追问**：为什么要包装而不直接抛？——`invoke` 的签名只声明 `throws IllegalAccessException, InvocationTargetException`，编译期无法知道目标方法会抛什么受检异常。

### Q20 `setAccessible(true)` 的允许条件是什么？

**标准答案**：JDK 25 `AccessibleObject` 文档，满足其一：调用方与声明类同模块；成员与类都 public 且包对调用模块 exported；`protected static` 且调用方是子类；包对调用模块 open。不满足抛 `InaccessibleObjectException`（Java 9 起）。

**追问**：`trySetAccessible()` 和 `setAccessible(true)` 的区别？——前者失败返回 `false` 不抛异常（Java 9 起），适合「能访问就访问」的可选路径；本机对 `String.value` 调用返回 false。

### Q21 `isAccessible()` 为什么被废弃？应该用什么？

**标准答案**：它只返回 accessible 标志（默认 false），对 public 成员也返回 false，名字有误导性。本机：public 字段 `isAccessible()=false` 但 `canAccess(obj)=true`。应改用 `canAccess(Object obj)`（实例成员传实例，static 成员与构造器传 null）。

**追问**：`setAccessible(true)` 后 public 成员的 `canAccess` 会变吗？——仍然是 true，`canAccess` 回答的是「当前能否访问」，不是「是否被显式放开」。

### Q22 `setAccessible(true)` 能修改 `final` 字段吗？

**标准答案**：只能读不能写：任何 `static final`、hidden class 的 final、record 的 final 字段，`Field.set` 抛 `IllegalAccessException`（本机 `static final 写入抛 IllegalAccessException`、`record 字段写入抛 IllegalAccessException: Can not set final int field`）。普通实例 final 字段不在禁止列表里，本机可写成功。

**追问**：`public static final String CONST = "x"` 反射改了之后为什么读到的还是旧值？——常量变量（JLS 4.12.4）被编译器内联到读取处，改字段不影响已内联的字节码。

### Q23 模块系统里 `exports` 和 `opens` 的区别？`--add-opens` 是干什么的？

**标准答案**：exports 让其他模块能访问 public 成员（编译与普通调用）；opens 才允许深度反射（private、`setAccessible`）。未命名模块的所有包默认 open，所以类路径代码反射自己总是成功；但 `java.base` 的 `java.lang` 不 open 给未命名模块，本机 `String.class.getDeclaredField("value").setAccessible(true)` 抛 `InaccessibleObjectException`。`--add-opens java.base/java.lang=ALL-UNNAMED` 用来在启动时把包打开给未命名模块，是测试框架、Mockito、Spring 在 JDK 9+ 常见的启动参数。

**追问**：`--illegal-access=permit` 还能用吗？——不能，JDK 17 起移除，本机 JDK 25 输出「Ignoring option --illegal-access=permit; support was removed in 17.0」。

### Q24 反射的性能开销来自哪里？怎么优化？

**标准答案**：每次调用要做访问检查、参数装箱、方法查找。本机粗测 20M 次：直接调用 1.2 ns/op，`Method.invoke` 6.1 ns/op，缓存的 `MethodHandle.invokeExact` 3.2 ns/op（非 JMH，只看量级）。优化：缓存 Method / Field 对象、提前 `setAccessible`、热路径用 `MethodHandle` 或 `LambdaMetafactory`，或在编译期生成代码。

**追问**：为什么 `MethodHandle` 更快？——访问检查在创建句柄时做一次，之后 `invoke` / `invokeExact` 不再检查，JIT 可以把句柄调用当普通调用内联。

## 4 MethodHandle 与运行期泛型信息

### Q25 `MethodHandles.Lookup` 的权限是怎么定的？

**标准答案**：Lookup 携带 `lookupClass`（以谁的身份访问）和 `lookupModes`（`PUBLIC=1`、`PRIVATE=2`、`PROTECTED=4`、`PACKAGE=8`、`MODULE=16`、`UNCONDITIONAL=32`）。`MethodHandles.lookup()` 在哪个类里调用就拥有该类的全部权限；`lookup.in(otherClass)` 收缩权限：跨 nest 丢 PRIVATE、跨包丢 PACKAGE、跨模块丢 MODULE，只能降不能升。本机 `lookup.in(String.class)` 后 `lookupModes=1`，只剩 PUBLIC。

**追问**：`privateLookupIn(target, lookup)` 的条件？——源 lookup 要同时有 MODULE 与 PRIVATE，且目标包对调用模块 open；对 `java.base` 的 `String` 本机抛 `IllegalAccessException`。

### Q26 `Method.invoke` 和 `MethodHandle.invokeExact` 有什么区别？

**标准答案**：检查时机：Method 每次调用都做访问检查与参数装箱；MethodHandle 在创建时检查，调用时不再检查。类型约束：`invokeExact` 要求实参与返回类型与句柄的 MethodType 完全一致，否则 `WrongMethodTypeException`；`invoke` 允许宽松转换。异常：MethodHandle 直接抛目标异常，不包 `InvocationTargetException`。

**追问**：怎么拿到一个 MethodHandle？——`lookup.findVirtual(Sub.class, "add", MethodType.methodType(int.class, int.class, int.class)).bindTo(s)`；本机 type 是 `(int,int)int`。

### Q27 `Field.getType()` 和 `Field.getGenericType()` 的区别？

**标准答案**：`getType()` 返回擦除后的 Class；`getGenericType()` 返回 Type，运行期可能是 Class、ParameterizedType、TypeVariable、WildcardType、GenericArrayType 五种。本机 `List<T> items` 字段：`getType()` 是 `interface java.util.List`，`getGenericType()` 是 `java.util.List<T>`（ParameterizedTypeImpl）。

**追问**：`List<String>[][] matrix` 字段的 getGenericType 是什么？——GenericArrayType，toString 是 `java.util.List<java.lang.String>[][]`，需要递归处理。

### Q28 `ParameterizedType` 能读出什么？

**标准答案**：`getRawType()` 得到原始类型，`getActualTypeArguments()` 得到类型实参数组（每个元素仍是 Type，可能是 Class、TypeVariable、WildcardType、ParameterizedType），`getOwnerType()` 用于嵌套类的外部类型。本机：`rawType=interface java.util.List`，`actualTypeArguments[0]=T`。

**追问**：`TypeVariable` 能读出什么？——`getName()`、`getBounds()`（上界数组）、`getGenericDeclaration()`（声明它的类、方法或构造器）；本机读到 `[CharSequence, Comparable<T>]`。

### Q29 `getGenericSuperclass()` 有什么用？什么时候返回普通 Class？

**标准答案**：读类的泛型父类签名。`new ArrayList<String>().getClass().getGenericSuperclass()` 返回 `AbstractList<E>`；没有泛型父类时返回普通 Class（`Object`）。典型用途是读子类声明携带的类型实参，如 `class StringList extends ArrayList<String>` 的父类签名是 `ArrayList<String>`（本机读到）。

**追问**：为什么 `ArrayList<String>` 实例读不出 String？——泛型信息在声明处，`getClass()` 得到的 ArrayList 类只有一个；要拿 String 必须靠子类声明（如 `StringList`），这正是 Jackson 的 `TypeReference` 用匿名子类的原因。

### Q30 类型注解（TYPE_USE）怎么读？

**标准答案**：通过 `AnnotatedType`：`field.getAnnotatedType()`，参数化类型强转 `AnnotatedParameterizedType` 后 `getAnnotatedActualTypeArguments()[i].getAnnotations()`。本机 `List<@Marker String> annotatedField` 读出 `[@GenLab.Marker()]`。这类注解在 class 文件里走 `RuntimeVisibleTypeAnnotations`（JVMS 4.7.20），与声明注解是两套属性。

**追问**：`@Target(TYPE_USE)` 和 `@Target(TYPE_PARAMETER)` 的区别？——TYPE_USE 标在类型使用的位置（泛型实参、数组元素、返回类型等 17 种类型上下文），TYPE_PARAMETER 标在类型参数声明上（`class Repo<@Marker T>`）。

### Q31 Spring 怎么用泛型信息做注入限定？

**标准答案**：Spring 文档《Using Generics as Autowiring Qualifiers》：`@Autowired Store<String> s1` 注入 stringStore，`Store<Integer> s2` 注入 integerStore；`List<Store<Integer>>` 只注入泛型为 Integer 的 Store Bean。依赖的是字段声明处的泛型签名（`Signature` 属性）。

**追问**：如果字段声明成 `Store<?>` 或原生 `Store` 会怎样？——失去限定作用，变成按类型匹配，多个候选时需要 `@Qualifier` 或 `@Primary` 消歧。

### Q32 反射读到的泛型信息能改吗？

**标准答案**：不能。`Signature` 属性是类元数据，反射 API 只读；想改只能改字节码（ASM、ByteBuddy 重新生成类）或在运行时生成子类。

**追问**：框架里的「泛型擦除后还原」是怎么做的？——不是还原实例的类型实参，而是读取声明处的签名并解析类型变量；`TypeVariable` 遇到未绑定的类型变量时仍只是符号。

## 5 注解声明与元注解

### Q33 注解的本质是什么？编译后是什么？

**标准答案**：`@interface` 声明的类型在 class 文件里是带 `ACC_ANNOTATION | ACC_INTERFACE` 标志、继承 `java.lang.annotation.Annotation` 的接口；注解使用处按保留策略写入 `RuntimeVisibleAnnotations` / `RuntimeInvisibleAnnotations` 属性。本机 javap 对 TagType 显示 `flags: (0x2601) ACC_PUBLIC, ACC_INTERFACE, ACC_ABSTRACT, ACC_ANNOTATION`。

**追问**：注解里的元素是什么？——接口的抽象方法，无参数、无 throws，返回类型受限。

### Q34 注解元素的返回类型有什么限制？

**标准答案**：JLS 9.6.1：只能是基本类型、`String`、`Class` 或 `Class<X>`（如 `Class<? extends Formatter>`）、枚举、注解接口，及以上类型的一维数组。不允许 `String[][]`、泛型参数、throws 子句、private / default / static 方法。

**追问**：元素名有什么限制？——不能与 `Object` 或 `Annotation` 的 public / protected 方法签名等价，如 `equals`、`toString`、`hashCode`、`getClass`、`annotationType`。

### Q35 注解的默认值是编译进 class 的吗？

**标准答案**：不是。JLS 9.6.2：默认值不被编译进注解，而是在读取注解时动态套用。所以修改 default 会影响修改之前编译、且未显式写该元素的 class。同时「有默认值的元素」不是 default 方法，注解接口不能声明 default 方法。

**追问**：这会带来什么工程风险？——改一个共享注解的默认值等于改了所有没显式写值的旧 class 的行为，必须当成语义变更来管理版本。

### Q36 `@Retention` 三种策略的区别？默认是什么？

**标准答案**：SOURCE 不进 class 文件；CLASS（默认）进 class 文件但反射读不到（`RuntimeInvisibleAnnotations`）；RUNTIME 进 class 文件且反射可读（`RuntimeVisibleAnnotations`）。JLS 9.6.4.2 还规定：局部变量声明与 lambda 形参声明上的注解永不保留，哪怕 RUNTIME；局部变量类型上的 TYPE_USE 注解则按策略保留。本机：SrcOnly（SOURCE）在 javap 里无任何属性，ClassOnly（CLASS）以 `RuntimeInvisibleAnnotations` 存在且 `getAnnotation` 为 null。

**追问**：Lombok 的 `@Data`、JUnit 的 `@Test`、Spring 的 `@Transactional` 分别属于哪种？——`@Data` 是 SOURCE（编译期生成代码），`@Test` 与 `@Transactional` 是 RUNTIME（运行时读取）。

### Q37 `@Target` 不写会怎样？声明上下文和类型上下文有什么区别？

**标准答案**：不写时适用于所有声明上下文、不适用于任何类型上下文（JLS 9.6.4.1）。声明上下文包括模块、包、类型与注解接口、方法、构造器、类型参数、字段、形参、局部变量、record 组件；类型上下文有 17 种，统一用 `TYPE_USE` 表示。

**追问**：`@Target({TYPE_USE, TYPE_PARAMETER})` 的注解能标在哪？——类型实参、数组元素类型、返回类型、类型参数声明等位置，如 `List<@Marker String>` 与 `class Repo<@Marker T>`。

### Q38 `@Inherited` 的作用范围是什么？

**标准答案**：JLS 9.6.4.3：只对类生效，父类上的注解被子类继承；对接口、方法、构造器无效。本机：`Sub.getAnnotation(TagType)=base`（继承），`Sub.getDeclaredAnnotation(TagType)=null`（本类没有），接口上的 `@TagType` 不传给实现类，父类方法上的 `@OnMethod` 不传给覆写后的子类方法。

**追问**：`getXxx` 与 `getDeclaredXxx` 对 `@Inherited` 的处理差异？——前者沿父类链找并应用继承，后者只看本类直接存在的注解。

### Q39 `@Repeatable` 的原理？反射怎么读重复注解？

**标准答案**：JLS 9.6.3 与 9.6.4.8：`@Repeatable(Tags.class)` 指定容器注解，重复标注在编译期被装进容器，class 文件里直接存在的是 `Tags`。读重复注解用 `getAnnotationsByType(Tag.class)` 或 `getDeclaredAnnotationsByType`（穿透容器），`getAnnotation(Tag.class)` 遇到重复标注返回 null。本机：`getAnnotationsByType(Tag.class)=[t1, t2]`，`getAnnotation(Tags.class)` 是容器。

**追问**：容器注解要满足什么条件？——保留策略不短于元素注解，可标注位置覆盖元素注解的位置，元素类型是元素注解的数组（JLS 9.6.3 的良构规则）。

### Q40 什么是元注解和组合注解？JDK 反射能查到元注解吗？

**标准答案**：元注解是标在注解接口上的注解（如 `@Retention`、`@Target`），组合注解是被其他注解标注、用来聚合语义的自定义注解（如 `@MyStereotype` 上标 `@MetaMarker`）。JDK 的 `getAnnotation` 只查直接存在与 `@Inherited` 继承的注解，不递归元注解，本机 `Base.class.getAnnotation(MetaMarker.class)` 为 null。Spring 的 `AnnotatedElementUtils` 做了这层递归与属性合并（API 文档写明「这些特性不是 JDK 自身的内省设施提供的」）。

**追问**：Spring 里 `@Transactional` 标在自定义注解上为什么能生效？——Spring 查找注解时用 find 语义沿注解层级递归，并合并属性（含 `@AliasFor` 别名与属性覆盖），所以组合注解对 Spring 可见，对 JDK `getAnnotation` 不可见。

## 6 注解的反射读取与框架用法

### Q41 `getAnnotation`、`getAnnotations`、`getDeclaredAnnotation`、`getDeclaredAnnotations`、`getAnnotationsByType` 的区别？

**标准答案**：`getXxx` 系列：直接存在加沿父类链继承（受 `@Inherited` 影响）；`getDeclaredXxx` 系列：仅本类直接存在；`getAnnotationsByType` / `getDeclaredAnnotationsByType`：额外穿透 `@Repeatable` 容器；`isAnnotationPresent` 等价于 `getAnnotation != null`。本机 `getDeclaredAnnotations` 列出 `[TagType, Tags, MyStereotype]`（ClassOnly 因 CLASS 保留不可见）。

**追问**：`getDeclaredAnnotations` 能看到 CLASS 保留的注解吗？——不能，JVMS 4.7.17 规定 `RuntimeInvisibleAnnotations` 不得通过反射 API 返回，除非 JVM 被特定开关指示保留。

### Q42 反射返回的注解实例是什么对象？为什么它是动态代理？

**标准答案**：JDK 用 `Proxy.newProxyInstance` 为注解接口生成代理类（本机 `jdk.proxy2.$Proxy2`），`InvocationHandler` 是 `sun.reflect.annotation.AnnotationInvocationHandler`，它把 `value()` 这类元素方法调用映射到解析出的元素值上。`equals`、`hashCode` 按注解类型与元素值比较，本机两个实例 `equals` 为 true、`hashCode` 相等。

**追问**：注解实例能被修改吗？——不能，代理只读，反射也没有 setter，注解实例是不可变的。

### Q43 怎么判断一个注解是否标在某个元素上？

**标准答案**：`element.isAnnotationPresent(MyAnno.class)` 或 `getAnnotation(MyAnno.class) != null`。对参数注解用 `Parameter` 上的 `getAnnotation`，对包注解用 `Package.getAnnotation`，对 record 组件用 `getRecordComponents()`。

**追问**：注解标在局部变量上能在运行时读到吗？——不能，局部变量声明上的注解永不保留在 class 文件（JLS 9.6.4.2），本机 javap 中 main 方法没有任何注解属性。

### Q44 注解能继承吗？

**标准答案**：只有类上的注解且标了 `@Inherited` 才能被子类继承；方法、接口、构造器、字段上的注解不继承。本机验证了父类方法上的 `@OnMethod` 在子类覆写方法上读不到。

**追问**：怎么让方法注解「看起来继承」？——框架层手动沿 `getSuperclass()` 与 `getInterfaces()` 递归查找，Spring 的 find 语义就是这么做的。

### Q45 注解属性能引用运行时对象吗？

**标准答案**：不能，元素类型只能是基本类型、String、Class、枚举、注解及其一维数组（JLS 9.6.1）。对象实例、泛型类型字面量、方法引用都不行，所以注解只能承载「描述」，行为要由处理器在运行时补齐。

**追问**：`Class<?>` 元素能拿到泛型吗？——Class 字面量本身没有泛型参数，`Class<List<String>>` 写不出来；要表达泛型只能用字符串约定，或结合子类声明（`TypeReference` 模式）。

### Q46 编译期注解处理器和运行时注解有什么区别？

**标准答案**：编译期处理器在 javac 阶段读 SOURCE 保留的注解并生成新源码或 class（Lombok 直接改 AST），运行时根本看不到；运行时注解靠 RUNTIME 保留加反射读取。两者可以共存，但同一条信息通常只用一种。

**追问**：为什么 Lombok 的注解不需要 RUNTIME 保留？——它在编译期就把 getter / setter 生成进 class 了，运行期没有注解也不影响。

### Q47 注解和 XML 配置、接口标记相比有什么取舍？

**标准答案**：注解靠近代码、类型安全、IDE 可跳转，适合与代码结构强绑定的元数据（路由、事务、注入点）；XML 适合不改代码就要改的部署期配置；接口标记（如 `Serializable`）只表达「是」或「不是」，无法携带参数。注解的代价是配置散落在多处、改了要重新编译。

**追问**：Spring 为什么既有注解又有 Java Config？——注解适合业务代码里的局部声明，Java Config 适合集中管理 Bean 装配与第三方库的 Bean，两者可以混用。

### Q48 注解的保留策略会受 ProGuard 这类字节码工具影响吗？

**标准答案**：会。混淆与裁剪工具可能剥离「看起来未使用」的注解属性，尤其是 RUNTIME 注解若只在反射路径里读取，工具看不到直接引用；需要在保留规则里显式 keep 注解与被注解的类。

**追问**：怎么发现注解被剥掉了？——在运行时打印 `getAnnotations()`，对比编译后的 javap 输出。

## 7 JDK 动态代理

### Q49 JDK 动态代理的三个参数是什么？生成的是什么？

**标准答案**：类加载器、接口数组、`InvocationHandler`。生成一个 final、非抽象的类，继承 `java.lang.reflect.Proxy` 并实现接口列表；本机 javap 显示 `final class $Proxy0 extends java.lang.reflect.Proxy implements SimpleService`，`flags: (0x0010) ACC_FINAL`。

**追问**：代理类名有规范吗？——没有，文档只规定以 `$Proxy` 开头的命名空间保留给代理类；本机得到 `$Proxy0`。

### Q50 代理类的方法是怎么分发的？

**标准答案**：每个接口方法对应一个 `static final Method` 字段（static 块里 `Class.forName(...).getMethod(...)` 解析），方法体是 `getfield Proxy.h`、`getstatic m3`、`anewarray Object`、`invokeinterface InvocationHandler.invoke`，然后 `checkcast` 返回类型。本机 javap 的 `hello()` 字节码与此一致。

**追问**：接口在运行期变了会怎样？——static 块里方法解析失败抛 `NoSuchMethodError` 或 `NoClassDefFoundError`。

### Q51 `Object` 的 `equals`、`hashCode`、`toString` 会进 handler 吗？

**标准答案**：会。文档明确这三个方法的调用也分发到 `InvocationHandler.invoke`，传入的 `Method.getDeclaringClass()` 是 `java.lang.Object`；`hashCode` 与 `toString` 的 args 是 null，`equals` 的 args 是 `Object[]`。`getClass` 是 Object 的 final 方法，不被覆写。本机 handler 输出 `method=toString，declaringClass=Object，参数类型=null`。

**追问**：handler 在 `hashCode()` 里返回 String 会怎样？——生成的代码是 `checkcast Integer` 再取 int，String 会在 checkcast 处抛 `ClassCastException`。

### Q52 同一个接口列表会生成多个代理类吗？

**标准答案**：相同类加载器、相同接口顺序会复用缓存的同一个代理类；接口顺序不同则生成不同的类。本机两次 `newProxyInstance` 得到同一个 Class 对象。

**追问**：接口顺序会影响什么？——多个接口有同名同参方法时，handler 收到的是列表里最靠前的接口的 Method，与调用时的引用类型无关。

### Q53 接口的 default 方法会进 handler 吗？

**标准答案**：会，默认也分发给 handler；要执行默认实现用 `InvocationHandler.invokeDefault(proxy, method, args)`。本机在 handler 里调用 invokeDefault 得到 `default-tag`。

**追问**：`method.isDefault()` 怎么用？——在 handler 里先判断，是 default 方法就转 invokeDefault，否则走自己的逻辑。

### Q54 handler 抛出异常会发生什么？

**标准答案**：生成的代码对 `Error` 与 `RuntimeException` 原样重抛，其他 `Throwable` 包装成 `UndeclaredThrowableException`。文档的理由是 handler 抛出的受检异常必须能赋值给所有可能被调用的接口方法的 throws 子句，否则只能包装。本机 handler 抛 `Exception` 给只声明 `throws IOException` 的方法，调用方收到 `UndeclaredThrowableException`，cause 是那个 Exception。

**追问**：想让异常原样抛出怎么办？——在 handler 里只抛接口声明的受检异常或 RuntimeException，或在接口方法上声明更宽的 throws。

### Q55 `Proxy.newProxyInstance` 对接口有哪些限制？

**标准答案**：必须是接口且非 hidden、非 sealed；不能是类或基本类型；接口不能重复；都要对该类加载器可见；非 public 接口必须同包同模块；同名同参方法的返回类型要么全相同，要么至少一个能赋值给其他全部；接口数量不超过 VM 限制。本机：传具体类抛 `IllegalArgumentException: GreeterImpl is not an interface`，传 sealed 接口抛 `IllegalArgumentException: SealedApi is a sealed interface`。

**追问**：为什么 sealed 接口不行？——sealed 接口的允许实现类在编译期封闭，代理类不在 permits 列表里。

### Q56 `Proxy.getProxyClass` 为什么被废弃？代理类放在哪个包？

**标准答案**：JDK 25 文档：在命名模块里生成的代理类被封装，外部模块通过 `Constructor.newInstance` 创建实例会抛 `IllegalAccessException`，应直接用 `newProxyInstance`。包与模块归属：全 public 接口且都在 exported / open 包里时放在一个无条件导出的未指定包；含非 public 接口时放在非 public 接口所在的包与模块；至少一个接口在非 exported 非 open 包且全 public 时，代理类定义在动态模块的非导出包里。本机接口非 public 且在未命名包，代理类也是包私有。

**追问**：怎么看到生成的代理类？——加 `-Djdk.proxy.ProxyGenerator.saveGeneratedFiles=true`，会把 `$Proxy0.class` 落到当前目录。

## 8 子类代理与字节码生成

### Q57 JDK 代理不能代理类，Spring 没有接口时怎么办？

**标准答案**：用 CGLIB 生成目标类的子类，覆写可覆写的方法插入拦截逻辑再调父类实现（Spring 文档：CGLIB 已重打包进 spring-core）。同类机制本机用 ByteBuddy 1.18.17 实测：`new ByteBuddy().subclass(GreeterImpl.class).method(...).intercept(...)` 生成 `GreeterImpl$ByteBuddy$...` 子类，`hello` 被拦截成 `[hello]hi Tom`。

**追问**：子类代理和 JDK 代理的调用路径有什么本质区别？——JDK 代理是「实现接口加转发给 handler」，不依赖目标类的继承结构；子类代理是「继承目标类加覆写方法」，实例本身就是目标类的子类实例。

### Q58 CGLIB / 子类代理有哪些限制？

**标准答案**：final 类不能继承；final 方法不能覆写；private 方法不能覆写；不同包父类的包私有方法实际不可见。本机 `finalHello` 未被拦截、`subclass(FinalService.class)` 抛 `IllegalArgumentException`。Spring 文档还提到模块路径上代理 `java.lang` 包类可能需要 `--add-opens=java.base/java.lang=ALL-UNNAMED`。

**追问**：`@Transactional` 标在 final 方法上会怎样？——子类代理覆写不了，事务不生效且没有任何报错。

### Q59 CGLIB 代理对象的构造器会执行两次吗？

**标准答案**：不会。Spring 文档：代理实例通过 Objenesis 创建，绕过构造器；如果 JVM 不允许绕过构造器，才可能看到两次调用与对应的 debug 日志。本机 ByteBuddy 实验直接 `getConstructor().newInstance()`，子类构造器会调用父类构造器一次。

**追问**：为什么 Spring 要绕过构造器？——代理实例只是「转发壳」，真正持有状态的是独立的目标对象；跑一遍目标类的构造逻辑既浪费又可能触发副作用（如打开资源）。

### Q60 裸子类代理里的自调用会被拦截吗？

**标准答案**：会。子类实例本身就是目标，`outer()` 里 `this.hello("self")` 是虚方法调用，分派到子类覆写版，再次进入拦截器。本机 ByteBuddy 输出 `[outer]outer->[[hello]hi self]`，hello 被拦了两次。

**追问**：那 Spring AOP 为什么自调用不生效？——Spring 的代理持有独立的 target 并转发，进入 target 后 this 是 target 不是代理；见下一章。

### Q61 ByteBuddy 的拦截器怎么写？`@SuperCall` 和 `@Origin` 是什么？

**标准答案**：用 `MethodDelegation.to(Interceptor.class)` 把匹配的方法委托给一个静态方法；`@Origin Method method` 注入被拦截方法，`@SuperCall Callable<Object> zuper` 提供调用父类实现的 Callable，`@RuntimeType` 让返回值按目标返回类型转换。本机拦截器返回 `"[" + method.getName() + "]" + zuper.call()`。

**追问**：不调用 `zuper.call()` 会怎样？——父类实现完全不执行，拦截器可以提供全新实现。

### Q62 运行时生成类在 JDK 25 上有什么坑？

**标准答案**：类加载策略：本机用 `ClassLoadingStrategy.Default.INJECTION` 时 JDK 25 打出 `sun.misc.Unsafe::objectFieldOffset ... terminally deprecated` 警告，这条路径依赖的 Unsafe 方法将被移除，长期应改用不依赖 Unsafe 的加载策略。模块路径上访问 `java.lang` 包类仍受强封装限制。

**追问**：Agent 场景下怎么避免生成子类带来的冲突？——用 Advice 式原地改写而不是生成子类，或用 `ClassFileTransformer` 在类加载前改字节。

### Q63 动态生成类对性能与调试有什么影响？

**标准答案**：首次生成类要编译字节码、定义类，有毫秒级开销，框架通常缓存生成的类；代理方法每次多一层调用与可变参数装箱，热点代码 JIT 后开销较小。调试时栈里会多出代理类帧，`getClass().getName()` 看到的是代理类名而不是目标类名。

**追问**：怎么确认一个 Bean 是不是 Spring 代理？——`AopUtils.isAopProxy(bean)`，或实现 `Advised` 接口，或打印类名看是否含 `$Proxy` / `$$SpringCGLIB$$`。

### Q64 JDK 代理、CGLIB 与 AspectJ 织入三者怎么选？

**标准答案**：面向接口且不需要代理类本身，用 JDK 代理；没有接口或需要按类代理，用 CGLIB（注意 final 限制）；需要拦截自调用、final 方法、构造器或不在 Spring 管理下的对象，用 AspectJ 编译期 / 加载期织入。Spring 文档明确 AspectJ 织入没有自调用问题，因为它直接改写字节码而不经过代理。

**追问**：Spring Boot 里能同时用两种代理吗？——可以，7.0 起用 `@Proxyable(INTERFACES)` / `@Proxyable(TARGET_CLASS)` 在单个 Bean 上覆盖全局默认。

## 9 Spring AOP 衔接

### Q65 Spring AOP 默认用 JDK 代理还是 CGLIB？

**标准答案**：目标类实现了至少一个接口，用 JDK 动态代理（代理它实现的全部接口）；没有接口，用 CGLIB。强制类代理用 `proxy-target-class="true"`（XML）或 `@EnableAspectJAutoProxy(proxyTargetClass = true)`；这些配置合并成统一的自动代理创建器，取「最强」设置（7.0 起 `@EnableAsync` 等也纳入全局默认）。文档还说全局默认因环境而异：核心框架倾向接口代理，Spring Boot 可能根据配置属性默认启用类代理（`spring.aop.proxy-target-class`）。

**追问**：Spring Boot 默认值到底是哪个？——以当前版本的 `spring.aop.proxy-target-class` 为准，不要背死；用 `AopUtils.isCglibProxy` / `isJdkDynamicProxy` 在运行时确认。

### Q66 什么是自调用问题？为什么 `this.method()` 上的切面不生效？

**标准答案**：客户端持有的是代理引用，外部调用先过拦截器再转发到目标对象；进入目标对象后，`this.bar()` 走的是目标对象自身的引用，不再经过代理。本机 JDK 代理实验：handler 总拦截次数 1 次，内部 `this.inner()` 未被拦截。文档明确这是代理机制的固有性质，不是 JDK 代理或 CGLIB 哪一个的问题。

**追问**：`@Transactional` 方法内部调用另一个 `@Transactional` 方法会怎样？——内层注解不经过代理，事务传播不生效，内外在同一个事务里。

### Q67 自调用问题有哪些解法？优先级是什么？

**标准答案**：文档给出三种：一是重构避免自调用（首选，最不侵入，把方法拆到另一个 Bean 或经 Bean 引用调用）；二是自注入代理引用调用；三是 `AopContext.currentProxy()`，文档原文「highly discouraged」「last resort」，要把业务类与 Spring AOP 硬耦合并开启 `exposeProxy = true`。

**追问**：自注入有什么注意点？——通过字段或 setter 注入自己拿到的是代理；构造器注入自己会触发循环依赖，需要 `@Lazy`。

### Q68 7.0 的 `@Proxyable` 是干什么的？

**标准答案**：在单个 `@Bean` 方法或 `@Component` 类上指定代理类型：`@Proxyable(INTERFACES)`、`@Proxyable(TARGET_CLASS)` 覆盖全局默认，`@Proxyable(interfaces=...)` 只暴露指定接口而不是目标实现的全部接口。

**追问**：多个配置冲突时谁赢？——全局配置合并取「最强」的代理设置；单个 Bean 上的 `@Proxyable` 优先于全局默认。

### Q69 Spring 的 CGLIB 代理也是子类，为什么自调用不生效，而 ByteBuddy 裸子类却生效？

**标准答案**：Spring 的 CGLIB 代理内部持有独立的 target 引用并转发调用（代理实例与目标实例是两个对象，这正是文档说「被代理对象的构造器不会被调用两次」的语境），进入 target 后 this 是 target。ByteBuddy 裸子类实例自身就是 target，`this.hello()` 虚分派到子类覆写，所以会再次拦截（本机 `[outer]outer->[[hello]hi self]`）。

**追问**：Spring 文档里 TargetSource 是什么？——代理对象获取真实目标的方式（singleton、pool、prototype 等）；自调用绕过代理的问题与 TargetSource 的类型无关，只要代理与目标是两个对象就存在。

### Q70 「Spring Boot 默认用 CGLIB」这句话对吗？

**标准答案**：Spring Framework 文档的措辞是「Spring Boot 可能根据配置属性默认启用类代理」。本文只在 Spring Framework 7.1.1 文档范围内确认了这一点，Boot 的具体默认值以当前 Boot 版本的 `spring.aop.proxy-target-class` 配置文档为准，回答时应说「看配置」而不是说死。

**追问**：类代理有什么代价？——final 类 / 方法不能代理、继承体系受影响、模块路径上代理 `java.lang` 包类需要 `--add-opens`。

### Q71 AspectJ 织入和 Spring AOP 代理的区别？

**标准答案**：Spring AOP 是运行时代理，只能拦截经代理的方法调用；AspectJ 在编译期或加载期直接改写字节码，能拦截自调用、构造器、字段访问，且不要求对象由 Spring 创建。Spring 文档明确 AspectJ 织入没有自调用问题。

**追问**：怎么在 Spring 里启用 AspectJ 加载期织入？——`@EnableLoadTimeWeaving` 加 `META-INF/aop.xml`，或用 javaagent 启动。

### Q72 泛型接口的 Bean 怎么注入？`Store<String>` 与 `Store<Integer>` 能共存吗？

**标准答案**：能。Spring 把字段声明的泛型作为隐式限定符：`@Autowired Store<String>` 注入 stringStore，`@Autowired Store<Integer>` 注入 integerStore，`List<Store<Integer>>` 只收集 Integer 泛型的 Bean（文档示例）。前提是泛型签名在字段或 Bean 定义的声明处，可被 `Signature` 属性读到。

**追问**：`@Cacheable`、`@Async` 这类注解为什么对泛型方法也能生效？——代理拦截的是方法调用，与返回类型是否泛型无关；泛型只在注入匹配和类型解析时起作用。

## 10 工程实践与排错

### Q73 什么时候该用反射，什么时候不该用？

**标准答案**：该用：框架层需要按声明信息工作（依赖注入、序列化、注解处理、测试工具），且调用频率低或能缓存。不该用：业务代码里为了绕过访问控制、热路径、编译期已知类型却用反射调用。替代：`MethodHandle`、`LambdaMetafactory`、接口加适配器、编译期生成代码。

**追问**：反射破坏封装怎么权衡？——用 `--add-opens` 显式打开、把反射封装在一个模块里并留注释，别让业务代码到处 `setAccessible`。

### Q74 `InaccessibleObjectException` 怎么排查与解决？

**标准答案**：JDK 9+ 默认强封装，`setAccessible(true)` 对未 open 的包抛此异常。排查：看异常信息里的模块与包名（形如「module java.base does not opens java.lang to unnamed module」）。解决：JVM 参数 `--add-opens java.base/java.lang=ALL-UNNAMED`；或在模块路径上把模块声明为 open；或改用不访问内部的方案。`--illegal-access=permit` 已在 JDK 17 移除。

**追问**：测试里用 Mockito mock JDK 类也要这个参数吗？——要，Mockito 内联模拟需要 open 对应包，否则失败。

### Q75 怎么确认一个对象是代理？怎么拿到真实的目标对象？

**标准答案**：JDK 代理：`Proxy.isProxyClass(obj.getClass())`，`Proxy.getInvocationHandler(obj)` 取 handler；Spring：`AopUtils.isAopProxy(bean)`，强转 `Advised` 后 `getTargetSource().getTarget()` 取目标。打印类名也能看：`$Proxy0` 是 JDK 代理，类名含 `$$SpringCGLIB$$` 的是 CGLIB 代理。

**追问**：为什么要把代理和目标分清楚？——`equals`、`getClass()`、序列化、类型判断在代理和目标上行为不同，自调用问题也源于两者是不同对象。

### Q76 注解在运行时读不到，怎么排查？

**标准答案**：依次检查：保留策略是不是 RUNTIME（默认 CLASS，反射读不到）；`@Target` 是否允许标在该位置；是否标在局部变量或 lambda 形参上（永不保留）；读取方法是否对（重复注解要用 `getAnnotationsByType`，元注解 JDK 不递归，继承只对类且要用 `getXxx` 而不是 `getDeclaredXxx`）；混淆 / 裁剪工具是否剥离了注解；类加载器是否加载了另一份同名类。本机用 `javap -v` 看 `RuntimeVisibleAnnotations` 是最快的手段。

**追问**：Spring 能读到但 JDK `getAnnotation` 读不到是为什么？——Spring 用 find 语义递归元注解并合并属性，JDK 只看直接存在与 `@Inherited` 继承。

### Q77 反射 / 代理相关的常见性能问题有哪些？

**标准答案**：热路径里反复 `getMethod` 不缓存、每次 `setAccessible`、`Method.invoke` 装箱大量参数、动态代理 handler 里做重活、每次调用都生成代理类。本机量级：`Method.invoke` 约为直接调用的 5 倍、缓存 MethodHandle 约 2.5 倍（非 JMH）。排查用 JFR 看反射调用与类加载，用 JMH 对比改造前后。

**追问**：Spring 的 `@Transactional` 为什么性能开销不大？——代理方法只是一层转发加拦截器链，调用目标方法仍是普通虚调用，开销主要在首次创建代理与拦截器参数解析，之后可被 JIT 内联。

### Q78 一个类被两个类加载器加载了，反射会出什么问题？

**标准答案**：两个 Class 对象不同，`instanceof`、强转、`Class.isAssignableFrom` 都返回 false 或抛 `ClassCastException`，即便二进制名相同；`Class.forName` 用哪个加载器决定拿到哪一个。常见于热部署、插件容器、应用服务器。

**追问**：怎么避免？——把共享类放到父加载器、用 `Thread.currentThread().getContextClassLoader()` 做正确的委派、序列化时用类型名而不是 Class 对象跨加载器传递。

### Q79 设计一个基于注解的轻量框架（如方法级缓存）要注意什么？

**标准答案**：用 RUNTIME 保留加 METHOD 目标注解；用 `@EnableXxx` 配合 `BeanPostProcessor` 或 `ProxyFactory` 创建代理；读注解用 `AnnotatedElementUtils.findMergedAnnotation`（Spring）或递归 `getAnnotation` 处理组合注解；缓存 key 要考虑参数与泛型；代理方式遵循接口优先，CGLIB 注意 final；把自调用问题写进文档。

**追问**：BeanPostProcessor 里怎么判断方法上有注解？——扫描 `Class.getMethods()` 与 `getDeclaredMethods()`，也查接口与父类（Spring 的 `AnnotationUtils` 会沿层级找）。

### Q80 怎样验证「泛型在运行期擦除、注解按策略保留、代理是生成类」这三个结论？

**标准答案**：三条命令行级证据：用 `javap -v` 看 `List<String>` 字段的描述符是 `Ljava/util/List;`、`Signature` 是 `Ljava/util/List<Ljava/lang/String;>;`；对 SOURCE / CLASS / RUNTIME 三种注解分别 javap，看无属性、`RuntimeInvisibleAnnotations`、`RuntimeVisibleAnnotations`；加 `-Djdk.proxy.ProxyGenerator.saveGeneratedFiles=true` 后 javap `$Proxy0`，看 `extends Proxy`、`invokeinterface InvocationHandler.invoke` 与 `checkcast`。本机全部复现，数据见配套学习笔记。

**追问**：为什么强调用 javap 而不是凭记忆？——擦除与保留策略是编译器行为，文档描述与实际字节码一致才是可靠的；版本升级时用同样方法快速复核。

## 实战复盘

（由用户补充：每场面试后把答不上来的点、被追问到的细节、实际项目里踩过的坑写在这里。）
