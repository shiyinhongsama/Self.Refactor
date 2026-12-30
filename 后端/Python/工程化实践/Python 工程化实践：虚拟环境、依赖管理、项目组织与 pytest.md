---
uid: 2026-12-30-0007
title: Python 工程化实践：虚拟环境、依赖管理、项目组织与 pytest
type: technique
domain: 后端
stack: python
topic: 工程化实践/环境依赖与自动化测试
status: seed
created: 2026-12-30
updated: 2026-12-30
source:
  - "用户指派 Python 工程化实践专题；依据下列版本文档、规范和源码，在 Linux 独立环境实测合成退款试算服务、构建故障与回环请求。"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/projects/build.md"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/projects/config.md"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/projects/dependencies.md"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/projects/export.md"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/projects/layout.md"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/projects/sync.md"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/build-backend.md"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/python-versions.md"
  - "https://github.com/astral-sh/uv/blob/0.14.0/docs/concepts/resolution.md"
  - "https://github.com/pypa/packaging.python.org/blob/df6a126d329939bde65b3b4049d3fcdd4fd150ea/source/discussions/distribution-package-vs-import-package.rst"
  - "https://github.com/pypa/packaging.python.org/blob/df6a126d329939bde65b3b4049d3fcdd4fd150ea/source/discussions/package-formats.rst"
  - "https://github.com/pypa/packaging.python.org/blob/df6a126d329939bde65b3b4049d3fcdd4fd150ea/source/discussions/src-layout-vs-flat-layout.rst"
  - "https://github.com/pypa/packaging.python.org/blob/df6a126d329939bde65b3b4049d3fcdd4fd150ea/source/guides/writing-pyproject-toml.rst"
  - "https://github.com/pypa/packaging.python.org/blob/df6a126d329939bde65b3b4049d3fcdd4fd150ea/source/specifications/dependency-groups.rst"
  - "https://github.com/pypa/packaging.python.org/blob/df6a126d329939bde65b3b4049d3fcdd4fd150ea/source/specifications/dependency-specifiers.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/venv.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/sys.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/pathlib.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/sqlite3.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/unittest.mock.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/contextlib.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/importlib.metadata.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/typing.rst"
  - "https://github.com/apache/maven-site/blob/a671649faf148efd4d46edb6383445d4ba94557b/content/markdown/guides/introduction/introduction-to-dependency-mechanism.md"
  - "https://github.com/apache/maven-site/blob/a671649faf148efd4d46edb6383445d4ba94557b/content/markdown/guides/introduction/introduction-to-the-lifecycle.md"
  - "https://github.com/apache/maven-site/blob/a671649faf148efd4d46edb6383445d4ba94557b/content/markdown/guides/introduction/introduction-to-the-standard-directory-layout.md"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/cli/pip_check.rst"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/cli/pip_freeze.rst"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/cli/pip_install.rst"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/topics/repeatable-installs.md"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/topics/local-project-installs.md"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/reference/requirements-file-format.md"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/reference/build-system.md"
  - "https://github.com/junit-team/junit-framework/blob/r6.1.3/documentation/modules/ROOT/pages/writing-tests/built-in-extensions.adoc"
  - "https://github.com/junit-team/junit-framework/blob/r6.1.3/documentation/modules/ROOT/pages/writing-tests/parameterized-classes-and-tests.adoc"
  - "https://github.com/junit-team/junit-framework/blob/r6.1.3/documentation/modules/ROOT/pages/writing-tests/test-instance-lifecycle.adoc"
  - "https://github.com/junit-team/junit-framework/blob/r6.1.3/documentation/modules/ROOT/pages/writing-tests/dependency-injection-for-constructors-and-methods.adoc"
  - "https://github.com/apache/maven-surefire/blob/a677f67b54d5f23afb48257b1de2a57ffd2e4240/maven-surefire-plugin/src/site/markdown/examples/junit-platform.md.vm"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/advanced/testing-dependencies.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/testing.md"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/docs/en/docs/tutorial/handling-errors.md"
  - "https://github.com/Kludex/starlette/blob/1.11.2/docs/testclient.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/fields.md"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/explanation/goodpractices.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/explanation/pythonpath.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/how-to/assert.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/how-to/fixtures.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/how-to/mark.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/how-to/monkeypatch.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/how-to/parametrize.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/how-to/tmp_path.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/how-to/usage.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/reference/customize.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/reference/exit-codes.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/reference/fixtures.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/src/_pytest/fixtures.py"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/topics/secure-installs.md"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/using/cmdline.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/dataclasses.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/zipfile.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/tarfile.rst"
  - "https://github.com/pypa/pip/blob/26.2.1/docs/html/user_guide.rst"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/docs/settings.md"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/tomllib.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/subprocess.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/doc/en/reference/reference.rst"
  - "https://github.com/pytest-dev/pytest/blob/9.2.0/src/_pytest/main.py"
  - "https://github.com/Kludex/uvicorn/blob/0.58.0/uvicorn/server.py"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/socket.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/tempfile.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/http.client.rst"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/fastapi/dependencies/utils.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.4/fastapi/routing.py"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/importlib.rst"
  - "https://github.com/python/cpython/blob/v3.13.15/Doc/library/exceptions.rst"
related:
  - "[[Python 工程化实践：虚拟环境、依赖管理、项目组织与 pytest（面试题）]]"
  - "[[Python 基础语法与核心数据结构]]"
  - "[[FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI]]"
  - "[[Pydantic 核心机制：数据模型、类型校验、序列化与自定义验证器]]"
  - "[[SQLAlchemy 核心机制：ORM、会话管理、事务与异步数据库访问]]"
  - "[[Python Web 框架对比：Flask、Django 与 FastAPI 的架构设计与技术选型]]"
tags:
  - domain/后端
  - stack/python
  - type/technique
  - status/seed
---

# Python 工程化实践：虚拟环境、依赖管理、项目组织与 pytest

测试报告写着 `31 passed`。把刚构建的 wheel 装进一个新环境，依赖检查也通过了。可是一启动服务，解释器就说找不到 `refund_quote.storage`。回到开发机，那个文件明明还在，测试也依然能过。

这个故障可以只用一行打包配置制造出来。要解释它，得先知道测试进程打开的是哪一份文件，安装器检查的又是什么。下面从一个小服务的源码出发，依次检查解释器、依赖、业务行为和最终安装包，再用同一组测试定位故障。

## 1. 一笔试算有几种验收方式

工单 17 的可退余额为 5,000 分。商品 A 和 B 分别申请 1,800 和 1,200 分，调用方提交合计 3,000 分。试算服务只回答「按当前余额，这次申请能否容纳，容纳后还剩多少」。它看不到商品行，因此也不能证明两行属于这张工单。行级对账见 [[Pydantic 核心机制：数据模型、类型校验、序列化与自定义验证器]]。

```http
POST /cases/17/quote HTTP/1.1
Host: localhost
Content-Type: application/json
Content-Length: 14

{"cents":3000}
```

```json
{"case_id":17,"cents":3000,"remaining":2000}
```

若再试算同样的金额，且外部没有改动余额，结果仍应是 2,000。这里没有扣款、预留、登录或授权，只有合成数据和本机回环。真正的写入要重新检查余额，不能把这份预测当成扣减凭证，参见 [[SQLAlchemy 核心机制：ORM、会话管理、事务与异步数据库访问]]。

