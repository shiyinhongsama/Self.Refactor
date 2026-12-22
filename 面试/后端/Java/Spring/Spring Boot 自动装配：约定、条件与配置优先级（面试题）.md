---
uid: 2026-12-22-0002
title: Spring Boot 自动装配：约定、条件与配置优先级（面试题）
type: interview
domain: 面试
stack: springboot
topic: SpringBoot/自动装配
status: seed
created: 2026-12-22
updated: 2026-12-22
source:
  - 用户指派：根据学习笔记《Spring Boot 自动装配：约定、条件与配置优先级》（后端/Java/Spring/）生成面试题与标准答案，按 AGENTS.md §2.3 通道一、§3.5 目录镜像规则产出
  - https://docs.spring.io/spring-boot/reference/using/auto-configuration.html
  - https://docs.spring.io/spring-boot/reference/features/developing-auto-configuration.html
  - https://docs.spring.io/spring-boot/reference/features/external-config.html
  - https://docs.spring.io/spring-boot/reference/using/build-systems.html
  - https://docs.spring.io/spring-boot/reference/using/structuring-your-code.html
  - https://docs.spring.io/spring-boot/reference/using/using-the-springbootapplication-annotation.html
  - https://docs.spring.io/spring-boot/reference/features/spring-application.html
  - https://docs.spring.io/spring-boot/system-requirements.html
  - https://repo1.maven.org/maven2/org/springframework/boot/spring-boot-starter/4.2.1/spring-boot-starter-4.2.1.pom
  - https://repo1.maven.org/maven2/org/springframework/boot/spring-boot-starter-webmvc/4.2.1/spring-boot-starter-webmvc-4.2.1.pom
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/core/spring-boot-autoconfigure/src/main/resources/META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/core/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/AutoConfigurationImportSelector.java
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/core/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/AutoConfiguration.java
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/core/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/AutoConfigurationSorter.java
related:
  - "[[Spring Boot 自动装配：约定、条件与配置优先级]]"
  - "[[Spring 核心机制：IoC、AOP 与事务]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Spring Boot 自动装配：约定、条件与配置优先级]]"
tags:
  - domain/面试
  - stack/springboot
  - type/interview
  - status/seed
---

# Spring Boot 自动装配：约定、条件与配置优先级（面试题）

配套学习笔记：[[Spring Boot 自动装配：约定、条件与配置优先级]]（covers 关系：本篇 → 学习笔记）。

使用方式：先脱稿回答，再对照标准答案；涉及版本差异的题目，先说清自己答的是哪个 Spring Boot 版本（本篇以 4.2.1 / Spring Framework 7.1.1 为基准）。题目按学习笔记章节组织，追问用于模拟连环深入。「实战复盘」段由本人在真实面试后补充。

## 1 启动入口与整体链路

**Q1. `@SpringBootApplication` 由哪几个注解组成？各自负责什么？**

标准答案：它主要组合了三个注解：`@SpringBootConfiguration` 表明当前类是 Spring Boot 的配置类，本质上是 `@Configuration` 的派生；`@EnableAutoConfiguration` 开启自动装配，内部导入 `AutoConfigurationImportSelector` 并带有 `@AutoConfigurationPackage`；`@ComponentScan` 扫描启动类所在包及子包中的业务组件。此外它还提供 `exclude`、`excludeName`、`scanBasePackages`、`scanBasePackageClasses`、`nameGenerator`、`proxyBeanMethods` 等快捷属性。

追问：如果不想要默认的组件扫描，怎么写等价配置？——可以不用 `@SpringBootApplication`，显式写 `@SpringBootConfiguration(proxyBeanMethods = false)`、`@EnableAutoConfiguration` 和 `@Import({SomeConfiguration.class, AnotherConfiguration.class})`，自己决定导入哪些配置类。

**Q2. `@SpringBootConfiguration` 和普通的 `@Configuration` 有什么区别？**

标准答案：`@SpringBootConfiguration` 是 `@Configuration` 的派生注解，主要作用是标记「这是 Spring Boot 的配置类」，便于测试框架与工具识别 Boot 应用入口；它本身不会额外开启自动装配。测试切片、启动类查找等基础设施会依赖这个标记。普通 `@Configuration` 只是一个配置类，没有这个语义标记。

追问：为什么官方推荐只有一个 `@SpringBootConfiguration`？——它是应用主配置入口的标识，测试与启动流程通常按它定位主配置；多个主配置会造成语义混乱，普通配置类应直接使用 `@Configuration`。

**Q3. `SpringApplication.run()` 的主要启动阶段和事件顺序是什么？**

标准答案：主要顺序是：创建 `SpringApplication` 并推断应用类型；准备 `Environment` 并加载外部配置；发布 `ApplicationEnvironmentPreparedEvent`；创建并准备 `ApplicationContext`，执行 `ApplicationContextInitializer`；发布 `ApplicationContextInitializedEvent`；加载主配置类与 Bean 定义；发布 `ApplicationPreparedEvent`；调用 `refreshContext()` 刷新容器，解析配置类与自动配置并启动内嵌 Web 服务器；发布 `ApplicationStartedEvent`；执行 `ApplicationRunner` 与 `CommandLineRunner`；发布 `ApplicationReadyEvent`。启动失败时发布 `ApplicationFailedEvent`。

追问：为什么 `ApplicationReadyEvent` 适合做「服务已就绪」的收尾工作，而 `ApplicationStartedEvent` 不适合？——`ApplicationStartedEvent` 发布时 Runner 还没执行，应用只完成了容器启动；`ApplicationReadyEvent` 在 Runner 执行完后发布，此时就绪状态变为可接收流量。长耗时初始化放在 Runner 中会推迟就绪时间，需要评估影响。

**Q4. 为什么说用户配置通常先于自动配置被处理？**

标准答案：因为 `AutoConfigurationImportSelector` 实现的是 `DeferredImportSelector`，其 `getOrder()` 返回 `Ordered.LOWEST_PRECEDENCE - 1`，Spring 会等当前配置类的解析完成后再处理这些延迟导入的自动配置。这样用户自己的 `@Configuration` 和其中的 Bean 定义会先注册到 `BeanDefinitionRegistry`，自动配置里的 `@ConditionalOnMissingBean` 才能看到用户定义并退让。

追问：这个顺序是由 `@AutoConfigureBefore` 决定的吗？——不是。延迟导入决定的是「用户配置整体」先于「自动配置整体」；`@AutoConfigureBefore` / `@AutoConfigureAfter` 决定的是自动配置类彼此之间的顺序。

**Q5. 启动类为什么应该放在根包？`scanBasePackages` 会改变自动配置包吗？**

标准答案：启动类放在根包（如 `com.example.demo`）下，`@ComponentScan` 才能默认扫描到所有子包，`@AutoConfigurationPackage` 也能把正确的根包登记给需要推断实体/仓库扫描包的框架。不推荐放在默认包中，因为默认包扫描范围不可控，自动配置包推断也会出问题。`scanBasePackages` 只是 `@ComponentScan` 的快捷属性，只改变组件扫描范围，不改变 `@AutoConfigurationPackage` 登记的根包；实体、仓库扫描需要分别用 `@EntityScan`、`@Enable...Repositories` 等控制。

追问：把启动类移到子包会怎样？——组件扫描范围缩小到该子包及其子包，原来在兄弟包里的 `@Component` 不再被扫描到；同时自动配置包推断也会变成子包，影响 JPA 实体等默认根包推断，需要显式配置扫描范围或调整包结构。

**Q6. `spring.main.lazy-initialization=true` 能做什么？有什么代价？**

标准答案：它把容器默认的单例预实例化改为懒初始化，减少启动阶段的初始化工作，可能缩短启动时间与初始内存占用。代价是配置错误、依赖缺失、初始化异常会被推迟到第一次使用 Bean 时才暴露；一些依赖启动时完成动作（例如提前创建连接池、校验配置）的组件可能表现不同。官方不建议把它当作默认优化手段，应按场景评估。

