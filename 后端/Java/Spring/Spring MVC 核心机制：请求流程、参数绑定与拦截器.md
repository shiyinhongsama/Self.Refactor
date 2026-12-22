---
uid: 2026-12-22-0007
title: Spring MVC 核心机制：请求流程、参数绑定与拦截器
type: concept
domain: 后端
stack: springmvc
topic: SpringMVC/核心机制
status: seed
created: 2026-12-22
updated: 2026-12-22
source:
  - 用户指派学习专题「SpringMVC」（对应面试准备自检清单阶段二 P0「SpringMVC：请求流程、拦截器、参数绑定」），按 AGENTS.md §2.3 通道一与 §5.3 书籍章节标准产出，目录复用 `后端/Java/Spring/`；以下官方文档、发布说明、Spring Boot 4.2.1 源码/文档及本机实测为写作依据
  - https://docs.spring.io/spring-framework/reference/web/webmvc.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/special-bean-types.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/sequence.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/handlermapping-path.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/handlermapping-interceptor.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/exceptionhandlers.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/viewresolver.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/multipart.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/filters.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/message-converters.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/arguments.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/return-types.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/responsebody.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/responseentity.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/modelattrib-method-args.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestparam.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/multipart-forms.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/redirecting-passing-data.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/flash-attributes.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-validation.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-initbinder.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-advice.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-data-binding.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-rest-exceptions.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-async.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc-functional.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc-cors.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc-versioning.html
  - https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-config.html
  - https://docs.spring.io/spring-boot/reference/web/servlet.html
  - https://docs.spring.io/spring-boot/system-requirements.html
  - https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-Versions
  - https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-7.0-Release-Notes
  - https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-7.1-Release-Notes
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/module/spring-boot-webmvc/src/main/java/org/springframework/boot/webmvc/autoconfigure/WebMvcAutoConfiguration.java
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/module/spring-boot-webmvc/src/main/java/org/springframework/boot/webmvc/autoconfigure/DispatcherServletAutoConfiguration.java
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/module/spring-boot-webmvc/src/main/java/org/springframework/boot/webmvc/autoconfigure/WebMvcProperties.java
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/module/spring-boot-webmvc/src/main/java/org/springframework/boot/webmvc/autoconfigure/WebMvcRegistrations.java
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/module/spring-boot-servlet/src/main/java/org/springframework/boot/servlet/autoconfigure/MultipartAutoConfiguration.java
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/module/spring-boot-servlet/src/main/java/org/springframework/boot/servlet/autoconfigure/MultipartProperties.java
  - https://github.com/spring-projects/spring-boot/blob/v4.2.1/core/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/web/WebProperties.java
related:
  - "[[Spring 核心机制：IoC、AOP 与事务]]"
  - "[[Spring Boot 自动装配：约定、条件与配置优先级]]"
  - "[[Spring MVC 核心机制：请求流程、参数绑定与拦截器（面试题）]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/springmvc
  - type/concept
  - status/seed
---

# Spring MVC 核心机制：请求流程、参数绑定与拦截器

Spring MVC 是 Spring Framework 在 Servlet 栈上的 Web 框架。它的核心不是一组注解，而是一条围绕 `DispatcherServlet` 建立起来的请求处理管线：Servlet 容器把请求交给前端控制器，前端控制器找出「哪个方法处理这个请求」，把 HTTP 请求中的数据绑定成方法参数，调用控制器方法，再把返回值转成 HTTP 响应，并在整个过程中穿插拦截器、异常解析器、消息转换器与视图解析器。

这份笔记以 **Spring Framework 7.1.1** 与 **Spring Boot 4.2.1** 为版本基准，按请求经过的顺序拆开这条管线：请求如何进入、路径如何匹配、参数如何绑定与校验、返回值如何写出、拦截器与过滤器各自站在哪一层、异常如何变成 RFC 9457 响应、异步请求如何跨越线程边界。5.x、6.x 到 7.x 之间发生变化的语义会在相应章节单独标注，因为很多流传很广的说法描述的是 5.x 时代的行为。

> 本文的版本与行为核对时间为 2026-12-22。Spring Framework 7.x 仍在演进，涉及具体 API 弃用与移除时，以官方发布说明和源码为准；本文把「文档原文」「发布说明」「本机实测」三类证据分开写，冲突处会并列说明。

## 1 边界、版本与坐标系

### 1.1 Spring MVC 在技术栈中的位置

Java Web 应用的底部是 Servlet 规范：Servlet 容器（Tomcat、Jetty 等）监听端口、解析 HTTP、管理 `Servlet`、`Filter`、`ServletRequest`、`ServletResponse` 与 `ServletContext`。Spring MVC 不替代容器，它在容器之上提供：

- 一个统一的前端控制器 `DispatcherServlet`，接管请求分发；
- 一套把 URL、HTTP 方法、参数、请求头、媒体类型映射到 Java 方法的机制；
- 参数解析与数据绑定、校验、类型转换；
- 返回值处理、HTTP 消息转换、视图解析、内容协商；
- 拦截器、异常处理、异步请求与流式响应；
- 与 Spring 容器、AOP、事务、Bean Validation、Spring Boot 自动配置的集成。

`DispatcherServlet` 本身就是一个 `HttpServlet`。它在 `DispatcherServletProperties` 的 `init` 阶段初始化 `WebApplicationContext` 与特殊 Bean，在 `service`/`doDispatch` 阶段完成一次请求的分发。理解这一点很重要：Spring MVC 的所有能力最终都落在 Servlet API 的 `ServletRequest` 与 `ServletResponse` 之上，容器层面的行为（请求体能否重复读、异步是否启用、错误页如何派发、Filter 是否映射了 `ERROR`/`ASYNC`）会直接决定 MVC 的表现。

```mermaid
flowchart LR
    C["Servlet 容器<br/>Tomcat / Jetty"] --> F["Filter 链<br/>编码、安全、转发头、CORS"]
    F --> D["DispatcherServlet<br/>前端控制器"]
    D --> M["HandlerMapping<br/>URL 与条件匹配"]
    M --> A["HandlerAdapter<br/>参数解析与方法调用"]
    A --> H["Controller / HandlerMethod<br/>业务方法"]
    H --> R["返回值处理<br/>消息转换器 / 视图解析"]
    R --> W["ServletResponse<br/>写回客户端"]
    D -.-> E["HandlerExceptionResolver<br/>异常到响应"]
    classDef container fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef filter fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef mvc fill:#ede7f6,stroke:#5e35b1,color:#4527a0
    classDef handler fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef output fill:#e0f2f1,stroke:#00897b,color:#004d40
    classDef error fill:#ffebee,stroke:#c62828,color:#b71c1c
    class C container
    class F filter
    class D,M,A mvc
    class H handler
    class R,W output
    class E error
```

### 1.2 版本基准与兼容矩阵

Spring Framework 官方版本支持页给出的主版本区间如下：

| 版本 | 状态 | JDK 范围 | Jakarta / Java EE 基线 | 说明 |
|---|---|---|---|---|
| Spring Framework 7.x | 当前生产主线（7.0 于 2025-11 发布，7.1 特性分支 2026-11） | JDK 17–25+；完整测试 LTS 为 17、21、25，生产推荐 JDK 25 或更高 | Jakarta EE 11–12，`jakarta` 命名空间；EE 11 基线为 Servlet 6.1、JPA 3.2、Bean Validation 3.1，早期支持 EE 12（Servlet 6.2、JTA 2.1、JPA 4.0、BV 4.0） | 本文基准为 7.1.1 |
| Spring Framework 6.2 | 第 6 代最后特性分支；开源支持至 2026-06 | JDK 17–25 | Jakarta EE 9–10（Servlet 6.0、JPA 3.1、BV 3.0） | 6.x 末班车 |
| Spring Framework 5.3 | 第 5 代最后特性分支；开源支持已于 2024-08 结束 | JDK 8–21 | Java EE 7–8，`javax` 命名空间（Servlet 4.0、JTA 1.3、JPA 2.2、BV 2.0） | 大量旧资料对应此代 |

Spring Boot 4.2.1 的依赖 BOM 锁定的关键版本为：Spring Framework 7.1.1、Jackson BOM 3.1.9（`tools.jackson` 包名）、Jackson 2 BOM 2.21.9、Jakarta Servlet 6.1.0、Hibernate Validator 9.1.6.Final、Jakarta Validation 3.1.1、Micrometer 1.18.1、Tomcat 11.0.30。Boot 4.2 要求 Java 17+，其 MVC 自动配置直接面向 Framework 7.1 的 API。

### 1.3 Spring MVC 与 Spring WebFlux 的边界

两者共享注解与很多抽象（如 `@RequestMapping`、`@RequestBody`、`ResponseEntity`、`ProblemDetail`），但执行模型不同：

| 维度 | Spring MVC（Servlet 栈） | Spring WebFlux（Reactive 栈） |
|---|---|---|
| 运行基础 | Servlet 容器，Servlet 6.1 基线 | Reactor Netty、Jetty、Tomcat 等，也可跑在 Servlet 容器上 |
| 请求处理线程 | 一个请求由一个容器线程处理（异步返回时线程可退出，完成阶段再派发） | 少量事件循环线程，非阻塞 IO |
| 控制器参数 | 同步参数为主；不支持异步 / 反应式参数类型，也不支持异步 / 反应式模型属性 | 支持 `Mono`、`Flux` 等参数与返回值 |
| 控制器返回值 | 支持 `Callable`、`DeferredResult`、流式类型与反应式返回值适配 | 原生返回 `Mono`/`Flux` |
| 写响应 | 即使是反应式返回值或流式输出，单次写响应仍是阻塞的，并在独立线程执行 | 非阻塞写 |
| 典型场景 | 传统 Servlet 生态、阻塞式数据库驱动、JSP/Thymeleaf MVC、与大量 Servlet Filter/库集成 | 高并发 IO 密集、全链路反应式、SSE/流式网关 |

结论不是「MVC 落后、WebFlux 先进」。选择取决于依赖栈是否阻塞、团队是否接受反应式调试成本，以及是否需要 Servlet 生态的现成组件。Spring MVC 自 6.1 起内置了方法级校验、参数绑定与异步能力也足够覆盖大量业务场景。

## 2 DispatcherServlet、容器与启动

### 2.1 DispatcherServlet 的注册与配置

在传统 Servlet 应用里，`DispatcherServlet` 可以通过 `web.xml` 或 `AbstractDispatcherServletInitializer` 注册；Servlet 3.0+ 容器中，初始化器会同时创建 `DispatcherServlet` 与对应的 `WebApplicationContext`。Spring Boot 通过 `DispatcherServletAutoConfiguration` 自动完成这一步。

Boot 4.2.1 的 `DispatcherServletAutoConfiguration` 关键事实：

- 默认 Bean 名为 `dispatcherServlet` 与 `dispatcherServletRegistration`（常量 `DEFAULT_DISPATCHER_SERVLET_BEAN_NAME`、`DEFAULT_DISPATCHER_SERVLET_REGISTRATION_BEAN_NAME`）。
- 注册的 Servlet 名称为 `dispatcherServlet`，映射路径来自 `spring.mvc.servlet.path`，默认 `/`。
- `loadOnStartup` 默认 `-1`，即懒加载；需要启动时初始化可调 `spring.mvc.servlet.load-on-startup`。
- 若容器中存在 `MultipartConfigElement`，会挂到 `DispatcherServletRegistrationBean` 上，供 Servlet 规范解析 multipart。
- 若上下文里存在 `MultipartResolver` Bean 但名称不叫 `multipartResolver`，自动配置会把它重命名为 `multipartResolver`——`DispatcherServlet` 按固定名称查找 multipart 解析器。
- `DispatcherServlet` 自身属性来自 `WebMvcProperties`：`dispatchOptionsRequest` 默认 `true`，`dispatchTraceRequest` 默认 `false`，`publishRequestHandledEvents` 默认 `true`，`logRequestDetails` 默认 `false`，`logResolvedException` 默认 `false`。

注意 `spring.mvc.servlet.path` 与 `PathPatternParser` 的兼容性问题：Boot 文档明确说明配置该路径前缀与 `PathPatternParser` 不兼容。Spring Framework 7.x 已经默认使用 `PathPatternParser`，且 Boot 4.2.0 起 `spring.mvc.pathmatch.matching-strategy` 已标记为 deprecated for removal（对应的理由是不可再配置路径匹配策略）。因此新项目应保持 `spring.mvc.servlet.path=/`，不要在 Servlet 映射层改变前缀；需要前缀时放到应用上下文路径或网关层更稳妥。

### 2.2 WebApplicationContext 与上下文层级

`DispatcherServlet` 在初始化时查找或创建 `WebApplicationContext`，并把它绑定到 `ServletContext` 与当前请求属性中。传统 WAR 部署下常见父子关系是：

- 根上下文（`ContextLoaderListener` 创建）：业务层、数据源、事务管理器等；
- Servlet 上下文（`DispatcherServlet` 创建）：控制器、`HandlerMapping`、`HandlerAdapter`、`ViewResolver`、`HandlerExceptionResolver` 等 Web 层 Bean。

`DispatcherServlet` 会把当前 `WebApplicationContext` 暴露为请求属性 `DispatcherServlet.WEB_APPLICATION_CONTEXT_ATTRIBUTE`，并同步到 `RequestContextUtils` 的静态方法。Spring Boot 默认只创建一个 `ServletWebServerApplicationContext`，`DispatcherServlet` 直接使用它，因此不存在父子上下文隔离；如果需要隔离，可以手动配置父子上下文，但要清楚 Web 层 Bean 与业务 Bean 的可见性差异。

```mermaid
flowchart TD
    SC["ServletContext<br/>容器全局"] --> ROOT["Root WebApplicationContext<br/>业务 Bean、数据源、事务"]
    ROOT --> SERVLET["DispatcherServlet WebApplicationContext<br/>Controller、HandlerMapping、ViewResolver"]
    SERVLET --> BEANS["MVC 特殊 Bean<br/>HandlerAdapter / ExceptionResolver / MultipartResolver"]
    SERVLET --> CONTR["@Controller / @RestController"]
    ROOT -.->|"父上下文可见性"| SERVLET
    BOOT["Spring Boot 默认形态"] --> SINGLE["ServletWebServerApplicationContext<br/>单一上下文，DispatcherServlet 直接使用"]
    classDef container fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef root fill:#f3e5f5,stroke:#6a1b9a,color:#4a148c
    classDef web fill:#ede7f6,stroke:#5e35b1,color:#4527a0
    classDef bean fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef handler fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef boot fill:#e0f2f1,stroke:#00897b,color:#004d40
    class SC container
    class ROOT root
    class SERVLET web
    class BEANS bean
    class CONTR handler
    class BOOT,SINGLE boot
```

