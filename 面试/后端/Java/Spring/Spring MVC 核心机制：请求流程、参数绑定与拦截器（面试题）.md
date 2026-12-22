---
uid: 2026-12-22-0008
title: Spring MVC 核心机制：请求流程、参数绑定与拦截器（面试题）
type: interview
domain: 面试
stack: springmvc
topic: SpringMVC/核心机制
status: seed
created: 2026-12-22
updated: 2026-12-22
source:
  - 用户指派：根据学习笔记《Spring MVC 核心机制：请求流程、参数绑定与拦截器》（后端/Java/Spring/）生成面试题与标准答案，按 AGENTS.md §2.3 通道一、§3.5 目录镜像规则产出
  - https://docs.spring.io/spring-framework/reference/web/webmvc.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/special-bean-types.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/sequence.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/arguments.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/return-types.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-validation.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-initbinder.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-advice.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-data-binding.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-rest-exceptions.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-async.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/handlermapping-interceptor.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/filters.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc-versioning.html
  - https://docs.spring.io/spring-boot/reference/web/servlet.html
  - https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-Versions
  - https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-7.0-Release-Notes
  - https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-7.1-Release-Notes
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/module/spring-boot-webmvc/src/main/java/org/springframework/boot/webmvc/autoconfigure/WebMvcAutoConfiguration.java
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/module/spring-boot-webmvc/src/main/java/org/springframework/boot/webmvc/autoconfigure/DispatcherServletAutoConfiguration.java
related:
  - "[[Spring MVC 核心机制：请求流程、参数绑定与拦截器]]"
  - "[[Spring 核心机制：IoC、AOP 与事务]]"
  - "[[Spring Boot 自动装配：约定、条件与配置优先级]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Spring MVC 核心机制：请求流程、参数绑定与拦截器]]"
tags:
  - domain/面试
  - stack/springmvc
  - type/interview
  - status/seed
---

# Spring MVC 核心机制：请求流程、参数绑定与拦截器（面试题）

配套学习笔记：[[Spring MVC 核心机制：请求流程、参数绑定与拦截器]]（covers 关系：本篇 → 学习笔记）。

使用方式：先脱稿回答，再对照标准答案；涉及版本差异的题目，先说清自己答的是哪个版本（本篇以 Spring Framework 7.1.1 / Spring Boot 4.2.1 为基准，5.x/6.x 旧行为会单独说明）。题目按学习笔记章节组织，追问用于模拟连环深入。「实战复盘」段由本人在真实面试后补充。

## 1 架构定位与版本基准

**Q1. Spring MVC 的本质是什么？它和 Servlet 是什么关系？**

标准答案：Spring MVC 是建立在 Servlet 规范之上的 Web 框架，核心前端控制器是 `DispatcherServlet`。它本身不实现 HTTP 协议解析，也不替代 Servlet 容器；Tomcat 等容器负责解析 HTTP、管理 Servlet 与 Filter 生命周期，Spring MVC 在其上提供请求映射、参数绑定、校验、返回值处理、消息转换、视图解析、拦截器、异常处理与异步支持。`DispatcherServlet` 继承 `HttpServlet`，是一个真正的 Servlet，它在 `service`/`doDispatch` 中把请求委托给 `HandlerMapping`、`HandlerAdapter`、`ViewResolver`、`HandlerExceptionResolver` 等特殊 Bean。

追问：为什么说理解 Servlet 约束对 Spring MVC 排错很重要？——请求体能否重复读、Filter 是否映射了 `ASYNC`/`ERROR` 派发、异步超时、错误页如何派发等，都是容器与 Servlet API 层的约束；MVC 的很多“奇怪现象”根因在容器层，而不是注解本身。

**Q2. Spring Framework 7.x 的版本基线是什么？与 6.x、5.x 的核心差别有哪些？**

标准答案：Spring Framework 7.x 是当前生产主线，要求 JDK 17–25+（完整测试 LTS 为 17、21、25，生产推荐 JDK 25+），使用 Jakarta EE 11–12 基线（`jakarta` 命名空间，EE 11 基线为 Servlet 6.1、JPA 3.2、Bean Validation 3.1），并对 EE 12 提供早期支持。6.2 是第六代最后特性分支，JDK 17–25、Jakarta EE 9–10（Servlet 6.0 等），开源支持到 2026-06。5.3 是第五代最后分支，JDK 8–21、Java EE 7–8、`javax` 命名空间，开源支持已于 2024-08 结束。

追问：Spring Boot 4.2.1 的基线是什么？——Boot 4.2.1 要求 Java 17+，其 BOM 锁定 Spring Framework 7.1.1、Jackson 3.1.9（`tools.jackson`）、Jakarta Servlet 6.1.0、Hibernate Validator 9.1.6.Final、Tomcat 11.0.30 等；Boot 4.2 系列要求 Spring Framework 7.1.0+。

**Q3. Spring MVC 与 Spring WebFlux 的核心区别是什么？**

标准答案：两者共享注解与编程模型，但执行模型不同。Spring MVC 运行在 Servlet 容器上，通常一个请求由一个容器线程处理；支持传统阻塞式编程模型，异步返回值（`DeferredResult`、`Callable`、反应式返回值）通过 Servlet async 释放容器线程，但单次写响应仍是阻塞的。WebFlux 基于 Reactor 与事件循环，使用非阻塞 IO，控制器参数与返回值原生支持 `Mono`/`Flux`。MVC 不支持异步或反应式控制器参数，也不支持异步/反应式模型属性，WebFlux 支持。

追问：什么场景应该继续选 Spring MVC？——依赖栈以阻塞为主（JDBC、阻塞式 ORM、JSP/Thymeleaf、大量 Servlet Filter/第三方库），团队更熟悉阻塞调优，或系统瓶颈不在 IO 并发；只有在全链路非阻塞、高并发 IO、流式网关等场景才更值得考虑 WebFlux。

**Q4. Spring MVC 中“特殊 Bean”是什么？7.1 的列表与旧资料有哪些差异？**

标准答案：特殊 Bean 是 `DispatcherServlet` 按类型探测并委托工作的框架契约 Bean，用于屏蔽请求分发的各个可变环节。Spring Framework 7.1 列出的包括 `HandlerMapping`、`HandlerAdapter`、`HandlerExceptionResolver`、`ViewResolver`、`LocaleResolver`/`LocaleContextResolver`、`MultipartResolver`、`FlashMapManager`。旧资料常列的 `ThemeResolver` 已不在列表中，因为 Spring Framework 7.0 移除了 `Theme` 支持。`RequestToViewNameTranslator` 仍用于无显式视图名时的默认视图名转换，但不在 7.1 的特殊 Bean 表里。

追问：`HandlerMapping` 的主要实现有哪些？——注解控制器用 `RequestMappingHandlerMapping`，显式 URL 注册用 `SimpleUrlHandlerMapping`；Spring Boot 还会注册静态资源、欢迎页等 `HandlerMapping`，所以实际存在多个 `HandlerMapping`，按 order 组成候选链。

**Q5. 为什么说 Spring MVC 的请求处理是“管线式”的而不是单一职责对象？**

标准答案：从请求进入到响应写出，经过容器 Filter、`DispatcherServlet`、`HandlerMapping`、拦截器、`HandlerAdapter`、参数解析器、数据绑定器、校验器、`HttpMessageConverter`、`ViewResolver`、`HandlerExceptionResolver` 等多个可替换组件。`DispatcherServlet` 本身只负责编排流程和异常兜底，具体映射、调用与渲染都委托给契约 Bean；这让每一环都能被替换或扩展，但也意味着排错时必须定位问题发生在管线的哪一环。

追问：这个设计带来什么代价？——组件多、默认配置多、版本间演进容易产生旧资料与新行为不一致；例如 `postHandle` 的提交时机、尾斜杠匹配、两层校验的异常类型，都必须结合具体版本与所处管线段理解。

**Q6. 7.0 移除或改变了哪些与 MVC 强相关的 API？**

标准答案：7.0 移除了 `trailingSlashMatch` 与 `PathPatternParser#matchOptionalTrailingSeparator`；移除了 `favorPathExtension`、`ignoreUnknownPathExtensions` 及底层路径扩展内容协商策略；移除 `Theme` 支持；`PathMatcher` 在 Spring MVC 中 deprecated；`<mvc:*>` XML 命名空间 deprecated 但没有移除计划；`HandlerMappingIntrospector` SPI deprecated（7.1 移除）。另外 7.0 还移除了 `ListenableFuture`（以 `CompletableFuture` 替代）等通用 API。

追问：这些变化对升级项目意味着什么？——依赖尾斜杠兼容或路径扩展内容协商的老路由需要改造（`UrlHandlerFilter`、查询参数或 `Accept`）；使用 XML `<mvc:*>` 的配置需要规划迁移；拦截器、Spring Security CORS 相关代码要检查 7.1 `HandlerMappingIntrospector` 移除后的影响。

## 2 DispatcherServlet 与 Spring Boot 集成

**Q7. DispatcherServlet 在 Spring Boot 中是如何注册的？默认 Bean 名是什么？**

标准答案：由 `DispatcherServletAutoConfiguration` 自动注册。默认 Bean 名为 `dispatcherServlet`（`DEFAULT_DISPATCHER_SERVLET_BEAN_NAME`）与 `dispatcherServletRegistration`（`DEFAULT_DISPATCHER_SERVLET_REGISTRATION_BEAN_NAME`）。注册映射路径来自 `spring.mvc.servlet.path`，默认 `/`；`loadOnStartup` 默认 `-1`，即懒加载，可通过 `spring.mvc.servlet.load-on-startup` 调整。若上下文存在 `MultipartConfigElement`，会挂到注册 Bean 上。

追问：如果应用声明了一个叫 `myMultipartResolver` 的 `MultipartResolver` Bean，会发生什么？——Boot 自动配置检测到存在 `MultipartResolver` Bean 但没有名为 `multipartResolver` 的 Bean 时，会把该 Bean 重命名为 `multipartResolver`，因为 `DispatcherServlet` 按固定名称查找 multipart 解析器。

**Q8. `spring.mvc.servlet.path` 为什么在 PathPattern 时代不推荐配置？**

标准答案：Spring Boot 文档明确说明 `spring.mvc.servlet.path` 配置的 Servlet 路径前缀与 `PathPatternParser` 不兼容；Spring Framework 6.0 起默认使用 `PathPatternParser`，Boot 4.2.0 起 `spring.mvc.pathmatch.matching-strategy` 也已 deprecated for removal（不再可配置匹配策略）。因此新应用应保持默认 `/`，需要全局前缀时在网关或 `server.servlet.context-path` 层处理，不要在 Servlet 映射层改变路径前缀。

追问：旧项目配置了 `spring.mvc.servlet.path=/api` 如何迁移？——可把前缀移到 `server.servlet.context-path` 或网关路径重写，或者显式接受回归 `AntPathMatcher` 的代价（但已 deprecated，不推荐）；更好的做法是排查路由重新评估是否真需要 Servlet 映射前缀。