追问：它会影响自动配置的条件判断吗？——一般不会改变条件评估本身的语义，但会改变 Bean 初始化时机与错误暴露时机；自动配置中如果有依赖立即初始化的逻辑，懒加载可能让原本启动即失败的场景变成运行时失败。

## 2 starter 与依赖管理

**Q7. 什么是 starter？它本身包含自动配置实现吗？**

标准答案：starter 主要是一份依赖描述符，把某个场景需要的一组依赖聚在一起，通常自身没有业务实现或自动配置代码。真正的自动配置类、配置属性类和运行时代码在功能模块或 autoconfigure 模块中，通过 imports 文件被发现。例如 4.2.1 的 `spring-boot-starter` 依赖 `spring-boot-starter-logging`、`spring-boot-autoconfigure`、`jakarta.annotation-api`、`snakeyaml`；`spring-boot-starter-webmvc` 再依赖 Web MVC 相关模块。

追问：starter 能不能同时包含自己的自动配置类？——约定的做法是把自动配置隔离到独立 autoconfigure 模块，starter 只负责拉依赖；这样自动配置可以被其他模块或测试独立复用，依赖边界也更清楚。自己写 starter 时也应尽量遵循「starter 依赖 autoconfigure，不写逻辑」的拆分方式。

**Q8. Spring Boot 的 BOM 解决什么问题？为什么不应该随意覆盖 BOM 管理的版本？**

标准答案：`spring-boot-dependencies` BOM 统一管理 Spring Framework、日志、JSON、数据库驱动等大量依赖的兼容版本；继承 `spring-boot-starter-parent` 或在 `dependencyManagement` 导入 BOM 后，应用声明依赖不必逐个写版本。随意覆盖 BOM 中的版本可能造成 Boot 与 Spring Framework 或其他库不兼容，因为 Boot 4.2 至少要求 Spring Framework 7.1.0，2026-12-22 查到的 4.2.1 BOM 使用 Spring Framework 7.1.1。确实需要升级某个依赖时，应确认兼容性并尽量用官方提供的版本属性覆盖。

追问：不继承 parent 只导入 BOM，会损失什么？——会损失 parent 里预置的插件配置与部分属性（如编译编码、资源过滤等），但仍能获得依赖版本仲裁；很多多模块项目会选择只导入 BOM 来保留自己的构建配置。

**Q9. 官方 starter 与第三方 starter 的命名约定是什么？Boot 4.2 的 Web starter 有什么变化？**

标准答案：官方 starter 使用 `spring-boot-starter-*`；第三方按官方建议不应占用 `spring-boot` 前缀，通常命名为 `<project>-spring-boot-starter`，自动配置模块为 `<project>-spring-boot-autoconfigure`。Boot 4.2 文档中 `spring-boot-starter-web` 已不建议使用，推荐 `spring-boot-starter-webmvc`；新项目应直接使用新名称，升级旧项目时要检查依赖和自动配置模块是否随之变化。

追问：如果项目里同时引入 `spring-boot-starter-web` 和 `spring-boot-starter-webmvc` 会怎样？——可能拉入两组重叠的 Web 模块、产生重复依赖或引入已弃用的包；应通过依赖树确认真实模块，逐步迁移到推荐 starter，而不是简单叠加。

**Q10. Spring Boot 4 的模块化对自动配置排查有什么影响？**

标准答案：Boot 4 把很多自动配置从单一的 `spring-boot-autoconfigure` 拆到各功能模块中。4.2.1 的 `spring-boot-autoconfigure` 核心 imports 文件只列出 12 个核心自动配置类，而 Web MVC、数据访问等功能模块各自携带 `AutoConfiguration.imports`。`ImportCandidates.load()` 会合并类路径上所有同名 imports 资源。因此排查自动配置不生效时，要沿着 starter 依赖树确认对应功能模块是否在类路径上，而不是只检查核心 autoconfigure jar。

追问：为什么依赖分析在 Boot 4 里更重要？——starter 决定哪些模块被拉入，模块决定 imports 文件是否出现在类路径，类路径决定候选集，候选集再被条件和排序筛出最终生效子集；任何一环缺失都会表现为「配置没生效」。

**Q11. Spring Boot 自动装配和 Spring Framework 的容器是什么关系？**

标准答案：Spring Boot 没有取代 Spring 容器。自动配置类本质上还是通过 `@Import` 进入容器的 `@Configuration` 类，它们定义的 Bean 同样是 `BeanDefinition`，同样经过 `BeanFactoryPostProcessor`、`BeanPostProcessor`、依赖注入与生命周期管理。自动装配只是把「何时导入哪些配置类、什么条件下导入」这套编排自动化，并增加了外部化配置与运行约定。

追问：Spring 的循环依赖、AOP 代理、事务等在 Boot 里规则变了吗？——没有本质变化，只是 Boot 提供了默认配置与自动装配；例如事务管理器的默认注册可能来自自动配置，但代理与事务传播仍遵循 Spring Framework 的规则。

**Q12. 什么是「约定优于配置」在自动装配中的体现？**

标准答案：Boot 根据类路径、常见包结构与属性命名约定给出默认行为，例如引入某 starter 后默认配置好基础设施 Spring Bean。应用不需要显式声明这些默认值，但可以通过提供自己的 Bean、属性或排除自动配置来修改默认行为。自动配置的退让机制保证「约定」不是硬编码，而是有优先级、有边界的默认值。

追问：如果约定的默认值不适合项目怎么办？——先看是否能用属性调整或提供用户 Bean 覆盖；需要整体关闭时再使用排除机制；同时要理解排除类会连带移除它启用的配置属性 Bean 等副作用。

## 3 自动配置的发现机制

**Q13. 自动配置候选类注册在哪个文件？格式是什么？Boot 2.7 前有什么不同？**

标准答案：Spring Boot 2.7 起，候选类放在类路径资源 `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` 中，每行一个全限定类名，`#` 开头为注释，嵌套类用 `$` 分隔。Boot 4.2.1 继续使用该机制。2.7 以前注册在 `META-INF/spring.factories` 的 `EnableAutoConfiguration` 键下；现在 `spring.factories` 主要用于 `AutoConfigurationImportFilter`、监听器、失败分析器等扩展点，不再是自动配置候选的注册入口。

追问：一个 jar 里可以有多个 imports 文件吗？——资源位置固定，但每个 jar 可以提供自己的同名资源；`ImportCandidates.load()` 会读取类路径上所有同名资源并合并，所以多个功能模块的候选可以共存。

**Q14. `AutoConfigurationImportSelector` 怎样加载候选并使用条件？**

标准答案：它读取 `@EnableAutoConfiguration` 的 `exclude` / `excludeName` 和属性 `spring.autoconfigure.exclude`，通过 `ImportCandidates.load()` 加载并去重候选类，校验排除类是否合法；随后用 `AutoConfigurationImportFilter` 做早期过滤（如 `OnClassCondition`、`OnBeanCondition`、`OnWebApplicationCondition`），发布 `AutoConfigurationImportEvent`。在延迟处理的 `AutoConfigurationGroup` 中，它合并候选、移除排除项、按 `AutoConfigurationSorter` 排序，然后由配置类解析器逐个解析和评估完整条件，最终注册 Bean 定义。

追问：早期过滤和后续完整条件评估有什么不同？——早期过滤是快速剪枝，只做类路径、已有 Bean 定义、Web 类型等轻量判断，避免解析大量无望的候选；后续完整评估使用完整的 `Condition` 体系，在配置类解析阶段按顺序判断是否跳过类或 Bean 方法，能给出详细的条件结果。

**Q15. `@AutoConfiguration` 注解有什么作用？能不能用普通 `@Configuration` 代替？**

