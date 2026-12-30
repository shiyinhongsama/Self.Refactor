---
uid: 2026-12-30-0006
title: Python Web 框架对比：Flask、Django 与 FastAPI 的架构设计与技术选型（面试题）
type: interview
domain: 面试
stack: multi
topic: Web框架/架构设计与技术选型
status: seed
created: 2026-12-30
updated: 2026-12-30
source:
  - "用户指派：根据《Python Web 框架对比：Flask、Django 与 FastAPI 的架构设计与技术选型》生成三框架对照题。依据 Flask 3.1.3、Django 6.0.11、FastAPI 0.170.4 官方资料、版本源码及学习笔记中的本机实验。"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/design.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/blueprints.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/lifecycle.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/async-await.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/patterns/appfactories.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/reqcontext.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/deploying/asgi.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/src/flask/app.py"
  - "https://github.com/pallets/werkzeug/blob/3.1.9/src/werkzeug/wrappers/request.py"
  - "https://github.com/pallets/werkzeug/blob/3.1.9/src/werkzeug/routing/converters.py"
  - "https://github.com/django/django/blob/6.0.11/docs/topics/async.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/topics/http/middleware.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/topics/http/urls.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/topics/http/decorators.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/topics/db/transactions.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/topics/testing/tools.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/topics/migrations.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/topics/auth/default.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/ref/request-response.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/ref/contrib/admin/index.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/ref/csrf.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/ref/middleware.txt"
  - "https://github.com/django/django/blob/6.0.11/django/core/handlers/base.py"
  - "https://github.com/django/django/blob/6.0.11/django/core/handlers/asgi.py"
  - "https://github.com/django/django/blob/6.0.11/django/core/handlers/wsgi.py"
  - "https://github.com/django/django/blob/6.0.11/django/urls/converters.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/async.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/features.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/bigger-applications.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/body.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/dependencies/index.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/middleware.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/response-model.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/sql-databases.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/fastapi/routing.py"
  - "https://github.com/Kludex/starlette/blob/1.11.2/starlette/routing.py"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/routing.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/middleware.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/testclient.md"
  - "https://github.com/django/asgiref/blob/3.14.0/specs/asgi.rst"
  - "https://github.com/django/asgiref/blob/3.14.0/specs/www.rst"
  - "https://github.com/django/asgiref/blob/3.14.0/asgiref/sync.py"
  - "https://github.com/python/peps/blob/main/peps/pep-3333.rst"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/models.md"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/web/webmvc/mvc-servlet.adoc"
  - "https://github.com/spring-projects/spring-boot/blob/v4.2.1/documentation/spring-boot-docs/src/docs/antora/modules/reference/pages/using/auto-configuration.adoc"
  - "https://github.com/django/django/blob/6.0.11/docs/howto/csrf.txt"
  - "https://github.com/django/django/blob/6.0.11/django/middleware/csrf.py"
  - "https://github.com/django/django/blob/6.0.11/django/contrib/admin/sites.py"
  - "https://github.com/django/django/blob/6.0.11/django/contrib/admin/options.py"
  - "https://github.com/pydantic/httpx2/blob/v2.18.4/docs/advanced/transports.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/advanced/response-directly.md"
related:
  - "[[Python Web 框架对比：Flask、Django 与 FastAPI 的架构设计与技术选型]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Python Web 框架对比：Flask、Django 与 FastAPI 的架构设计与技术选型]]"
tags:
  - domain/面试
  - stack/multi
  - type/interview
  - status/seed
---

# Python Web 框架对比：Flask、Django 与 FastAPI 的架构设计与技术选型（面试题）

> 对应 [[Python Web 框架对比：Flask、Django 与 FastAPI 的架构设计与技术选型]]。以下结果来自本章具体实现，三列结果按 Flask、Django、FastAPI 排列。除特别说明外，Django 使用原生视图，不含额外的 API 框架。

