---
uid: 2026-12-31-0001
title: Python Web 服务部署：ASGI、Uvicorn、进程模型与生产环境配置
type: technique
domain: 后端
stack: python
topic: 工程化实践/Web 服务部署与进程管理
status: seed
created: 2026-12-31
updated: 2026-12-31
source:
  - "用户指派 Python Web 服务部署专题；依据下列规范、版本文档及实现，在 Linux 上用合成退款数据、独立进程和回环 HTTP 验证。"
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
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/concepts/asgi.md"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/concepts/event-loop.md"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/concepts/http-protocols.md"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/concepts/http2.md"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/concepts/lifespan.md"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/concepts/logging.md"
  - "https://github.com/django/asgiref/blob/7f375898586148cb964d10fc38a1e3c78815c23c/specs/asgi.rst"
  - "https://github.com/django/asgiref/blob/7f375898586148cb964d10fc38a1e3c78815c23c/specs/www.rst"
  - "https://github.com/django/asgiref/blob/7f375898586148cb964d10fc38a1e3c78815c23c/specs/lifespan.rst"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/deployment/concepts.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/deployment/server-workers.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/deployment/https.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/deployment/manually.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/advanced/behind-a-proxy.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/async.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/lifespan.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/requests.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/threadpool.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/middleware.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/starlette/routing.py"
  - "https://github.com/Kludex/starlette/blob/1.11.2/starlette/_utils.py"
  - "https://github.com/Kludex/starlette/blob/1.11.2/starlette/middleware/trustedhost.py"
  - "https://github.com/kubernetes/website/blob/206106c5948a76f27beeca13b91716e0de06ec89/content/en/docs/concepts/workloads/pods/pod-lifecycle.md"
  - "https://github.com/kubernetes/website/blob/206106c5948a76f27beeca13b91716e0de06ec89/content/en/docs/concepts/workloads/pods/probes.md"
  - "https://github.com/kubernetes/website/blob/206106c5948a76f27beeca13b91716e0de06ec89/content/en/docs/concepts/workloads/controllers/deployment.md"
  - "https://github.com/spring-projects/spring-boot/blob/v4.2.1/documentation/spring-boot-docs/src/docs/antora/modules/reference/pages/web/graceful-shutdown.adoc"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/uvicorn/workers.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/advanced/lifespan.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/handling-errors.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/fastapi/routing.py"
  - "https://github.com/Kludex/starlette/blob/1.11.2/starlette/datastructures.py"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/asyncio-task.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/asyncio-sync.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/asyncio-eventloop.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/contextlib.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/http.client.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/subprocess.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/os.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/signal.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/tempfile.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/time.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/contextvars.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/pathlib.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/concurrent.futures.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/multiprocessing.rst"
  - "https://github.com/kubernetes/website/blob/206106c5948a76f27beeca13b91716e0de06ec89/content/en/docs/concepts/configuration/manage-resources-containers.md"
  - "https://github.com/kubernetes/website/blob/206106c5948a76f27beeca13b91716e0de06ec89/content/en/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes.md"
  - "https://github.com/kubernetes/website/blob/206106c5948a76f27beeca13b91716e0de06ec89/content/en/docs/concepts/workloads/pods/pod-termination.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/fields.md"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/sys.rst"
  - "https://github.com/spring-projects/spring-boot/blob/v4.2.1/documentation/spring-boot-docs/src/docs/antora/modules/reference/pages/actuator/endpoints.adoc"
  - "https://github.com/python/cpython/blob/v3.13.15/Lib/http/client.py"
  - "https://github.com/Kludex/starlette/blob/1.11.2/starlette/middleware/errors.py"
  - "https://github.com/kubernetes/website/blob/206106c5948a76f27beeca13b91716e0de06ec89/content/en/docs/tasks/inject-data-application/define-command-argument-container.md"
  - "https://github.com/kubernetes/website/blob/206106c5948a76f27beeca13b91716e0de06ec89/content/en/docs/tasks/inject-data-application/define-environment-variable-container.md"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/venv.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/using/cmdline.rst"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/cli/pip_install.rst"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/deployment/docker.md"
related:
  - "[[Python Web 服务部署：ASGI、Uvicorn、进程模型与生产环境配置（面试题）]]"
  - "[[Python 工程化实践：虚拟环境、依赖管理、项目组织与 pytest]]"
  - "[[FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI]]"
  - "[[Python Web 框架对比：Flask、Django 与 FastAPI 的架构设计与技术选型]]"
  - "[[Python 异步编程与 asyncio]]"
  - "[[Python 并发模型：协程、线程、进程与选型]]"
  - "[[HTTP 协议核心机制]]"
  - "[[操作系统进程与内存管理]]"
tags:
  - domain/后端
  - stack/python
  - type/technique
  - status/seed
---

# Python Web 服务部署：ASGI、Uvicorn、进程模型与生产环境配置

退款试算服务发布新版本时，监控看到一条 `200`，调用方却说响应没有读完。另一条请求收到 `503`，按工单号查应用日志，根本找不到它。两条记录可以同时成立：服务器可能在进入应用之前拒绝请求，也可能在发出成功状态之后被迫关闭连接。

[[Python 工程化实践：虚拟环境、依赖管理、项目组织与 pytest]] 验证了安装包能否独立运行。本章把观察范围从安装包扩展到监听套接字、工作进程、请求任务和服务退出。仍用工单 17、可退 5,000 分、申请 3,000 分的只读试算作为对照，固定算式，改变请求到达和进程退出的时机。

## 1. 从监听端口到业务函数

用户访问 `https://desk.test/refund/cases/17/quote` 时，外部连接和 Python 进程接收的连接不一定是同一条。举例来说，入口代理可以终止 TLS、选择一个后端、剥掉 `/refund`，再通过一条复用的 HTTP 连接把 `/cases/17/quote` 送给 Uvicorn。客户端使用的 HTTP 版本也不必与代理到后端的一致。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 24
    nodeSpacing: 18
    padding: 10
    wrappingWidth: 130
---
flowchart TD
  A[调用方] --> B[入口代理]
  B --> C[后端监听套接字]
  C --> D[工作进程甲]
  C --> E[工作进程乙]
  D --> F[协议解析]
  F --> G[ASGI 请求任务]
  G --> H[路由与试算]
  classDef external fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef runtime fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef app fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,B external
  class C,D,E,F runtime
  class G,H app
