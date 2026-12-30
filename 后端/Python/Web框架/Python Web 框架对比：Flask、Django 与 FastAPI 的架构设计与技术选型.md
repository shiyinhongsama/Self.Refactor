---
uid: 2026-12-30-0005
title: Python Web 框架对比：Flask、Django 与 FastAPI 的架构设计与技术选型
type: concept
domain: 后端
stack: python
topic: Web框架/架构设计与技术选型
status: seed
created: 2026-12-30
updated: 2026-12-30
source:
  - "用户指派：比较 Flask、Django 与 FastAPI 的架构设计与技术选型。依据各项目的版本文档及源码，在本机以合成退款试算对照路由、错误契约、异步执行和管理权限；Spring 部分仅对照官方文档。"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/design.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/blueprints.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/lifecycle.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/async-await.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/patterns/appfactories.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/reqcontext.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/testing.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/quickstart.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/deploying/asgi.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/src/flask/app.py"
  - "https://github.com/pallets/flask/blob/3.1.3/src/flask/ctx.py"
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
  - "https://github.com/django/django/blob/6.0.11/docs/topics/forms/index.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/ref/request-response.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/ref/contrib/admin/index.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/ref/csrf.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/ref/middleware.txt"
  - "https://github.com/django/django/blob/6.0.11/django/core/handlers/base.py"
  - "https://github.com/django/django/blob/6.0.11/django/core/handlers/asgi.py"
  - "https://github.com/django/django/blob/6.0.11/django/core/handlers/wsgi.py"
  - "https://github.com/django/django/blob/6.0.11/django/urls/converters.py"
  - "https://github.com/django/django/blob/6.0.11/django/views/decorators/http.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/async.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/features.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/bigger-applications.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/body.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/dependencies/index.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/middleware.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/handling-errors.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/response-model.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/testing.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/sql-databases.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/fastapi/routing.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/fastapi/applications.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/fastapi/dependencies/utils.py"
  - "https://github.com/Kludex/starlette/blob/1.11.2/starlette/routing.py"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/routing.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/middleware.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/testclient.md"
  - "https://github.com/django/asgiref/blob/3.14.0/specs/asgi.rst"
  - "https://github.com/django/asgiref/blob/3.14.0/specs/www.rst"
  - "https://github.com/django/asgiref/blob/3.14.0/specs/lifespan.rst"
  - "https://github.com/django/asgiref/blob/3.14.0/asgiref/sync.py"
  - "https://github.com/python/peps/blob/main/peps/pep-3333.rst"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/models.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/fields.md"
  - "https://github.com/spring-projects/spring-framework/blob/v7.1.1/framework-docs/modules/ROOT/pages/web/webmvc/mvc-servlet.adoc"
  - "https://github.com/spring-projects/spring-boot/blob/v4.2.1/documentation/spring-boot-docs/src/docs/antora/modules/reference/pages/using/auto-configuration.adoc"
  - "https://github.com/django/django/blob/6.0.11/docs/howto/csrf.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/ref/django-admin.txt"
  - "https://github.com/django/django/blob/6.0.11/docs/topics/http/sessions.txt"
  - "https://github.com/django/django/blob/6.0.11/django/middleware/csrf.py"
  - "https://github.com/django/django/blob/6.0.11/django/contrib/admin/sites.py"
  - "https://github.com/django/django/blob/6.0.11/django/contrib/admin/options.py"
  - "https://github.com/django/django/blob/6.0.11/django/test/client.py"
  - "https://github.com/python/cpython/blob/3.13/Doc/library/asyncio-task.rst"
  - "https://github.com/python/cpython/blob/3.13/Doc/library/threading.rst"
  - "https://github.com/python/cpython/blob/3.13/Doc/library/concurrent.futures.rst"
  - "https://github.com/python/cpython/blob/3.13/Doc/library/json.rst"
  - "https://github.com/pydantic/httpx2/blob/v2.18.4/docs/advanced/transports.md"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/errorhandling.rst"
  - "https://github.com/pallets/flask/blob/3.1.3/docs/appcontext.rst"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/path-params.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/advanced/response-directly.md"
  - "https://github.com/pydantic/httpx2/blob/v2.18.4/src/httpx2/httpx2/_transports/asgi.py"
  - "https://github.com/pydantic/httpx2/blob/v2.18.4/src/httpx2/httpx2/_transports/wsgi.py"
related:
  - "[[Python Web 框架对比：Flask、Django 与 FastAPI 的架构设计与技术选型（面试题）]]"
  - "[[FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI]]"
  - "[[Pydantic 核心机制：数据模型、类型校验、序列化与自定义验证器]]"
  - "[[SQLAlchemy 核心机制：ORM、会话管理、事务与异步数据库访问]]"
  - "[[Python 异步编程与 asyncio]]"
  - "[[Python 并发模型：协程、线程、进程与选型]]"
  - "[[HTTP 协议核心机制]]"
  - "[[Spring MVC 核心机制：请求流程、参数绑定与拦截器]]"
  - "[[Spring Boot 自动装配：约定、条件与配置优先级]]"
tags:
  - domain/后端
  - stack/python
  - type/concept
  - status/seed
---

# Python Web 框架对比：Flask、Django 与 FastAPI 的架构设计与技术选型

工单 17 有 5,000 分可退，输入 3,000 分，试算后剩 2,000 分。用 Flask、Django 和 FastAPI 各写一个接口，三个窗口都能显示正确的余额。到这里，调用方看不出区别。

第二次请求中，柜台写错了，JSON 又只传来一个左花括号。三个接口依次返回 403、400 和 422。一次请求同时犯了两个错误，而客户端只能先看到一个。**是谁先看见了错误，又是谁决定停止处理？** 从这个问题往下追，就能看到框架、协议适配层和业务代码各自的职责。

本章保留同一份业务函数，将它接到三条请求处理链上。先比较相同输入，再故意改变路由、报文和运行入口，最后增加一个需要登录、权限和管理页面的需求。这样可以分别讨论接口兼容性、并发条件以及项目要持续维护的组件。

## 1. 先确定哪些东西要相同

### 1.1 一份可检查的试算契约

沿用 [[FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI]] 中的工单和金额，缩小接口：去掉解释开关，成功时只交付工单号、申请金额和剩余额度。它不写数据库，也不代表真实的退款授权。

