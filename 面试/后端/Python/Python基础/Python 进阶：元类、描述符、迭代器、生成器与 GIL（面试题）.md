---
uid: 2026-12-26-0004
title: Python 进阶：元类、描述符、迭代器、生成器与 GIL（面试题）
type: interview
domain: 面试
stack: python
topic: 语言基础/进阶机制
status: seed
created: 2026-12-26
updated: 2026-12-26
source:
  - "用户指派：根据学习笔记《Python 进阶：元类、描述符、迭代器、生成器与 GIL》生成配套面试题（AGENTS.md §2.3 通道一、§3.5）；实战复盘与答不上来的点由用户后续补充"
  - "https://docs.python.org/3/howto/descriptor.html"
  - "https://docs.python.org/3/glossary.html"
  - "https://peps.python.org/pep-3115/"
  - "https://peps.python.org/pep-0487/"
  - "https://peps.python.org/pep-0380/"
  - "https://docs.python.org/3/howto/free-threading-python.html"
  - "https://docs.python.org/3/whatsnew/3.14.html"
  - "本机实测：Python 3.14.10 标准 GIL 构建，关键结果见配套学习笔记第 13 节"
related:
  - "[[Python 进阶：元类、描述符、迭代器、生成器与 GIL]]"
  - "[[Python 闭包与装饰器（面试题）]]"
  - "[[Python 异步编程与 asyncio（面试题）]]"
  - "[[Java 并发核心机制（面试题）]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Python 进阶：元类、描述符、迭代器、生成器与 GIL]]"
tags:
  - domain/面试
  - stack/python
  - type/interview
  - status/seed
---

# Python 进阶：元类、描述符、迭代器、生成器与 GIL（面试题）

配套学习笔记：[[Python 进阶：元类、描述符、迭代器、生成器与 GIL]]（`后端/Python/Python基础/`）。本篇按学习笔记的章节镜像组织，共 80 题，每题给标准答案与递进追问。基准环境 Python 3.14.10（标准 GIL 构建）。实战复盘与「答不上来的点」由用户后续补充。

## 1 对象模型与属性查找

### Q1 Python 里「一切皆对象」和「类也是对象」是什么意思？

**标准答案**：数字、字符串、函数、类都是对象，都有 `__class__` 与身份；类是 `type` 的实例，`type(Foo) is type`、`type(type) is type`、`type(object) is type` 都为 True（本机实测）。类是对象意味着类可以在运行时被创建、传递、修改，这也是元类存在的前提。

**追问**：`Foo()` 创建实例时调用的是谁的 `__call__`？——`type(Foo).__call__`，也就是元类的 `__call__`；所以元类重写 `__call__` 可以拦截实例化。

### Q2 `obj.x` 在解释器里经历了什么？

**标准答案**：点号运算符调用 `object.__getattribute__(obj, 'x')`，它沿 `type(obj).__mro__` 找名为 `x` 的类属性，再按优先级决定结果：数据描述符最高，其次是实例字典，再是非数据描述符，再是普通类变量；都找不到则抛 `AttributeError`，此时点号运算符会补调 `__getattr__`（如果定义了）。本机用重写 `__getattribute__` 的类验证，每次访问都会经过它。

**追问**：`__getattr__` 和 `__getattribute__` 的区别？——前者只在正常查找失败后被调用，后者拦截每一次访问；直接调用 `obj.__getattribute__('x')` 会绕过 `__getattr__`。

### Q3 属性查找的优先级顺序是什么？

**标准答案**：数据描述符 > 实例字典 > 非数据描述符 > 普通类变量 > `__getattr__`。本机实测：实例字典里同名的 `data` 被数据描述符覆盖，同名的 `nondata` 与 `plain` 则盖过了非数据描述符与类变量。

**追问**：从类上访问 `A.x` 走的是同一套顺序吗？——类似但用 `type.__getattribute__`，没有实例字典这一层；找到描述符时调用 `desc.__get__(None, A)`。

### Q4 什么是 MRO？怎么查？

**标准答案**：方法解析顺序，Python 用 C3 线性化把类的继承层次排成一条线性顺序，保证子类在父类之前、且保持各基类声明的相对顺序。属性查找沿 `cls.__mro__` 进行，`super()` 也按这条顺序取「当前类之后」的那个类。用 `Cls.__mro__` 或 `Cls.mro()` 查看。

**追问**：菱形继承下 `super()` 调的是哪个类？——MRO 里的下一个类，不一定是直接父类；协作多继承要求每个 `super().__init__()` 都被调用。

### Q5 为什么 `property` 能拦截赋值，普通字段不能？

**标准答案**：`property` 是数据描述符，定义了 `__set__`，优先级高于实例字典，所以 `obj.x = v` 会进入它的 `__set__`（本机 `hasattr(type(C.__dict__['prop']), '__set__')` 为 True）。普通字段只是字典里的值，赋值直接写实例字典。

**追问**：只定义了 `__get__` 的 property 还能拦截赋值吗？——不能，它是非数据描述符，赋值会在实例字典里新建一个同名条目把它盖掉；要只读必须定义抛 `AttributeError` 的 `__set__`。

### Q6 `__slots__` 是什么？有什么效果和代价？

**标准答案**：把实例字典换成定长数组，每个槽位是一个 `member_descriptor`（数据描述符）。官方指南列出五个效果：拼错属性名立即报错；配合只读 property 做不可变对象；省内存（64 位 Linux 上两个属性的实例 48 字节对比 152 字节）；属性读取更快；代价是挡住依赖实例字典的工具。

**追问**：`__slots__ = ()` 的类上用 `cached_property` 会怎样？——本机抛 `TypeError: No '__dict__' attribute on ... instance to cache ... property`，因为 `cached_property` 要把结果写进实例字典。

### Q7 描述符放在实例上会生效吗？

**标准答案**：不会。描述符只有作为类变量才会被点号访问触发；放进实例字典的描述符对象只是一个普通值。本机实测实例字典里同名条目根本不会调用其 `__get__`。

**追问**：怎么拿到描述符对象本身而不触发它？——`vars(SomeClass)['x']` 或 `SomeClass.__dict__['x']`，从类字典直接取不经过 `__get__`。

