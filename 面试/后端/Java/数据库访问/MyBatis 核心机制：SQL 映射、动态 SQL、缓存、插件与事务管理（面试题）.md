---
uid: 2026-12-31-0004
title: MyBatis 核心机制：SQL 映射、动态 SQL、缓存、插件与事务管理（面试题）
type: interview
domain: 面试
stack: mybatis
topic: 数据库访问/SQL 映射与事务管理
status: seed
created: 2026-12-31
updated: 2026-12-31
source:
  - "用户指派 MyBatis 专题配套题；根据对应学习笔记、H2 数据库对照实验及下列官方文档和版本源码整理。"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/site/markdown/configuration.md"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/site/markdown/dynamic-sql.md"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/site/markdown/java-api.md"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/site/markdown/sqlmap-xml.md"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/site/markdown/getting-started.md"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/site/markdown/transactions.md"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/site/markdown/sqlsession.md"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/site/markdown/mappers.md"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/site/markdown/factorybean.md"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/binding/MapperRegistry.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/binding/MapperProxy.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/binding/MapperMethod.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/session/Configuration.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/session/defaults/DefaultSqlSession.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/builder/xml/XMLMapperBuilder.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/builder/xml/XMLStatementBuilder.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/mapping/MappedStatement.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/mapping/BoundSql.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/reflection/ParamNameResolver.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/scripting/xmltags/XMLScriptBuilder.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/scripting/xmltags/DynamicSqlSource.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/scripting/xmltags/ForEachSqlNode.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/scripting/xmltags/TextSqlNode.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/scripting/defaults/RawSqlSource.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/scripting/defaults/DefaultParameterHandler.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/executor/BaseExecutor.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/executor/SimpleExecutor.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/executor/ReuseExecutor.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/executor/CachingExecutor.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/executor/BatchExecutor.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/executor/resultset/DefaultResultSetHandler.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/executor/statement/PreparedStatementHandler.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/cache/decorators/TransactionalCache.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/plugin/Plugin.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/plugin/InterceptorChain.java"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/main/java/org/mybatis/spring/SqlSessionTemplate.java"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/main/java/org/mybatis/spring/SqlSessionUtils.java"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/main/java/org/mybatis/spring/SqlSessionFactoryBean.java"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/main/java/org/mybatis/spring/transaction/SpringManagedTransaction.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/data-access/transaction/declarative/annotations.adoc"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/data-access/transaction/declarative/rolling-back.adoc"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-jdbc/src/main/java/org/springframework/jdbc/datasource/DataSourceTransactionManager.java"
  - "https://github.com/h2database/h2database/blob/version-2.6.260/h2/src/docsrc/html/features.html"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/session_basics.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/queryguide/relationships.rst"
  - "https://github.com/openjdk/jdk/blob/jdk-25-ga/src/java.sql/share/classes/java/sql/Statement.java"
  - "https://github.com/openjdk/jdk/blob/jdk-25-ga/src/java.sql/share/classes/java/sql/PreparedStatement.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/builder/annotation/MapperAnnotationBuilder.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/mapping/ParameterMapping.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-tx/src/main/java/org/springframework/transaction/support/TransactionSynchronization.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-tx/src/main/java/org/springframework/transaction/support/AbstractPlatformTransactionManager.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/cache/decorators/SerializedCache.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/mapping/CacheBuilder.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-tx/src/main/java/org/springframework/transaction/support/TransactionSynchronizationManager.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-jdbc/src/main/java/org/springframework/jdbc/datasource/DataSourceUtils.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/builder/ParameterMappingTokenHandler.java"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/main/java/org/mybatis/spring/MyBatisExceptionTranslator.java"
  - "https://github.com/h2database/h2database/blob/version-2.6.260/h2/src/main/org/h2/jdbc/JdbcPreparedStatement.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-core/src/main/java/org/springframework/core/Ordered.java"
  - "https://github.com/h2database/h2database/blob/version-2.6.260/h2/src/main/org/h2/res/help.csv"
