---
uid: 2026-12-22-0001
title: Spring Boot 自动装配：约定、条件与配置优先级
type: concept
domain: 后端
stack: springboot
topic: SpringBoot/自动装配
status: seed
created: 2026-12-22
updated: 2026-12-22
source:
  - 用户指派：学习专题「Spring Boot 自动装配」，按 AGENTS.md §2.3 通道一、§5.3 书籍章节标准产出，存放目录复用 `后端/Java/Spring/`
  - https://docs.spring.io/spring-boot/reference/using/auto-configuration.html
  - https://docs.spring.io/spring-boot/reference/features/developing-auto-configuration.html
  - https://docs.spring.io/spring-boot/reference/features/external-config.html
  - https://docs.spring.io/spring-boot/reference/using/build-systems.html
  - https://docs.spring.io/spring-boot/reference/using/structuring-your-code.html
  - https://docs.spring.io/spring-boot/reference/using/using-the-springbootapplication-annotation.html
  - https://docs.spring.io/spring-boot/reference/features/spring-application.html
  - https://docs.spring.io/spring-boot/system-requirements.html
  - https://repo1.maven.org/maven2/org/springframework/boot/spring-boot/maven-metadata.xml
  - https://repo1.maven.org/maven2/org/springframework/boot/spring-boot/4.2.1/spring-boot-4.2.1.pom
  - https://repo1.maven.org/maven2/org/springframework/boot/spring-boot-starter/4.2.1/spring-boot-starter-4.2.1.pom
  - https://repo1.maven.org/maven2/org/springframework/boot/spring-boot-starter-webmvc/4.2.1/spring-boot-starter-webmvc-4.2.1.pom
  - https://repo1.maven.org/maven2/org/springframework/boot/spring-boot-dependencies/4.2.1/spring-boot-dependencies-4.2.1.pom
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/core/spring-boot-autoconfigure/src/main/resources/META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/core/spring-boot-autoconfigure/src/main/resources/META-INF/spring.factories
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/core/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/AutoConfigurationImportSelector.java
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/core/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/AutoConfiguration.java
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/core/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/AutoConfigurationSorter.java
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/core/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/condition/OnBeanCondition.java
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/core/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/condition/OnClassCondition.java
related:
  - "[[Spring 核心机制：IoC、AOP 与事务]]"
  - "[[Spring Boot 自动装配：约定、条件与配置优先级（面试题）]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/springboot
  - type/concept
  - status/seed
---

# Spring Boot 自动装配：约定、条件与配置优先级

在 Spring Framework 里，一个能启动的应用至少要显式写好容器配置、数据源、事务管理器、Web 容器和各种基础设施 Bean。到了 Spring Boot，很多项目只保留一个 `@SpringBootApplication` 和几行依赖声明，数据源、MVC 基础设施、事务管理器就已经出现在容器里。这种「我没写过对应配置，但它已经准备好」的体验，核心来自**自动装配**（Auto-configuration），而自动装配能成立，靠的是三件事互相配合：

1. **约定**：starter 把一组相关依赖聚在一起，自动配置类假设常见的类路径结构与属性命名。
2. **条件**：每个自动配置只在条件满足时生效，用户一旦自己声明了 Bean 或关闭了开关，它就主动退让。
3. **配置**：外部化配置提供覆盖默认值的入口，属性绑定把散落的键值折叠成有类型的配置对象。

本章讨论的是自动装配机制本身，而不是具体某个 starter 的用法。基准版本为 **Spring Boot 4.2.1**（2026-12-22 检索时 Maven Central 的当前版本；官方文档稳定页把 4.2 系列显示为 4.2.0，对应 Spring Framework 7.1.1）。官方系统需求写明 Spring Boot 4.2 至少需要 Java 17，兼容到 Java 27，并要求 Spring Framework 7.1.0 或以上；本章会同时标注 Spring Boot 2.x / 3.x 到 4.x 之间与自动装配相关的关键变化。容器、Bean 生命周期、条件评估所在的 `BeanDefinition` 体系与后处理器，请先读 [[Spring 核心机制：IoC、AOP 与事务]]；本章只讨论 Spring Boot 在它之上增加的那一层。

## 1 Spring Boot 的位置与启动入口

### 1.1 Spring Boot 在 Spring 之上补了什么

Spring Boot 不是另一套容器，也没有取代 Spring Framework。它做的事情可以分成四个层面：

- **依赖仲裁**：通过 `spring-boot-dependencies` 这个 BOM 与一组 starter，统一管理第三方库的版本，让应用不必逐个声明兼容版本。
- **自动装配**：根据类路径上出现了哪些类、用户注册了哪些 Bean、哪些配置属性被设置，决定要不要注册某组基础设施 Bean。
- **外部化配置**：把属性文件、YAML、环境变量、系统属性、命令行参数等合并成 `Environment`，并支持按类型绑定。
- **运行与运维约定**：提供 `SpringApplication` 启动入口、内嵌 Web 容器、健康检查与 Actuator（若引入）等约定式运行能力。

如果只记住一句话：**自动装配是 Spring Boot 对 Spring 容器配置的一种「可撤回的默认值」机制**。默认值由约定给出，撤回条件由 `@Conditional` 系列注解控制，撤回之后用户自己定义的配置生效。

### 1.2 `@SpringBootApplication` 的复合结构

最常见的启动类是：

```java
@SpringBootApplication
public class DemoApplication {
    public static void main(String[] args) {
        SpringApplication.run(DemoApplication.class, args);
    }
}
```

`@SpringBootApplication` 自身不是一个「大而全」的自动配置开关，而是三个注解的组合：

| 组成注解 | 作用 | 关键属性 |
|---|---|---|
| `@SpringBootConfiguration` | 标明它是 Spring Boot 的配置类，本质上是 `@Configuration` 的派生 | `proxyBeanMethods`，默认 `true` |
| `@EnableAutoConfiguration` | 开启自动装配，导入自动配置选择器 | `exclude`、`excludeName` |
| `@ComponentScan` | 扫描启动类所在包及子包中的组件 | `scanBasePackages`、`scanBasePackageClasses`、`nameGenerator` |

`@SpringBootApplication` 还提供 `exclude`、`excludeName`、`scanBasePackages`、`scanBasePackageClasses`、`nameGenerator`、`proxyBeanMethods` 这些属性作为组合注解的快捷方式。官方文档给出一组等价写法：如果不想要默认的组件扫描或配置属性扫描，可以直接写 `@SpringBootConfiguration(proxyBeanMethods = false)` + `@EnableAutoConfiguration` + `@Import({SomeConfiguration.class, AnotherConfiguration.class})`，自己控制导入内容。

```mermaid
flowchart TD
    SBA["@SpringBootApplication<br/>启动类复合注解"]
    SBC["@SpringBootConfiguration<br/>声明配置类"]
    EAC["@EnableAutoConfiguration<br/>开启自动装配"]
    CS["@ComponentScan<br/>扫描业务组件"]
    AAP["@AutoConfigurationPackage<br/>记录启动类所在包"]
    AIS["@Import(AutoConfigurationImportSelector)<br/>导入候选自动配置"]

    SBA --> SBC
    SBA --> EAC
    SBA --> CS
    EAC --> AAP
    EAC --> AIS

    classDef root fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef config fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef engine fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    class SBA root;
    class SBC,CS config;
    class EAC,AAP,AIS engine;
```

这里有一个容易混淆的包边界问题。`@AutoConfigurationPackage` 的作用是**把启动类所在的包登记为自动配置包**，它主要由 JPA 实体扫描、Spring Data 仓库扫描等需要「推断根包」的基础设施读取。它与 `@ComponentScan` 的扫描范围是两回事：

- 启动类放在根包（例如 `com.example.demo`）下，组件扫描能覆盖子包，自动配置包也得到同一个根包。
- 如果把启动类放在默认包（没有 `package` 声明），自动配置包推断会出问题，组件扫描也容易误扫整个类路径；官方明确不推荐这种做法。
- `@SpringBootApplication(scanBasePackages = "com.example.other")` 只改变 `@ComponentScan` 的扫描包，不会改变 `@AutoConfigurationPackage` 记录的根包；如果要改动实体或仓库的扫描根，应使用 `@EntityScan`、`@Enable...Repositories` 等专门注解。
- 启动类与业务组件分处不同包时，要显式配置扫描范围，否则「类明明写了却注入不进去」。

### 1.3 启动生命周期：配置先就绪，再刷新容器

`SpringApplication.run()` 不是简单的一句方法调用，而是一条有明确先后顺序的启动管线。理解这条顺序，才能理解为什么某些属性必须在「很早」的位置给定，为什么自动配置总是能看见用户自己的 Bean 定义。

