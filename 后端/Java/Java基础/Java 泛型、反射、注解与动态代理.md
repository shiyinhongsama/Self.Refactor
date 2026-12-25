---
uid: 2026-12-25-0003
title: Java 泛型、反射、注解与动态代理
type: concept
domain: 后端
stack: java
topic: Java基础/泛型与反射
status: seed
created: 2026-12-25
updated: 2026-12-25
source:
  - 用户指派：自检清单阶段一 P1「泛型、反射、注解、动态代理」（2026-12-25 选定专题，复用 后端/Java/Java基础/ 目录）
  - 本机实测环境：OpenJDK 25.0.4.1 LTS（Temurin），Linux 7.3.6-16-omarchy，ByteBuddy 1.18.17；实测程序为 ~/.local/share/kb-lab/reflection/src/ 下的 GenLab.java、RefLab.java、AnnLab.java、ProxyLab.java，并用 javap 与 -Djdk.proxy.ProxyGenerator.saveGeneratedFiles=true 检查字节码
  - Java 语言规范（Java SE 25）第 4 章：类型变量、类型擦除、可具化类型、原生类型、子类型关系 https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html
  - Java 语言规范（Java SE 25）第 9 章：注解接口、元素默认值、@Target / @Retention / @Inherited / @SafeVarargs / @Repeatable https://docs.oracle.com/javase/specs/jls/se25/html/jls-9.html
  - Java 虚拟机规范（Java SE 25）第 4 章：方法访问标志 ACC_BRIDGE 与 ACC_SYNTHETIC、Signature 属性、RuntimeVisible / RuntimeInvisible 系列注解属性 https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-4.html
  - JDK 25 java.lang.reflect.AccessibleObject 文档（setAccessible 的允许条件、final 字段限制、trySetAccessible、canAccess）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/reflect/AccessibleObject.html
  - JDK 25 java.lang.reflect.Proxy 文档（代理类性质、newProxyInstance 的限制、getProxyClass 已废弃）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/reflect/Proxy.html
  - JDK 25 java.lang.invoke.MethodHandles.Lookup 文档（查找权限在创建时检查、lookup.in 的权限收缩、privateLookupIn）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/invoke/MethodHandles.Lookup.html
  - Oracle Java Tutorials 泛型课：桥接方法、非可具化可变参数与堆污染、泛型限制（页面注明面向 JDK 8，相关规则已在本机 JDK 25 复验）https://docs.oracle.com/javase/tutorial/java/generics/bridgeMethods.html
  - Oracle Java Tutorials 泛型课：Non-Reifiable Types https://docs.oracle.com/javase/tutorial/java/generics/nonReifiableVarargsType.html
  - Oracle Java Tutorials 泛型课：Restrictions on Generics https://docs.oracle.com/javase/tutorial/java/generics/restrictions.html
  - Spring Framework 7.1.1 官方文档 Proxying Mechanisms（JDK / CGLIB 选择、proxy-target-class、@Proxyable、自调用与三种解法）https://docs.spring.io/spring-framework/reference/core/aop/proxying.html
  - Spring Framework 7.1.1 官方文档 Using Generics as Autowiring Qualifiers https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/generics-as-qualifiers.html
  - Spring Framework 7.1.1 API 文档 AnnotatedElementUtils（元注解与组合注解的合并查找，JDK 反射本身不提供）https://docs.spring.io/spring-framework/docs/7.1.1/javadoc-api/org/springframework/core/annotation/AnnotatedElementUtils.html
related:
  - "[[Java 泛型、反射、注解与动态代理（面试题）]]"
  - "[[Java 面向对象核心机制]]"
  - "[[Java 集合框架]]"
  - "[[Java 函数式编程与现代语言特性]]"
  - "[[Spring 核心机制：IoC、AOP 与事务]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/java
  - type/concept
  - status/seed
---

# Java 泛型、反射、注解与动态代理

> 本文把 Java 的四项「元编程基础设施」放在一起讲：泛型在编译期给类型加约束，类型擦除决定这些约束在运行期还剩多少；反射是运行期读取类元数据的入口；注解是挂在程序元素上的结构化元数据，靠保留策略决定能否被反射读到；动态代理是运行期生成类、把接口调用转发给处理器的机制，也是 Spring AOP 的底座。所有关键结论都在本机用 JDK 25 验证过，验证手段是 javap 字节码、落盘的代理类和自写实验程序的输出，而不是靠记忆。

## 1. 边界、四者的关系与实测环境

### 1.1 这篇笔记解决什么问题

泛型、反射、注解与动态代理经常被分开记，但它们回答的是同一个问题的四个侧面：程序编译之后、运行之时，关于「类型」还知道什么，以及能据此做什么。

- 泛型：让编译器替你检查类型，代价是擦除。
- 反射：在运行时把类、字段、方法、泛型签名、注解当成对象来操作。
- 注解：把结构化的元数据附在程序元素上，由编译器或框架读取。
- 动态代理：在运行时凭接口生成一个类，把每次方法调用转交给一个处理器。

把这四者串起来的是 class 文件：javac 把泛型签名写进 `Signature` 属性、把注解写进 `RuntimeVisibleAnnotations` 等属性，擦除后的描述符负责真正的调用；反射 API 读取这些属性；代理生成器则凭接口列表在运行时产出新的 class。

### 1.2 一张图看信息流

```mermaid
flowchart LR
    src["源码<br/>List&lt;String&gt;、@TagType、interface Foo"]
    javac["javac<br/>类型检查 + 擦除 + 合成桥接方法"]
    cls["class 文件<br/>描述符 List<br/>Signature 属性<br/>RuntimeVisible / InvisibleAnnotations"]
    rt["JVM 运行期"]
    refl["反射 API<br/>getGenericType、getAnnotation、Method.invoke"]
    gen["类生成器<br/>Proxy.newProxyInstance<br/>ByteBuddy / CGLIB 子类"]
    proxy["运行时生成的类<br/>Proxy0、子类代理"]
    src --> javac --> cls --> rt
    cls -. 读取 .-> refl
    rt --> gen --> proxy
    classDef compile fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef artifact fill:#fef3c7,stroke:#d97706,color:#78350b
    classDef runtime fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef api fill:#f3e8ff,stroke:#9333ea,color:#581c87
    class src,javac compile
    class cls,proxy artifact
    class rt runtime
    class refl,gen api
```

文字结论：编译期发生的事（类型检查、擦除、桥接方法合成）会以属性或合成方法的形式留在 class 文件里；运行期能做的就是读这些属性，或者生成新的类。两条路径互不干扰：反射不改变已加载类的行为，代理只是在旁边多造一个类。

### 1.3 实测环境与手段

- OpenJDK 25.0.4.1 LTS，Linux 7.3.6；ByteBuddy 1.18.17 作为「运行时生成子类」的代表实现（Spring 的 CGLIB 已重打包进 spring-core，机制同类）。
- 四个实验程序：GenLab（泛型与擦除）、RefLab（反射与 MethodHandle）、AnnLab（注解）、ProxyLab（JDK 代理与 ByteBuddy 子类）。
- 字节码证据用 `javap -v`；生成的代理类用 `-Djdk.proxy.ProxyGenerator.saveGeneratedFiles=true` 落盘后再 javap。
- 规范依据：JLS 25 第 4 章与第 9 章、JVMS 25 第 4 章、JDK 25 API 文档、Oracle Java Tutorials 泛型课（页面注明面向 JDK 8，本文引用的规则已在本机 JDK 25 复验不变）。

## 2. 泛型要解决什么问题

### 2.1 没有泛型的世界

Java 5 之前的集合只持有 `Object`：

