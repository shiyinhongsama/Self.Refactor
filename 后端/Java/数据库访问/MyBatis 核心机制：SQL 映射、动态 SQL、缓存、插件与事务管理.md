---
uid: 2026-12-31-0003
title: MyBatis 核心机制：SQL 映射、动态 SQL、缓存、插件与事务管理
type: concept
domain: 后端
stack: mybatis
topic: 数据库访问/SQL 映射与事务管理
status: seed
created: 2026-12-31
updated: 2026-12-31
source:
  - "用户指派 MyBatis 核心机制专题，沿用退款额度预留案例。依据下列版本文档、源码与本机 H2 实验，区分原生会话、Spring 托管事务及缓存可见性。"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/site/markdown/configuration.md"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/site/markdown/dynamic-sql.md"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/site/markdown/java-api.md"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/site/markdown/sqlmap-xml.md"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/site/markdown/getting-started.md"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/site/markdown/index.md"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/site/markdown/transactions.md"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/site/markdown/sqlsession.md"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/site/markdown/mappers.md"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/site/markdown/factorybean.md"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/pom.xml"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/pom.xml"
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
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/main/java/org/mybatis/spring/mapper/MapperFactoryBean.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/data-access/transaction/declarative/annotations.adoc"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/data-access/transaction/declarative/rolling-back.adoc"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/data-access/transaction/programmatic.adoc"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-jdbc/src/main/java/org/springframework/jdbc/datasource/DataSourceTransactionManager.java"
  - "https://github.com/h2database/h2database/blob/version-2.6.260/h2/src/docsrc/html/features.html"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/session_basics.rst"
  - "https://github.com/sqlalchemy/sqlalchemy/blob/rel_2_1_10/doc/build/orm/queryguide/relationships.rst"
  - "https://github.com/openjdk/jdk/blob/jdk-25-ga/src/java.sql/share/classes/java/sql/Statement.java"
  - "https://github.com/openjdk/jdk/blob/jdk-25-ga/src/java.sql/share/classes/java/sql/PreparedStatement.java"
  - "https://github.com/openjdk/jdk/blob/jdk-25-ga/src/java.sql/share/classes/java/sql/Connection.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-jdbc/src/main/java/org/springframework/jdbc/core/JdbcTemplate.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-context/src/main/java/org/springframework/context/annotation/AnnotationConfigApplicationContext.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-tx/src/main/java/org/springframework/transaction/annotation/EnableTransactionManagement.java"
  - "https://github.com/h2database/h2database/blob/version-2.6.260/h2/src/main/org/h2/jdbcx/JdbcDataSource.java"
  - "https://github.com/junit-team/junit-framework/blob/r6.1.3/documentation/modules/ROOT/pages/writing-tests/assertions.adoc"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/builder/annotation/MapperAnnotationBuilder.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/session/defaults/DefaultSqlSessionFactory.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/mapping/ParameterMapping.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/executor/statement/StatementHandler.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/plugin/Interceptor.java"
  - "https://github.com/junit-team/junit-framework/blob/r6.1.3/documentation/modules/ROOT/pages/running-tests/build-support.adoc"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-tx/src/main/java/org/springframework/transaction/support/TransactionSynchronization.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-tx/src/main/java/org/springframework/transaction/support/AbstractPlatformTransactionManager.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/cache/decorators/SerializedCache.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/builder/MapperBuilderAssistant.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/mapping/CacheBuilder.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-tx/src/main/java/org/springframework/transaction/support/TransactionTemplate.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-tx/src/main/java/org/springframework/transaction/support/TransactionSynchronizationManager.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-jdbc/src/main/java/org/springframework/jdbc/datasource/DataSourceUtils.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-context/src/main/java/org/springframework/context/annotation/Configuration.java"
  - "https://github.com/openjdk/jdk/blob/jdk-25-ga/src/java.base/share/classes/java/util/concurrent/ExecutorService.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/builder/ParameterMappingTokenHandler.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/transaction/jdbc/JdbcTransaction.java"
  - "https://github.com/openjdk/jdk/blob/jdk-25-ga/src/java.base/share/classes/java/util/concurrent/CyclicBarrier.java"
  - "https://github.com/openjdk/jdk/blob/jdk-25-ga/src/java.base/share/classes/java/util/concurrent/Executors.java"
  - "https://github.com/openjdk/jdk/blob/jdk-25-ga/src/java.base/share/classes/java/util/concurrent/Future.java"
  - "https://github.com/mybatis/spring/blob/mybatis-spring-4.1.0/src/main/java/org/mybatis/spring/MyBatisExceptionTranslator.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-jdbc/src/main/java/org/springframework/jdbc/support/SQLExceptionSubclassTranslator.java"
  - "https://github.com/h2database/h2database/blob/version-2.6.260/h2/src/main/org/h2/jdbc/JdbcPreparedStatement.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/scripting/xmltags/WhereSqlNode.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/scripting/xmltags/TrimSqlNode.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/builder/xml/XMLIncludeTransformer.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/resources/org/apache/ibatis/builder/xml/mybatis-3-mapper.dtd"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/binding/MapperProxyFactory.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/executor/statement/RoutingStatementHandler.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/plugin/Invocation.java"
  - "https://github.com/mybatis/mybatis-3/blob/mybatis-3.6.0/src/main/java/org/apache/ibatis/session/SqlSession.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-core/src/main/java/org/springframework/core/Ordered.java"
  - "https://github.com/h2database/h2database/blob/version-2.6.260/h2/src/main/org/h2/res/help.csv"
related:
  - "[[MyBatis 核心机制：SQL 映射、动态 SQL、缓存、插件与事务管理（面试题）]]"
  - "[[Java 泛型、反射、注解与动态代理]]"
  - "[[Spring 核心机制：IoC、AOP 与事务]]"
  - "[[数据库索引与事务]]"
  - "[[SQL 优化与执行计划]]"
  - "[[缓存问题与一致性：穿透、击穿、雪崩、双写与分布式锁]]"
  - "[[SQLAlchemy 核心机制：ORM、会话管理、事务与异步数据库访问]]"
tags:
  - domain/后端
  - stack/mybatis
  - type/concept
  - status/seed
---

# MyBatis 核心机制：SQL 映射、动态 SQL、缓存、插件与事务管理

工单 17 还有 5,000 分可以退款。服务要预留 3,000 分，先扣减可用额度，再写入一张带操作号的预留单。如果写单失败，额度应当回到 5,000 分。现在，直接查表得到 5,000，应用的 `balance(17)` 却返回 2,000。究竟是事务没有回滚，还是查询没有到达数据库？

要回答这个问题，必须能沿着一次 Java 方法调用找到实际执行的 SQL，再沿相反方向说明返回值从哪里来。MyBatis 允许开发者直接定义 SQL、参数和结果映射。它负责将方法调用接到 JDBC 上，但操作号是否唯一、零行更新意味着什么、哪几次写入共同提交，仍然需要在应用和数据库之间明确约定。

本章先从一次查询建立映射，再逐步加入对象装配、缓存、批处理和 Spring 事务。第 13 节会用四组对照重现开头的读数差异。所有实验只访问当前测试进程内的合成数据。

## 1. 从一条 SQL 到一个 Java 方法

假如直接使用 JDBC，读取余额需要取得连接，准备 `select cents from account where id = ?`，给第一个参数绑定工单号，执行语句，移动结果集游标，读取列并关闭资源。如果没有任何记录，还得决定返回什么。换成 MyBatis，调用方可以写 `Integer cents = ledger.balance(17)`，但这些步骤并没有消失。

这里有两份契约。**输入契约**规定如何从方法参数得到 SQL 文本与有序绑定值；**输出契约**规定如何把结果行变成对象，以及允许返回几个对象。`Integer` 可以区分工单不存在时的 `null` 与余额耗尽时的 `0`。本例还有 `cents not null`，否则无记录与一行空值仍可能混淆。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 23
    nodeSpacing: 14
    padding: 10
    wrappingWidth: 130