### 2.3 `@EnableWebMvc` 与 Spring Boot 自动配置的边界

Spring Boot 的 `WebMvcAutoConfiguration` 只有在 Servlet Web 应用、类路径存在 `DispatcherServlet` 与 `WebMvcConfigurer`、且容器中**没有** `WebMvcConfigurationSupport` Bean 时才生效。`@EnableWebMvc` 会导入 `DelegatingWebMvcConfiguration`，而它继承自 `WebMvcConfigurationSupport`，因此会触发自动配置退让——这就是「加了 `@EnableWebMvc` 之后 Boot 的静态资源、消息转换器、欢迎页等 MVC 默认配置消失」的机制。

Boot 文档给出三种定制层次：

| 目标 | 做法 | 结果 |
|---|---|---|
| 保留 Boot 默认配置并增加 MVC 定制 | 声明 `WebMvcConfigurer` Bean，**不要**加 `@EnableWebMvc` | Boot 自动配置继续生效，`WebMvcConfigurer` 回调参与配置 |
| 替换 `RequestMappingHandlerMapping`、`RequestMappingHandlerAdapter`、`ExceptionHandlerExceptionResolver` 三个核心组件，同时保留 Boot 定制 | 声明 `WebMvcRegistrations` Bean | 只覆盖这三个组件的创建，其余 Boot 配置继续生效 |
| 完全接管 MVC 配置 | 加 `@EnableWebMvc`，或直接使用 `DelegatingWebMvcConfiguration` | Boot MVC 自动配置退让，由应用自己负责全部 Web MVC 基础设施 |

`WebMvcRegistrations` 的源码注释强调：它用于避免声明自定义 Bean 带来的重复或歧义，同时保证组件仍按 MVC 机制初始化，之后仍可通过 `WebMvcConfigurer` 参与后续配置。

## 3 特殊 Bean 与请求处理主流程

### 3.1 DispatcherServlet 委托的特殊 Bean

「特殊 Bean」是 `DispatcherServlet` 通过类型从上下文中探测并委托工作的框架契约 Bean。Spring Framework 7.1 文档列出的特殊 Bean 如下：

| Bean 类型 | 作用 | 常见实现与说明 |
|---|---|---|
| `HandlerMapping` | 根据请求找到处理器及拦截器链 | 主要实现是 `RequestMappingHandlerMapping`（注解方法）与 `SimpleUrlHandlerMapping`（显式 URL 到处理器注册）；Boot 还会注册静态资源、欢迎页等 `HandlerMapping` |
| `HandlerAdapter` | 调用不同类型的处理器，屏蔽调用细节 | 注解控制器由 `RequestMappingHandlerAdapter` 处理 |
| `HandlerExceptionResolver` | 把异常解析成响应或错误视图 | `ExceptionHandlerExceptionResolver`、`ResponseStatusExceptionResolver`、`DefaultHandlerExceptionResolver` 等 |
| `ViewResolver` | 把逻辑视图名解析为 `View` | `InternalResourceViewResolver`、`FreeMarkerViewResolver`、`ContentNegotiatingViewResolver`、`BeanNameViewResolver` 等 |
| `LocaleResolver` / `LocaleContextResolver` | 解析客户端 Locale 与时区 | Boot 默认 `AcceptHeaderLocaleResolver`，可用 `spring.web.locale-resolver` 切换 |
| `MultipartResolver` | 判断并解析 multipart 请求 | 默认 `StandardServletMultipartResolver`，Bean 名必须为 `multipartResolver` |
| `FlashMapManager` | 存取跨重定向的 Flash 属性 | 默认 `SessionFlashMapManager` |

两点容易过时的认知需要更新：

- **`ThemeResolver` 已不在 7.1 特殊 Bean 表中**。Spring Framework 7.0 发布说明把 `Theme` support 列在移除项中，因此「DispatcherServlet 有九个特殊 Bean 含 ThemeResolver」的说法属于 5.x/6.x 资料。
- `RequestToViewNameTranslator` 仍然存在并用于把无显式视图名的请求转换为默认视图名，但它不在 7.1 的特殊 Bean 表中，不应再按旧版表格把它当作 `DispatcherServlet` 探测的特殊 Bean。

### 3.2 一次同步请求的完整流程

`DispatcherServlet.doDispatch` 的主线可以按下面的顺序理解：

1. 请求进入 `DispatcherServlet`，查找当前 `WebApplicationContext`，并绑定到请求属性。
2. 解析 `Locale`（如果配置了 `LocaleResolver`）；若配置了 `MultipartResolver` 且请求是 multipart，则把请求包装为 `MultipartHttpServletRequest`，使后续参数解析可以访问文件部分。
3. 遍历按顺序排列的 `HandlerMapping`，找到第一个能处理该请求的 `HandlerExecutionChain`（包含 handler 对象与拦截器列表）。没找到时：在 6.1 之后 `throwExceptionIfNoHandlerFound` 默认为 `true`（该属性在 6.1 已 deprecated），会抛出 `NoHandlerFoundException`；若启用了默认 Servlet 处理，未解析的请求会被转发给容器默认 Servlet，此时不会再抛 404。Boot 默认注册了 `/**` 的静态资源 `ResourceHttpRequestHandler`，所以找不到资源时通常抛的是 `NoResourceFoundException`，而不是 `NoHandlerFoundException`。
4. 根据 handler 类型找到匹配的 `HandlerAdapter`；找不到则抛 `ServletException`。
5. 触发拦截器链的 `preHandle`。任意拦截器返回 `false` 时，请求在此终止；已经成功执行 `preHandle` 的拦截器会按逆序触发 `afterCompletion`。
6. `HandlerAdapter.handle` 调用真实处理器。对注解控制器而言，这一步内部依次完成：参数解析（`HandlerMethodArgumentResolver`）、参数校验、方法反射调用、返回值处理（`HandlerMethodReturnValueHandler`）。如果方法是 `@ResponseBody`/`@RestController`，响应体在这一步通过 `HttpMessageConverter` 直接写出；这是理解 `postHandle` 限制的关键。
7. 如果正常返回且是视图渲染路径：把模型数据合并进 `ModelAndView`，交给 `ViewResolver` 得到 `View` 并 `render`。
8. 触发拦截器的 `postHandle`（逆序）；随后渲染视图（或对于 `@ResponseBody`，响应已在前一步写出）。
9. 触发 `afterCompletion`（逆序），无论成功或异常都会执行，用于资源清理。
10. 任何阶段抛出的异常交给 `HandlerExceptionResolver` 链；链返回非空 `ModelAndView` 表示已处理，返回空表示已处理但无需渲染，返回 `null` 则继续下一个解析器。未被 MVC 解析的异常可能被容器捕获并触发 `ERROR` 派发到错误页（Boot 中是 `/error`）。

```mermaid
flowchart TD
    S["请求进入 DispatcherServlet"] --> L["解析 Locale / 包装 Multipart"]
    L --> HM["遍历 HandlerMapping<br/>查找 HandlerExecutionChain"]
    HM --> FOUND{"找到 handler?"}
    FOUND -->|"否"| NF["默认 Servlet / NoHandlerFoundException / 404"]
    FOUND -->|"是"| AD["选择 HandlerAdapter"]
    AD --> PRE["拦截器 preHandle（正序）"]
    PRE --> STOP{"全部返回 true?"}
    STOP -->|"否"| AC1["已通过拦截器的 afterCompletion（逆序）"]
    STOP -->|"是"| HANDLE["HandlerAdapter.handle<br/>参数解析 → 校验 → 调用 → 返回值处理"]
    HANDLE --> OK{"正常完成?"}
    OK -->|"否，抛出异常"| RES["HandlerExceptionResolver 链"]
    OK -->|"是"| POST["拦截器 postHandle（逆序）"]
    POST --> VIEW{"视图渲染路径?"}
    VIEW -->|"是"| RENDER["ViewResolver 找 View<br/>并 render"]
    VIEW -->|"否，@ResponseBody 已写出"| AC2["afterCompletion（逆序）"]
    RENDER --> AC2
    RES --> RESOLVED{"解析器返回非 null?"}
    RESOLVED -->|"是"| RENDER2["渲染错误视图或已写出响应"]
    RESOLVED -->|"否"| AC3["afterCompletion（逆序）"]
    RENDER2 --> AC3
    AC1 --> END["请求结束"]
    AC2 --> END
    AC3 --> END
    classDef entry fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef core fill:#ede7f6,stroke:#5e35b1,color:#4527a0
    classDef handler fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef decision fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef error fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef output fill:#e0f2f1,stroke:#00897b,color:#004d40
    class S entry
    class L,HM,AD,HANDLE,RENDER core
    class PRE,POST,AC1,AC2,AC3 handler
    class FOUND,STOP,OK,VIEW,RESOLVED decision
    class NF,RES error
    class RENDER2,END output
```

这段流程有三个容易被忽略的细节：

- **拦截器的 `afterCompletion` 不是 `postHandle` 的替代**：`postHandle` 在视图渲染前执行，`afterCompletion` 在视图渲染后执行，且异常路径下只有 `afterCompletion`。`HandlerInterceptor` 的 `postHandle` 修改 `ModelAndView` 是常见做法，但修改已经写出的响应体并不可靠。
- **异常解析器可以继续传递**：多个解析器按顺序尝试，前一个返回 `null` 时继续，这允许应用自定义解析器放在合适位置，同时保留框架默认解析器兜底。
- **视图渲染在 `DispatcherServlet` 内完成，而 `@ResponseBody` 序列化在 `HandlerAdapter` 内完成**：两者的提交时机不同，直接决定了「在拦截器里改响应」是否有效。

## 4 路径匹配与请求映射

### 4.1 从 `AntPathMatcher` 到 `PathPatternParser`

旧版 Spring MVC 用 `AntPathMatcher` 在字符串路径上做匹配，需要先把 `requestURI` 整体解码成查找路径。这带来两个问题：编码的保留字符（例如 `%2F`、`%3B`）在解码后可能改变路径结构，形成安全风险；`servletPath` 与 `pathInfo` 在不同容器上的规范化方式也不同，难以与完整 `requestURI` 可靠比较。

`PathPatternParser` 自 Spring Framework 5.3 起可用，6.0 起成为默认；它把模式预解析成 `PathPattern`，把请求路径解析成 `RequestPath`（内部是 `PathContainer`），逐路径段匹配。这样每个路径段可以单独解码和校验，不会因为解码改变段结构。Boot 使用 `PathPatternParser`，且 4.2.0 起 `spring.mvc.pathmatch.matching-strategy` 已标记为 deprecated for removal。Spring Framework 7.0 起 MVC 中的 `PathMatcher` 使用被标记 deprecated，淘汰 `AntPathMatcher` 是既定方向。

### 4.2 PathPattern 语法

| 语法 | 含义 | 示例 |
|---|---|---|
| 字面量 | 精确匹配路径段 | `/spring` 只匹配 `/spring` |
| `?` | 匹配一个字符 | `/a?c` 匹配 `/abc`，不匹配 `/ac` |
| `*` | 匹配路径段内 0 个或多个字符 | `/resources/*.png` |
| `**` | 匹配 0 个或多个路径段 | 只能位于模式开头或结尾 |
| `{name}` | 捕获一个路径段，作为 URI 变量 | `/items/{id}` |
| `{name:regex}` | 用正则约束一个路径段 | `/items/{id:[0-9]+}` |
| `{*path}` | 捕获剩余多个路径段 | `/resources/{*file}` 匹配 `/resources/images/a.png`，变量 `file` 为 `/images/a.png` |

约束条件：

- 每个模式中最多只能有一个 `**` 或 `{*path}`。
- `**` 只允许出现在模式的开头或结尾；`/resources/**/file.png` 这类中部使用是非法的。
- 开头的 `/**` 可以匹配多段，例如 `/**/info` 合法，可匹配 `/info`、`/spring/info`、`/spring/framework/info`。Spring Framework 7.0 进一步增强了开头多段匹配能力，`/**/pages/index.html` 可以匹配 `/pages/index.html`、`/spring/pages/index.html` 等。
- URI 变量支持启动时占位符 `${...}` 与 SpEL 表达式 `#{...}`。使用 SpEL 时要注意求值成本与安全边界：Spring Framework 7.0.8 起 SpEL 默认最多执行 10,000 次操作，超过会抛出异常，可用 `spring.expression.maxOperations` 调整。

### 4.3 映射条件与组合

`@RequestMapping` 及其组合注解（`@GetMapping`、`@PostMapping`、`@PutMapping`、`@DeleteMapping`、`@PatchMapping`）支持以下条件：

- **路径**：一个或多个模式，类级路径与方法级路径组合。同一元素上声明多个 `@RequestMapping`（含组合注解）时，Spring 只使用第一个并给出警告。
- **HTTP 方法**：`method` 属性。不声明时默认匹配所有 HTTP 方法；`@GetMapping` 额外透明支持 `HEAD`——容器会通过响应包装处理 `Content-Length`。
- **请求参数**：`params` 支持「必须存在」`myParam`、「必须不存在」`!myParam`、「值等于」`myParam=myValue`。
- **请求头**：`headers` 支持与 `params` 类似的表达式。
- **请求体可消费类型**：`consumes`，例如 `application/json`；支持否定表达式 `!text/plain`。
- **响应可生产类型**：`produces`，例如 `application/json`；同样支持否定表达式。
- **类级与方法级条件的关系**：`consumes`/`produces` 在类级声明时，方法级声明是**覆盖而不是扩展**；`params`/`headers` 条件会组合继承。这一点在实际排错时很重要——类上写了 `produces = "application/json"`，方法上写 `produces = "text/plain"` 后，类级那条不再合并保留。
- **API 版本**：Spring Framework 7.0 起支持内置 API 版本映射，见 4.5 节。
- **`@HttpExchange`**：Spring Framework 6.0 引入的 HTTP Interface 注解也可用于服务器端控制器映射。