把一次成功响应拆开看，有几个可以独立失败的环节。算式正确，未必读到了正确的记录；读对了记录，未必把整数和字符串区分开了；开发目录下请求正确，未必能把组成服务的所有文件送到另一台机器。因而本章保留三种运行条件：开发环境指向源码，验包环境安装 wheel 并带测试工具，运行环境安装同一 wheel 和服务器但不装测试工具。

实验基准为 Linux x86-64、CPython 3.13.15、SQLite 3.53.1、pip 26.2.1、uv 与 uv_build 0.14.0、pytest 9.2.0。命令使用 POSIX shell，默认在一个全新的 `sample/` 下执行，上一级也是专用实验目录。下文每个带文件名的代码块都是完整文件；先按第 3 节目录保存文件，再运行命令。第 13 节的 `wheel-exclude` 只写入故障副本。初次安装需要相应的包源或缓存。最后的套接字交接使用 POSIX 文件描述符。

## 2. 虚拟环境隔离的是解释器看到的安装位置

### 2.1 从一个可验证的解释器开始

在终端里连续执行 `pip install` 和 `python`，两个名字分别由 shell 解析。它们可以来自不同的安装目录。先建立一个只给 pip 路线使用的环境，后面再让 uv 管理自己的 `.venv`：

```bash
python --version
python -m venv ../pipbase
../pipbase/bin/python -c 'import sys; print(sys.executable, sys.prefix, sys.base_prefix, sep="\n")'
../pipbase/bin/python -m pip --version
```

`venv` 在目标目录写入 `pyvenv.cfg`，准备解释器的副本或符号链接及独立的包安装目录。这里 `sys.executable` 指向 `pipbase/bin/python`，`sys.prefix` 是环境目录，`sys.base_prefix` 仍指向创建它的基础安装。常规启动下，后两者不同可以判断正在使用虚拟环境，**不能判断用的是哪个项目的环境**。所以还要看路径。

`source ../pipbase/bin/activate` 主要让该环境的命令在当前 shell 的 `PATH` 中优先命中。本章一直写出解释器路径，不需要激活。`python -m pip` 让这个解释器去找 pip 模块；`python -m pytest` 同理。即使没有设置 `VIRTUAL_ENV`，显式路径也能运行环境中的程序。反过来，编辑器若选中了另一个解释器，终端里激活成功也不改变那个进程。

### 2.2 隔离的边界

默认创建的环境不继承系统的第三方包目录，但仍使用基础 Python 提供的标准库，也能读进程有权访问的文件和环境变量。两个虚拟环境若都读同一个 `REFUND_DB`，查询的还是同一份业务数据。虚拟环境没有提供操作系统级沙箱。

环境里的可执行脚本可能记录解释器的绝对路径。换机器或移动目录时，可移交的是项目文件、锁文件和重建步骤，而非原样复制环境目录。`venv` 在这次运行中自带 pip；稍后 uv 创建的环境里没有 pip 模块，却照样能安装包，因为执行同步的是环境外的 uv 程序。

## 3. 源码、分发包和导入包

```text
sample/
├── pyproject.toml
├── src/
│   └── refund_quote/
│       ├── __init__.py
│       ├── service.py
│       ├── storage.py
│       └── api.py
├── tests/
│   ├── conftest.py
│   ├── test_service.py
│   ├── test_storage.py
│   ├── test_binding.py
│   └── test_api.py
├── state.py
├── inspect_dist.py
└── smoke.py
```

`uv.lock`、`.venv/`、`dist/` 分别在锁定、同步和构建时生成。三个根目录脚本供开发者观察环境、检查归档、启动真实请求，业务包不依赖它们。`tests/` 是从源码仓库取来的验收程序，也不要求装进生产环境。

**`src/refund_quote/__init__.py`**

```python
"""Read-only refund quotes."""
```

安装时使用的**分发名**是 `refund-quote`，导入时使用的**包名**是 `refund_quote`。前者定位一份带版本和依赖元数据的分发，后者定位 Python 模块树。一个分发能提供多个导入名，二者并无普遍的一一对应关系。本例的对应来自 uv_build 的默认约定：从项目名推导模块名，在 `src/` 下查找带 `__init__.py` 的包。

为什么多放一层 `src/`？用 `python -c` 或通常的 `python -m` 在项目根目录启动时，当前目录能参与模块搜索。若包就放在根目录下，即使没装项目，`import` 也可能成功。放在 `src/` 下以后，根目录本身不再直接提供 `refund_quote`。手工加 `PYTHONPATH=src` 仍能绕过安装；从可编辑安装导入时也仍然在读源码。目录结构减少了一种误判，不能替代最终验包。

## 4. 在 pyproject.toml 里分开四种依赖

**`pyproject.toml`**

```toml
[build-system]
requires = ["uv_build==0.14.0"]
build-backend = "uv_build"

[project]
name = "refund-quote"
version = "0.1.0"
requires-python = ">=3.13,<3.14"
dependencies = [
    "fastapi==0.170.4",
    "pydantic==2.14.4",
]

[project.optional-dependencies]
serve = ["uvicorn==0.58.0"]

[dependency-groups]
dev = ["pytest==9.2.0", "httpx2==2.18.4"]

[tool.pytest]
testpaths = ["tests"]
addopts = ["--import-mode=importlib", "-ra"]
strict_markers = true
markers = ["integration: use a real SQLite file or the ASGI application"]
```

### 4.1 谁在什么时候读这些字段

`[build-system]` 给构建前端使用。以 pip 从本地源码安装为例，前端通常准备隔离的构建环境，按 `requires` 提供构建依赖，再通过 `build-backend` 指定的后端生成元数据和分发包。这里构建后端是 `uv_build`。兼容版本的 uv 可以直接使用内置后端，不能据此推断业务解释器里必须能 `import uv_build`。

`[project]` 描述将要分发的东西。`requires-python` 声明允许的解释器范围，本章有意只覆盖 3.13 系列；它不会把已经启动的 Python 换成另一个版本。`dependencies` 声明使用基本功能所需的直接依赖。`api.py` 自己使用 Pydantic，即便 FastAPI 也依赖它，这里仍把它列为直接依赖，这样换掉上层框架后依赖关系仍然成立。

`[project.optional-dependencies]` 中的 `serve` 是发行给安装者选择的附加功能，安装请求形如 `refund-quote[serve]`。`[dependency-groups]` 中的 `dev` 供开发工程使用，包含 pytest 和测试客户端需要的库。它不会以运行依赖或名为 `dev` 的 extra 出现在 wheel 元数据里。给 pip 一个 wheel 并要求安装其 `dev` 组，无法从 wheel 推导出本工程的测试工具清单。

`[tool.pytest]` 则是工具自己的配置。pytest 从 9.0 起支持这张原生 TOML 表；兼容旧版时要核对 `[tool.pytest.ini_options]` 支持的字段与类型。当前项目只保留这一份配置。若有更高优先级的 `pytest.toml` 等文件，pytest 不会把多个文件的配置自动合并。

### 4.2 版本条件不是一份安装清单

