"use strict";

const quickImageReference = /^attachments\/([a-f0-9]{16})\.(?:png|jpe?g|webp)$/i;
const imageKey = /^[a-f0-9]{16}$/;
const imageExtension = /\.(png|jpe?g|webp)$/i;
const clipboardPixels = new WeakMap();
let imageCommit = null;
let readingPaste = null;

// Base64 expands a block by one third. Leave room within the host's 1 MiB message limit.
const imageBlockBytes = 384 * 1024;
const maxImageBlocks = Math.ceil(200 * 1024 * 1024 * 0.75 / imageBlockBytes);

function blockFile(key, index) { return pf.fence.id + "-" + key + "-" + index + ".img"; }

function blockCount(image) {
	const count = image?.blocks;

	return (Number.isInteger(count) && count > 0 && count <= maxImageBlocks) ? count : 0;
}

// Note JSON is replaced atomically. After an interruption it determines which blocks still belong to the note.
async function finishImageCommit(kept) {
	if (! imageCommit) return;
	if (! validPageId(imageCommit.id)) throw new Error(t.unreadable);
	if (! kept) {
		const raw = await pf.data.read(pageFile(imageCommit.id));

		kept = (raw === null) ? {} : JSON.parse(raw).images || {};
	}

	for (const [key, image] of Object.entries(imageCommit.blocks)) {
		if (! imageKey.test(key) || kept[key]) continue;
		for (let i = 0; i < blockCount(image); i++) await pf.data.remove(blockFile(key, i));
	}

	await pf.data.remove(pageFile("image-commit"));
	imageCommit = null;
}

async function beginImageCommit(id, candidates) {
	await finishImageCommit();
	const blocks = {};

	for (const [key, image] of Object.entries(candidates)) if (blockCount(image)) blocks[key] = { blocks: image.blocks };
	if (! Object.keys(blocks).length) return;

	const commit = { id, blocks };

	await pf.data.write(pageFile("image-commit"), JSON.stringify(commit));
	imageCommit = commit;
}

// Older drafts stored just the source path (or null for clipboard pixels).
function imageSource(value) {
	return (value && typeof value === "object") ? value : { path: value };
}

function imageTitle(key, image) {
	return image?.title || image?.path?.split(/[\\/]/).pop() || key;
}

function imageLink(key, image, title) {
	const extension = image.path?.match(imageExtension)?.[1].toLowerCase() || image.type?.split("/")[1] || "png";
	const label = title.replace(/[\\[\]]/g, "\\$&").replace(/[\r\n]+/g, " ");

	return "![" + label + "](attachments/" + key + "." + extension + ")";
}

async function writeQuickNoteImages(page, draft, snapshot, record) {
	const images = { ...page.images };
	const files = new Map();
	const candidates = {};

	for (const key of Object.keys(snapshot.removedImages || {})) {
		if (! imageKey.test(key) || ! images[key]) continue;
		candidates[key] = images[key];
		delete images[key];
	}

	for (const [key, value] of Object.entries(snapshot.pastedImages || {})) {
		if (! imageKey.test(key) || images[key] || snapshot.removedImages?.[key]) continue;

		const source = imageSource(value);
		const title = imageTitle(key, source);

		if (source.path) {
			images[key] = { path: source.path, title };
			continue;
		}

		const file = clipboardPixels.get(draft)?.get(key);

		if (! file) {
			if (record.format === "md" && record.text.includes("attachments/" + key + ".")) throw new Error(t.pasteAgain);
			continue;
		}

		const blocks = Math.ceil(file.size / imageBlockBytes);

		if (! blockCount({ blocks })) throw new Error(t.imageTooLarge);
		images[key] = { blocks, type: file.type, title };
		files.set(key, file);
		candidates[key] = images[key];
	}

	for (const [key, image] of Object.entries(images)) if (! image.title) images[key] = { ...image, title: imageTitle(key, image) };
	await writePageRecord(record, images, files, candidates);
	page.images = images;
}

async function imageBlock(file, index) {
	const bytes = new Uint8Array(await file.slice(index * imageBlockBytes, (index + 1) * imageBlockBytes).arrayBuffer());
	let binary = "";

	for (let at = 0; at < bytes.length; at += 8192) binary += String.fromCharCode(...bytes.subarray(at, at + 8192));
	return btoa(binary);
}

async function writePageRecord(record, images, files, candidates) {
	await beginImageCommit(record.id, candidates);
	try {
		for (const [key, file] of files) {
			const blocks = images[key].blocks;

			for (let i = 0; i < blocks; i++) await pf.data.write(blockFile(key, i), await imageBlock(file, i));
		}

		if (Object.keys(images).length) record.images = images;
		await pf.data.write(pageFile(record.id), JSON.stringify(record));
	}

	catch (error) {
		await finishImageCommit();
		throw error;
	}

	try { await finishImageCommit(images); }
	catch (error) { message = error.message || String(error); }
}

