---
uid: 2026-12-26-0001
title: 设计模式：GoF 23 种与常用十种（以 Java 与 Spring 为例）
type: concept
domain: 通用工程
stack: design-patterns
topic: 设计模式/GoF
status: seed
created: 2026-12-26
updated: 2026-12-26
source:
  - 用户指派：自检清单阶段一 P1「设计模式：创建型 / 结构型 / 行为型，常用 8 个能讲透」（2026-12-26 选定专题，新建 通用工程/设计模式/ 目录）；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
  - 本机实测环境：OpenJDK 25.0.4.1 LTS（Temurin），Linux 7.3.6-16-omarchy；实测程序为 ~/.local/share/kb-lab/patterns/src/PatternLab.java
  - Refactoring.Guru Design Patterns（模式定义、22 种目录、按意图分类、历史、对模式的批评）https://refactoring.guru/design-patterns
  - Refactoring.Guru Classification of patterns https://refactoring.guru/design-patterns/classification
  - Refactoring.Guru History of patterns（Christopher Alexander 与 1994 年 GoF 原著）https://refactoring.guru/design-patterns/history
  - Refactoring.Guru Criticism of patterns https://refactoring.guru/design-patterns/criticism
  - JDK 25 java.lang.reflect.Constructor 文档（newInstance 对枚举类抛 IllegalArgumentException）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/reflect/Constructor.html
  - JDK 25 java.lang.Integer 文档（valueOf 缓存 -128 到 127、value-based 类）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Integer.html
  - JDK 25 java.util.AbstractList 文档（骨架实现：只实现 get 与 size 得到不可修改列表）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/AbstractList.html
  - JDK 25 java.io.BufferedInputStream 文档（为另一个输入流增加缓冲与 mark/reset）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/io/BufferedInputStream.html
  - JDK 25 java.io.InputStreamReader 文档（字节流到字符流的桥）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/io/InputStreamReader.html
  - JDK 25 java.net.http.HttpRequest 文档（通过 Builder 构建、可从已有请求复制）https://docs.oracle.com/en/java/javase/25/docs/api/java.net.http/java/net/http/HttpRequest.html
  - JDK 25 java.util.Observable 文档（Java 9 起废弃的原因与替代方案）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Observable.html
  - JDK 25 java.util.Calendar 文档（getInstance 按 Locale 与时区返回日历）https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Calendar.html
  - Spring Framework 7.1.1 文档 Additional Capabilities of the ApplicationContext（事件机制即观察者模式、@EventListener、@Async、@Order）https://docs.spring.io/spring-framework/reference/core/beans/context-introduction.html
  - Spring Framework 7.1.1 文档 Interception（HandlerInterceptor 的 preHandle 返回 false 时跳过后续链）https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/handlermapping-interceptor.html
  - Spring Framework 7.1.1 文档 Using the JDBC Core Classes（JdbcTemplate 负责资源创建释放与核心流程、回调接口）https://docs.spring.io/spring-framework/reference/data-access/jdbc/core.html
  - Spring Framework 7.1.1 文档 Proxying Mechanisms（代理模式在 Spring AOP 中的落地）https://docs.spring.io/spring-framework/reference/core/aop/proxying.html
related:
  - "[[设计模式：GoF 23 种与常用十种（以 Java 与 Spring 为例）（面试题）]]"
  - "[[Java 面向对象核心机制]]"
  - "[[Java 泛型、反射、注解与动态代理]]"
  - "[[常见数据结构与并发构件的手写实现]]"
  - "[[Java IO、NIO 与 AIO：阻塞、多路复用与零拷贝]]"
  - "[[Java 集合框架]]"
  - "[[Spring 核心机制：IoC、AOP 与事务]]"
  - "[[Spring MVC 核心机制：请求流程、参数绑定与拦截器]]"
  - "[[Java 并发核心机制]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/通用工程
  - stack/design-patterns
  - type/concept
  - status/seed
---

# 设计模式：GoF 23 种与常用十种（以 Java 与 Spring 为例）

> 这篇笔记把 GoF 的 23 种设计模式放回 Java 与 Spring 的真实代码里讲：先给出三类模式的地图，再挑出框架里出现最多的十种逐一讲清意图、结构、取舍与 JDK / Spring 实例，最后给出辨认易混模式的判定方法。所有带「本机实测」字样的结论都在 JDK 25 上运行过验证程序，而不是凭记忆。

## 1. 设计模式是什么，为什么要学

### 1.1 定义

Refactoring.Guru 的定义：设计模式是「软件设计中常见问题的典型解决方案」，每一个模式都像一张蓝图，可以按你的具体设计问题去定制。两个要点：

- 模式是「典型」而不是「唯一」：同一个问题可能有多种模式可选，选择取决于约束。
- 模式是蓝图而不是代码库：它描述角色与协作关系，落到具体语言里会有不同写法。

模式与算法的区别：算法是达到某个目标的明确步骤，输入确定则输出确定；模式是问题的解决方案结构，描述谁和谁协作、谁负责什么，不规定每一步怎么做。

### 1.2 来历与规模

模式概念最早由建筑学家 Christopher Alexander 在《A Pattern Language》中提出，用来描述城镇与建筑的设计词汇。1994 年 Erich Gamma、John Vlissides、Ralph Johnson、Richard Helm 四人出版《Design Patterns: Elements of Reusable Object-Oriented Software》，把这套思想搬到面向对象编程，书中收录 23 种模式，后来被简称为「GoF 书」。

一个常被忽略的细节：Refactoring.Guru 的目录只收录 22 种，比 GoF 原书少了「解释器（Interpreter）」。读不同资料时看到「22 种」与「23 种」的差异，原因就在这里。

### 1.3 按意图分三类，按规模分三层

Refactoring.Guru 按意图把模式分成三组：

- 创建型模式：提供对象创建机制，提升灵活性与既有代码复用。
- 结构型模式：解释如何把对象和类组装成更大的结构，同时保持结构灵活高效。
- 行为型模式：负责对象之间的有效沟通与职责分配。

按规模与适用范围则分三层：最底层、只适用于单一语言的叫「惯用法（idiom）」；最通用、可以用来设计整个应用架构的叫「架构模式」；介于两者之间的才是本文讨论的「设计模式」。

### 1.4 为什么值得学

