---
uid: 2026-12-30-0002
title: Pydantic 核心机制：数据模型、类型校验、序列化与自定义验证器（面试题）
type: interview
domain: 面试
stack: pydantic
topic: 数据建模与校验/模型与序列化
status: seed
created: 2026-12-30
updated: 2026-12-30
source:
  - "用户指派：根据《Pydantic 核心机制：数据模型、类型校验、序列化与自定义验证器》编写配套题。依据 Pydantic 2.14.4 文档、源码及学习笔记中的试算草稿与校验对照实验。"
  - "https://github.com/pydantic/pydantic/releases/tag/v2.14.4"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/models.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/fields.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/validators.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/serialization.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/strict_mode.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/alias.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/json.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/json_schema.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/type_adapter.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/unions.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/errors/errors.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/internals/architecture.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/migration.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/pydantic/main.py"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/pydantic/config.py"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/pydantic/functional_validators.py"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/pydantic/type_adapter.py"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/pydantic-core/src/validators/model.rs"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/pydantic-core/src/validators/function.rs"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/fastapi/routing.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/fastapi/_compat/v2.py"
  - "https://json-schema.org/draft/2020-12/json-schema-validation"
  - "https://python-jsonschema.readthedocs.io/en/stable/validate/"
  - "https://github.com/OWASP/CheatSheetSeries/blob/b6f92c7b16e6ed56c9ea3c337bd9e686e1161042/cheatsheets/Authorization_Cheat_Sheet.md"
related:
  - "[[Pydantic 核心机制：数据模型、类型校验、序列化与自定义验证器]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Pydantic 核心机制：数据模型、类型校验、序列化与自定义验证器]]"
tags:
  - domain/面试
  - stack/pydantic
  - type/interview
  - status/seed
---

# Pydantic 核心机制：数据模型、类型校验、序列化与自定义验证器（面试题）

> 对应 [[Pydantic 核心机制：数据模型、类型校验、序列化与自定义验证器]]。以 Pydantic 2.14.4 和 pydantic-core 2.50.5 为准。工单 17 的试算草稿中，A 行 1,800 分，B 行 1,200 分，总额 3,000 分。

## 1 模型定义与运行机制

### Q1 已经写了 Python 类型注解，使用 `BaseModel` 还增加了什么？

**标准答案**：普通注解表达类型信息，并不因一次函数调用就自动把外部字典校验成业务对象。Pydantic 收集字段、约束、配置和回调，构建运行时校验与序列化规则，还能生成 JSON Schema。构造成功时得到的是按本次规则处理后的值。

**追问**：实例里的 `code='B'` 能证明发送方原来就写了大写 B 吗？——不能。`before` 验证器把带空白的小写也转成了 B。若要审计原始表示，不能只保存规范化结果。

### Q2 Pydantic v2 的 Python 包和 Rust 核心如何分工？

**标准答案**：Python 层分析模型类并构建 Core Schema，`pydantic-core` 根据它执行核心校验和序列化。常规模型完成构建后，校验器与序列化器可以重复使用；自定义 Python 回调仍然是实际执行路径的一部分。

**追问**：为什么 `Draft` 的最外层规则是 `function-after` 而不是单纯的 `model`？——因为完整模型外面还包着整单校验函数。内层构造成功后，外层才能检查重复行与合计。

### Q3 `model_fields`、`model_fields_set` 和 `model_json_schema()` 分别描述谁？

**标准答案**：类上的 `model_fields` 描述有哪些字段及其元数据；实例上的 `model_fields_set` 记录哪些字段被显式设置；类方法 `model_json_schema()` 导出所选模式的结构描述。第一项和第三项都不记录某一次请求的具体金额。

**追问**：类已经声明 `note`，为什么它不在初次草稿的 `model_fields_set` 里？——请求没有提供这个键，实例的 `None` 来自默认值。

### Q4 怎样分别限制每笔退款金额、明细数量和整单金额？

**标准答案**：用 `Annotated[int, Field(strict=True, gt=0, le=100_000)]` 复用金额约束，给 `tuple[Line, ...]` 设置长度上下界，再用模型 `after` 比较行金额之和与总额。元素约束、容器约束和整单关系分别作用于不同对象。