```mermaid
flowchart TD
    A["创建 SpringApplication<br/>推断应用类型"]
    B["准备 Environment<br/>加载外部配置与默认属性"]
    C["发布 ApplicationEnvironmentPreparedEvent"]
    D["创建 ApplicationContext<br/>按 Web 类型选择上下文实现"]
    E["发布 ApplicationContextInitializedEvent<br/>执行 ApplicationContextInitializer"]
    F["加载主配置类与 Bean 定义"]
    G["发布 ApplicationPreparedEvent"]
    H["refreshContext()<br/>刷新容器、解析自动配置"]
    I["内嵌 Web 服务器启动（如为 Web 应用）"]
    J["发布 ApplicationStartedEvent<br/>状态变为 liveness UP"]
    K["执行 ApplicationRunner / CommandLineRunner"]
    L["发布 ApplicationReadyEvent<br/>状态变为 readiness ACCEPTING_TRAFFIC"]
    X["失败：发布 ApplicationFailedEvent"]

    A --> B --> C --> D --> E --> F --> G --> H --> I --> J --> K --> L
    B -. "读取 application.* 等配置" .-> B
    H -. "ConfigurationClassPostProcessor 解析配置类与自动配置" .-> F
    A -. "启动异常" .-> X

    classDef startup fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef event fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    classDef context fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef failure fill:#E05A5A,stroke:#7A1E1E,color:#FFFFFF;
    class A,B,D,E,F,G,H,I startup;
    class C,J,L event;
    class X failure;
```

几个关键节点：

- **`ApplicationEnvironmentPreparedEvent`**：此时 `Environment` 已经可读，但应用上下文还没有创建。`spring.config.name`、`spring.config.location`、`spring.config.additional-location` 这类配置必须在这个阶段前可用，所以它们只能来自环境变量、系统属性或命令行参数，而不能写在 `application.properties` 里再期待它决定文件本身加载位置。
- **`ApplicationContextInitializedEvent`**：上下文已创建，`ApplicationContextInitializer` 可以在 Bean 定义被加载前修改上下文。
- **`ApplicationPreparedEvent`**：主配置类与 Bean 定义已经加载，但容器尚未刷新。
- **`refreshContext()`**：容器刷新阶段，`ConfigurationClassPostProcessor` 解析配置类；用户自己的 `@Configuration` 先被解析，自动配置通过 `DeferredImportSelector` 延迟导入，因此自动配置类是在用户配置之后处理的。这是「用户 Bean 能覆盖自动配置默认值」的根本原因，不是靠 `@Order` 或 X 在 Y 前面这种偶然顺序。
- **事件与可用状态**：`ApplicationStartedEvent` 之后、Runner 执行之前，应用进入启动完成但还不能接收流量的阶段；`ApplicationReadyEvent` 在 Runner 执行完后发布，此时就绪状态变为可接收流量。长耗时初始化要慎重放在 `ApplicationRunner`，否则就绪会被推迟。

启动时如果自动配置条件不满足、或没有任何自动配置类被加载，系统会走失败路径：Spring Boot 会用 `FailureAnalyzer` 尝试产出可读的失败原因，并在开启调试模式时打印条件评估报告。应用默认会预实例化非懒加载单例；可以通过 `spring.main.lazy-initialization=true` 改为懒初始化，但官方提醒这会改变错误暴露时机，并可能影响启动性能与内存占用，不能当作默认方案使用。

## 2 starter 与依赖管理：描述符而非实现

### 2.1 BOM 与版本仲裁

Spring Boot 的依赖管理通常从两种方式开始：

```xml
<!-- 方式一：继承 Spring Boot parent，获得插件配置和依赖管理 -->
<parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>4.2.1</version>
    <relativePath/>
</parent>

<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-webmvc</artifactId>
    </dependency>
</dependencies>
```

或者不继承 parent，在 `dependencyManagement` 中导入 BOM：

```xml
<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-dependencies</artifactId>
            <version>4.2.1</version>
            <type>pom</type>
            <scope>import</scope>
        </dependency>
    </dependencies>
</dependencyManagement>
```

`spring-boot-dependencies`（以及 parent 内部对其进行的管理）负责统一大量第三方库的版本，包括 Spring Framework。2026-12-22 检索到的 4.2.1 BOM 把 Spring Framework 定为 7.1.1，与官方系统需求页对 4.2 系列「Spring Framework 7.1.0 或以上」的要求一致。项目如果自己再显式写一个不兼容的 Spring Framework 版本，就绕过了 BOM 的仲裁，可能制造「Boot 与 Spring 版本对不上」的故障。官方建议依赖版本交由 Boot 管理，除非确有覆盖需要。

### 2.2 starter 的组成与命名

**starter 自身通常没有业务代码，它是一份依赖描述符**。以 4.2.1 的 `spring-boot-starter` 为例，其 POM 直接依赖包括：

| 依赖 | 作用 |
|---|---|
| `spring-boot-starter-logging` | 日志门面与默认日志实现 |
| `spring-boot-autoconfigure` | 核心自动配置机制与基础自动配置类 |
| `jakarta.annotation-api` | `@PostConstruct`、`@PreDestroy` 等注解 API |
| `snakeyaml` | YAML 配置解析 |

4.2.1 的 `spring-boot-starter-webmvc` 则依赖 `spring-boot-starter`、`spring-boot-starter-jackson`、`spring-boot-starter-tomcat`、`spring-boot-http-converter` 和 `spring-boot-webmvc`。可以看到 starter 只是把一组模块聚在一起，真正的自动配置类与运行时代码在后面的功能模块里。

官方 starter 统一以 `spring-boot-starter-*` 命名；第三方项目按官方约定不应占用 `spring-boot` 前缀，通常采用 `<project>-spring-boot-starter`，自动配置模块采用 `<project>-spring-boot-autoconfigure`。Spring Boot 4.2 文档中，`spring-boot-starter-web` 已标记为不推荐，推荐使用 `spring-boot-starter-webmvc`；新项目应直接采用新名字，旧项目升级时应留意依赖与自动配置的变化。

`spring-boot-starter` 与 `spring-boot-starter-webmvc` 的关系如下：

```mermaid
flowchart LR
    APP["应用" ]
    WEB["spring-boot-starter-webmvc<br/>Web MVC 场景入口"]
    CORE["spring-boot-starter<br/>基础场景入口"]
    LOG["spring-boot-starter-logging"]
    AC["spring-boot-autoconfigure<br/>核心自动配置"]
    WEBMOD["spring-boot-webmvc<br/>Web MVC 功能模块"]
    TOMCAT["spring-boot-starter-tomcat"]
    JACKSON["spring-boot-starter-jackson"]

    APP --> WEB
    WEB --> CORE
    WEB --> TOMCAT
    WEB --> JACKSON
    WEB --> WEBMOD
    CORE --> LOG
    CORE --> AC

    classDef app fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef starter fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef module fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    class APP app;
    class WEB,CORE,TOMCAT,JACKSON,LOG starter;
    class AC,WEBMOD module;
```

### 2.3 Boot 4 的模块化与自动配置分布

Spring Boot 4 的一个显著变化是自动配置模块被按领域拆开，而不是全部堆在一个 `spring-boot-autoconfigure` 里。对自动装配机制来说，这意味着**候选自动配置不再只来自一个 jar**：

- `spring-boot-autoconfigure` 的 imports 文件仍然是自动配置注册格式的一部分，但 4.2.1 中它只列出核心的 12 个自动配置类，例如 `AopAutoConfiguration`、`ConfigurationPropertiesAutoConfiguration`、`TaskExecutionAutoConfiguration`、`TaskSchedulingAutoConfiguration` 等。
- Web MVC、数据访问、安全等功能模块各自在自己的 jar 里携带同名的 `AutoConfiguration.imports` 文件；`ImportCandidates.load()` 会从类路径上收集所有同名资源并合并候选列表。
- 因此排查「某个自动配置为什么没进来」时，不能只翻 `spring-boot-autoconfigure` 一个 jar；真正负责该特性的模块可能在 `spring-boot-webmvc`、`spring-boot-data-jpa` 等单独的 jar 里。

这一点也解释了为什么依赖分析比「看 starter 名字」更重要：starter 拉进来哪些模块，决定哪些 auto-configuration imports 文件会出现在类路径上；类路径决定候选集，条件决定最终生效的子集。

## 3 自动配置的发现机制

### 3.1 `@EnableAutoConfiguration` 与延迟导入

`@EnableAutoConfiguration` 本身由两个部分构成：

- `@AutoConfigurationPackage`：登记启动类所在包，供依赖根包的框架使用。
- `@Import(AutoConfigurationImportSelector.class)`：把自动配置候选的选择工作交给 `AutoConfigurationImportSelector`。

`@EnableAutoConfiguration` 有两个常用属性 `exclude` 和 `excludeName`，分别接收排除类的 `Class` 对象和全限定类名字符串。此外，配置属性 `spring.boot.enableautoconfiguration=false` 可以让整个自动装配机制直接关闭。源码中 `AutoConfigurationImportSelector` 实现 `DeferredImportSelector`，其 `getOrder()` 返回 `Ordered.LOWEST_PRECEDENCE - 1`；它不立即导入类，而是等待当前配置类（包括用户自己的配置类）解析结束后才处理。

