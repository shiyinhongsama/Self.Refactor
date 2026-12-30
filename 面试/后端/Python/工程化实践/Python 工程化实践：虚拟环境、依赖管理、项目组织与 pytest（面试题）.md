---
uid: 2026-12-30-0008
title: Python 工程化实践：虚拟环境、依赖管理、项目组织与 pytest（面试题）
type: interview
domain: 面试
stack: python
topic: 工程化实践/环境依赖与自动化测试
status: seed
created: 2026-12-30
updated: 2026-12-30
source:
  - "用户指派 Python 工程化实践配套题；根据对应学习笔记、合成退款服务的本地验证与下列官方材料整理。"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/projects/build.md"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/projects/config.md"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/projects/dependencies.md"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/projects/export.md"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/projects/layout.md"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/projects/sync.md"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/build-backend.md"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/resolution.md"
  - "https://github.com/pypa/packaging.python.org/blob/df6a126d329939bde65b3b4049d3fcdd4fd150ea/source/discussions/distribution-package-vs-import-package.rst"
  - "https://github.com/pypa/packaging.python.org/blob/df6a126d329939bde65b3b4049d3fcdd4fd150ea/source/discussions/package-formats.rst"
  - "https://github.com/pypa/packaging.python.org/blob/df6a126d329939bde65b3b4049d3fcdd4fd150ea/source/discussions/src-layout-vs-flat-layout.rst"
  - "https://github.com/pypa/packaging.python.org/blob/df6a126d329939bde65b3b4049d3fcdd4fd150ea/source/specifications/dependency-groups.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/venv.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/sqlite3.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/unittest.mock.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/typing.rst"
  - "https://github.com/apache/maven-site/blob/a671649faf148efd4d46edb6383445d4ba94557b/content/markdown/guides/introduction/introduction-to-dependency-mechanism.md"
  - "https://github.com/apache/maven-site/blob/a671649faf148efd4d46edb6383445d4ba94557b/content/markdown/guides/introduction/introduction-to-the-lifecycle.md"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/cli/pip_check.rst"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/cli/pip_freeze.rst"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/topics/local-project-installs.md"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/reference/build-system.md"
  - "https://github.com/junit-team/junit-framework/blob/r6.1.3/documentation/modules/ROOT/pages/writing-tests/built-in-extensions.adoc"
  - "https://github.com/junit-team/junit-framework/blob/r6.1.3/documentation/modules/ROOT/pages/writing-tests/parameterized-classes-and-tests.adoc"
  - "https://github.com/junit-team/junit-framework/blob/r6.1.3/documentation/modules/ROOT/pages/writing-tests/test-instance-lifecycle.adoc"
  - "https://github.com/apache/maven-surefire/blob/a677f67b54d5f23afb48257b1de2a57ffd2e4240/maven-surefire-plugin/src/site/markdown/examples/junit-platform.md.vm"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/advanced/testing-dependencies.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/testing.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/testclient.md"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/explanation/goodpractices.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/explanation/pythonpath.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/how-to/fixtures.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/how-to/mark.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/how-to/monkeypatch.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/how-to/parametrize.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/how-to/tmp_path.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/reference/customize.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/reference/exit-codes.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/reference/fixtures.rst"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/topics/secure-installs.md"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/using/cmdline.rst"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/user_guide.rst"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/settings.md"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/src/_pytest/main.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/fastapi/dependencies/utils.py"
related:
  - "[[Python 工程化实践：虚拟环境、依赖管理、项目组织与 pytest]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Python 工程化实践：虚拟环境、依赖管理、项目组织与 pytest]]"
tags:
  - domain/面试
  - stack/python
  - type/interview
  - status/seed
---

# Python 工程化实践：虚拟环境、依赖管理、项目组织与 pytest（面试题）

> 对应 [[Python 工程化实践：虚拟环境、依赖管理、项目组织与 pytest]]。题中的工单 17 余额为 5,000 分，接口只试算、不扣款。实验版本为 CPython 3.13.15、pip 26.2.1、uv 与 uv_build 0.14.0、pytest 9.2.0。

## 1 解释器与导入路径

### Q1 终端说依赖已经装好，编辑器运行却报找不到模块，你先看什么？

