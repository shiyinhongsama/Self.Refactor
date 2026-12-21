---
uid: 2026-12-21-0005
title: Spring 核心机制：IoC、AOP 与事务
type: concept
domain: 后端
stack: spring
topic: Spring/核心机制
status: seed
created: 2026-12-21
updated: 2026-12-21
source:
  - 用户指派：《面试准备自检清单》阶段二 P0「Spring：IoC / AOP 原理、Bean 生命周期、循环依赖、事务传播」；新建目录 `后端/Java/Spring`；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
  - https://docs.spring.io/spring-framework/reference/core/beans/introduction.html
  - https://docs.spring.io/spring-framework/reference/core/beans/basics.html
  - https://docs.spring.io/spring-framework/reference/core/beans/definition.html
  - https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html
  - https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html
  - https://docs.spring.io/spring-framework/reference/core/beans/factory-nature.html
  - https://docs.spring.io/spring-framework/reference/core/beans/factory-extension.html
  - https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/postconstruct-and-predestroy-annotations.html
  - https://docs.spring.io/spring-framework/reference/core/beans/java/configuration-annotation.html
  - https://docs.spring.io/spring-framework/reference/core/aop/introduction-defn.html
  - https://docs.spring.io/spring-framework/reference/core/aop/introduction-spring-defn.html
  - https://docs.spring.io/spring-framework/reference/core/aop/introduction-proxies.html
  - https://docs.spring.io/spring-framework/reference/core/aop/proxying.html
  - https://docs.spring.io/spring-framework/reference/core/aop/ataspectj/pointcuts.html
  - https://docs.spring.io/spring-framework/reference/core/aop/ataspectj/advice.html
  - https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative.html
  - https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-decl-explained.html
  - https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html
  - https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html
  - https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html
  - https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/aspectj.html
  - https://docs.spring.io/spring-framework/docs/7.1.1/javadoc-api/
  - https://docs.spring.io/spring-boot/appendix/application-properties/index.html#application-properties.core.spring.main.allow-circular-references
  - https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-beans/src/main/java/org/springframework/beans/factory/support/DefaultSingletonBeanRegistry.java
  - https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-beans/src/main/java/org/springframework/beans/factory/support/AbstractAutowireCapableBeanFactory.java
  - https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-context/src/main/java/org/springframework/context/support/AbstractApplicationContext.java
  - https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-tx/src/main/java/org/springframework/transaction/annotation/Propagation.java
  - https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-tx/src/main/java/org/springframework/transaction/annotation/Transactional.java
  - https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-tx/src/main/java/org/springframework/transaction/interceptor/TransactionAspectSupport.java
related:
  - "[[Java 面向对象核心机制]]"
  - "[[Java 并发核心机制]]"
  - "[[数据库索引与事务]]"
  - "[[Spring 核心机制：IoC、AOP 与事务（面试题）]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/spring
  - type/concept
  - status/seed
---

# Spring 核心机制：IoC、AOP 与事务

Spring Framework 的日常用法看起来只有几件事：给类加上 `@Component`、`@Service`、`@Transactional`，在启动类上加几个注解，然后在需要的地方 `@Autowired`。真正决定程序行为的却是这些注解背后的容器：它什么时候创建对象、对象由谁持有、依赖如何装配、代理何时替代原对象、方法调用链上哪些环节会被拦截、事务边界又落在哪一层。把这些机制串起来，才能解释「为什么循环依赖有时能启动有时不能」「为什么同类方法调用事务不生效」「为什么内层事务抛异常被外层捕获后提交仍然失败」这些问题。

本章以 **Spring Framework 7.1.1** 为基准（2026-12-21 检索时官方文档与 GitHub 标签 `v7.1.1` 对应的版本），源码结论以该标签为准；同时会标出 6.0、6.1、6.2、7.0 等版本引入的行为差异。Spring Boot 负责自动装配与运行主程序，Spring MVC 负责 Web 请求链路，它们都是建立在本章机制之上的上层模块；凡是超过 Spring Framework 核心范围的结论，本章只在能从官方资料核对时提及并标明出处。

## 1 Spring 的边界与容器模型

### 1.1 Spring 解决的两类问题：装配与横切

Spring Framework 的核心是**控制反转容器**（IoC Container）和建立在容器之上的**面向切面编程**（AOP）。两者解决的是不同层面的问题，但又紧密相连。

- **对象装配**：业务类通常不自己 `new` 依赖，而是声明自己需要哪些协作对象，由容器负责实例化、组装、管理生命周期。这就是控制反转（Inversion of Control）：对象创建与依赖查找的控制权从业务代码转移到容器；依赖注入（Dependency Injection）是 IoC 的具体实现方式。
- **横切关注点**：事务、缓存、日志、权限、重试这类逻辑会横穿多个业务方法。如果每个方法都手写 `begin`、`commit`、`rollback`，业务代码会被基础设施淹没。AOP 把这些逻辑封装为切面，在方法调用链上织入，让业务对象保持纯粹。

Spring AOP 的代理机制与 IoC 容器配合工作：容器创建完 Bean 实例后，由后置处理器决定是否用代理对象包装它；代理对象可以拦截方法调用，把事务拦截器、切面通知插入调用链。因此「Bean 生命周期」是 IoC 与 AOP 的交汇点，「代理」又是 AOP 与声明式事务的交汇点。

### 1.2 BeanFactory 与 ApplicationContext

Spring 文档把 `org.springframework.beans.factory.BeanFactory` 定义为访问 Bean 的基本容器接口，它提供配置框架与基本功能；`ApplicationContext` 是 `BeanFactory` 的子接口，在其之上增加企业级能力。二者不是互相替代的两套容器，而是同一套容器的两个访问层级：

| 能力 | `BeanFactory` | `ApplicationContext` |
|---|---|---|
| Bean 定义注册、实例化、依赖注入 | 提供 | 继承并扩展 |
| `ListableBeanFactory`、`HierarchicalBeanFactory` | 基础接口 | 继承 |
| 消息解析（`MessageSource`） | 不提供 | 提供 |
| 资源加载（`ResourcePatternResolver`） | 不提供 | 提供 |
| 事件发布（`ApplicationEventPublisher`） | 不提供 | 提供 |
| AOP 集成、后处理器自动注册 | 需要手动接入 | 自动完成 |
| Web 环境支持（`WebApplicationContext`） | 不提供 | `ApplicationContext` 的 Web 子接口 |

```mermaid
flowchart TD
    BF["BeanFactory<br/>基础容器接口"]
    AC["ApplicationContext<br/>容器超集"]
    LBF["ListableBeanFactory"]
    HBF["HierarchicalBeanFactory"]
    MS["MessageSource"]
    AES["ApplicationEventPublisher"]
    RPR["ResourcePatternResolver"]
    WAC["WebApplicationContext<br/>Web 容器接口"]

    BF --> AC
    LBF --> AC
    HBF --> AC
    MS --> AC
    AES --> AC
    RPR --> AC
    AC --> WAC

    classDef core fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef capability fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef web fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    class BF,AC core;
    class LBF,HBF,MS,AES,RPR capability;
    class WAC web;
```

`BeanFactory` 的延迟加载语义更明显：容器启动时不一定要实例化所有单例；`ApplicationContext` 默认会预实例化所有非懒加载单例，从而在启动阶段暴露配置错误。这也是为什么使用 `AnnotationConfigApplicationContext` 时，某个 Bean 的构造器抛异常会在 `refresh()` 阶段直接导致启动失败，而不是等到第一次 `getBean()` 才报错。

### 1.3 配置元数据与容器启动流程

Spring 容器读取的配置元数据有几类形式：注解标注的组件（`@Component`、`@Service`、`@Repository`、`@Controller` 等，经组件扫描注册）、Java 配置类（`@Configuration` 配合 `@Bean`）、XML 配置、Groovy/Kotlin DSL。配置元数据最终都被转换为 `BeanDefinition`，容器再依据 `BeanDefinition` 创建 Bean。

`AbstractApplicationContext.refresh()` 是容器启动的总入口，7.1.1 源码中的主要阶段如下：

```mermaid
flowchart TD
    A["prepareRefresh()<br/>准备上下文、校验环境"]
    B["obtainFreshBeanFactory()<br/>创建或取得 BeanFactory"]
    C["prepareBeanFactory()<br/>注册基础后处理器与依赖注入支持"]
    D["postProcessBeanFactory()<br/>子类定制 BeanFactory"]
    E["invokeBeanFactoryPostProcessors()<br/>执行 BeanFactoryPostProcessor"]
    F["registerBeanPostProcessors()<br/>注册 BeanPostProcessor"]
    G["initMessageSource() / initApplicationEventMulticaster()"]
    H["onRefresh()<br/>子类初始化特殊 Bean"]
    I["registerListeners()<br/>注册监听器"]
    J["finishBeanFactoryInitialization()<br/>实例化非懒加载单例"]
    K["finishRefresh()<br/>发布 ContextRefreshedEvent 等"]

    A --> B --> C --> D --> E --> F --> G --> H --> I --> J --> K
    E -. "修改 BeanDefinition，尚未创建实例" .-> F
    J -. "触发 Bean 生命周期与 AOP 代理" .-> K

    classDef step fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef extension fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef finish fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    class A,B,C,D,G,H,I step;
    class E,F,J extension;
    class K finish;
```

