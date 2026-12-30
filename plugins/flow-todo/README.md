# Peco Flow Todo / 流式待办

A web-layer to-do fence with a built-in GUI settings menu, priority, preset & custom tags, due dates with native date/time pickers, repeat rules, tiered reminders, subtasks, Markdown notes, templates, and dropped images. Runs in PecoFence's WebView2. All task data and preferences are stored locally in `pf.data` (`flow-todo.json`); nothing is sent to the network.

网页层（`web`）待办栅栏（内置独立 GUI 设置菜单）：优先级、预设与自定义标签、截止日期与可视化时间选择器、循环规则、分级提醒、子待办、Markdown 备注、待办模板以及拖入图片。运行在 PecoFence 的 WebView2 中，所有待办数据与插件设置仅存在本地 `pf.data`（`flow-todo.json`），**不联网**。

## Features / 功能

- **Built-in GUI Settings Menu (`⚙` or `,`)**: all preferences live inside the plugin's own tabbed GUI settings panel (**Display**, **Tasks**, **Reminders**, **Data**) rather than the host settings page — zero host settings required. Existing legacy host settings are migrated automatically on first load.
- **Level-1 (root) task statistics**: overall progress (`done/total` and rolled-up fence caption), overdue daily summary, auto-archive, and history counts all track root tasks only. Clicking the top-right progress pill opens History directly.
- **Favourite star & card colour**: pin important tasks to the top in every sort order, and pick from 10 film-toned card colours via a zero-jitter swatch popover.
- **Priority & quick context menu (`⋯` / right-click)**: 1-click Priority and Due Date quick rows right at the top of the menu, plus Tags, Repeat, Reminder & Progress, Card colour, Markdown Note, Images, Add subtask, Rename, Duplicate, Snooze/Resume, and Delete.
- **Due date & repeat rules**: quick presets plus native date & time pickers, repeating rules (daily, weekly on chosen weekdays, monthly, yearly, or every N days/hours) with end conditions, and accurate strict-next occurrence advancement.
- **Tiered reminders**: due soon, due now, and overdue notifications with optional sound, per-task lead-time/overdue overrides, and 10-minute snooze / resume.
- **Subtasks & cross-level drag**: drag the left grip onto the top/bottom edge of a row to reorder (auto-switches to manual order when sorted), onto the middle of a root task to nest as a subtask, or onto the empty list area to promote back to root. Supports optional bidirectional parent-child completion linking.
- **Preset & custom multi-tags**: toggle preset or custom tags per task, filter by tag pill in the collapsible filter drawer or `#tag` search (tree-aware so matching subtasks reveal their parent), and rename or delete tags in **Manage tags**.
- **Markdown notes**: double-click a task title or click its note button to edit Markdown notes with live preview.
- **Images**: drag image files onto a task or fence (`pf.drop.read` with canvas compression for ≤1 MB inline previews when `pf.data.readBytes` is unavailable, or `pf.drop.save` + `pf.data.readBytes` when supported). Unused `file:` references are cleaned up after deletion.
- **Toolbar & scrollable panels**: fixed-width cycling filters (**All / Today / Week** and **All / Open / Done**), **Sort**, **Group**, **Filter**, scrollable **History** (with Clear done, Export/Import JSON backup, and Auto-archive), **Templates**, **Settings**, **Multi-select** (`Ctrl+Click` / `Cmd+Click`), **Undo delete** (5-second toast for single, bulk, and clear-done deletes), and **bulk multi-line paste**.

## Editing & Shortcuts / 编辑与快捷键

