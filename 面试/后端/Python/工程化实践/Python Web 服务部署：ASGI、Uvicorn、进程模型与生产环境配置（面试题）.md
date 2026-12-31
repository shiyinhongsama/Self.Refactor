---
uid: 2026-12-31-0002
title: Python Web 服务部署：ASGI、Uvicorn、进程模型与生产环境配置（面试题）
type: interview
domain: 面试
stack: python
topic: 工程化实践/Web 服务部署与进程管理
status: seed
created: 2026-12-31
updated: 2026-12-31
source:
  - "用户指派 Python Web 服务部署配套题；依据对应学习笔记、回环实验和下列规范、官方文档与源码整理。"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/settings.md"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/server-behavior.md"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/uvicorn/main.py"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/uvicorn/config.py"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/uvicorn/server.py"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/uvicorn/_subprocess.py"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/uvicorn/supervisors/multiprocess.py"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/uvicorn/protocols/http/h11_impl.py"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/uvicorn/protocols/http/flow_control.py"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/uvicorn/lifespan/on.py"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/uvicorn/middleware/proxy_headers.py"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/deployment/index.md"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/concepts/http2.md"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/concepts/lifespan.md"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/concepts/logging.md"
  - "https://github.com/django/asgiref/blob/7f375898586148cb964d10fc38a1e3c78815c23c/specs/asgi.rst"
  - "https://github.com/django/asgiref/blob/7f375898586148cb964d10fc38a1e3c78815c23c/specs/www.rst"
  - "https://github.com/django/asgiref/blob/7f375898586148cb964d10fc38a1e3c78815c23c/specs/lifespan.rst"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/deployment/concepts.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/deployment/server-workers.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/deployment/https.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/advanced/behind-a-proxy.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/lifespan.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/threadpool.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/starlette/routing.py"
  - "https://github.com/Kludex/starlette/blob/1.11.2/starlette/_utils.py"
  - "https://github.com/Kludex/starlette/blob/1.11.2/starlette/middleware/trustedhost.py"
  - "https://github.com/kubernetes/website/blob/206106c5948a76f27beeca13b91716e0de06ec89/content/en/docs/concepts/workloads/pods/probes.md"
  - "https://github.com/kubernetes/website/blob/206106c5948a76f27beeca13b91716e0de06ec89/content/en/docs/concepts/workloads/controllers/deployment.md"
  - "https://github.com/spring-projects/spring-boot/blob/v4.2.1/documentation/spring-boot-docs/src/docs/antora/modules/reference/pages/web/graceful-shutdown.adoc"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/uvicorn/workers.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/advanced/lifespan.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/starlette/datastructures.py"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/asyncio-task.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/asyncio-sync.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/http.client.rst"
  - "https://github.com/kubernetes/website/blob/206106c5948a76f27beeca13b91716e0de06ec89/content/en/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md"
  - "https://github.com/kubernetes/website/blob/206106c5948a76f27beeca13b91716e0de06ec89/content/en/docs/concepts/workloads/pods/pod-termination.md"
  - "https://github.com/spring-projects/spring-boot/blob/v4.2.1/documentation/spring-boot-docs/src/docs/antora/modules/reference/pages/actuator/endpoints.adoc"
  - "https://github.com/python/cpython/blob/v3.13.15/Lib/http/client.py"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/deployment/docker.md"
related:
  - "[[Python Web 服务部署：ASGI、Uvicorn、进程模型与生产环境配置]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Python Web 服务部署：ASGI、Uvicorn、进程模型与生产环境配置]]"
tags:
  - domain/面试
  - stack/python
  - type/interview
  - status/seed
---

# Python Web 服务部署：ASGI、Uvicorn、进程模型与生产环境配置（面试题）

> 对应 [[Python Web 服务部署：ASGI、Uvicorn、进程模型与生产环境配置]]。实验固定 Linux、CPython 3.13.15、Uvicorn 0.58.0、FastAPI 0.170.4、Starlette 1.11.2、asyncio 与 h11。进程替换、拒绝边界和停机结果均按这套实现回答。

## 1 请求链、协议与启动配置

### Q1 一笔请求经过入口代理、Uvicorn 和 FastAPI，谁负责什么？

