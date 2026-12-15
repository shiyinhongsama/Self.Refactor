---
uid: 2026-12-15-0002
title: Python 闭包与装饰器（面试题）
type: interview
domain: 面试
stack: python
topic: 语言基础/闭包与装饰器
status: seed
created: 2026-12-15
updated: 2026-12-15
source:
  - 用户指派：根据学习笔记《Python 闭包与装饰器》（后端/Python/Python基础/）生成面试题与标准答案，按 AGENTS.md §2.3 通道一、§3.5 目录镜像规则产出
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
  - "[[Python 闭包与装饰器]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Python 闭包与装饰器]]"
tags:
  - domain/面试
  - stack/python
  - type/interview
  - status/seed
---

# Python 闭包与装饰器（面试题）

配套学习笔记：[[Python 闭包与装饰器]]（covers 关系：本篇 → 学习笔记）。

使用方式：先脱稿回答，再对照标准答案；代码题先预测输出，再写最小程序验证。题目按学习笔记章节组织，追问用于模拟连环深入。「实战复盘」段由本人在真实面试后补充。答案以 Python 3.15 文档（3.15.3）为准，凡属实现细节或本机实测的地方单独标注。

## 1 装饰器的机制

**Q1. 一句话说清 `@decorator` 做了什么。它等价于哪行代码？**

标准答案：装饰器是定义时求值的语法糖。语言参考：「装饰器表达式在函数定义时、在包含函数定义的作用域里求值。结果必须是可调用对象，它以函数对象为唯一参数被调用。返回值绑定到函数名，而不是函数对象。」所以 `@decorator def f(): ...` 等价于先 `def f()`，再 `f = decorator(f)`——区别只是原来的函数对象不会临时绑定到名字 `f` 上。

追问：装饰器返回 `None` 会怎样？——名字 `f` 被绑定到 `None`，之后 `f()` 抛 `TypeError: 'NoneType' object is not callable`。规范要求装饰器「必须返回一个对象」吗？不要求「必须返回」，但返回值就是新绑定；想保持原函数就 `return func`。

**Q2. 装饰器什么时候执行？导入模块时会执行吗？**

标准答案：在 `def` 语句执行时立即执行，不是在调用被装饰函数时。模块被导入的那一刻，模块顶层所有 `def` 语句依次执行，装饰器也就全部跑完。这就是为什么注册型装饰器（路由表、插件发现）在导入后立刻可用，也是为什么装饰器里不该放重活——重活应放进包装函数，在真正调用时才做。

追问：怎么验证？——在装饰器里和包装函数里分别 `print`，只 `import` 不调用，会看到装饰器那行打印而包装函数那行不打印。

**Q3. 多个装饰器叠加，应用顺序是什么？为什么这样设计？**

标准答案：自下而上（离 `def` 最近的先应用），等价于 `func = dec2(dec1(func))`。PEP 318 给的理由：「这与函数应用的通常顺序一致。数学里函数复合 (g ∘ f)(x) 写作 g(f(x))；Python 里 `@g @f def foo()` 翻译为 `foo = g(f(foo))`。」调用时则自外向内：最外层包装函数先执行，再调用内层，最后到原函数。

追问：`@a @b @c def f` 调用 `f()` 时执行顺序？——`a` 的包装逻辑、`b` 的包装逻辑、`c` 的包装逻辑、原函数，然后逐层返回。

**Q4. `@decorator(arg)` 又是怎么回事？**

标准答案：装饰器表达式可以是一个调用。PEP 318：「`@` 后面的部分可以看作一个表达式……这个表达式返回什么，就用什么去调用函数」，`@decomaker(argA, argB) def func` 等价于 `func = decomaker(argA, argB, ...)(func)`。所以「带参数的装饰器」本质是一个返回装饰器的函数（装饰器工厂），参数在第一层就被捕获进闭包。

追问：那 `@decomaker` 不带括号呢？——`decomaker` 本身被当成装饰器，它收到的是函数而不是参数；如果 `decomaker` 的第一层期望的是参数，行为就会错乱（本机实测抛 `TypeError`）。

**Q5. 装饰器这个名字和设计模式里的 Decorator 是一回事吗？和 Java 的注解呢？**

