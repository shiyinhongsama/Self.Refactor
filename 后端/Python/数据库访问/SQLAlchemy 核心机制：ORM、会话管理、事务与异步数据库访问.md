---
uid: 2026-12-30-0003
title: SQLAlchemy 核心机制：ORM、会话管理、事务与异步数据库访问
type: concept
domain: 后端
stack: sqlalchemy
topic: 数据库访问/对象映射与会话事务
status: seed
created: 2026-12-30
updated: 2026-12-30
source:
  - "用户指派：承接 FastAPI、Pydantic 的退款案例，讲解 SQLAlchemy 核心机制并对照 MyBatis 与 Spring。依据版本文档及源码，在本机临时 SQLite 文件上实测 SQLAlchemy 2.1.10，另用 2.0.59 对照自动刷新；Java 部分为文档与源码对照。"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/declarative_tables.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/basic_relationships.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/cascades.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/session_basics.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/session_state_management.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/session_transaction.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/versioning.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/queryguide/relationships.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/queryguide/select.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/queryguide/dml.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/extensions/asyncio.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/core/pooling.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/core/connections.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/core/engines.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/core/constraints.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/changelog/migration_21.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/orm/session.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/orm/persistence.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/orm/unitofwork.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/ext/asyncio/session.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/dialects/sqlite/base.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/dialects/sqlite/aiosqlite.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/engine/events.py"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/site/markdown/java-api.md"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/site/markdown/sqlmap-xml.md"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/session/defaults/DefaultSqlSession.java"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/site/markdown/sqlsession.md"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/site/markdown/transactions.md"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/data-access/transaction/declarative/annotations.adoc"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/data-access/transaction/declarative/rolling-back.adoc"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/data-access/transaction/declarative/tx-propagation.adoc"
  - "https://github.com/python/cpython/blob/3.13/Doc/library/sqlite3.rst"
  - "https://github.com/python/cpython/blob/3.13/Doc/library/threading.rst"
  - "https://github.com/python/cpython/blob/3.13/Doc/library/asyncio-task.rst"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/dependencies/dependencies-with-yield.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/advanced/lifespan.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/response-model.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/testing.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/models.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/fields.md"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/tutorial/data_update.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/tutorial/metadata.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/tutorial/orm_related_objects.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/errors.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/pool/impl.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_0_59/doc/build/orm/session_basics.rst"
  - "https://github.com/omnilib/aiosqlite/blob/v0.22.1/aiosqlite/core.py"
  - "https://github.com/python/cpython/blob/3.13/Doc/library/concurrent.futures.rst"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/advanced/testing-lifespan.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/testclient.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/validators.md"
  - "https://www.sqlite.org/isolation.html"
  - "https://www.sqlite.org/lang_returning.html"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/engine/base.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/connectors/asyncio.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/util/concurrency.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/orm/state.py"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/lib/sqlalchemy/engine/result.py"
related:
  - "[[SQLAlchemy 核心机制：ORM、会话管理、事务与异步数据库访问（面试题）]]"
  - "[[FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI]]"
  - "[[Pydantic 核心机制：数据模型、类型校验、序列化与自定义验证器]]"
  - "[[Python 异步编程与 asyncio]]"
  - "[[数据库索引与事务]]"
  - "[[SQL 优化与执行计划]]"
  - "[[Spring 核心机制：IoC、AOP 与事务]]"
tags:
  - domain/后端
  - stack/sqlalchemy
  - type/concept
  - status/seed
---

# SQLAlchemy 核心机制：ORM、会话管理、事务与异步数据库访问

工单 17 可退 5,000 分。两个窗口各填好一张草稿，商品 A 退 1,800 分，商品 B 退 1,200 分。两张草稿都通过校验，试算也都显示还剩 2,000 分。现在，两个窗口先后按下了提交键。

如果两次点击来自同一张草稿，第二次应当找到第一次的记录。如果它们代表两份独立的申请，第一份成功后，第二份就已经超额。即使没有并发，只要第一次请求的响应在途中丢失，服务仍然要分清这两种情况。

上一章的校验器能从一份报文里算出 `1800 + 1200 = 3000`。要知道提交后还剩多少，程序得读取并改变一个由所有请求共享的事实。本章跟随这笔额度，从 Python 对象一直走到数据库提交，再沿着查询和异步调用的路径走回来。

## 1. 从试算到额度预留

### 1.1 保存的究竟是什么

这里给 [[FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI]] 中的试算业务增加一个动作：**预留**。草稿未提交前不占额度；预留成功后，记录操作号、工单号、总额和商品明细，并从可用额度中扣除总额。预留记录没有撤销、过期和支付状态，因而在本章的单工单实验中，始终可以用下式核账：

> 初始额度 = 当前可用额度 + 已提交预留的明细金额之和。

右边还隐含两个条件：每张单头的总额等于所属明细之和；同一个操作号只能对应一张单。只看余额非负，发现不了「扣了两次却只记了一张单」的错误。

下面是 `POST /cases/17/holds` 的请求体。工单号来自路径。这个接口接收已规范化的行代码，不接收备注，新增了在重试间保持不变的 `ref`；它和 [[Pydantic 核心机制：数据模型、类型校验、序列化与自定义验证器]] 的草稿有共同的约束，但不是原封不动的同一个模型。

```json
{
  "ref": "R1",
  "total": 3000,
  "lines": [{"code": "A", "cents": 1800}, {"code": "B", "cents": 1200}]
}
```

### 1.2 复现实验

在空目录中按下文文件名保存十个文件。主环境为 CPython 3.13.15、SQLite 3.53.1、SQLAlchemy 2.1.10。SQLite 的 `RETURNING` 要求 3.35.0 或更高版本；这里查的是解释器链接的库，不是系统命令行程序的版本。

```bash
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install 'SQLAlchemy[asyncio]==2.1.10' greenlet==3.5.6 aiosqlite==0.22.1 \
  pydantic==2.14.4 fastapi==0.170.2 starlette==1.11.2 httpx2==2.18.4 anyio==4.16.0
python -c 'import sqlite3, sqlalchemy; print(sqlite3.sqlite_version, sqlalchemy.__version__)'
python ledger.py
```

每个入口都用 `python 文件名.py` 单独执行，运行时创建临时数据库，退出后删除。需要跨脚本复用的是类和函数，不是上一次运行留下的数据。只有第 5 节的对照组使用 2.0.59。2.1 把异步适配需要的 `greenlet` 改成可选依赖，安装时指定 `asyncio` 扩展。FastAPI 0.170.2 的测试教程仍举 `httpx` 为例，配套 Starlette 1.11.2 的 TestClient 文档则列出 `httpx2`，并将旧库标为兼容但已弃用；这里实测只安装了后者。

## 2. 从一条查询认识 Core 与 ORM

### 2.1 谁构造语句，谁解释结果

SQLAlchemy Core 用表、列、表达式和语句描述关系运算。`select(Account.balance).where(Account.id == 17)` 先构造一棵表达式树；其中 `Account.id` 是类上的映射属性，比较产生 SQL 条件。方言负责把语句编译为目标数据库和驱动可用的形式，数值通过绑定参数传递。到了某个实例 `a` 上，`a.id == 17` 才是在比较一个 Python 属性值。