**标准答案**：入口可以终止 TLS、选择后端和改写路径。Uvicorn 接收后端连接，解析协议，建立 ASGI 上下文并调度应用。FastAPI 负责路由、参数处理、依赖和业务调用，最后通过 ASGI 把响应交还服务器。一个外部请求可能经历两条不同的传输连接。

**追问**：浏览器显示 HTTP/2，为什么应用看到 HTTP/1.1？——代理可以分别选择前后两段协议。应用看到的是到达自身服务器的这一段。

### Q2 一条 HTTP 长连接连续做两次试算，应用会复用同一个请求上下文吗？

**标准答案**：不会。HTTP 的 ASGI scope 对应单次请求。同一连接上的第二次试算有独立的 scope 和消息交互。进程内的生命周期资源可以复用，不能把第一次请求的用户信息留给下一次。

**追问**：WebSocket 的 scope 也按每条消息创建吗？——不是。它通常持续到连接结束，多条消息属于同一连接上下文。

### Q3 日志里同时有 3.0、2.3 和 1.1，这三个版本如何解读？

**标准答案**：依次是 ASGI 应用接口版本、协议服务器声明支持的 HTTP 子规范版本和本次 HTTP 版本。子规范文档已到 2.5，不表示具体实现宣告了 2.5 的全部能力。

**追问**：客户端断开后能否只靠等待 `send()` 抛错发现？——不能。本例 h11 实现宣告 2.3，已断开时可能直接返回。还要考虑 `http.disconnect`、任务取消和实际客户端证据。

### Q4 `uvicorn desk:create --factory` 在启动过程中做了什么？

**标准答案**：解释器先导入 `desk`，取得 `create`，按工厂模式调用它取得应用，再进入生命周期初始化。若导出的是已经创建的 ASGI 对象，则直接指定对象，不再按无参工厂调用。

**追问**：能成功导入模块，为什么服务仍可能无法启动？——工厂执行、配置检查、资源初始化和端口绑定各自都可能失败。实验里负余额在生命周期启动阶段触发显式失败。

### Q5 修改 `.env` 里的 `UVICORN_PORT` 后监听端口不变，该怎么查？

**标准答案**：区分启动进程自身的环境、显式 CLI 参数和 `--env-file` 提供给应用的配置。Uvicorn 文档说明 `--env-file` 不是解析文件内 `UVICORN_*` 设置的入口。再核对实际启动参数和监听日志。

**追问**：`--host 0.0.0.0` 是否意味着应用接受任意域名？——它控制 IPv4 监听接口。是否接受某个 HTTP Host 由入口和应用的主机名校验决定。

## 2 生命周期与工作进程

### Q6 为什么不能在 lifespan 里直接安排全局只运行一次的迁移？

**标准答案**：生命周期属于处理请求的事件循环。多进程启动、工作进程替换或副本扩容都可能再次运行初始化。连接池适合按本地运行实例建立，需要明确单次执行语义的工作应由独立步骤或具备协调机制的任务承担。

**追问**：两个进程轮换一遍，原实验里成功进入生命周期几次？——原来两个、替代两个，共四次。随后失败的替代进程在 `start` 标记前退出，不计入成功次数。

### Q7 为什么两次 `/who` 的 `local` 都是 1，`count` 却从 1 变成 2？

**标准答案**：请求取得生命周期状态字典的浅复制。重新绑定顶层 `local` 只修改本次请求副本；修改 `book` 内部字段触及同一进程共享的字典。即便复用同一客户端套接字，结果也如此。

**追问**：能否用这个共享计数生成全站唯一编号？——不能。不同进程独立计数，替换后还会重新初始化，也没有提供持久化或跨进程协调。

### Q8 `--lifespan auto` 为什么不能理解成「初始化报错就忽略」？

**标准答案**：为兼容未实现 lifespan 的应用，直接调用协议时出错和明确发送 `lifespan.startup.failed` 有不同含义。当前 Starlette 会将上下文初始化失败报告给服务器。显式启动失败不能视为应用没实现协议。

**追问**：改成 `off` 是否能修复缺失配置？——不能。它跳过初始化，试算所需的状态也不会出现。应修复配置并验证启动成功。

### Q9 Uvicorn 内置多进程如何共享同一个服务端口？

**标准答案**：父进程先绑定地址，通过 `spawn` 创建工作进程并传递套接字。工作进程在自己的事件循环里接收连接并运行应用。父进程承担管理职责，不把每个 HTTP 请求解析后轮询转发。

