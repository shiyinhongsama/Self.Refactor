---
uid: 2026-12-30-0001
title: Pydantic 核心机制：数据模型、类型校验、序列化与自定义验证器
type: concept
domain: 后端
stack: pydantic
topic: 数据建模与校验/模型与序列化
status: seed
created: 2026-12-30
updated: 2026-12-30
source:
  - "用户指派：承接 FastAPI 退款试算，独立讲解 Pydantic 核心机制。核对 Pydantic 2.14.4 文档及版本源码，在本机对照 96 组合成报文的 JSON Schema、模型与 FastAPI 结果；不涉及真实工单、模型推理或支付。"
  - "https://github.com/pydantic/pydantic/releases/tag/v2.14.4"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/models.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/fields.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/validators.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/serialization.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/strict_mode.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/alias.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/json.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/json_schema.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/type_adapter.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/unions.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/config.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/concepts/performance.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/errors/errors.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/internals/architecture.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/docs/migration.md"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/pydantic/main.py"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/pydantic/config.py"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/pydantic/functional_validators.py"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/pydantic/functional_serializers.py"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/pydantic/type_adapter.py"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/pydantic/_internal/_model_construction.py"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/pydantic-core/src/validators/model.rs"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/pydantic-core/src/validators/model_fields.rs"
  - "https://github.com/pydantic/pydantic/blob/v2.14.4/pydantic-core/src/validators/function.rs"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/fastapi/routing.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/fastapi/dependencies/utils.py"
  - "https://github.com/fastapi/fastapi/blob/0.170.2/fastapi/_compat/v2.py"
  - "https://docs.python.org/3.13/library/json.html"
  - "https://json-schema.org/draft/2020-12/json-schema-validation"
  - "https://python-jsonschema.readthedocs.io/en/stable/validate/"
  - "https://github.com/python-jsonschema/jsonschema/blob/v4.26.0/jsonschema/_types.py"
  - "https://github.com/OWASP/CheatSheetSeries/blob/b6f92c7b16e6ed56c9ea3c337bd9e686e1161042/cheatsheets/Authorization_Cheat_Sheet.md"
related:
  - "[[Pydantic 核心机制：数据模型、类型校验、序列化与自定义验证器（面试题）]]"
  - "[[FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI]]"
  - "[[Python 基础语法与核心数据结构]]"
  - "[[Python 闭包与装饰器]]"
  - "[[Python 进阶：元类、描述符、迭代器、生成器与 GIL]]"
  - "[[工具调用与 MCP：工具设计、参数校验、失败处理与协议]]"
  - "[[Agent 工具箱设计：工具选择、权限边界与执行控制]]"
tags:
  - domain/后端
  - stack/pydantic
  - type/concept
  - status/seed
---

# Pydantic 核心机制：数据模型、类型校验、序列化与自定义验证器

工单 17 还剩 50 元可退。上一次，页面传来一个整数 `3000`，服务按分计算，告诉用户试算后还剩 20 元。现在页面要让用户选择商品行：A 退 18 元，B 退 12 元。总额仍是 30 元，服务却多了几项必须回答的问题。

B 这一行写成了 `" b "`，要按同一件商品处理吗？如果第二行也写 A，金额仍然相加等于 30 元，这张单还成立吗？用户删除了备注，界面应该省略 `note`，还是把它发成 `null`？

这些问题都可以在不启动 Web 服务器的情况下讨论。Pydantic 让一组 Python 类型声明具有运行时行为：把外部数据转成模型，检查约束，再按指定形式交付数据。本章通过一张**退款试算草稿**追踪这三个过程，最后把同一模型接回 HTTP 接口与工具调用入口。

## 1. 从报文读出一份数据契约

### 1.1 字段、对象和外部事实

先规定这项新业务接受的报文形状。下面是完整输入，金额单位都是分。它是对 [[FastAPI 核心机制：请求处理、异步模型、依赖注入与 OpenAPI]] 中业务的扩展，不是原接口可以直接接受的新请求体。

```json
{
  "caseId": 17,
  "total": 3000,
  "lines": [
    {"code": "A", "cents": 1800},
    {"code": " b ", "cents": 1200}
  ]
}
```

**字段规则**可以分别检查。工单号是正整数，单项金额和总额都是 1 到 100,000 之间的整数分。数值字符串、布尔值和浮点数不能充当金额。商品行代码去掉两端空白、转成大写后只能是 A 或 B。这里假定这两种变换不改变商品身份；如果上游编码区分大小写，就不能照用这条规则。

**整单规则**依赖多个值。草稿有一至两行，同一行号不能重复，各行之和必须等于总额。仅仅检查 `total` 是正整数，发现不了 `1800 + 1200 ≠ 3100`。

**外部事实**不在请求里。工单是否存在、操作者能否读取、当前可退余额是多少，都不能靠用户提交的数值确定。即使一份草稿内部完全自洽，也可能超过现在的余额。这里把 100,000 分设为报文上限，把 5,000 分作为一次试算读到的余额；两者在不同阶段生效。

### 1.2 复现实验

本机基线是 CPython 3.13.15、Pydantic 2.14.4、pydantic-core 2.50.5。独立校验器使用 jsonschema 4.26.0，HTTP 实验沿用 FastAPI 0.170.2。下面九个 Python 文件放在同一空目录中，分别执行；其中 `refund.py` 提供各实验共用的模型。

```bash
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install pydantic==2.14.4 pydantic-core==2.50.5 jsonschema==4.26.0 fastapi==0.170.2 starlette==1.11.2 anyio==4.16.0 httpx2==2.18.4
python -m pip check
```

只有涉及 HTTP 的脚本才需要 FastAPI 及其测试客户端。实验通过 `TestClient` 在进程内发送请求，不监听端口。所有工单、金额、操作者和工具参数都是合成数据。

## 2. 定义第一份完整模型

### 2.1 `refund.py`：从原始字典到退款草稿

先读模型的声明，再看程序运行时发生的变换。`Record` 是本例自己定义的公共基类；`Cents` 和 `CaseId` 是可以在不同位置复用的带约束类型。