为什么这一点重要？假设用户配置类里声明了一个 `DataSource` Bean，同时 DataSource 自动配置上标了 `@ConditionalOnMissingBean(DataSource.class)`。只有在用户配置已经注册完 Bean 定义之后，自动配置的条件判断才能看到这个用户 Bean，从而选择退让。如果自动配置先被解析，`@ConditionalOnMissingBean` 可能判断为「不存在」并抢先注册默认 Bean，覆盖逻辑就会反过来。`DeferredImportSelector` 的延迟语义正是为了避免这种竞争。

`@AutoConfiguration` 注解本身是 `@Configuration(proxyBeanMethods = false)` 的派生注解，并带有 `before` / `beforeName` / `after` / `afterName` 属性用于排序声明。它不是自动配置的「注册入口」——真正决定候选列表的是 imports 文件；`@AutoConfiguration` 只是标记和配置元数据。

### 3.2 imports 文件：候选名单从哪里来

从 Spring Boot 2.7 起，自动配置类不再注册在 `META-INF/spring.factories`，而是放在固定位置的 imports 文件：

```text
META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
```

4.2.1 的 `AutoConfigurationImportSelector` 通过 `ImportCandidates.load(...)` 读取这个资源。文件格式是普通文本，每行一个自动配置类的全限定名，`#` 开头为注释；如果候选类位于嵌套类中，类名使用 `$` 分隔。文件的读法与位置对 jar 打包方式没有特殊要求，所有在类路径上的同名资源都会被收集。

```text
# 自定义自动配置示例
com.example.demo.autoconfig.DemoAutoConfiguration
com.example.demo.autoconfig.DisabledConfiguration
```

`AutoConfigurationImportSelector` 的候选加载与过滤流程可以概括为：

```mermaid
flowchart TD
    A["@EnableAutoConfiguration"]
    B["@Import(AutoConfigurationImportSelector)"]
    C["检查 spring.boot.enableautoconfiguration"]
    D["读取属性：exclude / excludeName"]
    E["读取 spring.autoconfigure.exclude"]
    F["ImportCandidates.load()<br/>收集所有 jar 中的 imports 文件"]
    G["去重并检查排除类合法性"]
    H["早期过滤：OnClassCondition / OnBeanCondition / OnWebApplicationCondition"]
    I["发布 AutoConfigurationImportEvent<br/>记录候选与排除结果"]
    J["AutoConfigurationGroup 延迟处理<br/>合并候选、再次去重、应用排序"]
    K["解析配置类并评估条件<br/>注册 Bean 定义"]

    A --> B --> C --> D --> E --> F --> G --> H --> I --> J --> K
    C -. "false：返回空结果" .-> Z["不加载任何候选自动配置"]
    G -. "排除全部匹配的类" .-> J

    classDef entry fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef load fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef filter fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    classDef result fill:#8E6AD8,stroke:#3F2A66,color:#FFFFFF;
    class A,B entry;
    class F,G,J load;
    class C,D,E,H,I filter;
    class K,Z result;
```

几个源码层面的细节值得记住：

- **早期过滤不是完整条件评估**。`OnClassCondition`、`OnBeanCondition`、`OnWebApplicationCondition` 实现了 `AutoConfigurationImportFilter`，在正式解析配置类前先把明显不满足条件的候选剔除，避免无谓的类元数据解析。它们从 `META-INF/spring.factories` 的 `AutoConfigurationImportFilter` 键加载，这与自动配置候选本身放在 imports 文件是两套不同的扩展契约。
- **排除类会被校验**。`checkExcludedClasses` 会检查被排除的类是否真的在候选列表中；如果排除的类不是自动配置类（例如拼写错误或写成了普通配置类），启动会报错，而不是静默忽略。排除之后还会在 `AutoConfigurationGroup` 阶段统一移除，避免多个来源重复排除造成不一致。
- **导入事件**。`AutoConfigurationImportEvent` 会在候选加载后发布，监听器可以记录最终候选与排除结果，`ConditionEvaluationReport` 也由监听器参与收集。
- **失败信息**。如果类路径上根本找不到 imports 文件，Spring Boot 会抛出包含 `No auto configuration classes found in META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` 的错误，提示依赖或打包缺少自动配置模块。

### 3.3 排除与启用开关

排除某个自动配置有三种常用方式：

```java
// 1. 注解属性：类型安全
@SpringBootApplication(exclude = DemoAutoConfiguration.class)
public class DemoApplication {}

// 2. 注解属性：类名（适合类可能不在依赖里的场景）
@SpringBootApplication(excludeName = "com.example.libx.autoconfigure.DemoAutoConfiguration")
public class DemoApplication {}
```

```properties
# 3. 外部属性：可运行期/部署期指定，多个类名用逗号分隔
spring.autoconfigure.exclude=com.example.libx.autoconfigure.DemoAutoConfiguration
```

如果想把所有自动配置都关掉，可以在属性中设置：

```properties
spring.boot.enableautoconfiguration=false
```

需要注意：**排除一个自动配置类，等于不再导入那个类**，它内部通过 `@EnableConfigurationProperties` 注册的配置属性 Bean、通过 `@Bean` 注册的默认组件、以及它携带的所有条件判断都会一起消失。本机实测中把 `DemoAutoConfiguration` 排除后，连它启用的 `DemoProperties` 也一起不可用了；这不是 bug，而是「配置类本身没被解析」的直接结果。如果只想替换某个默认 Bean 而保留其他自动配置，应该在业务配置中提供同类型 Bean 让 `@ConditionalOnMissingBean` 退让，或者只排除更细粒度的自动配置类，而不是整体排除一个包办多件事的配置类。

官方文档强调，自动配置类本身只把**类名**当作公开 API；自动配置内部的嵌套配置类、Bean 方法名、内部结构都可能在版本升级中变化。应用可以排除类名、依赖类名排序，但不要把自动配置的内部方法当作可继承或可覆盖的接口。

## 4 条件装配：自动配置为何会退让

### 4.1 条件判断发生的时机

Spring Boot 的自动配置类不是「加载了就注册 Bean」，而是把一组 `@Conditional` 条件挂在类、嵌套类或 `@Bean` 方法上，只有条件通过时才解析对应的配置。条件判断主要分为两个层次：

1. **早期过滤**：在解析候选类前，`AutoConfigurationImportFilter` 只做类路径、Bean 定义类型存在性、Web 环境类型等可以快速判断的检查，把不会生效的候选从列表里剔除。
2. **配置类解析期的完整评估**：`ConfigurationClassParser` 解析配置类时，由 `ConditionEvaluator` 调用 `Condition` 实现，结合 `ConditionContext` 访问 `BeanDefinitionRegistry`、`Environment`、`ResourceLoader`、`ClassLoader` 等上下文，决定是否跳过配置类或某个 `@Bean` 方法。

`@ConditionalOnBean` 与 `@ConditionalOnMissingBean` 尤其依赖时机：它们看到的是**已经注册的 Bean 定义**，而不是「最终会有哪些 Bean」。这也是为什么它们被推荐只用在自动配置类上，而不是普通业务配置类上。普通配置类的解析顺序由组件扫描、`@Import` 关系、配置类排序决定，写在其上的 `@ConditionalOnBean` 很容易因为另一个配置类还没解析而产生不稳定结果。

```mermaid
flowchart TD
    U["用户配置类<br/>先解析、先注册 Bean 定义"]
    A["自动配置类<br/>延迟导入后解析"]
    C1["类级条件<br/>类路径、Web 类型、属性开关"]
    C2["方法级条件<br/>@ConditionalOnMissingBean 等"]
    B1["注册用户 Bean 定义"]
    B2["条件通过：注册默认 Bean 定义"]
    B3["条件不通过：退让<br/>跳过该 Bean 方法"]
    R["条件评估报告<br/>记录 matched / unmatched 原因"]

    U --> B1 --> A
    A --> C1
    C1 --> C2
    C2 --> B2
    C2 --> B3
    C1 --> R
    C2 --> R

    classDef user fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef auto fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef cond fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    classDef report fill:#8E6AD8,stroke:#3F2A66,color:#FFFFFF;
    class U,B1 user;
    class A,B2,B3 auto;
    class C1,C2 cond;
    class R report;
```

### 4.2 `@ConditionalOnClass` 与 `@ConditionalOnMissingClass`

`@ConditionalOnClass` 判断类路径上是否存在指定类，`@ConditionalOnMissingClass` 判断是否不存在。它们最常见的用途是让自动配置只在某个可选库存在时生效，例如：「类路径有 `DataSource` 才配置数据源」。

