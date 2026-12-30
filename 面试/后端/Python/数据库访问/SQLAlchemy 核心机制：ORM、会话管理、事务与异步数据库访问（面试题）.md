---
uid: 2026-12-30-0004
title: SQLAlchemy 核心机制：ORM、会话管理、事务与异步数据库访问（面试题）
type: interview
domain: 面试
stack: sqlalchemy
topic: 数据库访问/对象映射与会话事务
status: seed
created: 2026-12-30
updated: 2026-12-30
source:
  - "用户指派：根据《SQLAlchemy 核心机制：ORM、会话管理、事务与异步数据库访问》编写配套题。依据 SQLAlchemy 2.1.10 文档、源码、SQLite 实验及 2.0.59 自动刷新对照，结合 MyBatis 与 Spring 官方资料。"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/cascades.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/session_basics.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/session_transaction.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/versioning.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/queryguide/relationships.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/queryguide/select.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/queryguide/dml.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/extensions/asyncio.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/core/pooling.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/core/connections.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/changelog/migration_21.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/orm/session.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/orm/persistence.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/ext/asyncio/session.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/dialects/sqlite/base.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/dialects/sqlite/aiosqlite.py"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/site/markdown/java-api.md"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/site/markdown/sqlmap-xml.md"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/session/defaults/DefaultSqlSession.java"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/site/markdown/sqlsession.md"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/site/markdown/transactions.md"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/data-access/transaction/declarative/annotations.adoc"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/data-access/transaction/declarative/rolling-back.adoc"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/data-access/transaction/declarative/tx-propagation.adoc"
  - "https://github.com/python/cpython/blob/3.13/Doc/library/sqlite3.rst"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/dependencies/dependencies-with-yield.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/advanced/lifespan.md"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/errors.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/pool/impl.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_0_59/doc/build/orm/session_basics.rst"
  - "https://github.com/omnilib/aiosqlite/blob/v0.22.1/aiosqlite/core.py"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/testclient.md"
  - "https://www.sqlite.org/isolation.html"
  - "https://www.sqlite.org/lang_returning.html"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/engine/base.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/connectors/asyncio.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/util/concurrency.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/orm/state.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/engine/result.py"
related:
  - "[[SQLAlchemy 核心机制：ORM、会话管理、事务与异步数据库访问]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[SQLAlchemy 核心机制：ORM、会话管理、事务与异步数据库访问]]"
tags:
  - domain/面试
  - stack/sqlalchemy
  - type/interview
  - status/seed
---

# SQLAlchemy 核心机制：ORM、会话管理、事务与异步数据库访问（面试题）

> 对应 [[SQLAlchemy 核心机制：ORM、会话管理、事务与异步数据库访问]]。默认以 SQLAlchemy 2.1.10、CPython 3.13、文件型 SQLite 为背景。工单 17 可用额度 5,000 分，操作 R1 预留 3,000 分，明细为 A 行 1,800 分、B 行 1,200 分。

## 1 映射、查询与对象身份

### Q1 同一个 `select(Account)` 交给 `Session` 和 `Connection`，结果有什么不同？

**标准答案**：语句都可以编译成选择账户列的 SQL。ORM 会话知道怎样把行装配成映射实例、按身份复用对象并追踪改变。直接用 Core 连接执行，得到的是列数据，不会创建受会话管理的 `Account`。

**追问**：`Account.id == 17` 与 `a.id == 17` 为什么一个能放进 `where`，另一个可能把筛选条件写坏？——前者使用映射类属性构造 SQL 表达式，后者若 `a` 是已加载的实例，通常已在 Python 里算成布尔值，无法逐行检查数据库中的编号。

### Q2 要同时返回工单编号和余额，为什么 `scalars()` 让余额消失了？

**标准答案**：`scalars()` 默认把每一行投影到第一项。选择两列时第一项只是编号；选择一个完整实体时第一项才是该对象。需要两列时保留 `execute()` 返回的行，或者使用映射形式的结果。