标准答案：都不是一回事。PEP 318 专门说明：「有人抱怨这个名字与 GoF 书里的用法不一致。『装饰器』这个名字大概更多来自编译器领域——遍历语法树并添加注解。」与 Java 注解只是形似：PEP 318 选 `@` 的理由之一是「Java 1.5 的注解也用 `@`，注解与 Python 装饰器相似」，但 Guido 在同一 PEP 里被引用说：「Java 的 `@` 用于不改变语义的属性。但 Python 的动态特性使它的语法元素从不与其它语言的类似构造完全同义。」Java 注解是元数据，由编译器、注解处理器或反射读取；Python 装饰器是一个运行时被调用的可调用对象，它的返回值直接替换原对象。

追问：Python 装饰器更接近 Java 里的什么？——手写包装器加动态代理的组合：不改原代码，给方法套一层行为，也就是最朴素的 AOP。

**Q6. 3.9 之前装饰器表达式有什么限制？**

标准答案：语言参考的版本注记：「3.9 起，函数可以被任意合法的赋值表达式装饰。之前文法要严格得多；详见 PEP 614。」类装饰器同样在 3.9 放宽。PEP 318 原文也说「装饰器语句在能接受什么方面是受限的——任意表达式不行」，这是 2.4 时的状态。

## 2 闭包

**Q7. 什么是闭包？Python 里它靠什么实现？**

标准答案：闭包是「嵌套函数可以访问外围函数的局部变量」这件事的产物。语言参考的「程序员注意」：「函数是一等对象。在函数定义内执行的 `def` 语句定义了一个局部函数，它可以被返回或传递。嵌套函数中使用的自由变量可以访问包含该 `def` 的函数的局部变量。」实现上，`function.__closure__` 是「`None`，或者一组 cell 对象组成的元组，这些 cell 保存了函数代码对象 `co_freevars` 属性所列名字的绑定。cell 对象有 `cell_contents` 属性，可以读取也可以设置」。内层函数「记住」的不是值而是作用域——每次调用外围函数都产生新的 cell。

追问：怎么从外面看到闭包里的值？——`f.__code__.co_freevars` 列出自由变量名，`f.__closure__[i].cell_contents` 读对应的值。

**Q8. 闭包里要修改外围变量，为什么要 `nonlocal`？**

标准答案：因为「块内任何位置有绑定操作，这个名字在块内就是局部的」。内层函数里写 `count += 1` 是绑定操作，`count` 会被当成内层的局部变量，于是在赋值前读取它抛 `UnboundLocalError`。`nonlocal count` 让名字「指向最近的包围函数作用域里先前已绑定的变量」，编译期就会检查——名字在任何包围函数作用域里都不存在时抛 `SyntaxError`。

追问：不声明 `nonlocal` 也能「修改」吗？——能，只要不重新绑定：对外围的可变对象做原地修改（`lst.append`、`d[k] = v`）不需要 `nonlocal`，因为那不是对名字的绑定。

**Q9. 循环里定义的闭包为什么都看到最后一个值？**

标准答案：FAQ：「`x` 不是 lambda 的局部变量，而是定义在外围作用域里，它在 lambda 被调用时被访问，而不是在定义时。」循环结束时 `x` 的值是最后一轮的值，所有闭包共享同一个 cell。修法是用默认参数在定义时捕获：`lambda n=x: n**2`，因为默认参数在函数定义时求值。

追问：这对装饰器工厂有什么影响？——在循环里批量生成装饰器时，如果装饰器直接捕获循环变量（如标签、路径前缀），所有装饰器都会看到最后一轮的值；同样要用默认参数 `tag=tag` 捕获。

**Q10. 两次调用同一个外围函数，得到的闭包共享状态吗？**

标准答案：不共享。每次调用外围函数都创建一个新的局部作用域与新的 cell，所以两个计数器闭包各数各的。这与「默认参数只求值一次」形成对照：默认参数在定义时创建一次、所有调用共享，闭包在调用时创建、每次独立。

## 3 `functools.wraps` 与元数据

**Q11. 为什么需要 `functools.wraps`？不加会丢什么？**