模式提供的是一套团队共用的词汇：说「这里用责任链」比描述一大段对象关系更快。反过来，不知道这些词的人读框架源码时会反复重新发明同样的结构，却叫不出名字。

### 1.5 边界与实测环境

- 本文以 Java 与 Spring 为例，因为库内其他专题都围绕它们展开；模式本身与语言无关。
- 本机实测：OpenJDK 25.0.4.1，实验程序 `PatternLab.java`，覆盖单例的攻击面、装箱缓存、装饰器的包装顺序、模板方法的骨架实现、观察者与责任链等。
- 规范与文档依据：JDK 25 API 文档、Spring Framework 7.1.1 参考文档、Refactoring.Guru 的模式目录与分类说明。

## 2. 23 种模式的地图

下表按三类列出全部 23 种模式：意图一栏是本文的归纳，实例一栏是 JDK 或 Spring 里的对应物。标星号的十种是第 3 至 5 节展开讲的「常用十种」，选择标准是它们在 JDK 与 Spring 里出现频率最高、最容易与相邻模式混淆。

```mermaid
flowchart LR
    subgraph 创造对象
        c1["单例 ★"]
        c2["工厂方法 ★"]
        c3["抽象工厂"]
        c4["建造者 ★"]
        c5["原型"]
    end
    subgraph 组装对象与类
        s1["装饰器 ★"]
        s2["适配器 ★"]
        s3["代理 ★"]
        s4["外观"]
        s5["组合"]
        s6["享元"]
        s7["桥接"]
    end
    subgraph 对象之间如何协作
        b1["策略 ★"]
        b2["模板方法 ★"]
        b3["观察者 ★"]
        b4["责任链 ★"]
        b5["状态"]
        b6["命令"]
        b7["迭代器"]
        b8["中介者"]
        b9["备忘录"]
        b10["访问者"]
        b11["解释器"]
    end
    classDef creational fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef structural fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef behavioral fill:#f3e8ff,stroke:#9333ea,color:#581c87
    class c1,c2,c3,c4,c5 creational
    class s1,s2,s3,s4,s5,s6,s7 structural
    class b1,b2,b3,b4,b5,b6,b7,b8,b9,b10,b11 behavioral
```

| 类别 | 模式 | 意图 | JDK / Spring 实例 |
|---|---|---|---|
| 创建型 | 单例 ★ | 一个类只有一个实例，并提供全局访问点 | `Runtime.getRuntime()`；Spring 容器的 singleton 作用域 |
| 创建型 | 工厂方法 ★ | 定义创建对象的接口，由子类决定实例化哪个类 | `Collection.iterator()`；`Calendar.getInstance()` 按参数返回子类 |
| 创建型 | 抽象工厂 | 创建一族相关对象，不指定具体类 | `Charset.newEncoder()` / `newDecoder()` 成族创建 |
| 创建型 | 建造者 ★ | 分步构造复杂对象，分离构造与表示 | `HttpRequest.newBuilder()`；`Stream.builder()` |
| 创建型 | 原型 | 通过克隆已有对象创建新对象 | `Object.clone()`；拷贝构造器 |
| 结构型 | 装饰器 ★ | 不改接口、在运行期为对象加职责 | `BufferedInputStream` 包装任意 `InputStream` |
| 结构型 | 适配器 ★ | 把一个接口转换成客户端期望的另一个接口 | `InputStreamReader` 把字节流变成字符流 |
| 结构型 | 代理 ★ | 控制对目标对象的访问 | JDK 动态代理；Spring AOP |
| 结构型 | 外观 | 为子系统提供统一的高层入口 | `JdbcTemplate`；`Files.readAllLines()` |
| 结构型 | 组合 | 把对象组合成树，统一处理叶子与容器 | `java.awt.Container` / `JPanel` 既是组件又能装组件 |
| 结构型 | 享元 | 共享细粒度对象以节省内存 | `Integer.valueOf()` 缓存；字符串常量池 |
| 结构型 | 桥接 | 把抽象与实现分离，各自独立变化 | JDBC 的接口与各厂商驱动 |
| 行为型 | 策略 ★ | 把算法封装成可互换的对象 | `Comparator`；`RejectedExecutionHandler` |
| 行为型 | 模板方法 ★ | 父类定骨架，子类补步骤 | `AbstractList`；`JdbcTemplate` 与回调接口 |
| 行为型 | 观察者 ★ | 一对多依赖，状态变化时通知所有依赖者 | `PropertyChangeSupport`；Spring 事件 |
| 行为型 | 责任链 ★ | 请求沿处理者链传递，每个处理者决定处理或传递 | Spring `HandlerInterceptor`；Servlet Filter |
| 行为型 | 状态 | 对象行为随内部状态改变而改变 | `Thread.State` 与线程的各种行为 |
| 行为型 | 命令 | 把请求封装成对象，支持撤销、排队、记录 | `Runnable` / `Callable`；`ThreadPoolExecutor` 的任务队列 |
| 行为型 | 迭代器 | 顺序访问聚合内部元素而不暴露内部结构 | `Iterable` / `Iterator` |
| 行为型 | 中介者 | 把对象间网状交互收敛成通过中介的星形交互 | `DispatcherServlet` 作为前端控制器 |
| 行为型 | 备忘录 | 不破坏封装地保存并恢复对象内部状态 | 撤销栈；序列化快照 |
| 行为型 | 访问者 | 不改元素类结构就新增作用于元素的操作 | `java.nio.file.FileVisitor` |
| 行为型 | 解释器 | 给定语法，定义解释器来解释句子 | 正则 `Pattern`、`MessageFormat`；Refactoring.Guru 目录未收录 |

文字结论：三类分别回答三个问题——对象从哪里来、对象怎么组装、对象之间怎么协作。记模式时先归类，再记「它在框架里长什么样」。

## 3. 创建型：单例、工厂方法、建造者

### 3.1 单例：意图与四种写法

意图：一个类只有一个实例，并提供全局访问点。Java 里常见四种写法：

