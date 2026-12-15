---
uid: 2026-12-15-0005
title: TCP 协议核心机制
type: concept
domain: 架构与基础设施
stack: network
topic: 网络/TCP
status: seed
created: 2026-12-15
updated: 2026-12-15
source:
  - 用户指派：《面试准备自检清单》阶段一 P0「TCP/IP：三次握手四次挥手、滑动窗口、拥塞控制、粘包」；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
  - https://www.rfc-editor.org/rfc/rfc9293.html
  - https://www.rfc-editor.org/rfc/rfc768.html
  - https://www.rfc-editor.org/rfc/rfc6298.html
  - https://www.rfc-editor.org/rfc/rfc5681.html
  - https://www.rfc-editor.org/rfc/rfc1122.html
  - https://www.rfc-editor.org/rfc/rfc7323.html
  - https://www.rfc-editor.org/rfc/rfc9114.html
related:
  - "[[TCP 协议核心机制（面试题）]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/架构与基础设施
  - stack/network
  - type/concept
  - status/seed
---

# TCP 协议核心机制

绝大多数后端故障最终都会落到传输层：连接建不上、间歇性超时、连接被重置、吞吐上不去、TIME-WAIT 堆积。这些现象单独看都像「网络抖动」，放回 TCP 的规范里却各有明确的机制来源。

本章以当前 TCP 标准 **RFC 9293**（STD 7，2022 年 8 月，废止 RFC 793 等 7 篇文档，并更新 RFC 1011、1122、5961）为主线，配合 UDP（RFC 768）、重传定时器（RFC 6298）、拥塞控制（RFC 5681）、主机要求（RFC 1122）与 TCP 扩展（RFC 7323）。凡是实现细节，文中会明确标注「实现相关」或「本机实测」；本机实测环境为 Python 3.14.10、Linux。

阅读顺序建议：先理解 TCP 提供的服务约定（第 1、2 章），再进入连接生命周期（第 3–5 章），然后是数据阶段的可靠性与速率控制（第 6–8 章），最后把 UDP、粘包这些常被混淆的边界一次说清（第 9、10 章）。

## 1 分层模型中的 TCP 与 UDP

### 1.1 IP 负责什么，传输层补什么

TCP/IP 协议族按层组织。网络层（IP）提供的是**主机到主机**的尽力交付：它负责寻址、路由和转发数据报，但不保证送达、不保证顺序、不保证不重复，也不关心主机上哪个进程在收发。

传输层在 IP 之上补上**进程到进程**的通道，由端口号区分进程。同一层有两种取向截然不同的协议：

- **TCP**：面向连接、可靠、有序的字节流。
- **UDP**：无连接、保留消息边界的数据报，交付和去重都不保证。

```mermaid
flowchart TB
    subgraph app["应用层"]
        h["HTTP / TLS / DNS / 自定义协议"]
    end
    subgraph transport["传输层"]
        t["TCP<br/>可靠 · 有序 · 字节流"]
        u["UDP<br/>数据报 · 不保证送达"]
    end
    subgraph net["网络层（IP）"]
        ip["IPv4 / IPv6<br/>寻址 · 路由 · 尽力交付"]
    end
    subgraph link["链路层"]
        l["以太网 / Wi-Fi / 虚拟网卡"]
    end
    h --> t
    h --> u
    t --> ip
    u --> ip
    ip --> l
    classDef appc fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef tcpc fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef udpc fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef ipc fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
    class h appc
    class t tcpc
    class u udpc
    class ip,l ipc
```

### 1.2 TCP 的服务约定

RFC 9293 §2.2 把 TCP 的核心约定压缩成一句话，后面再补上三条性质：

1. **可靠、有序的字节流**：「TCP provides a reliable, in-order, byte-stream service to applications.」应用看到的是一串有序字节，而不是一条条离散消息。
2. **分段承载**：应用字节流被切成 TCP 段（segment），每个段装在一个 IP 数据报里发送。
3. **可靠性的具体含义**：靠序列号检测丢包、靠逐段校验和检测错误、靠重传纠正（「TCP reliability consists of detecting packet losses (via sequence numbers) and errors (via per-segment checksums), as well as correction via retransmission.」）。
4. **面向连接，但不自带活性检测**：「TCP is connection oriented, though it does not inherently include a liveness detection capability.」——这句话解释了为什么 TCP keep-alive 是可选机制，以及为什么应用层还需要自己的心跳。
5. **单播**：规范只支持单播交付；任播应用可以在不改 TCP 的前提下跑，但存在因下层转发变化而不稳定的风险。

请注意第 1 条与第 2 条之间的落差：**字节流**是给应用的承诺，**段**是协议内部的切分方式；应用的一次写操作既不等于一个段，也不保证被对端一次读操作取走。第 10 章「粘包与拆包」全部由此而来。

### 1.3 本章引用的规范及其分工

| 文档 | 地位 | 管什么 |
|---|---|---|
| RFC 9293（STD 7） | 现行 TCP 标准，2022-08 | 段格式、状态机、连接建立与关闭、重传、窗口、keep-alive 等主体规范 |
| RFC 1122 | 主机软件要求 | 早期主机实现要求，9293 已替代其中与 TCP 相关的部分 |
| RFC 6298 | 标准轨，2011-06 | 重传超时（RTO）的计算算法 |
| RFC 5681 | 标准轨，2009-09（废止 RFC 2581） | 慢启动、拥塞避免、快重传、快恢复四个拥塞控制算法 |
| RFC 7323 | 标准轨，2014-09 | 窗口缩放与时间戳选项等高性能扩展 |
| RFC 768 | 1980-08 | UDP |
| RFC 9114 | 标准轨，2022-06 | HTTP/3，间接说明 TCP 的边界（第 13 章） |

## 2 TCP 段格式与连接标识

### 2.1 四元组与端口

一条 TCP 连接由四个值唯一标识：**源 IP、源端口、目的 IP、目的端口**。服务端在同一个监听端口上能同时服务大量客户端，靠的就是四元组中至少有一个值不同。前文 ISN 生成公式中的参数正是这四元组加一个密钥（RFC 9293 §3.4.1），可见它也是实现层面的连接标识。

### 2.2 头部字段逐项

TCP 头部最短 20 字节，带选项时按 4 字节对齐扩展。RFC 9293 §3.1 的字段定义如下：

| 字段 | 宽度 | 含义 |
|---|---|---|
| Source Port / Destination Port | 各 16 位 | 源端口、目的端口 |
| Sequence Number | 32 位 | 本段第一个数据字节的序号；SYN 置位时它是初始序列号 ISN，第一个数据字节为 ISN+1 |
| Acknowledgment Number | 32 位 | ACK 置位时，表示发送方期望收到的下一个序号；连接建立后总是携带 |
| Data Offset | 4 位 | TCP 头部的 32 位字数，即数据从哪里开始；含选项时仍是 32 位的整数倍 |
| Reserved | 4 位 | 保留，发送时置零，接收时忽略未实现扩展对应的位 |
| Control bits（标志位） | 8 位 | CWR、ECE、URG、ACK、PSH、RST、SYN、FIN |
| Window | 16 位 | 从确认号所指字节开始，本段发送方愿意接收的数据字节数；使用窗口缩放扩展时该值需要移位 |
| Checksum | 16 位 | 头部、数据与伪首部的 16 位反码和的反码 |
| Urgent Pointer | 16 位 | URG 置位时有效，指向紧急数据之后的字节序号 |
| Options | 可变 | 如 MSS、窗口缩放、时间戳等；长度按 4 字节对齐 |

