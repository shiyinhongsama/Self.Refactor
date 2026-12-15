---
uid: 2026-12-14-0003
title: Python 基础语法与核心数据结构
type: concept
domain: 后端
stack: python
topic: 语言基础/语法与数据结构
status: seed
created: 2026-12-14
updated: 2026-12-14
source:
  - 用户指派：《面试准备自检清单》阶段一 P0「Python 基础语法与数据结构（list / dict / set / tuple 底层）」；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
  - https://www.python.org/downloads/
  - https://devguide.python.org/versions/
  - https://docs.python.org/3/reference/datamodel.html
  - https://docs.python.org/3/reference/executionmodel.html
  - https://docs.python.org/3/reference/expressions.html
  - https://docs.python.org/3/reference/compound_stmts.html
  - https://docs.python.org/3/reference/simple_stmts.html
  - https://docs.python.org/3/reference/lexical_analysis.html
  - https://docs.python.org/3/tutorial/controlflow.html
  - https://docs.python.org/3/library/stdtypes.html
  - https://docs.python.org/3/library/exceptions.html
  - https://docs.python.org/3/library/copy.html
  - https://docs.python.org/3/library/sys.html
  - https://docs.python.org/3/library/threadsafety.html
  - https://docs.python.org/3/library/time-complexity.html
  - https://docs.python.org/3/using/cmdline.html
  - https://docs.python.org/3/c-api/long.html
  - https://docs.python.org/3/faq/programming.html
  - https://docs.python.org/3/faq/design.html
  - https://peps.python.org/pep-0412/
  - https://github.com/python/cpython/blob/v3.15.3/Objects/listobject.c
  - https://github.com/python/cpython/blob/v3.15.3/Objects/dictobject.c
  - https://github.com/python/cpython/blob/v3.15.3/Objects/setobject.c
  - https://github.com/python/cpython/blob/v3.15.3/Objects/tupleobject.c
  - https://github.com/python/cpython/blob/v3.15.3/Include/cpython/setobject.h
related:
  - "[[Java 基本语法与基本数据结构]]"
  - "[[Python 基础语法与核心数据结构（面试题）]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/python
  - type/concept
  - status/seed
---

# Python 基础语法与核心数据结构

Python 的语法层比 Java 小得多，但「看起来简单」不等于「没有规则」。它把 Java 里由编译器把关的很多事——变量声明、参数类型、重载——交给了运行时的名字绑定与对象协议；它的四个核心容器 `list`、`dict`、`set`、`tuple` 看起来只是几种花括号与方括号，底下却是连续数组、紧凑哈希表与开放寻址这些截然不同的结构，各有一套代价模型。

本章按出版书籍章节的标准写，面向有 Java 背景的读者。前半部分（第 1 到第 10 节）讲语言：对象模型、名字绑定、可变性与拷贝、表达式、控制流、函数、推导式与解包、异常、类型注解、模块与运行模型。后半部分（第 11 到第 15 节）讲核心数据结构：`list` 与 `tuple`、`dict`、`set` 的底层实现，官方复杂度表，以及线程安全的官方口径。第 16 节把 Python 与 Java 放在一起对照，第 17 节是一个综合示例。

**基准版本**：本章语言规则以 Python 3.15 文档（3.15.3，2026 年 12 月 8 日发布）为准，这是撰写时的最新稳定版；库行为以同一版本文档为准。截至 2026 年 12 月，3.15 与 3.14 处于 bugfix 阶段，3.13、3.12、3.11 处于 security 阶段（只接受安全修复、不再发布二进制），3.10 已于 2026 年 10 月 1 日停止支持，3.16 计划于 2027 年 10 月发布。官方开发者指南写明：「bugfix」阶段即维护期或稳定版，「security」阶段在 3.13 之前的版本是发布 18 个月后、3.13 起是发布两年后，「end-of-life」是发布五年后。

本章凡标「CPython 实现细节」的内容，都是 `docs.python.org` 明确标注的实现细节或 CPython 3.15.3 源码中的注释，不是语言规范保证；换一个 Python 实现（PyPy、Jython）可能不同。

## 1 对象模型：一切皆对象

### 1.1 身份、类型、值

数据模型的定义是：「每个对象都有一个身份、一个类型和一个值。」对象的身份创建后永不改变，`is` 运算符比较两个对象的身份，`id()` 返回一个表示身份的整数。CPython 实现细节：`id(x)` 就是 `x` 在内存中的地址。

类型决定对象支持哪些操作，`type()` 返回对象的类型，而类型本身也是对象；和身份一样，对象的类型也不可改变。

值是三者里唯一可能变的。数据模型把对象分为**可变**（mutable）与**不可变**（immutable）：值可以变的对象是可变的，创建后值不可变的叫不可变的。可变性由类型决定——「数字、字符串和元组是不可变的，字典和列表是可变的」。

有一句容易被忽略但很重要的补充：不可变容器如果包含对可变对象的引用，当那个可变对象的值改变时，容器的值「也会改变」，但容器仍被视为不可变，因为它直接包含的对象集合不能变。也就是说，「不可变」不严格等于「值永远不变」，而是「直接包含的对象集合不变」。

```python
row = (1, [2, 3])      # tuple 不可变，但它包含的 list 可变
row[1].append(4)       # 合法：改的是 list，不是 tuple
print(row)             # (1, [2, 3, 4])
row[0] = 10            # TypeError: 'tuple' object does not support item assignment
```

### 1.2 对象的回收

数据模型写明：「对象永远不会被显式销毁；当它们变得不可达时，可能被垃圾回收。」实现可以推迟回收甚至完全不回收，所以文档强烈建议显式释放外部资源——文件要显式 `close()`，或者用 `with`。CPython 实现细节：CPython 当前使用引用计数，加上可选的延迟检测循环引用的垃圾收集器；「不要依赖对象在不可达时立即被终结」。

这也是 Java 开发者最容易迁移过来的一条直觉：Java 的 `finalize` 不可靠，Python 同样如此，`with` 语句才是资源管理的正道。

### 1.3 `is` 与 `==`

`==` 比较值，`is` 比较身份。对不可变类型，计算新值的操作**可能**直接返回一个已有的同类型同值对象的引用，对可变对象则不允许。文档给的例子是：`a = 1; b = 1` 之后，`a` 与 `b` 可能指向同一个对象也可能不指向，「取决于实现」；但 `c = []; d = []` 之后，`c` 与 `d` 保证是两个不同的新列表（而 `e = f = []` 把同一个对象赋给了两个名字）。

CPython 实现细节：CPython 为 -5 到 1024 之间的所有整数维护一个整数对象数组，在这个范围内创建整数实际上只是取回已有对象的引用（3.15 文档原话；很多二手资料写的是 256，以当前文档为准）。字面量一节还指出，`x = 7; y = 7` 时 `x is y` 为 `True`，而 `x = 123456789; y = 123456789` 时为 `False`，并特别说明「这个行为在未来的 CPython 版本中可能改变，事实上『小』与『大』整数的边界过去已经变过」。CPython 还会对 `x is 7` 这类写法发出 `SyntaxWarning`。

因此 `is` 只在三种身份有保证的场景下替代 `==`：赋值产生的名字（`new = old` 后 `new is old`）、放进存引用的容器（`s[0] = x` 后 `s[0] is x`）、单例（`a = None; b = None` 后 `a is b`）。PEP 8 建议单例的比较永远用 `is` / `is not`，而 `int`、`str` 这类不保证单例的常量**不应**用 `is` 比较。

```mermaid
flowchart LR
    N1["name a"] -->|binding| O1["object: list [1, 2]"]
    N2["name b"] -->|binding| O1
    N3["name c"] -->|binding| O2["object: int 5"]
    N4["name d"] -->|binding| O2
    N5["name e"] -->|binding| O3["object: list []"]
    N6["name f"] -->|binding| O3
    classDef nameval fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef mutobj fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef immobj fill:#dcfce7,stroke:#16a34a,color:#14532d
    class N1,N2,N3,N4,N5,N6 nameval
    class O1,O3 mutobj
    class O2 immobj
```

## 2 名字与绑定：变量只是名字

### 2.1 赋值是绑定，不是拷贝