`fastapi==0.170.4` 锁住的是一个直接依赖的版本，不是整棵树。`uv tree --locked --depth 2` 在本次锁定后还列出了 Starlette 1.11.2、AnyIO 4.17.0 等间接依赖。假设两个上游在相同条件下分别要求某库 `>=2,<3` 与 `>=3,<4`，它们没有可共同安装的版本。解析器能尝试别的上游候选，却不能让这两个区间出现交集。

条件还可以取决于运行平台。例如这里 pytest 对 `colorama` 的依赖带有 `sys_platform == 'win32'` 标记。extra 由使用者选择，环境标记由目标条件决定，二者都会使某个依赖只在部分环境生效。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 26
    nodeSpacing: 20
    padding: 10
    wrappingWidth: 128
---
flowchart TD
  A[项目声明] --> B[依赖解析]
  B --> C[锁文件]
  C --> D[按环境选包]
  A --> E[构建后端]
  F[包内源码] --> E
  E --> G[应用 wheel]
  D --> H[验包环境]
  G --> H
  classDef input fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef action fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef result fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,F input
  class B,D,E action
  class C,G,H result
```

图中两条路径分别决定第三方库的版本和自有代码的内容。修改一个业务函数通常不会让锁文件过期，却可能完全改变 wheel 的行为。反过来，只升级传递依赖，也可能使同一份应用代码出现不同的运行结果。

## 5. 两条开发路径：pip 安装与 uv 同步

### 5.1 pip 按本次请求安装

```bash
../pipbase/bin/python -m pip install -e . --group dev
../pipbase/bin/python -m pip check
../pipbase/bin/python -m pip freeze
```

`.` 指当前工程，`-e` 请求可编辑安装，`--group dev` 从工程配置读取开发组。`-e .` 与 `--group dev` 各有职责：只安装测试工具不等于安装被测试的工程。这个版本的 pip 支持 `--group`，旧环境先查 `python -m pip install --help`。本次 `pip check` 返回 `No broken requirements found.`，检查的是已安装分发声明的依赖是否得到满足。

`pip freeze` 输出适用于 requirements 文件的环境快照。本次既有 `pytest==9.2.0`，也有指向本机目录的 `-e` 条目；在 Python 3.13 上默认还省略 pip 自身。另一台机器没有这个绝对路径。即使把路径改好，快照也不表达「哪些是业务直接所需，哪些仅在测试中使用」的原始意图，更没有替用户求解其他平台的依赖。

`requirements.txt` 是 pip 接受的安装输入，可以手写范围、列出精确版本，也可以由锁文件导出并附带哈希。单看文件名无法判断它固定了什么。直接执行这里的 `pip install -e . --group dev` 读取项目声明，不使用旁边的 `uv.lock` 固定整棵依赖树。

### 5.2 uv 先解析，再选择安装集合

```bash
uv lock --python 3.13
uv lock --check
uv sync --locked
uv tree --locked --depth 2
uv pip check
```

首次 `uv lock` 生成项目锁文件；已有项目拿到受版本控制的锁文件后，可以从 `uv lock --check` 开始。更新依赖时，`uv add`、`uv remove` 可以维护声明与锁；单独编辑声明后用 `uv lock` 重新求解。已有满足条件的锁定版本通常会保留。希望更新某个候选时，可显式用 `uv lock --upgrade-package 包名`；若项目声明已把该包定死，还得先调整声明。新版本发布本身不会让旧锁失效。

本次 `uv.lock` 有 **25** 个包记录，Linux 默认开发环境只有 **21** 个已安装分发，二者都计入工程自身。差集恰好是四个：未启用 `serve` 的 `uvicorn` 与 `click`、仅 Windows 需要的 `colorama`、此处仅 Emscripten 分支使用的 `httpx2-jsfetch`。锁文件描述可选的解析结果，当前环境只实现其中一部分。

下面的探针同时查看模块路径和安装元数据。`origin` 只打印包目录的上一级，便于比较各机结果；遇到重名包时打印完整的 `location` 和 `sys.executable`。

**`state.py`**

```python
import sys
from importlib.metadata import PackageNotFoundError, version
from pathlib import Path
import refund_quote

location = Path(refund_quote.__file__).resolve()
print('venv', sys.prefix != sys.base_prefix, 'origin', location.parents[1].name)
for name in ('refund-quote', 'fastapi', 'pytest', 'httpx2', 'uvicorn'):
    try:
        installed = version(name)
    except PackageNotFoundError:
        installed = '-'
    print(name, installed)
```

```bash
../pipbase/bin/python -I state.py
.venv/bin/python -I state.py
```

两次均得到：

```text
venv True origin src
refund-quote 0.1.0
fastapi 0.170.4
pytest 9.2.0
httpx2 2.18.4
uvicorn -
```

`-I` 使用隔离模式，排除脚本目录或当前目录的默认前置、用户包目录与 `PYTHON*` 环境变量的影响。这里仍得到 `src`，因为环境中的可编辑安装本来就把导入指向了源码。改一个纯 Python 函数后重新启动进程即可看到变化；改元数据、入口点或构建配置时，需要重新安装或构建。两个环境打印相同的五项，也不证明所有传递依赖永远相同。

## 6. 用三次对照看清锁文件与环境漂移

### 6.1 切换开发、运行和非可编辑安装

在这个一次性工程中，依次执行下列同步命令。**每一步后直接用 `.venv/bin/python -I state.py` 观察**，不要先跑一个没有相同选项的 `uv run`，后者通常会再次同步。

| 同步命令 | 导入位置 | pytest 和 HTTPX2 | Uvicorn |
|---|---|---|---|
| `uv sync --locked` | `src` | 有 | 无 |
| `uv sync --locked --no-dev` | `src` | 无 | 无 |
| `uv sync --locked --no-dev --extra serve` | `src` | 无 | 有 |
| `uv sync --locked --no-editable` | `site-packages` | 有 | 无 |
| `uv sync --locked` | `src` | 有 | 无 |

`--no-dev` 只关闭开发组，服务所需的 extra 要另选。`--no-editable` 改变本地工程安装方式，不等于选择运行依赖，也不能证明部署系统拿到的就是某个指定的 wheel。

### 6.2 多装了一个未声明的包

```bash
uv pip install pyyaml==6.0.5
uv run --locked python -c 'from importlib.util import find_spec; print(find_spec("yaml") is not None)'
uv sync --locked
.venv/bin/python -c 'from importlib.util import find_spec; print(find_spec("yaml") is not None)'
```

本次依次打印 `True` 和 `False`。`uv pip install` 改动当前环境，不会把这条要求加入项目声明。uv 0.14.0 的 `uv run` 默认非精确同步，允许这里的额外包保留；`uv sync` 默认精确同步，会清除未选中的额外包。对应的反向选项是 `uv run --exact` 和 `uv sync --inexact`。若测试只在某台开发机上能导入包，先查它是不是这样留下来的。

### 6.3 已经在锁里的库，为什么还会使锁过期

在一个**独立副本**中保留原 `uv.lock`、`src/` 与 `pyproject.toml`，不复制虚拟环境。只往 `[project].dependencies` 中加一项 `"packaging==26.4",`。它原本就由 pytest 间接引入，现在改成应用本身也要求它。以下是依次执行的实测；前两步故意失败。

| 操作 | 结果 | 原因 |
|---|---|---|
| `uv lock --check` | 退出 1 | 根项目新增直接依赖，旧锁不匹配 |
| `uv sync --locked --no-dev` | 退出 1 | 不允许隐式改锁 |
| `uv sync --frozen --no-dev` | 成功，旧锁未变 | 按旧图选择，关闭开发组后没有安装 packaging |
| `uv pip check` | 退出 1 | 新安装的工程元数据要求 packaging，环境中没有 |
| `uv lock` 再 `uv sync --locked --no-dev` | 装入 26.4，依赖检查通过 | 新锁保留了从根项目出发的依赖边 |

变化发生在**为什么要安装这个包**，而不是包名或版本。若保留开发组，pytest 会顺带安装它，故障就不明显。`--locked` 要求锁与声明一致，`--frozen` 使用已有锁但跳过这项新鲜度检查，`uv run --no-sync` 则跳过运行前的环境同步。这三个选项不能互相代替。下面回到未修改的原工程。

## 7. 从业务边界写第一组 pytest 用例

### 7.1 在服务里只保留一个读取接口

试算需要一项外部事实：给定编号，能否查到余额。它不必知道事实是从 SQL、文件还是测试替身中取得。用 `Protocol` 写出这个依赖的形状，把 `None` 留给工单不存在，把零留给真实余额，把读取失败留给异常。

**`src/refund_quote/service.py`**

```python
from dataclasses import dataclass
from typing import Protocol

