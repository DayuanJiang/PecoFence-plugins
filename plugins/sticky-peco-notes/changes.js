"use strict";

// Prefer a replacement at its original line when that costs no extra edits.
function alignedReplacements(saved, oldStart, current, start, end, distance) {
	const blocks = [];
	let changes = 0;

	for (let line = start; line < end; line++) {
		if (saved[oldStart + line - start] === current[line]) continue;
		if (++changes * 2 > distance) return null;

		const last = blocks.at(-1);

		if (last && last[1] === line) last[1]++;
		else blocks.push([line, line + 1]);
	}

	return blocks;
}

// Myers' shortest edit path works especially well for a few edits far apart.
// Bound the search for wholesale rewrites, which are split at matching lines below.
function shortEditBlocks(saved, oldStart, oldEnd, current, start, end) {
	const limit = 64;

	if (Math.abs((oldEnd - oldStart) - (end - start)) > limit) return null;

	let paths = new Map([[0, { old: oldStart, edit: null }]]);

	// The caller has already stripped the equal prefix, so the first step is an edit.
	for (let distance = 1; distance <= limit; distance++) {
		const next = new Map();

		for (let diagonal = -distance; diagonal <= distance; diagonal += 2) {
			const deletion = paths.get(diagonal - 1), insertion = paths.get(diagonal + 1);
			const canDelete = deletion && deletion.old < oldEnd;
			const canInsert = insertion && start + insertion.old - oldStart - (diagonal + 1) < end;

			if (! canDelete && ! canInsert) continue;

			const insert = canInsert && (! canDelete || insertion.old > deletion.old);
			const previous = (insert) ? insertion : deletion;
			let old = previous.old + ((insert) ? 0 : 1);
			let line = start + old - oldStart - diagonal;
			const edit = { start: line - ((insert) ? 1 : 0), end: line, previous: previous.edit };

			while (old < oldEnd && line < end && saved[old] === current[line]) {
				old++;
				line++;
			}

			if (old === oldEnd && line === end) {
				if (oldEnd - oldStart === end - start) {
					const replacements = alignedReplacements(saved, oldStart, current, start, end, distance);

					if (replacements) return replacements;
				}

				const blocks = [];

				for (let step = edit; step; step = step.previous) {
					const last = blocks.at(-1);

					if (last && step.end === last[0]) last[0] = step.start;
					else blocks.push([step.start, step.end]);
				}

				return blocks.reverse();
			}

			next.set(diagonal, { old, edit });
		}

		paths = next;
	}

	return null;
}

// Find matching lines in document order. In dense repetitions, align the rarer
// lines first, then compare the gaps on either side in their own context.
function lineAnchors(saved, oldStart, oldEnd, current, start, end) {
	const positions = new Map();
	const tails = [];
	const matchLimit = Math.max(16, Math.floor(65536 / (end - start)));

	for (let i = oldStart; i < oldEnd; i++) {
		if (! positions.has(saved[i])) positions.set(saved[i], { lines: [], used: 0 });
		positions.get(saved[i]).lines.push(i);
	}

	let rarest = Infinity;

	for (let i = start; i < end; i++) {
		const entry = positions.get(current[i]);

		if (entry) rarest = Math.min(rarest, entry.lines.length);
	}

	function add(old, line) {
		let left = 0, right = tails.length;

		while (left < right) {
			const mid = Math.floor((left + right) / 2);

			if (tails[mid].old < old) left = mid + 1;
			else right = mid;
		}

		if (tails[left]?.old !== old) tails[left] = { old, line, previous: tails[left - 1] };
	}

	for (let line = start; line < end; line++) {
		const entry = positions.get(current[line]);

		if (! entry) continue;

		// Reverse order prevents two occurrences from matching the same current line.
		if (entry.lines.length <= matchLimit) {
			for (let i = entry.lines.length - 1; i >= 0; i--) add(entry.lines[i], line);
		}

		else if (entry.lines.length === rarest && entry.used < entry.lines.length) add(entry.lines[entry.used++], line);
	}

	return tails.at(-1);
}

function changedLineBlocks(saved, current) {
	const pending = [[0, saved.length, 0, current.length]];
	const blocks = [];

	while (pending.length) {
		let [oldStart, oldEnd, start, end] = pending.pop();

		while (oldStart < oldEnd && start < end && saved[oldStart] === current[start]) {
			oldStart++;
			start++;
		}

		while (oldStart < oldEnd && start < end && saved[oldEnd - 1] === current[end - 1]) {
			oldEnd--;
			end--;
		}

		if (oldStart === oldEnd && start === end) continue;

		if (oldStart === oldEnd || start === end) {
			blocks.push([start, end]);
			continue;
		}

		const edits = shortEditBlocks(saved, oldStart, oldEnd, current, start, end);

		if (edits) {
			blocks.push(...edits);
			continue;
		}

		let match = lineAnchors(saved, oldStart, oldEnd, current, start, end);

		if (! match) {
			blocks.push([start, end]);
			continue;
		}

		// Push gaps from right to left so the resulting markers are in display order.
		for (; match; match = match.previous) {
			if (match.old + 1 < oldEnd || match.line + 1 < end) pending.push([match.old + 1, oldEnd, match.line + 1, end]);
			oldEnd = match.old;
			end = match.line;
		}

		if (oldStart < oldEnd || start < end) pending.push([oldStart, oldEnd, start, end]);
	}

	return blocks;
}

let markedBase = null, markedText = null;

function drawChangeLines(draft) {
	const saved = draft?.base, text = draft?.text;

	if (saved === markedBase && text === markedText) return;
	markedBase = saved;
	markedText = text;
	ui.changeLines.replaceChildren();
	if (! draft) return;

	const lines = text.split("\n");
	const blocks = changedLineBlocks(editorText(saved).split("\n"), lines);
	const fragment = document.createDocumentFragment();
	let next = 0;

	function appendLines(start, end, kind) {
		const block = document.createElement("div");

		block.className = kind;
		if (end > start) {
			// An empty final line must occupy the same height as it does in the textarea.
			block.textContent = lines.slice(start, end).join("\n") + ((lines[end - 1] === "") ? "\u200b" : "");
		}

		fragment.append(block);
	}

	for (const [start, end] of blocks) {
		if (next < start) appendLines(next, start, "");
		appendLines(start, end, (start === end) ? "removed" : "changed");
		next = end;
	}

	if (next < lines.length) appendLines(next, lines.length, "");
	ui.changeLines.replaceChildren(fragment);
	ui.changeLines.scrollTop = ui.editor.scrollTop;
}
