"use strict";

const labels = {
	en: {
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
		pending: "Save or resolve your drafts before changing folders.", draftError: "Draft recovery storage is full or unavailable.",
		copySuffix: "draft", editor: "Note text", folderLabel: "Folder: ", grant: "Allow folder access",
		pathHint: "Enter an absolute folder path in plugin settings, or leave it blank to choose here.",
		accessHint: "Check that this folder exists, then select it to allow access:"
	},
	"zh-TW": {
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
		pending: "更換資料夾前，請先儲存或處理草稿。", draftError: "草稿復原空間已滿或無法使用。",
		copySuffix: "草稿", editor: "筆記內文", folderLabel: "資料夾：", grant: "授權資料夾",
		pathHint: "請在小工具設定填入完整的資料夾路徑，或留白後在這裡選擇。",
		accessHint: "請確認資料夾已存在，再選取它以授權讀寫："
	},
	"zh-CN": {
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
		pending: "更换文件夹前，请先保存或处理草稿。", draftError: "草稿恢复空间已满或不可用。",
		copySuffix: "草稿", editor: "笔记正文", folderLabel: "文件夹：", grant: "授权文件夹",
		pathHint: "请在小工具设置填写完整的文件夹路径，或留空后在这里选择。",
		accessHint: "请确认文件夹已存在，再选择它以授权读写："
	}

};

const ui = Object.fromEntries(Array.from(document.querySelectorAll("[id]"), el => [el.id, el]));
const key = "sticky-peco-notes/" + pf.fence.id;
const drafts = new Map();
const saveTimers = new Map();
let writingDraft = null;
let folder = "", name = "", base = "", seenVersion = "";
let manualFolder = "", settingAtPick = null, folderReady = false;
let conflict = false, preview = false, visible = true, draftStorageFailed = false;
let missingDirectory = false;
let recoveryFolder = "";
let message = "", pollTimer = 0, jobs = 0;
let queue = Promise.resolve();
let t = labels[pf.lang] || labels.en;

function run(work) {
	jobs++;
	queue = queue.then(work).catch(error => {
		message = error.message || String(error);
		draw();
	}).finally(() => { jobs--; });

	return queue;
}

function remember() {
	try {
		localStorage.setItem(key, JSON.stringify({ folder, manualFolder, settingAtPick, name, opened, treeVisible, drafts: Array.from(drafts) }));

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
	const names = (! folderReady && drafts.size) ? [...drafts.keys()] : opened;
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

		tab.classList.toggle("dirty", dirty);
		button.ariaLabel = button.textContent + ((dirty) ? " · " + t.dirty : "");
		close.title = close.ariaLabel = t.closeTab + " · " + file;
		if (file === name) button.setAttribute("aria-current", "page");
		else button.removeAttribute("aria-current");
	}
}

function draw() {
	const editable = folderReady && writablePath(name);

	updateProject();
	drawTabs();
	ui.add.hidden = ! folderReady;
	ui.add.disabled = ! writablePath(selectedDir);
	ui.folder.hidden = ! folder || (! folderReady && ! name);
	ui.empty.hidden = Boolean(name);
	ui.hint.textContent = folderReady ? t.empty : (! folder) ? t.pathHint :
		absoluteFolder(folder) ? t.accessHint + " " + folder : t.pathHint;
	ui.start.hidden = Boolean(folder) && ! absoluteFolder(folder);
	ui.start.textContent = folderReady ? t.add : folder ? t.grant : t.pick;
	ui.folder.textContent = t.folderLabel + (folder.split(/[\\/]/).pop() || folder);
	ui.folderPath.textContent = folder;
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
	ui.save.disabled = ! editable || ! drafts.has(name) || conflict;
	ui.save.textContent = t.save;
	ui.save.title = name ? pathFor(name) : "";
	ui.editPane.hidden = ! name || preview;
	drawChangeLines(ui.editPane.hidden ? null : drafts.get(name));
	ui.editor.readOnly = ! editable || Boolean(trashInProgress);
	ui.editor.setAttribute("aria-label", t.editor);
	ui.preview.hidden = ! name || ! preview;
	ui.conflict.hidden = ! conflict;
	ui.conflictText.textContent = t.conflict;
	ui.copy.textContent = needsRecoveryFolder() ? (recoveryFolder ? t.recoverIn + " " + recoveryFolder : t.chooseRecovery) :
		(missingDirectory || ! writablePath(name)) ? t.rootCopy : t.copy;
	ui.copy.disabled = needsRecoveryFolder() && ! recoveryFolder;
	ui.discard.textContent = t.discard;
	ui.status.textContent = message || ((folderChangePending() && drafts.size) ? t.pending :
		draftStorageFailed ? t.draftError : drafts.has(name) ? t.dirty : (name && ! editable) ? t.readOnly : name ? t.saved : "");
}