标准答案：`@AutoConfiguration` 是 `@Configuration(proxyBeanMethods = false)` 的派生注解，并增加 `before`、`beforeName`、`after`、`afterName` 属性用于自动配置排序，同时带有自动配置的标记语义。技术上它可以被普通 `@Configuration(proxyBeanMethods = false)` 加其他排序注解模拟一部分效果，但官方要求自动配置类使用 `@AutoConfiguration`，一方面统一元数据与排序支持，另一方面工具与框架可识别其自动配置角色。

追问：为什么 `@AutoConfiguration` 默认 `proxyBeanMethods = false`？——自动配置通常不需要配置类内部的 `@Bean` 方法互相调用并依赖 CGLIB 代理；关闭代理可减少启动开销，也避免在类路径条件等场景引入额外代理复杂度。

**Q16. `@EnableAutoConfiguration` 内部关键结构是什么？**

标准答案：它自身带有 `exclude`、`excludeName` 属性，并通过两个元注解工作：`@AutoConfigurationPackage` 记录启动类所在包，供实体、仓库等需要根包的框架使用；`@Import(AutoConfigurationImportSelector.class)` 引入自动配置选择器。配置属性 `spring.boot.enableautoconfiguration=false` 可以让选择器直接返回空结果，关闭整个自动装配。它也可以单独与 `@SpringBootConfiguration`、`@Import` 搭配使用，不依赖 `@SpringBootApplication`。

追问：`spring.boot.enableautoconfiguration` 和排除单个类有什么区别？——前者关闭整个自动装配机制，所有候选都不会被导入；后者只移除指定自动配置类，其余自动配置仍会加载。

**Q17. 排除自动配置有哪些方式？排除后会产生哪些副作用？**

标准答案：可以在 `@SpringBootApplication` 或 `@EnableAutoConfiguration` 上用 `exclude` 指定类、用 `excludeName` 指定全限定类名，也可以在配置属性里写 `spring.autoconfigure.exclude`，多个类名用逗号分隔。排除意味着该类不再被导入，它内部的所有 `@Bean`、`@EnableConfigurationProperties` 注册、嵌套配置类的条件判断都会一起消失。例如排除 `DemoAutoConfiguration` 后，它启用的 `DemoProperties` 也可能不再注册。

追问：那只想替换默认 Bean 怎么办？——优先在用户配置中注册同类型 Bean，让自动配置上的 `@ConditionalOnMissingBean` 退让；或者排除粒度更细的自动配置类。不要为了替换一个 Bean 排除一个包办多件事的大配置类，否则会连带丢失其他能力。

**Q18. 如果排除的类不是自动配置类，会发生什么？**

标准答案：`AutoConfigurationImportSelector` 会校验排除项；如果被排除的类不在候选列表中，启动会报错，提示排除的类不是自动配置类。这样能尽早发现拼写错误、旧类名或把普通 `@Configuration` 误写进排除列表的问题，避免静默失效。

追问：升级版本后旧自动配置类被改名了，如何处理？——Spring Boot 支持通过 `AutoConfiguration.replacements` 文件把旧类名映射到新类名；用户侧应核对新版本类名并更新排除配置，而不是依赖旧类名长期有效。

**Q19. 什么情况下自动配置会整个关闭？**

标准答案：设置 `spring.boot.enableautoconfiguration=false` 会关闭自动装配机制；此外如果不使用 `@EnableAutoConfiguration`（例如自定义启动类只写 `@SpringBootConfiguration` + `@Import`），自动配置也不会开启。排除单个类只影响对应自动配置，不是全局关闭。

追问：关闭自动装配后还能用 starter 吗？——可以引入 starter 的依赖，但依赖带来的自动配置不会生效，需要手动配置相关 Bean；通常只建议在需要完全掌控配置的特定场景使用。

**Q20. 自动配置的「候选加载—过滤—排序—条件评估」链路是什么？**

标准答案：候选加载从类路径所有 imports 文件读入自动配置类并去重；接着处理注解与属性排除、校验排除合法性；然后用 `AutoConfigurationImportFilter` 做早期删除；延迟导入阶段合并结果并按 `AutoConfigurationSorter` 排序；最后配置类解析器逐个解析类，评估类级和方法级条件，注册通过的 Bean 定义。解析完成后，容器刷新继续实例化单例并执行后处理器。

追问：这条链路中哪一步会触发类加载？——早期过滤的类路径判断通常通过 ASM 元数据读取，避免加载候选类；但某些条件（如 `@Bean` 方法签名引用缺失类、`@ConditionalOnExpression` 引用 Bean）可能触发类加载或提前初始化，需要按场景注意。

## 4 条件装配与退让

**Q21. `@ConditionalOnClass` 和 `@ConditionalOnMissingClass` 的判断机制是什么？有什么类加载陷阱？**

标准答案：在类级别使用时，Spring Boot 通过 ASM 读取 `.class` 元数据判断类是否存在，不要求目标类能被加载；`@ConditionalOnClass` 要求存在，`@ConditionalOnMissingClass` 要求不存在。陷阱在于把 `@ConditionalOnClass` 放在 `@Bean` 方法上时，`value` 引用类字面量或方法返回类型涉及缺失类，可能导致 JVM 解析类并抛出 `NoClassDefFoundError`。稳妥做法是把类路径条件放在嵌套静态 `@Configuration(proxyBeanMethods = false)` 类上，或使用 `name` 属性。

追问：为什么自定义组合注解里要用 `name` 而不是 `value`？——组合注解可能被用在目标类不存在的依赖场景，直接写类字面量会在注解解析时迫使类加载；用字符串类名可以让条件先按元数据判断，通过后再加载。

**Q22. `@ConditionalOnMissingBean` 不写属性时按什么类型判断？**

标准答案：当它放在 `@Bean` 方法上且没有指定 `value`、`type`、`name`、`annotation` 时，默认按该方法的返回类型判断容器中是否已有匹配 Bean 定义。因此返回类型应尽量写具体实现类型而不是过于宽泛的接口或 `Object`，这样条件判断更准确；如果返回类型是接口，条件只能按接口判断，可能因为用户注册了其他实现而退让，或在有多个候选时产生歧义。

追问：`@ConditionalOnMissingBean` 会检查尚未注册的 Bean 吗？——不会，它只看当前已经注册的 Bean 定义；所以时机很重要，自动配置因延迟导入通常能看到用户配置已注册的定义，普通配置类上使用则可能因解析顺序不稳定。

**Q23. 为什么 `@ConditionalOnBean` / `@ConditionalOnMissingBean` 推荐只用在自动配置类上？**

标准答案：这两个条件依赖「当前已注册的 Bean 定义」，而不是最终完整的定义集合。自动配置通过延迟导入，在用户配置之后处理，顺序相对可控；普通 `@Configuration` 的解析顺序受组件扫描、`@Import`、条件类排序等影响，写在普通配置类上时，另一个配置类中的 Bean 可能还没注册，判断结果就不可预测。官方因此建议把这类条件限制在自动配置类中。

追问：如果确实想在普通配置里表达「有某个 Bean 才创建另一个 Bean」怎么办？——可以改用 `ObjectProvider` 注入、条件化配置类配合 `@Import`、或者把这类逻辑放在明确的自动配置模块中；不要依赖普通配置类的隐式解析顺序。

**Q24. `@ConditionalOnSingleCandidate` 和 `@ConditionalOnBean` 有什么区别？**

标准答案：`@ConditionalOnBean` 只要求存在至少一个匹配类型的 Bean 定义；`@ConditionalOnSingleCandidate` 要求指定类型恰好只有一个候选 Bean，或者存在唯一的 `@Primary` 候选（多个候选但 `@Primary` 明确一个时也算确定候选）。因此后者更适合「需要唯一协作对象」的默认实现，前者更适合只需要容器里存在某类型即可的场景。

追问：容器里有两个同类型 Bean 且没有 `@Primary` 时，`@ConditionalOnSingleCandidate` 会匹配吗？——不会，因为无法确定唯一候选；需要指定 `@Primary`、用名称/限定符，或调整自动配置设计。