**追问**：怎样发现按业务键理应只返回一行的查询实际返回了多行？——使用 `.one()` 或 `.scalar_one()` 断言基数；允许零行时用相应的 `one_or_none` 形式。只用 `scalar()` 会取首行首列，不能抓出多行。

### Q3 `Mapped[int]`、外键和 `relationship()` 各能保证什么？

**标准答案**：映射注解参与列类型和可空性推导，数据库外键在启用时保证引用的目标存在，关系属性提供对象导航和关联加载规则。三者都不会自动核对「明细合计等于单头总额」。

**追问**：账户类没有指向预留单的关系属性，还能阻止引用不存在的账户吗？——能。数据库执行的是单头表里的外键约束，本例在每个 SQLite 物理连接上都打开了外键检查。

### Q4 明细表为什么用 `(ref, code)` 做主键，而不是只用商品代码？

**标准答案**：商品代码只在一张预留单内唯一。只用代码会使两张不同的单不能同时有 A 行；复合主键精确限制同一操作号下的重复行，也让 ORM 能区分不同单据中的同名商品。

**追问**：改成自增明细编号后，重复 A 行的问题就解决了吗？——没有。两条重复业务行可以各获一个新编号，仍需给 `(ref, code)` 添加唯一约束或保持原复合主键。

### Q5 两次查询拿到同一个 Python 对象，为什么日志里还有第二次 SELECT？

**标准答案**：身份映射解决按实体身份复用实例的问题，并不记录哪些对象满足任意查询条件。主键 `get` 在对象已存在且未过期时可能不查询；按余额筛选仍要由数据库确定行集，返回后才能用主键复用对象。

**追问**：能把会话长期保留当作全量对象缓存吗？——不可靠。干净的持久实例通常只是弱引用，事务结束还可能令属性过期；长时间复用状态也会把不同工作范围耦合在一起。

### Q6 账户有主键值 18，怎么判断它已经持久化到了哪一步？

**标准答案**：先用 `inspect` 看实例状态，再用 SQL 轨迹和独立连接确认。刚构造时可以已有主键值，`add` 后通常是 pending，插入刷新后为 persistent；事务提交前，另一条隔离的连接仍可能查不到。

**追问**：新插入对象刷新后又回滚，实例里的主键还在，能直接当作数据库记录使用吗？——不能。该对象可以退回 transient，属性保留不说明相应行存在。

## 2 会话与事务边界

### Q7 `with F()` 和 `with F.begin()` 哪一个会提交？

**标准答案**：`F` 为 `sessionmaker` 时，前者管理会话关闭，没有自动提交承诺；后者还管理事务，正常退出尝试提交，异常离开则回滚，随后关闭会话。已有会话也可用 `with s.begin()` 单独管理事务。

**追问**：仅 `flush()` 后退出 `with F()`，另一个请求能读到刚插入的行吗？——本章普通事务配置下不能，未提交的事务会在资源释放时回滚。

### Q8 `in_transaction()` 已为真，为什么 SQL 轨迹还是空的？

**标准答案**：自动开启机制可以在 `add` 时建立会话的逻辑事务。第一次需要 SQL 或显式取连接时，才需要真正从池中借连接并进入相关数据库事务。逻辑状态不等于已经执行了 `BEGIN`。

**追问**：依赖先查了一次账户，端点再 `s.begin()` 报事务已开启，怎么处理？——先确定工作单元的所有者，让查询与写入共用外层边界，或为独立工作划出另一会话。不要在不知情的情况下提交依赖已经完成的工作。

### Q9 修改一次 `balance` 为什么不一定发出一条 UPDATE？

**标准答案**：会话先跟踪属性变化，工作单元在刷新时检查需要写出的净变化并按依赖安排 SQL。一次刷新前连续修改多次可以只写最终值，已知原值时改回原值也可能不发更新。`s.dirty` 不是最终语句清单。

**追问**：给新单头的集合放入两个新明细，只 `add` 单头为什么可能就够了？——默认 `save-update` 级联能让关联对象一起进入会话，再由刷新处理依赖。它不等于数据库的删除级联。