ORM 即对象关系映射。映射器记录类和表、属性和列、对象身份和主键之间的对应关系。ORM 也使用 Core 的语句。区别在于，用 `Session` 执行 `select(Account)` 能把结果行装配成受管理的对象；把同一个语句交给 Core 的 `Connection`，得到的是列数据，不会凭空出现一个追踪对象变化的会话。

执行结果还有两个容易混淆的维度。`s.execute(select(Account.id, Account.balance))` 返回多列的行，`.one()` 要求恰有一行，空集和多行都会报错。`s.scalars(select(Account))` 则把每行第一项投影出来，这里的第一项正是账户对象。若直接改成 `s.scalars(select(Account.id, Account.balance))`，迭代得到的就只有编号。`s.scalar(stmt)` 只取首行首列，无行时给出 `None`，并不验证是否还有第二行。第 9 节能用它判定是否写入，是因为主键已把命中行数限制在零或一行，而且返回的目标列不可空。

### 2.2 长期存在的配置与短期借用的连接

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 26
    nodeSpacing: 18
    padding: 10
    wrappingWidth: 116
---
flowchart TD
  A[会话工厂] --> B[本次会话]
  B --> C[身份映射]
  B --> D[会话事务]
  D --> E[借用连接]
  F[引擎与连接池] --> E
  E --> G[数据库事务]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef check fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,C,F data
  class B,E work
  class D,G check
```

`Engine` 组织方言与连接池，`sessionmaker` 保存创建会话的配置。一个进程里的多次工作可以复用引擎和工厂，而各自创建会话。`Session` 维护的是一次工作中对象的身份、待写入的改变和事务进度。会话事务 `SessionTransaction` 可以先于第一次取连接存在；在本章单引擎配置中，需要数据库操作时它才向引擎取得连接，事务结束后连接就能归还。

`with F() as s` 限定会话的使用期，退出时关闭会话，不负责把未提交的写入变成成功结果。`with F.begin() as s` 同时创建会话、管理事务并关闭会话；块正常结束时尝试提交，异常离开时回滚。如果手里已有一个尚未开启事务的 `s`，对应的事务块是 `with s.begin()`。这个差别在后面的 HTTP 入口会直接决定由谁交付成功响应。

## 3. 把一份草稿拆成三张表

### 3.1 `ledger.py`：声明映射与实验环境

```python
from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory

from sqlalchemy import CheckConstraint, ForeignKey, URL, create_engine, event
from sqlalchemy.ext.asyncio import AsyncAttrs
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship, sessionmaker

class Base(AsyncAttrs, DeclarativeBase):
    pass

class Account(Base):
    __tablename__ = 'account'
    __table_args__ = (CheckConstraint('balance >= 0'),)
    id: Mapped[int] = mapped_column(primary_key=True)
    balance: Mapped[int]
    rev: Mapped[int] = mapped_column(nullable=False)
    __mapper_args__ = {'version_id_col': rev}

class Hold(Base):
    __tablename__ = 'hold'
    __table_args__ = (CheckConstraint('total > 0'),)
    ref: Mapped[str] = mapped_column(primary_key=True)
    case_id: Mapped[int] = mapped_column(ForeignKey('account.id'))
    total: Mapped[int]
    items: Mapped[list['Item']] = relationship(back_populates='hold', order_by='Item.code')

class Item(Base):
    __tablename__ = 'item'
    __table_args__ = (CheckConstraint('cents > 0'),)
    ref: Mapped[str] = mapped_column(ForeignKey('hold.ref'), primary_key=True)
    code: Mapped[str] = mapped_column(primary_key=True)
    cents: Mapped[int]
    hold: Mapped[Hold] = relationship(back_populates='items')

def configure(engine):
    @event.listens_for(engine, 'connect')
    def connect(db, record):
        db.isolation_level = None
        cursor = db.cursor()
        try:
            cursor.execute('PRAGMA foreign_keys=ON')
        finally:
            cursor.close()

    @event.listens_for(engine, 'begin')
    def begin(conn):
        conn.exec_driver_sql('BEGIN')

@contextmanager
def lab():
    with TemporaryDirectory() as d:
        url = URL.create('sqlite+pysqlite', database=str(Path(d) / 'lab.db'))
        engine = create_engine(url, connect_args={'timeout': 10})
        configure(engine)
        factory = sessionmaker(engine)
        try:
            Base.metadata.create_all(engine)
            with factory.begin() as s:
                s.add(Account(id=17, balance=5000))
            yield engine, factory
        finally:
            engine.dispose()

if __name__ == '__main__':
    from sqlalchemy import select
    with lab() as (engine, F), F() as s:
        row = s.execute(select(Account.id, Account.balance, Account.rev)).one()
        print(engine.pool.__class__.__name__, tuple(row))
```

```text
QueuePool (17, 5000, 1)
```

`Account` 保存工单余额和版本，`Hold` 是以操作号为主键的预留单头，`Item` 的主键是 `(ref, code)`。两张单都能有商品 A，同一张单却不能有两行 A。单头通过 `case_id` 引用账户，明细通过 `ref` 引用单头。外键约束由数据库检查；`relationship` 则告诉 ORM 如何从对象的一端导航到另一端。这里只有单头和明细设置了双向导航，账户的外键同样有效。

`Mapped[int]` 参与列类型和可空性的推导。它不执行 Pydantic 的严格整数校验。`CheckConstraint` 在数据库中限制金额的符号，但这几条约束并没有替应用核对跨行合计。`rev` 是另一类字段：在按实例刷新时，映射器为它生成初始版本 1，并在后续更新时检查旧版本。第 8 节将用两个事务检验这个版本号。

`Base.metadata` 汇集了表定义。`create_all` 按依赖关系创建缺失的表，适合这里的空文件。若数据库已经有一张旧表，仅修改 Python 注解再执行 `create_all`，不能替代列变更、历史数据回填和约束迁移。

### 3.2 为什么显式发出 BEGIN

CPython 3.13 的 `sqlite3` 默认采用传统事务控制。在这个模式下，驱动会为一部分写语句隐式发出 `BEGIN`，却不一定为 `SELECT` 或 `SAVEPOINT` 发出它。于是会话自认为已有事务，数据库却可能尚未建立预想中的读事务；一个没有外层事务的保存点也可能成为最外层边界。

本章采用 SQLAlchemy SQLite 方言文档列出的事件方案：新建物理连接时设置 `isolation_level = None`，让驱动不再代发 `BEGIN`，同时在事务外为**每条新连接**打开外键检查。SQLAlchemy 连接开始事务时，再明确发送 `BEGIN`。这条配置在同步与异步实验中保持一致。Python 3.12 起还有 `connect_args={'autocommit': False}` 的驱动控制路径，两条路径的事务起点不同，示例没有叠加使用。

用临时文件也有实际目的。若多个会话最终共用同一条 SQLite 内存连接，它们就不能扮演彼此隔离的观察者。这里要在写者持有连接时，让读者通过第二条连接访问同一个文件。

## 4. 跟踪一个对象从创建到回滚

### 4.1 `unit.py`：把状态与 SQL 放在一起看

给实验账户表临时增加工单 18。监听器在驱动执行前记录语句首词，所以数组中的 `BEGIN` 是上一节事件发出的 SQL；通过驱动方法完成的提交和回滚不会自动以 SQL 字符串出现在这个列表里。

```python
from sqlalchemy import event, inspect, select
from ledger import Account, lab

