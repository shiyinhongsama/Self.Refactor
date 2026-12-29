---
uid: 2026-12-29-0017
title: FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI
type: concept
domain: 后端
stack: fastapi
topic: Web框架/请求处理与依赖注入
status: seed
created: 2026-12-29
updated: 2026-12-29
source:
  - "用户指派：阶段二 P1 FastAPI 核心机制与 Spring MVC 对照。核对 FastAPI 0.170.2、Starlette 1.11.2 和 Spring Framework 7.1.1 源码；在本机用合成退款试算请求验证路由、校验、依赖、并发、流式清理和 OpenAPI。未访问支付服务。"
  - "https://github.com/fastapi/fastapi/releases/tag/0.170.2"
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
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/first-steps.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/path-params.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/query-params.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/header-params.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/body-multiple-params.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/bigger-applications.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/dependencies/sub-dependencies.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/dependencies/dependencies-with-yield.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/advanced/advanced-dependencies.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/advanced/lifespan.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/advanced/strict-content-type.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/middleware.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/handling-errors.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/response-model.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/advanced/response-directly.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/advanced/additional-responses.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/how-to/extending-openapi.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/tutorial/testing.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/advanced/testing-dependencies.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/docs/en/docs/advanced/async-tests.md"
  - "https://github.com/django/asgiref/blob/7f375898586148cb964d10fc38a1e3c78815c23c/specs/www.rst"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/concepts/asgi.md"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/concepts/lifespan.md"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/settings.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/routing.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/starlette/convertors.py"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/middleware.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/threadpool.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/starlette/responses.py"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/testclient.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/models.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/fields.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/strict_mode.md"
  - "https://github.com/pydantic/httpx2/blob/v2.18.4/docs/advanced/transports.md"
  - "https://github.com/OAI/OpenAPI-Specification/blob/3.1.0/versions/3.1.0.md"
  - "https://docs.python.org/3.13/library/asyncio-task.html"
  - "https://docs.python.org/3.13/library/http.client.html"
  - "https://docs.python.org/3.13/library/functools.html"
  - "https://docs.python.org/3.13/library/time.html"
  - "https://docs.python.org/3.13/library/threading.html"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-webmvc/src/main/java/org/springframework/web/servlet/DispatcherServlet.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-webmvc/src/main/java/org/springframework/web/servlet/mvc/method/annotation/RequestMappingHandlerAdapter.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-webmvc/src/main/java/org/springframework/web/servlet/mvc/method/annotation/RequestResponseBodyMethodProcessor.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/spring-webmvc/src/main/java/org/springframework/web/servlet/mvc/support/DefaultHandlerExceptionResolver.java"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/web/webmvc/mvc-controller/ann-requestmapping.adoc"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/web/webmvc/mvc-controller/ann-methods/requestbody.adoc"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/web/webmvc/mvc-ann-async.adoc"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/core/beans/factory-scopes.adoc"
related:
  - "[[FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI（面试题）]]"
  - "[[Python 闭包与装饰器]]"
  - "[[Python 异步编程与 asyncio]]"
  - "[[Python 并发模型：协程、线程、进程与选型]]"
  - "[[HTTP 协议核心机制]]"
  - "[[Spring MVC 核心机制：请求流程、参数绑定与拦截器]]"
  - "[[Spring 核心机制：IoC、AOP 与事务]]"
tags:
  - domain/后端
  - stack/fastapi
  - type/concept
  - status/seed
---

# FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI

一张售后工单还剩 50 元可退额度。用户在输入框填了 30 元，页面想在提交前显示「本次申请后还剩 20 元」。这个接口只做试算，不预留额度，不发起支付。即使两次试算结果相同，也不能据此保证稍后的正式申请一定成功。

如果由一个普通 Python 函数完成试算，核心只有减法。把它放到 HTTP 边界上，问题就多了起来：工单号从何而来？字符串 `"3000"` 和整数 `3000` 是否等价？哪个环节去查额度？如果请求最终不合法，查额度的代码有没有运行过？响应中哪些字段允许交给浏览器？

FastAPI 能从同一份函数签名中提取其中几类信息：如何取得输入，怎样组装函数参数，以及如何向调用方描述接口。理解这个框架，关键在于区分**注册路由时得到的声明、处理请求时发生的调用、写出响应时兑现的契约**。

## 1. 一个请求经过哪些程序

### 1.1 从网络连接到 Python 调用

先看客户端发出的请求。金额用整数分表示；工单号放在路径里，是否需要解释放在查询串里，柜台代码放在请求头中。下面略去传输长度等细节。

```http
POST /cases/17/quote?explain=true HTTP/1.1
Host: 127.0.0.1:17833
Content-Type: application/json
X-Desk: north

{"cents":3000}
```

HTTP 规定请求方法、目标、字段和消息体的语义，见 [[HTTP 协议核心机制]]。运行在本机端口上的 **Uvicorn** 接受连接，处理 HTTP 协议，把请求交给 Python 应用。二者之间采用 **ASGI**（Asynchronous Server Gateway Interface）约定。HTTP 场景下，一个应用调用的基本形状是 `await app(scope, receive, send)`。

`scope` 是本次请求的元数据，包含方法、路径、原始查询串和头字段等。即使客户端复用一条长连接，下一个 HTTP 请求也有自己的作用域。`receive` 让应用按需取得事件；消息体可以分成多个 `http.request` 事件，`more_body` 表明后续是否还有数据。`send` 把响应交给服务器，通常先发送 `http.response.start`，再发送一条或多条 `http.response.body`。下文讨论普通无尾部字段的响应。

**Starlette** 提供 ASGI 应用、路由、请求和响应对象、中间件等基础设施。**FastAPI** 的应用类继承 Starlette，在路径操作上增加签名分析、依赖求解、参数校验、响应处理和接口描述。**Pydantic** 依据类型与约束完成数据校验、转换和序列化。它不负责监听端口，也不决定应该访问哪张工单。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 28
    nodeSpacing: 20
    padding: 10
    wrappingWidth: 112
---
flowchart TD
  A[客户端请求] --> B[服务器解析]
  B --> C[中间件与路由]
  C --> D[读取请求体]
  D --> E[求解依赖与参数]
  E --> F[执行试算]
  F --> G[校验输出模型]
  G --> H[发送响应事件]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef check fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,D,H data
  class B,C,F work
  class E,G check