```http
POST /cases/17/quote HTTP/1.1
Host: testserver
Content-Type: application/json
X-Desk: north
Content-Length: 14

{"cents":3000}
```

```json
{"case_id":17,"cents":3000,"remaining":2000}
```

约定柜台为 `north`，其他柜台或缺少柜台标记时拒绝。`X-Desk` 是可以由请求者填写的实验输入，不是可信身份。`cents` 必须是 1 到 100,000 的严格整数，不接受额外字段。通过输入检查后，工单不存在返回 404，超过余额返回 409，恰好用完额度返回 200。业务拒绝使用只含 `detail` 的 JSON 对象。三套实现共享金额规则，因而严格整数并不是任一框架独有的能力。

### 1.2 把兼容性分成三个问题

第一，**业务结果是否一致**？对存在的账户，余额、金额和错误语义是否一致。第二，**报文能否互换**？除了状态码，还要比较错误体、媒体类型、响应头、尾斜杠和多错并发时的优先级。第三，**运行与维护条件是否相同**？谁持有请求上下文，阻塞发生在哪个线程，是否已经有数据模型、权限和管理界面。

三套实现没有强行统一全部错误页。否则很容易把我们手写的兼容层当作框架的默认行为。实验中没有加入 Django REST Framework、Flask 的 API 扩展或独立网关。Django 使用原生视图与明确列出的中间件，三者使用同一版 Pydantic。这里比较的是这些具体组合，不是三个生态所能达到的能力上限。

## 2. 从服务器调用应用的方式看架构

### 2.1 WSGI 的一次调用

按照 PEP 3333，WSGI 服务器调用应用 `application(environ, start_response)`。请求方法、路径、头和输入流等信息进入 `environ`；应用经 `start_response` 提供状态和响应头，并返回产生字节串的可迭代对象。服务器要继续消费它，所以 Python 视图已经 `return` 并不说明响应体已经全部发完。

Flask 对象本身是 WSGI 应用。Django 提供 `get_wsgi_application()` 创建的入口。协议没有规定服务器只能有一个线程或进程，也不要求每个请求都独占一台机器。若执行模型是一个同步线程负责一次调用，线程等候这个调用完成时，就不能同时再执行另一次独立调用。

### 2.2 ASGI 的作用域和事件

ASGI 的典型入口是 `await application(scope, receive, send)`。在 HTTP 场景里，`scope` 描述这次请求，`receive` 等待请求体分块等事件，`send` 发送响应起始事件与响应体。即便底层连接保持复用，HTTP 作用域依然以请求为单位。服务器和应用还可以通过独立的 lifespan 协议协商启动与关闭。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 26
    nodeSpacing: 18
    padding: 10
    wrappingWidth: 109
---
flowchart TD
  A[同一试算请求] --> B[WSGI 调用]
  A --> C[ASGI 事件]
  B --> D[Flask 入口]
  B --> E[Django 双入口]
  C --> E
  C --> F[FastAPI 入口]
  D --> G[试算函数]
  E --> G
  F --> G
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef check fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,G data
  class D,E,F work
  class B,C check
```

Django 之所以出现在两条路径上，是因为同一 URL 配置和视图可以由不同处理器调用。Django 6.0.11 内置的 `ASGIHandler` 检查 `scope['type']`，这里接收的是 HTTP。ASGI 规范还定义了其他协议事件，不代表每个实现都能直接处理 WebSocket 或 lifespan。Flask 可以借助 `WsgiToAsgi` 接入 ASGI 服务器，适配器仍需遵守内部 WSGI 应用的调用方式。

### 2.3 应用接口与视图签名是两层约定

`async def` 描述一个函数如何暂停与恢复。它既不能把外层 WSGI 调用改成 ASGI 事件处理，也不能让函数体中的任意同步库自动让出线程。反过来，ASGI 应用中可以有普通 `def` 端点，框架会根据调用位置选择适配方式。比较异步能力时，需要同时写明接入协议、视图类型、中间件和实际等待的对象。第 10 节会把前两项分开测量。

## 3. 准备相同的业务与观测工具

### 3.1 固定运行环境

本机使用 CPython 3.13.15。下面的十个 Python 文件放在同一个空目录中，先保存全部文件，再分别运行五个实验入口。这里固定 Django 6.0 分支与 FastAPI 0.170.4，具体默认值不借用其他版本。前一篇 FastAPI 专题的实验基线为 0.170.2。

```bash
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install 'Flask[async]==3.1.3' Werkzeug==3.1.9 Django==6.0.11 \
  asgiref==3.14.0 fastapi==0.170.4 starlette==1.11.2 pydantic==2.14.4 \
  httpx2==2.18.4 anyio==4.16.0
python compare.py
python edges.py
python controls.py
python slots.py
python admin_lab.py
```

每条命令启动独立进程。尤其不要在已经导入 `django_site` 的解释器中再执行 `admin_lab.py`：两者使用不同的 Django 设置和应用注册表。FastAPI 测试教程仍举 `httpx` 为例；所用 Starlette 1.11.2 的 TestClient 文档注明实现使用 `httpx2`，并保留已弃用的旧库兼容路径。这里仅用 `httpx2`，比较请求时直接调用其两种传输适配器。

### 3.2 `rules.py`：让金额约束只出现一次

```python
from pydantic import BaseModel, ConfigDict, Field

class Input(BaseModel):
    model_config = ConfigDict(extra='forbid')
    cents: int = Field(strict=True, gt=0, le=100_000)

class Output(BaseModel):
    case_id: int
    cents: int
    remaining: int

class Refusal(Exception):
    def __init__(self, status, detail):
        super().__init__(detail)
        self.status = status
        self.detail = detail

def check(desk):
    if desk != 'north':
        raise Refusal(403, 'desk not allowed')

def calculate(case_id: int, body: Input) -> dict:
    if case_id != 17:
        raise Refusal(404, 'case not found')
    if body.cents > 5000:
        raise Refusal(409, 'over balance')
    return {'case_id': case_id, 'cents': body.cents,
            'remaining': 5000 - body.cents, 'internal': 'sample-only'}
