"use strict";

function methodError(code, message) {
	return Object.assign(new Error(message), { code });
}

function sameNote(a, b) {
	return mode === "quick" ? a === b : a.toLowerCase() === b.toLowerCase();
}

function noteBusy(id) {
	return [...drafts.keys()].some(file => sameNote(file, id)) || renamingPage === id || readingPaste?.id === id
		|| Boolean(trashTarget && sameNote(trashTarget.file, id));
}

async function listNotes({ directory = "", offset = 0 }) {
	let entries, cut;
	const limit = 100;

	if (mode === "quick") {
		if (directory) throw methodError("invalid_path", "Quick notes have no directories.");
		entries = [...notebookPages].filter(([, page]) => page.stored).sort((a, b) => b[1].order - a[1].order)
			.map(([id, page]) => ({ id, title: page.title || defaultNoteTitle(id), kind: "note" }));
		cut = unreadPages.size > 0;
	}
	else {
		if (directory && ! directory.split("/").every(safePart)) throw methodError("invalid_path", "Use a project-relative directory.");
		const result = await pf.folder.list(pathFor(directory));

		cut = result.cut;
		entries = result.items.filter(item => safePart(item.name) && (item.folder || isNote(item.name)))
			.map(item => ({ id: relativeFile(directory, item.name), title: item.name, kind: item.folder ? "folder" : "note" }))
			.sort((a, b) => a.id.localeCompare(b.id));
	}

	const page = entries.slice(offset, offset + limit);

	for (const entry of page) entry.dirty = entry.kind === "note" && noteBusy(entry.id);
	return { mode, entries: page, nextOffset: offset + limit < entries.length ? offset + limit : null, cut };
}

// Include the project and the original bytes (including line endings) in the revision.
async function readSavedNote(id) {
	let record, raw;

	if (mode === "quick") {
		record = await storedPage(id);
		raw = JSON.stringify(record);
	}
	else {
		if (! isNote(id)) throw methodError("invalid_path", "Use a relative .md or .txt path.");
		raw = await pf.folder.read(pathFor(id));
	}

	const identity = mode === "quick" ? id : pathFor(id);
	const bytes = new TextEncoder().encode(identity + "\0" + raw);
	const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
	const revision = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");

	return { record, raw, revision };
}

async function readNote({ id }) {
	const { record, raw, revision } = await readSavedNote(id);
	const title = record ? record.title || defaultNoteTitle(id) : leafName(id);
	const format = record ? record.format : id.split(".").pop().toLowerCase();

	return { id, title, format, revision, text: record ? record.text : editorText(raw), dirty: noteBusy(id) };
}

async function createSavedNote(args) {
	if (args.mode !== mode) throw methodError("mode_changed", "List notes again to check the current mode.");
	const title = args.title.trim();
	const text = editorText(args.text);

	if (! title || /[\x00-\x1f]/.test(title)) throw methodError("invalid_title", "A single-line title is required.");
	if (mode === "quick") {
		if (title.length > 200) throw methodError("invalid_title", "Use at most 200 characters.");
		const id = await insertPage(title, args.format || "md", text);

		await writeNoteIndex();
		draw();
		return { id };
	}

	if (! isNote(title) || ! writablePath(title)) throw methodError("invalid_path", "Use a writable relative .md or .txt path.");
	await writeNew(title, text);
	await inspectFolder(parentDir(title));
	return { id: title };
}

async function updateSavedNote({ id, revision, text }) {
	if (mode === "project" && (! isNote(id) || ! writablePath(id))) throw methodError("invalid_path", "Use a writable relative .md or .txt path.");
	const saved = await readSavedNote(id);

	if (saved.revision !== revision) throw methodError("stale_revision", "Read the note again before updating it.");
	if (noteBusy(id)) throw methodError("busy", "This note has pending changes in the fence.");

	const active = sameNote(name, id);
	const normalized = editorText(text);
	const sent = saved.record ? normalized : fileText({ base: saved.raw, text: normalized });

	// Input events run outside the queue. Lock only this editor during the final write.
	updatingEditor = active;
	if (active) draw();
	try {
		if (saved.record) {
			const page = notebookPages.get(id);
			const summary = noteSummary(sent);

			if (summary !== page.summary) {
				await pf.data.remove(pageFile("index"));
				indexDirty = true;
			}
			await pf.data.write(pageFile(id), JSON.stringify({ ...saved.record, text: sent }));
			page.summary = summary;
			if (indexDirty) await writeNoteIndex();
		}
		else await pf.folder.write(pathFor(id), sent);
		if (active) {
			seenVersion = "";
			showText(sent);
		}
		return { id };
	}
	finally {
		updatingEditor = false;
		draw();
	}
}

function bindNoteMethods() {
	if (! pf.methods) return;
	pf.methods.handle("checkMarkdown", ({ text }) => checkMarkdown(text));
	for (const [method, handler] of Object.entries({ listNotes, readNote, createNote: createSavedNote, updateNote: updateSavedNote })) {
		pf.methods.handle(method, args => enqueue(async () => {
			if (mode === "quick") await loadNotebook();
			else if (! folderReady || folderChangePending()) throw methodError("no_project", "Select a project in the fence first.");
			return handler(args);
		}));
	}
}
