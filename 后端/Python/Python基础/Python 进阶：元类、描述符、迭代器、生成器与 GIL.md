---
uid: 2026-12-26-0003
title: Python 进阶：元类、描述符、迭代器、生成器与 GIL
type: concept
domain: 后端
stack: python
topic: 语言基础/进阶机制
status: seed
created: 2026-12-26
updated: 2026-12-26
source:
  - 用户指派：自检清单阶段一 P1「Python 进阶：MetaClass、描述符、迭代器与生成器、GIL」（2026-12-26 选定专题，复用 后端/Python/Python基础/ 目录）；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
  - 本机实测环境：Python 3.14.10（标准 GIL 构建，Py_GIL_DISABLED=0，sys._is_gil_enabled() 为 True），Linux 7.3.6-16-omarchy，22 核；实验程序为 ~/.local/share/kb-lab/pyadv/pyadv_lab.py；本机未安装 numpy 与自由线程构建
  - Python 官方文档 Descriptor guide（描述符协议、数据与非数据描述符优先级、__set_name__、property / 函数 / staticmethod / classmethod / __slots__ 的纯 Python 等价实现）https://docs.python.org/3/howto/descriptor.html
  - Python 官方文档 Glossary（descriptor、iterator、generator、atomic operation、CPU-bound、I/O-bound、global interpreter lock、free threading、virtual subclass 词条）https://docs.python.org/3/glossary.html
  - PEP 3115 Metaclasses in Python 3000（metaclass 关键字、__prepare__、类体求值后才调用元类）https://peps.python.org/pep-3115/
  - PEP 487 Simpler customisation of class creation（__init_subclass__、__set_name__、调用顺序、元类冲突）https://peps.python.org/pep-0487/
  - PEP 380 Syntax for Delegating to a Subgenerator（yield from 的完整语义与 StopIteration.value）https://peps.python.org/pep-0380/
  - Python 官方文档 Python support for free threading（自由线程构建的识别、运行时开关、线程安全保证、性能开销、已知限制）https://docs.python.org/3/howto/free-threading-python.html
  - Python 官方文档 What's New in Python 3.14（PEP 779 自由线程正式支持、PEP 734 concurrent.interpreters、forkserver 成为默认启动方式、自由线程单线程开销）https://docs.python.org/3/whatsnew/3.14.html
  - 本机 pydoc 提取的官方 docstring：abc.ABCMeta（register 与虚拟子类）、enum.EnumType（按值查找、禁止重赋值成员）、types.GeneratorType（send / throw / close）、functools.cached_property、sys._is_gil_enabled，与 docs.python.org 的 API 文档同源
related:
  - "[[Python 进阶：元类、描述符、迭代器、生成器与 GIL（面试题）]]"
  - "[[Python 闭包与装饰器]]"
  - "[[Python 基础语法与核心数据结构]]"
  - "[[Python 异步编程与 asyncio]]"
  - "[[设计模式：GoF 23 种与常用十种（以 Java 与 Spring 为例）]]"
  - "[[Java 集合框架]]"
  - "[[Java 并发核心机制]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/python
  - type/concept
  - status/seed
---

# Python 进阶：元类、描述符、迭代器、生成器与 GIL

> 这四个主题看起来分散，其实是同一条线上的四站：Python 把类也做成对象（元类），把属性访问做成一次可被拦截的查找（描述符），把「序列」做成按需推进的协议（迭代器与生成器），最后由 GIL 决定多个线程能同时走多远。所有带「本机实测」字样的结论都在 Python 3.14.10 上运行过验证程序，规范依据来自 Python 官方文档、语言参考对应的 PEP 与解释器自带的 docstring。

## 1. 边界：一条线上的四站

### 1.1 这篇笔记解决什么问题

- 描述符回答「`obj.x` 到底发生了什么」：为什么 `property` 能拦截赋值、为什么方法会自动带上 `self`、为什么 ORM 的字段能自己生成 SQL。
- 元类回答「`class` 语句到底做了什么」：类对象在被创建之前与之后各有哪些可介入的时机，`abc` 与 `enum` 是怎么靠它工作的，以及什么时候不需要元类。
- 迭代器与生成器回答「如何按需产生数据而不一次性装进内存」：协议是什么、`yield` 挂起时保存了什么、`send` / `throw` / `close` 各管什么、`yield from` 把什么委托了出去。
- GIL 回答「多线程为什么快不起来」：它保护什么、什么时候释放、为什么一行 `x += 1` 有时安全有时不安全、以及 3.13 之后的自由线程构建改变到了哪一步。

四站的连接点：属性查找的规则由描述符定义，描述符的 `__set_name__` 在类创建时被调用，类创建由元类编排；迭代器协议与生成器又是 asyncio 协程的前身，而 GIL 决定了协程、线程、进程三者的适用边界。

### 1.2 实测环境与版本坐标

- 本机：Python 3.14.10，标准构建（带 GIL），Linux 7.3.6，22 核；官方文档当前为 3.15 版，本文引用的规则在 3.14 上复验一致。
- 验证手段：自写实验程序打印描述符查找结果、元类各阶段的调用顺序、生成器状态（`inspect.getgeneratorstate`）、`dis` 反汇编、`ThreadPoolExecutor` 与 `ProcessPoolExecutor` 对比计时。
- 版本坐标：`yield from` 为 Python 3.3（PEP 380）；`__init_subclass__` 与 `__set_name__` 为 3.6（PEP 487）；`async` / `await` 为 3.5（PEP 492）；自由线程 3.13 实验、3.14 正式支持（PEP 703 / PEP 779）。