```

图中只展开甲的处理路径。内置多进程模式下，父进程组织工作进程并传递套接字，工作进程接收连接、解析协议并调用应用。父进程不需要把每个 JSON 请求解码后再分发一次。单进程模式则没有这层内置多进程管理器。

这条路径上至少有四种不同的寿命。一个进程可以处理许多连接；一条 HTTP/1.1 长连接可以先后送来许多请求；每个请求各有自己的 ASGI 调用；一次调用又可以先发响应头，再分多次发送正文。把连接数、在途请求数、工作进程数和已发出的成功状态数当成同一个指标，会在后面的实验中得到相互矛盾的结论。

## 2. ASGI 规定应用与服务器怎样交接

### 2.1 一次调用，两个消息方向

ASGI 3.0 的应用是异步可调用对象，通常写作 `async def app(scope, receive, send)`。`scope` 描述本次调用的上下文；应用等待 `receive()` 取得事件，用 `await send(message)` 发出事件。HTTP 请求行、分块编码和套接字读写由服务器处理。框架在这些事件之上提供路由、请求体校验和响应对象。WSGI 与 ASGI 的入口差异见 [[Python Web 框架对比：Flask、Django 与 FastAPI 的架构设计与技术选型]]。

HTTP 的 scope 对应**一个请求**。同一长连接上的下一个请求会得到新的 scope；WebSocket 的 scope 则持续到该连接结束。HTTP scope 中的 `path` 是解码后的路径，`query_string` 单独以字节形式传递，`headers` 是可保留重复字段的字节对序列。若要区分前缀、编码和代理改写，还要看 `root_path`、可选的 `raw_path` 与入口日志。

请求体可能分成多个 `http.request` 事件，`more_body` 告诉应用是否还需继续读取。应用不应假定一次 `receive()` 就拿到了完整 JSON，也不能把 ASGI 消息边界当成 TCP 包边界。无需读取正文的路径可以不调用 `receive()`。响应侧先发送 `http.response.start`，再发送一个或多个 `http.response.body`；在不使用尾部字段的常规响应中，最后一条正文消息的 `more_body` 为假或缺省。

### 2.2 三个版本号分别读

本章实际读到 `asgi.version = 3.0`、`asgi.spec_version = 2.3`、`http_version = 1.1`。它们依次表示应用接口版本、服务器宣告支持的 HTTP 子规范版本和本次请求的 HTTP 版本。所查 ASGI HTTP 与 WebSocket 子规范文档为 2.5，不能用文档版本覆盖本次 scope 的声明。

例如，子规范 2.4 才加入向已关闭连接发送时应抛错的要求。Uvicorn 0.58.0 的 `h11_impl.py` 在已标记断开时可以直接从 `send()` 返回。另一个方向上，应用可能收到 `http.disconnect`。即使一次 `send()` 正常返回，也没有得到客户端已消费完整报文的证明。下面特意在客户端执行 `read()`，而非只看状态码。

Uvicorn 0.58.0 文档另列出基于 `zttp` 的实验性 HTTP/2 支持，使用 `--http zttp --http2`，需要相应依赖。本章固定 `--http h11` 与 `--loop asyncio`，所有网络实验均为 HTTP/1.1，不把当前连接计数和关闭行为外推到多路复用的流。

## 3. 一份可独立启动的试算应用

### 3.1 固定实验环境

使用 Linux、CPython 3.13.15，在空目录中建立虚拟环境。以下九个 Python 文件放在同一目录，命令均从这里运行。实验不依赖上一篇的源码、数据库或已构建的 wheel。服务只使用合成余额，不认证用户、不执行退款，探针只在本机回环运行。

```bash
python -m venv .venv
.venv/bin/python -m pip install fastapi==0.170.4 pydantic==2.14.4 starlette==1.11.2 uvicorn==0.58.0 h11==0.16.0 anyio==4.17.0
.venv/bin/python -m pip check
.venv/bin/python -m uvicorn --version
```

这里列的是实测关键版本，不是完整的传递依赖锁。实验使用 POSIX 进程组、`SIGTERM` 和 `SIGHUP`，不适用于原生 Windows 信号模型。

### 3.2 资源在启动时建立，故障由实验进程控制

**`desk.py`**

```python
import asyncio
import os
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field
from starlette.middleware.trustedhost import TrustedHostMiddleware

def flag(name):
    directory = os.getenv('LAB_DIR')
    return bool(directory) and (Path(directory) / name).is_file()

def record(event):
    print(f'@{os.getpid()} {event}', flush=True)

async def pause():
    if flag('hold'):
        record('holding')
        try:
            async with asyncio.timeout(20):
                while flag('hold'):
                    await asyncio.sleep(0.01)
        except asyncio.CancelledError:
            record('cancelled')
            raise
        record('released')

@asynccontextmanager
async def lifespan(app):
    balance = int(os.environ['REFUND_BALANCE'])
    if balance < 0 or flag('fail'):
        raise RuntimeError('invalid startup')
    record('start')
    try:
        yield {'book': {'balance': balance, 'count': 0},
               'local': 0, 'slot': asyncio.Semaphore(1)}
    finally:
        record('stop')

class Amount(BaseModel):
    model_config = ConfigDict(extra='forbid')
    cents: int = Field(strict=True, gt=0, le=100_000)

def create():
    app = FastAPI(lifespan=lifespan)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=['127.0.0.1', 'desk.test'])

    @app.get('/live')
    async def live():
        return {'live': True}

    @app.get('/ready')
    async def ready():
        if flag('down') or flag('drain'):
            raise HTTPException(503, 'not ready')
        return {'ready': True}

    @app.post('/cases/{case_id}/quote')
    async def quote(case_id: int, body: Amount, request: Request):
        if case_id != 17:
            raise HTTPException(404, 'not found')
        if flag('down'):
            raise HTTPException(503, 'ledger down')
        slot = request.state.slot
        if slot.locked():
            raise HTTPException(503, 'busy')
        async with slot:
            await pause()
            left = request.state.book['balance'] - body.cents
            if left < 0:
                raise HTTPException(409, 'over balance')
            return {'case_id': case_id, 'remaining': left}

    if os.getenv('LAB_DIR'):
        @app.get('/who')
        async def who(request: Request):
            s = request.scope
            state = s['state']
            state['local'] += 1
            state['book']['count'] += 1
            return {'pid': os.getpid(), 'local': state['local'],
                    'count': state['book']['count'], 'client': s['client'][0],
                    'url': str(request.url), 'root': s['root_path'],
                    'path': s['path'], 'asgi': s['asgi'], 'http': s['http_version']}
    return app
