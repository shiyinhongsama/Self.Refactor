---
uid: 2026-12-08-0004
title: Java 面向对象核心机制
type: concept
domain: 后端
stack: java
topic: 语言基础/面向对象
status: seed
created: 2026-12-08
updated: 2026-12-08
source:
  - 用户指派：《面试准备自检清单》阶段一 P0「面向对象：封装继承多态、组合优于继承」与「接口、抽象类、内部类」；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-9.html
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-12.html#jls-12.5
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-15.html
  - https://docs.oracle.com/javase/specs/jls/se25/html/jls-6.html#jls-6.6
  - https://docs.oracle.com/javase/tutorial/java/IandI/override.html
  - https://docs.oracle.com/javase/tutorial/java/IandI/abstract.html
  - https://docs.oracle.com/javase/tutorial/java/javaOO/nested.html
  - https://docs.oracle.com/javase/tutorial/java/javaOO/whentouse.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Record.html
  - https://openjdk.org/jeps/395
  - https://openjdk.org/jeps/409
  - https://openjdk.org/jeps/513
  - https://www.baeldung.com/java-inheritance-composition
  - https://gitee.com/userforgitee/Effective-Java-3rd-edition-Chinese-English-bilingual/blob/master/Chapter-4/Chapter-4-Item-18-Favor-composition-over-inheritance.md
  - https://github.com/openjdk/jdk/blob/master/src/java.base/share/classes/java/lang/Object.java
related:
  - "[[Java 基本语法与基本数据结构]]"
  - "[[Java 面向对象核心机制（面试题）]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/java
  - type/concept
  - status/seed
---

# Java 面向对象核心机制

面向对象不是把变量和函数装进类里，而是用**类型表达契约、用对象保存状态、用协作完成行为**。Java 的类、接口、继承与多态都服务于这三件事；与此同时，封装边界、初始化顺序和继承耦合又决定了程序是否经得起修改。

本章以 Java SE 25 的语言规则为基准。先建立类与对象的模型，再讨论封装和初始化，随后进入继承、动态分派、接口与抽象类，最后落到组合、`Object` 契约、嵌套类以及 enum、record、sealed 这些具体建模工具。泛型、Lambda、集合与 JVM 内存模型各有专章，本章只在理解面向对象机制所必需的地方引用它们。

## 1 类、对象与引用

### 1.1 类是类型与实现，对象是运行期实例

类声明规定了一组对象可以拥有哪些字段、方法和嵌套类型，也规定了构造、访问控制与继承关系。对象是某个类在运行期的实例，具有三个可以区分的维度：

- **身份（identity）**：即使两个对象的所有字段都相同，它们仍可以是不同对象；`==` 对引用类型比较的就是身份。
- **状态（state）**：对象当前的字段值。状态可以只存在于本对象，也可以引用其他对象。
- **行为（behavior）**：对象响应方法调用的方式。重写使相同的方法调用在不同实际类型上产生不同实现。

类本身不是对象实例的集合，也不只是语法上的模板。它是类型系统的一部分：编译器用它检查变量能接收什么、方法能否调用；JVM 用它确定对象的实际类型与运行期行为。

### 1.2 引用变量不是对象

```java
Account a = new Account("A-001");
Account b = a;
```

这段代码只创建了一个 `Account` 对象，却有两个引用变量指向它。`a` 和 `b` 可以分别作为参数传递、被重新赋值，但只要它们仍指向同一对象，通过一个引用修改对象状态，另一个引用就能观察到。

因此，下面三件事必须分开：

1. 修改引用变量，例如 `a = anotherAccount`；
2. 修改引用所指向的对象，例如 `a.deposit(...)`；
3. 创建新对象，例如 `new Account(...)`。

Java 参数传递始终复制值；引用类型参数复制的是引用的值。对象不会因为赋值或参数传递而自动复制。

### 1.3 抽象应当围绕能力而不是名词堆积

把需求里的名词全部变成类，并不能自动得到好设计。一个类应当有清楚的职责和稳定的不变量；一个接口应当表达调用方真正需要的能力。对象之间通过契约协作，而不是随意读取彼此的内部数据。

例如，订单需要计算实付金额时，与其让外部服务逐项读取订单字段再拼装规则，不如让订单提供 `payableAmount()`，把金额计算的所需状态与规则放在同一边界内。至于折扣如何计算，可以交给一个独立的折扣策略对象，从而形成清晰的协作关系。

## 2 封装：保护不变量与隐藏实现

### 2.1 封装的本质不是 getter 和 setter

封装包含两层含义：把状态与相关行为组织在同一个对象边界内，以及限制外部对内部实现的依赖。为每个私有字段机械生成 getter 和 setter，只是把字段换了一种公开方式，并没有建立有效边界。

一个有余额约束的账户，不应允许调用方任意写入余额：

