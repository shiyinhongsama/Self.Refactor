---
uid: 2026-12-07-0008
title: AI-Agent
type: moc
domain: 库务
stack: AI-Agent
topic: 库务/MOC
status: growing
created: 2026-12-07
updated: 2026-12-27
source: []
related:
  - "[[总览]]"
tags:
  - domain/库务
  - stack/AI-Agent
  - type/moc
  - status/growing
---

# AI-Agent

> 当前理解：AI-Agent 方向从模型调用协议起步，`LLM基础/` 下已收录第一篇专题《大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费》，覆盖三套协议族（OpenAI Chat Completions 与 Responses、Anthropic Messages、DeepSeek 兼容接口）的边界、非流式往返与消息角色、请求参数按身份 / 采样 / 长度与输出形态 / 推理与工具 / 服务与缓存五组分类、token 与 BPE 分词（本机 tiktoken 实测中英文与代码的 token 密度、编码代际差异、`encoding_for_model` 对新模型名的 KeyError）、SSE 流式帧格式与客户端解析要点（中断、错误帧、usage 帧、工具调用分片、Anthropic 语义事件、Java HttpClient 实现）、函数调用五步循环与 strict 模式规则、并行调用、工具定义的 token 成本与延迟加载、失败处理与循环上限、上下文窗口包含输入输出与推理 token 且无状态 API 让累计输入平方增长、四类 token 与 OpenAI / DeepSeek 价目表、提示缓存的前缀匹配与放置策略、错误与重试边界、Chat Completions 与 Responses 对照、三家协议对照、客户端实现清单。阶段三「AI 能力」六条 P0 的第一条已覆盖，Prompt 工程、Tool Calling 与 MCP、上下文组织、RAG、边界确认仍待补。
> 仍在重构：本页随笔记增加与理解变化重写，不追求一次定稿。
> 上次重构于 2026-12-27。

## 这个页面是什么

`AI-Agent/` 目录的索引入口。本页由 Agent 生成与刷新，人不需要手动维护。

## 主要技术栈

llm、prompt-engineering、rag、langchain、langchain4j、langgraph、mcp、openai、agent。具体技术栈写在笔记的 `stack` 字段，不进目录名。

## 刷新触发条件

- `AI-Agent/` 下新增笔记累计达 5 篇
- `AI-Agent/` 的目录结构发生变化
- 距本页 `updated` 超过 30 天

## 当前收录

### llm / API 调用

- [[大语言模型 API：请求参数、流式输出、函数调用、上下文窗口与计费]] —— 三套协议族与版本坐标、非流式往返与五种消息角色、请求参数五组分类（采样、长度与输出形态、推理与结构化输出、工具、服务与缓存）、token 与 BPE 分词及本机 tiktoken 实测、SSE 流式帧格式与客户端解析（中断、错误帧、usage 帧、工具调用分片、Anthropic 语义事件、Java 实现）、函数调用五步循环、strict 模式、并行调用、工具定义的 token 成本与延迟加载、失败处理与循环上限、上下文窗口与无状态平方增长、compaction、四类 token 与 OpenAI / DeepSeek 价目表、推理 token 成本、提示缓存的前缀匹配与放置策略、错误与重试边界、Chat Completions 与 Responses 对照、三家协议对照、客户端实现清单、常见误解、小结与练习。

## 待处理

（暂无。Agent 刷新时列出孤儿笔记、失效链接、`stale` 笔记。）

## 回到全局

[[总览]]