**Q9. `WebApplicationContext` 在 DispatcherServlet 中起什么作用？Boot 默认是父子上下文吗？**

标准答案：`DispatcherServlet` 初始化时会查找或创建 `WebApplicationContext`，把 Web 层 Bean（控制器、`HandlerMapping`、`HandlerAdapter`、`ViewResolver`、`HandlerExceptionResolver`、`MultipartResolver` 等）放在其中，并把当前上下文绑定到 `ServletContext` 与请求属性 `DispatcherServlet.WEB_APPLICATION_CONTEXT_ATTRIBUTE`，`RequestContextUtils` 据此让业务代码访问 Web 上下文。传统 WAR 部署通常是父子结构：`ContextLoaderListener` 创建根上下文放业务 Bean，`DispatcherServlet` 创建子上下文放 Web Bean。Spring Boot 默认只创建一个 `ServletWebServerApplicationContext`，`DispatcherServlet` 直接使用它。

追问：父子上下文划分有什么注意事项？——子上下文能看到父上下文的 Bean，父上下文看不到子上下文的 Bean；如果 `HandlerExceptionResolver`、MVC 配置 Bean 放错层级，会出现“找不到 Bean”或“拦截器不生效”的问题。Boot 场景下通常不需要手动分父子上下文，除非要把 Web 层 Bean 隔离出来。

**Q10. `@EnableWebMvc` 与 Spring Boot 的 MVC 自动配置是什么关系？**

标准答案：`@EnableWebMvc` 导入 `DelegatingWebMvcConfiguration`，它继承自 `WebMvcConfigurationSupport`；Boot 的 `WebMvcAutoConfiguration` 带有 `@ConditionalOnMissingBean(WebMvcConfigurationSupport.class)`，因此一旦加了 `@EnableWebMvc`，Boot 的 MVC 自动配置就整体退让。结果是静态资源映射、欢迎页、消息转换器默认配置、`ContentNegotiatingViewResolver`、格式化转换等 Boot 默认能力不再自动提供，需要自己补齐。

追问：什么时候需要加 `@EnableWebMvc`？——只有确实想完全接管 Spring MVC 配置、不需要 Boot 默认 MVC 配置时；绝大多数项目应只声明 `WebMvcConfigurer` Bean 而不加 `@EnableWebMvc`。

**Q11. 想定制 MVC，`WebMvcConfigurer` 与 `WebMvcRegistrations` 应该怎么选？**

标准答案：保留 Boot 自动配置并增加定制，使用 `WebMvcConfigurer`（例如拦截器、格式化器、消息转换器、资源处理器、异步支持、内容协商、Problem Details、API 版本配置），不要加 `@EnableWebMvc`。如果要替换 `RequestMappingHandlerMapping`、`RequestMappingHandlerAdapter`、`ExceptionHandlerExceptionResolver` 这三个核心组件的创建逻辑，同时仍保留 Boot 的其余配置，则声明 `WebMvcRegistrations` Bean；它只覆盖这三个组件，其他自动配置继续生效。完全接管则用 `@EnableWebMvc` 或直接继承 `DelegatingWebMvcConfiguration`。

追问：直接声明一个自定义的 `RequestMappingHandlerAdapter` Bean 有什么问题？——可能与 Boot 自动配置或 MVC 初始化流程重复/冲突，导致组件配置不完整或初始化顺序不确定；`WebMvcRegistrations` 由 Boot 在正确位置调用，保证后续仍按 MVC 流程初始化并接受 `WebMvcConfigurer` 的参与。

**Q12. Spring Boot 的 `WebMvcAutoConfiguration` 生效条件有哪些？为什么说“条件报告”能帮你判断它是否生效？**

标准答案：关键条件是 Servlet Web 应用、类路径存在 `Servlet`/`DispatcherServlet`/`WebMvcConfigurer`，并且容器中不存在 `WebMvcConfigurationSupport` Bean。它还会在若干子配置上按 `@ConditionalOnBean`、`@ConditionalOnMissingBean`、`@ConditionalOnProperty` 等条件注册视图解析器、静态资源、欢迎页、Problem Details、API 版本等。条件报告会列出每个自动配置类匹配 / 未匹配及原因，直接告诉你是缺类、缺 Bean、属性关闭，还是被 `WebMvcConfigurationSupport` 退让。

追问：为什么加了 `@EnableWebMvc` 后很难从日志里看出静态资源配置消失？——因为 `WebMvcAutoConfiguration` 整体未匹配，相关子配置根本没有参与条件评估；查看条件报告中 `WebMvcAutoConfiguration` 的 negative match 原因（`@ConditionalOnMissingBean` 发现 `WebMvcConfigurationSupport`）即可定位。

**Q13. Spring Boot 默认注册了哪些与 MVC 相关的 Filter？各自开关是什么？**

标准答案：在 `WebMvcAutoConfiguration` 中，`FormContentFilter` 由 `spring.mvc.formcontent.filter.enabled` 控制，默认 `true`（`matchIfMissing = true`）；`HiddenHttpMethodFilter` 由 `spring.mvc.hiddenmethod.filter.enabled` 控制，默认不开启；`RequestContextFilter` 在容器缺少时按需注册。容器的 Filter 链还可能有 Spring Security、CORS、`ForwardedHeaderFilter`、`ShallowEtagHeaderFilter` 等，它们不是默认全部自动注册的，需要应用自己声明或通过 Boot 属性启用。

追问：`FormContentFilter` 解决什么问题？——它让 `PUT`/`PATCH`/`DELETE` 请求的 `application/x-www-form-urlencoded` 表单数据可以通过 `getParameter*` 读取；默认 Servlet 规范只保证 POST 表单体的这种读取，其他方法需要包装请求。

## 3 请求处理主流程与组件分工

**Q14. 请完整描述一次 Spring MVC 同步请求的处理流程。**

标准答案：请求进入 `DispatcherServlet` 后：查找当前 `WebApplicationContext` 并绑定到请求属性；解析 `Locale`；若是 multipart 请求则包装为 `MultipartHttpServletRequest`；遍历 `HandlerMapping` 找到 `HandlerExecutionChain`（handler + 拦截器链）；根据 handler 找到 `HandlerAdapter`；执行拦截器 `preHandle`（正序，任一返回 `false` 则中止并逆序触发已完成拦截器的 `afterCompletion`）；调用 `HandlerAdapter#handle`，内部完成参数解析、数据绑定、校验、控制器方法调用与返回值处理；返回 `ModelAndView` 时在 `DispatcherServlet` 中渲染视图；执行 `postHandle`（逆序）、视图渲染、`afterCompletion`（逆序）。任何阶段异常交给 `HandlerExceptionResolver` 链，必要时由容器 `ERROR` 派发到错误页。

追问：如果 `preHandle` 返回 `false`，`postHandle` 和 `afterCompletion` 怎么执行？——`postHandle` 不会执行（因为 handler 未成功调用），但已经成功执行过 `preHandle` 的拦截器会按逆序执行 `afterCompletion`，用于释放它们在 `preHandle` 中申请的资源。

**Q15. DispatcherServlet 找不到 handler 时会发生什么？Boot 下为什么常见的是 `NoResourceFoundException`？**

标准答案：找不到任何 `HandlerMapping` 能返回 handler 时，Spring Framework 6.1 起 `throwExceptionIfNoHandlerFound` 默认为 `true`（该属性已 deprecated），会抛 `NoHandlerFoundException`；如果启用了默认 Servlet 处理，未解析的请求可能被转发给容器默认 Servlet，此时不一定抛 404。Spring Boot 默认注册了映射 `/**` 的静态资源 `ResourceHttpRequestHandler`，所以 `HandlerMapping` 通常能找到 handler；当资源不存在时，由 `ResourceHttpRequestHandler` 抛 `NoResourceFoundException`，最终返回 404。

追问：怎样让 Boot 在未匹配控制器时抛 `NoHandlerFoundException`？——关闭静态资源映射（`spring.web.resources.add-mappings=false`）或把 `spring.mvc.static-path-pattern` 收窄为具体前缀（如 `/resources/**`），使未匹配请求确实找不到 handler；之后由异常处理逻辑统一转换 404。

**Q16. `HandlerMapping` 与 `HandlerAdapter` 为什么分开？各自负责什么？**

标准答案：`HandlerMapping` 负责“找谁处理”，返回 `HandlerExecutionChain`（handler 对象 + 拦截器列表），它不关心 handler 如何被调用；`HandlerAdapter` 负责“怎么调用”，屏蔽不同类型处理器的调用细节。注解控制器由 `RequestMappingHandlerAdapter` 适配，内部使用参数解析器与返回值处理器；函数式端点、Servlet、其他 handler 类型各有适配器。`DispatcherServlet` 因此不需要知道 handler 是注解方法还是其他对象。

追问：`HandlerAdapter` 如何支持自定义 handler 类型？——注册自己的 `HandlerAdapter` 实现，使其 `supports(handler)` 返回 `true`，并在 `handle` 中完成调用；配合自己的 `HandlerMapping` 即可扩展新的处理器模型。Spring MVC 的函数式端点（WebMvc.fn）就是基于 `RouterFunction` 与对应适配机制实现的。

**Q17. 解析器链中返回 `ModelAndView`、空 `ModelAndView` 与 `null` 分别代表什么？**

标准答案：`HandlerExceptionResolver#resolveException` 返回 `ModelAndView` 表示异常已处理且需要渲染该视图；返回空 `ModelAndView`（无视图）表示已处理且无需渲染（例如响应已写出、已设置错误状态，或不应再转错误页）；返回 `null` 表示当前解析器未处理，继续下一个解析器。若所有解析器都返回 `null`，异常会向容器传播，可能触发容器 `ERROR` 派发。

追问：为什么 `ModelAndView` 为空时不该再写响应？——因为解析器可能已经设置状态码或提交响应，再写会冲突；`DefaultHandlerExceptionResolver` 等框架解析器就是通过直接设置响应状态并返回空 `ModelAndView` 来表示“已处理，不要再渲染”。

**Q18. `DispatcherServlet.doDispatch` 如何处理 `ModelAndView` 渲染与 `@ResponseBody` 的关系？**

标准答案：`HandlerAdapter#handle` 返回的 `ModelAndView` 可能为 `null`（例如 `@ResponseBody` 响应已在 HandlerAdapter 内写出），此时 `DispatcherServlet` 不会再渲染视图；返回非空 `ModelAndView` 时，`DispatcherServlet` 在 `postHandle` 之后调用视图解析与渲染流程。对 `@RestController` 或 `@ResponseBody` 方法，`RequestResponseBodyMethodProcessor` 已经通过 `HttpMessageConverter` 写了响应，所以 `ModelAndView` 为空，视图解析器不会参与。

追问：如果控制器方法返回 `String`，什么时候是视图名，什么时候是响应体？——在 `@Controller` 中默认是视图名（除非类或方法有 `@ResponseBody`）；在 `@RestController` 或 `@ResponseBody` 方法中是响应体字符串，由 `StringHttpMessageConverter` 写出，默认 `text/plain`、UTF-8。

