---
uid: 2026-12-15-0007
title: HTTP 协议核心机制
type: concept
domain: 架构与基础设施
stack: network
topic: 网络/HTTP
status: seed
created: 2026-12-15
updated: 2026-12-15
source:
  - 用户指派：《面试准备自检清单》阶段一 P0「HTTP：1.1 / 2 / 3 演进、状态码、缓存、keep-alive、TLS 握手」；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
  - https://www.rfc-editor.org/rfc/rfc9110.html
  - https://www.rfc-editor.org/rfc/rfc9111.html
  - https://www.rfc-editor.org/rfc/rfc9112.html
  - https://www.rfc-editor.org/rfc/rfc9113.html
  - https://www.rfc-editor.org/rfc/rfc9114.html
  - https://www.rfc-editor.org/rfc/rfc8446.html
  - https://www.rfc-editor.org/rfc/rfc9000.html
  - https://www.rfc-editor.org/rfc/rfc9001.html
  - https://www.rfc-editor.org/rfc/rfc5789.html
  - https://www.rfc-editor.org/rfc/rfc5861.html
  - https://www.rfc-editor.org/rfc/rfc6585.html
  - https://www.rfc-editor.org/rfc/rfc7541.html
  - https://www.rfc-editor.org/rfc/rfc8470.html
related:
  - "[[HTTP 协议核心机制（面试题）]]"
  - "[[TCP 协议核心机制]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/架构与基础设施
  - stack/network
  - type/concept
  - status/seed
---

# HTTP 协议核心机制

## 1 HTTP 的定位与无状态语义

### 1.1 语义与传输映射分离

HTTP 是应用层的请求-响应协议。它定义了一套**语义**——请求方法、状态码、头部字段、缓存规则、条件请求、内容协商——这套语义与具体的报文格式、传输方式相互独立。2022 年发布的 HTTP 核心规范把这套分层写得很清楚：

- **RFC 9110（STD 97）HTTP Semantics**：定义方法、状态码、字段语义、URI 与缓存相关的通用规则。
- **RFC 9111（STD 98）HTTP Caching**：定义缓存如何存储、复用、验证与失效响应。
- **RFC 9112（STD 99）HTTP/1.1**：定义 HTTP/1.1 的文本报文格式与连接管理。
- **RFC 9113 HTTP/2**、**RFC 9114 HTTP/3**：分别定义同一套语义在 HTTP/2 帧层、QUIC 之上的映射。

这一分离带来了一个重要的理解方式：**HTTP/2 与 HTTP/3 不是新的"协议语义"，而是同一语义的新传输映射**。状态码、方法、缓存头在 1.1、2、3 中含义相同，改变的是报文怎么编码、请求怎么复用连接、队头阻塞发生在哪一层。

RFC 9110 同时更新并取代了 RFC 7230–7235 等一批文档；RFC 9112 取代 RFC 7230；RFC 9111 取代 RFC 7234。读规范时应以 STD 97 / 98 / 99 这套 2022 年的文档为基准，而不是继续引用已过时的 RFC 2616 或 RFC 7231。

### 1.2 无状态是什么意思

RFC 9110 §3.3 对无状态的定义是：

> HTTP is defined as a stateless protocol, meaning that each request message's semantics can be understood in isolation, and that the relationship between connections and messages on them has no impact on the interpretation of those messages.

也就是说，每条请求的语义可以**孤立地理解**；连接与消息之间的关系不影响消息的解释。规范进一步要求：除非连接受到保护且专属于该用户代理，否则服务器**不得**假设同一连接上的两个请求来自同一个用户代理。

无状态是**语义层的性质**，不是"HTTP 不能有登录态"：

- 服务器不依赖连接上下文识别用户，因此请求可以经任意代理、负载均衡节点处理，天然适合水平扩展。
- 应用层的会话状态（Cookie、Session、Token）是构建在 HTTP 之上的约定，HTTP 本身不规定它，也不因它变成有状态协议。
- 无状态也意味着**重试一辆安全的/幂等的请求语义是清楚的**：每个请求自带足够语义，服务端不需要记住"上一个请求是谁发的"。

### 1.3 角色与中间件

RFC 9110 §3 定义了 HTTP 体系中的角色：

- **user agent（用户代理）**：发起请求的一端，如浏览器、curl、爬虫。
- **origin server（源服务器）**：资源的权威来源，处理请求并生成响应。
- **intermediary（中间件）**：代理、网关、隧道。
  - **proxy（代理）**：转发请求，常充当缓存、访问控制或内容过滤；它既可能是私有代理，也可能是共享代理。
  - **gateway（网关）**：充当上游服务器的"入口"，常被称为反向代理；它与上游通信时可以使用不同于客户端一侧的协议版本。
  - **tunnel（隧道）**：在不解包应用层内容的情况下转发字节，典型是 CONNECT 建立的双向字节通道。

```mermaid
flowchart LR
    UA["用户代理<br/>浏览器 / curl"]
    P["代理 proxy<br/>可缓存"]
    G["网关 gateway<br/>反向代理"]
    O["源服务器<br/>origin server"]
    T["隧道 tunnel<br/>CONNECT"]

    UA -->|"HTTP/1.1 或 2"| P
    P -->|"可能换协议版本"| G
    G --> O
    UA -.->|"CONNECT 后透传字节"| T
    T -.-> O

    classDef client fill:#dbeafe,stroke:#1e40af,color:#1e3a8a
    classDef middle fill:#fef3c7,stroke:#b45309,color:#78350f
    classDef origin fill:#dcfce7,stroke:#166534,color:#14532d
    class UA client
    class P,G,T middle
    class O origin
```

中间件是本篇后续多条规则的动机来源：缓存规则区分私有缓存与共享缓存；请求走私发生在代理与源服务器的解析差异之间；`Via` 等字段用于追踪中间件；不同协议版本之间的转换称为协议转换，同样需要保持消息定界无歧义。

## 2 版本演进与规范谱系

### 2.1 从 0.9 到 3 的脉络

- **HTTP/0.9**：最早期只支持 GET 的简单文本交互，没有头部、没有状态码。从未成为正式标准。
- **HTTP/1.0（RFC 1945）**：引入请求/状态行与头部字段；每次请求-响应后关闭连接是默认行为。
- **HTTP/1.1（RFC 2068 → RFC 2616 → 现由 RFC 9110/9111/9112 定义）**：默认启用持久连接、强制 `Host` 头、引入 chunked 传输编码与缓存控制、支持范围请求与条件请求。HTTP/1.1 是应用最广的文本协议格式。
- **HTTP/2（RFC 7540，2015；现由 RFC 9113 取代）**：二进制分帧、流多路复用、HPACK 头部压缩、服务器推送；运行在 TLS 之上时用 ALPN 协商 `h2`。
- **HTTP/3（RFC 9114，2022）**：把 HTTP 映射到 QUIC（RFC 9000，基于 UDP）之上；QUIC 内置 TLS 1.3、按流可靠交付与流控，头部压缩换用 QPACK，用 ALPN 协商 `h3`。

```mermaid
flowchart LR
    H09["HTTP/0.9<br/>仅 GET"] --> H10["HTTP/1.0<br/>RFC 1945"]
    H10 --> H11["HTTP/1.1<br/>STD 99 · RFC 9112"]
    H11 --> H2["HTTP/2<br/>RFC 7540 → RFC 9113"]
    H2 --> H3["HTTP/3<br/>RFC 9114 + QUIC RFC 9000"]

    classDef old fill:#e5e7eb,stroke:#4b5563,color:#1f2937
    classDef std fill:#dbeafe,stroke:#1e40af,color:#1e3a8a
    classDef modern fill:#dcfce7,stroke:#166534,color:#14532d
    class H09,H10 old
    class H11,H2 std
    class H3 modern
```

### 2.2 为什么版本号不代表语义

HTTP/2 与 HTTP/3 沿用了 RFC 9110 的方法、状态码、字段与缓存语义，改动集中在：

| 维度 | HTTP/1.1 | HTTP/2 | HTTP/3 |
|---|---|---|---|
| 传输层 | TCP | TCP（或 TLS 之上的 TCP） | QUIC（UDP） |
| 报文格式 | 文本行 + 头部 | 二进制帧 | 二进制帧（QUIC 流内） |
| 并发方式 | 多连接，可选管线化 | 单连接多流 | 单连接多 QUIC 流 |
| 头部压缩 | 无（可压缩但无内建方案） | HPACK | QPACK |
| 典型协商标识 | `HTTP/1.1` | ALPN `h2` | ALPN `h3` |
| 队头阻塞 | 应用层（管线化） | 消除应用层，仍有 TCP 层 | 按流独立，避免连接级阻塞 |