标准答案：装饰器把名字绑定到包装函数上，于是 `__name__`、`__qualname__`、`__doc__`、`__module__`、注解、`__dict__` 里的自定义属性全变成包装函数的。`functools` 文档：「如果包装函数没有被更新，返回函数的元数据反映的将是包装函数的定义而不是原函数的定义，这通常没什么帮助。」`wraps` 的文档示例里，不加 `wraps` 时名字是 `'wrapper'`，原函数的文档字符串丢失。实际后果：日志与调试输出全是 `wrapper`，`help()` 不可用，按名字注册的路由表会撞名。

追问：只影响调试吗？——不止。任何依赖 `__name__`、`__doc__`、`__wrapped__` 的框架或工具（文档生成、序列化按名查找、依赖注入按参数名注入）都会出错。

**Q12. `wraps` 具体复制了哪些东西？**

标准答案：`wraps` 是「把 `update_wrapper()` 当作函数装饰器来调用的便捷函数」。`update_wrapper` 做两类事：直接赋值 `WRAPPER_ASSIGNMENTS` 列出的属性——3.15 文档列出 `__module__`、`__name__`、`__qualname__`、`__annotations__`、`__type_params__`（3.12 起复制）、`__doc__`；更新 `WRAPPER_UPDATES` 列出的属性——默认是 `__dict__`，把原函数 `__dict__` 的内容合并进包装函数，自定义属性得以保留。此外「自动给包装函数添加一个 `__wrapped__` 属性，指向被包装的函数」。被包装对象缺少某个属性时忽略；包装函数本身缺少 `updated` 列出的属性时仍抛 `AttributeError`。

追问：`WRAPPER_ASSIGNMENTS` 的具体内容是固定的吗？——以运行时常量为准。本机 3.14 的 `functools.WRAPPER_ASSIGNMENTS` 列的是 `__annotate__` 而不是 `__annotations__`，与 3.15 文档的列表措辞不同。

**Q13. `__wrapped__` 有什么用？**

标准答案：文档：「为了内省和其它用途（例如绕过 `@lru_cache` 这样的缓存装饰器），这个函数自动给包装函数添加一个 `__wrapped__` 属性，指向被包装的函数。」两个直接用途：一是 `inspect.signature()` 默认顺着它找原函数，`help()` 与文档工具因此显示原签名；二是可以 `func.__wrapped__(...)` 直接调用原函数，跳过缓存、跳过计时、跳过重试。3.4 起「`__wrapped__` 总是指向被包装的函数，即使那个函数自己也定义了 `__wrapped__`」。

追问：`signature()` 怎么关掉这个行为？——`inspect.signature(f, follow_wrapped=False)`，「得到该可调用对象自身的签名（不会用 `callable.__wrapped__` 来解包被装饰的可调用对象）」，`follow_wrapped` 参数 3.5 加入。

**Q14. 加了 `wraps` 之后，包装函数的签名真的变成原函数的了吗？**

标准答案：没有。`wraps` 只复制元数据，不复制 `__code__`、`__defaults__`、`__kwdefaults__`；包装函数实际接受的仍是 `*args, **kwargs`。本机实测：加了 `wraps` 后 `signature(f)` 显示 `(name: str) -> str`，但 `signature(f, follow_wrapped=False)` 显示 `(*args, **kwargs) -> str`。如果装饰器改写了调用约定（强制关键字参数、吞掉某个参数），`wraps` 会让内省结果与真实行为不一致，这时应自定义 `__wrapped__` 或不要用 `wraps`。

**Q15. 用类实现装饰器时怎么复制元数据？**

标准答案：在 `__init__` 里调 `functools.update_wrapper(self, func)`。文档明确 `update_wrapper()`「也可以用于函数以外的可调用对象」；`wraps` 只是给「定义包装函数」用的便捷形式。本机实测：`CountCalls` 实例装饰后 `say.__name__` 是 `'say'`，状态 `say.count` 可以直接读取。

```python
class CountCalls:
    def __init__(self, func):
        functools.update_wrapper(self, func)
        self.func = func
        self.count = 0
    def __call__(self, *args, **kwargs):
        self.count += 1
        return self.func(*args, **kwargs)
```

## 4 带参数的装饰器

**Q16. 写一个带参数的装饰器，并说明每一层在什么时候执行。**

标准答案：三层嵌套。第一层接收参数、返回装饰器，在定义时被调用一次（`@repeat(times=3)` 里的 `repeat(times=3)`）；第二层接收函数、返回包装函数，也在定义时被调用一次；第三层是包装函数，每次调用被装饰函数时执行。参数在第一层被捕获进闭包，成为第二、三层的自由变量。