**Q25. 条件写在类上和写在 `@Bean` 方法上有什么区别？**

标准答案：类级条件不满足时，整个配置类被跳过，类里的所有 `@Bean` 与嵌套配置都不会注册；方法级条件不满足时，只跳过该 `@Bean` 方法，配置类和其他 Bean 仍可能生效。自动配置应把条件放在尽可能小的粒度上，避免一个无关条件失败导致整组能力消失。

追问：`@ConditionalOnMissingBean` 放在类上是什么效果？——如果整个类上的该条件不满足（例如同类型 Bean 已存在），整个自动配置类被跳过；如果类里还有其他无关 Bean，也会一起丢失。因此通常把退让条件放在具体默认 Bean 方法上，或者按能力拆分配置类。

**Q26. `@ConditionalOnProperty` 的默认匹配规则是什么？**

标准答案：只写 `name` 时，属性存在且取值不等于 `false` 即匹配；属性不存在默认不匹配。设置 `havingValue` 后，需要属性值等于指定值才匹配；设置 `matchIfMissing = true` 时，属性缺失也会匹配。多个 `name` 要求全部满足，可用 `prefix` 拼接前缀。它不能可靠匹配集合属性，多个开关应使用多个具体的布尔/字符串属性。Boot 还提供 `@ConditionalOnBooleanProperty` 处理布尔属性。

追问：`present` 属性值为 `false` 且 `matchIfMissing = true` 时匹配吗？——不匹配。`matchIfMissing` 只在属性缺失时生效；属性存在且值为 `false`，默认规则已判定不匹配。本机实测也验证了显式关闭后即使 `matchIfMissing = true` 也不会启用。

**Q27. `@ConditionalOnProperty` 能匹配 YAML 列表或集合吗？怎么做更可靠？**

标准答案：官方说明它不能可靠地匹配集合类型属性；集合属性在不同来源下的展示和绑定形式不稳定。更可靠的做法是为每个可独立控制的开关使用单独命名的布尔或字符串属性，如 `demo.feature.enabled`、`demo.cache.enabled`，再用每个条件分别判断；不要把列表是否为空当作条件匹配的替代。

追问：如果确实需要根据多个属性组合判断？——可使用 `@ConditionalOnBooleanProperty` 组合、实现自定义 `SpringBootCondition`，或用 `AllNestedConditions` / `AnyNestedCondition` 组合已有条件，但应保持可读并可被条件评估报告解释。

**Q28. `@ConditionalOnWebApplication` 有哪些类型？**

标准答案：它判断当前上下文是否为 Web 应用，`type` 默认 `ANY`，还可以指定 `SERVLET` 或 `REACTIVE`，分别对应 Servlet Web 应用和响应式 Web 应用；`@ConditionalOnNotWebApplication` 则是其反向条件。Spring Boot 在启动时根据类路径与依赖推断应用类型，进而选择对应的 ApplicationContext 实现，这类条件用于只在特定 web 类型下注册基础设施。

追问：`@ConditionalOnWarDeployment` 用来做什么？——区分应用是否以 WAR 部署到外部 Servlet 容器；在 WAR 部署场景下，一些内嵌容器相关或独立运行相关的配置需要退让或改变行为。

**Q29. 为什么 `@ConditionalOnExpression` 要慎用？**

标准答案：它可以执行 SpEL 表达式，虽然灵活但有两个问题：一是表达式如果引用了某个 Bean，会迫使该 Bean 在条件评估阶段提前初始化，可能错过正常的后处理器处理或引发循环依赖；二是复杂表达式难以阅读和排查。自动配置应优先使用 `@ConditionalOnProperty`、`@ConditionalOnClass` 等专门条件，真正需要表达式时也应保持表达式简单、不引用会引入副作用的 Bean。

追问：`@ConditionalOnExpression` 和 `@Value` 里的 SpEL 是一回事吗？——都属于 Spring 表达式求值，但作用时机不同：`@ConditionalOnExpression` 决定配置是否生效，发生在配置类/Bean 定义评估阶段；`@Value` 的值注入发生在 Bean 实例初始化阶段。

**Q30. 如何编写组合条件或自定义条件？**

标准答案：可以继承 `AllNestedConditions`、`AnyNestedCondition`、`NoneNestedConditions` 把多个条件组合成「全部满足 / 任一满足 / 都不满足」；也可以直接实现 `Condition` 或继承 `SpringBootCondition` 编写自定义逻辑，并实现 `getMatchOutcome` 给出匹配结果与原因。继承 `SpringBootCondition` 的好处是能向条件评估报告提供更明确的信息，便于调试。

追问：自定义条件要注意什么？——条件评估应轻量、无副作用，避免依赖未确定的 Bean 定义或数据库等外部状态；条件逻辑要能解释清楚「为什么没匹配」，不要把业务判断塞进条件里。

**Q31. 为什么自动配置中的「退让」不能只靠 `@Order` 保证？**

标准答案：`@Order` 主要控制组件或配置类的排序，但条件判断的关键是解析与注册的顺序。用户配置和自动配置之间真正起作用的是 `AutoConfigurationImportSelector` 的延迟导入机制：用户配置先解析，自动配置延迟处理。单个自动配置之间的顺序由 `@AutoConfiguration` 的 before/after 机制保证；只加 `@Order` 并不能保证用户自定义 Bean 一定在自动配置条件评估前完成注册。

追问：多个自动配置之间存在依赖时怎么写？——使用 `@AutoConfigureBefore` / `@AutoConfigureAfter` 或 `@AutoConfiguration(beforeName/afterName)` 显式声明关系；不要依赖类名或包名的隐式顺序。

**Q32. 用户为自动配置的同一接口提供了多个 Bean，会发生什么？**

标准答案：自动配置方法上的 `@ConditionalOnMissingBean` 见到任意一个匹配的 Bean 定义就会退让，默认 Bean 不再注册。但用户侧如果自己有多个同类型 Bean 且没有 `@Primary` 或 `@Qualifier` 指定，依赖注入点可能抛 `NoUniqueBeanDefinitionException`；这不是自动配置的问题，而是用户候选歧义。若只想提替代某一种能力，应使用具体类型或限定符，避免宽泛接口造成多个匹配。

追问：用户提供一个 Bean 后，自动配置中的其他相关 Bean 还会生效吗？——视条件位置而定。只在一个 `@Bean` 方法上写 `@ConditionalOnMissingBean`，其他方法仍可能注册；如果类级条件失败，则整个类跳过。设计自动配置时要明确每个默认能力各自的退让条件。

## 5 排序、排除与替换

**Q33. 自动配置排序注解有哪些？`@AutoConfigureOrder` 和 before/after 有何不同？**

标准答案：常用的是 `@AutoConfiguration` 上的 `before`、`beforeName`、`after`、`afterName`，以及独立的 `@AutoConfigureBefore`、`@AutoConfigureAfter`、`@AutoConfigureOrder`。`before` / `after` 直接声明相对哪些类在前或在后，适合有明确依赖关系的情况；`@AutoConfigureOrder` 给类一个相对顺序值，值越小越靠前，主要用于没有显式前后关系时的排序。整体排序由 `AutoConfigurationSorter` 综合处理。

追问：什么时候用 `beforeName` 而不是 `before`？——被排序的目标类可能不在当前依赖中、或者当前代码无法直接引用它时，用全限定类名字符串；否则优先用类字面量获得编译期检查。

**Q34. `AutoConfigurationSorter` 大致如何工作？出现循环依赖会怎样？**

标准答案：4.2.1 的排序器先按类名形成稳定顺序，再结合 `@AutoConfigureOrder` 等排序信息调整，最后按 before/after 关系做拓扑排序。排序过程使用元数据读取，不要求把所有候选类都加载。如果 before/after 关系形成环，会抛出 `AutoConfigure cycle detected` 一类的错误，指出冲突的配置类，避免启动进入不确定顺序。