因此"HTTP/2 比 HTTP/1.1 快"不是一个无条件命题：收益取决于请求并发度、资源体积、丢包率、TLS 与缓存配置。第 12 章会系统比较。

## 3 方法、安全性与幂等性

### 3.1 方法 Token 与大小写

方法名是区分大小写的 token（RFC 9110 §9.1）：标准方法按惯例全部大写（`GET`、`POST` 等）。实现不应把 `get` 当作 `GET`。方法名大小写敏感的原因之一是它可能成为通向大小写敏感对象系统的网关，因此规范要求严格区分。

### 3.2 安全方法与幂等方法

RFC 9110 §9.2.1 定义**安全（safe）**：方法的语义本质上是只读的，客户端不请求也不期待源服务器状态因此改变。安全方法的合理使用不应造成损害或异常负担。注意这是**语义约定**，不阻止实现做日志、计数等无副作用的内部行为。

RFC 9110 §9.2.2 定义**幂等（idempotent）**：对同一方法重复发起多个相同请求，在服务器上产生的预期效果与发起单个请求相同。规范明确：`PUT`、`DELETE` 与所有安全方法都是幂等的；`POST` 不是幂等的；`PATCH` 通常不保证幂等。

两个性质解决不同问题：

- **安全**回答"客户端能否在无用户确认的情况下预取/爬取/重试"。安全方法可被抓取器或预取器调用。
- **幂等**回答"连接中断后能否自动重试"。只有幂等请求才能被客户端或中间件在不确定是否已执行时安全重放。

```mermaid
flowchart TD
    Q["请求方法"] --> S{"语义只读？<br/>safe"}
    S -->|"是"| SAFE["GET / HEAD / OPTIONS / TRACE<br/>可预取，可重试"]
    S -->|"否"| I{"重复效果等同一次？<br/>idempotent"}
    I -->|"是"| IDEM["PUT / DELETE<br/>可自动重试"]
    I -->|"否"| NON["POST / 通常的 PATCH<br/>不得自动重放"]

    classDef safe fill:#dcfce7,stroke:#166534,color:#14532d
    classDef idem fill:#dbeafe,stroke:#1e40af,color:#1e3a8a
    classDef non fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    classDef q fill:#fef3c7,stroke:#b45309,color:#78350f
    class Q,S,I q
    class SAFE safe
    class IDEM idem
    class NON non
```

### 3.3 常用方法语义

| 方法 | 语义 | 安全 | 幂等 | 典型用途 |
|---|---|---|---|---|
| `GET` | 获取目标资源的当前表示 | 是 | 是 | 读取资源 |
| `HEAD` | 与 GET 相同，但响应不返回消息体 | 是 | 是 | 探测存在性、长度、修改时间 |
| `POST` | 处理请求载荷，常创建子资源或触发动作 | 否 | 否 | 提交表单、创建资源、动作 |
| `PUT` | 用请求载荷替换目标资源的当前表示 | 否 | 是 | 全量更新、指定 URI 创建 |
| `DELETE` | 移除目标资源与 URI 的关联 | 否 | 是 | 删除资源 |
| `PATCH` | 对资源做部分修改（由 RFC 5789 定义） | 否 | 视补丁格式而定 | 部分更新 |
| `OPTIONS` | 询问目标资源的通信选项 | 是 | 是 | CORS 预检、能力探测 |
| `TRACE` | 回显收到的请求以测试/诊断 | 是 | 是 | 诊断，通常禁用 |
| `CONNECT` | 建立到目标主机的隧道 | 否 | 否 | HTTPS 经代理隧道 |

`PUT` 与 `POST` 的核心区别不是"哪个用来更新"，而是**目标 URI 的选择权**：`PUT` 由客户端指定目标 URI 并让资源状态变为请求载荷描述的表示；`POST` 由服务器决定处理方式与可能的新 URI。`PUT` 幂等，因此重复执行同一个 `PUT` 不会产生额外效果；重复 `POST` 可能创建多份资源。

## 4 状态码

### 4.1 分类与措辞

状态码是三位十进制数字，第一位表示类别（RFC 9110 §15）：

- **1xx 信息性**：临时响应，表示尚未完成；HTTP/1.1 允许在最终响应前发送一个或多个 1xx。
- **2xx 成功**：请求被成功理解、接受、处理。
- **3xx 重定向**：需要进一步动作才能完成，通常附带 `Location`。
- **4xx 客户端错误**：请求本身有问题，或无法被满足。
- **5xx 服务端错误**：服务器自身处理失败。

原因短语（reason phrase）只是**建议**，可以被本地等价文本替换甚至省略，不影响协议；客户端不应依赖原因短语做判断，应依赖状态码。同样，新的扩展状态码必须在 IANA 注册。

### 4.2 常见状态码语义

**成功类**

- **200 OK**：请求成功，响应体包含目标表示的载荷（对 GET/HEAD 而言）。
- **201 Created**：请求已完成并创建了新资源，通常在 `Location` 给出新资源 URI。
- **204 No Content**：成功但无响应体；规范要求该响应不能包含消息体。
- **206 Partial Content**：范围请求的部分内容，配合 `Content-Range`。

**重定向类**

- **301 Moved Permanently**：永久重定向；历史原因下用户代理可能把后续请求方法从 POST 改为 GET，规范建议不希望改变方法时使用 308。
- **302 Found**：临时重定向；同样存在历史原因下可将 POST 改为 GET 的行为，规范建议不希望改变方法时使用 307。
- **303 See Other**：用 GET 去访问另一个 URI 获取结果，常用于 POST 后跳转（PRG 模式）。
- **307 Temporary Redirect**：临时重定向，规范要求用户代理在自动重定向时**不得**改变请求方法。
- **308 Permanent Redirect**：永久重定向，相关规范同样要求保留方法。
- **304 Not Modified**：条件 GET/HEAD 的条件评估为假，服务器不传输表示，引导客户端使用已存储的表示（第 8 章详述）。

**客户端错误类**

- **400 Bad Request**：请求格式错误或无法解析；HTTP/1.1 中缺少/重复/非法 `Host` 也要求返回 400。
- **401 Unauthorized**：缺少有效的目标资源认证凭据；服务器**必须**发送 `WWW-Authenticate` 头，给出至少一个适用的认证挑战。
- **403 Forbidden**：服务器理解请求但拒绝授权，且通常不应透露原因。
- **404 Not Found**：未找到目标资源的当前表示。
- **405 Method Not Allowed**：方法被源服务器识别但不被目标资源支持；服务器**必须**生成 `Allow` 头列出当前支持的方法。
- **409 Conflict**：请求与资源当前状态冲突。
- **412 Precondition Failed**：条件请求中的前置条件评估为假，如 `If-Match` 不匹配。
- **429 Too Many Requests**：请求限流（由 RFC 6585 定义，非 RFC 9110 定义）。

**服务端错误类**

- **500 Internal Server Error**：未预期的错误。
- **502 Bad Gateway**：网关或代理从上游收到无效响应。
- **503 Service Unavailable**：临时过载或计划维护，服务器**可以**发送 `Retry-After` 建议重试等待时间。
- **504 Gateway Timeout**：网关或代理等待上游超时（RFC 9110 定义）。

### 4.3 启发式可缓存状态码

RFC 9110 §15.1 列出了"启发式可缓存"的状态码：**200、203、204、206、300、301、308、404、405、410、414、501**。对于这些状态码，在没有显式缓存控制或方法定义另行说明时，缓存可以采用启发式过期时间复用响应；其余状态码不具备启发式可缓存性。

```mermaid
flowchart TD
    START["收到响应"] --> CLS{"状态码类别"}
    CLS -->|"1xx"| INFO["临时响应<br/>等待最终响应"]
    CLS -->|"2xx"| OK["成功<br/>200 / 201 / 204 / 206"]
    CLS -->|"3xx"| REDIR{"重定向语义"}
    REDIR -->|"永久"| PERM["301 可改方法<br/>308 保留方法"]
    REDIR -->|"临时"| TEMP["302 可改方法<br/>307 保留方法<br/>303 转 GET"]
    REDIR -->|"条件未变"| NM["304 复用缓存表示"]
    CLS -->|"4xx"| CERR["客户端错误<br/>400 / 401 / 403 / 404 / 405"]
    CLS -->|"5xx"| SERR["服务端错误<br/>500 / 502 / 503 / 504"]

    classDef ok fill:#dcfce7,stroke:#166534,color:#14532d
    classDef redir fill:#dbeafe,stroke:#1e40af,color:#1e3a8a
    classDef err fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    classDef info fill:#fef3c7,stroke:#b45309,color:#78350f
    class OK,NM ok
    class PERM,TEMP redir
    class CERR,SERR err
    class INFO info
```

## 5 字段、消息格式与消息定界