**追问**：为什么测试连续请求时可能只看到一个 PID？——同一条长连接已经被某个进程接收。即使每次新建连接，操作系统也不承诺严格轮询。

### Q10 怎样证明两个进程各有一个独立的下游名额，而非先后处理了两笔申请？

**标准答案**：建立并保留分别命中两个 PID 的连接，分别发起请求并阻塞在拿到名额之后。只有看到两个 PID 都记录了 `holding`，才解除阻塞。两个请求同时越过各自的准入点，且都返回 200。

**追问**：若全站最多只允许一笔操作，两个本地信号量够吗？——不够。限制要在所有调用者共同经过、能够协调配额的地方执行，不能依赖彼此独立的内存状态。

### Q11 `SIGHUP` 替换过程中，新进程启动失败会发生什么？

**标准答案**：该版本的内置管理器逐个启动替代进程，等待它报告已启动，再终止对应旧进程。若替代进程未按要求就绪，管理器停止本次轮换并保留对应旧进程。本次故意让首个替代者失败，旧组仍能回答请求。

**追问**：若第二次替换才失败，能否断言整组自动回到旧版？——不能。前一次成功替换可能已经完成。需要按版本和 PID 核实当前实际集合。

## 3 并发、连接与资源预算

### Q12 `--limit-concurrency 1` 为什么连第一笔请求也返回 503？

**标准答案**：当前 h11 实现在连接建立时先登记连接，在请求头解析完成后用大于等于比较连接数或任务数。当前连接已经使计数达到 1，于是服务器选择内置拒绝响应，用户应用没有机会处理。

**追问**：能否据此把实际并发额度统一计算为配置值减一？——不能。不同连接到达和关闭的时点、空闲连接以及尚未结束的任务都会影响判断，其他协议实现也需要单独核实。

### Q13 没有试算正在执行，为什么第二条连接的试算仍被拒绝？

**标准答案**：限制值为 2 时，已完成 `/live` 的第一条连接仍保持打开。第二条连接加入，计数达到阈值。当前实现检查的是打开连接或任务，不只统计正在执行的业务函数。

**追问**：如果在第一条连接上复用客户端发送试算呢？——本次额外对照返回 200，没有增加第二条连接。比较时要确保前一份响应已读完、连接仍是原套接字。

### Q14 增加 `--backlog` 能消除 Uvicorn 返回的并发 503 吗？

**标准答案**：两者控制不同阶段。backlog 影响套接字等待接收的连接队列，Uvicorn 在已经接收连接并解析出请求头后决定是否拒绝。增大队列不会把已经生成的 503 退回内核重新排队。

**追问**：同样是连接压力，为什么客户端观察到的可能是超时而不是 HTTP 状态码？——连接建立或被接收前就可能发生等待和失败，此时未必已有可返回状态行的 HTTP 交换。

### Q15 如何判断一条 503 是服务器拒绝还是应用主动拒绝？

**标准答案**：关联入口、服务器与应用的同一请求记录。实验中服务器拒绝带纯文本、关闭连接和并发警告，包装器没有入口事件；应用拒绝有入口记录并返回 `busy` 或 `ledger down` 的 JSON。独立检查代理是否也能生成 503。

**追问**：只凭应用没有日志是否足够？——不够。日志可能采样、丢失或记录在其他进程，代理也可能根本没有转发请求。

### Q16 已经使用异步端点，还需要关注线程池和数据库连接池吗？

**标准答案**：需要。事件循环调度协程，框架直接调度的同步端点或依赖可以占用工作线程，下游访问还受连接池限制。协程中手工调用阻塞函数也不会自动转成异步。它们分别可能成为瓶颈。

**追问**：Starlette 文档所说的默认 40 个令牌能当成服务最大并发吗？——不能。这是相关同步工作共享的 AnyIO 限制，不是全站所有请求的统一上限。

### Q17 三个副本、每副本两个进程、每池常规上限 8 加临时 2，怎样估算数据库压力？

**标准答案**：若每个进程各建一池且都用满，稳态理论需求为 `3 × 2 × 10 = 60`。若三个副本各临时多一个替代进程，同时存活的进程数为九个，对应 90 条。还要单独计入其他服务和管理连接。

