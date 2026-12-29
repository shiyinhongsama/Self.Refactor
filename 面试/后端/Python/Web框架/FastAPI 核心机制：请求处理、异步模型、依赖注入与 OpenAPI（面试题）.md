---
uid: 2026-12-29-0018
title: FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI（面试题）
type: interview
domain: 面试
stack: fastapi
topic: Web框架/请求处理与依赖注入
status: seed
created: 2026-12-29
updated: 2026-12-29
source:
  - "用户指派：根据《FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI》生成配套面试题。行为与实验数据来自对应学习笔记的本机试算服务、ASGI 探针与契约检查；Spring MVC 对照采用 7.1.1 源码。"
  - "https://github.com/fastapi/fastapi/releases/tag/0.163.0"
  - "https://github.com/fastapi/fastapi/releases/tag/0.166.0"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/fastapi/applications.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/fastapi/routing.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/fastapi/dependencies/utils.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/fastapi/dependencies/models.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/fastapi/concurrency.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/fastapi/exception_handlers.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/fastapi/openapi/utils.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/async.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/path-params.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/body-multiple-params.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/dependencies/sub-dependencies.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/dependencies/dependencies-with-yield.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/advanced/advanced-dependencies.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/advanced/lifespan.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/advanced/strict-content-type.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/response-model.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/advanced/response-directly.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/testing.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/advanced/testing-dependencies.md"
  - "https://github.com/django/asgiref/blob/7f375898586148cb964d10fc38a1e3c78815c23c/specs/www.rst"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/concepts/lifespan.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/starlette/convertors.py"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/middleware.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/threadpool.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/starlette/responses.py"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/testclient.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/fields.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/strict_mode.md"
  - "https://github.com/pydantic/httpx2/blob/v2.18.4/docs/advanced/transports.md"
  - "https://github.com/OAI/OpenAPI-Specification/blob/3.1.0/versions/3.1.0.md"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-webmvc/src/main/java/org/springframework/web/servlet/DispatcherServlet.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-webmvc/src/main/java/org/springframework/web/servlet/mvc/method/annotation/RequestResponseBodyMethodProcessor.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-webmvc/src/main/java/org/springframework/web/servlet/mvc/support/DefaultHandlerExceptionResolver.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/web/webmvc/mvc-controller/ann-requestmapping.adoc"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/web/webmvc/mvc-ann-async.adoc"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/core/beans/factory-scopes.adoc"
related:
  - "[[FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI]]"
tags:
  - domain/面试
  - stack/fastapi
  - type/interview
  - status/seed
---

# FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI（面试题）

> 对应 [[FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI]]。以下以 FastAPI 0.170.2、Starlette 1.11.2、Pydantic 2.14.4 为准。`POST /cases/17/quote` 只计算剩余额度。柜台 `north`、工单 17、余额 5,000 分都是合成条件，`X-Desk` 不是认证凭据。

## 1 请求入口与路由匹配

### Q1 从浏览器发出试算请求到执行 Python 减法，中间有哪些职责不同的组件？

**标准答案**：Uvicorn 接收连接并处理 HTTP，以 ASGI 约定调用应用。Starlette 提供请求、响应、中间件和路由基础设施；FastAPI 在路由操作上解析声明、求解依赖、组装参数并处理输出。Pydantic 负责按类型与约束校验和序列化数据，业务函数根据余额计算结果。

**追问**：能把 Uvicorn 当成 Java 的 `DispatcherServlet` 吗？——不能。前者是服务器，后者是 Servlet MVC 中的前端控制器。比较时先分开服务器、应用入口和处理器调度。

### Q2 ASGI 的 `scope`、`receive` 和 `send` 分别承载什么？

**标准答案**：HTTP 的 `scope` 包含方法、路径、查询串和头字段等元数据。`receive` 用来取得请求体等事件，`send` 用来交付响应开始和正文事件。`more_body` 帮助判断是否还有后续正文。