class Invalid(ValueError):
    pass

class Missing(Exception):
    pass

class OverLimit(Exception):
    pass

class Unavailable(Exception):
    pass

class Reader(Protocol):
    def balance(self, case_id: int) -> int | None: ...

@dataclass(frozen=True)
class Quote:
    case_id: int
    cents: int
    remaining: int

def preview(reader: Reader, case_id: int, cents: int) -> Quote:
    if type(case_id) is not int or not 0 < case_id < 2**63:
        raise Invalid('case id')
    if type(cents) is not int or not 0 < cents <= 100_000:
        raise Invalid('cents')
    available = reader.balance(case_id)
    if available is None:
        raise Missing(case_id)
    if cents > available:
        raise OverLimit(case_id)
    return Quote(case_id, cents, available - cents)
```

金额使用整数分。`bool` 是 `int` 的子类，`type(cents) is int` 在这个契约下有意排除布尔值及其他子类。工单号的上界使其可绑定到 SQLite 有符号 64 位整数。`Quote` 用冻结的数据类表达一次计算的结果；自动生成的值相等比较使断言可以直接比较三个字段。注解本身不会在运行时检查这些输入，`Protocol` 也不要求具体类显式继承它。

### 7.2 断言结果，也断言不该发生的读取

**`tests/test_service.py`**

```python
from unittest.mock import create_autospec
import pytest
from refund_quote.service import (
    Invalid, Missing, OverLimit, Quote, Reader, Unavailable, preview,
)

@pytest.fixture
def reader():
    stub = create_autospec(Reader, instance=True, spec_set=True)
    stub.balance.return_value = 5000
    return stub

@pytest.mark.parametrize(('cents', 'remaining'), [(1, 4999), (3000, 2000), (5000, 0)])
def test_quote(reader, cents, remaining):
    assert preview(reader, 17, cents) == Quote(17, cents, remaining)
    reader.balance.assert_called_once_with(17)

@pytest.mark.parametrize('bad', [True, 0, -1, 3000.0, '3000', 100001])
def test_rejected_before_io(reader, bad):
    with pytest.raises(Invalid):
        preview(reader, 17, bad)
    reader.balance.assert_not_called()

def test_bad_id(reader):
    with pytest.raises(Invalid):
        preview(reader, 0, 1)
    reader.balance.assert_not_called()

@pytest.mark.parametrize(('value', 'error'), [(None, Missing), (0, OverLimit), (2999, OverLimit)])
def test_refusal(reader, value, error):
    reader.balance.return_value = value
    with pytest.raises(error):
        preview(reader, 17, 3000)

def test_unavailable(reader):
    reader.balance.side_effect = Unavailable('offline')
    with pytest.raises(Unavailable, match='offline'):
        preview(reader, 17, 1)
    reader.balance.assert_called_once_with(17)
```

pytest 收集测试函数后，`parametrize` 把一行参数展开为一个独立用例。第一组覆盖最小金额、普通金额和正好用完；第二组刻意让 `True`、`3000.0` 与 `'3000'` 单独出现。它们在宽松转换后可能都像整数，但本章的输入契约禁止这种转换。参数值按原对象传递，不自动深复制。若在参数表中复用可变字典，前一项修改可能影响后一项。

`reader` 是测试请求的 fixture。每个用例默认取得自己的替身；同一用例的多个依赖请求同一个未换参的 fixture 时，通常拿到同一份结果。`return_value` 给出固定事实，`side_effect` 在调用时抛错，`assert_not_called()` 证明无效输入没有越过读取边界。只写 `pytest.raises(Invalid)` 无法排除「先查库，再拒绝」的实现。

`create_autospec` 根据 `Reader` 的方法签名约束调用，`instance=True` 模拟实例，`spec_set=True` 限制不存在的属性。本机调用 `reader.balance()` 报缺少 `case_id` 的 `TypeError`，写 `reader.typo = 0` 报 `AttributeError`；调用 `reader.balance('17')` 却能记录成功，因为签名能绑定一个参数。替身既不会按注解检查所有参数类型，也没有执行 SQL。

```bash
uv run --locked python -m pytest -q tests/test_service.py
uv run --locked python -m pytest -q 'tests/test_service.py::test_quote[5000-0]'
```

第一条运行 14 项，第二条只运行余额刚好归零的一项。`pytest.raises` 接受指定异常及其子类，`match` 按正则匹配异常文本。把能抛该异常的操作限制在紧凑的 `with` 块中，能避免准备数据时的另一处异常被误当作业务拒绝。

## 8. 用独立 SQLite 文件验证真实读取

### 8.1 从连接寿命看测试隔离

每次查余额时打开一个只读连接，读取完立即关闭。工单不存在返回 `None`，已存在但余额不符合存储约定则报不可用。若数据库打不开，保留驱动异常作为原因，与「没有这张工单」区分。

**`src/refund_quote/storage.py`**

```python
from contextlib import closing
from dataclasses import dataclass
from pathlib import Path
from sqlite3 import Error, connect
from .service import Unavailable

@dataclass(frozen=True)
class SQLiteReader:
    path: Path

    def balance(self, case_id: int) -> int | None:
        uri = self.path.resolve().as_uri() + '?mode=ro'
        try:
            with closing(connect(uri, uri=True, autocommit=True)) as db:
                row = db.execute('SELECT balance FROM account WHERE id = ?',
                                 (case_id,)).fetchone()
        except Error as exc:
            raise Unavailable('database error') from exc
        if row is None:
            return None
        if type(row[0]) is not int or row[0] < 0:
            raise Unavailable('invalid balance')
        return row[0]