---
flowchart TD
  A[业务方法] --> B[Mapper 代理]
  B --> C[SqlSession]
  C --> D[执行器]
  D --> E[命中查询缓存]
  D --> F[准备语句与绑定]
  F --> G[数据库执行]
  G --> H[结果映射]
  E --> I[返回 Java 结果]
  H --> I
  classDef app fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef mapper fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef store fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,I app
  class B,C,D,E,F,H mapper
  class G store
```

这张图画的是普通列表或单值查询，省略了异常和游标。调用一次 Mapper 不保证恰好执行一条 SQL。命中查询缓存可能不执行，嵌套加载可能执行多条，批处理写入则可能暂时只进入驱动的批次。

## 2. 搭建可重复的账本实验

### 2.1 版本与文件布局

本机使用 Temurin 25.0.4.1、Maven 3.9.11，编译目标为 Java 17。MyBatis 3.6.0 自身的构建基线是 Java 11；MyBatis-Spring 4.1.0 的构建基线是 Java 17。后者标签下的兼容表仍以 4.0 系列列示 Spring 7 和 MyBatis 3.5+，其 POM 使用 Spring 7.0.8 和 MyBatis 3.5.19。下面显式组合 Spring Framework 7.1.1 和 MyBatis 3.6.0，并用实际测试确认本章走到的路径，不把它说成上游构建的原始组合。

在空目录中保存下面 11 个文件。为让所有对照共用一份可销毁的数据库，示例都放在 Maven 测试源集；真实服务中的 Mapper、映射文件和事务服务属于主代码或主资源。项目不依赖 Spring Boot，也不需要安装数据库服务器。

**`pom.xml`**

```xml
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>lab</groupId>
  <artifactId>refund-mapper</artifactId>
  <version>1.0</version>
  <properties>
    <maven.compiler.release>17</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  </properties>
  <dependencies>
    <dependency>
      <groupId>org.mybatis</groupId><artifactId>mybatis</artifactId><version>3.6.0</version>
    </dependency>
    <dependency>
      <groupId>org.mybatis</groupId><artifactId>mybatis-spring</artifactId><version>4.1.0</version>
    </dependency>
    <dependency>
      <groupId>org.springframework</groupId><artifactId>spring-jdbc</artifactId><version>7.1.1</version>
    </dependency>
    <dependency>
      <groupId>org.springframework</groupId><artifactId>spring-context</artifactId><version>7.1.1</version>
    </dependency>
    <dependency>
      <groupId>com.h2database</groupId><artifactId>h2</artifactId><version>2.6.260</version>
      <scope>test</scope>
    </dependency>
    <dependency>
      <groupId>org.junit.jupiter</groupId><artifactId>junit-jupiter</artifactId><version>6.1.3</version>
      <scope>test</scope>
    </dependency>
  </dependencies>
  <build><plugins>
    <plugin>
      <groupId>org.apache.maven.plugins</groupId><artifactId>maven-compiler-plugin</artifactId>
      <version>3.14.1</version>
    </plugin>
    <plugin>
      <groupId>org.apache.maven.plugins</groupId><artifactId>maven-surefire-plugin</artifactId>
      <version>3.5.4</version>
    </plugin>
  </plugins></build>
</project>
```

### 2.2 先规定数据含义

`account.id` 是工单号，`cents` 是当前剩余可退额度，不是历史总额。`reservation.ref` 是预留操作号，`account_id` 指向工单，`amount` 是该笔预留的金额。17 号已有两张各 300 分的历史预留单 A、B，余额仍以当前快照 5,000 为准，不再扣一次。18 号余额为零且没有明细，19 号有 8,000 分和一张 C 单。特意保留等额明细和空集合，是为了让错误的结果映射无法靠碰巧合适的数据过关。

下面的 Mapper 同时定义普通查询、动态搜索、两种关联查询和两条写语句。两个内部类用公开字段缩短例子。`toString()` 只用于让测试能逐项比较工单、余额、操作号和金额。

**`src/test/java/lab/Ledger.java`**

```java
package lab;

import java.util.*;
import java.util.stream.Collectors;
import org.apache.ibatis.annotations.Param;

public interface Ledger {
  Integer balance(@Param("id") int id);
  Integer fresh(@Param("id") int id);
  int take(@Param("id") int id, @Param("n") int n);
  int record(@Param("ref") String ref, @Param("id") int id, @Param("n") int n);
  List<Integer> search(@Param("ids") List<Integer> ids,
                       @Param("min") Integer min, @Param("rich") boolean rich);
  List<Hold> items(@Param("id") int id);
  List<Account> nested();
  List<Account> joined();

  class Hold {
    public String ref;
    public int amount;
    public String toString() { return ref + "=" + amount; }
  }

  class Account {
    public int id;
    public int cents;
    public List<Hold> holds = new ArrayList<>();
    public String toString() {
      return id + ":" + cents + ":" + holds.stream().map(Hold::toString)
          .collect(Collectors.joining(","));
    }
  }
}
```

## 3. 启动时登记映射，调用时选择语句

### 3.1 一份可以执行的映射文件

**`src/test/resources/lab/Ledger.xml`**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE mapper PUBLIC "-//mybatis.org//DTD Mapper 3.0//EN"
  "https://mybatis.org/dtd/mybatis-3-mapper.dtd">
<mapper namespace="lab.Ledger">
  <cache/>
  <resultMap id="byQuery" type="lab.Ledger$Account">
    <id property="id" column="id"/>
    <result property="cents" column="cents"/>
    <collection property="holds" column="id" select="items" fetchType="eager"/>
  </resultMap>
  <resultMap id="byJoin" type="lab.Ledger$Account">
    <id property="id" column="id"/>
    <result property="cents" column="cents"/>
    <collection property="holds" ofType="lab.Ledger$Hold" notNullColumn="ref">
      <id property="ref" column="ref"/>
      <result property="amount" column="amount"/>
    </collection>
  </resultMap>

  <sql id="read">select cents from account where id = #{id}</sql>
  <select id="balance" resultType="int"><include refid="read"/></select>
  <select id="fresh" resultType="int" useCache="false"><include refid="read"/></select>
  <update id="take">
    update account set cents = cents - #{n}
    where id = #{id} and #{n} > 0 and cents >= #{n}
  </update>
  <insert id="record">
    insert into reservation(ref, account_id, amount) values(#{ref}, #{id}, #{n})
  </insert>

  <select id="search" resultType="int" useCache="false">
    select id from account
    <where>
      <if test="min != null">and cents >= #{min}</if>
      <if test="ids != null">
        <choose>
          <when test="!ids.isEmpty()">
            and id in
            <foreach collection="ids" item="v" open="(" separator="," close=")">#{v}</foreach>
          </when>
          <otherwise>and 1 = 0</otherwise>
        </choose>
      </if>
    </where>
    order by <if test="rich">cents desc,</if> id
  </select>
  <select id="items" resultType="lab.Ledger$Hold" useCache="false">
    select ref, amount from reservation where account_id = #{id} order by ref
  </select>
  <select id="nested" resultMap="byQuery" useCache="false">
    select id, cents from account order by id
  </select>
  <select id="joined" resultMap="byJoin" useCache="false">
    select a.id, a.cents, r.ref, r.amount
    from account a left join reservation r on r.account_id = a.id
    order by a.id, r.ref
  </select>
</mapper>
```

`namespace` 采用接口全限定名，`id` 用方法名。`Ledger.balance` 对应的完整语句标识为 `lab.Ledger.balance`。Java 的嵌套类型在这里写二进制名称 `lab.Ledger$Account`，其中的美元符号是类名的一部分。`<sql>` 定义可复用片段，`<include>` 在构建映射时展开。所以 `balance` 与 `fresh` 共享 SQL 文本，仍然是两条具有各自选项的映射语句。