### Q10 `Session.execute(text(...))` 会不会先刷新待写入对象？

**标准答案**：要看版本与设置。实验在只有一条已提交账户时新增一条待写入账户，2.0.59 的文本计数仍为 1，2.1.10 默认先刷新后得到 2。2.1 迁移说明和 `_execute_internal` 的 Core 分支都给出了依据；同版 Session Basics 的列举仍偏窄。

**追问**：新版的自动刷新无条件发生吗？——语句类型限制放宽了，会话开关仍有效。`no_autoflush` 中两版都读到 1；而提交和建立保存点前的必要刷新不受这个局部开关阻止。

### Q11 刷新违反约束后，驱动已经回滚，为什么下一次查询还会失败？

**标准答案**：最外层刷新失败使会话的逻辑事务失活。它仍需显式 `rollback()` 结束失败范围，或由事务上下文完成清理。直接复用时可能抛 `PendingRollbackError`，本例还观察到 `is_active=False` 与 `in_transaction()=True` 同时出现。

**追问**：若是更新成功后捕获了一个普通业务异常并在事务块内返回呢？——会话未必失活，外层可能按正常退出提交。希望回滚时应让异常跨出相应事务块，或明确执行相应的回滚操作。

### Q12 `begin_nested()` 为什么救不回进入保存点前的错误？

**标准答案**：先前已排队的改动要在建立保存点前刷新。实验先看到 `BEGIN INSERT`，再看到 `SAVEPOINT`。如果第一个插入已经违规，执行还没进入内层可恢复的范围。

**追问**：内层成功后外层再回滚，内层记录还在吗？——在本章显式开启外层事务的配置中不在。释放保存点不是独立提交，2.x 的 `Session.commit()` 也不是用来只提交当前保存点的。

## 3 关系加载与数据新鲜度

### Q13 怎样证明 N+1 来自读取明细，而不是取单头的语句本身？

**标准答案**：用新会话分别记录取回父行后和逐个访问 `items` 后的 SQL。四张单的默认读法先发一条父查询，再发四条按父键读取的子查询。对照组保持相同父对象数和明细合计，仅改变加载策略。

**追问**：为什么三组实验不能随便复用同一批父对象？——已加载的集合可能直接留在对象上，掩盖后续策略在冷状态下本应触发的查询。

### Q14 为什么 501 张单使用 `selectinload` 得到三条 SELECT 而不是两条？

**标准答案**：父查询一条，子查询按父键分批。这一版本在该映射下默认每批至多 500 个父键，501 个键分两次取明细。空父结果不需要发子查询。

**追问**：明细主键是双列，这里的 `IN` 一定是双列吗？——不是。这里按单头的 `ref` 关联，父键是单列。父实体本身使用复合键时才要特别检查目标后端对元组 `IN` 的支持。

### Q15 `joinedload` 已经只发一条 SQL，为什么还要求 `unique()`？

**标准答案**：一对多集合的连接结果会重复父列。四张单各有两行明细时，数据库返回八行，ORM 要按父对象身份整理成四个结果。对该集合连接预加载，省略显式 `unique()` 会抛 `InvalidRequestError`。

**追问**：调用 `unique()` 能减少数据库传输的重复父列吗？——不能。它处理的是结果端身份去重，评估查询成本还要看父列宽度、子集合大小和实际传输行数。

### Q16 只要包含 A 商品的单据，但页面要展示全部明细，如何安排查询？

**标准答案**：把筛选父项和加载集合拆开。可以用关系存在条件筛出有 A 的单头，再对这些单头用 `selectinload` 读取完整集合。若直接把仅含 A 的连接结果当作完整明细，就会漏掉 B。

**追问**：如何防止输出转换时又去读取未计划的关系？——在确实需要的预加载之外使用 `raiseload('*')` 并测试转换过程。该设置不覆盖全部列属性，也不拦截工作单元刷新所需的一切加载。

### Q17 已经在新事务里查到了余额 2,000，为什么实体属性仍是 5,000？