```java
List boxes = new ArrayList();
boxes.add("one");
boxes.add(2);                       // 编译通过
String s = (String) boxes.get(1);   // 编译通过，运行时 ClassCastException
```

问题不在于要强转，而在于错误被推迟到运行时，且离出错的位置很远。

### 2.2 泛型把检查前移

```java
List<String> names = new ArrayList<>();
names.add("one");
names.add(2);                       // 编译错误：add(String) 不接受 Integer
String s = names.get(0);            // 不需要手写强转
```

`names.get(0)` 在字节码里仍然是一次 `checkcast java/lang/String`，只是这次由编译器根据类型参数自动插入，位置紧贴读取处。

### 2.3 为什么选择擦除：迁移兼容

JLS 4.7 的原话：「不把所有泛型类型做成可具化，是 Java 类型系统设计中最关键也最有争议的决定之一」。平台兼容（platform compatibility）无法让一个无处不在的新特性落地，所以设计目标是**迁移兼容（migration compatibility）**：既有代码可以逐步用上泛型，而不要求独立开发的模块之间同时改动。代价是「泛型类型系统无法做到完整且健全的具化（reification）」。

后文所有的「不能」——不能 `new T()`、不能 `instanceof List<String>`、不能创建泛型数组——都是这一个设计决策的推论。

### 2.4 边界：泛型只管编译期

```java
List<String> l1 = new ArrayList<>();
List<Integer> l2 = new ArrayList<>();
System.out.println(l1.getClass() == l2.getClass());   // 本机输出 true
System.out.println(l1 instanceof List<?>);             // 本机输出 true
```

运行期只有一个 `ArrayList` 类。`instanceof` 只允许对无界通配符的参数化类型做检查（JLS 4.7 把它列为可具化类型），`instanceof List<String>` 是编译错误。

## 3. 泛型声明、上界与类型推断

### 3.1 类型参数与上界

```java
static class Repo<T extends CharSequence & Comparable<T>> {
    private T value;
    private List<T> items;
}
```

- 多重上界用 `&` 连接；类或类型变量只能出现在第一个位置（JLS 4.4），接口放后面。
- 多个上界的擦除结果必须两两不同（JLS 4.4），否则无法决定擦成哪一个。
- 类型变量的擦除是**最左侧上界**的擦除（JLS 4.6）。`T extends CharSequence & Comparable<T>` 擦成 `CharSequence`；无上界的 `T` 擦成 `Object`。

本机反射读出的上界：

```text
TypeVariable 名=T，上界=[interface java.lang.CharSequence, java.lang.Comparable<T>]，声明处=class GenLab$Repo
```

### 3.2 泛型方法

```java
public <U extends Number & Runnable> U genericMethod(List<? super U> in, U[] arr)
```

类型参数声明在返回类型之前，作用域只覆盖这个方法；调用时通常靠目标类型与实参推断，必要时用 `Repo.<Long>genericMethod(...)` 显式指定。

### 3.3 类型推断

- Java 8 起推断进入目标类型阶段：`List<String> l = Collections.emptyList();` 能推出 `String`。
- 构造器的菱形 `new ArrayList<>()` 靠目标类型补齐。
- `var` 与泛型方法链：`var` 取表达式的类型。`var list = new ArrayList<>();` 没有目标类型可参考，推断结果就是 `ArrayList<Object>`，而不是你打算放入的元素类型。

## 4. 不变性、通配符与捕获转换

### 4.1 泛型是不变的

```java
List<Number> nums = new ArrayList<>();          // 合法
// List<Number> bad = new ArrayList<Integer>(); // 编译错误：ArrayList<Integer> 不是 List<Number> 的子类型
```

JLS 4.10.2 给出的直接超类型规则是：`C<T1,...,Tn>` 的直接超类型包括 `C<S1,...,Sn>`，其中每个 `Si` 都**包含**对应的 `Ti`（`Ti <= Si`）；没有通配符时包含关系退化为「类型相同」。所以 `List<Integer>` 与 `List<Number>` 之间没有子类型关系。

对比数组：数组是协变的，`Integer[]` 可以赋给 `Number[]`，于是把 `String` 存进去会通过编译、在运行时抛 `ArrayStoreException`。本机：

```text
Integer[] 存 String 抛 ArrayStoreException
```

泛型选择不变，正是为了把这类错误挡回编译期；而 `C<String>` 仍然是原生类型 `C` 的子类型（JLS 4.10.2），这是为迁移兼容留的口子。

### 4.2 通配符

```java
List<? extends Number> cov = nums;        // 协变：Number 或其子类型的 List
Number n = cov.get(0);                    // 读出来按 Number 处理
cov.add(null);                            // 本机实测：只能放 null

List<? super Integer> contra = new ArrayList<>();
contra.add(1);                            // 逆变：可以写 Integer
Object o = contra.get(0);                 // 读出来只能按 Object 处理
```

PECS（Producer Extends, Consumer Super）：从里面读数据用 `? extends`，往里面写数据用 `? super`。JLS 4.5.1 的包含关系是这条口诀的规范依据。

### 4.3 捕获转换

`List<?>` 不能直接 `add` 任何非 null 元素，因为 `?` 是未知类型。但编译器对 `List<?>` 做捕获转换（JLS 5.1.10）：在表达式内部把 `?` 当成一个新鲜的类型变量。配合一个泛型辅助方法就能写出 `Collections.swap` 这样的实现：

```java
public static void swap(List<?> list, int i, int j) {
    swapHelper(list, i, j);
}
private static <E> void swapHelper(List<E> list, int i, int j) {
    list.set(i, list.set(j, list.get(i)));
}
```

本机 `Collections.swap` 对 `List<?>` 实例调用成功：

```text
l1 swap 后=[y, x]
```

## 5. 类型擦除与可具化类型

### 5.1 擦除规则

JLS 4.6 把擦除定义为从「可能含参数化类型与类型变量的类型」到「永不含这些的类型」的映射：

| 类型 | 擦除结果 |
|---|---|
| 参数化类型 `G<T1,...,Tn>` | `G` |
| 嵌套类型 `T.C` | `T` 的擦除`.C` |
| 数组 `T[]` | `T` 的擦除`[]` |
| 类型变量 | 最左侧上界的擦除 |
| 其他类型 | 自身 |

方法签名的擦除只擦形式参数类型；签名本身不含返回类型（JLS 8.4.2），重载判定看的是擦除后的形参签名，所以 `void f(List<String>)` 与 `void f(List<Integer>)` 不能共存。

### 5.2 可具化类型

JLS 4.7 列出可具化类型的充要条件，满足其一即可：

1. 非泛型类或接口类型；
2. 所有类型实参都是无界通配符的参数化类型（如 `List<?>`）；
3. 原生类型（如 `List`）；
4. 基本类型；
5. 元素类型可具化的数组类型；
6. 以 `.` 分隔的各段都可具化的嵌套类型（如 `X<?>.Y<?>`）。

交叉类型不可具化。`List<String>`、`List<Number>` 都不可具化，所以 JVM 在运行时分不清它们。

### 5.3 原生类型

JLS 4.8 允许把参数化类型的擦除当类型用，这就是原生类型。它的成员类型按擦除处理：构造器、实例方法、非 static 字段的类型都被擦成上界；**static 成员与从非泛型超类型继承的成员不擦除**。对原生类型成员的调用会产生 unchecked 警告，本机 `javac -Xlint:all` 对 `rawNode.setData("hello-bridge")` 的输出是：

```text
警告: [unchecked] 对作为原始类型Node的成员的setData(T)的调用未经过检查
```

## 6. 桥接方法与 Signature 属性