`resultType` 声明单行映射的目标类型。例如 `search` 的返回值是 `List<Integer>`，XML 写的是 `int`，不是 `List`。`resultMap` 则引用一套显式装配规则。两者作用于结果的同一个位置，不在一条普通查询上同时配置。第 7 节再展开 `byQuery` 与 `byJoin` 的差别。

### 3.2 没有实现类，为什么可以调用接口

`Configuration.addMapper(Ledger.class)` 让 `MapperRegistry` 登记代理工厂。当前版本的 `MapperAnnotationBuilder.loadXmlResource()` 会按接口名寻找类路径下的 `lab/Ledger.xml`，这解释了为什么文件位于 `src/test/resources/lab/`。如果移动资源，须用明确的映射加载配置让它仍可发现。能创建代理不代表每个方法都找得到语句。

`XMLMapperBuilder` 处理命名空间、缓存、结果映射和 SQL 片段；`XMLStatementBuilder` 为具体语句选择语言驱动，形成 `SqlSource`，并把命令类型、映射规则和缓存策略等组合进 `MappedStatement`。工厂构建完成后，多个会话可以共享这些定义。

运行时，`getMapper()` 得到 JDK 动态代理。`MapperProxy.invoke()` 区分 `Object` 的方法、接口默认方法和普通映射方法。普通方法复用解析好的调用描述，由 `MapperMethod.execute()` 根据命令类型和返回类型选择 `selectOne`、`selectList`、`update` 等入口。方法描述缓存省下的是反复解析签名的成本，不会把 17 号的余额存进代理。

映射语句查找使用接口与方法名，不把 Java 重载参数类型编码到语句 ID 里。因此 `find(int)` 和 `find(String)` 不能仅凭重载自动选择两条同名 XML 语句。代理层的原理可结合 [[Java 泛型、反射、注解与动态代理]] 阅读。

## 4. 参数如何变成 BoundSql

`MappedStatement` 描述一条映射定义，`BoundSql` 则是针对**本次输入**求值后的结果。它包含 SQL 文本、按占位顺序排列的 `ParameterMapping`、原参数对象以及可能使用的附加参数。两次调用可以共用同一个 `MappedStatement`，却产生不同形状的 SQL。

### 4.1 参数名称与占位顺序

`take(17, 3000)` 的 Java 参数顺序是工单号在前、金额在后。方法上的 `@Param` 显式命名 `id` 和 `n`。对应的 SQL 展开为：

```sql
update account set cents = cents - ?
where id = ? and ? > 0 and cents >= ?
```

四个参数位依次绑定 `3000, 17, 3000, 3000`。参数值重复不代表 JDBC 位置可以省略。`ParamNameResolver` 负责把普通参数组织成可寻址的对象；多参数时还可能提供 `param1`、`param2` 等通用名称。是否保留真实 Java 参数名还受编译选项与 `useActualParamName` 影响。这里的 XML 依赖显式名称，不依赖 `-parameters`。单个未标注的简单值、集合包装以及 `RowBounds` 等特殊参数走的路径也不完全相同。

`DefaultParameterHandler.setParameters()` 逐个处理输入位置，按映射携带的值、附加参数、参数对象或属性等找到实参，再通过 `TypeHandler` 写到 JDBC。读结果时也需要处理列值和 Java 类型的转换。遇到可空字段，应分别检查 Java 是否能表示空、映射是否指定了相应 `jdbcType`、驱动能否接受所用的空值类型，不能把空值当成字符串 `"null"`。

### 4.2 值绑定与文本替换

在默认预处理语句中，`#{id}` 表示一个值参数。`${...}` 在 SQL 文本生成阶段直接插入求值结果，不会为这段内容自动生成值占位符。把外部输入直接交给文本替换可能改变语句结构。相反，`order by #{column}` 绑定的也是一个值，不能靠它把字符串解释成列名。

本例把排序能力收窄为「按编号」或「先按余额降序再按编号」，通过 `<if>` 选择预先写好的片段。若对外接口接受多个排序字段，可以先将外部值解析为有限的枚举，再用 `<choose>` 选择固定列名和方向。`LIKE` 的模式同样可以作为值绑定，但若产品要求字面匹配，还要按数据库规则处理通配符，这与参数绑定解决的是两件事。

### 4.3 静态 SQL 不等于没有参数

默认 XML 驱动的 `XMLScriptBuilder` 区分动态节点与静态文本。只含 `#{...}` 的固定语句可以在装载阶段解析参数位置。本机读取 `getMappedStatement(...).getSqlSource().getClass().getSimpleName()`，`balance`、`take` 和 `joined` 都是 `RawSqlSource`。`search` 含条件与循环，使用 `DynamicSqlSource`，在调用时应用节点树，再创建本次 `BoundSql`。这里说的静态只指结构，不是提前把工单号写死。

## 5. 动态 SQL 中的空集合与查询范围

假定后台有三个筛选控件：工单范围 `ids`、最低剩余额度 `min` 和排序开关 `rich`。先为缺省值规定语义，再读 XML：`ids == null` 表示本次没有指定工单筛选；传入空集合表示一个都不选；非空集合表示只取指定工单。该约定只用于查询筛选，若集合来源是权限计算，不能把权限缺失解释成无限制访问。

`<where>` 在内部有内容时才引入 `WHERE`，并能去掉符合其规则的前导 `AND` 或 `OR`。`<if>` 可让多个条件同时成立；`<choose>` 只选择一个分支。`<foreach>` 为每个元素产生一个值参数，在非空迭代时提供括号和分隔符。传空集合时，`ForEachSqlNode.apply()` 会在输出 `open` 和 `close` 之前返回。`nullable` 可以影响空引用处理，不会自动生成恒假谓词。

因此 `search([], null, false)` 必须显式走 `and 1 = 0`。在独立故障副本中只删除这一行，原本期望 `[]` 的断言实际得到 `[17, 18, 19]`。语法完全合法，范围却从零行变成整张表。另一个容易遗漏的值是 `min = 0`，条件写成 `min != null`，将零与未传区分。

`<trim>` 可以定制前后缀与剥离规则，`<set>` 常用于清理动态更新字段末尾的逗号。它们只处理文本边界，不保证至少有字段可改，更不保证更新有业务范围。示例中的额度更新保留固定 `where id = ...` 和金额约束，不让这些必要条件随可选字段一起消失。

## 6. 执行器、JDBC 与插件的观察位置

### 6.1 四个可拦截接口怎样协作

在默认 `SIMPLE` 和预处理语句路径中，`Executor` 处理查询、更新、缓存以及事务相关动作。需要访问数据库时，`StatementHandler` 负责准备 JDBC 语句并组织参数化和执行；`ParameterHandler` 把值放进参数位；`ResultSetHandler` 消费结果集并完成映射。`PreparedStatementHandler.query()` 实际调用驱动的 `execute()`，再交给结果集处理器。

`Configuration.newExecutor()` 先根据类型构造基础执行器，按配置添加 `CachingExecutor`，再应用已登记的插件链。其他三个接口各有自己的包装位置。拦截 `Executor.query` 能看到一些随后命中缓存的调用，而拦截 `StatementHandler.query` 更靠近实际查询；只数 `prepare` 又会漏掉复用同一语句的执行。三者不可以互相替代。

**`src/test/java/lab/Meter.java`**

