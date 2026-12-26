# Weather 天气

The weather now: the place and a short description as the headline, the temperature large
beside its sign, and how warm it feels, the humidity and the wind beside that. Under it the
lowest and highest temperature of today and tomorrow, with tomorrow's chance of rain; a fence
tall enough (about 210 px) shows three days as columns instead, each with its sign, its lowest
and highest temperature and its chance of rain. The time of the last answer and a refresh button
stand at the headline's right end. The data
comes from [wttr.in](https://wttr.in), a free weather service; the description is in PecoFence's
display language (wttr.in's own wording, or the plugin's short name of that kind of weather where
wttr.in has only English).

Set the city in the fence menu, Plugin settings (in English or in your language, for example
`Tokyo`, `北京` or `New York`). Left empty, wttr.in finds the place from your network address.
Each fence keeps its own city, so two fences can show two cities.

The plugin asks wttr.in when the fence first shows, every 30 minutes after that while the fence
shows, at once when you change the city, and when you click the refresh button (a click within a
minute of the last request does nothing). When wttr.in does not answer, it tries again in 5
minutes. When wttr.in says to wait (`Retry-After`), nothing asks before then, clicks and a new
city included.

What is sent: one request to `wttr.in` with the city from the setting (nothing when it is empty)
and the display language, such as `https://wttr.in/Tokyo?format=j1&lang=zh-cn`. Like every web
request it shows wttr.in your network address. Nothing else leaves the computer.

Version 1.1.0 needs PecoFence 0.5.7 (the layout and the button). The city setting is the same.
The weather's signs are line icons the plugin draws in the colour of the fence's text, so they
read on a light and a dark fence and look the same on every Windows.

---

现在的天气：地点和天气是标题，下面是大号的气温和天气图标，旁边是体感、湿度和风；再下面是今天和明天的最低、最高气温和明天的降雨概率，
栅栏够高（约 210 px）时改为三天各占一列，每列有图标、最低和最高气温、降雨概率。标题右端是上次更新的时间和刷新按钮。天气图标是插件自己画的线条图标，颜色跟随栅栏的文字，浅色和深色栅栏上都看得清，在各个版本的 Windows 上是同一套。1.1.0 版需要 PecoFence 0.5.7。数据来自免费的天气服务
wttr.in，天气的说明随 PecoFence 的显示语言（wttr.in 只给出英文的那几种天气，用插件自带的说法）。在栅栏菜单的「插件设置」里写城市（英文或中文都可以）；空着时，
wttr.in 按你的网络位置找地方。每个栅栏有自己的城市。栅栏第一次显示时、之后每 30 分钟（栅栏显示时）、改了城市时、
点刷新按钮时各请求一次（离上一次请求不到一分钟时，点了不会再请求）；没拿到时 5 分钟后再试。wttr.in 要求等待时，
在它说的时间之前不再请求，点击和改城市也一样。发送的内容：向 `wttr.in` 发一个请求，里面只有设置里的城市和显示语言。
