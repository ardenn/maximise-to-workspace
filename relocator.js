// SPDX-License-Identifier: GPL-3.0-or-later
// SPDX-FileCopyrightText: 2026 ardenn.github.io

// Generated with AI for personal use.
// Do NOT upload to extensions.gnome.org (EGO) unless you understand JavaScript
// and can maintain this code.

import GLib from 'gi://GLib';
import Meta from 'gi://Meta';

import * as Workspaces from './workspaces.js';

// Long enough for the workspace switch animation to finish before a workspace is removed.
const CLEANUP_DELAY_MS = 300;

const STATE_SIGNALS = ['notify::fullscreen', 'notify::maximized-horizontally', 'notify::maximized-vertically'];

/**
 * Moves windows that become maximised or fullscreen onto a new workspace inserted right after the
 * one they came from, and returns them there once they are neither. Inserted workspaces are removed
 * once vacated.
 */
export class WindowRelocator {
    constructor() {
        this._windowSignals = new Map();
        this._pendingEvaluations = new Map();
        this._origins = new Map();
        this._insertedWorkspaces = new Map();
        this._cleanupSourceId = null;

        this._windowCreatedId = global.display.connect('window-created', (_display, win) => this._trackWindow(win));
        for (const actor of global.get_window_actors())
            this._trackWindow(actor.meta_window);
    }

    destroy() {
        if (this._cleanupSourceId) {
            GLib.Source.remove(this._cleanupSourceId);
            this._cleanupSourceId = null;
        }
        for (const sourceId of this._pendingEvaluations.values())
            GLib.Source.remove(sourceId);
        this._pendingEvaluations.clear();

        global.display.disconnect(this._windowCreatedId);
        for (const [win, signalIds] of this._windowSignals)
            signalIds.forEach(id => win.disconnect(id));
        this._windowSignals.clear();

        this._origins.clear();
        this._insertedWorkspaces.clear();
    }

    _trackWindow(win) {
        if (win.window_type !== Meta.WindowType.NORMAL || this._windowSignals.has(win))
            return;

        const signalIds = STATE_SIGNALS.map(signal => win.connect(signal, () => this._scheduleEvaluation(win)));
        signalIds.push(win.connect('unmanaged', () => this._untrackWindow(win)));
        this._windowSignals.set(win, signalIds);

        if (Workspaces.isProminent(win))
            this._scheduleEvaluation(win);
    }

    _untrackWindow(win) {
        const sourceId = this._pendingEvaluations.get(win);
        if (sourceId)
            GLib.Source.remove(sourceId);
        this._pendingEvaluations.delete(win);

        this._windowSignals.get(win).forEach(id => win.disconnect(id));
        this._windowSignals.delete(win);

        if (this._origins.delete(win))
            this._scheduleCleanup();
    }

    _scheduleEvaluation(win) {
        const existingSourceId = this._pendingEvaluations.get(win);
        if (existingSourceId)
            GLib.Source.remove(existingSourceId);
        // Coalesces the separate horizontal and vertical maximise notifications into one evaluation.
        const sourceId = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this._pendingEvaluations.delete(win);
            this._evaluate(win);
            return GLib.SOURCE_REMOVE;
        });
        this._pendingEvaluations.set(win, sourceId);
    }

    _evaluate(win) {
        const prominent = Workspaces.isProminent(win);
        if (prominent && !this._origins.has(win))
            this._relocate(win);
        else if (!prominent && this._origins.has(win))
            this._restore(win);
    }

    _relocate(win) {
        // Windows on secondary monitors are sticky when workspaces only span the primary monitor.
        if (win.is_on_all_workspaces())
            return;

        const origin = win.get_workspace();
        const monitor = win.get_monitor();
        if (Workspaces.isMonitorFree(origin, monitor, win))
            return;

        const workspace = Workspaces.insertWorkspaceAfter(origin);
        this._insertedWorkspaces.set(workspace, origin);
        this._origins.set(win, origin);
        Workspaces.moveAndFocus(win, workspace);
    }

    _restore(win) {
        const origin = this._origins.get(win);
        this._origins.delete(win);

        if (!win.is_on_all_workspaces())
            Workspaces.moveAndFocus(win, Workspaces.exists(origin) ? origin : Workspaces.primaryWorkspace());
        this._scheduleCleanup();
    }

    _scheduleCleanup() {
        if (this._cleanupSourceId)
            GLib.Source.remove(this._cleanupSourceId);
        this._cleanupSourceId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, CLEANUP_DELAY_MS, () => {
            this._cleanupSourceId = null;
            this._removeVacatedWorkspaces();
            return GLib.SOURCE_REMOVE;
        });
    }

    _removeVacatedWorkspaces() {
        for (const [workspace, origin] of this._insertedWorkspaces) {
            if (!Workspaces.exists(workspace)) {
                this._insertedWorkspaces.delete(workspace);
            } else if (!Workspaces.isEmpty(workspace)) {
                continue;
            } else if (workspace.active) {
                const fallback = Workspaces.exists(origin) ? origin : Workspaces.primaryWorkspace();
                fallback.activate(global.get_current_time());
                this._scheduleCleanup();
            } else {
                this._insertedWorkspaces.delete(workspace);
                // GNOME Shell already removes empty workspaces when they are dynamic.
                if (!Meta.prefs_get_dynamic_workspaces())
                    global.workspace_manager.remove_workspace(workspace, global.get_current_time());
            }
        }
    }
}
