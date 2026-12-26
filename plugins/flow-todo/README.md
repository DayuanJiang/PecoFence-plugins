

A web-layer to-do fence with priority, precise repeating rules, tiered reminders, progress bars and status badges. Runs in PecoFence's WebView2. All task data is stored in `pf.data` as JSON; nothing is sent to the network.

网页层（`web`）待办栅栏：优先级、精确循环规则、分级提醒、进度条和状态角标。运行在 PecoFence 的 WebView2 中，任务数据以 JSON 存在 `pf.data`，**不联网**。

> This plugin is on the web layer so it can be loaded from Settings → Tools → Load local plugin. The light layer cannot be loaded that way — PecoFence only accepts web plugins through that dialog.
>
> 本插件采用网页层，是为了能从「设置 → 小工具 → 加载本地插件」直接加载。PecoFence 的这个入口只接受网页插件，轻量层插件无法从此入口加载。

## Features / 功能

- **Favourite star**: every row carries the host's own star pair — `FavoriteStar` `E734` (outline) and `FavoriteStarFill` `E735` (filled), the exact glyph the host settings page draws at "Star on GitHub" (`ui/settings.html`). Click the star to favourite or unfavourite a task; favourites lead the list in every sort order, and the same toggle sits in the **⋯** menu. (The snooze/reminder bell uses the real `Ringer` `EA8F` / `RingerOff` `E7ED` pair — earlier builds had misread `E734/E735` as bells.)
- **Priority**: none / low / med / high — colour-coded Fluent severity badge (info / warning / error circle). Click it to change.
- **Due date + precise repeat**: today / tomorrow / next week / weekend + time (`HH:MM`). Repeat modes: **daily** at a set time; **weekly** on chosen weekday(s) at a set time; **monthly** on a chosen day; **yearly** on a chosen month/day; **every N days / N hours**. End condition: never / after N times / on a date / whichever first. Completing a repeating task rolls it forward and stops when the end condition is met. The soon/due/overdue flag doubles as the "snooze 10 minutes" button.
- **Progress**: overall completion appears on the rolled-up title and inline at the add box; each task can carry an explicit 0–100% (faint-track bar with an accent fill) or inherit progress from its subtasks.
- **Status badges**: priority, repeat rule, soon/due/overdue state, snooze, subtask count, image count and progress — colour + icon double encoding.
- **Subtasks**: click **Subtask** in the **⋯** menu — an inline editor opens in the popup; type the name and press Enter to add a child (the popup returns to the actions menu so more can be added at once). Parent shows child progress; finishing all children can complete the parent (setting). **Un-checking a subtask falls an auto-completed parent back to not-done** (a parent completed manually stays done).
- **Images**: drag an image onto the fence to attach it. Small images (≤1 MB, the host's `pf.drop.read` limit) are stored as base64 and shown as thumbnails. Larger ones (≤20 MB) are copied straight into the data folder by `pf.drop.save` — no size limit from this plugin — but a web page cannot read those binaries back, so they show as a saved-image marker (click × to remove). No cap on image count; total data folder limit is 200 MB (set by PecoFence).
- **Tags, grouping & search**: every task carries tags (up to 8) shown as coloured pills on the row — the hue is a stable hash of the tag name, so a tag reads the same everywhere. Click a row's tag pill (or a toolbar tag chip) to filter the list by that tag; the filter box searches task text and tag names (`#tag` included). **Group** cycles include **by tag** (tasks without a tag land under "Other"). The **⋯** menu's **Tags** entry toggles existing tags on the task and adds new ones (type a name, Enter to attach).

## Minimal layout / 极简布局

The default view is deliberately minimal — just the add box and the task rows (each on a single line, never wrapping). The add box's right edge holds the compact progress (`2/3`, hover for detail) and the menu button (the host's Menu glyph `E700`), so there is no separate header row. View/sort/group/filter controls live in that menu. A light `main.js` companion also posts the count to the rolled-up fence title (`待办 2/3`) for when the fence is collapsed; note the host only draws a plugin caption while the fence is rolled up, so an expanded fence shows its name — that is a host limitation, not a plugin bug.
- **View**: All / Today / Open / Done. **Sort** cycles manual → priority → due → created. **Group** cycles none → tag → priority → due.
- **Filter** toggles a text box that searches task text and tag names (`#tag` works too); below the toolbar, one row of tag chips filters by tag with a single click.
- **Transparent, native-like visuals**: no painted shell or card fills — task rows sit directly on the wallpaper with a faint halo. The list uses CSS system colours (`Canvas`, `CanvasText`, `Highlight`, `GrayText`…) — the host sets `prefers-color-scheme` to the fence's sampled text colour, so the list always matches the host theme. Done tasks keep the fence ink at ~68% with a strikethrough (instead of `GrayText`, which vanished on a tinted wallpaper). Icons are the host's own Fluent glyphs (`Segoe Fluent Icons` / `Segoe MDL2 Assets`), the same faces its popup menus and settings page draw with. The floating menu is a **clean frosted-glass card**: one uniformly tinted frosted pane (`backdrop-filter` blur + saturate) at a high opacity, so the wallpaper behind it dissolves into haze instead of garbling the text, plus a 1 px translucent border, a soft drop shadow and a light text halo — deliberately simple (no specular wash, no lens band), so menu content reads clearly on any wallpaper. Its dark/light tint follows `pf.theme` (the host's own sample of the backdrop); the **Popup glass tint** setting can pin dark or light instead. The card's width is **content-adaptive** (`width: max-content`, clamped to the viewport with an 8 px margin) instead of a fixed strip, so a small menu is a small card; a faint 5 px scrollbar thumb on a transparent track appears only when the panel is taller than the fence. Hovering the plugin lifts the **whole plugin** into a **solid frosted slab** — a near-solid tint (the same ground colour as the popup glass, at 0.96 opacity) that almost completely masks the wallpaper behind, so the entire plugin reads as **one uniform colour with no visible regions** while still keeping the frosted feel, plus a 1 px border — so every line of text stays legible on busy wallpapers; the plugin fills the viewport (the default body margin is zeroed, so `#app` is exactly the viewport size) and the slab reaches all four edges with **no wallpaper ring** around the plugin. The slab is painted by `#app::before` and fades in and out over 250 ms on both enter and leave (no hard flash). **The slab is customizable**: *Hover background style* picks the material (frosted glass / solid colour / gradient — solid drops the blur, gradient fades the tint towards the bottom-right corner), *Hover colour* takes a `#RRGGBB` or `#RGB` hex value (empty = follow the theme tint automatically), and *Hover opacity* sets the percentage (0–100). Changes apply immediately; a malformed colour falls back to the theme tint. On release the plugin returns to fully transparent (rows themselves keep only a faint highlight, the heavy slab is the plugin-level one). When the content is taller than the viewport, the **mouse wheel scrolls the list** (the plugin takes the wheel itself, independent of the host's native scroll forwarding); a faint 5 px scrollbar thumb on a transparent track appears only when needed.

### Editing / 编辑入口
- **Click** a task's title text to rename it in place; **double-click** opens the Markdown note editor; **click empty row space** to toggle subtasks (if any) or complete the task (if no subtasks).
- Drag the grip on the left (a Fluent glyph) to reorder: drop near top/bottom edge to place before/after, or drop onto the **middle** of a root task to nest as a subtask.
- **Undo delete**: deleting a task shows an Undo button in the toast for 5 seconds before removing unused image files.
- **Bulk paste**: pasting multi-line text into the add box splits lines (stripping common `-` / `*` / `1.` / `[ ]` prefixes) into separate tasks.
- **Keyboard shortcuts**: `j/k`/`↑/↓` navigate, `Space` toggle done, `e`/`Enter` rename, `n` note, `s` favorite, `d` due date, `t` tags, `←/→` collapse/expand subtasks, `Shift+Enter`/`+` add subtask, `/` filter, `a` add, `Del`/`Backspace` delete.
- **Click a badge** (priority / repeat / due / images) to open only that field's options. The repeat badge opens the full cycle editor; the due-now/overdue flag doubles as the snooze button.
- **Click the star** on a row to favourite it (or use **Favorite / Remove from favorites** in the **⋯** menu); a toast confirms.
- Click **⋯** for favorite, subtask, repeat setup, reminder & progress setup, image, per-task reminder switch and two-step delete.
- **History & backup**: overall progress, overdue daily summary, auto-archive, and history counts all track **root (level-1) tasks only**; subtasks only update their parent task's progress. The History bar also provides **Export / Import** JSON backup.

## Reminders / 提醒

- **Tiered**: due soon (临期, yellow), due now (到期, orange), overdue (逾期, red) — each with its own badge icon/colour and notice text.
- **Before due**: global default off / at due / 5 / 15 / 60 min / **1 day** ahead; each task can override it (default / off / at due / 5 / 15 / 60 min / 1 day / **one repeat cycle**) in the Reminders menu. **One cycle before** follows the task's own repeat rule: daily = 1 day, weekly = 7 days, monthly = one calendar month, yearly = 365 days, every N days/hours = N days/hours; a one-off task falls back to 1 day.
- **Overdue repeat**: global default off / every hour / every 6 h / once a day; each task can override it in the same menu.
- **Snooze 10 min**: click the soon/due/overdue flag on the row (a toast confirms the snooze; the bell badge that appears then resumes the reminder when clicked). Web notification cards cannot pass clicks back to a plugin, so the action lives on the row.
- **Sound**: optional sound on notifications (setting). Timer keeps running while rolled up (`background` permission). Reminder notices always go through the host's card (when the task menu is open the card stacks right under the panel; that is the host's drawing behaviour and the plugin leaves it alone).

## Permissions / 权限

| Permission | Why |
| --- | --- |
| `notify` | Windows notifications for due / overdue / snoozed tasks. |
| `background` | Keeps the due-date timer running while the fence is rolled up. |
| `drop: files` | Drag an image onto the fence to attach it. |
| `clipboard: read` | Paste a screenshot; saved into the plugin data folder. |

**Data sent out**: none. No `network` permission and no HTTP calls. Task text and images stay in this computer's plugin data folder.

## Data / 数据

- **Files / 模块结构**: `i18n.js` (localization), `helpers.js` (constants, settings, colour parsing, date & recurrence engine), `app.js` (state, storage, reminders, DOM & events), `main.js` (rolled-up fence caption). No build step required.
- **Data / 数据**: Stored in `flow-todo.json` via `pf.data`, in the plugin's data folder under `%APPDATA%\PecoFence`. Removing a task or image also removes unused `file:` image files via `pf.data.remove`. Data contract is version 5 (legacy v3/v4 files are read and normalised). Uninstalling the plugin deletes its data.

## Settings / 设置

21 options: group by, sort by, hide done, **move completed tasks to bottom**, due date display (hidden / relative / M/D), show images/progress, default priority, default repeat, remind-before (off / at due / 5 / 15 / 60 min / 1 day), parent-child completion link (off / subtasks complete parent / parent completes subtasks / both), max visible, compact rows, two-step delete, notify sound, overdue reminder (off / hourly / 6-hourly / daily), popup glass tint, hover style (6 materials) / colour / opacity, with the slab text colour following the slab.

---

## Host TODOs / 待宿主支持项

- `TODO(host)`: External drag-hover coordinates (`dragover`/`dragmove`) for web plugins so the target task row highlights **before** drop (currently `set_allow_external_drop(false)` in `crates/app/src/web_plugin.rs`).
- `TODO(host)`: Preview access for `file:` images (>1 MB dropped files and `clipboard.image` pastes) beyond the current 1 MB `MAX_DROP_READ` cap (`crates/app/src/app/light_host.rs`).

## 中文说明

- **字段**：优先级（无/低/中/高，带色可点）、截止日期（今天/明天/下周/周末 + 具体时间）、**精确循环**（每天时刻 / 每周周几+时刻 / 每月几号+时刻 / 每年月日+时刻 / 每 N 天或小时；终止条件：无限/满 N 次/到指定日期/先到为准）、分级提醒、进度、子任务、图片、**标签**（每条最多 8 个，行上显示为彩色 pill）。
- **收藏星标（宿主同款）**：每行右侧带星形按钮，用宿主设置页「在 GitHub 点 Star」同一对 Fluent 字形 `FavoriteStar` `E734`（空心）/ `FavoriteStarFill` `E735`（实心）；点一下即收藏/取消收藏（toast 提示），收藏的任务在任何排序下都排在前面，**⋯** 菜单里也有「收藏 / 取消收藏」。顺带修正：贪睡/提醒铃铛改用真正的 `Ringer` `EA8F` / `RingerOff` `E7ED`（此前误把 `E734/E735` 当铃铛）。
- **进度与角标**：整体完成率显示在收起标题和输入框右端；每条待办可设 0–100%（浅轨道+强调色填充的进度条，带轻微流光）或由子任务自动计算。状态角标含优先级、循环规则、临期(黄)/到期(橙)/逾期(红)、稍后、子任务数、图片数、进度——颜色+图标双重编码。
- **极简布局**：默认只有添加框和任务行，任务行永远单行不换行。添加框右端内联显示紧凑进度（`2/3`，悬停看详情）和菜单按钮（宿主的 Menu 字形 `E700`），没有单独的标题行；视图/排序/分组/筛选收进这个菜单。轻量 companion 还会把计数送到收起后的栅栏标题（`待办 2/3`）；但宿主只在栅栏**收起时**绘制插件 caption，展开时显示的是栅栏名称——这是宿主限制，不是插件缺陷。
- **编辑**：双击任务文字原位编辑（回车保存、Esc 取消）；**⋯** 菜单里多余的「重命名」已删除（行内双击改名已足够）。拖左侧手柄（Fluent 字形）排序；点标志弹对应选项（点循环标志打开完整循环配置）；点行上的星形收藏；点 ⋯ 做收藏/子任务/循环设置/提醒与进度配置/图片/**标签**/提醒开关/删除。备注功能未做；**标签**已上线：行上以彩色 pill 显示，点行上 pill 或工具栏标签 chip 即按该标签筛选，筛选框可搜文字与标签名（含 `#标签`），**⋯** 菜单新增「标签」面板：可切换已有标签、输入新标签回车添加；「分组」选项新增**按标签**（无标签任务归入「其它」）。
- **子任务**：点 **⋯** → 子任务，弹窗内出现输入框，输入名称回车即添加子任务（弹窗回到操作菜单，可连续添加）。子任务全部完成时父任务自动跟随完成（「子任务完成后父任务跟随完成」设置）；**取消某个子任务的完成时，自动跟随完成的父任务会回退为未完成**（父任务手动完成后再取消子任务不受影响）。
- **提醒**：临期(黄)/到期(橙)/逾期(红)三档，各自角标和通知文字不同；到期前提前量有全局默认（关闭/到期时/5/15/60 分钟/**提前 1 天**）且每条可覆盖（跟随默认/关闭/到期时/5/15/60 分钟/提前 1 天/**提前一个周期**）。**提前一个周期**按任务自身循环规则计算：每天=提前 1 天、每周=提前 7 天、每月=提前一个自然月、每年=提前 365 天、每 N 天/小时=提前 N 天/小时；无循环任务退化为提前 1 天。逾期重复间隔有全局默认（关闭/每小时/每6小时/每天）且每条可覆盖。通知卡片由宿主绘制、点击不回传，所以"稍后 10 分钟"放在任务行的状态标志上——点它即可延后（会有 toast 提示，之后行上出现的铃铛徽章点一下可立刻恢复提醒）。提醒通知始终由宿主卡片呈现（弹窗打开时卡片会紧贴弹窗底部堆叠，属宿主绘制行为，插件不干预）。
- **已完成任务文字可读性**：已完成行不再用 `GrayText`（在带色壁纸上几乎看不清），改为栅栏字色约 68% 混合透明 + 删除线，既明显变淡又清晰可读。
- **隐私**：不联网，任务内容与图片只存本机。透明原生风格界面（无背景板），列表区配色用 CSS 系统色（Canvas/CanvasText/Highlight/GrayText），宿主把 `prefers-color-scheme` 设为栅栏采样字色，因此自动匹配宿主主题；所有图标用宿主的 Fluent 字形（Segoe Fluent Icons / Segoe MDL2 Assets）。
- **插件级悬浮底板（材质/颜色/透明度可定制）**：插件铺满整个视口（已清零浏览器默认的 body 外边距，`#app` 精确等于视口尺寸），鼠标悬浮在待办插件上时，**整个插件**抬升为近实心底板——与弹窗同源的着色（深 `rgb(33 41 53 / 0.96)`、浅 `rgb(244 246 252 / 0.96)`），磨砂一直延伸到插件四边、**无壁纸环**，整个插件呈现统一的一种颜色、不再分区域，同时保留磨砂质感；再配 1px 描边，在杂乱壁纸上也能看清全部文字；移开鼠标后插件恢复完全透明（不悬浮时就是默认的透明样式）。底板由 `#app::before` 承载，进出都有 250ms 渐显/渐隐，不会硬闪。三个设置可定制：**悬浮背景材质**（磨砂玻璃/纯色/渐变/**径向渐变/高光渐变/浓磨砂**六种——纯色去掉磨砂、渐变在底色上向右下角渐淡、径向渐变自中心向边缘渐淡、高光渐变在底色上叠一道左上斜向高光、浓磨砂加大模糊与增饱和）、**悬浮颜色**（`#RGB`、`#RRGGBB`、`rgb(r,g,b)`/`rgba(...)`（忽略透明度）或常见颜色名（white、black、gray、红色、蓝色等），留空自动跟随主题深浅）、**悬浮透明度**（百分比，0–100）。设置变更即时生效；颜色填错自动回落到主题色。**文字颜色随底板自动变色**：悬浮时按底板自身亮度切换墨色（浅底板配近黑墨、深底板配近白墨），状态色也同时混合系统色与墨色，浅色/深色底板上的文字和角标都清晰可读。任务行本身只保留一层淡高亮，厚重底板只由插件整体承载。
- **鼠标滚轮滚动列表**：内容超出视口时，鼠标滚轮即可上下滚动待办列表（插件自行接管滚轮，不依赖宿主的原生滚动转发）；滚动条为 5px 细轨道，仅在需要时出现。
- **弹窗即干净磨砂玻璃卡**：点标志或 **⋯** 弹出的浮动菜单是一块干净的磨砂玻璃——单一均匀着色的磨砂层（`backdrop-filter` 模糊+增饱和）不透明度很高，把背后的壁纸糊成雾色而不是直接穿透，配 1px 半透明描边、柔和投影和轻文字光晕；刻意不做高光、内晕、透镜折射带等花哨光学，保证弹窗内容在任何壁纸上都清楚可读。深浅色调跟随 `pf.theme`（宿主对壁纸的采样字色），可用「弹窗玻璃色调」设置固定为深色/浅色。**弹窗宽度随内容自适应**（`width: max-content`，两侧各留 8px 钳制视口），小菜单就是小卡片，不再铺满整面栅栏；只有面板高于栅栏时才出现透明轨道 + 5px 细滑块。点空白关闭，不撑开任务行。

> 截图为界面预览，正式提交前请用实机栅栏截图替换 `screenshot.png` 与 `screenshot.zh.png`。