```

`create()` 负责装配应用，`lifespan()` 负责读取启动配置、建立这次运行的状态，并在退出时清理。若把 `REFUND_BALANCE` 设为负数，初始化会在 `yield` 前失败。真实服务可以在同一位置建立连接池或下游客户端；不能把每个进程启动一次的代码，当成整个集群只执行一次的迁移任务。

`book` 保存本进程的合成余额及观察计数；`slot` 代表只有一个并发名额的下游。业务只读余额，没有扣减。`slot.locked()` 与紧随其后的获取操作运行在同一事件循环，二者之间没有主动挂起点，本例在名额占用时直接拒绝。它既不是跨线程原子接口，也不是分布式锁。`async with` 使正常返回、业务异常和协程取消都能走释放路径。

`LAB_DIR` 是实验专用开关。测试父进程在独立临时目录中创建标记文件：`hold` 暂停已经进入的请求，`down` 模拟账本不可用，`drain` 表示不再希望收到新流量，`fail` 使随后初始化的进程失败。标记不来自请求参数。文件检查是同步操作，只用于本地演示；线上不能把轮询磁盘当成异步依赖，也不应暴露诊断路径、进程号或故障开关。未设置该变量时 `/who` 不注册。

### 3.3 模块路径、工厂和监听地址

仅保存 `desk.py` 就可以单独启动应用。确保 `LAB_DIR` 未设置，执行下列命令；端口 `0` 由系统分配，实际地址见启动日志。手工验证后用终端中断停止。

```bash
REFUND_BALANCE=5000 .venv/bin/python -m uvicorn desk:create --factory \
  --host 127.0.0.1 --port 0 --workers 1 --loop asyncio --http h11 \
  --lifespan on --no-proxy-headers --timeout-keep-alive 5 \
  --timeout-graceful-shutdown 15
```

`desk:create` 是可导入的模块与属性，不是文件系统路径。`--factory` 表示调用这个无参函数得到 ASGI 应用。如果模块导出的是已经构造好的 `app`，入口可写 `desk:app`，不加工厂开关。本次直连验证得到 `/ready` 为 200、`/who` 为 404，向 `/cases/17/quote` 提交 `{"cents":3000}` 收到 `{"case_id":17,"remaining":2000}`。

`127.0.0.1` 只在当前网络命名空间内监听回环；需要让其他容器或节点访问时，要根据网络拓扑选择可达的监听地址。`0.0.0.0` 表示绑定所有本地 IPv4 接口，不是给外部客户端使用的目标域名，也不提供访问控制。监听地址、允许的 HTTP Host 和允许解释转发头的对端是三份独立配置。

## 4. 让服务器事件和客户端结果互相印证

### 4.1 在应用边界观察消息

**`wire.py`**

```python
from desk import create as make_desk, pause, record

def create():
    app = make_desk()

    async def traced(scope, receive, send):
        async def incoming():
            msg = await receive()
            record('in ' + msg['type'])
            return msg

        async def outgoing(msg):
            await send(msg)
            record('out ' + msg['type'] + ' ' + str(msg.get('status', '-')))

        if scope['type'] == 'http':
            record('path ' + scope['path'])
            if scope['path'] == '/pieces':
                await outgoing({'type': 'http.response.start', 'status': 200,
                                'headers': [(b'content-length', b'2')]})
                await outgoing({'type': 'http.response.body',
                                'body': b'A', 'more_body': True})
                await pause()
                await outgoing({'type': 'http.response.body', 'body': b'B'})
                return
        await app(scope, incoming, outgoing)

    return traced
```

`wire:create` 只给实验使用。它保留原有 `receive` 和 `send` 调用的先后关系，不主动读掉请求体，也不把正文、凭证或完整请求头写进日志。`path` 在进入这个包装器时记录，`out` 在底层 `send` 返回后记录。两者都不能代替真实客户端的收包结果。

`/pieces` 是独立的协议实验分支，承诺发送两个字节，先写 `A`，等待后再写 `B`。它位于 FastAPI 之外，绕过内部包括 Host 检查在内的中间件，因而只能在这个回环实验中使用。这个分支把「状态已发出」和「正文已完整」分成两个可以控制的时点。

### 4.2 每次实验使用独立进程、端口和日志

**`lab.py`**

```python
import json
import os
import re
import signal
import subprocess
import sys
import time
from contextlib import closing, contextmanager
from http.client import HTTPConnection
from pathlib import Path
from tempfile import TemporaryDirectory

class Server:
    def __init__(self, directory, proc):
        self.dir = Path(directory)
        self.proc = proc

    def log(self):
        return (self.dir / 'server.log').read_text(errors='replace')

    def events(self):
        return re.findall(r'^@(\d+) (.+)$', self.log(), re.M)

    def wait(self, check, seconds=12):
        end = time.monotonic() + seconds
        while time.monotonic() < end:
            value = check()
            if value:
                return value
            if self.proc.poll() is not None:
                break
            time.sleep(0.02)
        raise RuntimeError(self.log()[-1500:])

    def connection(self):
        return HTTPConnection('127.0.0.1', self.port, timeout=10)

@contextmanager
def serve(*options, workers=1, balance='5000', expect_failure=False):
    with TemporaryDirectory() as d, open(Path(d) / 'server.log', 'w') as log:
        env = {k: v for k, v in os.environ.items() if not k.startswith('UVICORN_')}
        env.update(LAB_DIR=d, REFUND_BALANCE=balance)
        cmd = [sys.executable, '-m', 'uvicorn', 'wire:create', '--factory',
               '--host', '127.0.0.1', '--port', '0', '--workers', str(workers),
               '--loop', 'asyncio', '--http', 'h11', '--ws', 'none',
               '--lifespan', 'on', '--no-use-colors', '--no-access-log', *options]
        proc = subprocess.Popen(cmd, env=env, stdout=log, stderr=subprocess.STDOUT,
                                start_new_session=True)
        s = Server(d, proc)
        try:
            if expect_failure:
                proc.wait(timeout=10)
                assert 'Application startup failed' in s.log()
            else:
                match = s.wait(lambda: re.search(r'running on http://127\.0\.0\.1:(\d+)', s.log()))
                s.port = int(match[1])
                s.wait(lambda: s.log().count('Application startup complete') >= workers)
            yield s
        finally:
            if proc.poll() is None:
                proc.terminate()
                try:
                    proc.wait(timeout=12)
                except subprocess.TimeoutExpired:
                    os.killpg(proc.pid, signal.SIGKILL)
                    proc.wait()
                    raise

def request(c, path, data=None, headers=None):
    args = dict(headers or {})
    if data is not None:
        args['Content-Type'] = 'application/json'
    c.request('GET' if data is None else 'POST', path,
              None if data is None else json.dumps(data), args)
    r = c.getresponse()
    raw = r.read()
    body = json.loads(raw) if r.getheader('Content-Type') == 'application/json' else raw.decode()
    return r.status, body, r.getheader('Connection')

def call(s, *args, **kwargs):
    with closing(s.connection()) as c:
        return request(c, *args, **kwargs)

def quote(s, cents=3000):
    return call(s, '/cases/17/quote', {'cents': cents})
