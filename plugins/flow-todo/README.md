# Peco Flow Todo / 流式待办

A web-layer to-do fence with priority, preset tags, due dates, repeat rules, tiered reminders, subtasks, Markdown notes, templates, and dropped/pasted images. Runs in PecoFence's WebView2. All task data is stored locally in `pf.data` (`flow-todo.json`); nothing is sent to the network.

网页层（`web`）待办栅栏：优先级、预设标签、截止日期、循环规则、分级提醒、子待办、Markdown 备注、待办模板以及拖入图片。运行在 PecoFence 的 WebView2 中，数据仅存在本地 `pf.data`（`flow-todo.json`），**不联网**。

## Features / 功能

- **Level-1 (root) task statistics**: overall progress (`done/total` and rolled-up fence caption), overdue daily summary, auto-archive, and history counts all track root tasks only. Subtask changes only update their parent task's progress bar and subtask badge.
- **Favourite star**: click the star on a row (or from the **⋯** menu) to pin important tasks to the top in every sort order.
- **Priority**: `none` / `low` / `med` / `high` colour-coded badges.
- **Due date & repeat rules**: due date and optional `HH:MM` time, plus repeating rules (daily, weekly on chosen weekdays, monthly on a chosen day, yearly on a chosen month/day, or every N days / N hours) with end conditions (never / after N times / on a date / whichever first). Cycle count is shown on repeat badges and hover cards.
- **Tiered reminders**: due soon, due now, and overdue notifications with optional sound, per-task lead-time/overdue overrides, and 10-minute snooze from the row flag.
- **Subtasks & cross-level drag**: drag the left grip onto the top/bottom edge of a row to reorder, onto the middle of a root task to nest as a subtask, or onto a parent's top/bottom edge or the empty list area to promote a subtask back to root.
- **Preset tags & grouping**: choose from the built-in preset tags in the tag menu, filter by tag pill or `#tag` search, group by tag/priority/due, and rename or delete existing tags in the **Manage tags** panel.
- **Markdown notes**: double-click a task title or click its note button to edit Markdown notes with preview.
- **Images**: drag image files onto the fence (`pf.drop.read` up to 1 MB stored as compressed data URLs; larger files saved via `pf.drop.save`). Unused `file:` references are cleaned up after deletion.
- **Toolbar & panels**: two fixed-width cycling view filters (**All / Today / Week** and **All / Open / Done**), **Sort** (manual / priority / due / created), **Group** (none / tag / priority / due), **Filter**, **History** (with Export / Import JSON backup and auto-archive), **Templates** (preset and custom subtask checklists), **Multi-select** (`Ctrl+Click` / `Cmd+Click` batch Done / Undone / Delete), **Undo delete** (5-second toast), and **bulk multi-line paste** in the add box.

## Editing & Shortcuts / 编辑与快捷键

- **Click** a task title to rename inline; **double-click** to open the Markdown note editor; **click empty row space** to expand/collapse subtasks (when the task has subtasks) or toggle completion (when it has none).
- **Shortcuts**: `j/k` or `↑/↓` navigate, `Space` toggle done, `e`/`Enter` rename, `n` note, `s` favourite, `d` due date, `t` tags, `←/→` collapse/expand subtasks, `Shift+Enter`/`+` add subtask, `/` filter, `a` add, `Del`/`Backspace` delete.
- **Command**: `quick-add` (`Alt+Shift+T`) focuses the add box.

## Permissions / 权限

| Permission | Why |
| --- | --- |
| `notify` | Windows notifications for due soon / due now / overdue / snoozed tasks. |
| `background` | Keeps the reminder timer running while the fence is rolled up. |
| `drop: files` | Drag image files onto the fence to attach them. |
| `commands` | Registers the `quick-add` shortcut (`Alt+Shift+T`). |

**Data sent out**: none. No `network` permission, no `clipboard` permission, and no HTTP calls.

## Settings / 设置 (16)

All 16 settings declared in `plugin.json`:

1. `groupBy` — Default grouping (`none` / `tag` / `priority` / `due`)
2. `sortBy` — Default sorting (`manual` / `priority` / `due` / `created`)
3. `hideDone` — Hide completed tasks
4. `dueStyle` — Due date display (`off` / `rel` / `md`)
5. `showImages` — Show image badges and thumbnails
6. `showProgress` — Show progress bar and percentage badge
7. `showCaption` — Show progress in the rolled-up fence caption
8. `defaultPriority` — Default priority for new tasks (`none` / `low` / `med` / `high`)
9. `defaultRepeat` — Default repeat rule for new tasks (`none` / `daily` / `weekly` / `monthly` / `yearly` / `custom`)
10. `remindBefore` — Default lead time before due (`off` / `0` / `5` / `15` / `60` / `1440` min)
11. `doneLink` — Parent-child completion link (`off` / `auto`)
12. `confirmDelete` — Two-step delete confirmation
13. `notifySound` — Play sound on notifications
14. `overdue` — Overdue repeat interval (`off` / `1` / `6` / `24` hours)
15. `popupTheme` — UI theme (`auto` / `dark` / `light`; `auto` inverts the host wallpaper tone for high contrast)
16. `doneSort` — Completed task position & order (`keep` / `bottom` / `bottomRecent` / `bottomOldest`)

## Data / 数据

- **Files**: `index.html`, `style.css`, `i18n.js`, `helpers.js`, `app.js`, `main.js`. No build step required.
- **Storage**: `flow-todo.json` via `pf.data` under the plugin's data folder. Uninstalling the plugin removes its data.

## Changelog / 更新日志

- **1.0.1**: Move card color picker to an inline morphing colour-wheel capsule (removed from the **⋯** menu) with damped wheel scrolling; preserve menu scroll position and update options in place without re-animating; compact popover width by type and adaptive textarea height; add automatic marquee scrolling for long task titles; add state-specific toolbar icons and narrow-width icon/tag-dot mode; align default tag dot in popup menu; fix popup tag dot colours; add clear tag hover feedback and remove scale hover flicker; invert auto UI theme tone against host wallpaper for high contrast and strengthen dark card contrast.

## 中文说明

- **以 1 级待办为准**：顶部进度、收起标题计数、每日逾期汇总、自动归档及历史记录统计均仅计算 1 级待办；子待办仅更新对应父待办的进度条和子待办计数。
- **核心交互**：单击标题原位改名、双击打开 Markdown 备注、点击空白处（有子待办则展开/折叠，无子待办则完成）。支持跨层级拖拽（上半/下半排序、父待办中间嵌套为子待办、拖回父待办上下或列表底部空白区提升为 1 级）。
- **工具栏与面板**：固定宽度的双状态切换按钮（时间：`全部/今天/本周`；状态：`全部/未完成/已完成`）、排序、分组、筛选、回顾（两行布局，含完整统计、自动归档与 JSON 导入/导出备份）、模板（预设与自定义子待办清单），互斥展开且带推挤高度动画。
- **隐私**：不联网，无剪贴板权限。
