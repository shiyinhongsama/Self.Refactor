---
uid: 2026-12-21-0006
title: Spring 核心机制：IoC、AOP 与事务（面试题）
type: interview
domain: 面试
stack: spring
topic: Spring/核心机制
status: seed
created: 2026-12-21
updated: 2026-12-21
source:
  - 用户指派：根据学习笔记《Spring 核心机制：IoC、AOP 与事务》（后端/Java/Spring/）生成面试题与标准答案，按 AGENTS.md §2.3 通道一、§3.5 目录镜像规则产出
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
  - "[[Spring 核心机制：IoC、AOP 与事务]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Spring 核心机制：IoC、AOP 与事务]]"
tags:
  - domain/面试
  - stack/spring
  - type/interview
  - status/seed
---

# Spring 核心机制：IoC、AOP 与事务（面试题）

配套学习笔记：[[Spring 核心机制：IoC、AOP 与事务]]（covers 关系：本篇 → 学习笔记）。

使用方式：先脱稿回答，再对照标准答案；涉及版本差异的题目，先说清自己答的是哪个 Spring Framework 版本（本篇以 7.1.1 为基准）。题目按学习笔记章节组织，追问用于模拟连环深入。「实战复盘」段由本人在真实面试后补充。

## 1 Spring 的边界与容器模型

**Q1. IoC 和 DI 分别是什么？二者是什么关系？**

标准答案：IoC（控制反转）是一种设计思想：对象不再自己创建依赖，而是把对象创建、依赖查找和生命周期管理的控制权交给容器。DI（依赖注入）是 IoC 的具体实现方式：由容器在创建 Bean 时把依赖对象注入进来。Spring 容器通过 `BeanDefinition` 描述 Bean，再负责实例化、装配和管理。

追问：IoC 除了 DI 还有别的方式吗？——有，例如依赖查找（Dependency Lookup，通过容器 API 主动查找 Bean）。Spring 两者都支持，但 DI 是主要使用方式。

**Q2. `BeanFactory` 和 `ApplicationContext` 有什么区别与联系？**

标准答案：`BeanFactory` 是访问 Bean 的基础容器接口，提供 Bean 定义注册、实例化、依赖注入等基本能力；`ApplicationContext` 是它的子接口，继承并扩展了 `ListableBeanFactory`、`HierarchicalBeanFactory`，并增加消息解析（`MessageSource`）、资源加载（`ResourcePatternResolver`）、事件发布（`ApplicationEventPublisher`）、AOP 集成与自动注册后处理器等企业级能力。ApplicationContext 是 BeanFactory 的超集，不是两套互斥的容器。

追问：为什么说 ApplicationContext 默认会预实例化单例？——因为它默认在启动阶段实例化所有非懒加载单例，以便提前暴露配置错误；BeanFactory 的基本实现延迟更明显，通常到第一次 `getBean` 才创建。

**Q3. Spring 容器启动时 `refresh()` 做了哪些事？**

标准答案：`AbstractApplicationContext.refresh()` 的主要阶段包括：`prepareRefresh()` 准备上下文；`obtainFreshBeanFactory()` 创建或取得 BeanFactory；`prepareBeanFactory()` 注册基础后处理器和依赖注入支持；`postProcessBeanFactory()` 给子类扩展；`invokeBeanFactoryPostProcessors()` 执行 BeanFactoryPostProcessor；`registerBeanPostProcessors()` 注册 BeanPostProcessor；初始化消息源与事件广播器；`onRefresh()` 给子类初始化特殊 Bean；`registerListeners()` 注册监听器；`finishBeanFactoryInitialization()` 实例化非懒加载单例；`finishRefresh()` 完成刷新并发布事件。失败时会销毁已创建的单例并取消刷新。

追问：BeanFactoryPostProcessor 和 BeanPostProcessor 分别在哪个阶段介入？——前者在实例化任何普通 Bean 之前修改 BeanDefinition；后者在 Bean 实例创建后、初始化前后处理实例。

**Q4. Spring 的配置元数据有哪些形式？最终统一成什么？**

标准答案：常见形式有注解组件（`@Component`、`@Service`、`@Repository`、`@Controller`、`@Configuration` 等，经扫描或导入）、Java 配置类（`@Configuration` + `@Bean`）、XML 配置、Groovy/Kotlin DSL。无论来源如何，最终都被转换为 `BeanDefinition`，容器根据 BeanDefinition 创建 Bean。

追问：XML、Java 配置、注解可以混用吗？——可以，它们最终都注册到同一个 BeanDefinition 注册表；同一个应用也可以有多个配置来源。

**Q5. 为什么 `BeanFactoryPostProcessor` 能修改 Bean 定义，而 `BeanPostProcessor` 不能？**

标准答案：因为二者作用对象不同。`BeanFactoryPostProcessor` 在 Bean 实例化之前操作 `BeanDefinition` 元数据，可以在 Bean 尚未创建时替换属性值、注册新定义等；`BeanPostProcessor` 面对的是已经创建出来的 Bean 实例，只能在实例级别加工或包装，无法反向修改定义。

追问：`BeanDefinitionRegistryPostProcessor` 比 `BeanFactoryPostProcessor` 多了什么能力？——它是后者的子接口，能直接操作 BeanDefinition 注册表，可以动态新增或移除 Bean 定义。

## 2 BeanDefinition、作用域与依赖注入

**Q6. `BeanDefinition` 通常包含哪些信息？**

标准答案：Bean 的类名与父定义、作用域、是否懒加载、构造器参数与属性值、初始化方法、销毁方法、自动装配候选、`primary` 与限定符、`dependsOn`、是否抽象等。容器用它来实例化和初始化 Bean。

追问：组件扫描和 `@Bean` 注册的差别是什么？——组件扫描主要发现类并通过类上的注解生成定义；`@Bean` 方法由配置类解析，方法返回值对应实例，方法名默认作为 Bean 名。

**Q7. Spring 有哪些作用域？默认是哪一个？**

标准答案：Spring 支持六种常用作用域：`singleton`（默认）、`prototype`、`request`、`session`、`application`、`websocket`。singleton 是每个容器、每个 Bean 定义一个共享实例；prototype 每次请求或注入都创建新实例；request/session/application/websocket 只在 Web 感知的 ApplicationContext 中可用。另有可选的 `SimpleThreadScope`，默认不注册。

追问：Spring 的单例和 GoF 单例模式有什么区别？——GoF 单例通常由 ClassLoader 保证每个类只有一个实例；Spring 单例的粒度是「容器 + Bean 定义」，同一个类可以在同一容器注册多个单例 Bean。

**Q8. 原型 Bean 的销毁回调会由容器管理吗？**

标准答案：不会。容器在把 prototype Bean 交给调用方之后就不再管理它的生命周期，不会调用其销毁回调。调用方如果持有资源（连接、文件句柄等），需要自行释放；这也是设计有状态原型 Bean 时要注意的边界。

追问：如果希望在原型 Bean 使用完后清理资源，怎么办？——可以自行释放、使用 `try-with-resources` 封装，或者重新审视是否真的需要原型作用域；单例 Bean 则可以由容器统一调用 `@PreDestroy` / `DisposableBean` 等销毁回调。