related:
  - "[[MyBatis 核心机制：SQL 映射、动态 SQL、缓存、插件与事务管理]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[MyBatis 核心机制：SQL 映射、动态 SQL、缓存、插件与事务管理]]"
tags:
  - domain/面试
  - stack/mybatis
  - type/interview
  - status/seed
---

# MyBatis 核心机制：SQL 映射、动态 SQL、缓存、插件与事务管理（面试题）

> 对应 [[MyBatis 核心机制：SQL 映射、动态 SQL、缓存、插件与事务管理]]。涉及实现和实测数字的回答限定于 MyBatis 3.6.0、MyBatis-Spring 4.1.0、Spring Framework 7.1.1、H2 2.6.260。案例中工单 17 初始可用额度为 5,000 分，已有两笔各 300 分的历史预留 A 和 B。

## 1 从接口到 JDBC

### Q1 一次 `ledger.balance(17)` 如何变成数据库查询？

**标准答案**：Mapper 代理把接口方法解析为映射命令和调用方式，`MapperMethod` 根据返回类型调用 `SqlSession.selectOne`。映射定义生成本次 `BoundSql`，执行器检查可用缓存。需要查库时，语句处理器准备 JDBC 语句，参数处理器绑定值，查询后由结果集处理器装配结果。

**追问**：Mapper 方法调用数能否直接代表查询次数？——不能。缓存命中可能不查库；一次父查询还可能触发多次嵌套查询。

### Q2 已经获得 Mapper 代理，调用方法却提示找不到映射，先检查什么？

**标准答案**：先查实际使用的 `Configuration` 是否包含 `lab.Ledger.balance`。核对接口全限定名、XML 的 `namespace`、语句 ID 和构建产物中的资源路径。代理工厂已登记与某条语句已加载是两件事。

**追问**：为什么源码里能看到 XML 仍可能失败？——文件不一定进入运行类路径，也可能被装入另一个数据源对应的会话工厂。

### Q3 Java 接口能重载，为什么不能靠重载选择两条同名 XML 语句？

**标准答案**：常规映射查找按接口名与方法名构造语句标识，不把形参类型签名加入 XML 的 ID。Java 可以区分重载，但两份同名映射不能由此获得不同的语句身份。

**追问**：代理内部以 `Method` 为键缓存调用描述，是否解决了这个问题？——没有。缓存可以区分方法，最终查找的语句标识仍可能相同。

### Q4 `MappedStatement`、`SqlSource` 和 `BoundSql` 分别描述什么？

**标准答案**：`MappedStatement` 保存语句 ID、命令类型、SQL 来源、结果映射和缓存策略等定义。`SqlSource` 负责根据输入生成执行所需的信息。`BoundSql` 描述本次 SQL、按位置排列的参数映射及参数上下文。

**追问**：同一条映射为什么会产生不同数量的问号？——动态条件和集合长度会改变本次生成的 SQL，不需要重新登记映射。

### Q5 余额接口返回 `Integer`，为什么不直接用 `int`？

**标准答案**：在本例非空余额列的约束下，没有工单可用 `null` 表示，余额耗尽是 `0`。`selectOne` 没有映射结果时可返回 `null`，普通基本类型返回值无法承接它，Mapper 会报告绑定错误。

**追问**：如果查出多条结果呢？——`selectOne` 对多个映射结果抛出 `TooManyResultsException`，不会自动挑第一条。连接查询的物理行数与映射结果个数还需分开看。

## 2 参数绑定与动态 SQL

### Q6 `take(17, 3000)` 只有两个参数，为什么会产生四个 JDBC 绑定位置？

**标准答案**：每次出现 `#{...}` 都对应一个参数位置。更新表达式、工单号条件、正数检查和余额条件依次绑定 `3000, 17, 3000, 3000`。绑定顺序由最终 SQL 中的占位位置决定，不按方法签名去重。