async function loadQuickImages(images, target, id) {
	const draft = drafts.get(id);
	const saved = notebookPages.get(id)?.images || {};

	for (const [key, placeholders] of images) {
		if (! target.contains(placeholders[0].node)) return;
		if (draft?.removedImages?.[key]) continue;

		const path = saved[key]?.path || imageSource(draft?.pastedImages?.[key]).path;

		try {
			if (path) {
				for (const { node, alt } of placeholders) {
					node.textContent = alt ? alt + " (" + path + ")" : path;
					node.setAttribute("aria-label", node.dataset.label + " " + node.textContent);
				}

				if (typeof pf.folder.url === "function") await showFileImage(path, placeholders, target);
				continue;
			}

			let blob = clipboardPixels.get(draft)?.get(key);

			if (! blob) {
				const count = blockCount(saved[key]);
				const parts = [];

				if (! count) continue;
				for (let i = 0; i < count; i++) {
					if (! target.contains(placeholders[0].node)) return;

					const block = await pf.data.read(blockFile(key, i));

					if (typeof block !== "string") throw new Error(t.imageUnavailable);
					parts.push(Uint8Array.from(atob(block), c => c.charCodeAt(0)));
				}

				blob = new Blob(parts, { type: saved[key].type });
			}

			const bitmap = await createImageBitmap(blob);

			try {
				for (const { node, alt } of placeholders) {
					if (! target.contains(node)) continue;

					const canvas = document.createElement("canvas");

					canvas.className = "note-image";
					canvas.setAttribute("role", "img");
					canvas.setAttribute("aria-label", alt || t.screenshot);
					canvas.width = bitmap.width;
					canvas.height = bitmap.height;
					canvas.getContext("2d").drawImage(bitmap, 0, 0);
					node.replaceWith(canvas);
				}
			}

			finally { bitmap.close(); }
		}

		catch {
			// Missing attachments and inaccessible originals keep their visible description.
		}
	}
}

function pasteContext() {
	if (mode !== "quick" || ! name || name !== activeQuickPage || preview || ui.editor.readOnly || ui.noteFormat.value !== "md") return null;
	return { id: name, text: ui.editor.value, start: ui.editor.selectionStart, end: ui.editor.selectionEnd };
}

function insertQuickImages(context, paths, file, nativeText = "") {
	if (mode !== "quick" || name !== context.id || activeQuickPage !== name || ui.editor.readOnly || ui.noteFormat.value !== "md") return;

	const originals = (paths || []).filter(path => imageExtension.test(path));

	if (! originals.length && (paths?.length || ! file?.size)) return;

	let end = context.end;

	if (ui.editor.value !== context.text) {
		// Some Explorer copies also paste text. Replace only the exact insertion made by WebView2.
		if (! nativeText || ui.editor.value !== context.text.slice(0, context.start) + nativeText + context.text.slice(end)) throw new Error(t.pasteChanged);
		end = context.start + nativeText.length;
	}

	const links = [], sources = {};
	let pixelKey;

	for (const path of (originals.length) ? originals : [null]) {
		const key = crypto.randomUUID().replaceAll("-", "").slice(0, 16);

		// Chromium labels unnamed clipboard bitmaps "image.png". Explorer supplies the actual path.
		const original = path?.split(/[\\/]/).pop() || ((file?.name !== "image.png") ? file?.name : "");
		const source = path ? { path } : { type: file.type };

		source.title = original || key;
		sources[key] = source;
		if (! path) pixelKey = key;
		links.push(imageLink(key, source, source.title));
	}

	ui.editor.setRangeText(links.join("\n"), context.start, end, "end");
	editDraft({ pastedImages: sources });
	if (pixelKey) {
		const draft = drafts.get(context.id);

		if (! clipboardPixels.has(draft)) clipboardPixels.set(draft, new Map());
		clipboardPixels.get(draft).set(pixelKey, file);
	}

	if (preview) renderView(ui.editor.value);
}

function readImagePaste(context, file, nativeText = "") {
	// Capture the file list at the paste gesture, even when a disk write is still queued.
	const paths = Promise.allSettled([pf.clipboard.files()]);

	readingPaste = context;
	draw();
	run(async () => {
		try {
			const [result] = await paths;

			if (result.status === "rejected") throw result.reason;
			insertQuickImages(context, result.value, file, nativeText);
			if (context.saveRequested && mode === "quick" && name === context.id) context.writeSnapshot = captureNoteSave();
		}

		finally {
			if (readingPaste === context) readingPaste = null;
			draw();
		}
	});
}

function bindImagePaste() {
	let keyboardPaste = null;

	ui.editor.addEventListener("keydown", event => {
		if (event.isTrusted && event.ctrlKey && ! event.altKey && event.key.toLowerCase() === "v") keyboardPaste = pasteContext();
	});
	ui.editor.addEventListener("blur", () => { keyboardPaste = null; });
	ui.editor.addEventListener("paste", event => {
		const context = pasteContext();

		keyboardPaste = null;
		if (! event.isTrusted || ! context || ! event.clipboardData) return;

		const { items, types } = event.clipboardData;
		const file = Array.from(items).find(item => item.kind === "file" && /^image\/(png|jpeg|webp)$/i.test(item.type))?.getAsFile();

		if (! file && ! types.includes("Files") && types.length) {
			const text = event.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n");

			if (! text || /\.(png|jpe?g|webp)"?\s*$/i.test(text)) readImagePaste(context, null, text);
			return;
		}
		event.preventDefault();
		readImagePaste(context, file);
	});

	// WebView2 can omit the paste event when Explorer provides only a Windows file list.
	ui.editor.addEventListener("keyup", event => {
		if (! event.isTrusted || event.key.toLowerCase() !== "v" || ! keyboardPaste) return;

		const context = keyboardPaste;

		keyboardPaste = null;
		readImagePaste(context, null);
	});
}