执行模型的第一句就是：「名字指向对象。名字由名字绑定操作引入。」绑定操作包括：函数形参、类定义、函数定义、赋值表达式、赋值语句里的标识符目标、`for` 循环头、`with` / `except` 的 `as` 之后、模式匹配的捕获模式、`import` 语句、`type` 语句、类型参数列表。

`copy` 模块的文档把这件事说得更直白：「Python 的赋值语句不拷贝对象，它们在目标与对象之间创建绑定。」所以 `y = x` 不产生副本，只多了一个指向同一对象的名字：

```python
x = []
y = x
y.append(10)
print(x)        # [10]：x 与 y 是同一个列表的两个名字
```

### 2.2 块与作用域

程序由**代码块**构成，每个块在一个执行帧里运行。模块、函数体、类定义各是一个块。名字解析的规则是：「当一个名字在代码块里被使用时，它用最近的包围作用域来解析。」找不到就抛 `NameError`；如果当前是函数作用域、而名字指向的是一个尚未绑定的局部变量，抛 `UnboundLocalError`。

最微妙的一条规则是：「如果一个名字绑定操作出现在代码块的任何位置，块内对该名字的所有使用都被当作对当前块的引用。」Python 没有声明语句，一个块的局部变量可以通过扫描整个块的绑定操作来确定。这就是为什么下面的代码会出错：

```python
x = 10

def foo():
    print(x)    # UnboundLocalError：因为下一行绑定了 x，x 成了局部变量
    x += 1
```

修复办法是在函数里声明 `global x`，或者在嵌套函数里用 `nonlocal x`。

`global` 语句让块内对指定名字的使用都指向顶层命名空间（先查模块的全局命名空间，再查内建命名空间）；`nonlocal` 让名字指向「最近的包围函数作用域里先前已绑定的变量」，编译期就会检查——给定的名字在任何包围函数作用域里都不存在时抛 `SyntaxError`。

### 2.3 自由变量在运行时解析

「自由变量的名字解析发生在运行时，而不是编译时。」所以下面的代码打印 42：

```python
i = 10

def f():
    print(i)

i = 42
f()            # 42
```

这条规则解释了「循环里定义的 lambda 为什么都返回同一个结果」：FAQ 的原话是 `x` 不是 lambda 的局部变量，而是定义在外围作用域里，「它在 lambda 被调用时被访问，而不是在定义时」。解法是用默认参数在当时捕获值：`lambda n=x: n**2`。

```python
squares = []
for x in range(3):
    squares.append(lambda: x**2)
print([s() for s in squares])       # [4, 4, 4]

squares = []
for x in range(3):
    squares.append(lambda n=x: n**2)
print([s() for s in squares])       # [0, 1, 4]
```

### 2.4 类作用域是一个例外

类定义块里定义的名字，作用域限于类块本身，「不延伸到方法的代码块，这包括推导式和生成器表达式」。方法里要用类属性必须写成 `ClassName.attr` 或 `self.attr`。这与 Java 的嵌套类可见性完全不同。

```mermaid
flowchart TD
    Q[使用一个名字] --> L{当前函数块里有<br/>绑定操作?}
    L -->|是| LV[局部变量<br/>未绑定则 UnboundLocalError]
    L -->|否| E{声明了 global<br/>或 nonlocal?}
    E -->|global| G[模块全局命名空间]
    E -->|nonlocal| EN[最近的包围函数作用域]
    E -->|否| ENC[最近的包围函数作用域<br/>逐层向外]
    G -->|未找到| B[内建命名空间]
    ENC -->|未找到| G
    B -->|未找到| ERR[NameError]
    classDef decide fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef found fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef err fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class L,E decide
    class LV,G,EN,ENC,B found
    class ERR err
```

## 3 可变性、别名与拷贝

### 3.1 可变与不可变

内建的可变序列是 `list` 与 `bytearray`；不可变序列是 `str`、`tuple`、`bytes`。数字不可变；`dict` 与 `set` 可变，`frozendict`（3.15 新增）与 `frozenset` 是它们的不可变版本。

可变性决定了「看起来一样」的操作可能有不同效果。FAQ 把这一点讲得很清楚：`y.append(10)` 与 `y.sort()` 修改对象，而 `y = y + [10]` 与 `sorted(y)` 创建新对象。「Python 标准库里，修改对象的方法都返回 `None`，以帮助避免混淆这两类操作。」所以 `x = lst.sort()` 得到的 `x` 是 `None`。

增强赋值是另一处差异：`a_list += [1, 2, 3]` 等价于 `a_list.extend([1, 2, 3])`，原地修改；而 `some_tuple += (1, 2, 3)` 与 `some_int += 1` 创建新对象。语言参考的解释是：增强赋值「在可能时原地执行实际操作，即修改旧对象而不是创建新对象并赋给目标」。

### 3.2 浅拷贝与深拷贝

`copy` 模块的定义：

- **浅拷贝**「构造一个新的复合对象，然后（尽可能）把指向原对象中找到的对象的**引用**插入其中」；
- **深拷贝**「构造一个新的复合对象，然后递归地把原对象中找到的对象的**副本**插入其中」。

深拷贝有两个浅拷贝没有的问题：递归对象可能导致无限递归；深拷贝可能拷得太多（比如本该在副本之间共享的数据）。`deepcopy()` 用一个 `memo` 字典记录本轮已拷贝的对象来避免循环，并允许类通过 `__copy__()` 与 `__deepcopy__()` 自定义拷贝行为。`copy` 模块不拷贝模块、方法、栈帧、文件、套接字这类对象；对函数与类，「拷贝」只是原样返回。

```python
import copy

original = [[1, 2], [3, 4]]
shallow = copy.copy(original)       # 外层新列表，内层仍是同一批 list
deep = copy.deepcopy(original)      # 内外都是新对象
original[0].append(99)

print(shallow)      # [[1, 2, 99], [3, 4]]
print(deep)         # [[1, 2], [3, 4]]
```

不加 `copy` 模块的等价写法：`list.copy()`、`dict.copy()`、`set.copy()`，序列可以切片 `sequence[:]`。文档提醒这些方法在拷贝子类实例时可能返回基类实例，而 `copy.copy()` 通常返回同类型实例。

### 3.3 参数传递

教程的原话：「参数是通过**按值调用**传递的（这里的『值』始终是对象引用，而不是对象的值）。」脚注补充：「实际上『按对象引用调用』是更好的描述，因为如果传递的是可变对象，调用方会看到被调用方对它做的修改。」FAQ 则说：「参数在 Python 里是按赋值传递的。由于赋值只创建对对象的引用，调用方的参数名与被调用方的参数名之间没有别名关系，因此没有按引用调用。」

这与 Java 的语义一致：两边都是「引用的按值传递」。想「返回多个结果」，FAQ 的建议是直接返回元组——「这几乎总是最清晰的方案」。

## 4 数字、字符串与字节

### 4.1 数字

三种数字类型：`int`、`float`、`complex`，另外 `bool` 是 `int` 的子类型。`int`「表示无限范围内的数字，只受可用（虚拟）内存限制」——Python 没有溢出这一说，`2 ** 100` 就是一个普通整数。`float` 是「机器级双精度浮点数」，FAQ 说 CPython 用 C 的 `double` 存储，典型精度 53 位，提供 15 到 16 位十进制有效数字。`bool` 的两个值 `True` 与 `False`「在几乎所有上下文里的行为分别像 0 与 1」，文档同时说「依赖这一点是不被鼓励的，应显式用 `int()` 转换」。

除法与取模的规则值得记住：

- `/` 是真除法，整数相除得到 `float`；`//` 是向下取整除法，整数之间得到 `int`；
- `//` 的结果「总是向负无穷方向取整：`1//2` 是 `0`，`(-1)//2` 是 `-1`，`1//(-2)` 是 `-1`，`(-1)//(-2)` 是 `0`」；
- `%` 的结果「总是与第二个操作符同号（或为零）」；
- 两者满足恒等式 `x == (x//y)*y + (x%y)`，`divmod(x, y)` 返回 `(x//y, x%y)`。

