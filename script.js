(() => {
    'use strict';

    function init() {
        const root = document.getElementById('docApp');
        if (!root || root.dataset.initialized === 'true') return;
        const $ = id => root.querySelector(`#${id}`);
        const required = ['fileTableBody', 'editorArea', 'editorFileName', 'editorToolbar', 'searchInput',
            'toolSearchInput', 'toolsGrid', 'pasteContent', 'pasteFromType', 'pasteToType', 'pasteResult',
            'storageWarning', 'toastRegion', 'autoSaveNotice', 'editorFont', 'localFileInput',
            'importButton', 'importEncoding', 'importStatus', 'importProgress'];
        if (required.some(id => !$(id))) {
            const warning = document.createElement('p');
            warning.textContent = '页面结构不完整，请将 index.html、script.js、style.css 放在同一目录，并刷新页面。';
            warning.className = 'storage-warning';
            root.append(warning);
            return;
        }
        root.dataset.initialized = 'true';

        const STORAGE = 'doc_system_v1_files';
        const LINKS_STORAGE = 'doc_system_v1_links';
        const AUTO_SAVE_DELAY = 3000;
        const IMPORT_DATABASE = 'doc_system_imports_v1';
        const MAX_IMPORT_BYTES = 20 * 1024 * 1024;
        const MAX_IMPORT_BATCH = 100 * 1024 * 1024;
        const MAX_TEXT_BYTES = 2 * 1024 * 1024;
        const textTypes = ['txt', 'md', 'html', 'css', 'js', 'json', 'csv', 'py', 'xml'];
        const importTextTypes = new Set([...textTypes, 'log', 'rst', 'ini', 'cfg', 'conf', 'jsonc', 'yaml', 'yml',
            'toml', 'ts', 'tsx', 'jsx', 'cs', 'java', 'c', 'cpp', 'h', 'hpp', 'sql', 'sh', 'bat', 'cmd', 'ps1']);
        const binaryTypes = ['doc', 'docx', 'docm', 'dot', 'dotx', 'dotm', 'rtf', 'odt', 'wps', 'wpt',
            'xls', 'xlsx', 'xlsm', 'xlsb', 'xlt', 'xltx', 'xltm', 'ods', 'et', 'ett',
            'ppt', 'pptx', 'pptm', 'pps', 'ppsx', 'ppsm', 'pot', 'potx', 'potm', 'odp', 'dps', 'dpt', 'pdf'];
        const fonts = [
            ['Microsoft YaHei', '微软雅黑', '"Microsoft YaHei", sans-serif'],
            ['SimSun', '宋体', 'SimSun, serif'],
            ['SimHei', '黑体', 'SimHei, sans-serif'],
            ['KaiTi', '楷体', 'KaiTi, STKaiti, serif'],
            ['FangSong', '仿宋', 'FangSong, STFangsong, serif'],
            ['Bradley Hand ITC', 'Bradley Hand ITC（手写体）', '"Bradley Hand ITC", "Bradley Hand", cursive'],
            ['cursive', '草书 / 行楷（本机字体）', '"华文行楷", STXingkai, KaiTi, cursive'],
            ['Segoe Script', 'Segoe Script（英文手写）', '"Segoe Script", cursive'],
            ['Comic Sans MS', 'Comic Sans MS', '"Comic Sans MS", cursive'],
            ['Arial', 'Arial', 'Arial, sans-serif'],
            ['monospace', '等宽字体', 'Consolas, monospace']
        ];
        const samples = {
            txt: '这是一个示例文本文件。\n\n使用交互文档系统创建。\n支持源码编辑和下载。',
            md: '# 示例文档\n\n## 标题二\n\n这是一段**Markdown**文本。\n\n- 列表项1\n- 列表项2\n\n```python\nprint("Hello World")\n```\n\n> 引用文本',
            html: '<!DOCTYPE html>\n<html lang="zh-CN">\n<head><meta charset="UTF-8"><title>示例</title></head>\n<body>\n  <h1>Hello World</h1>\n  <p>这是示例 HTML 页面</p>\n</body>\n</html>',
            css: 'body {\n  font-family: sans-serif;\n  background: #f5f5f5;\n  color: #333;\n}',
            js: '// 示例 JavaScript\nconsole.log("Hello World");\n',
            json: '{\n  "name": "示例项目",\n  "version": "1.0.0",\n  "description": "交互文档示例"\n}',
            csv: '姓名,年龄,城市\n张三,28,北京\n李四,32,上海',
            py: '# 示例 Python 脚本\n\ndef hello(name):\n    print(f"你好, {name}!")\n\nhello("世界")\n',
            xml: '<?xml version="1.0" encoding="UTF-8"?>\n<document>\n  <text>示例内容</text>\n</document>'
        };
        const tools = [
            ['Microsoft Office', '办公套件', 'Word / Excel / PPT 行业标准', 'https://www.office.com/', ['Word', 'Excel', 'PPT', '收费']],
            ['WPS Office', '办公套件', '金山办公，兼容 MS Office', 'https://www.wps.cn/', ['Word', 'Excel', 'PPT', '免费']],
            ['Google Docs', '在线办公', '在线文档、表格和幻灯片', 'https://docs.google.com/', ['在线', '协作', '免费']],
            ['腾讯文档', '在线办公', '在线协作文档与收集表', 'https://docs.qq.com/', ['在线', '协作', '免费']],
            ['飞书文档', '在线办公', '在线文档与多维表格', 'https://www.feishu.cn/', ['在线', '协作']],
            ['Notion', '笔记 / 文档', '笔记、文档、数据库与 AI', 'https://www.notion.so/', ['笔记', '数据库', 'AI']],
            ['Obsidian', '笔记 / 文档', '本地 Markdown 双向链接笔记', 'https://obsidian.md/', ['Markdown', '本地', '免费']],
            ['Typora', 'Markdown 编辑', '所见即所得 Markdown 编辑器', 'https://typora.io/', ['Markdown', 'WYSIWYG']],
            ['Overleaf', 'LaTeX', '在线论文编辑协作平台', 'https://www.overleaf.com/', ['LaTeX', '论文', '在线']],
            ['Pandoc', '格式转换', '文档格式转换命令行工具', 'https://pandoc.org/', ['转换', '开源', '命令行']],
            ['LibreOffice', '办公套件', '免费开源办公套件', 'https://www.libreoffice.org/', ['开源', '免费', '全平台']],
            ['Canva', '设计', '在线设计、PPT 与海报', 'https://www.canva.com/', ['设计', 'PPT']],
            ['语雀', '知识库', '知识库、文档与画板', 'https://www.yuque.com/', ['知识库', '协作']],
            ['石墨文档', '在线协作', '在线实时协作文档与表格', 'https://shimo.im/', ['协作', '在线']],
            ['Gamma', 'AI 演示', 'AI 演示文稿生成工具', 'https://gamma.app/', ['AI', 'PPT']]
        ];
        let files = [];
        let customLinks = [];
        let lastLinksStored = null;
        let linksStorageBlocked = false;
        const storageWarnings = new Map();
        let lastStored = null;
        let storageBlocked = false;
        let currentId = null;
        let dirty = false;
        let composing = false;
        let autoSaveTimer = null;
        let autoNoticeTimer;
        let editorReturnPanel = 'panel-files';
        let modal = null;
        let modalOpener = null;
        let toastTimer;
        let sequence = 0;
        let attachmentDBPromise;
        let attachmentsReady = false;
        let importing = false;
        let attachmentBusy = false;
        let clearingFiles = false;
        const area = $('editorArea');

        function node(tag, text, className) {
            const element = document.createElement(tag);
            if (text !== undefined) element.textContent = text;
            if (className) element.className = className;
            return element;
        }

        function toast(message, error = false) {
            clearTimeout(toastTimer);
            const region = $('toastRegion');
            region.replaceChildren(node('div', String(message), error ? 'toast toast-err' : 'toast'));
            toastTimer = setTimeout(() => region.replaceChildren(), 3500);
        }

        function warnStorage(message, scope = 'files') {
            storageWarnings.set(scope, message);
            $('storageWarning').textContent = [...storageWarnings.values()].join('\n');
            $('storageWarning').hidden = false;
        }

        const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[ch]));
        const byteSize = content => new Blob([content]).size;
        const extension = name => /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase() || 'txt';
        const withExtension = (name, type) => name.replace(/\.[^.]+$/, '') + '.' + type;
        const newId = () => `${Date.now().toString(36)}-${(++sequence).toString(36)}-${Math.random().toString(36).slice(2)}`;
        const getFile = id => files.find(file => file.id === String(id));
        const currentType = () => getFile(currentId)?.type || 'txt';
        const formatSize = size => size < 1024 ? `${size} B` : size < 1048576 ? `${(size / 1024).toFixed(1)} KB` : `${(size / 1048576).toFixed(1)} MB`;

        function loadFiles() {
            try {
                lastStored = localStorage.getItem(STORAGE);
                const stored = lastStored === null ? [] : JSON.parse(lastStored);
                if (!Array.isArray(stored) || stored.some(file => !file || typeof file.name !== 'string' || typeof file.content !== 'string')) {
                    throw new Error('缓存结构无效');
                }
                const ids = new Set();
                files = stored.map(file => {
                    let id = typeof file.id === 'string' || typeof file.id === 'number' ? String(file.id) : newId();
                    if (!id || ids.has(id)) id = newId();
                    ids.add(id);
                    return {id, name: file.name, content: file.content,
                        type: typeof file.type === 'string' && /^[a-z0-9]+$/i.test(file.type) ? file.type.toLowerCase() : extension(file.name),
                        size: byteSize(file.content), created: typeof file.created === 'string' ? file.created : '',
                        modified: typeof file.modified === 'string' ? file.modified : ''};
                });
            } catch {
                storageBlocked = true;
                warnStorage('浏览器缓存无法读取或已损坏。原缓存未被覆盖；本次操作仅保存在内存中，请下载重要内容，并在备份原缓存后排查浏览器存储。');
            }
        }

        function persist() {
            if (storageBlocked) return false;
            try {
                if (localStorage.getItem(STORAGE) !== lastStored) {
                    throw new Error('缓存已被其他页面修改');
                }
                // Original blobs live only in IndexedDB, never in the text-cache JSON.
                const data = JSON.stringify(files.filter(file => file.kind !== 'attachment'));
                localStorage.setItem(STORAGE, data);
                lastStored = data;
                return true;
            } catch {
                storageBlocked = true;
                warnStorage('本地保存失败：可能为存储空间不足、浏览器限制或另一页面修改了缓存。当前编辑仍保留在本页内存中，请下载备份后再刷新，不要直接关闭页面。');
                return false;
            }
        }

        function validName(name) {
            name = String(name).trim();
            if (!name || name.length > 200 || /[\/\\\u0000-\u001f]/.test(name) || name === '.' || name === '..') {
                throw new Error('文件名不能为空，长度不超过 200 字符，且不能包含路径分隔符或控制字符。');
            }
            return name;
        }

        function addFile(name, content, type = extension(name), notify = true) {
            if (clearingFiles) throw new Error('正在清空文档，请稍后再创建或保存。');
            name = validName(name);
            const now = new Date().toLocaleString();
            const file = {id: newId(), name, content: String(content), type,
                size: byteSize(String(content)), created: now, modified: now};
            files.push(file);
            const saved = persist();
            renderFiles();
            if (notify) toast(saved ? `已创建：${name}` : `仅保存于本次会话：${name}，请下载备份`, !saved);
            return {file, saved};
        }

        function attachmentDatabase() {
            if (!attachmentDBPromise) {
                attachmentDBPromise = new Promise((resolve, reject) => {
                    let settled = false;
                    const fail = error => {
                        if (settled) return;
                        settled = true;
                        clearTimeout(timeout);
                        reject(error || new Error('原件数据库不可用。'));
                    };
                    const timeout = setTimeout(() => fail(new Error('读取原件数据库超时。')), 8000);
                    let request;
                    try { request = indexedDB.open(IMPORT_DATABASE, 1); } catch (error) { fail(error); return; }
                    request.onupgradeneeded = () => {
                        if (settled) { request.transaction.abort(); return; }
                        try {
                            if (!request.result.objectStoreNames.contains('files')) request.result.createObjectStore('files', {keyPath: 'id'});
                        } catch (error) {
                            fail(error);
                            request.transaction.abort();
                        }
                    };
                    request.onerror = () => fail(request.error);
                    request.onblocked = () => fail(new Error('原件数据库被其他页面占用，请关闭其他页面后重试。'));
                    request.onsuccess = () => {
                        if (settled) { request.result.close(); return; }
                        settled = true;
                        clearTimeout(timeout);
                        const database = request.result;
                        database.onversionchange = () => { database.close(); attachmentDBPromise = null; };
                        resolve(database);
                    };
                });
            }
            return attachmentDBPromise;
        }

        async function attachmentStore(mode, operation) {
            const database = await attachmentDatabase();
            return new Promise((resolve, reject) => {
                const transaction = database.transaction('files', mode);
                let request;
                transaction.oncomplete = () => resolve(request?.result);
                transaction.onabort = transaction.onerror = () => reject(transaction.error || new Error('原件存储操作失败。'));
                try { request = operation(transaction.objectStore('files')); }
                catch (error) { transaction.abort(); reject(error); }
            });
        }

        function updateImportControls() {
            const busy = !attachmentsReady || importing || attachmentBusy;
            $('importButton').disabled = busy;
            $('localFileInput').disabled = busy;
            root.querySelector('[data-action="delete-all"]').disabled = busy;
            root.dataset.importReady = String(attachmentsReady);
            root.dataset.importing = String(importing);
        }

        async function loadAttachments() {
            try {
                const records = await attachmentStore('readonly', store => store.getAll());
                let invalid = 0;
                for (const record of records) {
                    if (!record || typeof record.id !== 'string' || !record.id.startsWith('attachment-') ||
                        typeof record.name !== 'string' || !(record.blob instanceof Blob) || record.blob.size > MAX_IMPORT_BYTES || getFile(record.id)) {
                        invalid++; continue;
                    }
                    try { validName(record.name); } catch { invalid++; continue; }
                    files.push({id: record.id, kind: 'attachment', name: record.name, originalName: typeof record.originalName === 'string' ? record.originalName : record.name,
                        type: extension(record.name), size: record.blob.size, blob: record.blob, sessionOnly: false,
                        created: typeof record.created === 'string' ? record.created : '', modified: typeof record.modified === 'string' ? record.modified : ''});
                }
                if (invalid) warnStorage(`有 ${invalid} 条原件记录异常，未显示，也未删除原缓存。`, 'imports');
                $('importStatus').textContent = '可选择单个或多个本地文件。原件保存在当前浏览器；单文件 20 MiB、单批 100 MiB。Office 原件仅可下载。';
            } catch {
                warnStorage('原件数据库暂不可用。仍可导入到本次会话，但不能保证刷新后保留；请保留电脑上的原文件。', 'imports');
                $('importStatus').textContent = '原件库不可用，导入将仅保留于本次会话；文本编辑功能仍可使用。';
            } finally {
                attachmentsReady = true;
                renderFiles();
                updateImportControls();
            }
        }

        function unusedFileName(name) {
            const used = new Set(files.map(file => file.name.toLowerCase()));
            const dot = name.lastIndexOf('.');
            const stem = dot > 0 ? name.slice(0, dot) : name;
            const suffix = dot > 0 ? name.slice(dot) : '';
            let candidate = name, count = 2;
            while (used.has(candidate.toLowerCase())) candidate = `${stem.slice(0, 170)} (${count++})${suffix}`;
            return validName(candidate);
        }

        async function importLocalFiles() {
            const selected = Array.from($('localFileInput').files || []);
            $('localFileInput').value = '';
            if (!selected.length) return;
            if (!attachmentsReady || importing || attachmentBusy) throw new Error('正在读取或处理原件，请稍后再导入。');
            if (selected.reduce((total, file) => total + file.size, 0) > MAX_IMPORT_BATCH) {
                $('importStatus').textContent = '本批次未导入：所选文件总量超过 100 MiB，请分批选择。';
                throw new Error('单批文件总量不能超过 100 MiB，请分批选择。');
            }
            importing = true;
            updateImportControls();
            renderFiles();
            $('searchInput').value = '';
            const progress = $('importProgress');
            progress.max = selected.length;
            progress.value = 0;
            progress.hidden = false;
            let saved = 0, memory = 0, failed = 0;
            const failures = [];
            try {
                for (const source of selected) {
                    $('importStatus').textContent = `正在导入 ${progress.value + 1}/${selected.length}：${source.name}`;
                    try {
                        if (source.size > MAX_IMPORT_BYTES) throw new Error('单文件超过 20 MiB 上限');
                        const name = unusedFileName(validName(source.name));
                        const now = new Date().toLocaleString();
                        const record = {id: 'attachment-' + newId(), kind: 'attachment', name, originalName: source.name,
                            type: extension(name), size: source.size, created: now,
                            modified: source.lastModified ? new Date(source.lastModified).toLocaleString() : now,
                            blob: source.slice(0, source.size, source.type)};
                        try {
                            await attachmentStore('readwrite', store => store.add(record));
                            record.sessionOnly = false;
                            saved++;
                        } catch {
                            record.sessionOnly = true;
                            memory++;
                            warnStorage('部分导入原件未写入浏览器数据库，仅保留在本页内存中。请勿关闭页面，并保留电脑上的原文件。', 'imports');
                        }
                        files.push(record);
                    } catch (error) {
                        failed++;
                        if (failures.length < 5) failures.push(`${source.name}：${error.message || '导入失败'}`);
                    }
                    progress.value++;
                }
                const summary = `导入完成：已存入浏览器 ${saved} 个，仅本次会话 ${memory} 个，失败 ${failed} 个。`;
                $('importStatus').textContent = summary + (failures.length ? '\n' + failures.join('\n') : ' 原件不会被自动保存或转换覆盖。');
                toast(summary, Boolean(memory || failed));
            } finally {
                importing = false;
                progress.hidden = true;
                updateImportControls();
                renderFiles();
            }
        }

        const canCopyText = file => file.kind === 'attachment' && importTextTypes.has(file.type) && file.size <= MAX_TEXT_BYTES;

        async function importedText(file, encoding) {
            if (!canCopyText(file)) throw new Error('该格式不是可编辑文本，或超过 2 MiB 文本处理上限；请下载原件，用对应软件打开。');
            if (!['auto', 'utf-8', 'gb18030', 'utf-16le', 'utf-16be'].includes(encoding)) throw new Error('不支持的文本编码。');
            const bytes = new Uint8Array(await file.blob.arrayBuffer());
            if (encoding === 'auto') encoding = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' :
                bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : 'utf-8';
            let text;
            try { text = new TextDecoder(encoding, {fatal: true}).decode(bytes); }
            catch { throw new Error(`无法按 ${encoding} 读取文本。原件未改动；请尝试选择 GB18030 / GBK 或正确编码后重试。`); }
            if (text.includes('\0')) throw new Error('文本包含空字符，可能为二进制内容或编码不正确；请下载原件或切换编码。');
            return text;
        }

        async function viewAttachment(file) {
            const dialog = showModal(file.name);
            dialog.append(node('p', `导入原件 · ${file.type.toUpperCase()} · ${formatSize(file.size)} · ${file.sessionOnly ? '仅本次会话' : '已存入浏览器 IndexedDB'}`, 'hint'));
            if (file.originalName !== file.name) dialog.append(node('p', '原文件名：' + file.originalName, 'hint'));
            const preview = node('div');
            dialog.append(preview);
            const buttons = node('div', undefined, 'actions');
            buttons.append(actionButton('下载原件', 'download', 'btn btn-green', file.id));
            if (canCopyText(file)) buttons.append(actionButton('编辑文本副本', 'preview-edit', 'btn btn-cyan', file.id));
            buttons.append(actionButton('关闭', 'close-modal', 'btn btn-ghost'));
            dialog.append(buttons);
            buttons.firstElementChild.focus();
            if (!canCopyText(file)) {
                preview.append(node('p', '此原件不在网页中解析或编辑。Word / Excel / PPT / PDF 等请下载后用 Office、WPS 或对应软件打开；不会发送到在线预览服务，也不会运行宏。', 'hint'));
                return;
            }
            preview.append(node('p', '正在读取文本预览…', 'hint'));
            try {
                const text = await importedText(file, $('importEncoding').value);
                if (!dialog.isConnected) return;
                const content = file.type === 'html' ? previewFrame(text) : file.type === 'md' ? previewFrame(markdownToHtml(text)) :
                    file.type === 'csv' ? previewFrame(csvToTable(text)) : node('pre', text, 'source-preview');
                preview.replaceChildren(content);
            } catch (error) {
                if (dialog.isConnected) preview.replaceChildren(node('p', error.message || '读取失败，请下载原件。', 'hint'));
            }
        }

        async function editAttachmentCopy(file) {
            if (!canCopyText(file)) throw new Error('Office 或其他二进制原件不能当作文本编辑，请下载后用对应软件打开。');
            if (clearingFiles || composing) throw new Error('请等待当前清理或输入法组词完成。');
            if (dirty && !confirm('当前编辑尚未保存，确认切换到导入文本的编辑副本？')) return;
            const previousId = currentId, previousText = area.value;
            const text = await importedText(file, $('importEncoding').value);
            if (clearingFiles || composing || currentId !== previousId || area.value !== previousText || getFile(file.id) !== file) {
                throw new Error('读取期间编辑器或原件已变化，未覆盖当前编辑，请重试。');
            }
            const stem = file.name.replace(/\.[^.]+$/, '').slice(0, 160);
            const name = unusedFileName(`${stem}-编辑副本.${file.type}`);
            const copy = addFile(name, text.replace(/\r\n?/g, '\n'), file.type);
            openEditor(copy.file);
            dirty = !copy.saved;
            refreshEditor();
        }

        function actionButton(label, action, className = 'btn btn-primary', id) {
            const button = node('button', label, className);
            button.type = 'button';
            button.dataset.action = action;
            if (id !== undefined) button.dataset.id = id;
            return button;
        }

        function renderFiles() {
            const keyword = $('searchInput').value.trim().toLowerCase();
            const filtered = files.filter(file => (file.name + '\n' + file.type).toLowerCase().includes(keyword));
            const tbody = $('fileTableBody');
            tbody.replaceChildren();
            if (!filtered.length) {
                const row = node('tr');
                const cell = node('td', keyword ? `未找到“${keyword}”` : '暂无文件，点击“创建文档”开始', 'empty');
                cell.colSpan = 5;
                row.append(cell);
                tbody.append(row);
                return;
            }
            const fragment = document.createDocumentFragment();
            filtered.forEach(file => {
                const row = node('tr');
                [file.name, file.type.toUpperCase() + (file.kind === 'attachment' ? (file.sessionOnly ? ' · 临时原件' : ' · 原件') : ''), formatSize(file.size), file.modified].forEach(value => row.append(node('td', value)));
                const cell = node('td');
                const actions = node('div', undefined, 'actions');
                const edit = actionButton(file.kind === 'attachment' ? '编辑副本' : '编辑', 'edit', 'btn btn-cyan', file.id);
                edit.disabled = clearingFiles || (file.kind === 'attachment' && !canCopyText(file));
                if (file.kind === 'attachment') edit.title = '仅 2 MiB 以内的文本可建立副本；原件保持不变。';
                const remove = actionButton('删除', 'delete', 'btn btn-red', file.id);
                remove.disabled = clearingFiles || (file.kind === 'attachment' && (importing || attachmentBusy));
                actions.append(actionButton('查看', 'view', 'btn btn-primary', file.id), edit,
                    actionButton(file.kind === 'attachment' ? '下载原件' : '下载', 'download', 'btn btn-green', file.id), remove);
                cell.append(actions);
                row.append(cell);
                fragment.append(row);
            });
            tbody.append(fragment);
        }

        function showPanel(id) {
            const target = $(id);
            if (!target?.classList.contains('panel')) return;
            const previous = root.querySelector('.panel.active');
            if (id === 'panel-editor' && previous && previous !== target) editorReturnPanel = previous.id;
            root.querySelectorAll('.panel').forEach(panel => {
                panel.classList.toggle('active', panel === target);
                panel.hidden = panel !== target;
            });
            root.querySelectorAll('.nav-btn').forEach(button => {
                const active = button.dataset.panel === id;
                button.classList.toggle('active', active);
                if (active) button.setAttribute('aria-current', 'page');
                else button.removeAttribute('aria-current');
            });
        }

        function closeModal() {
            modal?.remove();
            modal = null;
            if (modalOpener?.isConnected) modalOpener.focus();
        }

        function showModal(title) {
            closeModal();
            modalOpener = document.activeElement;
            modal = node('div', undefined, 'modal-bg');
            const dialog = node('div', undefined, 'modal');
            dialog.setAttribute('role', 'dialog');
            dialog.setAttribute('aria-modal', 'true');
            dialog.setAttribute('aria-labelledby', 'modalTitle');
            const heading = node('h2', title);
            heading.id = 'modalTitle';
            dialog.append(heading);
            modal.append(dialog);
            root.append(modal);
            return dialog;
        }

        function showCreateModal() {
            const dialog = showModal('创建新文档');
            const form = node('form');
            form.id = 'createForm';
            form.innerHTML = '<label for="newFileName">文件名（扩展名以所选类型为准）</label>' +
                '<input id="newFileName" value="新文档.txt" maxlength="200" required>' +
                '<label for="newFileType">文件类型</label><select id="newFileType"></select>' +
                '<label for="newFileContent">初始内容（可留空）</label><textarea id="newFileContent" placeholder="输入文本源码..."></textarea>';
            const actions = node('div', undefined, 'actions');
            const submit = actionButton('创建', 'unused');
            delete submit.dataset.action;
            submit.type = 'submit';
            actions.append(submit, actionButton('创建示例', 'create-sample', 'btn btn-green'), actionButton('取消', 'close-modal', 'btn btn-ghost'));
            form.append(actions);
            dialog.append(form);
            textTypes.forEach(type => $('newFileType').append(new Option(type.toUpperCase(), type)));
            $('newFileName').focus();
        }

        function createNewFile(sample = false) {
            const type = $('newFileType').value;
            const name = withExtension(validName($('newFileName').value), type);
            addFile(name, sample ? samples[type] : $('newFileContent').value, type);
            closeModal();
        }

        function htmlToText(content) {
            const template = document.createElement('template');
            template.innerHTML = content;
            template.content.querySelectorAll('script,style,title,meta,link,base,iframe,object,embed').forEach(element => element.remove());
            function read(element) {
                if (element.nodeType === Node.TEXT_NODE) return element.textContent;
                if (element.nodeName === 'BR') return '\n';
                const text = Array.from(element.childNodes, read).join('');
                return /^(P|DIV|H[1-6]|LI|TR|SECTION|ARTICLE|BLOCKQUOTE|PRE)$/.test(element.nodeName) ? text + '\n' : text;
            }
            return read(template.content).trim();
        }

        function markdownToHtml(markdown) {
            const inline = text => text.split(/(`[^`]+`)/g).map(part => {
                if (part.startsWith('`') && part.endsWith('`')) return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
                return escapeHtml(part).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
                    .replace(/~~(.+?)~~/g, '<s>$1</s>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
            }).join('');
            const output = [];
            let fence = false;
            let list = '';
            function closeList() { if (list) output.push(`</${list}>`); list = ''; }
            for (const line of markdown.replace(/\r\n?/g, '\n').split('\n')) {
                if (/^\s*```/.test(line)) {
                    closeList();
                    output.push(fence ? '</code></pre>' : '<pre><code>');
                    fence = !fence;
                    continue;
                }
                if (fence) { output.push(escapeHtml(line) + '\n'); continue; }
                const item = /^(?:[-*] |\d+\. )(.+)$/.exec(line);
                if (item) {
                    const kind = /^\d/.test(line) ? 'ol' : 'ul';
                    if (list !== kind) { closeList(); output.push(`<${kind}>`); list = kind; }
                    output.push(`<li>${inline(item[1])}</li>`);
                    continue;
                }
                closeList();
                const heading = /^(#{1,6}) (.+)$/.exec(line);
                if (heading) output.push(`<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`);
                else if (/^> ?/.test(line)) output.push(`<blockquote>${inline(line.replace(/^> ?/, ''))}</blockquote>`);
                else if (/^---+$/.test(line)) output.push('<hr>');
                else if (line) output.push(`<p>${inline(line)}</p>`);
            }
            closeList();
            if (fence) output.push('</code></pre>');
            return output.join('\n');
        }

        function parseCsv(content) {
            const text = content.replace(/^\uFEFF/, '');
            if (!text) return [];
            const rows = [];
            let row = [], field = '', quoted = false, closed = false;
            for (let i = 0; i < text.length; i++) {
                const ch = text[i];
                if (quoted) {
                    if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
                    else if (ch === '"') { quoted = false; closed = true; }
                    else field += ch;
                } else if (ch === '"') {
                    if (field || closed) throw new Error('CSV 引号位置不正确。');
                    quoted = true;
                } else if (ch === ',') {
                    row.push(field); field = ''; closed = false;
                } else if (ch === '\n' || ch === '\r') {
                    if (ch === '\r' && text[i + 1] === '\n') i++;
                    row.push(field); rows.push(row); row = []; field = ''; closed = false;
                } else {
                    if (closed) throw new Error('CSV 结束引号后应为逗号或换行。');
                    field += ch;
                }
            }
            if (quoted) throw new Error('CSV 包含未闭合的引号。');
            if (field || row.length || closed || !/[\r\n]$/.test(text)) { row.push(field); rows.push(row); }
            return rows;
        }

        function csvToTable(content) {
            const rows = parseCsv(content);
            if (!rows.length) return '<p>空表格</p>';
            return '<table border="1"><thead><tr>' + rows[0].map(value => `<th>${escapeHtml(value)}</th>`).join('') +
                '</tr></thead><tbody>' + rows.slice(1).map(row => '<tr>' + row.map(value => `<td>${escapeHtml(value)}</td>`).join('') + '</tr>').join('') + '</tbody></table>';
        }

        function convertContent(content, from, to) {
            if (from === to) return content;
            if (to === 'txt') {
                if (from === 'html') return htmlToText(content);
                if (from === 'xml') {
                    const xml = new DOMParser().parseFromString(content, 'application/xml');
                    if (xml.querySelector('parsererror')) throw new Error('XML 格式无效，无法转换。');
                    return xml.documentElement.textContent;
                }
                return content;
            }
            if (to === 'html') {
                let body;
                if (from === 'md') body = markdownToHtml(content);
                else if (from === 'csv') body = csvToTable(content);
                else body = `<pre>${escapeHtml(from === 'json' ? JSON.stringify(JSON.parse(content), null, 2) : content)}</pre>`;
                return '<!DOCTYPE html>\n<html lang="zh-CN"><head><meta charset="UTF-8"><title>转换文档</title></head>\n<body>\n' + body + '\n</body></html>';
            }
            if (from === 'csv' && to === 'json') {
                const rows = parseCsv(content);
                if (!rows.length) return '[]';
                const headers = rows[0];
                if (headers.some(header => !header.trim()) || new Set(headers).size !== headers.length) throw new Error('CSV 表头不能为空或重复。');
                const data = rows.slice(1).map((row, index) => {
                    if (row.length !== headers.length) throw new Error(`CSV 第 ${index + 2} 行的列数与表头不一致。`);
                    const record = Object.create(null);
                    headers.forEach((header, i) => { record[header] = row[i]; });
                    return record;
                });
                return JSON.stringify(data, null, 2);
            }
            if (from === 'json' && to === 'csv') {
                const records = JSON.parse(content);
                if (!Array.isArray(records) || records.some(record => !record || typeof record !== 'object' || Array.isArray(record))) {
                    throw new Error('JSON 转 CSV 需要对象数组，例如 [{"姓名":"张三","年龄":28}]。');
                }
                if (!records.length) return '';
                const headers = Array.from(new Set(records.flatMap(record => Object.keys(record))));
                if (!headers.length) throw new Error('JSON 对象没有可转换的字段。');
                const csvValue = value => {
                    const text = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
                    return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
                };
                return [headers.map(csvValue).join(','), ...records.map(record => headers.map(key =>
                    csvValue(Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined)).join(','))].join('\r\n');
            }
            if (from === 'txt' && to === 'md') return content.split('\n').map((line, index) => index === 0 ? '# ' + line : line).join('\n');
            if (to === 'xml') return '<?xml version="1.0" encoding="UTF-8"?>\n<document><text>' + escapeHtml(content) + '</text></document>';
            throw new Error(`暂不支持 ${from.toUpperCase()} → ${to.toUpperCase()}，原内容未修改。`);
        }

        function previewFrame(content) {
            const frame = node('iframe', undefined, 'preview-frame');
            frame.title = '隔离文档预览（不执行脚本）';
            frame.setAttribute('sandbox', '');
            frame.referrerPolicy = 'no-referrer';
            // Never attach document HTML to the app DOM or allow access to its origin/storage.
            frame.srcdoc = '<!DOCTYPE html><meta charset="UTF-8">' +
                '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; form-action \'none\'; base-uri \'none\'">' + content;
            return frame;
        }

        function viewFile(id) {
            const file = getFile(id);
            if (!file) throw new Error('文件不存在，可能已被删除。');
            if (file.kind === 'attachment') return viewAttachment(file);
            let preview;
            if (file.type === 'html') preview = previewFrame(file.content);
            else if (file.type === 'md') preview = previewFrame(markdownToHtml(file.content));
            else if (file.type === 'csv') preview = previewFrame(csvToTable(file.content));
            else preview = node('pre', file.content, 'source-preview');
            const dialog = showModal(file.name);
            dialog.append(node('p', `${file.type.toUpperCase()} · ${formatSize(file.size)} · ${file.modified}`, 'hint'), preview);
            const actions = node('div', undefined, 'actions');
            actions.append(actionButton('下载', 'download', 'btn btn-green', file.id),
                actionButton('编辑', 'preview-edit', 'btn btn-cyan', file.id), actionButton('关闭', 'close-modal', 'btn btn-ghost'));
            dialog.append(actions);
            actions.firstElementChild.focus();
        }

        function refreshEditor() {
            const file = getFile(currentId);
            $('editorFileName').textContent = (file?.name || '未命名文档') + (dirty ? ' * 未保存' : '');
            const type = currentType();
            const common = ['fontName', 'indent', 'outdent', 'undo', 'redo'];
            const markdown = ['bold', 'italic', 'strikeThrough', 'insertUnorderedList', 'insertOrderedList', 'horizontalRule'];
            $('editorToolbar').querySelectorAll('[data-command]').forEach(control => {
                control.disabled = !(type === 'html' || common.includes(control.dataset.command) || (type === 'md' && markdown.includes(control.dataset.command)));
            });
        }

        function editFile(id) {
            if (clearingFiles) throw new Error('正在清空文档，请稍后再编辑。');
            const file = getFile(id);
            if (!file) throw new Error('文件不存在。');
            if (file.kind === 'attachment') return editAttachmentCopy(file);
            if (dirty && !confirm('当前编辑尚未保存，确认放弃并打开另一个文件？')) return;
            openEditor(file);
        }

        function openEditor(file) {
            cancelAutoSave();
            composing = false;
            $('autoSaveNotice').hidden = true;
            currentId = file.id;
            area.value = file.content;
            dirty = false;
            refreshEditor();
            showPanel('panel-editor');
            area.focus();
        }

        function cancelAutoSave() {
            clearTimeout(autoSaveTimer);
            autoSaveTimer = null;
        }

        function scheduleAutoSave() {
            cancelAutoSave();
            if (!dirty || composing) return;
            const editingId = currentId;
            autoSaveTimer = setTimeout(() => {
                autoSaveTimer = null;
                if (dirty && !composing && currentId === editingId) safely(() => saveEditor(true));
            }, AUTO_SAVE_DELAY);
        }

        function showAutoSaveNotice(message, error = false) {
            clearTimeout(autoNoticeTimer);
            const notice = $('autoSaveNotice');
            notice.textContent = message;
            notice.classList.toggle('is-error', error);
            notice.hidden = false;
            autoNoticeTimer = setTimeout(() => { notice.hidden = true; }, 2800);
        }

        function saveEditor(automatic = false) {
            cancelAutoSave();
            if (clearingFiles) { scheduleAutoSave(); toast('正在清理文档，请稍后保存。', true); return false; }
            if (composing) { toast('请先完成输入法组词，再保存。', true); return false; }
            if (automatic && !dirty) return !storageBlocked;
            let file = getFile(currentId);
            if (file?.kind === 'attachment') throw new Error('导入原件不能被编辑器覆盖，请创建文本副本。');
            let saved;
            if (!file) {
                if (automatic && !area.value) { dirty = false; refreshEditor(); return true; }
                let name;
                if (automatic) {
                    const base = `未命名文档-${Date.now()}`;
                    name = base + '.txt';
                    let suffix = 2;
                    while (files.some(item => item.name === name)) name = `${base}-${suffix++}.txt`;
                } else {
                    name = prompt('新文档文件名：', '编辑文档.txt');
                    if (name === null) { scheduleAutoSave(); return false; }
                }
                try {
                    ({file, saved} = addFile(name, area.value, extension(name), false));
                } catch (error) {
                    if (!automatic) scheduleAutoSave();
                    throw error;
                }
                currentId = file.id;
            } else {
                file.content = area.value;
                file.size = byteSize(file.content);
                file.modified = new Date().toLocaleString();
                saved = persist();
                renderFiles();
            }
            dirty = !saved;
            refreshEditor();
            if (automatic) {
                showAutoSaveNotice(saved ? `已自动保存：${file.name}（${new Date().toLocaleTimeString()}）` : '自动保存未写入缓存，仅保留本页内存，请下载备份。', !saved);
            } else {
                $('autoSaveNotice').hidden = true;
                toast(saved ? '已保存到浏览器本地缓存' : '仅保存于本次会话，请立即下载备份', !saved);
            }
            return saved;
        }

        function backFromEditor() {
            if (dirty && !saveEditor(true) && !confirm('保存未成功写入浏览器缓存，内容仍在本页内存中。是否仍返回？请勿直接关闭页面。')) return;
            showPanel(editorReturnPanel);
        }

        function resetEditor() {
            cancelAutoSave();
            composing = false;
            $('autoSaveNotice').hidden = true;
            currentId = null;
            dirty = false;
            area.value = '';
            refreshEditor();
        }

        async function deleteFile(id) {
            const file = getFile(id);
            if (clearingFiles || (file?.kind === 'attachment' && (importing || attachmentBusy))) throw new Error('正在处理原件，请稍后再删除。');
            if (!file || !confirm(`确认删除“${file.name}”？${file.id === currentId && dirty ? '该文件还有未保存编辑，也将丢弃。' : ''}`)) return;
            if (file.kind === 'attachment') {
                attachmentBusy = true;
                updateImportControls();
                renderFiles();
                try {
                    if (!file.sessionOnly) await attachmentStore('readwrite', store => store.delete(file.id));
                    files = files.filter(item => item.id !== file.id);
                    toast('已删除浏览器中的原件记录，电脑上的原文件未改动。');
                } finally {
                    attachmentBusy = false;
                    updateImportControls();
                    renderFiles();
                }
                return;
            }
            files = files.filter(item => item.id !== file.id);
            if (currentId === file.id) resetEditor();
            const saved = persist();
            renderFiles();
            toast(saved ? '已删除' : '已从本次会话移除，但未写入缓存', !saved);
        }

        async function deleteAll() {
            if (!attachmentsReady || importing || attachmentBusy) throw new Error('正在读取或处理原件，请稍后再清空。');
            if (!confirm('确认清空当前文档列表？当前文件的未保存编辑也会丢弃。已下载的磁盘文件不受影响。')) return;
            const ids = new Set(files.map(file => file.id));
            const stored = files.filter(file => file.kind === 'attachment' && !file.sessionOnly);
            clearingFiles = true;
            attachmentBusy = true;
            resetEditor();
            updateImportControls();
            renderFiles();
            try {
                if (stored.length) await attachmentStore('readwrite', store => { stored.forEach(file => store.delete(file.id)); });
                files = files.filter(file => !ids.has(file.id));
                const saved = persist();
                toast(saved ? '已清空文档列表，未删除电脑原文件。' : '已清空本次列表，但文本缓存写入失败，请查看顶部提示。', !saved);
            } finally {
                clearingFiles = false;
                attachmentBusy = false;
                updateImportControls();
                renderFiles();
            }
        }

        function downloadContent(name, content, type) {
            if (binaryTypes.includes(type)) throw new Error('不能将纯文本伪装为 Office / PDF 文件，请选择 TXT 或其他文本格式。');
            const mime = {txt: 'text/plain', md: 'text/markdown', html: 'text/html', css: 'text/css',
                js: 'text/javascript', json: 'application/json', csv: 'text/csv', xml: 'application/xml', py: 'text/x-python'};
            downloadBlob(name, new Blob([content], {type: (mime[type] || 'text/plain') + ';charset=utf-8'}));
        }

        function downloadBlob(name, blob) {
            const url = URL.createObjectURL(blob);
            const link = node('a');
            link.href = url;
            link.download = name;
            root.append(link);
            try { link.click(); } finally {
                link.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }
            toast('已发起下载：' + name);
        }

        function downloadFile(id) {
            const file = getFile(id);
            if (!file) throw new Error('文件不存在。');
            if (file.kind === 'attachment') {
                downloadBlob(file.name, new Blob([file.blob], {type: 'application/octet-stream'}));
                return;
            }
            if (binaryTypes.includes(file.type)) {
                if (!confirm('旧版此类记录仅包含文本，并非真正的 Office/PDF 文件。是否以 TXT 下载？')) return;
                downloadContent(withExtension(file.name, 'txt'), file.content, 'txt');
            } else downloadContent(file.name, file.content, file.type);
        }

        function exportEditor() {
            const file = getFile(currentId);
            const suggested = file ? (binaryTypes.includes(file.type) ? withExtension(file.name, 'txt') : file.name) : '编辑文档.txt';
            const name = prompt('导出文件名（改变格式时将尝试转换）：', suggested);
            if (name === null) return;
            const targetName = validName(name);
            const type = extension(targetName);
            const content = convertContent(area.value, currentType(), type);
            downloadContent(targetName, content, type);
        }

        function showConvertModal() {
            const editableFiles = files.filter(file => file.kind !== 'attachment');
            if (!editableFiles.length) { toast('请先创建文本文件或为导入文本建立编辑副本；原件不直接参与转换。', true); return; }
            const dialog = showModal('格式转换');
            const form = node('form');
            form.id = 'convertForm';
            form.innerHTML = '<label for="convertSource">选择文件</label><select id="convertSource"></select>' +
                '<label for="convertTarget">转换为</label><select id="convertTarget"></select>';
            const actions = node('div', undefined, 'actions');
            const submit = actionButton('转换并另存', 'unused');
            delete submit.dataset.action;
            submit.type = 'submit';
            actions.append(submit, actionButton('转换并下载', 'convert-download', 'btn btn-green'), actionButton('取消', 'close-modal', 'btn btn-ghost'));
            form.append(actions);
            dialog.append(form);
            editableFiles.forEach(file => $('convertSource').append(new Option(file.name, file.id)));
            ['txt', 'md', 'html', 'csv', 'json', 'xml'].forEach(type => $('convertTarget').append(new Option(type.toUpperCase(), type)));
            $('convertSource').focus();
        }

        function convertFile(download = false) {
            const file = getFile($('convertSource').value);
            if (!file) throw new Error('请选择有效的源文件。');
            if (file.kind === 'attachment') throw new Error('原件不直接参与格式转换，请先创建文本副本。');
            const type = $('convertTarget').value;
            const content = convertContent(file.content, file.type, type);
            const name = withExtension(file.name, type);
            if (download) downloadContent(name, content, type);
            else addFile(name, content, type);
            closeModal();
        }

        function pasteConvert() {
            const result = $('pasteResult');
            result.hidden = true;
            result.textContent = '';
            const content = $('pasteContent').value;
            if (!content.trim()) throw new Error('请先粘贴内容。');
            const converted = convertContent(content, $('pasteFromType').value, $('pasteToType').value);
            result.textContent = converted;
            result.hidden = false;
            toast('转换完成');
        }

        function formatEditor(command, value) {
            const control = $('editorToolbar').querySelector(`[data-command="${command}"]`);
            if (!control || control.disabled) return;
            area.focus();
            const font = command === 'fontName' ? fonts.find(item => item[0] === value) : null;
            if (command === 'fontName') {
                if (!font) return;
                area.style.fontFamily = font[2];
                if (currentType() !== 'html' || area.selectionStart === area.selectionEnd) return;
            }
            if (command === 'undo' || command === 'redo') {
                if (typeof document.execCommand !== 'function' || !document.execCommand(command)) toast('当前没有可执行的撤销/重做，或浏览器不支持。', true);
                return;
            }
            const start = area.selectionStart, end = area.selectionEnd;
            const selected = area.value.slice(start, end);
            const text = selected || '文字';
            const html = currentType() === 'html';
            let replacement;
            if (command === 'indent') replacement = (selected || '').split('\n').map(line => '    ' + line).join('\n');
            else if (command === 'outdent') replacement = selected.replace(/^(?: {1,4}|\t)/gm, '');
            else if (command === 'bold') replacement = html ? `<strong>${text}</strong>` : `**${text}**`;
            else if (command === 'italic') replacement = html ? `<em>${text}</em>` : `*${text}*`;
            else if (command === 'underline') replacement = `<u>${text}</u>`;
            else if (command === 'strikeThrough') replacement = html ? `<s>${text}</s>` : `~~${text}~~`;
            else if (command === 'horizontalRule') replacement = html ? '\n<hr>\n' : '\n---\n';
            else if (command === 'insertUnorderedList' || command === 'insertOrderedList') {
                const ordered = command === 'insertOrderedList';
                const lines = (selected || '列表项').split('\n');
                replacement = html ? `<${ordered ? 'ol' : 'ul'}>\n` + lines.map(line => `  <li>${line}</li>`).join('\n') + `\n</${ordered ? 'ol' : 'ul'}>` :
                    lines.map((line, index) => `${ordered ? (index + 1) + '.' : '-'} ${line}`).join('\n');
            } else {
                let style;
                if (command === 'fontSize' && ['12', '16', '24', '32'].includes(value)) style = `font-size:${value}px`;
                if (font) style = `font-family:${font[2]}`;
                if (['foreColor', 'hiliteColor'].includes(command) && /^#[0-9a-f]{6}$/i.test(value)) style = `${command === 'foreColor' ? 'color' : 'background-color'}:${value}`;
                const alignment = {justifyLeft: 'left', justifyCenter: 'center', justifyRight: 'right'}[command];
                if (alignment) replacement = `<div style="text-align:${alignment}">${text}</div>`;
                else if (style) replacement = `<span style="${escapeHtml(style)}">${text}</span>`;
            }
            if (replacement === undefined) return;
            // insertText preserves browser undo history when available; source text is never HTML-inserted.
            let inserted = false;
            try { inserted = document.execCommand?.('insertText', false, replacement); } catch { /* Use textarea fallback. */ }
            if (!inserted) area.setRangeText(replacement, start, end, 'end');
            area.dispatchEvent(new Event('input', {bubbles: true}));
        }

        function normalizeToolUrl(value) {
            const text = String(value).trim();
            if (!text || text.length > 2048 || /[\u0000-\u001f]/.test(text)) throw new Error('请输入有效的网址，长度不超过 2048 字符。');
            let url;
            try { url = new URL(text); } catch { throw new Error('请输入以 https:// 或 http:// 开头的完整链接。'); }
            if (!['https:', 'http:'].includes(url.protocol) || !url.hostname || url.username || url.password) {
                throw new Error('仅支持 HTTP / HTTPS 网页链接，不能包含用户名或密码。');
            }
            if (url.href.length > 2048) throw new Error('链接编码后的长度不能超过 2048 字符，请使用较短的网址。');
            return url.href;
        }

        function loadCustomLinks() {
            try {
                lastLinksStored = localStorage.getItem(LINKS_STORAGE);
                const stored = lastLinksStored === null ? [] : JSON.parse(lastLinksStored);
                if (!Array.isArray(stored)) throw new Error('链接缓存结构无效');
                const ids = new Set();
                customLinks = stored.map(item => {
                    if (!item || typeof item.name !== 'string' || !item.name.trim() || item.name.length > 80 ||
                        typeof item.url !== 'string' || (item.description !== undefined && typeof item.description !== 'string')) throw new Error('链接数据无效');
                    let id = typeof item.id === 'string' && item.id ? item.id : newId();
                    if (ids.has(id)) id = newId();
                    ids.add(id);
                    return {id, name: item.name.trim(), url: normalizeToolUrl(item.url), description: (item.description || '').slice(0, 300)};
                });
            } catch {
                linksStorageBlocked = true;
                warnStorage('自定义链接缓存无法读取或已损坏，原缓存未被覆盖。新链接仅在本次会话中保留，请另行记录网址。', 'links');
            }
        }

        function persistCustomLinks() {
            if (linksStorageBlocked) return false;
            try {
                if (localStorage.getItem(LINKS_STORAGE) !== lastLinksStored) throw new Error('链接缓存已被其他页面修改');
                const data = JSON.stringify(customLinks);
                localStorage.setItem(LINKS_STORAGE, data);
                lastLinksStored = data;
                return true;
            } catch {
                linksStorageBlocked = true;
                warnStorage('自定义链接未成功写入缓存，可能是空间不足、权限限制或另一页面修改了链接。请另行记录网址后再刷新。', 'links');
                return false;
            }
        }

        function showToolModal() {
            const dialog = showModal('上传链接 · 添加自定义工具网址');
            dialog.append(node('p', '仅保存到当前浏览器，不上传服务器。请勿添加带有 Token 或其他私密信息的网址。', 'hint'));
            const form = node('form');
            form.id = 'toolLinkForm';
            form.innerHTML = '<label for="toolLinkName">工具名称</label><input id="toolLinkName" required maxlength="80" placeholder="例如：项目文档">' +
                '<label for="toolLinkUrl">完整链接（HTTP / HTTPS）</label><input id="toolLinkUrl" type="url" required maxlength="2048" placeholder="https://example.com/docs">' +
                '<label for="toolLinkDescription">说明（可选）</label><textarea id="toolLinkDescription" maxlength="300" placeholder="填写用途或搜索关键字..."></textarea>';
            const buttons = node('div', undefined, 'actions');
            const submit = node('button', '保存链接', 'btn btn-primary');
            submit.type = 'submit';
            buttons.append(submit, actionButton('取消', 'close-modal', 'btn btn-ghost'));
            form.append(buttons);
            dialog.append(form);
            $('toolLinkName').focus();
        }

        function addToolLink() {
            const name = $('toolLinkName').value.trim();
            const url = normalizeToolUrl($('toolLinkUrl').value);
            const description = $('toolLinkDescription').value.trim();
            if (!name || name.length > 80 || description.length > 300) throw new Error('名称需为 1–80 字符，说明不超过 300 字符。');
            if (customLinks.some(item => item.url === url) || tools.some(item => normalizeToolUrl(item[3]) === url)) {
                throw new Error('这个链接已经在工具列表中，无需重复添加。');
            }
            customLinks.push({id: newId(), name, url, description});
            const saved = persistCustomLinks();
            $('toolSearchInput').value = '';
            renderTools();
            closeModal();
            toast(saved ? '链接已保存到当前浏览器' : '链接仅保留在本次会话中，请另行记录网址', !saved);
        }

        function removeToolLink(id) {
            const link = customLinks.find(item => item.id === id);
            if (!link || !confirm(`确认删除自定义链接“${link.name}”？不会影响对应网站。`)) return;
            customLinks = customLinks.filter(item => item.id !== id);
            const saved = persistCustomLinks();
            renderTools();
            toast(saved ? '自定义链接已删除' : '仅从本次会话中移除，未写入缓存', !saved);
        }

        function renderTools() {
            const keyword = $('toolSearchInput').value.trim().toLowerCase();
            const container = $('toolsGrid');
            container.replaceChildren();
            const entries = tools.map(([name, category, description, url, tags]) => ({name, category, description, url, tags}));
            entries.push(...customLinks.map(link => ({...link, category: '自定义链接', tags: ['自定义']})));
            entries.filter(item => [item.name, item.category, item.description, item.url, ...item.tags].join(' ').toLowerCase().includes(keyword)).forEach(item => {
                const card = node(item.id ? 'article' : 'a', undefined, 'tool-card');
                const link = item.id ? node('a', undefined, 'tool-link') : card;
                link.href = item.url;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                link.append(node('h4', item.name), node('p', `${item.category} · ${item.description}`));
                item.tags.forEach(tag => link.append(node('span', tag, 'tag')));
                if (item.id) {
                    link.append(node('p', item.url, 'tool-url'));
                    const buttons = node('div', undefined, 'actions');
                    buttons.append(actionButton('删除链接', 'remove-tool-link', 'btn btn-ghost', item.id));
                    card.append(link, buttons);
                }
                container.append(card);
            });
            if (!container.childElementCount) container.append(node('p', '未找到匹配工具', 'hint'));
        }

        const actions = {
            panel: button => showPanel(button.dataset.panel),
            'create-modal': showCreateModal,
            'import-files': () => $('localFileInput').click(),
            'convert-modal': showConvertModal,
            'close-modal': closeModal,
            'create-sample': () => createNewFile(true),
            'delete-all': deleteAll,
            delete: button => deleteFile(button.dataset.id),
            view: button => viewFile(button.dataset.id),
            edit: button => editFile(button.dataset.id),
            'preview-edit': button => { const id = button.dataset.id; closeModal(); return editFile(id); },
            download: button => downloadFile(button.dataset.id),
            'save-editor': () => saveEditor(),
            'back-editor': backFromEditor,
            'export-editor': exportEditor,
            'convert-download': () => convertFile(true),
            sample: button => { const type = button.dataset.type; if (Object.prototype.hasOwnProperty.call(samples, type)) addFile(`示例.${type}`, samples[type], type); },
            format: button => formatEditor(button.dataset.command),
            'add-tool-modal': showToolModal,
            'remove-tool-link': button => removeToolLink(button.dataset.id),
            'clear-tools': () => { $('toolSearchInput').value = ''; renderTools(); }
        };
        function safely(run) {
            const report = error => toast(error instanceof Error ? error.message : '操作失败，请检查输入内容。', true);
            try { return Promise.resolve(run()).catch(report); } catch (error) { report(error); }
        }

        root.addEventListener('click', event => {
            if (event.target === modal) { closeModal(); return; }
            const button = event.target.closest?.('[data-action]');
            if (!button || !root.contains(button) || button.disabled) return;
            const action = actions[button.dataset.action];
            if (typeof action === 'function' && Object.prototype.hasOwnProperty.call(actions, button.dataset.action)) safely(() => action(button));
        });
        root.addEventListener('submit', event => {
            const forms = {searchForm: () => { showPanel('panel-files'); renderFiles(); }, createForm: createNewFile,
                convertForm: convertFile, pasteForm: pasteConvert, toolLinkForm: addToolLink};
            if (Object.prototype.hasOwnProperty.call(forms, event.target.id)) {
                event.preventDefault();
                safely(() => forms[event.target.id]());
            }
        });
        root.addEventListener('input', event => {
            if (event.target === area) {
                dirty = true;
                $('autoSaveNotice').hidden = true;
                refreshEditor();
                if (event.isComposing) cancelAutoSave();
                else scheduleAutoSave();
            }
            else if (event.target === $('searchInput')) renderFiles();
            else if (event.target === $('toolSearchInput')) renderTools();
        });
        root.addEventListener('change', event => safely(() => {
            if (event.target.id === 'localFileInput') return importLocalFiles();
            if (event.target.id === 'newFileType') $('newFileName').value = withExtension($('newFileName').value || '新文档', event.target.value);
            if (event.target.closest('#editorToolbar') && event.target.dataset.command && event.target.value) {
                formatEditor(event.target.dataset.command, event.target.value);
                if (event.target.tagName === 'SELECT' && event.target.dataset.command !== 'fontName') event.target.selectedIndex = 0;
            }
        }));
        $('editorToolbar').addEventListener('mousedown', event => { if (event.target.closest('button')) event.preventDefault(); });
        area.addEventListener('compositionstart', () => { composing = true; cancelAutoSave(); });
        area.addEventListener('compositionend', () => {
            if (!composing) return;
            composing = false;
            dirty = true;
            refreshEditor();
            scheduleAutoSave();
        });
        root.addEventListener('keydown', event => {
            if (modal) {
                if (event.key === 'Escape') { event.preventDefault(); closeModal(); }
                if (event.key === 'Tab') {
                    const focusable = [...modal.querySelectorAll('button,input,select,textarea,a[href]')].filter(element => !element.disabled && element.getClientRects().length);
                    const first = focusable[0], last = focusable[focusable.length - 1];
                    if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
                    else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) { event.preventDefault(); first?.focus(); }
                }
            } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's' && !$('panel-editor').hidden) {
                event.preventDefault(); safely(saveEditor);
            }
        });
        window.addEventListener('beforeunload', event => {
            if (dirty || importing || attachmentBusy || files.some(file => file.kind === 'attachment' && file.sessionOnly) ||
                (storageBlocked && files.some(file => file.kind !== 'attachment')) || (linksStorageBlocked && customLinks.length)) {
                event.preventDefault(); event.returnValue = '';
            }
        });
        window.addEventListener('storage', event => {
            if ((event.key === STORAGE || event.key === null) && event.newValue !== lastStored) {
                storageBlocked = true;
                warnStorage('另一个页面修改了文档缓存。本页停止写入以避免覆盖；请先下载当前编辑的内容，再刷新以读取最新缓存。');
            }
            if ((event.key === LINKS_STORAGE || event.key === null) && event.newValue !== lastLinksStored) {
                linksStorageBlocked = true;
                warnStorage('另一个页面修改了自定义链接。本页停止写入链接缓存，请另行记录本页新添加的网址，再刷新。', 'links');
            }
        });

        function startParticles() {
            const canvas = $('particles');
            if (!canvas || typeof requestAnimationFrame !== 'function') return;
            let context;
            try { context = canvas.getContext('2d'); } catch { return; }
            if (!context) return;
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
            let width = 0, height = 0, points = [], frame = null;
            function resize() {
                width = window.innerWidth; height = window.innerHeight;
                const ratio = Math.min(window.devicePixelRatio || 1, 2);
                canvas.width = width * ratio; canvas.height = height * ratio;
                context.setTransform(ratio, 0, 0, ratio, 0, 0);
                points = Array.from({length: 32}, () => ({x: Math.random() * width, y: Math.random() * height,
                    vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3}));
            }
            function draw() {
                context.clearRect(0, 0, width, height);
                context.fillStyle = 'rgba(99,102,241,.5)';
                points.forEach(point => {
                    point.x = (point.x + point.vx + width) % width;
                    point.y = (point.y + point.vy + height) % height;
                    context.beginPath(); context.arc(point.x, point.y, 1.4, 0, Math.PI * 2); context.fill();
                });
                frame = requestAnimationFrame(draw);
            }
            function sync() {
                if (frame !== null) cancelAnimationFrame(frame);
                frame = null;
                if (!document.hidden && !reduced.matches) { resize(); draw(); }
            }
            window.addEventListener('resize', resize);
            document.addEventListener('visibilitychange', sync);
            reduced.addEventListener?.('change', sync);
            sync();
        }

        loadFiles();
        loadCustomLinks();
        fonts.forEach(([value, label]) => $('editorFont').append(new Option(label, value)));
        renderFiles();
        renderTools();
        refreshEditor();
        showPanel('panel-files');
        updateImportControls();
        safely(loadAttachments);
        startParticles();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
    else init();
})();