function renderView(text) {
	const plain = /\.txt$/i.test(name);

	ui.preview.classList.toggle("plain-text", plain);
	if (plain) ui.preview.textContent = text;
	else renderMarkdown(ui.preview, text, t, name);
}

function showText(raw, dirty) {
	base = dirty ? dirty.base : raw;

	const text = dirty ? dirty.text : editorText(raw);

	if (ui.editor.value !== text) ui.editor.value = text;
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
		discoverFolders();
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

	// Restored drafts and drafts kept while offline have no running save timer.
	if (! wasReady) for (const file of drafts.keys()) scheduleSave(file);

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

async function save(file) {
	const draft = drafts.get(file);

	if (! draft || ! folderReady || ! writablePath(file)) return;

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

	const sent = fileText(draft);

	if (sent !== disk) {
		writingDraft = draft;
		try { await pf.folder.write(pathFor(file), sent); }
		finally { writingDraft = null; }
	}

	draft.base = sent;
	if (name === file) {
		base = sent;
		conflict = false;
	}

	if (draft.text === editorText(sent)) drafts.delete(file);
	remember();
	if (name === file) message = "";
	draw();
}

async function applyFolder(wanted = name) {
	message = "";
	if (settingAtPick !== null && configuredFolder().toLowerCase() !== settingAtPick) {
		settingAtPick = null;
		remember();
	}

	if (folderChangePending() && ! drafts.size) {
		for (const timer of saveTimers.values()) clearTimeout(timer);
		saveTimers.clear();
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
	const picked = await pf.folder.pick();

	if (! picked) return;
	manualFolder = picked;
	settingAtPick = configuredFolder().toLowerCase();
	recoveryFolder = (folder.toLowerCase() !== picked.toLowerCase()) ? picked : "";
	remember();
	if (folderChangePending() && name && ! conflict) await save(name);
	await applyFolder();
}

function openCreate() {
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
		if (name && ! conflict) await save(name);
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

function scheduleSave(file) {
	const root = folder;

	clearTimeout(saveTimers.get(file));
	saveTimers.set(file, setTimeout(() => {
		saveTimers.delete(file);
		run(() => { if (folder === root) return save(file); });
	}, 750));
}

ui.editor.addEventListener("scroll", () => { ui.changeLines.scrollTop = ui.editor.scrollTop; });

ui.editor.addEventListener("input", () => {
	if (! name || ! folderReady || ! writablePath(name) || trashInProgress) return;

	let draft = drafts.get(name);

	if (! draft) {
		draft = { base, text: "" };

		drafts.set(name, draft);
	}

	draft.text = ui.editor.value;
	draft.revision = (draft.revision || 0) + 1;
	if (! conflict && draft !== writingDraft && draft.text === editorText(draft.base)) drafts.delete(name);
	message = "";
	remember();
	draw();
	if (! conflict && drafts.has(name)) scheduleSave(name);
});

async function selectTab(file, requireNote = false) {
	if (file === name) return;
	message = "";
	await scan(file, true, requireNote);
}

async function followNoteLink(file, section) {
	message = "";
	if (file && file !== name) await selectTab(file, true);
	if (! preview) {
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

ui.start.onclick = () => folderReady ? openCreate() : run(pickFolder);
ui.folder.onclick = () => run(pickFolder);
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
	preview = true;
	renderView(ui.editor.value);
	draw();
};

ui.edit.onclick = () => {
	if (! folderReady || ! writablePath(name)) return;
	preview = false;
	draw();
	ui.editor.focus();
};

ui.save.onclick = () => {
	const file = name;

	run(() => save(file));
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
	if (visible) pollTimer = setInterval(() => {
		if (jobs) return;
		if (folderChangePending() && ! drafts.size) run(() => applyFolder());
		else if (folderReady || drafts.size) run(async () => {
			await scan();
			if (! folderReady || ! visible || ! treeVisible) return;

			const activeDir = parentDir(name);
			const dirs = [...directories.keys()].filter(dir => dir && dir !== activeDir);

			if (dirs.length) await inspectFolder(dirs[refreshIndex++ % dirs.length]);
		});
	}, 3000);
}

pf.on("hide", () => {
	visible = false;
	ui.preview.scrollTo({ top: ui.preview.scrollTop, behavior: "instant" });
	watch();
	for (const timer of saveTimers.values()) clearTimeout(timer);
	saveTimers.clear();
	const root = folder;

	for (const file of drafts.keys()) run(() => { if (folder === root) return save(file); });
});

pf.on("show", () => { visible = true; watch(); run(() => applyFolder()); });

pf.on("settings", () => run(() => applyFolder()));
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
	treeVisible = state.treeVisible !== false;
	for (const file of state.opened || []) openTab(file);
	for (const [file, draft] of state.drafts || []) if (isNote(file)) {
		drafts.set(file, draft);
		openTab(file);
	}

	draw();
	watch();
	await applyFolder(isNote(state.name) ? state.name : opened[0] || "");
});
