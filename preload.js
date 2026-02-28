const { contextBridge, ipcRenderer, clipboard } = require('electron');
const fs = require('fs');
const path = require('path');

const CHANNELS = Object.freeze({
    SHELL_OUTPUT: 'shell-output',
    SHELL_EXIT: 'shell-exit',
    ADMIN_STATUS: 'admin-status',
    STARTUP_FOLDER: 'startup-folder',
    SELECTED_FOLDER: 'selected-folder'
});

function getDropTargetDirectory(inputPath) {
    try {
        if (!inputPath || !fs.existsSync(inputPath)) {
            return null;
        }

        const stats = fs.statSync(inputPath);
        if (stats.isDirectory()) {
            return inputPath;
        }

        return path.dirname(inputPath);
    } catch (error) {
        return null;
    }
}

function toSafeString(value, maxLength = 32768) {
    if (typeof value !== 'string') return '';
    return value.slice(0, maxLength);
}

function toSafeInteger(value, fallback, min, max) {
    if (!Number.isInteger(value)) return fallback;
    return Math.max(min, Math.min(max, value));
}

function onChannel(channel, listener) {
    if (typeof listener !== 'function') {
        return () => {};
    }

    const wrapped = (_event, ...args) => listener(...args);
    ipcRenderer.on(channel, wrapped);
    return () => ipcRenderer.removeListener(channel, wrapped);
}

contextBridge.exposeInMainWorld('electronAPI', {
    shell: {
        start: (payload = {}) => {
            const shellType = payload?.shellType === 'powershell' ? 'powershell' : 'cmd';
            const cols = toSafeInteger(payload?.cols, 120, 40, 500);
            const rows = toSafeInteger(payload?.rows, 30, 10, 200);
            ipcRenderer.send('start-shell', { shellType, cols, rows });
        },
        input: (data) => {
            const safe = toSafeString(data);
            if (!safe) return;
            ipcRenderer.send('shell-input', safe);
        },
        resize: (payload = {}) => {
            const cols = toSafeInteger(payload?.cols, 120, 40, 500);
            const rows = toSafeInteger(payload?.rows, 30, 10, 200);
            ipcRenderer.send('resize-shell', { cols, rows });
        },
        kill: () => ipcRenderer.send('kill-shell'),
        onOutput: (listener) => onChannel(CHANNELS.SHELL_OUTPUT, listener),
        onExit: (listener) => onChannel(CHANNELS.SHELL_EXIT, listener)
    },
    app: {
        minimize: () => ipcRenderer.send('minimize-window'),
        maximize: () => ipcRenderer.send('maximize-window'),
        close: () => ipcRenderer.send('close-window'),
        selectFolder: () => ipcRenderer.send('select-folder'),
        onAdminStatus: (listener) => onChannel(CHANNELS.ADMIN_STATUS, listener),
        onStartupFolder: (listener) => onChannel(CHANNELS.STARTUP_FOLDER, listener),
        onSelectedFolder: (listener) => onChannel(CHANNELS.SELECTED_FOLDER, listener)
    },
    clipboardReadText: () => clipboard.readText(),
    clipboardWriteText: (text) => clipboard.writeText(String(text ?? '')),
    getDropTargetDirectory
});