```

`Input` 处理已经解码的值。Python 的 `True`、浮点数 `3000.0` 和字符串 `"3000"` 都不能通过这个严格整数字段。这个选择来自 [[Pydantic 核心机制：数据模型、类型校验、序列化与自定义验证器]]，不是从 `Content-Type` 推导出来的。超过 100,000 分在模型层失败，输入 5,001 分则会通过模型，直到读取当前额度才发现超额。

`calculate` 故意多返回了 `internal`。`Output` 没有声明该字段，Pydantic 默认忽略额外输入。Flask 和 Django 会显式创建输出对象，FastAPI 会借助 `response_model` 处理普通返回值。这里可以直接检查内部字段有没有进入真实 JSON，而不是只读类定义。

### 3.3 `meter.py`：分开统计请求和请求里的等待

```python
import asyncio
from contextlib import contextmanager
from threading import Lock

lock = Lock()
active = [0, 0]
peak = [0, 0]
loops = set()

@contextmanager
def count(i):
    with lock:
        active[i] += 1
        peak[i] = max(peak[i], active[i])
        loops.add(asyncio.get_running_loop())
    try:
        yield
    finally:
        with lock:
            active[i] -= 1

async def step():
    with count(1):
        await asyncio.sleep(0.05)

async def wait():
    with count(0):
        await asyncio.gather(step(), step())
    return {'ok': True}

def report(name):
    with lock:
        assert active == [0, 0]
        print(name, *peak, len(loops))
        peak[:] = [0, 0]
        loops.clear()
```

这个模块只用于独立的 `/wait` 探针。每个视图调用一次 `wait()`，内部并发等待两次，每次 50 毫秒。下标 0 计量正在执行这段视图逻辑的请求数，下标 1 计量尚未结束的子等待数。`loops` 保存实际事件循环对象，避免对象销毁后数值编号被复用。锁只保护计数，不跨越 `await`。这些进程内变量不能作为多进程服务的全局指标。

## 4. Flask：从应用工厂到请求上下文

### 4.1 `flask_site.py`：蓝图记录路由，工厂组装应用

```python
from flask import Blueprint, Flask, request
from pydantic import ValidationError
from meter import wait
from rules import Input, Output, Refusal, calculate, check

cases = Blueprint('cases', __name__, url_prefix='/cases')

@cases.post('/<int:case_id>/quote')
def preview(case_id):
    check(request.headers.get('X-Desk'))
    try:
        data = Input.model_validate(request.get_json())
    except ValidationError:
        return {'detail': 'invalid body'}, 422
    return Output.model_validate(calculate(case_id, data)).model_dump()

def create_app():
    app = Flask(__name__, static_folder=None)
    app.register_blueprint(cases)

    @app.errorhandler(Refusal)
    def reject(error):
        return {'detail': error.detail}, error.status

    @app.get('/wait')
    async def pause():
        return await wait()

    return app
```

蓝图在模块导入时记录操作，工厂把这些操作注册到具体应用。一次调用工厂得到一个新的 `Flask` 实例，可以在注册前为它准备不同配置与扩展。蓝图本身并不是一台独立服务器，也不拥有一套独立部署的中间件进程。这里将 `static_folder` 设为 `None`，方便把路由观察限定在示例接口上。

Flask 使用 Werkzeug 的路由与请求对象。`<int:case_id>` 把一部分解析工作移到匹配阶段；匹配成功时，视图收到已经转换好的编号。视图中没有显式的 `request` 参数，导入的 `request` 是代理，在当前请求上下文中解析真正的对象。应用上下文中的 `current_app` 与 `g` 也有自己的生存期。把代理保存在全局变量或传给无关线程，不会自动把原请求的全部状态带过去。

### 4.2 从一个分支看出框架做了多少事

`check` 是视图第一行，因此在进入这个视图的前提下，错误柜台可以先于 JSON 解析返回。`request.get_json()` 负责按媒体类型和内容解码，Werkzeug 的媒体类型异常或解析异常没有被这里的 `ValidationError` 捕获。只有已经成功解析、但不满足 `Input` 约束的对象才走手写的 422 分支。

`Refusal` 由注册的错误处理器转换为字典和状态码；Flask 可以把字典转为 JSON。至于是否核对字段边界、是否投影输出、如何描述 OpenAPI，不能从「返回字典」推出答案。删除 `Output.model_validate(...).model_dump()` 并直接返回内部字典，会改变这个接口向外暴露的字段。

### 4.3 URL 没匹配上，钩子还会执行吗

`Flask.wsgi_app` 组织上下文并进入请求分派。URL 匹配发生得很早，但失败可以先记录成路由异常。`full_dispatch_request` 先执行预处理，若没有提前返回，`dispatch_request` 才检查路由异常或调用视图。因而应用级 `before_request` 能观察到一个没有匹配端点的请求。`after_request` 处理形成的响应，`teardown_request` 负责上下文退出阶段的清理。后两者不表示客户端已经收到了所有字节。

## 5. Django：从 URL 配置到中间件和视图

### 5.1 `django_site.py`：同一套路由，两种协议入口

```python
import json
import secrets
import django
from django.conf import settings
from django.core.asgi import get_asgi_application
from django.core.wsgi import get_wsgi_application
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.urls import path
from django.views.decorators.http import require_GET, require_POST
from pydantic import ValidationError
from meter import wait
from rules import Input, Output, Refusal, calculate, check

settings.configure(SECRET_KEY=secrets.token_urlsafe(32), ROOT_URLCONF=__name__,
                   ALLOWED_HOSTS=['testserver'], INSTALLED_APPS=[],
                   MIDDLEWARE=['django.middleware.csrf.CsrfViewMiddleware'])
django.setup()

@require_GET
def token(request):
    return JsonResponse({'token': get_token(request)})

@require_POST
def preview(request, case_id):
    if (request.content_type or '').lower() != 'application/json':
        return JsonResponse({'detail': 'expected JSON'}, status=415)
    try:
        raw = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({'detail': 'broken JSON'}, status=400)
    try:
        check(request.headers.get('X-Desk'))
        try:
            data = Input.model_validate(raw)
        except ValidationError:
            return JsonResponse({'detail': 'invalid body'}, status=422)
        result = calculate(case_id, data)
    except Refusal as error:
        return JsonResponse({'detail': error.detail}, status=error.status)
    return JsonResponse(Output.model_validate(result).model_dump())

@require_GET
async def pause(request):
    return JsonResponse(await wait())

urlpatterns = [path('token', token), path('wait', pause),
               path('cases/<int:case_id>/quote', preview)]