```python
def repeat(times):
    def decorator(func):                 # 定义时
        @wraps(func)
        def wrapper(*args, **kwargs):    # 调用时
            for _ in range(times):
                result = func(*args, **kwargs)
            return result
        return wrapper
    return decorator
```

追问：等价形式是什么？——`greet = repeat(times=3)(greet)`，与第 1.1 节 `func = decomaker(argA, argB)(func)` 同构。

**Q17. `@repeat` 和 `@repeat()` 有什么区别？**

标准答案：`@repeat` 把 `repeat` 本身当装饰器，它收到的是函数；`@repeat()` 先调用 `repeat()` 得到装饰器，再把函数交给它。对「第一层期望参数」的工厂来说，`@repeat` 会让 `times` 收到函数、返回内层 `decorator`，名字被绑定到错误的层，调用时出错（本机 3.14 实测抛 `TypeError`）。对无参装饰器来说，`@timer()` 则会因为缺参数在定义时立即报错。

追问：能写一个两种用法都支持的装饰器吗？——能，检查第一个位置参数是不是可调用对象。但这会让签名含糊、内省失真，更推荐统一写法：需要参数就带括号，不需要就不带。

**Q18. 带参数的装饰器怎么保留被装饰函数的元数据？**

标准答案：`@wraps(func)` 加在第三层包装函数上，与无参装饰器完全一样；参数不影响元数据复制。本机实测 `@repeat(times=3)` 装饰后 `greet.__name__` 仍是 `'greet'`。

## 5 类装饰器与用类实现的装饰器

**Q19. 类装饰器是什么时候引入的？它和元类有什么区别？**

标准答案：PEP 3129，Python 3.0。语言参考：「类也可以被装饰：与装饰函数一样，`@f1(arg) @f2 class Foo` 大致等价于 `Foo = f1(arg)(f2(Foo))`。装饰器表达式的求值规则与函数装饰器相同，结果绑定到类名。」与元类的关键差别，PEP 3129 原话：「元类会被继承，而类装饰器不会，这让元类不适合某些只针对单个类的用途。」动机则是「用元类表达类装饰器类似的功能，结果通常令人不快、实现非常脆弱」。

追问：`dataclass`、`total_ordering` 是类装饰器吗？——`functools.total_ordering`（3.2）是：给只定义了 `__lt__` / `__le__` / `__gt__` / `__ge__` 之一的类补齐其余比较方法，「该类还应该提供 `__eq__()`」。文档提醒代价：「以更慢的执行和更复杂的栈追踪为代价」，且「不会尝试覆盖类或其父类中已声明的方法」。

**Q20. 用类实现装饰器相比闭包有什么好处？**

标准答案：类实现把状态放在实例属性上，可以随时读取、重置、继承；闭包把状态藏在 cell 里（或挂在包装函数属性上），接口不够显式。两者能力相同，都是「返回一个可调用对象」。选择依据：状态简单且只在一处使用时用闭包；状态需要被外部观察或需要多个方法（`reset()`、`stats()`）时用类。类实现记得 `update_wrapper(self, func)`。

追问：类实例为什么能当装饰器返回值？——因为规范只要求「结果必须是可调用对象」，而实现 `__call__` 的实例是可调用对象。

**Q21. 写一个注册子类的类装饰器，并说明它比元类合适在哪。**

标准答案：

```python
registry = {}

def register(cls):
    registry[cls.__name__] = cls
    return cls

@register
class FileStorage: pass
```

它只在被装饰的类上生效，不会随继承传播到子类；元类会被所有子类继承，只想登记某一个类时反而要额外排除。注册型装饰器原样返回类，不改变行为，这正是 PEP 318 说的「函数并没有在通常意义上被『包装』」。

**Q22. 类装饰器能不能修改类的方法？**

标准答案：能。装饰器拿到的是完整的类对象，可以在返回前给它增删属性、替换方法、包装指定方法，或者返回一个全新的类。PEP 3129 的语义只有一条：返回值绑定到类名。要注意的是文档对 `total_ordering` 的提醒——不要覆盖类或其父类里已声明的方法，否则会悄悄改变用户显式写下的行为。