```java
public final class Account {
    private final String id;
    private long balanceInCents;

    public Account(String id) {
        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("账户 ID 不能为空");
        }
        this.id = id;
    }

    public void deposit(long amountInCents) {
        if (amountInCents <= 0) {
            throw new IllegalArgumentException("存入金额必须为正数");
        }
        balanceInCents = Math.addExact(balanceInCents, amountInCents);
    }

    public long balanceInCents() {
        return balanceInCents;
    }

    public String id() {
        return id;
    }
}
```

这里的价值不在于字段恰好是 `private`，而在于所有余额变化都经过 `deposit` 等方法，正数约束和溢出检查不会被人为绕过。构造器负责建立合法状态，方法负责在每次变化后维持合法状态，这就是**不变量**。

### 2.2 四级访问控制

| 修饰符 | 同一个类 | 同一个包 | 不同包的子类 | 任意位置 |
|---|---:|---:|---:|---:|
| `private` | 是 | 否 | 否 | 否 |
| 不写（package-private） | 是 | 是 | 否 | 否 |
| `protected` | 是 | 是 | 是，但受访问形式约束 | 否 |
| `public` | 是 | 是 | 是 | 是 |

`protected` 不是简单的「子类任意访问」。在不同包中，子类通过继承关系访问父类的 protected 实例成员时，访问表达式的类型受到限制，不能随手持有一个父类引用就访问其 protected 成员。实际设计时更应记住：protected 成员是面向子类的扩展契约，一旦公开，就应当像公共 API 一样维护。

顶级类通常只有 `public` 或包级可见；`private`、`protected` 常用于成员和嵌套类型。模块系统还在包与包之间增加导出边界，但那是模块化专章的内容。

### 2.3 不可变对象与防御性复制

不可变对象在构造完成后不改变状态，可以减少共享、并发与调试成本。但 `final` 字段只固定引用，不会自动让引用指向的内容不可变：

```java
public final class Team {
    private final List<String> members;

    public Team(List<String> members) {
        this.members = List.copyOf(members);
    }

    public List<String> members() {
        return members;
    }
}
```

`List.copyOf` 同时完成输入防御性复制和不可修改视图，避免调用方在构造后修改原列表，也避免调用方通过返回值修改内部列表。不可变性要检查整个对象图，不能只检查字段声明。

## 3 对象创建与初始化

### 3.1 构造器的职责与默认构造器

构造器负责把新对象带入合法状态。构造器不是类的成员，不会被继承，也不能被重写；它没有返回类型，名称必须与类名一致。

如果类没有显式声明任何构造器，编译器会提供一个与类具有相同可见性的无参默认构造器，并调用父类无参构造器。一旦声明了任意构造器，默认构造器就不再自动生成；需要无参构造时必须显式写出。

构造器可以重载，并用 `this(...)` 委托给同类另一个构造器，用 `super(...)` 调用直接父类构造器。二者都必须是显式构造器调用，不能在同一次构造过程中同时出现。

### 3.2 实例创建的完整顺序

执行 `new Sub(...)` 时，JLS §12.5 规定的主线如下：

```mermaid
flowchart TD
    A[分配足够空间<br/>包含父类与子类全部实例字段] --> B[全部实例字段写入默认值<br/>0 / false / null]
    B --> C[初始化构造器参数]
    C --> D[执行构造器前置语句<br/>Java 25]
    D --> E[递归执行 this 或 super 构造器]
    E --> F[按源码顺序执行本类实例字段初始化器<br/>与实例初始化块]
    F --> G[执行构造器其余语句]
    G --> H[返回新对象引用]
    classDef prepare fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef construct fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef result fill:#fef3c7,stroke:#d97706,color:#78350f
    class A,B,C prepare
    class D,E,F,G construct
    class H result
```

类初始化与对象初始化不是一回事：类的静态字段初始化器和静态初始化块通常在类首次主动使用时执行；每次 `new` 则执行对象自己的实例初始化过程。静态部分不会随着每次创建对象重复执行。

在 Java 25 之前，显式 `super(...)` 或 `this(...)` 必须是构造器中的第一条语句。JEP 513 在 Java 25 正式引入**灵活构造器体**：允许在显式构造器调用前执行不依赖「正在构造的对象」的语句，例如校验参数或给本类字段赋值；这些前置语句仍不能读取或使用尚未完成父类初始化的 `this` 对象。

### 3.3 构造器中调用可重写方法的危险

```java
class Parent {
    Parent() {
        printValue();
    }

    void printValue() {
        System.out.println("parent");
    }
}

final class Child extends Parent {
    private final int value = 3;

    @Override
    void printValue() {
        System.out.println(value);
    }

    public static void main(String[] args) {
        new Child();
    }
}
```

