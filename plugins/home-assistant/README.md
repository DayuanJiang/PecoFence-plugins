# Home Assistant

Shows the sensors, lights and switches of your [Home Assistant](https://www.home-assistant.io) on
the local network: the names at the left, a sensor's value in line at the right, and for a light
or a switch a switch there that turns it on or off, with the word for its state before it. The
states are read every 30 seconds and after each click. Version 1.1.0 needs PecoFence 0.5.7 (the
columns, the switches); the settings are the same.

Set it up in the fence's 插件设置 (Plugin settings):

1. *Home Assistant address*: the address of the computer it runs on, such as `192.168.1.20` or
   `homeassistant.local` (an address copied from the browser, `http://192.168.1.20:8123/`, works
   too).
2. *Long-lived access token*: make one in Home Assistant under your profile, *Security*. PecoFence
   keeps it encrypted on this computer.
3. *Entities to show*: entity ids separated by commas, such as `light.desk, sensor.room_temperature`
   (at most 30, read one by one); empty shows the first 30 Home Assistant lists. A home with
   hundreds of entities answers more than a plugin may read at once: then the fence asks you to
   list the ones to show.

- Permission: `local.lan` port 8123 (Home Assistant on the device whose address you typed). It
  reads the states (`/api/states`, or `/api/states/<id>` for each listed entity) and, when you turn a switch, asks Home Assistant to turn that
  light or switch on or off (`/api/services/homeassistant/turn_on` or `turn_off`), each time with your token.
  It connects only to that address, and to nothing on the internet.

---

显示局域网里 Home Assistant 的传感器、灯和开关：名称在左；传感器的读数在右边对齐；灯和开关在右边是一个开关，拨一下就开或关，开关前面写着“开”或“关”。1.1.0 版需要 PecoFence 0.5.7，设置和以前一样。每 30 秒和每次点击后
重新读取。在栅栏的「插件设置」里填写：Home Assistant 的地址（例如 `192.168.1.20` 或 `homeassistant.local`，从浏览器复制的
`http://192.168.1.20:8123/` 也可以）；长期访问令牌（在 Home Assistant 的个人资料 › 安全 里创建，PecoFence 把它加密保存在
这台电脑上）；要显示的实体（用逗号分开，最多 30 个，一个一个读取；空着就显示 Home Assistant 列出的前 30 个；实体有几百个时一次读不完，
栅栏会请你填写要显示的实体）。权限：`local.lan` 的 8123 端口（你填写的那台设备上的 Home
Assistant）。它读取状态（`/api/states`，填写了实体时是每个实体的 `/api/states/<id>`），你拨开关时请 Home Assistant 打开或关掉那盏灯或那个开关
（`/api/services/homeassistant/turn_on` 或 `turn_off`），每次都带着你的令牌。它只连接你填写的地址，不连接互联网。