wsgi = get_wsgi_application()
asgi = get_asgi_application()
```

真实项目通常把设置、URL 配置和视图拆开。这里显式配置一个只有 CSRF 中间件的应用，便于辨认哪些行为来自 Django，哪些由示例编写。`SECRET_KEY` 每个实验进程重新生成，且只允许实验主机名；这不是共享生产密钥和多进程部署的做法。

Django 的 URL 解析器按顺序检查 `urlpatterns`，找到首个匹配项后把请求对象和捕获参数传给相应视图。`path` 中的 `<int:case_id>` 匹配非负十进制数字。`require_POST` 装饰的是视图，对方法不匹配的请求返回 405。URL 模式中没有一个单独的 `POST` 字段，因此同一路径写两条相同模式、分别指向 GET 与 POST 视图，不能指望解析器自动根据装饰器改选第二条。

### 5.2 先经过哪一层

中间件的请求路径按配置顺序向内执行，响应沿已进入的层向外返回。某一层直接给出响应，内部视图就不会执行。`BaseHandler` 解析 URL 后还会调用适用的 `process_view` 钩子，`CsrfViewMiddleware` 可以在这一阶段拒绝请求。因此「Django 先解析 JSON 再检查柜台」只描述上面 `preview` 内部的先后，进入它之前还有 URL、CSRF 和方法检查。

`request.POST` 面向表单字段，JSON 要从 `request.body` 等入口读取。这里手写了只接受 `application/json` 的检查，再调用 `json.loads`；`application/vnd.demo+json` 被拒绝，是这行应用代码的效果。手写 `JsonResponse` 让错误状态与正文都很明确，同时也把维护这些分支的工作留给了应用。

### 5.3 为什么多出一个 `/token`

本例保留了 Django 的 CSRF 检查。调用 `/token` 时，`get_token` 生成可提交的令牌，中间件设置相应 cookie。后续同一客户端保留 cookie，并通过 `X-CSRFToken` 提交令牌。这个步骤单独准备浏览器会话条件，不参与试算业务判断。CSRF 检查不能证明用户具有访问工单 17 的权限，实验用的 `X-Desk` 也不承担这个责任。

在比较阶段，另外两套实现没有安装对应的 CSRF 机制。因此三者不是三份等价的浏览器安全配置。真实项目还要明确凭证是否会由浏览器自动携带、允许哪些来源、对象授权在哪里执行。不能因为三个端点都返回 JSON 就认为安全边界相同。

## 6. FastAPI：把输入、依赖和输出放到路径操作上

### 6.1 `fast_site.py`：函数声明参与运行和文档生成

```python
from typing import Annotated
from fastapi import APIRouter, Depends, FastAPI, Header, Path, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from meter import wait
from rules import Input, Output, Refusal, calculate, check

app = FastAPI(title='Quotes')
cases = APIRouter(prefix='/cases')

class Problem(BaseModel):
    detail: str

@app.exception_handler(Refusal)
async def reject(request: Request, error: Refusal):
    return JSONResponse({'detail': error.detail}, status_code=error.status)

async def desk(x_desk: Annotated[str | None, Header(alias='X-Desk')] = None):
    check(x_desk)

@cases.post('/{case_id}/quote', response_model=Output, dependencies=[Depends(desk)],
            responses={n: {'model': Problem} for n in (403, 404, 409)})
async def preview(case_id: Annotated[int, Path(gt=0)], data: Input):
    return calculate(case_id, data)

@app.get('/wait')
async def pause():
    return await wait()

app.include_router(cases)
```

`APIRouter` 汇集路径操作，`include_router` 将它们纳入应用。路由声明同时提供了工单号的来源和范围、请求体模型、依赖、正常返回模型以及附加错误响应描述。`dependencies=[Depends(desk)]` 表示端点需要这项检查，但不使用它的返回值。`Refusal` 仍是业务异常，运行时转换由异常处理器完成。仅给 `responses` 加一个 409 条目并不会在超额时自动抛出 409。

`x_desk` 有默认值 `None`，所以缺少头时参数提取本身可以成功，随后 `check(None)` 拒绝访问。若去掉默认值并声明为必填字符串，缺头请求就可能在调用依赖函数前得到字段校验错误。声明「可省略」描述的是绑定规则，不承诺省略后业务一定成功。

### 6.2 请求体不是一次性完成的检查

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 23
    nodeSpacing: 16
    padding: 10
    wrappingWidth: 102
---
flowchart TD
  A[已匹配试算路由] --> B[读取请求体]
  B --> C[按类型解码]
  C -->|JSON 残缺| D[解析错误]
  C -->|可继续| E[执行柜台依赖]
  E -->|拒绝| F[业务拒绝]
  E -->|允许| G[核对端点字段]
  G --> H[有效时调用试算]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef check fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,B data
  class C,E,G,H work
  class D,F check
```

图中只展开本例的依赖树。0.170.4 的 `fastapi/routing.py` 先读取请求体；对需要 JSON 解码的报文，残缺内容会在依赖求解之前失败。`solve_dependencies` 递归处理依赖，再合并当前层的各项参数校验结果。正文是合法 JSON、但 `cents` 为字符串时，柜台检查仍有机会先运行。这个次序不能推广成所有依赖一定早于所有参数校验，依赖本身也可能带有需要验证的参数。

端点正常返回字典时，响应模型选取公开字段。若端点直接返回 `Response` 子类，框架不会再按同一路径投影内容。这里异常处理器返回的 `JSONResponse` 正是显式构造的错误报文。关于源码中的两条返回分支，可与已有 FastAPI 专题对照。

## 7. 用同一个客户端发送 80 组业务输入

### 7.1 `compare.py`：先写预期，再逐个检查

HTTPX2 的 `WSGITransport` 和 `ASGITransport` 在进程内调用应用。Flask、Django 使用前者，FastAPI 使用后者。这里没有真实套接字、反向代理或 TLS。`ASGITransport` 本身不代管 lifespan；本例的试算应用没有依赖启动事件创建的资源。每组实验先同步调用两个 WSGI 入口，再在事件循环中调用 ASGI 入口，不拿不同传输适配器的总耗时比较框架性能。