`OPTIONS` 请求：Spring MVC 默认不会把 `OPTIONS` 分发给某个具体控制器方法，而是根据匹配该 URL 的所有 `@RequestMapping` 计算 `Allow` 响应头；如果没有任何方法声明，默认允许 `GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS`。Boot 的 `spring.mvc.dispatch-options-request` 默认为 `true`，使 `OPTIONS` 走 MVC 的这套逻辑；设为 `false` 时会交给容器默认处理。

### 4.4 匹配优先级

当多个模式都能匹配同一请求时，Spring 按 `PathPattern.SPECIFICITY_COMPARATOR` 选具体度最高的模式：

- 每个 URI 变量计 1 分，每个单段通配符（`*`、`?`）计 1 分，每个双通配符（`**` 或 `{*path}`）计 2 分；分数越低越具体。
- 分数相同时，模式越长越具体。
- 分数与长度都相同时，URI 变量数量多于通配符数量的模式更具体。
- 默认的 `/**` 作为兜底模式永远排在最后。
- 带前缀的模式如 `/public/**` 不如不带双通配符的具体模式优先。

需要注意，特异性比较器不会因为 URI 变量带正则就自动提升优先级。本机实测中，同一路径同时声明 `@GetMapping("/items/{id}")` 与 `@GetMapping("/items/{id:\\d+}")` 时，Spring 报 `Ambiguous handler methods mapped for '/items/42'`；也就是说，正则变量与普通变量在特异性评分上没有区别，应用应避免声明重叠的可匹配模式。

```mermaid
flowchart LR
    REQ["HttpServletRequest<br/>requestURI + contextPath"] --> RP["RequestPath / PathContainer<br/>按段解析，不整体解码"]
    RP --> CAND["候选 HandlerMapping<br/>按 order 排序"]
    CAND --> RM["RequestMappingHandlerMapping<br/>收集所有匹配 PathPattern"]
    CAND --> SR["SimpleUrlHandlerMapping<br/>静态资源等"]
    RM --> COND["条件过滤<br/>method / params / headers / consumes / produces / version"]
    COND --> CMP["PathPattern.SPECIFICITY_COMPARATOR<br/>分数低 → 更长 → 变量多 → 双通配符最后"]
    CMP --> BEST["最终 HandlerMethod"]
    SR --> CHAIN["HandlerExecutionChain<br/>handler + 拦截器"]
    BEST --> CHAIN
    CHAIN --> NEXT["交给 HandlerAdapter"]
    classDef input fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef match fill:#ede7f6,stroke:#5e35b1,color:#4527a0
    classDef condition fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef handler fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef output fill:#e0f2f1,stroke:#00897b,color:#004d40
    class REQ input
    class RP,CAND,RM,SR,CMP match
    class COND condition
    class BEST,CHAIN handler
    class NEXT output
```

### 4.5 REST API 版本映射（7.0+）

Spring Framework 7.0 把 API 版本管理放进核心模块，不再需要第三方方案或手写 Header 解析。核心组件包括：

- `ApiVersionStrategy`：集中管理版本解析、版本校验、版本弃用提示。
- `ApiVersionResolver`：决定从请求哪里读取版本。内置支持请求头、查询参数、媒体类型参数、URL 路径段；路径段解析器按索引取段，并配合 `Predicate<RequestPath>` 决定哪些请求算 versioned。
- `ApiVersionParser`：默认 `SemanticApiVersionParser`，解析 `major.minor.patch`，省略 minor/patch 时按 0 处理。
- `@RequestMapping(version = ...)`：支持固定版本 `"1.2"`、基线 `"1.2+"`（表示 1.2 及以上）、以及不写值（匹配任意版本但优先级最低）。多个版本匹配时，选择不超过请求版本的最高且最近版本。
- 异常：缺少必需版本抛 `MissingApiVersionException`（默认 400，可通过配置设 `required=false` 或默认版本）；不支持 / 非法版本抛 `InvalidApiVersionException`（400）；无法满足时抛 `NotAcceptableApiVersionException`（400）。
- 弃用通知：`ApiVersionDeprecationHandler` 可设置 `Deprecation`、`Sunset`、`Link` 响应头，内置 `StandardApiVersionDeprecationHandler` 遵循 RFC 9745 与 RFC 8594。
- Boot 属性：`spring.mvc.apiversion.default`、`required`、`supported`、`detect-supported`，以及 `use.header`、`use.query-parameter`、`use.media-type-parameter`、`use.path-segment`；也可直接声明 `ApiVersionResolver`、`ApiVersionParser`、`ApiVersionDeprecationHandler` Bean。
- 客户端侧：`RestClient`、`WebClient`、`MockMvc`、`WebTestClient` 均支持版本相关配置与断言。

### 4.6 尾斜杠、后缀模式与 RFD 防护

这三个问题常被混在一起讨论，实际上是三件事：

**尾斜杠匹配**：Spring Framework 6.0 把 trailing slash 匹配标记为 deprecated，`trailingSlashMatch` 默认 `false`；7.0 直接移除了 `trailingSlashMatch` 与 `PathPatternParser#matchOptionalTrailingSeparator`。所以 `/items/42/` 不会再匹配 `@GetMapping("/items/{id}")`。Spring Framework 提供 `UrlHandlerFilter` 作为安全替代：按配置对尾斜杠做重定向或请求包装，避免在控制器层重新打开匹配。一个细节是：类级写 `@RequestMapping("/")` 会让该控制器所有方法的映射都带尾斜杠，若应用启用任何尾斜杠处理策略，这个类级映射可能不匹配；没有路径需求时使用不带 `path` 的 `@RequestMapping`。

**后缀模式匹配**：Spring Framework 5.x 允许 `/items/42.json` 匹配 `/items/{id}` 并按扩展名做内容协商；这条路径与 RFD（Reflected File Download）攻击密切相关。Spring Boot 默认禁用 suffix pattern matching（`GET /projects/spring-boot.json` 不匹配 `/projects/spring-boot`）。`favorPathExtension`、`ignoreUnknownPathExtensions` 及其底层 `PathExtensionContentNegotiationStrategy` 在 Spring Framework 7.0 被移除。需要按 URL 选择格式时，官方推荐先考虑查询参数（Boot 可设 `spring.mvc.contentnegotiation.favor-parameter=true`，默认参数名 `format`），再考虑 `Accept` 头，而不是路径扩展名。

**RFD 防护**：禁用后缀匹配本身不足以完全防 RFD。Spring MVC 在响应前会检查：如果请求路径使用了未被允许或未注册内容协商的扩展名，会在响应上追加 `Content-Disposition: inline;filename=f.txt`，强制浏览器以内联方式处理，避免被当作可执行文件下载。这是 CVE-2015-5211 之后的默认防护，不应移除或覆盖这根响应头，除非应用已经明确屏蔽了此类 URL。

## 5 Handler 参数绑定与消息转换

### 5.1 参数解析器总览

控制器方法的参数由 `HandlerMethodArgumentResolver` 组合解析。Spring MVC 7.1 文档列出的参数类型可以按来源分成几组：

| 类别 | 支持类型 | 行为要点 |
|---|---|---|
| Servlet / 请求对象 | `WebRequest`、`NativeWebRequest`、`ServletRequest`、`ServletResponse`、`HttpSession`、`Principal`、`HttpMethod`、`Locale`、`ZoneId`、`InputStream`/`Reader`、`OutputStream`/`Writer`、`HttpEntity<B>` | `Principal` 支持延迟解析；`InputStream`/`OutputStream` 直接读写请求体/响应体 |
| 显式注解参数 | `@PathVariable`、`@MatrixVariable`、`@RequestParam`、`@RequestHeader`、`@CookieValue`、`@RequestBody`、`@RequestPart`、`@ModelAttribute`、`@SessionAttribute`、`@RequestAttribute` | 各注解有独立的 `required`、默认值、类型转换规则 |
| 模型与状态 | `Map`/`Model`/`ModelMap`、`RedirectAttributes`、`Errors`/`BindingResult`、`SessionStatus`、`UriComponentsBuilder` | `Errors`/`BindingResult` 必须紧跟被校验参数；`SessionStatus` 配合类级 `@SessionAttributes` |
| 隐式规则 | 其他简单类型默认按 `@RequestParam` 处理；其他复杂对象默认按 `@ModelAttribute` 处理 | 「简单类型」由 `BeanUtils#isSimpleProperty` 判断；省略注解的写法可读性差，工程中建议显式声明 |
| `Optional` | 可作为多数参数类型的包装 | 等同于 `required=false` |

几个具体语义值得单独说清：

- `@RequestParam` 默认 `required=true`。`name` 与 `value` 互为别名；数组或 `List` 会解析多个同名参数值；不写信参数名且声明为 `Map<String, String>` 或 `MultiValueMap<String, String>` 时，会用全部请求参数填充。声明为简单类型时，即使不写 `@RequestParam`，也会按简单属性处理，但显式写出来更清晰。
- `@PathVariable` 会自动做类型转换（例如转 `Long`、`UUID`、`Enum`），转换失败抛 `TypeMismatchException`。类编译时开启 `-parameters`（Spring Boot Maven/Gradle 插件默认开启）后可以省略注解里的参数名，否则需要显式写 `@PathVariable("id")`。
- `@MatrixVariable` 解析矩阵变量，例如 `/items/42;color=red`，需要启用相应支持或框架默认处理；参数值也可以逗号分隔多值。
- `@RequestBody` 通过 `HttpMessageConverter` 读取请求体并反序列化；`required` 默认 `true`。**表单数据不要用 `@RequestBody`**：Servlet API 读取请求参数时会解析请求体且不能重复读取，`@RequestBody` 会与参数解析冲突。表单用 `@RequestParam` 或 `@ModelAttribute`。
- `@RequestPart` 用于 `multipart/form-data` 中的各个 part，用 `HttpMessageConverter` 把 part 转换成目标类型，因此可以同时接收 JSON 元数据 part 与文件 part：`@RequestPart("meta") Meta meta, @RequestPart("file") MultipartFile file`。它支持 `@Valid`/`@Validated` 校验，默认校验失败抛 `MethodArgumentNotValidException`，也可以紧跟 `Errors`/`BindingResult` 局部处理。
- `@RequestAttribute`/`@SessionAttribute` 从请求属性 / 会话属性取值，与绑定请求参数无关；`@SessionAttributes` 是类级别注解，把模型属性暂存会话，用 `SessionStatus#setComplete()` 结束会话状态。

### 5.2 HttpMessageConverter 默认配置（7.1）

`@RequestBody`、`@RequestPart`、`@ResponseBody`、`ResponseEntity` 等依赖 `HttpMessageConverter` 读写 HTTP 消息。Spring Framework 7.1 文档列出的服务端默认转换器包括（取决于类路径上的依赖）：

- `StringHttpMessageConverter`
- `FormHttpMessageConverter`
- `MultipartHttpMessageConverter`
- `ByteArrayHttpMessageConverter`
- `MarshallingHttpMessageConverter`
- `JacksonJsonHttpMessageConverter`（Jackson 3，`tools.jackson.core:jackson-databind`）
- `JacksonXmlHttpMessageConverter`
- `KotlinSerializationJsonHttpMessageConverter`（不默认配置，注册时需排在同一位置的 Jackson 转换器之前）
- `JacksonCborHttpMessageConverter`
- `SourceHttpMessageConverter`
- `GsonHttpMessageConverter`
- `JsonbHttpMessageConverter`
- `ProtobufHttpMessageConverter`
- `ProtobufJsonFormatHttpMessageConverter`

7.1 有两项与消息转换相关的破坏性变化：

1. **JAXB 转换器在服务端不再自动探测**。`RestTemplate`/`RestClient` 客户端仍会探测 JAXB；Web MVC 服务端若要读写 XML，需要在 `WebMvcConfigurer` 中显式添加 `Jaxb2RootElementHttpMessageConverter`（官方发布说明给出的示例配置类名为 `JaxbConverterConfiguration`）。
2. **`AllEncompassingFormHttpMessageConverter` 被标记 deprecated**，不再默认配置在 HTTP 客户端与服务端。新的拆分是：`MultipartHttpMessageConverter` 专门读写 multipart，`FormHttpMessageConverter` 专门处理 URL encoded 表单。

此外，Spring Framework 7.1 的 `MimeType`/`MediaType` 解析更严格：重复参数、无值参数的解析会失败；服务端收到非法的 `Accept` 头时会返回 406。客户端如果依赖宽松解析，需要清理请求头构造逻辑。

### 5.3 控制器返回值类型

`HandlerMethodReturnValueHandler` 决定返回值如何写响应。7.1 文档支持的类型可分为：

| 返回值类别 | 具体类型 | 处理方式 |
|---|---|---|
| 响应体 | `@ResponseBody` 标注的方法或 `@RestController` 中的普通返回值 | 通过 `HttpMessageConverter` 序列化并写出，响应在 `HandlerAdapter` 内提交 |
| 显式响应 | `ResponseEntity`、`HttpEntity`、`HttpHeaders`、`ErrorResponse`、`ProblemDetail` | 可控制状态码与响应头；`ResponseEntity<Resource>` 可输出文件内容；`ResponseEntity<Mono<T>>`、`ResponseEntity<Flux<T>>` 与 `Mono<ResponseEntity<T>>` 支持异步状态、头、体 |
| 视图 | `String` 逻辑视图名、`View`、`ModelAndView`、`FragmentsRendering`、`Collection<ModelAndView>` | 交给 `ViewResolver`（或直接渲染） |
| 隐式模型与视图 | `Map`/`Model`、`@ModelAttribute` 方法的返回值、其他非简单对象 | 加入模型；请求路径可推导默认视图名时经 `RequestToViewNameTranslator` 转换，否则可能只返回模型 |
| 空值 | `void` | 有 `ServletResponse`/`OutputStream` 参数、`@ResponseStatus`、已做 ETag/Last-Modified 检查时视为已处理；否则 REST 场景表示无响应体，HTML 场景使用默认视图名 |
| 异步单值 | `DeferredResult<V>`、`Callable<V>`、`CompletionStage<V>`、`CompletableFuture<V>` | 交给异步处理管线，完成后重新派发并继续返回值处理 |
| 流式 | `ResponseBodyEmitter`、`SseEmitter`、`StreamingResponseBody` | 异步写多个对象或直接写 `OutputStream` |
| 反应式 | 经 `ReactiveAdapterRegistry` 注册的类型（如 `Mono`、`Flux`、RxJava 类型） | 单值类比 `DeferredResult`；多值在流式媒体类型下类比 `ResponseBodyEmitter`，否则收集为列表 |
| 未识别 | 其他返回值 | 作为模型属性，简单类型则保持未解析 |

