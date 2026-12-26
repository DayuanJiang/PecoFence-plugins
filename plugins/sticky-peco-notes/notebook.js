"use strict";

const notebookPages = new Map();
const editingIds = new Set();
const legacyPageId = /^[0-9a-f]{20}$/;
const datedPageId = /^\d{17}-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const pageFiles = new Set();
const unreadPages = new Set();
let notebookLoaded = false, indexDirty = false;
let activeQuickPage = "", savedNoteFormat = "md";
let lastPageTime = 0;
let renamingPage = "";

function validPageId(id) {
	const prefix = pf.fence.id + "-";

	return typeof id === "string" && (legacyPageId.test(id) || (id.startsWith(prefix) && datedPageId.test(id.slice(prefix.length))));
}

function pageFile(id) {
	const prefix = pf.fence.id + "-";

	// A pf.data name is limited to 64 characters, including the fence prefix and extension.
	return prefix + (id.startsWith(prefix) ? id.slice(prefix.length, prefix.length + 22) : id) + ".json";
}

function localStamp(date) {
	const two = value => String(value).padStart(2, "0");

	return String(date.getFullYear()).padStart(4, "0") + two(date.getMonth() + 1) + two(date.getDate())
		+ two(date.getHours()) + two(date.getMinutes()) + two(date.getSeconds()) + String(date.getMilliseconds()).padStart(3, "0");
}

function defaultNoteTitle(id) {
	const stamp = legacyPageId.test(id) ? localStamp(new Date(parseInt(id.slice(0, 12), 16))) : id.slice(pf.fence.id.length + 1);

	return stamp.slice(0, 4) + "/" + stamp.slice(4, 6) + "/" + stamp.slice(6, 8) + "-" + stamp.slice(8, 10) + ":" + stamp.slice(10, 12) + ":" + stamp.slice(12, 14);
}

function noteSummary(text) {
	return text.trimStart().split(/[\r\n]/, 1)[0].trimEnd().slice(0, 120);
}

function noteTitle(id) {
	const title = drafts.get(id)?.title ?? notebookPages.get(id)?.title;

	return title || (id ? defaultNoteTitle(id) : "");
}

async function readPageFile(file) {
	const page = JSON.parse(await pf.data.read(file));

	if (typeof page?.text !== "string" || ! ["md", "txt"].includes(page.format)) throw new Error(t.unreadable);
	return page;
}

async function writeNoteIndex() {
	if (unreadPages.size) {
		indexDirty = true;
		return;
	}

	const index = {};

	for (const [id, page] of notebookPages) if (page.stored) index[id] = [page.title, page.summary, page.order];
	try {
		await pf.data.write(pageFile("index"), JSON.stringify(index));
		indexDirty = false;
	}

	catch {
		indexDirty = true;
		message = t.indexError;
	}
}

async function loadNotebook() {
	if (notebookLoaded && ! unreadPages.size) return;

	const prefix = pf.fence.id + "-";
	const files = await pf.data.list();
	let index;

	if (files.includes(pageFile("image-commit"))) {
		imageCommit = JSON.parse(await pf.data.read(pageFile("image-commit")));
		await finishImageCommit();
	}

	try { index = JSON.parse(await pf.data.read(pageFile("index"))); }
	catch { index = null; }

	const knownIds = [...(sessions.quick.opened || []), ...Object.keys(index || {})].filter(validPageId);
	const cachedIds = new Map(knownIds.map(id => [pageFile(id), id]));

	for (const file of unreadPages) if (! files.includes(file)) unreadPages.delete(file);

	// The index is a cache. Discover new pages and ignore entries whose file is gone.
	for (const file of files) {
		const stem = file.slice(prefix.length, -5);

		if (! file.startsWith(prefix) || ! file.endsWith(".json") || (! legacyPageId.test(stem) && ! /^\d{17}-[a-f0-9]{4}$/.test(stem))) continue;
		if (notebookLoaded && ! unreadPages.has(file)) continue;
		unreadPages.delete(file);
		pageFiles.add(file);

		let id = legacyPageId.test(stem) ? stem : cachedIds.get(file);
		const entry = index?.[id];
		let title = "", summary = "", order = 0;

		if (Array.isArray(entry) && typeof entry[0] === "string" && typeof entry[1] === "string" && Number.isSafeInteger(entry[2])) [title, summary, order] = entry;
		else {
			try {
				const record = await readPageFile(file);

				id = record.id ?? id;
				if (! validPageId(id) || pageFile(id) !== file) continue;
				title = record.title || "";
				summary = noteSummary(record.text);
				order = record.order ?? parseInt(stem.slice(0, 12), 16);
			}

			catch {
				unreadPages.add(file);
				if (id && ! notebookPages.get(id)?.stored) notebookPages.set(id, { title, summary, order, stored: true });
				continue;
			}

			indexDirty = true;
		}

		lastPageTime = Math.max(lastPageTime, order);
		notebookPages.set(id, { title, summary, order, stored: true });
	}

	notebookLoaded = true;
	if (indexDirty) await writeNoteIndex();
}