```java
package lab;

import java.sql.*;
import org.apache.ibatis.executor.statement.StatementHandler;
import org.apache.ibatis.plugin.*;
import org.apache.ibatis.session.ResultHandler;

@Intercepts({
  @Signature(type=StatementHandler.class, method="prepare", args={Connection.class, Integer.class}),
  @Signature(type=StatementHandler.class, method="query", args={Statement.class, ResultHandler.class}),
  @Signature(type=StatementHandler.class, method="batch", args={Statement.class})
})
public class Meter implements Interceptor {
  int prepares, queries, adds;
  void reset() { prepares = queries = adds = 0; }
  public Object intercept(Invocation call) throws Throwable {
    Object result = call.proceed();
    count(call.getMethod().getName());
    return result;
  }
  private synchronized void count(String method) {
    switch (method) {
      case "prepare" -> prepares++;
      case "query" -> queries++;
      case "batch" -> adds++;
    }
  }
}
```

`@Signature` 是接口、方法名与参数类型组成的精确签名。插件对匹配方法调用一次 `proceed()`，正常返回后才计数。异常尝试、游标查询、更新执行、`JdbcTemplate` 的旁路核验都不计入 `queries`。`adds` 统计批处理入队，不统计 `executeBatch()` 次数。计数时同步，不在执行 SQL 期间持有监视器。测试只在没有并发写计数时归零或读取。

默认 `InterceptorChain.pluginAll()` 按注册顺序逐层包装，同一方法同时被两个标准包装器匹配时，后包装的在外层，调用前逻辑先运行，调用后逻辑后运行。对象内部不经过代理的调用则不能仅凭方法名断定会被拦截。例如同名 `query` 的不同重载有各自签名。

### 6.2 建立数据库与会话工厂

**`src/test/java/lab/Db.java`**

```java
package lab;

import java.sql.*;
import java.util.UUID;
import org.apache.ibatis.mapping.Environment;
import org.apache.ibatis.session.*;
import org.apache.ibatis.transaction.jdbc.JdbcTransactionFactory;
import org.h2.jdbcx.JdbcDataSource;
import org.springframework.jdbc.core.JdbcTemplate;

class Db implements AutoCloseable {
  final JdbcDataSource ds = new JdbcDataSource();
  final Meter meter = new Meter();
  final Connection keeper;
  final JdbcTemplate jdbc;
  final SqlSessionFactory factory;

  Db() throws SQLException { this(LocalCacheScope.SESSION, false); }
  Db(LocalCacheScope scope, boolean shared) throws SQLException {
    ds.setURL("jdbc:h2:mem:" + UUID.randomUUID());
    keeper = ds.getConnection();
    jdbc = new JdbcTemplate(ds);
    try {
      jdbc.execute("create table account(id int primary key, cents int not null check(cents>=0))");
      jdbc.execute("create table reservation(ref varchar(40) primary key, " +
          "account_id int not null references account(id), amount int not null check(amount>0))");
      jdbc.update("insert into account values(17,5000),(18,0),(19,8000)");
      jdbc.update("insert into reservation values('A',17,300),('B',17,300),('C',19,400)");
      var c = config(scope, shared);
      c.setEnvironment(new Environment("lab", new JdbcTransactionFactory(), ds));
      factory = new SqlSessionFactoryBuilder().build(c);
    } catch (RuntimeException | Error e) {
      keeper.close();
      throw e;
    }
  }
  Configuration config(LocalCacheScope scope, boolean shared) {
    var c = new Configuration();
    c.setCacheEnabled(shared);
    c.setLocalCacheScope(scope);
    c.addInterceptor(meter);
    c.addMapper(Ledger.class);
    return c;
  }
  SqlSession open() { return factory.openSession(); }
  int cash() { return jdbc.queryForObject("select cents from account where id=17", Integer.class); }
  int rows() { return jdbc.queryForObject("select count(*) from reservation", Integer.class); }
  public void close() throws SQLException { keeper.close(); }
}
```

每个 `Db` 创建一个随机命名的 H2 内存库，同一进程内通过相同 URL 打开的连接可以访问同一份数据。`keeper` 只负责在测试期间维持数据库寿命，关闭最后一个连接后无需保留库。`jdbc` 用于建表和单独核账；最终读数在事务方法返回或抛错之后取得，避免把当前事务内看见的未提交结果误当作外部结果。

工厂可以复用，原生 `SqlSession` 则有自己的执行器、事务和本地缓存，不在线程间共享。默认 `openSession()` 走非自动提交路径。`try` 负责关闭资源；要持久化一组原生写入，成功路径要明确 `commit()`，失败路径要回滚。后面的 Spring 实验另建受管工厂，不把这个原生工厂当成 Spring 的事务工厂。

## 7. 一对多映射：四行怎样还原成三个工单

`nested()` 先查询三张工单。`byQuery` 的 `collection` 从当前行的 `id` 取值，作为 `items` 的查询参数。示例显式使用立即加载，每个工单触发一次明细查询，哪怕 18 号没有明细。这是三次子查询加一次父查询。若有 N 个不同的父键且需要逐个取明细，常见结果是 N+1。重复键、缓存和实际访问范围会改变这个数，延迟加载只推迟可能发生的查询。

`joined()` 做一次左连接，按工单号和操作号排序。17 号有两行，18 号有一行右侧为空，19 号有一行。`byJoin` 的父 `<id>` 用工单号建立行身份，子 `<id>` 用操作号识别明细，`notNullColumn="ref"` 明确没有匹配预留单时不创建子对象。`DefaultResultSetHandler` 构造行键，并将嵌套行键与父键组合；相同父对象复用，不同明细分别挂入集合。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 25
    nodeSpacing: 14
    padding: 10
    wrappingWidth: 118
---
flowchart TD
  A[工单 17 单 A] --> C[父键 17]
  B[工单 17 单 B] --> C
  C --> D[同一工单对象]
  D --> E[单 A 金额 300]
  D --> F[单 B 金额 300]
  classDef app fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef mapper fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef store fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,B store
  class C mapper
  class D,E,F app
```

图中两笔金额相等，操作号却不相等。在另一份故障副本中，只把子映射的身份列改为 `amount`，把 `ref` 改为普通结果列，17 号的结果从 `A=300,B=300` 变成了 `A=300`。数据库没有删除任何行，丢失发生在对象合并时。反过来，完全没有 `<id>` 也不等于一定不会合并；本版有其他映射列参与构键的回退路径。显式选取能标识对象的列，才方便说明装配依据。

**`src/test/java/lab/MappingTest.java`**

```java
package lab;