**追问**：同一条 HTTP 长连接复用三次，能把首次请求的用户信息留在一个共享请求作用域中吗？——不能。HTTP 作用域按请求划分，不能把一次认证结果自动当成整个连接后续请求的身份。

### Q3 `@router.post` 执行时，数据库依赖已经被调用了吗？

**标准答案**：装饰器在定义函数时登记路由，框架据此分析签名、路径、参数、依赖和响应字段。普通请求依赖到请求求解阶段才实际执行。显式生命周期依赖则在应用启动时初始化。

**追问**：直接 `await preview(...)` 能测试到什么？——能检查显式传入参数后的业务逻辑，但不会自动走 HTTP 路由、依赖求解、字段解析和响应过滤。

### Q4 `APIRouter(prefix='/cases')` 和 `include_router` 怎样共同决定接口路径？

**标准答案**：路由器声明公共前缀，路径操作声明 `/{case_id}/quote`，主应用纳入该路由器后对外提供 `/cases/{case_id}/quote`。这些操作也参与主应用的文档生成。

**追问**：只定义路由器、不让主应用包含它会怎样？——该操作没有进入所启动应用的路由集合。排查 404 时要核对实际启动的模块、应用对象、路由登记和前缀。

### Q5 如何区分没有路由、方法不符、路径参数错误和工单不存在？

**标准答案**：本例 `/no-route` 是路由 404，向试算路径发送 `GET` 是 405 并带 `Allow: POST`，`abc` 命中普通模板后整数校验失败是 422，工单 18 则在额度依赖内产生业务 404。

**追问**：两个 404 用状态码能分辨吗？——不能。结合实际匹配的操作、依赖进入记录以及对外约定的错误结构定位，避免向无权主体额外披露对象信息。

### Q6 `/cases/latest` 为什么会被一个声明了 `n: int` 的动态路由截住？

**标准答案**：`/cases/{n}` 默认先捕获路径文本，整数注解在匹配后参与校验。若动态路由先命中，`latest` 转换失败就返回 422，不再尝试后面的静态路由。把静态路径放在前面可避免这次冲突。

**追问**：换成 `{n:int}` 与 Spring MVC 的具体性比较是一回事吗？——不是。转换器直接收窄能匹配的文本，本例 `-1` 也会被排除。Spring MVC 在其他条件相当时可比较匹配模式的具体程度，不能照搬前者的顺序推理。

## 2 参数来源、校验与错误优先级

### Q7 路径、查询、请求头和请求体怎样同时进入一个处理函数？

**标准答案**：`case_id` 匹配路径变量并以 `Path` 加约束，`explain` 由 `Query` 取值，`Header(alias='X-Desk')` 在依赖中读取柜台，`QuoteIn` 接收 JSON 根对象。依赖返回结果再按名称注入处理函数。

**追问**：把函数参数 `body` 改名为 `payload`，外部 JSON 一定要增加 `payload` 这一层吗？——唯一未嵌入的模型通常仍直接接收根对象。改成多个正文参数或显式嵌入才可能改变外部结构，应核对 `requestBody`。

### Q8 为什么金额用严格整数，而工单号不能简单照抄同一个校验配置？

**标准答案**：普通路径匹配取得的是字符串，需要把 `17` 转为整数；JSON 解码后可以区分数字、字符串和布尔值。本例金额按整数分接收，严格约束拒绝 `"3000"`、`3000.0` 和 `true`。

**追问**：客户端多传一个 `approved`，服务会忽略它吗？——`QuoteIn` 配置了 `extra='forbid'`，会产生 `extra_forbidden`。服务端的授权结论也不能由输入字段提供。

### Q9 `reason: str | None` 和 `reason: str | None = None` 在 Pydantic v2 中有什么不同？

**标准答案**：两者都允许空值。前者没有默认值，构造时仍须提供字段；后者缺失时可以使用默认值。必填性和是否允许 `null` 是两个问题。

