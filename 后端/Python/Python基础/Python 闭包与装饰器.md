---
uid: 2026-12-15-0001
title: Python 闭包与装饰器
type: concept
domain: 后端
stack: python
topic: 语言基础/闭包与装饰器
status: seed
created: 2026-12-15
updated: 2026-12-15
source:
  - 用户指派：《面试准备自检清单》阶段一 P0「装饰器：闭包、functools.wraps、带参装饰器」；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
  - https://docs.python.org/3/reference/compound_stmts.html
  - https://docs.python.org/3/reference/datamodel.html
  - https://docs.python.org/3/reference/executionmodel.html
  - https://docs.python.org/3/tutorial/controlflow.html
  - https://docs.python.org/3/library/functions.html
  - https://docs.python.org/3/library/functools.html
  - https://docs.python.org/3/library/inspect.html
  - https://docs.python.org/3/library/warnings.html
  - https://docs.python.org/3/faq/programming.html
  - https://peps.python.org/pep-0318/
  - https://peps.python.org/pep-3129/
related:
  - "[[Python 基础语法与核心数据结构]]"
  - "[[Python 闭包与装饰器（面试题）]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/python
  - type/concept
  - status/seed
---

# Python 闭包与装饰器

装饰器是 Python 里最容易「会用但说不清」的语法。它看起来像一个 Java 注解——一个 `@` 加一个名字放在函数上方——但两者几乎没有共同点：Python 的装饰器是一个在**定义时被求值并调用**的可调用对象，它拿到刚创建的函数，返回什么东西，这个名字就绑定到什么东西上。整条机制只依赖两个早已存在的基础设施：函数是一等对象，以及嵌套函数可以访问外围函数的局部变量（闭包）。

本章先讲清这两件事，再逐层展开：最简装饰器、为什么需要 `functools.wraps`、带参数的装饰器、类装饰器与用类实现的装饰器、方法上的装饰器与描述符协议、标准库里的装饰器、常见模式、陷阱，最后与 Java 注解做一次对照。基准版本是 Python 3.15 文档（3.15.3）；凡属 CPython 实现细节或本机实测结果的地方单独标注。

## 1 装饰器是什么：定义时求值的语法糖

### 1.1 规范原文

语言参考对函数定义的描述：「函数定义可以被一个或多个装饰器表达式包装。装饰器表达式在函数定义时、在包含函数定义的作用域里求值。结果必须是可调用对象，它以函数对象为唯一参数被调用。返回值绑定到函数名，而不是函数对象。多个装饰器以嵌套方式应用。」规范给的等价形式：

```python
@f1(arg)
@f2
def func(): pass

# 大致等价于
def func(): pass
func = f1(arg)(f2(func))
# 区别只在于：原来的函数对象不会临时绑定到名字 func 上
```

三个要点全部藏在这段话里：

1. **求值时机是定义时**。装饰器表达式 `f1(arg)` 在 `def` 语句执行时求值，不是在调用 `func()` 时——模块被导入的那一刻，所有装饰器就已经跑完了。
2. **装饰器接收的是函数对象**，必须返回一个对象；返回值替代原函数绑定到原名。返回原函数本身也是合法的。
3. **多个装饰器自下而上应用**。PEP 318 给出的理由是「这与函数应用的通常顺序一致。数学里函数复合 (g ∘ f)(x) 写作 g(f(x))；Python 里 `@g @f def foo()` 翻译为 `foo = g(f(foo))`」。

### 1.2 一次完整的求值过程

```python
order = []

def make(tag):
    def deco(f):
        order.append(f"eval {tag}")
        def wrapper(*args, **kwargs):
            order.append(f"call {tag}")
            return f(*args, **kwargs)
        return wrapper
    return deco

@make("outer")
@make("inner")
def hello():
    return "hi"

print(order)         # ['eval inner', 'eval outer']：定义时，自下而上
print(hello())       # hi
print(order)         # [..., 'call outer', 'call inner']：调用时，自外向内
print(hello.__name__)  # wrapper：元数据丢了，第 4 节处理
```

装饰器表达式可以是一个**调用**——`make("outer")` 先被求值得到 `deco`，`deco` 再接收函数。PEP 318 的说法是「`@` 后面的部分可以看作一个表达式……这个表达式返回什么，就用什么去调用函数」，等价形式是 `func = decomaker(argA, argB, ...)(func)`。这正是「带参数的装饰器」的全部原理（第 5 节）。

### 1.3 语法之外：为什么叫「装饰器」

PEP 318 专门有一节谈这个名字：「有人抱怨这个名字与 GoF 书里的用法不一致。『装饰器』这个名字大概更多来自编译器领域——遍历语法树并添加注解。」换言之，Python 的 decorator 与设计模式里的 Decorator 模式只是远亲：设计模式强调运行时动态给对象叠加职责，Python 的装饰器强调**在定义处对函数或类做一次变换并把结果绑定回原名**。

语法历史上，2.4 之前只能写 `foo = classmethod(foo)`，PEP 318 的动机是不满「为一个概念上的单次声明把函数名写三遍」。3.9 起（PEP 614）装饰器表达式放宽到任意合法的赋值表达式，之前文法要严格得多。

```mermaid
flowchart TD
    src[源码：@deco 换行 def func] --> defExec["def 语句执行<br/>创建函数对象 func"]
    defExec --> evalDeco["求值 deco 表达式<br/>（定义时，在包含作用域里）"]
    evalDeco --> mustCall{结果是<br/>可调用对象?}
    mustCall -->|否| err[TypeError]
    mustCall -->|是| call["deco(func)<br/>以函数对象为唯一参数"]
    call --> ret[返回值 result]
    ret --> bind["把名字 func 绑定到 result<br/>（而不是原函数对象）"]
    bind --> later["之后每次调用 func()<br/>实际调用的是 result"]
    classDef step fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef decide fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef errn fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class src,defExec,evalDeco,call,ret,bind,later step
    class mustCall decide
    class err errn
```