FAQ 解释了为什么 `-22 // 10` 等于 `-3`：「主要是为了让 `i % j` 与 `j` 同号」。时钟的例子很直观：现在 10 点，200 小时前是几点？`-190 % 12 == 2` 有用，`-190 % 12 == -10` 就是个等着咬人的 bug。

另外两条：`pow(0, 0)` 与 `0 ** 0` 定义为 `1`；数值类型的哈希满足「只要 `x == y`，就要求 `hash(x) == hash(y)`」，所以 `1`、`1.0` 与 `True` 在字典里是同一个键。

### 4.2 字符串与字节

`str` 是「表示字符——更正式地说是 Unicode 码点——的值的序列」，所有 0 到 0x10FFFF 范围内的码点都能表示。Python 没有独立的字符类型，「字符串中的每个码点都是一个长度为 1 的字符串对象」——`"中"[0]` 仍是 `str`。`ord()` 把单字符转成整数，`chr()` 反过来。

`str.encode()` 用指定编码把 `str` 转成 `bytes`，`bytes.decode()` 反向转换。`bytes` 是「不可变数组，元素是 8 位字节，用 0 到 255 之间的整数表示」；`bytearray` 是它的可变版本。

```python
s = "中文"
print(len(s), s[0])                     # 2 中：按码点计数，没有 char 类型
data = s.encode("utf-8")                # b'\xe4\xb8\xad\xe6\x96\x87'
print(len(data), data.decode("utf-8"))  # 6 中文：按字节计数
```

字符串不可变。设计 FAQ 给了两个理由：性能（创建时就能分配固定空间）以及「字符串在 Python 里被视为与数字一样『基本』——没有任何操作能把 8 变成别的值，也没有任何操作能把字符串 "eight" 变成别的」。要在循环里拼接大量字符串时，复杂度页明确指出「每次拼接都构造一个新对象，所以在循环里用拼接构造字符串的总代价是总长度的平方」，应改用 `''.join(parts)`。

## 5 表达式与运算符

### 5.1 链式比较

Python 的比较运算符优先级全部相同，且低于任何算术、移位、位运算。`a < b < c` 的含义是数学上的含义：`x < y <= z` 等价于 `x < y and y <= z`，区别在于 `y` 只求值一次，并且「当 `x < y` 为假时，`z` 根本不会被求值」。形式化的说法是「每个表达式最多求值一次」。注意 `x < y > z` 也完全合法，只是 `a` 与 `c` 之间没有任何比较关系。

### 5.2 身份与成员测试

`is` / `is not` 测身份，`in` / `not in` 测成员。身份运算「不能被定制，可以作用于任意两个对象，且永不抛异常」。成员测试由可迭代对象或实现了 `__contains__()` 的类型支持。

### 5.3 布尔运算返回操作数

`and` 与 `or` 是短路运算，而且**返回最后一个被求值的操作数**，不限于 `True` / `False`：`x and y` 先求 `x`，若 `x` 为假则返回 `x` 的值，否则求 `y` 并返回；`x or y` 先求 `x`，若为真则返回 `x`，否则返回 `y`。`not` 必须创建新值，所以总返回布尔值。这解释了 `s or 'default'` 这种惯用法。

真值规则：`False`、`None`、各类型数值零、空字符串与空容器为假，其余为真；用户类可以通过 `__bool__()` 定制，没有 `__bool__()` 时看 `__len__()` 是否返回零。

### 5.4 赋值表达式与条件表达式

海象运算符 `:=`（3.8，PEP 572）在表达式里给标识符赋值并返回表达式的值。最常见的用法是在 `if` 与 `while` 头部省掉一次重复计算：

```python
if matching := pattern.search(data):
    do_something(matching)

while chunk := file.read(9000):
    process(chunk)
```

它作为表达式语句、切片、条件表达式、lambda、关键字参数、推导式的 `if` 以及 `assert`、`with`、赋值语句的子表达式时必须加括号；在 `if` 与 `while` 语句中不需要。

条件表达式 `x if C else y` 先求条件 `C`，为真返回 `x`，否则返回 `y`；它从右向左结合，`a if b else c if d else e` 等价于 `a if b else (c if d else e)`。

### 5.5 lambda

`lambda parameters: expression` 产生一个函数对象，等价于 `def <lambda>(parameters): return expression`。它「只能包含单个表达式」，不能包含语句或注解。设计 FAQ 对 lambda 的定位是：「Python 的 lambda 只是当你懒得定义函数时的简写记法」——函数本身已经是一等对象，lambda 的唯一优势是不用起名字。

## 6 控制流

### 6.1 `if`、`while`、`for` 与它们的 `else`

`for` 语句对可迭代对象的元素迭代：表达式只求值一次，为它创建迭代器，迭代器耗尽时循环结束。循环结束后目标列表里的名字**不会被删除**，但如果序列为空，这些名字根本不会被赋值。

`for` 与 `while` 都可以带 `else` 子句，语义是「循环正常结束（没有 `break`）时执行」：

- `for` 的 `else` 在最后一次迭代之后执行，前提是没有 `break`；
- `while` 的 `else` 在条件变假之后执行；
- `break` 会跳过 `else`，`return` 或异常同样会跳过。

教程给了一个直观的类比：循环的 `else` 与 `try` 的 `else` 更像——`try` 的 `else` 在没有异常时运行，循环的 `else` 在没有 `break` 时运行。找素数的例子：

```python
for n in range(2, 7):
    for k in range(2, n):
        if n % k == 0:
            print(n, "equals", k, "*", n // k)
            break
    else:
        print(n, "is prime")       # 内层循环没有 break 时执行
```

`range()` 是惰性的：它「是一个对象，迭代时返回所期望序列的连续项，但并不真的构造列表，从而节省空间」。官方复杂度页确认 `x in r`、`r[k]`、`len(r)` 对 `range` 都是 O(1)。

### 6.2 `match` 语句

`match` 语句是 3.10 引入的结构化模式匹配（PEP 634）。它与 C 或 Java 的 `switch` 只是表面上相似，更接近 Rust 或 Haskell 的模式匹配：只有第一个匹配的模式会执行，而且**可以从值里提取组成部分**。`match`、`case`、`_` 是软关键字——只在 `match` 语句里当关键字，其它地方仍是普通标识符。

```python
def http_error(status):
    match status:
        case 400 | 404 | 418:               # 或模式：多个字面量
            return "known error"
        case int() if 500 <= status <= 599:  # 类模式加守卫
            return "server error"
        case _:
            return "unknown"
```

几条规则：模式后面可以跟 `if` 守卫，守卫为假就尝试下一个 `case`；捕获模式绑定的名字「遵循 PEP 572 赋值表达式建立的作用域规则」，成为最近包含函数作用域的局部变量；一个 `match` 最多只能有一个不可驳（irrefutable）的 `case`，而且必须在最后；值模式必须是带点的名字（如 `Color.RED`），防止被当成捕获变量。

### 6.3 `with` 语句

`with` 把一个块的执行包在上下文管理器的 `__enter__()` / `__exit__()` 之间。规范保证：「如果 `__enter__()` 方法无错返回，`__exit__()` 将总会被调用。」`__exit__()` 返回真值会吞掉异常，返回假值则重新抛出。文档把它与 `try`/`except`/`finally` 的常见写法对应起来：`__exit__()` 相当于 `finally` 里的清理，而返回 `True` 相当于 `except` 吞异常。

## 7 函数与参数

### 7.1 `def` 是可执行语句

「函数定义是一个可执行语句。它的执行把函数名绑定到当前局部命名空间里的一个函数对象。」函数体在定义时不执行，只在调用时执行。函数对象是一等对象，可以赋给别的名字、作为参数传递、从函数里返回；「`def` 形式实际上更强大，因为它允许执行多条语句与注解」。

### 7.2 参数的四种形态

```
def f(pos1, pos2, /, pos_or_kwd, *, kwd1, kwd2):
             │         │              │
             │   位置或关键字        仅限关键字
          仅限位置
```

- `/` 之前的参数**仅限位置**（3.8，PEP 570），不能按关键字传；
- `/` 与 `*` 之间的参数可以按位置也可以按关键字传；
- `*` 之后的参数**仅限关键字**；
- `*identifier` 收集多余的位置参数为一个**元组**（默认空元组）；
- `**identifier` 收集多余的关键字参数为一个**有序映射**（默认空映射）；
- 带默认值的参数之后、直到 `*` 之前的参数也必须带默认值，这是语法限制。