```

图中是一次成功的 JSON 试算。路由未命中可以在读业务参数之前结束；直接返回 `Response` 可以绕过普通对象的输出校验。ASGI 支持分块接收，也不等于声明一个 Pydantic 请求体就会逐块校验 JSON。

### 1.2 三种不同的「启动」

导入模块时，Python 执行顶层代码、创建应用、运行装饰器并登记路由。服务器启动应用的 lifespan 时，可以初始化跨请求共享的资源。真正收到请求后，框架才根据本次请求求解参数并调用业务函数。这三个时刻决定了某段代码会执行一次、每个应用实例一次，还是每个请求一次。

本章固定 **Python 3.13.15、FastAPI 0.170.2、Starlette 1.11.2、Pydantic 2.14.4、AnyIO 4.16.0、Uvicorn 0.58.0、HTTPX2 2.18.4**。Spring 一侧对照 Spring Framework 7.1.1 的 Servlet MVC 实现。示例中的版本号指各自软件包，不应与接口自身的版本混用。

## 2. 把试算接口运行起来

### 2.1 独立环境

在 Linux 的一个空目录中建立虚拟环境。下文七个 Python 文件放在同一目录，命令在该目录执行。不要把文件命名为 `fastapi.py`，以免本地模块遮蔽安装的包。

```bash
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install fastapi==0.170.2 starlette==1.11.2 pydantic==2.14.4 anyio==4.16.0 uvicorn==0.58.0 httpx2==2.18.4
python -m pip check
```

有一个容易忽略的版本差异：FastAPI 0.170.2 的 `tutorial/testing.md` 仍以 `httpx` 介绍测试；Starlette 1.11.2 的 `docs/testclient.md` 明确优先使用 `httpx2`，对原 `httpx` 的兼容已标记为弃用。本章按这对版本的实际组合运行，另用只安装 `httpx2` 而没有安装 `httpx` 的独立环境复核。两者名称相近，不要把不同版本文档中的导入行任意拼接。

### 2.2 `quote.py`：一次试算的完整应用

应用只有一个业务路由。`north` 是合成数据中的柜台标记，不是可信凭据。任何客户端都能填写这个头；这里的 403 只用于观察依赖如何终止请求。真实系统的操作者身份、所属租户和对象权限要从已验证的上下文取得。

```python
from typing import Annotated
from fastapi import APIRouter, Depends, FastAPI, Header, HTTPException, Path, Query
from pydantic import BaseModel, ConfigDict, Field

class QuoteIn(BaseModel):
    model_config = ConfigDict(extra='forbid')
    cents: int = Field(strict=True, gt=0, le=100_000)

class QuoteOut(BaseModel):
    case_id: int
    desk: str
    cents: int
    remaining: int
    reason: str | None

class Problem(BaseModel):
    detail: str

CaseId = Annotated[int, Path(gt=0)]

async def read_desk(x_desk: Annotated[str, Header(alias='X-Desk')]) -> str:
    if x_desk != 'north':
        raise HTTPException(403, 'desk not allowed')
    return x_desk

Desk = Annotated[str, Depends(read_desk)]

async def get_case(case_id: CaseId, desk: Desk) -> int:
    if (desk, case_id) != ('north', 17):
        raise HTTPException(404, 'case not found')
    return 5000

router = APIRouter(prefix='/cases')

@router.post('/{case_id}/quote', operation_id='previewRefund', response_model=QuoteOut,
             responses={403: {'model': Problem}, 404: {'model': Problem},
                        409: {'model': Problem}})
async def preview(case_id: CaseId, body: QuoteIn, desk: Desk,
                  available: Annotated[int, Depends(get_case)],
                  explain: Annotated[bool, Query()] = False):
    if body.cents > available:
        raise HTTPException(409, 'over balance')
    return {'case_id': case_id, 'desk': desk, 'cents': body.cents,
            'remaining': available - body.cents,
            'reason': 'within balance' if explain else None,
            'internal': 'sample-only'}

app = FastAPI(title='Refund preview', version='1.0.0')
app.include_router(router)
```

`APIRouter` 把一组有共同前缀的路径操作组织起来。`include_router` 将这组操作纳入主应用，因此对外路径是 `/cases/{case_id}/quote`，主应用的 OpenAPI 也包含它。它与挂载一个拥有独立路由和文档的子应用不是同一件事。这里把路由、数据模型和两个依赖写在一处，方便顺着调用关系阅读。

### 2.3 `wire.py`：越过真实的 HTTP 边界

在第一个终端中启动服务：

```bash
python -m uvicorn quote:app --host 127.0.0.1 --port 17833
```

`quote:app` 指模块名与应用对象名，不是文件系统路径，也不是调用 `preview()`。第二个终端进入相同目录，激活同一个虚拟环境，保存并运行 `python wire.py`。

```python
from http.client import HTTPConnection

c = HTTPConnection('127.0.0.1', 17833, timeout=3)
try:
    c.request('POST', '/cases/17/quote?explain=true', body=b'{"cents":3000}',
              headers={'Content-Type': 'application/json', 'X-Desk': 'north'})
    r = c.getresponse()
    print(r.status, r.getheader('Content-Type'))
    print(r.read().decode())
finally:
    c.close()
```

本机回环请求得到：

```text
200 application/json
{"case_id":17,"desk":"north","cents":3000,"remaining":2000,"reason":"within balance"}
```

响应没有 `internal`，也没有把 `5000` 存回数据库。打开 `http://127.0.0.1:17833/docs` 可以查看交互文档，`/redoc` 是另一个文档入口，`/openapi.json` 返回机器可读的描述。完成后在第一个终端按 `Ctrl+C` 停止进程。其余脚本使用进程内测试，不依赖该端口。

## 3. 路由注册时，函数签名发生了什么

### 3.1 装饰器运行早于业务函数

`@router.post(...)` 先得到一个装饰器；定义 `preview` 时，装饰器拿到函数对象并登记相应路径操作。这时没有客户端请求，没有工单 17，也没有求出额度。装饰器获得的是可调用对象及其声明。装饰器为何能在函数未运行时读取函数信息，见 [[Python 闭包与装饰器]]。

在 0.170.2 的 `fastapi/routing.py` 中，可以从 `APIRouter.add_api_route` 和 `APIRoute` 跟到路径编译、响应字段与依赖描述的构造。`fastapi/dependencies/utils.py` 的 `get_dependant` 取得带类型的签名，逐个分析参数；发现 `Depends` 后继续分析相应可调用对象。最终得到由 `Dependant` 节点连接起来的结构。

`Annotated[int, Path(gt=0)]` 的第一部分说明业务函数拿到的是整数，后一部分为框架提供来源和约束。`Annotated[str, Depends(read_desk)]` 则表示这个字符串由另一个可调用对象提供。只看最后的 Python 类型，无法知道值来自 URL、请求头还是另一个函数。

### 3.2 声明结构不是执行日志

`preview` 直接需要柜台代码；查询工单额度的 `get_case` 也需要柜台代码。前者还要把工单号写入响应，后者要拿它定位记录。由此产生两条通向同一依赖的路径。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 30
    nodeSpacing: 20
    padding: 10
    wrappingWidth: 108
---
flowchart TD
  A[柜台请求头] --> B[读取柜台]
  B --> C[查询额度]
  D[路径工单号] --> C
  B --> E[试算函数]
  C --> E
  D --> E
  F[金额与查询项] --> E
  E --> G[试算结果]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef check fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,D,F,G data
  class C,E work
  class B check