```python
import asyncio
import json
from collections import Counter
from itertools import product
import httpx2 as http
import django_site as dj
from fast_site import app
from flask_site import create_app

BASE = 'http://testserver'
FLASK = create_app()

def request(no='17', desk='north', raw=b'{"cents":3000}',
            media='application/json', method='POST', suffix=''):
    headers = {}
    if desk is not None:
        headers['X-Desk'] = desk
    if media:
        headers['Content-Type'] = media
    return dict(method=method, url=f'/cases/{no}/quote{suffix}',
                headers=headers, content=raw)

def run(cases):
    def sync(site):
        return http.Client(transport=http.WSGITransport(app=site),
                           base_url=BASE, follow_redirects=False)
    async def use_api():
        async with http.AsyncClient(transport=http.ASGITransport(app=app),
                                    base_url=BASE, follow_redirects=False) as c:
            return [await c.request(**kw) for kw in cases]

    with sync(FLASK) as f, sync(dj.wsgi) as d:
        d.headers['X-CSRFToken'] = d.get('/token').json()['token']
        left = [f.request(**kw) for kw in cases]
        middle = [d.request(**kw) for kw in cases]
    return list(zip(left, middle, asyncio.run(use_api()), strict=True))

def main():
    amounts = (True, '3000', 3000.0, 0, 1, 3000, 5000, 5001, 100000, 100001)
    grid = list(product((17, 18), ('north', 'south'), amounts, (False, True)))
    cases = []
    for no, desk, cents, extra in grid:
        body = {'cents': cents}
        if extra:
            body['approved'] = True
        cases.append(request(no, desk, json.dumps(body).encode()))
    counts = Counter()
    messages = {403: 'desk not allowed', 404: 'case not found', 409: 'over balance'}
    for args, row in zip(grid, run(cases), strict=True):
        no, desk, cents, extra = args
        if desk != 'north':
            want = 403
        elif extra or type(cents) is not int or not 0 < cents <= 100000:
            want = 422
        elif no != 17:
            want = 404
        else:
            want = 409 if cents > 5000 else 200
        for r in row:
            assert r.status_code == want, (args, r.status_code)
            if want == 200:
                assert r.json() == dict(case_id=no, cents=cents, remaining=5000-cents)
            elif want != 422:
                assert r.json() == {'detail': messages[want]}
        counts[want] += 1
    print(len(grid), sorted(counts.items()))

if __name__ == '__main__':
    main()
```

```text
80 [(200, 3), (403, 40), (404, 5), (409, 2), (422, 30)]
```

两种工单号、两个柜台、十个金额和是否夹带额外字段构成 80 组。每组有三份试算响应，共 240 份，不包括取得令牌的请求。`counts` 按输入组累计，因而各项加起来是 80。预期独立使用 `type(cents) is int`，避免 Python 中 `True` 也能通过 `isinstance(value, int)` 的干扰。

### 7.2 把每个数字算回来

一半请求来自 `south`，40 组先被柜台拒绝。余下 40 组中，20 组携带额外字段，另有每个工单各五种无效金额：布尔值、字符串、浮点数、零和超过上限的整数，共 30 组 422。剩下十组里，工单 18 占五组，均为 404；工单 17 的 `5001` 与 `100000` 两次超额，另外三次成功。

脚本对成功状态比较了完整 JSON 对象，对业务拒绝检查了约定的错误正文，422 只检查状态。它没有比较 JSON 键的排列、空白、全部响应头，也没有断言三个框架的校验错误格式相同。接下来恰好能看到这一限制的影响。

## 8. 17 个边界请求：同一个状态码也可能不兼容

### 8.1 `edges.py`：不跟随重定向，保留第一份响应

```python
from compare import request, run

examples = {
    'ok': {}, 'no-desk': {'desk': None}, 'string': {'raw': b'{"cents":"3"}'},
    'letters': {'no': 'abc'}, 'negative': {'no': '-1'}, 'zero': {'no': '0'},
    'slash': {'suffix': '/'}, 'get': {'method': 'GET', 'raw': b''},
    'options': {'method': 'OPTIONS', 'raw': b''},
    'broken': {'raw': b'{'}, 'empty': {'raw': b''},
    'text': {'media': 'text/plain'}, 'no-type': {'media': None},
    'vendor': {'media': 'application/vnd.demo+json'},
    'mixed': {'raw': b'{', 'desk': 'south'},
    'bad-path': {'no': 'abc', 'desk': 'south'},
    'missing': {'no': '18'}
}

def main():
    rows = run([request(**opts) for opts in examples.values()])
    for name, row in zip(examples, rows, strict=True):
        print(name, *(r.status_code for r in row))
        if name in ('string', 'letters', 'zero', 'missing'):
            print('types', *(r.headers['content-type'].split(';')[0] for r in row))
        if name == 'string':
            print('detail', *(type(r.json()['detail']).__name__ for r in row))
        if name == 'get':
            print('allow', *('+'.join(sorted(r.headers['allow'].split(', '))) for r in row))

if __name__ == '__main__':
    main()
```

```text
ok 200 200 200
no-desk 403 403 403
string 422 422 422
types application/json application/json application/json
detail str str list
letters 404 404 422
types text/html text/html application/json
negative 404 404 422
zero 404 404 422
types application/json application/json application/json
slash 404 404 307
get 405 405 405
allow OPTIONS+POST POST POST
options 200 405 405
broken 400 400 422
empty 400 400 422
text 415 415 422
no-type 415 415 422
vendor 200 415 200
mixed 403 400 422
bad-path 404 404 403
missing 404 404 404
types application/json application/json application/json
```

三列始终按 Flask、Django、FastAPI 排列。`allow` 行将方法排序，以免集合迭代顺序干扰比较。除上面列出的 WSGI 入口外，另用 Django 的 ASGI 入口重放了同一批 17 组请求，逐项核对状态和 JSON 响应内容，与该应用的 WSGI 结果一致。这不说明两个入口有相同的线程开销。

### 8.2 三个 404 不一定经过同一段程序

路径 `abc` 在 Flask 和 Django 中没有通过整数转换器，得到 HTML 404。工单 `18` 通过转换器后才被 `calculate` 判定不存在，三者都返回 JSON 404。若前端只按 404 判断「订单不存在」并直接读取 `detail`，它会把路径错误误作业务缺失，还可能尝试将 HTML 当作 JSON 解析。

`0` 是更有区分度的样本。前两者能把它转成整数，交给业务函数返回 JSON 404。FastAPI 的普通 `{case_id}` 先匹配这一段，再由 `Path(gt=0)` 拒绝，返回 422。负号和字母在普通字符串路径捕获下也有机会进入字段校验。带错柜台的 `abc` 在 FastAPI 中甚至先得到 403：这次依赖抛出的业务异常早于端点路径字段错误的最终处理。