```

`serve()` 用当前解释器启动子进程，避免误用另一个环境中的同名命令。父进程把两条标准输出流汇到临时文件，解析本版启动日志中的实际端口，并等待预期数量的启动完成消息。日志格式是实验条件，不是稳定的服务发现接口。多进程时绑定端口的日志可能先于工作进程出现，启动完成日志也不代替业务就绪检查。

`call()` 每次打开并关闭一条连接，`request()` 则允许调用者持有同一条连接。两者都会读完整个响应。实验用 `time.monotonic()` 控制等待上限，先等事件出现，再触发下一步；退出时优先请求正常终止。独立进程组仅用于测试超时后的兜底清理，不是服务的正常停机流程。脚本中有断言，运行时不要开启 `-O`。

## 5. lifespan、请求状态与就绪信号

**`cycle.py`**

```python
from contextlib import closing
from lab import serve, quote, call, request

with serve() as s:
    print('quote', *quote(s)[:2])
    s.proc.terminate()
    s.proc.wait(8)
    for pid, event in s.events():
        print(event)

with serve(balance='-1', expect_failure=True) as s:
    print('failed', s.proc.returncode, [e for _, e in s.events()])

with serve() as s, closing(s.connection()) as c:
    for i in range(2):
        item = request(c, '/who')[1]
        if i == 0:
            sock = c.sock
            print('versions', item['asgi'], item['http'])
        assert c.sock is sock and sock is not None
        print('state', item['local'], item['count'])
    for marker in ('normal', 'down', 'drain', 'recovered'):
        p = s.dir / marker
        if marker in ('down', 'drain'):
            p.touch()
        print(marker, call(s, '/live')[0], call(s, '/ready')[0], quote(s)[0])
        p.unlink(missing_ok=True)
```

```bash
.venv/bin/python cycle.py
```

```text
quote 200 {'case_id': 17, 'remaining': 2000}
in lifespan.startup
start
out lifespan.startup.complete -
path /cases/17/quote
in http.request
out http.response.start 200
out http.response.body -
in lifespan.shutdown
stop
out lifespan.shutdown.complete -
failed 3 ['in lifespan.startup', 'out lifespan.startup.failed -']
versions {'version': '3.0', 'spec_version': '2.3'} 1.1
state 1 1
state 1 2
normal 200 200 200
down 200 503 503
drain 200 503 200
recovered 200 200 200
```

### 5.1 启动失败与尚未就绪

第一行是客户端收到的结果，其后是进程停止后回读的事件顺序。服务器发送 `lifespan.startup`，应用进入上下文，框架发出 `lifespan.startup.complete`。试算处理完成后，终止信号引发 `lifespan.shutdown`，上下文退出，最后报告 `lifespan.shutdown.complete`。

负余额组只有启动与启动失败两条协议记录，单进程退出码为 3。ASGI lifespan 2.0 为兼容不支持该协议的应用，区分「调用时直接抛出异常」与显式 `lifespan.startup.failed`。Uvicorn 的 `auto` 对前一种情况可能按不支持处理；`on` 会把协议执行错误也当作失败。这里 Starlette 将上下文初始化异常转换成了显式失败，不能指望 `auto` 会让它继续服务。`off` 跳过生命周期，对依赖初始化状态的应用也就失去了资源来源。

FastAPI 0.170.4 还提供 `Depends(..., scope='lifespan')`。这里选用仍受支持的 `lifespan` 上下文形式，是为了直接观测 `scope['state']`。旧的 `on_event` 启停装饰器在该版文档中已标记弃用。Uvicorn 的 lifespan 与请求处理是兄弟任务，在启动任务内设置 `ContextVar` 不能当成向所有请求发布资源的通用办法。

### 5.2 为什么两次都是 1，却又从 1 变成了 2

`cycle.py` 验证两次 `/who` 使用同一个客户端套接字。每次写 `state['local'] += 1` 都把当前请求字典中原本为零的键重新绑定到 1，所以两次都是 1；`state['book']['count'] += 1` 改的是浅复制后仍共享的内层对象，所以得到 1、2。可以从 `h11_impl.py` 建立请求 scope 时的 `self.app_state.copy()` 找到对应实现。

这是同一工作进程里的现象。把连接池句柄放进状态能让本进程的请求复用这个池，但不会替每个请求分配独立事务，也不会让另一个进程获得同一个池。示例计数器只做诊断，不能拿来分配业务操作号。

### 5.3 什么叫「还活着，但不再接单」

最后四行依次是 `/live`、`/ready`、试算的状态码。`down` 时，进程能回答探针，但无法读取账本；`drain` 时，它希望被移出流量池，仍能处理已经抵达的试算。删除标记后恢复。这不是 Kubernetes 的实测，而是把应用希望传递给调度系统的信号单独验证出来。

`/ready` 返回 503 只是一条应答，不能自己阻止下一个客户端直连。流量组件要读取状态、更新目标集合，已经建立的长连接还可能继续携带请求。反过来，若把共享账本的临时故障等同于进程死锁，所有副本都可能因同一个外部故障而被反复重启。

## 6. 进程、事件循环和线程的职责

Uvicorn 内置多进程管理器在父进程绑定地址，用 `multiprocessing.get_context('spawn')` 创建子进程并传递套接字。子进程重新导入应用，建立自己的事件循环和运行资源。这是 Uvicorn 0.58.0 的实现选择，不能把其他服务器的预分叉模型或 Python 在某个平台的默认启动方式直接套过来。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 26
    nodeSpacing: 16
    padding: 10
    wrappingWidth: 116
---
flowchart TD
  A[父进程] --> B[共享监听入口]
  B --> C[甲的事件循环]
  B --> D[乙的事件循环]
  C --> E[甲的启动状态]
  D --> F[乙的启动状态]
  E --> G[甲的一个名额]
  F --> H[乙的一个名额]
  classDef external fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef runtime fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef app fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,B external
  class C,D runtime
  class E,F,G,H app
```

两个进程共享监听入口，已接收连接上的请求仍由接收它的进程处理。事件循环可以在一个协程等待时调度其他协程；不会因为端点声明为 `async def` 就把其中的阻塞代码自动迁走。FastAPI 直接调度的普通同步端点等可走线程池。Starlette 1.11.2 文档给出的默认 AnyIO 线程限制为 40 个令牌，同步依赖等也会消耗令牌。它不是全站并发上限，更不是数据库池大小。参见 [[Python 异步编程与 asyncio]] 和 [[Python 并发模型：协程、线程、进程与选型]]。

`--workers` 未指定时可受 `WEB_CONCURRENCY` 影响，缺省为 1。开发期 `--reload` 观察文件变化，部署时的多进程管理关注工作进程的生存和更替。设置文档把这两种模式列为互斥；此版 `Config` 对启用重载且进程数大于 1 的组合会记录警告并忽略 worker 设置。程序化使用重载或多进程时，传入可重新导入的应用字符串，并把启动语句放在 `if __name__ == '__main__':` 保护下。

## 7. 在两个工作进程中验证资源隔离与替换

**`workers.py`**