```java
// 饿汉：类加载时创建，简单且线程安全
final class Hungry { private static final Hungry I = new Hungry(); static Hungry inst() { return I; } }

// 静态内部类：首次调用 inst() 时才加载 Holder，延迟且线程安全
final class Holder { private static class H { static final Holder I = new Holder(); } static Holder inst() { return H.I; } }

// 双重检查锁：实例字段必须 volatile，防止读到未构造完成的对象
final class Dcl { private static volatile Dcl I; static Dcl inst() { if (I == null) synchronized (Dcl.class) { if (I == null) I = new Dcl(); } return I; } }

// 枚举：由语言保证单例
enum EnumSingleton { INSTANCE; }
```

前三种依赖 JLS 的类初始化锁与 `volatile` 语义，实现细节与坑见 [[常见数据结构与并发构件的手写实现]] 的单例一节。本节重点在它们的**攻击面**。

### 3.2 单例的三条攻击路径与本机实测

「只创建一次」是类的承诺，但 Java 提供了三种绕过构造器的手段：

```java
Constructor<NaiveSingleton> c = NaiveSingleton.class.getDeclaredConstructor();
c.setAccessible(true);
NaiveSingleton second = c.newInstance();       // 私有构造器照样能调
```

本机结果：

```text
反射调用私有构造器：是否同一实例=false
反射创建枚举实例抛 IllegalArgumentException: Cannot reflectively create enum objects
反序列化 NaiveSingleton（无 readResolve）：是否同一实例=false
反序列化 SafeSingleton（readResolve）：是否同一实例=true
反序列化枚举：是否同一实例=true
实现 Cloneable 且直接 super.clone()：克隆得到的是否同一实例=false
Object.clone() 是 protected，反射调用它要先 open java.lang（本机未 open：true）
```

```mermaid
flowchart LR
    r["反射<br/>getDeclaredConstructor + setAccessible"]
    s["序列化再反序列化"]
    k["克隆<br/>实现 Cloneable 并 super.clone"]
    cls["类单例<br/>私有构造器"]
    broken["出现第二个实例"]
    guard["防御：readResolve 返回 I<br/>clone 返回 I 或抛异常"]
    en["枚举单例"]
    safe["语言层保证<br/>Constructor.newInstance 对枚举抛异常<br/>枚举按名字序列化"]
    r --> cls --> broken
    s --> cls
    k --> cls
    cls -- 加上防御 --> guard
    r --> en
    s --> en --> safe
    classDef attack fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef plain fill:#fef3c7,stroke:#d97706,color:#78350b
    classDef defense fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef enums fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    class r,s,k attack
    class cls,broken plain
    class guard defense
    class en,safe enums
```

三条结论：

1. 类单例的私有构造器挡不住反射；JDK 25 `Constructor.newInstance` 文档明确：构造器属于枚举类时抛 `IllegalArgumentException`，所以枚举单例是唯一无法用反射伪造的实现。
2. 序列化会绕过构造器创建新对象；类单例必须实现 `readResolve()` 返回已有实例。枚举常量只按名字序列化，反序列化得到的仍是同一个实例。
3. 实现了 `Cloneable` 并调用 `super.clone()` 的类可以被克隆出第二个实例，单例应当要么不实现 `Cloneable`，要么在 `clone()` 里返回 `inst()` 或直接抛异常。

单例的真正代价不是实现，而是它让类持有全局状态：难以替换、难以测试、隐藏依赖。在 Spring 里更常见的做法是把「单例」交给容器：singleton 作用域是「每个容器一个实例」，由容器保证而不是由类保证，与 GoF 单例不是一回事（见 [[Spring 核心机制：IoC、AOP 与事务]] 的 Bean 作用域一节）。

### 3.3 工厂方法：把「创建哪个类」推迟到子类或运行期

先分清三个常被混用的词：

- 简单工厂（静态工厂方法）：一个静态方法按参数返回不同对象。它不是 GoF 模式，但 JDK 里到处都是。
- 工厂方法：定义创建对象的接口，让子类决定实例化哪个类。多态是它的核心。
- 抽象工厂：创建一族相关对象。

JDK 里的简单工厂：

```java
Calendar.getInstance();                               // 本机实际类 GregorianCalendar
Calendar.getInstance(new Locale("ja", "JP", "JP"));   // 本机实际类 JapaneseImperialCalendar
List.of(1);                                           // 本机实际类 ImmutableCollections$List12
NumberFormat.getCurrencyInstance(Locale.CHINA);       // 本机实际类 DecimalFormat
```

调用方只依赖 `Calendar` 这个抽象，拿到哪个子类由 Locale 与时区决定；这就是「把创建推迟到运行期」。`Integer.valueOf(int)` 也是静态工厂：JDK 25 文档说明它总是缓存 -128 到 127 的值，并可能缓存更多，这是工厂方法与享元模式的结合点（见 4.4 节）。

工厂方法的 JDK 实例是 `Collection.iterator()`：接口声明「给我一个迭代器」，`ArrayList` 与 `LinkedList` 各自返回自己的实现，调用方不关心具体类型。Spring 容器里的 `@Bean` 方法与 `FactoryBean` 接口是工厂模式在依赖注入里的落地：对象的创建集中交给工厂，业务代码只声明依赖。

抽象工厂的 JDK 实例是 `Charset`：`newEncoder()` 与 `newDecoder()` 成族地创建编码器与解码器，保证同一 `Charset` 产出的两者配对；换一个 `Charset` 实现，整族对象一起换。

取舍：工厂层次会带来更多类与接口；当实现只有一个、且短期内不会增加时，直接 `new` 或静态工厂更简单。

### 3.4 建造者：分步构造不可变对象

问题：构造器参数多于三四个、其中不少是可选项时，会出现「伸缩式构造器」——一长串重载，调用方靠数参数位置区分；对象一旦构造就不可变，又要求所有参数一次到齐。

JDK 11 的 `HttpRequest` 用建造者解决：

```java
HttpRequest req = HttpRequest.newBuilder(URI.create("https://example.com/api"))
        .timeout(Duration.ofSeconds(5))
        .header("Accept", "application/json")
        .GET()
        .build();
```

本机输出：

```text
method=GET，timeout=PT5S，Accept=application/json
从已有请求复制并过滤头：复制后 Accept 存在=false，timeout 仍在=PT5S
未设置 URI 就 build() 抛 IllegalStateException: uri is null
```

文档要点：`HttpRequest` 实例只能通过 builder 获得；设置完所有必填项后 `build()` 返回请求；builder 可以被复制并修改多次，用来构建只差个别参数的多个请求（Java 16 起的 `newBuilder(request, filter)` 就是这种复制）。