两个容易忽略的点：

- **窗口字段是无符号数**。规范专门强调必须按无符号处理（MUST-1），否则大窗口会被看成负窗口；推荐内部用 32 位保存收发窗口。
- **窗口字段只有 16 位，但窗口可以远大于 64 KB**。窗口缩放选项（RFC 7323 §2）把窗口扩展为 30 位，用 16 位字段承载一个移位后的值，缩放因子以 2 的幂编码在 SYN 段中协商，最大指数为 14，对应最大接收窗口 1 GiB（2^(14+16)）。缩放选项只在 SYN 段发送，因此每个方向的缩放因子在连接建立时就固定了。

### 2.3 八个标志位

| 标志 | 含义 | 备注 |
|---|---|---|
| SYN | 同步序列号，建立连接 | 消耗一个序号 |
| FIN | 发送方没有更多数据 | 消耗一个序号 |
| ACK | 确认号字段有效 | 不消耗序号 |
| RST | 重置连接 | 异常终止或有报文不匹配时使用 |
| PSH | 推送功能 | 让接收端尽快把数据交给应用；实际如何实现由系统决定 |
| URG | 紧急指针有效 | 9293 §3.8.5：新应用不应使用紧急机制（SHLD-13），但实现仍必须支持（MUST-30） |
| CWR / ECE | 显式拥塞通知（ECN） | 来自 RFC 3168；9293 把控制位更新为包含这两位 |

PSH 常被误解成「立即发送」开关：RFC 9293 §3.7.4 在讲 Nagle 算法时明确写道，发送端会在有未确认数据时缓冲所有用户数据——「regardless of the PSH bit」（不管 PSH 位如何）。是否立即发包由 Nagle、发送窗口、拥塞窗口等共同决定，应用不能靠 PSH 绕过。

### 2.4 选项

RFC 9293 §3.2 列出必选选项集合中的三种基本选项：选项列表结束（Kind 0）、无操作填充（Kind 1）、最大段大小 MSS（Kind 2）。MSS 选项只能出现在 SYN 段中（MUST-65）；它通告的是**发送方愿意接收的最大段大小**，受 IP 重组上限约束。现代栈常见的窗口缩放、时间戳（RFC 7323 定义）属于可选扩展；实现必须忽略自己不认识的选项（MUST-50），这保证了协议的可扩展性。

### 2.5 校验和与伪首部

TCP 校验和覆盖头部、数据，以及一个**伪首部**：IPv4 下是 96 位（源地址、目的地址、零、协议号、TCP 长度），IPv6 下是 320 位（RFC 9293 §3.1）。把伪首部算进去，是为了让 TCP 连接能发现自己被错误路由的段。

校验和是 16 位反码求和，能发现传输中的比特错误，但它不是密码学校验——它无法防御有意构造的篡改。需要完整性与身份认证时，必须依靠上层协议（例如 TLS）。

## 3 序列号、确认号与字节流

### 3.1 每个方向单独编号

TCP 是全双工的，两个方向各自维护**发送序列号**与**接收序列号**：本端的初始发送序列号（ISS）由自己选定，初始接收序列号（IRS）在连接建立过程中从对端学到（RFC 9293 §3.4.1）。序列号空间是 32 位、按 2^32 取模回绕的，「按字节」编号而不是「按段」编号。

发送端维护三个关键变量（RFC 9293 §3.8.1、§3.3.1）：

- `SND.UNA`：最老的、尚未被确认的序号（Send Unacknowledged）。
- `SND.NXT`：下一个要发送的序号（Send Next）。
- `RCV.NXT`：期望收到的下一个序号（Receive Next）。

数据流动时三者这样推进：发送一段，`SND.NXT` 前进该段数据长度；接收方接受一段，`RCV.NXT` 前进并发出确认；发送方收到确认，`SND.UNA` 前进。若一切空闲且全部确认，三者相等。

### 3.2 初始序列号（ISN）为什么要选得随机

RFC 9293 §3.4.2 解释了两个互相加强的目标：避免旧连接的延迟段混入新连接；防止离线攻击者预测 ISN（若 ISN 可被猜中，攻击者可伪造段）。

规范要求实现用一个 32 位、大致每 4 微秒加一的「时钟」驱动 ISN 选择（MUST-8），并推荐形式：

```text
ISN = M + F(localip, localport, remoteip, remoteport, secretkey)
```

其中 M 是 4 微秒计时器，F 是连接四元组与密钥的伪随机函数，且 F 不能从外部推算（MUST-9）。该时钟约每 4.55 小时回绕一次，远长于规范取值的最大段生存期 MSL（2 分钟），从而保证同一个四元组两次连接的 ISN 不会在 MSL 内重叠。

### 3.3 SYN 和 FIN 占用序号，ACK 不占

这是理解握手和挥手时 ACK 号为什么「多 1」的关键（RFC 9293 §3.5、§3.6）：

- SYN 占一个序号：SYN 的序号是 ISN，对方确认号要回 `ISN + 1`。
- FIN 占一个序号：FIN 的序号之后，对方的确认号同样要加 1。
- 纯 ACK 不占序号：9293 §3.5 的 Figure 6 用一句话点明——「the ACK does not occupy sequence number space (if it did, we would wind up ACKing ACKs!)」。

### 3.4 累积确认与重复 ACK

TCP 的确认号是**累积的**：确认号 N 表示「N 之前的所有字节都已收到，下一个期望 N」。这种设计让确认能容忍途中部分段丢失；丢包信息则通过**重复 ACK**暴露出来——接收方收到乱序段时，会立刻再次 ACK 它期望的那个序号。RFC 5681 §3.2 要求接收方对乱序段「SHOULD send an immediate duplicate ACK」，这为发送方的快重传提供了信号。

## 4 三次握手：建立连接

### 4.1 过程

RFC 9293 §3.5 的「three-way handshake」是建立连接的标准过程。以主动打开方 A、被动打开方 B 为例（9293 §3.5 的描述与 Figure 6）：

```mermaid
sequenceDiagram
    participant C as 客户端 A（主动打开）
    participant S as 服务端 B（被动打开）
    Note over C,S: 双方各自提出 ISN，并确认对方 ISN
    C->>S: SYN=1, seq=100（SYN 占 1 个序号）
    Note over S: LISTEN → SYN-RECEIVED
    S->>C: SYN=1, ACK=1, seq=300, ack=101（300 是 B 的 ISN）
    Note over C: SYN-SENT → ESTABLISHED
    C->>S: ACK=1, seq=101, ack=301（确认 B 的 SYN）
    Note over S: SYN-RECEIVED → ESTABLISHED
```

几个细节：

- 第一个 SYN 之后，A 进入 SYN-SENT；B 收到后进入 SYN-RECEIVED 并回 SYN+ACK；A 收到 SYN+ACK 进入 ESTABLISHED 并回 ACK；B 收到 ACK 也进入 ESTABLISHED。
- B 的 SYN 和 ACK 合在一个段里发送，所以叫「三次」而不是四次。
- 第三次报文理论上可以携带数据，但接收方在确认连接进入 ESTABLISHED 之前不会把数据交给应用（9293 §3.5：数据先缓冲，直到确认有效）。