```python
from typing import Annotated, Literal, Self
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from pydantic_core import PydanticCustomError

Cents = Annotated[int, Field(strict=True, gt=0, le=100_000)]
CaseId = Annotated[int, Field(strict=True, gt=0)]

class Record(BaseModel):
    model_config = ConfigDict(extra='forbid', frozen=True)

class Line(Record):
    code: Literal['A', 'B']
    cents: Cents

    @field_validator('code', mode='before')
    @classmethod
    def normalize(cls, value: object) -> object:
        return value.strip().upper() if isinstance(value, str) else value

class Draft(Record):
    case_id: CaseId = Field(alias='caseId')
    total: Cents
    lines: tuple[Line, ...] = Field(min_length=1, max_length=2)
    note: str | None = Field(default=None, max_length=80)

    @model_validator(mode='after')
    def reconcile(self) -> Self:
        if len({x.code for x in self.lines}) != len(self.lines):
            raise PydanticCustomError('duplicate_line', 'repeated line code')
        if sum(x.cents for x in self.lines) != self.total:
            raise PydanticCustomError('total_mismatch', 'lines do not add up')
        return self

def sample():
    return {'caseId': 17, 'total': 3000,
            'lines': [{'code': 'A', 'cents': 1800}, {'code': ' b ', 'cents': 1200}]}

if __name__ == '__main__':
    draft = Draft.model_validate(sample())
    print(draft)
    print(sorted(draft.model_fields_set))
    print(draft.model_dump_json(by_alias=True))
```

执行 `python refund.py`：

```text
case_id=17 total=3000 lines=(Line(code='A', cents=1800), Line(code='B', cents=1200)) note=None
['case_id', 'lines', 'total']
{"caseId":17,"total":3000,"lines":[{"code":"A","cents":1800},{"code":"B","cents":1200}],"note":null}
```

外部键 `caseId` 进入 Python 后成为 `case_id`，列表变成了包含两个 `Line` 实例的元组，第二行代码已经是 B。没有传入的 `note` 在实例上可以读取，值为 `None`，但不在显式提供字段的集合里。最后一行把这个对象重新写成 JSON，键名又变回了 `caseId`。

这里已经发生了信息损失。只看最终对象，无法区分发送方最初填写的是 `B`、`b` 还是带空白的 ` b `。**校验成功描述的是这次处理得到的结果，不保证原始输入未经转换，更不能用输出还原所有输入细节。**

### 2.2 约束放在哪一层

`Annotated[int, Field(strict=True, gt=0, le=100_000)]` 把 Python 类型和运行时元数据放在一起。对普通类型检查而言它仍然是 `int`；Pydantic 则会读取后面的限制。`CaseId` 和 `Cents` 的基础类型相同，允许的上界不同。它们是类型别名，不会在运行时造出两个能由 `isinstance` 分辨的新整数类。

`tuple[Line, ...]` 描述元素类型，`Field(min_length=1, max_length=2)` 描述整个容器。前者要求每一项都能成为 `Line`，后者限制项数。若需要给一个整数列表的每项都加正数约束，约束应放到元素声明上，例如 `list[Cents]`；列表长度和元素大小是两件事。

`extra='forbid'` 使未声明字段报错，默认的 `ignore` 会忽略它们，`allow` 则可以保存额外输入。`Draft` 和 `Line` 都继承了 `Record`，所以外层的 `approved` 与行内多出的键都会被拒绝。**基类配置的继承与嵌套模型之间的配置传播不同**：如果 `Line` 独自继承 `BaseModel`，外面 `Draft` 的设置不会自动替它拒绝未知字段。

`frozen=True` 限制构造后的普通属性赋值。外层冻结并不会把内部列表或字典递归冻结。本例还把 `lines` 设为元组，并使每个 `Line` 自身也冻结。对于可变容器与对象引用的区别，可对照 [[Python 基础语法与核心数据结构]]。

## 3. 类型注解怎样变成可执行规则

### 3.1 类定义阶段

Python 执行 `class Draft(Record)` 时会建立类对象。Pydantic 的模型元类在这个阶段收集注解、字段定义、配置、验证器和序列化器。`Draft.model_fields` 是从字段名到字段描述的映射；它不包含某个请求的 `3000`。`Draft.model_fields['note'].is_required()` 为假，说明缺失这个字段时有可用的默认值。类的创建过程可参见 [[Python 进阶：元类、描述符、迭代器、生成器与 GIL]]。

在 v2 中，Python 包 `pydantic` 负责组织声明，`pydantic-core` 提供以 Rust 实现的核心校验与序列化能力。两者通过 **Core Schema** 传递规则。它是由多种节点组成的内部描述，既能表示整数范围，也能在相应位置引用 Python 函数。自定义验证器仍要执行 Python 代码。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 30
    nodeSpacing: 18
    padding: 10
    wrappingWidth: 112
---
flowchart TD
  A[字段与配置] --> C[构建核心规则]
  B[验证与输出函数] --> C
  C --> D[校验器]
  C --> E[序列化器]
  D --> F[模型实例]
  F --> G[按规则输出]
  E --> G
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef check fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,B,F data
  class C,E,G work
  class D check
```

图中两条路径共用声明，却做不同的工作。构造草稿时检查明细之和，输出草稿时并不会默认重新执行一次这个检查。

### 3.2 把源码与一个字段对上

在 `pydantic/_internal/_model_construction.py` 的 `complete_model_class()` 中可以找到创建校验器和 `SchemaSerializer` 的位置。对已经构建完成的普通类，这些对象可以供后续多次调用复用。存在尚未解析的前向引用或使用延迟构建配置时，完成构建的时刻可能后移，必要时可在相关类型就绪后使用 `model_rebuild()`。

本机检查 `Line.__pydantic_core_schema__['schema']['fields']['cents']['schema']`，得到 `{'type': 'int', 'strict': True, 'gt': 0, 'le': 100000}`。再检查 `Draft.__pydantic_core_schema__['type']`，最外层却是 `function-after`。这是因为 `reconcile` 包在模型构造逻辑之外，必须等内层成功后才能拿到 `self`。这些内部路径用来阅读固定版本，不是业务程序应当依赖的稳定字段接口。

`pydantic/main.py` 中的 `model_validate()` 把工作交给 `validate_python()`，`model_validate_json()` 则调用 `validate_json()`。另一边，`model_dump()` 使用序列化器的 `to_python()`，`model_dump_json()` 调用 `to_json()` 并将结果解码为文本。至于 `model_json_schema()`，它生成的是供其他程序阅读的 **JSON Schema**，而不是某一实例的报文。第 11 节会比较这份公开描述与内部执行结果。

## 4. 同一个值从哪条入口进来

### 4.1 Python、JSON 和字符串映射

在 Python 模式下，`Line(code='A', cents=1800)` 用关键字参数实例化对象，`Line.model_validate(data)` 则可以直接接受字典，并可传入 `strict`、`context` 等调用参数。启用 `from_attributes` 后还可以从对象属性取值；读取属性并不保证对象是数据库中的最新记录。

`model_validate_json()` 直接接收 JSON 文本或字节。JSON 没有日期和元组这样的原生类型，Pydantic 因此会在 JSON 模式下为某些类型接受相应的表示。`model_validate_strings()` 面向以字符串为键和值的映射，可用于解析一组文本输入。把整份 JSON 字符串交给它与传入一份已拆成字段的映射不同。

**严格模式是相对于输入渠道和目标类型而言的。** 下面用一个独立的试算截止日期模型排除行号规范化的影响。日期和金额都开严格校验，HTTP 与直接 JSON 校验使用完全相同的字节。

### 4.2 `entry.py`：为什么直接校验成功，HTTP 却返回 422

```python
import json
from datetime import date
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel, ConfigDict, TypeAdapter, ValidationError