### 5.1 HTTP/1.1 报文格式

HTTP/1.1 是文本协议。请求报文由请求行、头部字段、空行、可选消息体组成：

```
GET /index.html HTTP/1.1\r\n
Host: example.com\r\n
Accept: text/html\r\n
\r\n
```

响应报文由状态行、头部字段、空行、可选消息体组成：

```
HTTP/1.1 200 OK\r\n
Content-Type: text/html; charset=utf-8\r\n
Content-Length: 12\r\n
\r\n
Hello, world
```

字段名**大小写不敏感**（RFC 9110 §5.1），例如 `Content-Length` 与 `content-length` 等价。字段值语义则由各字段定义。请求行中的方法名则大小写敏感（§3.1）。

### 5.2 Host 头与虚拟主机

HTTP/1.1 要求客户端在**所有**请求中发送 `Host` 字段（RFC 9112 §3.2）：

- 目标 URI 含 authority 时，`Host` 必须与该 authority 一致（去掉 userinfo 部分）。
- 目标 URI 没有 authority 时，必须发送空值的 `Host`。
- 服务器对缺少 `Host`、出现多个 `Host` 字段行、或 `Host` 值非法的 HTTP/1.1 请求，**必须**返回 400。

`Host` 是虚拟主机的基础：同一 IP 与端口上托管多个站点，靠 `Host` 区分目标。代理转发绝对形式请求目标时，要按请求目标里的 authority 重写 `Host`，而不是盲传客户端发来的 `Host`。

HTTP/2 与 HTTP/3 用伪头部 `:authority` 承担类似职责（RFC 9113 §8.3），语义仍是目标 authority。

### 5.3 消息体长度如何确定

持久连接下必须能精确界定每条消息的结束位置，否则下一条消息的起始位置无法判断。RFC 9112 §6.3 规定了消息体长度的优先级（按顺序判断）：

1. 对 `HEAD` 请求的响应，以及状态码为 1xx、204、304 的响应：**总是**以头部后的第一个空行结束，不能包含消息体，无论头部里有什么字段。
2. 对 `CONNECT` 的 2xx 响应：头部后的字节就是隧道数据，客户端必须忽略其中的 `Content-Length` 与 `Transfer-Encoding`。
3. 若同时收到 `Transfer-Encoding` 与 `Content-Length`：`Transfer-Encoding` 覆盖 `Content-Length`；这种消息可能是在尝试请求走私或响应拆分。服务器可以拒绝这类请求，也可以只按 `Transfer-Encoding` 处理；无论哪种方式，响应后都必须关闭连接（RFC 9112 §6.1）。转发的中间件必须先移除 `Content-Length` 再按 `Transfer-Encoding` 处理。
4. 存在 `Transfer-Encoding` 且 `chunked` 是最后一个编码：按分块数据读取解码直到结束。请求中若 `chunked` 不是最后一个编码，长度无法可靠确定，服务器必须返回 400 并关闭连接；响应中若 `chunked` 不是最后一个编码，则读到连接关闭为止。
5. 没有 `Transfer-Encoding` 但 `Content-Length` 非法：按不可恢复错误处理；请求返回 400 并关闭连接，代理收到非法响应则关闭上游连接、向客户端返回 502。
6. 有合法 `Content-Length`：按十进制值确定字节数；收到字节数不足且连接关闭或超时，视为消息不完整并关闭连接。
7. 以上都不满足：请求消息视为没有消息体；响应消息则读取到连接关闭为止（这也是 HTTP/1.0 的典型做法）。

发送方**不得**在包含 `Transfer-Encoding` 的消息中再发送 `Content-Length`（RFC 9112 §6.2）。这条规则与上面的优先级共同构成 HTTP/1.1 的安全基础之一。

### 5.4 chunked 传输编码

chunked 把内容包装为一系列带长度指示的块，最后以 0 长度块结束，可附带尾部字段（trailer fields）：

```
HTTP/1.1 200 OK\r\n
Transfer-Encoding: chunked\r\n
\r\n
5\r\n
Hello\r\n
6\r\n
 world\r\n
0\r\n
\r\n
```

chunked 允许内容长度未知时流式发送（例如边查数据库边生成响应），也允许先发头部后持续产生数据。`Transfer-Encoding: gzip, chunked` 这种组合表示先 gzip 编码再分块，chunked 必须是最后一个编码。

### 5.5 请求走私（Request Smuggling）

RFC 9112 §11.2 指出：请求走私利用**不同接收方对协议解析的差异**，在看似无害的请求中隐藏额外请求。经典场景是反向代理与源服务器对 `Content-Length`、`Transfer-Encoding` 哪个优先、是否忽略重复头部、chunked 解析细节的判断不一致：代理认为消息在 A 处结束，源服务器认为在 B 处结束，多出来的字节被源服务器当作下一条请求，混入其他用户的消息或绕过访问控制。

防线是**统一且严格的定界解析**：

- 发送方不要同时发 `Transfer-Encoding` 与 `Content-Length`。
- 接收方遇到两者并存应拒绝（至少按规范优先级处理并清理）。
- 规范化 `Transfer-Encoding` 字段名、合并规则、空白处理、拒绝非法 `Content-Length`。
- 代理与后端之间尽量使用 HTTP/2 或长度明确的帧格式，避免模糊的文本定界。

请求走私之所以值得单独提，是因为它说明"文本协议容忍变体"不是优点：解析歧义就是攻击面。

## 6 HTTP/1.1 持久连接与管线化

### 6.1 从短连接到持久连接

HTTP/1.1 默认使用**持久连接（persistent connections）**，允许在一条连接上承载多个请求-响应（RFC 9112 §9.3；该节标题在 RFC 9112 中为 Persistence）。HTTP 实现应支持持久连接。连接是否持久由最近收到的消息中的协议版本与 `Connection` 头字段决定：

- HTTP/1.1 默认保持连接；发送 `Connection: close` 表示响应后关闭。
- HTTP/1.0 默认每次关闭；`Connection: keep-alive` 是显式选择持久连接（HTTP/1.0 的扩展行为）。
- 持久连接的前提是每条消息都能**自定界**（`Content-Length`、chunked、或按状态码/方法确定无体），否则无法知道下一条消息从哪里开始。

`Connection` 是逐跳字段（hop-by-hop）：它列出的字段名只对相邻两个节点有效，中间件不得透传（RFC 9110 §7.6.1）。

```mermaid
sequenceDiagram
    participant C as 客户端
    participant S as 服务端
    Note over C,S: 建立 TCP 连接（+ TLS 如有）
    C->>S: 请求 1
    S-->>C: 响应 1（Content-Length 界定）
    C->>S: 请求 2（复用同一连接）
    S-->>C: 响应 2
    C->>S: 请求 3
    S-->>C: 响应 3 + Connection: close
    Note over C,S: 服务端关闭连接
```

持久连接把 TCP 与 TLS 握手成本摊薄到多个请求上，这是 HTTP/1.1 相对 HTTP/1.0 最实际的性能改进。代价是要处理连接空闲超时、半关闭、连接被对端重置时的重试判断——后者要求请求幂等（§3.2）。

### 6.2 管线化（Pipelining）

RFC 9112 §9.3.2 允许客户端在持久连接上**管线化**：不等前一个响应就连续发送多个请求。规则是：

- 服务器**可以**并行处理一串管线化请求（仅当它们都是安全方法），但**必须**按请求到达顺序发送响应。
- 客户端在连接提前关闭时**应当**重试未收到响应的请求（仅在连接不是服务端显式关闭、且重试安全等条件下；具体条件规范有约束）。
- 客户端在发送非幂等请求后**不应**继续管线化后续请求。

管线化的问题也很明显：

- **应用层队头阻塞**：响应必须按序返回，一个慢请求会堵住后面所有响应，性能收益在真实网页场景很有限。
- **失败处理复杂**：连接中途断开时，哪些请求已执行无法确定，非幂等请求重试不安全。
- **中间件兼容性差**：代理对管线化的支持与行为不一致。

因此现代浏览器实际上基本不使用 HTTP/1.1 管线化，而是用**多条连接**并发发请求，再演进到 HTTP/2 的单连接多流（第 9 章）。

### 6.3 keep-alive 与 TCP 的连接复用边界

"HTTP keep-alive"与 TCP keepalive 不是一回事：

- HTTP 持久连接是应用层的连接复用约定，由 `Connection` 头与实现策略控制；空闲超时后由一端主动关闭。
- TCP keepalive 是传输层的保活探测机制，与 HTTP 无关。
- 连接池（浏览器、HTTP 客户端库）负责在多个请求之间复用连接，并决定何时关闭空闲连接。

`Connection: close` 只表示当前这条连接在该响应后关闭，并不意味着服务中断；下一个请求会新建连接。