`refresh()` 在启动失败时会执行 `destroyBeans()`、停掉已启动的 `LifecycleProcessor` 并取消刷新，避免留下半初始化的单例。7.1.1 的 `AbstractApplicationContext` 使用 `startupShutdownLock` 串行化启动/关闭过程；应用代码通常不需要直接调用 `refresh()`，但理解这条顺序可以解释许多现象：例如 `BeanFactoryPostProcessor` 能修改尚未生效的 Bean 定义，而 `BeanPostProcessor` 要等实例化阶段才介入；`ContextRefreshedEvent` 在全部单例初始化完成后发布，适合做启动后的汇总任务。

## 2 BeanDefinition、作用域与依赖注入

### 2.1 BeanDefinition 描述了什么

`BeanDefinition` 是容器对一个 Bean 的完整描述。它记录 Bean 的类名、父定义、作用域（singleton/prototype 等）、是否懒加载、构造器参数与属性值、初始化与销毁方法、是否作为自动装配候选、`primary` 与 `qualifier`、`dependsOn`、是否抽象等元数据。容器实例化 Bean 时并不直接看业务类注释，而是看这份描述。

常见来源的差别在于**何时转化为定义**：

- `@Configuration` + `@Bean`：配置类被解析为一个 `ConfigurationClass`，每个 `@Bean` 方法对应一个 Bean 定义；
- `@Component` 扫描：组件扫描发现类后注册定义，类上的注解与构造器信息在后续创建阶段解析；
- XML：`<bean>` 元素直接映射为定义；
- 手动注册：通过 `BeanDefinitionRegistryPostProcessor` 或 `registerBeanDefinition()` 写入。

`BeanFactoryPostProcessor` 可以在所有 Bean 实例化之前修改这些定义，例如替换占位符、根据环境调整属性、动态注册新的 Bean 定义。这是「改定义」与「改实例」的分界线：`BeanFactoryPostProcessor` 处理的是 `BeanDefinition` 元数据，`BeanPostProcessor` 处理的是创建出来的 Bean 实例。

### 2.2 常用作用域

`factory-scopes` 文档列出 Spring 支持的作用域。理解它们的生命周期归属，比记住注解名字更重要：

| 作用域 | 实例数量与边界 | 销毁回调 | 备注 |
|---|---|---|---|
| `singleton`（默认） | 每个容器、每个 Bean 定义一个共享实例 | 容器关闭时调用 | 与 GoF 单例不同：GoF 单例按 ClassLoader 保证每类一个，Spring 单例按容器 + Bean 定义维护，同一类可以在同一容器注册多个单例 Bean |
| `prototype` | 每次请求、每次注入都创建新实例 | 容器不管理交给调用方之后的销毁 | 调用方需要自行释放资源；有状态对象常考虑原型作用域 |
| `request` | 每个 HTTP 请求一个实例 | 请求结束时销毁 | 仅 Web 感知的 `ApplicationContext` 可用 |
| `session` | 每个 HTTP Session 一个实例 | Session 销毁时销毁 | 仅 Web 环境 |
| `application` | 每个 `ServletContext` 一个实例 | 上下文销毁时销毁 | 仅 Web 环境 |
| `websocket` | 每个 WebSocket 会话一个实例 | 会话结束时销毁 | 仅 Web 环境 |

还有一个可选的 `SimpleThreadScope`，它按线程隔离实例，但 Spring 默认不注册这个作用域；需要线程作用域时要显式注册自定义 `Scope`。在 Web 环境之外使用 request/session 等作用域，容器会在 Bean 创建时抛出异常。

作用域与依赖注入的组合有一个经典陷阱：**当一个单例 Bean 依赖一个原型 Bean 时，原型 Bean 只在单例 Bean 初始化时注入一次**。此后单例 Bean 每次使用这个依赖，拿到的都是同一个原型实例；容器不会再调用一次 `getBean()`。如果希望每次调用方法都取得新实例，文档给出的方案是方法注入（如 `@Lookup` 方法）或通过 `ObjectProvider` / `ObjectFactory` 延迟查询，或在需要时直接向容器请求。文档也说明，原型 Bean 的销毁回调不会在交给客户端后由容器负责，因此如果原型持有数据库连接、文件句柄等资源，客户端需要自行清理。

### 2.3 构造器注入与 Setter 注入

Spring 文档明确区分两种依赖注入方式：

- **构造器注入**：依赖通过构造器参数传入。它适合**必需依赖**，能让 Bean 在构造完成后就处于不可变、非空、完整初始化的状态；也便于在单元测试中直接 `new` 而不依赖容器。构造器参数过多通常说明类承担的职责过多，应当拆分而不是用 setter 掩盖。
- **Setter 注入**：依赖通过 setter 或字段注入传入。它适合**可选依赖**或需要重新配置的场景，但依赖可能为 `null`，对象可能在注入完成前就已暴露。

Spring 官方推荐将构造器注入用于必需依赖。当你写一个构造器并指定 `@Autowired`（或在只有一个构造器时省略 `@Autowired`），Spring 会解析构造器参数并注入。参数匹配顺序按类型、按参数名（需保留参数名信息，例如编译时加 `-parameters`，或使用 `@ConstructorProperties`），必要时使用 `@Qualifier` 指定 Bean。若存在多个候选 Bean，未指定 `@Primary` 或 `@Qualifier` 会抛 `NoUniqueBeanDefinitionException`。

```java
@Service
public class OrderService {
    private final OrderRepository repository;
    private final PaymentGateway gateway;

    public OrderService(OrderRepository repository, PaymentGateway gateway) {
        this.repository = repository;
        this.gateway = gateway;
    }
}
```

构造器注入也决定循环依赖的边界：如果 A 的构造器需要 B、B 的构造器需要 A，在 A 的实例都还没有创建出来时就需要 B，容器没有任何「提前暴露的实例」可以注入，循环无法通过三级缓存解决，启动时会失败。Setter 注入则允许先创建空的 A 实例，暴露引用，再继续创建 B。

### 2.4 `@Configuration` 的完整模式与精简模式

`@Configuration` 类中的 `@Bean` 方法可以互相调用，这是 Java 配置最常见的一种写法：

```java
@Configuration
public class AppConfig {
    @Bean
    public ClientService clientService(ClientDao clientDao) {
        return new ClientServiceImpl(clientDao);
    }

    @Bean
    public ClientDao clientDao() {
        return new ClientDaoImpl();
    }
}
```

这里 `clientService` 接收的是容器注入的 `clientDao`；如果在 `@Bean` 方法里再次调用 `clientDao()`，完整模式的 `@Configuration` 会通过 CGLIB 子类拦截这次调用，先从容器取已注册的单例，避免重复创建实例。官方文档说明，`@Configuration` 类在启动时被 CGLIB 子类化，子类方法检查容器缓存；因此配置类不能声明为 `final`（CGLIB 需要继承），但允许构造器注入或单个构造器。若不想引入 CGLIB 的这些限制，可以用 `@Configuration(proxyBeanMethods = false)` 进入精简模式，或在普通 `@Component` 类上声明 `@Bean` 方法；此时方法之间的直接调用不会被拦截，必须通过方法参数或字段显式注入依赖。

这个细节解释了为什么完整模式的 `@Configuration` 常常表现为「调用 `@Bean` 方法却只创建了一次对象」；它也提醒我们，业务代码不要依赖 `@Configuration` 的代理行为，因为一旦脱离容器，直接 `new` 配置类并调用方法，CGLIB 拦截就不存在了。

## 3 Bean 生命周期与时间线

### 3.1 `doCreateBean` 的主干

`AbstractAutowireCapableBeanFactory.doCreateBean()` 是单例/原型 Bean 创建的核心。按 7.1.1 源码，主干可以简化为以下顺序：

1. **实例化**：`createBeanInstance` 选择构造器、工厂方法或实例工厂创建对象；
2. **应用合并后的 Bean 定义后处理器**：让 `MergedBeanDefinitionPostProcessor`（例如 `AutowiredAnnotationBeanPostProcessor`）解析注入点元数据并缓存；
3. **提前暴露单例工厂**（仅单例、允许循环依赖且当前正在创建时）：`addSingletonFactory(beanName, () -> getEarlyBeanReference(beanName, mbd, bean))`；
4. **属性填充**：`populateBean`，执行 `@Autowired` 字段/setter 注入、属性赋值；
5. **初始化**：`initializeBean`，依次执行 Aware 回调、`BeanPostProcessor.postProcessBeforeInitialization`、初始化方法（`@PostConstruct`、`InitializingBean.afterPropertiesSet()`、自定义 `initMethod`）、`BeanPostProcessor.postProcessAfterInitialization`；
6. **注册销毁逻辑**：`registerDisposableBeanIfNecessary`，为单例登记 `DisposableBean` 适配器，决定容器关闭时调用哪些销毁回调。

```mermaid
flowchart TD
    A["实例化<br/>createBeanInstance"] --> B["解析注入点<br/>MergedBeanDefinitionPostProcessor"]
    B --> C["提前暴露 ObjectFactory<br/>addSingletonFactory"]
    C --> D["属性填充<br/>populateBean"]
    D --> E["Aware 回调<br/>BeanNameAware / BeanClassLoaderAware / BeanFactoryAware"]
    E --> F["BeanPostProcessor<br/>postProcessBeforeInitialization"]
    F --> G["@PostConstruct"]
    G --> H["InitializingBean.afterPropertiesSet()"]
    H --> I["自定义 init-method"]
    I --> J["BeanPostProcessor<br/>postProcessAfterInitialization<br/>AOP 代理通常在此包装"]
    J --> K["注册销毁回调<br/>registerDisposableBeanIfNecessary"]
    K --> L["单例放入一级缓存<br/>singletonObjects"]

    classDef create fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef init fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef proxy fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    classDef done fill:#9B59B6,stroke:#3D2152,color:#FFFFFF;
    class A,B,C,D create;
    class E,F,G,H,I init;
    class J proxy;
    class K,L done;
```