### 6.1 问题从哪来

```java
public class Node<T> {
    public T data;
    public void setData(T data) { this.data = data; }
}
public class MyNode extends Node<Integer> {
    @Override public void setData(Integer data) { super.setData(data); }
}
```

擦除后 `Node.setData` 的描述符是 `(Ljava/lang/Object;)V`，而 `MyNode.setData` 是 `(Ljava/lang/Integer;)V`，两者不是覆写关系。可是多态要求 `Node<Integer> n = new MyNode(); n.setData(7)` 走到子类实现。

### 6.2 编译器的解法

javac 在 `MyNode` 里合成一个 `setData(Object)`：它带有 `ACC_BRIDGE | ACC_SYNTHETIC` 标志，内部做 `checkcast Integer` 后调用真正的 `setData(Integer)`。本机 `javap -c -p -v` 的关键输出：

```text
public void setData(java.lang.Integer);
  flags: (0x0001) ACC_PUBLIC
   2: invokespecial GenLab$Node.setData:(Ljava/lang/Object;)V

public void setData(java.lang.Object);
  flags: (0x1041) ACC_PUBLIC, ACC_BRIDGE, ACC_SYNTHETIC
   0: aload_0
   1: aload_1
   2: checkcast     class java/lang/Integer
   5: invokevirtual  GenLab$MyNode.setData:(Ljava/lang/Integer;)V
  LineNumberTable:
    line 12: 0
Signature: LGenLab$Node<Ljava/lang/Integer;>;
```

JVMS 4.6 对这两个标志的定义：`ACC_BRIDGE` 表示「编译器为 Java 语言生成的桥接方法」，`ACC_SYNTHETIC` 表示「编译器生成、不在源码中出现」。LineNumberTable 把桥接方法归到第 12 行，即 `class MyNode` 的声明行，所以异常栈里看到的行号不对应任何一条真实语句。

```mermaid
flowchart LR
    caller["调用方<br/>Node rawNode = mn<br/>rawNode.setData(String)"]
    bridge["MyNode.setData(Object)<br/>ACC_BRIDGE + ACC_SYNTHETIC"]
    cast["checkcast Integer"]
    real["MyNode.setData(Integer)<br/>源码里的覆写方法"]
    sup["Node.setData(Object)<br/>super 调用，写字段 data"]
    cce["ClassCastException<br/>String 不能转成 Integer"]
    caller --> bridge --> cast
    cast -- 类型匹配 --> real --> sup
    cast -- 类型不匹配 --> cce
    classDef synthetic fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef source fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef failure fill:#fef3c7,stroke:#d97706,color:#78350b
    class bridge,cast synthetic
    class real,sup source
    class cce failure
```

本机通过原生引用调用后的结果：

```text
raw 调 setData(String) 抛 class java.lang.String cannot be cast to class java.lang.Integer ...，栈顶=GenLab$MyNode.setData(GenLab.java:12)
桥接方法先 checkcast 再写字段，失败时字段未被改动，data 仍是=7
```

这就是 Oracle 教程里「桥接方法让 raw 调用在桥接处抛 ClassCastException」的实例。

### 6.3 泛型信息没有完全丢：Signature 属性

擦除改的是描述符（方法表、字段类型），但 javac 会把泛型签名另存到 `Signature` 属性里。JVMS 4.7.9 说明该属性在类、方法、字段上分别保存类签名、方法签名、字段签名，并指出 HotSpot 不在类加载时检查它的格式，而是由暴露泛型签名的类库方法（如 `Class.getGenericSuperclass`、`Executable.toGenericString`）在使用时解析。

`MyNode` 的类级 `Signature` 是 `LGenLab$Node<Ljava/lang/Integer;>;`，这正是第 10 节反射能读到泛型的全部依据。

## 7. 泛型的限制、原生类型与堆污染

### 7.1 七条限制

Oracle 教程列出的限制（JDK 25 仍然成立）：

1. 不能用基本类型作类型实参：`Pair<int, char>` 非法，必须 `Pair<Integer, Character>`，编译器会把 `8` 自动装箱成 `Integer.valueOf(8)`。
2. 不能 `new T()`：运行期不知道 T 是谁。教程给出的替代是传入 `Class<E>` 后反射创建。
3. 不能声明 `static T` 字段：static 字段被所有实例共享，`MobileDevice<Smartphone>` 与 `MobileDevice<Pager>` 对同一个字段无法给出统一的类型。
4. 不能对参数化类型用 `instanceof`，通常也不能强转：`list instanceof ArrayList<Integer>` 编译错误，`list instanceof ArrayList<?>` 合法；`List<Number> ln = (List<Number>) li` 编译错误，而 `ArrayList<String> l2 = (ArrayList<String>) l1` 可以，因为编译器知道这个类型参数总是合法。
5. 不能创建参数化类型的数组：`new List<Integer>[2]` 非法。否则 `Object[] stringLists = new List<String>[2]` 存入 `ArrayList<Integer>` 时，本该抛出的 `ArrayStoreException` 在运行期无法检测。
6. 不能 `catch (T e)`，泛型类不能直接或间接继承 `Throwable`；但 `throws T` 合法。
7. 两个方法擦除后签名相同时不能重载：`print(Set<String>)` 与 `print(Set<Integer>)` 在 class 文件里表示相同，编译错误。

### 7.2 堆污染

堆污染指一个参数化类型的变量引用了不属于该参数化类型的对象。本机两个例子：

原生类型逃逸：

```java
List<String> strs = new ArrayList<>(List.of("a", "b"));
List raw = strs;          // rawtypes 警告
raw.add(42);              // unchecked 警告，运行时写入成功
String s = strs.get(2);   // 编译器插入 checkcast String
```

```text
raw 强写后 list.get(2)=42
取值处抛异常=class java.lang.Integer cannot be cast to class java.lang.String
```

非可具化可变参数（Oracle 教程的经典例子）：

```java
static void faultyMethod(List<String>... l) {
    Object[] objectArray = l;        // List[] 是 Object[] 的子类型，合法且无警告
    objectArray[0] = Arrays.asList(42);
    String s = l[0].get(0);          // ClassCastException
}
```

编译器把 `List<String>...` 翻成 `List[]`，再因擦除翻成 `Object[]`，所以 `objectArray[0] = ...` 不会被拦住；读 `l[0].get(0)` 时编译器插入的 `checkcast String` 才失败。教程的结论：只要代码编译时没有 unchecked 警告，堆污染就不会发生。

### 7.3 `@SafeVarargs` 与 `@SuppressWarnings`

JLS 9.6.4.7：`@SafeVarargs` 是程序员对「方法体不会错误处理可变参数」的断言，它抑制的是**声明处与调用处**的 unchecked 警告，因此是「非局部效果」；`@SuppressWarnings("unchecked")` 只抑制声明处，是局部效果。它只能标在 `static`、`final` 或 `private` 的可变参数方法或构造器上；标在固定参数方法或可被覆写的方法上是编译错误。JLS 给出的理由是注解继承只对类生效，方法、接口、构造器都不继承，所以允许的那几种恰好都是不会被覆写的场合。

JDK 自己的 `Collections.addAll(Collection<? super T> c, T... elements)` 就是 JLS 点名的典型用法：它只读数组再往集合里加，警告是「无信息量的」。

## 8. 反射 API 全景

### 8.1 Class 对象从哪来

```java
Class<Sub> c = Sub.class;                       // 类字面量，编译期已知
Class<?> d = Class.forName("pkg.Sub");          // 运行期按二进制名查找，会初始化类
Class<?> e = new Sub(1).getClass();             // 从实例取，得到运行期类型
```