**追问**：从哪里检查参数位和 Java 值的关系？——检查最终 `BoundSql` 的参数映射及附加参数，再看 `DefaultParameterHandler` 选择的值与 `TypeHandler`。

### Q7 多参数方法省略 `@Param` 为什么在更换构建环境后可能失效？

**标准答案**：可供表达式使用的真实参数名与编译时是否保留参数名、`useActualParamName` 等因素有关。`@Param` 明确了 XML 与接口之间的名字契约，多参数通常还能通过通用别名访问。

**追问**：只有一个参数时可以一律当成带 `param1` 的 Map 吗？——不能。单个未标注的简单对象、集合和数组等有不同的传递或包装规则。

### Q8 `#{}` 与 `${}` 都能把 Java 值带进 SQL，差别在哪个阶段？

**标准答案**：默认预处理路径中，前者创建值占位和参数映射，执行时通过 JDBC 绑定；后者在构造 SQL 文本时直接替换片段。未经约束的外部文本可能改变语句结构，不能直接作为替换内容。

**追问**：排序字段是不是只能用文本替换？——不是。可以把外部选项映射为有限枚举，用 `<choose>` 或 `<if>` 选择固定片段。普通值占位符也不能把列名字符串转成标识符。

### Q9 SQL 中有参数占位符就属于动态 SQL 吗？

**标准答案**：不一定。固定文本中的 `#{id}` 可以在装载阶段解析，实测 `balance` 与 `take` 使用 `RawSqlSource`。`search` 需要根据条件和循环生成文本，使用 `DynamicSqlSource`。

**追问**：固定 SQL 的参数值何时确定？——占位结构可以预先确定，每次调用仍要读取本次实参并绑定。

### Q10 空 ID 集合为什么可能意外查出所有工单？

**标准答案**：空集合不会让 `<foreach>` 自动生成恒假条件。若没有其他筛选，循环不输出内容，`<where>` 也可能不输出，查询范围因此扩大。本例约定 `null` 为未筛选，空集合必须走 `1 = 0`。删除这个分支后实际返回了三张工单。

**追问**：设置 `nullable="true"` 能修复范围问题吗？——不能。它处理空引用的求值行为，不定义空集合的业务含义。若集合代表权限，还需独立规定缺失权限时拒绝访问。

### Q11 `<where>` 和 `<set>` 可以保证动态更新安全吗？

**标准答案**：它们主要处理关键字和连接符，不能保证有可更新字段、更新范围足够窄或业务条件完整。工单号、额度下界等必要条件不能因可选参数缺失而被整体省略。

**追问**：如何覆盖最容易漏掉的动态分支？——分别测试未传、空集合、重复键、无匹配值、零下界与等额边界，同时核对最终 SQL 的参数数量和实际返回结果。

## 3 结果装配与访问成本

### Q12 查询返回 `List<Integer>`，XML 为什么用 `resultType="int"`？

**标准答案**：`resultType` 表达每个结果元素的目标类型，集合由列表查询收集。需要显式定义列名、构造参数、关联对象或集合装配关系时可改用 `resultMap`。

**追问**：一列被映射成错误的 Java 值，应只检查 SQL 吗？——还要检查列标签、属性映射、目标类型、空值表达和实际使用的类型处理器。

### Q13 左连接返回四行，为什么最终只有三张工单？

**标准答案**：父 `<id>` 按工单号标识父对象，子 `<id>` 按操作号标识明细。17 号的两行属于同一父对象，分别挂入 A、B；18 号右表为空；19 号挂入 C。结果处理器按行键及其与父键的组合装配对象。

**追问**：`notNullColumn="ref"` 在这里的意义是什么？——用非空操作号判断是否存在实际子记录，避免将左连接的空侧装配为虚构明细。

### Q14 同一工单两笔等额预留，为什么映射后只剩一笔？

**标准答案**：先检查子结果映射是否误把金额当成唯一标识。实测将 `amount` 作为子 `<id>` 后，两笔 300 分的结果被视为同一个明细，只保留了 A。应使用真正区分记录的键，需要时组合多个列。