## 7 缓存机制（RFC 9111）

缓存是 HTTP 性能与正确性的核心交汇点。RFC 9111 把缓存分成**私有缓存**（private cache，专用于单个用户，如浏览器缓存）与**共享缓存**（shared cache，多用户复用，如代理缓存、CDN 缓存）。许多指令在这两类缓存上语义不同。

### 7.1 缓存键与存储

缓存复用响应至少以**请求方法**与**目标 URI** 作为主键。同一 URI 可能因请求头不同而对应多个存储响应（内容协商），`Vary` 响应头列出了决定表示选择的关键请求字段，缓存按这些字段区分存储的响应变体（RFC 9111 §4.1）。

缓存**不得**存储某些请求方法对应的响应（例如 `PUT`、`DELETE` 的响应通常不缓存，除非规范允许的特定场景），并且必须遵守响应的 `Cache-Control` 约束。`no-store` 表示缓存**不得**存储请求或响应的任何部分，适用于私有与共享缓存；`private` 表示共享缓存不得存储，但私有缓存可以；`public` 明确标记响应可被共享缓存存储。

### 7.2 新鲜度：能直接用缓存吗

缓存是否可以直接复用存储的响应，取决于响应是否仍然"新鲜"。新鲜度生命周期（freshness_lifetime）按以下顺序取第一条匹配的规则计算（RFC 9111 §4.2.1）：

1. 若为共享缓存且存在 `s-maxage`，使用其值；
2. 否则若有 `max-age`，使用其值；
3. 否则若有 `Expires`，使用 `Expires` 减去 `Date`（`Date` 缺失时用接收时间）；
4. 否则没有显式过期时间，可能适用启发式新鲜度（§4.2.2）。

响应年龄（age）与接收时间、`Date`、`Age` 头有关；`Age` 表示响应在到达当前缓存前已经在沿途缓存中停留了多久（RFC 9111 §5.1）。当 `当前年龄 < 新鲜度生命周期` 时响应是新鲜的，可直接复用；否则是**陈旧（stale）**的。

启发式新鲜度由缓存自行估算，规范只给约束与倾向：存在显式过期时间时缓存**不得**使用启发式；只有启发式可缓存的状态码才适用（见 §4.3 的列表）；RFC 9111 §4.2.2 鼓励启发式值不超过自 `Last-Modified` 以来时间间隔的某个分数，常见取 **10%**。这是"性能上的猜测"，不是精确语义。

### 7.3 陈旧响应与验证

缓存**不得**在未满足条件时提供陈旧响应，例外包括与源服务器断连、客户端显式允许（如请求 `max-stale`）、或扩展指令允许（如 `stale-while-revalidate`、`stale-if-error`，定义在 RFC 5861）。默认情况下，缓存需要把请求转发给源服务器**验证**存储的响应是否仍然有效（RFC 9111 §4.3）：

- 客户端或缓存发出条件请求（`If-None-Match`、`If-Modified-Since`）。
- 源服务器若表示未变，返回 `304 Not Modified`，缓存用 304 的头部更新存储响应的元数据，然后把存储的响应发给客户端。
- 若表示已变，服务器返回完整响应（如 200），缓存替换存储的响应。

### 7.4 缓存失效

对于 `PUT`、`POST`、`DELETE` 等**不安全方法**，RFC 9111 §4.4 要求监听途中的缓存收到非错误状态码响应时，**必须**使目标 URI 的存储响应失效，以保证后续读取不会拿到过期内容。缓存也可以使 `Location`、`Content-Location` 指向的 URI 失效（可选的额外失效）。

### 7.5 Cache-Control 指令速查

| 方向 | 指令 | 含义 |
|---|---|---|
| 响应 | `max-age=N` | 响应从产生起 N 秒内新鲜 |
| 响应 | `s-maxage=N` | 仅共享缓存适用，覆盖 `max-age` 与 `Expires` |
| 响应 | `no-cache` | 可以存储，但每次复用前必须向源服务器验证 |
| 响应 | `no-store` | 不得存储请求或响应任何部分 |
| 响应 | `private` | 共享缓存不得存储，私有缓存可存 |
| 响应 | `public` | 显式标记可被共享缓存存储 |
| 响应 | `must-revalidate` | 陈旧后不得使用，必须验证；断连时返回 504 |
| 响应 | `proxy-revalidate` | 类似 `must-revalidate`，仅对共享缓存 |
| 请求 | `max-age=N` | 客户端不接受年龄超过 N 秒的存储响应 |
| 请求 | `max-stale[=N]` | 客户端接受陈旧响应（可选上限） |
| 请求 | `min-fresh=N` | 客户端要求响应至少在 N 秒内仍然新鲜 |
| 请求 | `no-cache` | 要求缓存不要直接复用，必须验证 |
| 请求 | `no-store` | 不存储请求或响应 |
| 请求 | `only-if-cached` | 只接受缓存中已有响应，否则 504 |

```mermaid
flowchart TD
    REQ["请求到达缓存"] --> HIT{"按方法 + URI<br/>+ Vary 选中存储响应？"}
    HIT -->|"否"| ORIGIN["转发到源服务器"]
    HIT -->|"是"| STORE{"允许存储？<br/>未命中 no-store / private 等禁止"}
    STORE -->|"否"| ORIGIN
    STORE -->|"是"| FRESH{"仍在新鲜期内？<br/>age < freshness_lifetime"}
    FRESH -->|"是"| USE["直接复用存储响应"]
    FRESH -->|"否"| VAL["带 If-None-Match /<br/>If-Modified-Since 验证"]
    VAL --> S304{"源返回？"}
    S304 -->|"304"| UPD["更新头部<br/>复用存储响应"]
    S304 -->|"200 等完整响应"| REPL["替换存储并返回"]
    ORIGIN --> RES["返回响应并视规则存储"]

    classDef hit fill:#dcfce7,stroke:#166534,color:#14532d
    classDef miss fill:#fef3c7,stroke:#b45309,color:#78350f
    classDef check fill:#dbeafe,stroke:#1e40af,color:#1e3a8a
    class USE,UPD hit
    class ORIGIN,REPL miss
    class HIT,STORE,FRESH,VAL,S304 check
```

### 7.6 缓存正确性从哪里来

缓存不会"猜错"的边界由三件事共同保证：

1. **显式指令**：`max-age`、`no-store`、`private` 等给出明确约束。
2. **验证**：不确定就带验证器回源，304 才复用。
3. **失效**：写操作后让相关 URI 失效。

这三条也是排查缓存问题的主线：缓存了不该缓存的响应（检查 `Cache-Control`、`Vary`、`Set-Cookie` 等）、该缓存的没缓存（缺显式新鲜度或状态码不可缓存）、更新后看到旧内容（验证/失效配置）、不同客户端拿到错变体（`Vary` 缺失）。

## 8 条件请求与验证器

### 8.1 验证器：ETag 与 Last-Modified

**ETag** 是响应对所选表示提供的实体标签，用于区分同一资源的不同表示（RFC 9110 §8.8.3）。它是一个不透明引用字符串，可选带弱标记前缀 `W/`，例如 `"v1"`、`W/"1234-abc"`。

验证器分强弱（RFC 9110 §8.8.1）：

- **强验证器**：只要表示数据发生对 200 响应可见的变化，验证器就变化；比较用"强比较"（两者都不是弱标签且 opaque-tag 逐字符相等）。
- **弱验证器**：允许在某些变化下保持不变，比较用"弱比较"（opaque-tag 逐字符相等即可，忽略弱标记）。

`Last-Modified` 是时间戳验证器，粒度通常到秒，且难以表达"同一秒内多次修改"，因此弱于强 ETag；但胜在容易生成。服务端在 200 响应中能发送验证器时应尽量发送强 ETag 与 `Last-Modified`（RFC 9110 §15.3.1 的说明）。

### 8.2 条件请求头

- **`If-None-Match`**：条件不匹配才返回 200，匹配则对 GET/HEAD 返回 304（其他方法返回 412）。可列出多个 ETag 或 `*`。
- **`If-Modified-Since`**：表示自该时间后未修改则返回 304。
- **优先级**：RFC 9110 §13.1.3 明确要求，请求中同时有 `If-None-Match` 与 `If-Modified-Since` 时，接收方**必须忽略** `If-Modified-Since`，因为 `If-None-Match` 更准确；两者同时存在只为兼容不理解 `If-None-Match` 的旧中间件。
- **`If-Match`**：常配合 `PUT` 做乐观并发控制——仅当当前表示 ETag 匹配时才执行，否则返回 412。
- **`If-Unmodified-Since`**：仅当自该时间后未修改才执行，否则 412。
- **`If-Range`**：范围请求时，若验证器仍匹配则返回部分内容，否则返回完整 200。