教程对何时用仅限位置参数的建议：「对 API，用仅限位置参数可以在将来修改参数名时避免破坏调用方。」典型例子是 `divmod(x, y, /)`——`divmod(x=3, y=4)` 会报错，因为两个参数都是仅限位置的。

### 7.3 默认参数只求值一次

语言参考加粗强调：「默认参数值在函数定义执行时从左到右求值。」意思是表达式只求值一次、在定义时求值，之后每次调用都用同一个「预先算好的」值。默认值是可变对象时这就是个坑：

```python
def f(a, L=[]):
    L.append(a)
    return L

print(f(1), f(2), f(3))       # [1, 2, 3] [1, 2, 3] [1, 2, 3]：三次共享同一个列表

def g(a, L=None):              # 惯用法：用 None 哨兵，函数体内创建新对象
    if L is None:
        L = []
    L.append(a)
    return L
```

教程的警告框标题就是「重要警告：默认值只求值一次」。FAQ 把根因说得更透：「默认值在函数定义时恰好创建一次……如果那个对象被修改，后续调用会引用这个被修改的对象。」

### 7.4 闭包与装饰器

嵌套函数可以访问外围函数的局部变量（自由变量），这就是闭包。装饰器只是语法糖：`@f1(arg)` `@f2` 装饰 `func` 大致等价于 `func = f1(arg)(f2(func))`，装饰器表达式「在函数定义时、在包含函数定义的作用域里求值」，结果必须是可调用对象，以函数对象为唯一参数被调用，返回值绑定到函数名。装饰器的展开细节属于装饰器专题，本章不展开。

## 8 推导式、生成器表达式与解包

### 8.1 三种推导式

列表、集合、字典推导式是「通过一组循环与过滤指令来计算元素，而不是显式列出」的容器显示。字典推导式以「键: 值」对开头；**没有元组推导式**，类似语法被生成器表达式占用。

```python
squares = [x**2 for x in range(10)]                   # 列表
lower   = {c.lower() for c in ['a', 'A', 'b']}        # 集合
names   = {func.__name__: func for func in [len, max]}  # 字典
```

推导式在「一个单独的隐式嵌套作用域」里执行，所以「赋给目标列表的名字不会泄漏到包围作用域」；但最左 `for` 子句里的可迭代对象表达式「直接在包围作用域里求值，然后作为参数传给隐式嵌套作用域」。字典推导式里键先于值求值，这是 3.8 起才明确的行为（之前 CPython 里是值先于键）。

### 8.2 生成器表达式

把方括号换成圆括号就是生成器表达式，它返回一个生成器迭代器，「产出与对应列表推导式相同的值」。关键差别在求值时机：最左 `for` 子句的可迭代对象表达式**立即求值**，这样它抛出的错误会在定义处而不是首次取值处发出；其余表达式**惰性求值**。生成器表达式作为函数的唯一位置参数时可以省略外层括号：`sum(x**2 for x in range(10))`。

```python
it = (x**2 for x in range(10))   # 此时什么都没算
print(sum(it))                   # 285，迭代时才计算
```

### 8.3 序列解包与星号目标

赋值语句先把右侧表达式求值成一个对象，再「从左到右」赋给每个目标列表。目标列表里可以有一个带星号的目标：其余目标按位置分配，星号目标拿到「剩余项组成的一个列表（可以为空）」。`a, b = b, a` 能交换两个变量，因为右侧先整体求值。

```python
a, *rest, end = 1, 2, 3, 4       # a=1, rest=[2, 3], end=4
first, *empty, last = 1, 2       # first=1, empty=[], last=2
```

容器显示里也能解包：列表、元组、集合显示的任意项可以带 `*`，字典显示可以用 `**`（3.5，PEP 448）；推导式里的 `*` / `**` 解包是 3.15 新增（PEP 798）。字典显示里后出现的值会覆盖先出现的值，`{**defaults, **overrides}` 因此成为覆盖默认值的惯用法。

一个来自语言参考的陷阱：目标之间「在赋给变量集合内部的重叠是从左到右发生的」，所以下面的程序打印 `[0, 2]`：

```python
x = [0, 1]
i = 0
i, x[i] = 1, 2       # 先更新 i，再更新 x[i]——此时 i 已经是 1
print(x)             # [0, 2]
```

## 9 异常处理

### 9.1 `try` 的四个子句

`try` 语句有 `except`、`else`、`finally` 三种可选子句：

- `except` 子句按顺序检查，表达式须是异常类型或类型元组，匹配的是类或其非虚基类；无表达式的 `except` 必须放最后，匹配一切；
- `else` 子句「在控制流离开 `try` 套件、没有异常被抛出、且没有执行 `return` / `continue` / `break` 语句时执行」；`else` 里的异常**不会**被前面的 `except` 处理；
- `finally` 指定清理动作；如果 `finally` 执行了 `return`、`break` 或 `continue`，被保存的异常会被丢弃——文档的例子是 `try: 1/0 finally: return 42` 的函数返回 42。3.14 起，编译器对 `finally` 里出现这三种语句发出 `SyntaxWarning`（PEP 765）。

`except E as e` 里的 `e` 会在子句结束时被清除，等价于 `try: ... finally: del e`。原因是「带追踪信息的异常与栈帧形成引用循环，会让帧内所有局部变量一直存活到下次垃圾回收」。想在子句外引用异常，要先赋给另一个名字。

`except*`（3.11）专门处理异常组，与普通 `except` 不能混用；`break`、`continue`、`return` 不能出现在 `except*` 子句里。3.14 起，多个异常类型可以省略括号（PEP 758）。

### 9.2 抛出与链式

裸 `raise` 重新抛出当前正在处理的异常；没有活跃异常时抛 `RuntimeError`。`raise X from Y` 用于异常链：`Y` 会被设为 `X` 的 `__cause__`，并隐式把 `__suppress_context__` 置为真。即使不写 `from`，在处理一个异常时抛出新异常，旧异常也会自动成为新异常的 `__context__`。`raise X from None` 则显式压掉上下文的显示，但旧异常仍保留在 `__context__` 里供调试。

```python
try:
    1 / 0
except ZeroDivisionError as exc:
    raise ValueError("wrapped") from exc
# 回溯会打印 "The above exception was the direct cause of the following exception"
```

自定义异常应从 `Exception` 或其子类派生，而不是 `BaseException`；`SystemExit` 与 `KeyboardInterrupt` 直接继承 `BaseException`，所以不会被 `except Exception` 意外捕获。

### 9.3 `assert`

`assert expression` 等价于 `if __debug__: if not expression: raise AssertionError`。用 `-O` 运行时 `__debug__` 为 `False`，编译器根本不会为 `assert` 生成代码——所以断言里不能放必须有副作用的逻辑。

异常的开销：设计 FAQ 说「没有异常抛出时，`try`/`except` 块极其高效；真正捕获异常则很昂贵」。这决定了「先检查再执行」与「先做再捕获」之间的取舍：预期几乎不失败时用 `try`，预期经常失败时用 `in` 判断。

## 10 类型注解

注解是「关于用户自定义函数所用类型的完全可选的元数据」（PEP 3107、PEP 484）。参数注解写在参数名后加冒号，返回注解写在参数列表后加 `->`；注解「存储在函数的 `__annotations__` 属性里，是一个字典，对函数的其它部分没有任何影响」——运行时不做类型检查，`ann("not an int")` 照样能跑。

```python
def greet(name: str, times: int = 1) -> str:
    return f"hi {name} " * times

print(greet.__annotations__)   # {'name': <class 'str'>, 'times': <class 'int'>, 'return': <class 'str'>}
```

内建泛型 `list[int]`、`dict[str, int]` 这类写法产生泛型别名对象（3.9，PEP 585）；联合类型 `X | Y` 等价于 `typing.Union[X, Y]`（3.10，PEP 604），但「`|` 运算符不能在运行时用于定义含前向引用的联合」，含前向引用时要写成字符串 `"int | Foo"`。

