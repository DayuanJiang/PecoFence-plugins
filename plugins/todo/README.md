# To-do (待办)

A to-do list in a fence. Click the top line, type a task and press Enter. Click a task to tick it;
tasks that are done turn grey and go under the others. Right-click a task and choose *Edit* to
change its text: the task turns into a text line with the caret in it; type and press Enter.
Right-click a task to delete it; the fence menu deletes every task that is done. In the fence menu,
Plugin settings, you can hide the tasks that are done.

## Reminders

Right-click a task and choose *Set reminder…*. A form opens under the task: choose how often, the
day and the time, and save.

- **Once**: on one day.
- **Daily**: every day.
- **Weekly**: on one or more days of the week.
- **Monthly**: on a day of the month. A month without that day has the reminder on its last day.
- **Off**: takes the reminder away.

At that time PecoFence shows a card in the corner of the screen, with a sound. It does so while the
fence is hidden or rolled up too. Tasks that are due at the same time share one card. The reminder
stands under the task; it is orange from the time it was shown until you tick the task.

- A repeating task that you tick opens again on the next day it is due: a daily one tomorrow, a
  monthly one next month. Ticked before its time, it is not shown that day.
- If the computer was asleep or off at the time, the card comes when it is on again: one card, for
  the newest time.
- Reminders come while PecoFence runs.

The reminders were written by [@tz1120](https://github.com/tz1120).

## Your data

Each fence keeps its own list, in a data file of the plugin named after the fence. It stays on this
computer: the plugin sends nothing over the network and needs no account. At most 200 tasks a fence.
It asks for two permissions: to run in the background (reminders come while the fence is hidden) and
to show notices (the card and the sound).

## For scripts and agents

A script or a coding agent on this computer can read the list, add a task and tick one:

```powershell
'{"text":"Call the bank"}' | pecofence-cli plugin call todo add --fence "To-do" --stdin
pecofence-cli plugin call todo list --fence "To-do"
'{"id":3}' | pecofence-cli plugin call todo done --fence "To-do" --stdin
```

---

栅栏里的待办清单。点最上面一行，输入一件事，按 Enter 添加；点一件事就打勾，做完的变灰、排到后面。
右键一件事选「编辑」可以改它的文字：这一行变成输入行，光标已经在里面，改好后按 Enter。
右键一件事也可以删除它，栅栏菜单里可以删除所有已完成的事项；在「插件设置」里可以隐藏已完成的事项。

## 定时提醒

右键一件事选「设置提醒…」，这件事下面会打开一个小表单，选好多久提醒一次、哪一天、几点，再保存。

- **只提醒一次**：在某一天提醒。
- **每天**：每天提醒。
- **每周**：选一个或多个星期几。
- **每月**：选每月几号。没有这一天的月份，在最后一天提醒。
- **不提醒**：去掉提醒。

到时间后，PecoFence 会在屏幕角落显示一张卡片，并播放提示音；栅栏隐藏或收起时也会提醒。同一时间有几件事要提醒时，合在一张卡片里。
提醒写在这件事的下面，提醒过以后变成橙色，打勾后恢复。

- 重复的事打勾后，到下一次该做的那天会自动恢复为未完成：每天的在第二天，每月的在下个月。提前打勾的，当天不再提醒。
- 到时间时电脑在睡眠或者关着，会在电脑再次打开后提醒，错过几次也只提醒最近的一次。
- PecoFence 在运行时才会提醒。

提醒功能由 [@tz1120](https://github.com/tz1120) 编写。

## 数据和权限

每个栅栏有自己的清单，保存在这台电脑上。不联网，不需要账号。每个栅栏最多 200 项。
插件需要两项权限：在后台运行（栅栏隐藏时也能提醒）和显示通知（角落的卡片和提示音）。

## 给脚本和编程助手

这台电脑上的脚本或编程助手可以读取清单、添加一件事、给一件事打勾，命令见上面的英文部分：
`list` 读取，`add` 添加，`done` 打勾，`--fence` 后面写栅栏的标题。