## 2 闭包：装饰器的地基

### 2.1 一等函数与嵌套作用域

语言参考的「程序员注意」：「函数是一等对象。在函数定义内执行的 `def` 语句定义了一个局部函数，它可以被返回或传递。嵌套函数中使用的自由变量可以访问包含该 `def` 的函数的局部变量。」教程对查找顺序的描述是：「所有变量赋值都存在局部符号表里；变量引用先查局部符号表，再查外围函数的局部符号表，再查全局符号表，最后查内建名表。」

这两条合起来就是闭包：内层函数「记住」的不是外围变量的值，而是**包含它的作用域**。`function.__closure__` 的定义是「`None`，或者一组 cell 对象组成的元组，这些 cell 保存了函数代码对象 `co_freevars` 属性所列名字的绑定。cell 对象有 `cell_contents` 属性，可以读取也可以设置。」

```python
def make_counter():
    count = 0
    def inc():
        nonlocal count        # 要重新绑定外围变量，必须声明 nonlocal
        count += 1
        return count
    return inc

a, b = make_counter(), make_counter()
a(); a(); b()
print(a(), b())                                   # 3 2：两次调用产生两个独立的作用域
print(a.__code__.co_freevars)                     # ('count',)
print([cell.cell_contents for cell in a.__closure__])  # [3]
```

每次调用 `make_counter()` 都创建一个新的 `count` 与一组新的 cell，所以 `a` 与 `b` 各数各的。这就是「用闭包保存状态」：状态不在全局，也不在类里，而在被函数对象带走的 cell 中。

### 2.2 运行时解析与迟绑定

《Python 基础语法与核心数据结构》第 2.3 节讲过，自由变量「在运行时解析，而不是编译时」。对装饰器来说这有两层后果：

- 外围变量在闭包**被调用时**才查值。循环里批量生成的闭包若捕获了循环变量，全部都会看到最后一轮的值；修法是用默认参数在定义时捕获：`lambda n=x: n ** 2`。
- 装饰器工厂里被捕获的参数（如 `times=3`）之所以在后续调用中可见，正是因为它们是 cell 里的自由变量。

```python
# 迟绑定：所有 wrapper 共享同一个循环变量
decs = []
for tag in ["a", "b"]:
    def deco(f):
        def wrapper():
            return f"{tag}:{f()}"
        return wrapper
    decs.append(deco)

@decs[0]
def one(): return "1"
@decs[1]
def two(): return "2"
print(one(), two())       # b:1 b:2：两个 wrapper 看到的 tag 都是最后一轮的 'b'

# 修法：默认参数在定义时捕获
decs = []
for tag in ["a", "b"]:
    def deco(f, tag=tag):
        def wrapper():
            return f"{tag}:{f()}"
        return wrapper
    decs.append(deco)
@decs[0]
def one(): return "1"
@decs[1]
def two(): return "2"
print(one(), two())       # a:1 b:2
```

## 3 最简装饰器：包一层、调用原函数、把结果返回

一个装饰器要做三件事：接收函数、定义替代它的包装函数、返回包装函数。包装函数内部调用原函数并**把返回值交回去**。

```python
def timer(func):
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        try:
            return func(*args, **kwargs)      # 必须返回，否则调用方拿到 None
        finally:
            print(f"{func.__name__} 耗时 {time.perf_counter() - start:.6f}s")
    return wrapper

@timer
def slow():
    time.sleep(0.01)
    return "done"

print(slow())      # 先打印耗时，再打印 done
```

两个常见变体：

- **不包装、只登记**。PEP 318 的第一个例子 `onexit` 把函数注册到 `atexit` 后原样返回：「注意这个函数并没有在通常意义上被『包装』」。注册型装饰器（路由表、插件发现、订阅）都属这一类，它们甚至不需要定义包装函数。
- **`*args, **kwargs` 透传**。包装函数不关心原函数的签名，参数原样进、结果原样出；这是 `wraps` 之外保持「对调用方透明」的另一半。

忘记 `return` 是新手最常见的错误：`func()` 照常执行，但调用方拿到的是 `None`。

```python
def broken(func):
    def wrapper(*args, **kwargs):
        func(*args, **kwargs)        # 没有 return
    return wrapper

@broken
def value(): return 42
print(value())      # None
```

## 4 元数据丢失与 `functools.wraps`

### 4.1 问题：返回的是包装函数

装饰器把名字绑定到包装函数上，于是 `__name__`、`__doc__`、`__qualname__`、`__module__`、注解、`__dict__` 里的自定义属性，全都是包装函数的。`functools` 文档描述 `update_wrapper` 的用途：「更新包装函数，使它看起来像被包装的函数……主要用途是在装饰器函数里——装饰器函数包装被装饰的函数并返回包装函数。如果包装函数没有被更新，返回函数的元数据反映的将是包装函数的定义而不是原函数的定义，这通常没什么帮助。」

```python
import inspect

def plain(func):
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs)
    return wrapper

@plain
def greet(name: str) -> str:
    """向 name 问好。"""
    return f"hi {name}"

print(greet.__name__)              # wrapper
print(greet.__doc__)               # None
print(inspect.signature(greet))    # (*args, **kwargs) -> str
```

### 4.2 `wraps` 做了什么