**Q9. 单例 Bean 注入原型 Bean 时会怎样？**

标准答案：原型 Bean 只在单例 Bean 初始化时被注入一次。此后单例 Bean 每次使用该属性，拿到的都是同一个原型实例，容器不会因为单例 Bean 调用方法就重新创建原型 Bean。

追问：如何让单例 Bean 每次都用新的原型实例？——可以使用方法注入（如 `@Lookup`）、注入 `ObjectProvider` / `ObjectFactory` 延迟查询，或者直接向容器按需 `getBean`；本质上都是把「获取新实例」的时机推迟到每次使用时。

**Q10. 构造器注入和 setter 注入各自适合什么场景？**

标准答案：构造器注入用于必需依赖，能让 Bean 构造完成后就处于不可变、非空、完全初始化的状态，便于测试，也能暴露构造器参数过多的问题；setter 注入适合可选依赖或需要重新配置的场景，但对象可能在注入完成前被部分暴露，依赖也可能为空。Spring 官方建议必需依赖使用构造器注入。

追问：Spring 怎么匹配构造器参数？——先按类型匹配；有多个候选时可按参数名匹配（需要参数名信息，如编译时加 `-parameters` 或使用 `@ConstructorProperties`），也可用 `@Qualifier` 指定 Bean；多个 Bean 时还可以配合 `@Primary`。

**Q11. `@Configuration` 中一个 `@Bean` 方法调用另一个 `@Bean` 方法，为什么不会创建两个实例？**

标准答案：完整模式的 `@Configuration` 类在启动时由 CGLIB 子类化，子类方法会先检查容器缓存中的已注册单例，再决定是否调用父类方法；因此对单例 Bean 的相互调用会复用容器中的实例。配置类不能是 `final`，否则 CGLIB 无法继承。

追问：如果不想用 CGLIB 代理，或者确实需要每次调用都执行方法体呢？——可以使用 `@Configuration(proxyBeanMethods = false)` 进入精简模式，或把 `@Bean` 方法放在普通 `@Component` 类上；此时方法间直接调用不再被拦截，依赖应通过方法参数或字段注入。

**Q12. 如果有多个同类型 Bean，注入时如何选择？**

标准答案：可以按字段/参数名与 Bean 名称匹配；用 `@Primary` 指定优先候选；用 `@Qualifier` 指定限定符；也可以在注入点使用 `ObjectProvider` 按需获取全部或某个候选。都没有确定时，容器会抛 `NoUniqueBeanDefinitionException`；找不到候选则抛 `NoSuchBeanDefinitionException`。

追问：`@Autowired(required = false)` 和 `Optional<T>` 有什么区别？——都可以表达依赖可选；`@Autowired(required = false)` 允许不注入，字段保持默认值；`Optional<T>` 在注入点显式表达可选语义，更利于类型系统和代码可读性。

**Q13. 为什么官方建议用 `@Autowired` 构造器注入时尽量不要依赖字段注入的便利？**

标准答案：字段注入把依赖藏在字段里，无法用 `final` 保证不可变，单元测试必须通过反射或容器才能注入依赖，对象在构造后也可能处于不完整状态；构造器注入把依赖显式写在签名里，构造完成即完整，测试时可以直接 `new`，也更容易发现过多依赖。

追问：setter 注入还有存在价值吗？——有。适用于可选依赖、需要重新配置或存在循环依赖的兼容场景；但不应该用它来掩盖本应拆分的大类。

## 3 Bean 生命周期与时间线

**Q14. 请描述 Spring 单例 Bean 从创建到销毁的生命周期。**

标准答案：容器先实例化 Bean，再应用 MergedBeanDefinitionPostProcessor 解析注入点，必要时提前暴露单例工厂；随后填充属性（依赖注入）；进入 `initializeBean`：依次执行 Aware 回调、`BeanPostProcessor.postProcessBeforeInitialization`、`@PostConstruct`、`InitializingBean.afterPropertiesSet()`、自定义 `initMethod`、`BeanPostProcessor.postProcessAfterInitialization`（AOP 代理通常在此包装）；然后注册销毁回调，将最终对象放入单例缓存。容器关闭时依次执行 `@PreDestroy`、`DisposableBean.destroy()`、自定义销毁方法。

追问：如果同时有 `@PostConstruct`、`afterPropertiesSet` 和 `initMethod`，顺序是什么？——`@PostConstruct` 先执行，然后 `InitializingBean.afterPropertiesSet()`，最后自定义 `initMethod`；销毁顺序对应为 `@PreDestroy`、`DisposableBean.destroy()`、自定义 `destroyMethod`。

**Q15. `@PostConstruct` 和 `@PreDestroy` 在 Spring 6 之后有什么变化？**

标准答案：它们从 `javax.annotation` 包迁移到了 `jakarta.annotation` 包，属于 Jakarta EE 命名空间调整；执行机制仍由 BeanPostProcessor（如 `InitDestroyAnnotationBeanPostProcessor`）在初始化前后阶段触发。

追问：为什么升级 Spring 6 后可能遇到 `@PostConstruct` 找不到或无效的问题？——常见原因是仍使用旧的 `javax.annotation` 注解，或缺少 `jakarta.annotation-api` 依赖；注解包不对时，容器不会把它识别为生命周期回调。

**Q16. `@PostConstruct` 里拿到的对象是最终的 AOP 代理吗？**

标准答案：通常不是。初始化回调在容器创建原始 Bean 的过程中执行，AOP 代理通常在 `BeanPostProcessor.postProcessAfterInitialization` 阶段才包装。因此 `@PostConstruct` 中调用本类的事务方法或切面方法不会经过代理，不能依赖事务或切面已经生效。

追问：为什么官方文档还提醒不要在 `@PostConstruct` 中访问外部 Bean 或做昂贵操作？——初始化回调运行在容器创建单例的锁内部；访问其它 Bean 可能造成初始化顺序问题甚至死锁，昂贵操作会拖慢启动。适合用 `SmartInitializingSingleton.afterSingletonsInstantiated()`、`ContextRefreshedEvent` 监听或 `(Smart)Lifecycle` 做后续任务。

**Q17. Aware 回调在生命周期的什么位置执行？常见的有哪些？**

标准答案：`BeanNameAware`、`BeanClassLoaderAware`、`BeanFactoryAware` 等 Aware 回调在正常属性填充之后、初始化回调之前执行；`ApplicationContextAware`、`EnvironmentAware` 等通常由 `ApplicationContextAwareProcessor` 这个 BeanPostProcessor 在初始化前处理。它们用于让 Bean 获得容器提供的名称、类加载器、BeanFactory 或上下文等基础设施引用。

追问：`BeanFactoryAware` 注入的是什么对象？——注入当前 `BeanFactory`（实际是 `AbstractAutowireCapableBeanFactory` 或其子类）引用，可用于按名称或类型查询 Bean；但业务代码滥用它会与容器强耦合。

