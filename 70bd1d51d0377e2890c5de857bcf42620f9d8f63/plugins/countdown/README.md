# Countdown 倒数日

Shows how many days are left until the dates you care about, nearest first: the names at the
left, the days in line at the right, the nearest date in bold. Dates that have passed show how
long ago they were (turn this off in the settings).

Write the dates in the fence menu, Plugin settings, separated by `;`:

```
2026-12-25 Christmas; 01-01 New Year; 25 Payday
```

A date with a year (`2026-12-25`) is one day; a date without one (`12-25`) comes back every year;
a day alone (`25`) comes back every month, and in a month that has no such day (the 31st in
April) it is the month's last day. The fence updates itself at midnight.

Sends nothing over the network and asks for no permissions. Version 2.2.0 needs PecoFence 0.5.7
(the two columns); the dates setting is the same.

---

显示离你在意的日子还有几天，最近的在最上面并加粗；名称在左，天数在右边对齐。已经过去的日子显示过去了几天（可以在设置里关掉）。
在栅栏菜单的「插件设置」里写日期，用 `;` 隔开，例如 `2026-12-25 圣诞节; 01-01 元旦; 25 发工资`。带年份的日期只算那一天，
不带年份的每年都算，只写一个日子（`25`）的每个月都算；那个月没有这一天时（比如 4 月没有 31 日）算当月最后一天。
不联网，不需要任何权限。2.2.0 版需要 PecoFence 0.5.7。