**标准答案**：前一事务使用 `expire_on_commit=False`，同一会话仍保存未过期的旧实例。直接投影列读到新行值，而普通实体查询按身份复用对象，不必覆盖其已加载属性。用 `refresh` 或需要重填的查询显式同步。

**追问**：`expire` 和 `refresh` 的时机有什么区别？——前者令属性过期，留到访问时再加载；后者主动查询。两者都可能丢弃相关属性尚未刷新的本地修改，执行前要明确保留哪一份状态。

### Q18 已执行 `refresh()`，为什么 WAL 模式下仍能读到旧余额？

**标准答案**：刷新只能取得当前数据库事务可见的数据。A 保持原读事务，B 已提交时，SQLite WAL 仍允许 A 继续读原快照。结束 A 的旧事务、进入新快照后，才可能看到 B 的改变。

**追问**：A 紧接着写入，必然得到 ORM 的 `StaleDataError` 吗？——不一定。这里旧快照升级写事务时先遇到 `SQLITE_BUSY_SNAPSHOT`，外层是 `OperationalError`，还没有走到按行数判定版本冲突的步骤。

## 4 版本、并发与幂等写入

### Q19 `version_id_col` 如何识别一次旧对象写回？

**标准答案**：按实例刷新时把原版号放入更新条件，并写入下一版号。若对象是版本 1、数据库已到版本 2，按主键和版本 1 查找匹配不到预期的一行。在本例能检查行数的驱动上，ORM 抛出 `StaleDataError`。

**追问**：直接执行 `update(Account).where(...)` 会自动带上我看到的旧版号吗？——普通自定义条件更新没有该承诺。若业务要求按旧版号比较并交换，要自行写入版本条件、推进版本并检查结果。

### Q20 两份 3,000 分的申请都曾试算成功，如何避免从 5,000 分里超额预留？

**标准答案**：把足额判断和相对扣减放在同一条更新语句里，条件包含工单号和 `balance >= amount`，新值用数据库列减金额。检查实际命中，再把扣减和单据写入纳入同一事务。先在 Python 中读旧余额再覆盖绝对值可能丢失并发修改。

**追问**：只给余额加 `CHECK(balance >= 0)` 够吗？——不够。两个写者都把旧值计算成 2,000 并覆盖，表中余额仍非负，明细合计却可能达到 6,000。还要核对额度守恒和单据数。

### Q21 条件更新的 `RETURNING` 返回 0，算成功还是失败？

**标准答案**：本例返回不可空的新余额，0 表示命中一行并恰好扣完，`None` 才表示没有返回行。判断应使用 `is None`，不能把数值零当作未命中。

**追问**：SQL 明明多返回了 `id`，为何 `s.scalar(debit)` 读到的是余额？——`synchronize_session='fetch'` 让 ORM 额外取得同步身份所需的列，返回给调用者的结果仍按显式请求的列组织。它只同步本会话里的对象。

### Q22 为什么 R1 重试时要先识别操作号，再判断剩余额度？

**标准答案**：R1 第一次成功后只剩 2,000 分，先检查 3,000 分的申请会把原本成功的重试拒掉。示例先用唯一操作号尝试插入单头，已存在则核对原工单、总额与明细，完全一致才返回重放结果。

**追问**：总额相同却把 B 的 1,200 分都挪给 A，能重放吗？——不能，业务参数变了。交换两行的排列顺序则可以，因为该契约只比较商品到金额的映射，并预先拒绝重复商品。

### Q23 R2 申请超额失败后，同号改为 2,000 分为什么又能成功？

**标准答案**：示例把新单头与扣减放在同一事务。超额拒绝使单头一起回滚，数据库没有保存失败号码及原参数。该设计只对已提交的成功预留做去重。

**追问**：产品要求首次失败后原样返回失败响应，当前实现少了什么？——需要能在业务回滚后仍保留的操作记录、参数绑定和结果状态，并明确并发占用、故障恢复和过期规则。只依赖成功单头无法做到。

### Q24 如何设计并发测试，区分主键去重和余额保护？