**Q18. 容器如何决定何时调用销毁方法？非 Web 应用如何触发销毁？**

标准答案：单例 Bean 在容器关闭时销毁；Web 作用域的 Bean 在对应请求、Session 等结束时销毁；原型 Bean 不由容器管理销毁。非 Web 应用可以注册 JVM 关闭钩子（如 `ConfigurableApplicationContext.registerShutdownHook()`）或显式调用 `close()` 来触发容器关闭，从而执行单例销毁回调。

追问：`DisposableBean` 和 `@PreDestroy` 应该优先用哪个？——官方文档通常建议优先使用 `@PreDestroy` 或自定义销毁方法，避免业务类与 Spring 接口强耦合；`DisposableBean` 可读性直接但耦合更高。

**Q19. `Lifecycle`、`SmartLifecycle` 和 `Phased` 是做什么的？**

标准答案：它们用于让 Bean 参与容器整体的启停生命周期，例如在容器启动完成后启动、在容器关闭前先停止；`SmartLifecycle` 提供自动启动和更完整的启停控制，`Phased` 用来定义启动/停止阶段的顺序（`getPhase()`）。它们比普通的初始化回调更适合需要管理后台线程、消费者容器等运行期资源的组件。

追问：普通 `@PostConstruct` 和 `SmartLifecycle.start()` 有什么区别？——前者发生在 Bean 初始化阶段，可能早于所有单例就绪；后者由容器的生命周期处理器在所有单例初始化完成后按阶段启动，并能对应地在销毁/关闭前停止。

**Q20. 单例 Bean 是线程安全的吗？**

标准答案：不是天然线程安全。容器只保证单例对象的创建和发布安全（创建完成后才放入缓存并对其它线程可见），但 Bean 内部的可变状态如果被多线程读写，仍然需要 `volatile`、锁、原子类或并发容器来保证正确性。

追问：无状态 Service 和持有状态字段的 Bean 有什么区别？——无状态 Service 不保存请求间共享的可变状态，通常无需额外同步；持有可变字段的单例 Bean 是共享状态，必须按并发语义处理，即使字段只是简单的 `int` 计数器也不能想当然。

## 4 BeanPostProcessor、BeanFactoryPostProcessor 与扩展点

**Q21. `BeanPostProcessor` 的两个回调分别在什么时候执行？**

标准答案：`postProcessBeforeInitialization` 在 Bean 的初始化方法（`@PostConstruct`、`afterPropertiesSet`、自定义 initMethod）之前执行；`postProcessAfterInitialization` 在初始化方法之后执行。回调可以返回原对象，也可以返回包装后的代理对象，容器最终使用返回值。

追问：AOP 代理是在哪个回调里产生的？——通常在 `postProcessAfterInitialization` 阶段，由自动代理创建器（如 `AnnotationAwareAspectJAutoProxyCreator`）判断当前 Bean 是否匹配切面并创建 JDK 或 CGLIB 代理。

**Q22. 编程式注册 BeanPostProcessor 和通过 `@Bean` 声明有什么区别？**

标准答案：通过 `beanFactory.addBeanPostProcessor()` 编程式注册的后处理器会在自动检测到的后处理器之前执行，且其顺序不受 `Ordered` 影响；通过 `@Bean` 或组件扫描注册的后处理器会参与排序（`PriorityOrdered`、`Ordered` 等）。文档还建议：如果 `@Bean` 方法返回 BeanPostProcessor，应声明为 `static` 且尽量不要依赖其它 Bean，以免容器过早创建这些 Bean。

追问：为什么 `@Bean` 返回 BeanPostProcessor 非 static 可能出问题？——容器为了创建后处理器本身，会先实例化该 `@Bean` 方法所在的配置类或其依赖的 Bean；这些被提前创建的 Bean 无法完整经过所有 BeanPostProcessor 的处理，可能出现无法被自动代理等问题。

**Q23. `BeanFactoryPostProcessor` 和 `BeanPostProcessor` 能举几个内置例子吗？**

标准答案：`ConfigurationClassPostProcessor` 处理配置类、导入和扫描，属于 BeanDefinitionRegistryPostProcessor；`PropertySourcesPlaceholderConfigurer` 替换配置占位符；`AutowiredAnnotationBeanPostProcessor` 处理 `@Autowired` / `@Value` 注入；`CommonAnnotationBeanPostProcessor` 处理 `@PostConstruct`、`@PreDestroy`、`@Resource`；`ApplicationContextAwareProcessor` 处理上下文相关 Aware 回调；AOP 自动代理创建器负责生成代理。

追问：如果我自定义了一个 BeanPostProcessor，可能会影响哪些东西？——会影响所有经过它的 Bean，包括你依赖的 Bean 和内部基础设施 Bean；若它包装了某些 Bean，可能改变注入类型、代理行为和初始化结果，必须谨慎并考虑排序。

**Q24. 为什么自定义 BeanPostProcessor 中依赖业务 Bean 容易出问题？**

标准答案：BeanPostProcessor 本身需要被很早创建，它依赖的 Bean 也会被提前初始化；这些 Bean 在初始化时可能还没轮到其它 BeanPostProcessor 处理，导致 AOP 代理、注入、生命周期回调不完整，甚至出现循环依赖或启动警告。文档建议 BeanPostProcessor 尽量保持无依赖、无状态、聚焦处理逻辑。

追问：如何让 BeanPostProcessor 只对特定 Bean 生效？——在回调中根据 `beanName`、Bean 类型或注解判断，避免对基础设施 Bean 做处理；必要时使用 `Ordered` 排序，确保与其它后处理器协作。

## 5 循环依赖与三级缓存

**Q25. Spring 如何处理循环依赖？为什么构造器注入的循环依赖处理不了？**

标准答案：Spring 对单例 Bean 的 setter/字段循环依赖通过提前暴露引用处理：先实例化不依赖构造器参数的 Bean，提前暴露引用工厂，再创建依赖方，最后回来完成属性填充。构造器注入必须在创建实例时就把依赖传入，而此时依赖方也还没有实例，容器没有任何可提前暴露的引用，因此抛 `BeanCurrentlyInCreationException`。

追问：Spring 官方推荐依赖循环依赖吗？——不推荐。文档和源码注释都建议把公共逻辑抽到第三个 Bean，让依赖关系无环；Spring Boot 2.6 起默认禁止循环引用，当前 4.2.1 的 `spring.main.allow-circular-references` 默认值为 `false`。

**Q26. 三级缓存分别是什么？**

标准答案：都在 `DefaultSingletonBeanRegistry` 中：一级缓存 `singletonObjects` 存放完全创建好的单例；二级缓存 `earlySingletonObjects` 存放提前暴露的早期引用（可能是代理）；三级缓存 `singletonFactories` 存放 `ObjectFactory` 工厂对象，用于延迟生成早期引用。此外还有 `singletonsCurrentlyInCreation` 记录正在创建的 Bean。

追问：为什么一级缓存类型是 `ConcurrentHashMap`？——因为单例缓存会被多线程并发访问，使用并发 Map 保证读取和写入的线程安全；创建过程中的协调还会配合单例锁。