**追问**：90 是滚动发布期间的绝对上限吗？——不是。平台可能再创建副本，旧实例可能仍在清理。要按实际并存进程、池配置和资源释放时间重新核对。

## 4 代理、路径与连接期限

### Q18 为什么 `--timeout-keep-alive 1` 没有中止一笔等待 1.4 秒的试算？

**标准答案**：该设置控制响应完成后等待同一连接下一笔请求的空闲期。实验在请求已进入业务等待后延迟放行，仍得到完整 200；之后一直不发新请求，原套接字才读到 EOF。

**追问**：为什么不直接看下一笔请求是否成功？——客户端可能自动重连。下一笔成功并不证明原连接仍然存在。

### Q19 连接最大年龄、每进程最大请求数和单次调用超时能彼此替换吗？

**标准答案**：不能。连接年龄影响旧连接何时退出复用，最大请求数影响进程何时回收，单次调用期限限制一笔工作的等待。还要区分外部客户端、代理和下游各自的超时范围。

**追问**：只设置进程最大请求数却没有补充实例的机制，风险是什么？——进程达到回收条件后可能没有接替者，服务容量下降甚至停止。

### Q20 配置 `--proxy-headers` 后，应用为什么仍看到客户端为回环地址？

**标准答案**：先看实际直连对端是否受信。实验中只信 `10.0.0.8`，真实对端却是 `127.0.0.1`，所以转发头没有改变应用看到的客户端和协议。开关与可信代理集合都要核对。

**追问**：为何不能简单改为信任全部？——若存在能绕过代理直连后端的调用者，就可能由它自行声明来源和外部协议。还要约束真实网络入口和代理对头字段的处理。

### Q21 多级代理地址链里，为什么不能直接取最左边的地址？

**标准答案**：在示例的有限信任名单中，可信直连对端通过检查后，中间件从右向左寻找第一个不受信的地址。只信回环时读到 `10.0.0.8`，把该级也设为可信后才读到 `203.0.113.9`。更左边的信息没有因此得到证明。

**追问**：得到网络来源以后可以直接当作登录用户吗？——不能。转发来源、认证主体和业务授权是不同事实。

### Q22 为什么 `X-Forwarded-Host` 与应用生成链接的域名不一致？

**标准答案**：本版 Uvicorn 的代理中间件处理转发协议和来源，并不根据 `X-Forwarded-Host` 重写 Host。示例中 Starlette 依据实际 `Host: desk.test` 生成链接；实际 Host 不在允许集合时返回 400。

**追问**：转发协议正确，重定向仍指向内部域名，该检查哪里？——检查入口向后端传递的真实 Host、服务允许的主机名以及生成 URL 的具体代码，不能只改协议头。

### Q23 代理外部前缀为 `/refund`，后端也配置了 `--root-path /refund`，为什么出现 404？

**标准答案**：本例期望入口先剥离公共前缀，后端收到 `/who`。Uvicorn 再将前缀放入 scope 路径，Starlette 按根路径处理后命中 `/who`。若入口原样转发 `/refund/who`，当前组合就多了一段前缀。

**追问**：除了普通接口还能用什么验证改写？——检查 `/who/` 生成的 307 `Location` 是否同时具有正确协议、外部域名和恰好一次路径前缀。

## 5 优雅停机与响应完整性

### Q24 收到 `SIGTERM` 后，Uvicorn 是否立即拒绝所有新请求？

**标准答案**：不一定。当前版本可以配置 `--timeout-lame-duck`，让服务器先在有限窗口继续接受流量，并让后续 HTTP/1.1 响应提示关闭连接。之后才停止接收新连接，等待在途任务并清理资源。该退场窗口默认是零。

**追问**：退场时 `/ready` 为 503，试算为什么还能返回 200？——就绪是给流量选择机制的信号，不直接封锁请求；本例还在退场窗口，直连可以命中业务函数。

### Q25 同样是超过优雅等待期限，为什么试算请求返回 500，分段响应却仍显示 200？

**标准答案**：试算尚未发送响应头，超时取消后 h11 的异常处理还能生成 500。分段响应已发出 200 和第一个字节，服务器不能在同一响应中重写状态行，只能中断传输。差别在于取消时响应进行到了哪一步。

**追问**：为什么应用事件中没有看到前一条 500？——它由协议实现的外层异常处理发送，不经过示例中包装应用的 `send`。