## 2. 对象模型与属性查找

### 2.1 类也是对象

```text
type(Foo) is type: True | Foo.__class__ is type: True
type(type) is type: True | type(object) is type: True
isinstance(Foo, type): True | isinstance(Foo(), Foo): True
```

任何类都是 `type` 的实例，`type` 自己也是 `type` 的实例。所谓「元类」就是「类的类」：默认是 `type`，可以换成 `type` 的子类来改变类的创建方式。`Foo()` 创建实例时调用的是 `type(Foo).__call__`，这解释了第 6 节元类的 `__call__` 为什么能拦截实例化。

### 2.2 点号访问的完整路径

Python 官方描述符指南给出的实例查找顺序：数据描述符优先级最高，其次是实例变量，再是非数据描述符，再是类变量，最后才是 `__getattr__`（如果定义了）。查找机制全部在 `object.__getattribute__()` 里；本机用一个重写了 `__getattribute__` 的类验证，每次点号访问都会经过它：

```text
__getattribute__('x')
__getattribute__('missing')
找不到属性：AttributeError - 'Traced' object has no attribute 'missing'
```

```mermaid
flowchart TD
    dot["obj.x 点号访问"]
    ga["object.__getattribute__(obj, 'x')"]
    mro["沿 type(obj).__mro__ 找名为 x 的类属性"]
    isdesc["找到的是描述符？"]
    isdata["定义了 __set__ 或 __delete__？<br/>数据描述符"]
    dd["调用 __get__(desc, obj, type)<br/>最高优先级"]
    idict["实例 __dict__ 里有 x？"]
    inst["返回实例字典里的值"]
    nd["调用非数据描述符的 __get__"]
    cvar["返回普通类变量"]
    getattr["__getattr__ 兜底<br/>由点号运算符与 getattr 调用"]
    err["AttributeError"]
    dot --> ga --> mro --> isdesc
    isdesc -- 是 --> isdata
    isdata -- 是 --> dd
    isdata -- 否 --> idict
    isdesc -- 否 --> idict
    idict -- 是 --> inst
    idict -- 否 --> nd
    nd -- 不是描述符 --> cvar
    cvar -- 找不到 --> getattr
    getattr -- 未定义 --> err
    classDef frame fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef data fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef plain fill:#fef3c7,stroke:#d97706,color:#78350b
    classDef fallback fill:#f3e8ff,stroke:#9333ea,color:#581c87
    classDef failure fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class dot,ga,mro,isdesc frame
    class isdata,dd,inst data
    class nd,cvar plain
    class getattr fallback
    class err failure
```

文字结论：`__getattribute__` 负责全部查找逻辑，`__getattr__` 只在它抛出 `AttributeError` 后由点号运算符补调一次。直接调用 `obj.__getattribute__('x')` 或 `super().__getattribute__` 会绕过 `__getattr__`。

## 3. 描述符协议

### 3.1 定义与两类描述符

描述符指南的定义：描述符是「具有描述符协议中任一方法的属性值」，协议由三个方法组成：

```python
descr.__get__(self, obj, type=None)
descr.__set__(self, obj, value)
descr.__delete__(self, obj)
```

定义了 `__set__` 或 `__delete__` 的是数据描述符；只定义 `__get__` 的是非数据描述符。两者在查找链里的位置不同：实例字典里有同名条目时，数据描述符胜出，字典条目胜过非数据描述符。本机实测：

```text
h.data   -> <DataDesc.__get__ obj=Host>        实例字典里同名的 data 被数据描述符覆盖
h.nondata-> 实例字典里的 nondata                非数据描述符被实例字典覆盖
h.plain  -> 实例字典里的 plain                  普通类变量同样被实例字典覆盖
Host.__dict__['data'] 直接取： DataDesc         从类字典取，不经过 __get__
```

三条边界：描述符只有作为**类变量**才生效，放进实例字典没有任何作用；通过 `vars(SomeClass)['x']` 访问拿到的是描述符对象本身，不会触发 `__get__`；想做一个只读的数据描述符，同时定义 `__get__` 与抛 `AttributeError` 的 `__set__` 即可，有 `__set__` 这个事实本身就足以让它成为数据描述符。

### 3.2 `__set_name__`：让描述符知道自己叫什么

描述符放在类体里时并不知道被赋给了哪个名字。PEP 487 加入 `__set_name__`：类创建完成时，`type` 元类扫描新类的字典，凡是定义了 `__set_name__` 的描述符都会被调用，参数是拥有者类与变量名。本机实测：

```text
Typed.__set_name__(owner=Account, name='name')
Typed.__set_name__(owner=Account, name='balance')
```

调用时机固定在类创建那一刻（逻辑在 `type.__new__` 里）；类创建之后再往类上挂描述符，必须手动调用 `__set_name__`。

## 4. 标准库里的描述符

描述符指南的总结：描述符「是 property、方法、静态方法、类方法与 super() 背后的机制」。本机把内置描述符的类型与身份列出来：

```text
Builtins.prop  类型=property         是数据描述符=True
Builtins.sm    类型=staticmethod     是数据描述符=False
Builtins.cm    类型=classmethod      是数据描述符=False
Builtins.m     类型=function         是数据描述符=False
Builtins.cp    类型=cached_property  是数据描述符=False
Slotted.x 类型= member_descriptor （__slots__ 的成员描述符）
```