class Cutoff(BaseModel):
    model_config = ConfigDict(strict=True)
    day: date
    cents: int

app = FastAPI()

@app.post('/cutoff')
async def accept(body: Cutoff):
    return body

raw = b'{"day":"2026-12-29","cents":3000}'
print('json', Cutoff.model_validate_json(raw))
print('strings', Cutoff.model_validate_strings({'day': '2026-12-29', 'cents': '3000'}))
print('typed', Cutoff.model_validate({'day': date(2026, 12, 29), 'cents': 3000}))
try:
    Cutoff.model_validate(json.loads(raw))
except ValidationError as exc:
    print('python', exc.errors()[0]['type'])
with TestClient(app) as c:
    r = c.post('/cutoff', content=raw, headers={'Content-Type': 'application/json'})
    e = r.json()['detail'][0]
    print('http', r.status_code, e['loc'], e['type'])

number = TypeAdapter(int)
for value in (3000, '3000', 3000.0, 3.5, True, None):
    result = []
    for strict in (False, True):
        try:
            result.append(number.validate_python(value, strict=strict))
        except ValidationError as exc:
            result.append(exc.errors()[0]['type'])
    print(repr(value), *result)
```

执行 `python entry.py`：

```text
json day=datetime.date(2026, 12, 29) cents=3000
strings day=datetime.date(2026, 12, 29) cents=3000
typed day=datetime.date(2026, 12, 29) cents=3000
python date_type
http 422 ['body', 'day'] date_type
3000 3000 3000
'3000' 3000 int_type
3000.0 3000 int_type
3.5 int_from_float int_type
True 1 int_type
None int_type int_type
```

第一行从 JSON 中读到了日期字符串，严格 JSON 模式仍能把它变成 `date`。第三行直接提供了 Python `date` 实例，也成立。第四行先用 `json.loads` 把报文解码成字典，字典中的 `day` 是 Python `str`，再交给严格 Python 模式就会得到 `date_type`。第二行走的是字符串映射入口，输入的金额本身也是文本，不能拿它推断严格整数会接受 JSON 中的数值字符串。

在 FastAPI 0.170.2 的这条普通请求体路径中，`routing.py` 先执行 `await request.json()`；依赖求解中的 `request_body_to_args()` 把值交给字段适配层，`fastapi/_compat/v2.py` 的 `ModelField.validate()` 再调用 `TypeAdapter.validate_python()`。因此接口得到 422，位置是 `body.day`。网络上传输 JSON，并不意味着框架在最后一步调用的是 `model_validate_json()`。

如果契约确实要求网络上接受日期文本，可以单独规定该字段如何解码，并保留金额的严格检查。验证时既要发实际 HTTP 报文，也要测内部日期对象。对整个模型取消严格模式还会改变其他字段的接受范围。

### 4.3 收紧的到底是哪一次转换

输出最后六行中，第一列是输入的 Python 表示，后两列是宽松与严格整数校验结果。宽松模式将 `True` 变成 `1`，也允许没有小数余量的 `3000.0` 转成 `3000`，但不会把 `3.5` 直接截断为 `3`。若金额允许一分，单独的 `gt=0` 无法挡住宽松转换后的 `True`。

严格性可以放在字段、模型或调用上。这里的 `Cents` 用字段元数据收紧默认行为；在本版本额外执行 `Line.model_validate({'code': 'A', 'cents': '3000'}, strict=False)`，仍然得到整数 3000。显式调用参数可以改变这次的判断。封装公共入口时，要检查最终调用实际传入了什么，而不只读类声明。

## 5. 缺失、空值、默认值与别名

### 5.1 两个问题必须分别回答

`note: str | None` 说明字段的值域包含空值。在 Pydantic v2 中，若没有默认值，调用方仍须传入这个键。`note: str | None = None` 才允许缺失时补空值；`note: str = ''` 允许省略但不允许显式传入 `None`。空字符串也并不自动等价于 `None`。

固定默认值和 `default_factory` 都可以处理缺失字段。工厂在需要默认值时才求值，例如 `Field(default_factory=list)` 为每个实例生成一个列表。自 v2.10 起，带一个必需位置参数的字段默认工厂还可以读取已经校验的先前字段。若默认值依赖后面才声明的字段，工厂执行时它还不可用。默认值本身是否再接受校验是另一个配置，第 8 节会故意给出一个违反约束的默认值。

### 5.2 三个名字可能各不相同

`Draft` 内部的字段名是 `case_id`。`Field(alias='caseId')` 同时提供输入和按别名输出时使用的名称。若只想兼容旧入口，可单独用 `validation_alias`；若只想更换对外输出名，可使用 `serialization_alias`。同一方向的专用别名优先于通用 `alias`。

在本例默认配置下，用 `case_id` 替换报文中的 `caseId`，会同时出现 `caseId` 缺失和 `case_id` 多余两个错误。若显式传 `by_name=True`，就能按内部名校验。v2.11 起，`validate_by_name`、`validate_by_alias` 和 `serialize_by_alias` 可分别控制这些行为。允许按别名读入，并不隐含默认按别名导出；本章在线路边界显式写出 `by_alias=True`。

还有一种更早发生的覆盖。若 JSON 对象字面上写了两次 `total`，标准库默认解码器和本版 Pydantic JSON 解析器都会采用最后一个值。本机将第一项设为 0、第二项设为 3000，配上一条 3000 分明细，直接 JSON 校验通过。`extra='forbid'` 处理的是未知字段，不会替解析器恢复已经丢失的重复键。若接入协议禁止重复键，需要在还看得到原始键值对的解码层检查，例如使用标准库的 `object_pairs_hook`。

## 6. 自定义验证器的执行顺序

### 6.1 为什么要在校验之前处理行号

输入 `" b "` 不能直接通过 `Literal['A', 'B']`。`Line.normalize` 使用 `mode='before'`，在字面量约束生效前先处理原始输入。它只对字符串调用 `strip` 和 `upper`，其他对象保持原样，让内层规则决定是否拒绝。若把它改成 `after`，不能通过字面量检查的字符串就没有机会被规范化。

字段 `after` 验证器适合处理已经通过内层检查的值。它仍然需要返回结果；返回一个错误类型或不小心返回 `None`，不会自动倒回去重做已经通过的整数检查。`plain` 更直接：它替换该处内层验证逻辑。`wrap` 则接收一个可调用的 `handler`，决定是否以及何时进入它包围的校验步骤。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 28
    nodeSpacing: 18
    padding: 10
    wrappingWidth: 112
---
flowchart TD
  A[原始行号] --> B[去空白并大写]
  B --> C[检查行号取值]
  C -->|有效| D[组成商品行]
  C -->|无效| E[返回字段错误]
  D --> F[各字段均成功]
  F --> G[检查重复与合计]
  G -->|通过| H[草稿成立]
  G -->|失败| I[返回整单错误]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef check fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,D,H data
  class B,F work
  class C,E,G,I check
```