### Q8 `vars(obj)` 和 `obj.__dict__` 的关系？

**标准答案**：`vars(obj)` 默认返回 `obj.__dict__`（不带参数时返回局部变量字典），是查看实例真实存储内容的最直接方式；描述符的 `__get__` / `__set__` 通常就是把数据存在这个字典里，本机 `Account` 实例的字典直接显示 `{'name': 'ann', 'balance': 10}`。

**追问**：所有对象都有 `__dict__` 吗？——没有，定义了 `__slots__` 且不含 `__dict__` 的类没有；内置类型如 `int`、`list` 的实例也没有。

## 2 描述符协议

### Q9 什么是描述符？协议有哪几个方法？

**标准答案**：描述符是定义了 `__get__`、`__set__`、`__delete__` 中任一方法的对象，当它作为类属性被点号访问时会覆盖默认的查找行为。签名是 `__get__(self, obj, type=None)`、`__set__(self, obj, value)`、`__delete__(self, obj)`。

**追问**：描述符在 Python 里为什么重要？——它是 property、方法、静态方法、类方法与 `super()` 背后的机制，理解它就理解了属性访问的大半。

### Q10 数据描述符与非数据描述符的区别？

**标准答案**：定义了 `__set__` 或 `__delete__` 的是数据描述符，只定义 `__get__` 的是非数据描述符。区别在优先级：实例字典里有同名条目时，数据描述符胜出，字典条目胜过非数据描述符。官方指南的总结：数据描述符总是覆盖实例字典，非数据描述符可能被实例字典覆盖。

**追问**：各举一个内置例子。——`property` 是数据描述符；函数、`staticmethod`、`classmethod`、`cached_property` 都是非数据描述符（本机实测 `hasattr(type(d), '__set__')` 为 False）。

### Q11 `__set_name__` 是什么时候被调用的？

**标准答案**：类创建时，`type.__new__` 扫描新类的字典，凡是定义了 `__set_name__` 的属性都以 `(owner, name)` 被调用，让描述符知道自己在哪个类里叫什么名字。PEP 487 规定它在 `__init_subclass__` 之前被调用，所以 `__init_subclass__` 看到的是已初始化的描述符。

**追问**：类创建后再往类上挂描述符会怎样？——不会自动调用，必须手动调用 `__set_name__`，因为通知逻辑只在 `type.__new__` 里。

### Q12 为什么函数从实例访问会变成「绑定方法」？

**标准答案**：函数是非数据描述符，定义了 `__get__`；从实例点号访问时它返回一个绑定方法对象，方法对象存着 `__func__` 与 `__self__`，调用时把 `__self__` 作为第一个参数传入。本机实测 `b.m.__func__ is Builtins.m` 与 `b.m.__self__ is b` 都为 True，这就是 `self` 的来源。

**追问**：从类访问 `Builtins.m` 得到什么？——原函数本身，`__get__(None, cls)` 直接返回自身，所以调用时要手动传实例。

### Q13 `staticmethod` 与 `classmethod` 怎么用描述符实现？

**标准答案**：两者都是非数据描述符。`staticmethod.__get__` 原样返回函数，从类或实例访问都一样；`classmethod.__get__` 返回把类绑定为第一个参数的方法，从实例访问时类取 `type(obj)`。指南里的纯 Python 等价实现分别只有几行。

**追问**：`classmethod` 最常见的用途？——替代构造器，比如 `dict.fromkeys`，子类调用时拿到的是子类自己。

### Q14 `cached_property` 是怎么工作的？

**标准答案**：它是非数据描述符：首次访问时调用函数，把结果写进实例 `__dict__`；之后的访问被实例字典里的同名值接管，不再经过描述符。本机实测 `"cp" in vars(b)` 从 False 变 True，且两次访问是同一个对象。

**追问**：它和 `functools.lru_cache` 的区别？——`cached_property` 按实例缓存、无参数、存在实例上；`lru_cache` 按参数缓存、作用在函数上、跨调用共享。

### Q15 怎么写一个只读的数据描述符？

**标准答案**：同时定义 `__get__` 与 `__set__`，`__set__` 里抛 `AttributeError`。指南指出定义了抛异常的 `__set__` 这个事实本身就足以让它成为数据描述符，从而压过实例字典。

**追问**：和 `property` 不带 setter 有什么区别？——效果相同，`property` 就是这么实现的；自己写描述符的好处是可以把逻辑复用到多个属性上。

### Q16 描述符的 `__get__` 为什么要判断 `obj is None`？

**标准答案**：从类访问时 `__get__(None, cls)` 被调用，惯例是返回描述符自身；从实例访问时才返回计算结果。这样 `Account.name` 拿到描述符对象，`account.name` 拿到值，`__set_name__` 记录的名字等元信息才可被检查。

**追问**：不判断会怎样？——从类访问时会在 `None` 上取属性而报 `AttributeError`，比如 `obj.__dict__` 直接失败。

## 3 标准库里的描述符与实战

### Q17 用描述符实现一个类型校验字段，怎么写？

**标准答案**：定义 `Typed(expected)`，`__set_name__` 记录属性名，`__set__` 检查 `isinstance(value, expected)` 不通过就抛 `TypeError`，通过则写进 `obj.__dict__[name]`；`__get__` 从实例字典读，`obj is None` 时返回自身。类体里写 `name = Typed(str)`、`balance = Typed(int)`。

**追问**：数据存在哪里？——实例字典，描述符只守门；这样 `vars(obj)` 仍然能看到真实数据，序列化与调试不受影响。

### Q18 ORM 框架里的字段是怎么用描述符实现的？

**标准答案**：字段对象在类体里作为类变量，`__set_name__` 时拿到表名与字段名，预先生成查询与更新语句；`__get__` 时按主键查库并缓存，`__set__` 时标记脏或直接更新。指南的简化例子里 `Movie.director` 直接读出拼好的 SQL `SELECT director FROM Movies WHERE title=?;`。