### 3.2 初始化回调的组合顺序

当同一个 Bean 同时使用 `@PostConstruct`、`InitializingBean` 和自定义初始化方法时，文档给出的官方顺序是：

1. `@PostConstruct` 标注的方法；
2. `InitializingBean.afterPropertiesSet()`；
3. 自定义 `init-method`（例如 `@Bean(initMethod = "...")` 或 XML 的 `init-method`）。

销毁时顺序相反：

1. `@PreDestroy` 标注的方法；
2. `DisposableBean.destroy()`；
3. 自定义销毁方法（`destroyMethod`）。

需要注意，`@PostConstruct` 与 `@PreDestroy` 在 Spring 6 之后使用的是 `jakarta.annotation` 包下的注解，不再是旧的 `javax.annotation`。它们的执行由 `InitDestroyAnnotationBeanPostProcessor`（一个 `BeanPostProcessor`）在初始化前后阶段触发，因此它们与 `InitializingBean` / `DisposableBean` 都是容器管理生命周期的一部分。

这些回调都运行在容器创建单例的过程中，并且是在**原始 Bean 实例**上调用初始化方法；AOP 代理通常在 `postProcessAfterInitialization` 阶段才包装出代理对象。官方文档特别提醒：初始化回调运行在容器的单例创建锁内部，不要在 `@PostConstruct` 里访问外部 Bean 或执行昂贵操作，否则可能导致初始化死锁或拖慢启动。如果确实需要在所有单例初始化完成后做昂贵或外部依赖的任务，应使用：

- `SmartInitializingSingleton.afterSingletonsInstantiated()`；
- 监听 `ContextRefreshedEvent`（实现 `ApplicationListener<ContextRefreshedEvent>` 或使用 `@EventListener(ContextRefreshedEvent.class)`）；
- 或者 `(Smart)Lifecycle` 接口配合容器整体生命周期管理。

文档也提醒，在 `@PostConstruct` 中不能依赖「代理已完全初始化」，例如不要在 `@PostConstruct` 中调用本类的 `@Transactional` 方法，因为此时事务代理尚未准备好，调用也不会走代理。

### 3.3 单例的线程安全与可见性

容器完成单例初始化后，会把实例发布到一级缓存。容器保证了单例初始化过程的线程安全与安全发布（创建完成并放入缓存后才对其它线程可见），但这**不等于**单例 Bean 内部状态线程安全。一个无状态的 `@Service` 通常没有问题；如果 Bean 持有可变字段并在多线程请求中读写，仍然需要使用 `volatile`、锁、`AtomicReference` 或其他并发控制手段，相关语义见 [[Java 并发核心机制]]。把 Spring 单例理解成「容器里只有一个对象」，而不是「自动线程安全」，是很多并发问题的起点。

## 4 BeanPostProcessor、BeanFactoryPostProcessor 与扩展点

### 4.1 两类后处理器的分工

Spring 的扩展点名称相近，却作用于不同阶段：

| 扩展点 | 作用对象 | 典型时机 | 例子 |
|---|---|---|---|
| `BeanFactoryPostProcessor` | `BeanDefinition` / BeanFactory 元数据 | 所有普通 Bean 实例化之前 | `ConfigurationClassPostProcessor`、`PropertySourcesPlaceholderConfigurer` |
| `BeanPostProcessor` | 已创建的 Bean 实例 | 每个 Bean 初始化前后 | `AutowiredAnnotationBeanPostProcessor`、`ApplicationContextAwareProcessor`、`AopAutoProxyCreator` |
| `BeanFactoryPostProcessor` 的子接口 `BeanDefinitionRegistryPostProcessor` | 注册表本身 | 可以新增/移除 Bean 定义 | 动态注册 Bean |

`BeanPostProcessor` 提供两个回调：

```java
public interface BeanPostProcessor {
    default Object postProcessBeforeInitialization(Object bean, String beanName) throws BeansException {
        return bean;
    }

    default Object postProcessAfterInitialization(Object bean, String beanName) throws BeansException {
        return bean;
    }
}
```

- `postProcessBeforeInitialization` 在 `@PostConstruct` / `afterPropertiesSet` / 自定义初始化方法之前执行；
- `postProcessAfterInitialization` 在初始化方法之后执行；如果它返回的是包装对象（代理），那么容器最终放入缓存的、注入给其它 Bean 的就是这个代理对象。Spring AOP 的自动代理创建器正是在这一阶段完成包装。

`BeanPostProcessor` 与 `BeanFactoryPostProcessor` 的注册方式也影响执行顺序。官方文档说明：通过 `beanFactory.addBeanPostProcessor()` 编程式注册的后处理器会在自动检测到的后处理器之前执行，并且顺序不受 `Ordered` 影响；通过 `@Bean` 或组件扫描注册的后处理器可以通过 `Ordered` / `PriorityOrdered` 排序。若 `@Bean` 方法返回的是 `BeanPostProcessor`，建议声明为 `static` 且尽量不要让该 `@Bean` 方法依赖其它 Bean，否则容器为了创建后处理器会过早初始化它或其依赖的 Bean，导致这些 Bean 本身无法获得完整的自动代理，并可能出现「not eligible for being processed by all BeanPostProcessors」之类的启动日志。

### 4.2 常见的内置后处理器

理解这些名字能让容器行为不再神秘：

- `ConfigurationClassPostProcessor`：处理 `@Configuration`、导入、组件扫描等，属于 `BeanDefinitionRegistryPostProcessor`；
- `AutowiredAnnotationBeanPostProcessor`：处理 `@Autowired`、`@Value` 等注入；
- `CommonAnnotationBeanPostProcessor` / `InitDestroyAnnotationBeanPostProcessor`：处理 `@PostConstruct`、`@PreDestroy`、`@Resource`；
- `ApplicationContextAwareProcessor`：处理 `ApplicationContextAware`、`EnvironmentAware` 等 Aware 回调；
- `AopAutoProxyCreator`（如 `AnnotationAwareAspectJAutoProxyCreator`）：在初始化后扫描切面并创建 AOP 代理；
- `TransactionInterceptor` 相关的自动代理创建器：把 `@Transactional` 元数据转为事务通知并代理 Bean。

扩展点之所以强大，也意味着风险：在自定义 `BeanPostProcessor` 中做耗时操作会拖慢每个 Bean 的初始化；如果它提前依赖了某个业务 Bean，会导致该 Bean 被提前实例化、跳过后续后处理器；如果它返回了新的包装对象，原本依赖原始类型的注入点和 `@Transactional` 等基于代理的行为都需要重新评估。

## 5 循环依赖与三级缓存

### 5.1 循环依赖的三种典型形态

循环依赖是指 Bean 之间的依赖关系构成环，例如 A 依赖 B，B 又依赖 A，或更长的 A → B → C → A。Spring 能否处理，取决于**依赖注入的方式**以及**Bean 的作用域**：

1. **构造器循环依赖**：A 的构造器需要 B，B 的构造器需要 A。A 的实例尚未创建完成，无法提前暴露任何引用，容器在解析依赖时抛 `BeanCurrentlyInCreationException`（外层可能包装为 `UnsatisfiedDependencyException` 或 `BeanCreationException`）。官方文档明确说明这种情况在运行时会抛 `BeanCurrentlyInCreationException`。
2. **Setter / 字段循环依赖**：A 先通过无参构造器创建出空实例，加入「正在创建」集合并提前暴露引用，再由 B 注入 A 的早期引用，B 创建完成后再回来完成 A 的属性填充。Spring Framework 默认允许这种方式（`allowCircularReferences` 默认 `true`）。
3. **原型作用域的循环依赖**：原型 Bean 每次都是新实例，不在单例三级缓存里，不能靠单例提前暴露解决；设计上应在原型 Bean 之间避免直接循环依赖。

Spring 官方文档对循环依赖的态度是「不推荐依赖」：源码注释与文档都建议把两者共同依赖的逻辑抽到第三个 Bean 中，避免两个 Bean 互相持有；Spring Framework 允许通过 setter 注入解决循环依赖，但这并不代表推荐这种设计。Spring Boot 2.6 起默认禁止循环引用，当前 Spring Boot 4.2.1 的配置元数据与属性文档里 `spring.main.allow-circular-references` 的默认值是 `false`（来源已列入 `source`）。如果在 Spring Boot 中确实需要此类依赖，可以通过该属性显式打开，但这是兼容开关而不是设计修复。

### 5.2 三级缓存与提前引用

Spring 的三级缓存都在 `DefaultSingletonBeanRegistry` 中维护（7.1.1 源码）：

| 缓存 | 字段 | 存放内容 | 作用 |
|---|---|---|---|
| 一级缓存 | `singletonObjects` | 已完全创建好的单例 | 最终产物，`getBean` 首选 |
| 二级缓存 | `earlySingletonObjects` | 已提前暴露的早期引用（可能是代理） | 避免对同一 Bean 反复执行工厂创建早期引用 |
| 三级缓存 | `singletonFactories` | `ObjectFactory<?>` 工厂对象 | 延迟生成早期引用 |