```

箭头表示值流向使用者，不表示自动并行执行。图中合并画出的「读取柜台」在声明中被引用两次；请求中的实际调用次数要看依赖缓存。路径字段也出现了两次，但普通参数校验并不因此得到一个共享的依赖返回值。

### 3.3 源码中的三个入口

阅读源码时可以先找三个问题的答案。**怎样执行一次路由？** `APIRoute.get_route_handler()` 使用 `get_request_handler()` 创建处理本路由的函数。**参数怎样凑齐？** `solve_dependencies()` 递归取得依赖和各来源字段，用参数名组装 `values`。**谁真正调用业务函数？** 对本例的普通非流式返回路径，`run_endpoint_function()` 依据可调用对象是同步还是异步选择调用方式，业务函数接收的是已经组装好的关键字参数。

这也解释了为什么直接在测试里写 `await preview(...)` 与发送 HTTP 请求不同。前者是普通 Python 调用，调用者要自己提供参数；路由匹配、依赖求解和响应模型不会因为函数曾经被装饰过而自动包围这次调用。

## 4. 路径匹配与参数绑定是两步

### 4.1 为什么有时是 404，有时是 422

路径模板中的 `{case_id}` 默认可以捕获一段非空且不含斜杠的文本。`/cases/abc/quote` 能匹配这个形状。匹配成功后，框架再按 `CaseId` 尝试把 `abc` 解释为正整数，这一步失败，本例返回 422。`/cases/18/quote` 则通过了整数校验，最后由 `get_case` 判断记录不存在，返回业务层的 404。

若根本没有一条匹配路径，例如 `/no-route`，路由层也能产生 404。向本例的试算地址发送 `GET` 时，路径存在但不支持这个方法，实测是 405，`Allow` 为 `POST`。判断故障来自哪里，除了状态码，还得知道请求有没有进入依赖和处理函数。

### 4.2 同一种值在不同位置有不同规则

路径参数由模板名绑定。查询项 `explain` 的默认值是 `False`，省略时采用默认值；发送 `?explain=true` 时从查询文本转换成布尔值。`?explain=maybe` 不是可识别的布尔表示。`Header(alias='X-Desk')` 明确了线上名称；不指定别名时，`Header` 默认会把 Python 参数名里的下划线转换成连字符。

`body: QuoteIn` 是唯一的请求体模型，JSON 根对象直接是 `{"cents":3000}`，不是 `{"body":{"cents":3000}}`。如果使用 `Body(embed=True)` 或声明多个独立请求体参数，外部结构可能增加按参数名组织的层级。看似只把一个函数参数拆成两个，也可能改变已有客户端的报文格式。

`reason: str | None` 解决的是「值是否可以为空」，没有给默认值。在这里使用的 Pydantic v2 中，这仍然是**必须存在**的输出字段。`reason=None` 表示明确返回空值；省略这个键则不符合模型。查询参数 `explain` 可以省略，原因是它有默认值，而不是它的类型是布尔值。

### 4.3 为什么路径和金额不采用相同的严格策略

在本例的普通路径模板下，网络上的 `17` 进入类型转换前是字符串。若强行要求传入值已经是 Python 整数，连正常的十进制路径都可能无法通过。JSON 则能表达数字、字符串和布尔值的区别。金额字段使用 `Field(strict=True, gt=0, le=100_000)`，在这条解码路径上，字符串 `"3000"`、布尔值 `true` 和浮点数 `3000.0` 都不被当成整数金额。

`extra='forbid'` 让多余的 `approved` 等字段产生输入错误。金额 5,001 分符合静态字段约束，却超过这张工单的 5,000 分余额，本例把这个业务冲突定义为 409。接口的固定上界可以写进模型，每次查询才知道的余额不能靠固定 Schema 代替。

## 5. 请求体出错时，依赖执行了吗

### 5.1 读字节、解码 JSON、校验模型

三步看起来都叫「解析请求体」，发生的位置却不同。对本例，`get_request_handler()` 先通过 `request.body()` 读取字节。媒体类型为 `application/json` 或 `application/` 下以 `+json` 结尾的子类型时，它尝试 JSON 解码。连 JSON 语法都不完整，例如只有左花括号，解码器在调用依赖求解器之前就会失败。

一个格式正确的 `{"cents":0}` 已经可以解码为字典。此时究竟能不能构造 `QuoteIn`，要到求解对应节点的请求体参数时才知道。本版本的 `solve_dependencies()` 先处理当前节点的子依赖，再处理该节点自己的路径、查询、头、Cookie 和请求体字段。这意味着**依赖函数可能已经查过工单，而业务处理函数最终没有执行**。

从 FastAPI 0.132.0 起，默认启用严格的 `Content-Type` 检查。普通 JSON 模型收到没有媒体类型的非空字节时，本例不会主动把它当作 JSON 解码，而是把字节交到后续校验，最终得到 422。`text/plain` 在该例中也是 422。这不是所有媒体类型错误都必须返回 422 的规定；若参数声明是原始字节或另有解码规则，结果可能不同。

### 5.2 `contract.py`：把依赖调用与响应并排记录

`TestClient` 直接驱动 ASGI 应用。以下脚本先访问未改动的应用，再通过 `app.dependency_overrides` 临时替换两个依赖。替换函数只记录进入顺序，再调用原函数。`@wraps` 使签名检查能沿 `__wrapped__` 找到原声明；否则框架可能把包装器自己的参数当作请求输入。

```python
from functools import wraps
from fastapi.testclient import TestClient
from quote import app, get_case, read_desk

url = '/cases/17/quote'
headers = {'X-Desk': 'north'}
calls = []

def traced(fn):
    @wraps(fn)
    async def record(**kwargs):
        calls.append(fn.__name__)
        return await fn(**kwargs)
    return record

def check(c, name, expected, payload, *, path=url, desk='north', media=None):
    calls.clear()
    h = {'X-Desk': desk} if desk else {}
    if media:
        h['Content-Type'] = media
    data = {'content': payload} if isinstance(payload, bytes) else {'json': payload}
    r = c.post(path, headers=h, **data)
    assert r.status_code == expected, (name, r.text)
    result = r.json()
    if expected == 200:
        assert 'internal' not in result
        detail = result['remaining']
    elif expected == 422:
        detail = ','.join(e['type'] for e in result['detail'])
    else:
        detail = result['detail']
    print(name, r.status_code, '+'.join(calls) or '-', detail)

with TestClient(app) as c:
    ok = {'cents': 3000}
    r = c.post(url + '?explain=true', headers=headers, json=ok)
    print(r.status_code, r.json())
    assert c.get(url).status_code == 405
    assert c.post('/no-route', json=ok).status_code == 404
    app.dependency_overrides.update({fn: traced(fn) for fn in (read_desk, get_case)})
    try:
        check(c, 'valid', 200, ok)
        check(c, 'path', 422, ok, path='/cases/abc/quote')
        check(c, 'header', 422, ok, desk=None)
        check(c, 'query', 422, ok, path=url + '?explain=maybe')
        check(c, 'string', 422, {'cents': '3000'})
        check(c, 'extra', 422, {**ok, 'approved': True})
        check(c, 'missing-type', 422, b'{"cents":3000}')
        check(c, 'suffix', 200, b'{"cents":3000}', media='application/vnd.demo+json')
        check(c, 'broken', 422, b'{', desk='south', media='application/json')
        check(c, 'zero', 422, {'cents': 0})
        check(c, 'both', 403, {'cents': 0}, desk='south')
        check(c, 'absent', 404, ok, path='/cases/18/quote')
        check(c, 'balance', 409, {'cents': 5001})
    finally:
        app.dependency_overrides.clear()
    app.dependency_overrides[get_case] = lambda: 2800
    try:
        assert c.post(url, json=ok, headers=headers).status_code == 409
        assert c.post(url, json=ok, headers={'X-Desk': 'south'}).status_code == 403
    finally:
        app.dependency_overrides.clear()
    assert c.post(url, json=ok, headers=headers).status_code == 200