追问：为什么需要按类名先排序？——为了让没有显式排序关系时结果稳定可复现，避免类路径资源加载顺序变化导致自动配置生效顺序漂移。

**Q35. 自动配置类的排序会影响 Bean 的实例化顺序吗？**

标准答案：不直接影响。自动配置排序影响的是配置类解析与 Bean 定义注册的顺序，从而影响 `@ConditionalOnMissingBean` 等条件看到哪些已有定义；Bean 的实例化顺序由依赖注入关系、`@DependsOn`、`@Lazy` 等运行时因素决定。A 自动配置排在 B 前面，不代表 A 中的 Bean 先创建，也不代表 B 的条件能看到 A 已实例化的 Bean。

追问：那条件判断能看到 Bean 实例吗？——不能，条件判断主要基于 Bean 定义与元数据，不会为了判断条件去实例化 Bean；`@ConditionalOnMissingBean` 检查的是已注册定义。

**Q36. 自动配置类要改名或迁移包时，如何保持兼容？**

标准答案：使用 `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.replacements` 文件声明旧类到新类的映射，格式为 `旧全限定名=新全限定名`；同时 `AutoConfiguration.imports` 只列出新类。选择器会读取替换关系处理用户的排除和排序引用，避免用户配置因类名变化而失效。旧类通常标记 `@Deprecated`，必要时保留一段过渡期。

追问：把旧类继续留在 imports 里不是更简单吗？——不能，因为类改名通常伴随行为或包划分调整；保留旧类会造成重复候选和冲突，而且还依赖替换文件处理用户对旧类名的排除/排序引用才符合官方约定。

**Q37. 排除自动配置和替换自动配置有什么区别？**

标准答案：排除是「不导入」指定自动配置类，可能让对应功能完全消失（包括配置属性 Bean 等连带注册）；替换是「旧类名映射到新类」的兼容机制，用于自动配置类自身迁移时让用户引用仍能解析到新类。用户业务项目里想换掉默认实现，应优先用提供同类型 Bean 让条件退让；想禁用某项功能才用排除。两者不是同一层面的操作。

追问：排除某个自动配置后，用户自己写的同功能 Bean 还能用吗？——能，用户配置类先注册，排除只让自动配置不导入；但要注意被排除配置类原本注册的其他基础 Bean 也消失，用户可能需要自行补齐。

**Q38. 在同一应用中放两个 `@SpringBootApplication` 会怎样？**

标准答案：一般不应这样做。每个 `@SpringBootApplication` 都带来组件扫描与 `@EnableAutoConfiguration` 元数据，多个入口可能让测试识别主配置、扫描范围和自动配置加载出现歧义或重复；它们在同一上下文里可能造成组件重复扫描、配置冲突。官方建议应用只有一个主入口配置类，其他配置用 `@Configuration` 或 `@Import` 组织。

追问：多模块项目里每个模块都写 `@SpringBootApplication` 有问题吗？——如果它们是独立的可启动应用或测试入口，彼此独立打包运行通常没问题；但不要把它们都作为同一应用上下文的扫描配置导入，否则可能产生冲突。

## 6 配置属性绑定

**Q39. `@ConfigurationProperties` 和 `@Value` 的区别是什么？各自适用什么场景？**

标准答案：`@ConfigurationProperties` 按前缀把一组属性绑定到对象，支持松散绑定、结构化对象、Map/List、构造器绑定、Bean Validation 校验，并可生成 IDE 元数据；不支持 SpEL 求值。`@Value` 逐个注入单值，支持 SpEL，适合少量零散、需要表达式的值，但松散绑定能力有限、缺少结构化元数据与批量校验。成组配置优先用 `@ConfigurationProperties`，单个表达式值用 `@Value`。

追问：`@ConfigurationProperties` 中的属性值能用 `${...}` 占位符吗？——可以，属性值本身经过 Spring 的属性解析，占位符可被解析；不能做的是在 `@ConfigurationProperties` 注解或对象内部做 SpEL 表达式求值。

**Q40. 如何注册 `@ConfigurationProperties` 类？在自动配置中推荐哪种？**

标准答案：常见三种：在配置类上用 `@EnableConfigurationProperties(SomeProperties.class)` 显式启用；使用 `@ConfigurationPropertiesScan` 扫描指定包（默认声明类所在包）；给配置属性类加 `@Component`（或类似构造型）让组件扫描注册。自动配置中推荐 `@EnableConfigurationProperties`，因为它把配置属性 Bean 的注册和自动配置类绑定，自动配置被排除时不会单独残留配置类；而 `@Component` 会让配置属性类脱离自动配置生命周期被扫描注册。

追问：第三方类不能加 `@ConfigurationProperties` 怎么办？——在 `@Bean` 方法上写 `@ConfigurationProperties(prefix = "...")` 绑定返回的对象，方法返回后该 Bean 即按前缀绑定；也可以在自动配置中用 `@EnableConfigurationProperties` 启用专门写的配置属性包装类。

**Q41. `@ConfigurationProperties` Bean 的默认名称是什么？**

标准答案：通过 `@EnableConfigurationProperties` 或 `@ConfigurationPropertiesScan` 注册的配置属性 Bean，默认名称通常是 `<prefix>-<全限定类名>`；通过 `@Bean` 方法注册的配置属性对象默认使用方法名。名称主要用于需要按名称注入或排除 Bean 的场景；日常注入更推荐按类型或结合 `@Qualifier`，避免过度依赖默认命名细节。

追问：两个配置属性类共享同一个 prefix 会怎样？——它们会分别绑定同一组属性到各自类型，可能造成重复配置与语义不清；通常应让每个配置类拥有独立前缀，或者合并成一个对象，除非确实要拆分成不同 Bean 分别使用。

**Q42. 什么是宽松绑定？举例说明。**

标准答案：宽松绑定指配置属性名与 Java 字段名之间允许多种书写形式：推荐的标准形式是小写 kebab-case，例如 `demo.first-name` 绑定到 `firstName`；camelCase、下划线以及环境变量大写形式也可映射，例如 `DEMO_FIRST_NAME` 可以绑定到 `demo.first-name` / `firstName`。`@ConfigurationProperties` 支持较完整的宽松绑定；`@Value` 只支持有限形式，因此官方建议 `@Value` 里按规范化 kebab-case 写属性名。

追问：Map 的 key 怎么避免被改写？——用括号写法明确保留 key，如 `demo.map[/key1]=value1`；在 YAML 中也可以使用 `[key1]` 形式的 key，具体以官方绑定规则为准，避免特殊字符经过宽松绑定后发生变化。

**Q43. `@ConfigurationProperties` 支持 SpEL 吗？prefix 有什么限制？**

标准答案：不支持 SpEL 求值，例如 `@ConfigurationProperties(prefix = "#{...}")` 这种写法不可用；它的职责是属性绑定而不是表达式求值。需要表达式计算时可在 `@Value` 或业务逻辑中处理，或者把最终结果作为一个属性值传入。前缀应使用小写 kebab-case 字面量，不要依赖动态前缀。

追问：`@ConfigurationProperties` 与 `@Value` 能混用吗？——可以出现在同一个应用甚至同一个类中，但从可维护性看应尽量统一：一组结构化配置用 `@ConfigurationProperties`，零散表达式用 `@Value`，不要把同类配置拆散到两种机制。

**Q44. 构造器绑定和 JavaBean 绑定如何选择？record 怎么用？**

标准答案：JavaBean 绑定通过无参构造器与 setter 绑定，兼容可变对象；构造器绑定使用 `@ConstructorBinding` 或 Java `record`，字段不可变，构造完成后对象即完整，更适合不可变配置对象。使用 `record` 时参数名对应属性名，可以通过紧凑构造器做默认值或简单校验。选择上，新写的配置属性对象如果不需要 setter，可优先考虑 record/构造器绑定；需要兼容框架的 JavaBean 约定时用 setter。