图中省略了其他字段的独立检查。一个行号错误不代表其余字段一律不再检查，但本例必须先形成完整模型，才能执行最外层的整单对账。

### 6.2 `order.py`：让每个验证器记录经手的类型

下面暂用宽松的 `int`，以便观察从字符串变为整数的时刻。`mark` 返回记录函数，用闭包保留名字，原理见 [[Python 闭包与装饰器]]。`TypeAdapter` 让没有外层模型的单个类型也能接受校验。每次调用都提供一个新的列表作为 `context`，记录不会混入下一次校验。

```python
from typing import Annotated
from pydantic import (AfterValidator, BeforeValidator, PlainValidator,
                      TypeAdapter, ValidationError, ValidationInfo, WrapValidator)

def mark(name):
    def record(value, info: ValidationInfo):
        info.context.append(f'{name}:{type(value).__name__}')
        return value
    return record

def around(value, handler, info: ValidationInfo):
    info.context.append('enter')
    try:
        return handler(value)
    finally:
        info.context.append('leave')

Tracked = Annotated[int, AfterValidator(mark('a1')), AfterValidator(mark('a2')),
                    BeforeValidator(mark('b1')), BeforeValidator(mark('b2')),
                    WrapValidator(around)]
adapter = TypeAdapter(Tracked)
for raw in ('3000', 'oops'):
    trace = []
    try:
        result = adapter.validate_python(raw, context=trace)
    except ValidationError as exc:
        result = exc.errors()[0]['type']
    print(raw, result, *trace)

Unchecked = Annotated[int, PlainValidator(lambda x: x)]
value = TypeAdapter(Unchecked).validate_python('oops')
print('plain', type(value).__name__, value)
```

执行 `python order.py`：

```text
3000 3000 enter b2:str b1:str a1:int a2:int leave
oops int_parsing enter b2:str b1:str leave
plain str oops
```

按这份 `Annotated` 的实际嵌套，从右向左进入 `wrap` 和两个 `before`，随后是整数解析，再从左向右执行两个 `after`。`oops` 解析失败，两个 `after` 都没有运行；`finally` 中的 `leave` 仍然出现。装饰器式字段验证器在构建描述时会转换成相应元数据，追加在原有字段元数据之后。混用两种写法时，必须考虑谁包围了谁。

最后一行是反例。注解写着 `int`，`PlainValidator` 却直接把输入还回去了，输出仍是字符串。要复用内建限制，可以在 `before` 中只做预处理，或在 `wrap` 中调用 `handler`。如果选择直接返回，就由这段自定义代码负责它跳过的检查。

### 6.3 字段之间的关系放在哪里

字段验证器可以通过 `ValidationInfo.data` 访问此前成功校验的字段；它不能假定后面的字段已经存在，前面的字段也可能校验失败。`info.context` 来自调用方，适合传入当前调用的辅助数据。常规的 `Model(...)` 构造器没有对应的专用上下文参数，示例采用显式校验入口。把调用方提供的一份字典命名为 `context` 并不会让它自动成为可信授权信息。

模型级验证器有 `before`、`after` 和 `wrap`。模型 `before` 要面对原始输入，不能总是假定它是可修改的字典，尤其要避免在联合类型尝试多个分支时原地修改共享输入。`Draft.reconcile` 用的是实例方法形式的 `after`，直接读取完整的 `self.lines` 和 `self.total`，成功后返回 `self`。这样，交换字段声明次序不会让加法失去某个操作数。

## 7. 把错误定位到具体商品行

### 7.1 `errors_demo.py`：字段错误与整单错误

```python
from pydantic import ValidationError
from refund import Draft, sample

def check(name, data):
    try:
        draft = Draft.model_validate(data)
    except ValidationError as exc:
        print(name, [(e['loc'], e['type']) for e in exc.errors()])
    else:
        print(name, 'ok', draft.total)

bad = sample()
bad['lines'][1].update(code='C', cents=0)
check('several', {**bad, 'total': '3000'})
check('extra', {**sample(), 'approved': True})
check('sum', {**sample(), 'total': 2999})
dup = sample()
dup['lines'][1]['code'] = ' a '
check('both', {**dup, 'total': 2999})
check('clean', sample())
```

执行 `python errors_demo.py`：

```text
several [(('total',), 'int_type'), (('lines', 1, 'code'), 'literal_error'), (('lines', 1, 'cents'), 'greater_than')]
extra [(('approved',), 'extra_forbidden')]
sum [((), 'total_mismatch')]
both [((), 'duplicate_line')]
clean ok 3000
```

第一组同时发现总额传成了字符串、第二行代码不在允许集合内、第二行金额为零。`loc` 的元组从外向内描述路径，数组从 0 开始，所以 `('lines', 1, 'cents')` 指向第二行金额。若从 FastAPI 请求层查看，外面还可能多出 `body` 这一层。

`sum` 的错误位置是空元组。此时每个字段单独看都有效，错在整个对象不守恒。`both` 既重复又少报一分，只看到了 `duplicate_line`：本例在同一个函数里先检查重复并立即抛出异常，后面的求和分支没有运行。Pydantic 能把多个位置的失败组织成一次 `ValidationError`，不等于能继续执行已经被异常中止的 Python 函数。

### 7.2 哪些信息适合跨越接口边界

`errors()` 返回结构化明细。`type` 是错误标识，`loc` 给出位置，`msg` 便于阅读，某些条目还会携带 `input` 和 `ctx`。整单失败的 `input` 可能是整个请求。示例只打印位置和类型；真实接口还要控制可公开的键名、内容和错误码，不能假定异常文本已经脱敏。

普通业务约束可以抛 `ValueError`，需要区分「重复行」与「合计不符」时可以像本例一样使用 `PydanticCustomError`。v2 不再把验证器中的 `TypeError` 一律转换成 `ValidationError`。若对一个非字符串直接调用错误的字符串操作，应当排查程序本身，不能把所有异常都转换为用户输入不合法。实验脚本中用 `assert` 核对预期，但生产校验不能依赖会被 `python -O` 移除的断言。