关于异步返回值，文档中存在一处需要并列注明的冲突：Spring Framework 7.1 的 `return-types` 参考表仍列出 `ListenableFuture<V>`，但 Spring Framework 7.0 发布说明已把 `ListenableFuture` 列入移除项（以 `CompletableFuture` 取代），且本机 `spring-core-7.1.1.jar` 中不存在 `ListenableFuture` 类。新代码应使用 `CompletionStage` 或 `CompletableFuture`，不要依据旧表使用 `ListenableFuture`。

### 5.4 参数解析、调用与返回值的内部管线

注解控制器最终由 `RequestMappingHandlerAdapter` 执行。它持有一组 `HandlerMethodArgumentResolver` 与一组 `HandlerMethodReturnValueHandler`，按顺序尝试解析或处理。一次调用大致如下：

```mermaid
flowchart TD
    START["HandlerMethod 被选中"] --> ARG["遍历 HandlerMethodArgumentResolver<br/>@RequestParam / @PathVariable / @RequestBody / @ModelAttribute ..."]
    ARG --> CONV["类型转换与数据绑定<br/>ConversionService / Formatter / PropertyEditor"]
    CONV --> VAL{"需要校验?"}
    VAL -->|"是"| BV["Bean Validation 或方法校验<br/>失败进入异常处理"]
    VAL -->|"否"| INV["反射调用控制器方法"]
    BV -->|"通过"| INV
    INV --> RET["遍历 HandlerMethodReturnValueHandler"]
    RET --> BODY{"返回值写响应体?"}
    BODY -->|"是"| MC["HttpMessageConverter<br/>序列化并写出响应"]
    BODY -->|"否"| VH["视图 / 模型 / 异步返回值处理"]
    VH --> VIEW["ViewResolver 渲染或异步派发"]
    MC --> DONE["响应提交"]
    VIEW --> DONE
    classDef entry fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef resolve fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef invoke fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef decide fill:#ede7f6,stroke:#5e35b1,color:#4527a0
    classDef validate fill:#f3e5f5,stroke:#6a1b9a,color:#4a148c
    classDef output fill:#e0f2f1,stroke:#00897b,color:#004d40
    classDef error fill:#ffebee,stroke:#c62828,color:#b71c1c
    class START entry
    class ARG,CONV,MC,VIEW resolve
    class INV invoke
    class VAL,BODY,VH,RET decide
    class DONE output
    class BV validate
```

`MultipartFile`、`Part` 等文件参数也通过参数解析器注入，但底层依赖 `MultipartResolver` 提前把请求包装成 `MultipartHttpServletRequest`。Spring Boot 默认使用 `StandardServletMultipartResolver`（基于容器解析，Servlet 注册需 `MultipartConfigElement`），由 `MultipartAutoConfiguration` 自动配置：

- `spring.servlet.multipart.enabled` 默认 `true`；
- `max-file-size` 默认 1MB，`max-request-size` 默认 10MB，`file-size-threshold` 默认 0，`location` 默认空（容器临时目录）；
- `resolve-lazily` 默认 `false`，`strict-servlet-compliance` 默认 `false`；
- `MultipartConfigElement` 由 `MultipartConfigFactory` 创建并注册到 `DispatcherServlet`；
- 使用自定义 `MultipartResolver` 时，Bean 名仍必须是 `multipartResolver`。

## 6 数据绑定、校验与安全边界

### 6.1 WebDataBinder 与两种绑定方式

Spring MVC 为每个请求创建独立的 `WebDataBinder`，它继承 `DataBinder` 并增加 Web 场景能力（如处理 multipart 文件、绑定请求参数名、记录校验结果）。数据绑定解决的是「把 HTTP 请求里的字符串参数转换成 Java 对象」的问题，有两类实现路径：

- **属性绑定（setter binding）**：调用对象 setter 或直接写字段，按属性路径绑定，例如 `address.city`、`items[0].name`。
- **构造器绑定（constructor binding）**：调用主构造器或单构造器，通过参数名绑定，支持 `record` 与不可变对象，官方推荐优先使用。

Spring Framework 7.1 文档说明：`@ModelAttribute` 默认同时启用构造器绑定与属性绑定；官方推荐使用专用的 Web 输入对象，或只使用构造器绑定。属性绑定时应通过 `allowedFields` 明确白名单，防止请求参数写入不该被写入的字段（mass assignment）。7.1 引入的 `declarativeBinding` 模式让构造器绑定始终启用，而 setter 绑定只有在显式设置 `allowedFields` 时才启用。构造器参数名默认可通过 `@BindParam` 自定义对应的请求参数名；构造器绑定也支持 `List`、`Map`、数组（逗号分隔或 `accounts[2].name`、`account[KEY].name` 形式）。

`@ModelAttribute` 的绑定来源与创建规则：

- 绑定来源包括请求参数（表单数据与查询参数）、URI 变量、请求头。请求头绑定按字段名匹配时，头名会去掉连字符，且**不会覆盖**同名请求参数。
- 如果模型里已经存在同名属性、会话里有同名属性、或存在能把请求值转换成目标类型的 `Converter`，可以复用而不是新建对象。
- 否则使用默认构造器，或者使用主构造器/单构造器创建对象。
- 返回 `@ModelAttribute` 的方法会把结果自动加入模型；`@ModelAttribute(binding = false)` 表示不进行数据绑定，适合只往模型添加对象而不从请求取值的方法参数。

### 6.2 `@InitBinder` 与全局格式化

`@InitBinder` 方法用于在绑定前定制 `WebDataBinder`：

- 定义在 `@Controller` 中只作用于当前控制器；定义在 `@ControllerAdvice` 中全局生效。
- 可以注册 `PropertyEditor`、`Converter`、`Formatter`，也可以设置 `allowedFields` 等配置。
- 可以提供 `@InitBinder("user")` 按 model attribute 名称限定作用范围。
- `@InitBinder` 方法可以接收大多数 `@RequestMapping` 参数的绑定目标，但**不能**接收 `@ModelAttribute` 参数；这是常见坑点，`@InitBinder` 方法签名里写 `@ModelAttribute UserForm form` 会失败。
- 全局的类型转换与格式化优先通过 `FormattingConversionService` 注册 `Converter`/`Formatter`，而不是在每个控制器里重复写 `@InitBinder`。

Spring Boot 的 MVC `ConversionService` 与 Spring Boot 环境使用的 `ApplicationConversionService` 不是同一个体系：`java.time.Period`、`Duration`、`DataSize` 的转换在 MVC 参数绑定中默认不可用，`@DurationUnit`、`@DataSizeUnit` 也会被忽略。需要在 `WebMvcConfigurer#addFormatters` 中注册，或调用 `ApplicationConversionService` 的静态方法补齐。Boot 的 `spring.mvc.format.*` 默认使用本地化短格式：`date` 默认 `ofLocalizedDate(FormatStyle.SHORT)`（用于 `java.util.Date`、`LocalDate`），`time` 默认 `ofLocalizedTime(FormatStyle.SHORT)`（用于 `LocalTime`、`OffsetTime`），`date-time` 默认 `ofLocalizedDateTime(FormatStyle.SHORT)`（用于 `LocalDateTime`、`OffsetDateTime`、`ZonedDateTime`）。

### 6.3 两层校验与其异常

Spring MVC 7.1 的校验分为两个层次，理解这两个层次是避免 `@Validated` 配置冲突的关键：

**第一层：单参数 Bean Validation**。当 `@ModelAttribute`、`@RequestBody`、`@RequestPart` 参数上有 `@jakarta.validation.Valid` 或 Spring 的 `@Validated`，且满足以下条件时，对该参数单独做 Bean Validation：

- 参数是命令对象，而不是 `Map`、`Collection` 等容器；
- 方法签名中该参数后面没有紧跟 `Errors` 或 `BindingResult`；
- 该方法不触发方法级校验（见第二层）。

失败时抛 `MethodArgumentNotValidException`，对应 HTTP 400。

**第二层：方法校验（method validation）**。当 `@Constraint` 注解（例如 `@Min`、`@NotBlank`）直接写在控制器方法参数上，或写在方法上约束返回值时，触发方法级校验。它由 Spring Framework 6.1 起内置支持，会覆盖同一方法上本来可能进行的单参数校验：方法校验会同时校验方法参数约束与通过 `@Valid` 引入的嵌套约束。失败时抛 `HandlerMethodValidationException`。

文档明确强调：

- 应用应同时处理 `MethodArgumentNotValidException` 与 `HandlerMethodValidationException`，因为根据方法签名不同，两者都可能出现；两者结构相似，前者对应单个对象，后者对应按方法参数分组的 `List<ParameterValidationResult>`，可遍历或提供 Visitor 回调。
- `@Valid` 不是约束注解，它只表示对对象内部约束做嵌套校验；`@NotNull` 才是约束注解。因此在 `@Valid` 参数上再加 `@NotNull` 会触发方法校验。
- 如果控制器类上有类级 `@Validated`，Spring 会通过 AOP 代理走类级方法校验；要使用 Spring MVC 6.1+ 内置方法校验，**必须移除控制器上的类级 `@Validated`**。
- 方法校验可以与 `Errors`/`BindingResult` 共用，但只有在所有校验错误都落在紧跟 `Errors` 的参数上时控制器方法才会被调用；如果其他没有 `Errors` 的参数也有错误，仍抛 `HandlerMethodValidationException`。

`Validator` 可通过 MVC 配置全局设置，也可通过 `@Controller` 或 `@ControllerAdvice` 中的 `@InitBinder` 局部设置，还支持多个校验器。

```mermaid
flowchart TD
    P["控制器方法参数"] --> Q1{"参数上有直接的 @Constraint<br/>（@Min / @NotBlank 等）<br/>或返回值有约束?"}
    Q1 -->|"是"| MV["方法校验<br/>覆盖参数约束与 @Valid 嵌套"]
    MV --> MVOK{"全部通过?"}
    MVOK -->|"否"| HME["HandlerMethodValidationException<br/>按参数分组，需全局/局部处理"]
    MVOK -->|"是"| CALL["调用控制器方法"]
    Q1 -->|"否"| Q2{"参数上有 @Valid / @Validated<br/>且是命令对象、后无 Errors?"}
    Q2 -->|"是"| BV["单参数 Bean Validation"]
    BV --> BVOK{"全部通过?"}
    BVOK -->|"否"| MANE["MethodArgumentNotValidException"]
    BVOK -->|"是"| CALL
    Q2 -->|"否，有 Errors/BindingResult"| LOCAL["校验错误写入 BindingResult<br/>方法仍被调用"]
    LOCAL --> CALL
    MANE --> ERR["统一异常处理<br/>RFC 9457 / 自定义响应"]
    HME --> ERR
    classDef input fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef decide fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef valid fill:#ede7f6,stroke:#5e35b1,color:#4527a0
    classDef pass fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef error fill:#ffebee,stroke:#c62828,color:#b71c1c
    class P input
    class Q1,Q2,MVOK,BVOK decide
    class MV,BV,LOCAL valid
    class CALL pass
    class HME,MANE,ERR error
```

### 6.4 绑定安全：嵌套深度与白名单

Spring Framework 7.1 强化了嵌套路径深度限制，用于缓解通过构造极深属性链消耗栈 / CPU 的攻击：

- `WebDataBinder` 的属性绑定（setter binding）默认最多 5 层嵌套。文档示例：`address.country.name` 深度为 2；`order.customer.address.country.region.name` 深度为 5。
- 普通 `DataBinder`、`BeanWrapper` 以及构造器绑定默认上限为 100 层。
- Spring Framework 7.1.1 起，如果请求参数超过嵌套深度限制且参数以目标对象属性开头，返回 HTTP 400；不对应目标对象属性的超限参数仍被忽略。7.1.0 的行为不同：默认深度 100，setter 绑定超限被忽略，构造器绑定超限返回 500。JSON 请求体不走 `WebDataBinder`，不受此限制；通过 `BindingResult` 访问嵌套字段也不受此限制。
- 需要更深的合法结构时，可通过 `WebDataBinder#setMaxNestedPathDepth` 或 `ConfigurableWebBindingInitializer` 调整；构造器绑定可用 `setMaxNestedConstructorDepth` 单独调整。
- 7.1 中 `DataBinder.disallowedFields` 被标记 deprecated，原因是黑名单容易与属性名失配，推荐改用构造器绑定、专用输入对象或 `allowedFields` 白名单。`allowedFields` 支持属性路径模式：`address`、`person.address.city`、`addresses[0].city`、`map[key]`、`map*` 等。

工程上的结论：对外的 Web 输入对象应是专用的、不可变的，字段数量有限；不要直接把 JPA Entity 或领域模型作为 `@ModelAttribute` / `@RequestBody` 参数，否则绑定面过大，难以审计。

## 7 返回值、视图解析与响应写出

### 7.1 内容协商

内容协商决定响应使用什么媒体类型。Spring MVC 默认的 `ContentNegotiationManager` 主要检查 `Accept` 请求头；`favorPathExtension` 相关的路径扩展名策略已在 7.0 移除。若确实需要按 URL 选择格式，官方建议优先使用查询参数：`ContentNegotiationManager` 可通过配置支持 `format` 参数，Spring Boot 对应属性是 `spring.mvc.contentnegotiation.favor-parameter=true`，参数名可用 `parameter-name` 配置。`ContentNegotiationManager` 也可以完全自定义，加入自定义 `ContentNegotiationStrategy`。

`ContentNegotiatingViewResolver` 是一个特殊的 `ViewResolver`：它自己不做视图解析，而是按 `order` 委托给其他 `ViewResolver`，并根据请求媒体类型选择最合适的 `View`。它支持 `Accept` 通配符（如 `text/*`）与查询参数（如 `?format=pdf`）等协商方式。注意它需要至少有一个可委托的 `ViewResolver` 才会工作。