追问：构造器绑定中能不能注入其他 Bean？——不建议。配置属性对象应只承载配置值，依赖其他 Bean 会引入初始化顺序问题；需要协作对象时，把配置属性对象通过参数注入到真正使用它的 Bean 方法或组件中。

**Q45. 如何校验 `@ConfigurationProperties` 的值？自定义校验器要注意什么？**

标准答案：在配置属性类上添加 `@Validated`，在字段上使用 Jakarta Bean Validation 约束（如 `@NotBlank`、`@Min`），嵌套对象可用 `@Valid` 级联校验。需要自定义校验器时，官方建议声明一个名为 `configurationPropertiesValidator` 的 `static` `@Bean`，避免配置属性校验阶段提前初始化配置类导致循环依赖或生命周期问题。校验失败会在绑定阶段抛出异常，阻止应用以无效配置启动。

追问：没有引入 Bean Validation 实现时 `@Validated` 会生效吗？——不会自动生效，需要类路径上存在相应校验实现（如 Hibernate Validator）并正确配置；如果项目未引入校验依赖，应在业务代码中显式校验或引入所需依赖。

**Q46. `@ConfigurationProperties` 的绑定发生在 Bean 生命周期哪个阶段？**

标准答案：由 `ConfigurationPropertiesBindingPostProcessor` 处理，它是优先级很高的 `BeanPostProcessor`，在 Bean 初始化前的后处理阶段（`postProcessBeforeInitialization`）把属性绑定到对象上。因此 `@PostConstruct`、`InitializingBean` 等初始化回调执行时，配置字段已经是绑定后的值；业务 Bean 可以在初始化阶段放心使用配置属性。不要在配置属性对象的构造器里假设绑定已完成，也不要在绑定前依赖其他 Bean。

追问：为什么绑定完成后才能做依赖检查？——因为绑定前的字段可能还是默认值；应在初始化回调或后续使用阶段校验配置完整性，或者在 `@ConfigurationProperties` 上使用 Bean Validation。

**Q47. `ignoreUnknownFields` 和 `ignoreInvalidFields` 各表示什么？**

标准答案：`ignoreUnknownFields` 默认 `true`，表示配置文件里存在配置对象没有对应字段的属性时忽略，不报错；`ignoreInvalidFields` 默认 `false`，表示绑定到字段的值类型不合法或字段不能绑定时会抛异常。设置 `ignoreInvalidFields = true` 会忽略无效字段，但通常不推荐作为默认行为，因为隐藏配置错误；应显式处理非法配置，让启动尽早失败。

追问：如果希望拼写错误的属性也失败怎么办？——可以把 `ignoreUnknownFields` 设为 `false`，让未知属性触发绑定异常；但这要求属性类与配置文件严格一致，对演进中的配置可能需要谨慎。

## 7 外部化配置与优先级

**Q48. Spring Boot 外部化配置的属性来源优先级是怎样的？**

标准答案：按 4.2 文档从低到高依次是：默认属性（`setDefaultProperties`）、`@PropertySource`、Config data（`application.*` 等）、`random.*` 的 `RandomValuePropertySource`、操作系统环境变量、Java 系统属性、JNDI 属性、`ServletContext` 初始化参数、`ServletConfig` 初始化参数、`SPRING_APPLICATION_JSON`、命令行参数、测试 `properties`、测试 `@DynamicPropertySource`、`@TestPropertySource`、激活的 Devtools 全局设置。后者覆盖前者。

追问：为什么 `@PropertySource` 不能用来配置 `logging.*`？——它的属性源要到应用上下文刷新时才加入 `Environment`，而 `logging.*`、`spring.main.*` 等属性在刷新前就已读取；要让这些早期属性生效，应使用配置文件、环境变量、系统属性或命令行参数。

**Q49. 环境变量、Java 系统属性和命令行参数同时设置同一属性时，谁覆盖谁？**

标准答案：按官方顺序，操作系统环境变量低于 Java 系统属性，Java 系统属性低于命令行参数；因此 `-Ddemo.name=sys` 覆盖 `DEMO_NAME=env`，`--demo.name=cli` 又覆盖系统属性。排序表中 `SPRING_APPLICATION_JSON` 也高于环境变量与系统属性、低于命令行参数。本机实测按 `DEMO_NAME`、`-Ddemo.name`、`--demo.name` 叠加得到依次覆盖的结果。

追问：为什么系统属性比环境变量优先级高？——这是 Spring Boot 设计的固定顺序；实际部署中如果容器脚本同时设置了两者，可能造成「明明改了环境变量却没生效」的困惑，排查时必须核对所有来源。

**Q50. 默认配置文件从哪些位置加载？优先级如何？**

标准答案：从低到高依次是 classpath 根目录、classpath 的 `/config` 包、当前工作目录、当前工作目录下的 `config/` 子目录、`config/` 的直接子目录（通配 `config/*/`）。位置越靠后优先级越高，会覆盖前面位置定义的属性；每个位置又可以包含 `application.properties` / YAML 以及 profile 变体。排查时要结合启动工作目录和打包产物，确认到底加载了哪些文件。

追问：为什么本地 IDE 能读到某个配置，打包后却读不到？——可能是文件放在了工作目录而非 classpath，或外部 `config/` 位置在运行环境不存在；需要用启动日志、`Environment` 实际来源或配置加载位置排查，不要只凭源码目录判断。

**Q51. 同一位置同时有 `.properties` 和 YAML 文件时谁优先？**

标准答案：同一位置同时存在 `.properties` 和 YAML 配置时，`.properties` 优先。官方建议整个应用统一使用一种格式，不要混用，因为混用会让属性覆盖来源难以推理，也容易在人员变更后出现「改了 YAML 却不生效」的问题。

追问：YAML 多文档怎么按 profile 划分？——可以在 YAML 文档中使用 `spring.config.activate.on-profile` 指定该文档生效的 profile；同一个文件可包含多个文档，每个文档按条件激活并参与配置合并。

**Q52. `spring.config.location`、`spring.config.additional-location`、`spring.config.name` 有什么区别？**

标准答案：`spring.config.name` 修改配置基础文件名（默认 `application`）；`spring.config.location` 指定一个或多个位置并**替换**默认位置；`spring.config.additional-location` 在默认位置之外**追加**位置，追加位置优先级高于默认位置。它们都属于早期配置属性，必须通过环境变量、系统属性或命令行参数提供，不能写在它们要加载的配置文件里。若用目录要以其结尾 `/`；可用 `optional:` 前缀允许缺失。

追问：如果 `spring.config.location` 写了两个位置，顺序怎么影响覆盖？——位置按声明顺序处理，后面的位置优先级更高；逗号分隔的位置是不同位置组，若需要同级分组则用分号，分号两侧按同一组处理，profile 覆盖规则会不同，复杂场景要按官方 location group 规则理解并实测。

**Q53. 如果指定的配置位置不存在，会发生什么？**

标准答案：默认情况下，指定位置不存在会抛出 `ConfigDataLocationNotFoundException`，导致启动失败；可以使用 `optional:` 前缀标记该位置允许不存在。若希望忽略所有位置缺失错误继续启动，可以设置 `spring.config.on-not-found=ignore`，该属性需要通过默认属性或系统/环境变量提供。生产上是否允许缺失取决于配置是否关键，不能默认全部设为 optional。

追问：为什么默认要让缺失位置失败？——为了尽早暴露部署时配置路径写错、挂载卷缺失或文件名拼错等问题；静默忽略可能导致应用带着错误默认值启动，后续行为更危险。

**Q54. Profile 特定配置文件总是覆盖非 profile 配置吗？**

标准答案：在**同一位置**下，profile 特定文件覆盖非 profile 文件；但配置数据整体加载顺序是 jar 内基础配置、jar 内 profile 配置、jar 外基础配置、jar 外 profile 配置。所以 jar 外的基础配置会覆盖 jar 内的 profile 配置；只有 jar 外也有对应 profile 文件时，才覆盖 jar 外基础配置。本机实测中外部基础文件使 classpath 的 `application-prod.properties` 没有生效，外部 profile 文件存在后才覆盖为外部 profile 值。