### 8.3 方法、斜杠与媒体类型

同样的 GET 都得到 405，`Allow` 却不同。Flask 此处自动处理 OPTIONS，另外两个端点没有声明该方法。自动响应 OPTIONS 不代表已经满足浏览器的跨域预检要求，后者还涉及来源、方法和头部等策略。尾斜杠样本多了一个 `/`，前两者得到 404，Starlette 路由器找到去掉斜杠的候选路径后返回 307。本例 Django 没有启用 `CommonMiddleware`；该中间件的补斜杠逻辑本来也不能笼统解释成会删除任意多余斜杠。协议语义见 [[HTTP 协议核心机制]]。

正文是合法 JSON 但标注为 `text/plain` 时，Flask 的解析入口和 Django 的手写检查返回 415。FastAPI 此处没有按 JSON 解码，随后把数据交给期待对象的模型，得到 422。对于 `application/vnd.demo+json`，Flask 和 FastAPI 识别 JSON 后缀，Django 这段精确比较不接受。这里改变 Django 的判断条件就能改变结果，无需更换框架。

### 8.4 把两种错误放在一次请求里

`mixed` 同时使用 `south` 和残缺的 `{`。Flask 视图先检查柜台，返回 403；Django 视图先解码，返回手写的 400；FastAPI 在求解依赖前的 JSON 解析阶段产生 422，错误类型为 `json_invalid`。若仅把金额改为字符串，三者都返回 422，但前两个 `detail` 是字符串，FastAPI 默认给出错误列表。**状态码相同，不意味着客户端可以用同一段解码代码。**

## 9. 改变少量条件，定位行为的来源

### 9.1 `controls.py`：请求钩子、CSRF 与路径转换器

```python
from typing import Annotated
from django.test import Client
from fastapi import FastAPI, Header
from fastapi.testclient import TestClient
from flask import has_request_context
from compare import FLASK, app

url = '/cases/17/quote'
body = {'cents': 3000}
headers = {'X-Desk': 'north'}

def flask_trace():
    from flask import request
    seen = []

    @FLASK.before_request
    def before():
        seen.append(('before', request.endpoint))

    @FLASK.after_request
    def after(response):
        seen.append(('after', response.status_code))
        return response

    @FLASK.teardown_request
    def end(error):
        seen.append(('end', error is None))

    c = FLASK.test_client()
    c.post('/cases/abc/quote', json=body, headers=headers)
    print('flask', seen, has_request_context())

def csrf():
    def send(c, h):
        return c.post(url, body, content_type='application/json', headers=h).status_code
    strict = Client(enforce_csrf_checks=True)
    missing = send(strict, headers)
    token = strict.get('/token').json()['token']
    print('csrf', send(Client(), headers), missing,
          send(strict, headers | {'X-CSRFToken': token}))

def schema():
    doc = app.openapi()
    op = doc['paths']['/cases/{case_id}/quote']['post']
    print('schema', doc['openapi'], sorted(op['responses']))
    print('parameters', [(p['name'], p['required']) for p in op['parameters']])
    print('output', sorted(doc['components']['schemas']['Output']['properties']))
    variant = FastAPI()

    @variant.post('/cases/{case_id:int}/quote')
    async def view(case_id: int, x_desk: Annotated[str, Header(alias='X-Desk')]):
        return {'id': case_id}

    with TestClient(variant) as c:
        print('variant', c.post('/cases/abc/quote', headers=headers).status_code,
              c.post(url).status_code, c.post('/cases/0/quote', headers=headers).status_code)

if __name__ == '__main__':
    flask_trace()
    csrf()
    schema()
```

```text
flask [('before', None), ('after', 404), ('end', True)] False
csrf 200 403 200
schema 3.1.0 ['200', '403', '404', '409', '422']
parameters [('case_id', True), ('X-Desk', False)]
output ['case_id', 'cents', 'remaining']
variant 404 422 200
```

`controls.py` 需要在新的解释器中启动，因为它在 Flask 首次处理请求前额外注册了钩子。`before` 记录的端点为 `None`，`after` 看到了 404，`end` 的 `True` 表示清理时没有传入未处理异常，并不是 HTTP 成功。最后的 `False` 说明没有继续保留请求上下文。

Django 的默认测试客户端为方便测试放宽了 CSRF 检查，同一份不带令牌的 POST 可以返回 200。显式打开检查得到 403，同一客户端获取令牌、保留 cookie 并正确提交后得到 200。第 7 节使用的是 HTTPX2 直接调用 Django 应用，不能拿 Django 测试客户端的默认行为代替这一步。遇到 403 时先判定拒绝来自中间件还是柜台规则，两者需要的修正完全不同。

### 9.2 把接口声明与实测结果放在一起

OpenAPI 给出了 200、403、404、409、422 的声明，`X-Desk` 的 `required` 是假，但省略它仍会得到 403。可选参数与成功条件不是一回事。文档里的输出字段不含 `internal`，第 7 节又验证了真实成功报文；两种证据各自回答一个问题。

最后创建的极小应用只用来观察路由与头部绑定，不执行试算。把路径改成 `{case_id:int}`，字母在路由阶段被淘汰，得到 404。请求合法路径但漏掉必填头，得到 422。路径为 `0` 且头齐全时，转换器接受零，又没有 `gt=0`，于是返回 200。三次调用分别避开了另两项的失败条件，不能把它们解释成新应用已经完整兼容旧接口。

## 10. 同样写成异步视图，六个请求在哪里排队

### 10.1 `slots.py`：分别改变外层调用名额和协议入口

```python
import asyncio
from concurrent.futures import ThreadPoolExecutor
import httpx2 as http
from compare import BASE, FLASK, app, dj
from meter import report

def wsgi(site, workers):
    def send(i):
        with http.Client(transport=http.WSGITransport(app=site), base_url=BASE) as c:
            r = c.get('/wait')
            return r.status_code, r.json()
    with ThreadPoolExecutor(max_workers=workers) as pool:
        return list(pool.map(send, range(6)))

async def asgi(site):
    async with http.AsyncClient(transport=http.ASGITransport(app=site), base_url=BASE) as c:
        rows = await asyncio.gather(*(c.get('/wait') for _ in range(6)))
        return [(r.status_code, r.json()) for r in rows]

if __name__ == '__main__':
    expected = [(200, {'ok': True})] * 6
    for name, site in [('flask', FLASK), ('django', dj.wsgi)]:
        for workers in (1, 3):
            rows = wsgi(site, workers)
            assert rows == expected
            report(f'{name}-wsgi-{workers}')
    for name, site in [('django', dj.asgi), ('fastapi', app)]:
        rows = asyncio.run(asgi(site))
        assert rows == expected
        report(f'{name}-asgi')
```