**追问**：两个金额相同但行号不同的行是否重复？——本例按规范化后的行号去重，金额相同本身不是重复条件。反过来，同一行号的两笔不同金额也必须拒绝。

### Q5 外部模型配置了 `extra='forbid'`，为什么子对象仍可能接受额外字段？

**标准答案**：嵌套模型有自己的配置边界。仅由外层引用，并不会继承外层的未知字段策略。本例 `Draft` 和 `Line` 共同继承 `Record`，两层才都应用了 `forbid`。默认 `ignore` 丢弃未知输入，`allow` 可以保留额外数据。

**追问**：怎样证明内外层都真的拒绝？——分别在草稿根部和 `lines[0]` 中多放一个字段，检查是否分别得到根下的键路径和带有行索引的 `extra_forbidden`。

## 2 输入模式与字段约束

### Q6 收到原始 JSON、已解码字典和一组文本表单值，分别怎样校验？

**标准答案**：原始 JSON 文本或字节可以用 `model_validate_json()`；Python 字典用 `model_validate()`；由字符串键和值组成的映射可以用 `model_validate_strings()`。先确定调用点拿到的数据形态，再判断转换规则。

**追问**：从对象属性读取可以用什么方式？——在相应入口启用 `from_attributes`。这是数据读取方式，不会替调用方确认对象的权限和新鲜度。

### Q7 为什么严格日期字段能通过 `model_validate_json()`，同样的字节交给 FastAPI 却返回 422？

**标准答案**：严格 JSON 模式仍可用字符串表示日期。所测 FastAPI 0.170.2 的普通 JSON 请求体先被解码成 Python 值，再经适配层 `validate_python()` 校验。此时 `day` 是 Python 字符串，不是严格 Python 模式所需的 `date`。

**追问**：怎么把这个结论和网络传输故障区分开？——对相同字节分别执行直接 JSON 校验、解码后的字典校验和进程内 HTTP 请求。后两者都出现 `date_type`，直接提供 Python 日期对象则成功。

### Q8 如果退款金额已经限制为大于零，为什么还要测 `true` 和 `3000.0`？

**标准答案**：范围限制作用于通过类型处理的值。宽松整数可以把 `True` 转成 1，把没有小数余量的 `3000.0` 转成 3000，它们都大于零。严格整数能拒绝这两种表示。

**追问**：宽松整数是否直接截断 `3.5`？——本版拒绝它并报告 `int_from_float`。字段上声明的严格性还要结合调用点是否显式传入 `strict=False` 一起检查。

### Q9 给正数金额字段设置默认值 0，模型一定创建失败吗？

**标准答案**：默认值通常不会再次经过字段校验，所以省略该字段时可能直接得到 0。启用字段或模型的 `validate_default=True`，才会在本例构造过程中发现 `greater_than`。

**追问**：默认值若由其他字段计算，工厂能看到哪些数据？——自 v2.10 起，接受一个必需位置参数的字段默认工厂可以拿到此前已通过校验的字段。依赖后面才声明的字段会出问题。

### Q10 输入用 `caseId`，内部用 `case_id`，输出是否必然恢复驼峰？

**标准答案**：不一定。`alias` 可以同时提供读写别名，`validation_alias` 与 `serialization_alias` 可分方向设置。实际输出还取决于 `by_alias` 或相应配置。本例默认 `model_dump()` 使用内部名，显式按别名导出才恢复 `caseId`。

**追问**：直接用默认导出字典重建 `Draft` 为什么可能一次报两个错误？——默认输入期待 `caseId`，内部名 `case_id` 既没有补上这个必填键，又被视为额外字段。应明确约定输入名或受控地启用按名称读取。

### Q11 `extra='forbid'` 能保证 JSON 里每个键都只出现一次吗？

**标准答案**：不能。它处理的是解析后出现的未知字段。相同对象内重复的 `total` 可能在模型校验前就被解析器合并，所测标准库默认解码和直接 JSON 校验都保留最后一个值。

**追问**：协议若明确禁止重复键，检查要放在哪一步？——放在还看得到完整键值对的解析阶段。例如在受控的标准库解码入口用 `object_pairs_hook` 检查，不能期待只收到普通字典的模型验证器恢复前一个值。

## 3 验证器与错误传播

### Q12 为什么商品行号去空格要用 `before`，而不是 `after`？