**Q19. 拦截器链与异常处理如何交互？`postHandle` 抛出异常会怎样？**

标准答案：`postHandle` 是在 handler 正常执行后、视图渲染前调用的；如果 `postHandle` 抛出异常，会进入 `HandlerExceptionResolver` 链，且后续还未执行的 `postHandle` 不再执行；已经成功执行过 `preHandle` 的拦截器仍会在最终执行 `afterCompletion`。`afterCompletion` 自身抛出的异常不会改变已经确定的响应，通常只记录日志。

追问：为什么建议 `afterCompletion` 里不要再抛业务异常？——此时响应可能已提交，抛异常也无法再改变响应，只会污染日志或破坏清理逻辑；`afterCompletion` 应只做安全清理（关闭资源、清理 `ThreadLocal`），并记录清理异常。

**Q20. Spring MVC 中 `LocaleResolver` 的作用是什么？Boot 默认是什么？**

标准答案：`LocaleResolver` 从请求中解析客户端 Locale；`LocaleContextResolver` 进一步解析时区等上下文。它影响视图国际化、`MessageSource` 消息解析、格式化等。Spring Boot 默认使用 `AcceptHeaderLocaleResolver`，即根据 `Accept-Language` 解析；若配置 `spring.web.locale-resolver=fixed`，则使用固定 Locale（来自 `spring.web.locale`）。应用也可自定义 `LocaleResolver` Bean 覆盖默认。

追问：`LocaleContextResolver` 与 `LocaleResolver` 有什么区别？——前者提供 `LocaleContext`，除 Locale 外还包含时区（`TimeZone`）；需要时区敏感渲染或国际化的场景可使用 `AcceptHeaderLocaleContextResolver` 等实现。

## 4 路径匹配与请求映射

**Q21. `PathPatternParser` 相比 `AntPathMatcher` 有什么优势？从哪个版本成为默认？**

标准答案：`AntPathMatcher` 在字符串路径上匹配，需要先把整个 `requestURI` 解码成查找路径；编码的保留字符（如 `%2F`、`%3B`）解码后可能改变路径结构，带来安全风险，`servletPath`/`pathInfo` 在不同容器上的规范化也不一致。`PathPatternParser` 把模式和请求路径都逐段解析（`PathPattern` 匹配 `RequestPath`/`PathContainer`），每段单独解码与校验，不改变段结构，并支持 Servlet 前缀映射等场景。它自 5.3 可用，6.0 起成为默认；Spring Framework 7.0 中 MVC 的 `PathMatcher` 已 deprecated。

追问：`PathPatternParser` 与 `PathMatcher` 能共存吗？——6.x 可通过配置选择 `AntPathMatcher`；但 7.x 方向是淘汰 `PathMatcher`，Boot 4.2.0 起匹配策略属性也已 deprecated for removal，新代码不应依赖旧匹配器。

**Q22. PathPattern 支持哪些通配符语法？`**` 有哪些限制？**

标准答案：字面量精确匹配；`?` 匹配一个字符；`*` 匹配路径段内 0 个或多个字符；`**` 匹配 0 个或多个路径段；`{name}` 捕获一个路径段；`{name:regex}` 用正则约束一个路径段；`{*path}` 捕获剩余多段路径。限制是每个模式最多一个 `**` 或 `{*path}`，且 `**` 只能出现在模式开头或结尾；`/resources/**/file.png` 这类中部使用非法。`/**/info` 是合法的开头多段匹配，可匹配 `/info`、`/spring/info` 等；Spring Framework 7.0 增强了开头多段匹配，`/**/pages/index.html` 也可用。

追问：`{*path}` 捕获的值包含前导斜杠吗？——`/resources/{*file}` 匹配 `/resources/images/a.png` 时，变量 `file` 的值是 `/images/a.png`（包含剩余路径开头的斜杠）。

**Q23. URI 变量支持哪些特殊写法？有哪些注意事项？**

标准答案：支持启动时占位符 `${...}` 和 SpEL 表达式 `#{...}`；XML 配置还能看到 `{varName}` 形式的正则约束如 `{id:[0-9]+}`。编译时开启 `-parameters`（Spring Boot 构建插件默认开启）可在 `@PathVariable` 中省略参数名，否则必须显式写 `@PathVariable("id")`。变量值会自动做类型转换，失败抛 `TypeMismatchException`。

追问：SpEL 写在路径映射里有什么风险？——SpEL 求值有成本，且 7.0.8 起默认最多 10,000 次操作，超过会抛异常；路径映射中的 SpEL 应由开发者控制，不能拼接用户输入形成表达式，避免注入与性能问题。

**Q24. 多个模式同时匹配一个请求时，Spring 如何决定用哪个？**

标准答案：使用 `PathPattern.SPECIFICITY_COMPARATOR`：每个 URI 变量记 1 分，单段通配符（`*`、`?`）记 1 分，双通配符（`**`、`{*path}`）记 2 分，分数越低越具体；同分时模式更长更具体；同长度时 URI 变量数量多于通配符数量的更具体；默认的 `/**` 兜底永远最后；带 `**` 的模式不如不带 `**` 的具体模式。正则约束不会提升 URI 变量的特异性分数，因此同一路径同时写 `{id}` 与 `{id:\\d+}` 会被判为 ambiguous。

追问：`/items/new` 与 `/items/{id}` 同时存在时，`/items/new` 走哪个？——字面量模式 `/items/new` 更具体，优先匹配；本机实测 `GET /items/new` 进入字面量 handler，`GET /items/42` 进入变量 handler。

**Q25. `@RequestMapping` 的 `params`、`headers` 条件支持哪些表达式？**

标准答案：`params` 支持三种形式：`myParam`（参数必须存在）、`!myParam`（参数必须不存在）、`myParam=myValue`（参数值必须等于）；`headers` 支持同样的存在/缺失/相等语义，例如 `myHeader=myValue`。这些条件按路径与方法组合参与匹配。路径匹配但参数条件不满足时，Spring 抛 `UnsatisfiedServletRequestParameterException`（默认 400），例如 `params="mode=fast"` 在缺少参数时返回 400；路径本身不匹配才是 404。方法命中后缺少 `@RequestParam(required=true)` 也返回 400，但异常是 `MissingServletRequestParameterException`。

追问：`params="mode=fast"` 条件失败与 `@RequestParam("mode")` 缺失的异常有什么区别？——前者在映射匹配阶段抛 `UnsatisfiedServletRequestParameterException`，表示没有满足条件的目标映射；后者在方法选中后的参数解析阶段抛 `MissingServletRequestParameterException`。两者都是 400，但异常类型、排查位置与错误消息不同。

**Q26. `consumes` 与 `produces` 的类级和方法级条件是如何组合的？**

标准答案：`consumes`/`produces` 在类级声明时，方法级声明是**覆盖**而不是扩展：类上写了 `consumes = "application/json"`，方法上写 `produces = "text/plain"` 只影响对应维度，但方法上重写 `consumes` 会覆盖类级值，而不是合并成“同时满足”。两者都支持否定表达式（如 `!text/plain`）。当请求的 `Content-Type` 不满足 `consumes` 时返回 415；当客户端 `Accept` 或不支持的响应类型导致无法生成表示时返回 406（`produces` 条件不匹配也可能导致找不到映射或 406，取决于阶段与匹配情况）。

追问：`produces` 条件不匹配时一定返回 406 吗？——不一定：若在映射阶段没有匹配的映射，可能是 404；若映射存在但内容协商无法生成可接受的表示，则抛 `HttpMediaTypeNotAcceptableException`（406）。排查时要区分请求是否命中了控制器。

**Q27. Spring MVC 如何处理 `HEAD` 与 `OPTIONS` 请求？**

标准答案：`HEAD` 对 `@GetMapping` 是透明支持的：容器响应包装会处理 `Content-Length`，响应体不写出。Spring MVC 默认不把 `OPTIONS` 分发给具体控制器方法，而是根据匹配该 URL 的所有 `@RequestMapping` 计算 `Allow` 响应头；如果没有任何方法声明，则默认允许 `GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS`。Spring Boot 中 `spring.mvc.dispatch-options-request` 默认为 `true`，使 `OPTIONS` 走 MVC 这套逻辑；设为 `false` 时交给容器默认处理。`TRACE` 默认不派发（`spring.mvc.dispatch-trace-request=false`）。

追问：本机实测 `OPTIONS /items/42` 的 `Allow` 为什么包含 `GET,HEAD,PATCH,OPTIONS`？——因为该 URL 上映射了 `GET`（对应 `HEAD`）与 `PATCH`，Spring MVC 汇总匹配该路径的映射方法并加上 `OPTIONS` 自身，得到该响应头。

**Q28. 尾斜杠匹配在 Spring 6/7 中发生了什么变化？如何安全兼容？**

标准答案：Spring Framework 6.0 把 trailing slash 匹配标记 deprecated，`trailingSlashMatch` 默认 `false`；7.0 移除了 `trailingSlashMatch` 与 `PathPatternParser#matchOptionalTrailingSeparator`，因此 `/items/42/` 不再匹配 `/items/{id}`。官方提供的替代方案是 `UrlHandlerFilter`：按配置对尾斜杠做重定向或请求包装。注意类级 `@RequestMapping("/")` 会给该控制器所有映射都带上尾斜杠，启用任何尾斜杠处理时可能不匹配；类级无路径需求时用不带 path 的 `@RequestMapping`。

追问：为什么不应该在拦截器里自己去掉尾斜杠来“兼容旧客户端”？——手写字符串裁剪容易与编码路径、矩阵变量、多个斜杠、安全规则产生歧义；`UrlHandlerFilter` 是框架提供的统一处理方式，并且 7.0 移除旧 API 就是为了消除这类不一致。

**Q29. 什么是 RFD 攻击？Spring MVC 有哪些防护？**

标准答案：RFD（Reflected File Download）通过构造带有可执行扩展名的 URL（如 `.bat`），诱导浏览器把响应内容当作可执行文件下载；如果路径扩展名参与内容协商且响应内容可控，就可能反射恶意内容。Spring MVC 的防护包括：默认禁用后缀模式匹配和基于路径扩展的内容协商策略（7.0 已移除相关 API）；在响应前检查请求路径，如果使用了未经允许或未注册内容协商的扩展名，会在响应中追加 `Content-Disposition: inline;filename=f.txt`，强制浏览器内联处理（CVE-2015-5211 后的默认行为）。

追问：只禁用后缀模式匹配是否就足够？——不够。RFD 防护还依赖默认的 `Content-Disposition` 处理，不应随意覆盖或移除；另外需要按 URL 选择格式时应优先使用查询参数或 `Accept` 头。

**Q30. Spring Framework 7.0 的 API 版本映射怎么工作？**

