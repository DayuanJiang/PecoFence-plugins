"use strict";

const labels = {
	en: {
		images: "Images", deleteImage: "Delete image", confirmImage: "Remove this image from the note on Save? Links in the text will remain.",
		screenshot: "Screenshot", pasteAgain: "Paste the unsaved screenshot again and remove its old reference before saving.", pasteChanged: "The text changed before the image was inserted. Paste the image again.", imageTooLarge: "This image exceeds the notebook storage limit.",
		quick: "Quick notes", projectMode: "Project", allNotes: "All notes", renameNote: "Rename note", openProject: "Open project folder",
		switchTo: "Switch to", removeNote: "Delete note", confirmNote: "Delete this note and its stored attachments?", unreadable: "This note could not be read.",
		indexError: "Could not cache the note list. Saved notes can be reopened.", incomplete: "Some notes could not be read. Reopen the fence to retry.",
		readOnly: "Read-only path", recoverIn: "Save draft copy in", chooseRecovery: "Choose a folder for the draft copy.",
		files: "Project files", closeTab: "Close tab", trash: "Recycle file", trashPrompt: "Move this file to the Recycle Bin?", changed: "The file changed. Review it before deleting.",
		plainCode: "Plain text", diagramSource: "Source", resolveFirst: "Save or resolve the draft before removing this file.", rootCopy: "Save draft copy in project root",
		linkUnavailable: "Link outside this notebook:", imageUnavailable: "Image unavailable in this preview.",
		missingNote: "Note not found:", missingHeading: "Heading not found:",
		pick: "Choose folder", choose: "Choose the folder that holds your notes.", empty: "Open a file from the sidebar or create a note.",
		add: "New note", tabs: "Notes", title: "Note title", format: "File type", make: "Create", cancel: "Cancel",
		save: "Save", view: "View", edit: "Edit", dirty: "Unsaved", saved: "Saved", copy: "Save draft as a copy",
		discard: "Discard draft", conflict: "The file changed outside this fence. Your draft is here.",
		invalid: "Enter a valid Windows file name.", exists: "That name is already in use.", cut: "Folder listing is incomplete. Use a smaller notebook folder.",
		apply: "Apply", closeDirty: "Save your changes before closing this tab.", discardTab: "Discard unsaved changes and close this tab?",
		pending: "Save or resolve your drafts before switching modes or folders.", draftError: "Draft recovery storage is full or unavailable.",
		copySuffix: "draft", editor: "Note text", folderLabel: "Folder: ", grant: "Allow folder access",
		indentHint: "Tab indents. Shift+Tab outdents. Press Esc, then Tab to leave the editor.",
		pathHint: "Enter an absolute folder path in plugin settings, or leave it blank to choose here.",
		accessHint: "Check that this folder exists, then select it to allow access:"
	},
	"zh-TW": {
		images: "圖片", deleteImage: "刪除圖片", confirmImage: "儲存時從便箋刪除這張圖片？正文中的連結會保留。",
		screenshot: "截圖", pasteAgain: "請重新貼上未儲存的截圖，並移除舊的圖片引用，再儲存便箋。", pasteChanged: "貼圖前正文已有變更，請重新貼上圖片。", imageTooLarge: "這張圖片超過筆記本的儲存上限。",
		quick: "隨手記", projectMode: "專案", allNotes: "所有便箋", renameNote: "重新命名便箋", openProject: "開啟專案資料夾",
		switchTo: "切換到", removeNote: "刪除便箋", confirmNote: "刪除這張便箋及其儲存的附件？", unreadable: "無法讀取這張便箋。",
		indexError: "無法快取便箋清單，已儲存的便箋仍可重新開啟。", incomplete: "部分便箋讀取失敗，重新顯示圍欄即可重試。",
		readOnly: "唯讀路徑", recoverIn: "將草稿副本存到", chooseRecovery: "請選擇草稿副本的資料夾。",
		files: "專案檔案", closeTab: "關閉分頁", trash: "移到回收筒", trashPrompt: "將這個檔案移到資源回收筒？", changed: "檔案內容已變更，請重新檢視再刪除。",
		plainCode: "純文字", diagramSource: "原始碼", resolveFirst: "請先儲存或處理草稿，再將檔案移到回收筒。", rootCopy: "將草稿副本存到專案根目錄",
		linkUnavailable: "連結位於筆記本外：", imageUnavailable: "預覽無法載入這張圖片。",
		missingNote: "找不到筆記：", missingHeading: "找不到標題：",
		pick: "選擇資料夾", choose: "選擇存放筆記的資料夾。", empty: "從檔案樹開啟檔案，或新增筆記。",
		add: "新增筆記", tabs: "筆記分頁", title: "筆記標題", format: "檔案格式", make: "建立", cancel: "取消",
		save: "儲存", view: "檢視", edit: "編輯", dirty: "尚未儲存", saved: "已儲存", copy: "將草稿另存副本",
		discard: "捨棄草稿", conflict: "檔案已在圍欄外變更。你的草稿仍在這裡。",
		invalid: "請輸入有效的 Windows 檔名。", exists: "這個名稱已經存在。", cut: "資料夾項目過多，請改選較小的筆記資料夾。",
		apply: "套用", closeDirty: "關閉這個分頁前，請先儲存變更。", discardTab: "捨棄未儲存的變更並關閉這個分頁？",
		pending: "切換模式或資料夾前，請先儲存或處理草稿。", draftError: "草稿復原空間已滿或無法使用。",
		copySuffix: "草稿", editor: "筆記內文", folderLabel: "資料夾：", grant: "授權資料夾",
		indentHint: "Tab 增加縮排，Shift+Tab 減少縮排。按 Esc 再按 Tab 可離開編輯器。",
		pathHint: "請在小工具設定填入完整的資料夾路徑，或留白後在這裡選擇。",
		accessHint: "請確認資料夾已存在，再選取它以授權讀寫："
	},
	"zh-CN": {
		images: "图片", deleteImage: "删除图片", confirmImage: "保存时从便签删除这张图片？正文里的链接会保留。",
		screenshot: "截图", pasteAgain: "请重新粘贴未保存的截图，并移除旧的图片引用，再保存便签。", pasteChanged: "贴图前正文已有更改，请重新粘贴图片。", imageTooLarge: "此图片超出笔记本的存储上限。",
		quick: "随手记", projectMode: "项目", allNotes: "所有便签", renameNote: "重命名便签", openProject: "打开项目文件夹",
		switchTo: "切换到", removeNote: "删除便签", confirmNote: "删除这张便签及其保存的附件？", unreadable: "无法读取这张便签。",
		indexError: "无法缓存便签列表，已保存的便签仍可重新打开。", incomplete: "部分便签读取失败，重新显示围栏即可重试。",
		readOnly: "只读路径", recoverIn: "将草稿副本保存到", chooseRecovery: "请选择草稿副本的文件夹。",
		files: "项目文件", closeTab: "关闭标签", trash: "移到回收站", trashPrompt: "将此文件移到回收站？", changed: "文件已更改，请重新查看后再删除。",
		plainCode: "纯文本", diagramSource: "源代码", resolveFirst: "请先保存或处理草稿，再将文件移到回收站。", rootCopy: "将草稿副本保存到项目根目录",
		linkUnavailable: "链接位于笔记本外：", imageUnavailable: "预览无法加载这张图片。",
		missingNote: "找不到笔记：", missingHeading: "找不到标题：",
		pick: "选择文件夹", choose: "选择存放笔记的文件夹。", empty: "从文件树打开文件，或新建笔记。",
		add: "新建笔记", tabs: "笔记标签", title: "笔记标题", format: "文件格式", make: "创建", cancel: "取消",
		save: "保存", view: "查看", edit: "编辑", dirty: "未保存", saved: "已保存", copy: "将草稿另存副本",
		discard: "放弃草稿", conflict: "文件已在围栏外更改。你的草稿仍在这里。",
		invalid: "请输入有效的 Windows 文件名。", exists: "这个名称已经存在。", cut: "文件夹项目过多，请选择较小的笔记文件夹。",
		apply: "应用", closeDirty: "关闭此标签页前，请先保存更改。", discardTab: "放弃未保存的更改并关闭此标签页？",
		pending: "切换模式或文件夹前，请先保存或处理草稿。", draftError: "草稿恢复空间已满或不可用。",
		copySuffix: "草稿", editor: "笔记正文", folderLabel: "文件夹：", grant: "授权文件夹",
		indentHint: "Tab 增加缩进，Shift+Tab 减少缩进。按 Esc 再按 Tab 可离开编辑器。",
		pathHint: "请在小工具设置填写完整的文件夹路径，或留空后在这里选择。",
		accessHint: "请确认文件夹已存在，再选择它以授权读写："
	}

};