### 8.2 查找的两套方法

| 方法 | 范围 | 本机结果 |
|---|---|---|
| `getMethod(name, params)` | 本类及父类的 public 方法 | `getMethod(inheritedPub)` 声明类为 `Base` |
| `getDeclaredMethod` | 本类声明的全部方法（含 private），不含继承 | 对 `inheritedPub` 抛 `NoSuchMethodException` |
| `getDeclaredMethods` | 同上，数组形式 | 能找到 private 的 `secret` |
| `getField` / `getFields` | public 字段含继承 | `Sub.getFields()` 数量 3 |
| `getDeclaredField(s)` | 本类声明的字段 | `Sub.getDeclaredFields()` 数量 3 |

`getFields` 的 3 个是 `Base.pub`、`Sub.instFinal`、`Sub.STATIC_CONST`；`getDeclaredFields` 的 3 个是 `count`、`instFinal`、`STATIC_CONST`（本类全部字段，不含继承的 `pub`）。

### 8.3 调用与异常包装

```java
Method boom = c.getMethod("boom");
try { boom.invoke(s); }
catch (InvocationTargetException e) {
    // e.getCause() 是目标方法真正抛出的 IllegalStateException
}
```

`Method.invoke` 把目标方法抛出的任何异常包进 `InvocationTargetException`；反射机制自身的错误（找不到方法、无权访问、参数不匹配）则直接抛 `NoSuchMethodException`、`IllegalAccessException`、`IllegalArgumentException`。本机输出：

```text
Method.invoke 捕获 InvocationTargetException，cause=java.lang.IllegalStateException: boom-inner
私有构造器反射创建 count=3
```

私有构造器要先 `setAccessible(true)`，下一节讲它到底检查什么。

### 8.4 性能量级

本机粗测（20M 次，预热 2M，非 JMH，只看量级）：

```text
直接调用 1.2 ns/op，Method.invoke 6.1 ns/op，缓存 MethodHandle.invokeExact 3.2 ns/op
```

要点不在具体数字，而在：`Method.invoke` 每次调用都要做访问检查、参数装箱与拆箱；`MethodHandle` 在创建时就完成了访问检查，JIT 能把它当普通调用内联。生产代码里反射的常见优化是缓存 `Method` 对象并 `setAccessible(true)`，或者改用 `MethodHandle`。

## 9. 访问控制、强封装与 MethodHandles

### 9.1 `setAccessible(true)` 能绕过什么

JDK 25 `AccessibleObject.setAccessible` 文档给出的允许条件是以下之一：

- 调用方与声明类在同一模块；
- 成员是 public 且类是 public，且成员所在包对调用模块 exported；
- 成员是 `protected static`，且调用方是声明类的子类；
- 成员所在包对调用模块 open。

不满足就抛 `InaccessibleObjectException`。`trySetAccessible()`（Java 9 起）在失败时返回 `false` 而不抛异常；`canAccess(obj)` 查询当前是否可访问。

本机结果：

```text
public 字段默认 isAccessible(deprecated)=false，canAccess(obj)=true
本类私有字段 setAccessible(true) 后 count=5
String.value setAccessible(true) 抛 InaccessibleObjectException
String.value trySetAccessible()=false
```

第一行解释了 `isAccessible()` 为什么在 Java 9 被废弃：它只反映 `accessible` 标志（默认 false），对 public 成员也返回 false，名字有误导性；`canAccess` 才回答「我现在能不能访问」。

### 9.2 模块系统的两条线：export 与 open

- `exports` 让别的模块能访问 public 成员（编译期与普通调用）。
- `opens` 才允许深度反射（访问 private、`setAccessible(true)`）。
- 未命名模块（classpath 上的代码）的所有包默认 open，所以类路径应用里反射自己的代码总是成功；但 `java.base` 的 `java.lang` 没有 open 给未命名模块，`String.value` 就被拒绝。
- 需要在测试里深度反射 JDK 内部时，用 `--add-opens java.base/java.lang=ALL-UNNAMED`。旧参数 `--illegal-access=permit` 在 JDK 17 起已移除，本机 JDK 25 启动时输出：`OpenJDK 64-Bit Server VM warning: Ignoring option --illegal-access=permit; support was removed in 17.0`。

```mermaid
flowchart TD
    start["setAccessible(true)"]
    same["调用方与声明类同模块？"]
    pub["成员与类都 public<br/>且包已 exported？"]
    prot["protected static<br/>且调用方是子类？"]
    open["包对调用模块 open？"]
    ok["允许访问"]
    fail["InaccessibleObjectException<br/>trySetAccessible 返回 false"]
    start --> same
    same -- 是 --> ok
    same -- 否 --> pub
    pub -- 是 --> ok
    pub -- 否 --> prot
    prot -- 是 --> ok
    prot -- 否 --> open
    open -- 是 --> ok
    open -- 否 --> fail
    classDef pass fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef deny fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef check fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    class ok pass
    class fail deny
    class same,pub,prot,open check
```

### 9.3 `setAccessible(true)` 不能做的事：写不可变 final 字段

文档列出 `setAccessible(true)` 也**不能**打开写权限的 final 字段：任何类或接口的 `static final`、hidden class 的 `final` 字段、record 的 `final` 字段；这些字段只能读。本机结果与之完全一致：

```text
static final 写入抛 IllegalAccessException
普通实例 final 字段 setAccessible 后写入 instFinal=changed
record 的 x 字段修饰符=private final，访问器 getMethod("x")=int
record 字段 trySetAccessible=true
record 字段写入抛 IllegalAccessException: Can not set final int field RefLab$Rec.x to java.lang.Integer
```

普通实例 final 字段不在禁止列表里，反射可写；但有一个常见陷阱：`public static final String CONST = "常量"` 这类初始化表达式是常量表达式的字段属于 JLS 4.12.4 的「常量变量」，编译器会把值直接内联到读取处，反射改字段不影响已内联的读取。

### 9.4 MethodHandles.Lookup：权限在创建时定格

`Method.invoke` 每次调用都做访问检查；`MethodHandles.Lookup` 则在 `findVirtual` / `findGetter` 等**创建句柄时**做检查，之后 `invoke`、`invokeExact` 不再检查。`Lookup` 携带两类权限：

- `lookupClass`：以哪个类的身份访问；
- `lookupModes`：`PUBLIC=1`、`PRIVATE=2`、`PROTECTED=4`、`PACKAGE=8`、`MODULE=16`、`UNCONDITIONAL=32`。

`MethodHandles.lookup()` 返回的句柄拥有调用点的全部权限。`lookup.in(otherClass)` 会收缩权限：跨 nest 丢 `PRIVATE`、跨包丢 `PACKAGE`、跨模块丢 `MODULE`，只能降不能升。本机从未命名模块跳到 `String.class`：

```text
lookup.in(String) 后 lookupModes=1（PRIVATE=2，MODULE=16）
```

只剩 `PUBLIC`。

`MethodHandles.privateLookupIn(target, lookup)` 能拿到目标类的私有访问权限，但要求源 lookup 同时拥有 `MODULE` 与 `PRIVATE`，且目标包对调用模块 open。对 `java.base` 的 `String` 本机结果：

```text
跨模块未 open 调 privateLookupIn 抛 IllegalAccessException
```

这正是测试框架与依赖注入容器在 JDK 9+ 需要 `--add-opens` 的原因。

## 10. 运行期读取泛型信息：Type 与 AnnotatedType

### 10.1 五种 Type 实现

`Field.getType()` 返回擦除后的 `Class`；`Field.getGenericType()` 返回 `Type`，运行期可能是：

