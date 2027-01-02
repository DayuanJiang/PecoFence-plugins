# Click To-do / 点选待办

A simple local to-do list for a PecoFence fence. Only the checkbox completes a task. Double-click
the task itself to edit its text. Reminders remain available from the task's right-click menu.
The interface and this README are available in English and Simplified Chinese.

This is an independent derivative of the official
[`todo`](https://github.com/DayuanJiang/PecoFence-plugins/tree/main/plugins/todo) plugin. It is not
published or endorsed by the original author. Its upstream origin is `plugins/todo` at commit
`a9140b67936fdabef675b5e5b58fd04ecea2f929`, under Apache License 2.0. The
[standalone source repository](https://github.com/chenjh06/pecofence-click-todo) keeps the
license, attribution, and modification record in `LICENSE` and `NOTICE`. Those files are outside
this store folder; in the plugin store, the PecoFence-plugins root license applies.

## Use

- Click the top line, type a task, and press Enter.
- Click the checkbox to complete or reopen a task. Clicking the task text does not change its
  completion state.
- Double-click a task, or choose **Edit** from its right-click menu, to change its text. Enter
  saves; an empty edit keeps the old text.
- Right-click a task to set a reminder or delete it. The fence menu deletes every completed task.
- Plugin settings can hide completed tasks.

## Reminders

Right-click a task and choose **Set reminder…**. A form opens under the task: choose a one-time,
daily, weekly, or monthly reminder, then save.

- A repeating task that is completed opens again on its next due day.
- A reminder missed while the computer was off or asleep is shown when PecoFence runs again.
- Due tasks at the same time share one notification card.

The reminder feature was written by [@tz1120](https://github.com/tz1120) in the upstream `todo`
plugin and is preserved here with attribution.

## Your data

Each fence keeps its own list in a plugin-scoped data file named after the fence. The plugin sends
nothing over the network and needs no account. Each fence holds at most 200 tasks.

It asks for two permissions: to run in the background so reminders still work while the fence is
hidden, and to show notices for reminder cards and sounds.

This plugin uses its own plugin ID, so it does not read or change the data, settings, or tasks of
the official `todo` plugin.

## For scripts and agents

PecoFence 0.5.7 and later can call the same task methods as the upstream plugin:

```powershell
'{"text":"Call the bank"}' | pecofence-cli plugin call click-todo add --fence "To-do" --stdin
pecofence-cli plugin call click-todo list --fence "To-do"
'{"id":1}' | pecofence-cli plugin call click-todo done --fence "To-do" --stdin
```

---

栅栏里的本地待办清单。只有复选框会改变完成状态；双击待办正文即可编辑文字，提醒仍从右键菜单设置。界面和本说明均提供英语与简体中文版本。

这是官方 [`todo`](https://github.com/DayuanJiang/PecoFence-plugins/tree/main/plugins/todo)
插件的独立衍生版本，不是原作者发布或背书的版本。原始版本是提交
`a9140b67936fdabef675b5e5b58fd04ecea2f929` 中的 `plugins/todo`，采用 Apache-2.0 许可证。
[独立源码仓库](https://github.com/chenjh06/pecofence-click-todo)用 `LICENSE` 与 `NOTICE`
保存许可证、署名和修改记录；插件商店只允许白名单文件，所以商店包不含这两个文件，适用
PecoFence-plugins 仓库根目录的许可证。

## 使用

- 点击最上面一行，输入待办后按 Enter 添加。
- 只有点击复选框才会完成或重新打开待办；点击待办文字不会改变完成状态。
- 双击待办，或在右键菜单选择「编辑」，即可修改文字。按 Enter 保存；留空会保留原文字。
- 右键待办可以设置提醒或删除；栅栏菜单可以删除所有已完成事项。
- 可在插件设置中隐藏已完成事项。

## 定时提醒

右键待办选择「设置提醒…」，在待办下方的小表单中选择只提醒一次、每天、每周或每月，然后保存。

- 重复待办打勾后，会在下一次到期日自动重新打开。
- 电脑关机或睡眠期间错过的提醒，会在 PecoFence 再次运行时显示。
- 同一时间到期的多个待办共用一张提醒卡片。

提醒功能由 [@tz1120](https://github.com/tz1120) 在官方 `todo` 插件中编写，本衍生版本保留其署名。

## 数据和权限

每个栅栏各自保存清单，数据文件按插件 ID 和栅栏隔离。插件不联网、不需要账号，每个栅栏最多
200 项。插件申请两项权限：在后台运行，以便栅栏隐藏时仍能提醒；显示通知，以展示提醒卡片并播放提示音。

本插件使用独立插件 ID，不会读取或修改官方 `todo` 插件的任务、设置或数据。

## 给脚本和编程助手

PecoFence 0.5.7 及以上版本提供与上游插件相同的三个任务方法：

```powershell
'{"text":"Call the bank"}' | pecofence-cli plugin call click-todo add --fence "To-do" --stdin
pecofence-cli plugin call click-todo list --fence "To-do"
'{"id":1}' | pecofence-cli plugin call click-todo done --fence "To-do" --stdin
```