```

运行 `python contract.py`。第一行是未加记录器的成功响应，其余每行依次为场景名、状态码、进入过的依赖函数和结果摘要。`-` 表示两个被观察的函数都没进入，不表示路由层或校验器完全没工作。

```text
200 {'case_id': 17, 'desk': 'north', 'cents': 3000, 'remaining': 2000, 'reason': 'within balance'}
valid 200 read_desk+get_case 2000
path 422 read_desk int_parsing,int_parsing
header 422 - missing,missing
query 422 read_desk+get_case bool_parsing
string 422 read_desk+get_case int_type
extra 422 read_desk+get_case extra_forbidden
missing-type 422 read_desk+get_case model_attributes_type
suffix 200 read_desk+get_case 2000
broken 422 - json_invalid
zero 422 read_desk+get_case greater_than
both 403 read_desk desk not allowed
absent 404 read_desk+get_case case not found
balance 409 read_desk+get_case over balance
```

### 5.3 两个错误谁先出现

比较 `broken`、`zero` 和 `both`。`broken` 同时带着错误柜台和残缺 JSON，先在解码处返回 `json_invalid`。`zero` 的 JSON 语法合法，两个依赖都已返回，金额的 `greater_than` 错误才阻止试算。`both` 也提供零金额，但柜台依赖直接抛出 `HTTPException(403, ...)`，求解流程就此退出，客户端看到的是 403。

这里有两种控制流。字段校验可以收集多个错误，在适当的层级合并；依赖函数主动抛出的异常则会改变正常调用路径。不能从一个 403 推断其余字段已经通过校验，也不能从一个 422 推断没有发生过任何 I/O。把扣款、发送消息一类不可重复的副作用放到只为取得参数而执行的依赖里，风险正来自这个时间差。

`path` 行出现两个 `int_parsing`，`header` 行出现两个 `missing`。前者由 `get_case` 和 `preview` 都声明工单号引起；后者来自两条都需要 `read_desk` 的路径。两条路径都验证不出必要输入时，没有成功结果可以复用。对本例查看错误的 `loc`，分别是 `['path', 'case_id']` 和 `['header', 'X-Desk']`。重复的错误条目不是重复发出了 HTTP 请求，也不是委托函数实际运行了两次。

这里有意保留两条路径来观察行为。若接口只需工单号、柜台和余额这组已核对的数据，可以让一个依赖返回包含三者的业务对象，处理函数只接收该对象，在同一处负责读取与校验。简化参数声明后，仍要用报文和 Schema 测试确认外部契约没有意外变化。

## 6. 依赖注入、请求缓存与测试替换

### 6.1 `Depends` 注入的是一次求解的结果

`Depends(read_desk)` 传入的是函数对象，而非 `read_desk()` 的结果。框架能先分析它需要哪些参数，再在合适的阶段执行。依赖可以是普通函数、协程函数、带 `yield` 的生成器或其他合适的可调用对象。使用有构造参数的可调用实例时，构造对象的时机与框架调用它的时机也要分开看。

在一次合法请求中，`read_desk` 被两个位置引用，日志只记录了一次函数进入。普通请求依赖默认在请求内复用结果。0.170.2 的 `_get_cache_key` 包含依赖可调用对象、相关的 OAuth 权限范围以及计算后的依赖作用域。它不是以局部参数名为键，也不是一个跨请求保存业务查询结果的全局缓存。

更细看 `solve_dependencies()`，对于普通请求依赖，求解当前依赖的输入发生在检查其已有返回值之前。缓存命中可以跳过该依赖函数的再次调用，却不能概括成「整棵子树都不再访问」。如果子依赖声明了不同的复用策略，实际执行次数应在相应函数入口测量。

### 6.2 `edges.py`：改变路由顺序和缓存读取位置

脚本的前半段使用独立的小应用，排除试算中的正数约束。后半段使用 `request.state` 保存请求内计数，函数每执行一次才加一。这样可以区分「调用两次得到相同业务值」与「第二次根本没有调用」。

```python
from typing import Annotated
from fastapi import Depends, FastAPI, Request
from fastapi.testclient import TestClient

async def number(n: int):
    return n

async def latest():
    return 'latest'

for template, first in [('/cases/{n}', True), ('/cases/{n}', False),
                        ('/cases/{n:int}', True)]:
    app = FastAPI()
    routes = [(template, number), ('/cases/latest', latest)]
    for path, handler in (routes if first else reversed(routes)):
        app.add_api_route(path, handler, methods=['GET'])
    with TestClient(app) as c:
        print(template, first, *(c.get('/cases/' + x).status_code
                                 for x in ('latest', 'abc', '17', '-1')))

app = FastAPI()

async def tick(request: Request):
    request.state.n = getattr(request.state, 'n', 0) + 1
    return request.state.n

Cached = Annotated[int, Depends(tick)]
Fresh = Annotated[int, Depends(tick, use_cache=False)]

@app.get('/middle')
async def middle(a: Cached, b: Fresh, c: Cached):
    return [a, b, c]

@app.get('/first')
async def fresh_first(a: Fresh, b: Cached, c: Cached):
    return [a, b, c]

with TestClient(app) as c:
    for path in ('/middle', '/first', '/middle'):
        print(path, c.get(path).json())