输出是 `0`，不是 `3`。父类构造器执行时，对象的实际类型已经是 `Child`，因此实例方法仍会动态分派到子类；但子类的实例字段初始化器尚未运行，`value` 仍是默认值 0。

这说明构造器与可重写方法之间存在一条危险边界：**在对象尚未完成初始化时，把 `this` 暴露给可替换的行为，就可能让外部观察到中间状态。**构造器应尽量只完成必要初始化，不调用可重写方法，也不启动会持有 `this` 的线程或回调。

## 4 this、super、static 与 final

### 4.1 this 与 super

`this` 是当前对象的引用，可用于区分被参数遮蔽的字段、把当前对象作为参数传递，或在构造器中以 `this(...)` 委托同类构造器。静态上下文没有当前对象，因此不能直接使用 `this`。

`super` 表示从直接父类型的视角访问继承结构。`super.field` 可以访问被子类字段隐藏的父类字段，`super.method()` 可以调用父类被重写的方法，`super(...)` 调用父类构造器。它不是一个可以独立保存或返回的普通对象引用。

### 4.2 static：成员属于类，而不是实例

静态字段全类共享，静态方法不依赖当前对象，静态初始化块在类初始化时执行。静态方法可以通过类名调用，应优先使用 `Counter.increment()` 这种写法，而不是通过实例引用调用，以免读者误以为它依赖具体对象。

```java
public final class Counter {
    private static int globalCount;
    private final int value;

    public Counter(int value) {
        this.value = value;
        globalCount++;
    }

    public static int globalCount() {
        return globalCount;
    }

    public int value() {
        return value;
    }
}
```

静态方法没有多态分派。子类可以声明同签名的静态方法来**隐藏**父类静态方法，但实际调用哪个实现由编译期引用的类型决定，而不是对象实际类型。

### 4.3 final 的三个层次

- 修饰变量：只能赋值一次。对引用类型而言，固定的是引用而不是对象内容。
- 修饰方法：不能被子类重写；静态方法和 private 方法本来就不参与实例方法重写，额外写 final 通常没有表达收益。
- 修饰类：不能被继承。String、包装类以及许多值类型都采用这种封闭设计。

`static final` 并不自动等于编译期常量。只有基本类型或 String 的 final 变量，且由编译期常量表达式初始化，才属于 constant variable，会被内联到使用方。`static final List<String>` 只是一个不可重新赋值的引用字段。

## 5 继承：类型扩展与实现复用

### 5.1 类是单继承，类型关系可以多层

除 `Object` 外，每个类都有且只有一个直接父类；没有写 `extends` 时，直接父类是 `Object`。一个类可以实现多个接口，接口也可以扩展多个接口，因此 Java 限制的是**类的实现继承**，不是类型只能属于一个分类。

子类对象会包含父类声明的实例字段，包括 private 字段；但「对象中包含」与「子类继承为可访问成员」不同。private 成员不会成为子类可继承成员，子类不能直接引用它们，只能通过父类提供的可访问方法间接操作。

构造器不是成员，不继承；静态方法可以被继承或隐藏，但不能像实例方法那样被重写；字段可以隐藏，但隐藏字段通常会让同一对象出现两个同名字段，降低可读性，应避免。

### 5.2 字段隐藏与静态方法隐藏

```java
class Base {
    static String kind = "base-static";
    String name = "base-instance";

    static String staticLabel() {
        return "Base.staticLabel";
    }

    String describe() {
        return "Base.describe";
    }
}

class Sub extends Base {
    static String kind = "sub-static";
    String name = "sub-instance";

    static String staticLabel() {
        return "Sub.staticLabel";
    }

    @Override
    String describe() {
        return "Sub.describe";
    }
}
```

```java
Sub sub = new Sub();
Base base = sub;

System.out.println(base.name);          // base-instance
System.out.println(base.staticLabel()); // Base.staticLabel
System.out.println(base.describe());    // Sub.describe
```

前两个结果由表达式的编译期类型决定，第三个结果由对象的运行期类型决定。把这段代码真正跑通，比单独背诵「多态三要素」更能说明 Java 的分派规则。

### 5.3 继承要求可替代性

继承首先声明的是子类型关系，然后才是代码复用。一个子类应当在父类契约允许的上下文中保持可替代性：不能随意加强方法的前置条件、削弱结果保证，或通过重写破坏父类对调用方公开的行为约定。

例如，把「正方形」建成「矩形」的子类，在矩形允许独立修改宽和高的契约下会产生矛盾：正方形设置宽度时必须同时修改高度，这已经不是父类方法原本承诺的行为。问题不在几何概念，而在类型契约不兼容。

因此，是否使用继承不能只看两者有没有共同字段，也不能只看现实中能否说「是一种」。还要看父类是否设计用于扩展、子类是否满足父类契约，以及这种耦合是否值得。

## 6 多态与动态分派

### 6.1 编译期选择签名，运行期选择实现