**Q27. 为什么需要三级缓存，而不是只有二级缓存？**

标准答案：三级缓存的 `ObjectFactory` 把「生成早期引用」延迟到真正有其它 Bean 需要它时才执行：没有别的 Bean 提前引用时就不必提前创建代理；需要时 `getEarlyBeanReference` 可以提前生成 AOP 代理，让依赖方拿到代理而非原始对象。二级缓存 `earlySingletonObjects` 缓存已经生成的早期引用，避免多个依赖方重复调用工厂、产生不一致的代理。

追问：如果只有二级缓存会怎样？——要么必须在实例化后立刻创建早期引用，可能为不需要提前引用的 Bean 增加代理创建开销；要么在多个依赖方之间重复创建早期引用，导致注入的实例不一致。三级缓存用延迟工厂解决了「何时生成」与「只生成一次」的问题。

**Q28. 请按步骤说明 A、B 两个单例 Bean setter 循环依赖的解决过程。**

标准答案：容器创建 A：实例化 A 后调用 `addSingletonFactory(A, ...)` 放入三级缓存；A 填充属性时发现需要 B，于是创建 B。B 实例化后注入 A：查一级缓存未命中，B 的依赖解析发现 A 正在创建，查到二级缓存未命中，从三级缓存取出 A 的 `ObjectFactory` 并调用 `getObject()` 得到早期引用 A，将其放入二级缓存并移除三级工厂；B 拿到 A 完成初始化，放入一级缓存。回到 A，完成属性填充和初始化，把完整 A 放入一级缓存并清理二级缓存中的早期引用。

追问：A 的早期引用和最终对象一定是同一个吗？——不一定。如果没有代理，通常是同一个对象；如果 A 需要 AOP 代理，早期引用可能是提前生成的代理，最终对象可能复用该代理；若早期引用未经过代理而后来又被包装，源码会检查 `allowRawInjectionDespiteWrapping`（默认 false），避免其它 Bean 持有原始版本。

**Q29. 关闭循环依赖允许开关后会发生什么？**

标准答案：`AbstractAutowireCapableBeanFactory` 的 `allowCircularReferences` 默认为 `true`；关闭后，单例 Bean 不会提前暴露工厂，Setter/字段注入的循环依赖也无法解决，会在依赖解析时失败。Spring Boot 的 `spring.main.allow-circular-references` 默认是 `false`，所以 Boot 应用启动时会直接报错；显式设为 `true` 可以恢复框架的允许行为，但只是兼容开关。

追问：`@Lazy` 能解决构造器循环依赖吗？——可以给一方注入点加 `@Lazy`，让容器注入一个延迟代理，首次调用时才真正解析目标 Bean，从而打断构造器环；但这把解析推迟到运行期，也引入代理开销，优先应重构消除环。

**Q30. 为什么说循环依赖有语义风险？**

标准答案：循环依赖意味着至少有一方拿到的是尚未完全初始化的对象，可能调用到未设置完成的字段或尚未完成初始化的状态；加上 AOP 代理后，还可能发生早期引用与最终代理不一致的问题。因此 Spring 官方并不推荐依赖循环依赖，而是建议把共同逻辑抽到第三个 Bean 中。

追问：Setter 循环与构造器循环的风险有何不同？——Setter 循环至少可以拿到一个有引用但未完成初始化的对象，容易在回调中访问到半初始化状态；构造器循环则连实例都无法创建，启动阶段直接失败，反而更早暴露问题。

**Q31. 原型作用域的循环依赖能靠三级缓存解决吗？**

标准答案：不能。三级缓存是为单例 Bean 设计的提前引用机制；原型 Bean 每次都是新实例，不会进入单例缓存，不能靠同一套「已创建一半的对象」提前暴露来解环。实践中应避免原型 Bean 之间的直接循环依赖。

追问：如果业务上确实存在互相引用的需求呢？——优先把共同逻辑抽到第三个 Bean；如果是指令式协作关系，考虑改为单向依赖加事件、回调或由调用方控制创建；不要依赖容器自动帮你解原型环。

**Q32. 为什么「循环依赖 + AOP 代理」有时成功、有时报 raw injection 异常？**

标准答案：关键在于代理创建时机。如果 Bean 的提前引用由 `getEarlyBeanReference` 生成，依赖方拿到的是代理，初始化完成后代理可以复用，通常成功；如果某个 Bean 已经以原始对象形式被注入到别的 Bean，之后才被包装成代理，容器最终发现早期引用和包装后的对象不同，默认 `allowRawInjectionDespiteWrapping = false`，会抛出 `BeanCurrentlyInCreationException`，避免其它 Bean 继续持有旧版本。本机实测中，普通 `@EnableAspectJAutoProxy` 下的 setter 循环依赖可以成功创建代理。

追问：为什么容器不直接把所有 Bean 都提前创建代理？——AOP 代理创建需要判断切点、创建代理对象，过早创建会增加开销并影响尚未完全初始化的 Bean；通过 `ObjectFactory` 延迟生成，只有真正被其它 Bean 需要提前引用时才代理，同时仍保留原始注入检查。

## 6 AOP 概念与能力边界

**Q33. 解释 AOP 的 Join point、Advice、Pointcut、Aspect 和 AOP proxy。**

标准答案：Join point 是程序执行中可以插入切面的点；在 Spring AOP 中永远是方法执行。Advice 是在连接点执行的动作，分为 Before、AfterReturning、AfterThrowing、After、Around。Pointcut 是匹配连接点的谓词表达式，Spring AOP 默认使用 AspectJ 切点表达式语言。Aspect 是横切关注点的模块化，通常由带 `@Aspect` 的类实现。AOP proxy 是容器创建的对象，负责在调用目标方法时织入通知。

追问：Spring AOP 中的 join point 为什么只支持方法执行？——因为它是基于运行时代理的实现，代理对象只能拦截方法调用；字段读写、构造器及目标类内部调用无法被这种代理拦截，需要 AspectJ 编译时或加载时织入。

**Q34. Spring AOP 有哪些能力边界？与 AspectJ 如何分工？**

标准答案：Spring AOP 是纯 Java 运行时实现，不需要特殊编译或控制类加载器；优点是简单、与 IoC 紧密集成；限制是只支持方法执行连接点，只作用于 Spring 容器管理的 Bean，不拦截内部调用和字段访问，也不能对非 Spring 管理的普通对象织入。AspectJ 支持编译时织入（CTW）和加载时织入（LTW），能处理更细粒度的连接点（如字段访问、构造器）和非 Spring 对象，适合需要完整 AOP 语义的场景。

追问：那为什么声明式事务可以只用 Spring AOP？——事务切点基本都是服务层方法入口，Spring AOP 的方法代理足够覆盖；复杂织入需求才需要引入 AspectJ。

**Q35. 五种 Advice 类型有什么区别？**

标准答案：`@Before` 在方法执行前执行；`@AfterReturning` 在方法正常返回后执行，可访问返回值；`@AfterThrowing` 在方法抛出异常后执行；`@After` 相当于 finally，无论成功或异常都执行；`@Around` 包裹方法调用，可以决定是否执行、修改参数或返回值、处理异常，能力最强。

