# Contributing

## How it works

A window is *prominent* when it is maximised or fullscreen. When a window becomes prominent and shares its monitor
with other windows on its workspace, a new workspace is inserted immediately after that workspace and the window is
moved there, so switching is always a one-step slide. When it stops being prominent it is returned to the workspace it
came from (or workspace 0 if that no longer exists). If a relocated window is closed, the view switches back to its
origin. Vacated inserted workspaces are removed: by GNOME Shell when workspaces are dynamic, and by the extension
otherwise. Workspaces the extension did not insert are never removed.

Windows on all workspaces are ignored. With `workspaces-only-on-primary` (the GNOME default), that covers every window
on a secondary monitor.

---

## Architecture

The code follows the GJS guide's [extension best practices][best-practices] and targets a single GNOME Shell version.

| File | Responsibility |
|---|---|
| `extension.js` | Entry point. `enable()` creates a `WindowRelocator`; `disable()` destroys it. |
| `relocator.js` | `WindowRelocator`: owns every signal connection, timeout and piece of state, and cleans them up in `destroy()`. |
| `workspaces.js` | Stateless helpers for querying windows and workspaces, and moving windows between them. |

### State (`WindowRelocator`)

| Field | Type | Purpose |
|---|---|---|
| `_windowSignals` | `Map<MetaWindow, number[]>` | Per-window signal IDs, disconnected on `unmanaged` or `destroy()` |
| `_pendingEvaluations` | `Map<MetaWindow, number>` | One debounced evaluation timeout per window |
| `_origins` | `Map<MetaWindow, MetaWorkspace>` | Relocated windows and the workspace each came from |
| `_insertedWorkspaces` | `Map<MetaWorkspace, MetaWorkspace>` | Inserted workspaces and the origin each was placed after |
| `_cleanupSourceId` | `number \| null` | Debounced timeout for removing vacated workspaces |

### Signal flow

```
global.display 'window-created' ──► _trackWindow (NORMAL windows only)
  per-window 'notify::fullscreen'
             'notify::maximized-horizontally'
             'notify::maximized-vertically' ──► _scheduleEvaluation ──► _evaluate
                                                  prominent, not relocated ──► _relocate
                                                  not prominent, relocated ──► _restore ──► _scheduleCleanup
  per-window 'unmanaged' ──► _untrackWindow ──► _scheduleCleanup (if relocated)
```

The constructor also calls `_trackWindow` for every existing window, which picks up windows that are already prominent.
Evaluations run on idle, one per window, so the separate horizontal and vertical maximise notifications produce a
single move with no perceptible delay. Cleanup waits 300 ms so the workspace switch animation finishes first.

---

## Key GNOME Shell APIs

| API | Notes |
|---|---|
| `MetaWindow.is_maximized()` / `is_fullscreen()` | `is_maximized()` is true only when maximised on both axes |
| `MetaWindow.get_monitor()` | Monitor index used for per-monitor crowding checks |
| `MetaWindow.is_on_all_workspaces()` | True for sticky windows, including secondary-monitor windows with `workspaces-only-on-primary` |
| `MetaWorkspace.activate_with_focus(win, timestamp)` | Switches to the workspace and focuses the given window in one call |
| `MetaWorkspaceManager.append_new_workspace` / `reorder_workspace` | Inserting a workspace after the origin |
| `MetaWorkspaceManager.remove_workspace` | Only called when dynamic workspaces are off, to avoid racing GNOME Shell |

---

## Development setup

```bash
git clone https://github.com/ardenn/maximise-to-workspace.git
ln -sf "$PWD/maximise-to-workspace" \
  ~/.local/share/gnome-shell/extensions/maximise-to-workspace@ardenn.github.io
gnome-extensions enable maximise-to-workspace@ardenn.github.io
```

GNOME Shell caches extension modules, so after editing, log out and back in (or use a nested shell, see below).
To re-run `enable()` without reloading code, toggle the extension:

```bash
gnome-extensions disable maximise-to-workspace@ardenn.github.io
gnome-extensions enable maximise-to-workspace@ardenn.github.io
```

Watch for runtime errors:

```bash
journalctl -f /usr/bin/gnome-shell
```

---

## Releasing

Releases are published as GitHub Releases. `metadata.json` uses a plain integer `version`; increment it by 1 for each
release.

**Steps:**

1. Bump `version` in `metadata.json` and commit.
2. Push a version tag — CI will build the zip and attach it to a GitHub Release automatically:
   ```bash
   git tag v<n>
   git push origin v<n>
   ```

To build the zip locally without tagging:
```bash
bash scripts/package.sh
```

### Publishing to extensions.gnome.org (optional)

Not currently used, but kept in case the extension is ever submitted:

1. Review every `.js` file and remove the "Generated with AI for personal use" notice. EGO reviewers flag submissions
   that still contain it.
2. Download the zip from the GitHub Release page.
3. Upload it to [extensions.gnome.org](https://extensions.gnome.org):
   - First release: **Your Extensions → New Extension**
   - Subsequent releases: **Upload new version**
4. Await manual review from the EGO team.

---

## Testing checklist

Test multi-monitor behaviour in a nested shell with two virtual monitors:

```bash
dbus-run-session -- gnome-shell --devkit --wayland --virtual-monitor 1920x1080 --virtual-monitor 1920x1080
```

- [ ] Two windows on the same monitor → maximise one → a workspace is inserted right after, window moves, focus follows
- [ ] Unmaximise → one-step slide back to the original workspace; the inserted workspace is removed
- [ ] Maximise a window on workspace 1 while workspace 2 is occupied → inserted between them
- [ ] F11 fullscreen on a crowded monitor → same move behaviour
- [ ] Exit fullscreen while still maximised → no restore yet; unmaximise → restores
- [ ] Single window on its monitor, maximise → stays put; unmaximise → no move
- [ ] Close a relocated window → view returns to the original workspace; the inserted workspace is removed
- [ ] Repeat with dynamic workspaces off → workspace count returns to the configured number
- [ ] `workspaces-only-on-primary` false, one window per monitor → maximise either → stays put
- [ ] `workspaces-only-on-primary` false, two windows on monitor 2 → maximise one → moves to an inserted workspace
- [ ] `workspaces-only-on-primary` true → maximise a window on the secondary monitor → nothing happens
- [ ] Disable the extension while windows are relocated → no errors in `journalctl -f /usr/bin/gnome-shell`

[best-practices]: https://gjs.guide/extensions/review-guidelines/best-practices.html