标准答案：`ApiVersionStrategy` 集中管理版本解析、校验与弃用提示；`ApiVersionResolver` 决定从请求哪里读版本（内置支持 Header、查询参数、媒体类型参数、URL 路径段，可自定义）；`ApiVersionParser` 默认 `SemanticApiVersionParser` 解析 major/minor/patch，缺失 minor/patch 视为 0。控制器用 `@RequestMapping(version = ...)` 声明版本：固定版本 `"1.2"`、基线 `"1.2+"`、无值表示匹配任意版本但优先级最低；多个匹配时选不超过请求版本的最高且最近版本。缺少必需版本抛 `MissingApiVersionException`（400，可设 required=false 或默认版本），非法或不支持抛 `InvalidApiVersionException`（400），不可接受抛 `NotAcceptableApiVersionException`（400）。`ApiVersionDeprecationHandler`（内置 `StandardApiVersionDeprecationHandler`）设置 `Deprecation`、`Sunset`、`Link` 头（RFC 9745 与 RFC 8594）。Spring Boot 提供 `spring.mvc.apiversion.*` 属性。

追问：为什么用版本映射而不是自己写 Header 解析？——框架统一了版本解析、匹配优先级、400 语义、弃用头与 OpenAPI/测试/客户端支持，减少各控制器重复造轮子；但需要评估版本来源（Header 还是路径）对缓存、网关路由与可观测性的影响。

## 5 参数绑定与消息转换

**Q31. Spring MVC 支持哪些控制器方法参数？参数解析的基本顺序是什么？**

标准答案：支持的参数类别很多：Servlet/请求对象（`WebRequest`、`ServletRequest`、`ServletResponse`、`HttpSession`、`Principal`、`HttpMethod`、`Locale`、`ZoneId`、`InputStream`/`Reader`、`OutputStream`/`Writer`、`HttpEntity`）；显式注解参数（`@PathVariable`、`@MatrixVariable`、`@RequestParam`、`@RequestHeader`、`@CookieValue`、`@RequestBody`、`@RequestPart`、`@ModelAttribute`、`@SessionAttribute`、`@RequestAttribute`）；模型与状态（`Map`/`Model`/`ModelMap`、`RedirectAttributes`、`Errors`/`BindingResult`、`SessionStatus`、`UriComponentsBuilder`）；`Optional` 可包装多数类型；其他简单类型默认按 `@RequestParam` 解析，其他对象默认按 `@ModelAttribute` 绑定。解析由 `HandlerMethodArgumentResolver` 组合按顺序尝试。

追问：`Errors`/`BindingResult` 为什么必须紧跟被校验参数？——它是校验结果容器，Spring 依据方法签名顺序把它绑定到前一个参数；位置不对会报 `IllegalStateException` 或无法按预期捕获错误。

**Q32. `@RequestParam` 的 `required`、多值与 `Map` 绑定规则是什么？**

标准答案：`@RequestParam` 默认 `required=true`；`name`/`value` 互为别名。数组或 `List` 会解析多个同名参数值；不写参数名且声明为 `Map<String, String>` 或 `MultiValueMap<String, String>` 时，会填充全部请求参数。声明为简单类型（`BeanUtils#isSimpleProperty` 判断）时即使不写 `@RequestParam` 也会按请求参数处理，但显式声明可读性更好。`Optional` 包装等同于 `required=false`；`defaultValue` 可提供默认值。

追问：数组与 `List` 参数在 `required=false` 时和缺少参数时表现有什么差异？——缺少参数且 `required=false` 时，数组可能为 `null` 或空，`List` 通常为空列表，但必须结合默认值配置；推荐显式使用 `Optional` 或 `defaultValue` 避免 null 与空混淆。

**Q33. `@PathVariable`、`@MatrixVariable`、`@RequestHeader`、`@CookieValue` 分别解决什么问题？**

标准答案：`@PathVariable` 取 URI 模板变量并自动类型转换；`@MatrixVariable` 取矩阵变量（如 `/items/42;color=red`），值可用逗号分隔多值；`@RequestHeader` 取请求头并做类型转换，`@CookieValue` 取 Cookie 值。四者都支持 `required`/`defaultValue`，并用 `ConversionService`/`Formatter` 做类型转换。`@PathVariable` 需要类开启 `-parameters` 或显式指定名称；矩阵变量、Cookie 等的名称可显式指定。

追问：`@PathVariable` 类型转换失败会返回什么？——抛 `TypeMismatchException`（或其子类），通常由 `DefaultHandlerExceptionResolver` 转成 400；如果用自定义 `@ExceptionHandler` 可以返回更友好的错误结构。

**Q34. `@RequestBody` 的工作原理是什么？为什么表单不能用 `@RequestBody`？**

标准答案：`@RequestBody` 通过 `RequestResponseBodyMethodProcessor` 调用 `HttpMessageConverter`，根据请求的 `Content-Type` 选择转换器并把请求体反序列化为目标对象；`required` 默认 `true`，没有合适转换器会抛 `HttpMediaTypeNotSupportedException`（415），读取失败抛 `HttpMessageNotReadableException`（400）。表单数据应使用 `@RequestParam` 或 `@ModelAttribute`：Servlet API 在访问请求参数时会解析请求体且不可重读，`@RequestBody` 直接读取输入流，二者混用会冲突或失败。

追问：`@RequestBody` 与 `@RequestPart` 有什么区别？——`@RequestBody` 读取整个请求体，通常用于 JSON/XML 等单一表示；`@RequestPart` 读取 multipart 请求中的单个 part，用 `HttpMessageConverter` 转换该 part，可同时接收 JSON 元数据 part 与文件 part，并支持 `@Valid`/`BindingResult`。

**Q35. Spring Framework 7.1 默认的 `HttpMessageConverter` 有哪些变化？**

标准答案：7.1 文档列出的默认服务端转换器包括 String、Form、Multipart、ByteArray、Marshalling、Jackson JSON（Jackson 3，`tools.jackson`）、Jackson XML、Jackson CBOR、Source、Gson、Jsonb、Protobuf、ProtobufJsonFormat 等；Kotlin serialization 的转换器不默认配置，需要注册并排在 Jackson 转换器前面。主要变化：JAXB 转换器在服务端不再自动探测（`RestTemplate`/`RestClient` 仍探测，需要时在 `WebMvcConfigurer` 中显式加 `Jaxb2RootElementHttpMessageConverter`）；`AllEncompassingFormHttpMessageConverter` deprecated，不再默认配置在客户端/服务端，拆分为 `MultipartHttpMessageConverter`（multipart）与 `FormHttpMessageConverter`（URL encoded 表单）。

追问：为什么默认用 Jackson 3 的包名是 `tools.jackson`？——Spring Framework 7.x 与 Spring Boot 4.x 把 JSON 默认绑定到 Jackson 3（`tools.jackson`）；Jackson 2 仍在 BOM 中作为兼容/可选依赖存在，但新项目的自定义序列化器要留意包名差异。

**Q36. `@RequestPart` 如何同时接收 JSON 元数据和文件？**

标准答案：`@RequestPart` 针对 `multipart/form-data` 的每个 part 使用 `HttpMessageConverter` 转换。控制器可以写 `@RequestPart("meta") Meta meta, @RequestPart("file") MultipartFile file`：`meta` 按 JSON 转换器反序列化，`file` 由 `MultipartFile` 参数解析器处理。它支持 `@Valid`/`@Validated`，默认校验失败抛 `MethodArgumentNotValidException`，也可以紧跟 `Errors`/`BindingResult` 局部处理。本机实测上传 JSON part 与文本文件 part 返回 200 并正确得到 `filename`、`title`、`size`。

追问：`@RequestParam` 也能接收 `MultipartFile`，与 `@RequestPart` 的差别是什么？——`@RequestParam` 更偏向表单字段与简单值解析，`@RequestPart` 明确按 part 用消息转换器转换可反序列化对象，适合“JSON + 文件”这种结构化 part；对于纯文件字段两者都能工作，但要保持语义一致。

**Q37. Spring Boot 的 multipart 自动配置与关键默认值是什么？**

标准答案：`MultipartAutoConfiguration` 在 Servlet Web 应用中，当 `spring.servlet.multipart.enabled=true`（默认 true）时配置 `StandardServletMultipartResolver` 和 `MultipartConfigElement`；解析器 Bean 名为 `multipartResolver`，可设置 `resolveLazily` 与 `strictServletCompliance`；`MultipartConfigElement` 由 `MultipartProperties` 创建。默认值：`max-file-size=1MB`、`max-request-size=10MB`、`file-size-threshold=0`、`location=null`（容器临时目录）、`resolve-lazily=false`、`strict-servlet-compliance=false`。`MultipartResolver` 的 Bean 名必须是 `multipartResolver`，否则 `DispatcherServlet` 找不到（Boot 会自动重命名唯一一个非该名称的 `MultipartResolver` Bean）。

追问：`StandardServletMultipartResolver` 与 Commons FileUpload 方案有什么取舍？——`StandardServletMultipartResolver` 基于 Servlet 6.1 容器内置 multipart 解析，无需额外库、配置通过 `MultipartConfigElement` 完成，是新项目和 Spring Boot 默认选择；Commons 方案仅在没有合适容器支持或历史兼容需求时考虑。

**Q38. `@ModelAttribute` 的数据来源和对象创建规则是什么？**

标准答案：`@ModelAttribute` 可以从请求参数（表单与查询参数）、URI 变量、请求头绑定数据；请求头绑定不覆盖同名请求参数，头名匹配时会去掉连字符。对象创建顺序：如果模型或会话中有同名属性，或存在能把请求值转换为目标类型的 `Converter`，可以复用/转换；否则使用默认构造器或主构造器/单构造器创建。默认同时启用构造器绑定与属性绑定；官方推荐专用 Web 输入对象或仅用构造器绑定，属性绑定需配置 `allowedFields`。

追问：`@ModelAttribute(binding = false)` 有什么用？——表示该参数不参与数据绑定，仅从模型/构造对象获取并暴露到模型，适合“只往模型里放对象、不从请求取值”的场景；方法级 `@ModelAttribute` 方法返回的对象会自动加入模型。

**Q39. 7.1 的嵌套深度限制是什么？会影响哪些请求？**

标准答案：Spring Framework 7.1 中 `WebDataBinder` 的属性绑定（setter binding）默认最多 5 层嵌套，普通 `DataBinder`、`BeanWrapper` 与构造器绑定默认 100 层。Spring Framework 7.1.1 起，请求参数超过嵌套深度限制且参数以目标对象属性开头时返回 400；不对应目标对象属性的超限参数仍忽略。7.1.0 的行为不同（默认 100，setter 超限忽略、构造器超限返回 500）。JSON 请求体不走 `WebDataBinder`，不受此限制；通过 `BindingResult` 访问嵌套字段也不受影响。可用 `WebDataBinder#setMaxNestedPathDepth` 或 `ConfigurableWebBindingInitializer` 调整，构造器绑定可用 `setMaxNestedConstructorDepth` 单独调整。

追问：为什么要有这个限制？——防止攻击者构造极深属性路径（如大量嵌套属性链）消耗栈与 CPU，造成拒绝服务；正常业务对象很少超过 5 层，需要更深的场景应优先重构输入对象，确有必要再显式放宽上限。