**标准答案**：`before` 先取得原始值，可以把 `" b "` 转成 `B`，再进入字面量校验。改成 `after` 时原字符串首先违反 `Literal['A', 'B']`，规范化函数不会执行。

**追问**：为什么不对所有输入都调用 `str(value).strip().upper()`？——这会额外接受可转换为字符串的对象，扩大原本的输入契约。本例只处理字符串，其他输入留给内层判断。

### Q13 `plain` 和 `wrap` 都能自行返回结果，关键区别在哪里？

**标准答案**：字段 `plain` 用自定义逻辑替换该处内层验证。`wrap` 则获得一个 `handler`，可以在调用内层规则前后处理，也可以自行决定不调用。若直接返回，调用者就不能假设被跳过的限制仍然有效。

**追问**：为什么注解为 `int` 的 `PlainValidator(lambda x: x)` 会返回字符串？——它直接交还了输入，整数解析没有机会执行。返回注解本身不会补做那一步。

### Q14 多个 `Annotated` 验证器与装饰器混用时，怎样还原执行次序？

**标准答案**：先看元数据的嵌套，装饰器形式会转换成相应元数据并追加。对于学习笔记的排列，从右向左进入 `wrap` 和 `before`，内层整数解析成功后从左向右执行两个 `after`，最后离开外层包装器。

**追问**：输入 `oops` 时哪些日志会消失？——`a1` 和 `a2` 消失，`enter`、两个 `before` 与 `finally` 中的 `leave` 仍在。进入过一个包装器不代表其内层完成了校验。

### Q15 为什么整单金额检查放在 `model_validator(mode='after')`？

**标准答案**：它可以在字段校验成功后通过实例同时访问总额和明细，检查完成后返回 `self`。如果写在某个字段验证器里并访问 `info.data`，就要处理声明顺序和前面字段失败导致的数据缺失。

**追问**：同一份失败输入中，既有非法行号又有总额不符，是否一定报告两类问题？——不一定。前者可能使模型构造失败，从而跳过需要完整实例的整单对账。

### Q16 `ValidationInfo.data` 和 `ValidationInfo.context` 可以互相替代吗？

**标准答案**：前者在字段验证器中表示此前已校验的数据，后者由调用者显式提供。验证器追踪实验为每次操作传入独立列表，不必把日志字段塞进请求模型。模型验证器的 `info.data` 为 `None`。

**追问**：可以把客户端上传的权限写到 `context` 就当成已授权吗？——不能。上下文只是一种传值方式，实际权限需要由可信服务端取得并核对。

### Q17 如何让前端区分第二行金额错误和整单对账失败？

**标准答案**：读取 `ValidationError.errors()` 中的 `loc` 与 `type`。在本例中，`('lines', 1, 'cents')` 定位第二行金额，空元组配合 `total_mismatch` 表示整单关系不成立。可以映射为对外承诺的业务错误码，不必让前端解析英文消息。

**追问**：为什么不直接返回全部异常数据？——`input` 可能包含完整报文，`ctx` 和消息也可能带内部信息。验证器中的程序错误如 `TypeError` 在 v2 中也不会自动归为普通输入校验失败。

## 4 对象状态、更新与不变量

### Q18 `frozen=True` 能保证嵌套数据从此不会变化吗？

**标准答案**：它限制普通属性重赋值，不会递归冻结列表、字典和子对象。本例同时使用冻结的 `Line` 和元组容器，减少通过内部引用修改草稿的机会。

**追问**：冻结之后 `model_copy(update=...)` 是否会自动检查整单守恒？——不会。它创建的是另外一个对象，更新值不经过普通验证流程，原对象冻结与否并不能证明新对象有效。

### Q19 `model_copy(deep=True, update=...)` 为什么仍能产生错账？

**标准答案**：深复制处理引用共享，更新映射不做值校验，也不按业务含义递归合并。将总额改成 1 而保留 3,000 分明细就得到不一致的副本。需要维护跨字段条件时，应对完整候选数据重新校验。

**追问**：`forbid` 模型的副本中，`approved` 为什么从导出结果里看不到，却能在 `vars()` 里找到？——2.14.4 的方法说明称只更新已知字段，但非 `allow` 实现直接更新实例字典。默认导出仍按声明选字段；这个版本差异不能用于接收外部更新。

