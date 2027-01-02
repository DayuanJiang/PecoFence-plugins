# Zen 进度追踪 / Progress Tracker

A date panel with plus/minus progress bars for PecoFence's light layer.
Works offline out of the box; optionally logs every tap to one Markdown note inside
your local Obsidian vault. No account, no token, no Obsidian plugin required.

## Quick start (local mode)

Don't pick an Obsidian folder. Three sample tasks are shown; tap `+` or `-` to
change the count. Values are saved in the plugin's own data folder
(`progress.json`) and survive restarts.

## Daily use (1.2.x)

- **Tap `+` / `-`**: add or subtract that task's own step (default 1).
- **Right-click a task name or its progress bar**: that task's own menu:
  default step (cycle 1 / 5 / 10 / 20 / 50 / 100), **enter your own step** (e.g. `5`
  makes every `+` tap add 5 and updates the menu label), edit target / unit,
  rename, delete task; refresh appears only when Obsidian is connected.
- **Double-click a progress bar**: enter a **one-off** amount (e.g. `25` or `-5`)
  without changing the task's step.
- **`+ Add task`** at the bottom: click, type a name, press Enter to create a task.
- The left date / To-do / Done column is pinned to the bottom and hides automatically
  when the fence is narrow.

The `Amount per tap` setting is the default step for newly created tasks; each task can
override it individually via its own menu.

## Connect Obsidian (no account, no plugin)

1. Right-click the widget and choose **Choose Obsidian folder…**.
2. In the Windows folder dialog, pick **a folder** (any folder inside your Obsidian
   vault, e.g. the vault root or a `进度追踪` subfolder) — **not an individual note
   file**. This is the only place the folder path is set; you never type a path in
   the settings panel.
3. The plugin creates one note there right away, named `进度追踪.md`. To use a
   different note name, set **Obsidian note name** in the plugin settings to just
   a filename such as `测试笔记.md` (no drive letter, no folders, no slashes).
   Leave it blank to use `进度追踪.md`. This setting is only a name: filling it in
   alone does nothing until step 1 has been done (the folder can only be chosen by
   right-clicking the widget, not typed in the settings panel).

The note contains two auto-managed blocks:

- **Current progress** (`<!-- progress:snapshot:start -->` … `<!-- progress:snapshot:end -->`):
  plain-text bars (`██░░░░░░░░`) plus `value/target unit (percent)`, recalculated on
  every change. Visible natively in Obsidian.
- **打卡记录 / Log** (`<!-- progress:log:start -->` … `<!-- progress:log:end -->`):
  - **Newest check-in first** — each `+` / `-` inserts a line right under the heading,
    with date, time, amount and the running total.
  - **Today's summary** on top — totals for the current day by task.
  - **Keeps the latest 30 lines**. Anything older automatically moves to a companion
    note `进度追踪-归档.md` in the same folder, with a link at the bottom of the log.
    Nothing is deleted.

Anything else you write in that note is left alone. Only the two marked blocks are
rewritten. Right-click **Disconnect Obsidian folder** to return to local-only mode.