**标准答案**：让八个独立会话各自取得连接后在屏障等待。相同操作号、每笔 3,000 得到一次创建和七次重放；不同号、每笔 3,000 得到一次创建和七次余额不足；不同号、每笔 1,000 得到五次创建，余额为零。最后检查版本、单头、明细与总额。

**追问**：重复 20 轮都通过，能否推断其他数据库也有同样锁行为？——不能。这里 SQLite 串行化写者，且第一条业务语句就尝试写入。不同后端的锁等待、快照和冲突错误要在目标环境单独验证。

## 5 异步访问与接口边界

### Q25 三个 `asyncio.gather` 子任务能共享一个 `AsyncSession` 吗？

**标准答案**：不能把同一可变会话当作独立并发事务的容器。它追踪对象、连接和事务进度，一个任务的刷新、关闭或回滚可能干扰另一个。可以共享异步工厂，在每个并发任务内部创建会话。

**追问**：如果三个动作必须一起提交呢？——独立会话不会自动构成一个原子事务。可在同一会话的一个事务里按依赖顺序执行，或把适合合并的工作交给一条集合式 SQL。

### Q26 已经 `await s.get(...)`，为什么随后读 `h.items` 还会报异步错误？

**标准答案**：等待单头查询完成不代表集合已加载。普通属性访问若需要懒加载，就可能在没有异步适配上下文的位置发起 I/O。本章反例的外层是 `StatementError`，原始异常是 `MissingGreenlet`。

**追问**：如何显式控制这次 I/O？——列表可以预先 `selectinload`，单个实例可用 `await h.awaitable_attrs.items` 或 `await s.refresh(h, ['items'])`。判断是否加载可检查 `inspect(h).unloaded`，不要为了检查先读属性。

### Q27 `AsyncSession.run_sync` 是把同步函数放进线程池吗？

**标准答案**：不是。它把当前异步会话对应的同步会话传给函数，并通过 greenlet 适配 SQLAlchemy 的数据库调用。函数体仍在事件循环线程中执行，不会为任意阻塞调用提供线程隔离。

**追问**：那 `aiosqlite` 的后台线程又负责什么？——驱动为每条连接排队执行 SQLite 操作。它负责底层驱动交互，不会接管回调中的普通文件 I/O 或 CPU 计算，也不增加 SQLite 的并行写者数。

### Q28 设置 `expire_on_commit=False` 就能在会话关闭后任意访问对象吗？

**标准答案**：不能。这个配置只改变提交时使属性过期的行为，不会填充未加载的关系。分离对象能读取仍在内存中的属性，缺失或过期属性失去会话后无法按需补查。

**追问**：缓冲结果和异步流式结果对资源生命周期的要求有什么不同？——本例的缓冲结果在等待查询后即可同步取行，所需明细预加载完成后可以分离。流式结果的迭代则可能继续依赖游标和连接，不能在消费完成前关闭相应资源。

### Q29 FastAPI 已有 `yield` 依赖，为什么提交还写在端点的事务块里？

**标准答案**：依赖管理会话的创建和释放，事务块决定何时提交。默认请求级依赖的清理可能晚于响应发送，把提交留到那里就可能先交付成功再发现提交失败。本例先构造标量回执，正常退出事务块后才返回。

**追问**：提交完成就等于客户端一定收到成功了吗？——不等于。后续响应处理或连接仍可能失败。客户端应保留原操作号与原参数核验结果，而不是把超时当成未执行并换号重发。

### Q30 如何验证明细写入失败和提交前失败都不会留下半张单？

**标准答案**：第一组在执行明细插入之前注入异常，用独立会话核对余额 5,000、版本 1、单头和明细均为零。第二组在驱动提交前的事件注入异常，测试端收到 500，去掉故障后相同操作号可以重新创建。两组都要让异常离开事务块。

**追问**：能把所有数据库异常都映射成 HTTP 409 吗？——不能。业务冲突、输入错误、锁等待超时、连接故障和未知提交结果的处理不同。本例仅把明确的 `Rejected` 映射为 409，输入校验失败为 422。

## 6 连接池、框架对照与故障定位