### 4.2 为什么必须三次，而不是两次

RFC 9293 §3.5 给出了首要原因：「The principal reason for the three-way handshake is to prevent old duplicate connection initiations from causing confusion.」（防止旧的重复连接建立请求造成混乱。）网络里可能滞留着上一次连接的旧 SYN；如果服务端只靠「收到 SYN 就建立」，一个迟到多年的旧 SYN 就能骗它建出一条永远等不到数据的连接。

三次握手的价值在于：双方都必须确认**对方当前这次**的 ISN 并回显在 ACK 里，旧的、不匹配的 SYN 会在第三个报文（或 RST）处露馅。9293 §3.5 的 Figure 8 展示了这个恢复过程：B 收到迟到旧 SYN（seq=90）后回 SYN+ACK（ack=91），A 发现确认号不是自己发的 100，于是发 RST，B 回到 LISTEN。

顺带回答一个常见追问「三次是为了确认双方都能收发吗」：确认双向可达是握手带来的**结果**，但规范写明的主要目的是防止旧重复 SYN 造成连接混乱、同步双方 ISN。只背「确认双向收发」容易在追问「两次行不行」时答不到点上。

### 4.3 同时打开（Simultaneous Open）

如果双方几乎同时在同一个「四元组」上发起主动打开，各自都会先发 SYN，然后收到对方不带确认的 SYN，状态从 SYN-SENT 转入 SYN-RECEIVED，再各回一个 SYN+ACK（RFC 9293 §3.5 Figure 7）。规范要求实现必须支持同时打开（MUST-10）——尽管在客户端-服务端模型里很少见。

### 4.4 MSS 在握手中协商

MSS 选项只出现在 SYN 段中：A 的 SYN 通告「我最多能收多大的段」，B 的 SYN+ACK 也通告自己的值。如果对端没送 MSS 选项，IPv4 下发送方必须假定默认发送 MSS 为 536 字节（576 − 40，即最小 IPv4 MTU 减去 IP 与 TCP 头），IPv6 下为 1220 字节（1280 − 60）（RFC 9293 §3.7.1）。实际发送段大小还要再与 IP 层允许的最大传输大小取较小值。

### 4.5 半开连接、RST 与半连接

RFC 9293 §3.5.1 定义**半开连接**（half-open）：对端已经关闭或重置、或两端因故障/重启失去同步，而本端仍以为连接存在。这种连接在任意方向尝试发送数据时会收到 RST 并被中止。典型场景是对端机器重启后重新发 SYN（9293 Figure 9）：仍处于 ESTABLISHED 的旧端回 ACK，重启端发现 ACK 不对，回 RST。

RFC 9293 §3.5.3 规定了对 RST 的处理：先校验其序号是否在窗口内；LISTEN 状态收到 RST 忽略；SYN-RECEIVED 且原先来自 LISTEN 的，回到 LISTEN；其余情况中止连接并通知应用、进入 CLOSED。**不存在连接（CLOSED 状态）时收到任何非 RST 段，都要回 RST**（9293 §3.5.2 规则 1），这就是「往没监听的端口连会被拒绝」的规范依据。

## 5 四次挥手：终止连接

### 5.1 全双工关闭 = 两个方向各关一次

RFC 9293 §3.6 规定，CLOSE 操作只表示「我这边没有更多数据要发送」，语义是**单向**的：调用 CLOSE 的一方仍可以继续接收，直到对端也关闭。因为两个方向互相独立，正常关闭需要交换两对 FIN/ACK，形成四次报文。

```mermaid
sequenceDiagram
    participant A as 主动关闭方 A
    participant B as 被动关闭方 B
    Note over A,B: 全双工连接：两个方向分别发送 FIN 并确认
    A->>B: FIN, ACK（A 不再发送数据）
    Note over A: FIN-WAIT-1
    B-->>A: ACK（B 的读方向收到 FIN）
    Note over B: CLOSE-WAIT（等本端应用 close）
    Note over A: FIN-WAIT-2
    B->>A: FIN, ACK（B 也关闭发送方向）
    Note over B: LAST-ACK
    A-->>B: ACK
    Note over A: TIME-WAIT（等待 2MSL）
    Note over B: CLOSED
    Note over A: 2MSL 后进入 CLOSED
```

### 5.2 状态与谁的职责

| 状态 | 出现在哪一侧 | 含义（RFC 9293 §3.3.2） |
|---|---|---|
| FIN-WAIT-1 | 主动关闭方 | 已发 FIN，等对端确认或对端也发 FIN |
| FIN-WAIT-2 | 主动关闭方 | 已收到 FIN 的 ACK，等对端的 FIN |
| CLOSE-WAIT | 被动关闭方 | 已收到对端 FIN，等**本端应用**调用 close |
| LAST-ACK | 被动关闭方 | 已发 FIN，等最后一个 ACK |
| TIME-WAIT | 主动关闭方 | 等足够时间，确保对端收到 ACK，并让旧延迟段衰减 |
| CLOSED | 任意一端 | 没有连接状态 |

这张表能直接解释线上最常见的两种连接堆积：

- **CLOSE-WAIT 堆积**：被动关闭方收到了对端 FIN 并回了 ACK，但本端应用一直不 close（连接泄漏、线程卡死、没设超时）。RFC 9293 §3.6 写得很清楚：收到 FIN 的 TCP 端会 ACK 但不会发自己的 FIN，直到它的用户也 CLOSE。所以 CLOSE-WAIT 堆积几乎总是应用层代码问题，不是网络问题。
- **TIME-WAIT 堆积**：主动关闭方（通常是高并发的客户端或反向代理）在关闭后停留在 TIME-WAIT，属于正常协议行为，见下节。

### 5.3 半关闭与 `shutdown(SHUT_WR)`

RFC 9293 §3.6.1 指出，连接可以在一个方向上关闭而另一个方向继续发送。应用层通常用「半关闭」利用这一点：告诉对端「我的请求说完了」，然后继续读对端的响应。在 POSIX 套接字里对应 `shutdown(fd, SHUT_WR)`，它发送 FIN 但保留读方向；而 `close()` 会同时关闭两个方向的套接字句柄。

### 5.4 TIME-WAIT 为什么存在，要等多久

RFC 9293 §3.3.2 对 TIME-WAIT 的定义给出两个目的：

1. 确保对端收到了本端对它 FIN 的 ACK（如果该 ACK 丢失，对端会重传 FIN，本端仍能重发 ACK）。
2. 避免上一次连接的旧延迟段影响同一四元组上的新连接。

规范要求主动关闭方在 TIME-WAIT 停留 2×MSL（MUST-13），而 RFC 9293 §3.4.2 取 MSL 为 2 分钟——即规范意义上 2MSL 为 4 分钟。具体实现常采用更短的固定值（属实现选择，以本机内核行为为准）。TIME-WAIT 只在**主动关闭方**出现；如果希望由某一方承担 TIME-WAIT，就应该让另一方先关闭。

### 5.5 同时关闭