建造者的三条工程价值：

1. 可读性：方法名代替参数位置。
2. 不变性：对象在 `build()` 时刻一次性完成，之后只读。
3. 校验集中：必填项缺失在 `build()` 处统一报错，而不是散落在 setter 里。

边界：字段少、全部必填时，record 的规范构造器更直接；建造者适合「多字段、多可选、需要不可变」的对象。

### 3.5 抽象工厂与原型：两种次要的创建方式

抽象工厂已在 3.3 节以 `Charset` 为例说明，它的代价是「新增一种产品就要改所有工厂接口」，适合产品族稳定、实现多样的场合。

原型的 JDK 载体是 `Object.clone()`，它做的是浅拷贝：本机实测 `Person.clone()` 后副本的 `tags` 与原对象共享同一个列表，向副本添加元素原对象也能看到。拷贝构造器 `Person(Person o)` 则可以自己决定深浅。实践里优先用拷贝构造器或 record，`Cloneable` 没有任何方法，只是一个告诉 `Object.clone()` 可以执行的标记。

## 4. 结构型：装饰器、适配器、代理

### 4.1 装饰器：同接口、包一层、加一点

意图：不改变接口的前提下，在运行期给对象动态添加职责。JDK 25 `BufferedInputStream` 文档的第一句就是标准定义：「为另一个输入流添加功能，即缓冲输入以及支持 mark 与 reset 方法」。本机实测：

```text
FileInputStream.markSupported()=false
BufferedInputStream.markSupported()=true（装饰器在运行期加上 mark/reset）
```

同样的 `FileInputStream` 实例，包一层就多了能力，而且客户端拿到的仍是 `InputStream` 类型。`java.io` 的整条包装链是装饰器的教科书：

```text
new BufferedReader(new InputStreamReader(new BufferedInputStream(new FileInputStream(f)), UTF_8))
```

```mermaid
flowchart LR
    user["客户端代码"]
    br["BufferedReader<br/>装饰器：加 readLine、缓冲"]
    isr["InputStreamReader<br/>适配器：字节流变字符流"]
    bis["BufferedInputStream<br/>装饰器：加缓冲与 mark/reset"]
    fis["FileInputStream<br/>被包装的源"]
    user --> br --> isr --> bis --> fis
    classDef deco fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef adp fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef src fill:#fef3c7,stroke:#d97706,color:#78350b
    class br,bis deco
    class isr adp
    class fis,src src
```

装饰顺序会影响语义，这是装饰器最容易出错的地方。本机用一个计数装饰器验证：

```java
class CountingInputStream extends FilterInputStream {
    long count;
    public int read(byte[] b, int off, int len) throws IOException { int n = in.read(b, off, len); if (n > 0) count += n; return n; }
}
```

```text
计数器在缓冲区内侧：用户只读 10 字节，但底层已读 8192 字节（缓冲区预读）
计数器在缓冲区外侧：底层按块读取，但传给用户的字节数 10
```

同一个计数器，放在 `BufferedInputStream` 里面数的是「从文件读了多少」，放在外面数的是「交给用户多少」。装饰器链的每一层只知道自己与下一层，语义由位置决定。

装饰器与继承的区别：继承在编译期固定行为，每加一种组合就多一个子类；装饰器在运行期按需组合，组合数是层数的线性和而不是笛卡尔积。代价是层次多、调试时看到的对象类型是外层包装而不是源。`BufferedInputStream` 文档还有一条 API 注意事项：包装之后不要再直接使用底层流，也不要再包另一层。

### 4.2 适配器：接口不兼容时的转换层

意图：把一个类的接口转换成客户端期望的另一种接口，让原本不能协作的类可以协作。JDK 25 `InputStreamReader` 文档的定义：「从字节流到字符流的桥，它读取字节并用指定字符集解码成字符」。本机实测它的父类是 `Reader`，而它包装的是 `InputStream`——这就是适配：对外是 `Reader`，对内是 `InputStream`。

Java 只能单继承，所以适配器几乎都用「对象适配器」（组合被适配对象），而不是「类适配器」（多重继承）。`InputStreamReader` 内部持有一个 `StreamDecoder` 完成解码，自己只负责把 `Reader` 的调用转过去。

适配器与装饰器的差别只有一句话：适配器**改变**接口，装饰器**保持**接口。`InputStreamReader` 让只会用 `Reader` 的代码能读字节流，接口变了；`BufferedReader` 让会用 `Reader` 的代码继续用 `Reader`，只是多了行为。

### 4.3 代理：控制访问，而不是增加功能

意图：为其他对象提供一种代理，以控制对这个对象的访问。代理与被代理对象接口相同，这一点与装饰器一样；区别在目的：装饰器是给对象加功能，代理是管住对对象的访问——延迟创建、权限检查、远程调用、日志与事务。

JDK 动态代理与 Spring AOP 是 Java 里最重要的代理实现：`Proxy.newProxyInstance` 在运行期生成实现接口的类，把调用转给 `InvocationHandler`；Spring 用它或 CGLIB 子类实现声明式事务、缓存等切面。机制细节见 [[Java 泛型、反射、注解与动态代理]]，Spring 里的选择与自调用问题见 [[Spring 核心机制：IoC、AOP 与事务]]。

### 4.4 外观、组合、享元、桥接

外观：为子系统里的一群接口提供一个统一的高层入口，让子系统更容易使用。Spring 的 `JdbcTemplate` 文档写得很直白：它是 JDBC 核心包的中心类，「负责资源的创建与释放，帮你避免忘记关连接这类常见错误；执行 JDBC 核心流程的基本任务（语句创建与执行），应用代码只需要提供 SQL 并提取结果」。JDBC 的连接、语句、结果集、异常翻译被收进一个门面，业务代码只写 SQL。JDK 里 `Files.readAllLines()` 也是门面：一行代码背后组合了文件系统 provider、通道与解码。

组合：把对象组合成树形结构，使客户端对单个对象与组合对象的使用具有一致性。`java.awt.Container` 继承 `Component` 又能容纳 `Component`，`JPanel` 既是组件又是容器。本机实测：`root.add(new JLabel("leaf-1"))`，`root.add(child)`，`root.getComponents().length` 为 2，`child.getParent() == root` 为 true。DOM 的 `Node`、文件系统的文件与目录都是同一结构。