`functools.wraps(wrapped)` 的定义：「这是一个便捷函数，用于在定义包装函数时把 `update_wrapper()` 当作函数装饰器来调用。它等价于 `partial(update_wrapper, wrapped=wrapped, assigned=assigned, updated=updated)`。」

`update_wrapper(wrapper, wrapped, assigned=WRAPPER_ASSIGNMENTS, updated=WRAPPER_UPDATES)` 做两类事：

- **直接赋值** `WRAPPER_ASSIGNMENTS` 列出的属性——3.15 文档列出的是 `__module__`、`__name__`、`__qualname__`、`__annotations__`、`__type_params__`（3.12 起复制）、`__doc__`；具体元组以运行时常量为准（本机 3.14 的 `functools.WRAPPER_ASSIGNMENTS` 列的是 `__annotate__` 而不是 `__annotations__`）；
- **更新** `WRAPPER_UPDATES` 列出的属性——默认是 `__dict__`，也就是把原函数 `__dict__` 里的内容合并进包装函数，自定义属性因此得以保留。

此外它「自动给包装函数添加一个 `__wrapped__` 属性，指向被包装的函数」，目的是「为了内省和其它用途（例如绕过 `@lru_cache` 这样的缓存装饰器）」。被包装对象缺少某个属性时直接忽略；但包装函数本身缺少 `updated` 列出的属性时仍抛 `AttributeError`。`update_wrapper()` 「也可以用于函数以外的可调用对象」——这是用类实现装饰器时复制元数据的依据（第 6.2 节）。

```python
from functools import wraps

def with_wraps(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs)
    return wrapper

@with_wraps
def greet(name: str) -> str:
    """向 name 问好。"""
    return f"hi {name}"

print(greet.__name__)                                  # greet
print(greet.__doc__)                                   # 向 name 问好。
print(inspect.signature(greet))                        # (name: str) -> str
print(inspect.signature(greet, follow_wrapped=False))  # (*args, **kwargs) -> str
print(greet.__wrapped__.__name__)                      # greet
```

### 4.3 `__wrapped__` 与签名内省

`inspect.signature()` 默认 `follow_wrapped=True`，文档写明：「传入 `False` 可以得到该可调用对象自身的签名（不会用 `callable.__wrapped__` 来解包被装饰的可调用对象）」（`follow_wrapped` 参数 3.5 加入）。所以 `wraps` 之后，`signature()`、`help()`、文档工具看到的都是原函数的签名——不是包装函数「真的」有了这个签名，而是内省工具顺着 `__wrapped__` 找到了原函数。

这也划清了 `wraps` 的边界：它只复制元数据，不复制 `__code__`、`__defaults__`、`__kwdefaults__`；包装函数实际接受的仍是 `*args, **kwargs`。如果装饰器改写了调用约定（比如强制关键字参数、吞掉某个参数），`wraps` 会让内省结果与真实行为不一致，这时应自定义 `__wrapped__` 或不要用 `wraps`。

## 5 带参数的装饰器：三层嵌套

### 5.1 结构

带参数的装饰器是一个**返回装饰器的函数**（decorator factory）。它有三层：

```python
def repeat(times):                       # 第 1 层：接收参数，返回装饰器
    def decorator(func):                 # 第 2 层：接收函数，返回包装函数
        @wraps(func)
        def wrapper(*args, **kwargs):    # 第 3 层：每次调用时执行
            for _ in range(times):
                result = func(*args, **kwargs)
            return result
        return wrapper
    return decorator

@repeat(times=3)
def greet(name):
    return f"hi {name}"

print(greet("bob"))      # hi bob（函数被调用了 3 次）
print(greet.__name__)    # greet
```

对照第 1.1 节的等价形式：`@repeat(times=3)` 等价于 `greet = repeat(times=3)(greet)`。参数在第 1 层就被捕获进闭包，`times` 成了第 2、3 层的自由变量。

### 5.2 括号不能省

`@repeat(times=3)` 与 `@repeat` 是两回事：后者把 `repeat` 本身当作装饰器，`repeat(greet)` 返回的是 `decorator`，于是名字 `greet` 被绑定到了**装饰器工厂的内层函数**上，调用时行为完全错乱（本机 3.14 实测抛 `TypeError`）。反过来，无参装饰器写成 `@timer()` 也会出错——`timer()` 缺少参数。一个常见的折中是让装饰器同时支持两种用法：检查第一个参数是不是可调用对象。但这会让签名变得含糊，更推荐的做法是统一写法——需要参数就带括号，不需要就不带。

```mermaid
flowchart LR
    src["@repeat(times=3)"] --> L1["第 1 层 repeat(times)<br/>捕获参数，返回 decorator"]
    L1 --> L2["第 2 层 decorator(func)<br/>定义并返回 wrapper"]
    L2 --> L3["第 3 层 wrapper(*args, **kwargs)<br/>调用时执行，循环 times 次"]
    L3 -.->|"闭包可见"| L1
    L3 -.->|"闭包可见"| L2
    classDef layer fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef inner fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef edge fill:#fef3c7,stroke:#d97706,color:#78350f
    class src,L1,L2 layer
    class L3 inner
```

## 6 类：装饰类，以及用类做装饰器

### 6.1 装饰类

语言参考：「类也可以被装饰：与装饰函数一样，`@f1(arg) @f2 class Foo` 大致等价于 `Foo = f1(arg)(f2(Foo))`。装饰器表达式的求值规则与函数装饰器相同，结果绑定到类名。」类装饰器由 PEP 3129 引入，Python 版本 3.0。PEP 3129 点出它与元类的关键差别：「元类会被继承，而类装饰器不会，这让元类不适合某些只针对单个类的用途。」