**追问**：只对比父对象数量和 SQL 次数能查出这个错误吗？——不能。这两个数字都可以不变。测试还要核对每个父对象下的操作号和金额。

### Q15 只有三张工单时，如何验证关联加载会随父记录数增加而增加查询？

**标准答案**：在无二级缓存、不同父键、立即加载的条件下记录 `StatementHandler.query`。三张工单时嵌套查询为 4 次，加入 98 张无明细工单后为 102 次；左连接两次都是 1 次。没有明细也需要查询才能知道集合为空。

**追问**：改成延迟加载就能消除问题吗？——如果最终遍历了所有明细，仍可能逐个发出查询。需要观察真实访问范围。

### Q16 连接查询只有一次，为什么仍可能不适合按工单分页？

**标准答案**：连接结果按行展开，数据库限制的是结果行数，可能把同一工单的两张预留单截到不同页，还会重复传输父列。先分页取得稳定排序的父键，再按键集合批量取明细，可让分页单位与工单一致。

**追问**：两次查询是否自然对应同一时刻的数据？——不一定。需要结合事务边界、隔离级别和业务对一致性的要求判断。

## 4 会话缓存与共享缓存

### Q17 四次读取余额只有三次查询，如何推导是哪一次命中？

**标准答案**：关闭二级缓存并使用 `SESSION`，顺序执行 `balance(17)` 两次、`fresh(17)`、`fresh(19)`。第二次重用第一条的本地结果；第三次语句 ID 不同，第四次输入值不同。键还包含实际 SQL、分页边界和存在时的环境标识。

**追问**：`balance` 和 `fresh` 引用了同一个 `<sql>`，为什么仍不合并？——片段展开后的文本可以相同，但两个映射语句的 ID 不同。

### Q18 关闭 `useCache` 后为何还能读到刚才手动改过的对象？

**标准答案**：这个选项针对二级查询缓存。本例 `joined` 已关闭它，但 `SESSION` 下相同查询可以返回本地缓存中的同一对象，修改后再次读取就得到 7。换成 `STATEMENT` 后第二次顶层调用重新查到 5,000。

**追问**：随后执行 `commit()` 会把 7 写入表吗？——不会。这里只改了普通 Java 字段，没有执行相应的映射写操作。

### Q19 条件更新影响零行，为什么下一次仍重新查询？

**标准答案**：`BaseExecutor.update()` 在进入具体写操作前就清理本地缓存，此时尚不知道数据库会影响几行。即便余额不足，前一次查询结果也可能已经被清除。

**追问**：清完本地缓存是否必然读到其他事务最新提交的值？——不必然。共享缓存和数据库当前事务能看到的版本仍要分别核实。

### Q20 开启 `cacheEnabled` 后，两个会话为什么还可能各查一次？

**标准答案**：全局开关只表示支持缓存。还要有对应缓存实例、允许使用缓存的语句、可匹配的键和已发布的条目。两个工厂即便映射同名，默认内存缓存也不一定是同一实例。

**追问**：真实调用顺序是先查一级、再查二级吗？——普通查询经过 `CachingExecutor` 时先检查可用的二级缓存；未命中后才进入基础执行器的本地查询路径。

### Q21 二级缓存为什么不是一查完就能被另一个会话读到？

**标准答案**：`TransactionalCache` 暂存待加入项和失效意图。例子中首次查询后共享缓存大小仍为 0，原生提交后为 1，另一个会话再查时计数没有增加。需要回滚的写事务则丢弃相应待处理变化。

**追问**：默认读写缓存与 `readOnly="true"` 有什么区别？——默认实现通过序列化隔离副本，要求所缓存的对象图能序列化。只读模式可能共享实例，调用者不能随意修改它。

### Q22 原生会话只执行普通查询，调用 `rollback()` 后关闭，为什么共享缓存仍可能增加？

