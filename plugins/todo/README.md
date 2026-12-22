# To-do 待办

A to-do list in a fence. Click the top line, type a task and press Enter. Click a task to tick it;
tasks that are done turn grey and go under the others. Right-click a task and choose *Edit* to
change its text: the task turns into a text line with the caret in it (PecoFence 0.5.7; on an
older PecoFence click the line first), type and press Enter. Right-click a
task to delete it; the fence menu deletes every task that is done. In the fence menu, Plugin settings, you can hide the tasks
that are done.

## Reminders

Right-click a task and choose *Set reminder…* to pick a schedule and a time (HH:MM):

- **Off**: no reminder.
- **Daily**: every day at that time.
- **Weekly**: choose one or more weekdays, at that time.
- **Monthly**: choose a day of the month (1–31); months without that day are skipped.
- **One day**: a single date (YYYY-MM-DD) at that time.

When the time comes, PecoFence shows a corner card with a sound. Reminders keep working while the
fence is hidden, and each occurrence notifies once. A repeating task you have ticked off becomes
open again on its next day. The schedule is shown next to the task text, and its details in the
row's tooltip.

Each fence keeps its own list, in a data file of the plugin named after the fence. It stays on this
computer: the plugin sends nothing over the network and needs no account. At most 200 tasks a fence.
It asks for background running (so reminders fire when the fence is hidden) and notifications (the
corner card and sound).

From PecoFence 0.5.7 on, a script or a coding agent on this computer can read the list, add a task
and tick one:

```powershell
'{"text":"Call the bank"}' | pecofence-cli plugin call todo add --fence "To-do" --stdin
pecofence-cli plugin call todo list --fence "To-do"
'{"id":3}' | pecofence-cli plugin call todo done --fence "To-do" --stdin
```

---

栅栏里的待办清单。点最上面一行，输入一件事，按 Enter 添加；点一件事就打勾，做完的变灰、排到后面。
右键一件事选「编辑」可以改它的文字：这一行变成输入行，光标已经在里面（PecoFence 0.5.7；更早的版本要先点一下这一行），改好后按 Enter。
右键一件事也可以删除它，栅栏菜单里可以删除所有已完成的事项；在「插件设置」里可以隐藏已完成的事项。

## 定时提醒

右键一件事选「设置提醒…」，选择重复方式和提醒时间（HH:MM）：

- **不提醒**：关闭提醒。
- **每日**：每天这个时间提醒。
- **每周**：选一个或多个星期几，到点提醒。
- **每月**：选一个月中的几号（1–31）；没有这一天的月份自动跳过。
- **指定日**：只在某一天（YYYY-MM-DD）的这个时间提醒。

到时间后，PecoFence 会弹出角落提醒卡片并播放提示音；即使栅栏隐藏也会照常提醒，同一轮只提醒一次。
周期性任务打勾完成后，到了下一天会自动恢复为未完成。任务文字后会显示简短的提醒规则，鼠标悬停可看完整说明。

每个栅栏有自己的清单，保存在这台电脑上。不联网，不需要账号。每个栅栏最多 200 项。
插件需要「后台运行」（栅栏隐藏时也能提醒）与「通知」（角落提示卡片和声音）两项权限。

从 PecoFence 0.5.7 起，这台电脑上的脚本或编程助手可以读取清单、添加一件事、给一件事打勾，命令见上面的英文部分：
`list` 读取，`add` 添加，`done` 打勾，`--fence` 后面写栅栏的标题。