with lab() as (engine, F):
    trace = []
    @event.listens_for(engine, 'before_cursor_execute')
    def before(conn, cursor, sql, params, ctx, many):
        trace.append(sql.split()[0])

    with F() as s:
        x = Account(id=18, balance=900)
        print('new', inspect(x).transient, s.in_transaction())
        s.add(x)
        print('add', inspect(x).pending, s.in_transaction(), trace)
        s.flush()
        print('flush', inspect(x).persistent, trace)
        trace.clear()
        print('get', s.get(Account, 18) is x, trace)
        q = select(Account).where(Account.balance == 900)
        print('query', s.scalars(q).one() is x, trace)
        with F() as reader:
            print('other', reader.get(Account, 18))
        s.commit()
        print('commit', inspect(x).expired, s.in_transaction())
        trace.clear()
        print('reload', x.balance, trace)
    print('closed', inspect(x).detached, x.balance)
    with F() as s:
        y = s.get(Account, 18)
        s.delete(y)
        print('delete', y in s.deleted, inspect(y).deleted)
        s.flush()
        print('flushed', inspect(y).deleted)
        s.rollback()
        print('rollback', inspect(y).persistent, inspect(y).expired, y.balance)
```

```text
new True False
add True True []
flush True ['BEGIN', 'INSERT']
get True []
query True ['SELECT']
other None
commit True False
reload 900 ['BEGIN', 'SELECT']
closed True 900
delete True False
flushed True
rollback True True 900
```

`x` 一构造出来就有主键值 18，但它仍是临时对象（transient）。`add` 使它变为待写入对象（pending），并通过自动开启机制建立了会话事务。从 `True []` 可以看到，此时还没有 SQL。直到 `flush()` 把 `INSERT` 送入数据库，实例才进入持久态（persistent）。这里的「持久态」描述对象与会话的关系，读者连接仍然看不到这行记录。

### 4.2 身份映射不是查询结果缓存

`Session.get(Account, 18)` 的入口已经给出对象身份。本例中主键对应的实例仍有强引用，属性没有过期，身份映射可以直接交回 `x`。相反，条件 `balance == 900` 需要数据库确定哪些行命中。程序发出一次 `SELECT`，拿到主键后才发现结果应当复用 `x`。所以 `is` 为真和「没有查询」是两个独立判断。

在普通的单映射、单库场景下，可以把身份键理解成映射类和主键元组；完整机制还允许身份令牌。待写入对象、待删除对象和有待处理修改的对象有相应的集合维护，而干净的持久对象通常由会话弱引用。不能依靠一个长寿命会话把所有查过的行一直保存在内存里。

### 4.3 过期、分离与删除

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 29
    nodeSpacing: 18
    padding: 10
    wrappingWidth: 110
---
flowchart TD
  A[临时对象] -->|add| B[待写入]
  B -->|flush| C[持久对象]
  C -->|删除并刷新| D[已删除]
  D -->|回滚| C
  C -->|关闭会话| E[分离对象]
  D -->|提交| E
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef check fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,E data
  class C work
  class B,D check
```

图中画的是主要路径。提交后默认的 `expire_on_commit=True` 让 `x` 的已加载数据过期，却没有让它脱离会话。访问 `x.balance` 使会话开启新事务并重新查询。随后关闭会话，`x` 成为分离对象（detached）；刚刚读回的余额还在内存里，所以依然可读。另一次实验去掉提交后的读取，先关闭再访问过期属性，得到 `DetachedInstanceError`。

同理，`delete(y)` 只把 `y` 放进待删除集合。刷新后，`inspect(y).deleted` 才为真。若此时提交，实例会分离；这里回滚了删除，实例恢复为持久态并过期。若回滚的是本事务中新插入的实例，它会退回临时态，不能把仍在 Python 属性里的主键值当作插入成功的证明。

`close()` 会把对象移出会话，释放事务与连接资源。默认配置下，关闭后的 `Session` 本身还能像重置后一样重新使用；`close_resets_only=False` 可改变这个行为。会话可以重新使用，不代表之前移出的对象就会自动附着回来。

## 5. 查询为什么会暴露一次写入错误

### 5.1 工作单元与自动刷新

会话把一批对象改变组织为工作单元（Unit of Work）。给一个受管理账户的 `balance` 赋值，属性跟踪先记录变化；刷新时才根据历史值、映射和关联依赖组织 SQL。对象进入 `s.dirty` 只说明曾有改变的迹象，最终未必有净变化。增加一张带两条新明细的单头时，默认的 `save-update` 级联可以让明细一同加入会话，工作单元再按依赖安排父子写入的先后。

在 2.1.10 的 `orm/session.py` 中，可以从 `Session.flush()` 进入 `_flush()`，再到 `orm/unitofwork.py` 的 `UOWTransaction` 看动作和依赖的组织。普通对象的行写入由 `orm/persistence.py` 等模块完成。这条路径与直接执行一条 `update(Account)` 不同。它也解释了为什么一次属性赋值既不等于一次数据库往返，也不保证得到一条 `UPDATE`。

### 5.2 `auto.py`：对照 2.0 与 2.1

```python
import sqlalchemy as sa
from sqlalchemy.exc import IntegrityError, PendingRollbackError
from ledger import Account, lab

count = sa.text('SELECT count(*) FROM account')
with lab() as (engine, F), F() as s:
    print('version', sa.__version__)
    s.add(Account(id=18, balance=10))
    with s.no_autoflush:
        print('off', s.execute(count).scalar_one(), len(s.new))
    print('text', s.execute(count).scalar_one(), len(s.new))
    print('orm', len(s.scalars(sa.select(Account)).all()), len(s.new))
    s.rollback()
    s.add(Account(id=19, balance=-1))
    try:
        s.flush()
    except IntegrityError:
        print('failed', s.is_active, s.in_transaction())
        try:
            s.execute(count)
        except PendingRollbackError:
            print('blocked')
        s.rollback()
    print('recovered', s.is_active, s.execute(count).scalar_one())
```

主环境输出：

```text
version 2.1.10
off 1 1
text 2 0
orm 2 0
failed False True
blocked
recovered True 1
```

换一个环境，仅安装 `SQLAlchemy[asyncio]==2.0.59`，在同一目录运行同一份 `auto.py` 和 `ledger.py`，结果为：

```text
version 2.0.59
off 1 1
text 1 1
orm 2 0
failed False True
blocked
recovered True 1
```

读 `text` 行时，第一列数字是表里可见的行数，第二列是会话里待写入的对象数。两次实验都先在 `no_autoflush` 中看到了原来的一行。退出这个局部范围，执行完全相同的文本查询，2.0.59 仍看见一行，2.1.10 却先刷新了工单 18。接下来的 ORM 查询在两个版本中才得到相同结果。