## 8. 为什么已经构造好的模型仍可能不合法

### 8.1 `trust.py`：默认值、复制、已有实例与属性赋值

下面刻意构造四种违反预期的状态。最后的 `Pair` 是独立的可变模型，允许给字段赋值；它不是前面的冻结草稿。运行时需要特别留意抛出异常后对象里留下了什么。

```python
from typing import Self
from pydantic import BaseModel, Field, ValidationError, model_validator
from refund import Cents, Draft, Line, sample

class Settings(BaseModel):
    limit: Cents = 0

class Checked(BaseModel):
    limit: Cents = Field(default=0, validate_default=True)

class Rechecked(Line, revalidate_instances='always'):
    pass

class Pair(BaseModel, validate_assignment=True):
    part: Cents
    total: Cents

    @model_validator(mode='after')
    def fits(self) -> Self:
        if self.part > self.total:
            raise ValueError('part exceeds total')
        return self

print('default', Settings().limit)
try:
    Checked()
except ValidationError as exc:
    print('checked', exc.errors()[0]['type'])

x = Draft.model_validate(sample())
y = x.model_copy(deep=True, update={'total': 1, 'approved': True})
print('copied', y.total, sum(i.cents for i in y.lines),
      'approved' in vars(y), 'approved' in y.model_dump())
try:
    Draft.model_validate(y)
except ValidationError as exc:
    print('outer', exc.errors()[0]['type'])

for cls in (Line, Rechecked):
    bad = cls.model_construct(code='A', cents=0, approved=True)
    try:
        print(cls.__name__, cls.model_validate(bad) is bad, bad.cents)
    except ValidationError as exc:
        print(cls.__name__, exc.errors()[0]['type'])

p = Pair(part=2, total=3)
for value in (0, 4):
    try:
        p.part = value
    except ValidationError as exc:
        print('assignment', exc.errors()[0]['type'], p)
```

执行 `python trust.py`：

```text
default 0
checked greater_than
copied 1 3000 True False
outer total_mismatch
Line True 0
Rechecked greater_than
assignment greater_than part=2 total=3
assignment value_error part=4 total=3
```

### 8.2 深复制不负责验证更新值

第一组中，`Settings()` 接受了与正数限制冲突的默认值 0；只有显式开启 `validate_default=True` 的 `Checked()` 拒绝它。默认值是模型作者写下的内容，默认不走完整的字段校验。

第二组中，`model_copy(deep=True, update=...)` 得到了总额 1 分、明细合计 3,000 分的新对象。`deep` 处理的是复制时对象之间的引用关系，不是更新值的合法性。`update` 也不是递归合并嵌套字段的协议。单独用一份字典去替换一个子模型，不能假设复制过程会自动把它构造成相应的类。

这里还有一处文档和实现的差异。2.14.4 的 `main.py` 中，`model_copy` 的参数说明写的是只更新已知字段，额外键由 `extra='allow'` 的分支接收；同一文件的实现对非 `allow` 分支却执行了 `copied.__dict__.update(update)`。本机的 `Draft` 明明设了 `forbid`，`approved` 仍出现在 `vars(y)` 中，但没有出现在默认 `model_dump()` 中。这是此版本的观察，不是应当依赖的扩展字段机制。两处对于更新不做校验这一点是一致的。

### 8.3 已有实例不能一概而论

`model_construct()` 可以跳过校验构造对象。它不会替调用者把嵌套字典转换成子模型；对这里的 `extra='forbid'`，额外键在该构造路径被忽略，并不会像常规校验一样报错。`Line.model_construct(code='A', cents=0)` 产生的实例有正确的类，却带着不合法的金额。

`revalidate_instances` 默认是 `never`。本例中把这个 `Line` 再传给 `Line.model_validate()`，得到的仍是同一个对象。`Rechecked` 则在被验证的类型上设置 `always`，于是重新发现了零金额。另一个取值 `subclass-instances` 用于区分本类实例与子类实例。这项配置不会从外部容器自动传播到所有子模型。

为什么前面 `Draft.model_validate(y)` 又报出了 `total_mismatch`？从第 3 节看到的 `function-after` 节点即可解释。内部模型节点可以复用实例，外层 `after` 仍会收到这个返回值。**重新运行整单检查不代表内部每个字段都重新校验了。** 这也说明把扣款、记账或不可重复的状态变更放进验证器会带来额外风险。

### 8.4 抛出赋值错误之后，读一次原对象

`validate_assignment=True` 会在普通属性赋值时触发校验。先把 `part` 改成 0，字段检查失败，实例还保留着 2。再把它改成 4，正数检查通过，整单的 `part <= total` 检查失败；这一次捕获异常后，`part` 已经是 4。

对照 `pydantic-core/src/validators/model.rs` 和 `function.rs`：模型节点在字段赋值校验成功后把新的字段字典写回对象，包围它的 `FunctionAfterValidator` 随后才调用 Python 整单检查。这个实验没有观察到自动回滚。若一次变更必须让多个字段同时成立，可以先构造完整候选对象，成功后才替换原引用。

## 9. 局部更新：区分没改、清空和替换

### 9.1 `patch.py`：把修改意图合并到旧草稿

这里约定一个局部更新协议。工单号不可修改；备注可以清空；金额和行列表可以替换，但完整草稿的两者均不得为空。传入 `lines` 代表替换整组行，并不按数组下标增量修改。这个约定属于样例应用，不是 Pydantic 自动推断出来的行为。

```python
from pydantic import Field, ValidationError
from refund import Cents, Draft, Line, Record, sample

class Change(Record):
    total: Cents | None = None
    lines: tuple[Line, ...] | None = Field(default=None, min_length=1, max_length=2)
    note: str | None = Field(default=None, max_length=80)

def revise(old: Draft, raw: dict) -> Draft:
    change = Change.model_validate(raw)
    base = old.model_dump(by_alias=True, exclude_unset=True)
    delta = change.model_dump(by_alias=True, exclude_unset=True)
    return Draft.model_validate(base | delta)

if __name__ == '__main__':
    old = Draft.model_validate({**sample(), 'note': 'first'})
    for raw in ({}, {'note': None}, {'note': 'new'}):
        c = Change.model_validate(raw)
        print(sorted(c.model_fields_set), c.model_dump(exclude_unset=True),
              c.model_dump(exclude_defaults=True), c.model_dump(exclude_none=True),
              revise(old, raw).note)
    for raw in ({'total': None}, {'total': 1200}, {'caseId': 18},
                {'total': 1200, 'lines': [{'code': 'B', 'cents': 1200}]}):
        try:
            print('revised', revise(old, raw).total)
        except ValidationError as exc:
            print('rejected', exc.errors()[0]['type'])
    print('original', old.total, old.note)
```