追问：为什么建议尽量少用 `@Around`？——因为它最灵活也最危险，需要手动调用 `proceed()`、正确返回结果和传播异常；能用一个更明确的通知满足需求时，可读性和正确性都更好。

**Q36. Spring AOP 支持哪些切点指示符？哪些不支持？**

标准答案：支持 `execution`、`within`、`this`、`target`、`args`、`@target`、`@args`、`@within`、`@annotation`，以及 Spring 特有的 `bean(idOrNameOfBean)`（支持有限通配）。不支持 AspectJ 的 `call`、`get`、`set`、`preinitialization`、`staticinitialization`、`initialization`、`handler`、`adviceexecution`、`withincode`、`cflow`、`cflowbelow`、`if`、`@this`、`@withincode` 等。

追问：为什么 `within` 和 `@within` 支持而 `withincode` 不支持？——前者匹配类或方法所在类型，Spring 在代理层仍能根据目标方法所属类型匹配；后者指向目标方法内部的代码位置（如构造器或具体语句），代理层无法感知目标类内部实现细节。

**Q37. `bean()` 切点指示符和 `execution` 有什么区别？**

标准答案：`execution` 按方法签名或类匹配，不关心 Bean 名称；`bean(idOrNameOfBean)` 按 Spring 容器中的 Bean 名称匹配，是 Spring AOP 特有的，并支持有限的执行期通配符。它适合「对某个名字的 Bean 织入」而不是按类型或方法签名匹配。

追问：`bean()` 能用通配符吗？——支持有限的名称通配，但文档明确说明了限制，不如类型匹配常用；使用时应先确认匹配范围，避免意外拦截基础设施 Bean。

## 7 代理机制：JDK 动态代理与 CGLIB

**Q38. Spring AOP 如何选择 JDK 动态代理和 CGLIB？**

标准答案：默认由 `DefaultAopProxyFactory` 决定：目标对象实现了至少一个接口时使用 JDK 动态代理，代理对象实现目标的所有接口；目标对象没有实现接口时使用 CGLIB 生成子类代理。如果显式设置 `proxyTargetClass = true`，即使有接口也强制使用 CGLIB；`proxyTargetClass = false` 则尽量使用接口代理。

追问：Spring Boot 一定用 CGLIB 吗？——不一定。核心框架默认建议接口代理，Spring Boot 可能根据配置属性默认启用类代理；具体以项目的代理配置和版本为准，不要假设运行时类型与源码类完全一致。

**Q39. JDK 动态代理和 CGLIB 有哪些限制？**

标准答案：JDK 动态代理基于接口，只能拦截代理接口中声明的 `public` 方法，不能代理类的非接口方法。CGLIB 通过生成目标类的子类工作，限制是：`final` 类无法代理；`final` 方法、`private` 方法无法被通知；跨包的包可见方法实际上是 `private`，也无法拦截；CGLIB 代理通常不会重复调用构造器（通过 Objenesis 等方式），但模块系统可能要求 `--add-opens=java.base/java.lang=ALL-UNNAMED`。另外，代理模式只拦截外部经过代理的调用。

追问：CGLIB 需要额外引入依赖吗？——不需要，Spring 已经把 CGLIB 类重打包在 `org.springframework.cglib` 下并包含在 `spring-core` 中。

**Q40. 如何强制使用 CGLIB，或在单个 Bean 上覆盖全局代理方式？**

标准答案：可以通过 `@EnableAspectJAutoProxy(proxyTargetClass = true)`、XML 的 `<aop:config proxy-target-class="true"/>`、`<tx:annotation-driven proxy-target-class="true"/>` 等设置强制 CGLIB；多个配置会被合并为统一的自动代理创建器，并应用最强的代理设置。从 7.0 起，还可以在 `@Bean` 方法或 `@Component` 类上使用 `@Proxyable(INTERFACES)`、`@Proxyable(TARGET_CLASS)` 或 `@Proxyable(interfaces = ...)` 覆盖单个 Bean 的全局默认。

追问：7.0 的统一自动代理设置还包括哪些？——官方文档说明，`@EnableAspectJAutoProxy`、`@EnableTransactionManagement` 以及 `@EnableAsync` 等单独的代理处理器会参与统一的全局默认设置，不再各自为政。

**Q41. 接口代理和类代理在注入时有什么坑？**

标准答案：如果目标 Bean 使用 JDK 接口代理，容器中的 Bean 只实现目标接口，按实现类类型注入可能失败，按接口注入才安全；CGLIB 代理是目标类的子类，通常可以按实现类注入。使用 `@Autowired` 注入时需要确认注入点的类型与代理类型兼容；此外 `@Transactional` 等基于代理的功能在 `private`、`final` 方法上会失效。

追问：为什么有时注入后 `getClass()` 看到的是 `$Proxy...` 或 `$$SpringCGLIB$$`？——那是 JDK 动态代理类或 CGLIB 子类代理类，不是业务类源码直接实例化的对象；业务代码不应依赖具体代理类名，而应依赖接口或目标类型。

**Q42. Spring AOP 能拦截目标类内部方法调用或字段访问吗？**

标准答案：不能。Spring AOP 基于代理，只有从代理外部进入的方法调用才会被拦截；目标类内部 `this.other()` 调用不经过代理，字段读写也不会触发通知。字段访问、构造器、内部调用或非 Spring 对象需要 AspectJ 或其它字节码增强机制。

追问：那为什么还说 Spring AOP 与 IoC 紧密集成？——因为容器负责实例化 Bean 并由 BeanPostProcessor 自动包装代理，开发者不必手动创建代理对象；代理和依赖注入天然协同，但这不改变代理只能拦截外部方法调用的边界。

## 8 切点、通知顺序与自调用

**Q43. 同一 Aspect 内不同类型的通知顺序是怎样的？**

标准答案：官方文档给出的优先级从高到低是 `@Around`、`@Before`、`@After`、`@AfterReturning`、`@AfterThrowing`；其中 `@After` 的 finally 语义会在 `@AfterReturning` 或 `@AfterThrowing` 之后执行。回到 `@Around` 的包裹顺序看，正常路径是 `@Around` 前半段 → `@Before` → 目标方法 → `@AfterReturning` → `@After` → `@Around` 后半段。本机实测结果与此一致。

追问：同一 Aspect 内两个 `@Before` 方法谁先执行？——文档说明同一切面内相同类型通知的顺序是未定义的，不能依赖源码声明顺序；需要确定顺序时应拆成多个切面并用 `@Order` 排序。

**Q44. 不同切面之间的顺序如何控制？**

标准答案：实现 `Ordered` 接口或使用 `@Order` 注解，`getOrder()` 返回值越小，优先级越高，越早进入通知链、越晚退出；`@Aspect` 类也可以实现 `Ordered`。事务通知的 `order` 属性同样遵循这个规则，默认 `Ordered.LOWEST_PRECEDENCE`。