**标准答案**：先在失败进程中打印 `sys.executable`、`sys.prefix`、`sys.base_prefix`，再用该解释器执行 `-m pip --version`，或用 uv 检查指定解释器对应的环境。对照要安装的分发名、代码中的导入名和实际搜索路径。若能导入但行为不对，再看模块的 `__file__` 与分发版本。

**追问**：两个进程都显示 `sys.prefix != sys.base_prefix`，能结束排查吗？——不能。它们可能各自在不同虚拟环境里，需要核对完整路径。

### Q2 不激活虚拟环境，能否正确运行其中的测试？

**标准答案**：可以。激活主要调整当前 shell 的命令查找顺序。直接执行 `.venv/bin/python -m pytest` 指定了解释器，再由它加载 pytest，不要求先运行激活脚本。

**追问**：执行 `.venv/bin/python -m pip` 时没有 pip，是否说明环境坏了？——不一定。这里 uv 创建的项目环境没有内置 pip，仍可由外部 uv 执行 `uv sync` 和 `uv pip check`。

### Q3 为什么不能把整个虚拟环境复制给同事作为交付物？

**标准答案**：入口脚本可能携带绝对解释器路径，环境还依赖基础 Python、平台和二进制兼容性。移交项目声明、锁、工具版本、构建产物和重建步骤，才能在目标环境核对安装结果。

**追问**：两个人分别创建环境，是否自动隔离了测试数据库？——没有。若配置指向同一文件，两个解释器仍能读到相同的数据。示例用每个测试独立的 `tmp_path` 隔离文件。

### Q4 安装的是 `refund-quote`，为什么代码写 `import refund_quote`？

**标准答案**：分发名用于标识带版本和依赖元数据的安装单元，导入名用于标识 Python 模块或包。本项目的构建后端按约定推导带下划线的模块名。两类名字不要求普遍相同，一个分发还可以提供多个导入名。

**追问**：能查到 `version('refund-quote')` 就能证明 API 模块完整吗？——只能证明能找到这份分发的版本元数据。即使缺少 `storage.py`，版本仍可能正常显示。

### Q5 `src/` 布局、pytest 的 `importlib` 模式与 Python 的 `-I` 分别解决什么？

**标准答案**：`src/` 让仓库根目录不直接暴露业务包；`--import-mode=importlib` 让 pytest 导入测试时不必修改模块搜索路径；`-I` 限制解释器启动时从当前目录、用户包目录和 `PYTHON*` 变量引入外部影响。三者作用在不同阶段。

**追问**：执行 `python -I state.py` 仍显示 `origin src`，怎么解释？——可编辑安装本身就能把导入指向源码。要验证 wheel，应在未做过可编辑安装的新环境中安装那个文件，再看模块来源。

## 2 项目声明、解析和环境同步

### Q6 `uv_build`、FastAPI、Uvicorn、pytest 在这个工程中应分别放在哪里？

**标准答案**：`uv_build` 是 `[build-system]` 中的构建依赖和后端；FastAPI 是 `[project].dependencies` 中的直接运行依赖；Uvicorn 作为 `[project.optional-dependencies]` 的 `serve` 功能发布；pytest 放进 `[dependency-groups]` 的 `dev` 组。这种划分来自本工程允许只导入应用、不启动服务器的交付方式。

**追问**：拿到 wheel 后能靠 `refund-quote[dev]` 安装这组测试工具吗？——不能。这里没有发布名为 `dev` 的 extra，开发组从工程配置或导出的测试依赖清单读取。

### Q7 FastAPI 会安装 Pydantic，为什么应用还要显式声明 Pydantic？

**标准答案**：应用直接导入并依赖 `BaseModel`、`Field` 等 API。若只依赖框架当前恰好引入它，未来调整框架依赖树可能使应用缺包，或失去对自己所需版本范围的表达。

**追问**：把所有直接依赖改成精确的 `==` 版本，是否已经固定完整环境？——没有。上游声明的传递依赖仍可能有多个候选，平台标记也会改变安装集合。

### Q8 `pip freeze`、requirements 文件和 `uv.lock` 各表达什么？