**追问**：懒加载和脏检查分别靠什么实现？——懒加载：`__get__` 先查实例字典里的缓存，没有才查库；脏检查：`__set__` 比较新旧值并记录到实例的待更新集合。

### Q19 Django 的 `Model` 为什么用元类而不是描述符？

**标准答案**：两者都用。字段本身是描述符，负责实例级别的读写；元类负责类级别的加工：收集字段、校验字段名、设置 `_meta`、处理继承来的字段、把 `objects = Manager()` 挂上去。描述符管「实例属性怎么访问」，元类管「类长什么样」。

**追问**：能不能不用元类做到？——收集字段可以用 `__init_subclass__`（PEP 487 就是为这类需求设计的），Django 早于 PEP 487 且有自己的历史包袱；新库应优先 `__init_subclass__`。

### Q20 `functools.cached_property` 和 `@property` 加缓存怎么选？

**标准答案**：`cached_property` 只算一次、结果存在实例字典、不能带参数、实例不可散列也能用（早期版本依赖 `__dict__`）；手写 `@property` 可以控制缓存键、失效与线程安全。两者都不保证多线程下只计算一次。

**追问**：多线程下 `cached_property` 会重复计算吗？——会，两个线程可能同时发现未缓存而各算一次，最后以写入顺序为准；需要严格一次要加锁。

### Q21 `super()` 为什么也和描述符有关？

**标准答案**：指南把 `super()` 列为基于描述符协议的工具：`super(A, obj).m` 沿 `obj.__class__.__mro__` 找到 `A` 之后紧随的基类 `B`，然后返回 `B.__dict__['m'].__get__(obj, A)`，即把方法绑定到当前实例而不是 `B` 的实例。这就是协作多继承里 `super().__init__()` 能按 MRO 链传递的原理。

**追问**：`super()` 在类体方法里不带参数是怎么知道当前类与实例的？——编译器通过 `__class__` 单元格与第一个参数自动填充，所以 `super()` 必须在类体定义的方法里用。

### Q22 描述符与装饰器有什么区别？

**标准答案**：装饰器是「接收函数或类、返回新对象的函数」，作用于定义期；描述符是「定义了 `__get__` 等方法的对象」，作用于属性访问期。`property` 既是描述符类又常以装饰器语法使用；`functools` 的 `lru_cache` 是装饰器，返回的包装对象本身也可以是描述符（方法上的 `lru_cache` 要处理绑定）。

**追问**：`cached_property` 是装饰器还是描述符？——都是：以装饰器语法应用，返回的 `cached_property` 对象是描述符。

### Q23 描述符的性能开销大吗？

**标准答案**：数据描述符在每次访问时多一次方法调用（`__get__` / `__set__`），`property` 与 `__slots__` 的成员描述符是 C 实现，开销小；纯 Python 描述符每次访问是一次 Python 层的函数调用。指南给出的 `__slots__` 数据是属性读取快 35%（Python 3.10 苹果 M1），说明 C 层描述符比字典访问还快。

**追问**：ORM 字段访问慢是描述符的锅吗？——主要不是，慢在懒加载触发的数据库查询；描述符本身只是函数调用。

### Q24 `__slots__` 与 `__dict__`、`__weakref__` 的关系？

**标准答案**：定义 `__slots__` 后实例默认没有 `__dict__` 与 `__weakref__`，除非把这两个名字放进 `__slots__`。子类如果没定义 `__slots__`，子类实例又会重新有 `__dict__`，省内存效果随之消失。

**追问**：`__slots__` 能和多重继承一起用吗？——受限：多个带非空 `__slots__` 的基类通常不能同时继承，因为槽位布局冲突；实际多重继承时最多一个基类有非空槽位。

## 4 元类与类创建

### Q25 什么是元类？

**标准答案**：类的类。默认元类是 `type`，任何类都是 `type` 的实例；通过 `class Foo(Base, metaclass=Meta)` 指定 `type` 的子类作为元类，就能介入类的创建过程。PEP 3115 确立了这套语法与 `__prepare__` 机制。

**追问**：`type` 本身是什么的实例？——`type(type) is type`，它是自指的。

### Q26 `class` 语句执行时发生了什么？

**标准答案**：五步：确定元类（显式指定或各基类元类中最派生的）；调用 `Meta.__prepare__(name, bases, **kwds)` 得到命名空间；执行类体，赋值写进该命名空间；类体结束后以 `(name, bases, namespace, **kwds)` 调用 `Meta.__new__` 创建类，`type.__new__` 内部再调用各描述符的 `__set_name__` 与父类的 `__init_subclass__`；最后调用 `Meta.__init__`。本机打印各阶段顺序与此一致。

**追问**：`__prepare__` 为什么在类体之前？——PEP 3115 的动机是让元类在成员定义顺序丢失前介入（ORM 等场景），以及往类体注入只在定义期有效的名字。

### Q27 `__prepare__` 返回什么？必须是字典吗？

**标准答案**：返回一个「字典类对象」作为类体的命名空间，可以是普通字典、`dict` 子类或任何自定义映射；PEP 3115 说明它不需要支持完整字典接口，最小只需能存取值。它通常实现为类方法，因为调用时类本身还不存在。

**追问**：Python 3.7 之后普通字典已经保序，`__prepare__` 还有用吗？——保序不再是理由，剩下的用途是注入定义期名字或拦截类体赋值。

### Q28 元类里 `__new__` 和 `__init__` 各做什么？

**标准答案**：`__new__` 负责创建类对象，通常在这里修改命名空间、改基类、加属性后再调用 `super().__new__`；`__init__` 在类已存在后做收尾，签名相同。大多数元类只重写 `__new__`，文档也推荐如此；只有 `__init__` 的元类遇到类定义的关键字参数会报错（PEP 487 说明新实现里 `type.__init__` 忽略关键字，而 `__init_subclass__` 负责消费它们）。

**追问**：`__call__` 呢？——它管的是「调用类」也就是实例化，重写它可以拦截 `Foo()`，本机 `NoInstance` 元类用它让类不可实例化。

### Q29 什么是元类冲突？怎么避免？