- `property` 是数据描述符，所以它能拦截赋值，实例字典里的同名条目盖不过它。
- 函数是非数据描述符：从实例点号访问时 `__get__` 返回绑定方法，方法对象存着 `__func__` 与 `__self__`（本机 `b.m.__func__ is Builtins.m` 与 `b.m.__self__ is b` 都为 True）；从类访问则原样返回函数。这就是 `self` 的来源。
- `staticmethod` 的 `__get__` 原样返回函数，`classmethod` 的 `__get__` 把类绑定成第一个参数。
- `cached_property` 是非数据描述符：首次访问计算并把结果写进实例 `__dict__`，之后走实例字典，不再调用函数（本机 `"cp" in vars(b)` 从 False 变 True，且两次访问是同一个对象）。
- `__slots__` 把实例字典换成定长数组，每个槽位是一个 `member_descriptor`（数据描述符）。指南列出它的五个效果：拼错属性名立即报错；配合只读 property 做不可变对象；省内存（64 位 Linux 上两个属性的实例 48 字节对比 152 字节）；属性读取更快（Python 3.10 苹果 M1 上快 35%）；以及挡住依赖实例字典的工具——本机实测 `__slots__ = ()` 的类用 `cached_property` 抛 `TypeError: No '__dict__' attribute on 'SlottedCP' instance to cache 'pi' property`。

## 5. 描述符的两个实战写法

### 5.1 字段校验

```python
class Typed:
    def __init__(self, expected):
        self.expected = expected
    def __set_name__(self, owner, name):
        self.name = name
    def __get__(self, obj, objtype=None):
        if obj is None:
            return self
        return obj.__dict__.get(self.name)
    def __set__(self, obj, value):
        if not isinstance(value, self.expected):
            raise TypeError(f"{self.name} 期望 {self.expected.__name__}，收到 {type(value).__name__}")
        obj.__dict__[self.name] = value

class Account:
    name = Typed(str)
    balance = Typed(int)
    def __init__(self, name, balance):
        self.name = name
        self.balance = balance
```

```text
Account.__dict__['name'].name = name | 实例字典 = {'name': 'ann', 'balance': 10}
写入非法类型： balance 期望 int，收到 str
```

数据真正存在实例字典里，描述符只负责守门；`__get__` 在 `obj is None`（从类访问）时返回自身，这是描述符的通用惯例。

### 5.2 ORM 风格的字段

指南里的 `Field` 例子：`__set_name__` 拿到拥有者与字段名后直接拼出 SQL，`__get__` 负责查、`__set__` 负责改：

```text
Movie.director 读取 -> SELECT director FROM Movies WHERE title=?;
   执行： UPDATE Movies SET year=? WHERE title=?;
```

真实的 ORM 库用同样的协议做字段懒加载、脏检查与类型转换，只是在 `__get__` / `__set__` 里做了更多事。

## 6. 类的创建过程与元类

### 6.1 `class` 语句的五个阶段

把 PEP 3115 与 PEP 487 的描述合起来，`class Foo(Base, metaclass=Meta, **kwds)` 依次发生：

1. 确定元类：有显式 `metaclass` 用它，否则取各基类元类中「最派生」的那个；没有基类也没有显式元类就是 `type`。
2. 调用 `Meta.__prepare__(name, bases, **kwds)` 得到一个命名空间（通常是字典，也可以是自定义映射）；没有 `__prepare__` 就用普通字典。PEP 3115 说明它「在类体求值之前被调用」，而且「通常实现为类方法，因为它在元类实例（也就是类本身）被创建之前调用」。
3. 把类体当作代码块执行，所有赋值写进这个命名空间。
4. 类体求值结束后，以 `(name, bases, namespace, **kwds)` 调用 `Meta.__new__` 创建类对象；`type.__new__` 内部随后调用各描述符的 `__set_name__`，再在父类上调用 `__init_subclass__`（PEP 487 规定的顺序，所以 `__init_subclass__` 看到的是已初始化的描述符）。
5. 调用 `Meta.__init__` 做收尾。

本机用一个打印各阶段的元类验证：

```text
__prepare__('Registry') 返回自定义命名空间
__new__('Registry') 收到的成员顺序：['__module__', '__qualname__', '__firstlineno__', 'plugins', '__init_subclass__', 'zeta', 'alpha', '__static_attributes__', '__classdictcell__', '__classcell__']
__init__('Registry') 类对象已存在：True
```

```mermaid
flowchart LR
    stmt["class Foo(Base, metaclass=Meta, **kwds)"]
    pick["1 确定元类<br/>显式指定或最派生的基类元类"]
    prep["2 Meta.__prepare__(name, bases, **kwds)<br/>返回命名空间（可为自定义映射）"]
    body["3 执行类体<br/>赋值写进命名空间"]
    new["4 Meta.__new__(mcls, name, bases, ns, **kwds)<br/>type.__new__ 内部调用 __set_name__<br/>再调用父类的 __init_subclass__"]
    init["5 Meta.__init__(cls, name, bases, ns, **kwds)"]
    ready["类对象 Foo 可用<br/>type(Foo) is Meta"]
    stmt --> pick --> prep --> body --> new --> init --> ready
    classDef step fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef hook fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef done fill:#fef3c7,stroke:#d97706,color:#78350b
    class stmt,pick,body step
    class prep,new,init hook
    class ready done
```

### 6.2 `__prepare__` 与声明顺序

