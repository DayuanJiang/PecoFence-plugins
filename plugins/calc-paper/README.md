# Calc Paper 计算稿纸

A scratch paper inside a PecoFence fence: every line is an expression, evaluated
while you type, with a running total and click-to-copy. Fully offline.

一个常驻 PecoFence 栅栏的稿纸：每行写一条算式，边打边算，底部自动合计，
点击结果即可复制。完全离线，不联网。

## How to use 用法

- Click a line and type an expression: `+ - * / ( )`, full-width symbols
  (`（）＋－×÷．％`), thousand separators (`1,234.56`) and `x` for multiply all
  work. `5%` means `0.05`.
  每行一条算式，支持 `+ - * / ( )`、全角符号、千分位逗号、`x` 当乘号；
  `5%` 即 `0.05`。
- The result appears to the right as you type; a bad line shows a dim `✗` and
  is simply left out of the total.
  打字的瞬间就出结果；不成立的算式显示暗色 `✗`，不计入合计。
- `Enter` starts a new line below, `↑` / `↓` move between lines, `Backspace`
  stays inside the line it is on, `✕` (on hover) deletes a line.
  回车另起一行，上下键换行，退格只影响本行，行尾 `✕` 删除。
- The bottom bar adds up every valid line; click it (or any result) to copy
  the number, without thousand separators.
  底部自动合计所有有效行；点击合计或任何结果即可复制数值（不含逗号）。
- `Clear` empties the paper, `Undo` (shown for a few seconds) brings it back.
  Trailing blank lines are folded to one when the paper is saved.
  「清空」可一键清稿，随后几秒内可「撤销」。保存时尾部空行自动收敛为一行。
- Every line is saved per fence, and is still there after a restart.
  内容按栅栏分别自动保存，重启后仍在。

## Permissions & privacy 权限与隐私

- `clipboard` (`write`): only when you click a result or the total, that one
  number is written to the clipboard. It never reads the clipboard.
  `clipboard`（`write`）：仅在你点击结果或合计时，把这一个数值写入剪贴板；
  从不读取剪贴板。
- Offline, no network requests, no timers while hidden. Rows are kept in the
  page's own local storage, per fence; PecoFence may cache the last view
  locally for a fast start.
  完全离线，不联网，隐藏时不运行。每行内容保存在页面自己的本地存储里，
  按栅栏分开；PecoFence 可能缓存上一次的画面以加快启动。