**标准答案**：两个基类带有不同且无继承关系的元类时，子类无法同时满足两者，解释器抛 `TypeError: metaclass conflict: the metaclass of a derived class must be a (non-strict) subclass of the metaclasses of all its bases`（本机实测）。解决要么手动写一个同时继承两个元类的组合元类，要么把其中一方的元类用法换成 `__init_subclass__` 或类装饰器。

**追问**：PEP 487 怎么降低这种风险？——把「类创建后初始化」与「描述符初始化」两类需求从元类挪到普通钩子，库作者不必为了这两件事引入元类。

### Q30 不用 `class` 语句怎么创建类？

**标准答案**：`type(name, bases, namespace)` 三参数调用，或 `types.new_class(name, bases, kwds, exec_body)`；后者会正确执行 `__prepare__` 与元类协议，前者等价于 `metaclass(name, bases, ns)`。本机用 `types.new_class` 建出的类同样经过自定义元类的三个阶段。

**追问**：`namedtuple`、`dataclass` 是怎么建类的？——`namedtuple` 用模板代码 `exec` 动态建类；`dataclass` 是类装饰器，在已创建的类上加工，不走元类。

### Q31 `class` 语句里的 `metaclass=Meta, foo=1` 这些关键字参数去哪了？

**标准答案**：`metaclass` 被解释器取走，其余关键字传给 `__prepare__`、`__new__`、`__init__`，最终由 `__init_subclass__` 消费；没人消费的关键字会在 `object.__init_subclass__` 处抛 `TypeError`。PEP 487 的 `Quest(QuestBase, swallow="african")` 例子演示了这条链。

**追问**：多个 `__init_subclass__` 怎么分摊关键字？——按 MRO 各取所需，用 `**kwargs` 把剩下的传给 `super().__init_subclass__(**kwargs)`。

### Q32 元类能继承吗？

**标准答案**：能。`class Sub(Base)` 不指定 `metaclass` 时，子类的元类是基类元类中「最派生」的那个，所以 `Base` 用了 `Meta`，`Sub` 也自动用 `Meta`，`type(Sub) is Meta`。本机 `Registry` 的子类 `CsvPlugin` 同样经过 `OrderedMeta`。

**追问**：两个基类元类有继承关系时选哪个？——选子元类，即最派生的那个；只有互不相关时才冲突。

## 5 元类的替代与标准库元类

### Q33 `__init_subclass__` 是什么？和元类比有什么优势？

**标准答案**：在父类上定义的方法，每当子类被创建时在**父类**上被调用（隐式类方法），接收类定义里的关键字参数。PEP 487 的定位是「更简单的类创建自定义方式」：它用普通方法继承替代元类，不需要理解类型系统就能用，而且不会导致元类冲突。

**追问**：它在定义它的类本身上调用吗？——不调用，只对严格子类触发；PEP 487 明确拒绝了「在类自身上也调用」的方案。

### Q34 用 `__init_subclass__` 实现插件注册表怎么写？

**标准答案**：

```python
class PluginBase:
    subclasses = []
    def __init_subclass__(cls, **kwargs):
        super().__init_subclass__(**kwargs)
        cls.subclasses.append(cls)
```

任何子类定义时自动进入列表，PEP 487 把它列为首个用例。带路由参数的版本用关键字：`class OrderHandler(Handler, route="/orders")`，本机实测注册表为 `{'/orders': <class OrderHandler>}`。

**追问**：忘记调 `super().__init_subclass__()` 会怎样？——多继承链上更远的父类收不到通知；如果还有关键字参数没被消费，`object` 的空实现会抛 `TypeError`。

### Q35 `__class_getitem__` 是做什么的？

**标准答案**：处理 `Cls[int]` 这种下标语法，返回一个对象（通常是 `types.GenericAlias`），用于泛型别名。本机 `Box[int]` 返回 `__main__.Box[int]`，类型是 `GenericAlias`。`list[int]`、`dict[str, int]` 就是靠它在运行时可用。

**追问**：它和 PEP 560、PEP 695 有什么关系？——PEP 560 引入 `__class_getitem__` 与 `__mro_entries__` 让自定义类支持下标；PEP 695（3.12）给出 `class Box[T]` 的原生泛型语法。

### Q36 类装饰器能替代元类吗？

**标准答案**：类装饰器接收刚创建的类、返回类（通常是同一个），适合「类创建之后」的加工：加方法、注册、校验。PEP 3115 就指出类装饰器能接管元类的大部分后处理工作。它不能介入类体执行之前，也不能改变类的元类。

**追问**：`@dataclass` 是元类还是类装饰器？——类装饰器，所以 `type(Foo)` 仍是 `type`，也不会与父类的元类冲突。

### Q37 什么时候必须用元类？

**标准答案**：三类场景：要在类体执行**之前**介入（注入名字、改命名空间、保留声明顺序）；要改变类的**本质行为**（拦截实例化、按值查找成员、禁止子类化）；要控制 `isinstance` / `issubclass` 的语义。其余需求优先 `__init_subclass__`、`__set_name__`、类装饰器。

**追问**：单例能用元类做吗？——能，重写 `__call__` 缓存实例；但模块级单例或容器管理的作用域通常更简单。

### Q38 `abc.ABCMeta` 做了什么？

**标准答案**：`ABCMeta` 让带 `@abstractmethod` 的类不能被实例化（本机 `Shape()` 抛 `TypeError: Can't instantiate abstract class Shape without an implementation for abstract method 'area'`），并支持 `register()` 注册虚拟子类：被注册的类及其后代被 `issubclass()` 认作子类，但注册方不出现在它们的 MRO 里，也继承不到任何实现。

**追问**：虚拟子类有什么用？——给已有类补接口归属，让 `isinstance(x, Shape)` 对 Duck Typing 的类也成立，而不改它的继承树。

### Q39 `enum` 的元类做了什么？

**标准答案**：`EnumType` 是 `Enum` 的元类。它的 `__call__` 既能按值查找已有成员（`Color(1) is Color.RED`）又能用函数式 API 创建新枚举类；`__setattr__` 阻止重新赋值成员（本机 `cannot reassign member 'RED'`）；`__iter__` 按定义顺序返回成员；有成员的枚举不能被扩展（本机 `<enum 'More'> cannot extend <enum 'Color'>`）。