### Q26 如何用客户端证据证明收到 200 不等于收到了完整正文？

**标准答案**：让应用声明长度为 2，发送 `A` 后暂停并制造停机超时。客户端读取状态为 200，执行完整读取时捕获 `IncompleteRead`，已得 `b'A'`，仍缺 1 字节。正常放行的对照返回 `b'AB'`。

**追问**：能把 `IncompleteRead` 当成所有协议和客户端的统一判断吗？——不能。错误表现取决于响应定界方式、协议和客户端实现，还要核验应用层要求的内容是否完整。

### Q27 服务端向协程发送取消，就能保证它没有完成业务写入吗？

**标准答案**：不能。取消需要任务在适当位置响应，外部事务或远端操作可能已提交。通知任务取消和撤销业务操作属于两个不同的机制。

**追问**：若从只读试算变成真实退款，客户端在收包中途断开应如何恢复？——按稳定操作号核对已提交回执和请求参数。没有确认执行结果时，不能因为缺少完整响应就换新操作号重复提交。

### Q28 外层只给 30 秒终止时间，应用配置 15 秒优雅等待就足够了吗？

**标准答案**：先拆分退场期、已有任务等待、资源清理、信号传递及调度余量。示例还有 2 秒退场，名义上只余 13 秒给其他步骤。若配置了 `preStop`，它也会消耗外层时间。是否够用要用实际长请求和清理耗时验证。

**追问**：超出平台的强制终止边界时，能依赖 `finally` 一定执行吗？——不能。强制结束可能让解释器没有机会运行清理代码，关键事实不能只保存在进程退出钩子中。

## 6 发布与生产诊断

### Q29 进程管理器能收到 worker 心跳，是否可以替代业务就绪检查？

**标准答案**：不能。本版由单独线程响应管道消息，常规生存检查关注是否答复，轮换等待还检查是否已启动。它们都不验证 HTTP 路由和账本依赖。进程可能仍可回答管理器，但业务请求已无法及时完成。

**追问**：一个容器内有四个进程，某次 HTTP 探针成功能证明什么？——只能说明该次命中的路径和处理进程能够响应，不证明四个进程都具备相同的健康状态。

### Q30 Kubernetes 的启动、存活和就绪探针应如何分工？

**标准答案**：启动探针为慢初始化留出时间，成功前暂不运行另两种常规探针；存活检查判断是否需要终止并按策略重启；就绪检查影响是否继续接收服务流量。共享账本故障可能影响就绪，却未必能通过重启应用解决。

**追问**：应用在本机正常，集群探针却返回 400，先核对什么？——核对实际访问地址与 HTTP Host。本例允许 `desk.test`，而探针通常连接 Pod IP，可通过 `httpHeaders` 显式提供允许的 Host。

### Q31 选择内置多进程、容器副本或 Gunicorn 时，哪些条件不能照搬？

**标准答案**：先确定由谁管理启动、替换与恢复，再核对并发限制、信号、探针粒度和每进程资源。平台按副本管理时，可让一个容器对应一个工作进程。Gunicorn 的参数与 Uvicorn CLI 并不完全相同，当前 Uvicorn 还已标记内置 `uvicorn.workers` 模块弃用。

**追问**：文档中仍有旧的 Gunicorn 命令怎么办？——同时检查该页的弃用说明和目标版本模块，确认独立 `uvicorn-worker` 包的接口。在实际使用的管理器上重验退出、限流和轮换行为。

### Q32 如何设计一次能够发现「发布期间状态正常但正文丢失」的验收？

**标准答案**：用确定的测试请求跨越轮换窗口，同时采集版本、进程、入口状态、应用发送事件及客户端完整读取结果。分别制造发送前等待与发送后等待，并保留正常完成的对照。若完整性错误或延迟超过预设预算，暂停扩大发布，核对旧产物和当前配置、数据的兼容性。

**追问**：迁移到 Spring Boot 时可以沿用哪些判断？——仍要区分存活、就绪、停止接收和在途请求完成。Spring Boot 4.2.1 使用关闭阶段超时与 Actuator 健康组，不能把配置值直接等同于 Uvicorn 的任务等待时间。回退应用版本也不撤销业务事务。

## 实战复盘

（由用户补充：实际入口与进程拓扑、资源预算、探针与超时、一次发布异常的客户端和服务端证据、处理结果及答不上来的点。）