享元：通过共享细粒度对象减少内存占用与创建开销。JDK 的装箱缓存就是享元：JDK 25 `Integer.valueOf` 文档说明「总是缓存 -128 到 127 范围内的值，并可能缓存范围外的其他值」。本机实测：

```text
Integer.valueOf(127) 两次是否同一对象=true
Integer.valueOf(128) 两次是否同一对象=false
自动装箱 127 == 127：true（编译器把装箱写成 Integer.valueOf）
自动装箱 128 == 128：false
Long.valueOf(127L) 是否同一对象=true
Character.valueOf('a') 是否同一对象=true
常量折叠："hel" + "lo" == "hello"：true
new String 与字面量是否同一对象=false，intern 后=true
```

享元的代价是「相等」与「同一」被混用：`Integer` 文档把 `Integer` 列为 value-based 类，要求把相等的实例视为可互换、不要拿实例做同步。用 `==` 比较包装类型、用 `Integer` 做锁，都是踩在享元缓存边界上的错误。

桥接：把抽象部分与实现部分分离，使它们可以独立变化。JDBC 是最常见的例子：`Connection`、`Statement` 等接口是抽象，各厂商驱动是实现，抽象与实现之间由 `java.sql.Driver` 这一层对接，新增数据库不需要改调用方代码。它和适配器都解决「两个层次协作」，区别是适配器在事后补救不兼容的类，桥接在设计时就刻意分开两个可变化的维度。

## 5. 行为型：策略、模板方法、观察者、责任链

### 5.1 策略：把「怎么做」换成可替换的对象

意图：定义一族算法，把它们各自封装起来，使它们可以互换；算法的变化不影响使用它的客户端。JDK 里最成熟的策略接口是 `Comparator`：

```java
Comparator<String> byLenThenAlpha = Comparator.comparingInt(String::length).thenComparing(Comparator.naturalOrder());
words.sort(byLenThenAlpha);        // 本机输出 [fig, date, kiwi, pear, apple]
```

`List.sort` 是客户端，排序策略作为参数传入；换一个 `Comparator` 就换一种顺序，`List` 的代码一行不改。当策略很多且按名字选取时，用一张表代替 `switch`：

```java
Map<String, DoubleUnaryOperator> table = Map.of("normal", p -> p, "vip", p -> p * 0.9, "bigvip", p -> p * 0.8);
table.get("vip").applyAsDouble(100);   // 本机输出 90.0
```

在 Java 8 之前，每种策略都是一个实现某接口的类；有了 lambda，策略模式经常退化成「传一个函数」。Refactoring.Guru 在批评模式的一页也点了这个例子：策略模式在多数现代语言里可以用一个匿名函数实现。

策略与密封类型的取舍：如果算法集合是**封闭**的、数量固定，密封接口（Java 17）加 `switch` 模式匹配（Java 21）更直接，编译器会检查穷尽：

```java
sealed interface Discount permits Normal, Vip, BigVip {}
double pay = switch (d) { case Normal n -> price; case Vip v -> price * 0.9; case BigVip b -> price * 0.8; };   // 本机输出 80.0
```

策略模式的价值在**开放**：调用方不认识具体策略，新增策略不改调用方代码。当策略需要由外部扩展、由容器注入、或在运行期配置时，仍应选策略模式；否则 `switch` 更轻。

Spring 里的策略：`PlatformTransactionManager` 的多种实现、`HandlerMapping` 的多种映射策略、`RejectedExecutionHandler` 的四种拒绝策略（见 [[Java 并发核心机制]]），都是「客户端面向接口，具体策略可替换」。

### 5.2 模板方法：父类定骨架，子类补细节

意图：在父类中定义算法的骨架，把某些步骤推迟到子类；子类可以重定义某些步骤而不改变算法结构。最朴素的写法：

```java
abstract class AbstractJob {
    final void run() {            // 模板方法用 final 固定骨架
        before();                 // 钩子：有默认实现，子类可覆盖
        Object r = execute();     // 抽象步骤：子类必须实现
        after(r);                 // 钩子
    }
    void before() { System.out.println("默认前置：打开连接"); }
    abstract Object execute();
    void after(Object r) { System.out.println("默认后置：关闭连接，结果=" + r); }
}
```

本机输出：子类只覆盖 `before()` 与 `execute()`，`after()` 走默认实现，`run()` 的调用顺序完全由父类决定。

```mermaid
flowchart TD
    run["模板方法 run()<br/>final，固定骨架"]
    before["钩子 before()<br/>默认实现，子类可选覆盖"]
    exec["抽象步骤 execute()<br/>子类必须实现"]
    after["钩子 after()<br/>默认实现，子类可选覆盖"]
    sub1["子类 A<br/>覆盖 before 与 execute"]
    sub2["子类 B<br/>只覆盖 execute"]
    run --> before --> exec --> after
    sub1 -. 实现 .-> exec
    sub2 -. 实现 .-> exec
    classDef frame fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef hook fill:#fef3c7,stroke:#d97706,color:#78350b
    classDef must fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef sub fill:#f3e8ff,stroke:#9333ea,color:#581c87
    class run frame
    class before,after hook
    class exec must
    class sub1,sub2 sub
```

JDK 把这一思想推广成「骨架实现类」。`AbstractList` 文档：实现一个不可修改的列表，只需继承它并提供 `get(int)` 与 `size()`；要可修改，还要覆写 `set(int, E)`；列表大小可变，再覆写 `add(int, E)` 与 `remove(int)`。迭代器与 `indexOf`、`equals` 等方法全部由骨架基于这几个「随机访问」方法实现。本机实测：

```text
只实现 get 与 size 的 AbstractList：indexOf(7)=2，contains(9)=true
未覆写 add(int,E) 时 add 抛 UnsupportedOperationException
```

模板方法与策略的区别：模板方法用**继承**复用算法骨架，子类填空；策略用**组合**替换整个算法。继承带来的问题是子类可能被骨架里「哪些步骤能改、改了会破坏什么」的隐含约定绊住。Spring 的 `JdbcTemplate` 把两者结合：`JdbcTemplate` 本身是模板，但可变部分不是抽象方法，而是回调接口——文档说明「使用 `JdbcTemplate` 时，你只需实现回调接口，它们有明确定义的契约」，如 `PreparedStatementCreator` 负责创建语句、`RowCallbackHandler` 负责从结果集每行提取值。用组合代替继承，是现代代码里更常见的模板方法形态。