import java.util.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class MappingTest {
  @Test void shape() throws Exception {
    try (var db = new Db(); var s = db.open()) {
      var m = s.getMapper(Ledger.class);
      assertEquals(List.of(17, 18, 19), m.search(null, null, false));
      assertEquals(List.of(), m.search(List.of(), null, false));
      assertEquals(List.of(19, 17), m.search(List.of(17, 19), 5000, true));
      assertEquals(List.of(19), m.search(null, 5001, true));
      var ms = s.getConfiguration().getMappedStatement("lab.Ledger.search");
      var b = ms.getBoundSql(Map.of("ids", List.of(17, 19), "min", 5000, "rich", true));
      assertEquals(3, b.getParameterMappings().size());
      assertFalse(b.getSql().contains("5000"));
      System.out.println(b.getSql().replaceAll("\\s+", " ").trim());
    }
  }

  @Test void cardinality() throws Exception {
    try (var db = new Db(); var s = db.open()) {
      var m = s.getMapper(Ledger.class);
      assertNull(m.balance(99));
      assertEquals(0, m.balance(18));
      assertThrows(org.apache.ibatis.exceptions.TooManyResultsException.class,
          () -> s.selectOne("lab.Ledger.search", Map.of("rich", false)));
    }
  }

  @Test void graph() throws Exception {
    try (var db = new Db(); var s = db.open()) {
      var m = s.getMapper(Ledger.class);
      var expected = List.of("17:5000:A=300,B=300", "18:0:", "19:8000:C=400");
      assertEquals(expected, m.nested().stream().map(Object::toString).toList());
      assertEquals(4, db.meter.queries);
      db.meter.reset();
      assertEquals(expected, m.joined().stream().map(Object::toString).toList());
      assertEquals(1, db.meter.queries);
    }
  }
}
```

准备好以上文件后先执行第一组测试。`shape` 既通过 Mapper 查询数据，也直接对映射定义求值以查看 SQL；后者没有访问数据库。`cardinality` 刻意将多结果语句交给 `selectOne`：它不是自动取第一行，而是在映射结果超过一个对象时抛出 `TooManyResultsException`。`graph` 比较的是每个工单的完整内容，不只检查集合长度。

```bash
mvn -Dtest=MappingTest test
```

```text
select id from account WHERE cents >= ? and id in ( ? , ? ) order by cents desc, id
```

本机三个测试通过。另用 8 组工单范围、9 个额度下界和两种排序组成 144 组输入，与纯 Java 集合筛选结果逐项比对，结果一致。`nested` 与 `joined` 分别记录 4 次和 1 次成功查询。额外把工单数扩到 101，新增工单都没有明细，两种路径返回同样的对象内容，计数分别为 102 和 1。这是对往返次数的观察，不是数据库性能排名。若同一父行很宽、明细很多，连接会重复传输父列；还可以先取一页父键，再按键集合批量查询明细并分组。直接对连接后的行分页，可能在同一工单的两条明细之间截断。

## 8. 一级缓存：查询键并不是对象主键

`BaseExecutor` 为自己的本地结果维护缓存。对普通查询，缓存键包含映射语句 ID、`RowBounds` 的偏移与上限、最终 SQL、参与计算的输入值，以及存在时的环境 ID。这个键没有「凡是查询工单 17 都是同一个对象」的含义。

按顺序执行 `balance(17)`、`balance(17)`、`fresh(17)`、`fresh(19)`。关闭二级缓存，使用默认 `SESSION` 作用域，四次调用实际产生三次查询。第一次与第二次键相同；第三次虽然 SQL 和工单号相同，语句 ID 不同；第四次参数又变了。`fresh` 只是本章给第二条语句取的名字，`useCache="false"` **没有关闭一级缓存**。

本地缓存持有结果对象的引用。第一次 `joined()` 取得的余额改成 7，第二次在同一会话查询相同语句，`SESSION` 下得到同一对象和 7；`STATEMENT` 下顶层调用结束后已清理，第二次得到新对象和 5,000。两组执行 `commit()` 后直接核账，余额都是 5,000。改变普通 Java 字段没有调用 `take`，MyBatis 不会通过提交时扫描对象自动推导更新语句。

更新入口在执行具体写操作之前就清理本地缓存，即使实际影响零行，下一次查询也可能重新执行。原生会话的 `clearCache()`、提交、回滚和关闭也影响本地结果。`STATEMENT` 将复用范围缩小到一次顶层语句执行，不是彻底拆除框架在嵌套装配中使用的本地结构。清理 MyBatis 缓存也不会改变数据库的事务隔离级别，详见 [[数据库索引与事务]]。

## 9. 二级缓存：哪些会话可以看到什么

### 9.1 先判断是否具备共享条件

`cacheEnabled` 默认开启的是全局支持；映射还需要 `<cache/>`、`<cache-ref>` 或相应配置提供缓存实例。普通查询还要满足语句允许使用缓存、没有指定自定义 `ResultHandler` 等条件。本例默认的 `Db()` 刻意关闭全局支持，只在专门的实验中启用。`<cache/>` 采用默认读写缓存时会通过序列化隔离对象副本，本例只有返回整数的 `balance` 参与共享，其他查询显式关闭。`readOnly="true"` 可能直接共享实例，不能把它误当成数据库只读事务。

缓存实例通常按这份配置下的命名空间组织。默认内存实现没有让独立应用进程共享同一缓存。`<cache-ref>` 可以让其他命名空间引用同一实例，但不会根据表名自动推导所有写入依赖。`select` 默认 `useCache=true`、`flushCache=false`；普通映射写语句默认要求失效。`useCache` 控制读写二级查询缓存，`flushCache` 控制失效请求，写操作对本地缓存的处理又是另一条路径。

### 9.2 从未命中到发布

普通查询走 `CachingExecutor` 时，先检查可用的二级缓存；未命中再委派给基础执行器，后者才检查本地缓存并决定是否查库。因此「一级、二级」不是访问次序。`TransactionalCache` 把待加入结果和清理意图暂存在当前执行上下文中。触发清理后，当前上下文不再把原共享值当作有效命中。提交缓存变更时先按需清，再放入待写结果；需要回滚时则丢弃相应的待处理变化。

`publish()` 先查 17 号，共享缓存大小仍为 0；调用原生 `commit()` 后变为 1。另一个会话读取时没有增加查询计数。原会话扣减再查，看到 2,000，回滚写事务后又读到 5,000。再次扣减并提交，这次中途没有查询新余额，旧条目被清掉，下一次才重新查到 2,000。

这里要区分两种容易混写的回滚。`DefaultSqlSession` 用 `(!autoCommit && dirty) || force` 判定是否要求实际提交或回滚。对只做了普通查询的原生会话，`rollback(false)` 不要求 `CachingExecutor` 丢弃待发布项，随后 `close(false)` 仍可能发布它；显式 `rollback(true)` 则清除待发布项。`readOnlyRollback()` 在关闭后分别观察到大小 1 和 0。官方 SQL Map 文档也单独提到未进行相应写入时的回滚情形。不能把这一点推广到有写入的常规事务。

写入也不总是从 `<update>` 或 `<insert>` 发起。某些数据库能在写操作后返回结果集。MyBatis 的 XML 文档把这种返回数据的 DML 映射为 `<select>`，自 3.5.12 起可用 `affectData="true"` 标记它改变了数据，另行设置 `flushCache="true"` 与合适的 `useCache` 策略。前者参与会话的脏标记，后两个选项处理缓存语义。本例使用普通更新计数，不依赖该数据库扩展。

### 9.3 一次映射体系之外的写入

`outsideWrite()` 先发布 5,000，再通过 `JdbcTemplate` 直接把数据库改成 4,700。`clearCache()` 后的 `balance` 仍可命中共享的 5,000，而此时首次调用 `fresh` 读到 4,700。只清本地缓存没有通知命名空间缓存。对于其他应用写入、不同映射命名空间以及共享表的组合，要逐个确认谁负责失效；相关问题见 [[缓存问题与一致性：穿透、击穿、雪崩、双写与分布式锁]]。

## 10. SIMPLE、REUSE 和 BATCH 分别复用了什么

`SIMPLE` 为需要到达 JDBC 的各次执行准备语句。`REUSE` 在当前执行器内按 SQL 文本查找可复用的 `Statement`，重新绑定参数再执行。对 `17, 18, 19, 17` 依次查询余额，最后一次命中本地缓存，两个模式都执行三次查询，成功准备语句的次数却分别为 3 和 1。前者是查询结果复用，后者是语句句柄复用，两者可以同时发生。

`BATCH` 则改变了写入时机。`BatchExecutor.doUpdate()` 在本例调用 `addBatch()`，立即返回 `BATCH_UPDATE_RETURN_VALUE`，不是本条 SQL 的实际影响行数。相邻操作的 `MappedStatement` 与最终 SQL 都相同时，可以加入同一组；`take → record → take` 在这里形成三组，前后两个 `take` 不会被跨过中间写入重新排序。

`flushStatements()` 把已排队的操作交给驱动执行，返回 `BatchResult`。两次各扣 3,000，H2 先成功一次，再因剩余不足影响零行，当前事务内得到 `[1, 0]` 和余额 2,000。之后仍能回滚到 5,000。其他驱动可能给出 JDBC 的 `SUCCESS_NO_INFO`，失败时还可能抛出带部分结果的批次异常，不能要求每个数据库都产生同一数组。

下面八个测试覆盖第 8 至 10 节。`interleave()` 在最后一条写入后调用 `fresh`，该查询确实进入了 `BatchExecutor.doQuery()`，先刷新待执行语句，所以后面手动刷新得到空列表。这个结论限定在进入执行器查询路径的情况，不能把任意 Java 读取甚至缓存命中当成可靠的刷新指令。

**`src/test/java/lab/SessionTest.java`**

```java
package lab;

