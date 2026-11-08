// SPDX-License-Identifier: GPL-3.0-or-later
// SPDX-FileCopyrightText: 2026 ardenn.github.io

// Generated with AI for personal use.
// Do NOT upload to extensions.gnome.org (EGO) unless you understand JavaScript
// and can maintain this code.

export function isProminent(win) {
    return win.is_maximized() || win.is_fullscreen();
}

function workspaceWindows(workspace) {
    return workspace.list_windows().filter(win => !win.is_on_all_workspaces());
}

export function isEmpty(workspace) {
    return workspaceWindows(workspace).length === 0;
}

export function isMonitorFree(workspace, monitor, ignoredWindow = null) {
    return workspaceWindows(workspace)
        .every(win => win === ignoredWindow || win.get_monitor() !== monitor);
}

function allWorkspaces() {
    const manager = global.workspace_manager;
    return Array.from({length: manager.get_n_workspaces()}, (_, i) => manager.get_workspace_by_index(i));
}

export function exists(workspace) {
    return allWorkspaces().includes(workspace);
}

export function primaryWorkspace() {
    return global.workspace_manager.get_workspace_by_index(0);
}

export function insertWorkspaceAfter(workspace) {
    const manager = global.workspace_manager;
    const inserted = manager.append_new_workspace(false, global.get_current_time());
    manager.reorder_workspace(inserted, workspace.index() + 1);
    return inserted;
}

export function moveAndFocus(win, workspace) {
    win.change_workspace(workspace);
    workspace.activate_with_focus(win, global.get_current_time());
}