### 5.3 观察者：一对多的状态通知

意图：定义对象间一对多的依赖，当一个对象状态改变时，所有依赖它的对象都得到通知并自动更新。JDK 1.0 就有 `java.util.Observable` 与 `Observer`，但 JDK 25 文档标注它们从 Java 9 起废弃，理由值得背下来：这套事件模型相当有限，通知顺序未定义，状态变化与通知不是一一对应；更丰富的事件模型在 `java.beans` 包，线程间可靠有序的消息用 `java.util.concurrent`，响应式流看 `Flow` API。

`java.beans.PropertyChangeSupport` 是替代品之一，本机用它观察通知的三条性质：

```text
收到 price 变化：90 -> 95，线程=main
收到 price 变化：95 -> 120，线程=main
监听器抛出的异常同步传播到发布方：价格越界
```

1. 同步：`firePropertyChange` 在调用线程里逐个执行监听器，发布方会等监听器跑完。
2. 顺序：多个监听器按注册顺序被调用，但这个顺序不是 API 承诺。
3. 异常：监听器抛出的运行时异常直接传回发布方，后续监听器不再执行。

```mermaid
flowchart LR
    subgraph obs["观察者：广播"]
        subject["主题<br/>状态变化"]
        l1["监听器 1"]
        l2["监听器 2"]
        l3["监听器 3"]
        subject -- 通知所有 --> l1
        subject -- 通知所有 --> l2
        subject -- 通知所有 --> l3
    end
    subgraph chain["责任链：传递"]
        req["请求"]
        h1["处理者 1<br/>处理或传递"]
        h2["处理者 2<br/>处理或传递"]
        h3["处理者 3<br/>处理或传递"]
        req --> h1 -- 传递 --> h2 -- 传递 --> h3
    end
    classDef subj fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef listener fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef chain fill:#f3e8ff,stroke:#9333ea,color:#581c87
    class subject subj
    class l1,l2,l3 listener
    class req,h1,h2,h3 chain
```

Spring 的事件机制是同一模式的容器版。文档原话：事件处理由 `ApplicationEvent` 类与 `ApplicationListener` 接口提供，实现了 `ApplicationListener` 的 Bean 部署进上下文后，每次有 `ApplicationEvent` 发布，这个 Bean 就会收到通知，「本质上这就是标准的观察者设计模式」。Spring 4.2 起可以在任意托管 Bean 的方法上用 `@EventListener` 注册监听器，不必实现接口；加 `@Async` 可以异步处理；多个监听器可用 `@Order` 排序；`@TransactionalEventListener` 可以把监听器绑定到事务的某个阶段。

观察者的三个常见坑：监听器忘记注销造成内存泄漏；监听器里做重活拖慢发布方；监听器之间有隐含的顺序依赖，一旦容器改变通知顺序就出错。

### 5.4 责任链：请求沿着处理者传递

意图：让多个对象都有机会处理请求，避免请求的发送者与接收者耦合；把处理者连成一条链，请求沿链传递，直到有对象处理它。

```java
Chain auth = new Chain("鉴权", r -> r.contains("anon"), "拒绝匿名请求");
Chain limit = new Chain("限流", r -> r.contains("burst"), "触发限流");
Chain biz = new Chain("业务", r -> true, "正常执行");
auth.link(limit).link(biz);
auth.handle("/order?burst");
```

本机输出：

```text
鉴权 处理 /order?burst：不匹配，交给下一个
限流 处理 /order?burst：触发限流
鉴权 处理 /order?user=1：不匹配，交给下一个
限流 处理 /order?user=1：不匹配，交给下一个
业务 处理 /order?user=1：正常执行
```

请求在匹配到的处理者处停下，后面的处理者不再被调用。Spring MVC 的 `HandlerInterceptor` 是同构的：文档说明 `preHandle` 在实际处理器执行前回调，返回 `true` 继续执行，返回 `false` 则跳过执行链的剩余部分、处理器不会被调用；`postHandle` 在处理器执行后回调；`afterCompletion` 在整个请求完成后回调。Servlet 的 `Filter` 链也是同一结构（见 [[Spring MVC 核心机制：请求流程、参数绑定与拦截器]]）。

责任链与装饰器的区别：装饰器的每一层都**必须**把调用传给下一层，否则功能缺失；责任链的每个处理者可以自己决定「到此为止」。

### 5.5 状态、命令、迭代器、中介者、备忘录、访问者、解释器

状态：对象的行为随内部状态变化而变化，状态被封成对象并在运行期切换。与策略相比，策略由客户端从外部挑选且一般不变，状态由对象自己维护并在运行中流转。`Thread` 的 `NEW`、`RUNNABLE`、`BLOCKED`、`WAITING` 等状态决定了同一个方法（如 `start()`、`join()`）的不同表现。

命令：把请求封装成对象，从而可以参数化客户端、排队、记录日志、支持撤销。`Runnable` 与 `Callable` 就是最小的命令对象，`ThreadPoolExecutor` 把它们放进队列按策略执行。本机用一个带 `doIt` / `undo` 的命令栈演示撤销：执行后文档为 `hello`，撤销后恢复为空，操作与逆操作被封装在同一个对象里。

迭代器：提供顺序访问聚合对象内部元素的方法，又不暴露内部表示。`Iterable` / `Iterator` 是 Java 集合的基础。本机实测在迭代中做结构性修改会抛 `ConcurrentModificationException`，这正是 5.2 节 `AbstractList` 骨架里的 `modCount` 快速失败机制。

中介者：把对象之间的多对多交互收拢到一个中介对象上，对象只与中介对话，不互相引用。Spring MVC 的 `DispatcherServlet` 承担前端控制器，`HandlerMapping`、`HandlerAdapter`、视图解析器之间不直接互调，都经由它协调。

备忘录：在不破坏封装的前提下捕获对象内部状态，之后可以恢复。撤销与回滚是典型用途；用 record 保存快照、用序列化保存整对象都是实现手段。