**追问**：枚举成员为什么是单例？——`EnumType.__call__` 按值查找时直接返回已有成员，不会新建对象。

### Q40 `ABCMeta` 与 `EnumType` 的元类冲突怎么解决？

**标准答案**：`Enum` 本身用的是 `EnumType`，不能再指定 `ABCMeta`；需要抽象方法约束时，用 `Enum` 的 `type=` 参数或 `enum` 模块提供的 mixin 机制，或直接在枚举方法里手动检查。这是 PEP 487 所说「元类无法自动组合」的具体体现。

**追问**：一般怎么组合两个元类？——手写 `class Combined(MetaA, MetaB): pass` 并确保两者的 `__new__` / `__init__` 都用 `super()` 协作调用。

## 6 迭代器

### Q41 迭代器协议是什么？

**标准答案**：迭代器实现 `__iter__` 与 `__next__`：`__next__` 返回下一个值，没有更多值时抛 `StopIteration`（之后继续抛）；`__iter__` 返回迭代器自身。可迭代对象只需 `__iter__` 返回一个迭代器。`for` 循环先调 `iter()` 再反复调 `__next__`，捕获 `StopIteration` 退出。

**追问**：`StopIteration` 之后迭代器还能复活吗？——不能，耗尽后 `__next__` 一直抛 `StopIteration`；本机 `list(c)` 第二次得到空列表。

### Q42 可迭代对象与迭代器的区别？

**标准答案**：可迭代对象能产生迭代器，迭代器是本身可迭代的一次性游标。列表可迭代但不是迭代器：`iter(lst) is lst` 为 False，返回独立的 `list_iterator`；文件对象与生成器是自身的迭代器：`iter(f) is f` 为 True。

**追问**：把文件对象当可迭代对象 `for line in f` 两次会怎样？——第二次读不到内容，因为文件游标已经在末尾，它是自身的迭代器。

### Q43 `iter()` 的双参数形式是做什么的？

**标准答案**：`iter(callable, sentinel)` 反复调用 `callable`，直到返回值等于 `sentinel` 时抛 `StopIteration`。适合把「读一行直到空串」这类过程包装成迭代器，比如 `iter(lambda: f.readline(), '')`。

**追问**：它和单参数形式的区别？——单参数调用对象的 `__iter__`；双参数完全不涉及 `__iter__`，只依赖可调用对象与哨兵值。

### Q44 迭代时修改容器会怎样？

**标准答案**：dict 与 set 在迭代时检查大小变化，抛 `RuntimeError: dictionary changed size during iteration`（本机实测）；list 迭代器不检查，删除元素后紧随其后的那个元素被跳过（本机 `[1, 2, 4]`）。安全做法是迭代副本或用推导式生成新容器。

**追问**：Java 怎么处理？——集合迭代器 fail-fast，抛 `ConcurrentModificationException`；Python 只对 dict / set 给出保证，list 静默出错。

### Q45 怎么写一个自定义迭代器？

**标准答案**：

```python
class Countdown:
    def __init__(self, n): self.n = n
    def __iter__(self): return self
    def __next__(self):
        if self.n <= 0: raise StopIteration
        self.n -= 1
        return self.n + 1
```

本机 `list(Countdown(3))` 得到 `[3, 2, 1]`。更常见的做法是把可迭代对象与迭代器拆开：`__iter__` 返回一个新的迭代器对象，这样对象可以重复遍历。

**追问**：为什么推荐拆开？——合一的写法只能遍历一次，拆开后 `list(obj)` 可以反复调用。

### Q46 `collections.abc` 里的 `Iterable` 与 `Iterator` 有什么用？

**标准答案**：`Iterable` 只要求 `__iter__`；`Iterator` 继承 `Iterable` 并提供 `__next__` 的抽象，还实现了 `__iter__` 返回自身。继承它们可以让 `isinstance` 检查成立、少写一个 `__iter__`，也能获得一些混入方法。

**追问**：`isinstance(x, Iterator)` 检查的是什么？——`__iter__` 与 `__next__` 两个方法是否存在（通过 `__subclasshook__`），不需要真的继承。

### Q47 迭代器的常见坑有哪些？

**标准答案**：一次性（zip、map、生成器遍历后为空）；惰性导致异常延迟到迭代时才抛；多个迭代器共享底层容器时互相干扰；迭代中修改容器；大迭代器被 `list()` 一次性展开导致内存暴涨。

**追问**：`zip` 为什么会「吃掉」列表？——`zip(l1, l2)` 返回迭代器，遍历的是列表的迭代器，列表本身不变；但 `zip` 对象耗尽后再遍历就是空的。

### Q48 `reversed()`、`enumerate()`、`zip()` 返回的是什么？

**标准答案**：都是迭代器对象（`list_reverseiterator`、`enumerate`、`zip`），惰性产生值。`reversed()` 要求对象支持 `__reversed__` 或是序列；`enumerate` 给每个元素配上计数；`zip` 并行遍历多个可迭代对象，最短的耗尽时停止（3.14 的 `zip(strict=True)` 要求等长）。

**追问**：`zip(strict=True)` 是哪个版本加的？——Python 3.10（PEP 618），不等长时抛 `ValueError`。

## 7 生成器

### Q49 什么是生成器？生成器函数与生成器迭代器有什么区别？

**标准答案**：生成器函数是包含 `yield` 的函数，调用它返回一个生成器迭代器而不执行函数体；生成器迭代器是实现了迭代器协议、每次 `yield` 暂停并保存执行状态（局部变量与未完成的 `try`）的对象。生成器表达式也返回生成器迭代器。

**追问**：调用生成器函数时会执行函数体吗？——不会，本机 `gen()` 后状态是 `GEN_CREATED`，第一次 `next()` 才打印「函数体开始执行」。

### Q50 `yield` 挂起时保存了什么？

**标准答案**：当前帧的全部局部变量、求值栈、指令位置、未完成的 `try` / `finally` / `with` 块，以及生成器的状态（创建、挂起、运行、关闭）。恢复时从中断处继续，就像函数从未返回过。