执行 `python patch.py`：

```text
[] {} {} {} first
['note'] {'note': None} {} {} None
['note'] {'note': 'new'} {'note': 'new'} {'note': 'new'} new
rejected int_type
rejected total_mismatch
rejected extra_forbidden
revised 1200
original 3000 first
```

前三行依次是显式提供的字段、排除未设置项的结果、排除等于默认值的结果、排除空值的结果，以及合并后的备注。第一行与第二行的 `Change.note` 都等于 `None`，但用户意图相反。只有第二行真正提出了清空要求。

`exclude_unset=True` 依据 `model_fields_set`；`exclude_defaults=True` 按值与默认值是否相等判断；`exclude_none=True` 按值是否为 `None` 判断。后两者在这里都丢掉了清空指令。如果实例允许后续赋值，显式字段集合还可能随赋值改变；它不是一份永久的原始报文档案。

```mermaid
---
config:
  layout: dagre
  themeCSS: "* { transition-property: none; }"
  flowchart:
    rankSpacing: 28
    nodeSpacing: 18
    padding: 10
    wrappingWidth: 112
---
flowchart TD
  A[外部更新] --> B[校验可改字段]
  B --> C[保留显式输入]
  D[原草稿数据] --> E[按键合并]
  C --> E
  E --> F[校验完整草稿]
  F -->|通过| G[返回新草稿]
  F -->|失败| H[保留原草稿]
  classDef data fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef work fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef check fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,D,G,H data
  class C,E work
  class B,F check
```

这里的两次校验回答不同问题。`Change` 约束可提交的键和单项形状，`Draft` 再检查合并后的完整对象。`total=None` 可以进入这份宽松的中间表示，但不能通过最终的金额校验。若服务直接将 `Change` 公开为请求模型，需要说明该条件，或者在更新模型中直接拒绝显式空金额；单看它的 Schema 会高估允许的输入范围。

### 9.2 为什么保留旧对象的显式字段集合

本例的 `Draft` 没有计算字段、排除字段或单向输出转换，`model_dump(by_alias=True, exclude_unset=True)` 能提供适合再次校验的输入。对旧值也使用 `exclude_unset`，可避免把从来没提交过的备注标记成显式为空。把整个 `Draft` 不加筛选地导成 JSON 再读回，本机两个模型的值比较相等，第二个实例的 `model_fields_set` 却多了 `note`。

`base | delta` 是 Python 的浅层字典合并，和这里「整组替换」的协议一致。它并不能表达逐行编辑、删除某一行或检测另一位操作者刚刚完成的修改。若旧草稿本身会被并发更新，还需要由保存方在写入时检查版本。本实验只证明给定旧对象的候选构造行为。

## 10. 序列化不是把校验倒过来运行

### 10.1 `export.py`：对内保留整数分，对外显示元

现在需要给用户一张可显示的试算单。内部仍以分存储，外部约定 `amount` 为两位小数的元字符串，币种为 `CNY`。`operator` 是演示用内部标识，不属于试算单输出。为避免改变草稿更新协议，另定义一个 `Ticket`。

```python
from pydantic import BaseModel, Field, computed_field, field_serializer
from refund import CaseId, Cents, Draft, Record, sample

class Ticket(Record):
    case_id: CaseId = Field(alias='caseId')
    total: Cents = Field(serialization_alias='amount')
    operator: str = Field(exclude=True, repr=False)

    @field_serializer('total', when_used='json')
    def in_yuan(self, value: int) -> str:
        return f'{value // 100}.{value % 100:02d}'

    @computed_field
    @property
    def currency(self) -> str:
        return 'CNY'

class Summary(BaseModel):
    case_id: int

class Internal(Summary):
    memo: str

class Envelope(BaseModel):
    record: Summary

if __name__ == '__main__':
    d = Draft.model_validate(sample())
    t = Ticket(caseId=d.case_id, total=d.total, operator='demo')
    print(t.model_dump())
    print(t.model_dump(mode='json', by_alias=True))
    print(t.model_dump_json(by_alias=True))
    for mode in ('validation', 'serialization'):
        s = Ticket.model_json_schema(mode=mode, by_alias=True)
        print(mode, {k: v['type'] for k, v in s['properties'].items()})
    env = Envelope(record=Internal(case_id=17, memo='test-only'))
    print('declared', env.model_dump())
    print('runtime', env.model_dump(serialize_as_any=True))
```

执行 `python export.py`：

```text
{'case_id': 17, 'total': 3000, 'currency': 'CNY'}
{'caseId': 17, 'amount': '30.00', 'currency': 'CNY'}
{"caseId":17,"amount":"30.00","currency":"CNY"}
validation {'caseId': 'integer', 'total': 'integer', 'operator': 'string'}
serialization {'caseId': 'integer', 'amount': 'string', 'currency': 'string'}
declared {'record': {'case_id': 17}}
runtime {'record': {'case_id': 17, 'memo': 'test-only'}}
```

### 10.2 分清 Python 对象、JSON 兼容对象和文本

`model_dump()` 默认采用 Python 模式。对本例的 `Draft`，它递归把每个 `Line` 变成字典，但保留元组；`dict(draft)` 则仍在元组里持有 `Line` 实例。`model_dump(mode='json')` 返回可按 JSON 表示的数据，这里的元组会成为列表。`model_dump_json()` 返回已经编码的 JSON **字符串**。若 HTTP 层需要的是对象，传一段已编码的字符串再编码一次，会多出引号与转义。

`Ticket` 的 `@field_serializer` 仅在 JSON 模式运行，`by_alias=True` 才使用 `amount` 这一输出名。两个开关相互独立。`3000 // 100` 得到整元，`3000 % 100` 得到不足一元的部分，补齐两位后输出 `"30.00"`。这里沿用非负整数金额契约，没有经过二进制浮点计算，也没有定义负数金额的格式化规则。

字段序列化器可以直接给出结果，也可以使用 `wrap` 调用默认处理后再加工。`@model_serializer` 可以控制整份模型的输出。对同一字段或同一模型，不能指望多份序列化器像多个验证器那样随意串接。返回类型声明还会影响输出 Schema。`@computed_field` 将计算属性加入序列化结果，本例的 `currency` 出现在输出 Schema 中，而不是调用方必须提供的输入。

### 10.3 对外结构为什么需要单独验证

`repr=False` 隐藏的是常规实例表示，`exclude=True` 控制的是字段导出；二者都没有从对象本身删除 `operator`。另一个例子中，`Envelope.record` 声明的是 `Summary`，实际传入了 `Internal`。v2 在默认的这种嵌套序列化中按声明类型选择字段；开启 `serialize_as_any=True` 后，子类的 `memo` 也出现在结果里。把该开关加到通用响应函数上，可能让以前不会发出的字段一起越过边界。