## 1 框架架构与应用组装

### Q1 如何用同一个退款试算需求说清三个框架的差异？

**标准答案**：先固定业务计算和输入输出，再比较谁负责装配它们。Flask 示例用工厂、蓝图和显式模型转换；Django 用 URL 配置、中间件、视图与响应类，还能装入认证和管理应用；FastAPI 从路径操作声明中组织参数绑定、依赖求解、响应模型与接口描述。三者都能完成同一笔试算，交给项目维护的连接代码不同。

**追问**：为什么不能根据这三个文件的行数判定开发成本？——它们没有交付同样的外围能力。Django 示例还提供 CSRF 令牌入口，FastAPI 生成 OpenAPI，Flask 复用了显式模型。先列出等价验收范围才能比较投入。

### Q2 Flask 应用工厂和蓝图各自解决什么问题？

**标准答案**：工厂负责创建具体应用、加载配置并装配扩展；蓝图记录一组可注册的路由及相关操作。工厂可以反复创建不同实例，同一模块的路由组织不必绑定唯一的全局应用。

**追问**：请求已经进来后再给应用注册一条路由，为什么不可靠？——多个工作进程可能得到不同的路由表。Flask 对首次处理请求后的许多设置操作也会直接报错，路由和钩子应在处理请求前装配完成。

### Q3 Django 的一个 app、Flask 蓝图与 FastAPI 路由器能否一一替换？

**标准答案**：三者都有模块化作用，但包含的职责不同。Django 应用可以同时组织模型、迁移和管理配置；蓝图主要记录注册操作；路由器组合路径操作、公共依赖和响应声明。迁移模块时要对照它携带的全部状态和注册行为。

**追问**：把这些模块分别部署就成了独立服务吗？——模块边界没有自动定义服务间身份、数据归属、网络故障和事务边界，需要另外设计这些契约。

### Q4 为什么 Flask 视图里能直接读 `request`，Django 通常显式接收它？

**标准答案**：Flask 导入的是上下文代理，访问时解析当前请求对象。Django 调用视图时把 `HttpRequest` 作为参数传入。FastAPI 也能注入 `Request`，同时可以把单个请求头、路径值等声明为独立参数。

**追问**：把 Flask 的 `request` 代理交给后台线程就能延长它的生命周期吗？——不能。代理依赖当前上下文，原请求退出后不能依靠那个代理取回原始状态。独立任务要明确传递所需的数据并管理自己的资源。

### Q5 拿 Flask、Django、FastAPI 与 Spring Boot 比较时，哪些层次最容易混在一起？

**标准答案**：路由分派可以与 Spring MVC 的 `DispatcherServlet` 处理链对照；工厂、应用配置和路由器注册属于组装问题，可以与 Spring Boot 的自动装配讨论职责差异。自动装配本身不是一条 HTTP 请求的字段校验流程。

**追问**：FastAPI 从签名中取依赖，是否说明它使用与 Spring 完全相同的容器语义？——不能。要分别确认对象创建时点、作用范围、复用条件与清理责任，不能只根据两边都有注入语法下结论。

## 2 路由、钩子与请求顺序

### Q6 `abc` 作为工单号时，为什么两套实现先给 HTML 404，另一套给 JSON 422？

**标准答案**：前两套使用整数路径转换器，`abc` 未匹配路由，进入各自的缺省错误页。FastAPI 示例用普通 `{case_id}` 捕获路径段，随后在绑定阶段要求整数，因此路由能命中，字段校验失败。

**追问**：如何证明这不是 FastAPI 固定只能返回 422？——变体改用 `{case_id:int}`，在请求头合法时重放字母路径，结果是 404。改变的是路由匹配范围。

### Q7 为什么工单号 `0` 比字母路径更适合检查正整数契约？