### Q20 `model_construct()` 与普通构造的边界是什么？

**标准答案**：它可以在不走普通校验的情况下构造实例，适合调用方已自行保证数据正确的路径。它不会自动把嵌套字典变成子模型；本例 `forbid` 模型的额外键也不会照常报错。对象属于某个类，不足以证明金额符合约束。

**追问**：如何实测这条边界？——分别用正常构造与 `model_construct` 提供 `cents=0`，比较是否报错，再观察该实例交给后续模型时有没有重验。

### Q21 `Line.model_validate(bad)` 通过，为什么 `Draft.model_validate(copied)` 又能查出合计错误？

**标准答案**：默认 `revalidate_instances='never'` 允许内部模型节点复用已有实例，但包在外层的整单 `after` 仍可能执行。前者没有额外整单检查，后者还能比较行和与总额。不能把是否运行过一条回调理解为所有字段都重验过。

**追问**：如果希望每次接收 `Line` 实例时都重新验证，应该配置哪里？——在被验证的 `Line` 类型上设置 `revalidate_instances='always'`。只在引用它的外部模型上配置不能等同替代。

### Q22 开启 `validate_assignment` 后捕获异常，能否继续认为对象仍是原值？

**标准答案**：不能作出这个保证。实验里 `part=0` 在字段校验阶段失败，原值 2 还在；`part=4` 通过字段检查后违反 `part <= total`，外层验证器抛错时对象里却已是 4。第二条路径没有自动恢复旧值。

**追问**：金额与明细需要一起改时怎样避免中间状态？——先在独立数据中合并更改，完整校验成功再替换原对象。并发保存时还需检查存储层版本，内存中的校验不能代替写入条件。

### Q23 为什么局部更新备注时不能用 `exclude_none=True` 提取修改项？

**标准答案**：`{}` 表示不改，`{'note': None}` 表示清空。排除空值会让两者得到同样的空字典；默认值为 `None` 时，排除等于默认值的字段也会丢失清空意图。`exclude_unset=True` 可以保留显式传入的空值。

**追问**：旧草稿完整导出再读回，值相等为什么还不够？——原本省略的 `note` 可能在导出时被补成 `null`，读回后变成显式设置的字段。依赖修改意图的测试还要检查 `model_fields_set`。

## 5 输出模型与公开契约

### Q24 `dict(draft)`、`model_dump()`、`model_dump(mode='json')` 与 `model_dump_json()` 如何选择？

**标准答案**：对这里的普通模型，`dict` 保留嵌套模型实例，默认导出递归处理子模型但能保留元组，JSON 模式导出返回兼容 JSON 的 Python 数据，最后一个方法返回 JSON 文本。要根据下一层需要的对象或文本决定。

**追问**：`TypeAdapter.dump_json()` 返回的也是 Python `str` 吗？——不是。JSON Schema 文档有笼统的字符串说法，但适配器专章、2.14.4 源码和实测均表明它返回 `bytes`，模型方法才会额外解码成 `str`。

### Q25 `Ticket` 只启用 `by_alias=True`，金额会从 3000 分变成 `"30.00"` 吗？

**标准答案**：不会。`serialization_alias` 改键名，`when_used='json'` 的字段序列化器负责在 JSON 模式转换数值和单位。仅改别名仍然可能出现名为 `amount` 的整数 3000。

**追问**：怎样验证前端不会收到单位错误的数据？——固定实际导出选项并检查最终报文的键、类型与值。至少覆盖 1 分、整元、带末尾零的金额和上界，不能只确认字符串类型。

### Q26 `repr=False`、`exclude=True` 与父类字段注解分别控制什么？

**标准答案**：`repr=False` 影响常规对象表示，`exclude=True` 控制字段导出。模型类型字段接收子类时，v2 默认按声明的父类结构选择嵌套输出字段。这些机制都没有删除对象里的原始属性。

**追问**：为什么不在公共响应函数里统一打开 `serialize_as_any=True`？——它可能按运行时类型带出子类新增字段。实验中 `memo` 就从原本不可见变成可见，必须重新核对所有公开字段。

### Q27 为什么 `Ticket` 的两份 JSON Schema 都正确，却不能用输出重建原实例？