**追问**：这和闭包保存变量有什么区别？——闭包保存的是外层函数的自由变量，生成器保存的是整个执行帧，连执行到哪一条指令都记着。

### Q51 `send()` 是怎么用的？为什么要先「预激」？

**标准答案**：`gen.send(v)` 把 `v` 作为当前暂停的 `yield` 表达式的值送入生成器，并返回下一个 `yield` 的值或抛 `StopIteration`。刚创建的生成器停在函数开头，没有任何 `yield` 表达式可以接收值，所以只能 `send(None)`，发其他值抛 `TypeError: can't send non-None value to a just-started generator`（本机实测）；先 `next()` 一次走到第一个 `yield` 叫预激。

**追问**：`next(g)` 等价于什么？——`g.send(None)`。

### Q52 生成器的 `return` 有什么用？

**标准答案**：`return x` 在生成器里等价于 `raise StopIteration(x)`，值挂在 `StopIteration.value` 上，`for` 循环会忽略它，`yield from` 会把它作为表达式的值。PEP 380 把这个机制标准化，用于子生成器向委托方返回结果。

**追问**：生成器内部能捕获自己的 `StopIteration` 吗？——不能，PEP 380 说明返回时抛出的 `StopIteration` 不能被生成器内部的 `except` 捕获。

### Q53 `close()` 和 `throw()` 各做什么？

**标准答案**：`close()` 在生成器暂停处抛 `GeneratorExit`，让它执行清理（`finally`、`with`）后退出，之后状态为 `GEN_CLOSED`（本机实测）；生成器捕获 `GeneratorExit` 后只能重新抛出或正常退出，再 `yield` 会抛 `RuntimeError`。`throw(exc)` 在暂停处抛入指定异常，返回下一个 `yield` 的值或抛 `StopIteration`；旧的三参数形式已弃用。

**追问**：生成器被垃圾回收时会发生什么？——解释器调用 `close()`，所以 `finally` 块会在对象销毁时执行。

### Q54 `yield from` 的完整语义是什么？

**标准答案**：PEP 380：子迭代器产出的值直接给调用方；调用方 `send()` 的值直接传给子迭代器；抛入的异常转给子迭代器的 `throw()`；`GeneratorExit` 或 `close()` 会调用子迭代器的 `close()`；表达式的值是子迭代器结束时 `StopIteration` 的第一个参数。本机 `yield from inner()` 后外层拿到 `'INNER_DONE'`。

**追问**：没有 `yield from` 时怎么写？——`for v in sub: yield v` 只能转发值，`send` / `throw` / `close` 的转发要手写一大段容易出错的代码，PEP 380 正是为了消除它。

### Q55 生成器为什么省内存？

**标准答案**：它只保存「如何产生下一个值」的帧，不保存全部结果。本机 100 万个平方数的列表占 8.1 MB，生成器表达式只有 208 字节；无限序列只能用生成器表示，配合 `itertools.islice` 取前若干项。

**追问**：省内存的代价是什么？——不能随机访问、只能遍历一次、每次 `next` 有函数调用开销、元素必须按顺序消费。

### Q56 生成器表达式和列表推导式怎么选？

**标准答案**：需要多次遍历、索引、`len`，或结果较小时用列表推导式；数据量大、只需遍历一次、或要表示无限序列时用生成器表达式。`sum`、`max`、`any` 这类聚合函数吃生成器最合适。

**追问**：`sum([x * x for x in range(10)])` 和 `sum(x * x for x in range(10))` 有区别吗？——结果相同，前者先建完整列表，后者边算边加；大列表时后者省内存且通常更快。

## 8 yield from、协程演进与字节码

### Q57 生成器是怎么一步步演变成协程的？

**标准答案**：PEP 255（2.2）引入简单生成器；PEP 342（2.5）加入 `send` / `throw` / `close`，生成器可以双向通信；PEP 380（3.3）用 `yield from` 解决委托；PEP 492（3.5）引入 `async def` 与 `await`，把「用生成器写协程」升级成原生语法；PEP 525（3.6）加入异步生成器。早期 asyncio 的协程就是 `yield from` 写的。

**追问**：`await` 和 `yield from` 的区别？——`await` 只接受 awaitable，由事件循环驱动；`yield from` 面向任意迭代器，由调用方 `next` / `send` 驱动。两者都把控制权交给被委托方，但语义与限制不同。

### Q58 `for x in it` 编译成什么字节码？

**标准答案**：`GET_ITER` 调 `iter(it)`，然后 `FOR_ITER` 循环：每次调 `__next__`，捕获 `StopIteration` 跳到 `END_FOR`，正常取到值就 `STORE_FAST` 并在循环末尾 `JUMP_BACKWARD` 回到 `FOR_ITER`。本机 3.14 的反汇编与此一致。

**追问**：`JUMP_BACKWARD` 除了循环还有什么意义？——它是解释器的检查点之一，线程在这里检查是否需要让出 GIL，第 9 章的丢失更新实验与它直接相关。

### Q59 怎么判断一个函数是不是生成器函数？

**标准答案**：看代码对象的标志位：`func.__code__.co_flags & inspect.CO_GENERATOR` 为 True（本机实测）；或用 `inspect.isgeneratorfunction(func)`。异步生成器与协程函数各有对应的标志与 `inspect` 函数。

**追问**：解释器怎么用这个标志？——调用函数时如果带 `CO_GENERATOR`，直接创建生成器对象而不执行函数体。

### Q60 生成器能作为普通函数的替代吗？

**标准答案**：要看是否需要「多次返回」。生成器每次 `yield` 返回一个值并保留状态，适合流式产出、管道式处理（`yield from` 串联多个阶段）、按需消费大数据；一次性计算并返回单个结果的任务用普通函数更直接。

**追问**：生成器可以做管道吗？——可以，每级是一个生成器，上一级 `yield from` 或 `for` 下一级，数据边产生边处理，中间不落完整列表。

### Q61 `itertools` 里常用的生成器工具有哪些？