| 类型 | 对应源码形态 | 本机示例 |
|---|---|---|
| `Class` | 非泛型类型、原生类型 | `getGenericSuperclass()` 无泛型父类时返回 `Object` |
| `ParameterizedType` | `List<T>`、`ArrayList<String>` | `items` 字段：`java.util.List<T>` |
| `TypeVariable` | `T`、`U` | `actualTypeArguments[0]=T` |
| `WildcardType` | `? extends Number`、`? super Integer` | `genericMethod` 的形参 |
| `GenericArrayType` | `T[]`、`List<String>[][]` | `matrix` 字段 |

本机输出：

```text
field.getType()=interface java.util.List，getGenericType()=java.util.List<T>（类=ParameterizedTypeImpl）
ParameterizedType rawType=interface java.util.List，actualTypeArguments[0]=T
ArrayList.getGenericSuperclass()=java.util.AbstractList<E>（继承未指定参数时的形态=java.util.ArrayList<java.lang.String>）
二维泛型数组字段类型类=GenericArrayTypeImpl，toString=java.util.List<java.lang.String>[][]
```

### 10.2 泛型信息只在「声明处」存在

能读到的泛型信息全部来自 `Signature` 属性，所以只有静态声明的地方才有：字段类型、方法形参与返回类型、类的泛型父类与接口、类型参数的上界。运行期由 `new ArrayList<String>()` 创建的对象本身不携带 `String`，这就是 `l1.getClass() == l2.getClass()` 为 true 的原因。Spring 之类的框架依赖字段与方法的声明类型，而不是对象的运行期类型。

### 10.3 类型注解：TYPE_USE 与 AnnotatedType

```java
@Target({ElementType.TYPE_USE, ElementType.TYPE_PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface Marker {}

public List<@Marker String> annotatedField;
```

读法要经过 `AnnotatedType`：

```java
AnnotatedType argAt = ((AnnotatedParameterizedType) field.getAnnotatedType())
        .getAnnotatedActualTypeArguments()[0];
argAt.getAnnotations();     // [@GenLab.Marker()]
```

这类注解在 class 文件里走 `RuntimeVisibleTypeAnnotations`（JVMS 4.7.20），与挂在声明上的 `RuntimeVisibleAnnotations` 是两套属性。

## 11. 注解的声明、元素与默认值

### 11.1 注解接口就是接口

`@interface` 声明的类型在 class 文件里是一个带 `ACC_ANNOTATION | ACC_INTERFACE` 标志、继承 `java.lang.annotation.Annotation` 的接口。本机 `javap -v` 对 `TagType` 的输出：

```text
public interface AnnLab$TagType extends java.lang.annotation.Annotation
  flags: (0x2601) ACC_PUBLIC, ACC_INTERFACE, ACC_ABSTRACT, ACC_ANNOTATION
RuntimeVisibleAnnotations:
  java.lang.annotation.Inherited
  java.lang.annotation.Retention(value=RUNTIME)
  java.lang.annotation.Target(...)
```

### 11.2 元素的限制（JLS 9.6.1）

- 返回类型只能是：基本类型、`String`、`Class` 或 `Class<X>`、枚举、注解接口，以及以上类型的一维数组。`String[][]`、泛型参数、`throws` 子句都不允许。
- 不能带参数，不能是 `private`、`default` 或 `static` 方法。
- 元素名不能与 `Object` 或 `Annotation` 的 public / protected 方法签名等价：`equals`、`toString`、`hashCode`、`getClass`、`annotationType` 都不行。
- 禁止直接或间接自引用：`@interface A { A value(); }` 是编译错误。

### 11.3 默认值是读取时才套用的

JLS 9.6.2：**默认值不会被编译进注解，而是在读取注解时动态套用**。因此修改一个元素的 `default` 会影响修改之前编译、且未显式写该元素的 class。规范同时特别说明「有默认值的元素不是 default 方法」，注解接口里也不能声明 default 方法。

### 11.4 注解实例的真身

反射返回的注解实例是 JDK 用动态代理生成的对象。本机：

```text
注解实例类=jdk.proxy2.$Proxy2，是动态代理类=true
InvocationHandler=sun.reflect.annotation.AnnotationInvocationHandler
t.equals(clone)=true，hashCode 相等=true
```

`equals` 与 `hashCode` 按注解接口类型加元素值比较，所以两个由不同代理类实例承载、内容相同的注解相等。这说明第 13 节的代理机制不只是给业务接口用的，JDK 自己的注解实现就跑在上面。

## 12. 元注解：Retention、Target、Inherited、Repeatable 与反射读取

### 12.1 `@Retention`：三种保留策略

JLS 9.6.4.2：SOURCE 要求编译器保证注解不出现在二进制里；CLASS 与 RUNTIME 都要求写进二进制，但只有 RUNTIME 要求反射库必须在运行时提供；**局部变量声明上的注解、lambda 形参声明上的注解永远不保留在二进制里**，而写在局部变量类型上的注解（TYPE_USE）按保留策略保留。不写 `@Retention` 时按 CLASS 处理。

```mermaid
flowchart LR
    decl["@interface 上的 @Retention"]
    src["SOURCE"]
    cls["CLASS（默认）"]
    run["RUNTIME"]
    none["不进 class 文件<br/>javap 看不到任何注解属性"]
    invis["RuntimeInvisibleAnnotations<br/>在 class 里，反射读不到"]
    vis["RuntimeVisibleAnnotations<br/>反射 getAnnotation 可读"]
    local["局部变量声明 / lambda 形参声明上的注解"]
    never["永不保留，哪怕是 RUNTIME"]
    param["形参声明上的注解"]
    pvis["RuntimeVisibleParameterAnnotations"]
    decl --> src --> none
    decl --> cls --> invis
    decl --> run --> vis
    local --> never
    param --> pvis
    classDef policy fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef stored fill:#fef3c7,stroke:#d97706,color:#78350b
    classDef lost fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef special fill:#f3e8ff,stroke:#9333ea,color:#581c87
    class src,cls,run policy
    class invis,vis,pvis stored
    class none,never lost
    class decl,local,param special
```

本机 javap 对应证据：

```text
CLASS 保留策略的 ClassOnly 运行时 getAnnotation=null（javap -v 中以 RuntimeInvisibleAnnotations 存在于 class 文件）
SOURCE 保留策略的 SrcOnly 运行时 getAnnotation=null（javap -v 中无任何注解属性）
局部变量上的 RUNTIME 注解不进 class 文件（javap -v main 中无对应属性），值=null
```

`AnnLab$Base` 的 javap 片段：`RuntimeVisibleAnnotations` 下是 `TagType`、`Tags`、`MyStereotype`，`RuntimeInvisibleAnnotations` 下只有 `ClassOnly`；`AnnLab$SrcOnlyHolder` 没有任何注解属性；`AnnLab.main` 没有注解属性，而 `AnnLab.withParam(int)` 有 `RuntimeVisibleParameterAnnotations`，局部类 `AnnLab$1LocalAnn` 则保留了 `RuntimeVisibleAnnotations`。JVMS 4.7.17 对 RuntimeInvisible 的规定正是「不得通过反射 API 返回，除非 JVM 被实现特定的方式（如命令行开关）指示保留」。

### 12.2 `@Target`：声明上下文与类型上下文

JLS 9.6.4.1 把可标注位置分成两类：声明上下文（模块、包、类型与注解接口、方法、构造器、类型参数、字段、形参、局部变量、record 组件）和类型上下文（17 种，统一用 `TYPE_USE` 表示）。注解接口上不写 `@Target` 时，它适用于**所有声明上下文、不适用于任何类型上下文**。

### 12.3 `@Inherited`：只对类生效