## 6 数据绑定、校验与安全

**Q40. `WebDataBinder` 的作用是什么？如何防止过量绑定？**

标准答案：`WebDataBinder` 是每个请求独立的绑定器，负责把请求参数按名称绑定到目标对象属性或构造器参数，并记录校验结果、处理文件等 Web 场景。防止过量绑定（mass assignment）的手段：使用专用输入对象而不是实体/领域对象；优先使用不可变对象与构造器绑定；属性绑定时设置 `allowedFields` 白名单；Spring Framework 7.1 的 `declarativeBinding` 让构造器绑定始终启用、setter 绑定仅在设置 `allowedFields` 时启用；7.1 中 `disallowedFields` 已 deprecated，因为黑名单容易漏掉属性。

追问：`allowedFields` 支持哪些路径模式？——支持属性名与路径模式，如 `address`、`person.address.city`、`addresses[0].city`、`map[key]`、`map*` 等；应按业务输入对象的最小字段集写白名单，避免用宽泛模式。

**Q41. `@InitBinder` 能做什么？有哪些使用限制？**

标准答案：`@InitBinder` 方法用于在数据绑定前定制 `WebDataBinder`，可注册 `PropertyEditor`、`Converter`、`Formatter`，设置 `allowedFields` 等；写在 `@Controller` 中只作用于当前控制器，写在 `@ControllerAdvice` 中全局生效；可用 `@InitBinder("name")` 按 model attribute 名称限定。限制是：`@InitBinder` 方法可以接收多数 `@RequestMapping` 参数，但**不能**接收 `@ModelAttribute` 参数，写 `@ModelAttribute` 参数会失败。

追问：全局格式化应该用 `@InitBinder` 还是 `FormattingConversionService`？——全局通用的转换/格式化优先通过 `WebMvcConfigurer#addFormatters` 或 `FormattingConversionService` 注册，便于复用与测试；`@InitBinder` 适合控制器专用的绑定规则。Spring Boot 的 MVC `ConversionService` 与环境 `ApplicationConversionService` 不同，`Period`/`Duration`/`DataSize` 转换在 MVC 中默认不可用，需要在 `addFormatters` 注册或委托 `ApplicationConversionService`。

**Q42. Spring MVC 的两层校验分别是什么？各自抛什么异常？**

标准答案：第一层是单参数 Bean Validation：`@ModelAttribute`、`@RequestBody`、`@RequestPart` 参数标注 `@Valid`（`jakarta.validation.Valid`）或 `@Validated`，且参数是命令对象而非 `Map`/`Collection`，方法签名后没有紧跟 `Errors`/`BindingResult`，并且没有触发方法级校验时，对该参数单独校验，失败抛 `MethodArgumentNotValidException`（400）。第二层是方法校验：当 `@Constraint` 注解（如 `@Min`、`@NotBlank`）直接写在方法参数或方法返回值上时触发，由 Spring Framework 6.1+ 内置支持，覆盖参数约束与 `@Valid` 嵌套校验，失败抛 `HandlerMethodValidationException`。应用应同时处理两者。

追问：`@Valid` 与 `@NotNull` 在触发方法校验上有什么区别？——`@Valid` 不是约束注解，只表示对对象内部约束做嵌套校验，单独使用不会触发方法校验；`@NotNull` 是约束注解，直接加在参数上会触发方法校验，即使该参数同时有 `@Valid`。

**Q43. 为什么控制器类上加 `@Validated` 会影响 Spring MVC 内置方法校验？**

标准答案：如果控制器类上有类级 `@Validated`，Spring 会通过 AOP 代理走 Spring 的类级方法校验；而 Spring Framework 6.1 起 MVC 内置的方法校验由 `HandlerMethodValidationException` 体系处理。要使用 MVC 内置方法校验，必须移除控制器上的类级 `@Validated`。参数上的 `@Valid`/`@Validated` 用于单参数 Bean Validation，直接写 `@Constraint` 触发方法校验，二者不要求类级 `@Validated`。

追问：移除类级 `@Validated` 后，原来的方法校验失败会变成什么？——改为触发 `HandlerMethodValidationException`（如果参数上有直接约束）或 `MethodArgumentNotValidException`（如果是 `@Valid` 命令对象），需要统一异常处理逻辑同时覆盖两者；旧代码依赖 `ConstraintViolationException` 的地方要调整。

**Q44. `HandlerMethodValidationException` 的结构是什么？如何定制校验错误响应？**

标准答案：它包含按方法参数分组的 `List<ParameterValidationResult>`，可以遍历，也可以提供 Visitor 按控制器方法参数类型回调；`MethodArgumentNotValidException` 对应单个对象。Spring 的默认异常处理可用 `MessageSource` 与本地化资源包定制 `title`/`detail`；自定义可通过继承 `ResponseEntityExceptionHandler` 覆盖 `handleExceptionInternal`，或在 `@ExceptionHandler` 中直接处理这两个异常，并可用 7.1 的 `configureProblemDetails` 统一渲染未处理异常。两者结构相似，可以共用大部分处理逻辑。

追问：用 `@Valid @RequestBody` 加 `@Min` 约束参数时，为什么可能收到 `HandlerMethodValidationException` 而不是 `MethodArgumentNotValidException`？——因为参数上出现了直接的 `@Constraint`（或同一方法有直接约束），方法级校验被触发并覆盖原本的单参数校验；如果只有 `@Valid` 且没有其他直接约束，才是 `MethodArgumentNotValidException`。

**Q45. `Errors`/`BindingResult` 局部处理校验错误有什么条件？**

标准答案：`Errors`/`BindingResult` 必须紧跟被校验参数。第一层校验时，如果参数后面紧跟 `Errors`/`BindingResult`，校验错误写入其中而不会抛 `MethodArgumentNotValidException`，控制器方法仍会被调用，由业务代码自行判断。方法校验与 `Errors`/`BindingResult` 共用时，只有当所有校验错误都落在紧跟 `Errors` 的参数上控制器方法才会被调用；如果有错误落在其他没有 `Errors` 的参数上，仍抛 `HandlerMethodValidationException`。

追问：局部处理校验错误适合什么场景？——适合“多步骤表单”“部分字段可修正”“需要在方法内部合并校验结果”的界面交互；普通 REST API 更推荐统一抛异常、由全局 `@RestControllerAdvice` 返回一致的 RFC 9457 错误结构。

**Q46. 除了校验，数据绑定还有哪些安全风险？**

标准答案：典型风险包括 mass assignment（客户端修改不该绑定的字段，如金额、状态、角色）、属性路径注入（超深嵌套或数组/Map 索引膨胀导致资源耗尽）、类型转换错误信息泄露内部类型、文件上传与 multipart 限制绕过、以及把实体直接作为绑定目标的过度暴露。防护应组合：专用输入对象、构造器绑定或 `allowedFields` 白名单、不使用 `disallowedFields` 黑名单作为唯一防线、限制嵌套深度、对枚举/日期等类型做严格格式配置、上传大小与类型校验、统一异常输出不暴露堆栈。

追问：`@ModelAttribute` 和 `@RequestBody` 在绑定安全上有什么不同？——`@ModelAttribute` 走 `WebDataBinder`，受 `allowedFields`、`@InitBinder`、嵌套深度限制等控制；`@RequestBody` 走 Jackson 等消息转换器，不受 `WebDataBinder` 白名单控制，但可用 DTO、Jackson 注解/视图、禁止多态反序列化等控制，且 JSON 解析有自身的深度限制。两者都应使用专用 DTO，不可直接把实体暴露给客户端。

**Q47. 如果控制器方法参数上有 `@Valid`，但同时在类上配置了 `@InitBinder` 自定义 `Validator`，校验器会怎么用？**

标准答案：`Validator` 可通过 MVC 配置全局设置，也可通过 `@Controller` 或 `@ControllerAdvice` 中的 `@InitBinder` 局部设置，还支持多个校验器。Spring 会使用 `WebDataBinder` 当前配置的 `Validator` 执行 Bean Validation（通常 Boot 自动配置 `mvcValidator` 为 `ValidatorAdapter` 包装的 Jakarta Validator）；`@InitBinder` 可以替换或增加校验器。若控制器类级有 `@Validated`，则走 AOP 方法校验，与内置校验器路径不同，因此要区分。

追问：如果同时引入 Hibernate Validator 与自定义 Validator，`@InitBinder` 设置 `webDataBinder.setValidator(...)` 会覆盖默认校验器吗？——会替换当前绑定器使用的校验器；如果只是添加额外校验逻辑，应评估是否覆盖默认 Bean Validation，或使用 `addValidators` 组合，避免丢失原有约束校验。

## 7 返回值、视图与内容协商

**Q48. `@ResponseBody` / `@RestController` 的响应是在什么时机写出的？**

标准答案：在 `HandlerAdapter` 内、控制器方法返回后由 `RequestResponseBodyMethodProcessor` 处理：它根据返回值类型、`Accept` 与 `produces` 条件选择 `HttpMessageConverter` 并写出响应体，因此响应在 `DispatcherServlet` 执行 `postHandle` 之前就已经写出并提交（真实容器中）。这就是为什么 `postHandle` 无法可靠修改 `@ResponseBody` 响应头或响应体；应使用 `ResponseBodyAdvice` 或 `preHandle`。

追问：这让 `HandlerInterceptor.postHandle` 的主要用途变成了什么？——主要用于视图渲染路径，在渲染前修改 `ModelAndView` 或补充模型；对于 `@ResponseBody` 路径，`postHandle` 更多只是记录日志/指标，不能依赖它修改已写出的响应。

**Q49. Spring MVC 支持哪些控制器返回值？如何处理视图名与模型？**

标准答案：返回值包括 `@ResponseBody` 标注的普通返回值、`ResponseEntity`/`HttpEntity`/`HttpHeaders`、`ErrorResponse`/`ProblemDetail`、`String` 视图名、`View`、`ModelAndView`、`FragmentsRendering`、`Collection<ModelAndView>`、`Map`/`Model`、`void`、异步返回（`DeferredResult`、`Callable`、`CompletionStage`/`CompletableFuture`）、流式（`ResponseBodyEmitter`、`SseEmitter`、`StreamingResponseBody`）、反应式返回值与其他对象。`String` 在 `@Controller` 中默认解析为视图名；`Map`/`Model` 与非简单对象加入模型；没有显式视图名时可由 `RequestToViewNameTranslator` 根据请求路径推导默认视图名；`void` 在 REST 场景可能表示无响应体，在 HTML 场景使用默认视图名。

追问：`ResponseEntity<Resource>` 有什么用？——可以直接返回文件内容并控制状态码与响应头（例如 `Content-Type`、`Content-Disposition`），适合文件下载；对异步场景，`ResponseEntity<Mono<T>>`、`ResponseEntity<Flux<T>>` 与 `Mono<ResponseEntity<T>>` 支持异步决定状态、头与体。