这里有一处值得交叉核对的文档差异。2.1.10 的 **Session Basics** 在列举 `Session.execute` 的自动刷新点时仍限定为 ORM 构造；同版本 **Migration 2.1** 则明确把 Core 和文本语句也列入。源码 `_execute_internal` 的非 ORM 分支调用了 `_autoflush()`，后者仍检查会话的 `autoflush` 设置。上面的 `text` 行和 `off` 行分别验证了范围扩大与开关仍然有效。这个变化针对通过会话执行的语句，不表示直接调用独立 `Connection` 能发现另一个会话里的对象。

### 5.3 为什么还需要显式回滚

把负余额的对象放进会话后，真正触碰 `CHECK` 约束的是刷新。若不写显式的 `flush()`，下一次触发自动刷新的查询也可能成为抛错的位置。排查时要找到失败的 SQL 和之前积累的改动，不能只看最后一行查询代码。

这个例子在最外层刷新失败，底层事务已经回滚，但会话仍处于失败的逻辑事务中。`is_active=False` 与 `in_transaction()=True` 可以同时成立。继续执行就遇到 `PendingRollbackError`。显式 `rollback()` 恢复可用状态，或者让异常离开事务上下文，由管理器清理。回滚后只剩最初的账户 17，因为前一轮插入的 18 也没有提交。

`no_autoflush` 只能推迟可配置的自动刷新。`commit()` 和 `begin_nested()` 在有待处理改变时仍要刷新。它们各自建立的边界，需要一个已经落实到当前数据库事务中的起点。

## 6. 保存点能撤销哪一段工作

### 6.1 `save.py`：从事件顺序确定范围

一批导入里，账户 18 与 20 有效，19 的余额不合法。这里允许单独拒绝 19，因此在同一物理事务里创建保存点（SAVEPOINT）。这与一张预留单的单头和明细必须共同成败是两种业务要求。

```python
from sqlalchemy import event, select
from sqlalchemy.exc import IntegrityError
from ledger import Account, lab

with lab() as (engine, F):
    trace = []
    @event.listens_for(engine, 'before_cursor_execute')
    def record(conn, cursor, sql, params, ctx, many):
        trace.append(sql.split()[0])

    with F.begin() as s:
        s.add(Account(id=18, balance=900))
        try:
            with s.no_autoflush, s.begin_nested():
                s.add(Account(id=19, balance=-1))
        except IntegrityError:
            print('inner', *trace)
        s.add(Account(id=20, balance=800))
    with F() as s:
        print('committed', s.scalars(select(Account.id).order_by(Account.id)).all())

    try:
        with F.begin() as s:
            with s.begin_nested():
                s.add(Account(id=21, balance=1))
            raise RuntimeError('abort outer')
    except RuntimeError as error:
        print(error)
    with F() as s:
        print('after release and rollback', s.get(Account, 21))
```

```text
inner BEGIN INSERT SAVEPOINT INSERT ROLLBACK
committed [17, 18, 20]
abort outer
after release and rollback None
```

特别留意 `SAVEPOINT` **之前**的第一条 `INSERT`。工单 18 在调用 `begin_nested()` 前已经排队，进入内层块前就被刷新。19 的插入失败，日志中最后的 `ROLLBACK` 是 `ROLLBACK TO SAVEPOINT` 的首词，恢复的是保存点建立时的状态。外层仍能插入 20。把 18 的余额也改成负数，则轨迹停在 `BEGIN INSERT`，尚无保存点可以救回外层。

### 6.2 释放保存点与提交事务

第二轮实验中，21 在内层正常结束，保存点被释放。外层故意抛错，重新查询仍找不到 21。**释放保存点只是把这一段的结果留给外层决定。** 在 SQLAlchemy 2.x 里直接调用 `Session.commit()` 的目标是最外层事务；要操作某个保存点，应让对应的上下文或返回的事务句柄完成它。

异常被谁捕获也会改变结果。假如业务异常发生在成功更新之后，代码在事务块里面把它捕获并直接返回普通值，管理器看到的是一次正常退出。另一次对照中，把 5,000 改成 2,000，显式刷新，再在块内吞掉一个普通 `ValueError`，重开会话读到的确实是 2,000。这与刷新失败导致的失活状态不同。后面的业务拒绝都在事务块外转为返回值。

## 7. 一次列表查询如何变成 N+1 次

### 7.1 `load.py`：让三种策略完成同一件事

现在只研究读取成本。下面准备 501 张结构相同的单头，每张有两行各 1 分的明细。它们是专门的查询夹具，不走扣减流程，也不用来检验账务守恒。每种读法都使用新会话，以免前一种策略已加载的集合改变后一种策略的表现。

```python
from sqlalchemy import event, select
from sqlalchemy.exc import InvalidRequestError
from sqlalchemy.orm import joinedload, raiseload, selectinload
from ledger import Hold, Item, lab

with lab() as (engine, F):
    with F.begin() as s:
        for i in range(501):
            s.add(Hold(ref=f'R{i:03}', case_id=17, total=2,
                       items=[Item(code=k, cents=1) for k in 'AB']))
    queries = []
    @event.listens_for(engine, 'before_cursor_execute')
    def record(conn, cursor, sql, params, ctx, many):
        if sql.startswith('SELECT'):
            queries.append(sql)

    stmt = select(Hold).order_by(Hold.ref)
    for n in (0, 4, 501):
        for mode, opts in [('lazy', ()), ('in', (selectinload(Hold.items),)),
                           ('joined', (joinedload(Hold.items),))]:
            with F() as s:
                queries.clear()
                result = s.scalars(stmt.limit(n).options(*opts))
                rows = result.unique().all() if mode == 'joined' else result.all()
                total = sum(x.cents for h in rows for x in h.items)
                print(n, mode, len(rows), total, len(queries))
    with F() as s:
        h = s.scalars(stmt.limit(1).options(raiseload('*'))).one()
        try:
            print(h.items)
        except InvalidRequestError:
            print('lazy blocked')
```

```text
0 lazy 0 0 1
0 in 0 0 1
0 joined 0 0 1
4 lazy 4 8 5
4 in 4 8 2
4 joined 4 8 1
501 lazy 501 1002 502
501 in 501 1002 3
501 joined 501 1002 1
lazy blocked
```

每行依次是请求的单头数、加载方式、返回的单头数、明细金额合计和实际 `SELECT` 次数。计数器只匹配本实验生成的以 `SELECT` 开头的语句，排除了初始化、`BEGIN` 和写入。这不是通用 SQL 解析器。

### 7.2 从五次到两次，再到一次

读取四张单头时，默认懒加载先取父行，循环第一次访问每张单的 `items` 时各取一次子行。结果正是 `1 + 4`。如果这页根本不展示明细，后四条查询就不会发生。对于多对一关系，多个对象还可能共享一个已经在身份映射中的目标，不能一概套用同一个算式。