## 6 方法上的装饰器与描述符

**Q23. 装饰器放在类的方法上时，`self` 是怎么传进去的？**

标准答案：通过描述符协议。数据模型：「描述符是具有『绑定行为』的对象属性，其属性访问被描述符协议的方法覆盖：`__get__()`、`__set__()`、`__delete__()`。」实例绑定时 `a.x` 被转换为 `type(a).__dict__['x'].__get__(a, type(a))`，类绑定时 `A.x` 被转换为 `A.__dict__['x'].__get__(None, A)`。普通函数实现了 `__get__`，所以通过实例访问时得到绑定方法，「调用 `x.f(1)` 等价于调用 `C.f(x, 1)`」——`self` 就是这么进去的。装饰器包装的是类体里的那个函数，绑定发生在之后的属性访问时。

追问：装饰器需要关心 `self` 吗？——用 `*args, **kwargs` 透传时不需要，`self` 会作为第一个位置参数自然流过。

**Q24. 数据描述符与非数据描述符的区别？为什么实例能覆盖方法却不能覆盖 `property`？**

标准答案：「定义了 `__set__()` 和/或 `__delete__()` 的是数据描述符；两者都不定义的是非数据描述符。数据描述符总是覆盖实例字典里的重新定义；非数据描述符可以被实例覆盖。」然后是两句结论：「Python 方法（包括用 `@staticmethod` 与 `@classmethod` 装饰的方法）实现为非数据描述符，因此实例可以重定义并覆盖方法。」「`@property` 装饰器实现为数据描述符，因此实例不能覆盖属性的行为。」本机实测：给实例赋值 `t.from_fahrenheit = lambda f: ...` 能遮住类方法，而 `t.celsius = 20` 走的是 property 的 setter，不是实例字典。

**Q25. `@staticmethod` 和 `@classmethod` 的区别？哪个更像 Java 的静态方法？**

标准答案：`@staticmethod`：「静态方法不接收隐式的第一个参数」，「可以在类上调用，也可以在实例上调用」，文档明说「Python 的静态方法与 Java 或 C++ 中的类似」。`@classmethod`：「类方法接收类作为隐式的第一个参数，就像实例方法接收实例一样」，「可以在类上调用，也可以在实例上调用，实例被忽略，只取它的类。如果通过派生类调用，派生类对象作为隐式第一个参数传入」，文档明说「类方法不同于 C++ 或 Java 的静态方法」。

追问：`classmethod` 的典型用途？——`staticmethod` 文档说它是「对创建备选类构造器有用的变体」：`@classmethod def from_fahrenheit(cls, f): return cls(...)`，子类调用时拿到子类实例，写死类名做不到这一点。

**Q26. `@property` 的 setter 是怎么接上去的？**

标准答案：属性对象「有 `getter`、`setter`、`deleter` 方法可用作装饰器，创建一个副本并把对应的访问函数设为被装饰的函数」。写法是在类里再定义同名方法并加 `@x.setter`；文档提醒「务必让附加的函数与原属性同名（这里是 `x`）」。`@property` 本身「把方法变成同名只读属性的 getter」，并且「如果没有给出 `doc`，属性会复制 `fget` 的文档字符串」。

**Q27. 自定义装饰器与 `@classmethod` 叠加时，顺序怎么定？**

标准答案：规则只有一条——每个装饰器接收它下面那个装饰器的返回值。`@classmethod` 写在上面（最后应用）时，自定义装饰器拿到的是普通函数，包装后再被包成类方法，可行；写在下面时，自定义装饰器拿到的是 `classmethod` 对象，包装函数去调用它时失败（本机 3.14 实测 `'classmethod' object is not callable`）。标准库对同类规则有明文：`functools.singledispatchmethod` 与 `@classmethod` 等叠加时「必须是最外层的装饰器」。

```python
class Label:
    @classmethod        # 正确：最外层
    @shout
    def a(cls): return "a"
```

**Q28. `@classmethod` 能叠在 `@property` 上面吗？**

标准答案：文档：「3.11 起弃用、3.13 起移除：类方法不能再包装 `property()` 等描述符。」但本机 3.14.10 实测 `@classmethod @property` 仍能通过定义并返回绑定方法——文档与实测不一致，以文档为准：不要依赖这种写法。3.9 时 `classmethod` 曾被放宽为可以包装 `property()` 等描述符，3.10 起类方法与静态方法对象继承方法属性并带 `__wrapped__`，随后又在 3.11 弃用、3.13 移除。

