# PecoFence plugins

Community plugins for [PecoFence](https://github.com/DayuanJiang/PecoFence): small tools that live
in a fence on the Windows desktop. Users install them from PecoFence's settings.

**Writing a plugin?** Point your coding agent at [AGENTS.md](AGENTS.md). It explains how a plugin
works, the review rules, and the self-checks to run before you open a pull request. Pull
requests are checked and merged automatically when they pass.

**Found a plugin that misbehaves?** Use the *Report a plugin* issue form.

Plugins are JavaScript that PecoFence runs in a fence: a small engine inside PecoFence, or a web
page. A plugin can do only what its manifest lists, and PecoFence shows that list before you
install it. Every version is checked and reviewed automatically before it reaches the list.

## For the maintainer

What the automation needs from the repository's owner, outside the files here:

- `.github/workflows/checks.yml`, `PECOFENCE_COMMIT`: a commit pushed to `DayuanJiang/PecoFence`
  that has the plugin host PecoFence ships and `crates/plugin-check`. Set it after pushing
  PecoFence, and raise it whenever the plugin host changes; a commit that is not pushed makes
  every run check fail.
- The Actions secret `INDEX_SIGNING_KEY` (from `tools/make-key.py`), whose public key is in
  PecoFence's `crates/core/src/plugins.rs`.
- The AWS role `pecofence-plugins-review`, which only `review.yml` on `main` can assume.
- You may update any author's plugin (AGENTS.md section 9): a pull request of yours with a higher
  version and the `author` field unchanged goes through the same checks, review and merge as the
  author's own. Its README's change line says that the store's owner made the change.
- Pictures: you may add or replace any plugin's `screenshot.png` and `screenshot.zh.png` without
  a new version (AGENTS.md section 9). One picture file of one plugin goes through the checks,
  the review and the automatic merge. More than one picture file in a pull request is checked
  by `tools/check.py --pictures` only; there is no review, so you merge that pull request
  yourself. The index names the Chinese picture in an entry's `pictures`, not in its `files`:
  PecoFence 0.5.0 to 0.5.2 leave out a plugin whose `files` list a name they do not know.
- Settings › Actions › General, approval for fork pull request workflows: *Require approval for
  first-time contributors who are new to GitHub*, the least strict choice. The checks run with a
  read-only token and no secrets, so they need no approval to be safe; the review comes only
  after them, so a stricter choice would hold every new author's pull request until you approve
  its checks. A pull request from an account new to GitHub still waits for you: its review and
  its auto-merge start once you approved its checks and they completed.
- No Actions policy is needed: the review and the auto-merge start from the completed checks
  (`workflow_run`), which GitHub's default policy for public repositories (it blocks
  `pull_request_target` since 2026-12-02) lets through. To have a commit reviewed again, run its
  checks again (the pull request's Checks tab, *Re-run all jobs*).
