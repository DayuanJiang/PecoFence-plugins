# Daily log 每日记录

Write what you are doing in the box and press Ctrl+Enter, or click the button in the box's
corner: the line goes, with the time, into today's Markdown file in a folder you choose, for
example `Documents\Log\2026-11\2026-11-16.md`. The fence shows today's lines, the times in a
column of their own, so a long line goes on beside its time.

- Click the button *Choose a folder…*, or right-click the fence and choose the same, to pick
  the folder (the box's tip names the folder afterwards). PecoFence
  asks you; the plugin can write only there, and PecoFence refuses system and program folders,
  AppData, the root of a drive and your user folder itself.
- *Move today's log to the Recycle Bin* in the same menu moves today's file to the Recycle Bin.
- Permission: `folders: "readwrite"` (reads and writes the folder you pick). It writes Markdown
  files and makes one folder a month, nothing else, and sends nothing over the network.

Version 1.1.0 needs PecoFence 0.5.7 (the button in the box, the column of times). The files it
writes are the same as before.

---

在框里写下现在在做的事，按 Ctrl+Enter 或点框右下角的按钮：这一句带着时间记进你选的文件夹里当天的 Markdown 文件，例如
`文档\Log\2026-11\2026-11-16.md`。栅栏里显示今天记下的内容，时间单独一列，长的一句换行后接在文字下面。点「选择文件夹…」按钮，或者右键栅栏选「选择文件夹…」来选文件夹（之后鼠标停在输入框上会显示这个文件夹）：由
PecoFence 来问你，插件只能写在这个文件夹里，系统文件夹、程序文件夹、AppData、磁盘的根目录和你的用户文件夹本身都不能选。
同一个菜单里的「把今天的记录移到回收站」把今天的文件移到回收站。权限：`folders: "readwrite"`（读写你选的文件夹）。它只写
Markdown 文件，每个月建一个文件夹，不联网。1.1.0 版需要 PecoFence 0.5.7，写出的文件和以前一样。