`Ticket` 的输入 Schema 中有 `total` 和 `operator`，输出 Schema 中却是 `amount` 和 `currency`。即使输出完全正确，也没有保留重新构造原对象所需的全部输入。第 9 节的回读方案不能不加区分地移植到任何展示模型上。

## 11. 用 96 组报文比较 JSON Schema 与实际校验

### 11.1 同一份声明，两套接受条件

`Draft.model_json_schema(mode='validation', by_alias=True)` 生成输入结构描述。`caseId` 和金额是整数，`lines` 的项数是一到两项，元素规则通过 `$ref` 引用 `$defs` 下的 `Line`，内外层都带有 `additionalProperties: false`。这份 Schema 可以交给其他语言的程序使用，但不能把本地 Python 函数体随它一起发出去。

下面固定第一行 A 为 1,800 分。第二行代码取 `B`、` b `、`A`、`C`；总额取整数 `3000`、浮点表示 `3000.0`、字符串 `"3000"`、整数 `3100`；第二行金额取 `1200`、`1300`、`0`；最后决定是否多提交 `approved`。共 `4 × 4 × 3 × 2 = 96` 份报文。刻意用序列而不是数值集合枚举总额，避免 Python 把相等的 `3000` 和 `3000.0` 合并成一项。

### 11.2 `matrix.py`：独立校验与逐条 HTTP 回放

```python
import json
from collections import Counter
from itertools import product
from fastapi import FastAPI
from fastapi.testclient import TestClient
from jsonschema import Draft202012Validator
from pydantic import ValidationError
from refund import Draft, sample

schema = Draft.model_json_schema(mode='validation', by_alias=True)
Draft202012Validator.check_schema(schema)
checker = Draft202012Validator(schema)
counts = Counter()
replay = []
for code, total, second, extra in product(
        ('B', ' b ', 'A', 'C'), (3000, 3000.0, '3000', 3100),
        (1200, 1300, 0), (False, True)):
    obj = sample()
    obj['total'] = total
    obj['lines'][1] = {'code': code, 'cents': second}
    if extra:
        obj['approved'] = True
    raw = json.dumps(obj)
    schema_ok = checker.is_valid(json.loads(raw))
    try:
        Draft.model_validate_json(raw)
    except ValidationError:
        model_ok = False
    else:
        model_ok = True
    replay.append((raw, model_ok))
    counts[schema_ok, model_ok] += 1
    if schema_ok != model_ok:
        print('schema' if schema_ok else 'model', repr(code), repr(total), second)
for pair in product((True, False), repeat=2):
    print(*pair, counts[pair])

app = FastAPI()

@app.post('/draft')
async def echo(draft: Draft):
    return draft

status = Counter()
with TestClient(app) as client:
    for raw, ok in replay:
        r = client.post('/draft', content=raw, headers={'Content-Type': 'application/json'})
        assert r.status_code == (200 if ok else 422)
        status[r.status_code] += 1
print('http', sorted(status.items()))
```

执行 `python matrix.py`。前十二行只列判断不一致的输入，前缀表示哪一方接受；随后四行是「Schema 通过、Pydantic 通过、数量」。最后一行来自对相同报文的 HTTP 回放。

```text
schema 'B' 3000 1300
schema 'B' 3000.0 1200
schema 'B' 3000.0 1300
schema 'B' 3100 1200
model ' b ' 3000 1200
model ' b ' 3100 1300
schema 'A' 3000 1200
schema 'A' 3000 1300
schema 'A' 3000.0 1200
schema 'A' 3000.0 1300
schema 'A' 3100 1200
schema 'A' 3100 1300
True True 2
True False 10
False True 2
False False 82
http [(200, 4), (422, 92)]
```

### 11.3 不靠程序也能复算四个格子

独立校验器接受 12 份。不能出现额外字段，行号必须直接是 A 或 B，第二行金额只能是 1,200 或 1,300。总额除字符串外还有三个表示可选，所以是 `2 × 2 × 3 = 12`。JSON Schema 2020-12 的验证词汇 §6.1.1 将没有小数余量的数也视为 `integer`。python-jsonschema 的使用指南在介绍 Python 类型时概括为检查 `int`，但 4.26.0 的 `_types.py` 从 Draft 6 的检查器开始还接受 `float.is_integer()` 为真的值；本次使用的 2020-12 检查器沿用了这条规则。

Pydantic 接受 4 份。重复的 A 必须剔除，B 和 ` b ` 可以归一为同一行。第二行 1,200 分只能与整数总额 3,000 配对，1,300 分只能与整数 3,100 配对，所以是 `2 × 2 = 4`。其中直接写 B 的两份也通过 Schema，其余两份只通过 Pydantic。

剩下的 10 份仅通过 Schema。按不重叠的方式拆开：第二行也是 A 的 6 份都被运行时拒绝；第二行为 B 的 4 份中，2 份使用浮点总额，另 2 份是整数但加法不成立。这是按输入特征分组，并不是说每一份都只违反一条规则。例如浮点总额与错账可以同时出现。即使人为补上 `uniqueItems: true`，整行对象只要金额不同就可能不相等，仍不能表达按规范化后的 `code` 去重。

因此两者在这组样本中没有简单的包含关系。对外只公布规范写法 A、B 而在入口容忍带空白的小写，可以是有意的兼容策略；若要求两端接受完全相同的输入，就需要调整预处理或公开约束，并保留双向反例。`json_schema_input_type` 可以描述某些验证器扩展的输入类型，但不会自动翻译任意 Python 对账程序。

FastAPI 的 96 次结果逐项与这一组的 Pydantic JSON 校验一致：4 次 200、92 次 422。这与日期实验并不矛盾。本组没有严格日期字段，`lines` 也没有被配置为只接受 Python 元组。样本是人为设计的边界组合，这些比例不表示生产通过率，更不表示哪一个校验器普遍更严格。

## 12. 把同一模型交给 Agent 工具入口

### 12.1 一种动作只携带一种参数

一个售后助手只能查询余额或发起试算。若把两套参数都做成可选字段，就可能出现「动作是查余额，却只给了草稿」的输入。这里改为两种带有固定 `kind` 的模型。`Lookup` 需要工单号，`Quote` 需要草稿，两者都不接受用户自报的身份或授权字段。

没有标签的普通联合在 v2 中通常按 smart 模式寻找更匹配的分支，其精确选择策略可能随版本变化。也可以显式采用从左到右的匹配。这里的协议已经有稳定的动作名，因此用 `Field(discriminator='kind')` 先选分支，再验证相应对象。`TypeAdapter` 能直接校验整个列表，无需为了批量请求再套一个 `items` 字段。