`selectinload` 收集父键，按批运行形如 `WHERE item.ref IN (?, ?, ?, ?)` 的子查询。四张单只需两次查询，空结果只发第一条。2.1.10 的默认分批在这里每批最多 500 个父键，于是 501 张单得到 `1 + 2`，而不是固定两条。这里子表有复合主键，但关联所使用的**父键**是单列 `Hold.ref`。若父键本身为复合键，还要考虑后端对元组 `IN` 的支持。

`joinedload` 让数据库在一条语句中返回父子列。四个父对象各有两个子对象，连接结果是八行，父列随明细重复。对集合的连接预加载，这里必须显式调用 `unique()` 按实体身份整理结果；去掉它在本例会得到 `InvalidRequestError`。`unique()` 不会让已经传回客户端的八行变成四行，也不等价于对全部列做 SQL `DISTINCT`。

`join()` 用于决定哪些行参与查询；`joinedload()` 的目标是填充关系而不改变所选父对象的集合。筛出「含 A 行的单据」和「把这些单据的所有明细取回来」可以是两个不同操作。查询数之外，还要结合父列宽度、子集合基数、传输行数与 [[SQL 优化与执行计划]] 中的访问路径来解释成本。

### 7.3 让意外访问尽早暴露

`raiseload('*')` 让应当触发关系懒加载的属性访问直接失败。它可以用来验证一个输出转换函数是否碰了未声明的关系，但不约束所有列属性，也不保证工作单元在刷新时绝不补查。最后一行 `lazy blocked` 只验证了这个新会话中对 `h.items` 的读取。

## 8. 两种旧值：身份映射与事务快照

### 8.1 `version.py`：同样读到 5,000，原因可能不同

```python
import sqlite3
from contextlib import closing
from sqlalchemy import select
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm.exc import StaleDataError
from ledger import Account, lab

with lab() as (engine, F), F(expire_on_commit=False) as a:
    x = a.get(Account, 17)
    a.commit()
    with F.begin() as b:
        b.get(Account, 17).balance -= 3000
    print('old', x.balance, x.rev)
    print('columns', tuple(a.execute(select(Account.balance, Account.rev)).one()))
    y = a.scalars(select(Account)).one()
    print('object', y is x, y.balance, y.rev)
    x.balance -= 1000
    try:
        a.flush()
    except StaleDataError:
        a.rollback()
        print('stale', x.balance, x.rev)
    a.refresh(x)
    print('fresh', x.balance, x.rev)

with lab() as (engine, F):
    engine.dispose()
    with closing(sqlite3.connect(engine.url.database, autocommit=True)) as db:
        print('journal', db.execute('PRAGMA journal_mode=WAL').fetchone()[0])
    with F() as a:
        x = a.get(Account, 17)
        with F.begin() as b:
            b.get(Account, 17).balance -= 3000
        a.refresh(x)
        print('same snapshot', x.balance, x.rev)
        x.balance -= 1000
        try:
            a.flush()
        except OperationalError as error:
            print(error.orig.sqlite_errorname)
            a.rollback()
        print('next snapshot', x.balance, x.rev)
```

```text
old 5000 1
columns (2000, 2)
object True 5000 1
stale 2000 2
fresh 2000 2
journal wal
same snapshot 5000 1
SQLITE_BUSY_SNAPSHOT
next snapshot 2000 2
```

第一轮，A 读取后**结束**了事务，刻意让属性在提交后不过期。B 把余额改成 2,000，版本变为 2。A 在新事务里直接选择两列，数据库返回 `(2000, 2)`；再选整个实体，却复用了仍保存 `(5000, 1)` 的旧对象。普通实体查询不会无条件覆盖已经加载的属性。如果要在当前事务内重读，可以 `expire` 使属性在下次访问时加载，`refresh` 立即加载，或给查询设置 `populate_existing=True`。这些操作会影响本地未刷新的值，例如先修改余额再对余额执行 `expire` 可以丢掉这次修改。

### 8.2 版本检查拦在哪里

A 根据旧值算出 4,000。普通的按实例刷新会同时检查主键与旧版号，语义相当于：

```sql
UPDATE account SET balance = 4000, rev = 2
WHERE id = 17 AND rev = 1;
```

数据库中已经没有满足条件的行。这里驱动能报告匹配行数，ORM 发现预期更新一行、实际为零，抛出 `StaleDataError`。回滚使仍在会话中的账户过期，即使配置了 `expire_on_commit=False`，下一次读取也能看到新值。`version_id_col` 保护这条逐对象刷新路径，并不会替任意一条自写的批量 `UPDATE` 自动添上旧版本条件。

### 8.3 为什么重新查询也不够

第二轮换了一个文件。在连接池空闲时释放旧连接，单独打开 SQLite 的 WAL 模式。A 先建立读快照，这一次**没有**结束事务。B 提交后，A 明确执行 `refresh`，读到的仍是自己快照里的 5,000。A 再试图把旧读事务升级为写事务，SQLite 报 `SQLITE_BUSY_SNAPSHOT`；它在成功执行版本比较之前就拒绝了这条写入路径。A 回滚并重新读取，才看到 2,000。

第一轮的分界线在对象，第二轮的分界线在数据库。重试第二轮时，继续在旧快照上重发同一条写语句不能解决问题。需要结束旧事务，重新读取事实，再决定原业务动作是否还成立。这里的错误码和 WAL 行为是 SQLite 的，不能直接代入其他数据库的隔离级别。隔离与锁的背景见 [[数据库索引与事务]]。

## 9. 把预留写成一个不可拆开的事务

### 9.1 为什么先争取操作号

工单只剩 2,000 分时，又收到一份金额为 3,000 分的 `R1`。若先检查余额，就会把对成功操作的重试误报成余额不足。应用需要先辨认这是不是一个已经成功的操作。另一方面，两个请求都先查询「是否存在」再决定插入，查询到的空结果并没有替任何一方占住这个位置。

本例在一个已知存在的工单、一个调用主体和一个操作号命名空间内运行。第一条业务语句直接尝试插入单头，用主键和 SQLite 定向的 `ON CONFLICT ... DO NOTHING` 处理重复号。只有插入者能进入扣减分支，单头、扣减和明细使用同一会话、同一数据库事务。若新操作失败，单头也随之回滚。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 26
    nodeSpacing: 18
    padding: 10
    wrappingWidth: 110
---
flowchart TD
  A[尝试插入单头] -->|已有| B[核对原单与明细]
  A -->|新号| C[按余额条件扣减]
  B -->|相同| D[复用原记录]
  B -->|不同| E[拒绝并回滚]
  C -->|未命中| E
  C -->|命中| F[写入明细]
  F -->|写入失败| E
  F -->|提交成功| G[确认预留]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef check fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,D data
  class F,G work
  class B,C,E check
```

图中只画出主要分支。任何一步发生未处理的数据库错误都不能返回成功；尤其是拿到 `RETURNING` 的一行时，外层事务还没有提交。

### 9.2 `reserve.py`：组合显式 DML 与工作单元

```python
from typing import Annotated, Literal, Self
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import func, select, update
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.orm import Session, selectinload
from ledger import Account, Hold, Item, lab

Cents = Annotated[int, Field(strict=True, gt=0, le=100_000)]

class Record(BaseModel):
    model_config = ConfigDict(extra='forbid', frozen=True)

