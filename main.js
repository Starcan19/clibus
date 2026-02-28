const { app, BrowserWindow, ipcMain, Menu, dialog } = require('electron');
const path = require('path');
const os = require('os');
const { execSync, spawn } = require('child_process');

// node-pty kontrolü
let pty;
try {
    pty = require('node-pty');
} catch (e) {
    console.log('node-pty not available, using fallback');
}

let mainWindow;
let ptyProcess = null;
let startupPath = null;

// Komut satırı argümanlarını kontrol et (sürükle-bırak veya sağ tık menüsü)
function checkStartupPath() {
    const args = process.argv;
    // arg[0] = electron.exe yolu
    // arg[1] = app.js yolu
    // arg[2+] = kullanıcı argümanları
    
    for (let i = 2; i < args.length; i++) {
        const arg = args[i];
        // Klasör mü kontrol et
        try {
            const fs = require('fs');
            if (fs.existsSync(arg) && fs.statSync(arg).isDirectory()) {
                return arg;
            }
        } catch (e) {
            // Geçersiz argüman
        }
    }
    return null;
}

// Başlangıçta klasör yolunu al
startupPath = checkStartupPath();

// Admin yetkisi kontrolü
function isRunningAsAdmin() {
    try {
        if (process.platform === 'win32') {
            execSync('net session', { stdio: 'ignore' });
            return true;
        }
        return process.getuid && process.getuid() === 0;
    } catch (e) {
        return false;
    }
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 800,
        minHeight: 600,
        backgroundColor: '#000000',
        titleBarStyle: 'hidden',
        frame: false,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            enableRemoteModule: true,
            webSecurity: false
        },
        icon: path.join(__dirname, 'icon.png')
    });

    mainWindow.loadFile('index.html');
    
    // Admin durumunu ve başlangıç klasörünü gönder
    mainWindow.webContents.on('did-finish-load', () => {
        mainWindow.webContents.send('admin-status', isRunningAsAdmin());
        if (startupPath) {
            mainWindow.webContents.send('startup-folder', startupPath);
        }
    });
    
    // Right-click context menu - Copy/Paste
    mainWindow.webContents.on('context-menu', (e, params) => {
        const contextMenu = Menu.buildFromTemplate([
            {
                label: 'Kopyala',
                role: 'copy',
                accelerator: 'Ctrl+C'
            },
            {
                label: 'Yapıştır',
                role: 'paste',
                accelerator: 'Ctrl+V'
            },
            { type: 'separator' },
            {
                label: 'Tümünü Seç',
                role: 'selectall'
            }
        ]);
        contextMenu.popup();
    });
}

app.whenReady().then(() => {
    // Admin kontrolü
    if (!isRunningAsAdmin() && process.platform === 'win32') {
        console.log('Not running as admin. Attempting to elevate...');
        
        // UAC ile admin olarak yeniden başlat
        const electronPath = process.execPath;
        const appPath = __dirname;
        
        try {
            spawn('powershell.exe', [
                '-Command',
                `Start-Process '${electronPath}' -ArgumentList '${appPath}' -Verb RunAs`
            ], { detached: true });
            
            app.quit();
            return;
        } catch (e) {
            console.log('Could not elevate privileges:', e);
            // Devam et, admin olmadan
        }
    }
    
    createWindow();
});

app.on('window-all-closed', () => {
    if (ptyProcess) {
        ptyProcess.kill();
    }
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

// Shell başlat - node-pty ile (Admin modunda)
ipcMain.on('start-shell', (event, payload = 'cmd') => {
    if (ptyProcess) {
        ptyProcess.kill();
        ptyProcess = null;
    }

    const shellType = typeof payload === 'string' ? payload : (payload.shellType || 'cmd');
    const initialCols = (typeof payload === 'object' && Number.isInteger(payload.cols)) ? payload.cols : 120;
    const initialRows = (typeof payload === 'object' && Number.isInteger(payload.rows)) ? payload.rows : 30;

    let shell, args;
    
    if (process.platform === 'win32') {
        if (shellType === 'powershell') {
            shell = 'powershell.exe';
            args = ['-NoLogo', '-ExecutionPolicy', 'Bypass'];
        } else {
            shell = 'cmd.exe';
            args = [];
        }
    } else if (process.platform === 'darwin') {
        shell = 'zsh';
        args = ['-l'];
    } else {
        shell = 'bash';
        args = ['-l'];
    }

    if (pty) {
        // node-pty kullanarak gerçek terminal
        ptyProcess = pty.spawn(shell, args, {
            name: 'xterm-256color',
            cols: initialCols,
            rows: initialRows,
            cwd: os.homedir(),
            env: { 
                ...process.env, 
                ELECTRON_IS_ADMIN: isRunningAsAdmin() ? '1' : '0',
                TERM: 'xterm-256color',
                LANG: 'en_US.UTF-8'
            },
            useConpty: true
        });

        ptyProcess.onData((data) => {
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('shell-output', data);
            }
        });

        ptyProcess.onExit(({ exitCode }) => {
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('shell-exit', exitCode);
            }
        });
    } else {
        // Fallback - child_process
        const proc = spawn(shell, args, {
            cwd: os.homedir(),
            env: process.env
        });
        
        ptyProcess = proc;

        ptyProcess.stdout.on('data', (data) => {
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('shell-output', data.toString());
            }
        });

        ptyProcess.stderr.on('data', (data) => {
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('shell-output', data.toString());
            }
        });

        ptyProcess.on('close', (code) => {
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send('shell-exit', code);
            }
        });

        // Input için wrapper
        ptyProcess.write = (data) => {
            ptyProcess.stdin.write(data);
        };
        
        ptyProcess.resize = (cols, rows) => {
            // Windows'ta resize desteklenmeyebilir
        };
        
        ptyProcess.kill = () => {
            ptyProcess.stdin.end();
            ptyProcess.kill();
        };
    }
});

// Komut gönder
ipcMain.on('shell-input', (event, data) => {
    if (ptyProcess && ptyProcess.write) {
        ptyProcess.write(data);
    }
});

// Terminal yeniden boyutlandırma
ipcMain.on('resize-shell', (event, { cols, rows }) => {
    if (ptyProcess && ptyProcess.resize) {
        try {
            ptyProcess.resize(cols, rows);
        } catch (e) {
            console.log('Resize error:', e);
        }
    }
});

// Shell'i sonlandır
ipcMain.on('kill-shell', () => {
    if (ptyProcess) {
        ptyProcess.kill();
        ptyProcess = null;
    }
});

// Pencere kontrolleri
ipcMain.on('minimize-window', () => {
    mainWindow.minimize();
});

ipcMain.on('maximize-window', () => {
    if (mainWindow.isMaximized()) {
        mainWindow.unmaximize();
    } else {
        mainWindow.maximize();
    }
});

ipcMain.on('close-window', () => {
    mainWindow.close();
});

// Klasör seçici dialog
ipcMain.on('select-folder', async () => {
    if (!mainWindow) return;
    
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openDirectory'],
        title: 'Klasör Seç - Terminal bu dizinde açılacak',
        buttonLabel: 'Bu Klasörde Aç'
    });
    
    if (!result.canceled && result.filePaths.length > 0) {
        const folderPath = result.filePaths[0];
        mainWindow.webContents.send('selected-folder', folderPath);
    }
});
