# PC status 电脑状态

What your computer is doing, updated every 2 seconds:

- CPU load and memory in use, each a line of its name, a bar and the value. The bar is
  blue, orange when the value is high and red when it is very high.
- Each graphics card's load (its busiest engine, the figure Task Manager shows as GPU), and its
  temperature when the driver tells one (most built-in graphics tell none). The tooltip names the
  card; two cards get two lines. Needs PecoFence 0.5.2 or later; a computer without a graphics
  card (a virtual machine, a server) has no such row.
- The network's speed: what the computer receives (↓) and sends (↑) a second, in KB/s or MB/s,
  counted over its hardware adapters (a VPN's adapter would count the same bytes a second time).
  The first value comes with the second look, two seconds after the fence shows.
- The computer's IPv4 address on the network it is connected to (the adapter that is up and has a
  default gateway). The button beside it, or a click on the address, copies it to the clipboard. It is looked up again every 30 seconds, so
  a new Wi-Fi network shows soon.
- *Open Task Manager*: the button at the right end of the address line opens Windows' Task
  Manager.
- The free space of each local drive, with a bar of how full it is; red under 10 % free. The
  tooltip has the percentage. The
  drives come last, so a short fence cuts them first.

The plugin stops looking while its fence is rolled up or hidden.

Permissions: `clipboard: write`, only to put the IP address on the clipboard when you click it.
It never reads the clipboard. Sends nothing over the network: all values stay on this computer.

Version 1.2.0 needs PecoFence 0.5.7: names, bars and values stand in three columns, and the two
commands are buttons. A drive's line says what its bar shows, how much is used, and then what is
free ("64% used · 86 GB free"); the line with the address stands between two rules; the
network's speed is new.

---

每 2 秒更新一次电脑的状态，名称、进度条和数值排成三列：CPU 和内存的占用（进度条平时是蓝色，高了变橙、再高变红），显卡的占用和温度（需要 PecoFence 0.5.2
或更新的版本；驱动报告了温度才显示温度，核显大多没有；没有显卡的电脑没有这一行），网速（每秒下载 ↓ 和上传 ↑ 多少，按实体网卡统计，栅栏显示出来两秒后有第一个数值），本机在网络里的 IPv4 地址（点旁边的按钮或点地址复制，
每 30 秒重新查一次），同一行右端的「打开任务管理器」按钮，以及每个本地磁盘的进度条和旁边的文字：两者说的是同一件事，已用多少，后面跟着剩余空间（「已用 64% · 剩余 86 GB」，剩余不到 10% 时变红）；地址那一行上下各有一条分隔线。
栅栏收起或隐藏时不查。权限：只写剪贴板，用来在你点一下时复制 IP 地址，不读剪贴板。不联网，所有数值都留在这台电脑上。1.2.0 版需要 PecoFence 0.5.7。