**标准答案**：本版 `DefaultSqlSession` 根据非自动提交、脏标记和强制参数决定是否要求真正回滚。干净会话的默认回滚不一定丢弃待发布项，随后正常关闭可能发布它。实验中普通回滚再关闭大小为 1，强制回滚再关闭为 0。

**追问**：能据此说有写入的事务回滚也会发布其未提交结果吗？——不能。普通映射写入会改变脏标记。还应区分原生回滚和 Spring 提交阶段后续失败的不同路径。

### Q23 另一个程序改了表，`clearCache()` 后为什么还读到旧余额？

**标准答案**：`clearCache()` 清的是当前会话的本地缓存。旁路更新没有调用该命名空间中的映射写语句，无法自动通知它的二级缓存。本例更新后 `balance` 返回 5,000，首次调用绕过共享缓存的 `fresh` 才返回 4,700。

**追问**：用 `<cache-ref>` 能解决所有跨系统写入吗？——不能。它能让指定映射引用同一个缓存实例，不能让独立的 JDBC 写入或其他进程自动遵循这套失效协议。

## 5 插件、执行器与批处理

### Q24 为了统计查库次数，为什么拦截 `StatementHandler.query` 而不是只拦截 `Executor.query`？

**标准答案**：执行器调用后仍可能命中缓存，语句处理器更靠近 JDBC 执行。本例在 `proceed()` 正常返回后计数，反映普通查询成功走完这一层的次数，不是所有数据库操作总数。

**追问**：另外两个插件接口各能观察什么？——`ParameterHandler` 可观察参数绑定，`ResultSetHandler` 可观察结果处理。参数、结果和日志都应考虑敏感数据边界。

### Q25 写了 `@Intercepts`，为什么目标调用仍未被统计？

**标准答案**：核对插件是否注册在实际工厂、目标是否属于可拦截接口、方法名与完整参数类型是否匹配，以及该路径是否经过代理。不同重载、内部直接调用、缓存命中和不同执行模式都可能改变观察结果。

**追问**：先后注册 A 和 B，都使用标准包装且拦截同一个方法，前置逻辑谁先执行？——通常 B 在外层，B 先于 A 进入；正常返回时顺序相反。

### Q26 `REUSE` 把准备次数从 3 降到 1，为什么查询仍是 3 次？

**标准答案**：`REUSE` 在执行器内按 SQL 文本复用 JDBC 语句，换参数后仍要执行。依次读 17、18、19、17，最后一次是本地结果命中。`SIMPLE` 与 `REUSE` 都有三次查询，但语句准备次数不同。

**追问**：动态搜索的 ID 数量变化会影响复用吗？——占位数量变化会改变 SQL 文本，不能只按同一个 Mapper 方法判断是否复用。

### Q27 为什么 `BATCH` 下不能用 `take(...) == 1` 决定是否插入预留单？

**标准答案**：当前 `BatchExecutor` 在入队时返回占位常量，实际影响行数要在批次执行后检查。对依赖上一条写入结果的业务，需要在做决定前得到可靠的执行结果。

**追问**：刷新后是否总能逐条拿到精确行数？——不一定。H2 示例得到 `[1, 0]`，JDBC 也允许成功但行数未知的 `SUCCESS_NO_INFO`，失败还可能带部分执行结果。

### Q28 `take → record → take` 为什么形成三组批次？

**标准答案**：本版只在当前映射语句与实际 SQL 都相同的相邻写入之间复用批次。中间的插入切换了语句，最后一次扣减另起一组。执行器不会为了合并而任意改变业务顺序。

**追问**：`flushStatements()` 已经执行成功，还能回滚吗？——可以。在未提交的本地事务中，刷新把批次交给驱动，提交才结束事务；本例刷新后看见 2,000，回滚后独立读取为 5,000。

## 6 Spring 事务与并发核账

### Q29 怎样确认两次 Mapper 操作确实参加了同一个 Spring 本地事务？