```text
flask-wsgi-1 1 2 6
flask-wsgi-3 3 6 6
django-wsgi-1 1 2 6
django-wsgi-3 3 6 6
django-asgi 6 12 1
fastapi-asgi 6 12 1
```

三列数字依次为进入 `wait()` 的请求峰值、子等待峰值和观察到的不同事件循环对象数。最后一列是整个批次里见过的总数，不是同一时刻存活的循环数。脚本检查六份响应内容，不把调度峰值写成跨机器恒定的断言。本机另起六个独立进程复跑，六行输出一致。

### 10.2 一个请求内的并发与多个请求之间的并发

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 26
    nodeSpacing: 18
    padding: 10
    wrappingWidth: 110
---
flowchart TD
  A[六次调用] --> B[一个同步槽位]
  A --> C[六个异步任务]
  B --> D[一个视图在途]
  C --> E[六个视图在途]
  D --> F[两次子等待]
  E --> G[十二次子等待]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef check fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,F,G data
  class D,E work
  class B,C check
```

左边的单槽位 WSGI 实验中，第一个请求内部已经能让两次等待重叠，但调用它的线程仍在等待这份响应。把外层线程数设为三，观察到三个视图、六个子等待。Flask 3.1.3 经 `ensure_sync` 等适配执行异步视图，Django 在 WSGI 下也会适配异步视图。本组普通同步调用环境里，两者六次请求都各观察到六个事件循环对象，不能据此推出任意适配器下都固定为一请求一循环。

右边通过 ASGI 在一个事件循环中同时发出六个请求，Django 与 FastAPI 均能在遇到 `await` 时让其他请求进入等待。这里使用 `asyncio.sleep`，不占用数据库连接，也没有真正访问下游。图中没有服务器进程调度、代理限流或网络延迟，因而不能用 6 与 1 算出生产吞吐倍数。

### 10.3 从等待探针回到实际应用

Flask 常规 WSGI 异步视图结束时，它临时使用的事件循环可能随之停止，不能据此承诺临时创建的后台任务会完成。Django 的异步请求链还要检查中间件能否异步执行；同步中间件位于 ASGI 入口和异步视图之间时需要适配。Django 6.0 支持多种异步 ORM 调用，需要事务的一段工作则应按其文档组织为一个同步函数，再整体通过 `sync_to_async` 调用。

FastAPI 会为框架调度的普通 `def` 端点和同步依赖安排线程池执行。异步端点直接调用普通函数仍是普通 Python 调用，示例中的 `calculate` 只做少量内存计算；若换成阻塞数据库驱动，这个替换会改变事件循环的可用性。相关原理见 [[Python 异步编程与 asyncio]] 和 [[Python 并发模型：协程、线程、进程与选型]]。

## 11. 增加一个管理后台需求

### 11.1 `admin_lab.py`：能登录和能修改是两件事

试算之外，运营人员还需要一个内部页面，能够查看分组，但不能随意新增。这个需求使模型、数据库迁移、会话、身份、权限和模板同时进入系统。下面使用 Django 自带的用户与分组模型，直接验证管理站点的行为，不把分组表假装成完整的退款工单模型。

```python
import secrets
import django
from django.conf import settings

settings.configure(
    SECRET_KEY=secrets.token_urlsafe(32), ROOT_URLCONF=__name__,
    ALLOWED_HOSTS=['testserver'], STATIC_URL='/static/',
    DATABASES={'default': {'ENGINE': 'django.db.backends.sqlite3', 'NAME': ':memory:'}},
    INSTALLED_APPS=['django.contrib.' + name for name in
                    ('admin', 'auth', 'contenttypes', 'sessions', 'messages', 'staticfiles')],
    MIDDLEWARE=['django.contrib.sessions.middleware.SessionMiddleware',
                'django.middleware.csrf.CsrfViewMiddleware',
                'django.contrib.auth.middleware.AuthenticationMiddleware',
                'django.contrib.messages.middleware.MessageMiddleware'],
    TEMPLATES=[{'BACKEND': 'django.template.backends.django.DjangoTemplates',
                'APP_DIRS': True, 'OPTIONS': {'context_processors': [
                    'django.template.context_processors.request',
                    'django.contrib.auth.context_processors.auth',
                    'django.contrib.messages.context_processors.messages']}}])
django.setup()

from django.contrib import admin
from django.contrib.auth.models import Permission, User
from django.core.management import call_command
from django.test import Client
from django.urls import path, reverse

urlpatterns = [path('staff/', admin.site.urls)]

if __name__ == '__main__':
    call_command('migrate', interactive=False, verbosity=0)
    user = User.objects.create_user('reader', is_staff=True)
    client = Client(enforce_csrf_checks=True)
    urls = [reverse('admin:auth_group_' + action) for action in ('changelist', 'add')]

    def inspect(label):
        print(label, *(client.get(url).status_code for url in urls))

    inspect('anonymous')
    client.force_login(user)
    inspect('staff')
    view = Permission.objects.get(content_type__app_label='auth', codename='view_group')
    user.user_permissions.add(view)
    inspect('reader')