```

这里的 `?` 是 SQL 值占位符；`(case_id,)` 是只有一个元素的元组。文件路径先转为 URI，再加只读模式。这样数据库路径写错时不会默默新建一个空文件。`mode=ro` 限定本连接的打开方式，并不阻止其他连接修改原文件。`autocommit=True` 适合这里单条独立查询，不提供跨多次调用的统一快照。

测试准备阶段创建表，业务函数另开连接读取。若准备和读取各自连接普通的 `:memory:` 数据库，后者看不到前者的表。这里把**文件路径**交给业务代码，不把准备阶段的连接交给它。

**`tests/conftest.py`**

```python
from contextlib import closing
import sqlite3
import pytest

@pytest.fixture
def db_path(tmp_path):
    path = tmp_path / 'cases.db'
    with closing(sqlite3.connect(path, autocommit=False)) as db:
        with db:
            db.execute('CREATE TABLE account (id INTEGER PRIMARY KEY, balance INTEGER NOT NULL)')
            db.executemany('INSERT INTO account VALUES (?, ?)', [(17, 5000), (19, 0)])
    return path
```

pytest 在测试目录及其上层发现适用的 `conftest.py`，其中的 fixture 无需测试文件显式导入。`tmp_path` 为每个测试调用分配独立的 `Path`，目录可能按 pytest 保留策略存留一段时间。这里依赖的是各用例互不覆盖，不是断言进程退出时路径立刻消失。

写入使用 Python 3.12 起支持的显式 `autocommit=False`。内部 `with db` 在正常退出时提交，异常退出时回滚；连接的上下文管理器**不负责关闭连接**，外部 `closing` 才负责 `close()`。交给读取方的是已提交并关闭准备连接的数据库。移除提交只保留关闭，待提交变化可能一起回滚。

### 8.2 把查无记录、零余额和损坏行分开

**`tests/test_storage.py`**

```python
from contextlib import closing
import sqlite3
import pytest
from refund_quote.service import Unavailable
from refund_quote.storage import SQLiteReader

pytestmark = pytest.mark.integration

@pytest.mark.parametrize(('case_id', 'expected'), [(17, 5000), (18, None), (19, 0)])
def test_lookup(db_path, case_id, expected):
    assert SQLiteReader(db_path).balance(case_id) == expected

def test_missing_file(tmp_path):
    path = tmp_path / 'absent.db'
    with pytest.raises(Unavailable) as info:
        SQLiteReader(path).balance(17)
    assert isinstance(info.value.__cause__, sqlite3.Error)
    assert not path.exists()

@pytest.mark.parametrize('broken', [-1, 'unknown'])
def test_bad_row(db_path, broken):
    with closing(sqlite3.connect(db_path, autocommit=False)) as db:
        with db:
            db.execute('UPDATE account SET balance = ? WHERE id = 17', (broken,))
    with pytest.raises(Unavailable):
        SQLiteReader(db_path).balance(17)
```

工单 18 没有记录，19 有记录但余额为零。若写成 `if not available`，两者就会走同一分支。另两项测试在本例的非严格表中分别写入负数与文本，检验适配器是否会把异常数据当成正常事实。`test_missing_file` 还检查了异常链和文件系统结果。合计 6 项，都访问真实的 SQLite 驱动；它们并不验证其他数据库的类型系统或隔离级别。

## 9. Mock 的替换位置由名字的查找方式决定

存储模块开头执行 `from sqlite3 import Error, connect`，在导入时把当时的函数对象绑定到 `storage.connect`。之后 `balance()` 执行的是这个模块里的 `connect(...)`，不会每次回到 `sqlite3` 模块查找同名属性。

**`tests/test_binding.py`**

```python
import sqlite3
from unittest.mock import patch
import pytest
from refund_quote import storage
from refund_quote.service import Unavailable

@pytest.mark.integration
def test_lookup_site(db_path):
    reader = storage.SQLiteReader(db_path)
    with patch('sqlite3.connect') as original:
        assert reader.balance(17) == 5000
        original.assert_not_called()
    problem = sqlite3.OperationalError('offline')
    with patch.object(storage, 'connect', side_effect=problem) as local:
        with pytest.raises(Unavailable) as info:
            reader.balance(17)
        assert info.value.__cause__ is problem
        local.assert_called_once()
    assert reader.balance(17) == 5000
```

第一次替换 `sqlite3.connect` 后，真实查询依然得到 5,000，替身没有被调用。第二次换掉 `storage.connect` 后，同一段查询才进入故障分支，`__cause__` 正是注入的异常对象。退出补丁上下文后查询恢复。若代码改为 `import sqlite3` 再调用 `sqlite3.connect(...)`，运行时查找的位置也跟着变。相关的名字绑定机制见 [[Python 基础语法与核心数据结构]]。

这个实验与第 7 节的替身用途不同。给 `preview()` 显式传入 `reader`，可以只验证调用者契约；给存储模块打补丁，是为了触发驱动错误转换，因而依赖实现中的查找位置。补丁会在作用域内影响其他使用同一绑定的调用，不是天然的线程隔离机制。

## 10. 组装 HTTP 入口和测试资源

### 10.1 把配置、外部读取和业务拒绝放在各自的边界

**`src/refund_quote/api.py`**

```python
import os
from pathlib import Path
from typing import Annotated
from fastapi import Depends, FastAPI, HTTPException, Path as PathParam, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field
from .service import Missing, OverLimit, Quote, Reader, Unavailable, preview
from .storage import SQLiteReader

class Body(BaseModel):
    model_config = ConfigDict(extra='forbid')
    cents: int = Field(strict=True, gt=0, le=100_000)

def get_reader() -> Reader:
    path = os.getenv('REFUND_DB')
    if not path:
        raise Unavailable('missing configuration')
    return SQLiteReader(Path(path))

def make_app() -> FastAPI:
    app = FastAPI()

    @app.exception_handler(Unavailable)
    async def offline(request: Request, error: Unavailable):
        return JSONResponse({'detail': 'ledger unavailable'}, status_code=503)

    @app.post('/cases/{case_id}/quote')
    def quote(case_id: Annotated[int, PathParam(gt=0, lt=2**63)], body: Body,
              reader: Annotated[Reader, Depends(get_reader)]) -> Quote:
        try:
            return preview(reader, case_id, body.cents)
        except Missing as exc:
            raise HTTPException(404, 'not found') from exc
        except OverLimit as exc:
            raise HTTPException(409, 'over balance') from exc

    return app
```

`make_app()` 每次创建一个应用和一套路由。`get_reader()` 在请求期间读取受进程控制的数据库路径，创建轻量的路径对象；直到 `balance()` 被调用才打开连接。端点为普通 `def`，这里的同步数据库操作随端点在线程池执行，不在事件循环里直接运行。路径参数来自 URL 文本，按整数解析后再检查范围；JSON 金额则要求原本就是整数。

`Missing` 与 `OverLimit` 发生在端点调用服务时，分别转成 404 和 409。`Unavailable` 还可能发生在进入端点之前，例如没有配置路径，因此注册为应用级异常处理器，客户端收到统一的 503，不会读到原始路径或 SQL 错误。HTTP 参数约束和服务中的 `Invalid` 检查在本例保持一致；如果两处规则以后发生偏离，当前代码并没有把任意 `Invalid` 自动映射成 422。

一个额外的对照能看清执行顺序。配置正常、输入 `{"cents":true}` 时得到 422；同时取消 `REFUND_DB` 后，得到的却是 503。此时报文语法合法，FastAPI 0.170.4 在求解端点参数时先执行子依赖，再做这里的请求体字段校验。依赖可以提前失败。这和 `preview()` 自身拒绝非法金额前不调用 `balance()` 并不矛盾。请求阶段的其他边界见 [[FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI]]。

### 10.2 同一套接口，两种依赖来源

**`tests/test_api.py`**

```python
from unittest.mock import create_autospec
import pytest
from fastapi.testclient import TestClient
from refund_quote import api
from refund_quote.service import Reader