**标准答案**：零符合本例整数转换器的数字形式，却不满足大于零的额外约束。Flask 和 Django 将零交给业务函数后返回工单不存在，FastAPI 的 `Path(gt=0)` 则先拒绝。两边都写了整数类型并不能证明范围一致。

**追问**：极小变体的 `{case_id:int}` 对零返回 200，能说明真实业务接受零吗？——不能。变体既没有大于零的限制，也没有调用试算逻辑，只证明这一层转换器允许零。

### Q8 Flask 的路由匹配失败了，为什么应用级 `before_request` 还能留下记录？

**标准答案**：Flask 可在匹配阶段先保存异常，执行应用级预处理后再由分派过程抛出。实验里 `request.endpoint` 为 `None`，形成 404 响应后，`after_request` 和上下文清理也有记录。

**追问**：清理回调的异常参数是 `None`，为什么响应并不是 200？——已处理的路由错误已经转换为响应。清理时有没有未处理异常，与 HTTP 状态属于两种不同观察。

### Q9 在 Django 中把同一路径分别登记给两个带 GET 和 POST 装饰器的视图，为什么可能一直返回 405？

**标准答案**：URL 解析按顺序找到第一个匹配模式，方法装饰器在该视图调用阶段判断请求方法。装饰器返回 405 不会让解析器退回去寻找下一条相同路径。需要由同一分派入口处理多个允许的方法，或把路径设计成可区分的资源。

**追问**：中间件能否让装饰器根本不执行？——能。中间件可以提前返回，适用的 `process_view` 钩子也可以在调用视图前直接给出响应。

### Q10 三个接口对 GET 都返回 405，为什么客户端仍不能把它们视为完全等价？

**标准答案**：还要看 `Allow` 和对其他方法的处理。Flask 示例声明 POST，同时自动提供 OPTIONS；另外两份实现的 `Allow` 只有 POST。独立发 OPTIONS 时分别得到 200、405、405。

**追问**：第一个 OPTIONS 为 200 就意味着跨域调用一定可用吗？——不能。还要检查预检所需的来源、允许的方法与头部等策略，不能只检查一次普通 OPTIONS 的状态码。

### Q11 接口多写了一个末尾斜杠，为什么换了测试客户端才发现 307？

**标准答案**：客户端可能自动跟随重定向，隐藏了第一份响应。本例关闭跟随，Flask 和 Django 返回 404，FastAPI 底层路由器观察到无斜杠的匹配项，返回 307。还需检查 `Location` 是否指向预期资源。

**追问**：打开 Django 的自动补斜杠配置就能等价吗？——不能直接推断。要核对 `CommonMiddleware` 是否启用、URL 配置是否存在加斜杠后的候选路径，以及原问题到底是缺少还是多出斜杠。

## 3 报文契约与失败优先级

### Q12 80 组输入都通过，具体证明了哪些兼容性？

**标准答案**：每组分别调用三套接口，共核对 240 份试算响应。对成功检查完整 JSON，对柜台拒绝、工单不存在和超额检查错误正文，金额校验错误只核对 422。它证明的是这一输入域及相应断言，不能推出全部错误格式和响应头都相同。

**追问**：为什么只出现三组 200，而不是六组？——柜台必须正确，不能带额外键，工单只能为 17。十个金额里只有严格整数 1、3,000 和 5,000 同时满足校验与余额条件。

### Q13 三套代码都拒绝 `true` 和 `3000.0`，这是框架默认值相同吗？

**标准答案**：不是。三个实现把解码后的对象交给了同一个带严格整数字段的 Pydantic 模型。Flask 与 Django 显式调用模型，FastAPI 通过请求体声明完成绑定。去掉共享模型后应重新验证真实输入边界。

**追问**：为什么独立预期用 `type(cents) is int` 而不是 `isinstance(cents, int)`？——Python 布尔值是整数的子类，后者也会接受 `True`，与这里的严格金额契约不符。

### Q14 三套实现对字符串金额都返回 422，为什么前端仍然可能报错？