### 8.3 304 的约定

304 响应不携带消息体（RFC 9112 的定界规则里 304 总是无体），但服务器**必须**生成一些头部字段：如果同样的条件请求会得到 200，那么 304 应带上那些在 200 中会发送的缓存相关头部、验证器字段等（RFC 9110 §15.4.5），让缓存能够更新存储响应的元数据。对客户端而言，304 的语义是"你已有的那个表示仍然有效"，不是错误，也不是"内容为空"。

## 9 HTTP/2

### 9.1 为什么需要 HTTP/2

HTTP/1.1 的并发模型有两个结构性问题（RFC 9113 §1）：

- HTTP/1.0 与 HTTP/1.1 一次连接同时只能处理一个请求-响应，管线化仍受**应用层队头阻塞**拖累，因此客户端往往向同一服务器开多条连接。
- 多条连接不共享 TCP 拥塞控制，对网络效率有负面影响。

HTTP/2 在不改动传输层的前提下引入二进制分帧与多路复用层：一条 TCP 连接上并发多个流，每个流对应一次请求-响应交换（RFC 9113 §8.1）；头部用 HPACK 压缩；支持流量控制与服务器推送；并定义流优先级（该优先级机制在 RFC 9113 中已被弃用，见 §9.6）。

但 RFC 9113 明确提醒：**HTTP/2 没有解决 TCP 队头阻塞**（§1：TCP head-of-line blocking is not addressed by this protocol）。HTTP/2 只是在 TCP 之上把应用层的串行请求拆成多个独立流，TCP 收到丢包时所有流仍会一起等待重传。

### 9.2 连接建立与版本协商

对 `https` URI，客户端使用 TLS，并通过 ALPN 扩展协商 `h2` 协议标识（RFC 9113 §3.2）。HTTP/2 也可以用明文运行，但历史用于 HTTP/1.1 Upgrade 的 `h2c` 升级路径在 RFC 9113 中已被**弃用**（§3.1）：该机制从未广泛部署，且明文 HTTP/2 更适合直接先前知识（prior knowledge）方式启动。

TLS 之上运行 HTTP/2 时，规范要求使用 TLS 1.2 或更高版本（§9.2），并建议 TLS 1.3。ALPN 协商发生在 TLS 握手中，因此协议选择不需要额外 RTT。

连接建立后，客户端发送 24 字节的连接前言：

```
PRI * HTTP/2.0\r\n\r\nSM\r\n\r\n
```

十六进制为 `0x505249202a20485454502f322e300d0a0d0a534d0d0a0d0a`，之后紧跟一个 `SETTINGS` 帧（可为空）。服务器在连接建立后也发送自己的 `SETTINGS` 帧作为前言确认（RFC 9113 §3.4）。这条 24 字节序列被设计成让不理解 HTTP/2 的旧 HTTP/1.1 服务器直接拒绝连接。

### 9.3 帧格式与流

HTTP/2 的所有帧都以固定的 **9 字节头部**开始，后跟变长载荷（RFC 9113 §4.1）：

```
+-----------------------------------------------+
|                 Length (24)                   |
+---------------+---------------+---------------+
|   Type (8)    |   Flags (8)   |
+-+-------------+---------------+-------------------------------+
|R|                 Stream Identifier (31)                      |
+=+=============================================================+
|                   Frame Payload (..)                          |
+---------------------------------------------------------------+
```

- `Length`（24 位）：载荷长度。
- `Type`（8 位）：帧类型，如 `DATA`、`HEADERS`、`SETTINGS`、`WINDOW_UPDATE`、`RST_STREAM`、`GOAWAY`、`PING`、`PUSH_PROMISE`。
- `Flags`（8 位）：帧类型相关标志，如 `END_HEADERS`、`END_STREAM`。
- 1 位保留位 + `Stream Identifier`（31 位）：流标识；0 表示连接级帧。

**流（stream）** 是独立的双向字节序列，承载一个请求-响应交换。同一连接上的多个流交错发送帧，接收方按流重组。流有生命周期状态（idle、open、half-closed、closed 等），任一方可用 `RST_STREAM` 取消流，用 `GOAWAY` 优雅关闭整个连接。

### 9.4 流量控制

HTTP/2 有**逐流**与**连接级**两套流量控制（RFC 9113 §5.2），通过 `WINDOW_UPDATE` 帧更新窗口，初始窗口为 65,535 字节（§6.9.2）。只有 `DATA` 帧受流量控制，其余帧类型不消耗流量控制窗口（§6.9.1）。流量控制用于防止一个流或整条连接压垮接收方缓冲，与 TCP 自身的流控是两层独立机制。

### 9.5 HPACK 头部压缩

HTTP/2 使用 HPACK（RFC 7541，在 HTTP/2 规范中被引用）压缩字段。HPACK 维护静态表与动态表，重复字段用索引表示，动态表随连接双方同步更新。HPACK 依赖字段块在连接上的**有序传输与解码**；如果底层 TCP 丢包阻塞了前面的帧，后续字段块也无法解码——这是动态表设计带来的额外队头耦合。

### 9.6 优先级弃用与服务器推送

- **流优先级**：RFC 7540 定义了复杂的流依赖树与权重（PRIORITY 帧与相关字段）。RFC 9113 明确**弃用**了这套优先级信令（§5.3.2：This update to HTTP/2 deprecates the priority signaling defined in RFC 7540），因为实际部署效果不佳、实现复杂。调度仍由实现自行决定。
- **服务器推送（server push）**：服务器可在客户端请求之前"推送"响应及其 promised 请求（§8.4），用 `PUSH_PROMISE` 通知；被承诺的请求**必须**是安全且可缓存的。客户端可用 `SETTINGS_ENABLE_PUSH=0` 禁用。规范也直言：实践中推送很难用得好，因为服务器必须正确预测客户端后续请求，还要考虑缓存、内容协商与用户行为，预测错误反而导致性能下降（§8.4）。因此实际部署中很少启用服务器推送。

### 9.7 HTTP/2 的队头阻塞边界

```mermaid
flowchart TB
    subgraph H2["HTTP/2：一条 TCP 连接上的多个流"]
        S1["流 1 请求 A"]
        S2["流 2 请求 B"]
        S3["流 3 请求 C"]
    end
    TCP["TCP 连接<br/>单一有序字节流"]
    LOSS["任一 TCP 段丢失或重排"]
    STALL["所有流一起等待重传<br/>TCP 队头阻塞"]

    S1 --> TCP
    S2 --> TCP
    S3 --> TCP
    TCP --> LOSS --> STALL

    classDef stream fill:#dbeafe,stroke:#1e40af,color:#1e3a8a
    classDef tcp fill:#fef3c7,stroke:#b45309,color:#78350f
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    class S1,S2,S3 stream
    class TCP tcp
    class LOSS,STALL bad
```

HTTP/2 消除了**应用层**的队头阻塞（响应不再必须严格串行等待前一个完成），但 TCP 的**连接级**有序交付仍是所有流共享的瓶颈。这直接引出 HTTP/3 的选择：把传输层换成支持按流独立交付的 QUIC。

## 10 HTTP/3 与 QUIC

### 10.1 为什么要有 HTTP/3

RFC 9114 §1.1 把动因说得很直接：HTTP/2 引入二进制分帧与多路复用，但 HTTP/2 的并行对 TCP 的丢包恢复不可见，**一个丢失或乱序的包会让所有活动事务一起停顿**，无论该事务是否直接受影响。HTTP/2 使用了多条 TCP 连接来解决 HTTP/1.x 的并发问题，但多连接又不利于拥塞控制与网络效率。

QUIC（RFC 9000）的解法：

- **基于 UDP**，在用户态实现可靠传输与拥塞控制。
- **流多路复用**与**按流流控**，可靠性在**流级别**保证：一条流丢包只阻塞该流，不影响同连接其他流。
- **集成 TLS 1.3**（RFC 9001 定义 QUIC 的 TLS 用法），在传输层完成加密握手；连接建立延迟更低，支持 1-RTT 与 0-RTT。
- 连接级拥塞控制，而非每条连接各自为战。

RFC 9114 §2 对映射的概述是：

> Each request-response pair consumes a single QUIC stream. Streams are independent of each other, so one stream that is blocked or suffers packet loss does not prevent progress on other streams.

### 10.2 发现与连接建立

HTTP/3 端点通过以下方式发现（RFC 9114 §3.1）：