双方几乎同时调用 close 时，各自发出 FIN 后进入 FIN-WAIT-1，收到对方的 FIN 后进入 CLOSING（而不是 FIN-WAIT-2），互相确认后双方都进入 TIME-WAIT（RFC 9293 §3.6 Figure 13）。

### 5.6 异常终止：RST

RST 用于中止连接而非优雅关闭。常见触发场景在规范里都有依据：

- 连接不存在（CLOSED）时收到非 RST 段，回 RST（§3.5.2 规则 1）。
- 某端应用直接关闭套接字而接收缓冲区中仍有未读数据，实现可能发 RST 表示数据丢失（§3.6.1 SHLD-3，交由实现决定）。
- 半开连接上收到对端发来的旧连接数据时，对方会用 RST 告知（§3.5.1）。
- 连接处于同步状态时收到窗口外的段，规范要求回一个空的 ACK（§3.5.2 规则 3）；不适用的连接（如 SYN-SENT 收到不可接受的 ACK）则回 RST。

### 5.7 用 `ss` 观察连接状态

Linux 上可以用 `ss` 观察这些状态（本机实测）：

```bash
ss -tan                      # 查看所有 TCP 套接字
ss -tan state time-wait      # 只看 TIME-WAIT
```

第 11 章会用一个可运行脚本验证主动关闭方确实进入 TIME-WAIT。

## 6 可靠传输：确认、超时与重传

### 6.1 可靠性的三块拼图

RFC 9293 §2.2 把可靠性拆成三件事：用序列号检测丢包、用逐段校验和检测比特错误、用重传纠正。序列号和累积确认保证了**有序与去重**；校验和挡掉**损坏**；重传定时器（RTO）处理**沉默**。

> 注意：TCP 的可靠是「尽力可靠」——它保证在连接存活期间按序交付已确认的字节；一旦连接被 RST、超时中止或主机断电，未确认的数据就丢了。可靠性约束的是**单条连接内**，不是跨连接的事务语义。

### 6.2 RTO 怎么算：RFC 6298

超时时间不能拍脑袋定，RFC 9293 §3.8.1 要求 RTO 必须按 RFC 6298 计算（MUST-18），其中包含用于取样 RTT 的 Karn 算法。RFC 6298 §2 的核心算法：

- 维护两个变量：平滑往返时间 `SRTT` 与往返时间变化量 `RTTVAR`。
- 首次测量到 RTT 之前，RTO 设为 **1 秒**（RFC 6298 §2.1，推荐值；旧版曾用 3 秒）。
- 第一次测得 `R` 时：`SRTT = R`，`RTTVAR = R/2`，`RTO = SRTT + max(G, 4 × RTTVAR)`（K = 4，G 为时钟粒度）。
- 后续测得 `R'` 时：
  - `RTTVAR = (1 − β) × RTTVAR + β × |SRTT − R'|`，β = 1/4；
  - `SRTT = (1 − α) × SRTT + α × R'`，α = 1/8；
  - 仍按 `RTO = SRTT + max(G, 4 × RTTVAR)` 更新。
- 计算出的 RTO 若小于 **1 秒**，建议向上取整到 1 秒（§2.4）。
- 可以给 RTO 设上限，但上限至少 **60 秒**（§2.5）。

### 6.3 Karn 算法与指数退避

RFC 6298 §3 规定 RTT 取样必须使用 Karn 算法：**重传过的段不能用来取样 RTT**，因为收到 ACK 时无法判断它对应第一次发送还是重传的那次。RFC 6298 §5.5 要求对同一段连续重传时对 RTO 做指数退避；9293 §3.8.2 也把「exponential backoff of RTO」列为必须实现的基本拥塞控制算法之一。若重传超过阈值仍无响应，连接会被判定失败并中止（9293 §3.8.3，R1/R2 两个阈值）。

### 6.4 快速重传的先决条件：重复 ACK

如果每丢一个段都等 RTO 超时，吞吐会很差。RFC 5681 §3.2 规定，发送方收到**3 个重复 ACK**（没有新数据被确认、且确认号停留在同一个值的 ACK）就应当认为某段丢失，**不等 RTO 到期直接重传**——这就是快重传，留到第 8 章与拥塞控制一起展开。

### 6.5 乱序不等于丢包

网络可能重排段。接收方看到乱序段时，RFC 5681 §3.2 推荐立即发重复 ACK 并把它缓冲起来；一旦缺失的段到达、填补了空洞，ACK 会一次跳跃确认一大段数据（累积确认）。因此发送端看到的「跳变的 ACK」本身就是对乱序的消化结果。

## 7 流量控制：滑动窗口、零窗口、Nagle 与延迟确认

### 7.1 接收窗口 rwnd 与发送窗口

TCP 的流量控制是**接收方驱动的**：接收方在每个段（通常是 ACK）里用 Window 字段通告自己还能接收多少字节，这就是接收窗口 `rwnd`。RFC 9293 §3.8.6 的表述是：每个段中的窗口字段表示该段发送者（即数据接收方）当前准备接收的序号范围。

发送方的视图是一条滑动窗口：

```mermaid
flowchart LR
    a["已确认<br/>SND.UNA 左侧"] --> b["已发送未确认<br/>SND.UNA 到 SND.NXT"] --> c["可发送<br/>窗口内剩余空间"] --> d["不可发送<br/>窗口右沿之外"]
    w["发送窗口：SND.UNA 到 SND.UNA + SND.WND<br/>实际可发送量还受拥塞窗口 cwnd 限制，取 min(cwnd, rwnd)"] -.-> c
    classDef done fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef flight fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef usable fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef out fill:#f3f4f6,stroke:#6b7280,color:#1f2937
    class a done
    class b flight
    class c usable
    class d,w out
```

窗口左沿随确认向右滑动（`SND.UNA` 前进），右沿随接收方通告的新窗口移动。RFC 5681 §2 对发送上限的定义很明确：发送方不得发送序号高于「已确认的最大序号 + min(cwnd, rwnd)」的数据。**流量控制（rwnd）保护接收方，拥塞控制（cwnd）保护网络**，两者取小值。

### 7.2 不要缩小窗口与零窗口探测

RFC 9293 §3.8.6 强烈不建议缩小窗口（把右沿向左移）：接收方 SHOULD NOT 缩小窗口（SHLD-14），发送方则必须对窗口缩小鲁棒（MUST-34）。窗口一旦缩到 0，发送方必须**探测**（MUST-35）：

- 零窗口探测（Zero-Window Probing）：即使发送窗口为 0，发送方也要定期发送至少 1 字节的新数据或重传，以「试探」窗口是否打开（§3.8.6.1，MUST-36）。
- 首个零窗口探测建议在窗口为零持续了一个 RTO 之后发出（SHLD-29），之后探测间隔按指数退避增长（SHLD-30）。
- 接收方保持零窗口时，仍必须对到达的段回 ACK，携带期望的下一序号与当前零窗口。

零窗口探测解决的死锁是：接收方腾出缓冲区后发出的「窗口更新」ACK 本身可能丢失（纯 ACK 不会被可靠重传，见 7.5），没有探测机制双方就会互相等待。

### 7.3 糊涂窗口综合征与 Nagle 算法