**Q29. 类里的 `__dict__` 里存的是 `classmethod` 对象还是绑定方法？**

标准答案：原始对象。`Temperature.__dict__["from_fahrenheit"]` 的类型是 `classmethod`，没有 `__self__`；通过类访问 `Temperature.from_fahrenheit` 才得到绑定方法，`__self__ is Temperature`。数据模型：「当类属性引用会得到类方法对象时，它被转换成实例方法对象，其 `__self__` 属性是该类。当它会得到静态方法对象时，它被转换成被静态方法对象包装的对象。」`staticmethod` 对象「也是可调用的」，所以 `Temperature.__dict__["is_freezing"](1)` 能直接调用。

## 7 `functools` 里的装饰器

**Q30. `@cache` 和 `@lru_cache` 的关系与区别？**

标准答案：`@cache`（3.9）「返回与 `lru_cache(maxsize=None)` 相同的东西，为函数参数创建一个薄薄的字典查找包装。因为从不需要淘汰旧值，它比带大小限制的 `@lru_cache` 更小更快」。`@lru_cache(maxsize=128, typed=False)`（3.2）「用一个记忆化可调用对象包装函数，最多保存 `maxsize` 最近调用」，`maxsize=None` 时「LRU 功能被关闭，缓存可以无限增长」。所以要上限用 `lru_cache`，不要上限用 `cache`。

追问：`typed=True` 是什么？——「不同类型的函数参数会分开缓存」；且「类型特异性只作用于函数的直接参数而不是其内容」：`Decimal(42)` 与 `Fraction(42)` 是不同的调用，而 `('answer', Decimal(42))` 与 `('answer', Fraction(42))` 被视为等价。

**Q31. `lru_cache` 对参数有什么要求？`f(a=1, b=2)` 和 `f(b=2, a=1)` 共享缓存吗？**

标准答案：「由于用字典缓存结果，函数的位置参数与关键字参数必须可哈希」——传列表抛 `TypeError`。「不同的参数模式可能被视为不同的调用、占不同的缓存条目。例如 `f(a=1, b=2)` 与 `f(b=2, a=1)` 关键字参数顺序不同，可能有两个缓存条目」——本机 3.14 实测确实各占一条（两次调用 `misses=2`）。

**Q32. `lru_cache` 是线程安全的吗？能保证函数只执行一次吗？**

标准答案：「缓存是线程安全的，被包装的函数可以在多个线程中使用。这意味着底层数据结构在并发更新期间保持一致。」但不保证只执行一次：「如果另一个线程在首次调用完成并缓存之前又发起了一次调用，被包装的函数有可能被调用多次」，因为「函数调用期间不持有锁」。

追问：想要「同一个参数只算一次」怎么办？——`lru_cache` 不提供这个保证；需要在被缓存函数内部自行加锁，或者换成在调用侧做单飞（single-flight）。

**Q33. `lru_cache` 包装后的函数多了哪些东西？怎么绕过缓存？**

标准答案：`cache_info()` 返回具名元组 `CacheInfo(hits, misses, maxsize, currsize)`；`cache_clear()` 清空；`cache_parameters()` 返回 `maxsize` 与 `typed`（3.9）；「原始底层函数可以通过 `__wrapped__` 属性访问，用于内省、绕过缓存或用不同缓存重新包装」——`f.__wrapped__(x)` 直接调用原函数。

**Q34. 能给实例方法加 `@lru_cache` 吗？有什么副作用？**

标准答案：能，但「如果缓存的是方法，`self` 实例参数会包含在缓存里」——不同实例即使属性相同也占不同条目，而且「缓存会持有参数与返回值的引用，直到它们老化出缓存或缓存被清除」，实例会被缓存字典长期引用，延迟回收。文档指向 FAQ「如何缓存方法调用」并建议：属性实际不可变、只是算一次的场景，用 `@cached_property`。

**Q35. 什么样的函数不该缓存？**