```

```text
anonymous 302 302
staff 403 403
reader 200 403
```

两列是分组列表页和新增页面的 GET 状态。匿名访问被重定向到登录流程；测试客户端建立一个活跃员工的登录会话后，未授予模型权限时两页都是 403。只授予 `view_group`，列表可见，新增页仍为 403。`force_login` 是 Django 测试客户端建立测试会话的接口，这个实验没有测试口令验证、登录表单或真实身份提供方。

### 11.2 这个功能由哪些部件共同完成

`migrate` 把内置应用需要的表和权限等初始化到内存库，认证与会话中间件关联当前用户，管理站点检查用户是否活跃且属于员工，再由模型管理类检查相应的查看、修改或新增权限。仅有路由和 `is_staff=True` 不足以得到分组编辑能力。管理站点以模型元数据为中心，Django 将它定位为可信内部用户的管理工具。

若把需求改为「员工只看自己负责的工单，金额越界须复核，操作后留下审计记录」，上面的结果没有覆盖行级可见性和流程约束。还要在查询范围、对象检查、写操作和审计记录上建立相应规则。Flask 或 FastAPI 也可以提供这些页面和权限；本章两套试算实现还没有加入相应的身份存储、权限模型和管理页面，不能拿它们的端点行数与已装配这些组件的后台直接比较。

## 12. 从只读试算走到事务与模块边界

### 12.1 三种应用的组合单位

Flask 的工厂集中建立应用，蓝图组织模块，注册钩子和错误处理器的范围影响哪些请求能看见它们。Django 的项目配置装配应用、URL 配置和中间件，模型及其迁移、表单和管理类可以围绕某个业务应用协同变化。FastAPI 的路由器组合路径操作，依赖树表达获取上下文或资源的过程，请求与响应模型参与公开契约。三者都可以把业务函数独立出来，差别在于哪些连接关系已经由框架约定，哪些还需要项目自行安排。

如果已有一套领域服务，端点可以像示例一样只负责把 HTTP 转成输入对象、调用服务并投影输出。若数据模型同时服务于后台编辑、权限与报表，模型变更还要考虑表结构、表单和可见字段。判断模块边界是否合适的一种办法，是沿着一次真实变更查找受影响的代码，而不是只数目录和装饰器。

### 12.2 一旦有写入，试算实验就不够了

把 `calculate` 改成扣减额度会引入一个新的问题：如果同一笔申请重试，哪一层能够判断它已成功？在 [[SQLAlchemy 核心机制：ORM、会话管理、事务与异步数据库访问]] 中，操作号唯一性、条件更新和明细落库在一个本地事务中完成。换掉 Web 框架不会替应用维持这个不变量。使用 Flask 或 FastAPI 接入已有 SQLAlchemy 服务时，还要保留清晰的会话所有者、事务范围和异常传播路径。

在 Django 中，`transaction.atomic()` 可以显式界定一段事务工作。即便启用按请求包裹视图的 `ATOMIC_REQUESTS`，中间件、模板响应的延后渲染及流式响应后续产生内容的过程也不能一律算进视图事务。若项目同时接入两套独立数据库连接管理方式，两个上下文恰好位于同一个 HTTP 请求内，不足以证明它们会共同提交或共同回滚。

### 12.3 和 Spring MVC、Spring Boot 对照时，先对齐层次

Spring MVC 的 `DispatcherServlet` 统一协调请求分派，通过与映射、适配等部件协作找到并调用处理器。可以拿它与三个框架从入口到视图的处理过程对照。Spring Boot 的自动装配则围绕类路径和已有配置等条件帮助建立应用，比较的是应用如何组装，而不是某个路由为什么返回 422。

Flask 工厂、Django 项目设置和 FastAPI 路由注册都参与组装，但不等价于 Spring Boot 的条件装配；FastAPI 的一次请求依赖求解也不等于 Spring 容器中单例对象的创建。这里仅做 Spring Framework 7.1.1、Spring Boot 4.2.1 官方资料的层次对照，详见 [[Spring MVC 核心机制：请求流程、参数绑定与拦截器]] 与 [[Spring Boot 自动装配：约定、条件与配置优先级]]。

## 13. 技术选型：把项目约束变成验收用例

### 13.1 已有同步业务，只需要增加一个入口

假设已有 WSGI 部署、权限和数据访问服务，新增入口的约束是「不改变既有调用者的失败处理」。Flask 工厂和蓝图示例展示了如何在现有同步服务上显式接入一条路由。这时真正要验证的是原调用者遇到的 400、415、422 和 404 是否保持原语义，以及原有扩展能否正确调用视图。若改用另一条框架路径，已有的网关、会话或错误适配工作仍然要计入迁移范围。

### 13.2 同一批数据由内部团队长期维护

若系统一开始就要管理用户、分组、模型、表单和迁移，可以按第 11 节列出 Django 已覆盖的工作，再把对象级权限和多步审核单列。一个有效的原型不是「打开后台首页」，而是用不同用户逐项验证能看到哪些记录、允许进行哪些动作、提交后留下什么证据。流程越偏离模型编辑，越需要单独估计定制页面与业务过程的工作量。

### 13.3 多个调用方依赖机器可读的接口描述

当移动端、服务端和自动化工具共同依赖输入、输出与错误描述时，可以用 FastAPI 的声明与 OpenAPI 作为一份可检查的产物。验收时对照真实请求确认必填、空值、错误结构、响应投影和隐藏条件。`X-Desk` 在文档中可选却在业务上受限，说明生成文档并不等于生成了所有业务规则。若其他框架已经有成熟的契约生成与回归工具，同样要在这些条件下比较实际表现。

### 13.4 大量请求都在等下游

如果约束变成「并发等待多个远端服务，同时控制连接预算」，先按第 10 节核对入口是否允许请求重叠，再用真实目标驱动检查中间件、连接池、超时和取消。写明每进程的并发上限、下游配额以及是否允许部分结果。服务若主要消耗在 CPU 计算或数据库写锁上，换一个异步入口并没有直接改变这两个限制。

四种需求可以同时存在。一个团队也可能在内部系统已有用户和管理站点的前提下增加对外接口。此时若把它们拆成两个独立服务，就会额外出现身份传递、数据所有权和跨服务失败处理。先说明谁能修改余额、谁拥有事务和审计，再讨论是否需要第二个服务，才能把选型落实到可验证的边界上。

## 14. 小结与练习

80 组常规输入验证的是共享业务规则，17 个边界请求揭示的是请求链，六请求实验区分了请求内和请求间的并发，管理站点实验又把权限和数据维护纳入比较。一次试算返回相同余额，只回答了这四个问题中的第一个。

1. 让 Django 接受约定的 `application/*+json` 子类型，同时保持普通文本返回 415。增加一个大小写不同、带字符集参数的样本，再检查三套实现的响应。
2. 将三套实现中路径格式不正确、工单不存在的情况都改为 JSON，保留两种不同的错误标识。让测试同时核对状态、媒体类型与错误正文。
3. 把 `/wait` 的两个子等待从并发改成顺序执行，先预测哪一列峰值会改变，再运行 `slots.py`。不要把事件循环数当作进程数。
4. 在内存管理站点中加入一个真实业务模型的最小原型，定义两个不同的可见范围。分别检查列表、详情和写入操作，找出只控制列表时遗漏的访问路径。