**追问**：在生成的 OpenAPI 中怎么分别验证？——检查模型的 `required` 是否包含 `reason`，再检查该属性允许的类型。本章实测它属于必填字段，`anyOf` 同时允许字符串和空值。

### Q10 请求体字节相同，为什么设置不同 `Content-Type` 会改变结果？

**标准答案**：本例普通模型在默认严格模式下，对 `application/json` 和 `application/` 下以 `+json` 结尾的子类型尝试 JSON 解码。没有媒体类型或使用 `text/plain` 时，该路径留下原始字节，后续对象校验返回 422。

**追问**：这是否说明 FastAPI 一律不返回 415？——不能这样推断。本实验只说明该版本、默认配置和这类模型的行为。自定义媒体类型策略、其他参数类型或处理器可能不同；严格默认行为从 0.132.0 起引入。

### Q11 为什么残缺 JSON 和金额为零都返回 422，前者却没有查过工单？

**标准答案**：声明 JSON 正文的路由先读字节并解码。残缺 JSON 触发 `json_invalid`，请求还没有进入依赖求解。零金额能解码为字典，当前节点的子依赖先执行完，到正文模型校验时才发现 `greater_than`。

**追问**：既然处理函数没有执行，为什么仍不宜把扣减额度放到普通取参依赖里？——依赖可能已经产生副作用，后续字段校验却拒绝请求。422 本身没有回滚先前业务动作的能力。

### Q12 错误柜台和零金额同时出现时为什么先得到 403？

**标准答案**：零金额不妨碍 JSON 解码。柜台依赖先进入并主动抛出 `HTTPException(403)`，后续正常求解被打断。若只是缺少某项参数，框架可能收集校验错误后继续检查其他字段，不能把两类失败当成同一控制流。

**追问**：如果柜台错误且 JSON 只有左花括号呢？——本例在解码阶段就返回 422。错误优先级由具体处理路径决定，不是固定的「403 永远优先」或「422 永远优先」。

## 3 依赖图与缓存

### Q13 `Depends(read_desk)` 与直接调用 `read_desk()` 有什么本质区别？

**标准答案**：前者把可调用对象交给框架分析和调度，框架可以求解它的参数、复用结果并把输入声明纳入文档。后者只是 Python 调用，执行时机、参数和等待方式都由调用方负责。

**追问**：如果依赖需要固定配置，还需要全局变量吗？——可以构造带配置的可调用实例，再把实例本身交给 `Depends`。要分开实例构造、每次求值和共享可变状态的边界。

### Q14 两处引用 `read_desk`，为什么一次成功请求只进入函数一次？

**标准答案**：普通依赖默认在请求内复用结果。本版缓存键包含可调用对象、相关 OAuth 权限范围和计算后的依赖作用域。两个位置使用同一有效键，第一次成功求得的结果可供另一处读取。

**追问**：下一个请求也复用这个柜台吗？——不会。普通请求缓存不会跨请求保存用户数据。应用生命周期共享是额外声明的另一种机制。

### Q15 `use_cache=False` 为什么可能产生 `[1, 2, 1]`，而不是 `[1, 2, 2]`？

**标准答案**：第一次按默认策略执行并缓存 1，第二处跳过读取、执行得到 2。0.170.2 的求解器只在键尚不存在时写入；原来的 1 没被覆盖，第三次普通读取仍是 1。

**追问**：若第一处就禁用读取，后两处使用默认策略呢？——第一次得到 1 时缓存还没有这个键，结果仍被放入，实测为 `[1, 1, 1]`。这是固定版本的实现细节，不应依赖参数顺序维护业务状态。

### Q16 缺少一个 `X-Desk`，为何响应里有两个 `missing`，而执行记录却是空的？

**标准答案**：处理函数直接引用柜台依赖，额度依赖也引用它。两条路径分别发现输入不存在，依赖函数体都没进入，也没有成功结果供复用。错误数量、函数调用次数和 HTTP 请求数是三种计数。