```mermaid
flowchart LR
    A[方法调用<br/>payment.pay] --> B[编译期<br/>依据引用声明类型检查可访问性<br/>并确定重载签名]
    B --> C{实例方法且可重写?}
    C -->|否| D[静态绑定<br/>static / private / final 等]
    C -->|是| E[运行期读取目标对象实际类型]
    E --> F[选择最具体的重写实现]
    classDef compile fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef runtime fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef fixed fill:#fef3c7,stroke:#d97706,color:#78350f
    class A,B compile
    class C,E,F runtime
    class D fixed
```

多态的核心不是「父类引用指向子类对象」这一句形式，而是：**同一个实例方法调用，可以因目标对象的实际类型不同而执行不同实现。**编译器先保证调用在类型上合法，JVM 再完成动态分派。

```java
interface Payment {
    long pay(long amountInCents);
}

final class NoDiscountPayment implements Payment {
    @Override
    public long pay(long amountInCents) {
        return amountInCents;
    }
}

final class VipPayment implements Payment {
    @Override
    public long pay(long amountInCents) {
        return Math.round(amountInCents * 0.9);
    }
}

static long checkout(Payment payment, long amountInCents) {
    return payment.pay(amountInCents);
}
```

`checkout` 只依赖 `Payment` 能力，不需要知道所有实现。新增实现时，调用流程无需修改，这就是多态对扩展性的贡献。

### 6.2 重写的规则

实例方法重写要求签名兼容，并满足以下约束：

1. 可见性不能缩小，例如父类 protected 方法可以在子类中变为 public，但不能变为 private。
2. 返回类型可以相同，也可以是父类返回类型的子类型，即协变返回。
3. throws 不能增加父类未声明的受检异常；可以减少或声明更具体的受检异常。
4. static、private、final 方法不参与普通实例方法重写；static 同签名方法属于隐藏。
5. 使用 `@Override` 让编译器验证意图，可把拼写、参数类型或签名变化造成的错误提前暴露。

重载与重写的区别也由此清晰：重载在编译期根据实参的声明类型选择签名；重写后的动态分派在运行期根据目标对象的实际类型选择实现。二者可以同时发生，但发生的阶段不同。

### 6.3 super 调用不是关闭多态的通用开关

`super.method()` 能直接调用父类实现，常用于在子类行为前后补充逻辑。但它只适用于当前继承结构中的显式调用，不能通过把对象强转成父类来关闭动态分派：

```java
Payment payment = new VipPayment();
((Payment) payment).pay(1000); // 仍调用 VipPayment
```

如果某个行为绝不能被子类替换，应使用 final、private 或 static 明确封闭扩展点，而不是依赖调用方做强制类型转换。

## 7 接口与抽象类

### 7.1 接口表达能力契约

接口描述实现者对外提供的能力。接口中的字段隐式为 `public static final`，不适合保存对象实例状态；抽象实例方法隐式为 `public abstract`。现代接口还可以包含：

- `default` 实例方法：为实现者提供可继承的默认行为；
- `static` 方法：属于接口本身的工具行为，不被实现类或子接口继承；
- `private` / `private static` 方法（Java 9+）：只在接口内部复用默认方法或静态方法的实现；
- 常量与嵌套类型。

默认方法让接口能够在不立即破坏所有实现类的情况下演进，但不应成为堆放大量业务逻辑的位置。接口越具体、默认行为越复杂，实现者需要理解的隐式契约就越多。

### 7.2 抽象类表达共享状态与骨架实现

抽象类不能直接实例化，可以包含抽象方法、具体方法、实例字段、构造器以及任意合法访问级别。即使没有任何抽象方法，一个类也可以声明为 abstract，以禁止直接实例化。

抽象类适合关系密切的一组实现共享状态与算法骨架。例如，模板方法把稳定流程放在父类，把有限步骤交给子类：

```java
public abstract class AbstractImporter {
    public final void importData(String source) {
        String raw = read(source);
        validate(raw);
        write(raw);
    }

    protected abstract String read(String source);

    protected void validate(String raw) {
        if (raw == null) {
            throw new IllegalArgumentException("输入不能为 null");
        }
    }

    protected abstract void write(String raw);
}
```

`importData` 用 final 固定整体流程，`read` 和 `write` 是必须扩展的步骤，`validate` 是可选替换的步骤。扩展点因此是显式的，而不是让所有 public/protected 方法都变成不确定的开放接口。

### 7.3 如何选择

| 关注点 | 接口 | 抽象类 |
|---|---|---|
| 主要目的 | 定义能力与类型契约 | 复用状态、构造过程与骨架实现 |
| 实现数量 | 一个类可实现多个 | 一个类只能继承一个类 |
| 实例字段 | 不支持普通实例字段 | 支持 |
| 构造器 | 没有 | 有，由子类构造器调用 |
| 默认实现 | default 方法 | 具体方法 |
| 非 public 方法 | private 内部辅助方法 | 支持完整的访问控制 |
| 典型关系 | 不相关类型也能共享同一能力 | 紧密相关、具有真正父类型契约的实现 |