标准答案：文档：「LRU 缓存只应用于想复用先前计算值的场合。因此缓存有副作用的函数、每次调用需要创建不同可变对象的函数（如生成器与异步函数）、或 `time()`、`random()` 这类不纯函数，都没有意义。」简言之：结果只依赖参数、且结果可以被安全共享时才缓存。

**Q36. `@cached_property` 和 `@property` 加 `@lru_cache` 有什么区别？**

标准答案：`@cached_property`（3.8）「把类的方法转换成一个属性，其值计算一次后，作为普通属性缓存在实例的生命周期内」。机制与 `property` 不同：「常规属性在未定义 setter 时阻止写入；`cached_property` 允许写入」；「只在查找时、且只有当同名属性不存在时才运行；运行时把结果写入同名属性」；「删除该属性可以清掉缓存值」。三条限制：「不防止多线程下的竞态：getter 可能在同一实例上运行多次」（3.12 前有一个按属性而非按实例的锁，3.12 起移除）；「会干扰 PEP 412 键共享字典的工作，实例字典可能比通常占更多空间」；「要求每个实例的 `__dict__` 是可变映射」，不适用于元类与定义了 `__slots__` 却没包含 `__dict__` 的类。文档给的替代：「如果没有可变映射或希望键共享省空间，可以把 `@property` 叠在 `@lru_cache` 上达到类似效果」。

**Q37. `@singledispatch` 按什么分派？没注册的类型怎么办？**

标准答案：「把一个函数转换成单分派泛型函数。注意分派发生在第一个参数的类型上。」用 `register()` 注册实现，可以当装饰器用；「对带类型注解的函数，装饰器会自动推断第一个参数的类型」（3.7 起），支持 `typing.Union`（3.11 起）。「对某个类型没有注册实现时，沿其方法解析顺序查找更通用的实现。用 `@singledispatch` 装饰的原函数注册在基类 `object` 上，找不到更好的实现时使用它。」注册到抽象基类时，「基类的虚子类会被分派到该实现」。`dispatch(type)` 查看会选哪个实现，`registry` 是全部实现的只读表。

追问：`register()` 返回什么？——「返回未装饰的函数。这使得装饰器叠加、pickling 以及为每个变体独立编写单元测试成为可能」。

**Q38. `@singledispatchmethod` 和 `@singledispatch` 的区别？**

标准答案：`@singledispatchmethod`（3.8）「把一个方法转换成单分派泛型函数」，「分派发生在第一个非 `self`、非 `cls` 参数的类型上」；「与 `@classmethod` 等其它装饰器嵌套时，必须是最外层的装饰器」；3.15 起支持非描述符的可调用对象。

**Q39. 标准库有现成的弃用装饰器吗？**

标准答案：有。`@warnings.deprecated(message, category=DeprecationWarning, stacklevel=1)`，3.13 起（PEP 702）：「对函数，警告在调用时发出；对类，在实例化与创建子类时发出」；消息保存在 `__deprecated__` 属性上；静态类型检查器也会对使用处给出诊断。手写版本的核心是 `warnings.warn(msg, DeprecationWarning, stacklevel=2)`，文档解释 `stacklevel=2`「使警告指向 `deprecated_api` 的调用方，而不是 `deprecated_api` 自身的源码处」。`DeprecationWarning` 默认被忽略，「除非由 `__main__` 中的代码触发」。

## 8 模式与陷阱

**Q40. 计时装饰器为什么用 `try/finally`？**

标准答案：为了让异常路径也能记录耗时。`finally` 里的代码在 `try` 块因异常退出时也会执行；配合 `return func(...)` 放在 `try` 里，正常路径返回值照常传出，异常路径先打印耗时再把异常抛给调用方。

```python
def timer(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        try:
            return func(*args, **kwargs)
        finally:
            print(f"{func.__name__} 耗时 {time.perf_counter() - start:.6f}s")
    return wrapper
```

**Q41. 写一个重试装饰器，哪些细节最容易写错？**

标准答案：三个细节。一是只捕获预期的异常类型，其它异常直接穿透；二是最后一次失败要 `raise` 而不是吞掉，否则调用方拿到 `None`；三是用 `wraps` 保留元数据。本机实测：失败两次、第三次成功的函数，调用后 `attempts == 3`，返回值正确。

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
                        raise
                    time.sleep(delay)
        return wrapper
    return decorator