const ui = Object.fromEntries(Array.from(document.querySelectorAll("[id]"), el => [el.id, el]));
const key = "sticky-peco-notes/" + pf.fence.id;
const drafts = new Map();
const pendingSaves = new WeakMap();
let folder = "", name = "", base = "", seenVersion = "";
let editorDocument = "";
let manualFolder = "", settingAtPick = null, folderReady = false;
let conflict = false, preview = false, visible = true, draftStorageFailed = false;
let missingDirectory = false;
let recoveryFolder = "";
let message = "", pollTimer = 0, jobs = 0;
let queue = Promise.resolve();
let t = labels[pf.lang] || labels.en;
let mode = "quick";
const sessions = { quick: {}, project: {} };

function run(work) {
	jobs++;
	queue = queue.then(work).catch(error => {
		message = error.message || String(error);
		draw();
	}).finally(() => { jobs--; });

	return queue;
}

function currentSession() {
	const session = { name, opened, treeVisible, drafts: Array.from(drafts) };

	if (mode === "project") session.preview = preview;
	else {
		session.blankPages = opened.filter(id => notebookPages.get(id)?.stored === false)
			.map(id => [id, notebookPages.get(id).format || "md", notebookPages.get(id).order]);

		// Recover text edits after a restart. Uncommitted renames live only in this WebView.
		session.drafts = [];
		for (const [id, draft] of drafts) {
			if (draft.title === undefined) session.drafts.push([id, draft]);
			else if (! notebookPages.has(id) || ! draftUnchanged(id, draft, false)) {
				const { title, ...recoverable } = draft;

				session.drafts.push([id, recoverable]);
			}
		}
	}
	return session;
}

function remember() {
	sessions[mode] = currentSession();

	try {
		localStorage.setItem(key, JSON.stringify({ ...sessions.project, folder, manualFolder, settingAtPick, mode, quick: sessions.quick }));

		draftStorageFailed = false;
	}

	catch {
		draftStorageFailed = true;
	}

}