JLS 9.6.4.3：`@Inherited` 表示类 C 上的注解会被 C 的**子类**继承。对方法、接口、构造器无效。本机：

```text
Sub.class.getAnnotation(TagType)=base
Sub.class.getDeclaredAnnotation(TagType)=null
接口标注 @TagType 类不继承：true
方法重写后子类方法 getAnnotation(OnMethod)=null
父类方法 getAnnotation(OnMethod)=@AnnLab.OnMethod("base-m")
getDeclaredAnnotationsByType 对 @Inherited=[]
```

要点：`getXxx` 系列沿父类链找并应用 `@Inherited`；`getDeclaredXxx` 系列只看本类直接存在的注解，忽略继承。接口上的 `@Inherited` 注解不会传给实现类，父类方法上的注解也不会传给覆写后的子类方法。

### 12.4 `@Repeatable`：编译成容器

```java
@Repeatable(Tags.class)
public @interface Tag { String value(); }
public @interface Tags { Tag[] value(); }

@Tag("t1") @Tag("t2")
public static class Base {}
```

JLS 9.6.4.8：重复标注在编译期被装进容器注解，所以 class 文件里直接存在的是 `Tags`。本机：

```text
重复标注时 getAnnotation(Tag.class)=null
getAnnotationsByType(Tag.class)=[@AnnLab.Tag("t1"), @AnnLab.Tag("t2")]
getAnnotation(Tags.class)=@AnnLab.Tags({@AnnLab.Tag("t1"), @AnnLab.Tag("t2")})
getDeclaredAnnotations 中的类型=[TagType, Tags, MyStereotype]
```

读重复注解必须用 `getAnnotationsByType` / `getDeclaredAnnotationsByType`，它们会穿透容器；`getAnnotation(Tag.class)` 遇到重复标注返回 `null`。容器注解的保留策略不能短于元素注解，可标注位置也必须覆盖元素注解的位置（JLS 9.6.3 的若干良构规则）。

### 12.5 元注解不会被 JDK 反射递归查找

```java
@MetaMarker
public @interface MyStereotype {}
@MyStereotype
public static class Base {}
```

```text
JDK getAnnotation(MyStereotype)=true
JDK getAnnotation(MetaMarker)（元注解在 MyStereotype 上）=null
```

JDK 的 `getAnnotation` 只查直接存在与 `@Inherited` 继承的注解，不会沿着「注解的注解」递归。Spring 的 `AnnotatedElementUtils` 是另一套工具：它的 API 文档说明自己定义了 Spring 的「元注解编程模型」，支持沿注解层级查找并合并属性（含 `@AliasFor` 别名与组合注解的属性覆盖），并明确写道「这些特性不是 JDK 自身的内省设施提供的」。Spring 的 `@Transactional`、`@Cacheable` 能被再标注到自定义注解上当成组合注解，靠的就是这一层，而不是 JDK 反射。

## 13. JDK 动态代理

### 13.1 最小例子

```java
SimpleService target = name -> "hello " + name;
SimpleService p = (SimpleService) Proxy.newProxyInstance(
        ProxyLab.class.getClassLoader(), new Class<?>[]{SimpleService.class},
        (proxy, method, args) -> "[" + method.getName() + "]" + method.invoke(target, args));
p.hello("Tom");   // [hello]hello Tom
```

三个参数：类加载器、接口数组、`InvocationHandler`。

### 13.2 生成出来的类长什么样

用 `-Djdk.proxy.ProxyGenerator.saveGeneratedFiles=true` 把代理类落盘后 javap：

```text
final class $Proxy0 extends java.lang.reflect.Proxy implements SimpleService
  flags: (0x0010) ACC_FINAL
  private static final java.lang.reflect.Method m0;   // Object.hashCode
  private static final java.lang.reflect.Method m1;   // Object.equals
  private static final java.lang.reflect.Method m2;   // Object.toString
  private static final java.lang.reflect.Method m3;   // SimpleService.hello

  public final java.lang.String hello(java.lang.String);
        1: getfield      java/lang/reflect/Proxy.h
        5: getstatic     m3
       16: invokeinterface InvocationHandler.invoke:(Object;Method;Object[])Object
       21: checkcast     class java/lang/String
       24: areturn
      Exception table:
         0..25   Class java/lang/Error                  -> athrow
         0..25   Class java/lang/RuntimeException       -> athrow
         0..25   any                                 -> new UndeclaredThrowableException
```

对照 JDK 25 `Proxy` 文档逐条印证：

- 代理类是 final、非抽象的，继承 `java.lang.reflect.Proxy` 并按创建时的顺序实现接口列表；`Proxy.isProxyClass` 为 true，`p instanceof SimpleService` 成立。
- 每个实例持有一个 `InvocationHandler`（字段 `Proxy.h`），每个接口方法对应一个 `static final Method` 字段，在 `static {}` 里通过 `Class.forName(...).getMethod(...)` 解析；接口在运行期变了会抛 `NoSuchMethodError`。
- 代理类名没有规范保证（文档只规定以 `$Proxy` 开头的命名空间保留给代理类）；本机接口非 public 且在未命名包，所以代理类也是包私有的。
- 相同加载器、相同接口顺序会复用缓存的同一个代理类（本机 `p.getClass() == p2.getClass()` 为 true）；接口顺序不同则生成不同的类。

### 13.3 调用分发的规则

```mermaid
flowchart LR
    client["proxy.hello<br/>proxy.toString<br/>proxy.equals"]
    gen["$Proxy0 的 final 方法"]
    handler["InvocationHandler.invoke<br/>(proxy, Method, Object[])"]
    invDef["InvocationHandler.invokeDefault<br/>(proxy, method, args)"]
    iface["接口里声明的 Method<br/>declaringClass = SimpleService"]
    obj["Object 的 equals / hashCode / toString<br/>declaringClass = Object<br/>args 为 null 或 Object[]"]
    tgt["handler 自己的逻辑<br/>通常转发给 target"]
    dflt["接口的 default 方法"]
    client --> gen --> handler
    gen -. handler 选择 .-> invDef --> dflt
    handler --> iface --> tgt
    handler --> obj --> tgt
    classDef proxy fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef handler fill:#f3e8ff,stroke:#9333ea,color:#581c87
    classDef meta fill:#fef3c7,stroke:#d97706,color:#78350b
    classDef target fill:#dcfce7,stroke:#16a34a,color:#14532d
    class client,gen proxy
    class handler,invDef handler
    class iface,obj,dflt meta
    class tgt target
```

- `Object` 的 `equals`、`hashCode`、`toString` 也分发给 handler，传入的 `Method` 声明类是 `Object`，`hashCode` 与 `toString` 的 `args` 是 `null`；`getClass` 是 `Object` 的 final 方法，不被覆写。本机 handler 的输出：

```text
invoke 收到 method=hello，declaringClass=SimpleService，参数类型=Object[]
invoke 收到 method=toString，declaringClass=Object，参数类型=null
invoke 收到 method=hashCode，declaringClass=Object，参数类型=null
invoke 收到 method=equals，declaringClass=Object，参数类型=Object[]
```

- handler 返回值必须能转成方法返回类型：`hello()` 的字节码是 `checkcast String`，`hashCode()` 是 `checkcast Integer` 再取 `int`，返回 `hashCode` 却给 `String` 就会在这条 `checkcast` 上抛 `ClassCastException`。
- 接口 default 方法默认也进 handler；要执行默认实现用 `InvocationHandler.invokeDefault(proxy, method, args)`，本机返回 `default-tag`。
- 多个接口有同名同参方法时，handler 收到的是接口列表里**最靠前**那个接口（或其父接口）的 `Method`，与调用时使用的引用类型无关。
- 异常：生成的代码对 `Error` 与 `RuntimeException` 原样重抛，其他 `Throwable` 包装成 `UndeclaredThrowableException`。文档的解释是 handler 抛出的受检异常必须能赋值给**所有**可能被调用的接口方法的 `throws` 子句，否则只能包装。本机 handler 抛 `Exception` 给一个只声明 `throws IOException` 的接口方法：

