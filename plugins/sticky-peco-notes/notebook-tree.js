"use strict";

const treeImageViews = new WeakMap();

function quickImage(id, key) {
	const draft = drafts.get(id);
	const pasted = draft?.pastedImages;

	if (draft?.removedImages?.[key]) return null;
	return notebookPages.get(id)?.images?.[key] || ((pasted && Object.hasOwn(pasted, key)) ? imageSource(pasted[key]) : null);
}

function quickImageTitle(id, key) {
	const image = quickImage(id, key);
	const type = image?.type?.split("/")[1] || "png";
	const original = image?.path || image?.title || "";
	const suffix = original.match(imageExtension)?.[0];
	const matchesType = suffix?.slice(1).toLowerCase().replace(/^jpg$/, "jpeg") === type;
	const extension = (suffix && (image?.path || matchesType)) ? suffix : "." + type;
	const stem = imageTitle(key, image).replace(imageExtension, "") || key;

	return stem + extension;
}

function showThumbnail(item, id) {
	const thumbnail = item.children[1];

	thumbnail.replaceChildren();
	if (! item.open || ! item.isConnected) return;

	const key = item.dataset.image;
	const node = document.createElement("span");
	const alt = quickImageTitle(id, key);

	node.textContent = node.dataset.label = t.imageUnavailable;
	thumbnail.append(node);
	void loadQuickImages(new Map([[key, [{ node, alt }]]]), thumbnail, id);
}

function imageTreeItem(id, key) {
	const item = document.createElement("details");
	const title = document.createElement("summary");
	const thumbnail = document.createElement("div");

	item.dataset.image = key;
	thumbnail.className = "thumbnail";
	item.append(title, thumbnail);
	item.addEventListener("toggle", () => showThumbnail(item, id));
	return item;
}

function drawPageImages(group, id, page, draft) {
	const state = [page.images, draft?.pastedImages, draft?.removedImages, t];
	const previous = treeImageViews.get(group);

	if (previous && state.every((value, i) => value === previous[i])) return;
	treeImageViews.set(group, state);

	const list = group.lastElementChild;
	const rows = new Map(Array.from(list.children, item => [item.dataset.image, item]));
	const keys = new Set([...Object.keys(page.images || {}), ...Object.keys(draft?.pastedImages || {})].filter(key => imageKey.test(key)));

	for (const key of Object.keys(draft?.removedImages || {})) keys.delete(key);
	group.firstElementChild.textContent = t.images + " (" + keys.size + ")";
	for (const item of Array.from(list.children)) if (! keys.has(item.dataset.image)) item.remove();
	for (const key of keys) {
		let item = rows.get(key);

		if (! item) {
			item = imageTreeItem(id, key);
			list.append(item);
		}

		const title = quickImageTitle(id, key);
		const summary = item.firstElementChild;

		if (summary.textContent !== title) {
			summary.title = summary.textContent = title;
			if (item.open) showThumbnail(item, id);
		}
	}
}

function pageTreeItem(id) {
	const row = document.createElement("div");
	const heading = document.createElement("div");
	const toggle = treeButton("", id, "togglePage");
	const button = treeButton("", id, "page");
	const branch = document.createElement("div");
	const group = document.createElement("details");

	row.dataset.note = id;
	heading.className = "note-heading";
	heading.append(toggle, button);
	branch.className = "tree-children";
	group.append(document.createElement("summary"), document.createElement("div"));
	group.open = true;
	branch.append(treeButton("", id, "body"), group);
	row.append(heading, branch);
	return row;
}

function drawNotebookList() {
	const ids = [...notebookPages.keys()].sort((a, b) => notebookPages.get(b).order - notebookPages.get(a).order);
	const rows = ui.tree.children;

	if (rows.length !== ids.length || ids.some((id, i) => rows[i].dataset.note !== id)) {
		const existing = new Map(Array.from(rows, row => [row.dataset.note, row]));

		ui.tree.replaceChildren(...ids.map(id => existing.get(id) || pageTreeItem(id)));
	}

	for (const row of rows) {
		const id = row.dataset.note;
		const page = notebookPages.get(id), draft = drafts.get(id);
		const [heading, branch] = row.children;
		const [toggle, button] = heading.children;
		const title = noteTitle(id);

		if (button.textContent !== title) button.title = button.textContent = title;
		if (id === name) button.setAttribute("aria-current", "page");
		else button.removeAttribute("aria-current");
		toggle.setAttribute("aria-expanded", String(Boolean(page.expanded)));
		toggle.title = toggle.ariaLabel = title;
		branch.hidden = ! page.expanded;
		if (branch.hidden) continue;

		const format = draft?.format || page.format || "md";
		const label = formatPrefix(format) + title;
		const body = branch.firstElementChild;

		if (body.textContent !== label) body.title = body.textContent = label;
		drawPageImages(branch.lastElementChild, id, page, draft);
	}
}

async function followTreeButton(button) {
	const id = button.closest("[data-note]")?.dataset.note;

	if (mode !== "quick" || ! notebookPages.has(id)) return;
	if (button.dataset.togglePage) {
		const page = notebookPages.get(id);

		if (! page.expanded && page.stored && ! page.images) {
			const record = await readPageFile(pageFile(id));

			page.images = record.images || {};
			page.format = record.format;
		}

		page.expanded = ! page.expanded;
		drawNotebookList();
		return;
	}

	await selectTab(id);
	if (button.dataset.page) {
		notebookPages.get(id).expanded = true;
		drawNotebookList();
		return;
	}

	if (button.dataset.body) ui.edit.click();
}

function bindNotebookMenu() {
	const menu = ui.treeMenu, action = ui.treeAction;

	ui.project.addEventListener("contextmenu", event => {
		if (mode !== "quick") return;
		event.preventDefault();
		menu.hidePopover();

		const item = event.target.closest("[data-image]");
		const row = event.target.closest("[data-note]");
		const id = row?.dataset.note;
		const key = item?.dataset.image;

		if (row && ! item && ! event.target.closest(".note-heading, [data-body]")) return;
		ui.renameNote.hidden = ! id || Boolean(key);
		ui.renameNote.textContent = t.renameNote;
		ui.renameNote.onclick = (ui.renameNote.hidden) ? null : () => {
			menu.hidePopover();
			run(async () => {
				if (mode !== "quick" || ! notebookPages.has(id)) return;
				await selectTab(id);
				if (name === id) startRename();
			});
		};

		action.textContent = (key) ? t.deleteImage : (id) ? t.removeNote : t.add;
		action.onclick = () => {
			menu.hidePopover();
			if (mode !== "quick") return;
			if (! id) return openCreate();
			if (! notebookPages.has(id)) return;
			if (key && ! quickImage(id, key)) return;
			trashTarget = { file: id, image: key, draft: drafts.get(id)?.text };
			draw();
			ui.cancelTrash.focus();
		};

		const bounds = event.target.getBoundingClientRect();
		const keyboard = event.clientX === 0 && event.clientY === 0;
		const x = (keyboard) ? bounds.left : event.clientX, y = (keyboard) ? bounds.bottom : event.clientY;

		menu.showPopover();
		menu.style.left = Math.max(0, Math.min(x, innerWidth - menu.offsetWidth)) + "px";
		menu.style.top = Math.max(0, Math.min(y, innerHeight - menu.offsetHeight)) + "px";
		menu.querySelector("button:not([hidden])").focus({ preventScroll: true });
	});
	menu.addEventListener("contextmenu", event => event.preventDefault());
}