**Q50. 7.1 返回值文档中 `ListenableFuture` 的矛盾怎么解释？**

标准答案：Spring Framework 7.1 的 `return-types` 参考表仍列出 `ListenableFuture<V>`，但 Spring Framework 7.0 发布说明已把 `ListenableFuture` 列为移除项（以 `CompletableFuture` 替代），并且本机 `spring-core-7.1.1.jar` 中不存在 `ListenableFuture` 类。两个来源冲突时不能自行选一个当唯一真相：正确结论是新代码使用 `CompletionStage` 或 `CompletableFuture`，不要依据旧表使用 `ListenableFuture`；如果维护旧代码，需确认是否还依赖已被移除的 Spring `ListenableFuture` 类型。

追问：那 `CompletionStage`/`CompletableFuture` 返回值如何被处理？——作为 `DeferredResult` 的便捷替代，异步完成后结果走普通的返回值处理路径；它们与 `Callable` 类似，但计算可由外部线程/线程池完成。

**Q51. 内容协商默认怎么工作？为什么路径扩展名不是首选？**

标准答案：Spring MVC 默认的 `ContentNegotiationManager` 主要依据 `Accept` 请求头；路径扩展名协商（`favorPathExtension`）在 7.0 已被移除。若确实需要按 URL 选择格式，官方建议优先使用查询参数（Boot 可配 `spring.mvc.contentnegotiation.favor-parameter=true`，默认参数名 `format`），其次 `Accept` 头；自定义策略可以配置自己的 `ContentNegotiationManager`。路径扩展名协商有缓存、代理、安全（RFD）和 URL 语义问题，因此不推荐。

追问：`ContentNegotiatingViewResolver` 是怎么工作的？——它自己不解析视图，而是按 `order` 委托给其他 `ViewResolver`，再根据请求的媒体类型（支持 `Accept` 通配符如 `text/*`、查询参数如 `?format=pdf` 等）选择最合适的 `View`；它需要至少一个可委托的 `ViewResolver`。

**Q52. 常见 ViewResolver 有哪些？为什么 `InternalResourceViewResolver` 要排最后？**

标准答案：`AbstractCachingViewResolver` 提供缓存；`UrlBasedViewResolver` 是基于 URL 的基类；`InternalResourceViewResolver` 生成 `InternalResourceView`，通过 `RequestDispatcher` 做 forward；`FreeMarkerViewResolver` 用于 FreeMarker；`BeanNameViewResolver` 把视图名映射为同名 `View` Bean；`ContentNegotiatingViewResolver` 委托并协商媒体类型。`ViewResolver` 按 `order` 排序，`InternalResourceViewResolver` 无法判断目标资源是否存在，它总会返回一个 `InternalResourceView`（由容器处理转发），如果排在前面会吞掉后面的解析器，所以必须放在链的最后。

追问：`redirect:` 与 `forward:` 前缀有什么区别？——`redirect:` 返回重定向，生成 3xx 响应，浏览器发起新请求；`forward:` 通过 `RequestDispatcher.forward` 在服务端转发到另一个路径，浏览器 URL 不变，可以共享当前请求属性（但需注意目标路径与过滤器行为）。

**Q53. `RedirectAttributes` 与 Flash 属性如何工作？有哪些使用陷阱？**

标准答案：`RedirectAttributes` 用于重定向传参：默认情况下所有模型属性都会作为 URI 模板变量或剩余原始类型/集合/数组追加为查询参数；声明 `RedirectAttributes` 方法参数后，只有其内容用于重定向。`FlashMap` 用于跨重定向传递一次性属性：`RedirectView` 根据目标路径与查询参数保存输出 `FlashMap`，`FlashMapManager` 在下一次请求匹配输入 `FlashMap`；可通过 `RedirectAttributes#addFlashAttribute` 或 `RequestContextUtils` 操作。`ignoreDefaultModelOnRedirect` 默认 `false`，官方推荐新应用设为 `true`。陷阱：不要用 Flash 传敏感数据（通常存在 Session 中，且可能被客户端重放/共享浏览器污染）；重定向目标必须是同应用或可信 URL，避免开放重定向。

追问：为什么 `RedirectAttributes` 有时和默认模型行为冲突？——因为未显式声明 `RedirectAttributes` 时，默认模型属性会参与重定向 URL 拼接，可能把不该暴露的对象字段拼进查询字符串；显式声明 `RedirectAttributes` 并将 `ignoreDefaultModelOnRedirect=true` 可避免默认模型泄漏。

**Q54. Spring Boot 的静态资源与欢迎页机制是什么？为什么用 `/**` 静态资源容易影响 404 排查？**

标准答案：Boot 默认把 classpath 下 `/META-INF/resources/`、`/resources/`、`/static/`、`/public/` 与 Servlet 根目录 `/` 作为静态资源位置，由 MVC 的 `ResourceHttpRequestHandler` 以 `/**` 模式提供；可用 `spring.web.resources.static-locations`、`spring.mvc.static-path-pattern`、`spring.web.resources.add-mappings` 调整。欢迎页优先找静态位置的 `index.html`，再找模板引擎的 `index` 模板；`WelcomePageHandlerMapping` 位于 `RouterFunctionMapping`、`RequestMappingHandlerMapping` 之后，显式路由优先。资源链通过 `spring.web.resources.chain.*` 支持内容哈希与固定版本。因为默认 `/**` 静态资源 handler 会接住很多未匹配请求，找不到资源时抛出的是 `NoResourceFoundException` 而不是 `NoHandlerFoundException`，使排查需要区分“控制器没匹配”与“静态资源没找到”。

追问：7.1 中静态资源位置写 `classpath:` 或 `classpath:/` 会怎样？——会在启动时直接抛 `IllegalArgumentException`，应改为具体子目录（如 `classpath:/static/`）；Spring Framework 7.1 的这一变化避免了把整个类路径当资源根带来的风险。

## 8 拦截器、过滤器与响应通知

**Q55. `HandlerInterceptor` 的三个方法分别在什么时机执行？**

标准答案：`preHandle` 在 handler 调用前执行，返回 `false` 中止链；`postHandle` 在 handler 执行成功后、视图渲染前执行（逆序）；`afterCompletion` 在整个请求完成（视图渲染后）执行（逆序），无论成功失败都会执行，用于资源清理。异步请求中，初始线程退出前不执行 `postHandle`/`afterCompletion`，而是由 `AsyncHandlerInterceptor#afterConcurrentHandlingStarted` 接管；异步派发回来后重新执行 `preHandle`，再按正常路径执行 `postHandle`/`afterCompletion`。

追问：拦截器怎么注册？顺序怎么控制？——通过 `WebMvcConfigurer#addInterceptors(InterceptorRegistry)` 注册，并指定路径模式与 order；`preHandle` 按注册顺序正序执行，`postHandle` 与 `afterCompletion` 逆序。XML `<mvc:interceptors>` 注册的 `MappedInterceptor` Bean 会被所有 `HandlerMapping` 探测，与 Java 配置只作用于当前配置管理的映射不同。

**Q56. 为什么拦截器不能用来做安全控制？**

标准答案：拦截器只在请求被 `HandlerMapping` 映射到 handler 后才执行；未匹配路径、静态资源、容器错误页、异步派发等路径未必经过预期拦截器，路径匹配和转发行为也可能造成绕过。认证、授权、CSRF、CORS 应由 Spring Security 的 Filter 链统一处理；拦截器适合应用层横切逻辑，如请求日志、上下文设置、模型补充、权限细粒度检查（在已认证前提下的业务判断），不能承担安全边界。

追问：Spring Security 的 CORS 与 Spring MVC 的 CORS 怎么配合？——如果同时使用 Spring Security，应使用 Spring Security 内置的 `CorsFilter` 并放在安全 Filter 之前，避免预检请求被安全拦截；Spring Framework 7.1 移除了 `HandlerMappingIntrospector`，会影响旧版 Spring Security 的 CORS 配置，需要确认 Spring Security 版本与 `CorsConfigurationSource` 配置方式。

**Q57. 过滤器、拦截器、AOP、`ResponseBodyAdvice` 的职责边界是什么？**

标准答案：`Filter` 在容器层、`DispatcherServlet` 之外，拿到原始请求/响应并可包装，但不知道 handler 与模型；`HandlerInterceptor` 在 MVC 映射之后，能拿到 handler 与 `ModelAndView`，但不能可靠修改已通过 `@ResponseBody` 提交的响应；AOP 在 Spring Bean 方法调用层，可包裹控制器方法，但接口代理等可能影响 MVC 对控制器的发现，且执行时机与 MVC 管线不完全一致；`ResponseBodyAdvice` 只作用于 `@ResponseBody` 消息转换前，适合修改响应体与响应头，不作用于视图渲染或已流式写出的内容。选型应按“需要访问哪一层数据”决定。

追问：需要统计每个请求的完整耗时（含视图渲染、响应提交）应放在哪一层？——`Filter` 最外层（注意异步派发是否重复计时，需要结合 `DispatcherType` 处理）或在 `DispatcherServlet` 的 `ServletRequestHandledEvent` / Micrometer observation 上做；`HandlerInterceptor` 的 `afterCompletion` 在视图渲染后但异步/错误派发场景需要额外注意。不要只用 controller 方法 AOP 统计“请求耗时”。

**Q58. `postHandle` 为什么不能修改 `@ResponseBody` 的响应？如果必须修改响应体怎么办？**

标准答案：`@ResponseBody` 的响应在 `HandlerAdapter` 内由 `HttpMessageConverter` 写出并提交，`postHandle` 在其后被调用；真实容器中已提交的响应不可再修改（MockMvc 可能表现不同，不能作为规范）。如果必须修改响应体或追加响应头，应使用 `ResponseBodyAdvice`（在消息转换前调用，可通过 `ServerHttpResponse` 设置头、变换 body），或使用 `Filter` 包装响应，或在 `preHandle` 提前设置头；更合适的做法是让控制器直接返回包含所需数据的 DTO。

追问：`ResponseBodyAdvice` 能否修改 `String` 响应体？——需要小心：若返回 `String` 且走 `StringHttpMessageConverter`，`beforeBodyWrite` 的返回值需要仍是 `String`（或相应转换器支持的类型），直接返回对象可能导致类型不匹配或二次序列化问题；通常结合 `supports` 排除 `String`/`byte[]` 或改为返回统一包装对象。

**Q59. `ForwardedHeaderFilter` 解决什么问题？7.1 有什么变化？**

标准答案：`ForwardedHeaderFilter` 处理 `Forwarded` 或 `X-Forwarded-Proto`、`X-Forwarded-Host`、`X-Forwarded-Port` 等头，使应用在反向代理/负载均衡后能看到原始协议、主机、端口与上下文路径。安全上它必须只信任受信代理设置的头，并可使用 `removeOnly` 移除未受信的头。Spring Framework 7.1 将无参构造器标记 deprecated，新构造器显式选择使用标准 `Forwarded` 还是 `X-Forwarded` 系列；`X-Forwarded-Prefix` 需要单独开启。若应用包含异步或错误派发，需要把该 Filter 映射到 `DispatcherType.ASYNC` 与 `ERROR`。