pytestmark = pytest.mark.integration

@pytest.fixture
def client(db_path, monkeypatch):
    monkeypatch.setenv('REFUND_DB', str(db_path))
    with TestClient(api.make_app()) as c:
        yield c

@pytest.mark.parametrize(('case_id', 'cents', 'status'), [
    (17, 3000, 200), (17, 5000, 200), (17, 5001, 409), (18, 1, 404),
    (19, 1, 409), (17, True, 422), (17, '3000', 422), (0, 1, 422),
])
def test_quote_http(client, case_id, cents, status):
    r = client.post(f'/cases/{case_id}/quote', json={'cents': cents})
    assert r.status_code == status
    if status == 200:
        assert r.json() == {'case_id': case_id, 'cents': cents, 'remaining': 5000-cents}
    elif status in (404, 409):
        assert r.json() == {'detail': 'not found' if status == 404 else 'over balance'}

def test_no_config(client, monkeypatch):
    monkeypatch.delenv('REFUND_DB')
    r = client.post('/cases/17/quote', json={'cents': 1})
    assert (r.status_code, r.json()) == (503, {'detail': 'ledger unavailable'})

def test_override():
    app = api.make_app()
    reader = create_autospec(Reader, instance=True, spec_set=True)
    reader.balance.return_value = 2500
    app.dependency_overrides[api.get_reader] = lambda: reader
    try:
        with TestClient(app) as c:
            r = c.post('/cases/17/quote', json={'cents': 3000})
            assert r.status_code == 409
            reader.balance.assert_called_once_with(17)
    finally:
        del app.dependency_overrides[api.get_reader]
```

这里有一个版本细节。FastAPI 0.170.4 的测试教程仍写安装 `httpx`；Starlette 1.11.2 的 TestClient 文档说明客户端基于 `httpx2`，旧 `httpx` 仍支持但已弃用。本次开发组采用 `httpx2==2.18.4`，不装旧 `httpx`，实际运行下列用例。两处材料描述的使用背景不能混成跨版本的安装规则。

前八项使用真实文件，既经过请求解码、依赖和模型，又经过业务函数和驱动。成功响应比较完整对象，404 和 409 比较错误内容；422 只比较状态码，因此不能声称已经锁定了校验错误结构。第九项用 `monkeypatch.delenv` 删除变量，证明服务在请求时读取配置。若在模块导入时就缓存了路径，之后仅改环境变量并不会刷新那个绑定。

最后一项通过 `app.dependency_overrides` 替换路由注册时使用的依赖函数，以 2,500 分的余额拒绝 3,000 分。键是原依赖对象，不是函数名字符串。这里没有验证数据库，验证的是这个接口如何使用注入的读取器。`finally` 恢复字典；`monkeypatch` 只自动撤销通过它做的修改，不会接管一般字典赋值。

### 10.3 fixture 是按需建立的依赖关系

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 24
    nodeSpacing: 18
    padding: 10
    wrappingWidth: 124
---
flowchart TD
  A[tmp_path] --> B[db_path]
  B --> C[client]
  D[monkeypatch] --> C
  C --> E[缺配置用例]
  D --> E
  E --> F[关闭客户端]
  F --> G[恢复环境变量]
  classDef input fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef action fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef result fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,B,D input
  class C,E action
  class F,G result
```

上半部分箭头从所需资源指向使用者，下半部分是该用例的清理顺序。用 `uv run --locked python -m pytest -q --setup-show tests/test_api.py::test_no_config` 可看到 `client` 与测试共同请求了 `monkeypatch`，但本次只建立一个实例。`client` 的 `yield` 把已进入上下文的 TestClient 交给测试，测试结束后恢复执行、退出上下文，再撤销环境变量变更。使用 `with TestClient(...)` 还让应用的 lifespan 随上下文运行。

fixture 的可见范围和复用范围是两个问题。前者受定义位置等因素影响，后者由 `function`、`class`、`module`、`package`、`session` 等 scope 控制。较长寿命的 fixture 不能直接依赖较短寿命的 fixture，例如把本例 `client` 单独提升到 `session`，却仍请求函数级 `db_path`，会造成作用域不匹配。参数化还可能让同一作用域内出现多次实例化。

setup 顺序取决于作用域、依赖和自动启用关系，不能依赖函数在文件里的排列。pytest 在生成器 fixture 成功交出值后登记后续清理；若在 `yield` 之前就抛错，不能指望 `yield` 之后的普通语句执行。已经成功建立的其他 fixture 仍会清理。对于建立到一半可能失败的资源，把配套的 `with` 或 `try/finally` 放在实际获取资源的位置。

## 11. 读懂收集、选择、执行和退出码

配置中的 `testpaths` 为从项目根目录、不指定测试路径的常规运行提供起点。`--import-mode=importlib` 让 pytest 在导入测试模块时无需主动把测试目录插到 `sys.path`；`rootdir` 主要用于节点编号和缓存等，并不会替应用包配置搜索路径。测试之间也不再能假定同目录的另一个测试文件可以作为顶层模块直接导入。

```bash
uv run --locked python -m pytest --collect-only -q
uv run --locked python -m pytest -q -m 'not integration'
uv run --locked python -m pytest -q -m integration
uv run --locked python -m pytest -q -k test_rejected_before_io
uv run --locked python -W error -m pytest -q
```

最后一条将警告按错误处理。用 uv 和 pip 各自的可编辑安装运行全套（pip 路线用 `../pipbase/bin/python -W error -m pytest -q`），两边均通过 31 项。按文件划分，服务层 14，存储层 6，绑定位置 1，接口层 10。`-m` 用标记表达式筛选，前两组各选中 14 和 17；`-k` 按关键字表达式筛选，此处选中 6。`pytestmark` 放在模块级，因而接口文件中的替身测试也归在 `integration` 中。`markers` 登记标记含义，`strict_markers` 让拼错的标记暴露为错误。标记是本项目的分组约定，不是 pytest 通过跟踪 I/O 自动得出的分类。

在干净副本中只把 `service.py` 的 `if cents > available:` 改为 `if cents >= available:`，再跑全套，出现两个失败：

```text
FAILED tests/test_api.py::test_quote_http[17-5000-200] - assert 409 == 200
FAILED tests/test_service.py::test_quote[5000-0] - refund_quote.service.OverLimit: 17
2 failed, 29 passed
```

普通的 3,000 分用例没有发现变化，恰好用完余额的样本发现了。服务层指出错误发生在比较边界，接口层显示调用者实际拿到了错误状态。两个失败来自同一个改动；反过来，能识别这一个故障变体也不证明测试覆盖了所有错误。