```java
@AutoConfiguration
@ConditionalOnClass(name = "com.example.optional.FeatureClient")
public class FeatureAutoConfiguration {
    @Bean
    @ConditionalOnMissingBean
    FeatureService featureService() {
        return new DefaultFeatureService();
    }
}
```

这两个注解在**类级别**使用时，Spring Boot 会通过 ASM 读取 `.class` 元数据做判断，即使被判断的类当时并不在类路径上，也不会触发类加载错误。但有两个边界必须注意：

- **放在 `@Bean` 方法上时**，条件的 `value` 属性引用的是 `Class` 对象，方法签名中的返回类型也可能被 JVM 解析；如果被引用的类缺失，可能触发 `NoClassDefFoundError`。因此，条件类判断更稳妥的写法是把 `@ConditionalOnClass` 放在一个嵌套的静态 `@Configuration(proxyBeanMethods = false)` 类上，让 Spring 先通过元数据判断类存在，再决定是否解析内部配置。
- 当注解用于自定义组合注解（meta-annotation）时，不能直接引用可能不存在的类字面量，应使用 `name` 属性写全限定类名。

### 4.3 `@ConditionalOnBean` 与 `@ConditionalOnMissingBean`

这两个注解是自动配置「退让」的核心：

- `@ConditionalOnBean`：要求容器中已经存在指定类型/名称/注解的 Bean 定义。
- `@ConditionalOnMissingBean`：要求容器中这些要求都不存在，才通过条件。

它们支持的主要属性包括：

| 属性 | 含义 |
|---|---|
| `value` / `type` | 按类型匹配 Bean |
| `name` | 按 Bean 名称匹配 |
| `annotation` | 按 Bean 定义上的注解匹配 |
| `search` | 搜索范围，默认 `ALL`（当前上下文及祖先上下文），也可限制为 `CURRENT` |
| `ignored` / `ignoredType` | 忽略某些类型或类，避免把容器内置 Bean 当作退让依据 |
| `parameterizedContainer` | 允许在属性中包装参数化容器类型，用于更细的泛型匹配 |

一个典型的自定义自动配置写法如下：

```java
@AutoConfiguration
@ConditionalOnClass(DemoService.class)
@EnableConfigurationProperties(DemoProperties.class)
public class DemoAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public DemoService defaultDemoService(DemoProperties properties) {
        return new DefaultDemoService(properties);
    }
}
```

这里有三个值得展开的细节：

1. **方法级 `@ConditionalOnMissingBean` 的默认匹配类型**：如果不指定 `value`，默认以 `@Bean` 方法的返回类型作为匹配类型。因此返回类型应尽量写成具体类型而不是过于宽泛的接口或 `Object`；否则条件只能按接口判断，用户注册了其他实现也可能让默认实现错误退让或产生歧义。
2. **只看已处理的 Bean 定义**：它判断的是 `BeanDefinitionRegistry` 里目前已经存在的定义，不检查尚未注册的定义，也不会实例化 Bean 来探测。自动配置因为延迟导入，能在用户配置之后看到用户定义；如果在普通 `@Configuration` 上使用，顺序依赖会让结果不可靠。
3. **注解在类上还是方法上**：类级别 `@ConditionalOnMissingBean` 不满足时，整个配置类被跳过；方法级别不满足时，只跳过这个 `@Bean` 方法，配置类里的其他 Bean 仍可能注册。设计自动配置时应把条件放在尽可能小的粒度上，避免一个条件失败连带丢失无关 Bean。

`@ConditionalOnSingleCandidate` 也是常用条件：当指定类型恰好只有一个候选 Bean，或者存在 `@Primary` 候选时通过。它适合「需要唯一一个协作对象」的默认实现，但不要把它当成 `@ConditionalOnMissingBean` 的替代品，两者语义不同：前者关心「是否唯一」，后者关心「是否不存在」。

### 4.4 `@ConditionalOnProperty` 与其他条件

`@ConditionalOnProperty` 根据配置属性决定条件是否通过。它的默认语义需要记准：

- 只写 `name` 时：属性**存在且不等于 `false`** 时匹配。
- 设置 `havingValue` 时：属性值必须等于指定值（大小写不敏感匹配字符串）才匹配。
- `matchIfMissing = true`：属性不存在时也匹配；默认 `false`，即属性缺失时不匹配。
- 多个 `name` 时需要全部满足；可用 `prefix` 统一拼接前缀。
- 它不能可靠地绑定集合类型属性；判断多个值是否存在时应使用多个具体的布尔或字符串属性，而不是期待它把列表拆开来判断。
- Spring Boot 还提供 `@ConditionalOnBooleanProperty` 作为更类型化的布尔属性条件；需要组合多个属性条件时，可用 `@ConditionalOnProperties` 等组合形式。

```java
@AutoConfiguration
@ConditionalOnProperty(prefix = "demo.feature", name = "enabled", havingValue = "true", matchIfMissing = false)
public class FeatureAutoConfiguration {
    @Bean
    FeatureClient featureClient() {
        return new DefaultFeatureClient();
    }
}
```

其他常用条件可以按用途归纳：

| 条件 | 判断内容 |
|---|---|
| `@ConditionalOnClass` / `@ConditionalOnMissingClass` | 类路径上是否存在指定类 |
| `@ConditionalOnBean` / `@ConditionalOnMissingBean` | 容器中是否存在指定 Bean 定义 |
| `@ConditionalOnSingleCandidate` | 指定类型是否只有一个候选或有 `@Primary` 候选 |
| `@ConditionalOnProperty` / `@ConditionalOnBooleanProperty` | 配置属性是否存在、取值是否符合预期 |
| `@ConditionalOnWebApplication` / `@ConditionalOnNotWebApplication` | 当前是否为 Web 应用，以及具体 Servlet / Reactive 类型 |
| `@ConditionalOnWarDeployment` | 是否部署为 WAR 包 |
| `@ConditionalOnResource` | 指定资源是否存在 |
| `@ConditionalOnJava` | 当前 JDK 版本是否满足范围 |
| `@ConditionalOnCloudPlatform` | 是否运行在指定云平台 |
| `@ConditionalOnJndi` | 指定 JNDI 资源是否可用 |
| `@ConditionalOnExpression` | SpEL 表达式是否为真 |

`@ConditionalOnExpression` 功能强但风险也大：官方文档提醒，如果 SpEL 表达式中引用了某个 Bean，会迫使该 Bean 提前初始化，使它失去被常规后处理器处理的机会；在自动配置中应优先使用专门的条件注解，而不是把复杂逻辑塞进 SpEL。

如果需要封装一组可复用的判断，可以实现 Spring 的 `Condition`（或继承 `SpringBootCondition`），也可以使用 `AllNestedConditions`、`AnyNestedCondition`、`NoneNestedConditions` 组合已有条件。但不要为了「代码好看」把简单条件包一层自定义类，条件本身应该可读，且能让条件评估报告给出明确原因。

## 5 排序、排除与替换

### 5.1 自动配置之间的排序

多个自动配置之间可能互相依赖：例如「缓存自动配置」需要先看到「事务管理器自动配置」注册的 Bean 定义，才能正确退让。Spring Boot 通过注解声明排序：

```java
@AutoConfiguration(
    beforeName = "com.example.other.BeforeMeAutoConfiguration",
    afterName = "com.example.other.AfterMeAutoConfiguration"
)
public class DemoAutoConfiguration {
    // ...
}
```

- `before`、`after` 接收类字面量，适合类在编译期确定存在的情况。
- `beforeName`、`afterName` 接收全限定类名字符串，适合被排序的类是可选的，或者当前代码不能直接依赖它。
- `@AutoConfigureOrder` 可以给自动配置类指定相对顺序值，值越小越靠前；它主要影响没有明确 before/after 关系的配置。

4.2.1 的 `AutoConfigurationSorter` 排序逻辑大致是：先按类名排序作为稳定的初始顺序，再按 `@AutoConfigureOrder` 等排序信息调整，最后根据 before/after 关系做拓扑排序；发现环时抛出包含 `AutoConfigure cycle detected` 的错误。因为排序使用元数据读取，不需要把候选类全部加载，所以关闭不用的自动配置时不会因为排序而触发类初始化。

必须区分两个「顺序」：

- **自动配置类排序**影响的是**Bean 定义的注册顺序**，进而影响 `@ConditionalOnMissingBean` 等条件看到的已有定义。
- **Bean 的实例化顺序**由依赖关系、`@DependsOn`、`@Lazy` 等运行时机制决定，不由自动配置类的 before/after 直接决定。自动配置 A 排在 B 前面，不代表 A 中的 Bean 一定先实例化，也不代表 B 中的 Bean 能在条件里「看到 A 已创建好的实例」——条件看到的始终是定义，不是实例。

### 5.2 替换已废弃的自动配置类

当自动配置类需要迁移到新包名或改名时，直接删除旧类会导致用户写在 `exclude`、before/after 中的旧类名失效。Spring Boot 提供了替换声明文件：