追问：事务通知顺序设错会有什么影响？——如果其它切面（如重试、日志、缓存）与事务通知顺序不当，可能让重试发生在已标记回滚的同一事务中，或让事务边界覆盖了不该覆盖的逻辑；需要按业务语义安排通知链。

**Q45. 什么是自调用问题？为什么同类方法调用不触发切面或事务？**

标准答案：自调用指目标对象内部调用自己的另一个方法，例如 `outer()` 中执行 `this.inner()`。代理模式下，外部通过代理调用 `outer()` 时，代理在调用链上织入通知后调用目标对象的 `outer()`；进入目标对象后，`this.inner()` 是直接调用原始对象的方法，不经过代理，因此 `inner()` 上的切点或 `@Transactional` 都不会生效。

追问：AopContext.currentProxy() 能用吗？——开启 `exposeProxy` 后可以从 `AopContext` 取当前代理再调用，但它紧耦合 Spring AOP API，官方文档不推荐常用；更推荐拆 Bean 通过注入调用或改用 AspectJ 模式。

**Q46. 自调用问题有哪些解决方案？各自代价是什么？**

标准答案：第一，重构为两个 Bean，把需要被代理的逻辑放到另一个 Bean 并通过依赖注入调用，这是最推荐且无额外耦合的方式；第二，注入自身代理再调用，但可能涉及构造器循环或自代理配置；第三，`AopContext.currentProxy()`，需要开启 `exposeProxy`，业务代码感知 AOP；第四，切换 AspectJ 编译时/加载时织入，直接修改字节码，内部调用也能被织入，但需要额外构建或 JVM 配置。

追问：把方法改成 public、把注解加到类上能解决自调用吗？——不能。自调用的根因是调用没有经过代理，与方法可见性或注解位置无关；只有改变调用路径或改用字节码织入才能解决。

**Q47. 如果一个类实现了接口，`@Transactional` 应该标在哪里？**

标准答案：通常建议标在具体实现类的公开方法上，而不是接口方法上。虽然代理模式可能从接口方法读取注解，但在 AspectJ 模式下接口上的注解不会被继承，会静默失效；此外 JDK 接口代理只暴露接口方法，类上的非接口方法无法被事务代理拦截。官方文档也提醒要确保注解确实作用于被代理的方法。

追问：`@Transactional` 标在 private 方法上会报错吗？——通常不会报错，但代理无法拦截私有方法，事务不会生效，属于静默失效；6.0 起基于类的代理默认支持 `protected` 或包可见方法，接口代理仍要求 `public` 方法。

## 9 声明式事务架构与默认契约

**Q48. Spring 声明式事务的底层实现是什么？**

标准答案：声明式事务建立在 Spring AOP 之上。`@EnableTransactionManagement` 注册事务属性源、`TransactionInterceptor` 和自动代理创建器；调用 `@Transactional` Bean 时，代理把调用交给 `TransactionInterceptor`，它根据注解元数据决定传播、隔离、超时、只读与回滚规则，通过 `PlatformTransactionManager`（或响应式 `ReactiveTransactionManager`）开启、提交或回滚事务，再执行目标方法。

追问：`TransactionInterceptor` 如何区分命令式事务和响应式事务？——它检查方法返回类型：返回 `Publisher`、Kotlin `Flow` 或它们的子类型时走响应式事务，使用 `ReactiveTransactionManager`；其余返回类型（包括 `void`）走命令式事务，使用 `PlatformTransactionManager`。

**Q49. 命令式事务和响应式事务的事务上下文有什么区别？**

标准答案：命令式事务由 `PlatformTransactionManager` 管理，默认使用线程绑定（ThreadLocal）把连接和同步状态绑定到当前线程；因此新开的线程不会继承事务上下文。响应式事务由 `ReactiveTransactionManager` 管理，使用 Reactor 上下文而非 ThreadLocal，要求所有参与的数据访问都在同一个 Reactor 上下文和同一响应式管道中执行。

追问：为什么命令式事务方法里开新线程执行数据库操作会脱离事务？——ThreadLocal 只对当前线程可见，新线程拿不到当前事务的连接和同步状态；它可能以自动提交方式执行，或者根本不知道外层事务存在。

**Q50. `@Transactional` 的默认设置有哪些？**

标准答案：默认传播行为是 `REQUIRED`；隔离级别 `DEFAULT`，使用底层数据存储默认值；超时 `TIMEOUT_DEFAULT`，使用底层系统默认或无限；`readOnly = false`；默认对 `RuntimeException` 和 `Error` 回滚，对受检异常不回滚；未指定事务管理器时使用容器中唯一的事务管理器 Bean。

追问：类上和方法上都有 `@Transactional`，以哪个为准？——方法上的注解优先于类上的注解；类上的注解作为默认值适用于声明类及其子类的方法，但不适用于祖先类，祖先类的方法要在子类中重新声明才能参与子类级别注解。

**Q51. `isolation`、`timeout`、`readOnly` 什么时候生效？**

标准答案：它们只在新建物理事务时生效，也就是传播行为为 `REQUIRED`（当前没有事务时）或 `REQUIRES_NEW` 时；如果当前已经有外层事务且内层加入，局部声明的隔离级别、超时、只读属性默认会被静默忽略。可以把事务管理器的 `validateExistingTransaction` 设为 `true`，让隔离级别或只读不匹配时直接报错。

追问：内层只读事务加入外层读写事务会怎样？——默认会沿用外层事务特征，内层的只读声明被忽略；如果开启 `validateExistingTransaction`，这种「内层只读、外层读写」的不匹配会被拒绝。

**Q52. Spring 6.2 对默认回滚行为做了什么扩展？**

标准答案：从 6.2 开始，可以通过 `@EnableTransactionManagement(rollbackOn = ALL_EXCEPTIONS)` 全局修改默认回滚行为，让包括受检异常在内的所有异常都触发回滚；也可以通过 `AnnotationTransactionAttributeSource.addDefaultRollbackRule(...)` 添加自定义默认规则。方法自身配置的回滚规则会覆盖默认行为，但对未指定的异常仍沿用全局默认。

追问：为什么官方建议考虑 `ALL_EXCEPTIONS`？——因为默认「受检异常提交」容易让业务代码在抛出受检异常时意外提交部分修改；除非确实依赖 EJB 风格的受检异常提交语义，或使用 Kotlin 这种没有受检异常强制的语言，统一回滚语义更符合多数业务预期。

**Q53. `@Transactional` 在哪些情况下会静默失效？**

标准答案：常见包括：同类方法自调用不经过代理；方法为 `private` 或 `final`（无法被代理通知）；基于接口的代理中方法不是接口声明的 `public` 方法；把注解标在接口上并在 AspectJ 模式下运行（接口注解不被继承）；在 `@PostConstruct` 中调用事务方法（代理尚未就绪）；事务方法所在上下文没有被 `@EnableTransactionManagement` 扫描（例如另一个独立上下文中的 Bean）；异常被捕获后没有继续抛出也没有标记回滚。

