---
uid:                    # 留空，由 Agent 分配（YYYY-MM-DD-NNNN）
title: "<% tp.file.title %>"
type: moc
domain: 库务
stack:                  # 索引页填所属技术栈族：前端 | 后端 | 架构与基础设施 | AI-Agent | 通用工程
topic: 库务/MOC
status: growing         # MOC 页由 Agent 维护刷新
created: "<% tp.date.now('YYYY-MM-DD') %>"
updated: "<% tp.date.now('YYYY-MM-DD') %>"
source: []
related: []
tags:
  - domain/<domain>      # 占位，由 Agent 按 domain 字段填入实际值
  - stack/<stack>        # 占位，由 Agent 按 stack 字段填入实际值
  - type/<type>          # 占位，由 Agent 按 type 字段填入实际值
  - status/<status>      # 占位，由 Agent 按 status 字段填入实际值
---

# <% tp.file.title %>

> 当前理解：
> 仍在重构：
> 上次重构于 <% tp.date.now('YYYY-MM-DD') %>。

## 这个页面是什么

索引入口。本页由 Agent 生成与刷新，人不需要手动维护。

## 刷新触发条件

- 新增笔记累计达 5 篇
- 目录结构发生变化
- 距本页 `updated` 超过 30 天

## 当前收录

## 待处理