**标准答案**：输入 Schema 要求 `total` 整数和内部 `operator`，输出 Schema 则描述转换后的 `amount` 字符串和计算字段 `currency`。输出丢弃了输入信息，二者本来就是不同方向的契约。

**追问**：第 9 节能用草稿导出值重新校验，为什么这个办法不能通用？——那份草稿经过审查，没有单向字段转换、计算字段与被排除的必需字段，并显式选择了别名和未设置项策略。展示模型不具备这些条件。

### Q28 独立 Schema 校验器接受 12 份报文，Pydantic 接受 4 份，二者只差 8 份吗？

**标准答案**：8 是通过数量之差，并不是判断不一致数。共同接受 2 份，仅 Schema 接受 10 份，仅 Pydantic 接受 2 份，共同拒绝 82 份。判断不同的是 12 份。

**追问**：仅 Pydantic 接受的两份有什么共同点？——第二行都写成 `" b "`，入模前规范化成 B。公开 Schema 只包含 `A`、`B` 的枚举，不会执行这段 Python 转换。

### Q29 为什么 `3000.0` 可能满足 JSON Schema 的 `integer`，却通不过严格金额？

**标准答案**：JSON Schema 2020-12 的 `integer` 可以匹配没有小数余量的数。固定版本的独立校验器接受整数值浮点数，而这里的 Pydantic 严格整数拒绝它。两边对这个表示的判定依据不同。

**追问**：只给行数组补 `uniqueItems: true` 能追平其余差异吗？——不能。整项对象不相等不代表行号不重复，也不能保证行和等于总额。对外描述与运行时规则需要分别验证。

## 6 工具参数、批量校验与迁移

### Q30 为什么将 `lookup` 和 `quote` 定义成判别联合，而不是一个所有参数都可选的模型？

**标准答案**：两种动作要求不同的数据结构。固定的 `kind` 在校验前决定分支，`lookup` 只接收工单号，`quote` 需要完整草稿。这样不会仅因缺省字段过多就把残缺动作视为成立。

**追问**：普通联合总按声明顺序选第一个通过的分支吗？——不是。v2 多数普通联合默认使用 smart 模式，另有显式的从左到右模式。稳定的业务标签可以避免依赖分支匹配评分。

### Q31 一批工具参数中第二项出错，`TypeAdapter` 如何帮助定位？

**标准答案**：它可以直接校验有长度约束的动作列表。缺少或无法识别 `kind` 时位置指向索引 1；识别为 `lookup` 后，错误能继续定位到 `(1, 'lookup', 'caseId')`。索引和分支名提供了不同层次的信息。

**追问**：能否把先前通过的第一项当作已执行成功？——不能。整批校验失败没有交付部分成功的执行回执。需要逐项处理时，要另外定义每一项的关联标识、执行时机和结果语义。

### Q32 试算工具入参通过校验，为什么同一份参数还能先后得到 `denied`、`unknown` 和 `over`？

**标准答案**：模型校验判断参数内部是否成立。不可见时拒绝，缺少可信余额记录时未知，余额从 5,000 分降到 2,000 分后，3,000 分试算就超额了。可见范围和余额不是从候选动作中推断出来的。

**追问**：工具提供方接受了一份 JSON Schema，是否说明它同时执行了 `Draft.reconcile`？——不能这样推断。公开结构没有携带 Python 对账程序，服务端仍要校验候选并核对当前业务事实。

### Q33 从 Pydantic v1 迁移到 v2，只替换 `parse_obj` 和 `dict` 的方法名够吗？

**标准答案**：不够。除了映射到 `model_validate`、`model_dump` 等入口，还要复核可空字段是否必填、验证器签名与异常传播、子类字段输出、别名和转换行为。旧的对象属性读取路径也要检查 `from_attributes` 配置。

**追问**：如何设计一组能查出静默变化的回归样本？——保留规范输入、兼容写法和明确拒绝项，按相同渠道在两个版本分别核对接受结果、规范化值、显式字段集合、错误路径和最终 JSON。只对比声明或成功状态码都不够。

## 实战复盘

（由用户补充：遇到过的参数转换、局部更新或输出问题，复现报文、判断依据、修复后的回归结果，以及答不上来的点。）
