"use strict";

const directories = new Map();
const unlisted = new Set();
const changedDirs = new Set();
const expanded = new Set();
const shownBranches = new Set(); // Expanded folders whose ancestors are also open.
let opened = [], treeVisible = true, selectedDir = "", trashTarget = null;
let refreshIndex = 0, expandedIndex = 0;
let trashInProgress = false;

function relativeFile(parent, leaf) { return parent ? parent + "/" + leaf : leaf; }
function parentDir(file) { return file.slice(0, Math.max(0, file.lastIndexOf("/"))); }
function leafName(file) { return file.split("/").pop(); }

function safePart(part) {
	return Boolean(part) && ! /[<>:"/\\|?*\u0000-\u001f]|[. ]$/.test(part)
		&& ! /^(con|prn|aux|nul|conin\$|conout\$|com[0-9¹²³]|lpt[0-9¹²³])\s*(?:\.|$)/i.test(part);
}

function isNote(file) { return typeof file === "string" && /\.(md|txt)$/i.test(file) && file.split("/").every(safePart); }

function projectRelativePath(from, path) {
	if (! path || /^[\\/]|[\\:]/.test(path)) return null;

	const parts = from.split("/").slice(0, -1);

	for (const part of path.split("/")) {
		if (part === ".") continue;
		if (part === "..") {
			if (! parts.length) return null;
			parts.pop();
		}

		else if (safePart(part)) parts.push(part);
		else return null;
	}

	return parts.join("/") || null;
}

async function listDirectory(dir, complete = false) {
	const result = await pf.folder.list(pathFor(dir));

	if (result.cut && complete) throw new Error(t.cut);

	const items = result.items.filter(item => safePart(item.name));
	const notes = items.filter(item => item.folder || isNote(item.name))
		.sort((a, b) => Number(b.folder) - Number(a.folder) || a.name.localeCompare(b.name));
	const previous = directories.get(dir);
	const changed = ! previous || previous.cut !== result.cut || previous.notes.length !== notes.length
		|| notes.some((item, i) => item.name !== previous.notes[i].name || item.folder !== previous.notes[i].folder);

	unlisted.delete(dir);
	const followChanges = changedDirs.delete(dir);

	// Moving a note between existing folders can leave the parent's list of names unchanged.
	if (! changed && ! notes.some((item, i) => item.folder && item.modified !== previous.notes[i].modified)) return items;

	const children = new Map(notes.filter(item => item.folder).map(item => [item.name, item.modified]));

	for (const child of children.keys()) {
		const path = relativeFile(dir, child);

		if (directories.has(path)) continue;
		directories.set(path, null);
		unlisted.add(path);
		// Keep all children of a newly moved subtree ahead of older discovery work.
		if (previous || followChanges) changedDirs.add(path);
	}

	for (const item of previous?.notes || []) {
		if (! item.folder) continue;
		if (children.has(item.name)) {
			const modified = children.get(item.name);

			if (modified && modified !== item.modified) changedDirs.add(relativeFile(dir, item.name));
			continue;
		}

		const removed = relativeFile(dir, item.name);

		for (const path of directories.keys()) if (path === removed || path.startsWith(removed + "/")) {
			directories.delete(path);
			unlisted.delete(path);
			changedDirs.delete(path);
			expanded.delete(path);
		}
	}

	const listing = { notes, cut: result.cut, hasNotes: previous?.hasNotes || false };

	directories.set(dir, listing);
	if (! changed) return items;

	// A deep note makes its whole path visible, even before the user expands a folder.
	let path = dir;

	while (directories.get(path)) {
		const current = directories.get(path);
		const hasNotes = current.notes.some(item => ! item.folder || directories.get(relativeFile(path, item.name))?.hasNotes);

		if (current.hasNotes === hasNotes) break;
		current.hasNotes = hasNotes;
		if (! path) break;
		path = parentDir(path);
	}

	if (selectedDir && ! directories.get(selectedDir)?.hasNotes) {
		while (selectedDir && ! directories.get(selectedDir)?.hasNotes) selectedDir = parentDir(selectedDir);
		draw();
	}

	if (treeVisible && (! dir || previous || listing.hasNotes || listing.cut)) drawTree();
	return items;
}

async function inspectFolder(dir) {
	try { return await listDirectory(dir); }

	catch {
		// One unreadable branch must not interrupt the others. The poll will retry it.
		unlisted.delete(dir);
		changedDirs.delete(dir);
	}
}

async function refreshTree() {
	const canRead = () => visible && treeVisible && folderReady && jobs <= 1;

	if (! canRead()) return;
	const active = parentDir(name); // scan() already checked this directory and the root.
	const open = [...shownBranches].filter(dir => dir !== active);

	// Keep expanded branches responsive even with a long queue of undiscovered folders.
	for (let i = 0; i < Math.min(3, open.length); i++) {
		if (! canRead()) return;
		const dir = open[expandedIndex++ % open.length];

		if (shownBranches.has(dir)) await inspectFolder(dir);
	}

	if (! canRead()) return;
	// Alternate changes with the oldest undiscovered branch so neither queue starves.
	let dir = changedDirs.values().next().value;

	if (! dir || (unlisted.size && refreshIndex++ % 2)) dir = unlisted.values().next().value;

	if (! dir) {
		const other = [...directories.keys()].filter(path => path && path !== active && ! shownBranches.has(path));

		if (other.length) await inspectFolder(other[refreshIndex++ % other.length]);
		return;
	}

	// Follow a newly moved subtree down to its notes without walking the entire project.
	for (let depth = 0; dir && depth < 3 && canRead(); depth++) {
		const items = await inspectFolder(dir);
		const child = items?.find(item => item.folder && unlisted.has(relativeFile(dir, item.name)));

		dir = child && relativeFile(dir, child.name);
	}
}

// When a nested directory disappears, keep its drafts recoverable. A permission error still surfaces.
async function noteDirectory(dir, root) {
	if (! dir) return root;
	try {
		return await listDirectory(dir);
	}

	catch (error) {
		let parent = "", items = root;

		for (const segment of dir.split("/")) {
			if (! items.some(item => item.folder && item.name.toLowerCase() === segment.toLowerCase())) {
				if (directories.get(parent)?.cut) throw error;
				return null;
			}

			parent = relativeFile(parent, segment);
			if (parent !== dir) items = await listDirectory(parent);
		}

		throw error;
	}

}

function treeButton(label, data, kind) {
	const button = document.createElement("button");

	button.type = "button";
	button.dataset[kind] = data;
	button.textContent = label;
	button.title = data || folder;
	return button;
}

function drawTree() {
	const root = document.createDocumentFragment();

	shownBranches.clear();
	function branch(parent, dir) {
		const listing = directories.get(dir);

		if (! listing) return;
		for (const item of listing.notes) {
			const path = relativeFile(dir, item.name);

			if (item.folder && ! directories.get(path)?.hasNotes) continue;

			const row = document.createElement("div");
			const button = treeButton(item.name, path, item.folder ? "dir" : "file");

			if (item.folder) {
				button.setAttribute("aria-expanded", String(expanded.has(path)));
				if (selectedDir === path) button.classList.add("selected-dir");
			}

			else if (name === path) button.setAttribute("aria-current", "page");
			row.append(button);
			if (item.folder && expanded.has(path)) {
				const children = document.createElement("div");

				shownBranches.add(path);
				children.className = "tree-children";
				branch(children, path);
				row.append(children);
			}

			parent.append(row);
		}
	}

	branch(root, "");
	for (const listing of directories.values()) if (listing?.cut) {
		const info = document.createElement("small");

		info.textContent = t.cut;
		root.append(info);
		break;
	}

	ui.tree.replaceChildren(root);
	ui.treeRoot.classList.toggle("selected-dir", ! selectedDir);
}

function openTab(file) {
	if (isNote(file) && ! opened.includes(file)) opened.push(file);
}

function selectDirectory(dir) {
	if (selectedDir === dir) return;
	selectedDir = dir;
	drawTree();
	draw();
}

function adjacentTab(file) {
	const index = opened.indexOf(file);

	return opened[index + 1] || opened[index - 1] || "";
}

async function closeTab(file, discard = null) {
	if (! opened.includes(file)) return;

	const draft = drafts.get(file);
	const canClose = () => ! drafts.has(file) || (discard && drafts.get(file) === discard.discardDraft && discard.revision === discard.discardDraft.revision);

	if (! canClose()) {
		if (mode !== "quick" || discard) throw new Error(((mode === "quick") ? noteTitle(file) : file) + " · " + t.closeDirty);
		trashTarget = { file, discardDraft: draft, revision: draft.revision };
		draw();
		ui.cancelTrash.focus();
		return;
	}

	const tabHadFocus = ui.tabs.contains(document.activeElement);

	if (file === name) {
		if (mode === "quick") await openQuickPage(adjacentTab(file), canClose);
		else await scan(adjacentTab(file), true, false, file);
	}

	if (! canClose()) return;
	if (discard) drafts.delete(file);
	if (mode === "quick" && ! notebookPages.get(file)?.stored) {
		notebookPages.delete(file);
		editingIds.delete(file);
	}

	opened = opened.filter(other => other !== file);
	remember();
	draw();
	if (tabHadFocus && document.activeElement === document.body) {
		const next = ui.tabs.querySelector('[aria-current="page"]') || ui.start;

		next.focus();
	}
}

function updateProject() {
	const quick = mode === "quick";

	ui.toggleTree.hidden = ! quick && ! folderReady;
	ui.toggleTree.title = ui.toggleTree.ariaLabel = quick ? t.allNotes : t.files;
	ui.toggleTree.setAttribute("aria-expanded", String(treeVisible));
	ui.project.hidden = (! quick && ! folderReady) || ! treeVisible;
	ui.treeRoot.parentElement.hidden = quick;
	ui.allNotes.hidden = ! quick;
	ui.allNotes.textContent = t.allNotes;
	if (quick && treeVisible) drawNotebookList();
	ui.treeRoot.textContent = folder.split(/[\\/]/).filter(Boolean).pop() || folder;
	ui.treeRoot.title = folder;
	ui.trash.hidden = quick || ! name;
	ui.trash.disabled = quick ? ! notebookLoaded : ! folderReady || ! writablePath(name);
	ui.trash.textContent = quick ? t.removeNote : t.trash;
	ui.trash.title = quick ? noteTitle(name) : name;
	ui.createDir.textContent = (selectedDir || ".") + "/";
	ui.createDir.title = pathFor(selectedDir);
	ui.make.disabled = ! folderReady || ! writablePath(selectedDir);
	ui.confirmTrash.textContent = (trashTarget?.image) ? t.deleteImage : (trashTarget?.discardDraft) ? t.discard : ui.trash.textContent;
	ui.cancelTrash.textContent = t.cancel;
	ui.removePrompt.hidden = ! trashTarget;
	if (trashTarget?.image) ui.removeLabel.textContent = t.confirmImage + " " + noteTitle(trashTarget.file) + " · " + quickImageTitle(trashTarget.file, trashTarget.image);
	else if (trashTarget) ui.removeLabel.textContent = quick ? (trashTarget.discardDraft ? t.discardTab : t.confirmNote) + " " + noteTitle(trashTarget.file) : t.trashPrompt + " " + trashTarget.file;
}

function bindProject() {
	ui.toggleTree.onclick = () => {
		treeVisible = ! treeVisible;
		if (treeVisible && mode === "project") {
			drawTree();
			pollProject();
		}

		remember();
		draw();
	};
	ui.treeRoot.onclick = () => selectDirectory("");
	ui.tree.addEventListener("click", event => {
		if (mode === "quick") {
			const button = event.target.closest("button");

			if (button) run(() => followTreeButton(button));
			return;
		}

		if (event.target === ui.tree) return selectDirectory("");

		const button = event.target.closest("button");

		if (! button) return;

		const { dir, file } = button.dataset;

		if (file) {
			selectDirectory(parentDir(file));
			return run(() => selectTab(file, true));
		}

		selectDirectory(dir);
		run(async () => {
			if (mode !== "project") return;
			if (expanded.has(dir)) expanded.delete(dir);
			else {
				await listDirectory(dir);
				expanded.add(dir);
			}

			drawTree();
		});

	});
	ui.trash.onclick = () => {
		if (! name || (mode === "project" && (! folderReady || ! writablePath(name)))) return;
		trashTarget = { folder, file: name, base: base, draft: drafts.get(name)?.text };
		draw();
		ui.cancelTrash.focus();
	};
	ui.cancelTrash.onclick = () => { trashTarget = null; draw(); };
	ui.confirmTrash.onclick = () => {
		const target = trashTarget;

		run(() => confirmRemoval(target));
	};
}

async function confirmRemoval(target) {
	if (! target || target !== trashTarget) return;
	trashTarget = null;
	draw();
	if (mode === "quick") {
		if (target.image) {
			if (! quickImage(target.file, target.image)) return;
			await selectTab(target.file);
			if (name !== target.file || ! quickImage(name, target.image)) return;
			editDraft({ removeImage: target.image });
			if (preview) renderView(ui.editor.value);
			return;
		}

		if (target.discardDraft) return closeTab(target.file, target);
		if (target.draft !== undefined) throw new Error(noteTitle(target.file) + " · " + t.resolveFirst);
		return removeQuickPage(target.file);
	}

	if (target.folder !== folder || target.file !== name || ! isNote(name)) return;
	if (drafts.has(name) || target.draft !== undefined) throw new Error(t.resolveFirst);
	if (await pf.folder.read(pathFor(name)) !== target.base) {
		await scan(name, true);
		throw new Error(t.changed);
	}

	if (drafts.has(name)) throw new Error(t.resolveFirst);
	trashInProgress = ui.editor.readOnly = true;
	try {
		if (! await pf.folder.trash(pathFor(name))) throw new Error(t.missingNote + " " + name);
	}

	finally {
		trashInProgress = false;
		ui.editor.readOnly = ! writablePath(name);
	}

	const dir = parentDir(name);

	opened = opened.filter(file => file !== name);
	await listDirectory(dir);
	await scan(opened.at(-1) || "", true);
}
