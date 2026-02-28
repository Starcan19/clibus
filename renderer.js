function createNoopElectronAPI() {
    const noop = () => {};
    const noopUnsub = () => noop;
    return {
        shell: {
            start: noop,
            input: noop,
            resize: noop,
            kill: noop,
            onOutput: noopUnsub,
            onExit: noopUnsub
        },
        app: {
            minimize: noop,
            maximize: noop,
            close: noop,
            selectFolder: noop,
            onAdminStatus: noopUnsub,
            onStartupFolder: noopUnsub,
            onSelectedFolder: noopUnsub
        },
        clipboardReadText: () => '',
        clipboardWriteText: noop,
        getDropTargetDirectory: () => null
    };
}

const electronAPI = window.electronAPI || createNoopElectronAPI();
const DEFAULT_CLI_LIST = [
    { id: 101, name: 'Claude', command: 'claude', installCmd: null, version: '1.0.0', color: 'color-purple', type: 'model' },
    { id: 102, name: 'Gemini', command: 'gemini', installCmd: null, version: '1.0.0', color: 'color-blue', type: 'model' },
    { id: 103, name: 'ChatGPT', command: 'chatgpt', installCmd: null, version: '1.0.0', color: 'color-green', type: 'model' },
    { id: 1, name: 'Node.js', command: 'node', installCmd: null, version: '1.0.0', color: 'color-green' },
    { id: 2, name: 'npm', command: 'npm', installCmd: null, version: '1.0.0', color: 'color-red' },
    { id: 3, name: 'pnpm', command: 'pnpm', installCmd: 'npm install -g pnpm', version: '1.0.0', color: 'color-orange' },
    { id: 4, name: 'TypeScript', command: 'tsc', installCmd: 'npm install -g typescript', version: '1.0.0', color: 'color-blue' },
    { id: 5, name: 'Vue CLI', command: 'vue', installCmd: 'npm install -g @vue/cli', version: '1.0.0', color: 'color-green' },
    { id: 6, name: 'NestJS', command: 'nest', installCmd: 'npm install -g @nestjs/cli', version: '1.0.0', color: 'color-red' },
    { id: 7, name: 'Angular', command: 'ng', installCmd: 'npm install -g @angular/cli', version: '1.0.0', color: 'color-red' },
    { id: 8, name: 'Expo', command: 'expo', installCmd: 'npm install -g expo-cli', version: '1.0.0', color: 'color-purple' },
    { id: 9, name: 'Vite', command: 'vite', installCmd: 'npm install -g vite', version: '1.0.0', color: 'color-purple' },
    { id: 10, name: 'Git', command: 'git', installCmd: null, version: '1.0.0', color: 'color-orange' }
];

function cloneDefaultCliList() {
    return DEFAULT_CLI_LIST.map((item) => ({ ...item }));
}

function ensureModelEntries(list) {
    if (!Array.isArray(list)) {
        return cloneDefaultCliList();
    }

    const hasModel = list.some((item) => item && item.type === 'model');
    if (hasModel) {
        return list;
    }

    const defaultModels = cloneDefaultCliList().filter((item) => item.type === 'model');
    return [...defaultModels, ...list];
}

function safeParseJSON(raw, fallback) {
    if (typeof raw !== 'string' || raw.length === 0) {
        return fallback;
    }

    try {
        return JSON.parse(raw);
    } catch (error) {
        return fallback;
    }
}

class SimpleFitAddon {
    activate(term) {
        this.term = term;
    }

    fit() {}

    proposeDimensions() {
        if (!this.term || !this.term.container) {
            return { cols: 100, rows: 30 };
        }

        const rect = this.term.container.getBoundingClientRect();
        return {
            cols: Math.max(80, Math.floor(rect.width / 8)),
            rows: Math.max(24, Math.floor(rect.height / 18))
        };
    }
}

class SimpleTerminal {
    constructor() {
        this.cols = 100;
        this.rows = 30;
        this.outputEl = null;
        this.inputEl = null;
        this.container = null;
        this.dataListeners = [];
        this.keyEventHandler = null;
    }

    loadAddon(addon) {
        if (addon && typeof addon.activate === 'function') {
            addon.activate(this);
        }
    }