### Q31 池大小为 5，为什么实验能同时拿到八条连接？

**标准答案**：本例队列池还允许 10 条溢出连接，有限配置下同时借出的上限为 15。`pool_size` 描述常驻池容量，不表示启动时预建五条，更不是全服务跨进程的连接上限。

**追问**：八方屏障放在借连接之后，把 `max_overflow` 改为零会发生什么？——若最多只能借五条，先到的线程占着连接等剩余线程，剩余线程又等可用连接，直到池或屏障超时。此时没有测到预期的写入竞争。

### Q32 池超时与 SQLite 数据库忙怎样区分？

**标准答案**：池超时发生在还没有借到连接的时候；数据库忙发生在已拿到连接、尝试数据库操作时。检查取连接的等待、SQL 执行位置和原始错误码。本章 `pool_timeout` 限制前者，传给 SQLite 驱动的 `timeout` 影响锁等待。

**追问**：把两者都调大能消除 `SQLITE_BUSY_SNAPSHOT` 吗？——不能。旧读快照本身已经不适合作为写入起点，需要结束旧事务并基于新快照重新判断。

### Q33 为什么不用一个默认的 SQLite 内存库验证跨连接可见性？

**标准答案**：要确认两个观察者确实访问同一数据库且使用不同物理连接。内存配置可能让不同连接看到不同数据库，也可能让多个会话共用一条连接。后者看见未提交变化不能证明跨连接隔离失效。

**追问**：文件库中为什么仍显式发送 `BEGIN`？——CPython 3.13 的传统事务控制未必为 `SELECT` 和保存点先发 `BEGIN`。实验关闭驱动的隐式发起逻辑，交给连接事件显式开始，使读快照和外层回滚的起点可确认。

### Q34 MyBatis 的会话级本地缓存和 SQLAlchemy 身份映射有什么区别？

**标准答案**：MyBatis 默认会话范围内可复用同一映射查询及参数的结果；SQLAlchemy 按实体身份复用实例，条件查询仍可能再次发 SQL。MyBatis 中修改缓存对象可能影响后续读取，但不会仅因 Java 对象属性改变就自动调用更新语句。

**追问**：怎样排除「本会话里看到新值就是写库成功」的误判？——查看是否真的执行写语句、事务是否成功提交，再通过独立的新事务读取。对象引用相等无法回答这些问题。

### Q35 Spring 的 `REQUIRED`、`REQUIRES_NEW`、`NESTED` 和 SQLAlchemy 保存点怎样对照？

**标准答案**：`REQUIRED` 通常参与已有事务或在没有时创建；`REQUIRES_NEW` 使用独立物理事务；支持保存点时的 `NESTED` 在已有事务内部划出可局部回滚的范围。`begin_nested()` 对应的是保存点语义，不能独立于外层提交。

**追问**：把 Spring 业务异常的回滚预期照搬到 `with s.begin()` 有何风险？——Spring 常规代理默认对运行时异常和 `Error` 回滚，受检异常要看规则且调用需经过代理。这里的 Python 上下文按异常是否离开块处理，不按 Java 异常层次判定。

### Q36 为什么 `SqlSessionTemplate` 可以共享，而一次预留所用的会话不能随意共享？

**标准答案**：MyBatis-Spring 的模板是线程安全的访问入口，会把操作交给与当前 Spring 事务关联的会话并管理生命周期。SQLAlchemy 的具体 `Session` 持有一份可变工作状态。可以共享的是引擎和配置好的工厂，不能把工厂误认为自动查找当前事务的模板。

**追问**：两个 DAO 各自提交，扣减成功而明细失败，排查从哪里开始？——先找到真正管理事务的上层入口。Spring 下核对代理调用、事务管理器和会话工厂所用数据源；SQLAlchemy 下核对是否传入同一会话、是否提前提交、异常是否传播到外层，再用独立连接核账。

## 实战复盘

（由用户补充：实际数据库与驱动版本、事务边界、复现顺序、SQL 和错误码、恢复后的核账结果，以及答不上来的点。）