追问：如何设计避免这种困惑？——明确区分「环境差异」与「部署覆盖」：基础默认在 jar 内，环境差异放 profile 文件，部署覆盖放外部同位置配置或环境变量/命令行；对打包产物做实际启动验证，不要只在开发环境推断。

**Q55. 没有激活任何 profile 时，`application-default` 会被加载吗？默认 profile 是什么？**

标准答案：默认 profile 名是 `default`；当没有显式激活任何 profile 时，`application-default.*` 会被视为 default profile 的 profile 特定配置参与加载。一旦显式激活了其他 profile（例如 `prod`），`application-default.*` 不再是默认兜底参与合并，除非显式把 `default` 也激活。因此不要把 `application-default` 当成「始终生效的第二份基础配置」。

追问：可以直接把公共配置长期放在 `application-default` 里吗？——不建议依赖这种隐式行为；公共基础配置放 `application.properties`，环境差异放明确的 profile 文件，语义更清晰。

**Q56. 同时激活多个 profile 时谁优先？`classpath:/cfg/;classpath:/ext/` 和逗号写法有什么区别？**

标准答案：多个 profile 激活时采用最后激活者优先，例如 `spring.profiles.active=prod,live`，`application-live.*` 覆盖 `application-prod.*`。`spring.config.location` 中逗号与分号表示不同分组：逗号分隔是依次处理的位置组，后面的位置整体覆盖前面；分号把位置放入同一 location group，同级处理。官方文档给出过 `/cfg/;` 与 `/cfg/,/ext/` 在多个 profile 场景下的覆盖顺序差异，复杂配置应避免歧义并实测。

追问：为什么分号会影响 profile 覆盖？——因为同一位置组内 profile 文件的覆盖规则与跨位置组的覆盖规则不同；如果写成不同位置组，前一个位置的所有 profile 文件都会先于后一个位置的基础文件被处理，结果可能和直觉不同。

**Q57. `spring.config.import` 的导入值优先级如何？支持哪些常见用法？**

标准答案：在一个配置文件中通过 `spring.config.import` 导入其他配置时，被导入内容的优先级高于导入它的文件；多个导入按声明顺序处理，后面的可覆盖前面的。支持 `optional:` 前缀让缺失位置不报错，支持 `configtree:` 把挂载目录树映射为配置属性（常用于密钥、ConfigMap 挂载），也支持文件导入。缺失普通导入默认启动失败，需要确认配置输入是否关键。

追问：`spring.config.import` 和 `spring.config.additional-location` 怎么选？——`additional-location` 是应用启动级别追加配置位置；`spring.config.import` 是在某个配置文件内部声明依赖的其他配置来源，适合模块化或把外部秘密文件显式引入。两者语义不同，不要混用造成覆盖顺序难以追踪。

## 8 自定义自动配置与测试

**Q58. 自己写一个 starter 的模块划分和命名约定是什么？**

标准答案：通常拆成两个模块：`<project>-spring-boot-autoconfigure` 放自动配置类、配置属性类、条件类和 imports 文件；`<project>-spring-boot-starter` 只放依赖声明，依赖 autoconfigure 模块与所需第三方库。第三方 starter 按官方建议不应以 `spring-boot` 开头，避免与官方命名空间冲突。这样拆分的价值是自动配置可独立复用、测试，starter 作为场景入口组合依赖。

追问：小项目只有一个模块可以省掉 autoconfigure 模块吗？——技术上可以自己打一个 jar 同时包含 starter 依赖与自动配置，但不利于复用和隔离，且容易违背官方约定；建议按约定拆分，或者在文档中说明例外。

**Q59. 如何写一个「类路径存在某类且容器没有用户 Bean 时才生效」的自动配置？**

标准答案：自动配置类加 `@AutoConfiguration`、`@ConditionalOnClass`（只引用能在类路径安全判断的类）、`@EnableConfigurationProperties`；默认 Bean 方法上加 `@ConditionalOnMissingBean` 并返回具体类型。示例：`@AutoConfiguration @ConditionalOnClass(DemoService.class) @EnableConfigurationProperties(DemoProperties.class)`，方法 `@Bean @ConditionalOnMissingBean DemoService defaultDemoService(DemoProperties properties)`。最后把自动配置类全限定名写入 imports 文件。

追问：为什么不直接在 `@Bean` 方法上写 `@ConditionalOnMissingBean(DefaultDemoService.class)`？——如果用户声明的是同一接口的其他实现，按具体实现类型判断就看不到，自动配置仍会注册默认实现导致冲突；按接口或具体返回类型设计条件要结合 API 契约，通常按公开接口类型更符合「用户提供同类型能力就退让」的语义。

**Q60. 为什么自动配置里要避免组件扫描？可选依赖条件为什么用嵌套配置类？**

标准答案：自动配置类必须通过 imports 文件加载，不应被组件扫描发现，否则可能与 imports 加载重复、或者在错误时机解析；官方要求自动配置类不要使用 `@ComponentScan`，需要额外配置时用 `@Import` 显式引入。对可选依赖，类级 `@ConditionalOnClass` 通常已安全，但若 `@Bean` 方法签名直接引用缺失类，JVM 可能解析方法签名触发类加载异常；用嵌套静态 `@Configuration(proxyBeanMethods = false)` 类把相关 Bean 隔离，外层用类名字符串条件保护，可以避免加载缺失类。

追问：嵌套配置类需要注册到 imports 文件吗？——不需要，它由外层自动配置类通过内部类解析纳入，只要外层条件通过并解析到它即可；imports 文件列的是顶层自动配置类全限定名。

**Q61. 如何用 `ApplicationContextRunner` 测试自定义自动配置？**

标准答案：创建 `ApplicationContextRunner` 并用 `withConfiguration(AutoConfigurations.of(YourAutoConfiguration.class))` 只加载目标自动配置；用 `withUserConfiguration(...)` 模拟用户配置、`withPropertyValues(...)` 模拟属性；在 `run(context -> ...)` 中断言 Bean 是否存在、类型、名称与数量。这样测试隔离、启动快，适合验证退让、属性和条件分支；Web 相关可用 `WebApplicationContextRunner` 或 `ReactiveWebApplicationContextRunner`。

追问：为什么不直接用 `@SpringBootTest` 测试自动配置？——`@SpringBootTest` 会启动整个应用与大量无关自动配置，反馈慢且结果受应用配置影响；`ApplicationContextRunner` 能聚焦单个自动配置，但最终仍需至少一个集成测试验证在真实依赖组合下可用。

**Q62. 如何让条件评估结果在测试输出中可见？**

标准答案：可以在 `ApplicationContextRunner` 上添加 `ConditionEvaluationReportLoggingListener.forLogLevel(...)`，把条件评估报告输出到日志；也可以直接从上下文获取 `ConditionEvaluationReport.get(beanFactory)` 后读取条件结果、排除项和无条件类，配合断言验证某个条件为何匹配或不匹配。测试中开启报告有助于快速定位「为什么默认 Bean 没注册」。

追问：生产环境也能这样看吗？——生产上通常通过启动参数 `--debug` 或日志级别开启条件评估报告，若引入 Actuator 还可通过条件评估端点查看；但要评估日志量，避免大应用启动日志过多。

**Q63. 测试自动配置时有哪些容易忽略的边界？**

标准答案：要分别覆盖「条件满足、条件不满足、用户自定义覆盖、属性开关、排除」等分支，而不是只测 happy path；要验证 `@ConditionalOnMissingBean` 是按期望类型匹配，防止接口过宽导致误退让；还要测试配置属性绑定与校验失败场景。官方文档还指出 `ApplicationContextRunner` 在 GraalVM native image 场景不可用，native 测试应改走兼容方式。最后，单元级 runner 测试不能替代一次真实应用启动测试，后者能验证依赖打包、imports 资源是否进入制品。

