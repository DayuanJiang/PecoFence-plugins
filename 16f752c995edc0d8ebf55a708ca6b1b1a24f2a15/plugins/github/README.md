# GitHub activity GitHub 仓库动态

The newest open issues, open pull requests and commits of a GitHub repository, as you choose,
each list under its small title, newest first. An issue or pull request shows its number and
title, a commit its short hash and the first line of its message; a title too long for one line
goes on under its own start, beside the number. The tooltip says who made it and when. A click
on a row opens it in the browser, a click on a list's title opens that page of the repository
(`/issues`, `/pulls`, `/commits`), and a click on the repository's name opens the repository.
The first row's right end has the time of the last answer and a button that asks again.

Version 1.3.0 needs PecoFence 0.5.7 (the rows side by side, the button). The settings are the
same as before.

Set these in the fence menu, Plugin settings:

- **Repository**: `owner/name` (a pasted `https://github.com/owner/name` address works too). The
  default is `DayuanJiang/PecoFence`.
- **Access token for private repositories**: empty by default, and a public repository needs
  none. To see a private repository, paste a personal access token of your GitHub account that
  may read it (*Private repositories* below). The box hides what you type until you choose 显示
  (Show). Empty the box to remove the token.
- **Issues**, **Pull requests**, **Commits**: which lists show. Issues and pull requests are on and
  commits off by default, as before.
- **Branch of the commits**: the branch whose commits show; empty is the repository's default
  branch. A branch name is typed, GitHub's list of branches is not asked.
- **Rows per list**: how many issues, pull requests or commits each list shows, 1 to 20 (5 by
  default; another value is brought back into that range).

Each fence keeps its own settings, the token too: a second fence for another private repository
gets the token typed again.

Without a token the plugin does not sign in. GitHub answers 60 requests an hour from one network
address without signing in (5,000 an hour for a token), so the plugin asks once when the fence
first shows and then every 10 minutes while it shows, with or without a token, one request for
each list that is on, one after the other. When GitHub says to wait
(`Retry-After`, or `X-RateLimit-Remaining: 0` with the time the limit resets), it waits that long,
and a click waits too; a refusal without either waits 10 minutes. After you change a setting, it
asks 2 seconds later. When the first request fails, a click on the row that says so asks again.

## Private repositories

Make a token on GitHub under *Settings › Developer settings › Personal access tokens*. A
fine-grained token needs the repository chosen under *Repository access* and these repository
permissions, each *Read-only*: *Issues*, *Pull requests* and *Contents* (the commits); *Metadata*
comes by itself. A classic token needs the scope `repo`. Give it no more than that: the plugin
only reads.

Paste it into **Access token for private repositories**. It is used from the next request on;
there is no sign-in step. When GitHub does not accept it (mistyped, expired or revoked), the
fence says so and shows nothing of the repository. When the token may not read the repository,
the fence says that GitHub has no such repository or the token may not read it (GitHub gives the
same answer for both). A token that lacks one of the permissions gets a refusal for that list,
and the fence says so.

Where the token is kept: PecoFence encrypts it with Windows' data protection (DPAPI) for your
Windows account on this computer and keeps the encrypted value in its settings file
(`config.json`, under this fence, and that file's backup copies). It is not in PecoFence's
exported settings and not in its log, and on another computer or under another Windows account
it cannot be read: you type it again there. PecoFence gives the token to this plugin in this
fence only, and the plugin sends it only to `api.github.com`, in the `Authorization` header of
its requests. Like every password that Windows keeps for you this way, a program that runs under
your own Windows account could decrypt it; a token that only reads one repository limits what
such a program would get.

What is sent: one request to `api.github.com` for each list that is on, such as
`https://api.github.com/search/issues?q=repo:DayuanJiang/PecoFence is:issue is:open&sort=created&order=desc&per_page=5`
(GitHub's search, which answers with issues only: the plain list of issues also holds the pull
requests), `https://api.github.com/repos/DayuanJiang/PecoFence/pulls?state=open&per_page=5` and
`.../commits?per_page=5&sha=main`. Like every web request it shows GitHub your network
address. With a token, each of these requests also carries the token to `api.github.com`, and
GitHub then knows which account asks. Links open on `github.com` in your browser. Nothing else
leaves the computer.

---

一个 GitHub 仓库最新的、还没关闭的 issue、PR 和提交，想看哪些自己选，每个列表有一个小标题，最新的在上面；
编号单独一列，标题太长换行时接在标题下面。鼠标停留时显示是谁、哪天提的。点一行在浏览器里打开它，点列表标题
打开仓库里对应的页面，点仓库名打开仓库。第一行右端是上次获取的时间和重新获取的按钮。1.3.0 版需要 PecoFence 0.5.7，
设置和以前一样。在栅栏菜单的「插件设置」里写仓库 `owner/name`（也可以直接贴 github.com 的网址），
打开或关闭 issue、PR、提交，并可填提交所在的分支（留空是默认分支，分支名要自己输入）和每个列表显示的行数（1 到 20，默认 5）。默认是
`DayuanJiang/PecoFence`，issue 和 PR 打开、提交关闭。不登录：GitHub 对一个网络地址每小时最多回答 60 次，
所以插件只在栅栏第一次显示时和之后每 10 分钟（栅栏显示时）问一次，每个打开的列表一个请求；GitHub 要求等待时就
等到它说的时间，点击也一样，没说等多久的拒绝等 10 分钟。改了设置后 2 秒再问。第一次没拿到时，点说明原因的那
一行可以重新获取。发送的内容：向 `api.github.com` 请求每个打开的列表，链接在浏览器里打开 `github.com`。

看私有仓库：在「插件设置」的「访问令牌」里贴上自己 GitHub 账号的个人访问令牌（personal access token）。
细粒度令牌（fine-grained）要选中这个仓库，并给 Issues、Pull requests、Contents 三项只读权限；经典令牌要
`repo` 权限。输入框默认隐藏内容，清空输入框就删除令牌。每个栅栏各自保存令牌。令牌由 PecoFence 用 Windows
的数据保护（DPAPI）按当前 Windows 账号加密后存在它的设置文件里，导出的设置和日志里都没有，换一台电脑或换一个
Windows 账号要重新输入；插件只把它放在发给 `api.github.com` 的请求里。和 Windows 用这种方式保存的其他密码
一样，以你自己的 Windows 账号运行的程序有办法解密它，所以令牌只给读这一个仓库的权限就够了。GitHub 不接受令牌、
令牌读不了这个仓库或缺少某项权限时，栅栏里会写明。