**标准答案**：`pip freeze` 报告当前安装状态，默认还会略过部分引导工具。requirements 是安装器输入格式，可写范围、精确版本、路径和哈希。`uv.lock` 是 uv 对项目要求求解后的记录，可保留不同分组和平台分支。三者可能列出相同版本，但生成依据不同。

**追问**：为什么把本机 `freeze` 结果拷走会安装失败？——本次输出含 `-e` 加本地绝对路径，另一台机器没有那个目录。需要交付工程源码或构建产物，并处理对应安装项。

### Q9 同一环境的两个依赖分别要求 `>=2,<3` 和 `>=3,<4`，解析器会取较近的版本吗？

**标准答案**：若两个条件都生效，且指向同一包，两段要求没有交集。解析器可以尝试其他上游候选来改变约束组合；如果所有可选组合都不成立，就应报告无法求解。不能把其中一条要求丢掉。

**追问**：为什么有时能在锁里看到同一个包的多个版本？——先看环境标记与适用分支。互斥目标条件可以各自有可行解，不表示同一环境能同时满足两条冲突要求。

### Q10 锁里有 25 个包，默认开发环境只有 21 个，怎样判断是否漏装？

**标准答案**：按平台和已选择的组、extra 检查可达依赖。本例没有启用 `serve`，因此不需要 Uvicorn 和它引入的 click；Linux 不走 Windows 的 colorama 分支，也不走 Emscripten 的 httpx2-jsfetch 分支。四个差项都有明确原因。

**追问**：为什么 `uv sync --locked --no-dev` 之后还是启动不了 Uvicorn？——关闭开发组不会自动启用额外功能。此工程的运行选择还需要 `--extra serve`。

### Q11 `--locked` 与 `--frozen` 都不改锁，实际风险差在哪？

**标准答案**：`--locked` 要求当前锁满足项目声明，否则终止。`--frozen` 使用现有锁而不先判断声明是否已经变化。示例把开发组间接依赖 `packaging==26.4` 变成运行直接依赖；旧锁中虽有这个包，却缺少从应用出发的依赖边。`--frozen --no-dev` 成功同步后反而缺包，依赖检查才发现问题。

**追问**：为什么只在开发环境测试可能发现不了？——pytest 本来就会带入 packaging，错误的运行依赖关系被开发组安装结果掩盖了。

### Q12 同事临时安装 PyYAML 后测试通过，为什么 `uv run --locked` 也没有暴露遗漏？

**标准答案**：锁的新鲜度和环境是否存在额外包是两项检查。该版 `uv run` 默认非精确同步，原有的额外包可以留下。`uv sync --locked` 默认精确同步，本次把未声明的 PyYAML 移除了。`uv run --exact` 也能请求精确同步。

**追问**：为什么不直接用 `uv run --no-sync` 消除这种差异？——它跳过同步，当前环境中已有的污染仍在。要判断项目声明能否独立重建环境，先在干净环境按锁同步。

## 3 业务分层与存储契约

### Q13 退款试算为什么只依赖一个 `Reader`，而不把数据库连接直接传进业务函数？

**标准答案**：试算只需要按工单号查余额。`Reader` 让服务依赖这项能力，连接创建、SQL 和驱动异常由适配器处理。测试能独立控制返回事实，不必为每一条金额规则准备数据库。

**追问**：使用 `Protocol` 后，适配器必须继承 `Reader` 吗？——不必显式继承，符合所需结构即可参与结构化类型检查。它也不会自动在运行时验证返回金额是否合法。

### Q14 查无工单、余额为零与账本不可用为什么不能统一返回 `None`？

**标准答案**：这是三种需要不同响应的事实。`None` 表示无记录，映射为 404；零是有效余额，对正金额应拒绝并返回 409；读取失败或存储值损坏则没有可信余额，例中返回 503。把三者合并会误导调用方。

**追问**：哪个具体用例能发现 `if not available` 的错误？——工单 19 的余额为零，申请 1 分应得 409，真值判断会误报 404。再用不存在的工单 18 作对照。

### Q15 HTTP 层已经严格校验金额，业务函数为什么还检查 `type(cents) is int`？

**标准答案**：直接调用服务的代码不一定经过 HTTP。普通注解不会执行运行时校验，且 `isinstance(True, int)` 为真。此处明确限定原生整数分和范围，拒绝布尔、字符串和浮点输入，金额非法时不查询账本。