追问：为什么 imports 文件在 runner 测试中可能测不到类路径资源打包问题？——如果测试直接引用自动配置类并 `AutoConfigurations.of(...)` 注册，就绕过了 imports 文件加载路径；需要单独测试 imports 文件是否存在，或者在真实应用/打包制品中验证自动配置能通过类路径发现。

## 9 诊断与综合场景

**Q64. 如何排查「某个自动配置明明引入了却没生效」？**

标准答案：按链路排查：先用依赖树确认 starter 与对应功能模块是否在类路径；确认模块里的 `AutoConfiguration.imports` 是否打进了制品；检查是否被注解或属性排除；查看条件评估报告，确认是类路径、Bean 定义、属性、Web 类型还是其他条件不满足；再检查配置属性来源与最终值。对于 Boot 4，还要意识到自动配置分散在各功能模块，不要只查核心 `spring-boot-autoconfigure`。

追问：条件报告显示 `OnBeanCondition=false` 但用户没定义过那个 Bean，可能是什么原因？——可能是其他自动配置或框架注册了兼容类型 Bean，也可能是较早解析的用户配置或 `@Bean` 方法注册了同类型；需要结合报告中的当前条件结果与 Bean 定义来源检查，不要只看表面名字。

**Q65. `ConditionEvaluationReport` 提供哪些信息？怎么用？**

标准答案：`ConditionEvaluationReport.get(beanFactory)` 返回条件评估报告，常用 API 包括 `getConditionAndOutcomesBySource()`（按配置类或 Bean 方法查看条件结果与原因）、`getExclusions()`（被排除的自动配置）、`getUnconditionalClasses()`（无条件自动配置）。在测试中可断言报告内容，在生产中可用 `--debug` 输出到日志，或通过 Actuator 条件评估端点查看。它能解释「为什么默认 Bean 没进来/为什么某个自动配置被排除」。

追问：为什么 `spring.autoconfigure.exclude` 排除了类，报告中可能看不到该类的条件结果？——类在候选过滤/排除阶段就被移除，不再进入后续配置类解析，所以它不会像被完整评估那样出现在条件来源里；排除项可在报告的 exclusions 或启动信息中确认。

**Q66. 排除自动配置后，为什么相关的 `@ConfigurationProperties` Bean 也没了？**

标准答案：因为常见的自动配置写法是在自动配置类上添加 `@EnableConfigurationProperties(SomeProperties.class)`，配置属性 Bean 的注册属于该自动配置类的导入结果；排除自动配置类等于整个类不被解析，配置属性 Bean 也就不会被注册。这不是配置属性绑定失效，而是注册它的入口被移除了。如果希望配置类独立存在，需要另行用 `@Bean` 或独立配置启用，并评估是否仍需要把其生命周期与自动配置绑定。

追问：那用户自己加 `@Component` 在配置属性类上会怎样？——配置属性类可能被组件扫描单独注册，即使自动配置被排除仍然存在，但这会造成生命周期与自动配置解耦，容易产生「能力被关闭但配置 Bean 仍在」的不一致；自动配置内部通常应避免这种写法。

**Q67. 为什么说 `@ConditionalOnMissingBean` 的类型选择很重要？**

标准答案：它默认按 `@Bean` 方法的返回类型（或显式 `value`）判断容器中已有 Bean 定义；返回类型写得太宽（例如总是返回 `Object` 或用过于通用的接口），条件可能因为任何实现类型的存在而退让，或者相反在用户注册其他实现时判断不准确，导致默认 Bean 仍注册并产生多个候选。应该按公开 API 的契约选接口类型，并尽量让返回类型包含完整的泛型信息；必要时使用 `name`、`annotation`、`ignored` 等属性缩小条件范围。

追问：如果自动配置的默认实现本身是私有类，条件该写什么？——条件通常写对外接口或抽象类型，而不是私有实现类，因为用户覆盖时提供的是接口实现；私有实现类名不应成为自动配置的公开契约。

**Q68. 什么情况下应该用 `@ConditionalOnProperty` 而不是拆分多个自动配置类？**

标准答案：如果一个功能只是通过一个开关启用/禁用，使用自动配置类上的 `@ConditionalOnProperty`（或 `@ConditionalOnBooleanProperty`）最直接，条件报告也清晰；只有当两种模式对应不同的依赖、不同的基础设施 Bean，且可能各自被用户独立替换时，才值得拆成多个自动配置类或嵌套配置类。不要为了一个小开关创建过多配置类，也不要把互斥的大块逻辑都塞在一个条件注解里。

追问：属性开关默认开启还是关闭怎么选？——按功能的安全性与兼容性决定：默认关闭避免意外启用外部依赖或开销，默认开启适合向后兼容的已有默认能力；需要明确文档说明 `matchIfMissing` 的语义，避免显式设为 `false` 时被误认为还能兜底。

**Q69. Spring Boot 4 相比旧版本，在自动装配相关方面有哪些需要特别注意的变化？**

标准答案：至少注意三点：第一，自动配置候选和注册机制从 2.7 起已改用 `AutoConfiguration.imports`，`spring.factories` 不再是自动配置候选入口；第二，Boot 4 按功能模块拆分自动配置，核心 `spring-boot-autoconfigure` 只保留核心候选，Web 等自动配置在各自模块中，排查类路径与 jar 时要看对应模块；第三，starter 名称有变化，4.2 中 `spring-boot-starter-web` 已不推荐，应使用 `spring-boot-starter-webmvc`。另外系统需求也提升了（Boot 4.2 要求 Java 17+、Spring Framework 7.1.0+）。

追问：这些变化对已有项目升级的最大风险是什么？——依赖树里的旧 starter 或旧配置类名可能导致模块缺失、排除失效或重复依赖；升级前应先做依赖树对照，检查 imports 资源与配置迁移，并用条件报告验证自动配置结果。

**Q70. 设计一个面向公司内部库的自动配置：要求可选依赖存在才启用、默认关闭由属性开启、用户可自定义 Bean 覆盖，并说明验证方案。**

标准答案：模块拆成 `acme-client-spring-boot-autoconfigure` 和 `acme-client-spring-boot-starter`。自动配置类使用 `@AutoConfiguration`、`@ConditionalOnClass(name = "com.acme.client.AcmeClient")`、`@ConditionalOnProperty(prefix = "acme.client", name = "enabled", havingValue = "true", matchIfMissing = false)`、`@EnableConfigurationProperties(AcmeClientProperties.class)`；默认 `AcmeClient` Bean 上加 `@ConditionalOnMissingBean`，返回具体类型，构造参数用配置属性对象。可选用嵌套静态配置类隔离可选类签名。把自动配置全限定名写入 imports 文件，starter 只依赖 autoconfigure 模块与 client 库。验证方案：用 `ApplicationContextRunner` 测无类路径、属性关闭、属性开启、用户自定义 Bean 四种分支，加载 `ConditionEvaluationReportLoggingListener` 查看条件结果；再写一个真实应用继承 starter 做一次启动测试，确认 imports 文件打包、属性绑定与覆盖行为正常，并测试 native image（若项目支持）下不依赖 runner 的集成路径。

追问：如果用户同时设置 `acme.client.enabled=true` 并提供了自定义 `AcmeClient` Bean，会发生什么？——自动配置类整体条件通过，但默认 Bean 方法上的 `@ConditionalOnMissingBean` 看到用户 Bean 后退让，容器中保留用户实现；这正是「属性开启功能、用户 Bean 决定实现」的分层设计。若用户只提供 Bean 但没有开启属性，则自动配置类整体不生效，用户 Bean 仍可由用户自己的配置注册，语义清晰。

## 实战复盘

> 本段由本人在真实面试后补充：记录被问到的题目、当时答不上来的点、以及需要回到学习笔记补强的位置。

（暂无。）