```

运行 `python edges.py`：

```text
/cases/{n} True 422 422 200 200
/cases/{n} False 200 422 200 200
/cases/{n:int} True 200 404 200 404
/middle [1, 2, 1]
/first [1, 1, 1]
/middle [1, 2, 1]
```

前三行中，布尔值表示动态路径是否先注册，四个状态码依次对应 `latest`、`abc`、`17`、`-1`。默认 `{n}` 先匹配时，`latest` 被当作路径参数捕获，后面的整数校验失败，不会再回退去尝试静态路由。静态路由放在前面即可命中。`{n:int}` 则让 Starlette 在匹配阶段就限定为 `[0-9]+`；负号不匹配，因而 `-1` 从可转换的整数变成了没有路由处理的 404。

后三行解释一个更隐蔽的区别。`/middle` 的第一处普通依赖取得 1 并放入缓存，第二处 `use_cache=False` 跳过读取，实际执行得到 2。源码只在键尚不存在时写入，所以第三处仍取到 1。`/first` 的第一处虽然不读缓存，但当时键不存在，结果 1 仍被写入，后两处都能读到它。第二次访问 `/middle` 从 1 重新开始。这是所测版本的混用细节，不宜把这种位置依赖当作业务状态传递机制。

### 6.3 测试替换改变了什么

`contract.py` 末尾把 `get_case` 替换成无参函数 `lambda: 2800`。原来的 3,000 分试算随即变成 409。从这条替换路径看，原 `get_case` 及其下游依赖都不再负责提供余额。不过 `preview` 自己仍直接依赖 `read_desk`，因此错误柜台仍然被拒绝。

覆盖表属于应用实例，测试时按原始可调用对象设键。本例独占应用并在 `finally` 清空；多个测试如果共享同一应用并发修改覆盖表，会互相影响。独立构造应用实例或保存并恢复原映射，可以明确每个测试的边界。只运行替换后的用例，不能证明原始依赖链正常。

## 7. 异步处理：谁占住了事件循环

### 7.1 `async def` 和 `def` 的调度位置

`preview` 是协程函数，FastAPI 直接等待它。在事件循环线程上执行的 Python 代码会一直运行到返回、抛出异常或真正挂起。写了 `await` 不保证一定发生调度切换：等待一个立即返回的协程，也可能继续同步向下执行。见 [[Python 异步编程与 asyncio]]。

如果把普通路径操作声明为 `def`，框架会经 `run_in_threadpool` 把同步调用交给工作线程并等待结果。普通同步依赖也有相应的工作线程路径。Starlette 使用 `anyio.to_thread.run_sync`；所引文档中的默认线程限制器为 40 个令牌，很多同步工作共享这份容量。这个数字不是进程能接收的最大连接数，更不是每个路由都单独拥有 40 个线程。

框架只替它负责调用的函数选择调度方式。一个 `async def` 处理函数直接调用普通辅助函数，仍然遵守 Python 的普通调用规则。辅助函数里面的 `time.sleep`、阻塞式驱动或长时间计算不会自动移到别处。

### 7.2 `parallel.py`：六个请求同时到来

实验把六个请求交给同一个事件循环中的 ASGI 应用，用 50 毫秒等待模拟一段 I/O。前三组比较阻塞辅助函数、同步端点和可挂起等待。第四组在协程端点前增加一个并发上限为 2 的生成器依赖。计数器记录进入等待区的请求数，临界区只覆盖计数修改，不把等待过程锁住。

```python
import asyncio
import threading
import time
from contextlib import contextmanager
from typing import Annotated
import httpx2
from fastapi import Depends, FastAPI

app = FastAPI()
lock = threading.Lock()
active = peak = 0

@contextmanager
def measured():
    global active, peak
    with lock:
        active += 1
        peak = max(peak, active)
    try:
        yield threading.get_ident() == loop_thread
    finally:
        with lock:
            active -= 1

def blocking_work():
    with measured() as on_loop:
        time.sleep(0.05)
        return on_loop

@app.get('/blocking')
async def blocking():
    return blocking_work()

@app.get('/pool')
def pooled():
    return blocking_work()

@app.get('/async')
async def cooperative():
    with measured() as on_loop:
        await asyncio.sleep(0.05)
        return on_loop

async def slot():
    yield None

@app.get('/limited')
async def limited(token: Annotated[None, Depends(slot, max_concurrency=2)]):
    return await cooperative()

async def main():
    global loop_thread, peak
    loop_thread = threading.get_ident()
    transport = httpx2.ASGITransport(app=app)
    async with httpx2.AsyncClient(transport=transport, base_url='http://lab') as c:
        for path in ('/blocking', '/pool', '/async', '/limited'):
            peak = 0
            start = time.perf_counter()
            rows = await asyncio.gather(*(c.get(path) for _ in range(6)))
            elapsed = time.perf_counter() - start
            assert active == 0 and all(r.status_code == 200 for r in rows)
            print(path, sum(r.json() for r in rows), peak, round(elapsed * 1000))

if __name__ == '__main__':
    asyncio.run(main())
```

运行 `python parallel.py`。三列数值分别是六次调用中在事件循环线程上进入测量区的次数、同时处在测量区的峰值、这一组请求的总耗时（毫秒）。本机一次运行如下：

```text
/blocking 6 1 304
/pool 0 6 60
/async 6 6 53
/limited 6 2 153
```

`/blocking` 的六次调用都在事件循环线程上，峰值却只有 1。一次 `time.sleep` 就让同一循环上的其余请求等到它返回。`/pool` 仍然调用同一个阻塞辅助函数，但六次都在工作线程上，等待可以重叠。`/async` 六次都在循环线程上，峰值也能达到 6，因为 `asyncio.sleep` 让出了执行机会。**六个请求在等待区重叠，不是六段 Python 代码同时占用六个 CPU 核心。**

`/limited` 中的 `return await cooperative()` 只是普通协程调用，不会再次路由到 `/async`。六个请求被分成大致三批。八次额外运行里，四组的线程归属计数和峰值都与上表一致。耗时取决于调度和机器负载；这里没有测网络吞吐、数据库连接池或多进程生产性能。

### 7.3 限制依赖调用和限制资源占用

FastAPI 0.163.0 引入 `Depends(max_concurrency=...)`。对于普通返回的依赖，函数返回就释放名额。若只是快速拿到连接再返回，后面的查询时间未必被计入。带 `yield` 的依赖则持有名额直到退出逻辑结束，`slot()` 虽然只交出 `None`，仍能覆盖这段请求处理过程。

不同 `Depends()` 实例各有自己的限制。需要让多个路由共用上限时，可以复用同一个带限制的声明，并注意事件循环和工作进程之间并不共享该计数。若外部依赖有全局容量，还需核算进程数与其他调用方的占用。限制同时在用的数量也不等同于限制每秒请求数。

本实验刻意用等待而非计算模拟负载。长时间的 CPU 计算还要考虑解释器、原生扩展是否释放 GIL、进程间传输成本等，见 [[Python 并发模型：协程、线程、进程与选型]]。

## 8. 依赖的生命周期与流式响应

### 8.1 函数已经返回，响应可能还没开始

返回一个普通字典时，框架在发出响应前就有机会构造出完整 JSON。返回 `StreamingResponse` 时，函数交出的是一个能够逐块产生数据的响应对象。生成器第一次读取数据的时刻，可能已经晚于函数返回。若依赖交给它的是一个会关闭的游标，资源释放顺序就直接决定能否读到数据。

`yield` 把依赖分为进入和退出两段。进入段取得资源，恰好一次 `yield` 交出值，`finally` 放置必要的释放逻辑。0.170.2 中，`scope='function'` 在路由处理函数完成、响应发送前清理；带 `yield` 的请求依赖默认 `scope='request'`，在正常响应调用完成后清理。`scope='lifespan'` 把资源的建立和释放放在应用启动和关闭时。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 24
    nodeSpacing: 20
    padding: 10
    wrappingWidth: 112
---
flowchart TD
  A[应用建立共享池] --> B[请求取得会话]
  B --> C[函数取得临时值]
  C --> D[返回响应对象]
  D --> E[释放临时资源]
  E --> F[开始并分块发送]
  F --> G[释放请求会话]
  G --> H[应用关闭共享池]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef check fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,D,H data
  class B,C,F work
  class E,G check
```