**追问**：如何减少这种重复声明？——可以由一个依赖统一提供已核对的工单号、柜台和额度，再交给处理函数。重构后应复查错误位置、状态码和外部参数定义。

### Q17 测试里把 `get_case` 替换为 `lambda: 2800`，还会执行原来的子依赖吗？

**标准答案**：该替换路径不再按原 `get_case` 签名求解其子依赖。可是处理函数本身仍直接声明 `read_desk`，所以错误柜台仍会得到 403。合法柜台试算 3,000 分则因替换后的额度不足得到 409。

**追问**：为什么替换后要恢复映射？——`app.dependency_overrides` 属于应用实例。跨用例残留或并发修改会污染其他测试，可以隔离应用实例，或保存并在 `finally` 恢复原映射。

### Q18 FastAPI 的请求依赖缓存能否类比 Spring 的默认单例 Bean？

**标准答案**：复用边界不同。Spring 默认单例通常按容器和 Bean 定义共享，构造器注入侧重组装对象。FastAPI 普通依赖按请求求值，还能声明请求来源。两边都能管理依赖，却不能据此认定生命周期相同。

**追问**：数据库连接池和会话各自适合哪一层？——池可以是应用实例共享资源，需要按请求隔离的会话则从池中取得并单独释放。不能因连接池可共享就让不同请求共用同一事务会话。

## 4 异步模型与并发限制

### Q19 在 `async def` 里调用普通函数，FastAPI 会自动把这个函数转到工作线程吗？

**标准答案**：不会。框架对自己调度的普通同步路径操作和同步依赖使用工作线程；在协程里手动调用的普通辅助函数遵循 Python 调用规则，仍在当前线程执行。直接调用阻塞库就可能占用事件循环。

**追问**：把辅助函数也改成 `async def` 就解决了吗？——如果内部仍调用阻塞式 `time.sleep`，即使外部写了 `await` 也不能让等待变成可挂起 I/O。

### Q20 六个请求都在事件循环线程运行，为何一个实验的峰值为 1，另一个为 6？

**标准答案**：阻塞版本进入测量区后暂停整个调用线程，下一次请求要等它返回。异步版本在 `await asyncio.sleep` 处交还执行机会，其余请求可以在前者尚未退出测量区时进入。峰值衡量等待区重叠，不是同时执行指令的核心数。

**追问**：怎样避免测量用的锁本身造成串行？——锁只保护活动计数和峰值更新，不能把整个等待包在锁内；同时记录当前线程是否为事件循环线程。

### Q21 同步端点与异步端点这次都只用了约一段等待时间，是否说明吞吐能力相同？

**标准答案**：不能。六个阻塞调用在线程容量足够时能重叠，异步等待则不需要每个等待都占一个工作线程。实验没有覆盖高负载排队、真实网络、连接池或 CPU 密集型计算。

**追问**：Starlette 文档中的 40 个令牌是最多 40 个客户端吗？——不是。它描述默认线程限制器的一份共享容量，同步依赖等也会占用，不是 HTTP 连接数或每个路由的独立配额。

### Q22 为什么 `slot()` 只 `yield None`，仍能把端点测量峰值限制到 2？

**标准答案**：`max_concurrency=2` 限制同时占用该依赖的调用。生成器依赖的名额一直保留到退出逻辑完成，端点等待落在这段区间内。值是不是 `None` 不影响名额的持有时间。

**追问**：改为立即 `return None` 会怎样？——普通依赖返回就释放名额，不能再包住后续端点等待。本机变体中六个请求都进入测量区，峰值回到 6。

### Q23 两个路由都写 `Depends(slot, max_concurrency=2)`，总计一定只有两个请求在用资源吗？

**标准答案**：分别创建的声明各有自己的限制。需要共享时可以复用同一声明，例如共用一个 `Annotated` 别名。即使如此，不同事件循环和不同 worker 仍不共享这份进程内计数。