**糊涂窗口综合征（Silly Window Syndrome, SWS）** 是 RFC 9293 §3.8.6.2 描述的一种性能退化：接收方一点一点挪动窗口右沿、发送方每次只发很小一段，导致网络上充斥小包、吞吐极差。两端都要避免：

- 接收方算法（§3.8.6.2.2）：不要在缓冲区刚空出一点点时立刻通告只增大几个字节的窗口；等一下再通告，避免小窗口增量。
- 发送方算法（§3.8.6.2.1）与 **Nagle 算法**（§3.7.4，源自 RFC 896）互补：Nagle 的规则是——**只要还有未确认的数据（SND.NXT > SND.UNA），发送端就把所有用户数据先缓冲**，直到未确认数据被确认，或者能凑出一个完整大小的段（Eff.snd.MSS 字节）再发送。

Nagle 算法的规范口径（§3.7.4）：

- 实现 SHOULD 实现 Nagle 来合并短段（SHLD-7）。
- 应用程序**必须**能按连接禁用 Nagle（MUST-17）——这就是 `TCP_NODELAY` 的规范依据。
- 即使启用 Nagle，发送仍受慢启动限制。

### 7.4 延迟确认，以及它和 Nagle 的相互影响

接收方不必每收到一个数据段就立刻 ACK。RFC 9293 §3.8.6.3 定义了**延迟确认**：接收方 SHOULD 实现（SHLD-18），但延迟不能过分——**必须小于 0.5 秒**（MUST-40），并且建议至少每收到两个满尺寸段就发一个 ACK（SHLD-19）。RFC 5681 §4.2 给出了同样的口径（至少每两个满尺寸段一个 ACK，首个未确认包在 500 ms 内必须确认），并补充：乱序段、填补空洞的段应立即确认，以加速丢包恢复。

这里有一个经典的交互问题，9293 §3.7.4 自己已经点明：「there can be problematic interactions between the Nagle algorithm and delayed acknowledgments」。场景是：发送方写一小段数据后等待 ACK 才发下一段（Nagle），而接收方在等「第二个段」或「500 ms 定时器」才回 ACK（延迟确认），双方各等各的，延迟被拉满。这也是延迟敏感协议常设置 `TCP_NODELAY` 的原因之一。具体到某个协议是否该禁用 Nagle，属于选择/判断，不在本文下结论。

### 7.5 纯 ACK 不可靠

RFC 9293 §3.8.4 提醒：**不含数据的 ACK 段不会被 TCP 可靠传输**（没有自己的重传定时器）。所以「窗口更新迟到/丢失」「重复 ACK 恰好丢失」都是正常现象；协议通过零窗口探测、累积确认与发送方超时等机制弥补，而不是给每个 ACK 单独重传。

## 8 拥塞控制：慢启动、拥塞避免、快重传、快恢复

### 8.1 为什么需要 cwnd

接收窗口只告诉发送方「对端还能收多少」，没有告诉它「路径还能承受多少」。若发送方按 rwnd 猛灌，网络中间设备会排队、丢包，甚至引发**拥塞崩溃**（congestion collapse）。RFC 9293 §3.8.2 因此要求 TCP 端点必须实现基本拥塞控制算法：慢启动、拥塞避免、RTO 指数退避（MUST-19）。拥塞窗口 `cwnd` 是**发送方自己维护的、对网络承载能力的估计**。

### 8.2 四个算法（RFC 5681）

RFC 5681 是当前拥塞控制的标准轨描述，四个算法互相缠绕：

1. **慢启动（Slow Start）**：当 `cwnd < ssthresh` 时使用。每收到确认新数据的 ACK，`cwnd += min(N, SMSS)`（N 为该 ACK 新确认的字节数）——大致每经过一个 RTT，cwnd 翻倍。初始窗口（IW）按 SMSS 分三档（RFC 5681 §3.1）：
   - SMSS > 2190 字节：IW = 2 × SMSS（不超过 2 段）；
   - 1095 < SMSS ≤ 2190 字节：IW = 3 × SMSS（不超过 3 段）；
   - SMSS ≤ 1095 字节：IW = 4 × SMSS（不超过 4 段）。
   并且 SYN/ACK 与其 ACK 不得增大拥塞窗口。
2. **拥塞避免（Congestion Avoidance）**：当 `cwnd > ssthresh` 时使用。每经过一个 RTT，cwnd 大约增加 1 个 SMSS（规范要求每次增量不超过 SMSS，并推荐按被确认字节计数）。
3. **快重传（Fast Retransmit）**：收到 3 个重复 ACK 就立即重传缺失段，不等 RTO（RFC 5681 §3.2）。
4. **快恢复（Fast Recovery）**：进入快重传时，令 `ssthresh = max(FlightSize/2, 2 × SMSS)`（FlightSize 是已发出未确认的数据量），`cwnd = ssthresh + 3 × SMSS`（把已离开网络、被接收方缓冲的 3 个段计入膨胀的窗口）；之后每收到一个额外重复 ACK，`cwnd += SMSS`；等到下一个确认新数据的 ACK 到来，把 `cwnd` 降回 `ssthresh`（deflate），进入拥塞避免。

### 8.3 超时与重复 ACK 的区别

两种丢包信号在规范里的处理不同：

| 信号 | 判据 | ssthresh | cwnd |
|---|---|---|---|
| 重传超时（RTO） | 定时器到期 | `max(FlightSize/2, 2 × SMSS)`（若同一段已超时重传过，则 ssthresh 保持不变） | 最多 1 × SMSS（Loss Window），重新慢启动 |
| 3 个重复 ACK | 乱序到达的段说明后续段已离开网络 | `max(FlightSize/2, 2 × SMSS)` | `ssthresh + 3 × SMSS`，快恢复；收到新 ACK 后回落到 `ssthresh` |

直觉区别：超时意味着「连回音都没有」，网络可能严重拥塞，所以把 cwnd 打回 1 个段重来；3 个重复 ACK 说明后续包还在陆续到达，路径仍然通，只是中间丢了一个，所以只减半而不是归零。

```mermaid
flowchart TD
    start["连接建立：cwnd = IW<br/>按 SMSS 取 2–4 个段"] --> ss["慢启动：cwnd 低于 ssthresh<br/>每收到新数据 ACK：cwnd += min(N, SMSS)<br/>约每 RTT 翻倍"]
    ss -->|"cwnd 超过 ssthresh"| ca["拥塞避免：cwnd 高于 ssthresh<br/>每 RTT 约加 1 个 SMSS"]
    ca --> dup{"收到 3 个重复 ACK?"}
    dup -->|是| fr["快重传：立即重传缺失段<br/>ssthresh = max(FlightSize/2, 2×SMSS)<br/>cwnd = ssthresh + 3×SMSS；每个额外重复 ACK 再加 SMSS"]
    fr -->|"收到确认新数据的 ACK"| ca2["cwnd = ssthresh（deflate）<br/>回到拥塞避免"]
    dup -->|否| to{"RTO 超时?"}
    to -->|是| timeout["ssthresh = max(FlightSize/2, 2×SMSS)<br/>cwnd ≤ 1×SMSS（Loss Window）<br/>指数退避重传"]
    to -->|否| ca
    timeout --> ss
    ca2 --> ca
    classDef init fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef good fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef warn fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef bad fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class start init
    class ss,ca,ca2 good
    class dup,to warn
    class fr,timeout bad
```