图中只展开一个正常请求。应用关闭前可以处理许多请求，每个请求会话都有自己的起止时刻。`lifespan` 资源也不是整台机器唯一；Uvicorn 的多个 worker 各自执行自己的应用生命周期。

### 8.2 `scopes.py`：直接观察 ASGI 事件

下面用字典和布尔值表示资源是否开启，没有访问真实数据库。`observe` 是一层直接遵守 ASGI 接口的包装器：HTTP 请求经过记录函数，生命周期事件原样转发。它记录应用**调用发送接口**的顺序，不把某个框架函数返回的时刻当作客户端收完最后一个字节的时刻。

```python
from typing import Annotated
from fastapi import Depends, FastAPI
from fastapi.responses import StreamingResponse
from fastapi.testclient import TestClient

app = FastAPI()
events = []

async def pool():
    events.append('pool+')
    try:
        yield {'open': True}
    finally:
        events.append('pool-')

async def session(p: Annotated[dict, Depends(pool, scope='lifespan')]):
    assert p['open']
    state = {'open': True}
    events.append('session+')
    try:
        yield state
    finally:
        state['open'] = False
        events.append('session-')

async def prepare():
    events.append('temp+')
    try:
        yield 'quote'
    finally:
        events.append('temp-')

@app.get('/stream')
async def stream(s: Annotated[dict, Depends(session)],
                 label: Annotated[str, Depends(prepare, scope='function')]):
    events.append('return')
    async def chunks():
        for n in (1, 2):
            assert s['open']
            yield f'{label}:{n}\n'
    return StreamingResponse(chunks(), media_type='text/plain')

async def observe(scope, receive, send):
    if scope['type'] != 'http':
        return await app(scope, receive, send)
    async def record(message):
        if message['type'] == 'http.response.start':
            events.append('start')
        if message['type'] == 'http.response.body':
            events.append('chunk' if message.get('more_body') else 'end')
        await send(message)
    await app(scope, receive, record)

with TestClient(observe) as c:
    for _ in range(2):
        r = c.get('/stream')
        assert r.status_code == 200 and r.text == 'quote:1\nquote:2\n'
print(*events)
```

运行 `python scopes.py`：

```text
pool+ session+ temp+ return temp- start chunk chunk end session- session+ temp+ return temp- start chunk chunk end session- pool-
```

两次请求只出现一次 `pool+` 和一次 `pool-`。每次 `return` 之后，先有 `temp-`，再有 `start`，随后才产生两个 `chunk`。最后一个 `end` 对应 `more_body` 为假的结束事件，之后才是 `session-`。这些事件不是 TCP 分包记录，代理或客户端仍可能缓冲数据。

在另一个副本里，把 `Depends(session)` 改成 `Depends(session, scope='function')`，把生成器内的 `assert s['open']` 改成记录当时的布尔值。本机两次取块时看到的都是 `False`。如果生成器必须边发边读，就不能提前关掉它依赖的会话；若返回前已经把所需数据物化成独立值，则可以提前归还资源。两种做法的差别体现在连接占用时间和内存消耗上。

### 8.3 两层退出栈与版本变化

在 `fastapi/routing.py` 的 `request_response()` 中，请求退出栈包住函数退出栈。内层 `await f(request)` 返回的是构造好的响应，离开内层栈后才调用 `await response(scope, receive, send)`。因此，函数级清理不是紧贴在用户函数最后一行之后的一个 Python 钩子：对于普通模型响应，处理器在返回响应对象前还可能做序列化。异常路径也会退出已进入的上下文，不保证一定经过图中的所有正常发送事件。

带 `yield` 的请求级依赖如果依赖一个先被释放的函数级资源，退出顺序就不成立。本版对这种直接组合在登记时抛出 `DependencyScopeError`。生命周期依赖只能再依赖生命周期依赖，不能要求本次 HTTP 请求头；它还要求 `use_cache=True`。测试中要用 `with TestClient(...)` 驱动启动和关闭，单独构造客户端不等于启动了应用。HTTPX2 的 `ASGITransport` 自身也不负责启动 lifespan；上一节的并发应用没有这个前提。

旧版材料的描述要按时间阅读：从 0.106.0 到 0.118.0 之前，带 `yield` 依赖曾默认在发送前清理；0.118.0 恢复默认在响应发送后清理；0.121.0 加入显式的 `scope='function'`；0.166.0 才引入本节使用的生命周期依赖。较早版本中常见的 `FastAPI(lifespan=...)` 是应用级上下文管理器接口，与这里逐项声明的 `Depends(..., scope='lifespan')` 不是同一个 API。

## 9. 中间件、异常和响应开始的边界

在应用入口统一生成请求标识、记录请求耗时，与在某个接口读取当前柜台是不同的工作。前者通常不需要理解退款参数，适合留在中间件层；后者要向处理函数提供一个经过检查的值，适合声明成依赖。`request.state` 能把请求局部数据交给下游，但不会单凭赋值就为它生成接口参数文档。

本版 `FastAPI.build_middleware_stack()` 在外层安排 `ServerErrorMiddleware`，再是用户中间件，内侧包括 `ExceptionMiddleware` 和框架内部的资源清理层。一个来自路径操作或依赖的 `HTTPException` 可以被相应处理器转换成响应。用户中间件位于该异常处理层外面，若要在入口直接拒绝请求，可以在这里直接返回明确的响应，而不是假定内层还能捕获从外层抛出的异常。

`HTTPException` 表达应用主动选择的 HTTP 结果。`RequestValidationError` 表示请求未能满足声明，本例使用默认的 422 处理。若服务自身返回了不符合输出模型的数据，问题已经不在客户端的请求格式，下一节会观察到 `ResponseValidationError`。客户端需要稳定的错误契约时，要同时检查异常处理器的实际输出与公开文档，不能把包含内部信息的原始异常直接当成公共错误消息。

测量延迟时也要明确边界。请求进入到拿到响应对象、到发送首个正文块、到最后一个正文块，可能是三个相隔很久的时间点。应用已经发送 `http.response.start` 后，流中再出错，不能指望常规异常处理器把已经开始的 200 响应改写为一份完整的 500 JSON。依赖清理、资源回收和客户端如何识别不完整结果要分别设计。

## 10. 响应模型决定哪些数据能越过边界

### 10.1 普通返回值的路径

`preview` 实际返回一个带有 `internal` 的字典。对本例这种普通返回值，`get_request_handler()` 会走到 `serialize_response()`，先按输出字段校验，再序列化。`QuoteOut` 没有声明 `internal`，其默认额外字段处理不会把这个键带到客户端。输入模型选择拒绝额外字段，输出模型按对外结构投影，两者是分别配置的。

