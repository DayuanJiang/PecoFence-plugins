// The plugin's commands (the fence menu and the shortcuts the user gives them) reach main.js only.
// The page does the work, so each command is handed to it.
pf.on("command", (e) => {
  pf.post({ command: e.id });
});