    open(element) {
        this.container = element;
        this.container.innerHTML = '';
        this.container.style.background = '#000000';
        this.container.style.color = '#c0c0c0';
        this.container.style.fontFamily = 'Consolas, "Courier New", monospace';
        this.container.style.fontSize = '14px';
        this.container.style.display = 'flex';
        this.container.style.flexDirection = 'column';
        this.container.style.height = '100%';

        this.outputEl = document.createElement('pre');
        this.outputEl.style.margin = '0';
        this.outputEl.style.padding = '10px';
        this.outputEl.style.flex = '1';
        this.outputEl.style.overflow = 'auto';
        this.outputEl.style.whiteSpace = 'pre-wrap';
        this.outputEl.style.wordBreak = 'break-word';

        this.inputEl = document.createElement('textarea');
        this.inputEl.setAttribute('aria-label', 'Terminal Input');
        this.inputEl.spellcheck = false;
        this.inputEl.style.height = '1px';
        this.inputEl.style.opacity = '0';
        this.inputEl.style.pointerEvents = 'none';
        this.inputEl.style.position = 'absolute';

        const emitInput = (value) => {
            this.dataListeners.forEach((listener) => listener(value));
        };

        this.container.addEventListener('mousedown', () => this.inputEl.focus());
        this.inputEl.addEventListener('keydown', (event) => {
            if (this.keyEventHandler && this.keyEventHandler(event) === false) {
                event.preventDefault();
                return;
            }

            const keyMap = {
                Enter: '\r',
                Tab: '\t',
                Backspace: '\x7f',
                ArrowUp: '\x1b[A',
                ArrowDown: '\x1b[B',
                ArrowRight: '\x1b[C',
                ArrowLeft: '\x1b[D'
            };

            if (keyMap[event.key]) {
                event.preventDefault();
                emitInput(keyMap[event.key]);
                return;
            }

            if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
                event.preventDefault();
                emitInput(event.key);
            }
        });

        this.container.appendChild(this.outputEl);
        this.container.appendChild(this.inputEl);
        this.inputEl.focus();
    }

    onData(listener) {
        if (typeof listener === 'function') {
            this.dataListeners.push(listener);
        }
    }

    attachCustomKeyEventHandler(listener) {
        this.keyEventHandler = listener;
    }

    write(value) {
        if (!this.outputEl) return;
        this.outputEl.textContent += String(value ?? '');

        if (this.outputEl.textContent.length > 1000000) {
            this.outputEl.textContent = this.outputEl.textContent.slice(-500000);
        }

        this.outputEl.scrollTop = this.outputEl.scrollHeight;
    }

    writeln(value) {
        this.write(`${value}\n`);
    }

    clear() {
        if (this.outputEl) {
            this.outputEl.textContent = '';
        }
    }

    resize(cols, rows) {
        this.cols = cols;
        this.rows = rows;
    }

    hasSelection() {
        const selection = window.getSelection();
        return !!selection && String(selection).length > 0;
    }

    getSelection() {
        const selection = window.getSelection();
        return selection ? String(selection) : '';
    }

    clearSelection() {
        const selection = window.getSelection();
        if (selection) {
            selection.removeAllRanges();
        }
    }
}

const TerminalImpl = window.Terminal || SimpleTerminal;
const FitAddonImpl = (window.FitAddon && window.FitAddon.FitAddon) || SimpleFitAddon;

let cliList = safeParseJSON(localStorage.getItem('cliList'), cloneDefaultCliList());
if (!Array.isArray(cliList)) {
    cliList = cloneDefaultCliList();
}
cliList = ensureModelEntries(cliList);

let activeCLI = null;
let terminal = null;
let fitAddon = null;
let shellActive = false;
let currentShell = 'cmd';
let yoloMode = !!safeParseJSON(localStorage.getItem('yoloMode'), false);

// Init
document.addEventListener('DOMContentLoaded', () => {
    bindStaticButtons();
    renderCLIList();
    setupIPCListeners();
    updateShellButtons();
    setupDragAndDrop();
    bindYoloToggle();
    applyYoloUI();
    setTerminalTitle();
    if (!window.electronAPI) {
        showNotification('Electron bridge unavailable', 'error');
    }
});