既有函数返回类型又显式指定 `response_model` 时，FastAPI 用后者构造对外响应模型；这不禁止业务层使用另一种内部返回结构。本版在有相应响应字段、仍使用默认响应类等条件下，可以直接经 Pydantic 的 JSON 序列化路径得到字节。因而不能把所有返回都简单描述成「先变成字典，再统一调用一次 `json.dumps`」。

### 10.2 已构造的响应走另一条路径

如果函数返回的是一个 `Response` 实例，例如 `JSONResponse(...)`，框架拿到的已经是可发送的响应。这条路径没有再用本例的 `QuoteOut` 重建一份内容。直接响应对自定义媒体类型和流式输出很重要，但此时实际发送什么由构造响应的代码负责。声明 `response_model` 并不能把一个已经生成的任意响应重新过滤一遍。

这与请求授权也是两层问题。响应模型能限制正常返回值的字段，却不能决定操作者是否可以读取工单 17；对象访问控制还必须在可信的业务边界实施。

## 11. OpenAPI 如何从同一份声明生成

### 11.1 路径、操作、参数与数据模型

`app.openapi()` 根据已登记的路径操作和依赖描述构建文档。默认地址 `/openapi.json` 返回该结构；`/docs` 是消费这份文档的界面。生成文档不需要先执行一次退款试算，也不会通过观察线上返回猜出所有业务规则。

在 OpenAPI 3.1.0 中，沿 `paths` 找到路径，再按小写的 `post` 取得操作。操作的 `parameters` 描述路径、查询和请求头等输入；`requestBody` 按媒体类型描述请求正文；`responses` 描述不同状态码下的返回；`components.schemas` 保存可复用的数据结构。`$ref` 是指向这类结构的引用，不是业务 JSON 必须附带的键。

`operation_id='previewRefund'` 固定了这项操作的 `operationId`。当它出现时，规范要求在该 API 的所有操作中唯一；代码生成工具可以据此命名方法。仅仅重命名处理函数，也值得检查生成的客户端接口有没有变化。这里的 `info.version` 是试算 API 自身的 `1.0.0`，与 OpenAPI 的 `3.1.0`、FastAPI 包的 `0.170.2` 分属三套坐标。

### 11.2 `schema.py`：把文档和实际返回放在一起测

前半段检查试算应用公开的参数、引用和必填字段。后半段建立一个独立应用，故意制造两种错误：一个只返回工单号，另一个直接返回带合成内部标记的 `JSONResponse`。它们不会注册到 `quote:app`。

```python
from fastapi import FastAPI
from fastapi.exceptions import ResponseValidationError
from fastapi.responses import JSONResponse
from fastapi.testclient import TestClient
from quote import app, QuoteOut

def ref(section):
    return section['content']['application/json']['schema']['$ref'].split('/')[-1]

with TestClient(app) as c:
    spec = c.get('/openapi.json').json()
    op = spec['paths']['/cases/{case_id}/quote']['post']
    params = [(p['in'], p['name'], p['required']) for p in op['parameters']]
    models = spec['components']['schemas']
    out = models['QuoteOut']
    print(spec['openapi'], spec['info']['version'], op['operationId'])
    print(params)
    print(ref(op['requestBody']), {k: ref(v) for k, v in op['responses'].items()})
    print('required', out['required'])
    assert set(params) == {('path', 'case_id', True), ('header', 'X-Desk', True),
                           ('query', 'explain', False)} and len(params) == 3
    assert op['requestBody']['required'] and ref(op['requestBody']) == 'QuoteIn'
    assert ref(op['responses']['200']) == 'QuoteOut'
    assert models['QuoteIn']['additionalProperties'] is False
    assert 'internal' not in out['properties']
    assert 'reason' in out['required']
    assert {part['type'] for part in out['properties']['reason']['anyOf']} == {'string', 'null'}

lab = FastAPI()

@lab.get('/bad', response_model=QuoteOut)
async def bad():
    return {'case_id': 17}

@lab.get('/raw', response_model=QuoteOut)
async def raw():
    return JSONResponse({'internal': 'sample-only'})

with TestClient(lab) as c:
    try:
        c.get('/bad')
    except ResponseValidationError as exc:
        print(type(exc).__name__, sorted(e['loc'][-1] for e in exc.errors()))
    else:
        raise AssertionError('missing validation error')
    r = c.get('/raw')
    print('raw', r.status_code, r.json(), ref(lab.openapi()['paths']['/raw']['get']['responses']['200']))
with TestClient(lab, raise_server_exceptions=False) as c:
    print('bad', c.get('/bad').status_code)
```

运行 `python schema.py`：

```text
3.1.0 1.0.0 previewRefund
[('path', 'case_id', True), ('query', 'explain', False), ('header', 'X-Desk', True)]
QuoteIn {'200': 'QuoteOut', '403': 'Problem', '404': 'Problem', '409': 'Problem', '422': 'HTTPValidationError'}
required ['case_id', 'desk', 'cents', 'remaining', 'reason']
ResponseValidationError ['cents', 'desk', 'reason', 'remaining']
raw 200 {'internal': 'sample-only'} QuoteOut
bad 500
```

`X-Desk` 是从子依赖进入文档的。虽然 `read_desk` 在两处被引用，按参数位置和名称看，文档只有一个柜台头。文档描述客户端需要提供几个字段；运行时校验错误列表反映的是这次求解在哪些地方失败。两者的条目数不一定相同。

`/bad` 缺少四个必填输出字段，默认 `TestClient` 会把应用异常重新抛给测试代码。设置 `raise_server_exceptions=False` 后才在测试端直接观察到 500。`/raw` 在文档中仍然引用 `QuoteOut`，真实响应却是 `{'internal': 'sample-only'}`。两项实验分别说明，测试框架抛出的异常不等于 HTTP 响应体，文档描述也不等于返回内容已经得到运行时校验。

### 11.3 文档说了什么，又遗漏了什么

`QuoteIn` 的 `cents` 有整数类型、开区间下界 0 和闭区间上界 100,000；`additionalProperties: false` 反映不接受多余字段。这些声明不能表达工单当前余额，更不能由 `X-Desk` 的字符串类型推导出真实的权限政策。`responses` 中的 `model: Problem` 负责描述附加错误响应，并不会自动拦截每个异常再校验其内容。自定义错误处理后，状态码、媒体类型和实际 JSON 仍需单独核对。

本版的 `openapi/utils.py` 在存在输入参数或请求体、且没有相应 `422`、`4XX` 或 `default` 覆盖等条件下，补入校验错误响应。普通教程常把 OpenAPI 缓存概括为「第一次生成，之后复用」。0.170.2 的 `applications.py` 还检查路由版本。本机对同一个应用连续调用 `app.openapi()` 得到同一对象；在独立进程里追加一条 `/diagnostic` 路由后再次调用，得到新对象并包含该路径。自己覆盖 `app.openapi` 以后，缓存如何失效取决于自定义实现。

## 12. 同一张试算单放到 Spring MVC 中

### 12.1 谁把请求交给业务方法