### 8.4 空闲后重启与 ECN

- **空闲重启**：如果长时间没有发送数据（RFC 5681 §4.1：超过一个 RTO 没发送数据），ACK 时钟已经排空，继续用旧 cwnd 会瞬间发出一大串突发流量。规范建议在开始发送前把 cwnd 降到 `RW = min(IW, cwnd)`。
- **ECN（显式拥塞通知）**：RFC 3168 定义，路由器可在 IP 头标记拥塞而不是直接丢包；接收方通过 ECE 通知发送方，发送方用 CWR 回应。RFC 9293 §3.8.2 建议实现 ECN（SHLD-8），控制位中因此有 CWR 与 ECE。
- **其他算法**：RFC 9293 明确允许实现替代算法（MAY-18），只要符合 IETF 标准轨关于拥塞控制的要求；现代系统常见的其他算法细节属于各自规范与实现，不在 RFC 5681 的四个基础算法范围内，本章不展开。

## 9 UDP 与 TCP 的边界

### 9.1 UDP 的规范原文

RFC 768（1980）把 UDP 定位为「数据报模式的包交换通信」，「以最少的协议机制」让应用发送消息：

- 「The protocol is transaction oriented, and delivery and duplicate protection are not guaranteed.」（面向事务，不保证交付与去重。）
- 「Applications requiring ordered reliable delivery of streams of data should use the Transmission Control Protocol (TCP).」（需要有序可靠字节流交付的应用应使用 TCP。）

UDP 头部固定 8 字节：源端口 16 位（可选，不用时填 0）、目的端口 16 位、长度 16 位（含头部，最小值 8）、校验和 16 位。校验和同样覆盖伪首部（源地址、目的地址、协议号、UDP 长度）；计算出的校验和若为 0 则发送全 1；收到的校验和为全 0 表示发送方没有生成校验和（用于调试或上层不在乎的场景）。

### 9.2 对比与选型边界

| 维度 | TCP（RFC 9293） | UDP（RFC 768） |
|---|---|---|
| 连接 | 面向连接，三次握手/四次挥手 | 无连接 |
| 消息边界 | 无，字节流 | 有，一个数据报一条消息 |
| 可靠性 | 确认 + 重传 + 去重 + 排序 | 不保证交付、不保证顺序、不保证去重 |
| 流量控制 | 接收窗口 rwnd + 拥塞窗口 cwnd | 无 |
| 头部 | 20 字节起（含选项更多） | 8 字节 |
| 典型用途 | 需要可靠有序的控制与数据通道 | 查询/应答、实时音视频、需要保留消息边界的简单协议，以及作为 QUIC 的载体 |

### 9.3 为什么 HTTP/3 反而跑在 UDP 上

UDP 没有的可靠性、有序性、拥塞控制并不是只能由 TCP 提供，也可以放到用户态实现。QUIC 就是这样的协议：它内建流多路复用、每流流量控制、可插拔的拥塞控制与丢包恢复，并把 TLS 1.3 放进传输层。RFC 9114 §1.2 对 QUIC 的描述是：它在传输层集成了流多路复用、按流流量控制、TLS 1.3 以及连接建立延迟优化；HTTP/3 依赖 QUIC 提供机密性、完整性、对端认证和按流的可靠有序交付。RFC 9114 §2 则直接说：每个请求-响应对消耗一条 QUIC 流，各流相互独立，一条流受阻不会阻止其他流前进。

这正好对照 TCP 的边界：TCP 把「可靠有序」做成唯一的字节流，代价是丢包会阻塞整条连接上所有数据（队头阻塞）；QUIC 在 UDP 之上按流独立排序，把这一限制拆掉了。具体细节属于 HTTP 专题，这里只建立与 TCP 边界的联系。

## 10 粘包与拆包：字节流没有消息边界

### 10.1 「粘包」不是 TCP 的缺陷

RFC 9293 §2.2 定义 TCP 提供的是**字节流**，协议从未承诺「一次 send 对应一次 recv」。所谓「粘包」，本质是应用程序**误把 TCP 当成了消息协议**：

- 应用连续两次 `send("hello")`、`send("world")`，对端可能一次 `recv` 收到 `helloworld`（合并）。
- 一次 `send` 的大数据，对端可能分好几次 `recv` 才收全（拆分）。
- 两种现象可能同时发生。

```mermaid
flowchart LR
    w1["应用第 1 次 write: hello"] --> stream["TCP 字节流<br/>没有消息边界"]
    w2["应用第 2 次 write: world"] --> stream
    stream --> r1["接收方 recv 可能一次读到 hello + world"]
    stream --> r2["也可能只读到半个帧（拆包）"]
    r1 --> dec["按应用层帧格式解包<br/>长度前缀 / 分隔符 / 定长 / 自描述"]
    r2 --> dec
    classDef s fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef w fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef ok fill:#dcfce7,stroke:#16a34a,color:#14532d
    class stream,w1,w2 s
    class r1,r2 w
    class dec ok
```

### 10.2 四种常见的应用层定界方式

既然边界要由应用自己划定，常见做法有四类：

1. **长度前缀**：每个消息前放固定宽度的长度字段（如 4 字节大端），接收方先读长度，再读恰好这么多字节。Protobuf 的 length-delimited 长度前缀、许多 RPC 协议的帧头都是这种形式。
2. **分隔符**：用不会出现在正文里的特殊序列界定消息，如按换行分隔、HTTP 头部的空行。缺点是正文里若出现分隔符需要转义，或者依赖格式保证不出现。
3. **定长**：每条消息固定长度，简单但只适合内容长度固定的场景。
4. **自描述格式**：消息本身携带总计长度或结束标记（如 TLV、HTTP/1.1 的 `Content-Length` / `chunked`）。

一种常见的错误实现是「先 recv 一次看看」，然后假定这一次就是一条完整消息；只要有内容、网络稍有抖动或 Nagle 合并，就会偶发解析错误。正确做法是维护接收缓冲区：每次 recv 追加到缓冲区，按帧格式尝试解析，剩余不足一帧的字节**留在缓冲区等下一次 recv**。

### 10.3 长度前缀帧的实现

下面是一个只依赖标准库的长度前缀编解码示例（本机实测）：

```python
import struct

def encode_frame(payload: bytes) -> bytes:
    return struct.pack("!I", len(payload)) + payload

def decode_frames(buf: bytes) -> tuple[list[bytes], bytes]:
    frames = []
    while len(buf) >= 4:
        (length,) = struct.unpack("!I", buf[:4])
        if len(buf) < 4 + length:      # 半帧：等待更多字节
            break
        frames.append(buf[4:4 + length])
        buf = buf[4 + length:]
    return frames, buf

wire = encode_frame(b"hello") + encode_frame(b"world") + encode_frame(b"!")
# 模拟 TCP 到达边界：与发送方 write 边界无关
chunks = [wire[:3], wire[3:8], wire[8:15], wire[15:]]
buf, out = b"", []
for chunk in chunks:
    buf += chunk
    got, buf = decode_frames(buf)
    out.extend(got)
    print("chunk", chunk, "-> frames", got, "leftover", len(buf))
print("total:", out, "leftover:", len(buf))
# 输出：
# chunk b'\x00\x00\x00' -> frames [] leftover 3
# chunk b'\x05hell' -> frames [] leftover 8
# chunk b'o\x00\x00\x00\x05wo' -> frames [b'hello'] leftover 6
# chunk b'rld\x00\x00\x00\x01!' -> frames [b'world', b'!'] leftover 0
# total: [b'hello', b'world', b'!'] leftover: 0
```