**标准答案**：检查调用是否进入事务代理、管理器和 `SqlSessionFactoryBean` 是否使用同一个数据源、模板是否获得当前事务绑定的会话。再让第二次写入明确失败，退出事务后通过独立连接同时核对余额和回执。

**追问**：为什么只看两个 Mapper 是否由同一个 Spring 容器创建不够？——容器里可以同时存在多个数据源、会话工厂和事务管理器，Bean 的归属不能证明资源已经正确绑定。

### Q30 为什么两次调用都抛重复键异常，最后余额却分别为 5,000 和 2,000？

**标准答案**：通过事务代理调用 `reserve` 时，第二条插入失败会让已执行的扣减一起回滚。没有外层事务时，从未标注事务的 `self` 内部调用 `reserve` 绕开代理，第一笔扣减已独立生效，插入失败无法撤销它。

**追问**：如果上层已经开启事务，是否一定出现部分提交？——不一定。要检查现有事务、实际传播行为和异常是否越过事务边界，而不能只看内部调用这一处。

### Q31 同一模板调用两次查询，事务内外的查询计数为什么不同？

**标准答案**：关闭二级缓存后，事务外两次独立调用各获得并释放会话，查库两次。进入同一事务后，同一工厂绑定的会话可以复用本地结果，两次只新增加一次查询。模板本身不永久持有这次业务的本地结果。

**追问**：能否在该事务中另取一个模板切换为 `BATCH`？——本版已有不同执行器类型的会话绑定时会拒绝切换。也不能直接在受管模板上手工提交。

### Q32 `SqlSession.commit()` 被调用了，为什么 JDBC 事务仍可能没有提交？

**标准答案**：在本例 Spring 托管连接上，MyBatis 的会话提交负责处理执行器和缓存，`SpringManagedTransaction` 不会替事务管理器提前提交受管连接。真正的物理提交在 Spring 的事务管理器中完成。

**追问**：哪个阶段可以同时看到会话提交和物理事务未结束？——本版 MyBatis-Spring 在 `beforeCommit` 回调中提交会话，后续回调仍可能失败。

### Q33 如何证明 2,000 的旧余额来自二级缓存，而非数据库回滚失败？

**标准答案**：用两个开关做对照：二级缓存是否开启，提交前故障发生在顺序 998 还是 1000。MyBatis 回调顺序是 999。四组失败后独立核账都是 5,000，只有开缓存且较晚失败时 `balance` 返回 2,000，期间没有新增查询；`fresh` 读到 5,000。

**追问**：移除事务内扣减后的余额查询，会发生什么？——本例没有了待发布的 2,000。额外对照中，四组事务外余额查询都返回 5,000。这个现象依赖具体读写路径，不是所有回滚都会污染缓存。

### Q34 八个不同操作号各预留 1,000 分，怎样判断是否超额？

**标准答案**：以条件更新在数据库内检查剩余额度，成功后在同一事务写单。初始 5,000 分，本次八个调用中五个成功、三个因条件不满足失败，最终余额为零，新增五张单，合计 5,000 分。还要确认每个线程的异常都被主测试读取。

**追问**：如果改成各预留 3,000 分呢？——本次只有一笔成功，剩 2,000。两组分别覆盖恰好扣完与仍有余额但不足一笔的情况。

### Q35 八次使用同一操作号，最终只落一张单，是否已经实现了成功重放？

**标准答案**：没有。本次按每笔 500 分设计，让额度足够覆盖所有请求。同号竞争得到一笔成功、七次重复键异常，余额为 4,500。这证明重复插入没有留下额外扣减，不代表调用方重试时拿到了同一份成功结果。

**追问**：还缺什么才能区分重放和同号冲突？——需要把稳定操作号与关键业务输入及已提交结果关联。失败事务结束后核对既有回执，同号同参才能按契约重放；同号异参不能直接当作成功。

## 实战复盘

（由用户补充：项目里的映射配置、故障证据、数据核对结果、实际修复和答不上来的点。）