此外还有 `singletonsCurrentlyInCreation` 记录当前正在创建的 Bean 名称，`singletonLock` 在 7.1.1 中是一个 `ReentrantLock`，用于保护提前引用的获取与缓存迁移。

`getSingleton(beanName, allowEarlyReference)` 的核心逻辑可以概括为：

1. 先查一级缓存 `singletonObjects`，命中直接返回完整实例；
2. 如果 Bean 正在创建（`singletonObjects` 未命中，但 `isSingletonCurrentlyInCreation(beanName)` 为真），查二级缓存 `earlySingletonObjects`，命中返回早期引用；
3. 如果允许早期引用（`allowEarlyReference` 为真），尝试获得单例锁后**再次检查**一级与二级缓存，然后从三级缓存 `singletonFactories` 取出 `ObjectFactory`，调用其 `getObject()` 生成早期引用，移除工厂并放入二级缓存，最后返回早期引用。

`addSingletonFactory(beanName, factory)` 在 Bean 实例化完成、属性填充之前调用，把单例工厂放入三级缓存，并移除可能存在的早期引用。当 Bean 初始化完成并进入最终缓存时，容器会把完整实例放入一级缓存，移除三级工厂和二级早期引用。这样，后续其它 Bean 拿到的不再是早期引用，而是完整实例。

```mermaid
flowchart TD
    A1["容器创建 A：实例化 A"] --> L3["三级缓存 singletonFactories<br/>addSingletonFactory(A, 工厂)"]
    L3 --> P["A 填充属性，发现需要 B"]
    P --> B1["创建 B"] --> B2["B 需要注入 A"]
    B2 --> Q1["查一级缓存 singletonObjects<br/>未命中"] --> Q2["查二级缓存 earlySingletonObjects<br/>未命中"]
    Q2 --> Q3["三级缓存取 ObjectFactory<br/>调用 getObject() 生成早期引用 A"]
    Q3 --> L2["缓存早期引用 A<br/>移除三级缓存中的工厂"]
    L2 --> INJ["B 注入早期引用 A"]
    INJ --> B3["B 初始化完成<br/>放入一级缓存"]
    B3 --> A2["回到 A：注入 B<br/>完成 A 初始化"]
    A2 --> L1["放入完整 A<br/>移除二级缓存中的早期引用"]

    classDef cache fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef bean fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef container fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    class L1,L2,L3 cache;
    class A1,P,A2,B1,B2,B3 bean;
    class Q1,Q2,Q3,INJ container;
```

为什么需要三级缓存而不是二级？可以这样理解：如果只有二级缓存，容器在初次暴露 Bean 时就需要立刻决定早期引用是什么；而 Spring 把「生成早期引用」做成一个 `ObjectFactory` 延迟到真的有别的 Bean 需要它时才执行。这个延迟很关键——如果 Bean 最终没有别的 Bean 在它初始化完成前引用它，就不必提前创建代理；如果它是一个需要 AOP 代理的 Bean，`getEarlyBeanReference()` 可以提前创建代理，让依赖方拿到代理而不是原始对象。二级缓存则把已经生成的早期引用记为对象，避免同一 Bean 有多个依赖方时重复调用工厂并产生不一致的代理。

### 5.3 提前引用与 AOP 代理的边界

提前暴露引用意味着：**循环依赖中至少有一方拿到的是未完全初始化的对象**。这是循环依赖最大的语义风险，也解释了为什么 Spring 官方建议消除环。

在提前引用与 AOP 结合时，有几个容易混淆的点：

- 若 Bean 需要被 AOP 自动代理，`getEarlyBeanReference` 会在提前暴露阶段通过 `SmartInstantiationAwareBeanPostProcessor` 生成代理，因此依赖方拿到的早期引用就是代理；初始化完成后 `postProcessAfterInitialization` 通常会复用这个代理，而不是再包一层。本机实测中，简单的 setter 循环依赖加上 `@EnableAspectJAutoProxy` 和 `@Aspect`，容器成功创建了代理对象，没有抛出异常。
- 源码中还有一个保护开关 `allowRawInjectionDespiteWrapping`（默认 `false`）：如果某个 Bean 的**原始实例**已经被注入到其它 Bean 中，而它后来又被包装成代理（例如早期引用未经过 `getEarlyBeanReference`，或由只实现 `BeanPostProcessor` 的自定义处理器在初始化后包装），容器会抛出 `BeanCurrentlyInCreationException`，提示其它 Bean 持有的是旧版本、不是最终代理。这意味着「循环依赖 + 代理」并非总是安全，取决于代理创建发生在哪个阶段。
- 在 7.1.1 源码里，`earlySingletonExposure = (mbd.isSingleton() && this.allowCircularReferences && isSingletonCurrentlyInCreation(beanName))`。如果关闭 `allowCircularReferences`，容器不会预先暴露工厂，Setter/字段循环也会在解析依赖时失败；`AbstractAutowireCapableBeanFactory` 默认值是 `true`，但 Spring Boot 应用层默认关闭（见 §5.1 的配置来源）。
- `@Lazy` 可以为某个依赖生成延迟代理，把实际解析推迟到第一次调用，从而在构造器注入场景中打断环；但这样注入的是代理对象，且延迟解析把问题隐藏到了运行期，设计上仍应优先拆环。

## 6 AOP 概念与 Spring AOP 的能力边界

### 6.1 AOP 的核心术语

Spring 文档沿用 AspectJ 的 AOP 术语，并在 Spring AOP 语境下给出具体语义：

| 术语 | 含义 |
|---|---|
| Aspect（切面） | 横切关注点的模块化，通常是一个带 `@Aspect` 的类 |
| Join point（连接点） | 程序执行中可插入切面的点；**Spring AOP 中连接点永远是方法执行** |
| Advice（通知） | 在连接点执行的动作；类型包括 Before、AfterReturning、AfterThrowing、After（finally）、Around |
| Pointcut（切点） | 匹配连接点的谓词表达式，Spring AOP 默认使用 AspectJ 切点表达式语言 |
| Introduction（引入） | 为 Bean 动态添加新接口或方法实现，Spring AOP 通过代理支持 |
| Target object（目标对象） | 被切面通知的原始对象，由代理包装 |
| AOP proxy（代理） | Spring 创建的对象，通常是 JDK 动态代理或 CGLIB 子类 |
| Weaving（织入） | 把切面应用到目标对象并创建代理对象的过程；Spring AOP 在运行时织入 |

通知类型的选择原则是「使用能满足需求的最弱通知」：只需要记录进入方法用 `@Before`；需要修改返回值或包裹执行用 `@Around`；需要方法正常返回后处理用 `@AfterReturning`；异常处理用 `@AfterThrowing`；无论成功失败都要清理用 `@After`。`@Around` 最灵活，但容易忘记调用 `proceed()` 或处理异常，不应滥用来替代更明确的其它通知。

### 6.2 Spring AOP 与 AspectJ 的分工

Spring AOP 不是 AspectJ 的完整实现。文档明确说明了它的定位：

- **Spring AOP 是纯 Java 实现**，不需要 AspectJ 编译器、字节码增强或控制类加载器；
- **只支持方法执行连接点**，不拦截字段读写、构造器调用，也不拦截目标对象内部的方法调用（除非走代理）；
- **只作用于 Spring 容器管理的 Bean**，不能直接对普通 `new` 出来的领域对象织入；
- 与 IoC 容器紧密集成，声明式事务、缓存、异步等基础设施都建立在它之上；
- 对于更细粒度、非 Spring 管理的对象、字段访问或构造器级别增强，需要使用 AspectJ 的编译时织入（CTW）或加载时织入（LTW）。

```mermaid
flowchart LR
    Caller["调用方"] --> Proxy["AOP 代理<br/>JDK 或 CGLIB"]
    Proxy -->|"方法调用"| Chain["通知链<br/>Before / Around / After 等"]
    Chain --> Target["目标对象<br/>原始 Bean"]
    Target -->|"this 内部调用"| Target
    Target -. "绕过代理，不触发通知" .-> Caller

    classDef caller fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef proxy fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    classDef target fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    class Caller caller;
    class Proxy,Chain proxy;
    class Target target;
```

## 7 代理机制：JDK 动态代理与 CGLIB

### 7.1 Spring 如何选择代理方式

Spring AOP 的默认代理策略由 `DefaultAopProxyFactory` 决定（文档 `core/aop/introduction-proxies.html` 与 `proxying.html` 有说明）：

- 如果目标对象实现了至少一个接口，默认使用 **JDK 动态代理**，代理对象实现目标对象的所有接口；
- 如果目标对象没有实现任何接口，使用 **CGLIB** 生成目标类的运行期子类；
- 如果显式设置 `proxyTargetClass = true`，即使目标实现了接口也强制使用 CGLIB；设置 `proxyTargetClass = false` 则尽量使用接口代理。

CGLIB 已被重新打包为 `org.springframework.cglib` 并包含在 `spring-core` 中，不需要额外引入 CGLIB 依赖。两种代理的边界不同：