**追问**：这能替代外部服务每秒允许两次的配额吗？——不能。并发上限限制同时占用的数量，每秒调用次数还取决于占用时间和其他调用方。

### Q24 Spring MVC 的 `Callable`、`DeferredResult` 和 FastAPI 的协程是否使用同一种异步机制？

**标准答案**：不是。Servlet MVC 可以释放最初请求线程，使用任务执行器计算或由其他线程设置结果，后续再分派处理。FastAPI 协程在事件循环上运行，遇到真正挂起的等待才让出执行机会。

**追问**：Spring MVC 支持流式返回是否意味着它就是 WebFlux？——不是。Servlet MVC 的响应写入仍可阻塞其他工作线程。比较时要追踪等待和写出实际发生在哪里。

## 5 生命周期、中间件与流式输出

### Q25 带 `yield` 的依赖什么时候释放资源？

**标准答案**：本版默认的请求作用域在正常响应调用完成后清理；函数作用域在路由处理完成、发送响应前清理；生命周期作用域在应用关闭时清理。使用 `finally` 可以在异常退出时释放已取得的资源。

**追问**：函数作用域是不是在业务函数执行 `return` 的瞬间退出？——不能如此简化。源码中的内层退出栈包住了构造响应的请求处理器，其中还可能执行普通返回值的校验和序列化。

### Q26 处理函数返回 `StreamingResponse` 时，为什么数据库游标可能还没被读取？

**标准答案**：函数交给框架的是响应对象，产生正文的迭代器可能在发送阶段才开始取数据。若游标由函数级依赖提供，第一块数据生成前它就可能被关闭。实验改成函数作用域后，两次取块都观察到关闭状态。

**追问**：怎样缩短会话占用而不读关闭的游标？——在返回前读取并保存之后所需的独立数据，再提前释放资源。若结果很大，要权衡物化的内存成本与持续占用连接的时间。

### Q27 为什么请求级生成器不能直接依赖函数级生成器？

**标准答案**：请求级生成器退出时仍可能使用它的子资源，而函数级资源届时已经释放。0.170.2 对这种直接依赖在构造依赖描述时抛出 `DependencyScopeError`。

**追问**：生命周期依赖可以用 `Header` 取本次柜台号吗？——不可以。启动时没有当前 HTTP 请求，它只能依赖其他生命周期依赖，还要求 `use_cache=True`。

### Q28 为什么只实例化 `TestClient` 时，共享池可能没有初始化？

**标准答案**：构造客户端与驱动应用启动是两件事。`with TestClient(app)` 才能在该测试中包住启动、请求和关闭。直接用 HTTPX2 的 `ASGITransport` 也不会自动发送应用生命周期事件。

**追问**：`Depends(scope='lifespan')` 和 `FastAPI(lifespan=...)` 可以在所有旧版中互换吗？——不能。前者从 0.166.0 起提供，后者是应用级上下文管理器接口；`scope='function'` 则从 0.121.0 起可用。

### Q29 中间件拿到响应对象时，可以认为客户端已经收到完整响应了吗？

**标准答案**：不可以。对流式接口，响应对象可以先返回，后续才发生 `http.response.start` 和多次正文发送。要区分应用处理、首块正文和最后一块的耗时，可以包装 ASGI 的 `send` 观察事件。

**追问**：看到 `more_body=False` 是否证明最后一个字节已经到达浏览器？——不是。本例只记录应用调用发送接口的时刻，网络传输、代理缓冲和客户端消费不在该记录中。

### Q30 用户中间件、依赖和流式生成器里发生错误，为什么不能都靠同一个 `HTTPException` 解决？

**标准答案**：用户中间件位于内层异常处理器外侧，入口拒绝可直接返回响应。路由或依赖中的 `HTTPException` 通常可由相应处理器转换。流式响应已开始以后，再抛异常不能期待覆盖已经发送的状态和正文。