```python
import signal
from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack
from lab import serve, request, call

def pinned(s, stack):
    seen = {}
    for _ in range(100):
        c = s.connection()
        stack.callback(c.close)
        r = request(c, '/who')[1]
        pid = r['pid']
        if pid not in seen:
            assert r['count'] == 1
            seen[pid] = c
        else:
            c.close()
        if len(seen) == 2:
            return seen
    raise RuntimeError('did not reach both workers')

def ids(s, label):
    return {int(pid) for pid, event in s.events() if event == label}

with serve('--timeout-keep-alive', '20', workers=2) as s:
    with ExitStack() as stack:
        seen = pinned(s, stack)
        for pid, conn in seen.items():
            pair = [request(conn, '/who')[1] for _ in range(2)]
            assert all(r['pid'] == pid and r['local'] == 1 for r in pair)
            assert pair[1]['count'] == pair[0]['count'] + 1
        print('pinned', len(seen), 'parent serves', s.proc.pid in seen)
        with ThreadPoolExecutor(2) as pool:
            hold = s.dir / 'hold'
            hold.touch()
            jobs = [pool.submit(request, c, '/cases/17/quote', {'cents': 3000})
                    for c in seen.values()]
            try:
                s.wait(lambda: ids(s, 'holding') == set(seen), 5)
            finally:
                hold.unlink()
            print('two slots', [j.result()[0] for j in jobs])
    old = set(seen)
    assert ids(s, 'start') == old
    s.proc.send_signal(signal.SIGHUP)
    s.wait(lambda: ids(s, 'stop') == old)
    new = ids(s, 'start') - old
    assert len(new) == 2 and call(s, '/who')[1]['pid'] in new
    print('rotation', [e for _, e in s.events() if e in ('start', 'stop')])
    (s.dir / 'fail').touch()
    s.proc.send_signal(signal.SIGHUP)
    s.wait(lambda: 'aborting the restart' in s.log())
    print('failed replacement', ids(s, 'stop') == old, call(s, '/who')[1]['pid'] in new)
    s.proc.terminate()
    s.proc.wait(10)
    print('lifecycle', len(ids(s, 'start')), len(ids(s, 'stop')))
```

```bash
.venv/bin/python workers.py
```

```text
pinned 2 parent serves False
two slots [200, 200]
rotation ['start', 'start', 'start', 'stop', 'start', 'stop']
failed replacement True True
lifecycle 4 4
```

`pinned()` 不假设连接会严格轮询。它反复建立新连接，用 `/who` 返回的 PID 确认落点，为两个工作进程各保留一条。若在上限内没有观察到两个进程，实验明确失败，而不把「本次只命中一个」解释成另一个没有启动。各进程的首次计数都是 1；对已保留连接继续请求时，PID 不变，嵌套计数逐次增加。

两个线程各占一条已确认落点的连接，分别提交试算。脚本等到两个不同 PID 都记录 `holding` 才解除阻塞，两份结果均为 200。每个进程都只允许一个请求持有 `slot`，整个服务此时却同时持有两个。这比单看最终成功数更有说服力：两个串行完成的请求同样会返回两个 200。

### 7.1 成功轮换时会短暂多出一个进程

第一次向父进程发送 `SIGHUP` 后，按时间排列的生命周期记录为 `start start start stop start stop`。前两个是原进程，后面每次先建立新进程，再退出一个旧进程。这里 `start` 是应用进入生命周期的标记，不是服务器已经可接收连接的证明。核对 `Multiprocess.restart_all()` 可以看到，管理器还会等待新进程报告 `server.started`，之后才终止相应旧进程。

第二次轮换前创建 `fail`，新进程在初始化阶段失败。日志出现终止本次替换的提示，已在服务的那一组仍能回答请求。本次成功进入生命周期的四个 PID 最终各有一次清理记录。这个结果只覆盖**本轮第一个替代进程启动失败**，不证明已经替换了一半时会把新旧进程整体回滚，也没有证明整个轮换期间每个请求都成功。

### 7.2 管理器的健康检查不是 HTTP 探针

本版工作进程中有专门回应管道消息的线程。常规生存检查关心能否在 `--timeout-worker-healthcheck` 内收到答复，轮换等待还检查返回的启动标志。两者都没有请求 `/ready`，更没有执行一笔试算。即使事件循环卡在一次阻塞等待中，另一个线程仍可能回答；反过来，启动阶段明显失败也不等于普通运行中途崩溃，源码对 `STARTUP_FAILURE` 有单独分支。

## 8. 连接上限、业务名额和排队位置

当一个客户端收到 503，先查发生拒绝的位置。内核接收队列、Uvicorn 的请求准入和应用自己的下游并发控制处理的是不同对象。

**`gates.py`**

```python
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from lab import call, quote, request, serve

for limit in (1, 2, 3):
    with serve('--limit-concurrency', str(limit), '--timeout-keep-alive', '15') as s:
        with closing(s.connection()) as c:
            first = request(c, '/live')[0]
            status, body, end = quote(s)
            reached = any(e == 'path /cases/17/quote' for _, e in s.events())
            print('limit', limit, first, status, reached, end)
            if status == 503:
                assert body == 'Service Unavailable'

with serve() as s, ThreadPoolExecutor(1) as pool:
    hold = s.dir / 'hold'
    hold.touch()
    first = pool.submit(quote, s)
    try:
        s.wait(lambda: ' holding' in s.log())
        print('second', *quote(s)[:2], 'live', call(s, '/live')[0])
    finally:
        hold.unlink()
    print('first', *first.result()[:2])
    print('next', quote(s)[0])
```

```bash
.venv/bin/python gates.py
```

```text
limit 1 503 503 False close
limit 2 200 503 False close
limit 3 200 200 True None
second 503 {'detail': 'busy'} live 200
first 200 {'case_id': 17, 'remaining': 2000}
next 200
```

### 8.1 为什么限制设成 1，第一次请求也可能失败

前三行依次为配置值、第一条连接的 `/live` 状态、另一条连接的试算状态、试算是否进入包装器、试算响应的 `Connection` 头。第一条成功连接保持打开，但此时已经读完响应，不再执行试算。

`h11_impl.py` 在 `connection_made()` 中把当前连接加入集合。解析出请求头后，若 `len(connections) >= limit` **或** `len(tasks) >= limit`，就选择内置的 `service_unavailable`，而不是用户应用。于是本次出现三个边界：

- 设为 1 时，第一条连接自己已使计数达到 1。每个新连接上的请求都收到 503，即使没有其他业务请求。
- 设为 2 时，第一条成功并保持空闲；第二条加入后达到 2。试算被拒绝，日志中没有相应的应用入口事件。
- 设为 3 时，这两条连接本身没有触到门槛，试算正常返回。