访问者：在不改元素类结构的前提下，为元素新增操作。`java.nio.file.FileVisitor` 让 `Files.walkFileTree` 访问每个文件与目录，访问逻辑与遍历逻辑分离。Java 的访问者通常依赖「双分派」：元素类有一个 `accept(Visitor v)`，在里面回调 `v.visit(this)`。

解释器：给定一个语法，定义一个解释器解释该语法中的句子。正则 `Pattern`、`MessageFormat`、Spring 的 SpEL 都在解释某种语法。它使用频率低、类数多，是 Refactoring.Guru 目录未收录的那一个。

## 6. 易混模式的判定方法

| 容易混淆 | 判定问题 | 答案指向 |
|---|---|---|
| 装饰器 vs 适配器 | 包装之后接口变了吗？ | 变了是适配器，没变是装饰器 |
| 装饰器 vs 代理 | 包装的目的是加功能还是管访问？ | 加功能是装饰器，管访问（延迟、权限、远程、事务）是代理 |
| 代理 vs 适配器 | 接口与目标相同吗？ | 相同是代理，不同是适配器 |
| 外观 vs 装饰器 | 是简化多个接口还是一个接口加功能？ | 简化子系统入口是外观，同接口加功能是装饰器 |
| 策略 vs 状态 | 谁决定换、换得频繁吗？ | 外部挑选且基本不变是策略，对象内部随状态流转是状态 |
| 策略 vs 模板方法 | 用组合换整个算法，还是用继承填算法的空？ | 组合替换是策略，继承填空是模板方法 |
| 工厂方法 vs 抽象工厂 | 创建一个对象，还是创建一族对象？ | 一个是工厂方法，一族是抽象工厂 |
| 建造者 vs 工厂 | 关注「一步步装配」还是「创建哪个类」？ | 分步装配是建造者，决定类型是工厂 |
| 责任链 vs 装饰器 | 每一层必须传给下一层吗？ | 必须传是装饰器，可以截断是责任链 |
| GoF 单例 vs Spring 单例 Bean | 由类保证还是由容器保证？ | 类保证是 GoF 单例，容器保证是 Spring 作用域 |

```mermaid
flowchart TD
    q0["手里有一个包装了其他对象的对象"]
    q1["对外接口变了？"]
    a1["适配器"]
    q2["目的是加行为？"]
    d1["装饰器"]
    q3["目的是控制访问？"]
    p1["代理"]
    q4["只是把多个入口收成一个？"]
    f1["外观"]
    q0 --> q1
    q1 -- 是 --> a1
    q1 -- 否 --> q2
    q2 -- 是 --> d1
    q2 -- 否 --> q3
    q3 -- 是 --> p1
    q3 -- 否 --> q4
    q4 -- 是 --> f1
    classDef question fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef result fill:#dcfce7,stroke:#16a34a,color:#14532d
    class q0,q1,q2,q3,q4 question
    class a1,d1,p1,f1 result
```

## 7. 在 Spring 里认出模式

| Spring 组件 | 模式 | 线索 |
|---|---|---|
| 容器与 `@Bean` 方法 | 工厂 | 对象创建集中到工厂，业务代码只声明依赖 |
| singleton 作用域 | 容器级单例 | 每个容器一个实例，由容器而不是类保证 |
| `JdbcTemplate` 及回调接口 | 模板方法、外观 | 固定 JDBC 流程，可变部分是回调；对外只暴露一个简化入口 |
| `ApplicationEventPublisher` 与 `@EventListener` | 观察者 | 文档原话「本质上这就是标准的观察者设计模式」 |
| `HandlerInterceptor`、Servlet `Filter` | 责任链 | `preHandle` 返回 `false` 即截断后续链 |
| `HandlerMapping`、`PlatformTransactionManager`、`HandlerAdapter` | 策略 | 面向接口，多种实现可替换 |
| AOP 代理 | 代理 | JDK 动态代理或 CGLIB 子类，控制对目标对象的访问 |
| `HttpServletRequestWrapper` | 装饰器 | 同接口包装请求，按需覆盖个别方法 |

## 8. 本机实测汇总

| 实验 | 结果 |
|---|---|
| 反射调用私有构造器 | 得到第二个实例 |
| 反射创建枚举实例 | `IllegalArgumentException: Cannot reflectively create enum objects` |
| 反序列化无 `readResolve` 的单例 | 第二个实例；加 `readResolve` 或用枚举则仍是同一实例 |
| 实现 `Cloneable` 并 `super.clone()` 的单例 | 克隆得到第二个实例 |
| 反射调用 `Object.clone()` | 需要 `--add-opens java.base/java.lang=ALL-UNNAMED`，本机未 open 时失败 |
| `Integer.valueOf(127)` 与 `valueOf(128)` | 127 是同一对象，128 不是；自动装箱同样如此 |
| `"hel" + "lo" == "hello"` | true（常量折叠）；`new String("hello").intern()` 后也为 true |
| `Calendar.getInstance()` 与 `ja_JP_JP` | `GregorianCalendar` 与 `JapaneseImperialCalendar` |
| `List.of(1)`、`NumberFormat.getCurrencyInstance(Locale.CHINA)` | `ImmutableCollections$List12`、`DecimalFormat` |
| `HttpRequest.newBuilder` 链式设置与复制 | 方法、超时、头都正确；从已有请求复制并过滤头；缺 URI 时 `build()` 抛 `IllegalStateException: uri is null` |
| `FileInputStream` 与 `BufferedInputStream` 的 `markSupported()` | false 与 true |
| 计数装饰器放在缓冲内侧与外侧 | 内侧读到 8192 字节，外侧只有用户消费的 10 字节 |
| 只实现 `get` 与 `size` 的 `AbstractList` | `indexOf`、`contains` 可用，`add` 抛 `UnsupportedOperationException` |
| 模板方法 `run()` | 子类覆盖 `before`，`after` 走默认实现 |
| `PropertyChangeSupport` 发布 | 监听器在 `main` 线程同步执行；异常传播回发布方 |
| 责任链 | 请求在匹配的处理者处停止 |
| `Comparator` 策略与表驱动折扣 | 排序结果 `[fig, date, kiwi, pear, apple]`；折扣 100.0 / 90.0 / 80.0 |
| 密封接口加 `switch` | 折扣 80.0 |
| `clone()` 与拷贝构造器 | 浅拷贝共享 `tags`，拷贝构造器可做深拷贝 |
| `JPanel` 组合 | 根容器有 2 个子组件，子容器的父就是根 |
| 命令栈 | 执行后 `hello`，撤销后为空 |
| 迭代中修改列表 | `ConcurrentModificationException` |