```

**Q42. 装饰器一定要包装函数吗？**

标准答案：不一定。PEP 318 的第一个例子 `onexit` 把函数注册到 `atexit` 后「原样返回」，并特别注明「这个函数并没有在通常意义上被『包装』」。注册型装饰器（命令表、路由、事件订阅）都是「只登记、不改变行为」，不需要定义包装函数，也就不需要 `wraps`。

**Q43. 装饰器最常见的三个 bug 是什么？**

标准答案：一是包装函数忘记 `return func(*args, **kwargs)`——原函数照常执行，调用方却拿到 `None`；二是忘记 `@wraps`——名字、文档、签名全丢，日志里全是 `wrapper`；三是把带参装饰器写成不带括号（或反过来）——定义时就绑定到了错误的层。

追问：还有一个隐蔽的？——在循环里生成装饰器并直接捕获循环变量，所有装饰器看到最后一轮的值；用默认参数 `tag=tag` 捕获修复。

**Q44. 装饰器里适合放哪些逻辑，不适合放哪些？**

标准答案：适合放「对调用透明」的横切逻辑——计时、日志、重试、缓存、权限检查、参数校验，这些都可以用 `*args, **kwargs` 透传并 `return` 结果。不适合放定义时的重活（读配置、连数据库）——那会在导入时执行；也不适合改变函数语义却不更新元数据的逻辑——`wraps` 会让内省说谎。

## 9 版本坐标

**Q45. 本章涉及的语法和装饰器分别在哪个版本？**

标准答案：

| 特性 | 版本 | 依据 |
|---|---|---|
| 函数 / 方法装饰器 `@` | 2.4 | PEP 318 |
| 类装饰器 | 3.0 | PEP 3129 |
| `@lru_cache` | 3.2（3.3 加 `typed`，3.8 加无括号用法，3.9 加 `cache_parameters()`） | `functools` 文档 |
| `@total_ordering` | 3.2 | `functools` 文档 |
| `@singledispatch` | 3.4（3.7 `register()` 支持注解，3.11 支持 `Union`） | `functools` 文档 |
| 装饰器表达式放宽为任意赋值表达式 | 3.9 | PEP 614 |
| `@cache` | 3.9 | `functools` 文档 |
| `@cached_property` | 3.8（3.12 移除内部锁） | `functools` 文档 |
| `@singledispatchmethod` | 3.8（3.15 支持非描述符可调用对象） | `functools` 文档 |
| `@classmethod` / `@staticmethod` 继承方法属性、带 `__wrapped__` | 3.10 | 内建函数文档 |
| `@classmethod` 包装描述符弃用 | 3.11 弃用，3.13 移除 | 内建函数文档 |
| `update_wrapper` 复制 `__type_params__` | 3.12 | `functools` 文档 |
| `@warnings.deprecated` | 3.13 | PEP 702 |

**Q46. 3.12、3.13、3.14、3.15 各有一条与装饰器相关的变化，分别是什么？**

标准答案：3.12——`cached_property` 移除了未公开的按属性锁，getter 在多线程下可能执行多次；`update_wrapper` 默认复制 `__type_params__`。3.13——`classmethod` 不再能包装 `property()` 等描述符；`@warnings.deprecated` 加入。3.14——`inspect.signature()` 加了 `annotation_format` 参数；本机 3.14 的 `WRAPPER_ASSIGNMENTS` 含 `__annotate__`。3.15——`singledispatchmethod` 支持非描述符可调用对象；`warnings.catch_warnings()` 记录的对象多了 `module` 属性。

**Q47. 面试官问「装饰器和 Java 注解的区别」，怎么用三句话说清？**

标准答案：第一句：Python 装饰器是一个在定义时被调用的可调用对象，返回值直接替换原函数；第二句：Java 注解是不改变语义的元数据，由编译器、注解处理器或反射读取，本身不执行；第三句：两者都用 `@`，PEP 318 也承认借鉴了 Java 的记号，但 Guido 明确说 Python 的动态特性让它的语法元素「从不与其它语言的类似构造完全同义」。如果对方追问 AOP，补一句：装饰器是最朴素的 AOP——不改原代码，给函数套一层行为。

## 实战复盘

> 本段由本人在真实面试后补充：记录被问到的题目、当时答不上来的点、以及需要回到学习笔记补强的位置。

（暂无。）