**追问**：客户端如何避免把半段结果当完整成功？——要约定怎样判断流正常结束和结果完整，并区分已发出的部分数据与最终业务结果；服务端仍需清理占用的资源。

## 6 响应契约、OpenAPI 与回归

### Q31 `preview` 返回了 `internal`，为什么浏览器只看到了五个字段？

**标准答案**：普通字典返回路径按 `response_model=QuoteOut` 校验和序列化。本例的输出模型没有声明内部键，最终正文不含它。输入的 `extra='forbid'` 是另一项独立配置，不能用它来解释输出过滤。

**追问**：有输出模型就不需要工单权限检查吗？——需要。它能约束字段结构，不能判断调用者是否有权访问这张工单。

### Q32 明明声明了 `QuoteOut`，为什么 `/raw` 仍然返回了内部字段？

**标准答案**：函数直接交出 `JSONResponse` 实例，运行时将其视为已构造的响应，不再经过普通对象的输出模型处理。文档仍可保留 `QuoteOut` 引用，于是实际正文与静态描述出现分歧。

**追问**：怎样让回归测试发现这种分歧？——同时断言 OpenAPI 中的输出引用，以及真实请求返回的字段集合、类型和不应出现的字段，不能只检查状态码。

### Q33 `/bad` 在测试中抛出 `ResponseValidationError`，为什么客户端通常看见 500 而不是 422？

**标准答案**：请求已经被接受，服务端返回的数据缺少输出模型要求的字段。默认测试客户端会重抛应用异常，便于定位；关闭 `raise_server_exceptions` 后，本例能观察到 500。请求输入校验失败才走这里讨论的默认 422 路径。

**追问**：把同样的请求校验逻辑迁移到 Spring MVC，前端能否继续写死 422？——不能。Spring MVC 默认对常见正文不可读和 `@Valid @RequestBody` 参数校验错误使用 400，实际还取决于错误接管与自定义映射。

### Q34 为什么处理函数没有显式声明 `X-Desk`，OpenAPI 里仍有这个必填头？

**标准答案**：生成文档时会分析依赖声明，`read_desk` 需要 `Header(alias='X-Desk')`。本例展开后 `parameters` 中有路径工单号、查询开关和柜台头各一项，正文则单列在 `requestBody` 下。

**追问**：文档中柜台头只有一个，是否与缺头时两个错误矛盾？——不矛盾。文档描述对外需要几个参数，错误列表记录求解过程中哪些位置未通过校验。

### Q35 如何区分 `0.170.2`、`3.1.0`、`1.0.0` 和 `previewRefund`？

**标准答案**：分别是本次 FastAPI 软件包版本、生成的 OpenAPI 规范版本、服务自定义的 API 版本和操作标识。`operationId` 一旦指定就应在文档内唯一，生成客户端时还应注意它的稳定性。

**追问**：调用一次 `app.openapi()` 之后再增加路由，文档一定不变吗？——不是。0.170.2 的默认实现还比较路由版本，本机增加路由后重新生成了包含新路径的对象。自行改写缓存时要重新验证失效条件。

### Q36 试算接口重构后所有正常请求仍是 200，为什么还要保留混合错误用例？

**标准答案**：把查额度从依赖移入处理函数，可能让正文校验早于工单查询。工单 18 加零金额原本先得到业务 404，重构后可能改成 422。正常返回相同不能说明错误优先级、依赖副作用和接口契约都没变。

**追问**：如何组织最小的分层验证？——回环请求检查服务器与真实报文，进程内测试检查依赖、错误和边界，文档测试检查参数、模型引用和状态码。应用层另保留一组未替换依赖的组合输入，避免测试替身掩盖原始行为。

## 实战复盘

（由用户补充：实际接口出现过的参数、阻塞或资源生命周期问题，当时的报文和定位证据，修改后的验证结果，以及答不上来的点。）