`!I` 表示网络字节序（大端）的无符号 32 位整数。注意第二块 `b'\x05hell'` 到达时缓冲区里已经有了长度 5，但还差一个字节，解码器正确地停住并等待；这与 TCP 段如何划分无关。

### 10.4 与 UDP 的对比：UDP 保留消息边界

UDP 是数据报模式，每个数据报有明确长度（RFC 768 头部的 Length 字段），接收方一次 `recvfrom` 对应一个数据报，因此**应用消息边界天然保留**，没有「粘包」。代价是：数据报可能丢失、重复、乱序，且如果大于路径 MTU 可能在 IP 层分片；而且「保留边界」不等于「按可靠方式合并」——应用仍要自己处理丢包与大小限制。

### 10.5 三种「包」不要混淆

- **应用消息**：应用层协议的逻辑单元，由第 10.2 节的方式定界。
- **TCP 段（segment）**：TCP 层按 MSS、cwnd、rwnd 等切出来的传输单元。
- **IP 分片（fragment）**：IP 数据报超过链路 MTU 时由 IP 层拆分，接收端 IP 层重组。TCP 通常通过 MSS 协商与路径 MTU 发现尽量避免 IP 分片（RFC 9293 §3.7.1 提到路径 MTU 发现）。

一个 MSS 约 1460 字节的普通以太网链路上，一条应用消息可能跨多个 TCP 段，也可能和别的消息挤在同一个段里；无论哪种情况，应用都只应依赖自己的帧格式解析。

## 11 实测：用 Python 观察半关闭与 TIME-WAIT

### 11.1 半关闭：只关一个方向

以下脚本在本机 Python 3.14.10 + Linux 上实际运行通过。客户端调用 `shutdown(SHUT_WR)` 发出 FIN 后，仍能收到服务端发回的数据；服务端读到 EOF（`recv` 返回 `b''`）后，仍可以向客户端发送响应；最后主动关闭的客户端进入 TIME-WAIT。

```python
import socket, threading, time, subprocess

srv = socket.socket()
srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
srv.bind(("127.0.0.1", 0))
srv.listen(1)
port = srv.getsockname()[1]

def serve_once():
    conn, _ = srv.accept()
    data = b""
    while True:
        chunk = conn.recv(1024)
        if not chunk:                  # 收到对端 FIN：读方向结束
            break
        data += chunk
    time.sleep(0.05)
    conn.sendall(b"pong:" + data)      # 写方向仍然可用
    conn.close()                       # 服务端发自己的 FIN

t = threading.Thread(target=serve_once, daemon=True)
t.start()

cli = socket.socket()
cli.connect(("127.0.0.1", port))       # 三次握手在 connect 内完成
cli.sendall(b"ping")
cli.shutdown(socket.SHUT_WR)           # 发 FIN，只关闭 客户端 -> 服务端 方向
cli.settimeout(2)
print(cli.recv(1024))                  # b'pong:ping'：半关闭后仍可读
print(cli.recv(1024))                  # b''：服务端 FIN 已到
cli.close()                            # 主动关闭方进入 TIME-WAIT
t.join()
srv.close()
time.sleep(0.2)
print(subprocess.run(
    ["ss", "-tan", f"( sport = :{port} or dport = :{port} )"],
    capture_output=True, text=True).stdout)
```

本机输出（端口是随机的）：

```text
b'pong:ping'
b''
State     Recv-Q Send-Q Local Address:Port  Peer Address:Port
TIME-WAIT 0      0          127.0.0.1:46126    127.0.0.1:34709
```

### 11.2 读这段输出

- `cli.recv(1024)` 第一次返回 `b'pong:ping'`，证明半关闭只影响「客户端→服务端」方向的发送能力，客户端仍能接收服务端数据——对应 RFC 9293 §3.6.1。
- 第二次 `recv` 返回 `b''`，表示服务端也关闭了发送方向（收到 FIN）。
- `ss` 显示本地临时端口一侧（`127.0.0.1:46126`，即客户端）处于 `TIME-WAIT`：谁先 close（主动关闭），谁承担 TIME-WAIT；服务端作为被动关闭方已经回到 CLOSED。这与 RFC 9293 §3.3.2、§3.6 的状态迁移一致。

## 12 常见误解与边界

1. **「TCP 是可靠的消息协议」**——错。它可靠地交付有序字节流，不提供消息边界；消息边界是应用层责任（第 10 章）。
2. **「三次握手是为了确认双方都能收发，所以两次不行」**——只说对一半。RFC 9293 §3.5 写明主要目的是防止旧的重复连接请求造成混乱；确认双向可达是结果而非唯一原因。
3. **「TIME-WAIT 是被动关闭方才有的」**——反了。主动关闭方经历 FIN-WAIT-1 → FIN-WAIT-2 → TIME-WAIT；被动关闭方是 CLOSE-WAIT → LAST-ACK → CLOSED。
4. **「CLOSE-WAIT 是网络问题」**——通常不是。CLOSE-WAIT 表示对端 FIN 已到、本端应用还没调用 close（RFC 9293 §3.6），排查应用连接释放逻辑。
5. **「TCP keep-alive 默认开着、用来检测死连接」**——RFC 9293 §3.8.4：实现 MAY 包含 keep-alive；若包含，应用必须能逐连接开关（MUST-24），**默认必须关闭**（MUST-25），空闲间隔默认不得小于 2 小时（MUST-28），且**不得**把某次探测无响应直接解释为连接已死（MUST-29），因为纯 ACK 本来就不会被可靠传输。TCP 在 §2.2 也明说它不天然具备活性检测能力。
6. **「窗口字段只有 16 位，所以窗口最大 64 KB」**——没有窗口缩放时如此；使用窗口缩放选项（RFC 7323）后有效窗口可达 30 位（最大 1 GiB）。
7. **「抓到 RST 就是被攻击/被拦截」**——RST 是规范定义的常规机制：往未监听端口连接、半开连接、数据到达已关闭的连接都会产生 RST（RFC 9293 §3.5.1、§3.5.2、§3.6.1）。
8. **「Nagle 就是延迟发送」**——Nagle 只在有未确认数据时缓冲，直到收到 ACK 或凑满 MSS 再发；且应用可以用 `TCP_NODELAY` 按连接关闭（RFC 9293 §3.7.4 MUST-17）。
9. **「UDP 一定比 TCP 快」**——UDP 头部更小、无握手、无重传与拥塞控制，开销小；但不保证送达，若应用自己在 UDP 上实现可靠性（如 QUIC），复杂度与开销只是从内核搬到了用户态。
10. **「TCP 校验和能防篡改」**——它是 16 位反码和，只能发现常见传输错误，不是密码学校验；完整性需要 TLS 等上层协议。

## 13 与后续专题的衔接