- 源服务器可以在 HTTP 响应中用 `Alt-Svc` 头（或 HTTP/2 的 `ALTSVC` 帧）通告等价 HTTP/3 端点，例如 `Alt-Svc: h3=":50781"`，表示同主机 UDP 端口 50781 提供 HTTP/3。
- 客户端收到记录后，可尝试向该端点建立 QUIC 连接；若成功即可用 HTTP/3 发送请求。
- 除其他选择机制外，TLS 握手中用 ALPN 标识 `h3` 来选定 HTTP/3（§3.1 引入，§3.2 连接建立）。

QUIC 使用 UDP，遇到 UDP 被网络阻断时无法建立 QUIC 连接；RFC 9114 指出这种情况下客户端**应当**回退到基于 TCP 的 HTTP 版本（§3.1）。这意味着 HTTP/3 的部署必须保留 HTTP/2 或 HTTP/1.1 回退路径。

### 10.3 流映射、帧与 QPACK

- **流映射**：每个请求-响应占用一条 QUIC 双向流；连接级控制信息、QPACK 编解码器动态表更新等使用专用单向流（§4.1、§6）。
- **帧层**：流内仍有类似 HTTP/2 的帧（HEADERS、DATA 等），但帧头与控制流布局与 HTTP/2 不同；HTTP/3 帧不对连接做全局复用，而是承载在各自的流上（§7）。
- **QPACK**：由于 QUIC 不保证不同流之间的全局有序，HPACK 的动态表顺序依赖无法成立，HTTP/3 换用 QPACK（§4.2、§2 概述），通过独立的单向流传输动态表更新。
- **服务器推送**：HTTP/3 沿用推送概念（`PUSH_PROMISE`、`MAX_PUSH_ID`、`CANCEL_PUSH`），同样面临预测困难的问题；实际生态中通常禁用。
- **0-RTT 与重放**：HTTP/3 支持 0-RTT 时，RFC 9114 §10.9 指出这会带来**重放攻击暴露面**，使用早期数据时必须应用 RFC 8470 的防重放缓解措施。

```mermaid
sequenceDiagram
    participant C as 客户端
    participant S as 服务端
    Note over C,S: 首次通过 TCP/TLS 访问，收到 Alt-Svc: h3=":443"
    C->>S: QUIC Initial（含 TLS ClientHello，ALPN h3）
    S-->>C: QUIC Initial / Handshake / 1-RTT keys
    Note over C,S: 连接就绪，约 1 RTT
    C->>S: 流 1：GET /
    C->>S: 流 2：GET /app.js
    S-->>C: 流 1 响应（若丢包只影响流 1）
    S-->>C: 流 2 响应
    Note over C,S: UDP 不通时回退 HTTP/2 或 1.1
```

### 10.4 HTTP/3 的边界

- 仍受 UDP 可达性、中间设备支持、QUIC 拥塞控制成熟度影响；不是所有网络都允许 UDP。
- 0-RTT 带来重放风险，只适合幂等/安全请求，且不是所有部署都启用。
- 服务器推送同样不普及。
- HTTP/3 解决的是"传输层共享数据流导致的全局阻塞"，不是缓存、TLS 证书、服务器处理慢这些其他延迟来源。

## 11 HTTPS 与 TLS 1.3 握手

### 11.1 HTTPS 是什么

HTTPS 是 HTTP over TLS：在 HTTP 语义与 TCP 之间插入 TLS 层，提供：

- **认证**：服务器总是被认证（通常用 X.509 证书证明域名/身份）；客户端认证是可选的。
- **机密性**：传输内容被加密，中间人无法读取。
- **完整性**：被篡改的数据会被检测到。

默认端口：HTTP 为 80，HTTPS 为 443（RFC 9110 §4.2.2 的 URI 默认端口约定）。HTTP/2 与 HTTP/3 的浏览器部署实际上都要求 TLS：HTTP/2 经 ALPN `h2` 协商，HTTP/3 通过 QUIC 内置的 TLS 1.3 与 ALPN `h3` 协商。

注意 TLS 不隐藏：DNS 查询、目标 IP、TLS 握手中的 SNI 主机名、流量大小与时间模式等元信息（除非使用额外机制）；也不替代应用层授权（身份认证之后能访问什么仍由应用逻辑决定）。

### 11.2 TLS 1.3 相对 TLS 1.2 的关键变化

RFC 8446（2018 年 8 月）取代 RFC 5246（TLS 1.2）等。§1.2 列出的主要功能差异：

- **只保留 AEAD 算法**：对称加密算法列表去掉了所有被视为遗留的算法，剩下的全部是带关联数据的认证加密（AEAD）。密码套件概念被拆分：认证/密钥交换与记录保护算法（含密钥长度）及哈希解耦。
- **移除静态 RSA 与静态 Diffie-Hellman 密码套件**：所有基于公钥的密钥交换机制现在都提供**前向保密**。
- **ServerHello 之后的所有握手消息都被加密**：新引入的 `EncryptedExtensions` 消息让之前明文发送的各种扩展也能获得机密性保护。
- **密钥派生重新设计**：引入 HKDF 等。
- **提供 0-RTT 模式**：为部分应用数据节省一次往返，代价是安全属性较弱。
- **会话恢复改用 PSK**：TLS 1.2 的 session ID 与 session tickets 机制被废弃，改用预共享密钥（PSK）恢复（§2.2）。
- 其他：`ChangeCipherSpec` 消息被移除（为兼容中间设备保留有限用途）、支持 RSASSA-PSS 与 EdDSA 签名、压缩被移除等。

### 11.3 TLS 1.3 完整握手

RFC 8446 §2 的完整握手（1-RTT）消息流可概括为：

```mermaid
sequenceDiagram
    participant C as 客户端
    participant S as 服务端
    Note over C,S: 阶段 1：密钥交换（Key Exchange）
    C->>S: ClientHello<br/>+ key_share（(EC)DHE 公钥）<br/>+ 支持的密码套件与版本
    S-->>C: ServerHello<br/>+ key_share<br/>（从此之后握手消息加密）
    Note over C,S: 阶段 2：服务端参数（Server Parameters）
    S-->>C: {EncryptedExtensions}
    S-->>C: {Certificate}
    S-->>C: {CertificateVerify}（用证书私钥签名）
    S-->>C: {Finished}（握手 MAC）
    Note over C,S: 阶段 3：认证（Authentication）
    C->>S: {Certificate*} / {CertificateVerify*}
    C->>S: {Finished}
    Note over C,S: 应用数据（两侧都可用 1-RTT 密钥通信）
    C->>S: [Application Data]
    S-->>C: [Application Data]
```

（花括号表示使用握手密钥保护的消息，方括号表示使用应用流量密钥保护的消息；`*` 表示可选或情形相关的消息。客户端认证在服务端发送 `CertificateRequest` 时才会出现。完整握手约 1 RTT：客户端在收到 ServerHello 并算出密钥、发出自己的 Finished 后即可发送应用数据，服务端在发出 Finished 后即可发送应用数据，不必等对方 Finished；图中按完整握手顺序展示。）

握手的三个概念阶段（RFC 8446 §2）：**密钥交换**建立共享密钥材料并选择密码参数，此阶段之后的消息全部加密；**服务端参数**确定其他握手参数（客户端是否认证、应用层协议支持等）；**认证**让双方确认对端持有证书对应私钥。

### 11.4 会话恢复与 0-RTT

- **PSK 恢复（§2.2）**：一次握手完成后，服务器可发给客户端一个与新握手状态关联的 PSK 身份（`NewSessionTicket`）。下次客户端在 ClientHello 中带上该 PSK，若服务器接受，则新连接的安全上下文与原连接密码学关联，用 PSK 引导密钥派生，不必重新走完整证书认证。PSK 可以与 (EC)DHE 组合以保持前向保密；也可以单独使用，但会丢失应用数据的前向保密。
- **0-RTT（§2.3）**：在恢复连接时，客户端可以在第一个飞行中就发送应用数据（早期数据），节省一次 RTT。但 RFC 8446 明确警告 0-RTT 的安全属性弱于其他数据：
  1. 早期数据**不是前向保密的**（仅由与 PSK 相关的密钥加密）。
  2. **不保证跨连接不可重放**（普通的 1-RTT 数据靠服务器随机数等机制提供重放保护，0-RTT 不依赖 ServerHello）。

因此 0-RTT 只适合可重放的幂等/安全请求，HTTPS 层使用早期数据时还需按 RFC 8470 做防重放。实际系统中，0-RTT 的启用通常保守。

### 11.5 TLS 与 HTTP 的连接关系

- **HTTP/1.1 over TLS**：一条 TCP+TLS 连接承载持久 HTTP/1.1 消息；TLS 握手发生在 TCP 握手之后，总计至少 2 个 RTT 才能发首个 HTTP 请求（TLS 1.3 完整握手 1 RTT，加上 TCP 握手 1 RTT），会话恢复可省去 TLS 握手的往返。
- **HTTP/2 over TLS**：同样 TCP+TLS，ALPN 协商 `h2`。
- **HTTP/3 over QUIC**：QUIC 把传输握手与 TLS 1.3 握手合并，首次连接 1 RTT，恢复连接可到 0 RTT（有重放限制）。