PEP 3115 的动机之一是让元类在类体执行之前就介入，以保留成员的声明顺序，用于 ORM、C 结构体声明等场景。本机用指南同款 `OrderedMeta`（`__prepare__` 返回一个记录插入顺序的字典）拿到 `member_names`。Python 3.7 起普通字典本身保证插入顺序，所以「保留顺序」不再需要自定义命名空间；`__prepare__` 剩下的价值是往类体里注入只在定义期有效的名字、或拦截类体里的赋值。

### 6.3 元类能做的三件普通类做不到的事

- 拦截实例化：`Meta.__call__` 在 `Foo()` 时被调用，本机 `NoInstance` 元类让 `Utility()` 抛 `TypeError`。
- 按名字动态建类：`types.new_class("Dyn", (Registry,), {}, exec_body)` 与 `type(name, bases, ns)` 是同一机制的程序化入口，本机动态建出的 `Dyn` 同样经过 `__prepare__` / `__new__` / `__init__`。
- 改变类的本质行为：下面两节的 `ABCMeta` 与 `EnumType` 都在这一层工作。

元类的代价是组合困难。PEP 487 的背景说明：元类之间没有自动组合的方式，继承自两个带不同元类的基类时「突然需要手动创建一个组合元类」；本机实测这种冲突直接报错：

```text
元类冲突： metaclass conflict: the metaclass of a derived class must be a (non-strict) subclass of the metaclasses of all its bases
```

## 7. 标准库里的元类与「不用元类」的替代

### 7.1 `abc.ABCMeta`

`ABCMeta` 的 docstring：用它创建的 ABC 可以被直接继承当作混入类，也可以把不相关的具体类（甚至内置类）与其他 ABC 注册为「虚拟子类」，这些类及其后代会被 `issubclass()` 认作该 ABC 的子类，但注册方 ABC 不会出现在它们的 MRO 里。本机实测：

```text
type(Shape) is ABCMeta: True
实例化抽象类： Can't instantiate abstract class Shape without an implementation for abstract method 'area'
isinstance(Square(), Shape): True | Shape 在 Square.__mro__ 里: False
```

`__call__` 被重写以检查抽象方法，`register()` 把虚拟子类记进 `_abc_registry`。虚拟子类的用途是给已有类补接口归属，不能继承到任何实现。

### 7.2 `enum.EnumType`

`EnumType` 是 `Enum` 的元类，继承自 `type`。它的 `__call__` docstring：「返回一个已有成员，或创建一个新的枚举类；既用于按值匹配成员（如 `Color(3)`），也用于函数式 API」；`__setattr__`「阻止对枚举成员重新赋值」；`__iter__`「按定义顺序返回成员」。本机实测：

```text
type(Color) is EnumType: True | EnumType 继承自 type: True
Color(1) is Color.RED: True | Color['GREEN'] = Color.GREEN
list(Color) = [<Color.RED: 1>, <Color.GREEN: 2>, <Color.BLUE: 3>] | 按定义顺序
给枚举成员赋值： cannot reassign member 'RED'
给有成员的枚举加子类： <enum 'More'> cannot extend <enum 'Color'>
```

同一个 `Color(...)` 调用既能按值查成员又能建新枚举类，全靠元类接管了 `__call__`；枚举成员不可变、不可扩展，也都是元类层面的约束。

### 7.3 `__init_subclass__` 与 `__class_getitem__`

PEP 487 把元类最常见的三类用途归为「类创建后跑一段初始化、初始化描述符、保留属性顺序」，前两类分别交给 `__init_subclass__` 与 `__set_name__`，第三类由 Python 3.7 起的字典顺序保证覆盖。`__init_subclass__` 在父类上被调用（隐式类方法），只对「严格的子类」触发，不在定义它的那个类上触发；类定义里的关键字参数会一路传给它，`object` 上的空实现是协作多继承的终点。PEP 487 给出的第一个用例就是子类注册：

```python
class Handler:
    registry = {}
    def __init_subclass__(cls, *, route=None, **kwds):
        super().__init_subclass__(**kwds)
        if route:
            cls.registry[route] = cls

class OrderHandler(Handler, route="/orders"):
    pass
```

```text
__init_subclass__ 接收类关键字参数： {'/orders': <class '__main__.OrderHandler'>}
Box[int] -> __main__.Box[int] | type = GenericAlias
```

`__class_getitem__` 则处理 `Cls[int]` 这种下标写法，返回一个 `types.GenericAlias`。再加上类装饰器（接收类、返回类），PEP 487 所说「类装饰器能接管大部分后处理工作」的三条替代路径就齐了。判断标准：需要在类体执行**之前**介入（注入名字、改命名空间），或需要改变类的**本质行为**（如枚举、抽象类），才用元类；只在类创建**之后**加工，用 `__init_subclass__` 或类装饰器。

## 8. 迭代器协议

### 8.1 可迭代对象与迭代器

迭代器是「表示数据流的对象」，实现 `__iter__` 与 `__next__`：`__next__` 返回下一个值，没有更多值时抛 `StopIteration`；`__iter__` 返回迭代器自身。可迭代对象只需要 `__iter__` 返回一个迭代器。两者的区别本机一目了然：

```text
iter(c) is c: True | list(c) = [3, 2, 1] | 再次 list = [] （已耗尽）
iter(lst) is lst: False | 类型 = list_iterator
文件对象是自身的迭代器： True
```

自定义的 `Countdown` 既是可迭代对象也是迭代器，所以 `list(c)` 第二次得到空列表——迭代器是一次性的。列表是可迭代对象但不是迭代器，`iter(lst)` 返回独立的 `list_iterator`，每次都从头开始。文件对象则是自身的迭代器，两次 `for line in f` 第二次读不到东西。