**标准答案**：Flask 和 Django 示例手写了字符串 `detail`，FastAPI 的默认字段错误则是列表，包含位置及类型等信息。按字符串渲染的调用方处理不了结构化错误列表，反过来也一样。

**追问**：如果要保留字段级错误又兼容旧客户端，如何验收？——先约定稳定的错误码、展示信息及字段错误列表，明确哪个版本允许哪些字段，再分别测试单字段、多字段和非字段错误。仅对照 HTTP 状态不够。

### Q15 `application/vnd.demo+json` 得到 200、415、200，差异到底出在哪里？

**标准答案**：Flask 的 JSON 入口和本例 FastAPI 的解析分支识别 JSON 后缀，Django 视图手写的判断只允许 `application/json`。这里的 415 来自应用的选择，并不是 Django 无法处理这份 JSON。

**追问**：为何不直接在所有情况下忽略媒体类型并尝试解码？——这样会扩大接口接受的报文范围，也让误标类型的客户端难以及时发现问题。应先明确允许的类型，再验证异常行为。

### Q16 错柜台加残缺 JSON 为什么产生 403、400、422 三种结果？

**标准答案**：Flask 在视图里先检查柜台。Django 的 CSRF 条件已满足，视图先解码并把语法错误转成 400。FastAPI 对本次 JSON 请求先尝试解码，在进入柜台依赖前就生成解析错误。三条路径先停止的位置不同。

**追问**：如果把残缺 JSON 换成合法报文中的错误金额，结论还成立吗？——不成立。合法 JSON 可以继续到柜台检查，此时本章三个实现都可能先返回 403。字段错误和语法错误不能归为同一阶段。

### Q17 三个接口都没有泄露 `internal`，分别靠什么保证？

**标准答案**：Flask 和 Django 显式用 `Output` 校验内部字典并导出，FastAPI 的普通返回值走 `response_model`。JSON 编码负责表示数据，不能代替选择公开字段。三套都要用真实响应检查未声明字段。

**追问**：如何证明一次响应重构没有绕开投影？——给业务结果加入明确的内部标记，分别覆盖普通返回、手工响应和异常路径，对外部字段做完整集合断言，再独立核对公开契约。

## 4 异步执行与部署条件

### Q18 同一个 Django 视图能通过 WSGI 和 ASGI 工作，两个入口做了什么不同的事？

**标准答案**：WSGI 入口接收环境和响应启动回调，向服务器提供字节迭代结果。ASGI 入口围绕作用域和异步事件运行。Django 可以适配同步或异步视图，但适配方向、线程和事件循环的使用随入口与中间件改变。

**追问**：只要使用 Django 的 ASGI 入口就能直接接收所有 ASGI 协议吗？——不能。这里 6.0.11 的内置处理器检查的是 HTTP 作用域，其他协议要核对是否有对应应用处理。

### Q19 Flask 的一个 WSGI 槽位为什么可以同时出现两次子等待？

**标准答案**：外层同步调用仍在等待这一个请求结束，异步视图内部却可以通过 `asyncio.gather` 让两项可暂停操作重叠。实验因此得到视图峰值 1、子等待峰值 2。这是请求内部并发，并非同时接收了两个独立请求。

**追问**：把外层槽位提高到三个，为什么观察到的是六次子等待而不是三个？——每个在途视图都启动两项等待，三个请求的等待区间在本机发生了重叠。

### Q20 为什么 WSGI 的事件循环数是 6，峰值请求数却可能只有 1？

**标准答案**：循环数统计整批调用中遇到的不同循环对象，峰值是同一时刻的在途数量。六次串行请求可以先后使用六个不同循环；六个 ASGI 任务也可以复用同一个循环。两列没有一一对应关系。

**追问**：为什么计数器保存循环对象而不只保存对象编号？——若循环对象被回收，后面的对象编号可能复用。短实验保留引用便于区分对象，长期服务则不能无界保留这些引用。