import java.util.*;
import org.apache.ibatis.executor.BatchExecutor;
import org.apache.ibatis.session.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class SessionTest {
  @Test void local() throws Exception {
    for (var scope : LocalCacheScope.values()) {
      try (var db = new Db(scope, false); var s = db.open()) {
        var m = s.getMapper(Ledger.class);
        var a = m.joined().get(0);
        a.cents = 7;
        var b = m.joined().get(0);
        boolean session = scope == LocalCacheScope.SESSION;
        assertEquals(session, a == b);
        assertEquals(session ? 7 : 5000, b.cents);
        assertEquals(session ? 1 : 2, db.meter.queries);
        s.commit();
        assertEquals(5000, db.cash());
        assertEquals(5000, m.joined().get(0).cents);
      }
    }
  }

  @Test void keys() throws Exception {
    try (var db = new Db(); var s = db.open()) {
      var m = s.getMapper(Ledger.class);
      m.balance(17); m.balance(17); m.fresh(17); m.fresh(19);
      assertEquals(3, db.meter.queries);
      assertEquals(0, m.take(17, 6000));
      assertEquals(5000, m.balance(17));
      assertEquals(4, db.meter.queries);
      s.clearCache();
      assertEquals(5000, m.balance(17));
      assertEquals(5, db.meter.queries);
    }
  }

  @Test void publish() throws Exception {
    try (var db = new Db(LocalCacheScope.SESSION, true); var s = db.open()) {
      var cache = s.getConfiguration().getCache("lab.Ledger");
      var m = s.getMapper(Ledger.class);
      m.balance(17);
      assertEquals(0, cache.getSize());
      s.commit();
      assertEquals(1, cache.getSize());
      try (var other = db.open()) {
        assertEquals(5000, other.getMapper(Ledger.class).balance(17));
        assertEquals(1, db.meter.queries);
      }
      assertEquals(1, m.take(17, 3000));
      assertEquals(2000, m.balance(17));
      s.rollback();
      assertEquals(5000, m.balance(17));
      assertEquals(2, db.meter.queries);
      m.take(17, 3000);
      s.commit();
      assertEquals(0, cache.getSize());
      assertEquals(2000, m.balance(17));
      assertEquals(3, db.meter.queries);
    }
  }

  @Test void readOnlyRollback() throws Exception {
    try (var db = new Db(LocalCacheScope.SESSION, true)) {
      var cache = db.factory.getConfiguration().getCache("lab.Ledger");
      for (boolean force : List.of(true, false)) {
        try (var s = db.open()) {
          s.getMapper(Ledger.class).balance(17);
          s.rollback(force);
          assertEquals(0, cache.getSize());
        }
        assertEquals(force ? 0 : 1, cache.getSize());
      }
    }
  }

  @Test void outsideWrite() throws Exception {
    try (var db = new Db(LocalCacheScope.SESSION, true); var s = db.open()) {
      var m = s.getMapper(Ledger.class);
      assertEquals(5000, m.balance(17));
      s.commit();
      db.jdbc.update("update account set cents=4700 where id=17");
      s.clearCache();
      assertEquals(5000, m.balance(17));
      assertEquals(4700, m.fresh(17));
      assertEquals(2, db.meter.queries);
    }
  }

  @Test void reuse() throws Exception {
    for (var mode : List.of(ExecutorType.SIMPLE, ExecutorType.REUSE)) {
      try (var db = new Db(); var s = db.factory.openSession(mode)) {
        var m = s.getMapper(Ledger.class);
        for (int id : List.of(17,18,19,17)) m.balance(id);
        assertEquals(3, db.meter.queries);
        assertEquals(mode == ExecutorType.SIMPLE ? 3 : 1, db.meter.prepares);
      }
    }
  }

  @Test void flush() throws Exception {
    try (var db = new Db(); var s = db.factory.openSession(ExecutorType.BATCH)) {
      var m = s.getMapper(Ledger.class);
      for (int n : List.of(3000,3000)) {
        assertEquals(BatchExecutor.BATCH_UPDATE_RETURN_VALUE, m.take(17, n));
      }
      assertEquals(2, db.meter.adds);
      var groups = s.flushStatements();
      assertEquals(1, groups.size());
      assertArrayEquals(new int[]{1,0}, groups.get(0).getUpdateCounts());
      assertEquals(2000, m.fresh(17));
      s.rollback();
      assertEquals(5000, db.cash());
    }
  }

  @Test void interleave() throws Exception {
    try (var db = new Db(); var s = db.factory.openSession(ExecutorType.BATCH)) {
      var m = s.getMapper(Ledger.class);
      m.take(17, 100);
      m.record("X", 17, 100);
      m.take(17, 200);
      assertEquals(3, s.flushStatements().size());
      m.record("Y", 17, 200);
      assertEquals(4700, m.fresh(17));
      assertTrue(s.flushStatements().isEmpty());
      s.rollback();
      assertEquals(3, db.rows());
    }
  }
}
```

```bash
mvn -Dtest=SessionTest test
```

如果下一步业务必须根据扣减是否成功决定要不要写单，就不能直接把依赖 `take(...) == 1` 的服务改为 `BATCH`。要么让扣减立即执行，要么重新组织批次，在写单之前显式处理刷新结果和失败语义。批处理减少交互的能力并不会替应用保留原有的判断时点。

## 11. 把两次写入放进同一个 Spring 事务

### 11.1 用数据库的条件更新做决定

`take` 在同一条更新中同时检查工单、正数金额与剩余额度。这里 `id` 是主键，成功只能影响一行。零行意味着这些条件没有一起满足，并不单独证明余额不足。若先取出余额，在 Java 中做减法，再用一条没有并发条件的语句覆盖原值，其他事务在两步之间作出的修改就可能被覆盖。

`record` 用主键阻止同一个操作号重复落单。在下面的服务中，操作号已被使用时，插入会失败。此时即使扣减已执行，它也应随整笔事务回滚。`self` 是特意保留的失败对照，不是第二条可供生产调用的入口。

**`src/test/java/lab/Refund.java`**

```java
package lab;

import org.springframework.transaction.annotation.Transactional;

public class Refund {
  private final Ledger ledger;
  public Refund(Ledger ledger) { this.ledger = ledger; }

  @Transactional
  public void reserve(String ref, int n) {
    if (ref == null || ref.isBlank() || ref.length() > 40 || n <= 0) {
      throw new IllegalArgumentException();
    }
    if (ledger.take(17, n) != 1) throw new IllegalStateException("not reserved");
    if (ledger.record(ref, 17, n) != 1) throw new IllegalStateException("no receipt");
  }

  public void self(String ref, int n) { reserve(ref, n); }
}
```

### 11.2 两个代理解决的是两件事

进入外部调用的 `Refund` 事务代理时，Spring 根据 `@Transactional` 判断是否启动或参与事务。进入 `Ledger` 的 Mapper 代理时，MyBatis 判断调用哪条映射语句。只有前者包住整个业务方法，后者的两次调用才有机会共享所需的事务边界。相关代理行为见 [[Spring 核心机制：IoC、AOP 与事务]]。

**`src/test/java/lab/Wiring.java`**

```java
package lab;

import org.apache.ibatis.session.LocalCacheScope;
import org.mybatis.spring.SqlSessionFactoryBean;
import org.mybatis.spring.SqlSessionTemplate;
import org.springframework.context.annotation.*;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.annotation.EnableTransactionManagement;
import org.springframework.transaction.support.TransactionTemplate;