退出码要同运行阶段一起读。此变体是 1，表示已经执行并有失败。用 `-m no_such_mark` 在本版严格标记配置下得到 4，属于命令用法错误；用 `-k impossible_name` 得到 5，31 项都被排除。两者都没有业务用例失败，也都不能算通过。若日志显示收集被中断，本版还可能返回 2：pytest 的退出码文档用用户中断解释它，`_pytest/main.py` 的默认收集错误路径同样会抛出 `session.Interrupted`。下面就能复现后者。

## 12. 检查构建出来的文件，而不只检查版本号

回到未变异的工程。在这里，源码分发包（sdist）提供再次构建所需的材料，wheel 提供可以由安装器直接安装的文件和元数据。uv 0.14.0 的 `uv build` 默认先生成 sdist，再以它为输入构建 wheel。这条路径还能暴露只存在于本地仓库、没有进入 sdist 的构建输入。

**`inspect_dist.py`**

```python
from pathlib import Path
import tarfile
import tomllib
import zipfile

packages = tomllib.loads(Path('uv.lock').read_text())['package']
print('locked', len(packages), 'uvicorn' in {p['name'] for p in packages})
base = Path('dist/refund_quote-0.1.0')
with tarfile.open(f'{base}.tar.gz') as src:
    print('sdist', any(n.endswith('/refund_quote/storage.py') for n in src.getnames()))
with zipfile.ZipFile(f'{base}-py3-none-any.whl') as wheel:
    print('wheel', sorted(n for n in wheel.namelist() if n.endswith('.py')))
    text = wheel.read('refund_quote-0.1.0.dist-info/METADATA').decode()
    for line in text.splitlines():
        if line.startswith(('Requires-Dist:', 'Provides-Extra:')):
            print(line)
```

```bash
uv build
.venv/bin/python -I inspect_dist.py
```

```text
locked 25 True
sdist True
wheel ['refund_quote/__init__.py', 'refund_quote/api.py', 'refund_quote/service.py', 'refund_quote/storage.py']
Requires-Dist: fastapi==0.170.4
Requires-Dist: pydantic==2.14.4
Requires-Dist: uvicorn==0.58.0 ; extra == 'serve'
Provides-Extra: serve
```

`locked 25 True` 表示这份锁里有 25 个包记录，其中包括 Uvicorn；`sdist True` 表示源码归档中能找到存储模块。wheel 内除了列出的四个 Python 文件，还有 `.dist-info` 下的 `METADATA`、`WHEEL`、`RECORD` 等文件。`Requires-Dist` 中 Uvicorn 带有 `extra == 'serve'` 条件，pytest、HTTPX2 与构建后端都没有作为本项目的运行要求出现。

这份 `py3-none-any` wheel 包含纯 Python 代码，但项目仍有 `Requires-Python` 限制，第三方依赖也可能需要特定平台的二进制文件。`uv.lock` 不会随这个 wheel 自动控制下游 pip 的解析。检查归档内容回答「包里有什么」，检查声明回答「安装还需要什么」，两者都不能代替一次真实导入。

## 13. 在源码目录外验包，再制造一次漏包

### 13.1 让被测工程只有一个来源

先导出带测试工具的第三方依赖，明确排除工程自身，再安装刚生成的**指定文件**。使用新的 `probe` 环境和空的 `away` 工作目录，不把原 `.venv` 带过去。

```bash
uv export --locked --no-emit-project -o ../test-deps.txt
python -m venv ../probe
../probe/bin/python -m pip install --require-hashes -r ../test-deps.txt
../probe/bin/python -m pip install --no-deps dist/refund_quote-0.1.0-py3-none-any.whl
../probe/bin/python -m pip check
mkdir ../away
(
  cd ../away
  ../probe/bin/python -I ../sample/state.py
  ../probe/bin/python -I -W error -m pytest -q ../sample/tests
)
```

```text
venv True origin site-packages
refund-quote 0.1.0
fastapi 0.170.4
pytest 9.2.0
httpx2 2.18.4
uvicorn -
```

这里仍从源码目录读取测试文件和 pytest 配置，但业务包从 `probe` 的 `site-packages` 加载，31 项全部通过。`--no-emit-project` 避免导出一个指回本地项目的安装项。`--require-hashes` 要求这次 requirements 安装中的依赖固定并具有可核对的哈希；哈希只说明文件与给定清单相符，不证明清单来源可信。第二次安装的本地 wheel 不受上一条命令的哈希保护，实际交付还需要单独核对该产物的来源与标识。

`--no-deps` 是因为依赖已在上一步按锁的投影安装，不希望安装应用时再求解一遍。漏装依赖时这个选项不会主动修复环境。`pip check` 能检查分发元数据中已有的依赖要求，却无法从业务文件内容反推全部必需模块。若原本没声明的库恰好由测试工具带进来，这轮仍可能放行，所以还要做第 14 节的验证。

### 13.2 只改变 wheel 的文件选择

在同级新目录 `badwheel/` 复制原工程的 `pyproject.toml`、`uv.lock`、`src/`、`tests/` 和 `inspect_dist.py`，不复制环境或产物。在副本的 `pyproject.toml` 末尾追加：

```toml
[tool.uv.build-backend]
wheel-exclude = ["storage.py"]
```

这条规则只针对 wheel，模式未锚定，也会匹配子目录的同名文件。以下命令从 `sample/` 开始，沿用刚才导出的第三方依赖，使用另一套空环境。最后一项是故意触发的失败。

```bash
(
  cd ../badwheel
  uv sync --locked
  uv run --locked python -W error -m pytest -q
  uv build
  .venv/bin/python -I inspect_dist.py
)
uv venv --python 3.13 ../badenv
uv pip install --python ../badenv/bin/python --require-hashes -r ../test-deps.txt
uv pip install --python ../badenv/bin/python --no-deps ../badwheel/dist/refund_quote-0.1.0-py3-none-any.whl
uv pip check --python ../badenv/bin/python
(
  cd ../away
  ../badenv/bin/python -I -m pytest -q ../badwheel/tests/test_service.py
  ../badenv/bin/python -I -m pytest -q ../badwheel/tests
)
```

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 27
    nodeSpacing: 16
    padding: 10
    wrappingWidth: 120
---
flowchart TD
  A[同一份源码] --> B[可编辑安装]
  A --> C[源码归档]
  B --> D[直接读源码]
  C --> E[打包时排除]
  E --> F[残缺安装包]
  D --> G[通过 31 项]
  F --> H[收集报错 3 处]
  classDef input fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef action fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef result fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,C,F input
  class B,D,E action
  class G,H result