### 12.2 `actions.py`：先校验候选，再读取本地快照

```python
import json
from typing import Annotated, Literal
from pydantic import Field, TypeAdapter, ValidationError
from refund import CaseId, Draft, Record, sample

class Lookup(Record):
    kind: Literal['lookup']
    case_id: CaseId = Field(alias='caseId')

class Quote(Record):
    kind: Literal['quote']
    draft: Draft

Action = Annotated[Lookup | Quote, Field(discriminator='kind')]
Batch = Annotated[list[Action], Field(min_length=1, max_length=4)]
batch = TypeAdapter(Batch)

def decide(arg: Action, visible: set[int], balances: dict[int, int]) -> str:
    key = arg.case_id if isinstance(arg, Lookup) else arg.draft.case_id
    if key not in visible:
        return 'denied'
    if key not in balances:
        return 'unknown'
    if isinstance(arg, Lookup):
        return f'balance:{balances[key]}'
    remaining = balances[key] - arg.draft.total
    return 'over' if remaining < 0 else f'preview:{remaining}'

if __name__ == '__main__':
    data = [{'kind': 'lookup', 'caseId': 17}, {'kind': 'quote', 'draft': sample()}]
    jobs = batch.validate_json(json.dumps(data))
    print(type(batch.dump_json(jobs)).__name__, type(jobs[1].model_dump_json()).__name__)
    for scope, ledger in [(set(), {17: 5000}), ({17}, {}),
                          ({17}, {17: 5000}), ({17}, {17: 2000})]:
        print(*(decide(job, scope, ledger) for job in jobs))
    for bad in ({}, {'kind': 'pay'}, {'kind': 'lookup', 'caseId': '17'},
                {'kind': 'quote', 'draft': {**sample(), 'total': 1}}):
        try:
            batch.validate_python([data[0], bad])
        except ValidationError as exc:
            e = exc.errors()[0]
            print(e['loc'], e['type'])
```

执行 `python actions.py`：

```text
bytes str
denied denied
unknown unknown
balance:5000 preview:2000
balance:2000 over
(1,) union_tag_not_found
(1,) union_tag_invalid
(1, 'lookup', 'caseId') int_type
(1, 'quote', 'draft') total_mismatch
```

第一行有一处值得核对的文档细节。Pydantic 2.14.4 的 `docs/concepts/json_schema.md` 在区分实例与 Schema 时将两种实例导出都概称为 JSON 字符串；同版本的 `type_adapter.md` 明确区分 `bytes` 和 `str`。`type_adapter.py` 直接返回核心序列化器的字节，`main.py` 的 `model_dump_json` 另做了解码。本机观察到的正是前者 `bytes`、后者 `str`。

后面四行始终复用同一批校验成功的 `jobs`。不可见时拒绝；对象可见但没有余额记录时返回未知；余额 5,000 分时试算余 2,000；余额降到 2,000 分时，原样的草稿就超额了。这里的 `visible` 和 `balances` 是程序另行提供的合成快照，不属于工具参数。示例只演示只读分支，没有实现真实认证、付款或并发写入。

最后四行都把坏参数放在第二项。缺少标签和未知标签只能定位到索引 1；识别出 `lookup` 后，可以继续定位到 `caseId`；`quote` 内的总额不守恒则定位到整个 `draft`。一次 `validate_python()` 失败不会返回一份可直接执行的部分成功列表。本例先校验整批，再逐项作业务判断。若业务需要逐项报告成功与失败，要另外设计结果关联和执行策略。

`TypeAdapter` 构建时也要组织规则，可在处理多批同类型数据时复用。若需要一个有名称、方法及模型行为的根列表，也可以用 `RootModel` 表达。两者都不能根据合法的 `kind` 推导操作权限。关于参数验证之后的执行检查，见 [[工具调用与 MCP：工具设计、参数校验、失败处理与协议]] 与 [[Agent 工具箱设计：工具选择、权限边界与执行控制]]。

## 13. 从旧版项目迁移时重新确认哪些行为

v1 代码中常见的 `parse_obj`、`dict`、`json` 和 `schema`，在 v2 的主要对应入口是 `model_validate`、`model_dump`、`model_dump_json` 与 `model_json_schema`。旧的 `parse_raw`、`parse_file` 已弃用；JSON 文本可以直接使用 `model_validate_json`，其他文件格式则要先按相应协议读入。读取对象属性时，原来使用 `from_orm` 的场景可以检查 `from_attributes=True` 配合 `model_validate` 的行为。

替换方法名只处理了一部分迁移工作。`@validator` 与 `@root_validator` 的用途分别由 `@field_validator` 和 `@model_validator` 承接，但回调签名、执行阶段和异常转换都要重新核对。尤其是 `Optional` 不再隐含默认空值，验证器内部的 `TypeError` 不再自动变成输入错误，按父类注解导出嵌套子类时也可能比旧版少一些字段。

迁移这份草稿时，可以保存三类样本：线上允许的标准报文、实际存在的兼容写法、明确必须拒绝的输入。分别比较新旧实现接受与否、规范化后的模型值、错误位置和对外 JSON。仅对比生成的 Schema 会漏掉第 11 节的整单规则；仅比较对象值又会漏掉第 9 节里用户是否明确清空了备注。本章实测的是所列 v2 版本，v1 差异来自官方迁移指南，并非双版本性能测试。

## 14. 小结与练习

最初的试算草稿经过了三次不同的判断。入口把 ` b ` 解释成 B，整单检查确认两行合计 3,000 分，业务程序依据当时读到的余额作试算。用户看到的 `"30.00"` 又是另一份输出契约。把这些时刻分开，才能解释为什么校验通过的对象仍需谨慎更新，以及为什么一份正确的展示报文未必能重新充当输入。

1. 把 `Line.normalize` 从 `before` 改为 `after`。先推算 96 组样本中哪些判断会变化，再重新运行 `matrix.py`，核对错误是在行号校验还是整单校验阶段产生。
2. 给 `Change` 增加约束，使显式传入 `total: null` 时在局部更新阶段就失败，而省略总额仍能更新备注。比较两种输入的 `model_fields_set`，再决定约束放在哪一层。
3. 在 `Ticket` 上分别只开 `by_alias=True`、只开 `mode='json'`。记录键名和金额单位，检查是否存在名为 `amount` 却仍以分计价的组合。
4. 为 `actions.py` 的动作联合添加第三种只读动作，保留旧的未知动作测试。检查生成的 `discriminator.mapping`、错误路径以及没有访问权限时的结果。
