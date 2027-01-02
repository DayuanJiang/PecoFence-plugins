# Magnifier 放大镜

A zoomed view of the part of the screen around the mouse pointer, shown in a fence. This is a web
plugin: its page asks to share a screen, draws the part around a point into a canvas, and decides
how (zoom, following, smoothing).

- **First, choose the screen.** Each time the plugin starts, PecoFence's picker asks which screen
  to share: choose a whole screen (a window cannot be followed; the plugin says so). The button in
  the fence's top right corner chooses again. A computer with several monitors shows the shared
  one: when the pointer is on another monitor, the picture stays and a note says so. (With two
  monitors of the same size, the monitor the pointer was on when the picture started is taken: use
  the corner button if it is the wrong one.)
- **Zoom factor** in the plugin settings: 1x to 20x. The wheel over the fence changes it too
  (away from you: larger), and the fence menu has Zoom in and Zoom out.
- **Follow the pointer**: the picture moves with the pointer.
- **Follow the keyboard focus** (the button, list item or box that has it) and **Follow the text
  insertion point** (the caret of the box you type in), as in the Windows Magnifier. The text
  insertion point is off until you turn it on. With PecoFence 0.5.6 or later they work in most
  programs, File Explorer's address and search boxes, Windows Terminal and XAML text boxes
  included. With 0.5.1 to 0.5.5 a program that tells no caret (File Explorer's address and search
  boxes, for one) makes the picture show the start of the field that has the focus; one that tells
  neither leaves the picture where it was. With several of the three on, the picture goes to
  whichever moved last.
- **Allow locking the picture**: a click in the fence, or the shortcut you give to the Lock
  command (plugin details), holds the picture as it is; again lets it follow. With all the Follow
  options off, the picture stays where it was taken, and the same click or shortcut takes it again
  at the pointer's place.
- **Smooth enlargement**, and **Show the mouse pointer**: the page draws the pointer itself where
  the picture holds none.

Nothing leaves your computer. Windows' own window asks which screen to "share": the word is
Windows', and it means that the picture is given to this fence's page and to nobody else. The
plugin has no network permission (the install warning would list a host), so PecoFence does not let
its page connect anywhere, and it never writes the picture to disk. It reads where the pointer, the
keyboard focus and the text cursor are, never what you type or what is in the boxes.

Permissions: `screen` (the picker; the page sees the screen you share), `pointer` and `focus`
(where the pointer, the keyboard focus and the text cursor are, as places on the screen: nothing of
what is typed). PecoFence says so before the install. The picture of the screen is only drawn in
this fence: it is never saved, sent or kept, and the plugin reaches no network host and has no
WebRTC. The fence itself is part of the picture when it is on the shared screen, and content that
Windows protects from capture (some video players, password windows) shows black. Needs PecoFence
0.5.1 or later.

---

在栅栏里显示鼠标指针周围屏幕区域的放大画面。这是一个网页插件：页面请求共享屏幕，把指针周围的部分
画到画布上并放大，由它决定怎么显示（倍数、是否跟随、是否平滑）。

- **先选择屏幕。** 每次插件启动时，PecoFence 的选择窗口会问共享哪个屏幕：请选整个屏幕（窗口无法
  跟随，插件会提示）。栅栏右上角的按钮可以重新选择。有多个显示器时，显示的是共享的那一个：指针在
  另一个显示器上时画面保持不动，并有提示。（两个显示器大小相同时，取画面开始时指针所在的那个；
  选错了就点右上角的按钮。）
- 「放大倍数」在插件设置里，1 到 20 倍；鼠标滚轮（向前滚为放大）和栅栏菜单里的「放大」「缩小」也能调。
- 「跟随鼠标指针」：画面跟着指针走。
- 「跟随键盘焦点」（拥有焦点的按钮、列表项或输入框）和「跟随文本插入点」（正在输入的文本框的光标），
  与 Windows 放大镜相同。「跟随文本插入点」默认关闭，需要自己打开。PecoFence 0.5.6 或更高版本在大多数程序里都能用，文件资源管理器的
  地址栏和搜索框、Windows 终端和 XAML 文本框也包括在内。0.5.1 到 0.5.5 中，程序不告知光标位置时（例如文件资源管理器的
  地址栏和搜索框），画面显示拥有焦点的输入框的开头；焦点和光标都不告知时，画面保持原处。三项同时打开时，画面去往最近
  移动的那一个。
- 「允许锁定画面」：在栅栏里点一下，或按给「锁定或解锁画面」命令设的快捷键，画面就停住；再点一下
  继续跟随。关掉所有「跟随」选项后，画面停在取景处，点击或快捷键是在指针当前位置重新取景。
- 「平滑放大」和「显示鼠标指针」：共享的画面里没有指针时，由页面自己画一个。

所有内容都不会离开你的电脑。Windows 自带的窗口会问「共享」哪个屏幕：这个词是 Windows 的用法，意思是
画面只交给这个栅栏的页面，不会给任何别人。插件没有任何网络权限（否则安装提示里会列出主机），
PecoFence 不会让它的页面连接到任何地方，画面也从不写入磁盘。它只读取指针、键盘焦点和文本光标
的位置，从不读取你输入的内容或输入框里的文字。

权限：`screen`（选择窗口；页面能看到你共享的屏幕）、`pointer` 和 `focus`（指针、键盘焦点和文本光标
在屏幕上的位置，不含任何输入的内容）。安装前 PecoFence 会提示。屏幕画面只画在这个栅栏里，不会保存、
发送或留存；插件不访问任何网络主机，也不用 WebRTC。栅栏在共享的屏幕上时会出现在画面里；Windows
禁止截取的内容（部分视频播放器、密码窗口）会显示为黑色。需要 PecoFence 0.5.1 或更高版本。
