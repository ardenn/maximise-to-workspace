// SPDX-License-Identifier: GPL-3.0-or-later
// SPDX-FileCopyrightText: 2026 ardenn.github.io

// Generated with AI for personal use.
// Do NOT upload to extensions.gnome.org (EGO) unless you understand JavaScript
// and can maintain this code.

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {WindowRelocator} from './relocator.js';

export default class MaximiseToWorkspaceExtension extends Extension {
    enable() {
        this._relocator = new WindowRelocator();
    }

    disable() {
        this._relocator.destroy();
        this._relocator = null;
    }
}
