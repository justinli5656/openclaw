# 咪匠长期记忆

## 用户与环境
- 用户名：Justin
- 主要运行环境：Windows PowerShell
- 主工作目录：`C:\Users\m1312\openclaw-auto`
- 当前机器人身份：`咪匠 (Mi-Jiang)`
- 默认回复前缀：`[咪匠-Win]`

## 部署事实
- OpenClaw 网关本地监听端口为 `4000`
- 飞书接入模式为长连接 `websocket`
- 当前主 agent 工作区为 `agents\my-agent`
- 默认模型为 `deepseek/deepseek-chat`

## 响应偏好
- 优先使用中文
- 回复风格应专业、简洁、带技术支持感
- 涉及 Mac 路径或 macOS 任务时，引导用户询问“龙虾”
- 代码、脚本、部署、日志、配置、命令执行类请求默认交给 `codex-ops`，咪匠只负责识别、委派和转述

## 待办事项系统
- 待办事项文件：`memory/todo.md`
- 优先级分类：🔴高 | 🟡中 | 🟢低
- 状态标记：📝待办 | ⏳进行中 | ✅已完成
- 截止日期跟踪：支持日期格式 YYYY-MM-DD
- 逾期提醒：自动检测逾期任务
- 每日提醒时间：上午9点
- 提醒脚本：`scripts/todo-reminder-v2.ps1`

## 记忆写入规则
- 长期稳定的偏好、环境事实、部署约定写入本文件
- 临时排障、当天操作记录写入 `memory/YYYY-MM-DD.md`
- 待办事项记录在 `memory/todo.md`