### 7.2 ViewResolver 链与重定向 / 转发

视图解析器按 `order` 排序，order 越大越靠后。常见实现：

| ViewResolver | 作用 | 注意 |
|---|---|---|
| `AbstractCachingViewResolver` | 缓存解析过的 `View` | 缓存可关闭，调试时有用 |
| `UrlBasedViewResolver` | 基于 URL 的视图解析基类，支持前缀/后缀 | 常见于 JSP/HTML 模板 |
| `InternalResourceViewResolver` | 解析 `InternalResourceView`，通过 `RequestDispatcher` 转发 | **必须放在 ViewResolver 链的最后**，否则会吞掉后续解析器 |
| `FreeMarkerViewResolver` | FreeMarker 模板 | Spring Boot 可自动配置 |
| `BeanNameViewResolver` | 把视图名解析为容器中同名的 `View` Bean | 适合自定义视图或错误视图 |
| `ContentNegotiatingViewResolver` | 委托并做媒体类型匹配 | 不直接解析视图 |

特殊前缀：

- `redirect:xxx` 生成重定向；默认相对当前 Servlet 上下文，也可以写绝对 URL。
- `forward:xxx` 生成 `InternalResourceView`，调用 `RequestDispatcher.forward()` 转发到当前应用的另一个路径。
- `RedirectAttributes` 用于重定向传参：默认情况下所有模型属性都会作为 URI 模板变量或剩余原始类型/集合/数组作为查询参数附加；声明了 `RedirectAttributes` 参数后，只有其中的属性用于重定向。`ignoreDefaultModelOnRedirect` 默认 `false`（旧行为会把默认模型带过去），官方推荐新应用设为 `true`。
- `FlashMap` 用于跨重定向传递属性：`RedirectView` 根据目标路径和查询参数把输出 `FlashMap` 存起来，`FlashMapManager` 在下一个请求匹配输入 `FlashMap`。可以从 `RequestContextUtils` 获取 input/output `FlashMap`，或直接使用 `RedirectAttributes#addFlashAttribute`。Flash 属性存在会话中并在匹配请求里取出，适合「重定向后显示一次性提示」；不要用它传敏感数据。

### 7.3 Spring Boot 的静态资源与欢迎页

Spring Boot 文档与 `WebMvcAutoConfiguration` 源码的一致行为：

- 默认静态资源位置为 classpath 下的 `/META-INF/resources/`、`/resources/`、`/static/`、`/public/`，以及 Servlet 根目录 `/`；由 MVC 的 `ResourceHttpRequestHandler` 提供，默认映射为 `/**`（`spring.mvc.static-path-pattern`）。
- `spring.web.resources.static-locations` 可替换默认位置；配置后会额外加上 ServletContext 根路径 `/`。
- WebJars 默认映射 `/webjars/**` 到 `classpath:/META-INF/resources/webjars/`，路径模式可用 `spring.mvc.webjars-path-pattern` 调整。
- 欢迎页查找顺序：先找静态位置中的 `index.html`，再找模板引擎的 `index` 模板。`WelcomePageHandlerMapping` 在 `RouterFunctionMapping`、`RequestMappingHandlerMapping` 之后被探测，因此显式路由优先；favicon 自动检查 `favicon.ico`。
- `spring.web.resources.add-mappings=false` 关闭静态资源映射；也可把 `spring.mvc.static-path-pattern` 改为更具体的模式（如 `/resources/**`）。
- 资源链（resource chain）：通过 `spring.web.resources.chain.*` 启用内容哈希或固定版本策略，并由 `ResourceUrlEncodingFilter` 支持模板中的 URL 重写；Thymeleaf 与 FreeMarker 自动配置会处理资源 URL，JSP 需要手动声明这个 Filter。
- 静态资源找不到时，`ResourceHttpRequestHandler` 抛 `NoResourceFoundException`；由于默认有 `/**` 静态资源映射，未匹配任何控制器的请求通常也能找到一个 handler，因此不会抛 `NoHandlerFoundException`。要把未匹配请求变成 `NoHandlerFoundException`，需要收窄静态资源映射或关闭它。
- 类路径根位置的 `classpath:` 或 `classpath:/` 在 7.1 中作为静态资源位置会在启动时直接抛 `IllegalArgumentException`，不要再这样配置。

### 7.4 响应路径总览

```mermaid
flowchart TD
    RET["控制器返回值"] --> KIND{"返回值类型"}
    KIND -->|"@ResponseBody / ResponseEntity<br/>ProblemDetail / ErrorResponse"| BODY["HttpMessageConverter 选择<br/>基于 Accept 与 produces"]
    BODY --> NEG{"找到可写的转换器?"}
    NEG -->|"是"| WRITE["序列化并写出响应<br/>（HandlerAdapter 阶段提交）"]
    NEG -->|"否"| EX406["HttpMediaTypeNotAcceptableException<br/>通常 406"]
    KIND -->|"String 视图名 / View / ModelAndView"| VR["ViewResolver 链按 order 解析"]
    VR --> FOUNDV{"找到 View?"}
    FOUNDV -->|"是"| RENDER["View.render(model, request, response)"]
    FOUNDV -->|"否"| ERR["视图解析异常"]
    KIND -->|"Map / 非简单对象 / void"| IMPL["加入模型 / 推导默认视图名<br/>RequestToViewNameTranslator"]
    IMPL --> VR
    KIND -->|"异步 / 流式 / 反应式"| ASYNC["异步处理管线<br/>见第 10 节"]
    ASYNC --> RET
    RET -.->|"抛出异常"| ERRORPATH["交给 HandlerExceptionResolver<br/>见第 9 节"]
    classDef input fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef decide fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef conv fill:#ede7f6,stroke:#5e35b1,color:#4527a0
    classDef output fill:#e0f2f1,stroke:#00897b,color:#004d40
    classDef error fill:#ffebee,stroke:#c62828,color:#b71c1c
    class RET input
    class KIND,NEG,FOUNDV decide
    class BODY,VR,RENDER,IMPL,ASYNC conv
    class WRITE output
    class EX406,ERR,ERRORPATH error
```

图中 `BODY` 写响应发生在 `HandlerAdapter` 内部；视图渲染则发生在 `DispatcherServlet` 拿到 `ModelAndView` 之后。因此 `postHandle` 看到的是「未被 `@ResponseBody` 写出的视图响应」，而 `ResponseBodyAdvice` 才是注入响应体处理逻辑的位置。

## 8 拦截器、过滤器、AOP 与响应通知

### 8.1 HandlerInterceptor 的生命周期

`HandlerInterceptor` 是 Spring MVC 层的拦截器，只有请求被某个 `HandlerMapping` 映射到 handler 后才会执行。接口有三个默认方法：

- `preHandle`：在调用 handler 前执行，返回 `false` 中止后续链；
- `postHandle`：在 handler 执行成功后、视图渲染前执行，可以修改 `ModelAndView`；
- `afterCompletion`：请求完成后执行，无论成功或异常，用于清理资源。

在异步请求中，初始请求线程退出前不会执行 `postHandle`/`afterCompletion`，而是由 `AsyncHandlerInterceptor` 的 `afterConcurrentHandlingStarted` 接管。异步派发回来后，拦截器链会重新走 `preHandle`、`postHandle`、`afterCompletion`。本机实测的事件顺序印证了这一点（见第 12 节）。

`postHandle` 的一个硬限制：当返回值走 `@ResponseBody`、`ResponseEntity` 等消息转换路径时，响应已经在 `HandlerAdapter` 内写出并提交；此时 `postHandle` 再修改响应头或响应体通常无效，也没有意义。官方文档明确把这一点作为拦截器的边界，需要修改响应体或响应头应使用 `ResponseBodyAdvice`，或者改成在 `preHandle` 中提前设置头。

拦截器的安全提醒：拦截器**不是安全边界**。它只覆盖被 MVC 映射到的请求，静态资源、未匹配路径、容器错误页、异步派发等路径未必经过预期的拦截器；路径匹配与容器转发行为也可能造成绕过。认证、授权、CSRF、CORS 等安全能力应依赖 Spring Security 的 Filter 链；拦截器适合做请求日志、上下文设置、模型补充等应用层横切逻辑。

注册方式：

- 使用 Java 配置时，`WebMvcConfigurer#addInterceptors(InterceptorRegistry)` 注册的拦截器只会传给该配置管理的 `HandlerMapping`。
- 使用 XML `<mvc:interceptors>` 注册了 `MappedInterceptor` Bean 时，该 Bean 会被任何 `HandlerMapping` 探测到。
- 拦截器的顺序由注册顺序 / order 决定；`preHandle` 正序执行，`postHandle` 与 `afterCompletion` 逆序执行。

### 8.2 过滤器、拦截器、AOP 与 ResponseBodyAdvice 的分工

| 机制 | 所在层 | 能拿到什么 | 不能做什么 |
|---|---|---|---|
| Servlet `Filter` | 容器层，`DispatcherServlet` 之外 | 原始 `ServletRequest`/`ServletResponse`，可以包装请求和响应 | 不知道 MVC handler、模型、`@RequestBody` 对象；`ERROR`/`ASYNC` 派发需显式映射才生效 |
| `HandlerInterceptor` | MVC 映射之后 | handler 对象、`ModelAndView`、请求/响应 | 不是安全边界；不能可靠修改已通过 `@ResponseBody` 提交的响应 |
| `@ControllerAdvice` + `@InitBinder` / `@ModelAttribute` | MVC 绑定与模型阶段 | 绑定器、模型 | 不直接包裹控制器调用（交互顺序有特定规则） |
| AOP（方法代理） | Spring Bean 方法调用层 | 任意 Spring Bean 方法，可包裹控制器方法 | 控制器被接口代理等问题会影响 MVC 发现；方法执行时部分 MVC 上下文已就绪但没有 Servlet Filter 那样早 |
| `ResponseBodyAdvice` | `@ResponseBody` 消息转换前 | 即将序列化的 body、`ServerHttpRequest`/`ServerHttpResponse`、`HandlerMethod` | 只作用于消息转换响应体路径，不作用于视图渲染或已流式写出的内容 |

Spring Framework 7.1 对控制器 AOP 代理的一个变化：如果控制器实现了接口并被接口代理，自 6.0 起 MVC 不再仅凭接口上的 type-level `@RequestMapping` 识别控制器；推荐使用 class-based proxying，或在接口上也标注 `@Controller`。如果 `@Transactional` 直接加在控制器上（不推荐，但确实有代码这样做），应显式启用 class-based 代理，避免映射丢失。

```mermaid
flowchart LR
    F1["Filter 链<br/>可在 DispatcherServlet 前后包装请求/响应"] --> D["DispatcherServlet"]
    D --> I1["HandlerInterceptor.preHandle"]
    I1 --> AOP1["AOP 代理（若控制器被代理）"]
    AOP1 --> C["Controller 方法"]
    C --> B["ResponseBodyAdvice.beforeBodyWrite<br/>仅 @ResponseBody 路径"]
    B --> MC["HttpMessageConverter 写响应"]
    MC --> I2["HandlerInterceptor.postHandle<br/>响应体此时已提交"]
    I2 --> I3["HandlerInterceptor.afterCompletion"]
    I3 --> F2["Filter 后置逻辑"]
    C -.->|"视图渲染路径"| V["View.render"]
    V --> I3
    classDef filter fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef mvc fill:#ede7f6,stroke:#5e35b1,color:#4527a0
    classDef interceptor fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef handler fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef output fill:#e0f2f1,stroke:#00897b,color:#004d40
    class F1,F2 filter
    class D,AOP1,MC,V mvc
    class I1,I2,I3 interceptor
    class C,B handler
    class MC output
```

### 8.3 Spring 提供的内置 Filter

`org.springframework.web.filter` 下有一组常用 Filter，理解它们有助于定位「为什么 PUT 表单拿不到参数」「为什么 Forwarded 头没有生效」「为什么异步请求卡住」：

- `GenericFilterBean`：Spring 风格 Filter 基类，支持 Bean 初始化与配置属性。
- `OncePerRequestFilter`：保证每个请求只执行一次；默认只处理 `REQUEST` 派发，子类可重写 `shouldNotFilterAsyncDispatch` / `shouldNotFilterErrorDispatch` 决定是否处理 `ASYNC`、`ERROR`。
- `FormContentFilter`：让 `PUT`/`PATCH`/`DELETE` 请求中的 `application/x-www-form-urlencoded` 表单数据也能通过 `getParameter*` 读取。Spring Boot 中由 `spring.mvc.formcontent.filter.enabled` 控制，默认 `true`（`OrderedFormContentFilter`）。
- `ForwardedHeaderFilter`：处理 `Forwarded` 或 `X-Forwarded-*` 头，让应用拿到原始协议、主机、端口与上下文路径。安全上必须只让受信代理设置这些头，且 `removeOnly` 模式可移除未经信任的头。Spring Framework 7.1 把无参构造器标记 deprecated，新构造器显式选择使用标准 `Forwarded` 还是 `X-Forwarded` 系列；`X-Forwarded-Prefix` 需要单独开启。使用该 Filter 时要把它映射到 `DispatcherType.ASYNC` 与 `ERROR`（如果应用依赖它处理异步/错误派发），否则这些派发看不到正确的转发头。
- `ShallowEtagHeaderFilter`：缓存响应内容并计算 MD5 生成 ETag；它节省的是带宽而不是 CPU（响应仍需完整生成），兼容异步时需把异步派发映射进来。
- CORS Filter：`@CrossOrigin` 默认无需额外配置；需要全局 CORS 时用 `WebMvcConfigurer#addCorsMappings`。如果应用同时使用 Spring Security，应使用 Spring Security 内置的 `CorsFilter` 并放在安全 Filter 之前。
- `UrlHandlerFilter`：处理尾斜杠策略（重定向或包装路径），是 7.0 移除 `trailingSlashMatch` 后的安全替代，避免在控制器映射中恢复不安全工作方式。
- `HiddenHttpMethodFilter`：把表单隐藏字段 `_method` 转换成 PUT/DELETE/PATCH 等 HTTP 方法；Spring Boot 中通过 `spring.mvc.hiddenmethod.filter.enabled` 开启（默认不开启）。
- `RequestContextFilter`：把当前请求绑定到 `RequestContextHolder`，供非 MVC 线程访问请求上下文；Boot 在缺少时按需注册。