内置拒绝使用纯文本 `Service Unavailable` 和 `Connection: close`。这是固定版本、HTTP 实现与连接顺序的观察，不是一个普遍的「配置值减一」吞吐公式。并发连接可能在请求头完整之前就到达，任务和连接也不总是一一对应。`--backlog` 约束的是交给 `listen()` 的等待接收队列，不能把已经被 HTTP 层拒绝的试算放回队列重试。

### 8.2 应用拒绝为什么还能回答存活检查

后半段没有设置服务器并发上限。先把一笔试算停在 `holding`，另一笔到达 `slot` 后收到 JSON `{"detail":"busy"}`。同一时段 `/live` 正常，第一笔释放后后续请求也正常。这一次请求确实进入应用，受限的是某种工作，不是整个服务的连接数。

如果应用改成等待名额，等待者也会占用任务和连接，需要另外限制队列长度、等待时长和取消后的清理。Uvicorn 的读写流量控制可以在缓冲过高时暂停读取或等待传输缓冲下降，但不为每个下游定义超时，也不替应用限制完整业务报文大小。协议层行为与业务层容量不能互相替代。

## 9. 区分连接空闲、请求期限和进程回收

**`idle.py`**

```python
import time
from contextlib import closing
from lab import serve

with serve('--timeout-keep-alive', '1') as s, closing(s.connection()) as c:
    hold = s.dir / 'hold'
    hold.touch()
    c.request('POST', '/cases/17/quote', b'{"cents":3000}',
              {'Content-Type': 'application/json'})
    s.wait(lambda: ' holding' in s.log())
    time.sleep(1.4)
    hold.unlink()
    r = c.getresponse()
    print('active', r.status, r.read())
    assert c.sock is not None
    print('idle EOF', c.sock.recv(1) == b'')
```

```bash
.venv/bin/python idle.py
```

```text
active 200 b'{"case_id":17,"remaining":2000}'
idle EOF True
```

服务器设置 `--timeout-keep-alive 1`。客户端等到请求已进入业务等待，再多等 1.4 秒才放行。结果仍为 200。随后让同一条连接保持空闲，不发送下一笔请求，直接从原套接字读到 EOF。选择观察旧套接字，是因为某些客户端在下一次调用时可以重新建立连接，让使用者误以为原连接一直可用。

在这条 h11 路径上，响应完成后才安排空闲计时器，新请求到来会撤销它。它不限制账本查询执行多久。示例另用 `asyncio.timeout(20)` 给实验等待设置安全上限，并把客户端阻塞操作超时设为 10 秒。两者是防止实验失控的独立保护，不是让实际下游业务可以用满 20 秒的预算。若上游只愿意等待 2 秒，还要给排队、外部调用、序列化和网络返回分配能容纳在该期限内的时间。

版本设置中另有 `--limit-connection-max-age`，用于让较老的连接在后续请求完成时退出，具有最多约 10% 的提前抖动；`--limit-max-requests` 和对应的 jitter 控制进程处理一定数量请求后的退出。后者需要配合能补充实例的管理者。它们都不是单笔请求超时，更不保证在精确的第 N 笔之后没有其他在途请求。

## 10. 反向代理如何改变应用看到的 URL

设代理保留外部 `Host: desk.test`，外部路径带 `/refund`，转到后端时已经剥掉该段。后端通过 `--root-path /refund` 获知公共前缀。本节用本机客户端直接构造代理转给后端的报文，地址链使用示例地址。没有运行真实代理或 TLS 握手。

**`forward.py`**

```python
from contextlib import closing
from lab import call, serve

headers = {'Host': 'desk.test', 'X-Forwarded-Host': 'ignored.test',
           'X-Forwarded-Proto': 'https',
           'X-Forwarded-For': '192.0.2.1, 203.0.113.9, 10.0.0.8'}
for trust in ('10.0.0.8', '127.0.0.1', '127.0.0.1,10.0.0.8'):
    with serve('--proxy-headers', '--forwarded-allow-ips', trust,
               '--root-path', '/refund') as s:
        d = call(s, '/who?q=1', headers=headers)[1]
        print(trust, d['client'], d['url'])
        if ',' in trust:
            print('scope', d['root'], d['path'])
            print('double', call(s, '/refund/who', headers=headers)[0])
            print('host', call(s, '/who', headers={**headers, 'Host': 'other.test'})[0])
            with closing(s.connection()) as c:
                c.request('GET', '/who/', headers=headers)
                r = c.getresponse()
                print('redirect', r.status, r.getheader('Location'))
                r.read()
```

```bash
.venv/bin/python forward.py
```

```text
10.0.0.8 127.0.0.1 http://desk.test/refund/who?q=1
127.0.0.1 10.0.0.8 https://desk.test/refund/who?q=1
127.0.0.1,10.0.0.8 203.0.113.9 https://desk.test/refund/who?q=1
scope /refund /refund/who
double 404
host 400
redirect 307 https://desk.test/refund/who
```

### 10.1 谁可以描述原始客户端

第一列是信任名单，第二列是应用看到的客户端，第三列是应用重建的 URL。实际 TCP 对端始终是 `127.0.0.1`。第一组不信任这个对端，所以应用仍看到回环地址和 `http`。第二组信任直连对端，但地址链最右端的 `10.0.0.8` 不在名单中，查找到这里就停止。第三组把这一级代理也纳入信任范围，才继续向左读到 `203.0.113.9`。

Uvicorn 的 `ProxyHeadersMiddleware` 对可信对端解释 `X-Forwarded-Proto` 和 `X-Forwarded-For`。在本版有限名单路径上，它从右向左查找第一个不受信的条目。这个结果只描述配置下得到的网络来源，不是登录身份。示例中的地址链完全由实验客户端构造，恰好说明若边界代理不清理或按约定重建这些头，应用就没有可靠的事实基础。

`--proxy-headers` 默认启用，未另行配置时此版默认信任 IPv4 和 IPv6 回环；显式 `--no-proxy-headers` 可关闭处理。`--forwarded-allow-ips` 针对的是谁有资格报告转发信息，不等于公网客户端白名单。设置通配信任会扩大可改变请求上下文的范围，不能把能直连后端的任意请求者都当作代理。

### 10.2 Host、路径前缀和重定向分开验证

FastAPI 的代理说明列出常见的 `X-Forwarded-Host`。但本版 Uvicorn 代理中间件并不据此重写 `Host`，Starlette 的 URL 构造使用实际的 Host 字段。本次故意让两个值不同，结果保留 `desk.test`。把实际 Host 改成 `other.test`，应用的 `TrustedHostMiddleware` 返回 400。转发头来源检查不能替代 Host 校验。

收到 `/who` 时，h11 实现将配置的前缀与路径拼成 `/refund/who`，同时把 `/refund` 放入 `root_path`。Starlette 路由匹配时移除对应前缀。若代理并未剥离前缀，后端实际收到 `/refund/who`，在当前配置下会多出一层前缀，返回 404。给 `/who/` 发送请求则得到 307，`Location` 同时包含正确的 `https`、Host 和唯一的 `/refund`。这比只检查一个普通 200 更容易发现公网 URL 重建错误。