async function openQuickPage(id, canOpen = null) {
	if (! notebookPages.has(id)) id = "";

	const meta = notebookPages.get(id);
	const record = (meta?.stored) ? await storedPage(id) : { text: "", format: meta?.format || "md" };

	if (canOpen && ! canOpen()) return;

	const draft = drafts.get(id);

	if (meta) {
		meta.images = record.images || {};
		meta.format = record.format;
		meta.expanded = true;
	}
	name = activeQuickPage = id;
	savedNoteFormat = record.format;
	if (id && ! opened.includes(id)) opened.push(id);
	trashTarget = null;
	message = "";
	preview = Boolean(id && ! editingIds.has(id));
	ui.noteFormat.value = draft?.format || record.format;
	showText(record.text, draft);
	ui.preview.scrollTop = ui.editor.scrollTop = 0;
	remember();
	draw();
	ui.tabs.querySelector('[aria-current="page"]')?.parentElement.scrollIntoView({ block: "nearest", inline: "nearest" });
	if (id && ! preview) ui.editor.focus();
}

function allocatePage() {
	const now = new Date();
	const prefix = pf.fence.id + "-" + localStamp(now) + "-";
	let id;

	do { id = prefix + crypto.randomUUID(); }
	while (pageFiles.has(pageFile(id)));

	pageFiles.add(pageFile(id));
	lastPageTime = Math.max(now.getTime(), lastPageTime + 1);
	return { id, order: lastPageTime };
}

async function newQuickPage() {
	if (mode !== "quick") return;
	await loadNotebook();
	const { id, order } = allocatePage();

	notebookPages.set(id, { title: defaultNoteTitle(id), summary: "", order, stored: false });
	editingIds.add(id);
	await openQuickPage(id);
}

async function storedPage(id) {
	if (! validPageId(id) || ! notebookPages.get(id)?.stored) throw new Error(t.unreadable);
	const record = await readPageFile(pageFile(id));

	if ((record.id ?? (legacyPageId.test(id) ? id : "")) !== id) throw new Error(t.unreadable);
	return record;
}

// Creating a note from the CLI must leave the current editor and its draft alone.
async function insertPage(title, format, text, images = {}, files = new Map()) {
	const { id, order } = allocatePage();
	const record = { id, title, order, text, format };

	await writePageRecord(record, images, files, images);
	notebookPages.set(id, { title, order, format, images, summary: noteSummary(text), stored: true });
	indexDirty = true;
	return id;
}

async function saveQuickPage(id, draft, snapshot) {
	await loadNotebook();
	if (drafts.get(id) !== draft) return;
	if (unreadPages.has(pageFile(id))) throw new Error(t.unreadable);

	const page = notebookPages.get(id);
	const { text, format } = snapshot;
	const title = snapshot.title ?? page.title;
	const summary = noteSummary(text);
	const order = page.order ?? ++lastPageTime;
	const changedIndex = ! page.stored || page.title !== title || page.summary !== summary;

	message = "";

	// An interruption between the page and index writes must leave a rebuildable index.
	if (page.stored && changedIndex) await pf.data.remove(pageFile("index"));
	if (changedIndex) indexDirty = true;
	await writeQuickNoteImages(page, draft, snapshot, { id, title, order, text, format });
	if (trashTarget?.file === id && ! trashTarget.discardDraft) trashTarget = null;
	Object.assign(page, { title, summary, order, format, stored: true });
	if (indexDirty) await writeNoteIndex();

	draft.base = text;
	draft.baseFormat = format;
	if (name === id) {
		base = text;
		savedNoteFormat = format;
	}
}


async function removeQuickPage(id) {
	const page = notebookPages.get(id);

	if (! page) return;
	if (drafts.has(id)) throw new Error(noteTitle(id) + " · " + t.resolveFirst);

	const active = id === name;
	const next = active ? adjacentTab(id) : "";

	if (active) trashInProgress = ui.editor.readOnly = true;
	try {
		if (page.stored) {
			const record = await storedPage(id);

			await beginImageCommit(id, record.images || {});
			await pf.data.remove(pageFile(id));
		}

		notebookPages.delete(id);
		editingIds.delete(id);
		opened = opened.filter(other => other !== id);
		if (active) name = activeQuickPage = "";
		remember();
		await writeNoteIndex();
		if (active) await openQuickPage(next);
		await finishImageCommit();
	}

	finally { trashInProgress = false; draw(); }
}