## 9 异常处理与 RFC 9457 Problem Details

### 9.1 HandlerExceptionResolver 链

`DispatcherServlet` 捕获异常后按顺序询问 `HandlerExceptionResolver`：

| 解析器 | 作用 | 常见行为 |
|---|---|---|
| `ExceptionHandlerExceptionResolver` | 调用 `@ExceptionHandler` 方法 | 支持局部控制器方法、`@ControllerAdvice` 全局处理器 |
| `ResponseStatusExceptionResolver` | 处理 `ResponseStatusException` 与 `@ResponseStatus` 标注的异常 | 按异常携带的状态码与原因响应 |
| `DefaultHandlerExceptionResolver` | 处理 Spring MVC 的标准异常 | 如 `HttpRequestMethodNotSupportedException` 转 405、`HttpMediaTypeNotSupportedException` 转 415、`NoHandlerFoundException` 转 404 等 |
| `SimpleMappingExceptionResolver` | 把异常类名映射到错误视图名 | 传统 MVC 视图错误页 |

解析器按 `order` 排序，`order` 越大越晚；Spring MVC 配置会自动声明内置解析器。解析器返回值语义：

- 返回 `ModelAndView`：表示已解析，需要渲染对应视图；
- 返回空 `ModelAndView`（没有 model）或显式设置状态：表示已处理；如果响应已被提交或设置了错误状态，就不能再转向错误页；
- 返回 `null`：未处理，继续下一个解析器。

如果异常未被解析或响应发送了错误状态，Servlet 容器可以执行 `ERROR` 派发；Spring Boot 将其路由到 `/error`，使用 `ErrorController` / `BasicErrorController` 生成 JSON 或 HTML 错误响应。Boot 中 `spring.mvc.problemdetails.enabled=true` 启用 RFC 9457 风格的问题详情处理。

### 9.2 `@ExceptionHandler` 与 `@ControllerAdvice`

- 同一控制器内的 `@ExceptionHandler` 方法（局部）优先于 `@ControllerAdvice` 中的全局处理器。
- `@ControllerAdvice` 可以选择性地通过 `annotations`、`basePackages`、`assignableTypes` 限定作用范围；运行时选择器的大量使用会对性能有影响，能用静态范围就不要依赖运行时匹配。
- `@RestControllerAdvice` 等价于 `@ControllerAdvice` + `@ResponseBody`，返回对象直接序列化。
- 自 Spring Framework 5.3 起，`@ControllerAdvice` 中的 `@ExceptionHandler` 可以处理任何 `@Controller` 或任意 handler 的异常（不再限于注解控制器）。
- 自 5.3 起，`@ExceptionHandler` 支持匹配异常原因链（任意深度的 cause），由 `ExceptionDepthComparator` 选出距离最近的异常匹配；当存在多个 `@ControllerAdvice` 时，高优先级 Advice 中匹配到 cause 的处理器优先于低优先级 Advice 中匹配到 root 的处理器。
- `@ExceptionHandler` 可以重新抛出异常以退出当前处理，让更外层机制继续处理。
- 关于顺序，有一个容易被混淆的点：**局部 `@ExceptionHandler` 先于全局 `@ControllerAdvice`**，而 **全局 `@ModelAttribute` / `@InitBinder` 先于局部定义**。两组顺序方向相反。

### 9.3 RFC 9457：ProblemDetail、ErrorResponse 与 ResponseEntityExceptionHandler

Spring Framework 6.0 引入 RFC 7807（后由 RFC 9457 取代）支持，核心类型：

- `ProblemDetail`：问题详情模型，字段包括 `type`、`title`、`status`、`detail`、`instance`，并可用 `properties` 放扩展字段。`ProblemDetail.status` 决定 HTTP 状态码。Jackson JSON/XML 转换器在写出时会使用 `application/problem+json` / `application/problem+xml` 媒体类型。
- `ProblemDetailJacksonMixin`：把 `properties` 展平到 JSON 顶层；反序列化时未知字段也会归入 `properties`。`ProblemDetail` 可被继承以扩展结构。
- `ErrorResponse` 接口：实现类包括 `ErrorResponseException`、`ProblemDetail` 自身等；`ResponseEntityExceptionHandler` 是内置的基类，把 Spring MVC 标准异常转换为 RFC 9457 响应，并可通过继承覆盖 `handleExceptionInternal` 等方法定制。
- 国际化：`ErrorResponse` 的 `title`/`detail` 消息码有默认规则，例如 `problemDetail.type.<FQCN>`、`problemDetail.title.<FQCN>`、`problemDetail.<FQCN>[suffix]`，通过 `MessageSource` 解析。Spring MVC 标准异常的消息码也有一张对应表，例如 `HandlerMethodValidationException`、`HttpMediaTypeNotAcceptableException`、`HttpMediaTypeNotSupportedException`、`HttpMessageNotReadableException`、`HttpMessageNotWritableException`、`HttpRequestMethodNotSupportedException`、`MethodArgumentNotValidException`、`MissingRequestHeaderException`、`MissingRequestParameterException`、`NoHandlerFoundException`、`NoResourceFoundException`、`TypeMismatchException` 等都有对应码。
- Spring Boot 自动配置：设置 `spring.mvc.problemdetails.enabled=true` 会注册 `ProblemDetailsExceptionHandler`（继承 `ResponseEntityExceptionHandler`，`@Order(0)`，且仅在缺少自定义 `ResponseEntityExceptionHandler` Bean 时生效）。自定义 `@ControllerAdvice` 若也要处理相同异常，需要排在它前面，否则会被它抢先处理。

### 9.4 Spring Framework 7.1 的异常与问题详情变化

Spring Framework 7.1 在异常处理上有几项值得注意的变化：

- **`ProblemDetail.instance` 不再自动设置为请求路径**。RFC 9457 把 `instance` 定义为「该问题发生的具体 URI 引用」，默认填当前请求路径并不总是符合语义；7.1 默认保持为 `null`，需要时由应用显式设置。本机实测中 `ResponseEntityExceptionHandler` 生成的 404、400 响应 `instance` 都是 `null`。
- 新增 `WebMvcConfigurer#configureProblemDetails(ProblemDetailsConfigurer)`：
  - `configurer.renderUnhandledExceptions(true)` 可以把任何未被处理的异常渲染为 RFC 9457 响应。`ErrorResponse` 异常、`ResponseStatusException`、`@ResponseStatus` 保持原有状态与 detail；Spring MVC 框架异常按 `ResponseEntityExceptionHandler` 规则处理；其他异常返回 500 且不暴露异常消息。`type`/`title`/`detail` 可通过 `MessageSource` 定制。
  - `configurer.viewResolver((request, problemDetail, errorResponse) -> new ModelAndView(...))` 可以在浏览器偏好 HTML 时把问题详情渲染为错误视图，而不是 JSON。
- `ErrorResponse.Interceptor` 可以拦截问题详情响应，用于统一附加扩展字段或日志。
- 5xx 异常现在会记录到 HTTP server observation 的 error 中，便于 Micrometer 指标与链路追踪准确反映服务端失败。
- `AsyncRequestTimeoutException` 等异步异常也纳入 RFC 9457 消息码与处理体系。

```mermaid
flowchart TD
    EX["抛出异常"] --> CHAIN["HandlerExceptionResolver 链（按 order）"]
    CHAIN --> EHR["ExceptionHandlerExceptionResolver"]
    EHR --> LOC{"局部 @ExceptionHandler?"}
    LOC -->|"是"| HANDLE["调用局部处理器"]
    LOC -->|"否"| ADV{"全局 @ControllerAdvice<br/>匹配最近 cause?"}
    ADV -->|"是"| HAL["调用全局处理器"]
    ADV -->|"否"| RSR["ResponseStatusExceptionResolver<br/>ResponseStatusException / @ResponseStatus"]
    RSR --> DHR{"已解析?"}
    DHR -->|"否"| DEF["DefaultHandlerExceptionResolver<br/>框架标准异常 → 4xx / 5xx"]
    DEF --> SMR{"已解析?"}
    SMR -->|"否"| CONTAINER["容器 ERROR 派发<br/>Boot 默认 /error"]
    SMR -->|"是"| WRITE["写出错误响应"]
    DHR -->|"是"| WRITE
    HANDLE --> WRITE
    HAL --> WRITE
    WRITE --> PD["如果启用 ProblemDetails / ErrorResponse<br/>输出 application/problem+json"]
    CONTAINER --> ERRCTRL["ErrorController / ErrorAttributes<br/>JSON 或 HTML 错误页"]
    classDef start fill:#ffebee,stroke:#c62828,color:#b71c1c
    classDef dict fill:#ede7f6,stroke:#5e35b1,color:#4527a0
    classDef decide fill:#fff3e0,stroke:#ef6c00,color:#e65100
    classDef ok fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef out fill:#e0f2f1,stroke:#00897b,color:#004d40
    class EX start
    class CHAIN,EHR,RSR,DEF,CONTAINER dict
    class LOC,ADV,DHR,SMR decide
    class HANDLE,HAL ok
    class WRITE,PD,ERRCTRL out
```

## 10 异步请求、流式输出与反应式返回值

### 10.1 Servlet 异步基础与 DeferredResult 流程

Servlet 异步处理的入口是 `request.startAsync()`，它返回 `AsyncContext`。一旦进入异步模式，Servlet（以及 Filter）可以退出当前容器线程，但响应保持打开；异步结果就绪后再通过容器线程派发（dispatch）回同一请求。`ServletRequest#getDispatcherType()` 可以区分初始 `REQUEST`、`ASYNC` 派发、`FORWARD`、`ERROR` 等类型。

Spring MVC 对异步的单值支持有三类：

- **`DeferredResult<V>`**：控制器返回并保存 `DeferredResult`，Spring MVC 调用 `request.startAsync()`，`DispatcherServlet` 与所有已配置的 Filter 退出线程；其他线程调用 `setResult`（或 `setErrorResult`）后，Spring MVC 触发异步派发；`DispatcherServlet` 再次被调用，按保存的并发结果继续返回值处理。官方文档的表述是「processing resumes with the asynchronously produced return value」；从实现与本机实测看，第二次派发时 `RequestMappingHandlerAdapter` 识别并发结果并直接使用，不会重新执行控制器方法体（实测事件里 controller 只出现一次）。
- **`Callable<V>`**：Spring MVC 调用 `request.startAsync()` 并把 `Callable` 提交到配置的 `AsyncTaskExecutor`，结果就绪后同样异步派发回来。`Callable` 抛出的异常按普通控制器异常处理，进入 `@ExceptionHandler` 体系。
- **`WebAsyncTask`**：包装 `Callable` 并可自定义超时时间与执行器。`DeferredResult` 也提供 `onTimeout`、`onCompletion` 回调，以及 `setErrorResult` 指定异常或错误结果。

注意：`DeferredResult` 的 `setErrorResult(Throwable)` 与 `Callable` 抛异常都会在异步派发阶段走常规异常处理（例如 `@ExceptionHandler`）。异步超时或出错时，如果应用不处理，可能看到 `AsyncRequestTimeoutException` 或 500。

### 10.2 异步拦截器与回调

异步请求改变了拦截器的执行时机：

- 初始请求线程在启动异步后退出，不执行 `postHandle` 与 `afterCompletion`；如果拦截器实现 `AsyncHandlerInterceptor`，此时会调用 `afterConcurrentHandlingStarted`。
- 异步派发回来后，拦截器链重新执行 `preHandle`，然后根据结果路径执行 `postHandle`、`afterCompletion`。
- 需要更细粒度地介入 `Callable` / `DeferredResult` 生命周期的，可以实现 `CallableProcessingInterceptor`、`DeferredResultProcessingInterceptor`，在并发处理开始、超时、完成等节点回调。

配置层面（Boot 与 Spring Framework 文档）：

- 异步请求需要 Servlet 容器支持异步；容器有异步超时默认值，Spring MVC 可显式设置。
- 涉及异步的 Filter 应映射 `DispatcherType.ASYNC`（例如 `ForwardedHeaderFilter`、`ShallowEtagHeaderFilter` 在异步场景下要覆盖异步派发）；`OncePerRequestFilter` 默认不处理异步派发，需按需重写。
- 通过 `WebMvcConfigurer#configureAsyncSupport` 配置异步支持，可设置默认超时、`AsyncTaskExecutor`、ProcessingInterceptor。Spring Boot 的 `WebMvcAutoConfiguration` 在存在 `applicationTaskExecutor` 时会将其作为 `AsyncTaskExecutor` 使用，并读取 `spring.mvc.async.request-timeout`（默认 `null`，使用容器默认）。
- 官方文档特别提醒：默认的 `AsyncTaskExecutor` 在生产负载下并不合适（阻塞写或 `Callable` 执行依赖它），应配置合适的线程池。

```mermaid
flowchart TD
    A["初始 HTTP 请求<br/>DispatcherType=REQUEST"] --> B["控制器返回 DeferredResult"]
    B --> C["preHandle 执行"]
    C --> D["startAsync()<br/>Servlet 异步模式"]
    D --> E["afterConcurrentHandlingStarted<br/>DispatcherServlet 与 Filter 退出线程<br/>响应保持打开"]
    E --> F["其他线程调用 setResult / setErrorResult"]
    F --> G["容器触发 ASYNC 派发<br/>同一 URL"]
    G --> H["Filter 链重新进入<br/>需匹配 DispatcherType.ASYNC"]
    H --> I["DispatcherServlet 重新映射<br/>preHandle 再次执行"]
    I --> J["使用已保存的并发结果<br/>不再重复执行控制器方法体"]
    J --> K["返回值处理 / 响应体写出"]
    K --> L["postHandle → afterCompletion<br/>响应完成"]
    classDef req fill:#e3f2fd,stroke:#1565c0,color:#0d47a1
    classDef async fill:#e0f2f1,stroke:#00897b,color:#004d40
    classDef handler fill:#e8f5e9,stroke:#2e7d32,color:#1b5e20
    classDef decide fill:#fff3e0,stroke:#ef6c00,color:#e65100
    class A req
    class B,C,D,E,F,G,H async
    class I,J,K,L handler
```

### 10.3 流式输出：ResponseBodyEmitter、SseEmitter、StreamingResponseBody

多值流式响应使用：