TLS 1.3 去掉静态 RSA 密钥交换、强制前向保密、加密更多握手内容，这些设计也影响了抓包排查：中间件/抓包工具只能看到明文握手开头、SNI、证书前的少量信息，后续握手与业务数据均已加密。

## 12 版本对比与选型

### 12.1 一张表看清差异

| 维度 | HTTP/1.1 | HTTP/2 | HTTP/3 |
|---|---|---|---|
| 规范 | STD 99（RFC 9112） | RFC 9113 | RFC 9114 + QUIC（RFC 9000） |
| 传输 | TCP | TCP | UDP（QUIC） |
| 报文 | 文本 | 二进制帧 | 二进制帧（QUIC 流内） |
| 消息定界 | `Content-Length` / chunked / 连接关闭 | 帧长度与 `END_STREAM` | QUIC 流 + 帧 |
| 并发 | 多连接；管线化（少用） | 单连接多流 | 单连接多 QUIC 流 |
| 队头阻塞 | 应用层 + TCP | 无应用层；仍有 TCP 层 | 无连接级；仅受流内影响 |
| 头部压缩 | 无内建 | HPACK | QPACK |
| 服务器推送 | 无 | 有，但难用好、多禁用 | 有，同左 |
| 优先级 | 无 | RFC 9113 已弃用 | 依赖 QUIC 流调度 |
| 加密 | 可选（HTTPS 则 TLS） | 经 TLS 时要求 TLS 1.2+（浏览器普遍要求 HTTPS） | 强制 QUIC 内置 TLS 1.3 |
| 发现/协商 | — | ALPN `h2`；`h2c` 弃用 | `Alt-Svc: h3=...` / ALTSVC；ALPN `h3` |
| 典型瓶颈转移 | 连接数、握手、文本头 | TCP 丢包、HPACK 队头耦合 | UDP 可达性、QUIC 实现与部署 |

### 12.2 什么时候升级不是"越新越好"

- 低并发、小站点：HTTP/2 多路复用收益有限；HTTP/1.1 足够。
- 高丢包、移动网络：HTTP/3 的按流独立交付收益较明显，但前提是客户端和服务端都支持且中间网络放行 UDP。
- 高并发静态资源：HTTP/2 头部压缩与单连接复用可减少连接数，但若 TCP 丢包严重，单连接反而放大尾部延迟。
- 任何版本：缓存、CDN、TLS 会话恢复、资源压缩、连接复用往往比协议版本本身影响更大。

## 13 本机实测

下面用一个 Python 标准库脚本同时验证两件事：HTTP/1.1 的**持久连接**（同一个 `HTTPConnection` 上连续发两次请求不新建连接）与**条件请求**（第二次带 `If-None-Match` 收到 304 且无响应体）。把 `protocol_version` 改回默认的 `"HTTP/1.0"` 可以对比连接行为。

```python
import http.client, http.server, threading

class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"   # 默认 "HTTP/1.0"，每次响应后关闭连接
    etag = '"v1"'

    def do_GET(self):
        if self.headers.get("If-None-Match") == self.etag:
            self.send_response(304)
            self.send_header("ETag", self.etag)
            self.send_header("Cache-Control", "max-age=60")
            self.end_headers()
            return
        body = b"hello"
        self.send_response(200)
        self.send_header("Content-Type", "text/plain")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("ETag", self.etag)
        self.send_header("Cache-Control", "max-age=60")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass

server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
port = server.server_address[1]

conn = http.client.HTTPConnection("127.0.0.1", port)
conn.request("GET", "/")
r = conn.getresponse()
print(r.status, r.headers["ETag"], r.read(), "| version:", r.version)
etag = r.headers["ETag"]
conn.request("GET", "/", headers={"If-None-Match": etag})
r = conn.getresponse()
print(r.status, r.read())
print("connection still open:", conn.sock is not None)
conn.close()
server.shutdown()
```

本机（Linux + Python 3.14.10）输出：

```
200 "v1" b'hello' | version: 11
304 b''
connection still open: True
```

三点对照 RFC：

1. `version: 11` 表示 HTTP/1.1。若 `protocol_version` 保持默认 `"HTTP/1.0"`，版本会变成 10，且 `connection still open` 会是 `False`——这正是"HTTP/1.1 默认持久、HTTP/1.0 默认关闭"的区别。
2. 第二次请求复用同一连接：`http.client` 在 `HTTP/1.1` 下保持连接，直到显式 `conn.close()`；304 响应没有消息体，因为 RFC 9112 规定 304 的响应总是以头部后的空行结束。
3. 304 响应里服务器带了 `ETag` 与 `Cache-Control`，符合 RFC 9110 §15.4.5 对 304 应包含 200 时会发送的缓存与验证器字段的要求。

## 14 常见误解

**误解 1：HTTP 是无状态的，所以 HTTP 不能维持登录状态。**
无状态是协议语义层的性质：每条请求孤立理解，连接不绑定用户。Cookie/Session/Token 是应用层在 HTTP 之上构建的会话机制。HTTP 本身也可以携带状态相关头字段，但它不要求服务器记住前一个请求。

**误解 2：HTTP/1.1 默认短连接，keep-alive 是额外开启的。**
反过来：HTTP/1.1 默认持久连接，`Connection: close` 才关闭；`keep-alive` 显式 opting-in 是 HTTP/1.0 的做法。许多框架/服务器默认行为（如某些 `BaseHTTPRequestHandler` 默认 `HTTP/1.0`）容易造成混淆。

**误解 3：`no-cache` 就是"不缓存"。**
`no-cache` 允许缓存存储，但每次复用前必须向源服务器验证；真正"不存储"的是 `no-store`。混淆两者会导致把该存的响应配置成完全不存（性能损失）或把不该存的配置成每次验证（浪费请求）。

**误解 4：`max-age` 用客户端本地时间判断是否过期。**
新鲜度计算基于响应的时间信息（`Date`、`Age`、接收时间），RFC 9111 用 `Expires − Date` 来减少时钟偏差影响；客户端本地时钟不直接决定响应是否新鲜，但本地实现细节可能影响缓存行为。

**误解 5：304 是错误响应，或者 304 的响应体为空意味着内容丢失。**
304 是"未修改"的条件响应：客户端已有有效表示，服务器不传输表示。304 不携带消息体是规范要求，并由 200 的缓存/验证器头更新存储元数据。

**误解 6：301/302 永远保留原请求方法。**
按 RFC 9110 §15.4.2/§15.4.3 的历史备注，用户代理**可以**把后续请求从 POST 改为 GET；307/308 才明确要求不改变方法。做接口重定向时若涉及 POST，应优先考虑 307/308 或 303（明确转 GET）。

**误解 7：HTTP/2 解决了队头阻塞。**
HTTP/2 消除了 HTTP/1.x 的应用层串行阻塞，但底层仍是 TCP；丢包或重排时所有流一起等待（RFC 9113 §1 原话）。HTTP/3 换到 QUIC 才把可靠性做到按流独立。

**误解 8：HTTP/3 一定比 HTTP/2 快，且可以直接取代 TCP 版。**
HTTP/3 依赖 UDP 可达与 QUIC 部署；UDP 被阻断时需回退 TCP 版本。性能取决于丢包、并发、连接建立与缓存配置；0-RTT 还有重放风险与限制。

**误解 9：HTTPS 加密后所有信息都不可见。**
TLS 隐藏 HTTP 内容，但 SNI、目标 IP、DNS 查询、流量大小与时间等元信息可能外泄（SNI 加密需要额外机制如 ECH，不属于 TLS 1.3 自身）；应用层授权也不由 TLS 负责。

**误解 10：安全方法就是"不会产生任何副作用"。**
"安全"是**语义上的只读承诺**：客户端不请求也不期待状态改变，抓取器/预取器可放心调用；服务器内部做日志、配额计数等不改变客户端可见语义的行为并不违反安全定义。同样，幂等不等于"重复请求没有副作用"，而是"重复请求的最终效果与一次相同"。

**误解 11：GET 可以带消息体，所以 GET 可以用来传复杂查询。**
RFC 9110 并未绝对禁止 GET 带消息体，但语义上未定义其用途，缓存、代理、服务器实现普遍不支持或忽略它，行为不可靠。复杂查询应改用 POST 或把参数放入 URI（注意长度与日志泄露风险）。

**误解 12：chunked 和 Content-Length 一起发最保险。**
发送方**不得**同时发送 `Transfer-Encoding` 与 `Content-Length`；接收方遇到两者并存应视为错误或按规范优先级处理并移除多余字段，否则正是请求走私的温床。