### Q21 给 Flask 的异步视图增加一个后台协程，返回响应后它一定会完成吗？

**标准答案**：常规 WSGI 异步视图可能使用只覆盖这次调用的循环，视图结束后未完成的任务可能被取消。即便适配到持续运行的循环，也需要另行考虑进程退出、任务失败与恢复语义。

**追问**：把 Flask 包进 `WsgiToAsgi` 后，它的内部调用模型是否就与原生 ASGI 完全相同？——不是。外层遵守 ASGI，内部仍要把请求交给 WSGI 应用，实际并发与线程使用取决于适配和服务器配置。

### Q22 Django 和 FastAPI 在 ASGI 对照组都达到 6 个在途视图，为什么不代表生产性能相同？

**标准答案**：实验只用进程内传输和可协作的休眠，没有覆盖数据库、网络、序列化成本、服务器配置和真实流量。它证明这两条具体路径可以重叠等待，不证明长尾延迟、吞吐或资源消耗相同。

**追问**：若改成真实下游查询，先检查什么？——检查驱动是否阻塞、是否经过同步中间件、连接池有多少名额、每个请求占用多久，再看下游限流、超时和失败结果。

### Q23 Django 的异步 ORM 与 FastAPI 的异步端点能否自动解决事务问题？

**标准答案**：不能。Django 6.0 支持多种异步 ORM 调用，涉及事务时其文档给出把事务工作收进一个同步函数再整体适配的方式。FastAPI 的端点声明本身不决定数据库会话和事务范围，要由持久化层与调用者约定。

**追问**：为什么把每条同步 SQL 分别包装成可等待调用不等于整个操作原子化？——等待方式没有建立一致的连接、事务所有权和回滚边界。必须验证它们由同一个事务管理范围控制。

## 5 后台能力、权限与测试边界

### Q24 Django 默认测试客户端不带令牌能试算，为什么直接调用 WSGI 应用却可能得到 403？

**标准答案**：Django 自带测试客户端默认放宽 CSRF 检查。打开 `enforce_csrf_checks=True` 后，无令牌请求被拒绝；同一客户端先取得令牌、保存 cookie、再带头提交就成功。直接调用应用的 HTTPX2 传输没有依赖该测试特例。

**追问**：拿到了 CSRF 令牌，是否就能说明请求者有工单权限？——不能。跨站请求防护与主体身份、对象授权是不同校验。示例里的柜台标记也只是可控输入。

### Q25 Django 管理站点为什么会先返回 302，再返回 403？

**标准答案**：匿名访问被重定向到登录流程。测试建立活跃员工会话后，用户已满足管理站点入口条件，但没有相应模型权限，具体页面仍会拒绝。仅授予查看分组权限后，列表可访问，新增页仍为 403。

**追问**：`force_login` 的结果能证明生产登录流程正确吗？——不能。它只为测试建立用户会话，验证的是后续权限行为，没有测试密码、登录页面或外部身份提供方。

### Q26 Django 管理站点已有查看权限，为什么仍要单独验证工单归属？

**标准答案**：实验展示的是分组模型的查看与新增权限，并没有表达当前员工能看哪些具体工单。工单范围还要在查询、详情访问、操作授权及写入处得到一致约束。

**追问**：只验证列表里没有其他员工的工单是否足够？——不够。还要用明确的不同归属测试数据覆盖详情、提交动作和批量操作，确认每个入口都执行预期的对象范围检查。

### Q27 为什么管理后台实验要单独启动进程？

**标准答案**：试算与管理后台使用不同的 Django 设置和应用注册表。前者只有少量中间件，后者需要认证、会话、模板、管理站点和数据库。把两套初始化塞进已经配置好的一个解释器会使测试边界失真，甚至直接配置失败。