function pathFor(file, root = folder) { return file ? root.replace(/\\$/, "") + "\\" + file.replace(/\//g, "\\") : root; }

function writablePath(file, root = folder) { return ! pathFor(file, root).split(/[\\/]/).some(part => part.startsWith(".")); }

function needsRecoveryFolder() { return ! folderReady || ! writablePath(""); }

function configuredFolder() {
	const value = (pf.settings?.notebookPath || "").trim().replace(/\//g, "\\");

	return (/^[a-z]:\\+$/i.test(value)) ? value.slice(0, 3) : value.replace(/\\+$/, "");
}

function targetFolder() {
	const setting = configuredFolder();

	return (manualFolder && setting.toLowerCase() === settingAtPick) ? manualFolder : setting || manualFolder;
}

function folderChangePending() { return targetFolder().toLowerCase() !== folder.toLowerCase(); }

function absoluteFolder(path) {
	return /^(?:[a-z]:\\(?:[^\\]|$)|\\\\[^\\]+\\[^\\]+)/i.test(path) && ! path.split("\\").some(part => part === "." || part === "..");
}

function editorText(raw) { return raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"); }

function fileText(draft) {
	const eol = draft.base.match(/\r\n|\r|\n/)?.[0] || "\n";

	return (draft.base.startsWith("\uFEFF") ? "\uFEFF" : "") + draft.text.replace(/\n/g, eol);
}

function drawTabs() {
	const names = (mode === "project" && ! folderReady && drafts.size) ? [...drafts.keys()] : opened;
	const tabs = ui.tabs.children;

	if (names.length !== tabs.length || names.some((file, i) => tabs[i].firstElementChild.dataset.file !== file)) {
		ui.tabs.replaceChildren(...names.map(file => {
			const tab = document.createElement("span");
			const button = document.createElement("button");
			const close = document.createElement("button");
			const duplicate = names.some(other => other !== file && leafName(other).toLowerCase() === leafName(file).toLowerCase());

			tab.className = "note-tab";
			button.type = "button";
			button.dataset.file = file;
			button.textContent = (duplicate) ? file : leafName(file);
			button.title = file;
			close.type = "button";
			close.className = "close-tab";
			close.textContent = "×";
			tab.append(button, close);
			return tab;
		}));
	}

	for (const tab of tabs) {
		const button = tab.firstElementChild, close = tab.lastElementChild;
		const file = button.dataset.file, dirty = drafts.has(file);

		if (mode === "quick" && button.title !== noteTitle(file)) button.title = button.textContent = noteTitle(file);
		tab.classList.toggle("dirty", dirty);
		button.ariaLabel = button.textContent + ((dirty) ? " · " + t.dirty : "");
		close.title = close.ariaLabel = t.closeTab + " · " + button.title;
		if (file === name) button.setAttribute("aria-current", "page");
		else button.removeAttribute("aria-current");
	}
}

function draw() {
	const quick = mode === "quick";
	const editable = quick ? notebookLoaded && activeQuickPage === name : folderReady && writablePath(name);

	updateProject();
	drawTabs();
	if (! quick || renamingPage !== name) renamingPage = "";
	ui.renameBar.hidden = ! renamingPage;
	ui.renamePrefix.textContent = (renamingPage) ? formatPrefix(ui.noteFormat.value) : "";
	ui.pageTitle.ariaLabel = t.title;
	ui.applyTitle.textContent = t.apply;
	ui.cancelTitle.ariaLabel = ui.cancelTitle.title = t.cancel;
	ui.modeSwitch.textContent = (quick ? t.quick : t.projectMode) + " ⇄";
	ui.modeSwitch.title = ui.modeSwitch.ariaLabel = t.switchTo + " " + (quick ? t.projectMode : t.quick);
	ui.add.hidden = ! quick && ! folderReady;
	ui.add.disabled = ! quick && ! writablePath(selectedDir);
	ui.noteFormat.hidden = ! quick || ! name || preview || Boolean(renamingPage);
	ui.noteFormat.disabled = ui.noteFormat.hidden || ! editable;
	ui.noteFormat.ariaLabel = ui.noteFormat.title = t.format;
	ui.folder.hidden = ui.folderPath.hidden = quick;
	ui.empty.hidden = Boolean(name);
	ui.hint.hidden = quick;
	ui.hint.textContent = quick ? t.quick : folderReady ? t.empty : (! folder) ? t.pathHint :
		absoluteFolder(folder) ? t.accessHint + " " + folder : t.pathHint;
	ui.start.hidden = ! quick && Boolean(folder) && ! absoluteFolder(folder);
	ui.start.textContent = (quick || folderReady) ? t.add : folder ? t.grant : t.pick;
	ui.folder.textContent = folder ? t.folderLabel + (folder.split(/[\\/]/).pop() || folder) : t.openProject;
	ui.folderPath.textContent = folder || t.openProject;
	ui.folder.setAttribute("aria-label", t.pick + " · " + ui.folder.textContent);
	ui.add.title = t.add;
	ui.add.setAttribute("aria-label", t.add);
	ui.tabs.setAttribute("aria-label", t.tabs);
	ui.title.placeholder = t.title;
	ui.title.setAttribute("aria-label", t.title);
	ui.format.setAttribute("aria-label", t.format);
	ui.make.textContent = t.make;
	ui.cancel.setAttribute("aria-label", t.cancel);
	ui.view.hidden = ui.edit.hidden = ui.save.hidden = ! name;
	ui.view.textContent = t.view;
	ui.edit.textContent = t.edit;
	ui.edit.disabled = ! editable;
	ui.edit.title = editable ? "" : t.readOnly;
	ui.view.setAttribute("aria-pressed", String(preview));
	ui.edit.setAttribute("aria-pressed", String(! preview));
	const blankNote = quick && notebookPages.get(name)?.stored === false;

	ui.save.disabled = ! editable || trashInProgress || (! drafts.has(name) && ! blankNote && renamingPage !== name && readingPaste?.id !== name) || conflict;
	ui.save.textContent = t.save;
	ui.save.title = name ? (quick ? noteTitle(name) : pathFor(name)) : "";
	ui.editPane.hidden = ! name || preview;
	drawChangeLines(ui.editPane.hidden ? null : drafts.get(name));
	ui.editor.readOnly = ! editable || Boolean(trashInProgress);
	ui.editor.setAttribute("aria-label", t.editor);
	ui.editor.title = t.indentHint;
	ui.preview.hidden = ! name || ! preview;
	ui.conflict.hidden = ! conflict;
	ui.conflictText.textContent = t.conflict;
	ui.copy.textContent = needsRecoveryFolder() ? (recoveryFolder ? t.recoverIn + " " + recoveryFolder : t.chooseRecovery) :
		(missingDirectory || ! writablePath(name)) ? t.rootCopy : t.copy;
	ui.copy.disabled = needsRecoveryFolder() && ! recoveryFolder;
	ui.discard.textContent = t.discard;
	ui.status.textContent = message || ((! quick && folderChangePending() && drafts.size) ? t.pending :
		draftStorageFailed ? t.draftError : (quick && unreadPages.size) ? t.incomplete : drafts.has(name) ? t.dirty : (name && ! editable) ? t.readOnly : name ? t.saved : "");
}

function renderView(text) {
	const plain = (mode === "quick") ? ui.noteFormat.value === "txt" : /\.txt$/i.test(name);

	ui.preview.classList.toggle("plain-text", plain);
	if (plain) ui.preview.textContent = text;
	else renderMarkdown(ui.preview, text, t, (mode === "quick") ? null : name);
}

function showText(raw, dirty) {
	base = dirty ? dirty.base : raw;

	const text = dirty ? dirty.text : (mode === "quick") ? raw : editorText(raw);
	const file = (mode === "quick") ? name : pathFor(name);

	if (file !== editorDocument || ui.editor.value !== text) {
		const focused = document.activeElement === ui.editor;

		// Detaching the textarea clears Chromium's undo entries even when both notes are empty.
		ui.editor.remove();
		ui.editor.value = text;
		ui.editPane.append(ui.editor);
		if (focused && ! preview) ui.editor.focus({ preventScroll: true });
		editorDocument = file;
		indentHistory = null;
	}

	if (preview) renderView(text);
}

async function scan(wanted = name, force = false, requireNote = false, closing = "") {
	if (! folder) return;

	const dir = parentDir(wanted);
	const wasReady = folderReady;
	let root;

	try {
		if (! absoluteFolder(folder)) throw new Error(t.pathHint);
		root = await listDirectory("");
		folderReady = true;
	}

	catch (error) {
		folderReady = false;
		if (! ui.create.hidden) ui.create.hidden = true;
		if (drafts.size) {
			const recovery = drafts.has(wanted) ? wanted : drafts.keys().next().value;
			const failure = error.message || String(error);

			if (! force && ! wasReady && conflict && name === recovery && message === failure) return;
			name = recovery;
			conflict = true;
			preview = false;
			seenVersion = "";
			showText("", drafts.get(name));
			message = failure;
			draw();
			return;
		}

		throw error;
	}

	let entry, next = "", missingParent = false;

	if (wanted && isNote(wanted)) {
		const items = await noteDirectory(dir, root);

		missingParent = items === null;
		entry = items?.find(item => ! item.folder && item.name.toLowerCase() === leafName(wanted).toLowerCase());
		if (entry) {
			const actual = relativeFile(dir, entry.name);

			next = opened.find(file => file.toLowerCase() === actual.toLowerCase()) || actual;
		}

		else if (directories.get(dir)?.cut) throw new Error(t.cut);
		else if (drafts.has(wanted)) next = wanted;
		else if (requireNote) throw new Error(t.missingNote + " " + wanted);
		else {
			opened = opened.filter(file => file !== wanted);

			const fallback = (closing) ? adjacentTab(closing) : opened.at(-1);

			if (fallback) return scan(fallback, true, false, closing);
		}

	}

	const version = entry ? entry.modified + "/" + entry.size : "missing";
	const switched = next !== name;

	if (switched || force || ! wasReady || seenVersion !== version || missingDirectory !== missingParent) {
		const raw = entry ? await pf.folder.read(entry.path) : null;
		const dirty = drafts.get(next); // Input can arrive while the file is being read.

		if (closing && drafts.has(closing)) return;
		openTab(next);
		if (switched) {
			trashTarget = null;
			preview = Boolean(next);
		}

		name = next;
		missingDirectory = missingParent;
		seenVersion = version;
		conflict = Boolean(dirty) && (dirty.base !== raw || ! writablePath(next));
		showText(raw ?? "", dirty);
		if (switched) ui.preview.scrollTop = ui.editor.scrollTop = 0;
		if (treeVisible) drawTree();
		remember();
		draw();
		if (switched) ui.tabs.querySelector('[aria-current="page"]')?.parentElement.scrollIntoView({ block: "nearest", inline: "nearest" });
	}

}

async function save(file, draft, snapshot) {
	if (drafts.get(file) !== draft) return;
	if (mode === "quick") return saveQuickPage(file, draft, snapshot);
	if (! folderReady || ! writablePath(file)) return;

	const dir = parentDir(file);
	const item = (await listDirectory(dir)).find(entry => entry.name.toLowerCase() === leafName(file).toLowerCase() && ! entry.folder);

	if (! item && directories.get(dir)?.cut) throw new Error(t.cut);
	const disk = item ? await pf.folder.read(item.path) : null;

	if (drafts.get(file) !== draft) return;
	if (disk !== draft.base) {
		if (name === file) conflict = true;
		draw();
		return;
	}

	const sent = fileText(snapshot);

	if (sent !== disk) await pf.folder.write(pathFor(file), sent);

	draft.base = sent;
	if (name === file) {
		base = sent;
		conflict = false;
	}

	if (name === file) message = "";
}

async function applyFolder(wanted = name) {
	if (mode !== "project") return;
	message = "";
	if (settingAtPick !== null && configuredFolder().toLowerCase() !== settingAtPick) {
		settingAtPick = null;
		remember();
	}

	if (folderChangePending() && ! drafts.size) {
		folder = targetFolder();
		name = base = seenVersion = wanted = "";
		opened = [];
		directories.clear();
		unlisted.clear();
		refreshIndex = 0;
		expanded.clear();
		selectedDir = "";
		trashTarget = null;
		recoveryFolder = "";
		folderReady = preview = conflict = false;
		ui.create.hidden = true;
		remember();
	}

	draw();
	await scan(wanted, true);
}

async function pickFolder() {
	if (mode !== "project") return;

	const picked = await pf.folder.pick();

	if (! picked) return;
	manualFolder = picked;
	settingAtPick = configuredFolder().toLowerCase();
	recoveryFolder = (folder.toLowerCase() !== picked.toLowerCase()) ? picked : "";
	remember();
	await applyFolder();
}

function restoreSession(state) {
	const quick = mode === "quick";
	const valid = quick ? validPageId : isNote;

	treeVisible = state.treeVisible !== false;
	opened = (state.opened || []).filter(valid);
	drafts.clear();
	for (const [id, draft] of state.drafts || []) {
		if (! valid(id) || typeof draft?.text !== "string" || typeof draft.base !== "string") continue;
		if (quick) draft.summary = noteSummary(draft.text);
		drafts.set(id, draft);
		if (! opened.includes(id)) opened.push(id);
	}

	if (quick) {
		for (const [id, format, order] of state.blankPages || []) if (valid(id) && opened.includes(id) && ! notebookPages.has(id)) {
			notebookPages.set(id, { title: defaultNoteTitle(id), summary: "", order, stored: false, format: (format === "txt") ? "txt" : "md" });
			if (Number.isSafeInteger(order)) lastPageTime = Math.max(lastPageTime, order);
		}

		for (const id of drafts.keys()) if (! notebookPages.has(id)) notebookPages.set(id, { title: defaultNoteTitle(id), summary: "", stored: false });
		for (const id of opened) pageFiles.add(pageFile(id));
	}

	name = opened.includes(state.name) ? state.name : opened[0] || "";
	preview = Boolean(name && (quick ? ! editingIds.has(name) : (state.preview ?? ! drafts.has(name))));
}

async function activateMode() {
	watch();
	if (mode === "project") return applyFolder(name);

	await loadNotebook();
	opened = opened.filter(id => notebookPages.has(id));
	if (! opened.includes(name)) name = opened[0] || "";
	await openQuickPage(name);
}

async function switchMode(next) {
	if (mode === next) return;
	if (next === "quick" && ! drafts.size) await loadNotebook();
	if (drafts.size) {
		const id = drafts.keys().next().value;

		if (id !== name) await selectTab(id);
		throw new Error(((mode === "quick") ? noteTitle(id) : id) + " · " + t.pending);
	}

	sessions[mode] = currentSession();
	mode = next;

	base = seenVersion = message = activeQuickPage = "";
	conflict = preview = folderReady = missingDirectory = false;
	trashTarget = null;
	ui.create.hidden = true;
	ui.editor.value = "";
	ui.preview.replaceChildren();
	ui.tree.replaceChildren();
	restoreSession(sessions[mode]);
	remember();
	draw();
	await activateMode();
}

function openCreate() {
	if (mode === "quick") return run(newQuickPage);
	if (! writablePath(selectedDir)) return;
	if (ui.create.hidden) ui.title.value = "";
	ui.create.hidden = false;
	ui.title.focus();
}

function validName(file) {
	return safePart(file);
}

async function writeNew(file, text, root = folder) {
	if (! isNote(file) || ! writablePath(file, root)) throw new Error(t.readOnly);

	const result = await pf.folder.list(pathFor(parentDir(file), root));
	const items = result.items;

	if (result.cut) throw new Error(t.cut);
	if (items.some(item => item.name.toLowerCase() === leafName(file).toLowerCase())
		|| (root === folder && [...drafts.keys()].some(path => path.toLowerCase() === file.toLowerCase()))) throw new Error(t.exists);
	await pf.folder.write(pathFor(file, root), text);
}

function createNote() {
	if (ui.create.hidden || ui.make.disabled) return;

	const title = ui.title.value.trim();
	const file = relativeFile(selectedDir, title + ui.format.value);
	const root = folder;

	run(async () => {
		if (ui.create.hidden || root !== folder) return;
		if (! title || ! validName(title)) throw new Error(t.invalid);
		if (! writablePath(file)) throw new Error(t.readOnly);
		await writeNew(file, "", root);
		ui.create.hidden = true;
		message = "";
		await scan(file, true);
		preview = false;
		draw();
		ui.editor.focus();
	});

}

function requestResolution(copy) {
	const file = name, root = folder, draft = drafts.get(file), destination = recoveryFolder;
	const revision = draft?.revision;
	const offline = needsRecoveryFolder();
	const current = () => conflict && name === file && folder === root && drafts.get(file) === draft
		&& draft.revision === revision && needsRecoveryFolder() === offline && (! offline || destination === recoveryFolder);

	if (! conflict || ! draft) return;
	return run(() => resolveDraft(copy, file, draft, current, offline, destination));
}

async function resolveDraft(copy, file, draft, current, offline, destination) {
	if (! current()) return;

	const dir = parentDir(file);
	const items = offline ? null : await noteDirectory(dir, await listDirectory(""));
	const existing = items?.find(entry => ! entry.folder && entry.name.toLowerCase() === leafName(file).toLowerCase());
	let target = file;

	if (! current()) return;
	if (! existing && items && directories.get(dir)?.cut) throw new Error(t.cut);
	if (copy && ! offline && (items === null) !== missingDirectory) {
		await scan(file, true);
		return;
	}

	if (copy) {
		if (offline && ! destination) throw new Error(t.chooseRecovery);

		const original = (offline || missingDirectory || ! writablePath(file)) ? leafName(file).replace(/^\.+(?=.)/, "") : file;
		const dot = original.lastIndexOf(".");

		const stem = (dot > 0) ? original.slice(0, dot) : "note";
		const extension = file.slice(file.lastIndexOf("."));

		target = stem + "-" + t.copySuffix + "-" + crypto.randomUUID().slice(0, 8) + extension;
		await writeNew(target, fileText(draft), offline ? destination : folder);
	}

	else if (existing) await pf.folder.read(existing.path);

	if (! current()) return;
	drafts.delete(file);
	if (! existing) opened = opened.filter(path => path !== file);
	remember();
	message = "";
	if (offline) {
		name = base = seenVersion = "";
		conflict = preview = false;
		await applyFolder();
		if (copy && ! drafts.size && folder === destination && folderReady) await scan(target, true);
		return;
	}

	await scan(target, true);
}

ui.editor.addEventListener("scroll", () => { ui.changeLines.scrollTop = ui.editor.scrollTop; });

function draftUnchanged(file, draft, includeTitle = true) {
	if (mode === "project") return draft.text === editorText(draft.base);

	const page = notebookPages.get(file);
	const sameFormat = draft.format === draft.baseFormat || (! page.stored && ! draft.text);

	for (const key of Object.keys(draft.removedImages || {})) if (page.images?.[key]) return false;
	for (const [key, value] of Object.entries(draft.pastedImages || {})) {
		if (draft.removedImages?.[key]) continue;
		if (! page.images?.[key] && (imageSource(value).path || clipboardPixels.get(draft)?.has(key) || (draft.format === "md" && draft.text.includes("attachments/" + key + ".")))) return false;
	}

	return sameFormat && (! includeTitle || draft.title === undefined || draft.title === page.title) && draft.text === draft.base;
}

function editDraft(changes = {}) {
	const quick = mode === "quick";

	if (! name || trashInProgress || (quick ? activeQuickPage !== name : ! folderReady || ! writablePath(name))) return;

	let draft = drafts.get(name);

	if (! draft) {
		draft = { base, text: "" };
		if (quick) draft.baseFormat = savedNoteFormat;

		drafts.set(name, draft);
	}

	draft.text = ui.editor.value;
	if (quick) {
		draft.format = ui.noteFormat.value;
		if (typeof changes.title === "string") draft.title = changes.title;
		draft.summary = noteSummary(draft.text);
		if (changes.pastedImages) draft.pastedImages = { ...draft.pastedImages, ...changes.pastedImages };
		if (changes.removeImage) draft.removedImages = { ...draft.removedImages, [changes.removeImage]: true };
	}

	draft.revision = (draft.revision || 0) + 1;
	if (! conflict && ! pendingSaves.has(draft) && draftUnchanged(name, draft)) drafts.delete(name);
	message = "";
	remember();
	draw();
}

// Chromium undoes a line edit using the temporary replacement range. Keep selection
// offsets for this editor only; the browser still owns the text and its undo groups.
let indentHistory = null;
let applyingIndent = false;

function editorRange() {
	const { textLength, selectionStart, selectionEnd, selectionDirection } = ui.editor;

	return { textLength, start: selectionStart, end: selectionEnd, direction: selectionDirection };
}

function sameEditRange(a, b) {
	return a.textLength === b.textLength && a.start === b.start && a.end === b.end;
}

function recordEditorStep(step) {
	const { undo, redo } = indentHistory;

	// Bound the selection metadata for a long-lived editor. Older text undo remains native.
	if (undo.length >= 1024) undo.splice(0, 256);
	redo.length = 0;
	undo.push(step);
}

ui.editor.addEventListener("beforeinput", event => {
	if (indentHistory && ! applyingIndent && ! event.inputType.startsWith("history")) indentHistory.pending = { native: editorRange() };
});

function trackIndentSelection(event) {
	if (! indentHistory) return;

	const { undo, redo, pending } = indentHistory;
	let group, selection;

	indentHistory.pending = null;
	if (event.inputType === "historyUndo") {
		const range = editorRange();
		const index = undo.findLastIndex(step => sameEditRange(step.native, range));

		// Native typing may undo several input events together.
		group = (index < 0) ? [] : undo.splice(index);
		redo.push(group);
		if (group.length === 1) selection = group[0].before;
	}

	else if (event.inputType === "historyRedo") {
		group = redo.pop();
		if (! group) return;
		for (const step of group) undo.push(step);
		if (group.length === 1) selection = group[0].after;
	}

	else {
		if (pending) recordEditorStep(pending);
		else indentHistory = null;
	}

	if (selection) ui.editor.setSelectionRange(selection.start, selection.end, selection.direction);
}

ui.editor.addEventListener("input", event => {
	if (applyingIndent) return;
	trackIndentSelection(event);
	editDraft();
});

function indentSelection(editor, outdent) {
	const { value, selectionStart: start, selectionEnd: end, selectionDirection } = editor;

	// A single native edit keeps the browser's undo history and triggers the usual draft input event.
	if (! outdent && ! value.slice(start, end).includes("\n")) {
		if (indentHistory) indentHistory.pending = { native: editorRange() };
		document.execCommand("insertText", false, "\t");
		return;
	}

	const lineStartAt = pos => (pos > 0) ? value.lastIndexOf("\n", pos - 1) + 1 : 0;
	const indentWidth = line => /^(?: {0,3}\t| {1,4})/.exec(line)?.[0].length || 0;
	const first = lineStartAt(start);
	const last = lineStartAt((end > start && value[end - 1] === "\n") ? end - 1 : end);

	// Only replace through the last affected indent, even when the line itself is very long.
	const limit = (outdent) ? last + indentWidth(value.slice(last, last + 4)) : last;
	const original = value.slice(first, limit);
	let position = first, nextStart = start, nextEnd = end;
	const replacement = original.split("\n").map(line => {
		const lineStart = position;

		position += line.length + 1;
		if (! outdent) {
			if (lineStart < start) nextStart++;
			if (lineStart < end) nextEnd++;
			return "\t" + line;
		}

		const removed = indentWidth(line);

		nextStart -= Math.min(removed, Math.max(0, start - lineStart));
		nextEnd -= Math.min(removed, Math.max(0, end - lineStart));
		return line.slice(removed);
	}).join("\n");

	if (replacement === original) return;

	const before = editorRange();

	editor.setSelectionRange(first, limit);

	const native = editorRange();

	// Chromium can send several input events for one multiline replacement.
	applyingIndent = true;
	try {
		if (! document.execCommand(replacement ? "insertText" : "delete", false, replacement)) {
			editor.setSelectionRange(start, end, selectionDirection);
			return;
		}
	}

	finally { applyingIndent = false; }

	editor.setSelectionRange(nextStart, nextEnd, selectionDirection);
	indentHistory ??= { undo: [], redo: [], pending: null };
	recordEditorStep({ native, before, after: editorRange() });
	editDraft();
}

let releaseEditorTab = false;

ui.editor.addEventListener("blur", () => { releaseEditorTab = false; });
ui.editor.addEventListener("keydown", event => {
	if (event.key === "Shift") return;

	const release = releaseEditorTab;

	releaseEditorTab = false;
	if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.ctrlKey || event.altKey || event.metaKey) return;
	if (ui.editPane.hidden || ui.editor.readOnly) return;
	if (event.key === "Escape") releaseEditorTab = true;
	if (event.key !== "Tab" || release) return;
	event.preventDefault();
	indentSelection(ui.editor, event.shiftKey);
});

function startRename() {
	renamingPage = name;
	ui.pageTitle.value = noteTitle(name);
	draw();
	ui.pageTitle.focus();
	ui.pageTitle.select();
}

function formatPrefix(format) { return "【" + format + "】"; }

function finishRename() {
	const row = ui.tree.querySelector('[data-note="' + renamingPage + '"]');

	renamingPage = "";
	draw();
	row?.querySelector("[data-page]")?.focus({ preventScroll: true });
}

ui.applyTitle.onclick = () => {
	if (mode !== "quick" || ! name || renamingPage !== name) return;

	const title = ui.pageTitle.value.trim();

	editDraft({ title: title || defaultNoteTitle(name) });
	finishRename();
};
ui.cancelTitle.onclick = finishRename;
ui.pageTitle.onkeydown = event => {
	if (event.isComposing) return;
	if (event.key === "Enter") ui.applyTitle.click();
	if (event.key === "Escape") ui.cancelTitle.click();
};
ui.noteFormat.onchange = () => {
	if (mode !== "quick" || ! name || preview || renamingPage || ui.noteFormat.disabled) return;

	const page = notebookPages.get(name);

	if (! page.stored) page.format = ui.noteFormat.value;
	editDraft();
};

async function selectTab(file, requireNote = false) {
	if (file === name && (mode !== "quick" || activeQuickPage === file)) return;
	message = "";
	if (mode === "quick") {
		if (notebookPages.has(file)) await openQuickPage(file);
		return;
	}

	if (! isNote(file)) return;
	await scan(file, true, requireNote);
}

async function followNoteLink(file, section) {
	message = "";
	if (file && file !== name) await selectTab(file, true);
	if (! preview) {
		if (mode === "quick") return;
		preview = true;
		renderView(ui.editor.value);
	}

	draw();
	if (! section) {
		ui.preview.scrollTop = 0;
		return;
	}

	const heading = document.getElementById("note-heading-" + section);

	if (! heading || ! ui.preview.contains(heading)) throw new Error(t.missingHeading + " " + section);
	heading.focus({ preventScroll: true });
	const article = ui.preview;
	const top = article.scrollTop + heading.getBoundingClientRect().top - article.getBoundingClientRect().top;
	const behavior = (! visible || matchMedia("(prefers-reduced-motion: reduce)").matches) ? "instant" : "smooth";

	article.scrollTo({ top, behavior });
}

ui.preview.addEventListener("click", event => {
	const link = event.target.closest("a[data-note]");

	if (! link) return;
	event.preventDefault();
	run(() => followNoteLink(link.dataset.note, link.dataset.section));
});

ui.tabs.addEventListener("click", event => {
	const button = event.target.closest("button");

	if (! button) return;

	const file = button.parentElement.firstElementChild.dataset.file;

	if (button.classList.contains("close-tab")) run(() => closeTab(file));
	else run(() => selectTab(file));
});

ui.tabs.addEventListener("mousedown", event => {
	if (document.activeElement === ui.editor && event.target.closest(".close-tab")) event.preventDefault();
});

ui.start.onclick = () => (mode === "quick" || folderReady) ? openCreate() : run(pickFolder);
ui.folder.onclick = () => run(pickFolder);
ui.modeSwitch.onclick = () => {
	const next = (mode === "quick") ? "project" : "quick";

	run(() => switchMode(next));
};
ui.add.onclick = openCreate;
ui.make.onclick = createNote;
ui.cancel.onclick = () => { ui.create.hidden = true; message = ""; draw(); };

ui.title.onkeydown = event => {
	if (event.isComposing) return;
	if (event.key === "Enter") ui.make.click();
	if (event.key === "Escape") ui.cancel.click();
};

ui.view.onclick = () => {
	if (preview) return;
	if (mode === "quick") editingIds.delete(name);
	preview = true;
	renderView(ui.editor.value);
	draw();
};

ui.edit.onclick = () => {
	if (! name || (mode === "project" && (! folderReady || ! writablePath(name)))) return;
	if (mode === "quick") editingIds.add(name);
	preview = false;
	draw();
	ui.editor.focus();
};

function captureNoteSave() {
	const file = name;

	if (trashInProgress) return;
	if (file && mode === "quick" && renamingPage === file) ui.applyTitle.click();

	let draft = drafts.get(file);

	if (! draft && mode === "quick" && notebookPages.get(file)?.stored === false) {
		draft = { base, text: ui.editor.value, baseFormat: savedNoteFormat, format: ui.noteFormat.value };
		drafts.set(file, draft);
	}

	if (! draft) return;

	// Keep this revision even if the user edits again before the queued write starts.
	const snapshot = { ...draft };

	pendingSaves.set(draft, snapshot);
	return async () => {
		try { await save(file, draft, snapshot); }

		finally {
			if (pendingSaves.get(draft) === snapshot) {
				pendingSaves.delete(draft);
				if (drafts.get(file) === draft && ! (name === file && conflict) && draftUnchanged(file, draft)) drafts.delete(file);
			}

			remember();
			draw();
		}
	};
}

ui.save.onclick = () => {
	const paste = readingPaste;

	if (paste?.id === name) {
		if (paste.saveRequested) return;

		// Reserve this write's place before the next tab or mode action can be queued.
		paste.saveRequested = true;
		run(() => paste.writeSnapshot?.());
		return;
	}

	const writeSnapshot = captureNoteSave();

	if (writeSnapshot) run(writeSnapshot);
};

ui.copy.onclick = () => requestResolution(true);
ui.discard.onclick = () => requestResolution(false);
document.addEventListener("keydown", event => {
	if (event.ctrlKey && event.key.toLowerCase() === "s" && name) {
		event.preventDefault();
		ui.save.click();
	}

});

function watch() {
	clearInterval(pollTimer);
	if (! visible || mode !== "project") return;

	// Check the active note every three seconds. Use the intervening tick for one new folder.
	let discoveryTurn = false;

	pollTimer = setInterval(() => {
		discoveryTurn = ! discoveryTurn;
		if (jobs) return;
		if (discoveryTurn) {
			const dir = unlisted.values().next().value;

			if (dir && treeVisible && folderReady) run(() => inspectFolder(dir));
			return;
		}

		if (folderChangePending() && ! drafts.size) run(() => applyFolder());
		else if (folderReady || drafts.size) run(async () => {
			await scan();
			if (! folderReady || ! visible || ! treeVisible) return;

			const activeDir = parentDir(name);
			const dirs = [...directories.keys()].filter(dir => dir && dir !== activeDir);

			if (dirs.length) await inspectFolder(dirs[refreshIndex++ % dirs.length]);
		});
	}, 1500);
}

pf.on("hide", () => {
	visible = false;
	ui.preview.scrollTo({ top: ui.preview.scrollTop, behavior: "instant" });
	watch();
});

pf.on("show", () => {
	visible = true;
	watch();
	if (mode === "project") run(() => applyFolder());
	else if (unreadPages.size) run(async () => {
		if (mode !== "quick") return;
		await loadNotebook();
		if (name && activeQuickPage !== name) await openQuickPage(name);
		else draw();
	});
});

pf.on("settings", () => {
	if (mode === "project") run(() => applyFolder());
});
pf.on("theme", theme => document.documentElement.classList.toggle("dark", theme === "dark"));
pf.on("lang", lang => {
	t = labels[lang] || labels.en;
	document.documentElement.lang = lang;
	if (preview) renderView(ui.editor.value);
	draw();
});

document.documentElement.lang = pf.lang;
document.documentElement.classList.toggle("dark", pf.theme === "dark");
bindProject();
bindNotebookMenu();
bindImagePaste();
draw();

run(async () => {
	let state = {};

	try {
		state = JSON.parse(localStorage.getItem(key) || "{}");
	}

	catch {
		draftStorageFailed = true;
	}

	folder = state.folder || "";
	manualFolder = state.manualFolder ?? folder;
	settingAtPick = state.settingAtPick ?? null;
	mode = state.mode || ((folder || manualFolder || state.drafts?.length) ? "project" : "quick");
	sessions.project = { name: state.name, opened: state.opened, treeVisible: state.treeVisible, preview: state.preview, drafts: state.drafts };
	sessions.quick = state.quick || {};
	restoreSession(sessions[mode]);

	draw();
	await activateMode();
});