| 维度 | JDK 动态代理 | CGLIB 子类代理 |
|---|---|---|
| 前提 | 目标实现接口 | 目标类可被继承（非 `final`） |
| 代理对象类型 | 实现目标接口的动态代理类 | 目标类的子类 |
| 可拦截的方法 | 代理接口中声明的 `public` 方法 | 可覆盖的 `public` / `protected`（必要时包可见）方法 |
| 无法拦截 | 未在接口中声明的方法、字段访问 | `final` 类无法代理；`final` / `private` 方法无法通知；跨包的包可见方法等同于 `private` |
| 类型注入 | 按接口注入最稳妥；按实现类注入可能失败 | 通常可按实现类注入（代理是子类） |

文档还给出 CGLIB 的具体限制：`final` 类不能被代理；`final`、`private` 方法无法被通知；包可见方法跨包时等同 `private`；CGLIB 代理不会重复调用构造器（通常通过 Objenesis 绕过构造器），但在 JVM 不允许绕过构造器的场景可能重复调用；在模块系统下可能需要 `--add-opens=java.base/java.lang=ALL-UNNAMED` 才能正常反射。对于接口代理，只有代理接口上的 `public` 方法能被拦截，因此如果业务代码按实现类注入一个只代理了接口的 Bean，可能出现类型不匹配；实际项目通常通过配置统一代理方式或依赖接口编程。

### 7.2 代理方式的全局配置与逐 Bean 覆盖

在 Spring Framework 中，可以通过 `@EnableAspectJAutoProxy(proxyTargetClass = true)`、XML 的 `<aop:config proxy-target-class="true"/>`、`<tx:annotation-driven proxy-target-class="true"/>` 等方式强制 CGLIB。官方文档说明，多个 `<aop:config/>`、`<tx:annotation-driven/>`、`<aop:aspectj-autoproxy/>` 配置会被合并为一个统一的自动代理创建器，并应用其中**最强**的代理设置；`@EnableAspectJAutoProxy`、`@EnableTransactionManagement` 及相关的配置注解也有对应的 `proxyTargetClass` 属性，同样合并为统一的自动代理设置。从 7.0 起，这一统一设置还覆盖 `@EnableAsync` 等单独的代理处理器。

文档同时指出，核心框架默认建议接口代理，而 Spring Boot 可能根据配置属性默认启用类代理，因此不要假设某一个 `@Service` 的运行时类型永远和源码中的类完全一致。7.0 新增了 `@Proxyable` 注解，可以放在 `@Bean` 方法或 `@Component` 类上，通过 `@Proxyable(INTERFACES)`、`@Proxyable(TARGET_CLASS)` 覆盖全局默认，也可以用 `@Proxyable(interfaces = ...)` 只暴露指定接口。

## 8 切点、通知顺序与自调用问题

### 8.1 切点表达式与支持的通知

Spring AOP 使用 `@Pointcut` 声明可复用切点，例如：

```java
@Aspect
@Component
public class AuditAspect {

    @Pointcut("execution(* com.example.service.OrderService.placeOrder(..))")
    private void placeOrder() {}

    @Before("placeOrder()")
    public void beforePlaceOrder() {
        System.out.println("audit before order");
    }

    @AfterReturning(pointcut = "placeOrder()", returning = "result")
    public void afterReturning(Object result) {
        System.out.println("order result: " + result);
    }
}
```

Spring AOP 支持的切点指示符包括 `execution`、`within`、`this`、`target`、`args`、`@target`、`@args`、`@within`、`@annotation`，以及 Spring 特有的 `bean(idOrNameOfBean)`（支持有限的 `*` 通配）。官方文档明确列出了**不支持**的 AspectJ 切点指示符：`call`、`get`、`set`、`preinitialization`、`staticinitialization`、`initialization`、`handler`、`adviceexecution`、`withincode`、`cflow`、`cflowbelow`、`if`、`@this`、`@withincode`。这不是 Spring 的缺陷，而是基于代理的实现边界：它看不到目标类内部的调用和字段访问，因此 `within` 之外的细粒度切点需要 AspectJ 支持。

需要再次强调：**代理模式只拦截从外部经过代理的方法调用**。如果目标对象内部调用自己的另一个方法（`this.otherMethod()`），这次调用不经过代理，切点和 `@Transactional` 都不会生效。文档在 AOP 代理章节和事务章节都明确写了这一点。

### 8.2 同一 Aspect 内的通知顺序

当多个通知匹配同一个连接点时，顺序由两部分决定：

1. **不同切面之间**：按 `Ordered.getOrder()` 或 `@Order` 排序，数值越小优先级越高；同样排序规则适用于事务通知的 `order` 属性。
2. **同一个切面内的不同类型的通知**：官方文档给出的优先级从高到低是 `@Around`、`@Before`、`@After`、`@AfterReturning`、`@AfterThrowing`；特别地，`@After`（finally 语义）会在 `@AfterReturning` / `@AfterThrowing` 之后执行。同一个切面内同一种通知的先后顺序在文档中属于未定义行为，不能依赖源码声明顺序；需要确定顺序时，应拆成多个切面并用 `@Order` 排序，或合并通知逻辑。

本机实测（同一个 `@Aspect` 同时声明五种通知，拦截一个正常返回的方法）的输出顺序为：

```text
around-before
before
target.run
afterReturning
after
around-after
```

这与文档描述一致：`@Around` 包裹最外层，`@Before` 在其内部先执行，方法正常返回后 `@AfterReturning` 再执行，随后是 `@After`，最后回到 `@Around` 的后半段。异常路径下 `@AfterReturning` 不执行，`@AfterThrowing` 执行后再执行 `@After` 和 `@Around` 的异常处理部分。

### 8.3 自调用与解决方案

```java
@Service
public class OrderService {
    @Transactional
    public void outer() {
        this.inner();
    }

    @Transactional
    public void inner() {
        // 直接 this.inner() 调用不会经过代理
    }
}
```

在默认代理模式下，`outer()` 是通过代理进入的，外层 `@Transactional` 生效；但 `outer()` 内部的 `this.inner()` 直接调用的原始对象方法，不经过代理，因此 `inner()` 上的 `@Transactional` 或自定义切点都不会触发。文档给出的处理路径包括：

- **优先重构**：把需要独立代理行为的逻辑拆到另一个 Spring Bean，通过注入调用，让每次调用都经过代理；这是官方最推荐的方案。
- **注入自身代理**：通过 `@Autowired` 注入自己（或通过 `ApplicationContext` 查找自身代理），再调用代理方法；但需要小心构造器循环依赖问题，并让代码对代理模型有感知。
- **`AopContext.currentProxy()`**：开启 `exposeProxy` 后通过 `AopContext.currentProxy()` 取得当前代理再调用；这会紧耦合 Spring AOP API，官方文档不推荐在业务代码中常用。
- **改用 AspectJ 模式**：编译时或加载时织入直接修改字节码，不依赖运行时代理，方法内部调用也受切面影响；但需要额外的构建或 JVM 配置，且声明式事务的 AspectJ 模式同样要求使用 `spring-aspects` 并在类而非接口上标注注解。

## 9 声明式事务：架构与默认契约

### 9.1 事务代理的实现链路

Spring 声明式事务建立在 Spring AOP 之上。启用 `@EnableTransactionManagement`（XML 为 `<tx:annotation-driven/>`）后，Spring 注册事务基础设施：一个事务属性源、`TransactionInterceptor` 以及对应的自动代理创建器。调用带 `@Transactional` 的 Bean 时，实际调用链是：

```mermaid
flowchart TD
    Caller["调用方<br/>orderService.placeOrder()"] --> Proxy["事务代理"]
    Proxy --> TI["TransactionInterceptor<br/>解析 @Transactional 元数据"]
    TI --> TM["PlatformTransactionManager<br/>getTransaction(txAttribute)"]
    TM --> DB1["获取连接<br/>开启或加入事务"]
    DB1 --> Target["目标 Bean 执行方法"]
    Target --> SQL["数据库 SQL 操作"]
    SQL --> Result{"方法结果"}
    Result -->|"正常返回"| Commit1["commit(status)<br/>提交物理事务"]
    Result -->|"异常且匹配回滚规则"| Rollback["rollback(status)<br/>回滚物理事务"]
    Result -->|"异常但不匹配回滚规则"| Commit2["commit(status)<br/>若未标记 rollback-only 则提交"]
    Commit1 --> Back["返回结果或抛出异常"]
    Rollback --> Back
    Commit2 --> Back
    Back --> Caller

    classDef caller fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef infra fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    classDef target fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef decide fill:#9B59B6,stroke:#3D2152,color:#FFFFFF;
    classDef fail fill:#E74C3C,stroke:#7B241C,color:#FFFFFF;
    class Caller,Back caller;
    class Proxy,TI,TM,DB1 infra;
    class Target,SQL,Commit1,Commit2 target;
    class Result decide;
    class Rollback fail;
```

`TransactionInterceptor` 同时支持命令式与响应式事务，依据方法返回类型选择路径：返回 `Publisher`、Kotlin `Flow` 或其子类型的响应式方法走响应式事务，使用 `ReactiveTransactionManager`；其余返回类型（包括 `void`）走命令式事务，使用 `PlatformTransactionManager`。

命令式事务默认是**线程绑定**的：`PlatformTransactionManager` 把连接、同步状态等绑定到当前线程的 ThreadLocal，因此一个 `@Transactional` 方法内新开的线程不会继承事务上下文。响应式事务使用 Reactor 上下文而非 ThreadLocal，要求所有参与的数据访问操作都在同一个 Reactor 上下文和同一响应式管道中执行。若配置了 `ReactiveTransactionManager`，所有事务标注方法都应返回响应式类型；返回 `void` 或普通类型的方法需要关联普通 `PlatformTransactionManager`（例如通过 `transactionManager` 属性指定）。把命令式事务与响应式事务混用，尤其是响应式方法误用了命令式事务管理器，往往表现为「事务看起来开启了但回滚不生效」。