@Configuration(proxyBeanMethods = false)
@EnableTransactionManagement
class Wiring {
  private final boolean shared;
  Wiring(boolean shared) { this.shared = shared; }

  static AnnotationConfigApplicationContext start(boolean shared) {
    var app = new AnnotationConfigApplicationContext();
    app.registerBean(Wiring.class, () -> new Wiring(shared));
    app.refresh();
    return app;
  }

  @Bean Db db() throws Exception { return new Db(); }
  @Bean DataSourceTransactionManager manager(Db db) {
    return new DataSourceTransactionManager(db.ds);
  }
  @Bean TransactionTemplate transactions(DataSourceTransactionManager manager) {
    return new TransactionTemplate(manager);
  }
  @Bean SqlSessionTemplate template(Db db) throws Exception {
    var bean = new SqlSessionFactoryBean();
    bean.setDataSource(db.ds);
    bean.setConfiguration(db.config(LocalCacheScope.SESSION, shared));
    return new SqlSessionTemplate(bean.getObject());
  }
  @Bean Ledger ledger(SqlSessionTemplate sql) { return sql.getMapper(Ledger.class); }
  @Bean Refund refund(Ledger ledger) { return new Refund(ledger); }
}
```

`DataSourceTransactionManager` 和 `SqlSessionFactoryBean` 都接到同一个 `db.ds`。后者在这里使用 Spring 管理的事务工厂。`SqlSessionTemplate` 是可共享的入口，`SqlSessionUtils` 通过会话工厂在当前线程的事务资源中查找绑定的会话。`SpringManagedTransaction` 从 Spring 获取相应连接；连接已归 Spring 事务管理时，它自己的 JDBC 提交和回滚路径不会抢先结束该连接的事务。

示例直接从模板取得 Mapper；应用还可以通过 `MapperFactoryBean` 或 `@MapperScan` 注册接口。扫描解决 Bean 注册问题，不会代替事务管理器。`Db.factory` 是供前几节使用的原生工厂；Spring 部分用 `bean.getObject()` 的受管工厂，两套配置不共用二级缓存。不要拿前者的 `openSession()` 代替本节注入的 Mapper。

## 12. 事务是否存在，要从失败后的两张表判断

`boundary()` 令工单 17 先后经历非法金额、额度不足、历史操作号 A 冲突。第三次尤其关键：扣减能成功，第二条 SQL 才失败。异常传播出代理后，独立读取仍为 5,000 分和三条历史预留。改用新操作号 X 正常执行才得到 2,000 分和四条记录。Spring 默认声明式回滚规则覆盖运行时异常与 `Error`；受检异常、显式回滚规则、异常被内部捕获等情形需按实际配置分析。

`bypass()` 从没有现成事务的调用者进入未标注事务的 `self`，内部直接调用 `reserve`。这一步没有重新经过外部事务代理。没有外层事务时，模板的两次操作各自结束，第一条扣减已经生效，第二条冲突后只剩 2,000 分和三张单。两组都抛异常，只有同时读两张表才能发现其中一组留下了部分写入。若调用者本来已有事务，不能仅凭存在自调用就断言必然分两次提交。

`binding()` 关闭二级缓存，事务外连续两次读余额累计两次查询；进入 `TransactionTemplate` 后再读两次，总数只增加一次。区别是后两次使用了同一事务绑定的会话，而不是模板 Bean 是否为单例。在同一工厂已绑定普通执行器的事务中，另一个模板试图切换到 `BATCH` 会被拒绝。模板也不允许业务方直接调用 `commit()`、`rollback()` 或 `close()`。

## 13. 提交前回调与二级缓存之间的时间差

### 13.1 为什么需要再制造一次失败

普通的重复键错误发生在业务方法内部，还没进入提交阶段。另一种情况是方法已经正常返回，事务管理器开始通知各个同步回调，随后某个回调才报告失败。Spring 的 `beforeCommit` 仍处于可以回滚的时间段；它不是数据库提交成功的通知。

MyBatis-Spring 4.1.0 的 `SqlSessionUtils.SqlSessionSynchronization.getOrder()` 返回 `DataSourceUtils.CONNECTION_SYNCHRONIZATION_ORDER - 1`，这里是 `1000 - 1 = 999`。它在 `beforeCommit` 中调用会话的 `commit()`，这可以刷新批次，并经 `CachingExecutor` 发布缓存变更。该处源码明确提示了二级缓存可能已经更新而外层事务随后回滚的问题。真正的 JDBC 提交仍由 Spring 的 `DataSourceTransactionManager.doCommit()` 执行。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 23
    nodeSpacing: 14
    padding: 10
    wrappingWidth: 125
---
flowchart TD
  A[扣减与写单] --> B[事务内查到 2000]
  B --> C[进入提交前回调]
  C --> D[999 发布缓存]
  D --> E[1000 抛出异常]
  E --> F[数据库回滚]
  F --> G[表内 5000]
  F --> H[缓存仍为 2000]
  classDef app fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef mapper fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef store fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,C,E app
  class B,D,H mapper
  class F,G store
```

图中只画开启二级缓存且较晚失败的一组。实验再把同一故障提前到顺序 998，并分别开关二级缓存。四组都先完成合法扣减和写单，再通过可缓存的 `balance` 读出 2,000，确保存在待发布的查询结果。失败后先用独立 JDBC 核账，再通过两个映射入口读取。

**`src/test/java/lab/SpringTest.java`**

```java
package lab;

import org.apache.ibatis.session.ExecutorType;
import org.junit.jupiter.api.Test;
import org.mybatis.spring.SqlSessionTemplate;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.TransientDataAccessResourceException;
import org.springframework.transaction.support.*;
import static org.junit.jupiter.api.Assertions.*;

class SpringTest {
  @Test void boundary() throws Exception {
    try (var app = Wiring.start(false)) {
      var db = app.getBean(Db.class);
      var service = app.getBean(Refund.class);
      assertThrows(IllegalArgumentException.class, () -> service.reserve("X", 0));
      assertThrows(IllegalStateException.class, () -> service.reserve("X", 5001));
      assertThrows(DataAccessException.class, () -> service.reserve("A", 3000));
      assertEquals(5000, db.cash());
      assertEquals(3, db.rows());
      service.reserve("X", 3000);
      assertEquals(2000, db.cash());
      assertEquals(4, db.rows());
    }
  }

  @Test void bypass() throws Exception {
    try (var app = Wiring.start(false)) {
      var db = app.getBean(Db.class);
      var service = app.getBean(Refund.class);
      assertThrows(DataAccessException.class, () -> service.self("A", 3000));
      assertEquals(2000, db.cash());
      assertEquals(3, db.rows());
    }
  }

  @Test void binding() throws Exception {
    try (var app = Wiring.start(false)) {
      var db = app.getBean(Db.class);
      var m = app.getBean(Ledger.class);
      var sql = app.getBean(SqlSessionTemplate.class);
      var tx = app.getBean(TransactionTemplate.class);
      m.balance(17); m.balance(17);
      assertEquals(2, db.meter.queries);
      tx.executeWithoutResult(status -> {
        m.balance(17); m.balance(17);
        assertEquals(3, db.meter.queries);
        var batch = new SqlSessionTemplate(sql.getSqlSessionFactory(), ExecutorType.BATCH);
        assertThrows(TransientDataAccessResourceException.class,
            () -> batch.getMapper(Ledger.class).balance(17));
      });
      assertThrows(UnsupportedOperationException.class, sql::commit);
    }
  }

  @Test void veto() throws Exception {
    for (boolean shared : new boolean[]{false, true}) {
      for (int order : new int[]{998, 1000}) check(shared, order);
    }
  }

  private void check(boolean shared, int order) throws Exception {
    try (var app = Wiring.start(shared)) {
      var db = app.getBean(Db.class);
      var m = app.getBean(Ledger.class);
      var service = app.getBean(Refund.class);
      var tx = app.getBean(TransactionTemplate.class);
      var failure = new IllegalStateException("veto");
      var thrown = assertThrows(IllegalStateException.class, () ->
          tx.executeWithoutResult(status -> {
            service.reserve("X", 3000);
            assertEquals(2000, m.balance(17));
            TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                  public int getOrder() { return order; }
                  public void beforeCommit(boolean readOnly) { throw failure; }
                });
          }));
      assertSame(failure, thrown);
      assertEquals(5000, db.cash());
      assertEquals(3, db.rows());
      db.meter.reset();
      boolean stale = shared && order == 1000;
      int cached = m.balance(17);
      assertEquals(stale ? 0 : 1, db.meter.queries);
      int direct = m.fresh(17);
      assertEquals(stale ? 2000 : 5000, cached);
      assertEquals(5000, direct);
      System.out.printf("shared=%s order=%d db=%d balance=%d fresh=%d%n",
          shared, order, db.cash(), cached, direct);
    }
  }
}
```