追问：为什么不能在公网入口无条件信任 `X-Forwarded-*`？——客户端可以伪造这些头，导致生成的链接、重定向、Cookie 域、CORS 判断或日志被污染；只有从受信代理进入的请求才应保留这些头，边缘网关应剥离外部传入的转发头。

**Q60. `ShallowEtagHeaderFilter`、`FormContentFilter`、`UrlHandlerFilter` 各自解决什么问题？**

标准答案：`ShallowEtagHeaderFilter` 缓存响应内容并计算 MD5 生成 ETag，支持条件请求返回 304，节省的是带宽而不是 CPU（响应仍需完整生成），异步兼容时需把异步派发映射进来。`FormContentFilter` 让 PUT/PATCH/DELETE 的 `application/x-www-form-urlencoded` 表单数据可以通过 `getParameter*` 读取（Boot 默认启用）。`UrlHandlerFilter` 处理尾斜杠策略（重定向或包装路径），是 7.0 移除 `trailingSlashMatch` 后的安全替代，避免在控制器映射中恢复旧行为。另有 `OncePerRequestFilter` 保证每个请求只执行一次，默认只处理 `REQUEST` 派发，异步/错误派发需按需开启。

追问：`OncePerRequestFilter` 默认不处理 `ASYNC`/`ERROR` 会带来什么问题？——如果 Filter 在初始请求中设置了某些上下文或包装了请求，异步派发/错误派发回来时可能丢失这些状态或绕过检查；需要重写 `shouldNotFilterAsyncDispatch`/`shouldNotFilterErrorDispatch` 并结合 `DispatcherType` 设计。

**Q61. 控制器实现接口并被 AOP 代理时，为什么可能映射失败？如何解决？**

标准答案：如果控制器实现接口并被接口代理，Spring Framework 6.0 起 MVC 不再仅凭接口上的 type-level `@RequestMapping` 识别控制器；如果注解只在接口上、实现类没有，接口代理可能只暴露接口方法/注解，导致映射识别不到。解决办法是使用 class-based proxying（CGLIB）保留实现类注解，或在接口上也标注 `@Controller`；如果直接在控制器上加 `@Transactional`（不推荐），更应启用 class-based proxying。

追问：为什么在控制器上加 `@Transactional` 不推荐？——事务边界通常在 Service 层；放在控制器会让事务覆盖参数绑定、响应序列化等 Web 层逻辑，事务时间变长，异常处理与回滚语义也容易与 MVC 异常处理纠缠；AOP 代理还会影响控制器映射识别，增加调试成本。

## 9 异常处理与 RFC 9457

**Q62. Spring MVC 的异常解析器链有哪些？顺序如何决定？**

标准答案：常用实现包括 `ExceptionHandlerExceptionResolver`（调用 `@ExceptionHandler`）、`ResponseStatusExceptionResolver`（处理 `ResponseStatusException` 与 `@ResponseStatus`）、`DefaultHandlerExceptionResolver`（把 Spring MVC 标准异常映射为 4xx/5xx，如 405/415/404）、`SimpleMappingExceptionResolver`（异常到错误视图）。解析器按 `order` 排序，order 越大越晚；Spring MVC 配置默认声明内置解析器。应用可以添加自定义 `HandlerExceptionResolver`，通过返回值决定继续或终止。

追问：解析器返回 `null` 后会发生什么？——继续询问链中的下一个解析器；如果全部返回 `null`，异常向容器传播，容器可能执行 `ERROR` 派发（Boot 默认 `/error`）生成错误页或 JSON。

**Q63. `@ExceptionHandler` 的匹配规则是什么？局部与全局的顺序如何？**

标准答案：同一控制器中的局部 `@ExceptionHandler` 优先于 `@ControllerAdvice` 全局处理器；全局 `@ModelAttribute`/`@InitBinder` 则先于局部（两组顺序方向相反）。自 Spring Framework 5.3 起，`@ExceptionHandler` 支持原因链（任意深度 cause），由 `ExceptionDepthComparator` 选择距离最近的异常匹配；多个 `@ControllerAdvice` 时，高优先级 Advice 中匹配 cause 的处理器优先于低优先级 Advice 中匹配 root 的处理器。`@ExceptionHandler` 可以重新抛出异常以退出当前处理。`@ControllerAdvice` 可用 `annotations`、`basePackages`、`assignableTypes` 限定范围，运行时选择器的大量使用会影响性能。

追问：Controller 的局部 `@ExceptionHandler` 和全局 `@ExceptionHandler` 都能处理同一异常时，哪个生效？——局部先生效；如果局部处理器重新抛出异常，则可能继续传给全局或更外层。全局 `@ExceptionHandler` 需要处理未被局部捕获的异常。

**Q64. `ProblemDetail` 与 `ErrorResponse` 是什么关系？如何自定义响应字段？**

标准答案：`ProblemDetail` 是 RFC 9457 问题详情模型，包含 `type`、`title`、`status`、`detail`、`instance` 与扩展属性 `properties`；`status` 决定 HTTP 状态码；支持 JSON/XML，生产媒体类型为 `application/problem+json` / `application/problem+xml`。`ErrorResponse` 是接口，`ProblemDetail` 及其他实现（如 `ErrorResponseException`）暴露问题详情；`ResponseEntityExceptionHandler` 是内置基类，把 Spring MVC 标准异常转成 `ProblemDetail` 响应，可通过继承覆盖 `handleExceptionInternal` 等方法自定义。

追问：`ProblemDetail.properties` 如何变成 JSON 顶层字段？——Jackson 通过 `ProblemDetailJacksonMixin` 把 `properties` 展平到 JSON 顶层；反序列化时未知字段也可归入 `properties`。`ProblemDetail` 可以继承扩展结构。

**Q65. Spring MVC 异常如何做国际化消息？**

标准答案：`ErrorResponse` 的 `title`/`detail` 有默认消息码规则，例如 `problemDetail.type.<FQCN>`、`problemDetail.title.<FQCN>`、`problemDetail.<FQCN>[suffix]`，通过 `MessageSource` 与本地化资源包解析。Spring MVC 标准异常也有消息码映射表，例如 `MethodArgumentNotValidException`、`HandlerMethodValidationException`、`HttpMessageNotReadableException`、`HttpRequestMethodNotSupportedException`、`MissingServletRequestParameterException`、`TypeMismatchException` 等。可以通过 `MessageSource` 配置多语言资源，并结合 `LocaleResolver` 选择语言。

追问：为什么异常消息码国际化要配合 `LocaleResolver`？——`MessageSource` 根据当前 Locale 选择资源包；`LocaleResolver` 决定每次请求的 Locale（例如来自 `Accept-Language`），二者协同才能返回客户端期望语言的错误信息。

**Q66. Spring Framework 7.1 在 ProblemDetail 方面有哪些变化？**

标准答案：第一，`ProblemDetail.instance` 不再自动设置为请求路径；RFC 9457 定义为具体问题发生的 URI 引用，7.1 默认保持 `null`，需要时应用显式设置。第二，新增 `WebMvcConfigurer#configureProblemDetails(ProblemDetailsConfigurer)`：可调用 `renderUnhandledExceptions(true)` 将任何未处理异常渲染为 RFC 9457 响应（`ErrorResponse` 异常、`ResponseStatusException`、`@ResponseStatus` 保持原有状态与 detail；框架异常按 `ResponseEntityExceptionHandler` 规则；其他异常返回 500 且不暴露消息）；可用 `viewResolver` 在浏览器偏好 HTML 时渲染错误视图。第三，`ErrorResponse.Interceptor` 可拦截问题详情响应。第四，5xx 异常会记录到 HTTP server observation 的 error。

追问：本机实测如何验证 `instance` 变化？——使用 `ResponseEntityExceptionHandler` 处理无 handler 404、非法请求体 400、方法校验 400，覆盖 `handleExceptionInternal` 打印 `ProblemDetail#getInstance()`，实测均为 `null`，与 7.1 发布说明一致。

**Q67. Spring Boot 中 `spring.mvc.problemdetails.enabled=true` 做了什么？自定义 Advice 的顺序要注意什么？**

标准答案：它启用 `ProblemDetailsErrorHandlingConfiguration`，在缺少自定义 `ResponseEntityExceptionHandler` Bean 时注册 `ProblemDetailsExceptionHandler`，它继承 `ResponseEntityExceptionHandler` 且 `@Order(0)`，把 Spring MVC 异常转成 RFC 9457 响应。如果应用自定义 `@RestControllerAdvice` 也要处理相同异常，需要排在它前面，否则会被 `ProblemDetailsExceptionHandler` 先处理；如果定义了自定义 `ResponseEntityExceptionHandler` Bean，该自动配置退让。

追问：如何让自定义异常处理器优先于 Boot 的 `ProblemDetailsExceptionHandler`？——给自定义 `@ControllerAdvice` 设置更高的优先级（如 `@Order` 小于 0 或实现 `Ordered`），并验证具体异常匹配；注意同类异常下 Advice 的优先级会影响最终响应结构。

**Q68. 列举几种常见异常对应的状态码，并说明 Spring MVC 默认如何处理。**

标准答案：常见对应关系：`HttpRequestMethodNotSupportedException` → 405；`HttpMediaTypeNotSupportedException` → 415（请求 `Content-Type` 不支持）；`HttpMediaTypeNotAcceptableException` → 406（无法生成客户端可接受的表示）；`HttpMessageNotReadableException` → 400（请求体读取/反序列化失败）；`HttpMessageNotWritableException` → 500（响应体序列化失败）；`MissingServletRequestParameterException`、`MethodArgumentNotValidException`、`HandlerMethodValidationException`、`TypeMismatchException` → 400；`NoHandlerFoundException`、`NoResourceFoundException` → 404；`AsyncRequestTimeoutException` → 503。Spring MVC 通过 `DefaultHandlerExceptionResolver` 与 `ResponseEntityExceptionHandler` 等默认转换，并在启用 Problem Details 时输出对应 problem 响应。

追问：为什么 `Content-Type` 错误有时是 415，有时是 400？——请求的 `Content-Type` 不被任何 `consumes` 匹配时是 415（`HttpMediaTypeNotSupportedException`）；如果在映射命中后由 `HttpMessageConverter` 读取请求体失败（例如声明了 `application/json` 但 JSON 格式非法），是 400（`HttpMessageNotReadableException`）。需要看是“媒体类型本身不支持”还是“内容解析失败”。

## 10 异步、流式与反应式返回值

**Q69. Servlet 异步请求的基本机制是什么？`DispatcherType` 有什么用？**

标准答案：Servlet 3.0+ 通过 `request.startAsync()` 把请求切入异步模式，返回 `AsyncContext`；Servlet 与已配置 Filter 可以退出容器线程，但响应保持打开，之后可通过 `AsyncContext.dispatch` 触发容器异步派发，让请求在容器线程上继续处理。`ServletRequest#getDispatcherType()` 可区分 `REQUEST`（初始）、`ASYNC`（异步派发）、`FORWARD`、`ERROR` 等，Filter 与拦截器据此判断处理时机，避免重复执行或漏处理。