```text
接口未声明的受检异常包装为 UndeclaredThrowableException，cause=java.lang.Exception: unchecked-checked-boom
```

### 13.4 `newProxyInstance` 的限制

文档列出的约束，本机验证了两条：

```text
传入具体类抛 IllegalArgumentException：ProxyLab$GreeterImpl is not an interface
传入 sealed 接口抛 IllegalArgumentException：SealedApi is a sealed interface
```

完整清单：

- 所有元素必须是接口，且非 hidden、非 sealed；不能是类或基本类型。
- 接口不能重复；都必须对该类加载器可见；所有非 public 接口必须在同一包、同一模块。
- 多个接口存在同名同参方法时，返回类型要么全相同，要么至少一个能赋值给其他全部。
- 接口数量不超过 VM 限制（如 65535）。

代理类的包与模块归属也由文档规定：全是 public 接口且都在 exported / open 包里时，代理类放在一个未指定但无条件导出的包里；含非 public 接口时，代理类放在非 public 接口所在的包与模块；至少一个接口在非 exported 且非 open 的包且全是 public 时，代理类定义在动态模块的非导出包里，外部模块无法访问。

`Proxy.getProxyClass(ClassLoader, Class...)` 在 JDK 25 已废弃：在命名模块里生成的代理类被封装，外部模块用 `Constructor.newInstance` 会抛 `IllegalAccessException`，应直接用 `newProxyInstance`。

## 14. 子类代理与字节码生成：ByteBuddy 实测

### 14.1 为什么要子类代理

JDK 代理只能实现接口。目标类没有接口时，Spring 退到 CGLIB：运行时生成目标类的子类，覆写可覆写的方法，在覆写里插入拦截逻辑再调用父类实现。Spring 文档说明 CGLIB 已重打包进 `spring-core`。本节用 ByteBuddy 1.18.17 作为同类机制的实测代表。

### 14.2 实测代码与结果

```java
public static class GreeterImpl {
    public String hello(String n) { return "hi " + n; }
    public String outer() { return "outer->[" + hello("self") + "]"; }
    public final String finalHello(String n) { return "final hi " + n; }
}
public static final class FinalService { public String hi() { return "hi"; } }

static class Interceptor {
    @RuntimeType
    public static Object intercept(@Origin Method method, @SuperCall Callable<Object> zuper) throws Exception {
        return "[" + method.getName() + "]" + zuper.call();
    }
}

Class<? extends GreeterImpl> bbCls = new ByteBuddy()
        .subclass(GreeterImpl.class)
        .method(named("hello").or(named("finalHello")).or(named("outer")))
        .intercept(MethodDelegation.to(Interceptor.class))
        .make()
        .load(ProxyLab.class.getClassLoader(), ClassLoadingStrategy.Default.INJECTION)
        .getLoaded();
GreeterImpl g = bbCls.getConstructor().newInstance();
```

```text
生成子类名=ProxyLab$GreeterImpl$ByteBuddy$LwsVNyAY，父类=GreeterImpl
hello 被拦截=[hello]hi Tom
finalHello 未被拦截（final 方法不可覆写）=final hi Tom
outer 内部直接 this.hello(self) 对子类代理的结果=[outer]outer->[[hello]hi self]
ByteBuddy 代理 final 类失败=IllegalArgumentException
```

四条结论：

1. 子类代理就是普通的继承：`final` 类不能生成子类，`final` 方法不能覆写，`private` 方法与不同包父类的包私有方法实际不可见，都不能增强。这与 Spring 文档列出的 CGLIB 限制一致。
2. `outer()` 内部对 `this.hello("self")` 的调用发生了虚方法分派，走到子类的覆写版，于是又进了一次拦截器。**裸子类代理的自调用会命中拦截**，这与 Spring AOP 的表现相反，原因见第 15 节。
3. 拦截器通过 `@SuperCall` 拿到的 `Callable` 调用父类实现；拦截器也可以直接改写逻辑而不调父类。
4. 版本边界：本机用 `INJECTION` 加载策略时 JDK 25 打出 `sun.misc.Unsafe::objectFieldOffset has been called by net.bytebuddy...ClassInjector$UsingUnsafe...` 的「terminally deprecated」警告，说明这条注入路径依赖的 `Unsafe` 方法在将来的版本会被移除；需要长期稳定的代码应选用不依赖 `Unsafe` 的加载策略。

### 14.3 代理实例怎么创建：Objenesis

Spring 文档：被代理对象的构造器不会被调用两次，因为 CGLIB 代理实例通过 Objenesis 创建；如果 JVM 不允许绕过构造器，就可能看到两次调用与对应的 debug 日志。本机的 ByteBuddy 实验则直接调用了子类的无参构造器（它会调用 `GreeterImpl()`），所以构造器逻辑会执行一次；两种做法的差别在于「代理实例要不要跑一遍目标类的构造逻辑」。

## 15. 代理与 Spring AOP 的衔接

### 15.1 接口代理还是类代理

Spring Framework 7.1.1 文档《Proxying Mechanisms》的规则：

- 目标类实现了至少一个接口：默认用 JDK 动态代理，代理它实现的全部接口。
- 没有接口：用 CGLIB 子类代理。
- 强制类代理：XML 的 `proxy-target-class="true"`、`@EnableAspectJAutoProxy(proxyTargetClass = true)` 等；这些配置会合并成统一的自动代理创建器，取「最强」的设置。7.0 起 `@EnableAsync` 等单独的处理器也纳入同一套全局默认。
- 全局默认因环境而异：核心框架默认倾向接口代理，**Spring Boot 可能根据配置属性默认启用类代理**（即 `spring.aop.proxy-target-class`）。
- 7.0 起可以在单个 Bean 上用 `@Proxyable(INTERFACES)` 或 `@Proxyable(TARGET_CLASS)` 覆盖全局默认，`@Proxyable(interfaces=...)` 还能只暴露指定接口。

### 15.2 自调用为什么绕过代理

Spring 文档的原始解释：客户端代码持有的是**代理**的引用，对它的调用先经过拦截器再转发到目标对象；可一旦调用到达目标对象，目标对象内部对 `this` 的调用（如 `this.bar()`）走的是目标对象自己的引用，不再是代理。

本机用 JDK 代理复现了同样的结构：handler 把调用转发给一个独立的实现对象，`outer()` 内部调 `this.inner()`：

```text
通过代理调 outer() 结果=outer(inner-body)，handler 总拦截次数=1（内部 this.inner() 未经代理）
```

对比第 14 节 ByteBuddy 子类实例：那里没有独立的 target，子类实例本身就是目标，所以 `this.hello()` 分派到子类覆写并进入拦截器。Spring 的 CGLIB 代理虽然也是子类，但它内部持有一个独立的 target 引用并转发调用（这正是文档里「被代理对象的构造器不会被调用两次」那句的语境：代理实例与目标实例是两个对象），进入 target 后的自调用同样绕过代理。