### 9.2 `@Transactional` 的默认设置

`@Transactional` 注解的默认值在官方文档和源码中一致：

| 属性 | 默认值 | 说明 |
|---|---|---|
| `propagation` | `Propagation.REQUIRED` | 有事务则加入，无事务则新建 |
| `isolation` | `Isolation.DEFAULT` | 使用底层数据存储的默认隔离级别 |
| `timeout` / `timeoutString` | `TransactionDefinition.TIMEOUT_DEFAULT` | 使用底层事务系统默认超时或无限 |
| `readOnly` | `false` | 读写事务；只读提示可能被具体实现忽略 |
| `rollbackFor` / `rollbackForClassName` | 空 | 默认对 `RuntimeException` 和 `Error` 回滚 |
| `noRollbackFor` / `noRollbackForClassName` | 空 | 指定不回滚的异常 |
| `value` / `transactionManager` | 空 | 指定事务管理器 Bean 名称或限定符，默认使用唯一的事务管理器 Bean |

`isolation`、`timeout`、`readOnly` 只对**新建事务**生效，即 `REQUIRED` 或 `REQUIRES_NEW` 真正开启物理事务时；如果当前线程已经有事务，加入现有事务的方法会静默忽略这些局部属性（文档提到可把事务管理器的 `validateExistingTransaction` 设为 `true`，让隔离级别或只读不匹配时直接报错）。

一个方法或类可以同时存在多个 `@Transactional` 声明时，遵循「最具体的注解优先」：方法上的注解覆盖类上的注解；类上的注解作为默认值应用于声明类及其子类的方法，但**不会应用于祖先类**，祖先类定义的方法需要在子类中重新声明才能参与子类级别注解。事务名称固定为「全限定类名.方法名」，例如 `com.example.BusinessService.handlePayment`；文档说明当前无法直接自定义事务名称。

从 6.2 开始，可以全局修改默认回滚行为，例如 `@EnableTransactionManagement(rollbackOn = ALL_EXCEPTIONS)` 让所有异常（包括受检异常）都触发回滚；也可以通过 `AnnotationTransactionAttributeSource.addDefaultRollbackRule(...)` 添加自定义默认规则。事务方法自身配置的回滚规则会覆盖默认行为，但对未指定的异常仍保留全局默认。文档建议，除非确实需要 EJB 风格的「受检异常提交」语义，否则可考虑统一采用 `ALL_EXCEPTIONS`，避免遗漏受检异常导致的意外提交。

### 9.3 方法可见性与代理模式限制

代理模式下的可见性规则随版本变化：

- 通常推荐在 `public` 方法上使用 `@Transactional`；
- 从 6.0 开始，基于类的代理默认也允许 `protected` 或包可见方法参与事务；
- 基于接口的代理中，事务方法必须是 `public` 且定义在代理接口中；
- 两种代理都只拦截从代理外部进入的方法调用；
- 如希望所有代理类型对方法可见性行为一致（5.3 之前默认的行为），可注册 `new AnnotationTransactionAttributeSource(true)`，让 `publicMethodsOnly` 生效；
- AspectJ 模式不依赖代理、字节码被织入，方法可见性限制不同，但文档特别提醒：AspectJ 模式下注解必须标在实现类（或实现类方法）上，不能标在接口上，因为 AspectJ 遵循 Java 规则，接口上的注解不会被继承，最终事务可能被静默忽略；
- `@Transactional` 在 `@PostConstruct` 中不可依赖，因为此时代理尚未完全初始化；
- 事务注解只在**同一个应用上下文**中被对应的事务基础设施检测。如果使用了独立的上下文（例如每个 `DispatcherServlet` 拥有自己的 `WebApplicationContext`），在一个上下文里定义的服务 Bean 不会被另一个上下文的 `@EnableTransactionManagement` 扫描到，除非它被注册到对应的上下文层级中；
- 文档也提醒，默认的 `proxy` 模式只适用于外部方法调用；如果希望自调用也被事务包裹，应考虑 AspectJ 模式（修改字节码，不存在代理）或重构调用关系。

## 10 事务传播行为

事务传播回答的是：**方法 B 已经在一个由方法 A 开启的事务里被调用时，B 应该怎样对待这个事务？** Spring 定义了七种传播行为，来自 `Propagation` 枚举与 `TransactionDefinition` 常量，官方文档对最常用的三种给出了细节说明。

### 10.1 七种传播行为

| 传播行为 | 当前存在事务 | 当前没有事务 | 说明 |
|---|---|---|---|
| `REQUIRED`（默认） | 加入当前事务 | 新建事务 | 最常见的默认选择；同一线程内多个仓储方法共享服务层事务 |
| `SUPPORTS` | 加入当前事务 | 非事务执行 | 有事务时支持事务，无事务时直接执行；若事务管理器启用了事务同步，支持作用域仍可能与完全无事务不同，嵌套 `REQUIRED`/`REQUIRES_NEW` 时需注意同步冲突 |
| `MANDATORY` | 加入当前事务 | 抛异常 | 强制要求调用方已有事务，否则抛 `IllegalTransactionStateException` |
| `REQUIRES_NEW` | 挂起当前事务，新建独立事务 | 新建事务 | 内外事务完全独立，可分别提交/回滚；内层可声明自己的隔离级别、超时、只读设置；内层结束立即释放自己的锁 |
| `NOT_SUPPORTED` | 挂起当前事务，非事务执行 | 非事务执行 | 不需要事务且不希望影响当前事务时使用 |
| `NEVER` | 抛异常 | 非事务执行 | 强制要求不能存在事务 |
| `NESTED` | 在当前事务内创建嵌套事务（基于保存点） | 等价于 `REQUIRED`，新建事务 | 依赖具体事务管理器；Spring 默认只对 JDBC 的 `DataSourceTransactionManager` 开箱即用，通过 JDBC savepoint 实现部分回滚 |

前六种都是 EJB 定义中已有的语义（Spring 在 `Propagation` 的 Javadoc 中也如此说明）；`NESTED` 是 Spring 额外提供的，底层依赖 JDBC 3.0+ 的保存点。

### 10.2 REQUIRED：逻辑事务、物理事务与 rollback-only

`PROPAGATION_REQUIRED` 的语义需要区分**逻辑事务**与**物理事务**：

- 每个应用了 `REQUIRED` 的方法都会创建一个**逻辑事务作用域**；
- 如果当前线程没有事务，就在当前范围创建一个物理事务；
- 如果已有外层事务，内层逻辑事务加入同一个物理事务；
- 所有逻辑作用域共享同一个物理事务，但每个逻辑作用域可以独立决定是否标记 **rollback-only**。

这导致一个特别容易踩坑的结果：内层 `REQUIRED` 方法抛异常并标记 rollback-only，外层方法捕获了这个异常并正常返回，外层以为可以提交，但实际上共享的物理事务已被标记为只能回滚，提交时会抛 `UnexpectedRollbackException`。官方文档强调，这是预期行为：调用方不能在自己以为提交成功时被静默欺骗，必须收到明确异常说明事务实际被回滚了。

另一个细节是：加入已有事务时，内层声明的隔离级别、超时、只读标志默认会被静默忽略，因为它们不是新建物理事务；若希望不匹配时直接拒绝，可把事务管理器的 `validateExistingTransaction` 设为 `true`。这也会拒绝「内层读写事务试图加入外层只读事务」的情况。

### 10.3 REQUIRES_NEW：独立事务的代价

`REQUIRES_NEW` 与 `REQUIRED` 相反，它总是为每个受影响的作用域使用**独立的物理事务**，从不加入外层事务：

- 内层事务的提交/回滚与外层互相独立；
- 外层事务不回滚内层已提交的结果，内层回滚也不影响外层；
- 内层可以声明自己的隔离级别、超时、只读设置，不继承外层特征；
- 内层结束会立即释放它持有的锁，这对并发控制很重要；
- 外层事务仍然绑定着它自己的资源（例如数据库连接），而内层事务又要获取新的连接。如果多个线程都在持有外层事务连接的同时等待内层新连接，连接池可能被耗尽并形成死锁。官方文档特别警告：除非连接池大小至少比并发线程数多 1，否则不要使用 `REQUIRES_NEW`。

### 10.4 NESTED：保存点与部分回滚

`PROPAGATION_NESTED` 使用一个物理事务和多个保存点（savepoint）。内层作用域失败时可以回滚到保存点，让外层事务继续执行；外层事务回滚时，内层已完成的部分也会一并回滚。它把「部分回滚」的能力做进了事务管理器，而不需要挂起外层事务再开一个独立物理事务。不过它依赖底层事务管理器支持保存点，Spring 默认只对 JDBC 的 `DataSourceTransactionManager` 开箱即用（JDBC 3.0+ 驱动），部分 JTA 提供者也可能支持，其它实现可能不支持或报错。