Oracle 官方教程给出的判断仍然适用：多个不相关类需要共享能力、需要多重类型继承时优先接口；多个紧密相关类需要共享非静态字段、非 public 成员与公共实现时考虑抽象类。

### 7.4 默认方法冲突的解决规则

当一个类从多个方向得到同签名方法时，编译器按三条主线处理：

1. **类中的实例方法优先于接口默认方法**，常简称「类优先」。
2. **更具体的子接口覆盖较通用的父接口默认方法**。
3. 如果两个互不相关的接口提供同签名默认实现，实现类必须显式重写，消除歧义。

```java
interface Reader {
    default String name() {
        return "reader";
    }
}

interface Cache {
    default String name() {
        return "cache";
    }
}

final class CachedReader implements Reader, Cache {
    @Override
    public String name() {
        return Reader.super.name() + "+" + Cache.super.name();
    }
}
```

`Reader.super.name()` 只能用于直接父接口提供的合法默认方法，不是任意调用所有祖先接口实现的通用语法。接口 static 方法不参与这套继承与冲突规则，因为它们不被继承。

## 8 组合优于继承

### 8.1 继承为何会造成脆弱基类问题

继承把子类正确性与父类实现细节连接起来。尤其危险的是父类方法之间的**自用（self-use）**：父类的 `addAll` 是否调用本类 `add`，是实现细节；子类若同时重写两者并各自计数，结果就取决于这个细节。

```java
import java.util.Collection;
import java.util.HashSet;

public class CountingHashSet<E> extends HashSet<E> {
    private int addCount;

    @Override
    public boolean add(E element) {
        addCount++;
        return super.add(element);
    }

    @Override
    public boolean addAll(Collection<? extends E> elements) {
        addCount += elements.size();
        return super.addAll(elements);
    }

    public int addCount() {
        return addCount;
    }
}
```

如果当前 `HashSet.addAll` 通过 `add` 实现，批量添加三个元素会让计数增加六次；如果未来版本改变自用方式，结果又会变化。子类没有修改，正确性却被父类实现变化影响，这就是脆弱基类问题。

### 8.2 组合与转发

组合把另一个对象作为组件；转发由包装类显式调用组件方法。若再让包装器和组件实现同一接口，就能在不继承具体实现的情况下增强任意实现：

```java
import java.util.Collection;
import java.util.Set;

public final class CountingSet<E> implements Set<E> {
    private final Set<E> delegate;
    private int addCount;

    public CountingSet(Set<E> delegate) {
        this.delegate = delegate;
    }

    @Override
    public boolean add(E element) {
        addCount++;
        return delegate.add(element);
    }

    @Override
    public boolean addAll(Collection<? extends E> elements) {
        addCount += elements.size();
        return delegate.addAll(elements);
    }

    @Override
    public int size() {
        return delegate.size();
    }

    // 其余 Set 方法同样转发给 delegate；可用可复用的 ForwardingSet 消除样板。
}
```

这里批量添加的计数只发生在 `addAll` 自己，内部组件如何拆分调用不会影响包装器计数。组件可以是 HashSet、TreeSet 或任何其他 Set，实现复用不再绑定单一父类。

真实工程中通常把「只转发、不增加行为」的部分抽成 `ForwardingSet`，再让具体装饰器只覆盖关心方法。Guava 的 Forwarding 系列和集合装饰器体现了同一思想。

### 8.3 组合不是对所有继承的否定

继承适合真正的子类型关系，以及为扩展而明确设计的父类；组合适合「有一个组件」「借助一种能力」「增强一个实现」。两者的取舍可以这样判断：

- 需要表达可替代的父类型契约，且父类扩展点有清楚文档时，继承合理。
- 只是想复用某个具体类的代码，或需要组合多种实现、运行期替换组件时，优先组合。
- 父类 API 存在不希望暴露的缺陷时，组合可以建立新的边界；继承会把缺陷一并传播。
- 组合也会增加转发代码和对象层数，不应为了回避继承而制造没有意义的包装。

「组合优于继承」是一句针对实现复用的设计原则，不是说类型继承、接口实现和抽象类都应当消失。

## 9 Object 核心方法

### 9.1 equals：定义等价关系

`Object.equals` 默认与 `==` 一样比较对象身份。类需要按状态比较时可以重写，但必须满足非 null 对象上的等价关系：自反、对称、传递、一致，并且 `x.equals(null)` 必须为 false。

