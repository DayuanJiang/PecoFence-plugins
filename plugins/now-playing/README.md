# Now playing 正在播放

Shows the song or video playing now, as Windows shows it in its media flyout: the cover beside
the title, the artist and the album, a bar with the time gone and the whole length at its two
ends, and round buttons for the previous item, play or pause and the next one. The cover grows
with the fence's height, from 56 to 140 px: beside the texts in a low fence, over them in a
fence tall enough for it. While nothing plays, a line says when Spotify runs.
While the fence is rolled up or hidden it reads nothing.

Which players: it shows what is playing in QQ Music, foobar2000, LX Music and Edge. NetEase Cloud
Music needs its switch 设置 › 系统 › 开启SMTC turned on first. Kuwo Music, AIMP and VLC 3 do not
tell Windows what they play, so they cannot be shown: the fence says that nothing is playing.
Any other player shows when Windows' own media card shows it.

Permissions: `media: "control"` (sees what plays, may pause and skip, only when you click a
button) and `apps: ["spotify.exe"]` (knows whether Spotify runs, and names it when it is the
one playing). It sends nothing over the network.

Version 1.1.0 needs PecoFence 0.5.7: the cover is as large as the fence's height leaves room for
(before, a cover of one size pushed the buttons out of a low fence), the buttons are round
buttons in the middle, and the bar has the two times at its ends. The line under the artist is
always there (the player's name when it is Spotify, "Paused" while paused, empty otherwise), so
the buttons stand where they stood when a click pauses.

---

显示正在播放的歌曲或视频，和 Windows 媒体浮窗里的一样：封面在标题、歌手和专辑的左边，进度条两端是已播放的时间和总时长，
下面居中是上一首、播放或暂停、下一首三个圆形按钮。封面随栅栏的高度变大（56 到 140 px）：栅栏矮时在文字左边，够高时在文字上面。暂停时按钮留在原来的位置。1.1.0 版需要 PecoFence 0.5.7。没有内容在播放而 Spotify 在运行时多显示一行。栅栏收起或隐藏时什么也不读。能显示 QQ音乐、foobar2000、洛雪音乐助手和 Edge 浏览器里正在播放的内容。网易云音乐要先在它的「设置 › 系统」里打开「开启SMTC」。酷我音乐、AIMP 和 VLC 3 不把播放内容告诉 Windows，显示不了，栅栏里会一直是「现在没有在播放的内容」。别的播放器，只要 Windows 自己的媒体卡片里能看到，这里也能显示。权限：`media: "control"`（看到正在播放的内容，
只在你点按钮时暂停或切歌）和 `apps: ["spotify.exe"]`（知道 Spotify 是否在运行，正在播放的是它时显示它的名字）。不联网。