```python
registry = {}

def register(cls):
    registry[cls.__name__] = cls
    return cls              # 原样返回：登记，不改行为

@register
class FileStorage: pass

@register
class MemoryStorage: pass

print(list(registry))       # ['FileStorage', 'MemoryStorage']
```

标准库里的 `functools.total_ordering`（3.2）是类装饰器的典型：给只定义了 `__lt__` / `__le__` / `__gt__` / `__ge__` 之一的类补齐其余比较方法，「该类还应该提供 `__eq__()`」。文档同时提醒代价：「它确实以更慢的执行和更复杂的栈追踪为代价」，并且「不会尝试覆盖类或其父类中已声明的方法」。

### 6.2 用类实现装饰器

任何实现了 `__call__` 的实例都是可调用对象，因此也能当装饰器返回值。类的写法把状态放在实例属性上，比闭包的 cell 更容易从外部观察：

```python
import functools

class CountCalls:
    def __init__(self, func):
        functools.update_wrapper(self, func)   # 元数据复制到实例上
        self.func = func
        self.count = 0
    def __call__(self, *args, **kwargs):
        self.count += 1
        return self.func(*args, **kwargs)

@CountCalls
def say(): return "ok"

say(); say(); say()
print(say.count, say.__name__)    # 3 say：状态可见，名字也对
```

这里用 `update_wrapper(self, func)` 而不是 `@wraps`，因为 `wraps` 是给「定义包装函数」用的便捷形式；`update_wrapper` 本身「也可以用于函数以外的可调用对象」。

## 7 方法上的装饰器：`self`、`property`、`classmethod` 与描述符

### 7.1 描述符协议：装饰器在类里如何生效

数据模型：「描述符是具有『绑定行为』的对象属性，其属性访问被描述符协议的方法覆盖：`__get__()`、`__set__()`、`__delete__()`。只要定义了其中任一方法，这个对象就是描述符。」属性访问的默认行为是查 `a.__dict__['x']`，再查 `type(a).__dict__['x']`，再沿基类向上；查到的值若是描述符，就改为调用描述符方法：

- 实例绑定：`a.x` 转换为 `type(a).__dict__['x'].__get__(a, type(a))`；
- 类绑定：`A.x` 转换为 `A.__dict__['x'].__get__(None, A)`。

定义了 `__set__()` 或 `__delete__()` 的是**数据描述符**，否则是**非数据描述符**。「数据描述符总是覆盖实例字典里的同名定义；非数据描述符可以被实例覆盖。」接着是两句关键结论：「Python 方法（包括用 `@staticmethod` 与 `@classmethod` 装饰的方法）实现为非数据描述符，因此实例可以重定义并覆盖方法。」「`@property` 装饰器实现为数据描述符，因此实例不能覆盖属性的行为。」

### 7.2 三个内建装饰器

| 装饰器 | 效果（文档原话） | 作为描述符 |
|---|---|---|
| `@staticmethod` | 「静态方法不接收隐式的第一个参数」；「可以在类上调用（如 `C.f()`），也可以在实例上调用（如 `C().f()`）」；「Python 的静态方法与 Java 或 C++ 中的类似」 | 非数据；访问时「转换成被静态方法对象包装的对象」 |
| `@classmethod` | 「类方法接收类作为隐式的第一个参数，就像实例方法接收实例一样」；「可以在类上调用，也可以在实例上调用，实例被忽略，只取它的类。如果通过派生类调用，派生类对象作为隐式第一个参数传入」；「类方法不同于 C++ 或 Java 的静态方法」 | 非数据；访问时「转换成实例方法对象，其 `__self__` 属性是该类」 |
| `@property` | 「把 `voltage()` 方法变成同名只读属性的 getter」；属性对象「有 `getter`、`setter`、`deleter` 方法可用作装饰器，创建一个副本并把对应的访问函数设为被装饰的函数」 | 数据描述符 |

```python
class Temperature:
    def __init__(self, celsius):
        self._c = celsius

    @property
    def celsius(self):
        return self._c

    @celsius.setter
    def celsius(self, value):
        self._c = value

    @classmethod
    def from_fahrenheit(cls, f):          # 备选构造器：cls 让子类也能用
        return cls((f - 32) * 5 / 9)

    @staticmethod
    def is_freezing(c):
        return c <= 0

t = Temperature(10)
t.celsius = 20
print(t.celsius, Temperature.from_fahrenheit(32).celsius, t.is_freezing(0))   # 20 0.0 True
print(type(Temperature.__dict__["from_fahrenheit"]).__name__)                # classmethod：__dict__ 里是原始对象
print(Temperature.from_fahrenheit.__self__ is Temperature)                   # True：通过类访问得到绑定方法
```

`staticmethod` 文档说 `@classmethod` 是「对创建备选类构造器有用的变体」。`from_fahrenheit` 就是这种用法：用 `cls(...)` 而不是写死类名，子类调用时拿到的是子类实例。

版本变化（来自内建函数文档）：3.9 起 `classmethod` 可以包装 `property()` 等描述符；3.10 起类方法与静态方法对象继承 `__module__`、`__name__`、`__qualname__`、`__doc__`、`__annotations__` 并带 `__wrapped__`，静态方法「现在可以像普通函数一样调用」；「3.11 起弃用、3.13 起移除：类方法不能再包装 `property()` 等描述符」。

### 7.3 与自定义装饰器叠加时的顺序

规则只有一条，来自第 1.1 节：每个装饰器接收它下面那个装饰器的返回值。因此：

