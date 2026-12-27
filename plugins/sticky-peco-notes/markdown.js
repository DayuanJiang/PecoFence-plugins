"use strict";

let notebookMarkdown;

function notebookLink(destination, from) {
	const hash = destination.indexOf("#");
	const path = (hash < 0) ? destination : destination.slice(0, hash);
	const fragment = (hash < 0) ? "" : destination.slice(hash + 1);

	try {
		const decode = value => decodeURIComponent(value.replace(/%(?![\da-f]{2})/gi, "%25"));
		if (path && from === null) return null;

		const file = path ? projectRelativePath(from, decode(path)) : "";

		if ((path && ! isNote(file)) || (! path && hash < 0)) return null;
		return { file, section: decode(fragment).toLowerCase() };
	}

	catch {
		return null;
	}

}

function headingId(title, used) {
	const base = title.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}_\s-]/gu, "").replace(/\s/g, "-");
	let suffix = used.get(base) || 0;
	let section = suffix ? base + "-" + suffix : base;

	while (used.has(section)) section = base + "-" + ++suffix;
	used.set(base, suffix + 1);
	if (section !== base) used.set(section, 1);
	return "note-heading-" + section;
}

function inlineText(tokens) {
	return tokens.map(token => {
		if (token.type === "image") return inlineText(token.children || []);
		if (token.type === "softbreak" || token.type === "hardbreak") return " ";
		return (token.nesting === 0) ? token.content : "";
	}).join("");
}

function previewLink(token, strings, from) {
	const destination = token.attrGet("href") || "";
	const link = notebookLink(destination, from);
	const node = document.createElement(link ? "a" : "span");

	if (link) {
		node.setAttribute("href", link.section ? "#note-heading-" + encodeURIComponent(link.section) : "#");
		node.dataset.note = link.file;
		node.dataset.section = link.section;
		node.title = token.attrGet("title") || destination;
	}

	else {
		node.className = "unavailable-link";
		node.title = strings.linkUnavailable + " " + destination;
	}

	return node;
}

async function showFileImage(path, placeholders, target) {
	const url = await pf.folder.url(path);

	for (const { node, alt } of placeholders) {
		if (! target.contains(node)) continue;

		const img = document.createElement("img");

		img.alt = alt;
		img.className = "note-image";
		img.addEventListener("load", () => { if (target.contains(node)) node.replaceWith(img); }, { once: true });
		img.src = url;
	}
}

async function loadNoteImages(images, target, project) {
	for (const [path, placeholders] of images) {
		if (folder !== project || ! target.contains(placeholders[0].node)) return;

		try {
			if (! /\.svg$/i.test(path)) {
				await showFileImage(pathFor(path, project), placeholders, target);
				continue;
			}

			// Read only a bounded vector file in the folder granted to this notebook.
			const listing = await pf.folder.list(pathFor(parentDir(path), project));
			const file = listing.items.find(item => ! item.folder && item.name.toLowerCase() === leafName(path).toLowerCase());

			if (! file || file.size > 512 * 1024 || folder !== project || ! target.contains(placeholders[0].node)) continue;

			const source = await pf.folder.read(pathFor(path, project));

			if (source.length > 512 * 1024 || folder !== project || ! target.contains(placeholders[0].node)) continue;

			const drawing = drawingSvg(source);

			if (! drawing) continue;
			for (const { node, alt } of placeholders) {
				const svg = drawing.cloneNode(true);

				svg.setAttribute("aria-label", alt || leafName(path));
				svg.classList.add("note-image");
				node.replaceWith(svg);
			}

		}

		catch {
			// A missing, inaccessible or invalid image keeps its description and original path.
		}

	}

}

function parseMarkdown(source) {
	notebookMarkdown ??= window.markdownit({ html: false, linkify: false, typographer: false });
	return notebookMarkdown.parse(source, {});
}

function renderMarkdown(target, source, strings, from) {
	const fragment = document.createDocumentFragment();
	const headings = new Map();
	const images = new Map();
	let block = 0;

	function appendTokens(tokens, root) {
		const stack = [root];

		for (const [index, token] of tokens.entries()) {
			if (token.hidden) continue;

			const parent = stack[stack.length - 1];

			if (token.nesting < 0) {
				stack.pop();
				continue;
			}

			if (token.nesting > 0) {

				// Tags come from the built-in parsing rules. Copy only the note attributes handled below.
				const node = (token.type === "link_open") ? previewLink(token, strings, from) : document.createElement(token.tag);

				if (token.tag === "ol" && token.attrGet("start")) node.start = Number(token.attrGet("start"));
				if (token.tag === "th" || token.tag === "td") {
					const alignment = token.attrGet("style")?.match(/^text-align:(left|center|right)$/);

					if (alignment) node.className = "align-" + alignment[1];
				}

				if (token.type === "heading_open") {
					node.id = headingId(inlineText(tokens[index + 1].children), headings);
					node.tabIndex = -1;
				}

				parent.append(node);
				stack.push(node);
				continue;
			}

			if (token.type === "inline") {
				const first = token.children[0];
				const task = (tokens[index - 2]?.type === "list_item_open" && tokens[index - 1]?.type === "paragraph_open")
					? /^\[([ xX])\](?:[ \t]+|$)/.exec(token.content) : null;

				if (task && first?.type === "text" && first.content.startsWith(task[0])) {
					const box = document.createElement("input");

					box.type = "checkbox";
					box.disabled = true;
					box.checked = (task[1] !== " ");
					box.setAttribute("aria-label", inlineText(token.children).slice(task[0].length));
					first.content = first.content.slice(task[0].length);
					stack.findLast(node => node.localName === "li").classList.add("task");
					parent.append(box);
				}

				appendTokens(token.children, parent);
			}

			else if (token.type === "image") {
				const image = document.createElement("span");
				const path = token.attrGet("src") || "";
				const alt = inlineText(token.children || []);

				image.className = "unavailable-image";
				image.title = strings.imageUnavailable;
				image.textContent = alt ? alt + " (" + path + ")" : path;
				image.setAttribute("role", "img");
				image.setAttribute("aria-label", strings.imageUnavailable + " " + image.textContent);
				image.dataset.label = strings.imageUnavailable;
				parent.append(image);
				if (from === null) {
					const key = quickImageReference.exec(path)?.[1];

					if (key) {
						if (! images.has(key)) images.set(key, []);
						images.get(key).push({ node: image, alt });
					}
				}

				if (from !== null) try {
					const file = projectRelativePath(from, decodeURIComponent(path));

					if (file && (/\.svg$/i.test(file) || (typeof pf.folder.url === "function" && /\.(?:png|jpe?g|webp)$/i.test(file)))) {
						if (! images.has(file)) images.set(file, []);
						images.get(file).push({ node: image, alt });
					}

				}

				catch {
					// A malformed URL stays visible as text.
				}

			}

			else if (token.type === "code_inline") {
				const code = document.createElement("code");

				code.textContent = token.content;
				parent.append(code);
			}

			else if (token.type === "code_block" || token.type === "fence") parent.append(renderFence(token, strings, "dg-note-" + ++block));
			else if (token.type === "hardbreak" || token.type === "hr") parent.append(document.createElement(token.tag));
			else if (token.type === "softbreak") parent.append("\n");
			else if (token.type === "text") parent.append(token.content);
		}

	}

	appendTokens(parseMarkdown(source), fragment);
	target.replaceChildren(fragment);
	if (images.size && from === null) void loadQuickImages(images, target, name);
	else if (images.size) void loadNoteImages(images, target, folder);
}