class Line(Record):
    code: Literal['A', 'B']
    cents: Cents

class Draft(Record):
    ref: str = Field(pattern=r'^R[0-9]{1,12}$')
    total: Cents
    lines: tuple[Line, ...] = Field(min_length=1, max_length=2)

    @model_validator(mode='after')
    def check(self) -> Self:
        if len({x.code for x in self.lines}) != len(self.lines):
            raise ValueError('duplicate')
        if sum(x.cents for x in self.lines) != self.total:
            raise ValueError('mismatch')
        return self

class Rejected(Exception):
    pass

def reserve(s: Session, d: Draft, case_id: int = 17) -> str:
    claim = (insert(Hold).values(ref=d.ref, case_id=case_id, total=d.total)
             .on_conflict_do_nothing(index_elements=[Hold.ref]).returning(Hold.ref))
    if s.scalar(claim) is None:
        old = s.scalars(select(Hold).where(Hold.ref == d.ref)
                        .options(selectinload(Hold.items))).one()
        stored = {x.code: x.cents for x in old.items}
        if (old.case_id != case_id or old.total != d.total or
                stored != {x.code: x.cents for x in d.lines}):
            raise Rejected('conflict')
        return 'replay'
    debit = (update(Account)
             .where(Account.id == case_id, Account.balance >= d.total)
             .values(balance=Account.balance - d.total, rev=Account.rev + 1)
             .returning(Account.balance).execution_options(synchronize_session='fetch'))
    if s.scalar(debit) is None:
        raise Rejected('insufficient')
    s.add_all(Item(ref=d.ref, code=x.code, cents=x.cents) for x in d.lines)
    s.flush()
    return 'created'

def sample(ref, amount=None):
    lines = [{'code': 'A', 'cents': 1800}, {'code': 'B', 'cents': 1200}]
    if amount is not None:
        lines = [{'code': 'A', 'cents': amount}]
    return {'ref': ref, 'total': sum(x['cents'] for x in lines), 'lines': lines}

def audit(F):
    with F() as s:
        a = s.get(Account, 17)
        count = s.scalar(select(func.count()).select_from(Hold))
        n, total = s.execute(select(func.count(), func.sum(Item.cents))).one()
        return a.balance, a.rev, count, n, total or 0

if __name__ == '__main__':
    with lab() as (engine, F):
        for raw in [sample('R1'), sample('R1'), sample('R1', 3000),
                    sample('R2'), sample('R2', 2000)]:
            d = Draft.model_validate(raw)
            try:
                with F.begin() as s:
                    result = reserve(s, d)
            except Rejected as error:
                result = str(error)
            print(d.ref, result, audit(F))
```

```text
R1 created (2000, 2, 1, 2, 3000)
R1 replay (2000, 2, 1, 2, 3000)
R1 conflict (2000, 2, 1, 2, 3000)
R2 insufficient (2000, 2, 1, 2, 3000)
R2 created (0, 3, 2, 3, 5000)
```

括号里依次是余额、账户版本、单头数、明细行数和明细总额。第一次成功后，第二个 `R1` 找到了原来两行商品。第三个 `R1` 仍然是 3,000 分，却把全部金额放到了 A 上，因而冲突。明细比较忽略排列顺序，但不忽略商品代码或各行金额；模型预先拒绝重复代码，才使字典比较有意义。

第四次 `R2` 请求 3,000 分，临时写入的单头随拒绝回滚。第五次用同一号码申请 2,000 分成功。这体现的是**只记成功预留**的语义：没有保存失败请求的参数和响应。若契约规定首次请求即永久绑定操作号，即使失败也必须重放原结果，当前表结构与事务边界不满足该契约。这里的 `replay` 也表示复用已提交事实，并非逐字节返回第一次的 HTTP 响应。

### 9.3 一条 UPDATE 中的三个细节

把首次调用中驱动收到的更新语句折行，可见：

```sql
UPDATE account SET balance=(account.balance - ?), rev=(account.rev + ?)
WHERE account.id = ? AND account.balance >= ? RETURNING id, balance
```

参数依次是 `3000, 1, 17, 3000`。第一，条件和减法都基于数据库正在更新的那一行，程序没有把内存里的旧结果 2,000 当作绝对值写回。第二，这条语句手动递增 `rev`，让下一次按旧实例刷新能察觉变化；它没有要求调用者提供预期版号。若承诺「只允许按用户看到的版本提交」，还需要版本相等条件和对应的拒绝语义。第三，`synchronize_session='fetch'` 让 ORM 同步当前会话中的受影响对象，SQL 中因此还返回了 `id`，而 `s.scalar(debit)` 交付的是显式请求的余额。这项同步不保护其他会话。

`if s.scalar(debit) is None` 不能简写成对真假的测试，恰好扣完时 `0` 是合法结果。这里账户 17 预先存在，单头还有外键；访问不存在的账户可能在插入单头时就失败。不能在一般系统里把零行命中或所有 `IntegrityError` 一律解释成余额不足或重复操作。

### 9.4 事务归调用者所有

`reserve` 在一个干净的新工作范围里接收 `Session`，既不提交也不关闭。`created` 到达调用者时只意味着本次刷新成功。外层 `with F.begin()` 退出后才能将其作为成功结果交付。一次额外故障实验在 `INSERT INTO item` 执行前抛出异常，另开会话读到 `(5000, 1, 0, 0, 0)`；移除故障后，同号可以正常创建。

独立复核还将两次请求的单行金额分别取自 `1、2000、2500、3000、5000、5001`，再区分同号与不同号，共 72 对。每对重新建库，每次操作后直接查询账户、单头及按单分组的明细合计，与按前述规则计算的预期对照。144 次调用中创建 83 次、重放 5 次、同号冲突 25 次、余额不足 31 次。这是边界样本的计数，不代表真实流量分布。

## 10. 让八个连接同时提交

### 10.1 `race.py`：分开测去重和防超额

```python
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from ledger import lab
from reserve import Draft, Rejected, audit, reserve, sample

def race(same, amount):
    gate = Barrier(8, timeout=10)
    with lab() as (engine, F):
        def send(i):
            draft = Draft.model_validate(sample('R1' if same else f'R{i}', amount))
            try:
                with F.begin() as s:
                    s.connection()
                    gate.wait()
                    result = reserve(s, draft)
                return result
            except Rejected as error:
                return str(error)

        with ThreadPoolExecutor(max_workers=8) as pool:
            counts = Counter(pool.map(send, range(8)))
        return sorted(counts.items()), audit(F)

if __name__ == '__main__':
    for args in [(True, None), (False, None), (False, 1000)]:
        print(*race(*args))