- `@classmethod` 写在自定义装饰器**上面**（最后应用），自定义装饰器拿到的是普通函数，包装后的函数再被包成类方法——可行；
- `@classmethod` 写在**下面**，自定义装饰器拿到的是 `classmethod` 对象，包装函数去调用它时会失败（本机 3.14 实测：`'classmethod' object is not callable`）。

标准库对同类规则有明文：`functools.singledispatchmethod` 与 `@classmethod` 等叠加时「必须是最外层的装饰器」。另一条有明文的是 `@classmethod` 直接叠在 `@property` 上：文档写「3.11 起弃用、3.13 起移除」，但本机 3.14.10 实测 `@classmethod @property` 仍能通过定义并返回绑定方法——两处说法不一致，按文档理解即可：**不要依赖这种写法**。

```python
def shout(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs).upper()
    return wrapper

class Label:
    @classmethod                 # 正确顺序：classmethod 在最外层
    @shout
    def a(cls):
        return "a"

print(Label.a())      # A
```

```mermaid
flowchart TD
    access["属性访问 obj.x"] --> lookup["查找链：obj.__dict__['x']<br/>→ type(obj).__dict__['x'] → 基类"]
    lookup --> isDesc{值定义了<br/>__get__ / __set__ / __delete__?}
    isDesc -->|否| plain[直接返回该值]
    isDesc -->|是| kind{定义了 __set__<br/>或 __delete__?}
    kind -->|是 数据描述符| data["总优先于实例字典<br/>调用 __get__(obj, type)"]
    kind -->|否 非数据描述符| nondata["实例字典有同名值则用实例值<br/>否则调用 __get__(obj, type)"]
    data --> prop["@property<br/>实例不能覆盖"]
    nondata --> meth["普通方法 / @staticmethod / @classmethod<br/>实例可以覆盖"]
    classDef step fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef decide fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef datacls fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef noncls fill:#dcfce7,stroke:#16a34a,color:#14532d
    class access,lookup,plain step
    class isDesc,kind decide
    class data,prop datacls
    class nondata,meth noncls
```

## 8 标准库里的装饰器：`functools`

`functools` 模块「用于高阶函数：作用于其它函数或返回其它函数的函数。一般而言，任何可调用对象都可以被当作函数使用」。

### 8.1 `@cache` 与 `@lru_cache`

`@cache`（3.9）：「简单的轻量级无界函数缓存，有时叫『记忆化』。返回与 `lru_cache(maxsize=None)` 相同的东西，为函数参数创建一个薄薄的字典查找包装。因为从不需要淘汰旧值，它比带大小限制的 `@lru_cache` 更小更快。」

`@lru_cache(maxsize=128, typed=False)`（3.2）：「用一个记忆化可调用对象包装函数，最多保存 `maxsize` 最近调用。当昂贵或 I/O 密集的函数被周期性地以相同参数调用时，可以节省时间。」几条必须知道的约束与行为：

- 「由于用字典缓存结果，函数的位置参数与关键字参数必须可哈希」——传列表会抛 `TypeError`；
- 「不同的参数模式可能被视为不同的调用、占不同的缓存条目。例如 `f(a=1, b=2)` 与 `f(b=2, a=1)` 关键字参数顺序不同，可能有两个缓存条目」（本机实测：确实各占一条）；
- `maxsize=None` 时「LRU 功能被关闭，缓存可以无限增长」；`typed=True` 时「不同类型的函数参数会分开缓存」；
- 「缓存是线程安全的……被包装的函数有可能被调用多次——如果另一个线程在首次调用完成并缓存之前又发起了一次调用」，因为「函数调用期间不持有锁」；
- 被包装函数附带 `cache_info()`（`hits`、`misses`、`maxsize`、`currsize`）、`cache_clear()`、`cache_parameters()`（3.9）；「原始底层函数可以通过 `__wrapped__` 属性访问，用于内省、绕过缓存或用不同缓存重新包装」；
- 「缓存会持有参数与返回值的引用，直到它们老化出缓存或缓存被清除」；「如果缓存的是方法，`self` 实例参数会包含在缓存里」——实例会被缓存字典一直引用；
- 「LRU 缓存只应用于想复用先前计算值的场合。因此缓存有副作用的函数、每次调用需要创建不同可变对象的函数（如生成器与异步函数）、或 `time()`、`random()` 这类不纯函数，都没有意义」。

```python
from functools import cache, lru_cache

@cache
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(10), fib.cache_info())       # 55 CacheInfo(hits=8, misses=11, maxsize=None, currsize=11)

@lru_cache(maxsize=2)
def square(x):
    return x * x

square(1); square(2); square(1); square(3); square(1)
print(square.cache_info())             # CacheInfo(hits=1, misses=3, maxsize=2, currsize=2)
print(square.__wrapped__(3))           # 9：绕过缓存
```

### 8.2 `@cached_property`

`@cached_property`（3.8）：「把类的方法转换成一个属性，其值计算一次后，作为普通属性缓存在实例的生命周期内。与 `@property` 类似，但多了缓存。适用于实例实际上不可变、计算开销大的属性。」机制与 `@property` 不同：

- 「常规属性在未定义 setter 时阻止写入；`cached_property` 允许写入」；
- 「只在查找时、且只有当同名属性不存在时才运行；运行时把结果写入同名属性。之后的读写以该属性为准，就像普通属性一样」；
- 「删除该属性可以清掉缓存值，让 `cached_property` 再次运行」；
- 「不防止多线程下的竞态：getter 可能在同一实例上运行多次，最后一次运行设置缓存值」——3.12 之前有一个未公开的锁，但「该锁是按属性而不是按实例的，可能造成高得无法接受的锁争用。3.12 起移除了这个锁」；
- 「该装饰器会干扰 PEP 412 键共享字典的工作，实例字典可能比通常占更多空间」；「要求每个实例的 `__dict__` 是可变映射」，因此不适用于元类与定义了 `__slots__` 却没包含 `__dict__` 的类。