在 [[Spring MVC 核心机制：请求流程、参数绑定与拦截器]] 的 Servlet MVC 管线中，`DispatcherServlet` 通过 `HandlerMapping` 找到处理器，再由适配的 `HandlerAdapter` 执行。注解式控制器通常经过 `RequestMappingHandlerAdapter`。FastAPI 这边由 ASGI 服务器调用应用，经中间件、路由和 FastAPI 的请求处理器完成参数求解。Uvicorn 是服务器，不对应 `DispatcherServlet`；`Depends` 也不是 Spring IoC 容器的别名。

同一请求在 Spring MVC 中可以对应 `@PostMapping("/cases/{caseId}/quote")`，工单号用 `@PathVariable`，开关用 `@RequestParam`，柜台用 `@RequestHeader`，正文用 `@Valid @RequestBody`。FastAPI 在这几个位置分别使用路径声明、`Query`、`Header`、`BaseModel`，并允许其中一部分参数从依赖签名进入接口。两边都能绑定参数，但路径冲突时的选择规则不同：Spring MVC 在同等其他条件下会比较匹配模式的具体程度；FastAPI 本章普通路由中先匹配的动态路径就能截住静态词。

### 12.2 对象由谁提供，能活多久

Spring 的构造器注入常用来组装控制器与服务对象；默认 singleton 的边界是每个容器、每个 Bean 定义，另有请求等作用域。请求中的 `@PathVariable` 并不是为每个工单号创建一个 Spring Bean。FastAPI 中，`Depends(get_case)` 恰好可以把依赖自己的 HTTP 参数与本次求值放在一起表达。它默认复用的是同一请求内的一次结果，而非全局共享的服务对象。容器生命周期与代理机制可参见 [[Spring 核心机制：IoC、AOP 与事务]]。

当需要共享数据库连接池、按请求分配会话、只在处理函数里临时使用一项资源时，三个对象即使都叫「依赖」，也不应该自动获得相同生命周期。对照两个框架时，先问对象是谁创建的、谁可以共享、最后一次使用发生在何时，再找对应的 API。

### 12.3 何处失败与如何并发

Spring MVC 的 `RequestResponseBodyMethodProcessor` 经消息转换器读取请求体，在满足条件时调用验证逻辑。按 7.1.1 默认解析器的处理，正文不可读导致的 `HttpMessageNotReadableException`，以及通常的 `@Valid @RequestBody` 校验失败造成的 `MethodArgumentNotValidException`，对应 400。这里假设配置了相应验证能力、没有紧邻的 `Errors` 参数接管错误，也没有应用自定义映射。FastAPI 本例的残缺 JSON 和零金额都是 422，但到达的内部阶段不同。跨语言迁移要以实际 API 契约为准，不能只翻译注解。

Spring MVC 的 `Callable` 可以把计算交给任务执行器，`DeferredResult` 允许稍后由其他线程设置结果；Servlet 异步处理可以释放最初的请求线程，之后再分派处理结果。这不同于 `async def` 在事件循环上等待可挂起操作。Spring MVC 对流式响应的写出仍可能阻塞工作线程，它与 WebFlux 不是同一个运行模型。反过来，FastAPI 也允许同步处理函数在线程池中执行。两边都提供异步能力，不能仅凭返回类型或框架名判断是否存在阻塞。

本章的 HTTP 报文、错误和时序来自本机 FastAPI 实验；Spring MVC 部分依据 7.1.1 源码和参考文档作机制对照，没有把 Python 的测量值当作两套框架的性能对比。

## 13. 从一次故障反查处理阶段

假设前端把金额输入框的原始字符串直接交给后端。试算返回 422，服务日志却显示已经查询额度。先看错误的 `loc` 和 `type`：若是 `body`、`cents` 与 `int_type`，再看网络请求实际发出的是 `3000` 还是 `"3000"`。查询记录可以是依赖求解阶段的正常结果，不能据此判断试算函数已经执行。

另一种情况是用户访问 `/cases/latest` 得到路径整数错误。这里应先检查路径匹配顺序或转换器，而非调整正文模型。若应用日志出现 `ResponseValidationError`，问题转到了服务端输出；若文档声称返回 `QuoteOut` 而真实字段完全不同，则应检查代码是否直接构造了 `Response`。

若单个请求能完成，同一进程里的多路请求却相互拖慢，可以先像 `parallel.py` 那样定位等待发生在哪条线程，再区分循环被同步调用占用、线程容量不足、依赖并发限制和下游自身耗时。一次端到端耗时无法独自区分这几类原因。

## 14. 如何给这条接口留下回归检查

`wire.py`、`contract.py` 和 `schema.py` 证明的是不同的事情。回环请求包含模块导入、服务器启动、HTTP 解析与真实套接字传输。进程内请求便于控制输入、替换依赖、检查异常。文档检查则能在处理函数仍然返回 200 时发现字段或操作标识已经变化。单独一种测试都不足以替代另两种。

可以从工单号、柜台、解释开关和金额四个维度构造一个小型输入空间。这里另外用未替换依赖的应用，取工单号 `17`、`18`、`abc`，柜台 `north`、`south`，开关 `1`、`xyz`，金额 `true`、`0`、`3000`、`5000`、`5001`、`100000`、`100001`，共 `3 × 2 × 2 × 7 = 84` 种合法 JSON 报文。按本例约定先独立给出预期，再逐个比较，得到：

- 42 次 403：柜台不匹配，主动异常先结束求解。
- 14 次 404：柜台通过，工单 18 没有可用记录，额度依赖先结束求解。
- 24 次 422：其中 14 次是路径 `abc`，另 10 次来自工单 17 的查询项或金额校验。
- 2 次 409 和 2 次 200：柜台、工单和开关都有效，分别落在余额以上和以内；恰好 5,000 分可以试算，剩余为零。

这组数量取决于人工构造的笛卡尔积，不是线上流量分布。它还说明，若把「查额度」从依赖挪到 `preview` 内部，即便响应成功时的算法没有任何改变，同时带着错误金额和不存在工单的请求也可能换一个状态码。把这种混合失败保留为回归输入，才能发现重构是否改变了对外行为。

## 15. 小结与练习

一份签名同时服务于路由处理、依赖求值和文档生成，却不意味着这三项工作在同一时刻完成。注册时能看到声明，运行时才有实参，响应开始之后又多了一条不能随意改写结果的边界。沿这条时间线阅读，缓存、校验、清理和错误处理之间的关系就清楚了。

1. 将主应用改成只由一个依赖返回工单号、柜台和额度。比较修改前后 `case_id=abc`、缺少 `X-Desk` 时的错误条目数，以及 OpenAPI 中参数的位置和必填性。
2. 给 `QuoteOut.reason` 增加默认值 `None`。分别尝试省略该键与显式返回空值，比较 `required`、允许为空和实际 JSON 三者的变化。
3. 在 `parallel.py` 中将 `slot` 从 `yield None` 改成 `return None`，预测峰值会怎样变化。再把等待放进依赖函数内部，解释两次实验的计数区间。
4. 将流式示例的会话改为函数级资源，先把两行结果完整读取到独立列表，再构造响应。核对会话关闭与首个 `chunk` 的顺序，并说明当结果很大时需要承担什么代价。