**追问**：两层约束重复会引入什么风险？——规则可能漂移。如果 HTTP 层放宽而服务仍抛 `Invalid`，当前异常处理并未自动把它转换成 422。应对两条入口分别跑临界样本。

### Q16 为什么准备数据时使用 `with closing(...)`，里面还套一个 `with db`？

**标准答案**：在示例的 `autocommit=False` 模式下，内层连接上下文负责成功提交或异常回滚，外层负责关闭连接。仅退出内层并不会自动关闭，直接关闭也不能代替提交。业务读取使用另一条连接，必须让它看到已提交的准备结果。

**追问**：把两个连接都改成普通 `:memory:`，提交后能共享表吗？——不能。两个独立的普通内存数据库不是同一个库。本章给每条用例创建独立文件，同一用例中的多条连接共享该文件。

### Q17 `mode=ro` 和参数化 SQL 分别防止哪类错误？

**标准答案**：只读 URI 打开方式限制当前连接的写入，也避免路径拼错时创建一个新的空库。占位符把查询值作为参数传给驱动，不拼进 SQL 文本。前者关乎文件如何打开，后者关乎语句和值如何传递。

**追问**：既然只读，能否把试算结果当作稍后扣减的保证？——不能。其他连接仍可写入。提交时需要在实际写入的事务边界重新判断余额和操作是否重复。

## 4 pytest 用例设计与资源管理

### Q18 参数化 3 组成功金额，为什么还要保留「刚好用完」这一组？

**标准答案**：最小值、典型值和相等边界验证不同性质。把超额条件从 `>` 变为 `>=` 时，申请 3,000 分仍正常，申请 5,000 分却被拒绝。参数化让每组都有自己的节点编号和失败报告。

**追问**：变体使 31 项中的两项失败，意味着两个独立缺陷吗？——不是。服务层发现错误异常，HTTP 层观察到 409 取代 200，两者可以追溯到同一个比较运算符。

### Q19 如何证明非法金额在查库之前就被拒绝了？

**标准答案**：将带调用记录的读取器传给服务，用 `pytest.raises(Invalid)` 包住目标调用，再在上下文外执行 `reader.balance.assert_not_called()`。异常断言验证拒绝结果，调用记录验证没有查询。

**追问**：如果把 `assert_not_called()` 写在预期抛错的调用后面，但仍在 `with` 里面呢？——一旦出现预期异常，控制流离开 `with` 块，那条断言不会执行，测试可能无意间放行先查库的实现。

### Q20 `conftest.py` 里定义 fixture，是否表示所有测试都会执行它？

**标准答案**：定义位置决定哪些测试能找到这个 fixture，默认仍由请求关系触发。`db_path` 可以由测试直接请求，也能由 `client` 间接请求。没有请求链且没有自动启用关系时，服务层用例不需要建立数据库。

**追问**：不同测试需要不同初始余额，是否可以把所有数据都放进一个可变的 session 对象？——共享对象可能把上一个用例的修改带给下一个。可共享只读初始化材料，按用例创建各自的数据副本或独立文件。

### Q21 两个 fixture 都依赖 `monkeypatch`，同一用例里会不会建立两份？

**标准答案**：同一个可见定义、同一有效作用域且没有切换参数时，pytest 会复用缓存结果。本例 `client` 先设置路径，`test_no_config` 再删除它，使用的是同一份函数级 `monkeypatch`。`--setup-show` 可以观察建立与释放过程。

**追问**：把 `client` 单独改成 session 作用域来提速，会怎么样？——它依赖较短寿命的 `db_path` 和 `monkeypatch`，会出现作用域不匹配。要先设计哪些资源可安全跨用例共享。

### Q22 `yield` fixture 清理逻辑在什么情况下不会执行？

**标准答案**：若建立阶段在首次 `yield` 前失败，pytest 没有取得这份 fixture 的值，不会再替它执行 `yield` 后的普通清理代码。已经成功建立的依赖仍按规则清理。把已申请资源的释放放进相应的上下文管理器或 `finally`，可以覆盖建立到一半的失败。