function bindStaticButtons() {
    const bindings = [
        ['headerBtnCmd', () => switchShell('cmd')],
        ['headerBtnPs', () => switchShell('powershell')],
        ['btnSelectFolder', () => selectFolder()],
        ['btnMinimize', () => minimizeWindow()],
        ['btnMaximize', () => maximizeWindow()],
        ['btnClose', () => closeWindow()],
        ['btnAddCli', () => openAddModal()],
        ['btnScanCli', () => scanInstalledPackages()],
        ['btnClearTerminal', () => clearTerminal()],
        ['btnKillShell', () => killShell()],
        ['btnStartTerminal', () => startTerminal()],
        ['btnCloseAddModal', () => closeAddModal()],
        ['btnConfirmAddCli', () => addCLI()],
        ['btnCloseDeleteModal', () => closeDeleteModal()],
        ['btnConfirmDelete', () => confirmDelete()]
    ];

    bindings.forEach(([id, handler]) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('click', handler);
        }
    });
}
        // Drag and Drop - Klasor surukleme
        function setupDragAndDrop() {
            const appContainer = document.querySelector('.app-container');
            
            document.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!document.getElementById('dropOverlay')) {
                    const overlay = document.createElement('div');
                    overlay.id = 'dropOverlay';
                    overlay.style.cssText = `
                        position: fixed;
                        top: 0;
                        left: 0;
                        right: 0;
                        bottom: 0;
                        background: rgba(88, 166, 255, 0.2);
                        border: 3px dashed var(--accent-blue);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        z-index: 9999;
                        pointer-events: none;
                    `;
                    overlay.innerHTML = `
                        <div style="
                            background: var(--bg-panel);
                            padding: 30px 50px;
                            border-radius: 12px;
                            border: 1px solid var(--border-color);
                            text-align: center;
                        ">
                            <div style="font-size: 48px; margin-bottom: 10px;">[DIR]</div>
                            <div style="font-size: 18px; font-weight: 600;">Klasoru Birakin</div>
                            <div style="font-size: 13px; color: var(--text-secondary); margin-top: 5px;">
                                Terminal bu dizinde acilacak
                            </div>
                        </div>
                    `;
                    document.body.appendChild(overlay);
                }
            });
            
            document.addEventListener('dragleave', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const overlay = document.getElementById('dropOverlay');
                if (overlay && !e.relatedTarget) {
                    overlay.remove();
                }
            });
            
            document.addEventListener('drop', (e) => {
                e.preventDefault();
                e.stopPropagation();
                
                const overlay = document.getElementById('dropOverlay');
                if (overlay) {
                    overlay.remove();
                }
                
                const files = e.dataTransfer.files;
                if (files.length > 0) {
                    const file = files[0];
                    const path = file.path;
                    
                    const targetDir = electronAPI.getDropTargetDirectory(path);
                    if (targetDir) {
                        openFolderInTerminal(targetDir);
                    }
                }
            });
        }
        
        function openFolderInTerminal(folderPath) {
            if (!shellActive) {
                startTerminal();
            }
            
            setTimeout(() => {
                let cdCommand;
                if (currentShell === 'powershell') {
                    cdCommand = `cd "${folderPath}"\r`;
                } else {
                    cdCommand = `cd /d "${folderPath}"\r`;
                }
                electronAPI.shell.input( cdCommand);
            }, 200);
        }

        function setupIPCListeners() {
            electronAPI.shell.onOutput( (data) => {
                if (terminal) {
                    terminal.write(data);
                }
            });

            electronAPI.shell.onExit( (code) => {
                shellActive = false;
                updateStatus(false);
                if (terminal) {
                    terminal.writeln(`\r\n\x1b[31m[Process exited with code ${code}]\x1b[0m`);
                }
            });

            electronAPI.app.onAdminStatus( (isAdmin) => {
                const badge = document.getElementById('adminBadge');
                const shellBtns = document.querySelectorAll('.shell-toggle-btn');
                
                if (isAdmin) {
                    badge.style.display = 'flex';
                    shellBtns.forEach(btn => {
                        btn.classList.add('admin-active');
                    });
                } else {
                    badge.style.display = 'none';
                    shellBtns.forEach(btn => {
                        btn.classList.remove('admin-active');
                    });
                }
                
                window.isAdminMode = isAdmin;
            });

            electronAPI.app.onStartupFolder( (folderPath) => {
                console.log('Startup folder received:', folderPath);
                openFolderInTerminal(folderPath);
            });

            electronAPI.app.onSelectedFolder( (folderPath) => {
                console.log('Selected folder:', folderPath);
                openFolderInTerminal(folderPath);
            });
        }

        function syncTerminalSize() {
            if (!terminal || !fitAddon) {
                return { cols: 100, rows: 30 };
            }
            fitAddon.fit();
            const dims = fitAddon.proposeDimensions();
            const cols = Math.max(80, dims?.cols || terminal.cols || 100);
            const rows = Math.max(24, dims?.rows || terminal.rows || 30);
            terminal.resize(cols, rows);
            electronAPI.shell.resize({ cols, rows });
            return { cols, rows };
        }

        function startTerminal() {
            document.getElementById('emptyState').style.display = 'none';
            document.getElementById('terminal').style.display = 'block';
            
            if (!terminal) {
                initTerminal();
            }
            
            const { cols, rows } = syncTerminalSize();
            electronAPI.shell.start({ shellType: currentShell, cols, rows });
            shellActive = true;
            updateStatus(true);
            
            document.getElementById('terminalTitle').textContent = 
                currentShell === 'powershell' ? 'PowerShell' : 'CMD';
            
            setTimeout(() => syncTerminalSize(), 80);
            setTimeout(() => syncTerminalSize(), 180);
            
            showNotification('Terminal baslatildi', 'success');
        }

        function switchShell(shell) {
            currentShell = shell;
            updateShellButtons();
            
            if (shellActive) {
                terminal.clear();
                const { cols, rows } = syncTerminalSize();
                electronAPI.shell.start({ shellType: shell, cols, rows });
                document.getElementById('terminalTitle').textContent = 
                    shell === 'powershell' ? 'PowerShell' : 'CMD';
                setTimeout(() => syncTerminalSize(), 120);
                showNotification(`${shell.toUpperCase()} aktif`, 'success');
            } else {
                startTerminal();
            }
        }

        function updateShellButtons() {
            const headerBtnCmd = document.getElementById('headerBtnCmd');
            const headerBtnPs = document.getElementById('headerBtnPs');
            
            const isAdmin = window.isAdminMode;
            const activeClass = isAdmin ? 'admin-active' : 'active';
            
            headerBtnCmd.classList.remove('active', 'admin-active');
            headerBtnPs.classList.remove('active', 'admin-active');
            
            if (currentShell === 'cmd') {
                headerBtnCmd.classList.add(activeClass);
            } else {
                headerBtnPs.classList.add(activeClass);
            }
        }

        function initTerminal() {
            terminal = new TerminalImpl({
                theme: {
                    background: '#000000',
                    foreground: '#c0c0c0',
                    cursor: '#c0c0c0',
                    cursorAccent: '#000000',
                    selectionBackground: '#ffffff',
                    selectionForeground: '#000000',
                    black: '#000000',
                    red: '#800000',
                    green: '#008000',
                    yellow: '#808000',
                    blue: '#000080',
                    magenta: '#800080',
                    cyan: '#008080',
                    white: '#c0c0c0',
                    brightBlack: '#808080',
                    brightRed: '#ff0000',
                    brightGreen: '#00ff00',
                    brightYellow: '#ffff00',
                    brightBlue: '#0000ff',
                    brightMagenta: '#ff00ff',
                    brightCyan: '#00ffff',
                    brightWhite: '#ffffff'
                },
                fontFamily: 'Consolas, "Courier New", "Lucida Console", monospace',
                fontSize: 14,
                fontWeight: 'normal',
                fontWeightBold: 'bold',
                lineHeight: 1.0,
                letterSpacing: 0,
                cursorBlink: false,
                cursorStyle: 'block',
                allowTransparency: false,
                scrollback: 5000,
                rightClickSelectsWord: true,
                windowsMode: true,
                convertEol: false,
                disableStdin: false,
                tabStopWidth: 8,
                screenKeys: true,
                useFlowControl: true,
                macOptionIsMeta: false,
                altClickMovesCursor: false,
                rescaleOverlappingGlyphs: false,
                rendererType: 'canvas'
            });

            fitAddon = new FitAddonImpl();
            terminal.loadAddon(fitAddon);
            
            const terminalEl = document.getElementById('terminal');
            terminal.open(terminalEl);
            
            setTimeout(() => syncTerminalSize(), 50);
            setTimeout(() => syncTerminalSize(), 150);

            window.addEventListener('resize', () => {
                if (fitAddon && shellActive) {
                    syncTerminalSize();
                }
            });

            terminal.onData((data) => {
                if (shellActive) {
                    electronAPI.shell.input( data);
                }
            });

            terminal.attachCustomKeyEventHandler((e) => {
                if (e.ctrlKey && e.key === 'c' && e.type === 'keydown') {
                    if (terminal.hasSelection()) {
                        const selection = terminal.getSelection();
                        electronAPI.clipboardWriteText(selection);
                        terminal.clearSelection();
                        return false;
                    }
                }
                
                if (e.ctrlKey && e.key === 'v' && e.type === 'keydown') {
                    const text = electronAPI.clipboardReadText();
                    if (shellActive) {
                        electronAPI.shell.input( text);
                    }
                    return false;
                }
                
                return true;
            });
        }

        function updateStatus(connected) {
            const dot = document.getElementById('statusDot');
            const text = document.getElementById('statusText');
            
            if (connected) {
                dot.classList.add('connected');
                text.textContent = 'Shell Active';
            } else {
                dot.classList.remove('connected');
                text.textContent = 'Disconnected';
            }
        }

        let draggedItem = null;
        let draggedIndex = null;
        let groupState = {
            models: true,
            plugins: false
        };

        function getCliGroup(cli) {
            if (cli.type) {
                return cli.type === 'model' ? 'models' : 'plugins';
            }

            const text = `${cli.name} ${cli.command}`.toLowerCase();
            const modelKeywords = [
                'gemini', 'claude', 'qwen', 'chatgpt', 'gpt', 'copilot', 'cursor', 'opencode', 'iflow', 'trush', 'vs', 'openai'
            ];
            return modelKeywords.some(k => text.includes(k)) ? 'models' : 'plugins';
        }

        function toggleGroup(groupKey) {
            groupState[groupKey] = !groupState[groupKey];
            renderCLIList();
        }

        function createGroupSection(groupKey, title, items, listEl) {
            const groupEl = document.createElement('div');
            groupEl.className = `cli-group ${groupState[groupKey] ? '' : 'collapsed'}`;

            const header = document.createElement('div');
            header.className = 'cli-group-header';
            header.onclick = () => toggleGroup(groupKey);
            header.innerHTML = `
                <span class="cli-group-title">${title} (${items.length})</span>
                <span class="cli-group-arrow">v</span>
            `;

            const itemsEl = document.createElement('div');
            itemsEl.className = 'cli-group-items';

            items.forEach(({ cli, index }) => {
                itemsEl.appendChild(createCliItem(cli, index));
            });

            groupEl.appendChild(header);
            groupEl.appendChild(itemsEl);
            listEl.appendChild(groupEl);
        }

        function createCliItem(cli, index) {
            const item = document.createElement('div');
            item.className = `cli-item ${activeCLI?.id === cli.id ? 'active' : ''}`;
            item.draggable = true;
            item.dataset.index = index;
            item.dataset.id = cli.id;

            item.onclick = () => {
                if (!item.classList.contains('dragging')) {
                    selectCLI(cli);
                }
            };

            item.addEventListener('dragstart', (e) => {
                draggedItem = item;
                draggedIndex = index;
                item.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', index);
            });

            item.addEventListener('dragend', () => {
                item.classList.remove('dragging');
                draggedItem = null;
                draggedIndex = null;
                document.querySelectorAll('.cli-item').forEach(el => el.classList.remove('drag-over'));
            });

            item.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (draggedItem && draggedItem !== item) {
                    item.classList.add('drag-over');
                }
            });

            item.addEventListener('dragleave', () => {
                item.classList.remove('drag-over');
            });

            item.addEventListener('drop', (e) => {
                e.preventDefault();
                item.classList.remove('drag-over');
                if (draggedItem && draggedItem !== item) {
                    const dropIndex = parseInt(item.dataset.index, 10);
                    reorderCLI(draggedIndex, dropIndex);
                }
            });

            const icon = document.createElement('div');
            icon.className = `cli-icon ${cli.color || 'color-blue'}`;
            icon.draggable = false;
            icon.textContent = (cli.name || '?').charAt(0);

            const info = document.createElement('div');
            info.className = 'cli-info';
            info.draggable = false;

            const nameEl = document.createElement('div');
            nameEl.className = 'cli-name';
            nameEl.textContent = cli.name || 'Unnamed CLI';

            const versionEl = document.createElement('div');
            versionEl.className = 'cli-version';
            versionEl.textContent = cli.command || '';

            info.appendChild(nameEl);
            info.appendChild(versionEl);

            const actions = document.createElement('div');
            actions.className = 'cli-actions';
            actions.draggable = false;

            const installBtn = document.createElement('button');
            installBtn.className = 'cli-action-btn install';
            installBtn.draggable = false;
            installBtn.title = 'Kur';
            installBtn.textContent = 'I';
            installBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                installFromMenu(cli.name, cli.command, cli.installCmd || null);
            });

            const runBtn = document.createElement('button');
            runBtn.className = 'cli-action-btn run';
            runBtn.draggable = false;
            runBtn.title = 'Calistir';
            runBtn.textContent = '>';
            runBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                runCLI(cli.command || '');
            });

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'cli-action-btn delete';
            deleteBtn.draggable = false;
            deleteBtn.title = 'Sil';
            deleteBtn.textContent = 'X';
            deleteBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                deleteCLI(cli.id);
            });

            actions.appendChild(installBtn);
            actions.appendChild(runBtn);
            actions.appendChild(deleteBtn);

            item.appendChild(icon);
            item.appendChild(info);
            item.appendChild(actions);

            return item;
        }

        function renderCLIList() {
            const cliListEl = document.getElementById('cliList');
            cliListEl.innerHTML = '';

            const models = [];
            const plugins = [];

            cliList.forEach((cli, index) => {
                const grouped = { cli, index };
                if (getCliGroup(cli) === 'models') {
                    models.push(grouped);
                } else {
                    plugins.push(grouped);
                }
            });

            createGroupSection('models', 'CLI Modeller', models, cliListEl);
            createGroupSection('plugins', 'Eklentiler', plugins, cliListEl);
        }

        function reorderCLI(fromIndex, toIndex) {
            if (fromIndex === toIndex) return;
            const [movedItem] = cliList.splice(fromIndex, 1);
            cliList.splice(toIndex, 0, movedItem);
            saveCLIList();
            renderCLIList();
            showNotification('Siralama guncellendi', 'success');
        }

        function installFromMenu(name, command, installCmd) {
            if (!shellActive) {
                startTerminal();
            }
            
            setTimeout(() => {
                const cmd = installCmd || `npm install -g ${command}`;
                electronAPI.shell.input( `${cmd}\r`);
            }, 150);
        }

        function selectCLI(cli) {
            activeCLI = cli;
            renderCLIList();
            
            if (!shellActive) {
                startTerminal();
            }
            showNotification(`${cli.name} secildi`, 'success');
        }

        function runCLI(command) {
            if (!shellActive) {
                startTerminal();
            }
            
            setTimeout(() => {
                electronAPI.shell.input( `${command}\r`);
            }, 200);
        }

        function clearTerminal() {
            if (terminal) {
                terminal.clear();
            }
        }

        function killShell() {
            if (shellActive) {
                electronAPI.shell.kill();
                shellActive = false;
                updateStatus(false);
                showNotification('Shell sonlandirildi', 'success');
            }
        }

        function openAddModal() {
            document.getElementById('addModal').classList.add('active');
            document.getElementById('cliDisplayNameInput').focus();
            const radios = document.getElementsByName('cliType');
            if (radios.length > 0) radios[0].checked = true;
        }

        function closeAddModal() {
            document.getElementById('addModal').classList.remove('active');
            document.getElementById('cliDisplayNameInput').value = '';
            document.getElementById('cliCommandInput').value = '';
            document.getElementById('cliInstallInput').value = '';
        }

        function addCLI() {
            const displayName = document.getElementById('cliDisplayNameInput').value.trim();
            const command = document.getElementById('cliCommandInput').value.trim();
            const installCmd = document.getElementById('cliInstallInput').value.trim();
            
            if (!displayName || !command) {
                showNotification('Lutfen gorunen ad ve komutu doldurun', 'error');
                return;
            }
            
            const selectedType = document.querySelector('input[name="cliType"]:checked').value;

            const colors = ['color-blue', 'color-green', 'color-purple', 'color-orange', 'color-red'];
            const newCLI = {
                id: Date.now(),
                name: displayName,
                command,
                installCmd: installCmd || null,
                version: '1.0.0',
                color: colors[Math.floor(Math.random() * colors.length)],
                type: selectedType
            };
            
            cliList.push(newCLI);
            saveCLIList();
            renderCLIList();
            closeAddModal();
            showNotification(`${displayName} eklendi`, 'success');
        }

        let cliToDelete = null;

        function deleteCLI(id) {
            const cli = cliList.find(c => c.id === id);
            if (!cli) return;
            
            cliToDelete = id;
            document.getElementById('deleteCliName').textContent = cli.name;
            document.getElementById('deleteModal').classList.add('active');
        }

        function closeDeleteModal() {
            cliToDelete = null;
            document.getElementById('deleteModal').classList.remove('active');
        }

        function confirmDelete() {
            if (cliToDelete === null) return;
            
            const cliName = cliList.find(c => c.id === cliToDelete)?.name || 'CLI';
            
            cliList = cliList.filter(cli => cli.id !== cliToDelete);
            if (activeCLI?.id === cliToDelete) {
                activeCLI = null;
            }
            saveCLIList();
            renderCLIList();
            closeDeleteModal();
            showNotification(`${cliName} silindi`, 'success');
        }

        function saveCLIList() {
            localStorage.setItem('cliList', JSON.stringify(cliList));
        }

        function showNotification(message, type = 'success') {
            const notification = document.getElementById('notification');
            const icon = notification.querySelector('.notification-icon');
            const text = notification.querySelector('.notification-text');
            
            notification.className = `notification ${type}`;
            icon.textContent = type === 'success' ? '+' : 'x';
            text.textContent = message;
            
            notification.classList.add('show');
            
            setTimeout(() => {
                notification.classList.remove('show');
            }, 3000);
        }

        function bindYoloToggle() {
            const checkbox = document.getElementById('yoloCheckbox');
            const toggle = document.getElementById('yoloToggle');
            if (!checkbox || !toggle) return;
            checkbox.checked = !!yoloMode;
            toggle.classList.toggle('active', !!yoloMode);
            checkbox.addEventListener('change', (e) => {
                setYoloMode(e.target.checked);
            });
        }

        function setYoloMode(value) {
            yoloMode = !!value;
            localStorage.setItem('yoloMode', JSON.stringify(yoloMode));
            applyYoloUI();
            setTerminalTitle();
            showNotification(yoloMode ? 'Yolo Modu aktif' : 'Yolo Modu kapali', 'success');
        }

        function applyYoloUI() {
            const toggle = document.getElementById('yoloToggle');
            const checkbox = document.getElementById('yoloCheckbox');
            if (toggle) toggle.classList.toggle('active', !!yoloMode);
            if (checkbox) checkbox.checked = !!yoloMode;
        }

        function setTerminalTitle() {
            const el = document.getElementById('terminalTitle');
            if (!el) return;
            const shellName = currentShell === 'powershell' ? 'PowerShell' : 'CMD';
            const yoloSuffix = yoloMode ? ' | YOLO' : '';
            el.textContent = `${shellName}${yoloSuffix}`;
        }

        function minimizeWindow() {
            electronAPI.app.minimize();
        }

        function maximizeWindow() {
            electronAPI.app.maximize();
        }

        function closeWindow() {
            electronAPI.app.close();
        }

        function scanInstalledPackages() {
            showNotification('Paketler taraniyor...', 'success');
            
            if (!shellActive) {
                startTerminal();
            }
            
            setTimeout(() => {
                electronAPI.shell.input( 'npm list -g --depth=0\r');
            }, 200);
        }

        function selectFolder() {
            electronAPI.app.selectFolder();
        }