```mermaid
flowchart LR
    subgraph Required["REQUIRED：同一物理事务"]
        ROuter["外层逻辑事务"] --> RInner["内层逻辑事务"]
        RInner --> RShared["共享物理事务<br/>rollback-only 会传递到外层"]
    end

    subgraph RequiresNew["REQUIRES_NEW：两个物理事务"]
        NOuter["外层事务"] --> NOuterTx["外层物理事务"]
        NInner["内层事务"] --> NInnerTx["独立物理事务<br/>可独立提交/回滚"]
    end

    subgraph Nested["NESTED：一个物理事务 + 保存点"]
        NstOuter["外层事务"] --> NstTx["物理事务"]
        NstTx --> Savepoint["保存点"]
        NstInner["内层事务"] --> Savepoint
    end

    classDef outer fill:#4A90E2,stroke:#1B3A57,color:#FFFFFF;
    classDef inner fill:#50C878,stroke:#1E5C38,color:#FFFFFF;
    classDef risk fill:#E74C3C,stroke:#7B241C,color:#FFFFFF;
    classDef normal fill:#F5A623,stroke:#7A4F00,color:#FFFFFF;
    class ROuter,NOuter,NstOuter outer;
    class RInner,NInner,NstInner inner;
    class RShared risk;
    class NOuterTx,NInnerTx,NstTx,Savepoint normal;
```

### 10.5 `SUPPORTS`、`MANDATORY`、`NOT_SUPPORTED`、`NEVER` 的定位

- `SUPPORTS`：适合「有事务就参与、没有也能运行」的查询或辅助方法；但文档提醒要谨慎使用，尤其不要在 `SUPPORTS` 作用域内嵌套依赖 `REQUIRED`/`REQUIRES_NEW` 的逻辑，除非事务管理器配置了合适的同步策略（例如 `SYNCHRONIZATION_ON_ACTUAL_TRANSACTION`）。
- `MANDATORY`：适合必须被事务调用方调用的内部方法，不会自己开启事务；如果没有事务就抛异常，把调用方漏开事务的问题尽早暴露。
- `NOT_SUPPORTED`：适合明确不能在事务中执行的逻辑，例如某些报表查询、外部调用、长时间计算；它会挂起当前事务，避免占用连接和锁。
- `NEVER`：适合明确禁止事务的逻辑，如果被事务方法误调用会抛异常。

## 11 回滚规则与事务陷阱

### 11.1 默认回滚规则与自定义规则

`@Transactional` 的默认回滚规则是：**遇到 `RuntimeException` 或 `Error` 回滚，遇到受检 `Exception` 不回滚**。这是 Spring 事务最常见的误解来源之一：业务代码抛出 `IOException`、自定义受检业务异常后，事务默认会提交已经执行的部分。

自定义规则有两种方式：

- **类型规则**：`rollbackFor = BusinessException.class`、`noRollbackFor = ...`，以类型匹配异常及其子类，类型安全，优先使用；
- **名称模式规则**：`rollbackForClassName = "BusinessException"`、`noRollbackForClassName = ...`，以全限定类名或类名子串匹配，没有通配符，匹配的是字符串包含关系。例如 `"Exception"` 会匹配几乎所有异常，可能掩盖其它规则；`"com.example.CustomException"` 也会匹配 `com.example.CustomExceptionV2` 这样的相似类名。官方文档专门警告了模式规则可能带来的意外匹配，以及「最强匹配规则生效」的语义。

规则继承也需要注意：`noRollbackFor` 匹配的异常类型如果有子类，子类默认继承不回滚行为；`rollbackFor` 匹配的异常子类同理。如果同时匹配多条规则，Spring 会按最具体的匹配决定，实际设计时应尽量少用宽泛规则并写清测试。

除了声明式规则，还可以在代码中主动标记回滚：

```java
TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
```

这会把当前事务状态标记为 rollback-only，后续即使方法正常返回，提交阶段也会回滚。需要注意的是，这只影响当前线程绑定的事务；在响应式事务或没有事务的上下文中调用它不是正确做法。文档还提到了两个新特性：Spring 6.1 起对 `CompletableFuture` / `Future` 的异常完成结果会按回滚规则处理，Vavr 的 `Try` 失败结果也会触发相应的回滚判定；如果使用这些异步/函数式返回类型，要理解它们的回滚判定发生在返回值检查阶段，而不是线程内异常抛出阶段。

### 11.2 事务与代理的常见陷阱

1. **自调用事务失效**：同类方法调用不走代理，`@Transactional` 不生效；本机实测确认了这一点（见 §12）。解决方式是拆分 Bean 走代理，必要时使用 AspectJ 模式，而不是依赖 `AopContext.currentProxy()`。
2. **异常被吞掉**：内层 `REQUIRED` 抛异常，外层 catch 后正常返回，外层提交时抛 `UnexpectedRollbackException`；如果希望内层失败不影响外层，应使用 `REQUIRES_NEW` 或 `NESTED`（按业务需要），或让异常继续传播触发回滚。如果是 `@AfterThrowing` 等切面捕获了异常，也可能改变事务拦截器看到的异常。
3. **受检异常默认提交**：没有配置 `rollbackFor` 时，业务抛出的受检异常不会触发回滚，需要显式声明或全局设置 `ALL_EXCEPTIONS`。
4. **代理方法与可见性**：`private`、`final` 方法无法被代理通知；基于接口的代理只能代理接口中声明的 `public` 方法；把 `@Transactional` 标在接口上在 AspectJ 模式下会被静默忽略；在 `@PostConstruct` 中调用事务方法时代理尚未就绪。
5. **跨线程无事务**：`@Transactional` 默认绑定线程 ThreadLocal，方法内启动新线程不会继续事务；响应式事务依赖 Reactor 上下文，只有在同一响应式管道中的操作才在事务内。
6. **过长事务与资源占用**：事务中调用外部 HTTP、消息队列或做耗时计算，会长时间持有数据库连接与锁，放大死锁与连接池耗尽风险；`REQUIRES_NEW` 嵌套还会额外占用连接。必要时把外部调用移出事务，或使用事务事件、消息表等模式拆分。
7. **`@Transactional` 与 `@Retryable` 的组合顺序**：Spring 文档提醒，重试通知应当位于最外层，这样每次重试都在新的事务中进行；如果顺序反了，重试发生在同一个已标记回滚的事务里，行为会不符合预期。
8. **只读事务只是提示**：`readOnly = true` 可能被具体事务管理器忽略，不能当成阻止写入的安全边界；它更多用于优化提示，某些数据库驱动或管理器可能在只读连接上拒绝写入，但不能依赖这一点做业务校验。
9. **事务管理器不唯一**：存在多个 `PlatformTransactionManager` 时，未指定 `value` / `transactionManager` 会因无法确定而报错；可用 Bean 名称或限定符指定。6.2 起还支持在类型上使用限定符注解来选择默认事务管理器。

## 12 本机实测

为了核验上述机制而非仅凭文档记忆，本次在 Linux x86_64、OpenJDK 25.0.4.1 环境中，使用 Maven Central 的 Spring Framework 7.1.1 jar（`spring-context`、`spring-beans`、`spring-core`、`spring-expression`、`spring-aop`、`spring-tx`、`spring-jdbc`，另加 `commons-logging`、`jspecify`、`jakarta.annotation-api`、`aspectjweaver`、H2 数据库）编译并运行了一个独立的 Java 验证程序。程序位于临时目录，不进入仓库；测试结果如下。

### 12.1 Bean 生命周期回调顺序

观察到的完整输出顺序为：

```text
constructor
-> setter:hello
-> BPP.before
-> @PostConstruct
-> afterPropertiesSet
-> customInit
-> BPP.after
-> @PreDestroy
-> DisposableBean.destroy
-> customDestroy
```

可以看到：属性注入发生在 `BeanPostProcessor` 之前；`@PostConstruct` 先于 `InitializingBean.afterPropertiesSet()`，再先于自定义 `initMethod`；`BeanPostProcessor.postProcessAfterInitialization` 位于所有初始化方法之后；销毁回调顺序为 `@PreDestroy` → `DisposableBean.destroy` → 自定义 `destroyMethod`。这与 §3 的源码和文档顺序一致。

### 12.2 循环依赖

| 场景 | 实测结果 |
|---|---|
| Setter 注入循环（默认配置） | 启动成功，`A.b == B` 且 `B.a == A`，双方是同一对象 |
| Setter 循环 + `setAllowCircularReferences(false)` | 启动失败，外层 `UnsatisfiedDependencyException`，内层消息为 `Requested bean is currently in creation: Is there an unresolvable circular reference or an asynchronous initialization dependency?` |
| 构造器注入循环 | 启动失败，同样是 `UnsatisfiedDependencyException` 包装的当前创建中错误 |
| Setter 循环 + `@EnableAspectJAutoProxy` + `@Aspect` | 启动成功，得到的 Bean 是 AOP 代理（`AopUtils.isAopProxy == true`），说明普通自动代理场景下 `getEarlyBeanReference` 能提前生成代理 |

这组结果说明：Spring Framework 7.1.1 默认允许 setter/字段循环依赖，构造器循环在依赖解析阶段就失败；关闭 `allowCircularReferences` 后，setter 循环同样失败。最后一组也说明，不能简单地认为「只要循环依赖加上 AOP 就一定报 raw injection 异常」——实际是否安全取决于代理创建时机；源码中的 raw injection 检查是最后一道保护。

### 12.3 AOP 代理与自调用