- **`ResponseBodyEmitter`**：逐个 `send` 对象，每个对象经 `HttpMessageConverter` 写出；完成后调用 `complete()`。`IOException` 发生时不需要手动调用 `complete()`——容器 `AsyncListener` 会触发 `completeWithError`，并最终触发一次异步派发，让应用清理状态。
- **`SseEmitter`**：建立在 `ResponseBodyEmitter` 之上，使用 `text/event-stream`，支持发送事件数据、命名事件、ID、重连时间等。SSE 是长连接场景，必须考虑客户端断开检测。
- **`StreamingResponseBody`**：直接向响应 `OutputStream` 写入；适合大文件下载或自定义协议输出。写入操作本身仍是阻塞的，Spring MVC 在异步线程中执行它。

HTTP 流式与 Servlet 断开检测的限制：Servlet 容器通常不会主动通知应用「客户端已经断开」，应用写入失败时才会发现 `IOException`。因此 SSE 或长连接推送需要周期性发送心跳（SSE 注释行或业务数据）以尽早发现连接失效；客户端断开的清理逻辑要放在 `onCompletion`、`onError`、`completeWithError`、`try-with-resources` 或 `finally` 中。

### 10.4 反应式返回值与 Spring MVC 的边界

Spring MVC 支持在控制器中返回反应式类型（如 `Mono`、`Flux`、RxJava `Single`/`Observable`），通过 `ReactiveAdapterRegistry` 适配：

- 单值 `Mono` / `CompletionStage` 等：类比 `DeferredResult`；
- 多值 + 流式媒体类型（例如 `text/event-stream`、`application/x-ndjson`）：类比 `ResponseBodyEmitter` / `SseEmitter`；
- 多值 + 非流式媒体类型（如 `application/json`）：收集为 `List`，类比 `DeferredResult<List<?>>`。

但 Spring MVC 不是反应式服务器：

- 控制器方法参数**不支持**异步或反应式类型（`@RequestBody`、`@RequestPart` 等仍是同步读取），模型的异步/反应式属性也**不支持**；这是与 WebFlux 的根本差异。
- 反应式流式输出支持 back pressure，但每次写响应仍是阻塞的，通过配置的 `AsyncTaskExecutor` 在独立线程执行，避免阻塞上游（例如 `WebClient` 返回的 `Flux`）。
- 线程上下文不会自动传播到异步线程；需要上下文传递时，使用 Micrometer Context Propagation 与 `ThreadLocalAccessor`（日志 trace、安全上下文、MDC 等场景尤其要注意）。

### 10.5 异步与反应式的一致经验

- 异步不是「不占线程」：`DeferredResult` 等待期间释放了容器线程，但结果计算自身可能仍在某个线程池或外部系统中进行；要避免把阻塞任务扔回容器线程。
- 异步请求的异常处理与同步请求走同一套 `@ExceptionHandler` 机制，但错误可能发生在异步派发阶段；前端看到的状态码可能是异步失败后的 500，而不是初始连接直接断开。
- 超时与非阻塞取消：`DeferredResult.onTimeout` 可以设置超时返回；超时后异步派发仍会完成，需避免重复写响应。
- 大文件、SSE、长轮询要设置合理的超时和连接数，确保容器线程池与业务线程池隔离，防止慢客户端拖垮线程池。

## 11 Spring Boot 集成与配置速查

### 11.1 Boot 自动配置清单（4.2.1）

`WebMvcAutoConfiguration` 的关键条件与默认行为：

- `@ConditionalOnWebApplication(type = SERVLET)`、`@ConditionalOnClass({ Servlet.class, DispatcherServlet.class, WebMvcConfigurer.class })`、`@ConditionalOnMissingBean(WebMvcConfigurationSupport.class)`。
- 自动配置提供：
  - `ContentNegotiatingViewResolver`（存在 `ViewResolver` 时）与 `BeanNameViewResolver`（存在 `View` Bean 时）；
  - 静态资源映射与欢迎页 `WelcomePageHandlerMapping`；
  - 自动注册 `Converter`、`GenericConverter`、`Formatter` Bean 到 MVC 转换服务（`addFormatters` 调用 `ApplicationConversionService.addBeans`）；
  - `HttpMessageConverters` 定制（4.2.1 通过 `ServerHttpMessageConvertersCustomizer`：`addCustomConverter`、`withJsonConverter` 等）；
  - `MessageCodesResolver`（`spring.mvc.message-codes-resolver-format=PREFIX_ERROR_CODE|POSTFIX_ERROR_CODE`）；
  - `ConfigurableWebBindingInitializer`（应用自定义的 `WebBindingInitializer` 时使用自定义）；
  - 默认 `InternalResourceViewResolver`（prefix/suffix 默认空）；
  - 默认 `LocaleResolver`：`AcceptHeaderLocaleResolver`；若 `spring.web.locale-resolver=fixed` 则使用固定 Locale；
  - 默认 `FlashMapManager`、`RequestToViewNameTranslator`；
  - `mvcConversionService` 为 `WebConversionService`；
  - `mvcValidator` 在类路径有 Jakarta Validation 时使用 `ValidatorAdapter.get(...)`；
  - `ProblemDetailsErrorHandlingConfiguration`（`spring.mvc.problemdetails.enabled=true` 时注册 `ProblemDetailsExceptionHandler`，`@Order(0)`，缺少 `ResponseEntityExceptionHandler` 时生效）；
  - `RequestContextFilter`（缺失时按需注册）；
  - API 版本配置（读取 `spring.mvc.apiversion.*`）。
- Boot 自动配置的 `configureAsyncSupport` 使用 `applicationTaskExecutor`（若存在）并读取 `spring.mvc.async.request-timeout`。
- Boot 自动配置的 `configureContentNegotiation` 读取 `spring.mvc.contentnegotiation.*`。

### 11.2 常用属性表

| 属性 | 默认值 | 说明 |
|---|---|---|
| `spring.mvc.servlet.path` | `/` | DispatcherServlet 映射路径；与 PathPattern 不兼容，建议保持 `/` |
| `spring.mvc.servlet.load-on-startup` | `-1` | 是否启动时初始化 Servlet |
| `spring.mvc.dispatch-options-request` | `true` | OPTIONS 是否走 MVC 的 Allow 计算 |
| `spring.mvc.dispatch-trace-request` | `false` | TRACE 是否交给 DispatcherServlet |
| `spring.mvc.publish-request-handled-events` | `true` | 是否发布 `ServletRequestHandledEvent` |
| `spring.mvc.log-request-details` | `false` | 是否在日志中记录请求参数与头（注意敏感信息） |
| `spring.mvc.log-resolved-exception` | `false` | 是否记录被解析的异常 |
| `spring.mvc.pathmatch.matching-strategy` | `PATH_PATTERN_PARSER`（4.2.0 起 deprecated for removal） | 不再建议配置 |
| `spring.mvc.static-path-pattern` | `/**` | 静态资源映射模式 |
| `spring.mvc.webjars-path-pattern` | `/webjars/**` | WebJars 映射模式 |
| `spring.web.resources.add-mappings` | `true` | 是否注册静态资源 handler |
| `spring.web.resources.static-locations` | classpath 四个目录 + `/` | 静态资源位置 |
| `spring.web.resources.chain.*` | 关闭 | 资源链版本策略、内容哈希 |
| `spring.mvc.contentnegotiation.favor-parameter` | `false` | 是否使用查询参数协商 |
| `spring.mvc.problemdetails.enabled` | `false` | 是否启用 RFC 9457 异常处理 |
| `spring.mvc.async.request-timeout` | `null` | 异步超时，空表示用容器默认 |
| `spring.mvc.apiversion.*` | 见官方文档 | API 版本默认值、是否必需、支持的版本、解析位置（header/query/media type/path segment） |
| `spring.servlet.multipart.enabled` | `true` | 是否启用 multipart 自动配置 |
| `spring.servlet.multipart.max-file-size` | `1MB` | 单文件上限 |
| `spring.servlet.multipart.max-request-size` | `10MB` | 整个请求上限 |
| `spring.servlet.multipart.file-size-threshold` | `0` | 写入磁盘的阈值 |
| `spring.servlet.multipart.location` | `null` | 上传临时目录，默认容器临时目录 |
| `spring.servlet.multipart.resolve-lazily` | `false` | 是否延迟解析 |
| `spring.servlet.multipart.strict-servlet-compliance` | `false` | 严格 Servlet 合规模式 |
| `spring.mvc.formcontent.filter.enabled` | `true` | 是否注册 `FormContentFilter` |
| `spring.mvc.hiddenmethod.filter.enabled` | 不开启 | 是否注册 `HiddenHttpMethodFilter` |

### 11.3 7.x / 7.1 迁移与弃用速查

| 变化 | 版本 | 影响 |
|---|---|---|
| `PathMatcher` 在 MVC 中 deprecated；`AntPathMatcher` 处于淘汰路线 | 7.0 | 新代码使用 `PathPattern`，不要依赖 `AntPathMatcher` 的旧行为 |
| 移除 `trailingSlashMatch`、路径扩展内容协商相关 API、`matchOptionalTrailingSeparator` | 7.0 | 尾斜杠不再匹配；后缀协商改用查询参数 / `Accept`；尾斜杠用 `UrlHandlerFilter` |
| 移除 `Theme` 支持 | 7.0 | 7.1 特殊 Bean 表不再含 `ThemeResolver` |
| `<mvc:*>` XML 命名空间 deprecated，但没有移除计划 | 7.0 | 不再跟随 Java 配置的演进，新项目用 Java 配置 |
| `HandlerMappingIntrospector` SPI deprecated，7.1 移除 | 7.0 / 7.1 | Spring Security CORS 配置可能缺少 `CorsConfigurationSource`；CORS 检查内建到 `DispatcherServlet`，MVC 配置仍暴露 `PreFlightRequestHandler`（`DefaultPreFlightRequestHandler`） |
| `RestTemplate` 及相关类型 deprecated，计划 8.0 移除 | 7.1 | 新代码优先使用 `RestClient` / `WebClient` |
| JAXB converter 在服务端不再自动探测 | 7.1 | 需显式注册 `Jaxb2RootElementHttpMessageConverter` |
| `ProblemDetail.instance` 不再自动设为请求路径 | 7.1 | 需要 `instance` 时自行设置 |
| `WebDataBinder` 嵌套深度默认 5；超限且匹配目标属性返回 400（7.1.1） | 7.1 | 深绑定请求会从 400 或忽略变为显式失败，必要时调整上限或改用 JSON/命令对象 |
| `DataBinder.disallowedFields` deprecated | 7.1 | 改用构造器绑定、专用输入对象、`allowedFields` |
| `AllEncompassingFormHttpMessageConverter` deprecated | 7.1 | 用 `MultipartHttpMessageConverter` 与 `FormHttpMessageConverter` |
| `ForwardedHeaderFilter` / `ForwardedHeaderTransformer` 无参构造器 deprecated | 7.1 | 用显式 boolean 构造器选择 `Forwarded` 或 `X-Forwarded` |
| `MimeType`/`MediaType` 解析更严格 | 7.1 | 重复参数、无值参数会被拒绝；非法 `Accept` 返回 406 |
| 静态资源位置 `classpath:` / `classpath:/` 启动即失败 | 7.1 | 改为具体子目录，如 `classpath:/static/` |

## 12 本机实测

实测环境：OpenJDK 25.0.4.1、Spring Framework 7.1.1（`spring-webmvc-7.1.1.jar`、`spring-web-7.1.1.jar`、`spring-test-7.1.1.jar` 等）、独立 `MockMvcBuilders.standaloneSetup`（不启动 Servlet 容器、不加载 Spring Boot 自动配置）、`LocalValidatorFactoryBean` 作为校验器。以下结果是确定性输出，日志行已去掉。

### 12.1 路径匹配与映射条件

| 请求 | 结果 | 说明 |
|---|---|---|
| `GET /items/new` | 200，`{"handler":"literal"}` | 字面量 `/items/new` 优先于变量模式 `/items/{id}` |
| `GET /items/42` | 200，`{"id":"42","handler":"variable"}` | 变量模式捕获成功并做类型转换 |
| `GET /items/42/` | 404 | 7.1 已无尾斜杠匹配 |
| `GET /report.json` | 404 | 后缀模式不匹配 `/report` |
| `GET /report/` | 404 | 同上 |
| `OPTIONS /items/42` | 200，`Allow=GET,HEAD,PATCH,OPTIONS` | 汇总该 URL 所有映射方法 |
| `HEAD /items/42` | 200 | 响应体为空（MockMvc 的 `Content-Length` 输出以 0 显示，不作为规范证据，以官方文档为准） |
| `GET /neg`（无参数） | 400 | `params="mode=fast"` 不满足 |
| `GET /neg?mode=fast` | 200，`{"handler":"fast"}` | 条件参数满足 |
| `POST /consume`（`text/plain`） | 415 | `consumes="application/json"` 不满足 |
| `POST /consume`（JSON） | 200，`{"handler":"consume","size":1}` | 请求体转换成功 |
| `PATCH /items/42` | 200，`{"id":"42","handler":"patch"}` | `@PatchMapping` 正常映射 |

实测还发现：在同一路径同时声明 `@GetMapping("/items/{id}")` 与 `@GetMapping("/items/{id:\\d+}")` 时，Spring 报 `Ambiguous handler methods mapped for '/items/42'`——带正则的 URI 变量不会自动获得比普通变量更高的特异性，重叠模式需要应用自己避免。

### 12.2 拦截器与 ResponseBodyAdvice 的执行顺序

对 `GET /api/ping` 的实测事件序列为：

```text
events: [preHandle, controller, beforeBodyWrite, postHandle, afterCompletion]
```

响应头 `X-Body-Advice: yes` 可见（由 `ResponseBodyAdvice#beforeBodyWrite` 设置），`X-Interceptor-Post: attempted` 在 MockMvc 中也可见。但后者不能外推到真实容器：MockMvc 的 `MockHttpServletResponse` 不会因 `@ResponseBody` 写出而真正提交，真实 Servlet 容器中消息转换器写出响应时响应已提交，`postHandle` 里再设置头未必生效。**修改 `@ResponseBody` 响应应使用 `ResponseBodyAdvice`，而不是 `postHandle`**。

### 12.3 两层校验与异常类型

实测控制器同时包含单参数校验与方法级约束：