**追问**：用例本身断言失败又怎样？——已经成功交出值的 fixture 仍进入拆卸阶段。如本例先退出 TestClient 上下文，再撤销它依赖的环境变量修改。

### Q23 `create_autospec` 和 `spec_set=True` 能防住哪些错误，又漏掉哪些？

**标准答案**：前者约束能否按真实接口签名调用，后者进一步限制不存在的属性。本次漏传 `case_id` 得到 `TypeError`，给不存在的 `typo` 赋值得到 `AttributeError`。它们并不代替参数类型校验、SQL 执行或业务约束。

**追问**：为什么替身能接受 `balance('17')`？——签名可以绑定一个位置参数，字符串能完成这一步。要验证值的类型及其后果，需要独立断言或执行具体实现。

### Q24 已经 patch 了 `sqlite3.connect`，测试为什么还访问真实文件？

**标准答案**：存储模块先执行了 `from sqlite3 import connect`，函数运行时查找的是 `storage.connect`。之后替换原模块属性不会改掉这份既有绑定。对 `storage` 执行 `patch.object(storage, 'connect', ...)` 才能劫持这里的查找。

**追问**：怎样证明捕获的是指定驱动故障，而不是另一个碰巧发生的异常？——注入一个明确的 `OperationalError` 实例，断言本地绑定只调用一次，并检查 `Unavailable.__cause__` 与该实例是同一对象。退出补丁后再查一次真实余额。

## 5 接口集成、测试发现与故障判断

### Q25 `monkeypatch.setenv` 与 `app.dependency_overrides` 应分别用在什么场景？

**标准答案**：改环境变量能让真实依赖逻辑读取指定路径，适合检查配置与数据库衔接。覆盖依赖则直接提供可控读取器，适合验证接口如何处理特定余额。后者并没有验证被跳过的配置解析与存储实现。

**追问**：测试退出后两者都会自行恢复吗？——pytest 会撤销通过 `monkeypatch` 做的修改。自行写入覆盖字典的条目要单独恢复，或者给每个测试创建隔离的应用。若原来已有同键覆盖，还要保存并还原原值。

### Q26 为什么请求体金额是布尔值，却得到 503 而不是 422？

**标准答案**：先确认是否同时缺少 `REFUND_DB`。这份 JSON 语法合法，示例的 FastAPI 在校验端点请求体字段之前先求解读取器依赖。配置缺失触发 `Unavailable`，应用级处理器返回 503；配置正常时才观察到金额错误的 422。

**追问**：服务层的 `assert_not_called()` 是否被这个结果推翻了？——没有。依赖函数执行、打开数据库和服务调用读取器是不同事件。缺配置时还没进入 `preview()`。

### Q27 为什么测试组安装 HTTPX2，而运行组安装 Uvicorn？

**标准答案**：进程内 TestClient 需要相应客户端库，不依赖真实监听端口。本次 Starlette 1.11.2 文档以 HTTPX2 为基础，仍兼容但弃用旧 HTTPX；FastAPI 0.170.4 的教程仍提到 HTTPX。运行组通过 Uvicorn 加载工厂、处理外部 HTTP，不需要用 TestClient 发请求。

**追问**：只用 TestClient 跑完所有用例，哪个启动问题仍可能漏掉？——服务器未安装、工厂导入路径写错、实际进程读不到配置等。需要在运行环境里启动服务再发真实请求。

### Q28 `-m`、`-k` 和指定测试节点在收集行为上有什么差别？

**标准答案**：`-m` 按标记表达式筛选，`-k` 按关键字表达式筛选，通常要先收集候选模块。明确传入文件或带 `::` 的节点编号可以直接缩小候选范围；目标文件和相关 `conftest.py` 依然需要能导入。

**追问**：残缺 wheel 下，为什么只运行 `test_service.py` 可以通过，而 `-m 'not integration'` 失败？——前者不需要导入三个依赖存储模块的测试文件。后者在排除用例之前就遇到那三个文件的导入错误。

### Q29 自动化任务中，pytest 退出码 1、2、4、5 应如何定位？

**标准答案**：结合日志判断阶段。金额变体实际执行后出现失败，退出 1；本版默认收集路径在导入错后中断，退出 2；严格标记下无效的 `-m` 表达式示例退出 4；`-k` 排除了所有用例时退出 5。后两种都不是正常的通过结果。