**标准答案**：`islice` 取前若干项，`count` 无限计数，`cycle` 循环，`repeat` 重复，`chain` 串联多个可迭代对象，`zip_longest` 按最长对齐，`groupby` 分组，`accumulate` 累加，`product` / `permutations` / `combinations` 笛卡尔积与组合。它们都返回迭代器，惰性求值。

**追问**：`groupby` 有什么坑？——只把**连续**相等的元素分到一组，输入必须先按同一个键排序。

### Q62 生成器里能用 `with` 和 `try/finally` 吗？

**标准答案**：能。挂起时未完成的 `try` 与 `with` 块会被保留，`close()` 触发 `GeneratorExit` 时 `finally` 与 `__exit__` 会执行，常用来保证文件或连接在生成器被丢弃时释放。

**追问**：在 `finally` 里 `yield` 会怎样？——`GeneratorExit` 抛入后再 `yield` 会抛 `RuntimeError: generator ignored GeneratorExit`，这是 PEP 380 为了保证关闭语义规定的。

### Q63 `yield` 和 `yield from` 能在同一个生成器里混用吗？

**标准答案**：能。`yield from` 只是把一段委托整体当作一个表达式，外层生成器仍可在前后自由 `yield`；混合使用时 `send` / `throw` 只会作用于当前暂停位置所在的那一层。

**追问**：向混用的生成器 `send` 一个值，值去哪了？——去当前暂停的那个 `yield` 表达式：若停在外层 `yield` 就给外层，若停在 `yield from` 里就转发给子生成器。

### Q64 协程、线程、生成器三者的关系？

**标准答案**：生成器是「可暂停的函数」，协程是「可暂停并让出给调度器的函数」，asyncio 的协程用 `await` 让出，由事件循环在同一线程内切换；线程由操作系统调度、抢占式切换。三者都能实现并发，协程与生成器是协作式、单线程内切换，线程可以真正并行（受 GIL 限制）。

**追问**：什么时候用生成器而不是协程？——不需要事件循环、只是想分批产出数据时用生成器；需要等待 I/O 并让调度器切换任务时用协程。

## 9 GIL 原理与实测

### Q65 什么是 GIL？它保护什么？

**标准答案**：全局解释器锁，CPython 用来保证同一时刻只有一个线程执行 Python 字节码。它让对象模型（包括 `dict` 等关键内置类型）对并发访问隐式安全，核心是保护引用计数：引用计数的增减不是原子的，多线程同时修改会导致对象提前释放或泄漏。代价是牺牲多核并行。

**追问**：GIL 是 Python 语言的规范吗？——不是，是 CPython 实现的细节；Jython、IronPython 没有 GIL，PyPy 也有自己的实现方式。

### Q66 GIL 什么时候会被释放？

**标准答案**：I/O 操作时总是释放；一些扩展模块在压缩、哈希等计算密集任务中释放，比如 NumPy、zlib、hashlib；此外每隔 `sys.getswitchinterval()`（默认 5 毫秒）解释器会在检查点检查是否有线程在等待，有就让出。本机 3.14 的切换间隔是 0.005 秒。

**追问**：解释器的「检查点」在哪？——回边（`JUMP_BACKWARD`）、函数调用等 eval breaker 位置；纯直线代码没有检查点就不会被打断。

### Q67 多线程对 CPU 密集任务有用吗？

**标准答案**：对纯 Python 代码基本没用。本机 60 万以内质数计数分 4 片：单线程 2.50 秒，`ThreadPoolExecutor(4)` 2.56 秒（0.98x），`ProcessPoolExecutor(4)` 0.75 秒（3.31x）。四个线程争抢同一把 GIL，还多了切换开销；多进程各有独立的解释器与 GIL，才能并行。

**追问**：什么情况下多线程能加速 CPU 密集？——重活在释放 GIL 的扩展里（NumPy 矩阵乘法等），或运行在自由线程构建上。

### Q68 多线程对 IO 密集任务有用吗？

**标准答案**：有用。本机四个各 0.3 秒的 `sleep`：顺序 1.20 秒，`ThreadPoolExecutor(4)` 0.30 秒，`asyncio.gather` 0.30 秒，加速比分别 3.98x 与 3.99x。等待期间 GIL 被释放，线程的等待可以重叠；asyncio 在单线程里切换协程，同样重叠。

**追问**：那为什么还要 asyncio？——连接数成千上万时线程的栈内存与上下文切换开销大，协程更轻；而且协程的单线程模型天然避免了很多竞态。

### Q69 `x += 1` 是原子的吗？

**标准答案**：不是。官方词汇表明确：Python 不保证高级语句是原子的，`x += 1` 由多条字节码组成。本机实测：8 线程各加 100000 次，读改写之间有 `sleep(0)` 切换点时结果只有 104141（期望 800000），加锁后 800000；而纯 `counter += 1` 没有切换点时结果恰好是 800000。

**追问**：既然纯 `+= 1` 没丢更新，能依赖它吗？——不能。GIL 的切换时机是实现细节，不同版本、不同字节码序列、自由线程构建下都会变；官方说原子性只在有文档保证的地方成立，共享可变状态一律加锁。

### Q70 怎么判断当前 Python 是否带 GIL？

**标准答案**：`sys._is_gil_enabled()` 返回运行时 GIL 是否启用（本机 True）；`sysconfig.get_config_var("Py_GIL_DISABLED")` 返回构建是否支持自由线程（本机 0）；`python -VV` 与 `sys.version` 里是否有「free-threading build」。自由线程构建还可用 `-X gil=0` 或 `PYTHON_GIL=0` 在运行时关闭 GIL。

**追问**：自由线程构建里 GIL 会自动重新启用吗？——会，导入未标记支持自由线程的 C 扩展时 GIL 自动重新启用并打印警告。

### Q71 Python 3.13 之后的自由线程是怎么回事？

**标准答案**：PEP 703 实现了「多个线程可以在同一个解释器内同时运行 Python 字节码」的自由线程构建，3.13 以实验性构建发布，3.14 起「不再实验性，正式支持但仍可选」（PEP 779 第二阶段）；是否成为默认或唯一构建尚未决定。本机 3.14.10 是标准构建，仍带 GIL。