```

副本的可编辑安装仍通过 31 项。探针显示 `sdist True`，但 wheel 的 Python 文件只剩 `__init__.py`、`api.py`、`service.py`。`uv pip check` 仍报告所有已安装包兼容。独立执行 `test_service.py` 时，14 项全过，因为这个模块从未依赖 `storage.py`。

完整收集却在 `test_api.py`、`test_binding.py` 和 `test_storage.py` 三处失败，退出码 2。前者通过 `api.py` 间接引用了缺失文件，另两个直接导入存储模块。即使用 `-m 'not integration'` 也复现三处错误：pytest 要先导入这些文件来收集用例，之后才能按标记选择。**指定文件缩小了收集范围，标记筛选没有隔离模块的顶层导入。**

因此，定位时先比对模块来源，再查 sdist 和 wheel 各自的文件清单。本例文件在源码和 sdist 中都存在，只有 wheel 没有，检查后端的 wheel 排除规则即可。重装 pytest、在启动脚本里插入 `src` 路径、把测试换成只跑服务层，都不会修复发给使用者的包。

## 14. 在没有测试工具的环境中启动服务

这次仍安装正常工程的同一份 wheel，改变的是第三方依赖选择。`--no-dev` 去掉开发组，`--extra serve` 把服务器及其所需依赖纳入导出清单。这里是导出时显式选择了 extra，而非依赖 `pip install --no-deps` 自动补齐它。

```bash
uv export --locked --no-emit-project --no-dev --extra serve -o ../serve-deps.txt
python -m venv ../live
../live/bin/python -m pip install --require-hashes -r ../serve-deps.txt
../live/bin/python -m pip install --no-deps dist/refund_quote-0.1.0-py3-none-any.whl
../live/bin/python -m pip check
../live/bin/python -I state.py
```

```text
venv True origin site-packages
refund-quote 0.1.0
fastapi 0.170.4
pytest -
httpx2 -
uvicorn 0.58.0
```

测试客户端在进程内调用 ASGI 应用，不要求 Uvicorn 能找到应用工厂。下面由父进程在 `127.0.0.1` 上绑定系统分配的端口并开始监听，向子进程传递同一个已打开的描述符。这样无需先释放「试出来的空闲端口」再争抢，也不必猜测服务启动需要睡多少毫秒。请求有超时，退出时回收子进程。

**`smoke.py`**

```python
from contextlib import closing
from http.client import HTTPConnection
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import os
import socket
import sqlite3
import subprocess
import sys

with TemporaryDirectory() as d, socket.socket() as listener:
    path = Path(d) / 'example.db'
    with closing(sqlite3.connect(path, autocommit=False)) as db:
        with db:
            db.execute('CREATE TABLE account (id INTEGER PRIMARY KEY, balance INTEGER NOT NULL)')
            db.execute('INSERT INTO account VALUES (17, 5000)')
    listener.bind(('127.0.0.1', 0))
    listener.listen()
    fd = listener.fileno()
    cmd = [sys.executable, '-I', '-m', 'uvicorn', 'refund_quote.api:make_app',
           '--factory', '--fd', str(fd), '--log-level', 'warning']
    proc = subprocess.Popen(cmd, pass_fds=(fd,), cwd=d,
                            env={**os.environ, 'REFUND_DB': str(path)})
    try:
        with closing(HTTPConnection(*listener.getsockname(), timeout=10)) as c:
            c.request('POST', '/cases/17/quote', b'{"cents":3000}',
                      {'Content-Type': 'application/json'})
            r = c.getresponse()
            data = json.loads(r.read())
            assert (r.status, data) == (200, {'case_id': 17, 'cents': 3000, 'remaining': 2000})
            print(r.status, data)
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()
```

```bash
../live/bin/python -I -W error smoke.py
```

```text
200 {'case_id': 17, 'cents': 3000, 'remaining': 2000}
```

子进程的工作目录是临时目录。`--factory` 告诉 Uvicorn 调用 `make_app()` 取得应用，`--fd` 接收已打开的监听套接字。这次真实的 HTTP 往返验证了模块能被独立解释器导入、工厂可启动、配置能传入、驱动能查到数据、客户端能解码响应。它没有覆盖代理、TLS、生产权限、并发负载或所有错误路径。冒烟测试覆盖一条短路径，前面的 31 项检查则提供更细的行为证据。

## 15. 对照 Maven、JUnit 与交付过程

### 15.1 相同的问题由哪些组件负责

Java 项目里，Maven 的标准布局区分 `src/main/java`、`src/test/java` 和相应资源目录。这里 `src/refund_quote/` 与 `tests/` 也区分交付代码与验证代码，但 Python 还要考虑解释器的搜索路径和可编辑安装。Maven 的本地仓库用于缓存、安装构件；Python 虚拟环境则是正在运行的解释器解析包的位置之一。删掉一份缓存与换一个运行环境是不同操作。

Maven 的 `test` 依赖作用域控制相应类路径和传递性。Python 的 `dev` 在本例是一组可以单独请求的安装要求，uv 默认选中它是工具行为，pip 则在这里通过 `--group dev` 显式请求。Maven 的依赖仲裁中有「最近定义」规则，`dependencyManagement` 也能约束版本；不能用路径最近推断 Python 解析器会忽略另一条冲突约束。`pyproject.toml`、`uv.lock` 和当前环境分别描述要求、解析结果和安装状态。

JUnit Jupiter 的 `@ParameterizedTest` 与 pytest 的 `parametrize` 都能把一组边界输入变成可分别报告的调用。JUnit 可以经 `@TempDir` 提供临时目录，由扩展的 `ParameterResolver` 解析参数；pytest 在本例中按 fixture 名建立依赖图。JUnit 默认按测试方法创建新的测试类实例，不等于把外部数据库重建一次。pytest 的函数级 fixture 也只有在它确实创建了独立资源时，才隔离了相应的外部状态。此处对照依据 Maven、Surefire 和 JUnit 6.1.3 文档，没有运行 Java 对照工程。

### 15.2 从开发验证到产物验收

Maven 默认生命周期依次经过 `test`、`package`、`verify` 等阶段，实际检查由绑定的插件目标执行，例如 Surefire 可以经 JUnit Platform 运行测试。是否真的验证了打包产物，仍取决于后面绑定了哪些检查。Python 工程里的 `uv build` 也不会替项目运行上述 pytest 套件。把实验转换成自动化流程时，可以直接按失败后要查的对象划分步骤：

1. **声明与锁**：使用项目提交的锁执行 `uv lock --check` 和 `uv sync --locked`。检查不一致时审阅声明与锁的差异，不在验收任务里偷偷重写锁。
2. **源码行为**：收集并执行预期测试，保留节点编号、退出码和失败阶段。分组执行时确认分组没有落空，不能把收集失败解释成业务断言失败。
3. **构建与验包**：只构建一次，记录产物标识。安装到独立环境，从仓库外检查模块位置并复跑测试，检验的是这一个文件，而不是另一份从源码重建的同名包。
4. **运行验证**：用相同产物和运行依赖启动工厂，走一笔真实请求。确认没有从开发工具或工作目录借到运行所需的文件。

本章能重建的是示例工程及实验步骤。没有把当次生成的完整 `uv.lock` 和第三方分发文件内嵌进正文；以后首次从声明重新求解时，间接依赖、条件分支和包数可能变化。实际项目需要保存经审阅的锁文件、解释器与构建工具版本及验过的产物，才能区分「再次求解也能工作」和「按当时的输入复现」。

### 15.3 练习

把 `reader.balance()` 的判空改为按真值判断，先预测哪些工单会把 409 变成 404，再用节点编号重跑能够区分两者的用例。然后只给接口加一个缺配置且金额非法的混合样本，分别记录依赖是否执行、读取器是否打开数据库以及最终状态码。这三个观察点回答的是不同问题。

最后，在独立副本中把第 13 节的 `wheel-exclude` 换为 `source-exclude`，比较源码分发与 wheel 探针。若现在两份归档都缺少文件，就沿构建顺序向前查找最早丢失它的那一步。