`iter()` 还有双参数形式 `iter(callable, sentinel)`：反复调用可调用对象直到返回哨兵值，适合把「读一行直到空串」这类过程包成迭代器。

### 8.2 迭代中修改容器

```text
遍历 dict 时插入键： RuntimeError - dictionary changed size during iteration
遍历 list 时删除元素（不报错但跳过）： [1, 2, 4] 最终 list = [1, 3, 4]
```

字典与集合在迭代时检查大小变化并抛 `RuntimeError`；列表迭代器不检查，被删除元素后面的那个元素被跳过。这与 Java 集合的 fail-fast（抛 `ConcurrentModificationException`，见 [[Java 集合框架]]）是同一类问题、不同的严格程度：Python 只有 dict / set 给出保证，list 是静默出错。安全的做法是迭代副本（`for x in list(d)`）或用推导式生成新容器。

## 9. 生成器

### 9.1 惰性执行与状态

生成器函数是「包含 `yield` 的函数」，调用它**不执行函数体**，而是返回一个生成器迭代器；每次 `yield` 暂停处理并保存执行状态（局部变量与未完成的 `try` 语句），恢复时从中断处继续。本机用 `inspect.getgeneratorstate` 跟踪：

```text
调用 gen() 不执行函数体，得到： generator | 状态 = GEN_CREATED
   生成器函数体开始执行
next(g) = 1 | 状态 = GEN_SUSPENDED
next(g) = 2
   send 进来的值： hello
send('hello') 让生成器继续执行直到 return：StopIteration.value = '返回值'
状态 = GEN_CLOSED
未预激就 send 非 None： can't send non-None value to a just-started generator
close() 后状态 = GEN_CLOSED
```

```mermaid
flowchart LR
    created["GEN_CREATED<br/>刚调用生成器函数<br/>函数体一行都没执行"]
    suspended["GEN_SUSPENDED<br/>停在某个 yield<br/>局部变量与 try 栈都保留"]
    closed["GEN_CLOSED<br/>return、耗尽或 close()"]
    running["GEN_RUNNING<br/>正在执行函数体"]
    created -- "next()" --> running
    suspended -- "next() 或 send(v)" --> running
    running -- "遇到 yield" --> suspended
    running -- "return 或代码走完<br/>抛 StopIteration(value)" --> closed
    suspended -- "close() 注入 GeneratorExit" --> closed
    classDef idle fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef active fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef dead fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class created,suspended idle
    class running active
    class closed dead
```

三个要点：`send(v)` 把 `v` 作为当前 `yield` 表达式的值送进去，但在刚创建（未预激）的生成器上发送非 None 值是 `TypeError`，所以要先 `next()` 一次；`return x` 在生成器里等价于 `raise StopIteration(x)`，返回值挂在 `StopIteration.value` 上；`close()` 在生成器内部抛 `GeneratorExit`，常用于释放资源。

### 9.2 `yield from`：委托的完整语义

PEP 380 对 `yield from` 的规定：子迭代器产出的值直接传给调用方；调用方 `send()` 的值直接传给子迭代器（None 则调 `__next__`）；抛进来的异常转给子迭代器的 `throw()`；`GeneratorExit` 或 `close()` 会调用子迭代器的 `close()`；`yield from` 表达式的值是子迭代器结束时抛出的 `StopIteration` 的第一个参数。本机实测：

```text
yield from 委托： ['a', 'b', 'outer 收到 INNER_DONE']
```

子生成器的 `return "INNER_DONE"` 变成了外层 `result` 的值。没有 `yield from` 之前，要用一个循环手动转发 `send` / `throw` / `close`，PEP 380 把这段「困难且容易漏掉角落情况」的样板代码变成了语法。

### 9.3 内存与无限序列

```text
无限生成器 + islice： [1, 2, 3, 4, 5]
list 大小 8.1 MB vs 生成器表达式 208 字节（N=1000000）
```

生成器只保存「如何算下一个」而不是「全部结果」，所以能表示无限序列，配合 `itertools.islice` 取前若干项。`sum(x * x for x in range(10))` 这类生成器表达式是惰性的，`sum` 边取边累加。

## 10. for 循环与生成器的字节码

`for x in it` 编译成 `GET_ITER` 加 `FOR_ITER` 循环，本机 3.14 的反汇编：

```text
LOAD_FAST_BORROW         0 (it)
GET_ITER
L1: FOR_ITER             11 (to L2)
STORE_FAST               2 (x)
...
JUMP_BACKWARD           13 (to L1)
L2: END_FOR
POP_ITER
```

`GET_ITER` 调用 `iter(it)`，`FOR_ITER` 每次调用 `__next__` 并捕获 `StopIteration` 跳出循环。生成器函数的代码对象带有 `CO_GENERATOR` 标志（本机 `gen.__code__.co_flags & inspect.CO_GENERATOR` 为 True），调用时解释器据此直接创建生成器对象而不执行函数体。第 13 节会用到另一个细节：`JUMP_BACKWARD` 这类回边是解释器检查「是否该让出 GIL」的检查点。

## 11. 从生成器到协程

生成器一诞生就是「可以暂停的函数」，演进路线清晰：Python 2.2 的 PEP 255 引入简单生成器；2.5 的 PEP 342 加入 `send` / `throw` / `close`，生成器从此能双向通信；3.3 的 PEP 380 用 `yield from` 解决委托；3.5 的 PEP 492 引入 `async def` 与 `await`，把「用生成器写协程」的惯例升级为原生语法；3.6 的 PEP 525 再加异步生成器。早期 asyncio 的协程就是用 `yield from` 写的，后来才改成 `async` / `await`。协程的调度、`Task`、取消与超时见 [[Python 异步编程与 asyncio]]。