`type Point = tuple[float, float]` 声明一个类型别名（3.12，PEP 695），`type` 是软关键字。类型别名的值、类型参数的边界与默认值、注解本身在 3.14 起「默认惰性求值」（PEP 649 / 749）——它们不在定义时求值，只在被访问时求值，这让互相递归的类型别名成为可能。注解作用域（annotation scope）是 3.12 引入的、行为「大体像函数作用域」的特殊作用域。

## 11 `list` 与 `tuple`：连续数组的代价

### 11.1 `list` 是变长数组

设计 FAQ：「CPython 的列表实际上是变长数组，不是 Lisp 风格的链表。实现使用一个指向其他对象的引用的连续数组，并在列表头结构里保存指向该数组的指针与数组长度。」这使 `a[i]` 的代价「与列表大小或索引值无关」。

追加或插入时，引用数组会被重新调整大小。源码 `listobject.c` 的 `py_list_resize` 里有这样一段注释：

```c
/* This over-allocates proportional to the list size, making room
 * for additional growth.  The over-allocation is mild, but is
 * enough to give linear-time amortized behavior over a long
 * sequence of appends() in the presence of a poorly-performing
 * system realloc().
 * Add padding to make the allocated size multiple of 4.
 * The growth pattern is:  0, 4, 8, 16, 24, 32, 40, 52, 64, 76, ...
 */
new_allocated = ((size_t)newsize + (newsize >> 3) + 6) & ~(size_t)3;
```

也就是说，容量按「新长度 + 八分之一 + 6，再向下取整到 4 的倍数」增长，偶尔多分配一点，换来「一长串 `append()` 的线性时间均摊行为」。缩小时也有保护：新长度不小于已分配容量的一半、或容量不超过 `LIST_SMALL_ALLOCATED`（32）时，不触发 `realloc`。这些是 CPython 实现细节，不是语言承诺。

用 `sys.getsizeof` 可以观察这个过程（它只算对象本身的内存，「不算它引用的对象的内存」）：

```python
import sys

lst = []
sizes = []
for _ in range(9):
    sizes.append(sys.getsizeof(lst))
    lst.append(None)
print(sizes)
# 64 位 CPython 3.14：[56, 88, 88, 88, 88, 120, 120, 120, 120]
# 56 + 4*8 = 88（容量 4），56 + 8*8 = 120（容量 8），与源码注释的 0, 4, 8 模式吻合
```

### 11.2 插入与删除要搬元素

`insert(k, x)` 要把 `k` 之后的元素整体右移一位，`pop(k)` 要把 `k` 之后的元素整体左移一位。官方复杂度页给出的注解是：「在大小为 n 的列表的下标 k 处弹出或删除元素，会把 k 之后的所有元素左移一格，移动 n - k - 1 个元素；在下标 k 处插入会把 k 及之后的元素右移一格，移动 n - k 个元素。最坏情况是下标 0，整个列表剩余部分都得搬。」所以 `append` 与 `pop()` 是均摊 O(1)，`insert(0, x)` 与 `pop(0)` 是 O(n)。需要两端频繁增删时，复杂度页建议用 `collections.deque`。

### 11.3 `sort`：原地、稳定、只看 `<`

`list.sort()` 的文档：「原地排序，只用元素之间的 `<` 比较」；`key` 指定的函数「对每个元素只计算一次，然后用于整个排序过程」；「这个方法保证是稳定的。稳定排序保证不改变比较相等的元素的相对顺序——这有助于多趟排序（先按部门、再按薪级）」。它「为节省空间而原地修改序列，为提醒用户它靠副作用工作，不返回排好序的序列」；要新列表用 `sorted()`。

CPython 实现细节：排序期间修改或检查列表的效果是未定义的，「C 实现会让列表在排序期间看起来是空的，如果检测到列表被修改会抛 `ValueError`」。源码注释写明算法是「一个自适应、稳定、自然的归并排序」，细节见 `Objects/listsort.txt`（即 Timsort）。复杂度页补充：O(n log n) 是最坏情况，「排序是自适应的，已经有序或逆序的输入只需要 O(n) 次比较」。

```python
pairs = [(1, 'b'), (2, 'a'), (1, 'a')]
print(sorted(pairs, key=lambda p: p[0]))   # [(1, 'b'), (1, 'a'), (2, 'a')]：1 'b' 仍在 1 'a' 之前
```

### 11.4 `tuple`：不可变、按逗号定义、可哈希

`tuple` 是「不可变序列，通常用于存储异构数据的集合（例如 `enumerate()` 产生的二元组）」，也用于「需要一个不可变同构序列的场合（例如存进 `set` 或 `dict`）」。语法上逗号比括号更重要：两个以上元素用逗号分隔，单元素元组靠尾部逗号 `('single',)`，`('single')` 只是带括号的字符串。空元组 `()`。

设计 FAQ 对 list 与 tuple 的分工有一个很好的类比：「元组可以看作类似 Pascal 的 record 或 C 的 struct，是一小组可以作为整体操作的、类型可以不同的相关数据……列表更像其他语言的数组，倾向于容纳数量可变、类型相同的对象，逐个操作。」

`tuple` 是否可哈希取决于元素：「只有可哈希的对象才能用作字典键。大多数不可变类型是可哈希的，这就是元组可以用作键而列表不行的原因。但注意，元组只有在所有元素都可哈希时才可哈希。」

```python
{(1, 2): "ok"}              # 可以
{(1, [2]): "no"}            # TypeError: unhashable type: 'list'
```

CPython 实现细节：空元组是一个静态分配的单例；`tuple_alloc` 对长度较小的元组先从空闲列表取对象复用（`index < PyTuple_MAXSAVESIZE`）；3.15.3 源码里元组对象有 `ob_hash` 字段用于缓存哈希值，创建时置为 -1，哈希算法基于 xxHash 的质数常量。`_PyTuple_Resize` 的注释提醒：「如果元组可能已经被代码的其它部分知道，就不要用这个」——元组的「可调整大小」只存在于它尚未对外的阶段。

```mermaid
flowchart LR
    subgraph listobj["list 对象头"]
        len["ob_size = 5"]
        alloc["allocated = 8"]
        ptr["ob_item 指针"]
    end
    ptr --> arr
    subgraph arr["连续的引用数组"]
        a0["0"] --> o1["对象"]
        a1["1"] --> o2["对象"]
        a2["2"] --> o3["对象"]
        a3["3"] --> o4["对象"]
        a4["4"] --> o5["对象"]
        a5["5 空"]:::free
        a6["6 空"]:::free
        a7["7 空"]:::free
    end
    op1["append → 写入下标 5"]:::op
    op2["insert(0, x) → 全体右移"]:::op
    op3["pop(0) → 全体左移"]:::op
    op4["append 第 9 个 → 重新分配容量 16"]:::op
    classDef head fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef slot fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef free fill:#f3f4f6,stroke:#9ca3af,color:#374151,stroke-dasharray: 4 3
    classDef op fill:#fef3c7,stroke:#d97706,color:#78350f
    class len,alloc,ptr head
    class a0,a1,a2,a3,a4 slot
```

## 12 `dict`：紧凑哈希表

### 12.1 哈希表与 O(1) 查找

设计 FAQ：「CPython 的字典实现为可调整大小的哈希表。与 B 树相比，这在大多数情况下为查找（迄今最常见的操作）提供了更好的性能，实现也更简单。」工作方式是「用 `hash()` 为每个键计算哈希码，哈希码根据键和一个进程级种子而大不相同；然后用哈希码算出内部数组里存放值的位置。假设你存储的键哈希值各不相同，字典取一个键就是常数时间——O(1)」。

复杂度页补充了前提：「dict 的时间是平均情况，因为它们假设对象的哈希函数足够健壮、碰撞不常见……最坏情况下，当每个键都哈希到同一个值，下面每个 O(1) 操作都变成 O(n)。它们还假设对键做哈希与比较是 O(1)。」

### 12.2 布局：索引数组加条目数组