```text
META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.replacements
```

文件每行写成 `旧全限定名=新全限定名`，例如：

```text
com.mycorp.libx.autoconfigure.LibXAutoConfiguration=com.mycorp.libx.autoconfigure.core.LibXAutoConfiguration
```

同时 `AutoConfiguration.imports` 只应列出新的类。这样用户排除旧类名时，选择器会按替换关系映射到新类；用户的排序声明也能按替换关系继续工作。旧类保留在依赖中时通常标记 `@Deprecated`，但真正的兼容逻辑依赖替换文件，而不是保留旧类名在 imports 中。

## 6 配置属性绑定：`@ConfigurationProperties`

### 6.1 `@ConfigurationProperties` 与 `@Value`

自动配置类通常不会通过字段上的一堆 `@Value("${demo.name}")` 接收配置，而是把一组相关配置绑定到一个有类型的对象上。两者的区别可以总结为：

| 维度 | `@Value` | `@ConfigurationProperties` |
|---|---|---|
| 表达式能力 | 支持 SpEL，例如 `#{...}` | 不支持 SpEL 求值 |
| 绑定方式 | 逐个属性注入 | 按前缀把整组属性绑定到对象字段/构造器 |
| 松散绑定 | 支持有限，需要按规范写属性名 | 支持丰富的松散绑定 |
| 元数据 | 无统一的结构化元数据 | 可生成 IDE 配置提示元数据 |
| 校验 | 依赖表达式或业务代码 | 可配合 `@Validated` 与 Bean Validation |
| 适用场景 | 少量、零散、需要表达式计算的单值 | 成组的、结构化的模块配置 |

`@ConfigurationProperties` 不处理 SpEL，但属性值本身仍会经过 Spring 的属性解析，因此占位符 `${...}` 在属性值中仍然可用。官方建议在 `@Value` 中尽量使用规范化的 kebab-case 属性名，以利用宽松绑定；在 `@ConfigurationProperties` 中前缀也推荐使用小写 kebab-case。

### 6.2 注册与绑定配置类

`@ConfigurationProperties` 只是标记「这个类可以被绑定」，不会自动把它注册成 Bean。常见启用方式有三种：

```java
// 1. 在配置类上显式启用，适合自动配置或条件化场景
@Configuration
@EnableConfigurationProperties(DemoProperties.class)
public class DemoConfiguration {}

// 2. 扫描指定包下的配置属性类
@SpringBootApplication
@ConfigurationPropertiesScan
public class DemoApplication {}

// 3. 直接给配置属性类加 @Component（组件扫描到即可）
@ConfigurationProperties(prefix = "demo")
@Component
public class DemoProperties {}
```

在自动配置中，推荐使用 `@EnableConfigurationProperties(DemoProperties.class)`，因为这样**配置属性类的注册跟着自动配置类走**：自动配置被排除时，配置属性类也不会被单独注册，条件判断与生命周期边界更清晰。反过来，给配置属性类直接加 `@Component` 会让它变成独立组件，即使自动配置被排除，它仍可能被组件扫描注册，造成「自动配置没了，但配置 Bean 还在」的意外结果。

对于第三方类或不能打 `@ConfigurationProperties` 的类，可以在 `@Bean` 方法上使用：

```java
@Bean
@ConfigurationProperties(prefix = "demo.client")
public ClientSettings clientSettings() {
    return new ClientSettings();
}
```

通过扫描或 `@EnableConfigurationProperties` 注册的配置属性 Bean，其默认名称是 `<prefix>-<全限定类名>`；通过 `@Bean` 注册的则默认取方法名。不要在配置属性类中注入其他 Bean，因为配置属性对象的绑定发生在 Bean 初始化之前，引用其他 Bean 会引入难以梳理的初始化顺序；需要协作对象时，把配置属性作为参数注入到真正使用它的 `@Bean` 方法或组件中。

### 6.3 绑定形式、校验与生命周期

配置属性支持 JavaBean setter 绑定和构造器绑定。JavaBeans 风格通过无参构造器加 setter 绑定；构造器绑定使用 `@ConstructorBinding` 或 Java `record`，适合不可变配置对象：

```java
@ConfigurationProperties(prefix = "demo")
public record DemoProperties(String name, String greeting) {
    public DemoProperties {
        if (greeting == null) {
            greeting = "Hi";
        }
    }
}
```

校验方面，可以在配置属性类上添加 `@Validated`，然后在字段上使用 Jakarta Bean Validation 约束注解：

```java
@ConfigurationProperties(prefix = "demo")
@Validated
public class DemoProperties {
    @NotBlank
    private String name;
    // getter / setter ...
}
```

如果校验依赖自定义 `Validator`，官方文档建议把自定义校验器声明为名为 `configurationPropertiesValidator` 且带有 `static` 的 `@Bean`，避免配置属性绑定阶段提前初始化配置类而造成循环。

绑定本身由 `ConfigurationPropertiesBindingPostProcessor` 完成：它是一个优先级很高的 `BeanPostProcessor`，在 Bean 初始化前的后处理阶段把 `Environment` 中的属性绑定到对象上。这解释了为什么 `@ConfigurationProperties` 的字段在 `@PostConstruct` 或 `InitializingBean` 回调里已经是绑定后的值；也解释了为什么不要在配置属性对象的构造器或 setter 中依赖尚未初始化的其他 Bean。

几个 binding 细节：

- `ignoreUnknownFields` 默认 `true`，未在配置类中出现的属性不会报错；`ignoreInvalidFields` 默认 `false`，类型不匹配等绑定错误会抛出异常。
- 宽松绑定覆盖 kebab-case、camelCase、下划线以及环境变量大写形式；例如 `demo.first-name` 可以绑定到 `firstName`，环境变量 `DEMO_FIRST_NAME` 也能映射到 `demo.first-name`。
- `Map` 属性建议使用括号写法明确保留 key，例如 `demo.map[/key1]=value1`，避免 key 中的特殊字符被宽松绑定改写。
- `@ConfigurationProperties` 上的 `prefix` 是固定字面量，不要试图在注解里写 SpEL；若前缀需要动态变化，应在注册 Bean 时或使用属性占位符的值层面处理。

## 7 外部化配置：来源、文件与优先级

### 7.1 属性来源的完整优先级

Spring Boot 把所有配置统一抽象为 `Environment` 中的 `PropertySource` 序列。当多个来源都定义了同一个属性时，**后面的来源覆盖前面的来源**。4.2 文档给出的顺序如下（从低到高）：

| 顺序 | 来源 |
|---|---|
| 1 | `SpringApplication.setDefaultProperties(...)` 设置的默认属性 |
| 2 | `@Configuration` 类上的 `@PropertySource` 注解 |
| 3 | Config data，例如 `application.properties`、`application.yaml` 及其 profile 变体 |
| 4 | `RandomValuePropertySource`（仅 `random.*` 属性） |
| 5 | 操作系统环境变量 |
| 6 | Java 系统属性（`System.getProperties()`） |
| 7 | JNDI 属性（`java:comp/env`） |
| 8 | `ServletContext` 初始化参数 |
| 9 | `ServletConfig` 初始化参数 |
| 10 | `SPRING_APPLICATION_JSON` 中内嵌的 JSON |
| 11 | 命令行参数 |
| 12 | 测试的 `properties` 属性（如 `@SpringBootTest(properties = ...)`） |
| 13 | 测试中的 `@DynamicPropertySource` |
| 14 | 测试中的 `@TestPropertySource` |
| 15 | Devtools 全局设置属性（位于 `$HOME/.config/spring-boot`，仅 devtools 激活时） |

```mermaid
flowchart BT
    L1["默认属性 setDefaultProperties"]
    L2["@PropertySource"]
    L3["Config data：application.* 各位置与 profile"]
    L4["RandomValuePropertySource"]
    L5["OS 环境变量"]
    L6["Java 系统属性"]
    L7["JNDI / Servlet 参数"]
    L8["SPRING_APPLICATION_JSON"]
    L9["命令行参数"]
    L10["测试属性 / @DynamicPropertySource / @TestPropertySource"]
    L11["Devtools 全局设置"]

    L1 --> L2 --> L3 --> L4 --> L5 --> L6 --> L7 --> L8 --> L9 --> L10 --> L11

    classDef low fill:#6C8EBF,stroke:#2F4B6E,color:#FFFFFF;
    classDef mid fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef high fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    class L1,L2 low;
    class L3,L4,L5,L6,L7 mid;
    class L8,L9,L10,L11 high;
```

这条顺序有几个经常被忽略的含义：