追问：怎么排查「明明加了 `@Transactional` 却不回滚」？——先确认 Bean 是否是代理、调用是否经过代理，再检查异常类型是否匹配回滚规则、是否被 `catch` 吞掉、事务是否被内层 `REQUIRED` 标记 rollback-only、以及方法可见性和注解所在类是否符合代理规则。

**Q54. 事务方法里调用另一个 Bean 的 `@Transactional` 方法会怎样？**

标准答案：如果当前线程已经有事务，内层方法是否加入、挂起或独立取决于传播行为；默认 `REQUIRED` 会加入同一个物理事务，内层抛异常标记 rollback-only 会影响外层提交，内层声明的隔离级别、超时、只读属性会被忽略。只有通过代理调用才会触发事务拦截器；如果直接 `new` 内部对象或自调用，则没有事务语义。

追问：如果内层 Bean 不是 Spring Bean 呢？——它的 `@Transactional` 不会被容器识别，除非使用 AspectJ 字节码织入；普通对象上的注解只是元数据，没有事务基础设施消费它。

## 10 事务传播行为

**Q55. Spring 定义了哪些事务传播行为？**

标准答案：七种：`REQUIRED`（默认，有则加入、无则新建）、`SUPPORTS`（有则加入、无则非事务执行）、`MANDATORY`（必须有事务，否则抛异常）、`REQUIRES_NEW`（挂起当前事务，新建独立事务）、`NOT_SUPPORTED`（挂起当前事务，非事务执行）、`NEVER`（有事务就抛异常，否则非事务执行）、`NESTED`（有事务则基于保存点嵌套，否则等价于 `REQUIRED`）。

追问：哪些传播行为会真正启动新事务或影响现有事务？——`REQUIRED` 在没有事务时新建；`REQUIRES_NEW` 总是新建独立事务并挂起外层；`NESTED` 在没有事务时新建，有事务时使用保存点；其余传播行为主要是加入、挂起或禁止事务。

**Q56. `REQUIRED` 为什么会出现 `UnexpectedRollbackException`？**

标准答案：`REQUIRED` 中每个方法都有自己的逻辑事务作用域，但共享同一个物理事务。内层方法抛异常后把共享的物理事务标记为 rollback-only；外层方法捕获异常并正常返回，以为可以提交，但物理事务已经被标记只能回滚，提交时容器抛出 `UnexpectedRollbackException`。这是预期行为，避免调用方误以为提交成功。

追问：外层如何避免这个异常？——如果业务希望内层失败不影响外层，应让内层使用 `REQUIRES_NEW` 或 `NESTED`（根据是否共享外层事务决定）；否则让异常继续传播触发整体回滚，或重新设计事务边界。

**Q57. `REQUIRES_NEW` 和 `NESTED` 有什么区别？**

标准答案：`REQUIRES_NEW` 挂起外层事务，创建独立的物理事务，内外可以独立提交或回滚；内层结束立即释放自己的锁，并且可以声明自己的隔离级别、超时和只读设置。`NESTED` 在已有事务时使用同一个物理事务加保存点，属于「部分回滚」：内层可以回滚到保存点而外层继续，但外层回滚会连同内层一起回滚；它依赖具体事务管理器支持保存点，Spring 默认只对 JDBC 的 `DataSourceTransactionManager` 开箱即用。

追问：为什么 `REQUIRES_NEW` 可能导致连接池耗尽？——外层事务持有自己的数据库连接，内层又要获取新连接；如果很多线程同时持有外层事务等待内层新连接，而连接池没有多余连接，就会互相等待甚至死锁。文档建议连接池大小至少比并发线程数多 1，否则不要使用 `REQUIRES_NEW`。

**Q58. `SUPPORTS` 和 `MANDATORY` 的适用场景有什么不同？**

标准答案：`SUPPORTS` 表示「有事务就参与、没有事务也能执行」，适合可选的辅助查询方法；但它定义了一个事务作用域，如果事务管理器支持事务同步，即使没有实际事务，资源也可能在该作用域内共享，文档提醒在 `SUPPORTS` 内嵌套依赖 `REQUIRED`/`REQUIRES_NEW` 的逻辑时要小心同步配置。`MANDATORY` 表示必须已有事务，否则抛异常，适合强制由事务调用方调用的内部方法。

追问：`NOT_SUPPORTED` 和 `NEVER` 怎么选？——`NOT_SUPPORTED` 是「挂起当前事务并不在事务中执行」，适合需要脱离事务的耗时操作；`NEVER` 是「存在事务就报错」，用于明确禁止在事务中调用的场景，两者语义不同。

**Q59. `NESTED` 回滚到保存点后，外层还能提交吗？**

标准答案：可以。`NESTED` 内层回滚只回滚到它自己的保存点，不会让外层事务整体回滚；外层事务可以继续执行并最终提交自己已完成的操作。但如果外层事务最终回滚，所有已执行的修改（包括内层回滚前已提交到外层事务的部分）都会一起回滚。

追问：`NESTED` 和 `REQUIRES_NEW` 在锁释放上有什么区别？——`NESTED` 共享同一个物理事务，内层结束后不会立即释放外层事务持有的锁；`REQUIRES_NEW` 内层是独立物理事务，内层结束会立即释放自己的锁，但需要另外获取连接。

**Q60. 为什么内层 `REQUIRED` 抛异常被外层捕获后，外层仍然可能整体回滚？**

标准答案：因为内层 `REQUIRED` 加入的是同一个物理事务，异常触发内层事务拦截器把共享物理事务标记为 rollback-only；外层捕获异常只阻止了异常继续传播，并没有清除 rollback-only 标记。外层提交时容器发现事务只能回滚，于是回滚并向调用方抛 `UnexpectedRollbackException`。

追问：如果外层想「局部容错」，应该怎么做？——可以把内层改为 `REQUIRES_NEW`（独立事务，不影响外层）、`NESTED`（保存点回滚，外层可继续），或者把可能失败的逻辑抽到独立服务并明确其事务边界；如果只是记录日志或非关键操作，不应让它参与同一个必须成功的事务。

## 11 回滚规则与事务陷阱

**Q61. `@Transactional` 默认对哪些异常回滚？受检异常怎么办？**

标准答案：默认对 `RuntimeException` 及其子类、`Error` 及其子类回滚；受检 `Exception` 默认不回滚，事务会尝试提交。如果业务需要受检异常回滚，可以配置 `rollbackFor = 自定义异常.class`，或者在 6.2 起使用全局 `@EnableTransactionManagement(rollbackOn = ALL_EXCEPTIONS)`。

追问：为什么很多团队要求显式写 `rollbackFor = Exception.class`？——因为默认行为对受检异常提交，团队希望避免业务代码抛出受检异常后事务意外提交；但更精细的做法是按业务语义配置 `rollbackFor` 与 `noRollbackFor`，避免无差别回滚带来的语义模糊。

**Q62. `rollbackFor` 和 `rollbackForClassName` 应该选哪个？为什么？**