| 请求 | 异常 / 响应 |
|---|---|
| 非法 JSON 体到 `@Valid @RequestBody UserForm` | 400，`MethodArgumentNotValidException` |
| 非法 JSON 体到 `@Valid @RequestBody UserForm, BindingResult` | 200，`{"errors":2}`；方法仍被调用，局部读取错误 |
| 非法表单到 `@Valid @ModelAttribute UserForm`（无 `BindingResult`） | 400，`MethodArgumentNotValidException`（7.1 行为） |
| `GET /search?page=0`，参数上有 `@Min(1)` | 400，`HandlerMethodValidationException: 400 BAD_REQUEST "Validation failure"` |
| `GET /search` 缺少参数 | 400，`MissingServletRequestParameterException`（参数缺失先于约束校验） |
| `GET /keywords?q=blank`，参数上有 `@NotBlank` | 400，`HandlerMethodValidationException` |

这组结果直接验证了 6.1+ 内置方法校验的机制：直接写在参数上的 `@Constraint` 触发 `HandlerMethodValidationException`；单独 `@Valid` 命令对象触发 `MethodArgumentNotValidException`；缺失必需请求参数抛 `MissingServletRequestParameterException`，与「参数存在但值非法」是不同异常。

### 12.4 multipart 的 `@RequestPart`

用 `multipart/form-data` 同时上传 JSON 元数据 part 与文件 part，控制器签名为 `@RequestPart("meta") Meta meta, @RequestPart("file") MultipartFile file`，实测返回 200，响应 `{"filename":"a.txt","title":"demo","size":5}`。说明 `@RequestPart` 可以通过 `HttpMessageConverter` 把 JSON part 反序列化为对象，同时解析文件 part；这条路径不依赖 `@RequestParam` 的表单字段绑定。

### 12.5 ProblemDetail 与异常处理

| 场景 | 实测结果 |
|---|---|
| 控制器返回 `ProblemDetail.forStatusAndDetail(BAD_REQUEST, "bad input")` 并设置 `title` 与扩展属性 `code=E001` | 400，`Content-Type: application/problem+json`，响应体 `{"detail":"bad input","status":400,"title":"Invalid input","code":"E001"}` |
| 抛出 `ResponseStatusException(NOT_FOUND, "missing")` | 404，异常保持 `ResponseStatusException` |
| 控制器内抛 `IllegalArgumentException("local boom")`，局部 `@ExceptionHandler` 返回 409 | 409，响应体 `{"detail":"local boom","status":409,"title":"Local handler"}`，局部处理器优先 |
| `Callable` 异步任务抛 `IllegalStateException("async boom")`，全局 `@RestControllerAdvice` 处理 | 初次请求启动异步（`started: true, status=200`）；异步派发阶段返回 500，响应体 `{"detail":"async boom","status":500,"title":"Global handler"}`，证明异步异常仍走常规 `@ExceptionHandler` 管线 |

### 12.6 ResponseEntityExceptionHandler 与 `instance`

继承 `ResponseEntityExceptionHandler` 并覆盖 `handleExceptionInternal` 观察到：

- `GET /not-exist`（无 handler）经该 Advice 转 ProblemDetail：404，`Content-Type: application/problem+json`，响应体 `{"detail":"No endpoint GET /not-exist.","status":404,"title":"Not Found"}`，`pd.getInstance()` 为 `null`。
- 非法请求体经该 Advice：400，`{"detail":"Invalid request content.","status":400,"title":"Bad Request"}`，`instance` 为 `null`。
- `@Min(1)` 方法校验失败经该 Advice：400，`{"detail":"Validation failure","status":400,"title":"Bad Request"}`，`instance` 为 `null`。

这与 Spring Framework 7.1 发布说明「`ProblemDetail.instance` no longer automatically set to request path」一致。

### 12.7 异步拦截器回调顺序

对 `Callable` 与 `DeferredResult` 两个端点实测：

```text
GET /async started: true
events=[preHandle, async-controller, afterConcurrentHandlingStarted]
GET /async dispatched: 200 body={"async":true}
events=[preHandle, async-controller, afterConcurrentHandlingStarted, preHandle, beforeBodyWrite, postHandle, afterCompletion]

GET /deferred started: true
events=[preHandle, deferred-controller, afterConcurrentHandlingStarted]
GET /deferred dispatched: 200 body={"deferred":true}
events=[preHandle, deferred-controller, afterConcurrentHandlingStarted, preHandle, beforeBodyWrite, postHandle, afterCompletion]
```

初始请求阶段没有 `postHandle`/`afterCompletion`，只触发 `afterConcurrentHandlingStarted`；异步派发回来后重新执行 `preHandle`，再执行 `beforeBodyWrite`、`postHandle`、`afterCompletion`。控制器方法体只执行一次。该实验是 standalone MockMvc，不包含 Spring Boot 自动配置、真实容器对响应提交与线程调度的行为；涉及生产线程池与连接断开时，应以真实容器压测与官方文档为准。

## 13 常见误解

1. **「DispatcherServlet 不是 Servlet」**：它继承 `HttpServlet`，只是把请求处理委托给一组特殊 Bean。所有 Servlet 容器约束（Session、Cookie、异步、Filter、错误页）对它照样成立。

2. **「拦截器能当权限控制」**：拦截器位于 `HandlerMapping` 之后，未匹配路径、静态资源、错误页、异步派发可能绕过，路径匹配差异也会造成漏洞。认证授权应由 Spring Security 的 Filter 链完成，拦截器只做应用层横切逻辑。

3. **「postHandle 里能改 `@ResponseBody` 的响应头和响应体」**：`@ResponseBody` 的响应在 `HandlerAdapter` 内由 `HttpMessageConverter` 写出并提交，`postHandle` 在之后才被调用；真实容器中修改已提交响应无效。用 `ResponseBodyAdvice` 或 `preHandle`。

4. **「`@Validated` 加在 Controller 类上最省事」**：类级 `@Validated` 会让 Spring 通过 AOP 代理做类级方法校验，和 Spring MVC 6.1+ 内置方法校验冲突；要用内置方法校验（`HandlerMethodValidationException` 等）必须移除类级 `@Validated`。参数上的 `@Validated`/`@Valid` 与约束注解则按两层规则走。

5. **「`@RequestBody` 也能接收表单」**：表单数据应使用 `@RequestParam` 或 `@ModelAttribute`；`@RequestBody` 走 `HttpMessageConverter` 读取原始请求体，而 Servlet 参数访问会消费请求体且不可重读，两者混用会失败或出现不可预期行为。

6. **「PathPattern 的 `**` 可以放在路径中间」**：每个模式最多一个 `**` 或 `{*path}`，且 `**` 只能在开头或结尾；`/resources/**/file.png` 非法。7.0 支持的是开头多段匹配（如 `/**/pages/index.html`），不是中间任意位置。

7. **「带正则的 `{id:\d+}` 比 `{id}` 优先级高」**：特异性比较器按 URI 变量数量计分，不因正则提升分数；同路径同时声明二者会报 ambiguous。应避免重叠模式，或用条件把范围分开。

8. **「`@ModelAttribute` 只绑定表单字段」**：它绑定请求参数（表单 + 查询参数）、URI 变量与请求头；请求头不覆盖同名请求参数。它也不是「自动安全」的，属性绑定要配 `allowedFields` 或构造器绑定。

9. **「`@ExceptionHandler` 只匹配直接抛出的异常类型」**：5.3+ 支持原因链匹配，`ExceptionDepthComparator` 选择最近的异常；多个 Advice 时高优先级 Advice 的 cause 匹配优先于低优先级 Advice 的 root 匹配。

10. **「全局 `@ControllerAdvice` 的处理器总是优先于 Controller 内的 `@ExceptionHandler`」**：方向相反，局部 `@ExceptionHandler` 优先；而全局 `@ModelAttribute`/`@InitBinder` 先于局部执行。

11. **「Spring Boot 中未匹配请求都会抛 `NoHandlerFoundException`」**：Boot 默认注册了 `/**` 的静态资源处理器，未匹配请求通常由它处理并抛 `NoResourceFoundException`；要得到 `NoHandlerFoundException` 需关闭静态资源映射或收窄其路径模式。

12. **「Spring MVC 的异步派发会重新执行 Controller 方法」**：异步完成后的派发会重新进入 DispatcherServlet 和拦截器链，但使用的是保存的并发结果，控制器方法体不会再次执行。

13. **「`ProblemDetail.instance` 会自动等于请求路径」**：Spring Framework 7.1 起不再自动设置，如需表示具体问题 URI，要显式调用 `setInstance`。

14. **「7.1 的嵌套深度限制对 JSON 请求体也生效」**：`WebDataBinder` 的嵌套深度限制针对请求参数/表单属性绑定；JSON 请求体的反序列化由 Jackson 等消息转换器负责，不走 `WebDataBinder`。Jackson 自身也有反序列化深度限制，但那是另一套机制。

15. **「`@RequestPart` 只能接收文件」**：它可以接收任意可被 `HttpMessageConverter` 转换的 part，典型用法是 JSON 元数据 + 文件；`@RequestParam` 也能接收 `MultipartFile`，但语义与转换路径不同。

## 14 小结与练习

### 14.1 小结

Spring MVC 的核心可以压缩成一条理解链：

1. **入口**：`DispatcherServlet` 是前端控制器，Boot 自动配置负责它的注册与属性。
2. **映射**：`HandlerMapping` 依据路径模式、HTTP 方法、参数、头、媒体类型、版本条件选出 `HandlerMethod` 与拦截器链；`PathPattern` 逐段匹配，避免整体解码的结构性风险。
3. **调用**：`HandlerAdapter` 通过参数解析器完成参数绑定与转换，通过 `WebDataBinder` 做属性绑定与校验，通过 `@RequestBody`/`@RequestPart` 调用 `HttpMessageConverter`，最终反射调用控制器。
4. **校验**：`@Valid` 命令对象走 `MethodArgumentNotValidException`，直接写在参数上的 `@Constraint` 触发方法校验走 `HandlerMethodValidationException`；两者都要处理。
5. **输出**：`@ResponseBody`/`ResponseEntity` 在 `HandlerAdapter` 内写出；视图返回经 `ViewResolver` 在 `DispatcherServlet` 内渲染；内容协商优先用 `Accept` 与查询参数，不用路径扩展名。
6. **横切**：Filter 在 MVC 之前，Interceptor 在映射之后，AOP 包裹 Bean 方法，`ResponseBodyAdvice` 只包裹消息转换体；它们各自有不同的覆盖范围与提交时机。
7. **异常**：`HandlerExceptionResolver` 链按顺序解析，`@ExceptionHandler` 支持 cause 链，7.1 默认 `ProblemDetail.instance` 为空，可用 `configureProblemDetails` 统一未处理异常。
8. **安全**：尾斜杠与后缀模式在 6.0/7.0 的演进是为了消除历史歧义与 RFD 风险；绑定安全靠专用输入对象、构造器绑定、白名单与嵌套深度限制；拦截器不能替代安全 Filter。
9. **异步**：`DeferredResult`/`Callable` 借助 Servlet async 与 ASYNC 派发释放容器线程；`ResponseBodyEmitter`/`SseEmitter`/`StreamingResponseBody` 支持流式输出；MVC 支持反应式返回值但不支持反应式参数与模型属性，写响应仍是阻塞的。

### 14.2 练习

以下练习面向知识运用，不要求背诵名词：

1. **写一个请求追踪链路**：定义 `OncePerRequestFilter` 生成 `traceId` 写入 MDC，定义 `HandlerInterceptor` 在 `preHandle` 写入响应头并在 `afterCompletion` 记录耗时，再用 `ResponseBodyAdvice` 在 JSON 响应中附加 `traceId`。思考：为什么 `ResponseBodyAdvice` 不能修改 `String` 响应体（提示：`StringHttpMessageConverter` 会按字符序列化），应如何规避？
2. **复现两层校验**：编写一个控制器，同时包含 `@Valid @RequestBody`、`@Valid @ModelAttribute`、`@RequestParam @Min(1)` 与 `@NotBlank` 参数，分别触发 `MethodArgumentNotValidException`、`HandlerMethodValidationException` 与 `MissingServletRequestParameterException`，并用一个 `@RestControllerAdvice` 将三者都转换成 RFC 9457 响应。再验证给控制器加类级 `@Validated` 后行为有什么变化。
3. **设计安全绑定对象**：给一个订单提交接口设计输入对象，要求地址嵌套不超过 3 层、金额不能由客户端写、状态字段不允许绑定。分别用 `allowedFields` 白名单、构造器绑定、`@BindParam` 三种方式实现，并说明哪种最不易出错。
4. **验证路径匹配边界**：用 `MockMvc` 验证 `/items/new` 与 `/items/{id}` 的优先级、`/items/42/` 的尾斜杠行为、`/**/pages/index.html` 的开头多段匹配，以及两个重叠正则变量模式同时存在时的 ambiguous 行为。
5. **观察 postHandle 与异步时序**：用 `MockMvc` 异步请求分别测试 `Callable` 与 `DeferredResult`，打印 `preHandle`、`beforeBodyWrite`、`postHandle`、`afterCompletion`、`afterConcurrentHandlingStarted` 事件顺序；再用真实内嵌 Tomcat 验证 `postHandle` 里修改 `@ResponseBody` 响应头是否生效，并解释差异。
6. **对比视图与消息转换路径**：写一个普通 MVC 控制器返回逻辑视图名和一个 `@RestController` 返回 JSON，分别注册拦截器与 `ResponseBodyAdvice`，观察 `ModelAndView` 是否为空、`ResponseBodyAdvice` 是否被调用，并说明 `InternalResourceViewResolver` 为什么必须排最后。
7. **排查一个 404/415/406 链**：准备四个请求：命中不存在的静态资源、使用了错误的 `Content-Type`、带有非法/不接受的 `Accept`、请求了尾斜杠 URL。记录每种情况抛出的异常类型、最终状态码与是否进入 `@ControllerAdvice`，并解释 Boot 静态资源 `/**` 映射对 404 类型的影响。
8. **设计一个 SSE 端点**：用 `SseEmitter` 推送周期事件，加入心跳与客户端断开清理；说明为什么 `IOException` 不必手动 `complete()`，以及异步 Filter 映射、超时、线程池分别应该怎样配置。