- **Click** a task title to rename inline; **double-click** to open the Markdown note editor; **click empty row space** to expand/collapse subtasks (when the task has subtasks) or toggle completion (when it has none).
- **Shortcuts**: `j/k` or `↑/↓` navigate, `Space` toggle done, `e`/`Enter` rename, `Shift+Enter`/`+` add subtask, `n` note, `p` priority, `d` due date, `t` tags, `r` repeat, `c` card colour, `s` favourite, `←/→` collapse/expand subtasks, `/` filter, `a` add, `,` settings, `Del`/`Backspace` delete, `Esc` close topmost overlay/panel.
- **Command**: `quick-add` (`Alt+Shift+T`) focuses the add box.

## Permissions / 权限

| Permission | Why |
| --- | --- |
| `notify` | Windows notifications for due soon / due now / overdue / snoozed tasks. |
| `background` | Keeps the reminder timer running while the fence is rolled up. |
| `drop: files` | Drag image files onto the fence to attach them. |
| `commands` | Registers the `quick-add` shortcut (`Alt+Shift+T`). |

**Data sent out**: none. No `network` permission, no `clipboard` permission, and no HTTP calls.

## Built-in Settings / 内置设置

All preferences are stored locally in `flow-todo.json` (`state.prefs`) and configured via the in-plugin **Settings** panel (`⚙` or `,`):

- **Display / 显示**: UI theme (`auto` / `dark` / `light`), Row density (`comfortable` / `compact`), Due date display (`rel` / `md` / `off`), Show progress bar & %, Show attached images, Show count when rolled up, Hide completed tasks.
- **Tasks / 任务**: Default sort, Default group, Completed task position & order (`keep` / `bottom` / `bottomRecent` / `bottomOldest`), Default priority, Default repeat rule, Parent-child completion link (`off` / `auto` / `both`), Two-step delete confirmation.
- **Reminders / 提醒**: Remind before due (`off` / `0` / `5` / `15` / `60` / `1440` min), Overdue reminder (`off` / `1` / `6` / `24` h), Play sound on reminders, Auto-archive completed tasks (`off` / `1d` / `3d` / `7d` / `30d`).
- **Data / 数据**: Live storage usage bar, Export/Import JSON backup, Clear completed tasks (with Undo), Reveal data file (when supported), Reset settings to defaults, and Keyboard shortcuts cheat sheet.

## Changelog / 更新日志

### 1.2.1
- Pause long-title CSS marquee animation (`is-occluded`) and stop the 3-second theme-sync interval on `hide` (and `occluded`), restarting both on `show`. Only the 30-second reminder timer stays active in the background.

### 1.2.0
- **Built-in GUI Settings Menu**: moved all settings out of host `plugin.json` (`"settings": []`) into a dedicated 4-tab in-plugin Settings view (`⚙` / `,`) with automatic migration from legacy host settings, plus Row density (`comfortable` / `compact`), Bidirectional parent-child completion, Clear completed tasks, storage meter, and shortcuts cheat sheet.
- **Bug fixes**:
  - Fixed History panel clipping/non-scrolling so completed items scroll cleanly under a sticky header.
  - Fixed `nextOccurrence` for daily/weekly/monthly/yearly repeating tasks so completing a task early always advances strictly to the next cycle instead of repeating the same day.
  - Fixed `taskStatus` overdue threshold (all-day tasks become overdue the next day; timed tasks 1 hour after due time) and fixed the overdue badge breathing glow CSS selector.
  - Fixed dropped image handling to provide inline compressed previews (`pf.drop.read`) when `pf.data.readBytes` is unavailable, and removed duplicate toasts.
  - Fixed `more` / right-click menu to expose Priority, Due Date (with native date & time pickers), Tags (preset + custom multi-tags), Card Color (zero-jitter popover), Rename, Duplicate, and Snooze/Resume directly.
  - Fixed tree-aware filtering so matching subtasks reveal their parent and parent matches retain their subtasks.
  - Fixed drag-reorder while sorted (auto-switches to manual order), preserved unsaved text in the add input across re-renders, unified 5-second Undo + file cleanup across single/bulk/clear-done deletes, fixed `Shift+Enter` shortcut ordering, and fixed light-mode badge contrast.