## 11. 终止信号到达后，请求还有多少时间

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 22
    nodeSpacing: 14
    padding: 10
    wrappingWidth: 116
---
flowchart TD
  A[收到终止信号] --> B[可选退场窗口]
  B --> C[停止接收新连接]
  C --> D[等待在途任务]
  D --> E[按期完成]
  D --> F[超时请求取消]
  E --> G[清理应用资源]
  F --> G
  G --> H[进程退出]
  classDef external fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef runtime fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef app fill:#fef3c7,stroke:#b45309,color:#78350f
  class A external
  class B,C,D,F,H runtime
  class E,G app
```

图示的是本版单进程正常处理一次终止信号的路径，不包括强制杀死。`Server.shutdown()` 在可选退场阶段之后关闭监听，对已有连接请求关闭，然后在 `timeout_graceful_shutdown` 约束下等待连接和任务。超过期限时向任务发出取消请求，随后进入 lifespan 清理。在普通的 asyncio 协程中，取消通常在可挂起点以 `CancelledError` 体现。取消请求发出不表示任意代码已停止，更不能撤销已提交的远端操作。

`--timeout-lame-duck` 和 `--timeout-graceful-shutdown` 约束的是不同阶段。前者本版默认 0，若配置为正数，退场期还会接收请求，HTTP/1.1 后续响应会提示关闭连接。后者在本版默认未指定有限秒数，其计时范围不包括之前的退场期，也没有包住其后的整个应用清理。把它直接当成进程退出总时长会低估外层需要预留的时间。

## 12. 同一次取消，为什么有时是 500，有时仍是 200

**`stop.py`**

```python
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from http.client import IncompleteRead
from lab import serve, call, quote

def pieces(s):
    with closing(s.connection()) as c:
        c.request('GET', '/pieces')
        r = c.getresponse()
        try:
            return r.status, r.read()
        except IncompleteRead as exc:
            return r.status, ('incomplete', exc.partial, exc.expected)

def drain(path, release):
    grace = '4' if release else '1'
    with serve('--timeout-graceful-shutdown', grace) as s, ThreadPoolExecutor(1) as pool:
        hold = s.dir / 'hold'
        hold.touch()
        if path == 'quote':
            reply = pool.submit(quote, s)
        else:
            reply = pool.submit(pieces, s)
        s.wait(lambda: ' holding' in s.log())
        s.proc.terminate()
        if release:
            s.wait(lambda: 'Waiting for connections to close' in s.log())
            hold.unlink()
        s.proc.wait(9)
        status, body = reply.result()[:2]
        marks = [e for _, e in s.events() if e in ('released', 'cancelled', 'stop')]
        start = [e.split()[-1] for _, e in s.events() if 'response.start' in e]
        print(path, grace, status, body, 'app-start', start, marks)

for name in ('quote', 'pieces'):
    for complete in (True, False):
        drain(name, complete)

with serve('--timeout-lame-duck', '2', '--timeout-graceful-shutdown', '2') as s:
    (s.dir / 'drain').touch()
    s.proc.terminate()
    s.wait(lambda: 'Lame duck for' in s.log())
    print('retiring', call(s, '/ready')[0], *quote(s))
    s.proc.wait(8)
    print('stopped', any(e == 'stop' for _, e in s.events()))
```

```bash
.venv/bin/python stop.py
```

```text
quote 4 200 {'case_id': 17, 'remaining': 2000} app-start ['200'] ['released', 'stop']
quote 1 500 Internal Server Error app-start [] ['cancelled', 'stop']
pieces 4 200 b'AB' app-start ['200'] ['released', 'stop']
pieces 1 200 ('incomplete', b'A', 1) app-start ['200'] ['cancelled', 'stop']
retiring 503 200 {'case_id': 17, 'remaining': 2000} close
stopped True
```

前四行依次为请求种类、优雅等待配置秒数、客户端状态、读取结果、应用包装器观察到的响应启动状态、业务和清理标记。这里同时改变了是否放行和等待预算，目的在于制造四条确定路径，不是测量 1 秒与 4 秒的性能差异。

**响应开始之前。** `quote` 组先进入 `holding`，再发终止信号。主动放行组等到服务器已经在等待连接关闭时才放行，客户端仍得到完整试算。未放行组触发超时，用户应用尚未发出响应头，`app-start` 为空。h11 的 `run_asgi()` 捕获异常后在应用包装器外发送 500，因此客户端看到 `Internal Server Error`，包装器却没有记录到这条 500。

**响应开始之后。** `pieces` 组先发送 200 和一个字节 `A`，再进入等待。正常放行得到 `AB`；被取消时服务器关闭传输，不能在同一条已经开始的响应上改发 500。客户端先读到 200，随后无参数 `read()` 对照 `Content-Length: 2` 发现还缺 1 个字节，抛出 `IncompleteRead`，其中 `partial` 为 `b'A'`。本例使用固定长度，不能假定所有传输方式和客户端都抛出同名异常。

**仍有流量抵达时。** 最后两行把应用置于 `drain`，并在服务器已经进入两秒退场窗口后发出新请求。此时就绪检查为 503，直连试算却成功且返回 `Connection: close`。标记文件控制应用就绪状态，Uvicorn 参数控制连接退场；启动其中任何一个，都不会替代另一个。

这也解释了为什么只统计状态码会漏掉部分发布故障。需要把入口访问记录、应用是否开始发送、正文是否完整、调用方是否确认以及业务状态分开看。试算可再次读取，真实的扣款或预留请求若在响应中途断开，要按操作号核对已提交事实，不能因缺少响应而推断业务失败。

## 13. 将进程配置放进部署环境

### 13.1 选择进程的管理者

在一台主机上，内置 `--workers` 可以让多个工作进程共享监听入口；父进程本身仍需要由外部服务管理器负责开机启动、异常退出后的恢复和日志收集。在编排平台上，若按容器副本扩缩，单容器一个工作进程能让探针、内存预算与替换单位对应。若容器内再开多个进程，单次 HTTP 探测通常只命中其中一个，不能由此推断每个工作进程都能正常访问依赖。

这里有一处版本资料差异。Uvicorn 0.58.0 的部署页开头及部分示例还使用 Gunicorn 的 `uvicorn.workers.UvicornWorker`；同一页的弃用说明和 `uvicorn/workers.py` 已明确标记内置模块弃用，指向独立的 `uvicorn-worker` 包。该页还指出 Gunicorn 的参数集合与 Uvicorn CLI 不同。本章实测的是 Uvicorn 内置管理器，未运行 Gunicorn，不能把这里的命令行参数、健康检查和轮换顺序直接移植过去。

### 13.2 配置来源和容量账本

Uvicorn 的 CLI 参数和显式程序参数优先于相应的环境设置。使用命令行时可以用 `UVICORN_` 前缀提供服务器选项；`--env-file` 面向 ASGI 应用配置，不是给该文件中的 `UVICORN_*` 选项再做一轮服务器参数解析。这里的 `REFUND_BALANCE` 代表应用自己的配置。判断配置是否生效，除了看启动命令，还要看实际监听地址、工作进程数和返回结果。

假设有 3 个副本，每个副本 2 个工作进程，每个进程的数据库池最多同时占用 8 条连接，另允许临时增加 2 条。若所有池都达到上限，仅这项业务的理论需求就是 `3 × 2 × (8 + 2) = 60`。这是一份假设预算，示例服务没有建立数据库连接池。如果三个父进程各自都暂时多启动一个替代进程，按同样假设可达 `3 × 3 × 10 = 90`。若平台还并行创建新副本、旧副本尚未退出，要按实际同时存活的进程重算，不能把 90 当成通用上限。

同样的乘法适用于每进程独立创建的缓存、客户端连接池和大模型副本。它不能直接预测物理内存或吞吐：共享页、延迟分配、CPU 配额、内存限制和下游等待都会改变结果。先列出每个进程的资源，再在目标配额下观察延迟分位数、排队、拒绝、取消和内存峰值。有关进程地址空间和共享资源，参见 [[操作系统进程与内存管理]]。

### 13.3 一段与应用行为匹配的 Pod 配置

以下是 Kubernetes Pod 的 `spec` 片段，只说明参数和探针如何配合，不是可直接发布的清单。镜像名是占位符，假定镜像已经安装 `desk` 及依赖。本例不设置 `LAB_DIR`，不加载 `wire`，不依赖转发头；`desk.test` 是演示用 Host。集群网络策略、身份认证、TLS、实际账本检查和资源配额未在本机实验中实现。

```yaml
terminationGracePeriodSeconds: 30
containers:
  - name: quote
    image: registry.example.invalid/quote:example
    command: ["python", "-m", "uvicorn"]
    args: ["desk:create", "--factory", "--host", "0.0.0.0", "--port", "8000",
           "--workers", "1", "--loop", "asyncio", "--http", "h11",
           "--lifespan", "on", "--no-proxy-headers",
           "--timeout-lame-duck", "2", "--timeout-graceful-shutdown", "15"]
    env:
      - name: REFUND_BALANCE
        value: "5000"
    startupProbe:
      httpGet:
        path: /live
        port: 8000
        httpHeaders: [{name: Host, value: desk.test}]
      periodSeconds: 2
      failureThreshold: 30
    livenessProbe:
      httpGet:
        path: /live
        port: 8000
        httpHeaders: [{name: Host, value: desk.test}]
      periodSeconds: 10
      failureThreshold: 3
    readinessProbe:
      httpGet:
        path: /ready
        port: 8000
        httpHeaders: [{name: Host, value: desk.test}]
      periodSeconds: 3
      failureThreshold: 2