3.15.3 的 `dictobject.c` 把布局画在注释里：`PyDictKeysObject` 头部之后是 `dk_indices[]`，再之后是 `dk_entries[]`。注释写明「`dk_indices` 才是真正的哈希表，它存放条目的下标，或者 `DKIX_EMPTY`（-1）、`DKIX_DUMMY`（-2）」；索引类型随表大小变化：`int8`（表大小 ≤ 128）、`int16`（≤ 2^15）、`int32`（≤ 2^31）、`int64`。`dk_entries` 的长度是 `USABLE_FRACTION(dk_size)`，即表的三分之二。

字典有两种形态：**组合表**（combined table，`ma_values == NULL`，值存在条目的 `me_value` 字段）与**分裂表**（split table，键表缓存在类型里，值存在单独数组）。PEP 412（3.3 落地）引入了键共享字典：当作 `__dict__` 使用的字典「以分裂形式创建，键表缓存在类型里，可能让同一个类的所有实例的属性字典共享键」；键开始分化时，单个字典「惰性地转换回组合表形式」。显式创建的 `dict()`、`{}` 与模块字典是组合表，「永远不会变成分裂表」。PEP 给出的数字：共享键的字典「通常是当前实现的一半大小」，面向对象程序的内存使用「减少 10% 到 20%」，其它程序没有显著变化。

### 12.3 负载因子与探测序列

源码注释：「我们通常在第一次尝试就找到要找的键（事实证明通常如此——表的负载因子保持在 2/3 以下，所以胜算在我们这边）。」对应的宏是 `USABLE_FRACTION(n) = 2n/3`，注释说「二分之一到三分之二左右的分数在实践中似乎效果不错」。扩容速率 `GROWTH_RATE(d) = ma_used * 3`，注释解释：「这意味着没有删除时字典翻倍增长，但删除数与插入数相当时有更多余量」，并记录了这个比率的历史（3.2 及之前是 used*4，3.3.0 是 used*2，3.4 到 3.6 是 used*2 + capacity/2）。

碰撞解决分两半。第一半是取哈希码的低 i 位作初始下标，然后按 `j = (5*j + 1) mod 2**i` 探测——对任意初始 j，重复 2^i 次会恰好生成 0 到 2^i - 1 的每个整数一次。第二半把哈希码的其它位也拉进来：

```
perturb >>= PERTURB_SHIFT;     /* PERTURB_SHIFT 为 5 */
j = (5*j) + 1 + perturb;
用 j % 2**i 作为下一个表下标
```

注释解释：这样「探测序列最终依赖于哈希码的每一位」；`perturb` 是无符号数，循环足够多次后终会变成 0 并保持为 0，此时退回 5j+1 序列，「肯定会找到一个空槽（因为它生成 0 到 2^i - 1 的每个整数，而我们保证总有一个空槽）」。

### 12.4 插入顺序

数据模型：「字典保留插入顺序，意思是键会按它们先后加入字典的顺序产生。替换一个已有的键不改变顺序，但删除一个键再重新插入会把它放到末尾而不是保留原位置。」这是 3.7 起的语言保证：「3.6 之前的 Python 版本不保留插入顺序。CPython 3.6 保留了插入顺序，但当时被视为实现细节而非语言保证。」

源码注释说明了顺序是怎么「免费」得到的：对组合表来说，「由于 `dk_entries` 基本上是只追加的，我们只要迭代 `dk_entries` 就能得到插入顺序」。例外是 `popitem()`，它移除 `dk_entries` 的最后一项以做到均摊 O(1)，而 `dk_indices` 里留下的 `DKIX_DUMMY` 使得 `dk_usable` 不能随之增加。

```python
d = {"one": 1, "two": 2, "three": 3}
d["two"] = 20          # 替换：顺序不变
del d["one"]
d["one"] = 1           # 重新插入：排到末尾
print(list(d))         # ['two', 'three', 'one']
```

### 12.5 键的约束

「字典的键几乎是任意值。不可哈希的值，即包含列表、字典或其它（按值而非身份比较的）可变类型的值，不能用作键。」原因写在数据模型里：「字典的高效实现要求键的哈希值保持不变。」

`__hash__` 的契约只有一条硬要求：「比较相等的对象必须有相同的哈希值」。因此：

- 覆盖了 `__eq__()` 却没定义 `__hash__()` 的类，`__hash__` 会被隐式设为 `None`，实例取哈希时抛 `TypeError`，`isinstance(obj, collections.abc.Hashable)` 也会正确地报告不可哈希；
- 定义了可变对象并实现 `__eq__()` 的类「不应实现 `__hash__()`」——「哈希集合的实现要求键的哈希值不可变（如果对象的哈希值变了，它就会落在错误的哈希桶里）」；
- 数值键按数值比较规则：`1`、`1.0` 与 `True` 可以互换地索引同一个条目。

```python
{1: 'a', 1.0: 'b', True: 'c'}     # {1: 'c'}：三个键是同一个键

class Point:
    def __init__(self, x): self.x = x
    def __eq__(self, other): return self.x == other.x

hash(Point(1))                      # TypeError: unhashable type: 'Point'
```

### 12.6 哈希随机化

`PYTHONHASHSEED` 环境变量：「如果这个变量未设置或设为 `random`，用一个随机值给 `str` 与 `bytes` 对象的哈希播种。」设为整数则用固定种子，设为 0 关闭随机化。命令行文档说明其目的：哈希随机化「旨在对精心挑选的输入造成的拒绝服务提供保护，这类输入利用了字典构造的最坏情况性能，O(n²) 复杂度」；str 与 bytes 的哈希值「在单个 Python 进程内保持不变，但在重复启动 Python 之间不可预测」。这就是为什么以字符串为键的字典，在不同进程里迭代顺序可能不同——顺序是确定的（插入序），但「字符串哈希到哪个桶」每个进程都不一样。

### 12.7 视图、合并与不可变字典

`keys()`、`values()`、`items()` 返回的是**视图对象**，「提供字典条目的动态视图，意思是当字典变化时，视图反映这些变化」。键与值按插入顺序迭代；「在添加或删除字典条目的同时迭代视图，可能抛出 `RuntimeError` 或无法迭代所有条目」。键视图「类似集合」，项视图在值也可哈希时也类似集合。

四个取值方法的行为值得对照着记：`get(key, default=None)`「如果键在字典里返回它的值，否则返回 `default`」，所以永不再抛 `KeyError`；`pop(key)` 在键存在时移除并返回值，键不存在且没给默认值时抛 `KeyError`；`popitem()` 移除并返回一对键值，「按 LIFO 顺序返回」，3.7 起这是保证（之前是任意一对）；`setdefault(key, default=None)`「如果键在字典里返回它的值，否则以 `default` 为值插入该键并返回 `default`」——它是「不存在就插入」这一步的原子版本，也是下一节示例里替代可变默认值的工具。

`d | other` 创建合并后的新字典（3.9），`d |= other` 原地更新（3.9），两者都是 `other` 的值优先。字典从 3.8 起可反向迭代（`reversed(d)`）。`frozendict` 是 3.15 新增的不可变字典，「当所有键与值都可哈希时可哈希」，不是 `dict` 的子类，直接继承 `object`。只读视图可以用 `types.MappingProxyType` 创建。

### 12.8 删除不会缩小表

复杂度页注解：「这些操作扫描容器的内部哈希表，而哈希表在元素被移除时不会缩小。移除大部分元素后，它们仍需要与容器先前大小成比例的时间，直到后续插入触发一次扩容。」这对 dict 与 set 都成立。

```mermaid
flowchart LR
    key["键 'name'"] --> h["hash(key) & mask<br/>= 5"]
    h --> idx
    subgraph idx["dk_indices：真正的哈希表"]
        i0["0"]:::empty --> i1["1"]:::empty --> i2["2"]:::empty --> i3["3"]:::empty --> i4["4"]:::dummy --> i5["5 → 条目 2"]:::used --> i6["6"]:::empty --> i7["7"]:::empty
    end
    i5 --> e2
    subgraph ent["dk_entries：按插入顺序追加"]
        e0["0: hash, key 'one', value 1"]:::entry --> e1["1: hash, key 'two', value 20"]:::entry --> e2["2: hash, key 'name', value 3"]:::entry --> e3["3 空"]:::free --> e4["4 空"]:::free --> e5["5 空"]:::free
    end
    note["DKIX_EMPTY = -1，DKIX_DUMMY = -2<br/>条目区长度 = 表大小 × 2/3"]:::note
    classDef used fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef entry fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef empty fill:#f3f4f6,stroke:#9ca3af,color:#374151
    classDef dummy fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-dasharray: 4 3
    classDef free fill:#f9fafb,stroke:#d1d5db,color:#6b7280,stroke-dasharray: 2 3
    classDef note fill:#fef3c7,stroke:#d97706,color:#78350f
    class i5 used
    class e0,e1,e2 entry
    class i0,i1,i2,i3,i7 empty
    class i4 dummy
    class e3,e4,e5 free
    class key,h used
```