**追问**：后台实验用内存数据库能说明哪些事实？——可以检查一次进程内的迁移与权限页面行为，不说明跨进程数据持久性、线上连接配置或并发事务表现。

### Q28 为什么 Django 的 `ATOMIC_REQUESTS` 不能按字面理解为整个 HTTP 生命周期都在事务里？

**标准答案**：它主要围绕视图执行建立事务范围。中间件、延后模板渲染和流式响应后续生成内容的过程不应笼统视为在该事务内。要定位真实写入发生在哪个阶段。

**追问**：把 SQLAlchemy 的会话与 Django ORM 放在同一请求里就能保证共同回滚吗？——不能。要确认底层连接和事务协调方式。仅仅共用请求对象，不会让两个独立的事务上下文自动合并。

## 6 按需求选择并验证方案

### Q29 已有 WSGI 服务只增加一条回调接口，如何评估是否继续用 Flask？

**标准答案**：先核对现有工厂、扩展、认证与发布方式能否复用，再列出新增契约、错误转换、可观测性和测试成本。如果现有模块就能满足请求模型，新增蓝图是一种可验证的方案。换协议或框架需要单独说明解决了什么实际限制。

**追问**：什么新条件会让原评估失效？——例如持续增长的长时间等待、原扩展不兼容异步代码，或多个调用方要求统一生成契约。出现这些变化后应以对应工作负载和验收用例重新对照。

### Q30 运营系统需要大量内部表单、用户分组和数据维护，应如何评估 Django？

**标准答案**：用真实模型做小范围原型，核对迁移、表单、用户、模型权限和管理页面能覆盖哪些动作，再估计对象级授权、跨步骤审核与审计需要的额外代码。模型驱动的管理页面和面向客户的业务流程应分开评估。

**追问**：如果大部分页面都要围绕复杂流程重写，后台首页可用还能证明多少价值？——只能证明基础组件能运行。要按实际流程计算可复用部分，而不是把所有页面都算成自动生成。

### Q31 给多种客户端发布公开接口，如何判断 FastAPI 生成的文档是否够用？

**标准答案**：从客户端关心的路径、必填、类型、错误状态和字段集合入手，比对 OpenAPI 与真实响应。生成文档能复用已有声明，但业务条件、手工响应和未声明的错误路径仍要专门核对。

**追问**：本例哪个字段能说明绑定成功不等于业务成功？——`X-Desk` 在文档里不是必填，缺失时绑定为 `None`，柜台规则随后返回 403。若改为必填头，缺失时的错误阶段也可能改变。

### Q32 已有 Django 后台，要提供外部 API，是否必须再部署一个 FastAPI 服务？

**标准答案**：不由后台框架直接决定。应先判断数据归属、团队和发布边界、协议需要、故障隔离以及现有契约工具。独立部署可能带来不同的扩容和交付方式，也会增加身份传递、网络故障和数据一致性责任。

**追问**：如果后台与新接口都能修改同一笔退款余额，优先确认什么？——明确哪个事务入口执行操作号去重、条件扣减和记账，哪些调用者只能提交命令。不能让两端分别相信自己的试算结果。

### Q33 要把现有试算接口从一个框架迁到另一个，怎样组织回归验收？

**标准答案**：保留调用者可观察到的输入和预期，分为正常与业务拒绝、协议与混合失败、资源与权限三组。比较状态、错误结构、媒体类型、允许方法、重定向和成功字段，再单独验证中间件、事件循环及连接资源。故意变化的契约要明确记录。

**追问**：进程内的 80 组输入和 17 个边界样本都通过后，还缺哪类证据？——目标部署条件下的真实网络、代理、服务生命周期、下游驱动以及负载和故障验证。进程内传输不替代这些检查，也不能据此给出吞吐排名。

## 实战复盘

（由用户补充：项目既有约束、候选方案、实际发生的兼容性问题、性能与权限验证、最终选择及答不上来的点。）