```

`startupProbe` 成功前，平台暂不执行常规存活和就绪探测。持续的存活失败触发终止并按重启策略处理；就绪失败影响服务流量选择，不会仅凭这一项就重启容器。HTTP 探针按状态判断，200 到 399 属成功区间，重定向另有处理规则。探针使用明确的直达路径，不让登录跳转或统一错误页冒充健康。显式给出 Host 是因为 kubelet 通常连接 Pod IP，而应用的允许列表并没有任意 Pod IP。无实验开关时这份演示应用只检查已启动的本地服务，不会自动感知外部账本故障。

删除 Pod 时，终止宽限期、容器停止流程和控制面更新 EndpointSlice 的动作需要一起考虑。若配置 `preStop`，其耗时也占用终止宽限期。示例的 30 秒扣掉 2 秒退场和最多 15 秒的任务等待，名义上只余 13 秒给其他步骤，包括信号传递、调度和清理，并不保证 13 秒一定够用。超过平台强制终止边界后，应用不能再保证 `finally` 会运行。这里的秒数用于演示预算关系，不是从生产流量测出的设定。

## 14. 发布验收、故障归因与双栈对照

### 14.1 对齐三处证据

本次直连启动时分开捕获两个输出流，启动和停机消息写入标准错误流，访问行写入标准输出流。Uvicorn 的 Server Behavior 页面把默认日志输出概括为 stdout；本版 Logging 页和 `config.py` 则分别为默认服务处理器、访问处理器配置了 stderr、stdout，和本机观察一致。`uvicorn.error` 名字中有 error，但也承载正常启停消息。`lab.py` 为方便按时间查看才主动合并两条流并关闭访问日志。

生产环境排查一笔失败时，先按请求标识和版本关联入口、进程与客户端记录，再看时间关系。若收到纯文本 503，进程记录 `Exceeded concurrency limit`，应用没有对应入口事件，可沿协议层的连接和任务计数排查。若应用记录了试算并返回 `busy`，应检查实际资源占用和持有时间。若客户端拿到 200 但正文短缺，要对齐进程终止、代理超时、传输中断与应用异常。仅有某个状态码或某份缺失的日志，均不足以唯一定位原因。

### 14.2 发布和回退的判据

把同一构建产物放入新运行环境，先核对启动配置和实际副本数，再经外部入口验证一次成功试算、一次余额不足、一次错误参数以及一次重定向。替换期间同时跟踪就绪实例、旧进程退出、连接池余量、响应完整性与尾延迟。若新版本出现持续错误或超出事先约定的延迟与容量预算，暂停扩展并核对旧版本能否兼容当前配置和数据，再恢复已验过的产物。Deployment 回退针对工作负载版本，不会替应用撤销已提交的账务事实。

Spring Boot 4.2.1 的文档将嵌入式 Jetty、Reactor Netty 和 Tomcat 的优雅停止放在应用上下文关闭过程中，`spring.lifecycle.timeout-per-shutdown-phase` 按关闭阶段设置期限。Actuator 可提供 `/actuator/health/liveness` 和 `/actuator/health/readiness`。这些职责可以和本章对照，但关闭阶段、工作进程与事件循环不是一一对应的抽象。若管理端口与业务端口分离，也需要验证业务端口本身能否接收请求。此处是文档对照，未运行 Java 服务或 Kubernetes 集群。

### 14.3 练习

在 `gates.py` 的限制值为 2 时，把第二笔请求改为在刚才的 `c` 上调用 `request()`，比较它与新建连接的结果。随后在 `workers.py` 中记录两代进程实际存活区间，区分进入 lifespan、服务器启动完成和第一次成功试算这三个时点。最后给自己的客户端补一条响应完整性断言，使 `stop.py` 中「状态为 200 但只读到 A」的路径不能计入成功试算。