**追问**：退出 2 一定是用户按下中断键吗？——不是。文档列出用户中断，pytest 9.2.0 的主流程在默认收集出错时也会抛 `session.Interrupted`。查看 `ERROR collecting` 和首个异常比只读数字更可靠。

## 6 构建产物与双栈工程对照

### Q30 业务模块明明在仓库里，怎样定位它是构建时还是安装时丢失的？

**标准答案**：先确认进程实际加载的包路径，再按源码、sdist、wheel、安装目录依次查文件。本例 `uv build` 默认从 sdist 构建 wheel。若 sdist 有而 wheel 无，先看 wheel 排除规则；若 wheel 有而环境中没有，查实际安装的文件、版本和路径。

**追问**：如果把 `wheel-exclude` 改为 `source-exclude` 呢？——该后端把源码排除规则也用于 wheel 文件选择，本例的 sdist 和 wheel 都会缺少 `storage.py`。首次缺失已经提前到源码归档阶段。

### Q31 残缺 wheel 为什么仍能通过依赖兼容性检查？

**标准答案**：检查器根据已安装分发的依赖元数据检查版本和缺失依赖。`storage.py` 是自有模块，不是额外分发。两份 wheel 可以具有相同版本与依赖声明，但包含不同的文件。依赖兼容不等于能导入应用。

**追问**：单独执行 `import refund_quote` 能否检出本例故障？——不能。顶层 `__init__.py` 只有说明字符串。导入 `refund_quote.api` 才会沿着相对导入触及缺失模块。

### Q32 为什么先导出依赖时排除当前工程，再用 `--no-deps` 安装 wheel？

**标准答案**：先按锁选择第三方依赖，排除可能指回源码的工程安装项；再把待验的指定 wheel 作为唯一的应用来源，不让安装器另行选择一套传递依赖。随后核对实际模块路径、依赖兼容性和行为。

**追问**：第一步的 `--require-hashes` 是否也验证了第二步的应用 wheel？——不会。两次是独立的安装请求。应用产物也需要独立的可信来源和校验依据，不能只比较版本字符串。

### Q33 `uv sync --no-editable` 通过，为什么仍要在独立环境里安装指定 wheel？

**标准答案**：前者改变本地项目的安装方式，并不指定使用制品库中准备发布的那个文件。后者直接以目标产物为输入，能排除同名重建、旧版本或打包参数差异。验包还应离开源码目录并核对导入位置。

**追问**：为什么验包通过后还要去掉开发组做一次冒烟测试？——测试依赖可能顺带提供缺失的运行库。只装运行依赖和同一 wheel，再启动工厂并请求，才能验证这条路径没有借用测试环境。

### Q34 如何向熟悉 Maven 的团队说明这套 Python 工程的构建过程？

**标准答案**：用职责对照。项目声明描述依赖和构建入口，uv 解析并同步环境，后端构建分发，pytest 验证行为。Maven 按默认生命周期经过 `test`、`package`、`verify` 等阶段，具体动作取决于插件绑定。Python 的 `uv build` 不会因此自动运行前后的测试。

**追问**：Maven 的 `test` scope 就是 Python 的 `dev` 组吗？——用途有交集，机制不同。Maven scope 涉及类路径和传递规则；`dev` 是安装要求的命名分组，是否默认安装取决于工具和配置。

### Q35 如何把退款边界用例迁移到 JUnit，而不机械照搬 pytest fixture？

**标准答案**：先保留可观察的输入、预期和资源寿命。金额样本可用 Jupiter 的 `@ParameterizedTest` 表达，临时目录由 `@TempDir` 提供，需要动态注入的参数可借助 `ParameterResolver`。每次调用仍要明确准备、提交和关闭数据库，区分服务测试与产物启动检查。

**追问**：JUnit 默认每个测试方法使用新的测试实例，足以隔离账本吗？——不足。新实例若仍引用同一个文件或共享数据库，外部状态还在。隔离对象的生命周期，不能替代隔离它引用的资源。

## 实战复盘

（由用户补充：实际工程的解释器与依赖来源、测试隔离方式、遇到过的构建或发布问题、定位过程、验证结果及答不上来的点。）