```python
from functools import cached_property

class DataSet:
    def __init__(self, data):
        self._data = tuple(data)

    @cached_property
    def total(self):
        print("computing...")
        return sum(self._data)

d = DataSet([1, 2, 3])
print(d.total, d.total)        # computing... 6 6：只算一次
print("total" in d.__dict__)   # True：结果就存在实例字典里
del d.total                    # 清缓存
print(d.total)                 # computing... 6：重新计算
```

### 8.3 `@singledispatch` 与 `@singledispatchmethod`

`@singledispatch`（3.4）：「把一个函数转换成单分派泛型函数。注意分派发生在第一个参数的类型上。」用 `register()` 注册各类型实现，`register()` 可以当装饰器用；「对带类型注解的函数，装饰器会自动推断第一个参数的类型」（3.7 起），也支持 `typing.Union`（3.11 起）。几条规则：

- 「`register()` 属性返回未装饰的函数。这使得装饰器叠加、pickling 以及为每个变体独立编写单元测试成为可能」；
- 「对某个类型没有注册实现时，沿其方法解析顺序查找更通用的实现。用 `@singledispatch` 装饰的原函数注册在基类 `object` 上，找不到更好的实现时使用它」；
- 注册到抽象基类时，「基类的虚子类会被分派到该实现」；
- `dispatch(type)` 查看会选哪个实现，`registry` 是只读的全部实现表。

`@singledispatchmethod`（3.8）是方法版本，「分派发生在第一个非 `self`、非 `cls` 参数的类型上」；与 `@classmethod`、`@staticmethod` 叠加时「必须是最外层的装饰器」。

```python
from functools import singledispatch

@singledispatch
def describe(arg):
    return f"default: {arg!r}"

@describe.register
def _(arg: int):
    return f"int: {arg}"

@describe.register
def _(arg: list):
    return f"list of {len(arg)}"

print(describe("x"), describe(1), describe([1, 2]))     # default: 'x' int: 1 list of 2
print(describe.dispatch(float).__name__)                # describe：float 没有专门实现，退回 object
print(sorted(k.__name__ for k in describe.registry))    # ['int', 'list', 'object']
```

### 8.4 `functools.partial` 与 `partialmethod`

`partial(func, /, *args, **keywords)`「返回一个新的 partial 对象，调用它的行为类似于用给定的位置参数与关键字参数调用 `func`。调用时若给出更多参数，会被追加到 `args` 之后；额外的关键字参数会扩展并覆盖 `keywords`。」它不是装饰器，但常与装饰器配合——把配置「冻结」进回调。`functools.partialmethod`（3.4）是用于方法定义的描述符版本。

## 9 闭包还是类：带状态的装饰器怎么选

两种写法能力相同，差别在于状态放在哪里、怎么观察：

```python
# 闭包：状态在 cell 里，外部只能通过 __closure__ 看到
def count_calls_closure(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        wrapper.count += 1
        return func(*args, **kwargs)
    wrapper.count = 0
    return wrapper

# 类：状态是实例属性，可以随时读取、重置，还能继承
class CountCalls:
    def __init__(self, func):
        functools.update_wrapper(self, func)
        self.func = func
        self.count = 0
    def __call__(self, *args, **kwargs):
        self.count += 1
        return self.func(*args, **kwargs)
```

闭包写法里 `wrapper.count` 其实是把状态挂在包装函数的属性上，并不在 cell 里——cell 里的是 `func`。两种写法都常见。选择的依据：状态简单且只在一处使用时用闭包；状态需要被外部读取、重置或需要多个方法（例如 `reset()`、`stats()`）时用类，让接口显式化。两种写法都要记得复制元数据——闭包用 `@wraps`，类用 `update_wrapper(self, func)`。

## 10 常见模式

### 10.1 计时

```python
import time
from functools import wraps

def timer(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        try:
            return func(*args, **kwargs)
        finally:
            elapsed = time.perf_counter() - start
            print(f"{func.__name__} 耗时 {elapsed:.6f}s")
    return wrapper
```

用 `try/finally` 保证异常路径也记录时间；`func.__name__` 来自 `wraps` 复制的元数据。

### 10.2 重试

```python
def retry(times, exceptions=(Exception,), delay=0.0):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except exceptions:
                    if attempt == times:
                        raise            # 最后一次仍失败：原样抛出
                    time.sleep(delay)
        return wrapper
    return decorator

attempts = {"n": 0}

@retry(times=3, delay=0.0)
def flaky():
    attempts["n"] += 1
    if attempts["n"] < 3:
        raise ConnectionError("boom")
    return "recovered"

print(flaky(), attempts["n"])      # recovered 3
```

只捕获 `exceptions` 里列出的类型，其它异常直接穿透；最后一次失败要 `raise` 而不是吞掉。

### 10.3 注册

```python
commands = {}

def command(name):
    def decorator(func):
        commands[name] = func
        return func                 # 不包装：只登记
    return decorator

@command("add")
def add(a, b): return a + b

@command("sub")
def sub(a, b): return a - b

print(sorted(commands), commands["add"](1, 2))      # ['add', 'sub'] 3
```

注册型装饰器是「装饰器不一定要包装函数」的典型；它把「声明」与「登记」放在同一处，正是 PEP 318 想要的效果。

### 10.4 弃用提示