`yield from` 的 PEP 380 本身就把它定位成「把含 `yield` 的代码段拆到另一个函数」的重构工具，并描述了「把生成器当轻量线程」的用法：用 `y = yield from g(x)` 代替 `y = f(x)`，把 `g` 想象成可以挂起的普通函数。

## 12. GIL 是什么

### 12.1 定义与保护对象

官方词汇表的定义：GIL 是「CPython 解释器用来保证同一时刻只有一个线程执行 Python 字节码的机制。它让对象模型（包括 dict 这样的关键内置类型）对并发访问隐式安全，从而简化了 CPython 的实现；锁住整个解释器让多线程更容易实现，代价是牺牲多处理器机器提供的大部分并行性」。它保护的核心是引用计数：每个对象的引用计数增减不是原子的，如果多个线程同时改，对象可能被提前释放或泄漏。

### 12.2 什么时候释放

词汇表接着说：一些扩展模块（标准库或第三方）在计算密集任务如压缩、哈希时会释放 GIL，而且「做 I/O 时总是释放」。这解释了为什么多线程适合 I/O 密集、不适合纯 Python 的 CPU 密集：等 I/O 的时间线程不持有 GIL，别的线程可以跑；纯 Python 代码则只能轮流持有。本机基础数据：

```text
sys._is_gil_enabled() = True | Py_GIL_DISABLED = 0
sys.getswitchinterval() = 0.005 秒
os.cpu_count() = 22 | Python 3.14.10
```

`sys.getswitchinterval()` 是 5 毫秒：一个线程持有 GIL 跑满这个时长后，等待的线程会设置「请求释放」标志，持有线程在下一个检查点让出。

```mermaid
flowchart LR
    a["线程 A 持有 GIL<br/>执行字节码"]
    b["线程 B 等待 GIL<br/>超过 switch interval 后置位 gil_drop_request"]
    check["线程 A 到达检查点<br/>回边、函数调用等 eval breaker 位置"]
    drop["A 释放 GIL<br/>B 被唤醒并持有"]
    io["A 阻塞在 I/O 时<br/>主动释放 GIL"]
    back["B 执行到自己的检查点<br/>或阻塞于 I/O，再让出"]
    a --> check
    b -. 置位 .-> check
    check -- 有请求 --> drop
    a -- 发起 I/O --> io --> drop
    drop --> back
    back -- 轮转 --> a
    classDef hold fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef wait fill:#fef3c7,stroke:#d97706,color:#78350b
    classDef switch fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef release fill:#f3e8ff,stroke:#9333ea,color:#581c87
    class a,back hold
    class b wait
    class check,drop switch
    class io release
```

## 13. 本机实测：GIL 下的三种负载

### 13.1 CPU 密集：线程不加速，进程加速

60 万以内的质数计数，4 个分片：

```text
单线程顺序执行 4 个分片        耗时 2.50s
ThreadPoolExecutor(4)        耗时 2.56s
ProcessPoolExecutor(4)       耗时 0.75s
加速比：多线程 0.98x，多进程 3.31x
```

多线程甚至略慢：四个线程争抢同一把 GIL，还多了切换开销。多进程各自有独立的解释器与 GIL，四片并行接近线性加速。这与词汇表对 CPU 密集的定义一致：「启用 GIL 时每个解释器同一时刻只有一个线程运行 Python 字节码，同一解释器里的线程不会加速 CPU 密集的 Python 代码」。

### 13.2 IO 密集：线程与 asyncio 都能重叠等待

四个各 0.3 秒的 `sleep`：

```text
顺序执行                     耗时 1.20s
ThreadPoolExecutor(4)        耗时 0.30s
asyncio.gather               耗时 0.30s
加速比：线程 3.98x，asyncio 3.99x
```

等待期间 GIL 被释放，四个线程的等待重叠；asyncio 在单线程里切换协程，同样重叠。两者在这个负载上打平，差别在可伸缩性（成千上万个连接时线程的内存与调度开销更大）与编程模型。

### 13.3 字节码不是原子的：有切换点就丢更新

词汇表「atomic operation」词条：Python 不保证高级语句是原子的，`x += 1` 由多条字节码组成，不是原子操作；只有在明确记录的地方才有原子性保证。本机三组对照：

```text
8 线程各 +100000（读改写之间 sleep(0)）：无锁结果 = 104141（期望 800000），加锁结果 = 800000
8 线程各 +100000（纯 counter += 1，无切换点）：结果 = 800000
```

两种写法都是「读、加一、写回」三步，差别在中间有没有 GIL 切换点：`sleep(0)` 主动释放 GIL，线程 B 读到的是 A 写回之前的旧值，更新互相覆盖；纯 `counter += 1` 之间没有检查点，本机 80 万次没有丢一次。这**不**意味着 `+= 1` 是安全的：GIL 的切换时机属于实现细节，不同版本、不同字节码序列、自由线程构建下结果都会变，词汇表明确说原子性只在有文档保证的地方成立。共享可变状态一律加锁，是唯一不依赖实现细节的结论。

## 14. GIL 的应对与演进

### 14.1 多进程