- **环境变量与系统属性之间**：顺序表里环境变量在前、Java 系统属性在后，所以同一属性同时存在时，`-Ddemo.name=sys` 会覆盖 `DEMO_NAME=env`。本机实测也验证了 `DEMO_NAME`、`-Ddemo.name`、`--demo.name` 依次递进覆盖的结果。
- **`@PropertySource` 并不是越早越好**：它要等上下文刷新时才加入 `Environment`，因此 `logging.*`、`spring.main.*` 这类在刷新开始前就被读取的属性，无法通过 `@PropertySource` 配置；这类早期属性应放到配置文件、环境变量或命令行中。
- **命令行参数通常高于配置文件**：`--demo.name=cli` 在配置文件和环境变量之上；但 `@TestPropertySource`、`@DynamicPropertySource` 等测试来源又在它之上。
- **`SPRING_APPLICATION_JSON`** 是环境变量或系统属性里的一段 JSON，适合在容器环境注入整组配置，但格式错误会导致启动失败，不适合作为大型配置的常规载体。

### 7.2 配置文件位置、名称与格式

默认情况下，Spring Boot 从以下位置加载配置数据，按优先级从低到高（后面的位置覆盖前面的）：

1. classpath 根目录下的 `application.properties` / YAML；
2. classpath 的 `/config` 包下；
3. 当前工作目录；
4. 当前工作目录下的 `config/` 子目录；
5. `config/` 的直接子目录（通配位置 `config/*/`）。

这几个位置既可以放非 profile 的 `application.*`，也可以放 `application-{profile}.*`。在同一位置同时存在 `.properties` 和 YAML 时，`.properties` 优先；官方建议整个应用统一使用一种格式，混用会让覆盖关系变得难以排查。

可以用 `spring.config.name` 修改基础文件名，例如查找 `myproject.properties`：

```bash
java -jar myproject.jar --spring.config.name=myproject
```

可以用 `spring.config.location` 直接指定一个或多个位置；使用位置组时用逗号分隔多个位置，位置内需要同级分组时用分号。需要注意：

- `spring.config.location` **替换**默认位置，而不是追加；
- `spring.config.additional-location` 在默认位置之外**追加**位置，且追加位置的优先级高于默认位置；
- 位置可以是目录或文件；目录应以 `/` 结尾，目录会自动拼接配置文件名和 profile 变体；
- 使用 `optional:` 前缀允许位置不存在而不报错；
- 如果不希望任何位置缺失都导致启动失败，可设置 `spring.config.on-not-found=ignore`；该属性需要通过 `setDefaultProperties` 或系统/环境变量提供。

名称、位置与扩展名等属性由 `spring.config.name`、`spring.config.location`、`spring.config.additional-location` 控制，它们属于**很早期**的属性，必须作为环境变量、系统属性或命令行参数提供，不能依赖它们所在的配置文件来决定自己。

### 7.3 Profile 与多文档配置

Profile 用来在同一套代码下切换不同环境的配置。常见规则：

- 名为 `prod` 的 profile 被激活时，会加载 `application-prod.properties` / `application-prod.yaml` 等文件。
- 同一位置下，profile 特定文件覆盖非特定文件。
- 多个 profile 激活时，**最后激活的 profile 胜出**；例如 `spring.profiles.active=prod,live` 时，`application-live.*` 覆盖 `application-prod.*`。
- 没有显式激活任何 profile 时，默认 profile 名为 `default`；`application-default.*` 仅在没有任何显式激活 profile 时才被考虑，不是「始终叠加」的文件。
- 可以在多文档 YAML 的某个文档上写 `spring.config.activate.on-profile=prod`，控制该文档的生效条件。
- profile 还可以使用表达式，例如 `prod | staging`；具体表达式语法以官方文档为准。

配置数据文件的整体加载次序是：

1. 打包在 jar 内的非 profile 配置；
2. 打包在 jar 内的 profile 配置；
3. 打包在 jar 外的对外非 profile 配置；
4. 打包在 jar 外的 profile 配置。

这意味着一个常见误区：**外部的非 profile 配置会覆盖 classpath 中的 profile 配置**。官方文档没有把「profile 特定」当作全局最高优先级，它只是在同一位置组内高于非 profile 配置。本机实测中，classpath 里有 `application-prod.properties`、外部 `config/application.properties` 没有 `prod` 时，最终生效的是外部基础配置的 `demo.greeting=ExternalHello`，而不是 classpath 里的 `ProfileHello`；只有外部也存在 `config/application-prod.properties` 时，才变成 `ExternalProfileHello`。如果使用 `spring.config.location` 指定多个位置且涉及 profile 分组，还需要注意分号分组与逗号顺序的差异，必要时用位置组明确「同一优先级」的边界。

### 7.4 `spring.config.import` 与 Config Tree

在一个配置文件内部，可以用 `spring.config.import` 引入其他配置来源：

```properties
spring.config.import=optional:file:./override.properties,configtree:./config/myapp/
```

几个关键语义：

- 被导入文件中的属性覆盖导入者自身的属性——导入的值优先级更高，这与直觉上的「先写先赢」相反，需要留意。
- 多个导入按声明顺序处理，后面的导入可以覆盖前面的导入。
- 支持 `optional:` 前缀；不存在的普通导入会导致启动失败，`optional:` 则允许缺失。
- `configtree:` 用于把目录树映射为配置属性，目录名是属性前缀、文件名是末级属性名，常用于容器挂载的 Secret / ConfigMap 场景；具体映射与占位符使用以官方文档为准。
- 直接导入属性文件（如 `optional:file:./override.properties`）要求文件扩展名明确，或由 Spring Boot 能推断的格式处理。

### 7.5 环境变量、命令行与绑定

环境变量在 Linux 中通常不允许点号，Spring Boot 支持通过下划线映射：

```bash
DEMO_NAME=env java -jar app.jar
# 等价于 demo.name=env 的绑定效果
```

同一条配置可以来自多种形式，按前述优先级覆盖。命令行参数使用 `--key=value` 形式传给 `SpringApplication.run()`；`SPRING_APPLICATION_JSON` 内容形如 `{"demo":{"name":"json"}}`；系统属性通过 `-Ddemo.name=sys` 传入。测试中可以使用 `@SpringBootTest(properties = "demo.name=test")`、`@TestPropertySource` 或 `@DynamicPropertySource`，它们位于常规运行配置之上。

一个实用原则：**基础默认值放在 classpath 的 `application.properties`，环境差异放在 profile 文件或外部配置，部署环境差异用环境变量/命令行覆盖，测试差异用测试专用来源**。不要把所有值都塞进环境变量，也不要让外部配置文件依赖类路径里的 profile 文件「兜底」而不测试实际打包产物。

## 8 编写自定义自动配置与 starter

### 8.1 模块划分与命名

官方为自定义自动配置给出了一套模块约定：

- `<project>-spring-boot-autoconfigure`：放自动配置类、配置属性类、条件类与 imports 文件；
- `<project>-spring-boot-starter`：只放依赖声明，依赖上面的 autoconfigure 模块与需要的第三方库；
- 第三方 starter 不应以 `spring-boot` 开头，通常用 `<project>-spring-boot-starter`，避免与官方命名空间冲突。

一个最小的模块结构可以是：

```text
acme-spring-boot-autoconfigure/
  src/main/java/com/acme/autoconfigure/
    AcmeAutoConfiguration.java
    AcmeProperties.java
  src/main/resources/META-INF/spring/
    org.springframework.boot.autoconfigure.AutoConfiguration.imports
acme-spring-boot-starter/
  pom.xml
```

### 8.2 一个完整的自动配置示例

```java
@AutoConfiguration
@ConditionalOnClass(AcmeClient.class)
@EnableConfigurationProperties(AcmeProperties.class)
public class AcmeAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public AcmeClient acmeClient(AcmeProperties properties) {
        return new AcmeClient(properties.getEndpoint(), properties.getTimeout());
    }

    @Configuration(proxyBeanMethods = false)
    @ConditionalOnClass(name = "com.acme.optional.AdvancedFeature")
    static class AdvancedFeatureConfiguration {
        @Bean
        AdvancedFeature advancedFeature() {
            return new AdvancedFeature();
        }
    }
}
```

对应的 imports 文件：

```text
com.acme.autoconfigure.AcmeAutoConfiguration
```

这个例子包含了几条实践要点：

- 自动配置类标记 `@AutoConfiguration`，为懒代理模式，不依赖 CGLIB 增强配置类内部方法调用。
- `@ConditionalOnClass` 放在类级别，通过元数据判断 `AcmeClient` 是否在类路径上；缺失时整个配置类不会被解析。
- `@EnableConfigurationProperties(AcmeProperties.class)` 把配置属性类的注册和自动配置绑定在一起。
- 默认 Bean 用 `@ConditionalOnMissingBean` 让用户自己的同类型 Bean 覆盖；返回类型写具体类型，方便条件按完整类型判断。
- 可选功能用嵌套静态配置类隔离类路径条件，避免在 `@Bean` 方法签名中直接暴露可能不存在的类。
- 自动配置类本身不能被组件扫描到：官方要求自动配置类只通过 imports 文件加载，不要放在应用的组件扫描包下，也不要给自动配置类加 `@ComponentScan`；需要额外配置类时用 `@Import` 显式引入。
- 如果需要与其他自动配置协作，用 `before` / `after` 或 `beforeName` / `afterName` 声明相对顺序；不要假设未声明的顺序。