标准答案：优先使用 `rollbackFor`（类型规则），它按异常类型及其子类匹配，类型安全，IDE 和编译期可检查，误匹配风险小。`rollbackForClassName`（名称模式）按全限定类名或类名子串做包含匹配，不支持通配符，但 `"Exception"` 这类模式会匹配几乎所有异常，`"com.example.CustomException"` 也可能误匹配 `CustomExceptionV2` 等相似名称，官方文档明确警告了意外匹配风险。

追问：`noRollbackFor` 和 `rollbackFor` 同时配置时会怎样？——Spring 会按最具体的匹配规则决定；例如 `rollbackFor = Exception.class` 与 `noRollbackFor = BusinessWarningException.class` 同时存在时，更具体的 `BusinessWarningException` 不回滚规则会生效。设计时应写清规则优先级并做测试。

**Q63. 如何在代码中主动把事务标记为回滚？**

标准答案：可以调用 `TransactionAspectSupport.currentTransactionStatus().setRollbackOnly()` 把当前事务标记为 rollback-only；之后即使方法正常返回，提交阶段也会回滚。它适用于在业务逻辑中检测到必须失败但不想抛异常的场景，或在异常被转换前后的逻辑中显式标记回滚。

追问：在响应式事务或没有事务的上下文中能这样用吗？——不能直接依赖线程绑定的事务状态；响应式事务不使用 ThreadLocal，应该通过返回错误信号/异常等方式配合 `ReactiveTransactionManager` 回滚，没有事务时调用 `currentTransactionStatus()` 也会失败。

**Q64. 为什么事务方法里调用外部 HTTP 或 MQ 要谨慎？**

标准答案：事务方法执行期间会持有数据库连接和锁；如果其中包含慢 HTTP 调用、消息发送或耗时计算，锁持有时间会变长，连接池占用增加，放大死锁与超时风险。`REQUIRES_NEW` 嵌套还会额外占用连接。更稳妥的做法是把外部调用移出事务边界，或用事务事件、本地消息表等方式协调。

追问：如果必须在事务中发消息，怎么保证一致性？——可以先用本地消息表在同一个事务中记录待发送消息，再由独立的异步任务投递并重试，实现最终一致性；不要依赖分布式事务做大范围同步调用，除非有明确的基础设施支持。

**Q65. `@Retryable` 和 `@Transactional` 一起使用时要注意什么？**

标准答案：Spring 文档提醒，重试通知应当位于事务通知的最外层，这样每次重试都会在独立的新事务中执行；如果顺序反了，重试可能发生在同一个已经标记回滚的事务里，无法达到重试应有的效果。需要根据切面顺序/通知顺序确保重试包裹事务，或者把重试放在事务方法外层的方法上。

追问：为什么重试最好每次都在新事务中？——因为一次失败尝试可能已经把事务标记为 rollback-only 或导致连接状态不可继续使用；新事务能获得干净的事务上下文，避免异常状态污染后续重试。

**Q66. `readOnly = true` 能阻止写入吗？**

标准答案：不能保证。`readOnly` 只是给事务子系统的提示，具体事务管理器可以忽略；某些数据库驱动或管理器可能对只读连接拒绝写入，也可能只是把提示用于优化。因此它不能当作业务权限校验或正确性保障，真正的写入控制应放在业务规则、数据库权限或校验逻辑里。

追问：那 `readOnly = true` 有什么意义？——它可以向支持的事务管理器传递只读意图，用于潜在的优化或数据库层面的只读连接提示；在 Hibernate/JPA 等具体技术栈中也可能影响刷新策略，但跨技术栈不能依赖它作为安全边界。

**Q67. 事务方法中用 `CompletableFuture` 或 `Vavr Try` 作为返回值时回滚行为有什么特殊？**

标准答案：从 Spring 6.1 起，如果回滚规则匹配，`TransactionInterceptor` 会检查返回的 `Future` 是否已异常完成（`future.isDone()` 后通过 `get()` 获取异常），并按规则标记回滚；Vavr 的 `Try` 返回 `Failure` 时也会参与回滚判定。这类回滚判定发生在返回值检查阶段，而不是线程内直接抛出异常。

追问：在事务方法内启动异步线程并让 `CompletableFuture` 在之后失败，事务会自动回滚吗？——不能想当然。命令式事务绑定当前线程 ThreadLocal，异步线程没有事务上下文；只有拦截器能够检查到的已完成的 Future 异常结果才会按规则处理，异步执行本身不等同于事务传播。需要异步事务时应重新设计事务边界。

**Q68. 事务方法里使用新线程执行 SQL，会回滚吗？**

标准答案：不会自动纳入当前事务。命令式事务的连接和事务状态绑定在当前线程的 ThreadLocal 中，新线程没有这些上下文；它可能使用自己的连接自动提交，或者使用其它连接/事务管理器，因此外层回滚不会影响新线程已提交的修改。响应式事务依赖 Reactor 上下文，不在同一响应式管道中的执行也不在同一个事务中。

追问：怎么处理「事务里想并行执行」的需求？——先重新审视是否必须放在同一个本地事务中；如果必须保证原子性，考虑把并行任务改为串行、使用数据库层面的批处理或分布式事务方案；仅仅为了并发而拆线程通常会破坏事务原子性。

**Q69. 多个事务管理器共存时怎么指定使用哪一个？**

标准答案：`@Transactional` 的 `value` / `transactionManager` 属性可以指定事务管理器 Bean 的名称或限定符；如果存在多个事务管理器，未指定时会因无法确定使用哪个而报错。6.2 起还支持在类型上使用带 `@Qualifier` 的限定符注解，让未带具体限定符的事务定义选择匹配的事务管理器；也可以在配置类中实现 `TransactionManagementConfigurer` 指定默认事务管理器。

追问：如果同一个方法同时操作两个数据源怎么办？——一个 `@Transactional` 默认只绑定一个事务管理器；跨数据源需要分别定义事务边界，或使用支持分布式事务/JTA 的方案，不能指望单机 `@Transactional` 自动保证两库原子性。

**Q70. 生产中最常见的几个事务失效原因是什么？**

标准答案：常见原因包括：自调用不经过代理；方法为 `private`/`final` 无法被代理；异常被 `catch` 吞掉或抛出的受检异常不在回滚规则内；内层 `REQUIRED` 标记 rollback-only 导致外层 `UnexpectedRollbackException`；在 `@PostConstruct` 等代理未就绪阶段调用；事务 Bean 不在同一应用上下文；跨线程执行脱离线程绑定事务；以及使用错误的事务管理器或响应式/命令式混用。排查时应从代理是否生效、异常是否匹配规则、传播行为与事务边界三方面逐层核对。

追问：如何从日志或现象快速判断是哪一类？——看异常类型（如 `UnexpectedRollbackException` 指向 rollback-only 传播问题）；看 Bean 类型是否为代理；检查调用路径是否经过代理；检查异常是否被捕获以及 `@Transactional` 的 `rollbackFor`；必要时打开事务调试日志，观察事务创建、加入、提交和回滚记录。

## 实战复盘

> 本段由本人在真实面试后补充：记录被问到的题目、当时答不上来的点、以及需要回到学习笔记补强的位置。

（暂无。）