## 13 `set`：开放寻址与线性探测

### 13.1 定义与用途

「`set` 对象是不同的可哈希对象的无序集合。常见用途包括成员测试、从序列中去除重复项，以及计算交、并、差、对称差等数学运算。」集合不记录元素位置或插入顺序，不支持索引与切片。元素必须可哈希；`set` 可变、没有哈希值，不能作字典键或另一个集合的元素；`frozenset` 不可变且可哈希，可以作键或元素——「要表示集合的集合，内层集合必须是 `frozenset`」。

`{}` 是空字典而不是空集合，空集合只能用 `set()`。与字典一样，数值按比较规则处理：`1` 与 `1.0` 比较相等，集合里只能容纳其中一个。

### 13.2 实现

`setobject.c` 的文件头注释写得很清楚：「所有操作使用的基本查找函数……基于 Knuth 第 3 卷 6.4 节的算法 D。初始探测下标按哈希对表大小取模计算；后续探测下标按 `dictobject.c` 的说明计算。」与字典不同的是：「为改善缓存局部性，每次探测先检查一串相邻的条目，然后再去内存里别处探测。这留下了线性探测与随机化探测的混合体。线性探测降低了哈希碰撞的代价，因为连续内存访问往往比分散探测便宜得多。经过 `LINEAR_PROBES` 步之后，再使用哈希值更多的高位……」源码里 `LINEAR_PROBES` 为 9，`PERTURB_SHIFT` 为 5，`PySet_MINSIZE` 为 8（小集合的表直接嵌在对象里）。

插入时的探测循环：先取 `hash & mask` 为初始下标，在最多 9 个连续槽位里查找（遇到空槽或哑元即插入，遇到哈希相等且 `==` 相等的即已存在），没找到就 `perturb >>= 5; i = (i*5 + 1 + perturb) & mask` 跳到别处。插入成功后若 `fill * 5 >= mask * 3`（负载达到 3/5）就扩容，新大小在元素多于 50000 时是 `used * 2`，否则是 `used * 4`。删除只是把槽位标成哑元（`hash == -1`），所以复杂度页的「删除不缩表」同样适用。

复杂度页对 set 的说明：「实现与 dict 类似，同样的注意事项也适用。最坏情况下 O(1) 操作变成 O(n)，查找每个元素的操作也相应退化。」并集 O(len(s1) + len(s2))，交集 O(min(len(s1), len(s2)))，差集 O(len(s1))。

### 13.3 运算符与方法

「`union()`、`intersection()`、`difference()`、`symmetric_difference()`、`issubset()`、`issuperset()` 的非运算符版本接受任何可迭代对象作为参数。相比之下，基于运算符的对应物要求参数是集合。这排除了 `set('abc') & 'cbs'` 这类容易出错的写法，倾向于更可读的 `set('abc').intersection('cbs')`。」

```python
a, b = {1, 2, 3}, {3, 4}
print(a | b, a & b, a - b, a ^ b)   # {1, 2, 3, 4} {3} {1, 2} {1, 2, 4}
print(a.intersection([3, 4]))        # {3}：方法接受任何可迭代对象
a & [3]                              # TypeError: unsupported operand type(s) for &: 'set' and 'list'
frozen = frozenset({1, 2})
print({frozen: 'ok'})                # frozenset 可作字典键
```

## 14 复杂度与线程安全的官方口径

### 14.1 复杂度表

官方复杂度页「记录 CPython 中内建类型各种操作的时间复杂度」，并声明「其它 Python 实现可能有不同的性能特征；所列代价假定是精确的内建类型，子类实例可能有不同代价」。核心几行：

| 操作 | list | tuple | dict | set |
|---|---|---|---|---|
| 按下标取值 / 成员测试 | `l[k]` O(1)；`x in l` O(n) | `t[k]` O(1)；`x in t` O(n) | `key in d`、`d[key]` 平均 O(1) | `x in s` 平均 O(1) |
| 追加 / 插入 | `append` 均摊 O(1)；`insert(k)` O(n−k) | 无 | `d[key] = v` 均摊 O(1) | `add` 均摊 O(1) |
| 删除 | `pop(k)` O(n−k) | 无 | `del` O(1) | `discard` O(1) |
| 切片 | 取 O(j−i)；赋值依赖长度 | 取 O(j−i) | 无 | 无 |
| 排序 / 长度 | `sort` O(n log n)；`len` O(1) | `len` O(1) | `len` O(1) | `len` O(1) |
| 拷贝 | O(n) | O(1)：返回原对象 | O(n) | O(n) |

注解里的几条要点：「均摊」意味着单次操作可能偶尔 O(n)（底层存储扩容时），但代价被摊到多次操作上；`len()` 是 O(1) 因为「元素个数存在对象里，不需要去数」；拷贝 `frozenset` / `frozendict` 是 O(1)，因为返回原对象。

### 14.2 线程安全

3.15 文档新增了「内建类型的线程安全保证」一页。它描述的是 **free-threaded 构建（禁用 GIL）** 下的保证，并说明「启用 GIL 时，大多数操作被隐式串行化」。要点：

- **list**：读单个元素 `lst[i]` 是原子的；`append(x)` 与 `pop()` 是原子的；`lst[i] = x` 多线程调用不会损坏列表；`sort()` 不是原子的——排序期间列表看起来是空的；`insert`、非末尾的 `pop(idx)` 会就地修改多个元素，可能让无锁操作观察到中间状态。
- **dict**：`d[key]`、`get`、`in`、`len` 是无锁且原子的；写单个条目、删除、`pop`、`setdefault` 持有每对象锁，不会损坏字典；比较键时可能执行用户 `__eq__`，这期间字典可能被其他线程修改（对 `str`、`int`、`float` 等用 C 实现 `__eq__` 的类型不存在这个问题）。
- **set**：`len` 无锁原子；`in` 无锁但可能观察到中间状态；`add` / `remove` / `discard` / `pop` 持锁且不会损坏集合。
- 三个容器共同的规则：「涉及多次访问的操作以及迭代，永远不是原子的。」读改写 `d[key] = d[key] + 1`、先检查后执行 `if key in d: del d[key]`、边迭代边修改，都不是线程安全的。文档给的替代方案是用 `d.pop(key, None)` 这类原子操作、捕获异常，或者迭代一份副本 `for k, v in d.copy().items()`。

这一节只转述官方口径；GIL 本身与 Python 的并发模型属于并发专题，本章不展开。

## 15 模块与运行模型

`import` 语句分两步：找到模块并在必要时加载初始化；「像赋值语句一样在 `import` 语句所在作用域的当前命名空间里定义一个或多个名字」。`import foo.bar.baz` 只把顶层包 `foo` 绑定到局部命名空间，子模块要用全名访问；`from foo.bar import baz` 则把 `foo.bar.baz` 绑定为 `baz`。`from module import *`「只允许在模块级使用」，在函数或类定义里是 `SyntaxError`；它导入的名字由 `__all__` 决定，没有 `__all__` 时是所有不以单下划线开头的名字。

直接运行的脚本作为 `__main__` 模块执行，这是 `if __name__ == "__main__":` 惯用法的依据。`python -m module` 把模块当脚本跑，`python -c command` 执行命令行里的语句，这三者各自是一个代码块。

3.15 新增了**惰性导入**（PEP 810）：`lazy import json` 不立即加载模块，而是绑定一个代理对象，首次使用时才加载；`lazy` 是软关键字，只允许在模块作用域使用；也可以用模块级 `__lazy_modules__ = ["json", "pathlib"]` 让普通 `import` 语句按名单惰性化，便于兼容旧版本。