### 8.3 与 Spring 核心容器的衔接

自动配置类本质上就是被 `@Import` 进上下文的 `@Configuration` 类。它解析时产生的 Bean 定义、条件判断、配置属性绑定、后处理器处理，全部走 Spring 容器原有的流程。差别只在于：

- 候选来自 imports 文件而不是组件扫描；
- 解析时机晚于用户配置类；
- 大量使用 `@ConditionalOn*` 实现「有条件的默认值」。

因此，理解 [[Spring 核心机制：IoC、AOP 与事务]] 中的 `BeanDefinition`、`BeanFactoryPostProcessor`、`BeanPostProcessor` 生命周期，能直接解释自动配置中的很多现象：例如自动配置属性绑定由后处理器完成，自动配置类中的 `@Bean` 也是普通 Bean 定义，同样受 `@Primary`、`@Qualifier`、`@Scope` 等规则约束。

### 8.4 测试自定义自动配置

Spring Boot 提供了 `ApplicationContextRunner`、`WebApplicationContextRunner`、`ReactiveWebApplicationContextRunner` 等测试工具，可以不启动完整应用就测试自动配置的条件与绑定：

```java
class AcmeAutoConfigurationTest {

    private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(AcmeAutoConfiguration.class));

    @Test
    void backsOffWhenUserDefinesClient() {
        contextRunner
                .withUserConfiguration(UserClientConfiguration.class)
                .run(context -> {
                    assertThat(context).hasSingleBean(AcmeClient.class);
                    assertThat(context).hasBean("userAcmeClient");
                    assertThat(context).doesNotHaveBean("acmeClient");
                });
    }
}
```

测试时可以组合：

- `AutoConfigurations.of(...)` 只加载指定自动配置类，隔离整个应用的其他自动配置；
- `withUserConfiguration(...)` 模拟用户配置；
- `withPropertyValues(...)` 模拟配置属性与开关；
- `ConditionEvaluationReportLoggingListener.forLogLevel(...)` 把条件评估报告输出到日志，便于调试；
- `WebApplicationContextRunner`、`ReactiveWebApplicationContextRunner` 用于 Web 类型相关条件。

官方文档同时提醒：`ApplicationContextRunner` 在 GraalVM native image 中原生测试场景下不可用，应改用常规的 `@SpringBootTest` 或 native image 兼容的测试方式。

## 9 诊断：条件评估报告与排查路径

### 9.1 条件评估报告

想知道「某个自动配置为什么没生效」时，Spring Boot 的 `ConditionEvaluationReport` 是最直接的证据。它记录每个配置类、每个 Bean 方法上条件注解的匹配结果与原因。获取方式有两种：

1. 启动参数加 `--debug`，Spring Boot 会在启动日志中输出条件评估报告（更常用的是 `--debug` 或 `logging.level.org.springframework.boot.autoconfigure=DEBUG`）。
2. 在代码或测试中通过 `ConditionEvaluationReport.get(beanFactory)` 读取 API：

```java
ConditionEvaluationReport report = ConditionEvaluationReport.get(beanFactory);
report.getConditionAndOutcomesBySource(); // 按配置类/Bean 方法分组查看条件结果
report.getExclusions();                   // 查看被排除的自动配置类
report.getUnconditionalClasses();         // 查看无条件加载的自动配置类
```

如果引入了 Actuator，还可以通过条件评估端点查看（路径与暴露方式取决于 Actuator 配置），它能按需要查看哪些自动配置被匹配、哪些被排除。

### 9.2 常见排查路径

遇到自动配置相关问题时，可以按以下顺序排查：

1. **看依赖与类路径**：确认对应 starter/module 是否被引入，相关类是否真的在运行时类路径上。Boot 4 要检查对应功能模块的 jar 是否被 starter 拉进来，而不是只检查 `spring-boot-autoconfigure`。
2. **看候选清单**：确认自动配置类是否出现在某个 jar 的 imports 文件中，包名与类名是否一致；类路径资源打包是否把 `META-INF/spring/...imports` 打进了最终制品。
3. **看条件报告**：确认是 `@ConditionalOnClass`、`@ConditionalOnMissingBean`、`@ConditionalOnProperty` 还是 `@ConditionalOnWebApplication` 没有通过。注意 `@ConditionalOnMissingBean` 的失败往往意味着用户已经提供了同类型 Bean，这是预期行为而非故障。
4. **看排除项**：检查 `@SpringBootApplication(exclude = ...)`、`@EnableAutoConfiguration(excludeName = ...)` 与 `spring.autoconfigure.exclude`，以及测试配置是否意外排除了类。
5. **看属性来源**：使用 `Environment` 或 Actuator 的配置属性查询确认最终生效的属性值与来源，避免只改了某个低优先级文件却被更高优先级来源覆盖。
6. **看启动失败信息**：没有自动配置候选、排除不存在的类、属性绑定失败等都会给出对应的异常类型；`FailureAnalyzer` 会对常见失败给出可读提示。

## 10 本机实测

### 10.1 实验设置

以下实验在 2026-12-22 于本机执行，用于验证本章前面列出的机制，不是官方的集成测试套件。

- 运行时：OpenJDK 25.0.4.1。
- 依赖：Spring Boot 4.2.1、Spring Boot Autoconfigure 4.2.1，配套 Spring Framework 7.1.1。
- 实验类放在应用扫描包之外的自定义包 `lib.autoconfig` 中，仅通过 `res/META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` 注册，验证「不靠组件扫描、靠 imports 文件」的加载路径。
- 应用启动类在 `app` 包，使用 `@SpringBootApplication`；`app.UserConfig` 通过条件属性提供一个用户自定义 `DemoService`。
- 自动配置类包括：`DemoAutoConfiguration`（`@ConditionalOnClass` + `@EnableConfigurationProperties` + 默认 `DemoService` 的 `@ConditionalOnMissingBean`）、`DisabledAutoConfiguration`（`@ConditionalOnProperty(prefix="demo.disabled", name="enabled", havingValue="true")`）、`FallbackAutoConfiguration`（同名条件但 `matchIfMissing=true`）、`MissingClassAutoConfiguration`（`@ConditionalOnClass(name="com.example.DoesNotExist")`）。
- 配置属性 `DemoProperties` 绑定前缀 `demo`，字段有 `name` 与 `greeting`，默认值分别为 `default` 与 `Hi`。

关键代码片段：

```java
@AutoConfiguration
@ConditionalOnClass(DemoService.class)
@EnableConfigurationProperties(DemoProperties.class)
public class DemoAutoConfiguration {
    @Bean
    @ConditionalOnMissingBean(DemoService.class)
    DemoService defaultDemoService(DemoProperties properties) {
        return new DefaultDemoService(properties.getGreeting() + ", " + properties.getName());
    }
}
```

```properties
# res/application.properties（classpath）
demo.name=file
demo.greeting=Hello

# res/application-prod.properties（classpath）
demo.greeting=ProfileHello

# config/application.properties（外部目录）
demo.name=external-config-dir
demo.greeting=ExternalHello

# config/application-prod.properties（外部目录）
demo.greeting=ExternalProfileHello
```

### 10.2 条件退让、属性条件与排除

每种场景使用同一应用和不同命令行参数运行，读取容器中的 `DemoProperties`、`DemoService` 实现和标记 Bean 数量，并打印 `ConditionEvaluationReport` 的结果：

| 运行参数 | `demo.name` / `demo.greeting` | `DemoService` 实现 | 关键条件结果 |
|---|---|---|---|
| 无附加参数（从含 `config/` 的目录启动） | `external-config-dir` / `ExternalHello` | `DefaultDemoService` | `DemoAutoConfiguration` 的 `OnClassCondition=true`、方法级 `OnBeanCondition=true`；`Disabled` 属性条件 `false`；`Fallback` 属性条件 `true`；`MissingClass` 的 `OnClassCondition=false` |
| `--demo.disabled.enabled=true` | 同上 | `DefaultDemoService` | `DisabledAutoConfiguration` 属性条件变为 `true`，其标记 Bean 出现 |
| `--demo.fallback.enabled=false` | 同上 | `DefaultDemoService` | `FallbackAutoConfiguration` 属性条件变为 `false`，尽管 `matchIfMissing=true` 也不生效 |
| `--demo.custom=true` | 同上 | `UserConfig` 的 `customDemoService` | `DemoAutoConfiguration#defaultDemoService` 的 `OnBeanCondition=false`，默认 Bean 退让 |
| `--spring.autoconfigure.exclude=lib.autoconfig.DemoAutoConfiguration` | 无 `DemoProperties` 输出 | 无 `DemoService` | 报告中 `exclusions=[lib.autoconfig.DemoAutoConfiguration]`，且该配置类不再出现在条件来源里 |