追问：为什么 Filter 需要显式映射 `DispatcherType.ASYNC`？——Servlet 规范中 Filter 默认只映射 `REQUEST` 派发；如果异步派发后需要 Filter 再次处理（如转发头、编码、追踪、安全上下文），必须在注册 Filter 时加入 `ASYNC`（必要时也加入 `ERROR`），否则异步完成阶段这些 Filter 不会执行。

**Q70. `DeferredResult` 的完整处理流程是什么？第二次派发会重新执行 Controller 方法吗？**

标准答案：控制器返回 `DeferredResult` 并保存到某处；Spring MVC 调用 `request.startAsync()`；`DispatcherServlet` 与所有已配置 Filter 退出线程，响应保持打开；其他线程调用 `setResult` 或 `setErrorResult`；Spring MVC 触发异步派发回同一 URL；`DispatcherServlet` 再次被调用，按已产生的异步结果继续返回值处理。官方表述为“processing resumes with the asynchronously produced return value”；从实现与本机实测看，第二次派发不会重新执行控制器方法体（事件中 controller 只出现一次），而是由适配器直接使用保存的并发结果。

追问：`DeferredResult` 超时与错误怎么处理？——`setErrorResult` 与 `Callable` 抛异常都走常规异常处理（例如 `@ExceptionHandler`）；`DeferredResult` 提供 `onTimeout`、`onCompletion` 回调处理超时/完成；超时后需要避免重复写响应，并设置合适的状态码。

**Q71. `Callable` 与 `WebAsyncTask` 有什么区别？**

标准答案：`Callable` 返回后，Spring MVC 调用 `request.startAsync()` 并把 `Callable` 提交到配置的 `AsyncTaskExecutor`，结果就绪后异步派发回来；它无法在方法返回时直接指定超时或执行器。`WebAsyncTask` 包装 `Callable`，可以自定义超时时间与执行器，作为 `Callable` 的增强形式。`Callable` 抛出的异常会按常规异常处理机制处理，`WebAsyncTask` 也可配置超时回调。

追问：默认的 `AsyncTaskExecutor` 适合生产吗？——官方提醒默认执行器在生产负载下并不合适，应通过 `WebMvcConfigurer#configureAsyncSupport` 配置合适的线程池；Spring Boot 自动配置会在存在 `applicationTaskExecutor` 时使用它，并支持 `spring.mvc.async.request-timeout` 设置超时。

**Q72. 异步请求下拦截器的执行顺序有什么不同？**

标准答案：初始请求进入时执行 `preHandle`，控制器返回异步结果后启动异步，`DispatcherServlet` 与 Filter 退出线程；此时不执行 `postHandle` 与 `afterCompletion`，而是执行 `AsyncHandlerInterceptor#afterConcurrentHandlingStarted`。异步派发回来后，拦截器链重新执行 `preHandle`，结果处理完成时执行 `postHandle` 与 `afterCompletion`（含 `ResponseBodyAdvice` 在 `postHandle` 前参与响应体处理）。本机实测 `Callable` 与 `DeferredResult` 的事件序列均为 `[preHandle, async-controller, afterConcurrentHandlingStarted]`，派发后为 `[preHandle, ..., beforeBodyWrite, postHandle, afterCompletion]`。

追问：`CallableProcessingInterceptor` 与 `DeferredResultProcessingInterceptor` 用来做什么？——它们在异步处理生命周期中提供更细粒度回调（并发处理开始、超时、完成后等），适合做异步任务监控、超时清理、上下文传播；普通 `HandlerInterceptor` 的异步钩子只覆盖 `afterConcurrentHandlingStarted`。

**Q73. `ResponseBodyEmitter`、`SseEmitter`、`StreamingResponseBody` 分别适合什么场景？**

标准答案：`ResponseBodyEmitter` 适合逐步发送多个对象、每次经 `HttpMessageConverter` 序列化，完成后 `complete()`；`SseEmitter` 用于 Server-Sent Events（`text/event-stream`），支持命名事件、ID、重连时间等；`StreamingResponseBody` 直接写 `OutputStream`，适合大文件下载或自定义流式协议。`ResponseBodyEmitter` 在 `IOException` 时无需手动 `complete()`：容器 `AsyncListener` 会触发 `completeWithError` 并最终触发一次异步派发用于清理。三者都涉及异步写响应。

追问：为什么 SSE 需要心跳？——Servlet 容器通常不会主动通知应用客户端已断开，只有写失败抛出 `IOException` 时才发现；周期性发送 SSE 注释行或业务数据作为心跳，可以尽早触发写失败并清理连接，避免资源泄漏。线程池与超时要按长连接规模合理配置。

**Q74. Spring MVC 中的反应式返回值如何处理？与 WebFlux 的边界在哪里？**

标准答案：Spring MVC 通过 `ReactiveAdapterRegistry` 适配反应式类型：单值 `Mono`/`CompletionStage` 类似 `DeferredResult`；多值 `Flux` 等在流式媒体类型（`text/event-stream`、`application/jsonl`、`application/x-ndjson`）下类似 `ResponseBodyEmitter`/`SseEmitter`，在非流式媒体类型下收集为 `List` 再返回。MVC 不支持异步/反应式控制器参数，也不支持异步/反应式模型属性；写响应仍是阻塞的，在独立线程经 `AsyncTaskExecutor` 执行；流式支持 back pressure，但不会变成非阻塞 IO。

追问：为什么说“MVC 支持 WebClient 返回 `Flux`”不等于“MVC 就是反应式服务器”？——`Flux` 的适配只是让控制器能消费反应式客户端与仓库结果；底层 Servlet 容器与 MVC 管线仍是同步 Servlet 模型，每次写响应会阻塞线程，需要线程池承载，且不具备 WebFlux 的全链路非阻塞与少量事件循环线程模型。

**Q75. 异步与流式场景的上下文传播要注意什么？**

标准答案：异步任务在独立线程执行时，`ThreadLocal`（例如 MDC、Spring Security 上下文、自定义租户上下文）不会自动传播；需要 Micrometer Context Propagation 与 `ThreadLocalAccessor` 注册相应访问器，或在任务提交时显式传递上下文快照并清理。否则异步日志缺少 traceId、安全上下文为空、流式响应回调中拿不到请求上下文。

追问：如果异步任务中使用了 `RequestContextHolder` 的请求属性会怎样？——请求线程结束后请求上下文通常不可用或已清理；不应在异步线程直接访问请求作用域对象，需要提前抽取所需数据并在异步任务中使用独立对象，或用 `RequestContextHolder` 的显式传播机制（谨慎评估内存与生命周期）。

**Q76. 异步请求常见故障如何排查？**

标准答案：常见现象包括：异步请求一直不返回（超时配置、结果未设置、线程池满）、`DeferredResult` 超时后 503、异步派发后报错或过滤器未执行（Filter 未映射 `ASYNC`）、阻塞线程池导致吞吐下降、SSE 连接泄漏（无心跳/无清理）、异常不出现在 `@ExceptionHandler`（错误发生在异步派发阶段或未通过 `setErrorResult`/抛出传递）。排查步骤：确认 Servlet 容器异步支持与超时；检查 Filter 的 `DispatcherType` 映射；看线程池队列与拒绝策略；核对异步返回类型与 `WebAsyncManager` 的并发结果状态；看 `AsyncRequestTimeoutException` 与 `afterConcurrentHandlingStarted` 日志；用真实容器而非只看 MockMvc 验证响应提交行为。

追问：为什么 MockMvc 测异步请求容易掩盖问题？——MockMvc 不经过真实容器线程调度与响应提交，异步请求需 `asyncStarted()`、`asyncDispatch()` 且默认执行器与超时行为不同；它适合验证事件顺序与结果处理，但不能验证容器异步配置、Filter 映射、连接断开与线程池压力。生产前应补内嵌容器集成测试或压测。

**Q77. 综合题：设计一个“统一的 REST 错误响应 + 请求追踪 + 校验错误处理”方案，需要考虑哪些环节？**

标准答案：链路建议：最外层 `Filter` 生成/接收 `traceId` 写入 MDC 与响应头，并设置请求上下文清理；MVC 层用 `WebMvcConfigurer` 注册拦截器记录耗时；参数校验按两层处理，统一 `@RestControllerAdvice` 处理 `MethodArgumentNotValidException`、`HandlerMethodValidationException`、`MissingServletRequestParameterException`、`HttpMessageNotReadableException` 等并输出 RFC 9457 `ProblemDetail`（或继承 `ResponseEntityExceptionHandler`）；启用 `spring.mvc.problemdetails.enabled` 时自定义 Advice 顺序要排在 Boot 的 `ProblemDetailsExceptionHandler` 之前；异常响应不泄露堆栈/内部类；异步与流式场景确保 Filter 映射 `ASYNC`、上下文传播与超时处理；日志、指标用 Micrometer observation 关联 traceId；最后用 MockMvc + 真实容器验证状态码、媒体类型、响应字段与异步行为。

追问：`ProblemDetail.instance` 在 7.1 下怎么处理？——7.1 不再自动设为请求路径，如果统一错误规范要求 `instance` 表示具体 URI，应在 `ProblemDetail` 中显式设置（例如出错接口的 URI 或文档定义的问题标识符），并确保不把用户可控的敏感内容放进其中；否则保持 `null` 也符合 7.1 默认语义。

**Q78. 综合题：一个请求返回 404，如何按层排查？**

标准答案：先看请求是否进入了 Spring MVC（Filter 日志、`DispatcherServlet` 是否收到、路径是否被 context-path/代理改写）；再确认 `HandlerMapping` 是否有匹配（注意尾部斜杠 7.0 后不再匹配、后缀模式默认关闭、HTTP 方法是否匹配、`consumes`/`produces`/`params`/`headers` 条件是否满足，方法不匹配是 405 不是 404）；若没有任何映射，检查是否有默认静态资源 `/**` handler：存在时资源找不到是 `NoResourceFoundException`，关闭/收窄静态资源后才是 `NoHandlerFoundException`；再检查 `@ExceptionHandler` 或 `@ControllerAdvice` 是否把异常转成 404；最后检查容器错误页/网关是否返回 404（可能根本没到应用）。

追问：如果某条路径在 Controller 里存在但请求返回 404，你会先检查什么？——先检查路径匹配细节：尾斜杠、路径变量、正则约束、HTTP 方法、`params`/`headers` 条件、Servlet 映射前缀（`spring.mvc.servlet.path`）以及是否被接口代理影响导致映射未注册；再用 `RequestMappingHandlerMapping` 的调试日志或 Actuator mappings 端点确认实际注册的映射。

## 实战复盘

> 本段由本人在真实面试后补充：记录被问到的题目、当时答不上来的点、以及需要回到学习笔记补强的位置。

（暂无。）