## 16 与 Java 的对照

这一节只列两边都有官方依据的对照点，Java 侧细节见《Java 基本语法与基本数据结构》。

| 维度 | Python | Java |
|---|---|---|
| 变量 | 没有声明；名字只是指向对象的绑定；「块内任何位置有绑定操作，这个名字在块内就是局部的」 | 必须声明类型；局部变量作用域由声明位置开始 |
| 类型 | 动态类型；注解是可选元数据，运行时不检查 | 静态类型，编译期检查 |
| 基本类型 | 没有；`int` 无限范围，`bool` 是 `int` 子类型，一切皆对象 | 八种基本类型加包装类 |
| 参数传递 | 「按对象引用调用」：引用按值传递 | 引用按值传递，语义一致 |
| 可选参数 | 默认参数，只求值一次 | 没有默认参数；用重载或重载链 |
| 方法重载 | 没有按签名重载；FAQ 建议「写一个用默认参数覆盖所有情况的构造器」 | 按签名重载 |
| 字符 | 没有独立字符类型，单字符是长度 1 的 `str` | `char` 是 16 位数值类型 |
| 异常 | 捕获很昂贵，不捕获的 `try` 极便宜；异常链 `from` | 受检与非受检异常；`cause` 链 |
| 容器 | `list` 是引用数组、`dict` 是紧凑哈希表、`set` 是开放寻址表，都是语言内建 | `ArrayList`、`HashMap`、`HashSet` 是库类型 |
| 排序 | `list.sort()` 原地、稳定、返回 `None`；`sorted()` 返回新列表 | `List.sort()` 原地；要求稳定 |

一个容易迁移错的点：Java 的 `final` 局部变量与 Python 的名字绑定不是一回事。Python 没有「常量」关键字，只是名字可以随时重新绑定；需要「不被重新绑定」的语义时，靠约定（大写命名）或不可变类型，而不是语言检查。

## 17 综合实践：一段统计脚本

下面这段脚本把本章的几条规则串起来：推导式与集合去重、`dict.setdefault`、`sorted` 的 `key` 与稳定性、解包、生成器表达式、f-string、异常链。任务：统计一段文本里每个单词出现的行号，按首次出现的行号输出。

```python
def index_words(lines):
    """返回 {单词: [出现的行号]}，行号按升序且去重。"""
    index = {}
    for lineno, line in enumerate(lines, start=1):
        for word in line.split():
            seen = index.setdefault(word, [])   # 不存在就插入一个新列表
            if lineno not in seen:              # 小列表上的线性检查；数据大时换成 set
                seen.append(lineno)
    return index


def top_words(lines, n=3):
    index = index_words(lines)
    # 按首次出现行号排序；sorted 是稳定的，并列时保持首次出现顺序
    ordered = sorted(index.items(), key=lambda item: item[1][0])
    return ordered[:n]


text = [
    "the quick brown fox",
    "jumps over the lazy dog",
    "the dog barks",
]

for word, linenos in top_words(text):
    print(f"{word:<6} -> lines {linenos}")

# the    -> lines [1, 2, 3]
# quick  -> lines [1]
# brown  -> lines [1]
```

四处刻意的选择：

1. `setdefault(word, [])` 每次调用都传入一个**新的**空列表字面量，键缺失时才被存进字典，天然避开了 7.3 节的可变默认值陷阱；相比 `index.get(word, [])` 再赋值的写法，它把「查、缺、插」合成一步；
2. `enumerate(lines, start=1)` 返回 `(行号, 行)` 二元组，解包到两个名字；
3. `sorted()` 而不是 `.sort()`，因为 `index.items()` 是视图，不是列表；`key` 对每个元素只算一次；
4. `f"{word:<6}"` 用格式说明符做左对齐，而不是手工拼空格。

## 本章小结

这一章可以收拢为五条主线：

1. **对象、名字与可变性**：每个对象有身份、类型、值；赋值只创建名字到对象的绑定；可变性由类型决定，不可变容器可以包含可变对象；`is` 比身份、`==` 比值，`is` 只在身份有保证的三种场景下使用。
2. **语言规则的要点**：块内任何位置有绑定操作，名字就是局部的；自由变量在运行时解析；默认参数在定义时只求值一次；`and` / `or` 返回操作数；循环的 `else` 在没有 `break` 时执行；异常链靠 `from` 与 `__context__`；注解是可选元数据。
3. **`list` 与 `tuple`**：`list` 是连续引用数组，按约 1/8 预留容量，`append` 均摊 O(1)，中间插入删除 O(n)；`sort` 原地、稳定、只看 `<`；`tuple` 不可变、按逗号定义、所有元素可哈希时才可哈希。
4. **`dict` 与 `set`**：都是哈希表，平均 O(1)、最坏 O(n)；`dict` 是索引数组加条目数组的紧凑布局，负载 2/3，插入顺序靠条目数组追加得到（3.7 起是语言保证）；`set` 在同样探测序列上叠加 9 步线性探测，负载 3/5 扩容；键必须可哈希，`x == y` 蕴含 `hash(x) == hash(y)`；删除不缩表；str 的哈希按进程随机化。
5. **代价与边界来自官方**：复杂度看官方复杂度页，线程安全看 3.15 的线程安全页——迭代与多次访问永远不是原子的。

## 练习

1. 用 `sys.getsizeof` 观察列表从空到 20 个元素的容量变化，对照 `listobject.c` 注释里的「0, 4, 8, 16, 24, 32, 40, 52, 64, 76」序列，说明哪一步触发了重新分配。
2. 写一个函数，在函数体内先读取再赋值一个同名全局变量，观察 `UnboundLocalError`；分别用 `global` 与改成参数传入修复。
3. 构造一个 `tuple`，内含 `list`；修改 `list` 后解释为什么 `tuple` 仍是不可变的；尝试把它放进 `set`，解释 `TypeError`。
4. 分别用 `copy.copy`、`copy.deepcopy` 与切片拷贝一个二维列表，修改原列表的内层，比较三份副本。
5. 写三个 lambda 放在循环里，验证「调用时才查值」；用默认参数捕获修复，再改用 `functools.partial`。
6. 对一组带重复前缀的记录做两趟 `sort`（先按次键、再按主键），验证稳定性带来的最终顺序。
7. 对同一个列表分别执行 1000 次 `append` 与 1000 次 `insert(0, x)`，用 `timeit` 比较，用复杂度页解释差距。
8. 构造一个字典，删除一半键后再迭代全部条目，用「删除不缩表」解释为什么迭代代价没有随之减半。
9. 用 `PYTHONHASHSEED=0` 与 `PYTHONHASHSEED=random` 分别启动 Python，打印同一个字符串键字典的迭代顺序，解释差异来源。
10. 定义一个覆盖了 `__eq__` 的类，验证其实例不可哈希；再定义 `__hash__` 让它返回与 `__eq__` 一致的字段哈希，验证能放进字典。
11. 在迭代字典时向它插入键，观察 `RuntimeError`；改成迭代 `d.copy().items()`。
12. 写一个 `match` 语句，对 `(int, int)`、`[head, *tail]`、`{"status": s}` 三种模式分别捕获变量，并加一个守卫。
13. 写一个函数用 `try / except / else / finally` 四段，分别在 `try` 里正常返回与抛异常，观察 `else` 与 `finally` 的执行顺序。
14. 用 `raise ... from ...` 包装一个异常，打印 `__cause__`、`__context__` 与 `__suppress_context__`，再用 `from None` 对比。
15. 把一段 Java 风格的多重载构造函数改写为 Python 的单个带默认参数的 `__init__`，并用仅限关键字参数标出可选参数。

---

> 本章由 Agent 按用户指派产出（`status: seed`），依据 Python 3.15.3 官方文档、PEP 与 CPython 3.15.3 源码整理，待用户审阅后自行调整状态。凡标「CPython 实现细节」处（小整数缓存范围、列表容量增长公式、字典布局与探测序列、集合线性探测步数、元组空闲列表与哈希缓存）均不是语言规范保证；`collections`、`functools`、`itertools` 等标准库容器与工具、生成器与迭代器协议细节、GIL 与并发模型未在本章展开。