从表里可以读出几个结论：

- `@ConditionalOnMissingBean` 确实在用户 Bean 存在时退让，且退让只发生在方法级时，配置类本身仍可能被解析；本次 `DemoAutoConfiguration` 类上的 `@ConditionalOnClass` 仍为 `true`，只有默认方法被跳过。
- `matchIfMissing=true` 只在属性缺失时兜底；一旦属性“存在且值为 `false`”，条件仍然不通过。
- 排除自动配置是「整类不导入」：不仅默认 `DemoService` 消失，由它 `@EnableConfigurationProperties` 注册的 `DemoProperties` 也消失，条件报告中只剩仍被导入的其他配置。
- 类路径上不存在的类（`com.example.DoesNotExist`）在 `@ConditionalOnClass(name=...)` 下被安全判定为 `false`，应用正常启动。

### 10.3 配置来源与 profile 位置优先级

在同一实验工程中，从**不包含外部 `config/` 目录**的工作目录启动时，classpath 配置与运行时来源的覆盖结果如下：

| 启动方式 | `demo.name` | `demo.greeting` |
|---|---|---|
| 仅 classpath 的 `application.properties` | `file` | `Hello` |
| 设置环境变量 `DEMO_NAME=env` | `env` | `Hello` |
| 环境变量 + `-Ddemo.name=sys` | `sys` | `Hello` |
| 环境变量 + 系统属性 + `--demo.name=cli` | `cli` | `Hello` |
| 仅 classpath 配置，加 `--spring.profiles.active=prod` | `file` | `ProfileHello` |

随后从包含外部 `config/` 的目录启动，观察外部位置与 classpath profile 的覆盖关系：

| 启动方式 | `demo.name` | `demo.greeting` | 说明 |
|---|---|---|---|
| 外部只有 `config/application.properties`，无 profile | `external-config-dir` | `ExternalHello` | 外部基础文件覆盖 classpath 基础文件 |
| 外部基础文件 + classpath 的 `application-prod.properties`，激活 `prod` | `external-config-dir` | `ExternalHello` | 外部基础文件仍覆盖 classpath 的 profile 文件 |
| 外部同时有 `config/application.properties` 与 `config/application-prod.properties`，激活 `prod` | `external-config-dir` | `ExternalProfileHello` | 同一外部位置下 profile 文件覆盖基础文件 |

这组结果验证了官方文档中「配置数据按 jar 内基础、jar 内 profile、jar 外基础、jar 外 profile 的顺序加载」的规则，也解释了为什么仅凭直觉「profile 文件一定覆盖外部文件」会判断错误。

## 11 常见误解

- **误解一：自动配置是组件扫描出来的。** 自动配置类必须通过 imports 文件加载，官方明确要求它们不要放在组件扫描包里；把自动配置类放进扫描路径可能导致重复解析或时机错乱。
- **误解二：自动配置入口还是 `META-INF/spring.factories`。** 从 Spring Boot 2.7 起，自动配置候选改由 `AutoConfiguration.imports` 注册；`spring.factories` 在 Boot 4.2.1 中仍承担其他扩展点契约（如 `AutoConfigurationImportFilter`、监听器、失败分析器等），但不再是自动配置候选的注册入口。
- **误解三：starter 里写着功能实现。** starter 主要是依赖描述符，功能实现和自动配置类在功能模块或 autoconfigure 模块中；排查问题要沿着依赖树找模块与 imports 文件。
- **误解四：用户 Bean 一定能覆盖任何自动配置。** 只有自动配置本身使用了 `@ConditionalOnMissingBean`（或其他相应退让条件）时，用户 Bean 才会让它退让；有些自动配置可能不是以同类型 Bean 覆盖的方式工作，或者存在多个同类型候选导致歧义。
- **误解五：`@ConditionalOnBean` 判断的是已经实例化的 Bean。** 它依据的是当前已经注册的 Bean 定义，并且依赖解析顺序；这也是它只推荐用于自动配置类的原因。
- **误解六：profile 文件总是覆盖外部文件。** 在 Spring Boot 的配置数据顺序里，外部基础配置先于外部 profile 配置，但整体上高于 classpath 的 profile 配置；是否覆盖取决于位置层次，不只是文件名里有没有 profile。
- **误解七：`@PropertySource` 可以配置所有属性。** 它加入 `Environment` 的时机很晚，刷新前就要读取的属性（如 `spring.main.*`、`logging.*`）不能依赖它。
- **误解八：`@ConfigurationProperties` 支持 SpEL。** 它不支持在注解中使用 SpEL 求值，复杂表达式应使用 `@Value`，或者把计算结果作为属性值通过占位符传入；同时 `@Value` 的宽松绑定能力与 `@ConfigurationProperties` 不同。
- **误解九：关闭自动配置只要删掉 starter。** 删除 starter 会同时删掉依赖和自动配置模块，可能误伤其他功能；如果只是想关闭某个自动配置，应优先使用排除机制或属性开关，并理解排除会连带移除该配置类启用的配置属性 Bean。
- **误解十：Boot 4 与 Boot 3 在自动配置上只有版本号差别。** Boot 4 按功能模块拆分自动配置分布，starters 也有更名（例如 Web MVC 推荐 `spring-boot-starter-webmvc`）；沿用旧的排查路径或依赖名称容易误判。

## 12 小结

Spring Boot 自动装配可以压缩为一条因果链：

**starter 与功能模块决定类路径 → 各 jar 的 imports 文件汇总候选 → `AutoConfigurationImportSelector` 完成排除、早期过滤与排序 → 延迟导入保证用户配置先注册 → 条件注解在自动配置解析时判断是否退让 → 配置属性与外部化配置提供覆盖入口 → 条件评估报告给出解释。**

掌握这条链后，很多问题就有了统一的判断方式：

- 为什么自定义自动配置没有生效？先看 imports 文件是否在类路径、包名类名是否一致，再看条件报告。
- 为什么我的 Bean 没覆盖默认实现？检查自动配置是否真的带有 `@ConditionalOnMissingBean`，以及是否在正确的类型和时机上判断。
- 为什么改了外部配置没生效？按配置来源优先级和配置数据位置顺序核对，特别注意外部基础文件高于 classpath profile 文件，以及测试来源高于命令行参数。
- 为什么属性配置必须放在早期来源？记住 `Environment` 在上下文刷新前就用于决定配置加载位置与部分基础属性。

自动装配是 Spring 容器能力的上层编排，不改变容器本身。要继续深入 Web 场景，下一步是 Spring MVC 的请求分发与参数解析；要把自动配置放进实际工程，则需要结合 Spring Boot 的运行机制、Actuator 健康检查与测试切片一起理解。本章的配套题目见 [[Spring Boot 自动装配：约定、条件与配置优先级（面试题）]]，其中实战复盘段由本人后续补充。

## 练习

1. 写一个最小自动配置模块：提供 `GreetingService` 接口与默认实现，要求类路径有 `GreetingService` 且容器没有同类型用户 Bean 时才注册默认实现；通过 imports 文件加载，并用一个独立应用验证它生效。
2. 在练习 1 基础上添加 `@ConfigurationProperties(prefix = "greeting")` 配置类，分别用 JavaBean 与 `record` 两种方式实现，观察 kebab-case、camelCase 与 `GREETING_*` 环境变量绑定结果。
3. 给练习 1 的自动配置增加开关属性 `greeting.enabled`，分别测试属性缺失、为 `false`、为 `true` 三种情况，并打印 `ConditionEvaluationReport` 中的条件结果。
4. 构造两个互相 `@AutoConfigureBefore` 的自动配置类，确认启动时会发生什么错误；再改成单向 `@AutoConfigureAfter`，观察 Bean 定义注册顺序与 `@ConditionalOnMissingBean` 结果。
5. 编写 `ApplicationContextRunner` 测试，分别验证「用户配置存在时默认 Bean 退让」「配置属性缺失时 `matchIfMissing` 生效」「排除自动配置后其配置属性 Bean 不存在」。
6. 在同一个应用里同时放置 classpath 与外部目录的 `application.properties`、`application-prod.properties`，激活 `prod`，预测并实测每个属性的来源；再把 `DEMO_NAME`、`-Ddemo.name`、`--demo.name` 依次叠加，验证覆盖顺序。
7. 解释为什么自动配置类需要 `@AutoConfiguration` 而不直接写 `@Configuration`，以及为什么它们不应被组件扫描到；尝试把一个自动配置类放进启动类扫描包，观察是否出现重复注册或条件判断异常。
8. 阅读你熟悉的一个 Spring Boot 自动配置类源码，找出一条 `@ConditionalOnMissingBean` 与一条 `@ConditionalOnProperty`，写出它的退让边界，并设计一个会让它退让的用户配置。