**追问**：自由线程的代价？——3.14 对单线程代码的性能惩罚约 5% 到 10%，指南给出的整体开销范围是 macOS aarch64 约 1% 到 x86-64 Linux 约 8%；内存占用更高；很多第三方扩展尚未兼容。

### Q72 自由线程下线程安全的规则变了吗？

**标准答案**：变了。没有 GIL 后共享可变状态必须显式加锁；内置 `dict`、`list`、`set` 用内部锁防止并发修改造成的损坏，行为与 GIL 构建相近，但官方建议用 `threading.Lock` 等同步原语而不是依赖内部锁；「从多个线程并发访问同一个迭代器对象通常不是线程安全的，可能看到重复或丢失的元素」。

**追问**：`x += 1` 在自由线程下会怎样？——没有任何保护，丢失更新会稳定出现，必须用锁或原子操作。

## 10 GIL 应对、演进与工程实践

### Q73 CPU 密集任务在 Python 里怎么并行？

**标准答案**：多进程（`multiprocessing`、`ProcessPoolExecutor`），每个进程有独立解释器与 GIL；把重活交给释放 GIL 的扩展（NumPy、zlib）；或使用 3.14 起正式支持的自由线程构建。本机多进程 4 片达到 3.31x。

**追问**：多进程的代价？——进程启动、数据序列化（pickle）与跨进程传输开销；任务粒度太小就不划算。

### Q74 Python 3.14 把多进程默认启动方式改成了什么？有什么影响？

**标准答案**：macOS 以外的 Unix 平台上 `forkserver` 取代 `fork` 成为默认（本机实测触发）。`forkserver` 子进程会重新导入主模块，脚本必须写 `if __name__ == "__main__":`，否则抛 `RuntimeError: An attempt has been made to start a new process before the current process has finished its bootstrapping phase`；任务函数与参数必须可 pickle。

**追问**：为什么要改？——`fork` 在多线程进程里只复制调用线程，却继承所有锁状态，容易死锁；`forkserver` 从干净的状态派生，更安全。

### Q75 子解释器是什么？和多进程比有什么优势？

**标准答案**：同一进程内运行多个相互隔离的解释器，3.14 通过 PEP 734 的 `concurrent.interpreters` 进入标准库。官方说明它「有进程的隔离性与线程的效率」：解释器间从 3.12 起充分隔离可以并行，省掉了进程创建与跨进程通信的开销。限制是启动未优化、每个解释器内存偏多、跨解释器共享对象的方式很少、许多第三方扩展尚不兼容。

**追问**：它和 GIL 的关系？——3.12（PEP 684）起每个解释器有自己的 GIL，多个解释器可以真正并行。

### Q76 怎么在 IO 密集场景里选多线程还是 asyncio？

**标准答案**：连接数少、逻辑简单、调用的库是阻塞的，用多线程；连接数成千上万、需要取消与超时、库提供异步接口，用 asyncio。本机 4 个 sleep 的实验两者打平，差别在可伸缩性与编程模型。第三方库只有阻塞接口时，可以用 `asyncio.to_thread` 包一层。

**追问**：在 asyncio 里调用阻塞函数会怎样？——阻塞整个事件循环，所有任务都停住；必须用 `to_thread` 或进程池。

### Q77 `threading.Lock` 和 `queue.Queue` 怎么选？

**标准答案**：保护一小段共享状态的读写用 `Lock`；在生产者与消费者之间传递数据用 `Queue`，它内部已经加锁并提供阻塞语义，省去手写条件变量。锁粒度要小，不要在持锁时做 I/O。

**追问**：`RLock` 和 `Lock` 的区别？——`RLock` 可被同一线程多次获取，适合递归或多个方法互相调用的场景；`Lock` 不可重入，重复获取会死锁。

### Q78 描述符、元类、生成器这些「高级特性」在业务代码里该用多少？

**标准答案**：按需。描述符适合框架级的字段校验与 ORM；元类大多数场景可被 `__init_subclass__` 与类装饰器替代；生成器适合流式处理大数据与管道。业务代码里每一处高级特性都应该能回答「它解决了哪个普通写法解决不了的问题」。

**追问**：怎么判断框架代码里的元类是否必要？——看它是否需要在类体执行之前介入，或改变类的本质行为（拦截实例化、按值查找）；否则可以迁移到 `__init_subclass__`。

### Q79 多线程读同一个迭代器安全吗？

**标准答案**：不安全。自由线程指南明确「从多个线程并发访问同一个迭代器对象通常不是线程安全的，可能看到重复或丢失的元素」；在 GIL 构建下 `next()` 本身受 GIL 保护不会崩溃，但多个线程会抢到不确定的元素序列，业务逻辑仍然是错的。需要并行消费时应加锁或用 `queue.Queue` 分发。

**追问**：`itertools.islice` 能用于多线程分片吗？——不能，它仍是同一个底层迭代器上的游标，多线程调用同样竞争。

### Q80 用三句话概括 Python 进阶这四个主题的关系，并各说一个常见坑。

**标准答案**：描述符定义了 `obj.x` 的查找规则，坑是把描述符放实例上或误以为非数据描述符能拦截赋值；元类编排类的创建，坑是元类冲突与滥用，大多数需求可用 `__init_subclass__` 替代；迭代器与生成器用协议实现惰性序列，坑是一次性、迭代中修改容器、忘记预激就 `send`；GIL 决定线程只能轮流执行字节码，坑是误以为 `+= 1` 安全、误以为多线程能加速纯 Python 的 CPU 密集任务。

**追问**：怎么验证这些结论？——写小实验：用 `vars()` 看实例字典，用重写 `__getattribute__` 的类跟踪查找，用 `inspect.getgeneratorstate` 看生成器状态，用 `ThreadPoolExecutor` 与 `ProcessPoolExecutor` 对比计时，本机数据见配套学习笔记第 13 节。

## 实战复盘

（由用户补充：每场面试后把答不上来的点、被追问到的细节、实际项目里踩过的坑写在这里。）