- 目标类实现接口时，得到的是 JDK 动态代理（输出类名 `$Proxy20`，`isJdkDynamicProxy = true`，`isCglibProxy = false`）；调用接口方法时 `@Before` 通知正常执行。
- 目标类不实现接口时，得到的是 CGLIB 子类代理（类名形如 `PlainService$$SpringCGLIB$$0`，`isCglibProxy = true`）。
- 自调用验证：`outer()` 内部调用 `this.inner()` 时，只有 `outer` 被 `@Around` 拦截；直接通过代理调用 `inner()` 时，`inner` 才会被拦截。这与「只有经过代理的外部调用才被拦截」一致。
- 同一 `@Aspect` 内五种通知的顺序输出见 §8.2，`around-before -> before -> target -> afterReturning -> after -> around-after`，与官方文档的优先级描述一致。

### 12.4 声明式事务行为

使用 H2 内存数据库与 `DataSourceTransactionManager` 实测，结果如下：

| 场景 | 实测结果 |
|---|---|
| `@Transactional` 方法抛 `RuntimeException` | 回滚，插入行不存在 |
| `@Transactional` 方法抛受检 `IOException`（未配置 `rollbackFor`） | 提交，插入行存在 |
| `@Transactional(rollbackFor = Exception.class)` 抛受检 `IOException` | 回滚，插入行不存在 |
| 外层 `REQUIRED` 插入后，内层 `REQUIRED` 插入并抛 `RuntimeException`，外层 catch 后正常返回 | 外层提交时抛 `UnexpectedRollbackException: Transaction rolled back because it has been marked as rollback-only`，内外层插入都回滚 |
| 外层 `REQUIRED` 插入后，内层 `REQUIRES_NEW` 插入并抛 `RuntimeException`，外层 catch 后正常返回 | 外层提交成功，外层插入保留，内层插入回滚 |
| 非事务方法中 `this.insertInTx(id)` 自调用 | 方法内 `TransactionSynchronizationManager.isActualTransactionActive()` 为 `false`，没有事务，插入按自动提交生效 |
| 通过另一个 Bean 调用同一个 `insertInTx(id)` | 方法内 `txActive == true`，进入事务代理，插入在事务中执行 |

另外，实测中的事务 Bean 没有实现接口，因此被 CGLIB 代理（类名含 `$$SpringCGLIB$$0`）；这与 §7 的代理选择规则一致。

## 13 常见误解

- **「Spring 容器就是 ApplicationContext，BeanFactory 已经过时」**：`BeanFactory` 是基础容器访问接口，`ApplicationContext` 是它的企业级超集；理解两者的层级有助于理解预实例化、后处理器注册与事件发布等行为，而不是把二者当成新旧对立。
- **「循环依赖都是三级缓存解决的」**：三级缓存只处理**单例** Bean 的**提前引用**，且依赖必须是 setter/字段注入这类「先实例化、后注入」的方式；构造器循环在实例化阶段就无法继续，原型作用域的循环也不走单例三级缓存。Spring 官方也建议不要依赖循环依赖，Spring Boot 2.6 起默认禁止、当前 4.2.1 属性默认值仍为 `false`。
- **「二级缓存没用，三级缓存就够了」**：三级缓存中的 `ObjectFactory` 负责延迟生成早期引用（必要时提前创建代理），二级缓存负责保存已经生成的早期引用，避免同一 Bean 被多个依赖方重复获取时重复执行工厂逻辑；二者职责不同。
- **「Bean 初始化方法里拿到的已经是 AOP 代理」**：初始化回调在容器创建原始对象的过程中执行，AOP 代理通常在 `postProcessAfterInitialization` 阶段才包装；因此在 `@PostConstruct` 中调用本类事务方法、切面方法都不会经过代理。
- **「单例 Bean 天生线程安全」**：容器只保证单例的创建与发布安全；Bean 内部可变状态仍然要靠 `volatile`、锁或并发容器保护，见 [[Java 并发核心机制]]。
- **「Spring AOP 什么都能拦截」**：Spring AOP 基于代理，只能拦截 Spring Bean 上经过代理的方法执行；字段访问、构造器、同类内部调用、非 Spring 管理的对象都需要 AspectJ 或其它机制。
- **「`@Transactional` 默认所有异常都回滚」**：默认只对 `RuntimeException` 和 `Error` 回滚，受检异常默认提交；需要通过 `rollbackFor` 或 6.2 起的全局 `ALL_EXCEPTIONS` 显式改变，见 [[数据库索引与事务]] 中关于事务与回滚的讨论。
- **「内层 REQUIRED 抛异常，外层捕获就没事」**：共享的物理事务会被标记 rollback-only，外层提交时抛 `UnexpectedRollbackException`；需要独立失败语义时选 `REQUIRES_NEW` 或 `NESTED`，或者重构事务边界。
- **「REQUIRES_NEW 只是多开一个事务，没什么代价」**：它需要挂起外层并获取新的连接，连接池不够大时可能耗尽连接甚至死锁；事务边界设计要同时考虑连接池与锁的持有时间。
- **「`@Transactional` 加在 private 方法、接口方法或自调用上都能生效」**：代理模式下有可见性和调用路径限制；AspectJ 模式下接口上的注解不会被继承，必须标在实现类。应优先在具体类的公开方法上使用，并通过外部 Bean 调用。
- **「事务会自动传播到新线程」**：命令式事务绑定线程 ThreadLocal，新线程不会继承；响应式事务依赖 Reactor 上下文，必须留在同一响应式管道。
- **「`readOnly = true` 一定阻止写入」**：它只是给事务子系统的提示，具体实现可以忽略，不能当作权限或正确性校验。

## 14 小结

Spring 的核心机制可以收束为一条调用链：

1. **容器启动**：`AbstractApplicationContext.refresh()` 解析配置元数据得到 `BeanDefinition`，先执行 `BeanFactoryPostProcessor` 修改定义，再注册 `BeanPostProcessor` 处理后续实例；
2. **Bean 创建**：实例化 → 属性填充 → Aware 回调 → 初始化前后处理器 → 初始化方法 → 初始化后处理器（AOP 代理在此包装）→ 注册销毁回调 → 放入单例缓存；
3. **依赖解析**：构造器注入保证必需依赖在构造时完整，setter/字段注入允许可选依赖和循环依赖；单例循环依赖依靠三级缓存与提前引用解决，构造器循环与原型循环不能靠它；
4. **AOP 代理**：Spring AOP 基于运行时代理，默认有接口用 JDK 动态代理、无接口用 CGLIB；切面通过切点匹配方法执行，通知按类型优先级和切面顺序排列；自调用和内部调用绕过代理；
5. **声明式事务**：`@Transactional` 通过 AOP 代理 + `TransactionInterceptor` + `PlatformTransactionManager` 实现；传播行为决定加入、独立、挂起或保存点语义，默认对运行时异常和错误回滚、受检异常提交，注意自调用、异常吞噬、连接池和线程绑定等边界。

这五个环节相互解释：循环依赖依赖的是 Bean 生命周期中的提前暴露；AOP 代理依赖的是初始化后处理器；事务失效的根因通常要回到代理调用路径；事务传播的 `UnexpectedRollbackException` 则来自逻辑事务与物理事务的差异。把「容器创建对象」「代理包装对象」「调用经过代理」三个视角分开看，大多数 Spring 问题都能定位到具体阶段。

## 练习

1. **画出启动顺序**：不看本章，画出 `AbstractApplicationContext.refresh()` 的主要阶段，并标出 `BeanFactoryPostProcessor`、`BeanPostProcessor`、非懒加载单例实例化和 `ContextRefreshedEvent` 分别落在哪个阶段。
2. **三级缓存推演**：假设 A、B、C 形成 setter 循环（A → B → C → A），按 `addSingletonFactory`、`getSingleton`、缓存迁移的步骤写出 A、B、C 的创建与提前引用获取顺序，并指出二级缓存第一次被命中的时刻。
3. **循环依赖边界**：把 A、B 的依赖分别改成构造器注入、setter 注入、原型作用域，预测哪些场景启动成功、哪些抛 `BeanCurrentlyInCreationException`；再用 `setAllowCircularReferences(false)` 验证 setter 场景的行为。
4. **代理选择实验**：定义一对「接口 + 实现类」和一个无接口的类，分别用默认配置、`proxyTargetClass = true`、`@Proxyable` 观察代理类名与 `AopUtils.isJdkDynamicProxy` / `isCglibProxy` 的结果。
5. **自调用修复**：写一个包含 `outer()` 调用 `inner()` 的服务，给两者都加 `@Transactional`，用 H2 验证事务是否开启；再把它拆成两个 Bean 通过注入调用，比较行为并说明为什么。
6. **传播行为矩阵**：用 `REQUIRED`、`REQUIRES_NEW`、`NESTED` 三种传播行为分别组合「内层抛 RuntimeException 被外层捕获」「内层抛受检异常」「外层回滚」三种情况，记录每次数据库最终状态，并解释与逻辑事务/物理事务/保存点的关系。
7. **回滚规则设计**：为一个支付服务设计回滚规则：对业务受检异常需要回滚，对「幂等重复请求」异常不需要回滚；写出 `rollbackFor` / `noRollbackFor` 配置，并说明为什么优先用类型规则而不是 `rollbackForClassName`。
8. **事务边界重构**：找一个包含外部 HTTP 调用或消息发送的事务方法，说明它长期持有数据库连接的风险；给出至少两种重构方式（例如调用移出事务、使用事务同步事件或独立事务），并分析各自的一致性代价。