```python
import warnings
from functools import wraps

def deprecated(message):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            warnings.warn(message, DeprecationWarning, stacklevel=2)
            return func(*args, **kwargs)
        return wrapper
    return decorator
```

`stacklevel=2` 让警告指向调用 `func` 的那一行，而不是包装函数内部——`warnings` 文档给的就是这个例子：「这使警告指向 `deprecated_api` 的调用方，而不是 `deprecated_api` 自身的源码处（因为后者会使警告信息失去意义）。」`DeprecationWarning` 默认被忽略，「除非由 `__main__` 中的代码触发」，调试时需要显式打开过滤器。

3.13 起，标准库直接提供了 `@warnings.deprecated(message, category=DeprecationWarning, stacklevel=1)`（PEP 702）：「对函数，警告在调用时发出；对类，在实例化与创建子类时发出」，消息保存在被装饰对象的 `__deprecated__` 属性上，静态类型检查器也会对使用处给出诊断。生产代码应优先用它；手写版本的价值在于看清 `stacklevel` 与 `wraps` 在弃用场景里各自解决什么问题。

### 10.5 参数类型检查

PEP 318 自带的例子用 `assert isinstance` 检查位置参数与返回值类型。现代 Python 更推荐用类型注解加静态检查器；运行时检查只在信任边界处有价值。若要做，应当按 `inspect.signature(func).bind(*args, **kwargs)` 把参数对齐后再检查，避免位置参数与关键字参数混用时的错位——`Signature.bind()` 正是为此设计的：「按签名把位置与关键字参数映射到参数；不匹配时抛 `TypeError`」。

## 11 陷阱清单

| 陷阱 | 后果 | 处理 |
|---|---|---|
| 包装函数忘记 `return` | 调用方拿到 `None`，副作用却已发生 | `return func(*args, **kwargs)` |
| 忘记 `@wraps` | `__name__` 变成 `wrapper`，文档、签名、`help()` 全丢 | 包装函数上加 `@wraps(func)`；类实现用 `update_wrapper(self, func)` |
| 以为装饰器在调用时执行 | 导入时的副作用（注册、打印、读配置）被误判 | 记住「定义时求值」；把重活放进包装函数 |
| `@deco` 与 `@deco()` 混淆 | 工厂被当成装饰器，原名字绑定到错误的层 | 带参装饰器统一写括号；无参的不写 |
| 循环里生成装饰器却直接捕获循环变量 | 所有装饰器看到最后一轮的值 | 默认参数 `tag=tag` 捕获 |
| 在方法上用 `@lru_cache` | `self` 进缓存，实例被缓存字典长期引用 | 改用 `@cached_property`，或缓存纯函数 |
| `@classmethod` 放在自定义装饰器下面 | 自定义装饰器拿到 `classmethod` 对象，调用失败 | `@classmethod` 放最外层 |
| 用 `wraps` 后以为签名真的变了 | 内省显示原签名，实际仍接受 `*args, **kwargs` | 改写调用约定的装饰器不要盲目 `wraps` |
| `@cached_property` 用在多线程且 getter 不幂等 | getter 可能执行多次 | getter 内部加锁，或改为 `@property` 叠 `@lru_cache` |

## 12 与 Java 注解的对照

PEP 318 解释为什么选 `@`：「Java 里先在 Javadoc 注释中用 `@` 作标记，后来 Java 1.5 的注解也用 `@`，注解与 Python 装饰器相似。`@` 之前在 Python 里从未被用作 token，这意味着旧版本解释器不可能把这种代码解析成别的东西。」同文引用 Guido 的话：「有人说这不一样，因为 Java 的 `@` 用于不改变语义的属性。但 Python 的动态特性使它的语法元素从不与其它语言的类似构造完全同义。」

| 维度 | Python 装饰器 | Java 注解 |
|---|---|---|
| 本质 | 一个可调用对象，在定义时被调用，返回值替代原对象 | 元数据，由编译器、注解处理器或反射读取 |
| 执行时机 | 模块导入时立即执行 | 编译期处理（如 Lombok）或运行时通过反射读取；本身不执行 |
| 能否改变被装饰对象 | 必然：返回值就是新绑定 | 不改变被注解的代码，除非有处理器生成代码 |
| 能否带参数 | 能：装饰器表达式可以是任意调用 | 能：注解元素 |
| 与 AOP 的关系 | 装饰器是最朴素的 AOP：把横切逻辑包在函数外 | 注解 + 处理器 / 动态代理 / 字节码增强实现 AOP |

所以 Python 装饰器更接近 Java 里「手写一个包装器 + 动态代理」的结合体，而不是注解本身。《Java 面向对象核心机制》里的动态代理一节是理解 Spring AOP 的前置，读完再回头看装饰器，会发现两者解决的是同一类问题：不改原代码，给函数加一层行为。

## 13 综合实践：一个命令行工具的骨架

把本章的几个模式组合起来：注册、计时、缓存、重试，各司其职。

```python
import time
from functools import wraps, cache

commands = {}

def command(name):
    """注册型装饰器：把函数登记到命令表。"""
    def decorator(func):
        commands[name] = func
        return func
    return decorator

def timer(func):
    """记录每次调用的耗时。"""
    @wraps(func)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        try:
            return func(*args, **kwargs)
        finally:
            print(f"[timer] {func.__name__}: {time.perf_counter() - start:.6f}s")
    return wrapper

def retry(times, exceptions=(ConnectionError,)):
    """失败后重试，最多 times 次。"""
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except exceptions:
                    if attempt == times:
                        raise
        return wrapper
    return decorator

@cache
def load_config(path: str) -> dict:
    """模拟读取配置；纯函数，适合缓存。"""
    print(f"[cache] loading {path}")
    return {"path": path, "retries": 3}

@command("fetch")
@timer
def fetch(path: str):
    config = load_config(path)
    return retry(config["retries"])(lambda: _remote_get(path))()

def _remote_get(path):
    return f"data from {path}"

if __name__ == "__main__":
    print(sorted(commands))          # ['fetch']
    print(commands["fetch"]("app.toml"))
    # [cache] loading app.toml        ← 首次调用 load_config，之后走缓存
    # [timer] fetch: 0.0000xx s       ← finally 里的计时打印先于返回值出现
    # data from app.toml
```