`multiprocessing` 与 `ProcessPoolExecutor` 让每个进程有自己的解释器与 GIL，是 CPU 密集任务的标准解法，代价是进程启动与数据序列化开销。版本边界：Python 3.14 起，macOS 以外的 Unix 平台上 `forkserver` 取代 `fork` 成为默认启动方式，子进程会重新导入主模块，脚本必须写 `if __name__ == "__main__":` 保护——本机实验脚本第一次运行正是因为缺少这层保护被 `RuntimeError` 拦下。

### 14.2 释放 GIL 的扩展

NumPy、zlib、hashlib 等在重计算时释放 GIL，所以多线程能加速这些扩展的工作；本机未安装 numpy，这一条以词汇表的说法为准。Cython、pybind11 等工具写的扩展也可以在循环里显式释放。

### 14.3 子解释器

Python 3.14 把多解释器放进标准库（PEP 734 的 `concurrent.interpreters`）。官方说明：解释器之间从 3.12 起充分隔离可以并行（PEP 684），「解锁了此前受 GIL 限制的多种 CPU 密集用途」；多解释器「有进程的隔离性与线程的效率」，但当前限制包括启动未优化、每个解释器内存偏多、跨解释器共享对象的方式很少、许多第三方扩展尚不兼容。

### 14.4 自由线程

自由线程是「多个线程可以在同一个解释器内同时运行 Python 字节码」的线程模型，由 PEP 703 实现，3.13 以实验性构建发布，3.14 起「不再实验性，正式支持但仍可选」（PEP 779 的第二阶段）；是否进入「默认或唯一构建」的第三阶段尚未决定。识别方式：`python -VV` 与 `sys.version` 含「free-threading build」，`sysconfig.get_config_var("Py_GIL_DISABLED")` 为 1，运行时 `sys._is_gil_enabled()` 表示 GIL 是否真的被关掉；自由线程构建还可用 `-X gil` 或环境变量 `PYTHON_GIL` 在运行时重新打开 GIL，导入未标记支持自由线程的 C 扩展时 GIL 会自动重新启用并打印警告。

代价与边界：3.14 的自由线程模式对单线程代码的性能惩罚「大约 5% 到 10%」，自由线程指南给出的整体开销范围是「macOS aarch64 约 1% 到 x86-64 Linux 约 8%」；内置的 `dict`、`list`、`set` 用内部锁防并发修改，行为与 GIL 构建相近，但官方仍建议用 `threading.Lock` 等同步原语而不是依赖内部锁；「从多个线程并发访问同一个迭代器对象通常不是线程安全的，可能看到重复或丢失的元素」。

```mermaid
flowchart TD
    q0["任务是 CPU 密集还是 IO 密集？"]
    cpu["CPU 密集<br/>纯 Python 代码"]
    io["IO 密集<br/>等待网络、磁盘"]
    ext["重活在 NumPy / zlib 等<br/>会释放 GIL 的扩展里？"]
    ft["运行在自由线程构建上？"]
    proc["多进程<br/>ProcessPoolExecutor"]
    thr_ext["多线程可以加速"]
    thr_ft["多线程可以并行<br/>但要自己加锁保护共享状态"]
    num["连接数少、逻辑简单"]
    many["连接数多、需要取消与超时"]
    t1["多线程 + 阻塞 IO"]
    t2["asyncio<br/>单线程事件循环"]
    q0 -- CPU --> cpu
    q0 -- IO --> io
    cpu --> ext
    ext -- 是 --> thr_ext
    ext -- 否 --> ft
    ft -- 否 --> proc
    ft -- 是 --> thr_ft
    io --> num
    io --> many
    num --> t1
    many --> t2
    classDef question fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef answer fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef warn fill:#fef3c7,stroke:#d97706,color:#78350b
    class q0,cpu,io,ext,ft,num,many question
    class proc,thr_ext,t1,t2 answer
    class thr_ft warn
```

## 15. 与 Java 的对照

| 主题 | Python | Java |
|---|---|---|
| 类的元数据 | 类本身是对象，元类可在创建时改写类；运行时查 `__dict__`、`__mro__` | 类信息在 `Class` 对象里，加载后不可改；反射只能读（见 Java 泛型与反射笔记） |
| 属性访问 | 每次点号访问都走 `__getattribute__`，可被描述符拦截 | 字段访问编译成直接寻址，方法走虚分派，没有统一拦截点 |
| 方法绑定 | 函数是非数据描述符，`__get__` 时生成绑定方法 | 没有绑定方法对象，`this` 由调用约定隐式传入 |
| 迭代中修改容器 | dict / set 抛 `RuntimeError`，list 静默跳过 | 集合迭代器 fail-fast，抛 `ConcurrentModificationException` |
| 多线程执行字节码 | GIL：同一解释器同一时刻只有一个线程执行 Python 字节码 | 无 GIL，JMM 定义可见性与有序性，靠锁与并发类保证正确性 |
| 共享计数 | `x += 1` 是否丢更新取决于有没有切换点，实现细节 | `x += 1` 不是原子的，必须用 `AtomicInteger` 或锁 |

## 16. 常见误解

