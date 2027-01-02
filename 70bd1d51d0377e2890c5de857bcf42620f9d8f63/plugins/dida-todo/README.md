# Dida To-do

Shows the undone tasks of Dida365 (滴答清单, China) or TickTick (International) in a fence. Tasks are sorted by due date (overdue first, then today, then upcoming, then tasks without a date), a click on the check box completes the task in Dida365 / TickTick through the official Open API, and a click on a task opens that task in the web app.

## What it shows

- A header with the service name, the chosen view (scope), the number of tasks and the time of the last update, and a refresh button.
- The undone tasks of the chosen view (see below), up to 120 tasks in the fence and the first 50 lists:
  - its title and, for a task with subtasks, how many are done (`1/3 subtasks`);
  - the due date in the fence's language: overdue in red, today in orange, tomorrow, the weekday within a week, or the date; timed tasks also show the time;
  - its list name and, for priority medium or high, a priority label.
- A click on the task (its title or its date, list and priority line) opens that task in the web app in the browser: `https://dida365.com/webapp/#p/<projectId>/tasks/<taskId>` on Dida365, `https://ticktick.com/webapp/#p/<projectId>/tasks/<taskId>` on TickTick. The Inbox uses the `inbox<account id>` project id the service returns for its tasks. The browser must be signed in to that service. PecoFence opens http and https addresses only, so the desktop app is not called; the link is the format the web app's own *Copy link* (复制链接) uses and is not documented by the service, so it may change with a web app update. The check box still completes the task and does not open anything.
- An empty state when nothing is undone, and clear messages for a missing or wrong token, rate limiting, and network errors. A failed refresh keeps the last tasks on screen.

At the start the plugin shows the result saved from the last run, then reads fresh data. Settings choose what to show (see below), hide tasks without a due date and set the refresh interval (default 5 minutes, 1 to 60). A refresh can always be asked for with the refresh button.

## What to show

The **Show** (显示内容) setting in the plugin settings picks what the fence lists:

- **All undone tasks** (全部未完成, the default): every undone task of every task list and of the Inbox (not the NOTE lists).
- **Today** (今天): tasks that are overdue or due today, from every task list and the Inbox. Tasks dated later and tasks without a date are hidden.
- **Next 7 days** (最近 7 天): tasks that are overdue or due today through the next 6 days (7 calendar days in total), from every task list and the Inbox. Later tasks and tasks without a date are hidden.
- **Inbox** (收集箱): only the tasks of the Inbox, whether or not they have a due date. Dida365 does not list the Inbox in `GET /project`, so the plugin reads it directly with `GET /project/inbox/data`; when a service knows no such alias, it falls back to looking for the Inbox among the lists (id starting with `inbox`, or name Inbox / 收件箱 / 收集箱). If the account has no Inbox, the fence says so.

The **Hide tasks without a due date** switch is applied after the view: it matters for **All undone tasks** and **Inbox**; Today and Next 7 days already leave undated tasks out. The view and the switch are applied while reading the data, so the 120-task limit counts only the tasks the fence will actually show. Changing either one reloads the tasks and uses its own saved cache. Every view has its own empty message, and the header names the current view.

## Setup: the API token

1. Sign in to the web app of the service you use: `https://dida365.com` (Dida365, China) or `https://ticktick.com` (TickTick, International).
2. Open the avatar menu → **Settings** → **Accounts & Security** (账户与安全), create a password under **API password** (API 口令) and copy it.
3. In PecoFence, right-click the fence → Plugin settings: pick the service, paste the password into **API token** (a secret setting, kept encrypted for this Windows account and never written to exports or logs), choose what to show under **Show**, and optionally change the refresh interval and whether undated tasks are shown.

Paste the password as it is: a leading `Bearer ` is accepted and removed by the plugin, which always sends `Authorization: Bearer <token>` itself.

Dida365 and TickTick are separate services: the token and the data of one do not work on the other. If the fence says the token is wrong or expired, create a new API password and paste it again.

## Updating a local copy

PecoFence reads a local plugin in place from the folder you loaded and watches its `plugin.json` and `main.js`. To update, replace the files in that same folder (extract the new zip over it and let it overwrite); do not move the plugin to a new folder.

- About 0.3 s after `main.js` or `plugin.json` is saved, PecoFence starts the plugin's fences again. Your settings (token, service, view, refresh interval) stay.
- If the new `plugin.json` asks for no new permission (a new version, name or setting), it is taken at once. If it asks for more (a new host, another author, layer or id), PecoFence stops the plugin until you click **Load a local plugin…** (加载本地插件…) and choose the same folder again.
- A folder that does not load (for example a half-written file) keeps the old version running; saving the files again retries.

## What is sent, and where

- To `api.dida365.com` (when the service is Dida365) or `api.ticktick.com` (when it is TickTick), and to no other host:
  - `GET /open/v1/project/inbox/data` to read the Inbox (Dida365 leaves it out of the project list);
  - `GET /open/v1/project?limit=200&offset=…` to list the account's lists;
  - `GET /open/v1/project/{projectId}/data` for each task list, to read its undone tasks;
  - `POST /open/v1/project/{projectId}/task/{taskId}/complete`, only when you tick a task in the fence.
- Every request carries the user's own token in the `Authorization: Bearer …` header. No task, file, clipboard or computer data is sent anywhere else. Nothing is sent while no token is set.
- The access token is a `secret` setting; the plugin only puts it in the `Authorization` header of these requests.

## Permissions

- `network`: `api.dida365.com`, `api.ticktick.com` — the Open API requests above.
- `links`: `dida365.com`, `ticktick.com` — the “open the web app” link in the setup card and the task links; both open in the browser only when clicked.
- Nothing else: no clipboard, no files, no programs, no notifications.

## Data kept on this computer

- `cache.json` in the plugin's data folder keeps the last read task titles, list names, due dates and priorities of the current view, tied to a hash of the token plus the view and the hide-undated switch, so the fence shows them at once after a start. It is replaced after each successful refresh and removed with the plugin.
- Settings are kept by PecoFence; the token is kept encrypted by PecoFence as a secret setting.

## Notes

- PecoFence 0.5.7 or later (the view uses containers and HTML checkbox inputs).
- Reading one list takes one request, so a refresh sends as many requests as the account has task lists. The refresh interval is at least one minute; the 30-second timer only checks whether the interval has passed and sends nothing by itself. Keep the default 5 minutes unless you need faster updates.
- The plugin is not affiliated with Dida365 or TickTick.

## Change line

1.2.0: a click on a task opens it in the web app (Dida365 or TickTick) in the browser; the check box still completes it.

1.1.2: the `author` field names the GitHub account ZuoYouCe; no code change. If a local copy was approved with the earlier author name, PecoFence stops it once: choose the same folder again with **Load a local plugin…**.

1.1.1: the Inbox is read with `GET /project/inbox/data` and is included in All undone, Today and Next 7 days too (Dida365 does not list the Inbox in `GET /project`); the Inbox view no longer depends on the name of the list.

1.1.0: the **Show** setting adds Today (with overdue), Next 7 days (with overdue) and Inbox; the header names the current view and each view has its own empty message.

1.0.1: the setup text and link now point to the web app's API password; a pasted `Bearer ` prefix is accepted.

1.0.0: first version.