```java
import java.util.Objects;

public final class Point {
    private final int x;
    private final int y;

    public Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    @Override
    public boolean equals(Object other) {
        if (this == other) {
            return true;
        }
        if (!(other instanceof Point that)) {
            return false;
        }
        return x == that.x && y == that.y;
    }

    @Override
    public int hashCode() {
        return Objects.hash(x, y);
    }

    @Override
    public String toString() {
        return "Point[x=" + x + ", y=" + y + "]";
    }
}
```

`this == other` 是快速路径；`instanceof` 同时排除 null 和不兼容类型。因为 Point 是 final，不必处理子类对称性问题。非 final 类若允许子类增加参与相等性的状态，很容易破坏对称或传递契约，因此值类型的继承必须格外谨慎。

### 9.2 hashCode：与 equals 一起维护

`hashCode` 的三条契约是：同一对象在参与 equals 的信息不变时，多次调用结果一致；equals 相等的两个对象必须有相同哈希值；equals 不等的对象**允许**哈希值相同，只是过多碰撞会降低哈希表性能。

所以「重写 equals 就必须同步重写 hashCode」。反向并不成立：哈希相同不等于对象相等，哈希表仍需用 equals 确认。

参与 equals 和 hashCode 的字段应保持不可变。对象作为 HashMap 的键或 HashSet 的元素后，如果相关字段被修改，对象仍留在旧桶中，后续查找可能失败；这不是哈希表随机出错，而是对象破坏了自身契约。

### 9.3 toString、getClass 与 clone

`Object.toString` 返回类名、`@` 和哈希值的十六进制表示。API 文档建议子类提供简洁、可读、有信息的文本，但不应把默认格式当作稳定协议解析。

`getClass()` 返回对象运行期类，并且是 final，不能被重写。它可用于严格类型检查，但在涉及代理、子类或框架增强对象时，`getClass()` 与 `instanceof` 的选择必须符合具体契约。

`Object.clone()` 通常提供浅拷贝：新对象的字段按原值复制，引用字段仍指向原组件；类还需实现 Cloneable，否则默认实现抛出 CloneNotSupportedException。浅拷贝不等于深拷贝，构造器、复制工厂或明确的不可变设计往往更容易表达复制语义。

`finalize()` 已废弃并标记为待移除，不能承担确定性的资源释放。文件、连接等资源使用 try-with-resources 和 AutoCloseable。

## 10 嵌套类与内部类

### 10.1 四种形态的整体图景

嵌套类是声明在另一个类或接口中的类型。按是否依赖外部实例以及声明位置，可以分成四种常用形态：

```mermaid
flowchart TD
    N[嵌套类型 Nested Type] --> S[静态嵌套类<br/>static nested class]
    N --> I[内部类 Inner Class]
    I --> M[成员内部类<br/>依赖外部实例]
    I --> L[局部类<br/>声明在方法或代码块内]
    I --> A[匿名类<br/>声明并实例化合一]
    S --> S1[不持有外部对象引用]
    M --> M1[Outer.this 指向外部对象]
    L --> L1[可捕获 effectively final 局部变量]
    A --> A1[适合一次性实现<br/>可声明字段与额外方法]
    classDef staticNode fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef innerNode fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef note fill:#fef3c7,stroke:#d97706,color:#78350f
    class S,S1 staticNode
    class I,M,L,A innerNode
    class M1,L1,A1 note
```

### 10.2 静态嵌套类

静态嵌套类不持有外部类实例，行为接近一个放在外部类命名空间中的顶级类。它可以直接访问外部类的静态成员，也可在访问权限允许时操作显式传入的外部对象。

```java
public class Order {
    private final long amountInCents;

    public Order(long amountInCents) {
        this.amountInCents = amountInCents;
    }

    public static class Builder {
        private long amountInCents;

        public Builder amountInCents(long amountInCents) {
            this.amountInCents = amountInCents;
            return this;
        }

        public Order build() {
            return new Order(amountInCents);
        }
    }
}
```

```java
Order order = new Order.Builder().amountInCents(1999).build();
```

Builder 与 Order 逻辑上紧密相关，但不需要依附某个已有 Order 实例，因此静态嵌套类比成员内部类更合适。

### 10.3 成员内部类

成员内部类的每个实例都关联一个外部类实例，可以访问该外部实例的字段和方法，包括 private 成员：

```java
public class Outer {
    private final String label = "outer";

    public class Inner {
        public String describe() {
            return Outer.this.label;
        }
    }
}
```

```java
Outer outer = new Outer();
Outer.Inner inner = outer.new Inner();
```

`Outer.this` 用于指定外部实例，尤其在名称被遮蔽时非常有用。内部类持有外部实例也意味着生命周期耦合：只要内部对象仍可达，外部对象通常也不会被回收。若并不需要这种关联，应优先声明 static，避免无意保留外部对象。