```

```text
[('created', 1), ('replay', 7)] (2000, 2, 1, 2, 3000)
[('created', 1), ('insufficient', 7)] (2000, 2, 1, 2, 3000)
[('created', 5), ('insufficient', 3)] (0, 6, 5, 5, 5000)
```

每个线程创建自己的会话，调用 `s.connection()` 先取得连接，在第一条业务写入前等待屏障。这里特意在屏障前取连接，以区别于「创建了八个任务，但只有一个拿到连接」。屏障只安排起跑时点，不保证哪一个线程先成功。结果按状态排序，不依赖获胜者的编号。

同号组每次有一张单、两行明细，其余七次重放。改为不同号后，不能再靠主键去掉其余七张单；阻止它们的是余额条件。最后将每笔改为 1,000 分，五次成功、三次拒绝，版本从 1 到 6，余额恰好为零。这三组另各运行 20 轮，结果一致。

### 10.2 这组结果证明了什么

SQLite 同一数据库同一时刻只有一个写者。这里每个事务在 `BEGIN` 后首先尝试写单头，没有先读旧快照再升级。竞争者可能等待前一位写者结束；当它获得写入机会时，唯一性约束和余额条件一起决定本次结果。实验没有证明有八个写者物理并行，也没有证明换成其他数据库会得到同样的等待、锁和错误码。

如果等待超过驱动设置的锁等待时间，可能得到数据库忙错误。它与余额不足、同号冲突是不同的失败，示例没有把它们折叠成同一个业务拒绝。若发出提交后连接断开，客户端甚至可能不知道操作是否成功。此时用原操作号和原参数核验，比换号重发多保留了判断依据。

## 11. 异步会话中的显式 I/O

### 11.1 `asyncdb.py`：复用事务逻辑，改变等待方式

```python
import asyncio
from contextlib import asynccontextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from sqlalchemy import URL, inspect, select
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.orm import selectinload
from ledger import Account, Base, Hold, configure
from reserve import Draft, reserve, sample

@asynccontextmanager
async def database():
    with TemporaryDirectory() as d:
        url = URL.create('sqlite+aiosqlite', database=str(Path(d) / 'lab.db'))
        engine = create_async_engine(url, connect_args={'timeout': 10})
        configure(engine.sync_engine)
        F = async_sessionmaker(engine, expire_on_commit=False)
        try:
            async with engine.begin() as conn:
                await conn.run_sync(Base.metadata.create_all)
            async with F.begin() as s:
                s.add(Account(id=17, balance=5000))
            yield engine, F
        finally:
            await engine.dispose()

async def main():
    async with database() as (engine, F):
        print(engine.pool.__class__.__name__)
        async with F.begin() as s:
            result = await s.run_sync(reserve, Draft.model_validate(sample('R1')))
        print(result)
        async with F() as s:
            h = await s.get(Hold, 'R1')
            print('unloaded', 'items' in inspect(h).unloaded)
            print('awaited', len(await h.awaitable_attrs.items))
        async with F() as s:
            stmt = select(Hold).options(selectinload(Hold.items))
            h = (await s.scalars(stmt)).one()
        print('detached', [(x.code, x.cents) for x in h.items])

        async def read():
            async with F() as s:
                return await s.scalar(select(Account.balance).where(Account.id == 17))
        print('tasks', await asyncio.gather(read(), read(), read()))

if __name__ == '__main__':
    asyncio.run(main())
```

```text
AsyncAdaptedQueuePool
created
unloaded True
awaited 2
detached [('A', 1800), ('B', 1200)]
tasks [2000, 2000, 2000]
```

`AsyncEngine` 为异步方言提供入口，事件仍注册在它的 `sync_engine` 上。`AsyncConnection.run_sync` 在这里把同步形式的 `Connection` 交给 `create_all`，`AsyncSession.run_sync` 则把当前会话对应的同步 `Session` 交给 `reserve`。二者传入的第一个参数不同，都没有另开一个独立的业务事务。

`run_sync` 经由 greenlet 适配 SQLAlchemy 的数据库调用，函数体在事件循环线程内执行。任意文件读写、同步 HTTP 调用或 `time.sleep` 不会随之自动改成非阻塞调用。另一层的 `aiosqlite` 为每条连接用后台线程和队列处理 SQLite 操作。事件循环可以让出等待时间，但这不会改变 SQLite 对写者数量的限制。相关调度机制见 [[Python 异步编程与 asyncio]]。

### 11.2 一次属性读取可能需要等待

`await s.get(Hold, 'R1')` 已经等到了单头，却没有加载 `items`。检查 `inspect(h).unloaded` 不会取回明细。若直接读 `h.items` 需要发起 SQL，普通属性访问没有给调用者留下 `await` 的位置。在单独的反例中，将检查那一行换成 `print(len(h.items))`，本环境在创建异步游标时抛出 `StatementError`，其 `orig` 是 `MissingGreenlet`，另有游标协程未等待的警告。定位时要看异常链，同时检查具体是哪个属性触发加载。

示例给出了两种途径：继承 `AsyncAttrs` 后通过 `await h.awaitable_attrs.items` 显式取一次；或者在查询里指定 `selectinload`，让负责加载的操作在会话关闭之前完成。也可以针对已知关系使用 `await s.refresh(h, ['items'])`。`expire_on_commit=False` 只避免提交时使已加载属性过期，它不预载集合，也不保证其他事务没有修改这些行。

`await s.scalars(stmt)` 返回缓冲的标量结果，本例接着同步调用 `.one()`。使用 `stream_scalars` 逐批异步消费则要在迭代期间保留所需资源。最后三个读取任务共用的是工厂，每个任务都打开自己的 `AsyncSession`。共享一个会话会同时共享事务进度、对象状态和连接操作，无法用三个 `await` 表达三份彼此独立的提交或回滚。

## 12. 把事务接回 FastAPI

### 12.1 `web.py`：先确定提交结果，再交付回执

```python
from contextlib import asynccontextmanager
from typing import Annotated, Literal
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession
from asyncdb import database
from reserve import Draft, Record, Rejected, reserve, sample

@asynccontextmanager
async def lifespan(app):
    async with database() as (engine, F):
        app.state.engine = engine
        app.state.factory = F
        yield

app = FastAPI(lifespan=lifespan)

async def session(request: Request):
    async with request.app.state.factory() as s:
        yield s

class Receipt(Record):
    ref: str
    total: int
    result: Literal['created', 'replay']

@app.post('/cases/{case_id}/holds')
async def submit(case_id: int, draft: Draft,
                 s: Annotated[AsyncSession, Depends(session)]) -> Receipt:
    if case_id != 17:
        raise HTTPException(404, 'case not found')
    try:
        async with s.begin():
            result = await s.run_sync(reserve, draft, case_id)
            receipt = Receipt(ref=draft.ref, total=draft.total, result=result)
    except Rejected as error:
        raise HTTPException(409, str(error)) from error
    return receipt

if __name__ == '__main__':
    with TestClient(app) as client:
        for raw in [sample('R1'), sample('R1'), sample('R1', 3000),
                    sample('R2'), sample('R2', 2000), sample('R3', 0)]:
            r = client.post('/cases/17/holds', json=raw)
            print(r.status_code, r.json() if r.status_code != 422 else 'invalid')