四处选择各有理由：`@command` 是注册型装饰器，不包装、不改变行为；`@timer` 放在 `@command` 下面，先被应用，所以命令表里登记的是带计时的包装函数；`load_config` 是纯函数，用 `@cache` 缓存，参数是可哈希的字符串；`retry` 在运行时按配置决定次数，所以作为普通函数调用而不是写死在装饰器里——装饰器适合「编译期就知道」的策略，运行期才知道的策略用普通调用更清楚。

## 本章小结

1. **装饰器是定义时求值的语法糖**：`@d def f` 等价于 `f = d(f)`；多个装饰器自下而上应用，与函数复合的顺序一致；装饰器表达式可以是调用，这就是带参数装饰器的全部原理。
2. **闭包是装饰器的地基**：函数是一等对象，嵌套函数通过 cell 持有外围作用域；自由变量在运行时解析，循环里捕获循环变量要用默认参数；`nonlocal` 用于重新绑定外围变量。
3. **`wraps` 只复制元数据**：`__module__`、`__name__`、`__qualname__`、`__doc__`、注解等被赋值，`__dict__` 被更新，`__wrapped__` 指向原函数；`inspect.signature()` 默认顺着 `__wrapped__` 找原函数，但包装函数实际的调用约定并没有变。
4. **类既能被装饰也能做装饰器**：类装饰器是 3.0 起的语法，与元类的差别是它不会被继承；实现 `__call__` 的实例可以做装饰器，元数据用 `update_wrapper(self, func)` 复制。
5. **方法上的装饰器遵循描述符协议**：普通方法、`@staticmethod`、`@classmethod` 是非数据描述符，实例可以覆盖；`@property` 是数据描述符，实例不能覆盖；自定义装饰器与 `@classmethod` 叠加时，`@classmethod` 放最外层。
6. **`functools` 提供了四个高频装饰器**：`@cache` / `@lru_cache` 要求参数可哈希、缓存线程安全但不保证只调用一次；`@cached_property` 把结果存进实例字典、不加锁；`@singledispatch` 按第一个参数类型分派。
7. **与 Java 注解只是形似**：Python 装饰器是运行时调用并替换对象，Java 注解是不改变语义的元数据；装饰器是最朴素的 AOP。

## 练习

1. 写一个 `@trace` 装饰器，每次调用打印函数名、参数与返回值；分别不加与加上 `@wraps`，用 `inspect.signature` 比较两者的内省结果。
2. 把第 2.2 节的迟绑定示例改成用 `functools.partial` 修复，说明它与默认参数法的区别。
3. 写一个 `@ensure_kwargs` 装饰器，要求调用方只能用关键字参数传参；说明为什么对这个装饰器使用 `@wraps` 会误导内省。
4. 实现一个 `@retry(times=5, delay=0.1, exceptions=(TimeoutError,))`，并测试它在「最后一次仍失败」时是否原样抛出异常。
5. 用类实现 `@RateLimit(calls=5, per_second=1)` 装饰器，在实例上记录调用时间戳；说明为什么这种场景用类比用闭包更合适。
6. 写一个 `@json_serializable` 类装饰器，给类添加 `to_json()` 方法；说明它与在元类里 `__new__` 中注入方法的区别，以及「元类会被继承、类装饰器不会」在这里意味着什么。
7. 写一个方法上的装饰器，与 `@classmethod` 以两种顺序叠加，验证哪种顺序能工作，并用描述符协议解释原因。
8. 分别用 `@cache`、`@lru_cache(maxsize=2)` 缓存同一个斐波那契函数，打印 `cache_info()`，解释 `hits` 与 `misses` 的差别。
9. 给一个实例方法加 `@lru_cache`，创建两个不同实例并调用，观察 `cache_info()` 与实例的 `id()`，解释 `self` 在缓存里的角色，并改用 `@cached_property` 修正。
10. 用 `@singledispatch` 为 `render` 函数注册 `str`、`int`、`list` 三种实现，再注册到 `collections.abc.Mapping`，验证 `dict` 会被分派到 Mapping 的实现。
11. 写一个模块，顶层有一个带 `print` 的装饰器，在另一个模块里 `import` 它，观察打印发生在导入时而不是调用时。
12. 对照第 12 节的表格，用 Java 写一个带 `@Retention(RUNTIME)` 的注解并通过反射读取，再用 Python 装饰器实现同样的「标记 + 读取」，比较两者的执行时机。

---

> 本章由 Agent 按用户指派产出（`status: seed`），依据 Python 3.15.3 官方文档（语言参考、库参考、内建函数、`functools`、`inspect`、`warnings`、FAQ）与 PEP 318 / 3129 整理，待用户审阅后自行调整状态。文中标注「本机实测」的结果来自 CPython 3.14.10；`@classmethod` 叠在 `@property` 上的行为在文档（3.13 起移除）与本机实测（3.14.10 仍可通过定义）之间不一致，已并列写出，以文档为准。`atexit`、`abc`、`dataclasses`、`contextlib` 等模块的细节未在本章展开。