- **HTTP**：HTTP/1.1 默认使用持久连接（RFC 9112 §9.3），在一条 TCP 连接上顺序收发多个请求-响应；HTTP/2 在单条 TCP 连接上做了应用层多路复用，但 RFC 9113 §1 明确说明它**不解决 TCP 层的队头阻塞**；HTTP/3 改用 QUIC（基于 UDP，见 RFC 9114），把有序性限定在每条流内。理解了本章的字节流、MSS、窗口与拥塞控制，再学三个 HTTP 版本的演进，就能看清每一步在解决哪一层的瓶颈。
- **TLS**：TLS 在可靠传输（通常是 TCP）之上提供机密性、完整性与身份认证；后续 TLS 专题会讲握手与记录层，本章只需记住 TCP 连接建立之后才轮得到 TLS 握手。
- **操作系统**：连接状态、收发缓冲区、TIME-WAIT 表、文件描述符都属于内核网络栈；进程/线程模型与 I/O 多路复用会在操作系统专题展开。
- **Java / Python 网络编程**：阻塞与 NIO、`TCP_NODELAY`、连接池中的连接保活（应用层心跳 vs TCP keep-alive 的区别）都会复用本章概念。

## 本章小结

1. **TCP 提供可靠、有序、面向连接的字节流**；它检测丢包（序列号）、检测错误（校验和）、重传纠正，但本身不含活性检测，需要应用层心跳（RFC 9293 §2.2）。
2. **连接由四元组标识**；段头部固定 20 字节起，序列号按字节编号，SYN 与 FIN 各占一个序号、纯 ACK 不占；16 位窗口可经窗口缩放扩展为 30 位（RFC 7323）。
3. **三次握手的主要目的是防止旧的重复连接请求造成混乱并同步双方 ISN**；服务端把 SYN 与 ACK 合并成一个段。同时打开被规范要求支持。
4. **四次挥手源于全双工的两个方向独立关闭**；主动关闭方停在 TIME-WAIT 2MSL（规范取 MSL=2 分钟），被动关闭方的 CLOSE-WAIT 等待本端应用 close；`shutdown(SHUT_WR)` 实现半关闭。
5. **RTO 按 RFC 6298 计算**：SRTT/RTTVAR + 4 倍方差，初值与下限约 1 秒、上限至少 60 秒，重传用 Karn 算法取样并指数退避。
6. **流量控制由接收方 rwnd 驱动**，发送窗口左沿随确认滑动，窗口不得缩小，零窗口必须探测；Nagle 与延迟确认在小包与延迟之间存在经典交互。
7. **拥塞控制由发送方 cwnd 驱动**：慢启动指数增长、拥塞避免线性增长；RTO 超时把 cwnd 打回 1 个 SMSS，3 个重复 ACK 触发快重传与快恢复（cwnd 减半后膨胀 3 个 SMSS 再回落）。
8. **「粘包」不是 TCP 的 bug**：字节流本无消息边界，应用必须用长度前缀、分隔符、定长或自描述格式自己定界，并以接收缓冲区处理半帧。
9. **UDP 保留消息边界但不保证交付、去重与顺序**；QUIC/HTTP/3 选择在 UDP 之上于用户态实现可靠性与按流有序，以绕开 TCP 的单字节流队头阻塞。

## 练习

1. 在本机用 `ss -tan` 观察一条 `ssh` 或 `curl` 连接的状态变化；用第 11 章的脚本验证 TIME-WAIT 出现在先 `close()` 的一侧，再改成服务端先 close，观察哪一侧出现 TIME-WAIT。
2. 修改第 11 章脚本：服务端收到 `ping` 后不立刻回包，而是等 1 秒再回；客户端设置 `SO_RCVTIMEO` 为 0.5 秒，观察半关闭后读超时的行为，解释为什么超时不是连接被关闭。
3. 手写一个支持多帧缓冲的解码器测试：把第 10.3 节的 `wire` 按每 1 字节切成块逐次喂入 `decode_frames`，验证结果仍为三个完整帧且最终无残留。
4. 用两个 `socket.socketpair()`（或 TCP 回环连接）验证 Nagle 的影响：关闭 `TCP_NODELAY` 与开启 `TCP_NODELAY` 各连续写 5 个小块（每块后立即读回），记录对端收到块的数量与时机差异。（提示：需在对端及时读取；结果与系统实现有关。）
5. 根据 RFC 5681 §3.1，SMSS = 1460 字节时初始窗口 IW 是几段？若第一轮请求-响应收到 2 个 ACK（各自确认 1 个段），cwnd 变成多少？继续到 cwnd 超过 ssthresh 后，每个 RTT 大约增加多少？
6. 给定一次 RTT 样本序列 100 ms、120 ms、80 ms，按 RFC 6298 的公式（α=1/8，β=1/4，首次 R=100）手工计算 SRTT、RTTVAR 与 RTO，并说明第一次测量与第二次测量的公式差异。
7. 画出一张图：在 cwnd = 10 个 SMSS、ssthresh = 16 个 SMSS 时，一个段丢失并连续收到 3 个重复 ACK，写出快重传发生时 ssthresh 与 cwnd 的新值，以及收到确认新数据 ACK 后的 cwnd。
8. 解释为什么「只收到 1 个或 2 个重复 ACK」不触发快重传，而 3 个可以；如果网络只是乱序而非丢包，发送方重传后会发生什么（结合累积确认说明）。
9. 解释 `send("hello")` 后再 `send("world")`，对端为何可能一次 `recv` 读到 10 个字节；结合 Nagle 与接收窗口各举一个可能的原因。
10. 为一个简单的「请求-响应」自定义 TCP 协议设计帧格式：要求支持变长 payload、最大 1 MiB、能检测截断与超长攻击。写出帧头布局，并说明解码器为什么必须限制长度字段的上限。
11. 比较两条连接：一条在 `CLOSE-WAIT` 停留 10 分钟，另一条在 `TIME-WAIT` 停留 60 秒。分别指出哪一端处于该状态、可能的原因，以及应该去排查什么。
12. 阅读 RFC 768 原文并回答：UDP 校验和字段为全 0 与全 1 分别表示什么？为什么 UDP 的校验和覆盖伪首部？（对照 RFC 9293 §3.1 中 TCP 伪首部的目的回答。）
13. 假设一条链路 MSS=1460、RTT=50 ms、无丢包，cwnd 初始为 10 个段、ssthresh 初始很大。估算从 cwnd=10 增长到 80 个段需要多少个 RTT；如果此时发生一次 RTO 超时，之后恢复到 80 又大约需要多少个 RTT？

---

> 本章由 Agent 按用户指派产出（`status: seed`），依据 RFC 9293（STD 7）、RFC 768、RFC 6298、RFC 5681、RFC 1122、RFC 7323 与 RFC 9114 整理，待用户审阅后自行调整状态。文中标注「本机实测」的脚本与输出来自 Linux + Python 3.14.10，端口号随运行变化；具体 TCP 实现的默认参数（TIME-WAIT 时长、keep-alive 间隔、拥塞控制算法选择等）与规范取值可能不同，以对应实现文档为准。Linux 内核实现细节（如 `ss` 字段、TIME-WAIT 默认时长）与 HTTP/2、HTTP/3、TLS 细节未在本章展开。