```bash
mvn -Dtest=SpringTest test
```

```text
shared=false order=998 db=5000 balance=5000 fresh=5000
shared=false order=1000 db=5000 balance=5000 fresh=5000
shared=true order=998 db=5000 balance=5000 fresh=5000
shared=true order=1000 db=5000 balance=2000 fresh=5000
```

### 13.2 从四组读数定位差异

所有组的数据库都是 5,000 分，预留单都是原来的三条。顺序 998 的故障早于 MyBatis 同步回调，缓存没有发布这次读数。顺序 1000 的故障晚于该回调，在开启二级缓存的组里，事务外的新会话能够读到已发布的 2,000；独立的 `fresh` 调用绕过二级缓存，读到 5,000。在事务退出后将计数器归零，单看下一次 `balance`，只有这一组的 `queries` 仍为 0，其他三组都是 1。这个对照排除了「余额真的扣掉了」和「沿用了原事务的一级缓存」两种解释。

这里注入的是**后续提交前回调失败**，不是模拟网络断开，也不是普通的业务异常。复现依赖特定版本、同步顺序、同一缓存实例和事务内提前读取的值。若可用额度必须由数据库当前状态决定，就不能让未经核实的缓存读数充当扣减授权。本例用带条件的更新作为最终判定，缓存策略另行配置。对外部缓存还需要独立处理提交后失效、失败重试和并发可见性。

## 14. 八个调用者竞争同一笔额度

顺序测试验证了单个事务内部的一致性，却没有验证多个调用者会不会同时花掉同一笔钱。下面在新的 Spring 上下文里关闭二级缓存，由八个工作线程通过同一个事务代理调用 `reserve`。屏障只协调开始时点，不规定哪一个线程先拿到数据库资源；主线程检查全部 `Future`，非预期异常直接让测试失败。

**`src/test/java/lab/RaceTest.java`**

```java
package lab;

import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DuplicateKeyException;
import static org.junit.jupiter.api.Assertions.*;

class RaceTest {
  @Test void compete() throws Exception {
    run(3000, false, 1, 7, 0);
    run(1000, false, 5, 3, 0);
    run(500, true, 1, 0, 7);
  }

  private void run(int n, boolean same, int wins, int shortfalls, int duplicates)
      throws Exception {
    try (var app = Wiring.start(false)) {
      var db = app.getBean(Db.class);
      var service = app.getBean(Refund.class);
      var pool = Executors.newFixedThreadPool(8);
      var start = new CyclicBarrier(8);
      var jobs = new ArrayList<Future<String>>();
      try {
        for (int i = 0; i < 8; i++) {
          String ref = same ? "X" : "X" + i;
          jobs.add(pool.submit(() -> {
            start.await(10, TimeUnit.SECONDS);
            try {
              service.reserve(ref, n);
              return "ok";
            } catch (DuplicateKeyException e) {
              return "duplicate";
            } catch (IllegalStateException e) {
              if (!"not reserved".equals(e.getMessage())) throw e;
              return "short";
            }
          }));
        }
        var results = new ArrayList<String>();
        for (var job : jobs) results.add(job.get(15, TimeUnit.SECONDS));
        assertEquals(wins, Collections.frequency(results, "ok"));
        assertEquals(shortfalls, Collections.frequency(results, "short"));
        assertEquals(duplicates, Collections.frequency(results, "duplicate"));
        assertEquals(5000 - wins * n, db.cash());
        assertEquals(3 + wins, db.rows());
        assertEquals(wins * n, db.jdbc.queryForObject(
            "select sum(amount) from reservation where ref like 'X%'", Integer.class));
      } finally {
        pool.shutdownNow();
        assertTrue(pool.awaitTermination(10, TimeUnit.SECONDS));
      }
    }
  }
}
```

```bash
mvn test
```

完整项目共 16 个测试方法：映射 3 个、原生会话 8 个、Spring 4 个、并发 1 个。最后一个方法包含三组竞争，每组都从 5,000 分和三条历史记录开始：

- 八个不同操作号各预留 3,000 分，一笔成功，七笔未满足更新条件，余额 2,000 分。
- 八个不同操作号各预留 1,000 分，五笔成功，三笔未满足条件，余额为零。恰好用完额度是合法情况。
- 八个调用者都用 X，各预留 500 分。一笔成功，七笔触发重复键，余额 4,500 分。选 500 是为了让额度足以容纳八次尝试，不让余额不足掩盖操作号冲突。

第三组证明的是「重复写入失败，扣减也回滚」，不是「相同请求返回相同的成功回执」。要提供重放语义，还需要把操作号与工单、金额等稳定输入关联，在失败事务退出后核对已提交回执，区分同号同参和同号异参。不能把所有完整性错误都当成重放。

独立复核中，三组竞争和四组回调故障各额外运行 12 轮，断言均成立。验收依据包括余额、新单数量、所有新增金额之和与异常分类。这里没有测生产吞吐量，也没有证明 MySQL 或 PostgreSQL 在其他隔离级别、锁等待和死锁条件下会给出完全相同的异常分布。

## 15. 从证据判断一次数据访问出了什么问题

### 15.1 与 SQLAlchemy 对照

[[SQLAlchemy 核心机制：ORM、会话管理、事务与异步数据库访问]] 中的身份映射按映射身份维护对象，工作单元可以在刷新时将受跟踪的对象修改写入数据库。MyBatis 的本地查询缓存按语句、参数等保存结果。修改 `Account.cents` 影响的是 Java 对象，执行 `take` 才明确要求数据库更新。`flushStatements()` 刷新已经安排的批量语句，不会扫描所有 Java 对象寻找发生变化的字段。

两种框架都能因关联读取产生多次查询，但减少查询次数仍要核对对象内容。按子表金额合并掉两张等额单据，计数器照样只报告一次查询。若要判断实际性能，还需看选列、行数、访问路径、索引和执行计划，参见 [[SQL 优化与执行计划]]。例如本例按 `account_id` 取明细再按 `ref` 排序，可以在具有代表性的数据上比较相应联合索引的执行计划，而不是从四行结果推断生产收益。

### 15.2 三个可复验的改动

在独立副本中一次只改变一个条件。先删除 `search` 的恒假分支，观察 `shape` 哪一个输入扩大了结果范围。再把 `byJoin` 中 `amount` 标成子 `<id>`、`ref` 改成普通 `<result>`，观察 `graph` 为什么只在连接路径失败。最后保持原映射，移除 `veto` 实验中事务内的 `balance` 查询，同时调整对待发布结果的预期，检查较晚失败时是否还有 2,000 这一条目可供命中。

排查开头的余额争议时，先确定独立事务中两张表的事实，再找出读请求使用的会话与映射 ID，检查它是否真的执行了 JDBC 查询，最后对齐缓存发布、事务回调和数据库提交的先后。这样才能区分映射错误、部分提交和缓存旧值，也能知道该修改哪一处代码。