```mermaid
flowchart LR
    client["客户端<br/>持有代理引用"]
    jdk["JDK 代理<br/>实现接口，持有 target"]
    cglib["Spring CGLIB 代理<br/>子类，同样持有 target 引用"]
    advice["拦截器链<br/>事务、缓存、自定义切面"]
    target["目标对象 target<br/>this 指向它自己"]
    self["this.inner()<br/>直接调用，不经过代理"]
    bb["ByteBuddy 裸子类实例<br/>自身就是 target"]
    bbself["this.hello()<br/>虚分派到子类覆写，再次拦截"]
    client --> jdk --> advice --> target --> self
    client --> cglib --> advice
    target -. 对比 .- bb --> bbself
    classDef proxy fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef adv fill:#f3e8ff,stroke:#9333ea,color:#581c87
    classDef tgt fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef bypass fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef contrast fill:#fef3c7,stroke:#d97706,color:#78350b
    class jdk,cglib proxy
    class advice adv
    class target,bb tgt
    class self bypass
    class bbself contrast
```

### 15.3 三种解法与优先级

文档给出的顺序：

1. **重构避免自调用**（首选，最不侵入）：把内部调用改成经过 Bean 引用，或把方法拆到另一个 Bean。
2. **自注入**：把自己（实际是代理）注入进来，内部通过这个引用调用。
3. **`AopContext.currentProxy()`**：文档原文「highly discouraged」「last resort」，它把代码与 Spring AOP 硬耦合，还要求 `ProxyFactory` 配置 `exposeProxy = true`。

AspectJ 的编译期织入与加载期织入没有自调用问题，因为它们直接改写字节码，不经过代理。

### 15.4 泛型作为注入限定符

Spring 文档《Using Generics as Autowiring Qualifiers》：除了 `@Qualifier`，泛型类型可以作为一种隐式限定。

```java
@Autowired private Store<String> s1;        // 注入 stringStore
@Autowired private Store<Integer> s2;       // 注入 integerStore
@Autowired private List<Store<Integer>> s;  // 只注入泛型为 Integer 的 Store Bean
```

它能工作的前提正是第 10 节：字段声明的泛型签名保存在 `Signature` 属性里，容器读取字段与 Bean 定义的泛型信息来筛选候选者。

## 16. 常见误解

1. **「泛型信息在运行期完全丢失」**。描述符被擦除，但 `Signature` 属性保留了声明处的泛型签名，`getGenericType()`、`getGenericSuperclass()` 能读到。
2. **「`List<Integer>` 是 `List<Number>` 的子类型」**。泛型不变；需要协变用 `? extends Number`，需要逆变用 `? super Integer`。
3. **「`? extends Number` 的 List 可以 `add` 除 `null` 以外的东西」**。不能，编译器只放行 `null`。
4. **「桥接方法是反编译工具的 bug」**。它是 javac 合成、带 `ACC_BRIDGE | ACC_SYNTHETIC` 的真实方法，raw 调用的 `ClassCastException` 就抛在这里。
5. **「`@SuppressWarnings("unchecked")` 与 `@SafeVarargs` 等价」**。前者只压声明处，后者同时压调用处，并且只能用在不会被覆写的方法和构造器上。
6. **「`isAccessible()` 返回 false 就是不能访问」**。它只是 `accessible` 标志，public 成员也返回 false；用 `canAccess(obj)`。
7. **「`setAccessible(true)` 万能」**。`static final`、record、hidden class 的 final 字段写不了；未 open 的包会抛 `InaccessibleObjectException`。
8. **「`--illegal-access=permit` 还能用」**。JDK 17 起已移除，JDK 25 直接忽略并打警告；要深度反射 JDK 内部用 `--add-opens`。
9. **「注解默认值编译进了 class」**。JLS 9.6.2：默认值在读取时动态套用，改默认值会影响已编译的 class。
10. **「RUNTIME 注解在局部变量上也能读到」**。局部变量声明上的注解永远不进 class 文件。
11. **「`getAnnotation` 能读到元注解与重复注解」**。元注解不递归查；重复标注要用 `getAnnotationsByType`。
12. **「`@Inherited` 对接口和方法也生效」**。只对类生效。
13. **「JDK 代理能代理类」**。只能代理非 sealed、非 hidden 的接口；类要用子类生成（CGLIB / ByteBuddy）。
14. **「handler 抛什么异常都原样抛出」**。`Error` 与 `RuntimeException` 原样；其他包装成 `UndeclaredThrowableException`。
15. **「CGLIB 代理的 final 方法也会走切面」**。final 方法不能覆写，不经过代理。
16. **「Spring 的自调用问题是因为 CGLIB 不够强」**。JDK 代理与 CGLIB 代理都有，根源是「代理持有独立 target 并转发」；裸子类代理反而没有这个问题。
17. **「Spring Boot 永远默认 CGLIB」**。文档说的是「可能根据配置属性默认启用类代理」，以 `spring.aop.proxy-target-class` 的实际值为准。
18. **「反射很慢所以不能用」**。单次调用比直接调用慢数倍，但缓存 `Method` 与句柄后多数业务开销可忽略；热路径才需要 `MethodHandle` 或代码生成。

## 17. 小结与练习

这篇笔记的主线是「编译期留下什么、运行期能读什么、还能生成什么」。泛型把类型检查前移到编译期，用擦除换迁移兼容；擦除改写描述符，`Signature` 属性保留声明处的签名，javac 用桥接方法修补覆写关系。反射按 `Signature` 还原泛型、按方法表查找成员，`setAccessible` 的边界由模块的 export 与 open 决定，`MethodHandle` 把访问检查提前到创建时。注解是挂在程序元素上的元数据，`@Retention` 决定它进不进 class 文件、反射读不读得到，`@Inherited` 只对类生效，`@Repeatable` 靠容器注解实现。JDK 动态代理凭接口列表生成 final 子类，所有方法调用都进 `InvocationHandler`；CGLIB / ByteBuddy 走子类路线以支持没有接口的类；Spring AOP 的自调用问题来自「代理持有独立 target」的结构，而不是某种代理实现不够强。

练习：

1. 写 `Node<T>` 与 `MyNode extends Node<Integer>`，用 `javap -c -p -v` 找出桥接方法，确认 `ACC_BRIDGE`、`ACC_SYNTHETIC` 与 `checkcast`。
2. 把 `MyNode.setData(Integer)` 的参数改成 `Object`，重新编译，观察桥接方法是否还生成，解释原因。
3. 写 `static <T> T[] of(T... items)` 并返回该数组，分别用 `String[] a = of("x")` 与 `Object[] b = of("x", 1)` 调用，打印两个数组的运行时类型并解释堆污染。
4. 用 `Field.getGenericType()` 读出 `Map<String, List<Integer>>` 字段的 `ParameterizedType`，逐层打印 `getActualTypeArguments()`。
5. 定义 `@Retention(RUNTIME) @Target({LOCAL_VARIABLE, PARAMETER})` 的注解，分别标在局部变量与方法形参上，用 `javap -v` 找出两者的差异。
6. 定义可重复注解并重复标注，分别用 `getAnnotation`、`getAnnotationsByType`、`getAnnotation(容器)` 读取，解释结果。
7. 在有 `module-info.java` 的项目里从另一个模块 `setAccessible(true)` 一个 private 字段，分别尝试 `exports` 与 `opens` 后的结果。
8. 用 `-Djdk.proxy.ProxyGenerator.saveGeneratedFiles=true` 保存代理类，`javap -c` 看 `hashCode()` 与 `hello()` 的异常表差异。
9. 让 handler 在 `hashCode()` 里返回 `String`，观察异常类型与抛出位置。
10. 用 ByteBuddy 给一个带 `final` 方法的类生成子类并拦截，确认 `final` 方法未被拦截；再把 Spring 的 `@Transactional` 标在一个内部自调用的方法上，验证事务未生效。
