# Zen Dida Focus

A Pomodoro / focus widget for PecoFence, styled after the official Dida365 focus
widget, that saves every completed session straight into Dida365 or TickTick
focus statistics.

## How it works
- The widget itself counts down (it does not need the Dida365 desktop app or its
  mini Pomodoro window to be open).
- When a session ends (or you press Stop after at least 30 seconds), the widget
  writes a focus record through the official Open API `POST /open/v1/focus`.
- Only `POST /open/v1/focus` is sent, carrying the start time, end time and duration
  together with the user's own token to the chosen host; nothing else is read.
- The official Dida365 / TickTick focus statistics and heat map read the same
  table, so sessions appear there alongside sessions started inside the app.

## Supported services
- Dida365 (China mainland): `api.dida365.com`
- TickTick (international): `api.ticktick.com`

Pick the service in plugin settings and paste your own API token into the
encrypted "API token" field. The token is stored with Windows DPAPI, not in
plain text in the config file.

## Settings
- Service: Dida365 / TickTick
- API token (secret): your personal Open API token
- Focus length (minutes): default 25

## Permissions
- Network: `api.dida365.com`, `api.ticktick.com` only.
- No clipboard, no system commands, no file access outside the plugin's data.

## Note
The Open API writes focus data but cannot start or pause the app's built-in
mini Pomodoro window. This widget is the timer; Dida365 / TickTick is the
single place where all focus records are collected.