```

```text
200 {'ref': 'R1', 'total': 3000, 'result': 'created'}
200 {'ref': 'R1', 'total': 3000, 'result': 'replay'}
409 {'detail': 'conflict'}
409 {'detail': 'insufficient'}
200 {'ref': 'R2', 'total': 2000, 'result': 'created'}
422 invalid
```

应用生命周期负责创建和释放引擎，请求依赖创建和关闭会话，端点中的事务块决定这一次预留何时生效。`session` 依赖在 `yield` 前没有发出查询；若在同一个会话里提前读库，自动开启的事务就可能与端点里的 `s.begin()` 冲突。需要把依赖查询纳入统一的事务边界，或明确区分不同工作范围，不能靠多套一层 `begin()` 假设会自动加入已有事务。

`Receipt` 在事务块内构造，只含已知标量。这样可以让回执模型构造失败也触发回滚。只有成功离开事务块，才执行 `return receipt`。FastAPI 后续的响应处理和传输仍可能失败，不能将客户端收到成功与数据库提交视为一次原子操作。另一次测试在引擎的 `commit` 事件、驱动实际提交之前注入异常，测试端观察到 500；移除故障后原号得到 `created`。这不模拟已经提交但丢失响应的情况，后者由正常的第二次 `R1` 调用验证重放路径。

### 12.2 为什么不在依赖退出时顺便提交

本版本 FastAPI 中，默认请求级 `yield` 依赖的退出逻辑可以晚于响应发送；函数级依赖的清理更早。若把业务提交藏进默认请求级依赖的退出段，发送成功时仍可能不知道提交结果。本例让清理只负责释放资源，业务拒绝在事务块外映射成 409。最后一个请求包含零金额，输入校验在进入端点之前以 422 拒绝。

`with TestClient(app)` 运行了应用生命周期和进程内 ASGI 请求，没有启动公网服务。工单号判断只限定合成数据，不构成认证或授权。若多租户共享一张表，操作号的唯一范围、旧回执的可见性、账户更新条件都要绑定可信主体与对象范围；不能让持有一个 `ref` 的人直接读取别人的结果。数据库本地事务也不能撤回已经由远端执行的支付。

## 13. 与 MyBatis 和 Spring 对照

### 13.1 两种会话记住的内容不同

在 MyBatis 3.6.0 中，`SqlSession` 调用映射语句，`resultMap` 可以把查询结果装配成复杂对象。默认会话级本地缓存可复用相同映射查询与参数产生的结果，因而再次查询可能拿到同一个 Java 对象。把对象的余额字段改成 2,000，可能影响本会话里观察到的缓存结果，却不会仅凭这次赋值自动安排一条更新。持久化仍要执行映射的写操作。`DefaultSqlSession` 记录是否执行过使事务需要提交的操作，与 SQLAlchemy 跟踪每个映射实例的属性历史不同。

反过来，SQLAlchemy 会话内两条不同查询可以命中同一个对象，却都发出了 SQL。拿对象引用相等来证明任一框架「缓存了整条查询」，都遗漏了证据。判断方法是同时记录驱动实际执行的语句、改变发生在哪一层，以及新事务能读到什么。MyBatis 的嵌套查询也会形成 N+1；连接结果映射与按父键批量查询同样要在行数与往返之间权衡。

### 13.2 谁拥有事务边界

MyBatis-Spring 4.1.0 的 `SqlSessionTemplate` 可以由多个 DAO 共用，实际操作使用与当前 Spring 事务关联的会话。以基于数据源的事务管理为例，事务管理器与 `SqlSessionFactory` 要指向同一数据源，业务代码不手动提交或关闭 Spring 管理的 `SqlSession`。可共享的模板不等于可并发改变的底层会话。这一点与本章共享工厂而不共享工作会话有相似之处，但工厂并不提供 Spring 的事务上下文查找语义。

Spring Framework 7.1.1 的常规代理式 `@Transactional` 在调用穿过代理时生效，默认传播为 `REQUIRED`，默认回滚规则覆盖 `RuntimeException` 和 `Error`，受检异常要看具体配置。SQLAlchemy 这里依靠显式上下文，普通 Python 异常离开块也会触发回滚。前者要查代理和回滚规则，后者要查谁开启了事务、异常在哪一层被捕获，不能把一个装饰符或上下文的外形当作相同的传播机制。

`begin_nested` 的保存点更接近支持 JDBC 保存点时的 `PROPAGATION_NESTED`；`REQUIRES_NEW` 则是独立物理事务，外层回滚不自动撤销它已经提交的结果。更多传播语义见 [[Spring 核心机制：IoC、AOP 与事务]]。本节依据上述版本官方文档与源码对照，没有执行 Java 联调或比较两端性能。

## 14. 从连接池到故障定位

### 14.1 两种等待发生在不同地方

文件型同步实验打印 `QueuePool`，异步实验打印 `AsyncAdaptedQueuePool`。以这里的队列池为例，有限的 `pool_size=5` 和 `max_overflow=10` 允许一个池同时借出至多 15 条连接；并非创建引擎时立刻开好 15 条连接。超出常驻容量的额外连接归还时不一定保留。多进程各有自己的池，估算总预算还要考虑实际进程数和其他访问数据库的服务。

在一个额外对照中，把第二个引擎改成 `pool_size=1, max_overflow=0, pool_timeout=0.02`，持有第一条连接再借第二条，得到了 SQLAlchemy 的 `TimeoutError`，归还后又可以借出。此时第二个调用还没拿到连接，调高 SQLite 的锁等待时间没有作用。`ledger.py` 的 `connect_args={'timeout': 10}` 则交给 SQLite 驱动，处理已经取得连接后遇到的数据库锁等待。

第 10 节的屏障正好能说明这个区别。若它要求八条连接都到齐，却只允许池同时借出五条，先拿到连接的线程会等尚未拿到连接的线程，直到某一侧超时。此时根本还没测到余额竞争。

### 14.2 一条排查路径

若页面显示预留成功而重查找不到单头，先检查响应是否早于提交、是否查了同一个文件与操作号，再看查询处的会话和数据库快照。若账上已有单头却少了明细，检查写入是否共用事务、异常是否在块内被吞掉，并用独立会话对照实际数据。若数据正确但列表越来越慢，再对照父行数、查询次数和连接持有时间。把这些观察拆开，就能分别检验请求、对象、SQL 和事务，而不必先猜测是哪一层「缓存有问题」。

## 15. 小结与练习

一笔预留可以经历三个清晰可辨的时点：Python 对象已改变，SQL 已经执行，数据库事务已提交。身份映射使多次查询能指向同一对象，事务隔离决定查询能看到哪个版本，唯一约束和条件更新则让不同请求在同一个写入边界上裁决。异步接口改变了等待方式，不改变这几个时点的含义。

1. 给 `unit.py` 的 `x` 增加一次提交前的余额修改。分别在刷新前、刷新后和提交后用另一条连接读取，记录何时能看见工单 18。让读者在写者提交前结束读事务，再对照 WAL 下保留旧快照的结果。
2. 修改 `load.py`，让其中一张单没有明细，另一张有很多行。比较三种策略返回的父对象数、明细数和传输的结果行数。若将外连接预加载改为内连接，重新核对空单是否还在。
3. 给预留请求增加预期版本。构造同号同参数重试、异号旧版本和余额恰好归零三种情况，写出各自应返回的结果，再检查版本条件放在识别重放之前或之后有什么影响。