**版本差异**：旧版 Oracle 教程仍写着内部类不能声明静态成员。JEP 395 已在 Java 16 放宽这一限制，允许内部类声明显式或隐式静态成员，例如静态方法和嵌套 record。阅读旧资料时必须以目标 Java 版本的 JLS 为准。

### 10.4 局部类与变量捕获

局部类声明在方法、构造器或代码块中，适合只在一小段逻辑里使用的命名实现。它可以访问外部类成员，也能捕获所在作用域中的局部变量，但被捕获变量必须是 final 或 **effectively final**——初始化后不再被重新赋值。

```java
import java.util.function.Supplier;

static Supplier<String> messageSupplier(String prefix) {
    String text = "hello";
    class LocalSupplier implements Supplier<String> {
        @Override
        public String get() {
            return prefix + text;
        }
    }
    return new LocalSupplier();
}
```

`prefix` 和 `text` 都没有在捕获后改变，因此符合 effectively final。禁止捕获可变局部变量的根本原因是：局部变量可能随方法调用结束而离开栈，而被捕获对象可能活得更久；实现需要复制其值，如果原变量和副本还能各自变化，语义就会不一致。

局部 record、局部 enum 和局部接口是隐式静态的，与普通局部类不同，不会以同样方式捕获外部实例或方法局部变量。

### 10.5 匿名类与 Lambda 的边界

匿名类把实现和实例化合并在表达式中：

```java
import java.util.function.Supplier;

Supplier<String> supplier = new Supplier<String>() {
    private int calls;

    @Override
    public String get() {
        calls++;
        return "call-" + calls;
    }
};
```

匿名类没有显式类名，不能声明具名构造器，但可以有字段、额外方法和实例初始化块。Lambda 只提供函数式接口单一抽象方法的实现，不引入新的字段、构造器或额外方法，也不创建新的 `this` 作用域——Lambda 中的 `this` 仍指向外部对象；匿名类中的 `this` 指向匿名类实例。

选择原则是：需要命名类型、构造器、状态或额外方法时用局部类、匿名类或嵌套类；只是把一段行为传给函数式接口时用 Lambda。

## 11 enum、record 与 sealed

### 11.1 enum：封闭的常量实例集合

枚举适合一组数量固定、语义明确的实例，例如订单状态、星期和有限操作类型。枚举常量是 public static final 实例，编译器提供 `values()` 与 `valueOf(String)`；枚举构造器不能 public 或 protected。

枚举不只是整数常量的别名，它可以拥有字段、方法和每个常量的特定实现：

```java
public enum Discount {
    NONE {
        @Override
        public long apply(long amount) {
            return amount;
        }
    },
    VIP {
        @Override
        public long apply(long amount) {
            return Math.round(amount * 0.9);
        }
    };

    public abstract long apply(long amount);
}
```

枚举天然封闭且实例固定，适合状态与行为都有限的场景；如果实现需要由业务代码持续增加，接口与独立实现类通常更合适。

### 11.2 record：以状态描述生成数据载体

record 在 Java 16 正式引入，用于透明地承载一组数据：

```java
public record Range(int start, int end) {
    public Range {
        if (start > end) {
            throw new IllegalArgumentException("start 不能大于 end");
        }
    }
}
```

编译器根据 record 组件生成 private final 字段、与组件同名的访问器、规范构造器以及基于组件的 equals、hashCode、toString。上面的紧凑构造器只写参数校验，组件字段会在构造器末尾自动赋值。

record 隐式 final，父类固定为 `java.lang.Record`，不能再继承其他类，也不能声明额外的实例字段；它可以实现接口、添加静态成员和实例方法。嵌套 record 隐式 static。

record 是**默认浅不可变**，不是深不可变：

```java
import java.util.List;

public record Basket(List<String> items) {
    public Basket {
        items = List.copyOf(items);
    }
}
```

如果组件引用可变对象，就必须通过防御性复制或不可变组件维持整体不可变性。record 还把 API 与状态描述绑定，因此适合值对象和数据传输模型，不适合需要隐藏内部表示、提供可变生命周期的实体。

### 11.3 sealed：限制类型层次

sealed class / interface 在 Java 17 正式引入，用 `permits` 明确允许哪些直接子类型：

```java
public sealed interface Shape permits Circle, Rectangle {
}

public record Circle(double radius) implements Shape {
    public Circle {
        if (radius < 0) {
            throw new IllegalArgumentException("半径不能为负数");
        }
    }
}

public record Rectangle(double width, double height) implements Shape {
}
```

被许可的子类型必须直接扩展或实现 sealed 类型，并分别声明为 final、sealed 或 non-sealed，明确这一段继承树是关闭、继续受限还是重新开放。使用未命名模块时，sealed 类型与被许可子类型必须在同一个包中；命名模块中则必须在同一个模块内。

sealed 与 record 组合后，编译器能够知道所有可能形态，并在 switch 表达式中检查穷尽性：