## 15 与前后知识的衔接

- 本篇是《TCP 协议核心机制》的应用层续篇：HTTP/1.1 的持久连接建立在 TCP 连接复用之上；HTTP/2 把多路复用在 TCP 之上做，因此无法绕开 TCP 的队头阻塞与拥塞控制；HTTP/3 把多路复用下沉到 QUIC，才改变传输层的阻塞模型。读的时候可以回看[[TCP 协议核心机制]]中"字节流与粘包"和"滑动窗口与拥塞控制"的讨论，对照 HTTP/1.1 的定界与 HTTP/2/3 的流控。
- TLS 1.3 的握手建立在 TCP 或 QUIC 之上，可与 TCP 握手/QUIC 连接建立一起看，理解"首字节延迟"的构成。
- 面试如何问这些内容，见配套的[[HTTP 协议核心机制（面试题）]]；自检清单见[[面试准备自检清单]]。

## 小结

1. **HTTP 语义与传输映射分离**：RFC 9110/9111 定义语义与缓存，RFC 9112/9113/9114 分别定义 HTTP/1.1、HTTP/2、HTTP/3 的报文与连接方式。
2. **HTTP 是无状态协议**：每条请求的语义孤立理解，连接不绑定用户；会话状态由 Cookie/Token 等应用层机制构建。
3. **角色**：用户代理、源服务器、代理/网关/隧道；中间件是缓存、版本转换与走私风险的所在。
4. **方法与性质**：安全方法只读（GET/HEAD/OPTIONS/TRACE），幂等方法可安全重试（PUT/DELETE 与安全方法）；POST 既不安全也不幂等；方法名大小写敏感。
5. **状态码**：1xx 信息、2xx 成功、3xx 重定向、4xx 客户端错误、5xx 服务端错误；原因短语只是建议；405 必须带 `Allow`，401 必须带 `WWW-Authenticate`，503 可带 `Retry-After`；301/302 可改方法，307/308 保留方法；304 无体；一批状态码允许启发式缓存。
6. **HTTP/1.1 消息定界**：按 RFC 9112 §6.3 的优先级确定长度；`Transfer-Encoding` 优先于 `Content-Length`；发送方不得同时发两者；请求走私源于解析歧义。
7. **持久连接与管线化**：HTTP/1.1 默认持久连接，`Connection: close` 关闭；管线化要求按序响应、受应用层队头阻塞限制，现代浏览器基本不用。
8. **缓存（RFC 9111）**：缓存键为方法 + URI（+`Vary`）；新鲜度按 `s-maxage → max-age → Expires−Date → 启发式` 取第一条；陈旧时需验证（304 更新复用）；不安全方法收到非错误响应后必须使目标 URI 失效；`no-cache` 要验证，`no-store` 不存储，`private` 禁止共享缓存。
9. **条件请求**：ETag 分强弱，强比较与弱比较规则不同；`If-None-Match` 存在时忽略 `If-Modified-Since`；`If-Match` 用于乐观并发控制。
10. **HTTP/2**：二进制 9 字节帧头、单连接多流、HPACK、逐流与连接流控；RFC 9113 弃用优先级信令；服务器推送实践困难；不解决 TCP 队头阻塞。
11. **HTTP/3**：HTTP 语义映射到 QUIC（UDP）；每个请求-响应一条 QUIC 流，流间独立，一条流丢包不影响其他流；QPACK 替代 HPACK；`Alt-Svc` / ALPN `h3` 发现；UDP 不通回退 TCP；0-RTT 有重放风险。
12. **TLS 1.3**：只保留 AEAD、移除静态 RSA/DH、强制前向保密、ServerHello 之后的握手消息全部加密、PSK 恢复、1-RTT 完整握手；0-RTT 不前向保密且不保证不可重放。
13. **版本对比**：版本号不代表语义差异，只改变报文编码与传输复用；升级收益取决于并发、丢包、缓存与部署条件；缓存与 TLS 配置往往比版本号更影响体验。

## 练习

1. 用 `curl -v` 访问一个支持 HTTP/2 的网站并强制 `--http1.1` 与 `--http2`，对比响应首行、连接复用、头部大小写与 `Alt-Svc` 头；如果有支持 HTTP/3 的环境，加 `--http3` 对比握手耗时（至少 5 次取中位数）。
2. 修改第 13 章脚本：把 `protocol_version` 改为 `"HTTP/1.0"` 运行，记录 `r.version` 与 `conn.sock` 的变化；再在服务端响应加 `Connection: keep-alive`（HTTP/1.0 下）观察是否能复用，并解释客户端仍需做什么才符合 HTTP/1.0 的扩展约定。
3. 在第 13 章服务端增加一个 `/etag` 路由：内容变化时 ETag 变化，并实现 `If-None-Match: *` 分支；分别用匹配、不匹配、`*` 三种条件请求验证 200/304/200 行为，对照 RFC 9110 §13.1.2 的评估顺序。
4. 写一个最小 HTTP/1.1 客户端解析器：从原始字节流中依次解析响应行、头部（大小写不敏感字段名）、空行，并按 §5.3 的规则处理 `Transfer-Encoding: chunked` 与 `Content-Length`（含 204/304 无体）；喂入 `Content-Length: 5` 后接 chunked 的构造报文，验证你的实现如何处理两者并存。
5. 给定响应：`Date: 10:00:00`、`Cache-Control: max-age=60, s-maxage=30`、`Age: 20`。分别计算私有缓存与共享缓存在 10:00:25 与 10:00:55 时是否新鲜；若此时用 `If-None-Match` 回源得到 304，说明缓存中的哪些元数据会被更新（参考 RFC 9111 §4.3）。
6. 用 `http.server` 写一个支持 `If-Modified-Since` 的服务端（`Last-Modified` 精确到秒），在 1 秒内连续修改内容两次并请求，观察 `Last-Modified` 的局限；改用 ETag 重复实验，对比结果。
7. 画时序图说明 HTTP/1.1 管线化下"请求 A 慢、请求 B 快"的响应顺序，以及为什么客户端仍要等待 A；再画出 HTTP/2 同一场景下流 1 与流 2 的帧交错。
8. 模拟 TCP 丢包讨论（可结合 TCP 笔记的拥塞控制）：HTTP/2 单连接多流与 HTTP/3 同连接多流各 10 个流，其中一个流的包丢失。分别说明哪些流被阻塞、为什么；如果 HTTP/2 改用 6 条 TCP 连接，阻塞范围如何变化？
9. 针对下列场景选择状态码并写出必要响应头：①已认证但无权访问管理员接口；②接口要求认证但未带凭据；③资源被永久迁移且客户端是 POST；④资源当前 ETag 与 `If-Match` 不匹配的 PUT；⑤服务器维护中，预计 10 分钟后恢复；⑥客户端向只支持 GET 的端点发 POST。
10. 阅读 RFC 8446 §2.2 与 §2.3，说明 PSK 恢复为什么能省去证书与 `CertificateVerify`，以及在什么情况下 PSK-only 恢复会失去前向保密；0-RTT 为什么不能用于 `POST` 等非幂等请求（结合 RFC 8470）。
11. 结合缓存规则设计一个 API 的缓存策略：列表接口（数据每分钟变化、允许多用户共享）、详情接口（按用户权限不同而不同）、用户资料接口（含敏感信息、私有）、创建接口（POST）。分别给出 `Cache-Control`、`Vary`、验证器与失效策略，并说明哪些响应应禁止共享缓存。
12. 比较 HTTP/2 与 HTTP/3 发现与协商路径：分别写出浏览器从已知 `https://` 源站到使用 HTTP/3 的完整步骤（含 `Alt-Svc`、ALPN、UDP 失败回退），并指出哪一步会增加首包延迟。

---

> 本章由 Agent 按用户指派产出（`status: seed`），依据 RFC 9110（STD 97）、RFC 9111（STD 98）、RFC 9112（STD 99）、RFC 9113、RFC 9114、RFC 9000、RFC 8446 与 RFC 5789、RFC 5861、RFC 6585、RFC 7541、RFC 8470 整理，待用户审阅后自行调整状态。文中标注「本机实测」的脚本与输出来自 Linux + Python 3.14.10，端口号随运行变化；具体浏览器、反向代理、CDN 与 QUIC 实现的默认参数（空闲超时、启发式缓存比例、0-RTT 开关、推送策略等）与规范取值可能不同，以对应实现文档为准。TLS 的密码学细节（HKDF 展开、记录层、证书链验证与吊销检查）、Cookie 安全属性、CORS、WebSocket 与 HTTP 缓存扩展（stale-while-revalidate、stale-if-error、immutable 等）未在本章展开。