1. **「描述符放在实例上也能生效」**。只有作为类变量才生效，本机放进实例字典的同名数据描述符根本不会被调用。
2. **「property 是语法糖，和直接暴露字段一样」**。property 是数据描述符，优先级高于实例字典，所以能拦截赋值；普通字段不能。
3. **「方法里的 self 是解释器硬塞的」**。函数是非数据描述符，点号访问时 `__get__` 返回绑定方法，`self` 就是那时绑进去的实例。
4. **「cached_property 和 property 一样每次都拦截」**。它是非数据描述符，首次访问后结果进实例字典，之后走字典。
5. **「`__slots__` 只有省内存这一个作用」**。还能拦拼错的属性、配合只读 property 做不可变对象、加快属性读取，代价是挡住依赖实例字典的工具。
6. **「元类是 Python 的高级技巧，框架里到处都该用」**。PEP 487 把元类最常见的三类用途交给了 `__init_subclass__` 与 `__set_name__`，元类冲突是真实成本。
7. **「`__init_subclass__` 会在定义它的类上调用」**。只对严格子类触发，PEP 487 明确拒绝了「在类自身上调用」的方案。
8. **「可迭代对象就是迭代器」**。列表可迭代但不是迭代器，`iter(lst)` 返回独立的迭代器；文件对象与生成器才是自身的迭代器。
9. **「迭代器可以重复遍历」**。迭代器一次性，耗尽后再 `next` 只会得到 `StopIteration`。
10. **「遍历时修改 list 会报错」**。只有 dict / set 抛 `RuntimeError`，list 静默跳过元素。
11. **「调用生成器函数会执行函数体」**。调用只创建生成器对象，第一次 `next()` 才开始执行。
12. **「生成器可以一上来就 send 值」**。刚创建的生成器只能 `send(None)`，发其他值抛 `TypeError`，必须先预激。
13. **「生成器的 return 没有用」**。它变成 `StopIteration.value`，是 `yield from` 表达式取值的来源。
14. **「有 GIL 所以多线程写共享变量不需要锁」**。GIL 只保证单个字节码的原子性，不保证语句；本机有切换点时丢了近 70 万次更新。
15. **「GIL 让多线程完全没用」**。I/O 等待时 GIL 被释放，多线程对 IO 密集任务有效，本机 4 个 sleep 用线程从 1.2 秒降到 0.3 秒。
16. **「Python 3.13 之后没有 GIL 了」**。3.13 只是实验性构建，3.14 正式支持但仍可选，默认构建仍带 GIL；本机 3.14.10 的 `_is_gil_enabled()` 为 True。
17. **「自由线程构建下线程安全规则不变」**。没有 GIL 后共享可变状态必须显式加锁，内置容器只用内部锁防损坏，不保证业务层面的原子性。
18. **「多进程脚本在 Linux 上可以不写主入口保护」**。3.14 起默认 `forkserver` 会重新导入主模块，缺 `if __name__ == "__main__":` 直接报错。

## 17. 小结与练习

这篇笔记的主线是「Python 把类、属性、序列与线程都做成了可以观察和介入的协议」。属性查找由 `object.__getattribute__` 编排，数据描述符压过实例字典、非数据描述符被实例字典压过，`property`、函数、`staticmethod`、`classmethod`、`cached_property` 与 `__slots__` 都是这套协议的实现，`__set_name__` 让描述符在类创建时知道自己的名字。`class` 语句分五步：确定元类、`__prepare__` 准备命名空间、执行类体、`__new__` 创建类并调用 `__set_name__` 与 `__init_subclass__`、`__init__` 收尾；`ABCMeta` 与 `EnumType` 在这一层改变类的本质行为，而 `__init_subclass__`、`__class_getitem__` 与类装饰器覆盖了大多数不需要元类的场景。迭代器是 `__iter__` 加 `__next__` 加 `StopIteration` 的一次性协议；生成器函数调用时不执行、`yield` 保存状态、`send` / `throw` / `close` 双向通信、`return` 变成 `StopIteration.value`、`yield from` 把整套协议委托给子生成器，后来演进成 `async` / `await`。GIL 保证同一时刻只有一个线程执行字节码，I/O 与释放 GIL 的扩展是例外；CPU 密集用多进程，IO 密集用线程或 asyncio，共享状态一律加锁；自由线程在 3.14 正式可用，但默认构建仍然带 GIL。

练习：

1. 写一个同时定义 `__get__` 与 `__set__` 的描述符和一个只定义 `__get__` 的描述符，各放进一个类，然后在实例字典里放同名条目，验证优先级。
2. 给 `Typed` 加一个 `minvalue` 参数，让 `Account.balance = -1` 抛 `ValueError`。
3. 写一个 `OrderedMeta`，用 `__prepare__` 往类体里注入一个只在定义期可用的函数，并在类创建后确认它不在类的命名空间里。
4. 分别用元类与 `__init_subclass__` 实现一个插件注册表，再让两个带不同元类的类做多重继承，观察冲突。
5. 用 `Shape.register` 把 `int` 注册成某个 ABC 的虚拟子类，验证 `isinstance(1, Shape)` 为 True 而 `int.__mro__` 不变。
6. 写一个 `Countdown` 迭代器，在 `__next__` 里打印剩余次数，用 `for` 与 `list` 两种方式消费它，解释第二次为什么为空。
7. 用生成器实现斐波那契数列，配合 `itertools.islice` 取前 10 项，再改成 `send` 一个上限值让序列在上限处停止。
8. 写一个 `yield from` 两层嵌套的生成器，让最内层 `return` 一个值，在外层打印出来。
9. 用 `dis` 反汇编一个 `for` 循环，找到 `GET_ITER` 与 `FOR_ITER`；再反汇编 `x += 1`，数一数读、加、写各对应哪些字节码。
10. 把本机 13.3 节的丢失更新实验改成 `sys.setswitchinterval(1e-3)` 再跑一次，观察结果是否变化并解释原因。