```java
static double area(Shape shape) {
    return switch (shape) {
        case Circle c -> Math.PI * c.radius() * c.radius();
        case Rectangle r -> r.width() * r.height();
    };
}
```

不需要 default 来假装存在未知形态。未来新增一种被许可类型时，编译器会指出尚未覆盖的 switch，这让领域模型和分支处理能够一起演进。

## 12 综合建模：能力、数据与扩展点

下面用一个精简的计费模型把本章的主要工具放在一起：

```java
import java.util.List;

public sealed interface DiscountRule permits NoDiscount, VipDiscount {
    long apply(long amountInCents);
}

public record NoDiscount() implements DiscountRule {
    @Override
    public long apply(long amountInCents) {
        return amountInCents;
    }
}

public record VipDiscount(int basisPoints) implements DiscountRule {
    public VipDiscount {
        if (basisPoints < 0 || basisPoints > 10_000) {
            throw new IllegalArgumentException("费率基点必须在 0 到 10000 之间");
        }
    }

    @Override
    public long apply(long amountInCents) {
        return Math.multiplyFull(amountInCents, basisPoints) / 10_000;
    }
}

public final class CheckoutService {
    private final DiscountRule discountRule;

    public CheckoutService(DiscountRule discountRule) {
        this.discountRule = discountRule;
    }

    public long checkout(List<Long> itemPrices) {
        long subtotal = 0;
        for (long price : itemPrices) {
            if (price < 0) {
                throw new IllegalArgumentException("商品价格不能为负数");
            }
            subtotal = Math.addExact(subtotal, price);
        }
        return discountRule.apply(subtotal);
    }
}
```

`DiscountRule` 是能力契约；sealed 限制规则类型集合；record 表达无状态或值状态；`CheckoutService` 通过组合持有策略，而不是继承某个具体折扣实现；金额累加与参数校验维持对象行为的不变量。若折扣规则需要由外部团队无限扩展，就应去掉 sealed，把接口保持开放；若规则是封闭领域模型，sealed 能提供穷尽性检查。

设计的重点不是把尽可能多的语言特性塞进一段代码，而是让每个特性承担明确职责：**接口隔离能力，组合隔离实现，值类型表达数据，封闭层次约束变化范围。**

## 本章小结

Java 面向对象机制可以收拢为四条主线：

1. **边界**：类与对象保存状态和行为，封装保护不变量，访问控制限制外部依赖。
2. **分派**：重载在编译期选签名，实例方法重写在运行期按实际类型分派；字段与静态方法隐藏不参与多态。
3. **扩展**：接口表达能力，抽象类共享状态与骨架，继承要求可替代性，组合与转发减少对父类实现的耦合。
4. **建模**：Object 契约支撑等价与哈希表，嵌套类表达能力归属，enum 表达固定实例，record 表达透明数据，sealed 表达封闭类型集合。

理解这些机制后，面对一段陌生代码，应先问四个问题：对象的身份与状态在哪里、方法在哪个阶段分派、哪些扩展点被允许、对象之间通过什么契约协作。答案通常比孤立的语法定义更接近代码的真实行为。

## 练习

1. 写一个账户类，使余额只能经过存款与取款方法变化，并处理非法金额、余额不足和整数溢出。
2. 创建两个指向同一对象的引用，分别演示重新赋值引用与修改对象状态，并解释调用方能观察到什么。
3. 构造父类与子类的初始化示例，打印静态初始化、实例字段初始化与构造器输出，验证执行顺序。
4. 在父类构造器中调用一个可重写方法，观察子类字段的默认值；再说明为什么这种设计危险。
5. 分别演示实例方法重写、静态方法隐藏和字段隐藏，通过父类引用与子类引用比较输出。
6. 写一个同时继承父类并实现两个接口的示例，验证「类优先」「更具体接口优先」和无关默认方法冲突规则。
7. 用继承实现一个计数 Set，再改为组合与转发，比较两种实现对父类自用细节的依赖。
8. 实现一个不可变值对象的 equals、hashCode 与 toString，并用 HashSet 验证修改参与相等性的字段会造成什么结果。
9. 分别使用静态嵌套类、成员内部类、局部类和匿名类实现同一个简单能力，再说明哪一种最符合实际用途。
10. 用 sealed 接口与两个 record 建模一种封闭业务结果，并编写不带 default 的穷尽 switch。
11. 给一个包含 List 组件的 record 添加防御性复制，验证调用方不能通过原列表或访问器修改 record 状态。
12. 将综合示例中的 DiscountRule 改为开放接口，再比较开放扩展与 sealed 穷尽检查各自的收益。

---

> 本章由 Agent 按用户指派产出（`status: seed`），依据上述 Java SE 25 规范、Oracle 官方教程、OpenJDK JEP 与源码、公开技术资料整理，待用户审阅后自行调整状态。
