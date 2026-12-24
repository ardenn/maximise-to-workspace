# Maximise to Workspace

A GNOME Shell extension that moves maximised or fullscreen windows to a dedicated empty workspace, keeping your main workspace clean and uncluttered.

## How it works

- **Maximise or go fullscreen** - if the window shares its monitor with other windows, a new workspace is inserted
  right after the current one and the window moves there, so the switch is always a single step.
- **Unmaximise, exit fullscreen or close** - you are taken back to the workspace the window came from, and the inserted
  workspace is removed.
- **Already alone** - if a window is the only one on its monitor when maximised, it stays put.

## Multiple monitors

Only windows on the same monitor count towards crowding, so maximising a window on one monitor is unaffected by
windows on another.

- **Workspaces on all displays** (`org.gnome.mutter workspaces-only-on-primary` set to `false`) - windows on every
  monitor are handled.
- **Workspaces on primary display only** (the GNOME default) - secondary monitors have no workspaces of their own, so
  windows there are left alone. A window that moves to a secondary monitor while relocated is simply forgotten.

To use the extension on every monitor, switch to workspaces on all displays:

```bash
gsettings set org.gnome.mutter workspaces-only-on-primary false
```

Or choose **Settings → Multitasking → Multi-Monitor → Workspaces on all displays**.

In this mode GNOME switches workspaces on all monitors together, so relocating a window on one monitor also switches the
others to the new workspace until you switch back or unmaximise.

## Features

- Triggers on both GNOME maximise (`Super+↑`) and true fullscreen (e.g. `F11`, video players)
- Per-monitor crowding checks on multi-monitor setups
- Never moves you more than one workspace away
- Only removes workspaces it created itself
- No settings or configuration required
- Handles windows that are already maximised or fullscreen when the extension is enabled

## Requirements

- GNOME Shell 50

## Installation

### From a GitHub release

Download `maximise-to-workspace@ardenn.github.io.zip` from the
[latest release](https://github.com/ardenn/maximise-to-workspace/releases/latest), then:

```bash
gnome-extensions install --force maximise-to-workspace@ardenn.github.io.zip
```

Log out and back in, then enable it as below.

### From source

```bash
git clone https://github.com/ardenn/maximise-to-workspace.git
ln -s "$PWD/maximise-to-workspace" \
  ~/.local/share/gnome-shell/extensions/maximise-to-workspace@ardenn.github.io
```

Log out and back in, then enable the extension:

```bash
gnome-extensions enable maximise-to-workspace@ardenn.github.io
```

Or toggle it via the **Extensions** app.

## Uninstallation

```bash
gnome-extensions disable maximise-to-workspace@ardenn.github.io
rm ~/.local/share/gnome-shell/extensions/maximise-to-workspace@ardenn.github.io
```

## Troubleshooting

Check the GNOME Shell log for any errors:

```bash
journalctl -f /usr/bin/gnome-shell
```

## Acknowledgements

Inspired by:

- [gnome-shell-extension-maximize-to-workspace](https://github.com/rliang/gnome-shell-extension-maximize-to-workspace) by rliang - maximise trigger and restore pattern
- [kiwi-kemma](https://github.com/kem-a/kiwi-kemma/blob/main/apps/moveFullscreenWindow.js) by kem-a - modern ES-module API and workspace lifecycle management