## 9. 什么时候不该用模式

Refactoring.Guru 收录了三条典型批评，每一条都值得当作使用前的自检：

1. 弱语言的补丁：需要模式的场合，往往是因为所选语言缺少必要的抽象层级，模式成了给语言补能力的「kludge」；例如策略模式在多数现代语言里就是一个匿名函数。Java 的 lambda、密封类型、record 已经替代了一部分模式的样板代码。
2. 低效的方案：模式是对既有做法的归纳，有人把它当教条「照本宣科」地实现，不按项目上下文调整。
3. 不加论证的使用：「手里只有锤子，看什么都像钉子」；刚学会模式的人到处套用，哪怕更简单的代码就够用。

落到实践里的三条判断：

- 先有重复，再谈模式：同一个结构在项目里出现了第三次，再把它命名并抽象。
- 优先用语言特性：一个 lambda 能解决的策略，不必建接口与实现类；一个 record 能表达的不可变对象，不必上建造者。
- 用模式做沟通词汇，而不是做目标：能说出「这里用了模板方法」是为了让同事快速理解结构，不是为了凑模式清单。

## 10. 常见误解

1. **「设计模式有 23 种，所以资料上都写 23」**。GoF 原书 23 种，Refactoring.Guru 目录 22 种，少了「解释器」。
2. **「单例把构造器设成私有就安全了」**。反射、序列化、克隆都能绕过；枚举单例才是语言层保证。
3. **「Spring 的 singleton 作用域就是 GoF 单例」**。Spring 是每个容器一个实例，由容器保证；类本身完全可以被 `new`。
4. **「简单工厂就是工厂方法模式」**。简单工厂是静态方法按参数返回对象；工厂方法模式强调由子类决定实例化哪个类。
5. **「工厂方法模式就是静态工厂」**。`Integer.valueOf`、`List.of` 是静态工厂（简单工厂），`Collection.iterator()` 才是工厂方法模式。
6. **「建造者比构造器高级」**。字段少且全必填时 record 更直接；建造者是为多可选参数与不可变对象服务的。
7. **「装饰器顺序无所谓」**。顺序决定语义，计数器在缓冲内外侧统计的完全不是一回事。
8. **「适配器与装饰器都是包装，所以是一回事」**。适配器改变接口，装饰器保持接口并加功能。
9. **「代理也是包装，所以也等于装饰器」**。目的不同：代理控制访问，装饰器增加行为。
10. **`Integer` 用 `==` 比较没问题，因为缓存了」**。缓存只保证 -128 到 127；本机 `128 == 128` 为 false。
11. **「策略模式一定要建接口和实现类」**。Java 8 起 lambda 就是策略；策略集合封闭时密封接口加 `switch` 更轻。
12. **「模板方法就是抽象类」**。核心是「父类固定骨架、子类填空」，骨架方法通常 `final`；只有抽象方法没有固定流程的抽象类不是模板方法。
13. **`java.util.Observable` 还是观察者的标准写法」**。它在 Java 9 起废弃，原因是事件模型有限、通知顺序未定义。
14. **「观察者通知是异步的」**。`PropertyChangeSupport` 与 Spring 默认事件都是同步、在发布线程里执行；异步需要显式加 `@Async` 或改用消息机制。
15. **「责任链的每个处理者都会被调用」**。请求在第一个匹配的处理者处停止。
16. **`preHandle` 返回 `false` 只是跳过当前拦截器」**。Spring 文档明确它跳过执行链的剩余部分，处理器不会被调用。
17. **「享元就是缓存」**。享元共享的是对象的内部状态以节省内存；缓存是为了减少重复计算，两者目的不同。
18. **「桥接和适配器是一回事」**。适配器在事后补救不兼容的类，桥接在设计时就把两个可变化维度分开。

## 11. 小结与练习

这篇笔记的主线是「三类模式回答三个问题，每个模式都在 JDK 或 Spring 里有对应物」。创建型里，单例的难点不是写法而是攻击面，枚举是语言层保证的实现；工厂方法把「创建哪个类」推迟到子类或运行期，简单工厂与抽象工厂是它的两个邻居；建造者分步装配不可变对象。结构型里，装饰器保持接口加功能、适配器改变接口、代理控制访问，三者都是包装，差别在目的；外观、组合、享元、桥接各管一件事。行为型里，策略用组合替换算法，模板方法用继承固定骨架，观察者做一对多的同步通知，责任链让请求沿链传递并允许截断；现代语言特性（lambda、密封类型、record）正在替代其中一部分样板代码。

练习：

1. 分别用饿汉、静态内部类、双重检查锁、枚举写四个单例，用 `getDeclaredConstructor().setAccessible(true)` 攻击它们，记录哪些被攻破。
2. 给 1 里的类单例加 `readResolve()`，再做一次序列化往返，确认拿到的是同一实例。
3. 写一个 `CountingInputStream`，分别放在 `BufferedInputStream` 的内侧与外侧，解释两次计数不同的原因。
4. 用 `HttpRequest.newBuilder(request, (n, v) -> !n.equalsIgnoreCase("Accept"))` 从已有请求复制一个去掉 `Accept` 头的新请求，并确认其他设置被保留。
5. 写一个只实现 `get` 与 `size` 的 `AbstractList` 子类，依次补上 `set`、`add(int, E)`，观察哪些操作从抛异常变成可用。
6. 用 `Map<String, DoubleUnaryOperator>` 实现一个折扣表，再用密封接口加 `switch` 实现同样的功能，比较两种写法新增一种折扣时的改动范围。
7. 用 `PropertyChangeSupport` 注册两个监听器，让第一个抛异常，观察第二个是否被调用。
8. 用 `HandlerInterceptor` 写一条两节点的拦截链，第一节对未登录请求返回 `false`，确认控制器方法没有执行。
9. 对 `Integer` 的 127 与 128 分别做 `==` 比较，再把其中一个换成 `new Integer(...)`（已废弃）或 `Integer.valueOf`，解释差异。
10. 从 Spring 的 `JdbcTemplate` 里找出「固定骨架」与「可变回调」，再说出它同时体现了哪两种模式。
