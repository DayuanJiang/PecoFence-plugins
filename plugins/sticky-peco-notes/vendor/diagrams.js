/* @dskripchenko/diagrams 1.4.0, copyright 2026 Denis Skripchenko | MIT License. Full license in README.md. */
const renderNoteDiagram = (() => {
// src/core/errors.ts
/**
* The one error every parser and layout throws.
*
* A diagram source is written by a person, and the useful answer to "it does
* not render" is where and why — so the position is part of the error, not a
* guess the caller has to make from the message.
*/
var DiagramError = class extends Error {
	/**
	* @param message What is wrong, in a sentence.
	* @param line 1-based line of the source, or 0 when the error is about the whole diagram.
	* @param column 1-based column, or 0 when unknown.
	* @param hint What to write instead, when there is an obvious answer.
	*/
	constructor(message, line = 0, column = 0, hint) {
		super(line > 0 ? `${message} (line ${line}${column > 0 ? `, column ${column}` : ""})` : message);
		this.line = line;
		this.column = column;
		this.hint = hint;
		this.name = "DiagramError";
	}
};
/** Raised when a diagram is too large to lay out in predictable time. */
function tooLarge(what, count, limit) {
	return new DiagramError(`The diagram has ${count} ${what}; the limit is ${limit}.`, 0, 0, "Split it into several diagrams.");
}
// src/core/theme.ts
var FONT_FAMILY = "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif";
var BASE_FONT = {
	size: 14,
	family: FONT_FAMILY
};
/** Variable name → light-theme default. The documented theming surface. */
var VARIABLES = {
	"--dg-font-family": FONT_FAMILY,
	"--dg-text": "#1f2937",
	"--dg-text-muted": "#6b7280",
	"--dg-background": "transparent",
	"--dg-line": "#64748b",
	"--dg-node-fill": "#eef2ff",
	"--dg-node-stroke": "#6366f1",
	"--dg-node-text": "#1e1b4b",
	"--dg-row-fill": "#ffffff",
	"--dg-row-alt-fill": "#f5f7ff",
	"--dg-cluster-fill": "#f8fafc",
	"--dg-cluster-stroke": "#cbd5e1",
	"--dg-cluster-text": "#334155",
	"--dg-edge-label-fill": "#ffffff",
	"--dg-note-fill": "#fef9c3",
	"--dg-note-stroke": "#ca8a04",
	"--dg-note-text": "#422006",
	"--dg-actor-fill": "#eef2ff",
	"--dg-actor-stroke": "#6366f1",
	"--dg-activation-fill": "#e0e7ff",
	"--dg-block-stroke": "#94a3b8",
	"--dg-block-label-fill": "#e2e8f0",
	"--dg-grid": "#e5e7eb",
	"--dg-task-fill": "#818cf8",
	"--dg-task-stroke": "#4f46e5",
	"--dg-task-done-fill": "#cbd5e1",
	"--dg-task-done-stroke": "#64748b",
	"--dg-task-active-fill": "#c7d2fe",
	"--dg-task-crit-fill": "#f87171",
	"--dg-task-crit-stroke": "#b91c1c",
	"--dg-task-text": "#ffffff",
	"--dg-task-text-dark": "#1f2937",
	"--dg-exclude-fill": "rgba(148, 163, 184, 0.18)",
	"--dg-today": "#ef4444",
	"--dg-section-fill-0": "rgba(99, 102, 241, 0.06)",
	"--dg-section-fill-1": "rgba(100, 116, 139, 0.06)",
	"--dg-state-start": "#1f2937",
	"--dg-lifeline": "#94a3b8",
	"--dg-number-text": "#ffffff",
	"--dg-rect-fill": "rgba(148, 163, 184, 0.12)",
	"--dg-pie-stroke": "#ffffff",
	"--dg-journey-face": "#fde68a",
	"--dg-journey-face-sad": "#fecaca",
	"--dg-journey-face-happy": "#bbf7d0",
	"--dg-quadrant-1": "rgba(99, 102, 241, 0.12)",
	"--dg-quadrant-2": "rgba(14, 165, 233, 0.10)",
	"--dg-quadrant-3": "rgba(148, 163, 184, 0.12)",
	"--dg-quadrant-4": "rgba(16, 185, 129, 0.10)",
	"--dg-pie-text": "#ffffff",
	"--dg-c4-person-fill": "#08427b",
	"--dg-c4-person-stroke": "#052e56",
	"--dg-c4-person-text": "#ffffff",
	"--dg-c4-system-fill": "#1168bd",
	"--dg-c4-system-stroke": "#0b4884",
	"--dg-c4-system-text": "#ffffff",
	"--dg-c4-container-fill": "#438dd5",
	"--dg-c4-container-stroke": "#2e6295",
	"--dg-c4-container-text": "#ffffff",
	"--dg-c4-component-fill": "#85bbf0",
	"--dg-c4-component-stroke": "#5d82a8",
	"--dg-c4-component-text": "#0b2540",
	"--dg-c4-external-fill": "#7b7b7b",
	"--dg-c4-external-stroke": "#5c5c5c",
	"--dg-c4-external-text": "#ffffff",
	"--dg-c4-boundary-stroke": "#6b7280",
	"--dg-c4-boundary-text": "#1f2937",
	"--dg-c4-node-fill": "rgba(148, 163, 184, 0.08)",
	"--dg-c4-node-stroke": "#6b7280",
	"--dg-c4-node-text": "#1f2937"
};
/** Slice colours for pie charts, cycled. */
var PALETTE = [
	"#6366f1",
	"#f59e0b",
	"#10b981",
	"#ef4444",
	"#06b6d4",
	"#8b5cf6",
	"#84cc16",
	"#ec4899",
	"#f97316",
	"#14b8a6",
	"#64748b",
	"#a855f7"
];
function paletteVar(index) {
	const i = index % PALETTE.length;
	return `var(--dg-pie-${i + 1}, ${PALETTE[i]})`;
}
function v(name) {
	const fallback = VARIABLES[name];
	return fallback === void 0 ? `var(${name})` : `var(${name}, ${fallback})`;
}
/**
* The stylesheet embedded in each SVG, scoped to its root id so two diagrams
* on one page cannot restyle each other.
*/
/**
* A wider halo for frame titles, where the diagram has any: the edges pass
* under a title, and the default halo leaves them showing between the
* letters. Only then, so diagrams without frames render as before.
*/
function frameTitleCss(rootId) {
	return `#${rootId} .dg-cluster-title .dg-cluster-label{stroke-width:10px}`;
}
function stylesheet(rootId, extra = "") {
	const r = `#${rootId}`;
	return [
		`${r}{font-family:${v("--dg-font-family")};font-size:${BASE_FONT.size}px;color:${v("--dg-text")}}`,
		`${r} text{fill:${v("--dg-text")}}`,
		`${r} .dg-label{fill:${v("--dg-node-text")}}`,
		`${r} .dg-node .dg-shape{fill:${v("--dg-node-fill")};stroke:${v("--dg-node-stroke")};stroke-width:1.5px}`,
		`${r} .dg-cluster-box{fill:${v("--dg-cluster-fill")};stroke:${v("--dg-cluster-stroke")};stroke-width:1px}`,
		`${r} .dg-cluster-label{fill:${v("--dg-cluster-text")};font-weight:600}`,
		`${r} .dg-cluster-title .dg-cluster-label{stroke:${v("--dg-cluster-fill")};stroke-width:4px;stroke-linejoin:round;paint-order:stroke}`,
		`${r} .dg-edge{fill:none;stroke:${v("--dg-line")};stroke-width:1.5px}`,
		`${r} .dg-edge-thick{stroke-width:3.5px}`,
		`${r} .dg-edge-dotted{stroke-dasharray:3 3}`,
		`${r} .dg-marker{fill:${v("--dg-line")};stroke:${v("--dg-line")}}`,
		`${r} .dg-edge-label-box{fill:${v("--dg-edge-label-fill")};opacity:0.9}`,
		`${r} .dg-edge-label{fill:${v("--dg-text")}}`,
		`${r} .dg-muted{fill:${v("--dg-text-muted")}}`,
		`${r} a{cursor:pointer}`,
		extra
	].filter(Boolean).join("");
}
// src/core/svg.ts
var NAME$6 = /^[a-zA-Z][a-zA-Z0-9:_-]*$/;
function el(tag, attrs = {}, children = []) {
	if (!NAME$6.test(tag)) throw new Error(`Invalid SVG tag name: ${tag}`);
	return {
		tag,
		attrs,
		children: children.filter((child) => !!child)
	};
}
function txt(text) {
	return { text };
}
function escapeText(value) {
	return value.replace(/[&<>]/g, (ch) => ch === "&" ? "&amp;" : ch === "<" ? "&lt;" : "&gt;");
}
function escapeAttr(value) {
	return value.replace(/[&<>"']/g, (ch) => {
		switch (ch) {
			case "&": return "&amp;";
			case "<": return "&lt;";
			case ">": return "&gt;";
			case "\"": return "&quot;";
			default: return "&#39;";
		}
	});
}
/**
* Numbers rounded to two decimals: enough for a screen, and it keeps the
* output identical across engines whose floating point differs in the last bits.
*/
function num(value) {
	if (!Number.isFinite(value)) return "0";
	const rounded = Math.round(value * 100) / 100;
	return Object.is(rounded, -0) ? "0" : String(rounded);
}
function attrString(attrs) {
	let out = "";
	for (const [name, value] of Object.entries(attrs)) {
		if (value === null || value === void 0 || value === false) continue;
		if (!NAME$6.test(name)) throw new Error(`Invalid SVG attribute name: ${name}`);
		if (value === true) out += ` ${name}=""`;
		else if (typeof value === "number") out += ` ${name}="${num(value)}"`;
		else out += ` ${name}="${escapeAttr(value)}"`;
	}
	return out;
}
function serialize(node) {
	if ("text" in node) return escapeText(node.text);
	const attrs = attrString(node.attrs);
	if (node.children.length === 0) return `<${node.tag}${attrs}/>`;
	return `<${node.tag}${attrs}>${node.children.map(serialize).join("")}</${node.tag}>`;
}
/** Path data from a list of commands; numbers formatted with {@link num}. */
var PathBuilder = class {
	constructor() {
		this.parts = [];
	}
	moveTo(x, y) {
		this.parts.push(`M${num(x)},${num(y)}`);
		return this;
	}
	lineTo(x, y) {
		this.parts.push(`L${num(x)},${num(y)}`);
		return this;
	}
	curveTo(c1x, c1y, c2x, c2y, x, y) {
		this.parts.push(`C${num(c1x)},${num(c1y)} ${num(c2x)},${num(c2y)} ${num(x)},${num(y)}`);
		return this;
	}
	quadTo(cx, cy, x, y) {
		this.parts.push(`Q${num(cx)},${num(cy)} ${num(x)},${num(y)}`);
		return this;
	}
	arcTo(rx, ry, rotation, largeArc, sweep, x, y) {
		this.parts.push(`A${num(rx)},${num(ry)} ${num(rotation)} ${largeArc ? 1 : 0},${sweep ? 1 : 0} ${num(x)},${num(y)}`);
		return this;
	}
	close() {
		this.parts.push("Z");
		return this;
	}
	toString() {
		return this.parts.join(" ");
	}
};
// src/core/document.ts
/**
* The common frame of every diagram: the root `<svg>`, its stylesheet,
* marker definitions and accessible title.
*/
/** FNV-1a: a short, stable id from the source. */
function hashId(source) {
	let h = 2166136261;
	for (let i = 0; i < source.length; i++) {
		h ^= source.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return `dg-${(h >>> 0).toString(36)}`;
}
function sanitizeId(prefix) {
	const cleaned = prefix.replace(/[^a-zA-Z0-9_-]/g, "-");
	return /^[a-zA-Z]/.test(cleaned) ? cleaned : `dg-${cleaned}`;
}
function documentSvg(input) {
	const width = Math.ceil(input.width + 16);
	const height = Math.ceil(input.height + 16);
	const titleId = `${input.id}-title`;
	return {
		svg: serialize(el("svg", {
			xmlns: "http://www.w3.org/2000/svg",
			id: input.id,
			class: `dg dg-${input.type}`,
			width,
			height,
			viewBox: `0 0 ${width} ${height}`,
			role: "img",
			"aria-labelledby": titleId,
			style: "max-width:100%;height:auto"
		}, [
			el("title", { id: titleId }, [txt(input.title)]),
			input.description ? el("desc", {}, [txt(input.description)]) : null,
			el("style", {}, [txt(stylesheet(input.id, input.css))]),
			input.defs && input.defs.length > 0 ? el("defs", {}, input.defs) : null,
			el("g", { transform: `translate(8,8)` }, input.body)
		])),
		width,
		height,
		type: input.type
	};
}
// src/core/style.ts
/**
* User styles: `style`, `classDef`, `linkStyle`.
*
* Mermaid passes these strings to the DOM as CSS. Here they are parsed and
* only a fixed set of properties with validated values survives — a style
* string must not be able to load a URL, reach outside the diagram or hide
* the content behind something else.
*/
var COLOR = /^(#[0-9a-fA-F]{3,4}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|(rgb|rgba|hsl|hsla)\(\s*[0-9.]+%?\s*,\s*[0-9.]+%?\s*,\s*[0-9.]+%?\s*(,\s*[0-9.]+%?\s*)?\)|[a-zA-Z]{3,20})$/;
var LENGTH = /^[0-9]+(\.[0-9]+)?(px|em)?$/;
var DASH = /^[0-9.]+([\s,]+[0-9.]+)*$/;
var OPACITY = /^(0(\.[0-9]+)?|1(\.0+)?)$/;
var SHAPE_PROPS = {
	fill: COLOR,
	stroke: COLOR,
	"stroke-width": LENGTH,
	"stroke-dasharray": DASH,
	opacity: OPACITY,
	"fill-opacity": OPACITY,
	"stroke-opacity": OPACITY
};
var TEXT_PROPS = {
	color: COLOR,
	"font-weight": /^(normal|bold|[1-9]00)$/,
	"font-style": /^(normal|italic)$/,
	"font-size": LENGTH
};
/**
* Parses `fill:#f9f,stroke:#333,stroke-width:4px`. Unknown properties are
* an error rather than silently dropped: the author asked for something and
* deserves to know it will not happen.
*/
function parseStyle(source, line = 0, column = 0) {
	const style = {
		shape: {},
		text: {}
	};
	for (const part of splitDeclarations(source)) {
		const decl = part.trim();
		if (decl === "") continue;
		const colon = decl.indexOf(":");
		if (colon < 0) throw new DiagramError(`"${decl}" is not a style declaration`, line, column, "Write property:value.");
		const prop = decl.slice(0, colon).trim().toLowerCase();
		const value = decl.slice(colon + 1).trim().replace(/\s*!important$/, "");
		const shapeRule = SHAPE_PROPS[prop];
		const textRule = TEXT_PROPS[prop];
		if (!shapeRule && !textRule) throw new DiagramError(`The style property "${prop}" is not supported`, line, column, `Supported: ${[...Object.keys(SHAPE_PROPS), ...Object.keys(TEXT_PROPS)].join(", ")}.`);
		if (!(shapeRule ?? textRule).test(value)) throw new DiagramError(`"${value}" is not a valid value for ${prop}`, line, column);
		if (shapeRule) style.shape[prop] = value;
		else style.text[prop === "color" ? "fill" : prop] = value;
	}
	return style;
}
/** Splits on commas that are not inside parentheses (`rgb(1,2,3)`). */
function splitDeclarations(source) {
	const out = [];
	let depth = 0;
	let start = 0;
	for (let i = 0; i < source.length; i++) {
		const ch = source[i];
		if (ch === "(") depth++;
		else if (ch === ")") depth = Math.max(0, depth - 1);
		else if ((ch === "," || ch === ";") && depth === 0) {
			out.push(source.slice(start, i));
			start = i + 1;
		}
	}
	out.push(source.slice(start));
	return out;
}
function mergeStyles(...styles) {
	const out = {
		shape: {},
		text: {}
	};
	for (const s of styles) {
		if (!s) continue;
		Object.assign(out.shape, s.shape);
		Object.assign(out.text, s.text);
	}
	return out;
}
function cssText(props) {
	const entries = Object.entries(props);
	if (entries.length === 0) return void 0;
	return entries.map(([k, value]) => `${k}:${value}`).join(";");
}
/** Link targets allowed in `click … href`: the same rule as the markdown renderer. */
function safeHref(url) {
	const u = url.trim();
	if (/^(https?:|mailto:)/i.test(u)) return u;
	if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return null;
	if (u.startsWith("//")) return null;
	return u;
}
// src/core/scanner.ts
/**
* Line-oriented scanning shared by the parsers.
*
* Every Mermaid grammar this package reads is line based: one statement per
* line (or several separated by `;`). The scanner hands out statements with
* their source position, so a parser can report "line 7, column 12" without
* tracking offsets itself.
*/
/** Strips a `%%` comment that is not inside quotes. */
function stripComment(line) {
	let quote = false;
	for (let i = 0; i < line.length; i++) {
		const ch = line[i];
		if (ch === "\"") quote = !quote;
		if (!quote && ch === "%" && line[i + 1] === "%") return line.slice(0, i);
	}
	return line;
}
/**
* Splits a source into statements: comments and blank lines dropped,
* directives (`%%{ … }%%`) dropped, positions kept.
*/
function statements(source, options = {}) {
	const out = [];
	const lines = source.replace(/\r\n?/g, "\n").split("\n");
	let inDirective = false;
	lines.forEach((raw, index) => {
		const lineNo = index + 1;
		if (inDirective) {
			if (raw.includes("}%%")) inDirective = false;
			return;
		}
		if (raw.trimStart().startsWith("%%{")) {
			if (!raw.includes("}%%")) inDirective = true;
			return;
		}
		const line = stripComment(raw);
		const pieces = options.semicolons ? splitSemicolons(line) : [{
			text: line,
			offset: 0
		}];
		for (const piece of pieces) {
			const leading = piece.text.length - piece.text.trimStart().length;
			const text = piece.text.trim();
			if (text.length === 0) continue;
			out.push({
				text,
				line: lineNo,
				column: piece.offset + leading + 1
			});
		}
	});
	return out;
}
function splitSemicolons(line) {
	const out = [];
	let depth = 0;
	let quote = false;
	let start = 0;
	for (let i = 0; i < line.length; i++) {
		const ch = line[i];
		if (ch === "\"") quote = !quote;
		if (quote) continue;
		if ("([{".includes(ch)) depth++;
		else if (")]}".includes(ch)) depth = Math.max(0, depth - 1);
		else if (ch === ";" && depth === 0) {
			out.push({
				text: line.slice(start, i),
				offset: start
			});
			start = i + 1;
		}
	}
	out.push({
		text: line.slice(start),
		offset: start
	});
	return out;
}
/**
* Reads the header line (`flowchart LR`, `pie showData`) and returns the
* keyword, the rest of the line and the statements after it.
*/
function header(source) {
	const first = statements(source)[0];
	if (!first) return null;
	const match = /^([A-Za-z][\w-]*)\s*(.*)$/.exec(first.text);
	if (!match) return null;
	return {
		keyword: match[1],
		rest: match[2].trim(),
		statement: first
	};
}
/** A cursor over one statement, for parsers that tokenise within a line. */
var Cursor = class {
	constructor(statement, text = statement.text) {
		this.statement = statement;
		this.text = text;
		this.pos = 0;
	}
	get done() {
		return this.pos >= this.text.length;
	}
	peek(offset = 0) {
		return this.text[this.pos + offset] ?? "";
	}
	rest() {
		return this.text.slice(this.pos);
	}
	skipSpaces() {
		while (!this.done && /\s/.test(this.text[this.pos])) this.pos++;
	}
	startsWith(token) {
		return this.text.startsWith(token, this.pos);
	}
	/** Consumes `token` when it is next. */
	eat(token) {
		if (this.startsWith(token)) {
			this.pos += token.length;
			return true;
		}
		return false;
	}
	/** Consumes a match of `pattern` (which must be sticky-safe: no `^` needed). */
	match(pattern) {
		const sticky = new RegExp(pattern.source, pattern.flags.replace("g", "") + "y");
		sticky.lastIndex = this.pos;
		const result = sticky.exec(this.text);
		if (result) this.pos += result[0].length;
		return result;
	}
	column(at = this.pos) {
		return this.statement.column + at;
	}
	error(message, hint, at = this.pos) {
		return new DiagramError(message, this.statement.line, this.column(at), hint);
	}
};
/** Removes surrounding double quotes, if any. */
function unquote(text) {
	const t = text.trim();
	if (t.length >= 2 && t.startsWith("\"") && t.endsWith("\"")) return t.slice(1, -1);
	return t;
}
// src/diagrams/common.ts
/**
* Handles `accTitle: …`, `accDescr: …` and `accDescr { … }`. Returns how
* many statements it consumed (0 when the statement is something else).
*/
function accessibilityStatement(list, index, into) {
	const s = list[index];
	let m = /^accTitle\s*:\s*(.*)$/.exec(s.text);
	if (m) {
		into.title = m[1].trim();
		return 1;
	}
	m = /^accDescr\s*:\s*(.*)$/.exec(s.text);
	if (m) {
		into.description = m[1].trim();
		return 1;
	}
	m = /^accDescr\s*\{\s*(.*)$/.exec(s.text);
	if (m) {
		const parts = [];
		let rest = m[1];
		let i = index;
		for (;;) {
			const close = rest.indexOf("}");
			if (close >= 0) {
				parts.push(rest.slice(0, close));
				break;
			}
			parts.push(rest);
			i++;
			if (i >= list.length) break;
			rest = list[i].text;
		}
		into.description = parts.map((p) => p.trim()).filter(Boolean).join(" ");
		return i - index + 1;
	}
	return 0;
}
// src/core/text.ts
/**
* Text: labels as data, how wide they are, and how they become SVG.
*
* Layout depends on the width of every label, and there is no single right
* answer to "how wide is this string" — it depends on the font the reader's
* browser picks. So measuring is a pluggable function: the browser measures
* with a canvas, everything else (SSR, Node, tests) uses a table of average
* glyph widths that is close enough for boxes to fit with their padding.
*/
var LINE_HEIGHT = 1.25;
var ASCII_WIDTHS = [
	278,
	278,
	355,
	556,
	556,
	889,
	667,
	191,
	333,
	333,
	389,
	584,
	278,
	333,
	278,
	278,
	556,
	556,
	556,
	556,
	556,
	556,
	556,
	556,
	556,
	556,
	278,
	278,
	584,
	584,
	584,
	556,
	1015,
	667,
	667,
	722,
	722,
	667,
	611,
	778,
	722,
	278,
	500,
	667,
	556,
	833,
	722,
	778,
	667,
	778,
	722,
	667,
	611,
	722,
	667,
	944,
	667,
	667,
	611,
	278,
	278,
	278,
	469,
	556,
	333,
	556,
	556,
	500,
	556,
	556,
	278,
	556,
	556,
	222,
	222,
	500,
	222,
	833,
	556,
	556,
	556,
	556,
	333,
	500,
	278,
	556,
	500,
	722,
	500,
	500,
	500,
	334,
	260,
	334,
	584
];
var SYSTEM_FONT_FACTOR = 1.06;
var CYRILLIC_NARROW = new Set("гзтэсеё".split(""));
var CYRILLIC_WIDE = new Set("жмшщюыЖМШЩЮЫФф".split(""));
function glyphWidth(ch) {
	const code = ch.codePointAt(0) ?? 0;
	if (code >= 32 && code <= 126) return ASCII_WIDTHS[code - 32] ?? 556;
	if (code >= 1024 && code <= 1279) {
		if (CYRILLIC_WIDE.has(ch)) return 800;
		if (CYRILLIC_NARROW.has(ch)) return 470;
		return ch === ch.toUpperCase() ? 690 : 545;
	}
	if (code >= 11904 && code <= 40959 || code >= 44032 && code <= 55215 || code >= 63744 && code <= 64255 || code >= 65280 && code <= 65519 || code >= 127744 && code <= 129791) return 1e3;
	if (code === 8212 || code === 8230) return 1e3;
	if (code === 8211) return 556;
	if (code === 160) return 278;
	return 600;
}
/**
* Measures with a table of glyph widths. Deterministic, which also makes it
* the measurer for tests and snapshots.
*/
var approximateMeasurer = (text, font) => {
	let units = 0;
	for (const ch of text) units += glyphWidth(ch);
	let width = units / 1e3 * font.size * SYSTEM_FONT_FACTOR;
	if (font.weight === "bold") width *= 1.07;
	return {
		width,
		height: font.size * LINE_HEIGHT
	};
};
var canvasContext;
function context() {
	if (canvasContext !== void 0) return canvasContext;
	canvasContext = null;
	try {
		const g = globalThis;
		if (g.navigator?.userAgent?.includes("jsdom")) return canvasContext;
		if (typeof g.OffscreenCanvas === "function") canvasContext = new g.OffscreenCanvas(1, 1).getContext("2d");
		else if (g.document && typeof g.document.createElement === "function") canvasContext = g.document.createElement("canvas").getContext("2d");
		if (canvasContext && canvasContext.measureText("M").width <= 0) canvasContext = null;
	} catch {
		canvasContext = null;
	}
	return canvasContext;
}
function cssFont(font) {
	return `${font.style === "italic" ? "italic " : ""}${font.weight === "bold" ? "bold " : ""}${font.size}px ${font.family}`;
}
function cached(measure) {
	const cache = /* @__PURE__ */ new Map();
	return (text, font) => {
		const key = `${cssFont(font)}\u0000${text}`;
		let size = cache.get(key);
		if (!size) {
			size = measure(text, font);
			if (cache.size > 5e3) cache.clear();
			cache.set(key, size);
		}
		return size;
	};
}
/**
* The best measurer the environment offers: a canvas when there is one,
* otherwise the glyph table.
*/
function defaultMeasurer() {
	const ctx = context();
	if (!ctx) return approximateMeasurer;
	return cached((text, font) => {
		ctx.font = cssFont(font);
		return {
			width: ctx.measureText(text).width,
			height: font.size * LINE_HEIGHT
		};
	});
}
var NAMED_ENTITIES = {
	quot: "\"",
	amp: "&",
	lt: "<",
	gt: ">",
	apos: "'",
	nbsp: "\xA0",
	semi: ";",
	colon: ":",
	num: "#",
	hash: "#"
};
/**
* Mermaid's escapes: `#quot;`, `#35;`, `#x23;`. Decoded to characters — the
* SVG builder escapes them again on output, so a decoded `<` stays text.
*/
function decodeEntities(text) {
	return text.replace(/#(x[0-9a-fA-F]+|[0-9]+|[a-zA-Z]+);/g, (whole, body) => {
		if (body[0] === "x" || body[0] === "X") {
			const code = parseInt(body.slice(1), 16);
			return isValidCodePoint(code) ? String.fromCodePoint(code) : whole;
		}
		if (/^[0-9]+$/.test(body)) {
			const code = parseInt(body, 10);
			return isValidCodePoint(code) ? String.fromCodePoint(code) : whole;
		}
		return NAMED_ENTITIES[body.toLowerCase()] ?? whole;
	});
}
function isValidCodePoint(code) {
	return code > 0 && code <= 1114111 && !(code >= 55296 && code <= 57343);
}
var BR = /<br\s*\/?>/gi;
/** Inline markdown in a run of text: `**bold**`, `*italic*` and `_italic_`. */
function parseInline(text) {
	const runs = [];
	const pattern = /(\*\*|__)(.+?)\1|(\*|_)(.+?)\3/g;
	let last = 0;
	for (const match of text.matchAll(pattern)) {
		const index = match.index ?? 0;
		if (index > last) runs.push({ text: text.slice(last, index) });
		if (match[2] !== void 0) for (const inner of parseInline(match[2])) runs.push({
			...inner,
			bold: true
		});
		else if (match[4] !== void 0) for (const inner of parseInline(match[4])) runs.push({
			...inner,
			italic: true
		});
		last = index + match[0].length;
	}
	if (last < text.length) runs.push({ text: text.slice(last) });
	return runs.filter((run) => run.text.length > 0);
}
/**
* Builds a label from source text.
*
* `<br>` in any spelling breaks the line — the one HTML construct understood,
* because Mermaid diagrams use it everywhere. With `markdown`, newlines also
* break lines and `**`/`*` style the text (Mermaid's "markdown strings").
*/
function parseLabel(source, options = {}) {
	const decoded = decodeEntities(source);
	const lines = (options.markdown ? decoded.split(/\r?\n|<br\s*\/?>/i).map((line) => line.trim()) : decoded.split(BR)).map((line) => options.markdown ? parseInline(line) : line.length > 0 ? [{ text: line }] : []);
	return { lines: lines.length > 0 ? lines : [[]] };
}
function plainLabel(text) {
	return { lines: text.split("\n").map((line) => line.length > 0 ? [{ text: line }] : []) };
}
function isEmptyLabel(label) {
	return label.lines.every((line) => line.every((run) => run.text.trim() === ""));
}
function runFont(run, font) {
	return {
		...font,
		weight: run.bold ? "bold" : font.weight,
		style: run.italic ? "italic" : font.style
	};
}
function lineWidth(line, font, measure) {
	let width = 0;
	for (const run of line) width += measure(run.text, runFont(run, font)).width;
	return width;
}
/**
* Wraps a label to `maxWidth` at spaces. A word wider than the limit stays
* on its own line rather than being cut — a cut word is unreadable.
*/
function wrapLabel(label, maxWidth, font, measure) {
	const out = [];
	for (const line of label.lines) {
		if (lineWidth(line, font, measure) <= maxWidth) {
			out.push(line);
			continue;
		}
		const words = [[]];
		for (const run of line) {
			const parts = run.text.split(/( +)/);
			for (const part of parts) if (/^ +$/.test(part)) words.push([]);
			else if (part.length > 0) words[words.length - 1].push({
				...run,
				text: part
			});
		}
		let current = [];
		let currentWidth = 0;
		const space = measure(" ", font).width;
		for (const word of words) {
			if (word.length === 0) continue;
			const width = lineWidth(word, font, measure);
			if (current.length > 0 && currentWidth + space + width > maxWidth) {
				out.push(current);
				current = [];
				currentWidth = 0;
			}
			if (current.length > 0) {
				current.push({
					...word[0],
					text: " "
				});
				currentWidth += space;
			}
			current.push(...word);
			currentWidth += width;
		}
		out.push(current);
	}
	return { lines: out };
}
function measureLabel(label, font, measure) {
	const lineHeight = font.size * LINE_HEIGHT;
	let width = 0;
	for (const line of label.lines) width = Math.max(width, lineWidth(line, font, measure));
	return {
		label,
		width,
		height: lineHeight * label.lines.length,
		lineHeight
	};
}
/**
* A label as an SVG `<text>`, its block centred vertically on `y`.
*
* Lines are `<tspan>`s positioned absolutely rather than with `dy`, so a
* browser that drops one line's metrics does not shift the rest.
*/
function renderLabel(measured, x, y, options = {}) {
	const { label, lineHeight } = measured;
	const top = y - lineHeight * label.lines.length / 2;
	const lines = label.lines.map((line, index) => {
		const baseline = top + lineHeight * index + lineHeight / 2;
		const runs = line.map((run) => run.bold || run.italic ? el("tspan", {
			"font-weight": run.bold ? "bold" : void 0,
			"font-style": run.italic ? "italic" : void 0,
			"dominant-baseline": "central"
		}, [txt(run.text)]) : txt(run.text));
		return el("tspan", {
			x,
			y: baseline,
			"dominant-baseline": "central"
		}, runs.length > 0 ? runs : [txt("")]);
	});
	return el("text", {
		class: options.className ?? "dg-label",
		"text-anchor": options.anchor ?? "middle",
		"dominant-baseline": "central",
		style: options.style
	}, lines);
}
// src/diagrams/gantt/dates.ts
/**
* Dates for gantt charts, in UTC throughout.
*
* A chart drawn from the same text must come out the same on a server in
* Frankfurt and a laptop in Vladivostok, so nothing here touches the local
* time zone: a date without a time is midnight UTC, and times are UTC too.
* Timestamps are plain milliseconds since the epoch.
*/
var SECOND = 1e3;
var MINUTE = 60 * SECOND;
var HOUR = 60 * MINUTE;
var DAY = 24 * HOUR;
var WEEK = 7 * DAY;
var MONTHS = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December"
];
var WEEKDAYS$1 = [
	"Sunday",
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday"
];
/** Weekday names as `excludes` and `weekend` spell them, to 0 = Sunday … 6 = Saturday. */
var WEEKDAY_INDEX = Object.fromEntries(WEEKDAYS$1.map((name, index) => [name.toLowerCase(), index]));
var TOKENS = [
	[
		"YYYY",
		"year",
		"(\\d{4})"
	],
	[
		"SSS",
		"ms",
		"(\\d{3})"
	],
	[
		"YY",
		"year2",
		"(\\d{2})"
	],
	[
		"MM",
		"month",
		"(\\d{2})"
	],
	[
		"DD",
		"day",
		"(\\d{2})"
	],
	[
		"HH",
		"hour",
		"(\\d{2})"
	],
	[
		"mm",
		"minute",
		"(\\d{2})"
	],
	[
		"ss",
		"second",
		"(\\d{2})"
	],
	[
		"M",
		"month",
		"(\\d{1,2})"
	],
	[
		"D",
		"day",
		"(\\d{1,2})"
	],
	[
		"H",
		"hour",
		"(\\d{1,2})"
	],
	[
		"m",
		"minute",
		"(\\d{1,2})"
	],
	[
		"s",
		"second",
		"(\\d{1,2})"
	],
	[
		"X",
		"unix",
		"(\\d+(?:\\.\\d+)?)"
	],
	[
		"x",
		"unixMs",
		"(\\d+)"
	]
];
var UNSUPPORTED = [
	"MMMM",
	"MMM",
	"dddd",
	"ddd",
	"dd",
	"Do",
	"hh",
	"A",
	"a",
	"ZZ",
	"Z",
	"Q",
	"w",
	"W",
	"k",
	"h",
	"d"
];
var DateFormatError = class extends Error {};
function escapeRegex(text) {
	return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
/**
* Compiles a dayjs-style format (`YYYY-MM-DD`, `DD.MM.YYYY HH:mm`, `X`).
* Text in square brackets is literal, as in dayjs.
*
* @throws DateFormatError for a token this module does not read.
*/
function compileFormat(format) {
	const tokens = [];
	let i = 0;
	outer: while (i < format.length) {
		if (format[i] === "[") {
			const close = format.indexOf("]", i);
			if (close > i) {
				tokens.push({
					pattern: escapeRegex(format.slice(i + 1, close)),
					literal: ""
				});
				i = close + 1;
				continue;
			}
		}
		for (const bad of UNSUPPORTED) if (format.startsWith(bad, i)) throw new DateFormatError(`The date token "${bad}" is not supported`);
		for (const [token, field, pattern] of TOKENS) if (format.startsWith(token, i)) {
			tokens.push({
				field,
				pattern
			});
			i += token.length;
			continue outer;
		}
		tokens.push({
			pattern: escapeRegex(format[i]),
			literal: format[i]
		});
		i++;
	}
	return {
		source: format,
		regex: new RegExp(`^${tokens.map((t) => t.pattern).join("")}$`),
		fields: tokens.filter((t) => t.field).map((t) => t.field)
	};
}
function daysInMonth(year, month) {
	return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}
/** Parses `text` with a compiled format; null when it does not match or is not a real date. */
function parseDate(text, format) {
	const match = format.regex.exec(text.trim());
	if (!match) return null;
	let year = 1970;
	let month = 1;
	let day = 1;
	let hour = 0;
	let minute = 0;
	let second = 0;
	let ms = 0;
	for (let k = 0; k < format.fields.length; k++) {
		const raw = match[k + 1];
		const value = Number(raw);
		switch (format.fields[k]) {
			case "unix": return Math.round(value * 1e3);
			case "unixMs": return value;
			case "year":
				year = value;
				break;
			case "year2":
				year = 2e3 + value;
				break;
			case "month":
				month = value;
				break;
			case "day":
				day = value;
				break;
			case "hour":
				hour = value;
				break;
			case "minute":
				minute = value;
				break;
			case "second":
				second = value;
				break;
			case "ms": ms = value;
		}
	}
	if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month - 1)) return null;
	if (hour > 23 || minute > 59 || second > 59) return null;
	return Date.UTC(year, month - 1, day, hour, minute, second, ms);
}
var DURATION = /^(\d+(?:\.\d+)?)(ms|[smhdwMy])$/;
function parseDuration(text) {
	const m = DURATION.exec(text.trim());
	if (!m) return null;
	return {
		amount: Number(m[1]),
		unit: m[2]
	};
}
/**
* Adds a duration. Months and years are calendar months and years (31 Jan
* plus a month is the last day of February), everything else is exact time.
*/
function addDuration(time, duration) {
	const { amount, unit } = duration;
	switch (unit) {
		case "ms": return time + amount;
		case "s": return time + amount * SECOND;
		case "m": return time + amount * MINUTE;
		case "h": return time + amount * HOUR;
		case "d": return time + amount * DAY;
		case "w": return time + amount * WEEK;
		case "M": return addMonths(time, amount);
		case "y": return addMonths(time, amount * 12);
	}
}
function addMonths(time, months) {
	const whole = Math.trunc(months);
	const d = new Date(time);
	const target = d.getUTCMonth() + whole;
	const year = d.getUTCFullYear() + Math.floor(target / 12);
	const month = (target % 12 + 12) % 12;
	const day = Math.min(d.getUTCDate(), daysInMonth(year, month));
	return Date.UTC(year, month, day, d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds()) + (months - whole) * 30 * DAY;
}
function startOfDay(time) {
	return Math.floor(time / DAY) * DAY;
}
function weekday(time) {
	return new Date(time).getUTCDay();
}
/** `YYYY-MM-DD` of the UTC day, a stable key for "is this day excluded". */
function dayKey(time) {
	return new Date(startOfDay(time)).toISOString().slice(0, 10);
}
function pad(value, width, fill) {
	const s = String(value);
	return s.length >= width ? s : fill.repeat(width - s.length) + s;
}
var DIRECTIVES = "aAbBdeHIjLmMpSuwyY%";
/**
* Checks an `axisFormat` before it is used, so a mistake is reported at its
* line rather than as odd axis labels.
*
* @returns the first unsupported directive, or null.
*/
function unsupportedDirective(format) {
	for (let i = 0; i < format.length; i++) {
		if (format[i] !== "%") continue;
		let j = i + 1;
		if ("-_0".includes(format[j] ?? "")) j++;
		const ch = format[j];
		if (!ch || !DIRECTIVES.includes(ch)) return format.slice(i, j + 1);
		i = j;
	}
	return null;
}
/**
* Formats a timestamp with the d3/strftime subset Mermaid's `axisFormat`
* uses: `%Y %y %m %d %e %H %I %M %S %L %p %j %a %A %b %B %w %u %%`, with
* the `-` (no padding), `_` (space) and `0` (zero) flags.
*/
function formatDate(time, format) {
	const d = new Date(time);
	let out = "";
	for (let i = 0; i < format.length; i++) {
		const ch = format[i];
		if (ch !== "%") {
			out += ch;
			continue;
		}
		let flag = null;
		let directive = format[i + 1] ?? "";
		if ("-_0".includes(directive) && directive !== "") {
			flag = directive;
			directive = format[i + 2] ?? "";
			i++;
		}
		i++;
		const num = (value, width, defaultFill) => flag === "-" ? String(value) : pad(value, width, flag === "_" ? " " : flag === "0" ? "0" : defaultFill);
		switch (directive) {
			case "Y":
				out += String(d.getUTCFullYear());
				break;
			case "y":
				out += num(d.getUTCFullYear() % 100, 2, "0");
				break;
			case "m":
				out += num(d.getUTCMonth() + 1, 2, "0");
				break;
			case "d":
				out += num(d.getUTCDate(), 2, "0");
				break;
			case "e":
				out += num(d.getUTCDate(), 2, " ");
				break;
			case "H":
				out += num(d.getUTCHours(), 2, "0");
				break;
			case "I":
				out += num(d.getUTCHours() % 12 || 12, 2, "0");
				break;
			case "M":
				out += num(d.getUTCMinutes(), 2, "0");
				break;
			case "S":
				out += num(d.getUTCSeconds(), 2, "0");
				break;
			case "L":
				out += num(d.getUTCMilliseconds(), 3, "0");
				break;
			case "p":
				out += d.getUTCHours() < 12 ? "AM" : "PM";
				break;
			case "j": {
				const start = Date.UTC(d.getUTCFullYear(), 0, 1);
				out += num(Math.floor((startOfDay(time) - start) / DAY) + 1, 3, "0");
				break;
			}
			case "a":
				out += WEEKDAYS$1[d.getUTCDay()].slice(0, 3);
				break;
			case "A":
				out += WEEKDAYS$1[d.getUTCDay()];
				break;
			case "b":
				out += MONTHS[d.getUTCMonth()].slice(0, 3);
				break;
			case "B":
				out += MONTHS[d.getUTCMonth()];
				break;
			case "w":
				out += String(d.getUTCDay());
				break;
			case "u":
				out += String(d.getUTCDay() || 7);
				break;
			case "%":
				out += "%";
				break;
			default: out += `%${directive}`;
		}
	}
	return out;
}
var TICK_UNITS = {
	millisecond: "ms",
	second: "s",
	minute: "m",
	hour: "h",
	day: "d",
	week: "w",
	month: "M"
};
/** `tickInterval 1week` and the like; null when it does not read. */
function parseTickInterval(text) {
	const m = /^([1-9][0-9]*)(millisecond|second|minute|hour|day|week|month)$/.exec(text.trim());
	if (!m) return null;
	return {
		step: Number(m[1]),
		unit: TICK_UNITS[m[2]]
	};
}
var FIXED = {
	ms: 1,
	s: SECOND,
	m: MINUTE,
	h: HOUR,
	d: DAY,
	w: WEEK
};
/** Approximate length of an interval, for choosing one. */
function intervalLength(interval) {
	return interval.unit === "M" ? interval.step * 30 * DAY : interval.step * FIXED[interval.unit];
}
/**
* Tick times within [from, to], aligned the way a reader expects: days at
* midnight, weeks on Sunday (as d3 and Mermaid do), months on the first.
*/
function ticks$1(from, to, interval, limit = 1e3) {
	const out = [];
	if (interval.unit === "M") {
		const d = new Date(from);
		let year = d.getUTCFullYear();
		let month = d.getUTCMonth();
		month -= month % interval.step;
		let t = Date.UTC(year, month, 1);
		while (t <= to && out.length < limit) {
			if (t >= from) out.push(t);
			month += interval.step;
			year += Math.floor(month / 12);
			month %= 12;
			t = Date.UTC(year, month, 1);
		}
		return out;
	}
	const length = FIXED[interval.unit] * interval.step;
	let t;
	if (interval.unit === "w") {
		const day = startOfDay(from);
		t = day - weekday(day) * DAY;
	} else if (interval.unit === "d") t = startOfDay(from);
	else t = Math.floor(from / length) * length;
	while (t < from) t += length;
	while (t <= to && out.length < limit) {
		out.push(t);
		t += length;
	}
	return out;
}
/** Candidate intervals for automatic ticks, finest first. */
var AUTO_INTERVALS = [
	{
		unit: "s",
		step: 1
	},
	{
		unit: "s",
		step: 5
	},
	{
		unit: "s",
		step: 15
	},
	{
		unit: "s",
		step: 30
	},
	{
		unit: "m",
		step: 1
	},
	{
		unit: "m",
		step: 5
	},
	{
		unit: "m",
		step: 15
	},
	{
		unit: "m",
		step: 30
	},
	{
		unit: "h",
		step: 1
	},
	{
		unit: "h",
		step: 3
	},
	{
		unit: "h",
		step: 6
	},
	{
		unit: "h",
		step: 12
	},
	{
		unit: "d",
		step: 1
	},
	{
		unit: "d",
		step: 2
	},
	{
		unit: "w",
		step: 1
	},
	{
		unit: "w",
		step: 2
	},
	{
		unit: "M",
		step: 1
	},
	{
		unit: "M",
		step: 3
	},
	{
		unit: "M",
		step: 6
	},
	{
		unit: "M",
		step: 12
	},
	{
		unit: "M",
		step: 24
	},
	{
		unit: "M",
		step: 60
	}
];
// src/diagrams/gantt/parser.ts
/**
* Gantt charts: reading the text and working out when every task runs.
*
*     gantt
*         title A plan
*         dateFormat YYYY-MM-DD
*         excludes weekends
*         section Design
*         Research      :done, r1, 2024-01-01, 5d
*         Prototype     :active, p1, after r1, 1w
*         section Release
*         Ship it       :milestone, after p1, 0d
*
* Settings apply to the whole chart wherever they appear, as in Mermaid —
* tasks are resolved after the last line is read, so `dateFormat` at the
* bottom still governs dates at the top, and `after` may name a task that
* comes later.
*/
var TAGS = [
	"done",
	"active",
	"crit",
	"milestone"
];
var KEYWORDS$1 = /* @__PURE__ */ new Set([
	"title",
	"dateFormat",
	"axisFormat",
	"tickInterval",
	"excludes",
	"includes",
	"weekend",
	"todayMarker",
	"topAxis",
	"inclusiveEndDates",
	"section",
	"click",
	"displayMode"
]);
function parseGantt(source) {
	const list = statements(source);
	const head = list[0];
	if (!head || !/^gantt$/.test(head.text)) throw new DiagramError("A gantt chart starts with \"gantt\"", head?.line ?? 1, head?.column ?? 1);
	const diagram = {
		type: "gantt",
		dateFormat: "YYYY-MM-DD",
		axisFormat: "%Y-%m-%d",
		axisFormatSet: false,
		excludes: [],
		includes: [],
		todayMarker: "on",
		topAxis: false,
		inclusiveEndDates: false,
		sections: [],
		tasks: [],
		excludedRanges: [],
		accessibility: {}
	};
	let weekend = [6, 0];
	let dateFormatStatement = head;
	const raw = [];
	const clicks = [];
	let section = "";
	let auto = 0;
	const excludeLines = /* @__PURE__ */ new Map();
	for (let i = 1; i < list.length; i++) {
		const s = list[i];
		const consumed = accessibilityStatement(list, i, diagram.accessibility);
		if (consumed > 0) {
			i += consumed - 1;
			continue;
		}
		const keyword = /^([A-Za-z]+)(?:\s+(.*))?$/.exec(s.text);
		const word = keyword?.[1] ?? "";
		const arg = (keyword?.[2] ?? "").trim();
		if (KEYWORDS$1.has(word) || !s.text.includes(":")) switch (word) {
			case "title":
				diagram.title = decodeEntities(arg);
				continue;
			case "dateFormat":
				diagram.dateFormat = arg;
				dateFormatStatement = s;
				continue;
			case "axisFormat":
				if (unsupportedDirective(arg)) throw new DiagramError(`The axis format directive "${unsupportedDirective(arg)}" is not supported`, s.line, s.column, "Supported: %Y %y %m %d %e %H %I %M %S %L %p %j %a %A %b %B %w %u %%.");
				diagram.axisFormat = arg;
				diagram.axisFormatSet = true;
				continue;
			case "tickInterval": {
				const interval = parseTickInterval(arg);
				if (!interval) throw new DiagramError(`"${arg}" is not a tick interval`, s.line, s.column, "Write e.g. 1day, 2week, 1month.");
				diagram.tickInterval = interval;
				continue;
			}
			case "excludes":
				for (const item of splitList$1(arg)) {
					diagram.excludes.push(item);
					excludeLines.set(item, s);
				}
				continue;
			case "includes":
				diagram.includes.push(...splitList$1(arg));
				continue;
			case "weekend":
				if (arg === "friday") weekend = [5, 6];
				else if (arg === "saturday") weekend = [6, 0];
				else throw new DiagramError(`"${arg}" cannot start a weekend`, s.line, s.column, "Write friday or saturday.");
				continue;
			case "todayMarker":
				diagram.todayMarker = arg === "" ? "on" : arg;
				continue;
			case "topAxis":
				diagram.topAxis = true;
				continue;
			case "inclusiveEndDates":
				diagram.inclusiveEndDates = true;
				continue;
			case "section":
				section = decodeEntities(arg);
				continue;
			case "click": {
				const m = /^(\S+)\s+href\s+("[^"]*"|\S+)\s*$/.exec(arg);
				if (!m) throw new DiagramError("Only \"click <id> href <url>\" is supported", s.line, s.column, "Callbacks are not run: a diagram cannot execute code.");
				const href = safeHref(unquote(m[2]));
				if (href === null) throw new DiagramError(`The link "${unquote(m[2])}" is not allowed`, s.line, s.column, "Use http(s), mailto or a relative link.");
				for (const id of m[1].split(",")) clicks.push({
					id: id.trim(),
					href,
					statement: s
				});
				continue;
			}
			case "displayMode": throw new DiagramError("displayMode is not supported", s.line, s.column, "Remove the line; every task gets its own row.");
			default: throw new DiagramError(`"${s.text}" is not a task`, s.line, s.column, "Write: Task name : 2024-01-01, 3d");
		}
		const colon = s.text.indexOf(":");
		const name = decodeEntities(s.text.slice(0, colon).trim());
		if (name === "") throw new DiagramError("The task has no name", s.line, s.column);
		const items = s.text.slice(colon + 1).split(",").map((item) => item.trim());
		const tags = {
			done: false,
			active: false,
			crit: false,
			milestone: false
		};
		while (items.length > 0 && TAGS.includes(items[0])) tags[items.shift()] = true;
		if (items.some((item) => item === "")) throw new DiagramError("The task has an empty item", s.line, s.column + colon + 1);
		let id = `task${++auto}`;
		let startSpec = null;
		let endSpec;
		if (items.length === 1) endSpec = items[0];
		else if (items.length === 2) {
			startSpec = items[0];
			endSpec = items[1];
		} else if (items.length === 3) {
			id = items[0];
			startSpec = items[1];
			endSpec = items[2];
		} else throw new DiagramError(items.length === 0 ? "The task has no dates" : "The task has too many items", s.line, s.column + colon + 1, "Write: [tags,] [id,] [start,] end or duration");
		if (/\s/.test(id)) throw new DiagramError(`"${id}" cannot be a task id: it contains a space`, s.line, s.column + colon + 1);
		if (raw.some((task) => task.id === id)) throw new DiagramError(`The task id "${id}" is used twice`, s.line, s.column + colon + 1);
		if (startSpec === null && raw.length === 0) throw new DiagramError("The first task needs a start date", s.line, s.column + colon + 1, "Write: Task : 2024-01-01, 3d");
		raw.push({
			id,
			name,
			section,
			tags,
			startSpec,
			endSpec,
			statement: s
		});
	}
	let format;
	try {
		format = compileFormat(diagram.dateFormat);
	} catch (error) {
		if (error instanceof DateFormatError) throw new DiagramError(error.message, dateFormatStatement.line, dateFormatStatement.column);
		throw error;
	}
	const excluded = exclusionTest(diagram, format, weekend, excludeLines);
	const byId = new Map(raw.map((task) => [task.id, task]));
	raw.forEach((task, index) => resolve(task, index, raw, byId, format, diagram, excluded));
	for (const click of clicks) {
		const task = byId.get(click.id);
		if (!task) throw new DiagramError(`No task has the id "${click.id}"`, click.statement.line, click.statement.column);
		task.href = click.href;
	}
	for (const task of raw) {
		if (!diagram.sections.includes(task.section)) diagram.sections.push(task.section);
		diagram.tasks.push({
			id: task.id,
			name: task.name,
			section: task.section,
			tags: task.tags,
			start: task.start,
			end: task.end,
			renderEnd: task.renderEnd,
			href: task.href,
			line: task.statement.line
		});
	}
	if (excluded && diagram.tasks.length > 0) {
		const from = startOfDay(Math.min(...diagram.tasks.map((t) => t.start)));
		const to = Math.max(...diagram.tasks.map((t) => t.end));
		for (let day = from; day < to && day < from + 316224e6; day += DAY) {
			if (!excluded(day)) continue;
			const last = diagram.excludedRanges[diagram.excludedRanges.length - 1];
			if (last && last.end === day) last.end = day + DAY;
			else diagram.excludedRanges.push({
				start: day,
				end: day + DAY
			});
		}
	}
	return diagram;
}
function splitList$1(text) {
	return text.split(/[\s,]+/).map((item) => item.trim().toLowerCase()).filter(Boolean);
}
/** Whether a day is excluded: by weekday, by `weekends`, or by its date. */
function exclusionTest(diagram, format, weekend, lines) {
	if (diagram.excludes.length === 0) return null;
	const days = /* @__PURE__ */ new Set();
	const dates = /* @__PURE__ */ new Set();
	const iso = compileFormat("YYYY-MM-DD");
	const toKey = (text) => {
		const t = parseDate(text, format) ?? parseDate(text, iso);
		return t === null ? null : dayKey(t);
	};
	for (const item of diagram.excludes) if (item === "weekends") {
		days.add(weekend[0]);
		days.add(weekend[1]);
	} else if (item in WEEKDAY_INDEX) days.add(WEEKDAY_INDEX[item]);
	else {
		const key = toKey(item);
		if (key === null) {
			const at = lines.get(item);
			throw new DiagramError(`"${item}" in excludes is neither a weekday nor a date`, at?.line ?? 0, at?.column ?? 0);
		}
		dates.add(key);
	}
	const included = new Set(diagram.includes.map(toKey).filter((key) => key !== null));
	return (time) => {
		const key = dayKey(time);
		if (included.has(key)) return false;
		return days.has(weekday(time)) || dates.has(key);
	};
}
/** An error about a task, pointing at `item` within it when given, else after the colon. */
function fail(task, message, hint, item) {
	const colon = task.statement.text.indexOf(":");
	const at = item ? task.statement.text.indexOf(item, colon) : -1;
	return new DiagramError(message, task.statement.line, task.statement.column + (at >= 0 ? at : colon + 1), hint);
}
function resolve(task, index, all, byId, format, diagram, excluded) {
	if (task.end !== void 0) return;
	if (task.resolving) throw fail(task, `The task "${task.name}" depends on itself through "after" or "until"`);
	task.resolving = true;
	const dependency = (id) => {
		const other = byId.get(id);
		if (!other) throw fail(task, `No task has the id "${id}"`, void 0, id);
		resolve(other, all.indexOf(other), all, byId, format, diagram, excluded);
		return other;
	};
	let start;
	if (task.startSpec === null) {
		const previous = all[index - 1];
		resolve(previous, index - 1, all, byId, format, diagram, excluded);
		start = previous.end;
	} else if (/^after\s/.test(task.startSpec)) {
		const ids = task.startSpec.slice(5).trim().split(/\s+/);
		start = Math.max(...ids.map((id) => dependency(id).end));
	} else {
		const parsed = parseDate(task.startSpec, format);
		if (parsed === null) throw fail(task, `"${task.startSpec}" is not a date in the format ${format.source}`, void 0, task.startSpec);
		start = parsed;
	}
	let end;
	let manualEnd = false;
	const duration = parseDuration(task.endSpec);
	if (duration) end = addDuration(start, duration);
	else if (/^until\s/.test(task.endSpec)) {
		const ids = task.endSpec.slice(5).trim().split(/\s+/);
		end = Math.min(...ids.map((id) => dependency(id).start));
		manualEnd = true;
	} else {
		const parsed = parseDate(task.endSpec, format);
		if (parsed === null) throw fail(task, `"${task.endSpec}" is neither a duration nor a date in the format ${format.source}`, "Durations: 3d, 2w, 4h, 30m, 1M.", task.endSpec);
		end = diagram.inclusiveEndDates ? parsed + DAY : parsed;
		manualEnd = true;
	}
	if (end < start) throw fail(task, `The task "${task.name}" ends before it starts`);
	let renderEnd = end;
	if (excluded && !manualEnd && !task.tags.milestone) {
		let cursor = start;
		let invalid = false;
		let guard = 0;
		while (cursor <= end && guard++ < 1e5) {
			if (!invalid) renderEnd = end;
			invalid = excluded(cursor);
			if (invalid) end += DAY;
			cursor += DAY;
		}
	}
	task.start = start;
	task.end = end;
	task.renderEnd = Math.max(start, Math.min(renderEnd, end));
	task.manualEnd = manualEnd;
	task.resolving = false;
}
// src/core/markers.ts
/**
* Arrowheads and other line ends, as SVG `<marker>`s.
*
* Marker ids carry the document's id prefix: two diagrams on one page each
* define their own, and a reference never resolves to the other diagram's.
*/
function markerId(prefix, kind, start = false) {
	return `${prefix}-m-${kind}${start ? "-start" : ""}`;
}
/**
* Builds `<marker>` definitions. Each kind gets an end and a start variant
* (the start one is mirrored), since `orient="auto-start-reverse"` is still
* not drawn the same way everywhere.
*/
function markerDefs(prefix, kinds) {
	const out = [];
	for (const kind of new Set(kinds)) for (const start of [false, true]) out.push(marker$1(prefix, kind, start));
	return out;
}
/** Hollow parts are filled with the page background, so the line under them does not show. */
var HOLLOW = `fill:${v("--dg-edge-label-fill")}`;
/**
* Ends that sit on a box edge. Drawn pointing right in a `width` × `height`
* box with the box edge at `tip`; one unit is one pixel whatever the stroke
* width, and the shapes keep a pixel of margin so the marker's clip does not
* shave their stroke.
*/
function edgeEnd(id, start, width, height, tip, parts) {
	return el("marker", {
		id,
		markerUnits: "userSpaceOnUse",
		orient: "auto",
		viewBox: `0 0 ${width} ${height}`,
		refX: start ? width - tip : tip,
		refY: height / 2,
		markerWidth: width,
		markerHeight: height
	}, [el("g", { transform: start ? `translate(${width},0) scale(-1,1)` : void 0 }, parts)]);
}
/** A crow's foot: three toes spread over the box edge at `tip`, joined `length` before it. */
function crowsFoot(tip, length, spread, mid) {
	return el("path", {
		class: "dg-marker",
		d: `M${tip},${mid - spread} L${tip - length},${mid} L${tip},${mid + spread}`,
		style: "fill:none",
		"stroke-width": 1.5
	});
}
function bar(x, mid, half) {
	return el("path", {
		class: "dg-marker",
		d: `M${x},${mid - half} L${x},${mid + half}`,
		style: "fill:none",
		"stroke-width": 1.5
	});
}
function ring(cx, mid, r) {
	return el("circle", {
		class: "dg-marker",
		cx,
		cy: mid,
		r,
		style: HOLLOW,
		"stroke-width": 1.5
	});
}
function marker$1(prefix, kind, start) {
	const id = markerId(prefix, kind, start);
	const common = {
		id,
		markerUnits: "userSpaceOnUse",
		orient: "auto"
	};
	const flip = start ? "translate(10,0) scale(-1,1)" : void 0;
	switch (kind) {
		case "arrow": return el("marker", {
			...common,
			viewBox: "0 0 10 10",
			refX: start ? 1 : 9,
			refY: 5,
			markerWidth: 10,
			markerHeight: 10
		}, [el("path", {
			class: "dg-marker",
			d: "M0,0 L10,5 L0,10 z",
			transform: flip,
			"stroke-width": 1
		})]);
		case "open-arrow": return el("marker", {
			...common,
			viewBox: "0 0 10 10",
			refX: start ? 1 : 9,
			refY: 5,
			markerWidth: 10,
			markerHeight: 10
		}, [el("path", {
			class: "dg-marker dg-marker-open",
			d: "M1,1 L9,5 L1,9",
			transform: flip,
			style: "fill:none",
			"stroke-width": 1.5
		})]);
		case "half-arrow": return el("marker", {
			...common,
			viewBox: "0 0 10 10",
			refX: start ? 1 : 9,
			refY: 5,
			markerWidth: 10,
			markerHeight: 10
		}, [el("path", {
			class: "dg-marker",
			d: "M0,0 L10,5 L0,5 z",
			transform: flip,
			"stroke-width": 1
		})]);
		case "circle": return el("marker", {
			...common,
			viewBox: "0 0 10 10",
			refX: start ? 1 : 9,
			refY: 5,
			markerWidth: 9,
			markerHeight: 9
		}, [el("circle", {
			class: "dg-marker",
			cx: 5,
			cy: 5,
			r: 4,
			"stroke-width": 1
		})]);
		case "cross": return el("marker", {
			...common,
			viewBox: "0 0 10 10",
			refX: 5,
			refY: 5,
			markerWidth: 11,
			markerHeight: 11
		}, [el("path", {
			class: "dg-marker",
			d: "M1,1 L9,9 M1,9 L9,1",
			"stroke-width": 2,
			style: "fill:none"
		})]);
		case "er-one": return edgeEnd(id, start, 32, 20, 31, [bar(23, 10, 7), bar(17, 10, 7)]);
		case "er-zero-one": return edgeEnd(id, start, 32, 20, 31, [bar(23, 10, 7), ring(12, 10, 5)]);
		case "er-one-many": return edgeEnd(id, start, 32, 20, 31, [crowsFoot(31, 14, 8, 10), bar(13, 10, 7)]);
		case "er-zero-many": return edgeEnd(id, start, 32, 20, 31, [crowsFoot(31, 14, 8, 10), ring(10, 10, 5)]);
		case "triangle": return edgeEnd(id, start, 20, 20, 19, [el("path", {
			class: "dg-marker",
			d: "M19,10 L3,2 L3,18 z",
			style: HOLLOW,
			"stroke-width": 1.5
		})]);
		case "diamond":
		case "diamond-open": return edgeEnd(id, start, 22, 16, 21, [el("path", {
			class: "dg-marker",
			d: "M21,8 L12,2 L3,8 L12,14 z",
			style: kind === "diamond-open" ? HOLLOW : void 0,
			"stroke-width": 1.5
		})]);
	}
}
// src/diagrams/gantt/render.ts
/**
* Gantt charts: one row per task on a horizontal time axis, sections as
* shaded bands with their names in a column on the left.
*/
var ROW$1 = 28;
var BAR = 20;
var AXIS$1 = 24;
var SECTION_MAX = 160;
var TARGET_WIDTH = 800;
var TASK_FONT = {
	...BASE_FONT,
	size: 13
};
var AXIS_FONT = {
	...BASE_FONT,
	size: 12
};
var SECTION_FONT$1 = {
	...BASE_FONT,
	weight: "bold"
};
var TITLE_FONT$4 = {
	...BASE_FONT,
	size: 18,
	weight: "bold"
};
var TICK_LIMIT = 1e3;
var FIT$2 = 1.12;
/**
* The axis format when the chart does not name one. Mermaid always uses
* `%Y-%m-%d`, which on a chart of hours prints the same date under every
* tick; the format follows the tick interval instead.
*/
function autoFormat(interval) {
	switch (interval.unit) {
		case "ms": return "%H:%M:%S.%L";
		case "s": return "%H:%M:%S";
		case "m":
		case "h": return "%H:%M";
		case "M": return interval.step >= 12 ? "%Y" : "%b %Y";
		default: return "%Y-%m-%d";
	}
}
/** A label on one line: `<br>` in a task name becomes a space, since a bar holds one line. */
function oneLine(text) {
	return { lines: [parseLabel(text).lines.flatMap((line, i) => i === 0 ? line : [{ text: " " }, ...line])] };
}
function taskClasses(task) {
	const out = ["dg-task"];
	if (task.tags.milestone) out.push("dg-milestone");
	if (task.tags.done) out.push("dg-task-done");
	if (task.tags.active) out.push("dg-task-active");
	if (task.tags.crit) out.push("dg-task-crit");
	return out.join(" ");
}
/**
* Renders a resolved gantt chart.
*
* @param now The moment the "today" line marks. It is a parameter rather than
*   the clock so that the same text always renders to the same SVG; without
*   it no today line is drawn, whatever `todayMarker` says.
*/
function renderGantt(diagram, measure, id, title, now) {
	const tasks = diagram.tasks;
	if (tasks.length === 0) throw new DiagramError("The gantt chart has no tasks", 0, 0, "Add lines like: Task : 2024-01-01, 3d");
	let min = Math.min(...tasks.map((t) => t.start));
	let max = Math.max(...tasks.map((t) => t.end));
	if (max <= min) {
		min -= DAY / 2;
		max += DAY / 2;
	}
	const named = diagram.sections.filter((s) => s !== "");
	const sectionLabels = new Map(named.map((name) => [name, measureLabel(wrapLabel(parseLabel(name), SECTION_MAX, SECTION_FONT$1, measure), SECTION_FONT$1, measure)]));
	const sectionWidth = named.length > 0 ? Math.min(SECTION_MAX, Math.max(...[...sectionLabels.values()].map((m) => m.width))) + 24 : 0;
	const plotLeft = sectionWidth;
	const plotWidth = Math.min(TARGET_WIDTH, Math.max(480, TARGET_WIDTH - sectionWidth));
	const plotRight = plotLeft + plotWidth;
	const xOf = (time) => plotLeft + (time - min) / (max - min) * plotWidth;
	let tickTimes = [];
	let axisFormat = diagram.axisFormat;
	const formatFor = (interval) => diagram.axisFormatSet ? diagram.axisFormat : autoFormat(interval);
	const labelWidth = (times, format) => Math.max(0, ...times.map((t) => measure(formatDate(t, format), AXIS_FONT).width));
	if (diagram.tickInterval) {
		tickTimes = ticks$1(min, max, diagram.tickInterval, 1001);
		if (tickTimes.length > TICK_LIMIT) throw new DiagramError("tickInterval puts more than 1000 ticks on the axis", 0, 0, "Choose a longer interval.");
		axisFormat = formatFor(diagram.tickInterval);
	} else for (const interval of AUTO_INTERVALS) {
		if ((max - min) / intervalLength(interval) > 80) continue;
		const candidate = ticks$1(min, max, interval);
		tickTimes = candidate;
		axisFormat = formatFor(interval);
		if (candidate.length * (labelWidth(candidate, axisFormat) + 16) <= plotWidth) break;
	}
	const titleMeasured = diagram.title ? measureLabel(plainLabel(diagram.title), TITLE_FONT$4, measure) : null;
	const rowsTop = (titleMeasured ? titleMeasured.height + 14 : 0) + (diagram.topAxis ? AXIS$1 : 0) + 4;
	const rowsBottom = rowsTop + tasks.length * ROW$1;
	const height = rowsBottom + AXIS$1;
	const back = [];
	const front = [];
	let left = 0;
	let right = plotRight;
	let runStart = 0;
	tasks.forEach((task, index) => {
		const next = tasks[index + 1];
		if (next && next.section === task.section) return;
		const sectionIndex = diagram.sections.indexOf(task.section);
		const y = rowsTop + runStart * ROW$1;
		const h = (index - runStart + 1) * ROW$1;
		back.push(el("rect", {
			class: `dg-gantt-section dg-gantt-section-${sectionIndex % 2}`,
			x: 0,
			y,
			width: plotRight,
			height: h
		}));
		const measured = sectionLabels.get(task.section);
		if (measured) front.push(renderLabel(measured, 12, y + h / 2, {
			anchor: "start",
			className: "dg-gantt-section-label"
		}));
		runStart = index + 1;
	});
	for (const range of diagram.excludedRanges) {
		const x0 = Math.max(plotLeft, xOf(range.start));
		const x1 = Math.min(plotRight, xOf(range.end));
		if (x1 > x0) back.push(el("rect", {
			class: "dg-gantt-exclude",
			x: x0,
			y: rowsTop,
			width: x1 - x0,
			height: rowsBottom - rowsTop
		}));
	}
	const axisLabels = (y) => tickTimes.map((t) => {
		const measured = measureLabel(plainLabel(formatDate(t, axisFormat)), AXIS_FONT, measure);
		const x = xOf(t);
		left = Math.min(left, x - measured.width / 2);
		right = Math.max(right, x + measured.width / 2);
		return renderLabel(measured, x, y, { className: "dg-gantt-axis" });
	});
	back.push(el("g", { class: "dg-gantt-grid" }, tickTimes.map((t) => el("line", {
		x1: xOf(t),
		y1: rowsTop,
		x2: xOf(t),
		y2: rowsBottom
	}))));
	front.push(el("g", {}, axisLabels(rowsBottom + AXIS$1 / 2)));
	if (diagram.topAxis) front.push(el("g", {}, axisLabels(rowsTop - AXIS$1 / 2)));
	tasks.forEach((task, index) => {
		const cy = rowsTop + index * ROW$1 + ROW$1 / 2;
		const label = measureLabel(oneLine(task.name), TASK_FONT, measure);
		const parts = [];
		const classes = taskClasses(task);
		let textX;
		let anchor;
		let inside = false;
		if (task.tags.milestone) {
			const cx = (xOf(task.start) + xOf(task.renderEnd)) / 2;
			const r = BAR / 2;
			parts.push(el("polygon", {
				class: classes,
				points: `${num(cx)},${num(cy - r)} ${num(cx + r)},${num(cy)} ${num(cx)},${num(cy + r)} ${num(cx - r)},${num(cy)}`
			}));
			textX = cx + r + 6;
			anchor = "start";
		} else {
			const x0 = xOf(task.start);
			const width = Math.max(2, xOf(task.renderEnd) - x0);
			const x1 = x0 + width;
			parts.push(el("rect", {
				class: classes,
				x: x0,
				y: cy - BAR / 2,
				width,
				height: BAR,
				rx: 3,
				ry: 3
			}));
			if (label.width * FIT$2 + 12 <= width) {
				inside = true;
				textX = x0 + width / 2;
				anchor = "middle";
			} else if (x1 + 6 + label.width * FIT$2 <= plotRight || x0 - 6 - label.width * FIT$2 < plotLeft) {
				textX = x1 + 6;
				anchor = "start";
			} else {
				textX = x0 - 6;
				anchor = "end";
			}
		}
		if (!inside) {
			if (anchor === "start") right = Math.max(right, textX + label.width * FIT$2);
			if (anchor === "end") left = Math.min(left, textX - label.width * FIT$2);
		}
		const textClass = inside ? `dg-task-text dg-task-text-inside${task.tags.done || task.tags.active ? " dg-task-text-dark" : ""}` : "dg-task-text";
		parts.push(renderLabel(label, textX, cy, {
			anchor,
			className: textClass
		}));
		const group = el("g", {
			class: "dg-gantt-task",
			"data-id": task.id
		}, parts);
		front.push(task.href ? el("a", { href: task.href }, [group]) : group);
	});
	if (now && diagram.todayMarker !== "off") {
		const t = now.getTime();
		if (t >= min && t <= max) {
			const style = diagram.todayMarker === "on" ? void 0 : cssText(parseStyle(diagram.todayMarker).shape);
			front.push(el("line", {
				class: "dg-gantt-today",
				x1: xOf(t),
				y1: rowsTop - 4,
				x2: xOf(t),
				y2: rowsBottom + 4,
				style
			}));
		}
	}
	const shift = Math.ceil(-left);
	const width = right - left;
	const body = [];
	if (titleMeasured) body.push(renderLabel(titleMeasured, width / 2, titleMeasured.height / 2, { className: "dg-title" }));
	body.push(el("g", { transform: shift > 0 ? `translate(${shift},0)` : void 0 }, [...back, ...front]));
	const r = `#${id}`;
	const css = [
		`${r} .dg-title{fill:${v("--dg-text")};font-size:18px;font-weight:bold}`,
		`${r} .dg-gantt-section-0{fill:${v("--dg-section-fill-0")}}`,
		`${r} .dg-gantt-section-1{fill:${v("--dg-section-fill-1")}}`,
		`${r} .dg-gantt-section-label{fill:${v("--dg-text")};font-weight:bold}`,
		`${r} .dg-gantt-exclude{fill:${v("--dg-exclude-fill")}}`,
		`${r} .dg-gantt-grid line{stroke:${v("--dg-grid")};stroke-width:1px}`,
		`${r} .dg-gantt-axis{fill:${v("--dg-text-muted")};font-size:12px}`,
		`${r} .dg-task{fill:${v("--dg-task-fill")};stroke:${v("--dg-task-stroke")};stroke-width:1px}`,
		`${r} .dg-task-active{fill:${v("--dg-task-active-fill")}}`,
		`${r} .dg-task-done{fill:${v("--dg-task-done-fill")};stroke:${v("--dg-task-done-stroke")}}`,
		`${r} .dg-task-crit{fill:${v("--dg-task-crit-fill")};stroke:${v("--dg-task-crit-stroke")}}`,
		`${r} .dg-task-crit.dg-task-done{fill:${v("--dg-task-done-fill")};stroke:${v("--dg-task-crit-stroke")};stroke-width:2px}`,
		`${r} .dg-task-crit.dg-task-active{fill:${v("--dg-task-active-fill")};stroke:${v("--dg-task-crit-stroke")};stroke-width:2px}`,
		`${r} .dg-task-text{fill:${v("--dg-text")};font-size:13px}`,
		`${r} .dg-task-text-inside{fill:${v("--dg-task-text")}}`,
		`${r} .dg-task-text-dark{fill:${v("--dg-task-text-dark")}}`,
		`${r} .dg-gantt-today{stroke:${v("--dg-today")};stroke-width:2px}`
	].join("");
	return documentSvg({
		id,
		type: "gantt",
		width,
		height,
		title: title ?? diagram.accessibility.title ?? diagram.title ?? "Gantt chart",
		description: diagram.accessibility.description,
		body,
		css
	});
}
// src/diagrams/flowchart/parser.ts
/**
* The flowchart grammar: `flowchart`/`graph`, nodes in every bracket shape,
* edges of every stroke and head, subgraphs, classes and styles, links.
*/
var DIRECTIONS$1 = {
	TB: "TB",
	TD: "TB",
	BT: "BT",
	LR: "LR",
	RL: "RL"
};
/** Shape openers, longest first, with the closer each expects. */
var SHAPES$2 = [
	{
		open: "(((",
		close: ")))",
		shape: "doublecircle"
	},
	{
		open: "((",
		close: "))",
		shape: "circle"
	},
	{
		open: "([",
		close: "])",
		shape: "stadium"
	},
	{
		open: "[[",
		close: "]]",
		shape: "subroutine"
	},
	{
		open: "[(",
		close: ")]",
		shape: "cylinder"
	},
	{
		open: "{{",
		close: "}}",
		shape: "hexagon"
	},
	{
		open: "[/",
		close: ["/]", "\\]"],
		shape: (c) => c === "/]" ? "parallelogram" : "trapezoid"
	},
	{
		open: "[\\",
		close: ["\\]", "/]"],
		shape: (c) => c === "\\]" ? "parallelogram-alt" : "trapezoid-alt"
	},
	{
		open: ">",
		close: "]",
		shape: "asymmetric"
	},
	{
		open: "[",
		close: "]",
		shape: "rect"
	},
	{
		open: "(",
		close: ")",
		shape: "round"
	},
	{
		open: "{",
		close: "}",
		shape: "rhombus"
	}
];
var ID$2 = /[\p{L}\p{N}_](?:[\p{L}\p{N}_.$]|-(?=[\p{L}\p{N}_]))*/u;
function endKind(ch) {
	return ch === ">" || ch === "<" ? "arrow" : ch === "x" ? "cross" : ch === "o" ? "circle" : "none";
}
/** An end marker letter (x, o) only counts when what follows is not part of a name. */
function endsCleanly(cursor) {
	const next = cursor.peek();
	return next === "" || /[\s|&"]/.test(next) || /[[({>]/.test(next) === false && !/[\p{L}\p{N}_]/u.test(next);
}
function readText(cursor, closing) {
	const closers = Array.isArray(closing) ? closing : [closing];
	cursor.skipSpaces();
	if (cursor.peek() === "\"") {
		const start = cursor.pos;
		const end = cursor.text.indexOf("\"", start + 1);
		if (end < 0) throw cursor.error("The quoted text is not closed", "Add the closing \"");
		let text = cursor.text.slice(start + 1, end);
		let markdown = false;
		if (text.startsWith("`") && text.endsWith("`") && text.length >= 2) {
			text = text.slice(1, -1);
			markdown = true;
		}
		cursor.pos = end + 1;
		cursor.skipSpaces();
		for (const c of closers) if (cursor.eat(c)) return {
			text,
			markdown,
			close: c
		};
		throw cursor.error(`Expected ${closers.join(" or ")} after the text`);
	}
	let best = -1;
	let bestClose = "";
	for (const c of closers) {
		const at = cursor.text.indexOf(c, cursor.pos);
		if (at >= 0 && (best < 0 || at < best)) {
			best = at;
			bestClose = c;
		}
	}
	if (best < 0) throw cursor.error(`The shape is not closed: expected ${closers.join(" or ")}`);
	const text = cursor.text.slice(cursor.pos, best).trim();
	cursor.pos = best + bestClose.length;
	return {
		text,
		markdown: false,
		close: bestClose
	};
}
function readEdge(cursor) {
	const save = cursor.pos;
	cursor.skipSpaces();
	for (const { re, stroke } of [
		{
			re: /([<xo])?--(?![->.])\s*("[^"]*"|[^-|]+?)\s*(-{2,})([>xo]?)/u,
			stroke: "normal"
		},
		{
			re: /([<xo])?==(?![=>])\s*("[^"]*"|[^=|]+?)\s*(={2,})([>xo]?)/u,
			stroke: "thick"
		},
		{
			re: /([<xo])?-\.(?![-.])\s*("[^"]*"|[^.|]+?)\s*(\.+)-([>xo]?)/u,
			stroke: "dotted"
		}
	]) {
		const at = cursor.pos;
		const m = cursor.match(re);
		if (!m) continue;
		const closing = m[3];
		const endChar = m[4] ?? "";
		if (stroke !== "dotted" && endChar === "" && closing.length < 3) {
			cursor.pos = at;
			continue;
		}
		if (endChar && /[xo]/.test(endChar) && !endsCleanly(cursor)) {
			cursor.pos = at;
			continue;
		}
		let text = m[2].trim();
		let markdown = false;
		if (text.startsWith("\"") && text.endsWith("\"")) text = text.slice(1, -1);
		if (text.startsWith("`") && text.endsWith("`") && text.length >= 2) {
			text = text.slice(1, -1);
			markdown = true;
		}
		const length = stroke === "dotted" ? closing.length : Math.max(1, closing.length - (endChar ? 1 : 2));
		return {
			stroke,
			start: endKind(m[1]),
			end: endKind(endChar),
			length,
			text,
			markdown
		};
	}
	for (const { re, stroke } of [
		{
			re: /~{3,}/,
			stroke: "invisible"
		},
		{
			re: /([<xo])?-(\.+)-([>xo])?/,
			stroke: "dotted"
		},
		{
			re: /([<xo])?(={2,})([>xo])?/,
			stroke: "thick"
		},
		{
			re: /([<xo])?(-{2,})([>xo])?/,
			stroke: "normal"
		}
	]) {
		const at = cursor.pos;
		const m = cursor.match(re);
		if (!m) continue;
		if (stroke === "invisible") return {
			stroke,
			start: "none",
			end: "none",
			length: Math.max(1, m[0].length - 2),
			markdown: false
		};
		const body = m[2];
		let endChar = m[3];
		if (endChar && /[xo]/.test(endChar) && !endsCleanly(cursor)) {
			cursor.pos -= 1;
			endChar = void 0;
		}
		if (!endChar && stroke !== "dotted" && body.length < 3) {
			cursor.pos = at;
			continue;
		}
		const length = stroke === "dotted" ? body.length : Math.max(1, body.length - (endChar ? 1 : 2));
		const token = {
			stroke,
			start: endKind(m[1]),
			end: endKind(endChar),
			length,
			markdown: false
		};
		const pipe = cursor.match(/\s*\|\s*("[^"]*"|[^|]*?)\s*\|/);
		if (pipe) {
			let text = pipe[1].trim();
			if (text.startsWith("\"") && text.endsWith("\"")) text = text.slice(1, -1);
			if (text.startsWith("`") && text.endsWith("`") && text.length >= 2) {
				text = text.slice(1, -1);
				token.markdown = true;
			}
			token.text = text;
		}
		return token;
	}
	cursor.pos = save;
	return null;
}
function readNode(cursor) {
	cursor.skipSpaces();
	const m = cursor.match(ID$2);
	if (!m) return null;
	const ref = {
		id: m[0],
		classes: []
	};
	if (cursor.startsWith("@{")) throw cursor.error("The @{ shape: … } node syntax is not supported", "Use the bracket shapes, e.g. A([text]).");
	for (const s of SHAPES$2) {
		if (!cursor.startsWith(s.open)) continue;
		if (s.open === ">" && cursor.peek(-1) === "-") break;
		cursor.pos += s.open.length;
		const { text, markdown, close } = readText(cursor, s.close);
		ref.text = text;
		ref.markdown = markdown;
		ref.shape = typeof s.shape === "function" ? s.shape(close) : s.shape;
		break;
	}
	const cls = cursor.match(/:::([\w-]+)/);
	if (cls) ref.classes.push(cls[1]);
	return ref;
}
function splitIds(list) {
	return list.split(",").map((s) => s.trim()).filter(Boolean);
}
function parseFlowchart(source) {
	const list = statements(source, { semicolons: true });
	const head = list[0];
	const hm = head ? /^(flowchart|graph|flowchart-elk)\b\s*(\S*)\s*$/.exec(head.text) : null;
	if (!head || !hm) throw new DiagramError("A flowchart starts with \"flowchart\" or \"graph\"", head?.line ?? 1, 1);
	let direction = "TB";
	if (hm[2]) {
		const d = DIRECTIONS$1[hm[2].toUpperCase()];
		if (!d) throw new DiagramError(`"${hm[2]}" is not a direction`, head.line, head.column + hm[1].length + 1, "Use TB, TD, BT, LR or RL.");
		direction = d;
	}
	const chart = {
		type: "flowchart",
		direction,
		nodes: /* @__PURE__ */ new Map(),
		edges: [],
		subgraphs: /* @__PURE__ */ new Map(),
		classDefs: /* @__PURE__ */ new Map(),
		accessibility: {}
	};
	const stack = [];
	const pendingClasses = [];
	const pendingStyles = [];
	const pendingLinkStyles = [];
	const pendingClicks = [];
	let anonymousSubgraphs = 0;
	const touch = (ref) => {
		let node = chart.nodes.get(ref.id);
		if (!node) {
			node = {
				id: ref.id,
				text: ref.id,
				markdown: false,
				shape: "rect",
				classes: []
			};
			chart.nodes.set(ref.id, node);
		}
		if (ref.text !== void 0) {
			node.text = ref.text;
			node.markdown = ref.markdown ?? false;
		}
		if (ref.shape) node.shape = ref.shape;
		node.classes.push(...ref.classes);
		const current = stack[stack.length - 1];
		if (current && node.subgraph === void 0 && !chart.subgraphs.has(ref.id)) node.subgraph = current.id;
		return node;
	};
	for (let i = 1; i < list.length; i++) {
		const s = list[i];
		const text = s.text;
		const consumed = accessibilityStatement(list, i, chart.accessibility);
		if (consumed > 0) {
			i += consumed - 1;
			continue;
		}
		let m = /^subgraph\b\s*(.*)$/.exec(text);
		if (m) {
			const rest = m[1].trim();
			let id;
			let title;
			let markdown = false;
			const withTitle = /^([\p{L}\p{N}_.-]+)\s*\[\s*(.*?)\s*\]$/u.exec(rest);
			if (withTitle) {
				id = withTitle[1];
				title = withTitle[2];
			} else if (rest.startsWith("\"")) {
				title = rest;
				id = `subgraph${anonymousSubgraphs++}`;
			} else if (rest === "") {
				id = `subgraph${anonymousSubgraphs++}`;
				title = "";
			} else {
				id = rest.replace(/\s+/g, "_");
				title = rest;
			}
			if (title.startsWith("\"") && title.endsWith("\"") && title.length >= 2) title = title.slice(1, -1);
			if (title.startsWith("`") && title.endsWith("`") && title.length >= 2) {
				title = title.slice(1, -1);
				markdown = true;
			}
			if (chart.subgraphs.has(id)) throw new DiagramError(`Subgraph "${id}" is defined twice`, s.line, s.column);
			const sub = {
				id,
				title,
				markdown,
				parent: stack[stack.length - 1]?.id,
				classes: []
			};
			chart.subgraphs.set(id, sub);
			chart.nodes.delete(id);
			stack.push(sub);
			continue;
		}
		if (text === "end") {
			if (stack.length === 0) throw new DiagramError("\"end\" without a subgraph", s.line, s.column);
			stack.pop();
			continue;
		}
		m = /^direction\s+(\w+)$/.exec(text);
		if (m) {
			const d = DIRECTIONS$1[m[1].toUpperCase()];
			if (!d) throw new DiagramError(`"${m[1]}" is not a direction`, s.line, s.column + 10);
			const current = stack[stack.length - 1];
			if (current) current.direction = d;
			else chart.direction = d;
			continue;
		}
		m = /^classDef\s+([\w,-]+)\s+(.+)$/.exec(text);
		if (m) {
			const style = parseStyle(m[2], s.line, s.column);
			for (const name of splitIds(m[1])) chart.classDefs.set(name, style);
			continue;
		}
		m = /^class\s+(.+?)\s+([\w-]+)$/.exec(text);
		if (m) {
			pendingClasses.push({
				ids: splitIds(m[1]),
				cls: m[2],
				s
			});
			continue;
		}
		m = /^style\s+(\S+)\s+(.+)$/.exec(text);
		if (m) {
			pendingStyles.push({
				id: m[1],
				style: parseStyle(m[2], s.line, s.column),
				s
			});
			continue;
		}
		m = /^linkStyle\s+(default|[\d\s,]+?)\s+(?:interpolate\s+\w+\s*)?(.*)$/.exec(text);
		if (m) {
			const which = m[1] === "default" ? "default" : splitIds(m[1]).map(Number);
			pendingLinkStyles.push({
				which,
				style: parseStyle(m[2] ?? "", s.line, s.column),
				s
			});
			continue;
		}
		m = /^click\s+(\S+)\s+(.*)$/.exec(text);
		if (m) {
			const args = m[2];
			const href = /^(?:href\s+)?"([^"]*)"(?:\s+"([^"]*)")?(?:\s+(_blank|_self|_parent|_top))?\s*$/.exec(args);
			if (href) pendingClicks.push({
				id: m[1],
				href: href[1],
				tooltip: href[2],
				target: href[3],
				s
			});
			continue;
		}
		const cursor = new Cursor(s);
		const groups = [];
		const readGroup = () => {
			const group = [];
			for (;;) {
				const node = readNode(cursor);
				if (!node) throw cursor.error(group.length === 0 ? "Expected a node" : "Expected a node after \"&\"");
				group.push(node);
				cursor.skipSpaces();
				if (!cursor.eat("&")) break;
			}
			return group;
		};
		groups.push(readGroup());
		const tokens = [];
		for (;;) {
			cursor.skipSpaces();
			if (cursor.done) break;
			const edge = readEdge(cursor);
			if (!edge) throw cursor.error(`Unexpected "${cursor.rest()}"`, "Expected an edge such as --> or the end of the line.");
			tokens.push(edge);
			groups.push(readGroup());
		}
		const resolved = groups.map((g) => g.map((ref) => chart.subgraphs.has(ref.id) && !ref.shape ? ref.id : touch(ref).id));
		tokens.forEach((t, k) => {
			for (const from of resolved[k]) for (const to of resolved[k + 1]) chart.edges.push({
				from,
				to,
				stroke: t.stroke,
				start: t.start,
				end: t.end,
				length: t.length,
				text: t.text,
				markdown: t.markdown
			});
		});
	}
	if (stack.length > 0) throw new DiagramError(`Subgraph "${stack[stack.length - 1].id}" is not closed`, 0, 0, "Add \"end\".");
	for (const c of pendingClasses) for (const id of c.ids) {
		const target = chart.nodes.get(id) ?? chart.subgraphs.get(id);
		if (!target) throw new DiagramError(`class refers to an unknown node "${id}"`, c.s.line, c.s.column);
		target.classes.push(c.cls);
	}
	for (const st of pendingStyles) {
		const target = chart.nodes.get(st.id) ?? chart.subgraphs.get(st.id);
		if (!target) throw new DiagramError(`style refers to an unknown node "${st.id}"`, st.s.line, st.s.column);
		target.style = st.style;
	}
	for (const ls of pendingLinkStyles) {
		if (ls.which === "default") {
			for (const e of chart.edges) e.style = {
				shape: {
					...e.style?.shape,
					...ls.style.shape
				},
				text: {
					...e.style?.text,
					...ls.style.text
				}
			};
			continue;
		}
		for (const index of ls.which) {
			const e = chart.edges[index];
			if (!e) throw new DiagramError(`linkStyle refers to edge ${index}, but there are ${chart.edges.length}`, ls.s.line, ls.s.column);
			e.style = ls.style;
		}
	}
	for (const c of pendingClicks) {
		const node = chart.nodes.get(c.id);
		if (!node) throw new DiagramError(`click refers to an unknown node "${c.id}"`, c.s.line, c.s.column);
		const href = safeHref(c.href);
		if (href === null) throw new DiagramError(`The link "${c.href}" is not allowed`, c.s.line, c.s.column, "Use http(s), mailto or a relative address.");
		node.link = {
			href,
			tooltip: c.tooltip,
			target: c.target
		};
	}
	return chart;
}
// src/core/geometry.ts
/**
* Points, boxes, and the curves edges are drawn with.
*/
function distance(a, b) {
	return Math.hypot(b.x - a.x, b.y - a.y);
}
/**
* Where the segment from the centre of `box` towards `toward` leaves the box.
*/
function intersectRect(box, toward) {
	const dx = toward.x - box.x;
	const dy = toward.y - box.y;
	const w = box.width / 2;
	const h = box.height / 2;
	if (dx === 0 && dy === 0) return {
		x: box.x,
		y: box.y + h
	};
	let sx;
	let sy;
	if (Math.abs(dy) * w > Math.abs(dx) * h) {
		sy = dy < 0 ? -h : h;
		sx = sy * dx / dy;
	} else {
		sx = dx < 0 ? -w : w;
		sy = sx * dy / dx;
	}
	return {
		x: box.x + sx,
		y: box.y + sy
	};
}
function intersectEllipse(center, rx, ry, toward) {
	const dx = toward.x - center.x;
	const dy = toward.y - center.y;
	if (dx === 0 && dy === 0) return {
		x: center.x,
		y: center.y + ry
	};
	const t = 1 / Math.sqrt(dx * dx / (rx * rx) + dy * dy / (ry * ry));
	return {
		x: center.x + dx * t,
		y: center.y + dy * t
	};
}
/**
* Where the segment from `center` towards `toward` crosses a convex polygon
* given in absolute coordinates.
*/
function intersectPolygon(center, polygon, toward) {
	let best = null;
	let bestT = Infinity;
	const dx = toward.x - center.x;
	const dy = toward.y - center.y;
	for (let i = 0; i < polygon.length; i++) {
		const a = polygon[i];
		const b = polygon[(i + 1) % polygon.length];
		const ex = b.x - a.x;
		const ey = b.y - a.y;
		const denom = dx * ey - dy * ex;
		if (Math.abs(denom) < 1e-9) continue;
		const t = ((a.x - center.x) * ey - (a.y - center.y) * ex) / denom;
		const u = ((a.x - center.x) * dy - (a.y - center.y) * dx) / denom;
		if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9 && t < bestT) {
			bestT = t;
			best = {
				x: center.x + dx * t,
				y: center.y + dy * t
			};
		}
	}
	return best ?? {
		x: center.x,
		y: center.y
	};
}
/** Removes consecutive points closer than `epsilon`. */
function dedupe(points, epsilon = .5) {
	const out = [];
	for (const p of points) {
		const last = out[out.length - 1];
		if (!last || distance(last, p) > epsilon) out.push(p);
	}
	return out;
}
/**
* A smooth path through the points: a uniform B-spline ("basis", as Mermaid
* draws by default) that starts and ends exactly on the first and last point.
*/
function basisPath(points) {
	const pts = dedupe(points);
	const path = new PathBuilder();
	if (pts.length === 0) return "";
	if (pts.length === 1) return path.moveTo(pts[0].x, pts[0].y).toString();
	let x0 = 0;
	let y0 = 0;
	let x1 = 0;
	let y1 = 0;
	const bezier = (x, y) => {
		path.curveTo((2 * x0 + x1) / 3, (2 * y0 + y1) / 3, (x0 + 2 * x1) / 3, (y0 + 2 * y1) / 3, (x0 + 4 * x1 + x) / 6, (y0 + 4 * y1 + y) / 6);
	};
	let state = 0;
	for (const p of pts) {
		if (state === 0) {
			state = 1;
			path.moveTo(p.x, p.y);
		} else if (state === 1) state = 2;
		else if (state === 2) {
			state = 3;
			path.lineTo((5 * x0 + x1) / 6, (5 * y0 + y1) / 6);
			bezier(p.x, p.y);
		} else bezier(p.x, p.y);
		x0 = x1;
		x1 = p.x;
		y0 = y1;
		y1 = p.y;
	}
	if (state === 3) bezier(x1, y1);
	path.lineTo(x1, y1);
	return path.toString();
}
// src/core/shapes.ts
/**
* Node shapes: how big a shape must be to hold its label, how it is drawn,
* and where an edge pointing at its centre meets its outline.
*/
/** Shapes drawn as a figure with the label under it rather than inside. */
var FIGURES = {
	actor: 40,
	interface: 22,
	boundary: 30,
	control: 30,
	entity: 30
};
/** True for shapes whose label sits under the figure, outside its outline. */
function labelBelow(kind) {
	return FIGURES[kind] !== void 0;
}
/** Where a shape's label is centred, given the box the layout placed it in. */
function labelCentre(kind, box, labelHeight) {
	const figure = FIGURES[kind];
	if (figure === void 0) return {
		x: box.x,
		y: box.y + (kind === "person" ? 8 : 0)
	};
	return {
		x: box.x,
		y: box.y - box.height / 2 + figure + 4 + labelHeight / 2
	};
}
function polygonPoints(points) {
	return points.map((p) => `${round$2(p.x)},${round$2(p.y)}`).join(" ");
}
function round$2(n) {
	return Math.round(n * 100) / 100;
}
function abs(box, rel) {
	return rel.map((p) => ({
		x: box.x + p.x,
		y: box.y + p.y
	}));
}
/** The outline polygon relative to the centre, for polygonal shapes. */
function outline(kind, w, h) {
	const hw = w / 2;
	const hh = h / 2;
	switch (kind) {
		case "rhombus":
		case "choice": return [
			{
				x: 0,
				y: -hh
			},
			{
				x: hw,
				y: 0
			},
			{
				x: 0,
				y: hh
			},
			{
				x: -hw,
				y: 0
			}
		];
		case "hexagon": {
			const m = Math.min(h / 2, w / 4);
			return [
				{
					x: -hw + m,
					y: -hh
				},
				{
					x: hw - m,
					y: -hh
				},
				{
					x: hw,
					y: 0
				},
				{
					x: hw - m,
					y: hh
				},
				{
					x: -hw + m,
					y: hh
				},
				{
					x: -hw,
					y: 0
				}
			];
		}
		case "parallelogram": {
			const m = h / 2;
			return [
				{
					x: -hw + m,
					y: -hh
				},
				{
					x: hw,
					y: -hh
				},
				{
					x: hw - m,
					y: hh
				},
				{
					x: -hw,
					y: hh
				}
			];
		}
		case "parallelogram-alt": {
			const m = h / 2;
			return [
				{
					x: -hw,
					y: -hh
				},
				{
					x: hw - m,
					y: -hh
				},
				{
					x: hw,
					y: hh
				},
				{
					x: -hw + m,
					y: hh
				}
			];
		}
		case "trapezoid": {
			const m = h / 2;
			return [
				{
					x: -hw + m,
					y: -hh
				},
				{
					x: hw - m,
					y: -hh
				},
				{
					x: hw,
					y: hh
				},
				{
					x: -hw,
					y: hh
				}
			];
		}
		case "trapezoid-alt": {
			const m = h / 2;
			return [
				{
					x: -hw,
					y: -hh
				},
				{
					x: hw,
					y: -hh
				},
				{
					x: hw - m,
					y: hh
				},
				{
					x: -hw + m,
					y: hh
				}
			];
		}
		case "asymmetric": {
			const m = h / 2;
			return [
				{
					x: -hw,
					y: -hh
				},
				{
					x: hw,
					y: -hh
				},
				{
					x: hw,
					y: hh
				},
				{
					x: -hw,
					y: hh
				},
				{
					x: -hw + m,
					y: 0
				}
			];
		}
		default: return null;
	}
}
/** The size a shape needs around a label of the given size. */
function shapeSize$1(kind, labelWidth, labelHeight) {
	const w = labelWidth + 32;
	const h = labelHeight + 18;
	const figure = FIGURES[kind];
	if (figure !== void 0) return {
		width: Math.max(labelWidth + 8, figure + 16),
		height: figure + 4 + labelHeight
	};
	switch (kind) {
		case "usecase": return {
			width: Math.max(labelWidth * 1.42 + 20, 80),
			height: Math.max(labelHeight * 1.42 + 14, 40)
		};
		case "component": return {
			width: w + 22,
			height: Math.max(h, 40)
		};
		case "node": return {
			width: w + 10,
			height: h + 10
		};
		case "cloud": return {
			width: w + 34,
			height: h + 26
		};
		case "folder": return {
			width: Math.max(w, 60),
			height: h + 10
		};
		case "frame": return {
			width: w,
			height: h + 18
		};
		case "artifact":
		case "note":
		case "file": return {
			width: w + 12,
			height: h
		};
		case "queue": return {
			width: w + 24,
			height: h
		};
		case "storage": return {
			width: w + h / 2,
			height: h
		};
		case "stack": return {
			width: w,
			height: h + 8
		};
		case "person": return {
			width: Math.max(w, 60),
			height: h + 18
		};
		case "collections": return {
			width: w + 6,
			height: h + 6
		};
		case "text": return {
			width: labelWidth + 8,
			height: labelHeight + 4
		};
		case "start": return {
			width: 14,
			height: 14
		};
		case "end": return {
			width: 18,
			height: 18
		};
		case "fork": return {
			width: 70,
			height: 8
		};
		case "choice": return {
			width: 28,
			height: 28
		};
		case "circle": {
			const d = Math.max(labelWidth, labelHeight) + 18;
			return {
				width: d,
				height: d
			};
		}
		case "doublecircle": {
			const d = Math.max(labelWidth, labelHeight) + 18 + 10;
			return {
				width: d,
				height: d
			};
		}
		case "rhombus": {
			const s = labelWidth + labelHeight + 18;
			return {
				width: Math.max(s, 40),
				height: Math.max(s * .75, 40)
			};
		}
		case "hexagon": return {
			width: w + h / 2,
			height: h
		};
		case "parallelogram":
		case "parallelogram-alt":
		case "trapezoid":
		case "trapezoid-alt": return {
			width: w + h / 2,
			height: h
		};
		case "asymmetric": return {
			width: w + h / 4,
			height: h
		};
		case "stadium": return {
			width: w + h / 2,
			height: h
		};
		case "subroutine": return {
			width: w + 16,
			height: h
		};
		case "cylinder": return {
			width: w,
			height: h + 16
		};
		default: return {
			width: w,
			height: h
		};
	}
}
/** Draws the shape centred in `box`. `className` goes on the outline element(s). */
function drawShape(kind, box, options = {}) {
	const cls = options.className ?? "dg-shape";
	const style = options.style;
	const { x, y, width: w, height: h } = box;
	const left = x - w / 2;
	const top = y - h / 2;
	const poly = outline(kind, w, h);
	if (poly) return el("polygon", {
		class: cls,
		style,
		points: polygonPoints(abs(box, poly))
	});
	switch (kind) {
		case "round": return el("rect", {
			class: cls,
			style,
			x: left,
			y: top,
			width: w,
			height: h,
			rx: 6,
			ry: 6
		});
		case "stadium": return el("rect", {
			class: cls,
			style,
			x: left,
			y: top,
			width: w,
			height: h,
			rx: h / 2,
			ry: h / 2
		});
		case "circle": return el("circle", {
			class: cls,
			style,
			cx: x,
			cy: y,
			r: w / 2
		});
		case "doublecircle": return el("g", {}, [el("circle", {
			class: cls,
			style,
			cx: x,
			cy: y,
			r: w / 2
		}), el("circle", {
			class: cls,
			style,
			cx: x,
			cy: y,
			r: w / 2 - 5
		})]);
		case "subroutine": return el("g", {}, [
			el("rect", {
				class: cls,
				style,
				x: left,
				y: top,
				width: w,
				height: h
			}),
			el("line", {
				class: cls,
				style,
				x1: left + 8,
				y1: top,
				x2: left + 8,
				y2: top + h
			}),
			el("line", {
				class: cls,
				style,
				x1: left + w - 8,
				y1: top,
				x2: left + w - 8,
				y2: top + h
			})
		]);
		case "cylinder": {
			const ry = 8;
			const rx = w / 2;
			const body = new PathBuilder().moveTo(left, top + ry).arcTo(rx, ry, 0, false, false, left + w, top + ry).lineTo(left + w, top + h - ry).arcTo(rx, ry, 0, false, true, left, top + h - ry).close();
			const lid = new PathBuilder().moveTo(left, top + ry).arcTo(rx, ry, 0, false, true, left + w, top + ry);
			return el("g", {}, [el("path", {
				class: cls,
				style,
				d: body.toString()
			}), el("path", {
				class: cls,
				style,
				d: lid.toString(),
				"fill-opacity": 0
			})]);
		}
		case "start": return el("circle", {
			class: "dg-state-start",
			cx: x,
			cy: y,
			r: w / 2
		});
		case "end": return el("g", {}, [el("circle", {
			class: "dg-state-end-ring",
			cx: x,
			cy: y,
			r: w / 2
		}), el("circle", {
			class: "dg-state-start",
			cx: x,
			cy: y,
			r: w / 2 - 4
		})]);
		case "fork": return el("rect", {
			class: "dg-state-start",
			x: left,
			y: top,
			width: w,
			height: h,
			rx: 2
		});
		default: return drawElement(kind, box, cls, style) ?? el("rect", {
			class: cls,
			style,
			x: left,
			y: top,
			width: w,
			height: h
		});
	}
}
/** The UML and infrastructure elements; null for a plain rectangle. */
function drawElement(kind, box, cls, style) {
	const { x, y, width: w, height: h } = box;
	const left = x - w / 2;
	const top = y - h / 2;
	const right = left + w;
	const bottom = top + h;
	const line = `${cls} dg-shape-line`;
	switch (kind) {
		case "actor": {
			const cx = x;
			const head = 7;
			const neck = top + 14 + 2;
			const hips = neck + 13;
			const feet = top + 38;
			return el("g", {}, [el("circle", {
				class: cls,
				style,
				cx,
				cy: top + head + 2,
				r: head
			}), el("path", {
				class: line,
				style,
				d: new PathBuilder().moveTo(cx, neck).lineTo(cx, hips).moveTo(cx - 12, neck + 5).lineTo(cx + 12, neck + 5).moveTo(cx, hips).lineTo(cx - 10, feet).moveTo(cx, hips).lineTo(cx + 10, feet).toString()
			})]);
		}
		case "interface": return el("circle", {
			class: cls,
			style,
			cx: x,
			cy: top + 11,
			r: 10
		});
		case "boundary": return el("g", {}, [el("path", {
			class: line,
			style,
			d: new PathBuilder().moveTo(x - 17, top + 3).lineTo(x - 17, top + 27).moveTo(x - 17, top + 15).lineTo(x - 8, top + 15).toString()
		}), el("circle", {
			class: cls,
			style,
			cx: x + 4,
			cy: top + 15,
			r: 12
		})]);
		case "control": return el("g", {}, [el("circle", {
			class: cls,
			style,
			cx: x,
			cy: top + 17,
			r: 12
		}), el("path", {
			class: line,
			style,
			d: new PathBuilder().moveTo(x + 5, top + 1).lineTo(x - 1, top + 5).lineTo(x + 5, top + 9).toString()
		})]);
		case "entity": return el("g", {}, [el("circle", {
			class: cls,
			style,
			cx: x,
			cy: top + 13,
			r: 12
		}), el("line", {
			class: line,
			style,
			x1: x - 12,
			y1: top + 28,
			x2: x + 12,
			y2: top + 28
		})]);
		case "usecase": return el("ellipse", {
			class: cls,
			style,
			cx: x,
			cy: y,
			rx: w / 2,
			ry: h / 2
		});
		case "component": return el("g", {}, [
			el("rect", {
				class: cls,
				style,
				x: left,
				y: top,
				width: w,
				height: h,
				rx: 2
			}),
			el("rect", {
				class: cls,
				style,
				x: right - 20,
				y: top + 6,
				width: 12,
				height: 15,
				rx: 1
			}),
			el("rect", {
				class: cls,
				style,
				x: right - 23,
				y: top + 9,
				width: 6,
				height: 3
			}),
			el("rect", {
				class: cls,
				style,
				x: right - 23,
				y: top + 15,
				width: 6,
				height: 3
			})
		]);
		case "node": {
			const d = 10;
			return el("g", {}, [el("path", {
				class: cls,
				style,
				d: new PathBuilder().moveTo(left, top + d).lineTo(left + d, top).lineTo(right, top).lineTo(right, bottom - d).lineTo(right - d, bottom).lineTo(left, bottom).close().toString()
			}), el("path", {
				class: line,
				style,
				d: new PathBuilder().moveTo(left, top + d).lineTo(right - d, top + d).lineTo(right, top).moveTo(right - d, top + d).lineTo(right - d, bottom).toString()
			})]);
		}
		case "cloud": {
			const p = new PathBuilder().moveTo(left + w * .2, bottom - h * .1);
			p.arcTo(w * .12, h * .18, 0, false, true, left + w * .05, top + h * .55);
			p.arcTo(w * .14, h * .22, 0, false, true, left + w * .25, top + h * .15);
			p.arcTo(w * .18, h * .22, 0, false, true, left + w * .6, top + h * .1);
			p.arcTo(w * .16, h * .22, 0, false, true, right - w * .05, top + h * .45);
			p.arcTo(w * .13, h * .2, 0, false, true, right - w * .2, bottom - h * .1);
			p.close();
			return el("path", {
				class: cls,
				style,
				d: p.toString()
			});
		}
		case "folder": return el("path", {
			class: cls,
			style,
			d: new PathBuilder().moveTo(left, top + 10).lineTo(left, bottom).lineTo(right, bottom).lineTo(right, top + 10).lineTo(left + Math.min(w * .4, 60) + 6, top + 10).lineTo(left + Math.min(w * .4, 60), top).lineTo(left, top).close().toString()
		});
		case "frame": return el("g", {}, [el("rect", {
			class: cls,
			style,
			x: left,
			y: top,
			width: w,
			height: h
		}), el("path", {
			class: line,
			style,
			d: new PathBuilder().moveTo(left, top + 14).lineTo(left + 26, top + 14).lineTo(left + 32, top + 8).lineTo(left + 32, top).toString()
		})]);
		case "artifact":
		case "file":
		case "note": {
			const f = 10;
			return el("g", {}, [el("path", {
				class: cls,
				style,
				d: new PathBuilder().moveTo(left, top).lineTo(right - f, top).lineTo(right, top + f).lineTo(right, bottom).lineTo(left, bottom).close().toString()
			}), el("path", {
				class: line,
				style,
				d: new PathBuilder().moveTo(right - f, top).lineTo(right - f, top + f).lineTo(right, top + f).toString()
			})]);
		}
		case "queue": {
			const rx = 8;
			return el("g", {}, [el("path", {
				class: cls,
				style,
				d: new PathBuilder().moveTo(left + rx, top).lineTo(right - rx, top).arcTo(rx, h / 2, 0, false, true, right - rx, bottom).lineTo(left + rx, bottom).arcTo(rx, h / 2, 0, false, true, left + rx, top).close().toString()
			}), el("path", {
				class: line,
				style,
				d: new PathBuilder().moveTo(right - rx, top).arcTo(rx, h / 2, 0, false, false, right - rx, bottom).toString()
			})]);
		}
		case "storage": return el("rect", {
			class: cls,
			style,
			x: left,
			y: top,
			width: w,
			height: h,
			rx: h / 2,
			ry: h / 2
		});
		case "stack": return el("g", {}, [el("rect", {
			class: cls,
			style,
			x: left,
			y: top + 8,
			width: w,
			height: h - 8
		}), el("path", {
			class: line,
			style,
			d: new PathBuilder().moveTo(left + 4, top + 8).lineTo(left + 4, top + 4).lineTo(right - 4, top + 4).lineTo(right - 4, top + 8).moveTo(left + 8, top + 4).lineTo(left + 8, top).lineTo(right - 8, top).lineTo(right - 8, top + 4).toString()
		})]);
		case "person": return el("g", {}, [el("rect", {
			class: cls,
			style,
			x: left,
			y: top + 16,
			width: w,
			height: h - 16,
			rx: 10
		}), el("circle", {
			class: cls,
			style,
			cx: x,
			cy: top + 9,
			r: 9
		})]);
		case "collections": return el("g", {}, [el("rect", {
			class: cls,
			style,
			x: left + 6,
			y: top,
			width: w - 6,
			height: h - 6
		}), el("rect", {
			class: cls,
			style,
			x: left,
			y: top + 6,
			width: w - 6,
			height: h - 6
		})]);
		case "text": return el("g", {});
		default: return null;
	}
}
/** Where a line from the shape's centre towards `toward` crosses its outline. */
function intersectShape(kind, box, toward) {
	const poly = outline(kind, box.width, box.height);
	if (poly) return intersectPolygon(box, abs(box, poly), toward);
	switch (kind) {
		case "circle":
		case "doublecircle":
		case "start":
		case "end":
		case "usecase": return intersectEllipse(box, box.width / 2, box.height / 2, toward);
		default: return intersectRect(box, toward);
	}
}
// src/layout/layered/graph.ts
var Graph = class {
	constructor() {
		this.nodes = /* @__PURE__ */ new Map();
		this.edges = [];
		this.outMap = /* @__PURE__ */ new Map();
		this.inMap = /* @__PURE__ */ new Map();
	}
	addNode(node) {
		const full = {
			...node,
			rank: 0,
			order: 0,
			x: 0,
			y: 0
		};
		this.nodes.set(full.id, full);
		this.outMap.set(full.id, []);
		this.inMap.set(full.id, []);
		return full;
	}
	node(id) {
		const n = this.nodes.get(id);
		if (!n) throw new Error(`Unknown node ${id}`);
		return n;
	}
	addEdge(edge) {
		this.edges.push(edge);
		this.outMap.get(edge.v).push(edge);
		this.inMap.get(edge.w).push(edge);
		return edge;
	}
	removeEdge(edge) {
		const remove = (list) => {
			const i = list.indexOf(edge);
			if (i >= 0) list.splice(i, 1);
		};
		remove(this.edges);
		remove(this.outMap.get(edge.v));
		remove(this.inMap.get(edge.w));
	}
	out(id) {
		return this.outMap.get(id) ?? [];
	}
	in(id) {
		return this.inMap.get(id) ?? [];
	}
	/** Re-indexes after edges were mutated in place (reversed). */
	reindex() {
		for (const id of this.nodes.keys()) {
			this.outMap.set(id, []);
			this.inMap.set(id, []);
		}
		for (const e of this.edges) {
			this.outMap.get(e.v).push(e);
			this.inMap.get(e.w).push(e);
		}
	}
};
// src/layout/layered/order.ts
/** The clusters containing a node, outermost first. */
function chain(cluster, parents) {
	const out = [];
	let c = cluster;
	while (c) {
		out.unshift(c);
		c = parents.get(c) ?? null;
	}
	return out;
}
function buildLayers(g) {
	const layers = [];
	for (const n of g.nodes.values()) (layers[n.rank] ??= []).push(n);
	for (let i = 0; i < layers.length; i++) layers[i] ??= [];
	return layers;
}
/** Initial order: depth-first from the top, so connected nodes start close. */
function initialOrder(g, layers) {
	const visited = /* @__PURE__ */ new Set();
	const next = layers.map(() => 0);
	const ordered = [...g.nodes.values()].sort((a, b) => a.rank - b.rank);
	for (const start of ordered) {
		if (visited.has(start.id)) continue;
		const stack = [start];
		while (stack.length > 0) {
			const n = stack.pop();
			if (visited.has(n.id)) continue;
			visited.add(n.id);
			n.order = next[n.rank]++;
			const succ = g.out(n.id).map((e) => g.node(e.w));
			for (let i = succ.length - 1; i >= 0; i--) if (!visited.has(succ[i].id)) stack.push(succ[i]);
		}
	}
	for (const layer of layers) layer.sort((a, b) => a.order - b.order);
}
/**
* Sorts one layer by `key`, keeping clusters contiguous and sibling clusters
* in their canonical order. Ties keep their current order, or are reversed
* with `biasRight`.
*/
function sortLayer(layer, key, parents, canonical, biasRight = false) {
	const root = {
		cluster: null,
		nodes: [],
		children: /* @__PURE__ */ new Map(),
		items: []
	};
	for (const n of layer) {
		let group = root;
		for (const c of chain(n.cluster, parents)) {
			let child = group.children.get(c);
			if (!child) {
				child = {
					cluster: c,
					nodes: [],
					children: /* @__PURE__ */ new Map(),
					items: []
				};
				group.children.set(c, child);
				group.items.push(c);
			}
			group = child;
		}
		group.nodes.push(n);
		group.items.push(n);
	}
	const groupKey = /* @__PURE__ */ new Map();
	const keyOf = (group) => {
		const cached = groupKey.get(group);
		if (cached !== void 0) return cached;
		let sum = 0;
		let count = 0;
		const walk = (g) => {
			for (const n of g.nodes) {
				sum += key.get(n.id);
				count++;
			}
			for (const c of g.children.values()) walk(c);
		};
		walk(group);
		const value = count > 0 ? sum / count : 0;
		groupKey.set(group, value);
		return value;
	};
	const flatten = (group) => {
		const indexed = group.items.map((item, index) => ({
			item,
			index,
			k: typeof item === "string" ? keyOf(group.children.get(item)) : key.get(item.id)
		}));
		indexed.sort((a, b) => a.k - b.k || (biasRight ? b.index - a.index : a.index - b.index));
		const slots = indexed.flatMap((entry, i) => typeof entry.item === "string" ? [i] : []);
		const clusters = slots.map((i) => indexed[i].item).sort((a, b) => (canonical.get(a) ?? 0) - (canonical.get(b) ?? 0));
		slots.forEach((slot, i) => {
			indexed[slot].item = clusters[i];
		});
		const out = [];
		for (const entry of indexed) if (typeof entry.item === "string") out.push(...flatten(group.children.get(entry.item)));
		else out.push(entry.item);
		return out;
	};
	return flatten(root);
}
/** Crossings between two adjacent layers (Barth, Jünger and Mutzel's accumulator tree). */
function crossingsBetween(g, upper, lower) {
	const pos = new Map(lower.map((n, i) => [n.id, i]));
	const targets = [];
	upper.forEach((n, ui) => {
		for (const e of g.out(n.id)) {
			const l = pos.get(e.w);
			if (l !== void 0) targets.push({
				u: ui,
				l,
				w: e.weight || 1
			});
		}
	});
	targets.sort((a, b) => a.u - b.u || a.l - b.l);
	let first = 1;
	while (first < lower.length) first <<= 1;
	const tree = new Array(2 * first - 1).fill(0);
	first -= 1;
	let crossings = 0;
	for (const t of targets) {
		let index = t.l + first;
		tree[index] += t.w;
		let weightSum = 0;
		while (index > 0) {
			if (index % 2) weightSum += tree[index + 1];
			index = index - 1 >> 1;
			tree[index] += t.w;
		}
		crossings += t.w * weightSum;
	}
	return crossings;
}
/**
* Edges that pass through a cluster they do not belong to: from the left of
* its block in one rank to the right of it in the next, or back. Counted as
* crossings, since that is what the reader sees — a line across a frame.
*/
function frameCrossingsBetween(g, upper, lower, parents) {
	const ranges = (layer) => {
		const out = /* @__PURE__ */ new Map();
		layer.forEach((n, i) => {
			for (const c of chain(n.cluster, parents)) {
				const r = out.get(c);
				if (r) r.to = i;
				else out.set(c, {
					from: i,
					to: i
				});
			}
		});
		return out;
	};
	const up = ranges(upper);
	const down = ranges(lower);
	if (up.size === 0 || down.size === 0) return 0;
	const pos = new Map(lower.map((n, i) => [n.id, i]));
	let count = 0;
	upper.forEach((n, ui) => {
		for (const e of g.out(n.id)) {
			const li = pos.get(e.w);
			if (li === void 0) continue;
			for (const [c, a] of up) {
				const b = down.get(c);
				if (!b) continue;
				if (ui < a.from && li > b.to || ui > a.to && li < b.from) count += 2;
			}
		}
	});
	return count;
}
function totalCrossings(g, layers, parents = /* @__PURE__ */ new Map()) {
	let total = 0;
	for (let i = 0; i + 1 < layers.length; i++) {
		total += crossingsBetween(g, layers[i], layers[i + 1]);
		if (parents.size > 0) total += frameCrossingsBetween(g, layers[i], layers[i + 1], parents);
	}
	return total;
}
function canonicalClusterOrder(layers, parents) {
	const sum = /* @__PURE__ */ new Map();
	const count = /* @__PURE__ */ new Map();
	for (const layer of layers) layer.forEach((n, i) => {
		const relative = layer.length > 1 ? i / (layer.length - 1) : .5;
		for (const c of chain(n.cluster, parents)) {
			sum.set(c, (sum.get(c) ?? 0) + relative);
			count.set(c, (count.get(c) ?? 0) + 1);
		}
	});
	const out = /* @__PURE__ */ new Map();
	for (const [c, s] of sum) out.set(c, s / count.get(c));
	return out;
}
/**
* Transpose: swaps neighbours in a layer while that removes crossings with
* the layers above and below. The barycenter sweeps settle in local minima
* a single swap gets out of — typically a node with one edge that ties with
* a node pulled two ways. Only nodes in the same cluster are swapped, so
* clusters stay contiguous.
*/
function transpose(g, layers) {
	const pairs = (us, vs) => {
		let c = 0;
		for (const a of us) for (const b of vs) if (a.order > b.order) c += a.w * b.w;
		return c;
	};
	const ends = (n) => ({
		up: g.in(n.id).map((e) => ({
			order: g.node(e.v).order,
			w: e.weight || 1
		})),
		down: g.out(n.id).map((e) => ({
			order: g.node(e.w).order,
			w: e.weight || 1
		}))
	});
	const cost = (u, v) => pairs(u.up, v.up) + pairs(u.down, v.down);
	for (let round = 0; round < 8; round++) {
		let improved = false;
		for (const layer of layers) {
			if (layer.length < 2) continue;
			for (let j = 0; j + 1 < layer.length; j++) {
				const a = layer[j];
				const b = layer[j + 1];
				if (a.cluster !== b.cluster) continue;
				const ea = ends(a);
				const eb = ends(b);
				if (cost(eb, ea) < cost(ea, eb)) {
					layer[j] = b;
					layer[j + 1] = a;
					improved = true;
				}
			}
			layer.forEach((n, k) => n.order = k);
		}
		if (!improved) break;
	}
}
/**
* Orders every layer in place and sets `node.order`.
* Returns the layers, each in its final order. With `refine`, every sweep
* is followed by a transpose pass.
*/
function order(g, parents, iterations = 24, refine = false) {
	const layers = buildLayers(g);
	initialOrder(g, layers);
	let canonical = canonicalClusterOrder(layers, parents);
	for (let i = 0; i < layers.length; i++) {
		const key = new Map(layers[i].map((n, j) => [n.id, j]));
		layers[i] = sortLayer(layers[i], key, parents, canonical);
	}
	const assign = (ls) => ls.forEach((layer) => layer.forEach((n, i) => n.order = i));
	assign(layers);
	if (refine) transpose(g, layers);
	let best = layers.map((l) => l.slice());
	let bestCrossings = totalCrossings(g, layers, parents);
	let sinceImprovement = 0;
	for (let it = 0; it < iterations && bestCrossings > 0 && sinceImprovement < 4; it++) {
		const down = it % 2 === 0;
		const biasRight = refine && it % 4 >= 2;
		const range = down ? Array.from({ length: layers.length - 1 }, (_, i) => i + 1) : Array.from({ length: layers.length - 1 }, (_, i) => layers.length - 2 - i);
		const fixed = down ? 0 : layers.length - 1;
		const identity = new Map(layers[fixed].map((n, j) => [n.id, j]));
		layers[fixed] = sortLayer(layers[fixed], identity, parents, canonical);
		layers[fixed].forEach((n, j) => n.order = j);
		for (const i of range) {
			const layer = layers[i];
			const key = /* @__PURE__ */ new Map();
			for (const n of layer) {
				const neighbours = down ? g.in(n.id).map((e) => ({
					order: g.node(e.v).order,
					w: e.weight || 1
				})) : g.out(n.id).map((e) => ({
					order: g.node(e.w).order,
					w: e.weight || 1
				}));
				if (neighbours.length === 0) key.set(n.id, n.order);
				else {
					let s = 0;
					let ws = 0;
					for (const nb of neighbours) {
						s += nb.order * nb.w;
						ws += nb.w;
					}
					key.set(n.id, s / ws);
				}
			}
			layers[i] = sortLayer(layer, key, parents, canonical, biasRight);
			layers[i].forEach((n, j) => n.order = j);
		}
		if (refine) transpose(g, layers);
		canonical = canonicalClusterOrder(layers, parents);
		const crossings = totalCrossings(g, layers, parents);
		if (crossings < bestCrossings) {
			bestCrossings = crossings;
			best = layers.map((l) => l.slice());
			sinceImprovement = 0;
		} else sinceImprovement++;
	}
	assign(best);
	return best;
}
// src/layout/layered/position.ts
function isDummy(n) {
	return n.dummy === "edge" || n.dummy === "label" || n.dummy === "spine";
}
function separation(a, b, s) {
	const gap = isDummy(a) && isDummy(b) ? s.edgeSep : isDummy(a) || isDummy(b) ? (s.nodeSep + s.edgeSep) / 2 : s.nodeSep;
	return a.width / 2 + gap + b.width / 2;
}
function packLeft(layer, s) {
	let x = 0;
	layer.forEach((n, i) => {
		x = i === 0 ? n.width / 2 : x + separation(layer[i - 1], n, s);
		n.x = x;
	});
}
function median(values) {
	const sorted = values.slice().sort((a, b) => a - b);
	const mid = sorted.length >> 1;
	return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
/**
* One rank of the priority method: nodes move towards `desired` in order of
* priority; a node may push lower-priority neighbours along, never higher.
*/
function placeLayer(layer, desired, priority, s) {
	const fixed = new Array(layer.length).fill(false);
	const order = layer.map((_, i) => i).sort((a, b) => priority.get(layer[b].id) - priority.get(layer[a].id) || a - b);
	for (const i of order) {
		const node = layer[i];
		const target = desired.get(node.id);
		if (target === void 0) {
			fixed[i] = true;
			continue;
		}
		if (target > node.x) {
			let limit = Infinity;
			let span = 0;
			for (let j = i + 1; j < layer.length; j++) {
				span += separation(layer[j - 1], layer[j], s);
				if (fixed[j]) {
					limit = layer[j].x - span;
					break;
				}
			}
			const x = Math.min(target, limit);
			if (x > node.x) {
				node.x = x;
				for (let j = i + 1; j < layer.length; j++) {
					const min = layer[j - 1].x + separation(layer[j - 1], layer[j], s);
					if (layer[j].x >= min) break;
					layer[j].x = min;
				}
			}
		} else if (target < node.x) {
			let limit = -Infinity;
			let span = 0;
			for (let j = i - 1; j >= 0; j--) {
				span += separation(layer[j], layer[j + 1], s);
				if (fixed[j]) {
					limit = layer[j].x + span;
					break;
				}
			}
			const x = Math.max(target, limit);
			if (x < node.x) {
				node.x = x;
				for (let j = i - 1; j >= 0; j--) {
					const max = layer[j + 1].x - separation(layer[j], layer[j + 1], s);
					if (layer[j].x <= max) break;
					layer[j].x = max;
				}
			}
		}
		fixed[i] = true;
	}
}
function priorityX(g, layers, s, rounds = 4) {
	for (const layer of layers) packLeft(layer, s);
	const sweep = (down) => {
		const indices = down ? Array.from({ length: layers.length - 1 }, (_, i) => i + 1) : Array.from({ length: layers.length - 1 }, (_, i) => layers.length - 2 - i);
		for (const i of indices) {
			const layer = layers[i];
			const desired = /* @__PURE__ */ new Map();
			const priority = /* @__PURE__ */ new Map();
			for (const n of layer) {
				const neighbours = down ? g.in(n.id).map((e) => g.node(e.v)) : g.out(n.id).map((e) => g.node(e.w));
				if (neighbours.length > 0) desired.set(n.id, median(neighbours.map((m) => m.x)));
				const p = isDummy(n) && neighbours.some(isDummy) ? 1e6 : neighbours.length;
				priority.set(n.id, p);
			}
			placeLayer(layer, desired, priority, s);
		}
	};
	for (let r = 0; r < rounds; r++) {
		sweep(true);
		sweep(false);
	}
	for (let i = 0; i < layers.length; i++) {
		const layer = layers[i];
		const desired = /* @__PURE__ */ new Map();
		const priority = /* @__PURE__ */ new Map();
		for (const n of layer) {
			const neighbours = [...g.in(n.id).map((e) => g.node(e.v)), ...g.out(n.id).map((e) => g.node(e.w))];
			if (neighbours.length > 0) desired.set(n.id, median(neighbours.map((m) => m.x)));
			priority.set(n.id, isDummy(n) ? 1e6 : neighbours.length);
		}
		placeLayer(layer, desired, priority, s);
	}
}
/**
* Assigns x and y to every node.
*/
function position(g, layers, parents, s) {
	priorityX(g, layers, s);
	compactClusters(g, layers, parents, s);
	let min = Infinity;
	for (const n of g.nodes.values()) min = Math.min(min, n.x - n.width / 2);
	if (Number.isFinite(min)) for (const n of g.nodes.values()) n.x -= min;
	let y = 0;
	layers.forEach((layer, i) => {
		let h = 0;
		for (const n of layer) h = Math.max(h, n.height);
		if (i > 0) y += s.rankSep / 2;
		for (const n of layer) n.y = y + h / 2;
		y += h;
	});
}
/** Members of every cluster (all descendants), and the root's under null. */
function membership(g, parents) {
	const members = /* @__PURE__ */ new Map();
	for (const n of g.nodes.values()) {
		let c = n.cluster;
		for (;;) {
			const list = members.get(c) ?? [];
			list.push(n);
			members.set(c, list);
			if (c === null) break;
			c = parents.get(c) ?? null;
		}
	}
	return members;
}
function childClusters(parents) {
	const children = /* @__PURE__ */ new Map();
	for (const [c, p] of parents) {
		const list = children.get(p) ?? [];
		list.push(c);
		children.set(p, list);
	}
	return children;
}
/**
* The horizontal frame of every cluster from the current node positions:
* its direct nodes and its child frames, plus padding.
*/
function clusterFrames(g, parents, padding, frameLeft) {
	const children = childClusters(parents);
	const direct = /* @__PURE__ */ new Map();
	for (const n of g.nodes.values()) {
		if (n.cluster === null) continue;
		const list = direct.get(n.cluster) ?? [];
		list.push(n);
		direct.set(n.cluster, list);
	}
	const frames = /* @__PURE__ */ new Map();
	const visit = (c) => {
		const cached = frames.get(c);
		if (cached) return cached;
		let left = Infinity;
		let right = -Infinity;
		for (const n of direct.get(c) ?? []) {
			left = Math.min(left, n.x - n.width / 2);
			right = Math.max(right, n.x + n.width / 2);
		}
		for (const child of children.get(c) ?? []) {
			const f = visit(child);
			left = Math.min(left, f.left);
			right = Math.max(right, f.right);
		}
		if (!Number.isFinite(left)) {
			left = 0;
			right = 0;
		}
		const frame = {
			left: left - padding - (frameLeft?.get(c) ?? 0),
			right: right + padding
		};
		frames.set(c, frame);
		return frame;
	};
	for (const c of parents.keys()) visit(c);
	return frames;
}
/**
* Pushes clusters apart as rigid blocks, bottom-up: a cluster's content is
* settled first, then the cluster is a single unit to its parent. In every
* rank, consecutive units must not overlap; units only ever move right, so
* the separation established before is kept.
*/
function compactClusters(g, layers, parents, s) {
	if (parents.size === 0) return;
	const children = childClusters(parents);
	const members = membership(g, parents);
	const unitOf = (n, level) => {
		let c = n.cluster;
		let prev = null;
		while (c !== level) {
			if (c === null) return null;
			prev = c;
			c = parents.get(c) ?? null;
		}
		return prev ?? n.id;
	};
	const compact = (level) => {
		for (const child of children.get(level) ?? []) compact(child);
		const frames = clusterFrames(g, parents, s.clusterPadding, s.frameLeft);
		const units = /* @__PURE__ */ new Map();
		for (const n of members.get(level) ?? []) {
			const id = unitOf(n, level);
			if (id === null || units.has(id)) continue;
			if (id === n.id) units.set(id, {
				cluster: false,
				left: n.x - n.width / 2,
				right: n.x + n.width / 2,
				dummy: isDummy(n)
			});
			else {
				const f = frames.get(id);
				units.set(id, {
					cluster: true,
					left: f.left,
					right: f.right,
					dummy: false
				});
			}
		}
		const edges = /* @__PURE__ */ new Map();
		const indegree = new Map([...units.keys()].map((id) => [id, 0]));
		for (const layer of layers) {
			let prev = null;
			for (const n of layer) {
				const id = unitOf(n, level);
				if (id === null || id === prev) continue;
				if (prev !== null) {
					const a = units.get(prev);
					const b = units.get(id);
					const gap = a.dummy && b.dummy ? s.edgeSep : a.dummy || b.dummy ? (s.nodeSep + s.edgeSep) / 2 : s.nodeSep;
					const out = edges.get(prev) ?? /* @__PURE__ */ new Map();
					if (!out.has(id)) indegree.set(id, indegree.get(id) + 1);
					out.set(id, Math.max(out.get(id) ?? -Infinity, a.right - a.left + gap));
					edges.set(prev, out);
				}
				prev = id;
			}
		}
		const left = new Map([...units].map(([id, u]) => [id, u.left]));
		const queue = [...units.keys()].filter((id) => indegree.get(id) === 0);
		while (queue.length > 0) {
			const id = queue.shift();
			for (const [to, dist] of edges.get(id) ?? []) {
				left.set(to, Math.max(left.get(to), left.get(id) + dist));
				indegree.set(to, indegree.get(to) - 1);
				if (indegree.get(to) === 0) queue.push(to);
			}
		}
		for (const [id, u] of units) {
			const dx = left.get(id) - u.left;
			if (dx === 0) continue;
			if (u.cluster) for (const m of members.get(id) ?? []) m.x += dx;
			else g.node(id).x += dx;
		}
	};
	compact(null);
}
// src/layout/layered/rank.ts
/**
* Turns around the edges that close cycles, found by depth-first search in
* insertion order — so the edge reversed is the one the author wrote last in
* the loop, which is usually the "back" edge they meant.
*/
function removeCycles(g) {
	const state = /* @__PURE__ */ new Map();
	const reverse = [];
	for (const start of g.nodes.keys()) {
		if (state.get(start)) continue;
		const stack = [{
			id: start,
			i: 0
		}];
		state.set(start, 1);
		while (stack.length > 0) {
			const top = stack[stack.length - 1];
			const out = g.out(top.id);
			if (top.i < out.length) {
				const e = out[top.i++];
				const s = state.get(e.w) ?? 0;
				if (s === 1) reverse.push(e);
				else if (s === 0) {
					state.set(e.w, 1);
					stack.push({
						id: e.w,
						i: 0
					});
				}
			} else {
				state.set(top.id, 2);
				stack.pop();
			}
		}
	}
	for (const e of reverse) {
		const v = e.v;
		e.v = e.w;
		e.w = v;
		e.reversed = !e.reversed;
	}
	if (reverse.length > 0) g.reindex();
}
/** A simple graph for ranking: parallel edges merged, as network simplex expects. */
function simplify$1(g, ids) {
	const inside = new Set(ids);
	const merged = /* @__PURE__ */ new Map();
	for (const e of g.edges) {
		if (!inside.has(e.v) || e.v === e.w) continue;
		const key = `${e.v}\u0000${e.w}`;
		const existing = merged.get(key);
		if (existing) {
			existing.weight += e.weight;
			existing.minlen = Math.max(existing.minlen, e.minlen);
		} else merged.set(key, {
			v: e.v,
			w: e.w,
			minlen: e.minlen,
			weight: e.weight
		});
	}
	return {
		nodes: [...ids],
		edges: [...merged.values()]
	};
}
/** Weakly connected components, each in insertion order. */
function components(g) {
	const seen = /* @__PURE__ */ new Set();
	const out = [];
	for (const start of g.nodes.keys()) {
		if (seen.has(start)) continue;
		const comp = [];
		const queue = [start];
		seen.add(start);
		while (queue.length > 0) {
			const id = queue.shift();
			comp.push(id);
			for (const e of [...g.out(id), ...g.in(id)]) {
				const other = e.v === id ? e.w : e.v;
				if (!seen.has(other)) {
					seen.add(other);
					queue.push(other);
				}
			}
		}
		out.push(comp);
	}
	return out;
}
/**
* Network simplex leaves ties: a node whose incoming weight equals its
* outgoing weight costs the same anywhere between its neighbours, and the
* initial ranking puts it as low as it can go — far from where it is drawn
* from. Moving such a node up never makes the total longer (it shortens the
* incoming edges at least as much as it lengthens the outgoing ones), so
* every node with at least as much weight coming in as going out is pulled
* up against its predecessors, in topological order.
*/
function pullUp(g, ids) {
	const indegree = new Map(ids.map((id) => [id, g.in(id).length]));
	const queue = ids.filter((id) => indegree.get(id) === 0);
	while (queue.length > 0) {
		const id = queue.shift();
		const ins = g.in(id);
		const outs = g.out(id);
		if (ins.length > 0) {
			if (ins.reduce((sum, e) => sum + e.weight, 0) >= outs.reduce((sum, e) => sum + e.weight, 0)) {
				let target = -Infinity;
				for (const e of ins) target = Math.max(target, g.node(e.v).rank + e.minlen);
				const n = g.node(id);
				if (target < n.rank) n.rank = target;
			}
		}
		for (const e of outs) {
			indegree.set(e.w, indegree.get(e.w) - 1);
			if (indegree.get(e.w) === 0) queue.push(e.w);
		}
	}
}
/** Assigns `rank` to every node: 0 is the top, each component starts at 0. */
function rank(g, maxIterations = 2e3) {
	for (const comp of components(g)) {
		const { nodes, edges } = simplify$1(g, comp);
		const ranks = networkSimplex(nodes, edges, maxIterations);
		let min = Infinity;
		for (const r of ranks.values()) min = Math.min(min, r);
		for (const [id, r] of ranks) g.node(id).rank = r - min;
		pullUp(g, comp);
		let low = Infinity;
		for (const id of comp) low = Math.min(low, g.node(id).rank);
		for (const id of comp) g.node(id).rank -= low;
	}
}
/**
* Network simplex over one connected component.
* Returns ranks (not normalised).
*/
function networkSimplex(nodes, edges, maxIterations) {
	const out = /* @__PURE__ */ new Map();
	const inn = /* @__PURE__ */ new Map();
	for (const n of nodes) {
		out.set(n, []);
		inn.set(n, []);
	}
	for (const e of edges) {
		out.get(e.v).push(e);
		inn.get(e.w).push(e);
	}
	const edgeKey = (v, w) => `${v}\u0000${w}`;
	const byKey = new Map(edges.map((e) => [edgeKey(e.v, e.w), e]));
	const graphEdge = (v, w) => byKey.get(edgeKey(v, w));
	const ranks = /* @__PURE__ */ new Map();
	const visit = (start) => {
		const stack = [{
			id: start,
			i: 0
		}];
		const onStack = /* @__PURE__ */ new Set([start]);
		while (stack.length > 0) {
			const top = stack[stack.length - 1];
			const list = out.get(top.id);
			if (top.i < list.length) {
				const e = list[top.i++];
				if (!ranks.has(e.w) && !onStack.has(e.w)) {
					onStack.add(e.w);
					stack.push({
						id: e.w,
						i: 0
					});
				}
			} else {
				let r = Infinity;
				for (const e of list) r = Math.min(r, ranks.get(e.w) - e.minlen);
				ranks.set(top.id, r === Infinity ? 0 : r);
				stack.pop();
			}
		}
	};
	for (const n of nodes) if (!ranks.has(n)) visit(n);
	if (nodes.length <= 1 || edges.length === 0) return ranks;
	const slack = (e) => ranks.get(e.w) - ranks.get(e.v) - e.minlen;
	const treeAdj = /* @__PURE__ */ new Map();
	const addTreeEdge = (v, w) => {
		treeAdj.get(v).add(w);
		treeAdj.get(w).add(v);
	};
	const growTight = () => {
		const stack = [...treeAdj.keys()];
		while (stack.length > 0) {
			const v = stack.pop();
			for (const e of [...out.get(v), ...inn.get(v)]) {
				const w = e.v === v ? e.w : e.v;
				if (!treeAdj.has(w) && slack(e) === 0) {
					treeAdj.set(w, /* @__PURE__ */ new Set());
					addTreeEdge(v, w);
					stack.push(w);
				}
			}
		}
		return treeAdj.size;
	};
	treeAdj.set(nodes[0], /* @__PURE__ */ new Set());
	while (growTight() < nodes.length) {
		let best = null;
		let bestSlack = Infinity;
		for (const e of edges) if (treeAdj.has(e.v) !== treeAdj.has(e.w)) {
			const s = slack(e);
			if (s < bestSlack) {
				bestSlack = s;
				best = e;
			}
		}
		if (!best) break;
		const delta = treeAdj.has(best.v) ? bestSlack : -bestSlack;
		for (const v of treeAdj.keys()) ranks.set(v, ranks.get(v) + delta);
	}
	const root = nodes[0];
	const low = /* @__PURE__ */ new Map();
	const lim = /* @__PURE__ */ new Map();
	const parent = /* @__PURE__ */ new Map();
	const cut = /* @__PURE__ */ new Map();
	const treeKey = (a, b) => a < b ? edgeKey(a, b) : edgeKey(b, a);
	const initLowLim = () => {
		low.clear();
		lim.clear();
		parent.clear();
		let next = 1;
		const stack = [];
		parent.set(root, void 0);
		stack.push({
			id: root,
			it: treeAdj.get(root).values(),
			low: next
		});
		const visited = /* @__PURE__ */ new Set([root]);
		while (stack.length > 0) {
			const top = stack[stack.length - 1];
			const step = top.it.next();
			if (!step.done) {
				const w = step.value;
				if (!visited.has(w)) {
					visited.add(w);
					parent.set(w, top.id);
					stack.push({
						id: w,
						it: treeAdj.get(w).values(),
						low: next
					});
				}
			} else {
				low.set(top.id, top.low);
				lim.set(top.id, next++);
				stack.pop();
			}
		}
	};
	const postorder = () => [...lim.entries()].sort((a, b) => a[1] - b[1]).map(([id]) => id);
	const calcCut = (child) => {
		const par = parent.get(child);
		let childIsTail = true;
		let ge = graphEdge(child, par);
		if (!ge) {
			childIsTail = false;
			ge = graphEdge(par, child);
		}
		let value = ge.weight;
		for (const e of [...out.get(child), ...inn.get(child)]) {
			const isOut = e.v === child;
			const other = isOut ? e.w : e.v;
			if (other === par) continue;
			const pointsToHead = isOut === childIsTail;
			value += pointsToHead ? e.weight : -e.weight;
			if (treeAdj.get(child).has(other)) {
				const otherCut = cut.get(treeKey(child, other)) ?? 0;
				value += pointsToHead ? -otherCut : otherCut;
			}
		}
		return value;
	};
	const initCutValues = () => {
		cut.clear();
		for (const v of postorder()) {
			const par = parent.get(v);
			if (par === void 0) continue;
			cut.set(treeKey(v, par), calcCut(v));
		}
	};
	const updateRanks = () => {
		const order = [...lim.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
		for (const v of order) {
			const par = parent.get(v);
			if (par === void 0) continue;
			const e = graphEdge(v, par);
			if (e) ranks.set(v, ranks.get(par) - e.minlen);
			else ranks.set(v, ranks.get(par) + graphEdge(par, v).minlen);
		}
	};
	const isDescendant = (v, rootOf) => low.get(rootOf) <= lim.get(v) && lim.get(v) <= lim.get(rootOf);
	initLowLim();
	initCutValues();
	for (let iteration = 0; iteration < maxIterations; iteration++) {
		let leave = null;
		for (const [v, par] of parent) {
			if (par === void 0) continue;
			if ((cut.get(treeKey(v, par)) ?? 0) < 0) {
				leave = graphEdge(v, par) ? {
					v,
					w: par
				} : {
					v: par,
					w: v
				};
				break;
			}
		}
		if (!leave) break;
		let tail = leave.v;
		let flip = false;
		if (lim.get(leave.v) > lim.get(leave.w)) {
			tail = leave.w;
			flip = true;
		}
		let enter = null;
		let best = Infinity;
		for (const e of edges) if (flip === isDescendant(e.v, tail) && flip !== isDescendant(e.w, tail)) {
			const s = slack(e);
			if (s < best) {
				best = s;
				enter = e;
			}
		}
		if (!enter) break;
		treeAdj.get(leave.v).delete(leave.w);
		treeAdj.get(leave.w).delete(leave.v);
		addTreeEdge(enter.v, enter.w);
		initLowLim();
		initCutValues();
		updateRanks();
	}
	return ranks;
}
var MAX_EDGES = 2e3;
var SELF_LOOP = 22;
function layoutCore(input) {
	const direction = input.direction ?? "TB";
	const horizontal = direction === "LR" || direction === "RL";
	const spacing = {
		nodeSep: input.nodeSep ?? 50,
		rankSep: input.rankSep ?? 50,
		edgeSep: input.edgeSep ?? 20,
		clusterPadding: input.clusterPadding ?? 12
	};
	if (input.nodes.length > 500) throw tooLarge("nodes", input.nodes.length, 500);
	if (input.edges.length > 2e3) throw tooLarge("edges", input.edges.length, MAX_EDGES);
	const dims = (w, h) => horizontal ? {
		width: h,
		height: w
	} : {
		width: w,
		height: h
	};
	const g = new Graph();
	const clusters = new Map((input.clusters ?? []).map((c) => [c.id, c]));
	const parents = /* @__PURE__ */ new Map();
	for (const c of clusters.values()) {
		if (c.parent !== void 0 && !clusters.has(c.parent)) throw new DiagramError(`Cluster "${c.id}" is inside an unknown cluster "${c.parent}"`);
		parents.set(c.id, c.parent ?? null);
	}
	for (const c of clusters.keys()) {
		let p = parents.get(c) ?? null;
		let steps = 0;
		while (p !== null) {
			if (p === c || ++steps > clusters.size) throw new DiagramError(`Cluster "${c}" contains itself`);
			p = parents.get(p) ?? null;
		}
	}
	const selfLoops = input.edges.filter((e) => e.from === e.to && !clusters.has(e.from));
	const loopRoom = /* @__PURE__ */ new Map();
	for (const e of selfLoops) {
		const labelRoom = e.label ? (horizontal ? e.label.height : e.label.width) + 6 : 0;
		loopRoom.set(e.from, Math.max(loopRoom.get(e.from) ?? 0, SELF_LOOP + labelRoom));
	}
	for (const n of input.nodes) {
		if (g.nodes.has(n.id)) continue;
		const d = dims(n.width, n.height);
		const room = loopRoom.get(n.id) ?? 0;
		if (n.cluster !== void 0 && !clusters.has(n.cluster)) throw new DiagramError(`Node "${n.id}" is inside an unknown cluster "${n.cluster}"`);
		g.addNode({
			id: n.id,
			width: d.width + room * 2,
			height: d.height,
			cluster: n.cluster ?? null
		});
	}
	const top = (c) => `\u0000top:${c}`;
	const bottom = (c) => `\u0000bottom:${c}`;
	const titleRoom = /* @__PURE__ */ new Map();
	const frameLeft = /* @__PURE__ */ new Map();
	spacing.frameLeft = frameLeft;
	for (const c of clusters.values()) {
		const label = c.label ?? {
			width: 0,
			height: 0
		};
		const titleHeight = label.height > 0 ? label.height + 6 : 0;
		titleRoom.set(c.id, titleHeight);
		if (horizontal) frameLeft.set(c.id, titleHeight);
		const titled = direction === "TB" ? "top" : direction === "BT" ? "bottom" : null;
		g.addNode({
			id: top(c.id),
			width: titled === "top" ? label.width + 2 * spacing.clusterPadding : 0,
			height: titled === "top" ? titleHeight : 0,
			cluster: c.id,
			dummy: "border-top"
		});
		g.addNode({
			id: bottom(c.id),
			width: titled === "bottom" ? label.width + 2 * spacing.clusterPadding : 0,
			height: titled === "bottom" ? titleHeight : 0,
			cluster: c.id,
			dummy: "border-bottom"
		});
	}
	let structuralId = 0;
	const structural = (v, w) => g.addEdge({
		id: `\u0000s${structuralId++}`,
		v,
		w,
		minlen: 1,
		weight: 1,
		original: "",
		reversed: false,
		structural: true
	});
	for (const c of clusters.keys()) {
		const directNodes = [...g.nodes.values()].filter((n) => n.cluster === c && !n.dummy);
		const directClusters = [...clusters.values()].filter((k) => (k.parent ?? null) === c);
		for (const n of directNodes) {
			structural(top(c), n.id);
			structural(n.id, bottom(c));
		}
		for (const k of directClusters) {
			structural(top(c), top(k.id));
			structural(bottom(k.id), bottom(c));
		}
		if (directNodes.length === 0 && directClusters.length === 0) structural(top(c), bottom(c));
	}
	const leaves = (c) => {
		const out = [];
		for (const n of input.nodes) if (n.cluster === c) out.push(n.id);
		for (const k of clusters.values()) if ((k.parent ?? null) === c) out.push(...leaves(k.id));
		return out;
	};
	const endpoint = (id, asSource) => {
		if (clusters.has(id)) {
			const inside = leaves(id);
			if (inside.length === 0) return asSource ? bottom(id) : top(id);
			return asSource ? inside[inside.length - 1] : inside[0];
		}
		if (!g.nodes.has(id)) throw new DiagramError(`Edge refers to an unknown node "${id}"`);
		return id;
	};
	const labels = /* @__PURE__ */ new Map();
	const nesting = (c) => {
		let d = 0;
		for (let k = c; k !== null; k = parents.get(k) ?? null) d++;
		return d;
	};
	const crossings = (v, w) => {
		if (!horizontal) return 0;
		const cv = g.node(v).cluster;
		const cw = g.node(w).cluster;
		const common = commonCluster(cv, cw, parents);
		return nesting(cv) > nesting(common) && nesting(cw) > nesting(common) ? 1 : 0;
	};
	const titleCrossing = (v, w, labelled) => {
		if (!labelled || horizontal) return 0;
		const cv = g.node(v).cluster;
		const cw = g.node(w).cluster;
		const common = commonCluster(cv, cw, parents);
		const side = direction === "TB" ? cw : cv;
		for (let k = side; k !== null && k !== common; k = parents.get(k) ?? null) if ((titleRoom.get(k) ?? 0) > 0) return 1;
		return 0;
	};
	for (const e of input.edges) {
		if (e.from === e.to && !clusters.has(e.from)) continue;
		const v = endpoint(e.from, true);
		const w = endpoint(e.to, false);
		if (v === w) continue;
		if (e.label) labels.set(e.id, dims(e.label.width, e.label.height));
		g.addEdge({
			id: e.id,
			v,
			w,
			minlen: Math.max(1, e.minlen ?? 1) * 2 + crossings(v, w) + titleCrossing(v, w, !!e.label),
			weight: e.weight ?? 1,
			original: e.id,
			reversed: false
		});
	}
	removeCycles(g);
	rank(g);
	pullBordersTight(g, clusters.keys(), top, bottom);
	for (const e of g.edges.slice()) if (e.structural && g.node(e.w).rank - g.node(e.v).rank !== 1) g.removeEdge(e);
	const chains = /* @__PURE__ */ new Map();
	let dummyId = 0;
	const clusterOfEnd = (id) => {
		const n = g.node(id);
		if (n.dummy === "border-top" || n.dummy === "border-bottom") return parents.get(n.cluster) ?? null;
		return n.cluster;
	};
	const ranksOf = (c) => ({
		top: g.node(top(c)).rank,
		bottom: g.node(bottom(c)).rank
	});
	const pathBetween = (from, to) => {
		const common = commonCluster(from, to, parents);
		const up = [];
		for (let c = from; c !== common; c = parents.get(c) ?? null) up.push(c);
		const down = [];
		for (let c = to; c !== common; c = parents.get(c) ?? null) down.push(c);
		return {
			path: [
				...up,
				common,
				...down.reverse()
			],
			lca: up.length
		};
	};
	const titleRanks = /* @__PURE__ */ new Set();
	for (const c of clusters.keys()) {
		if ((titleRoom.get(c) ?? 0) === 0) continue;
		if (direction === "TB") titleRanks.add(g.node(top(c)).rank);
		if (direction === "BT") titleRanks.add(g.node(bottom(c)).rank);
	}
	const labelRankOf = (from, to) => {
		const middle = from + Math.floor((to - from) / 2);
		for (let d = 0; d < to - from; d++) for (const r of [middle - d, middle + d]) if (r > from && r < to && !titleRanks.has(r)) return r;
		return middle;
	};
	for (const e of g.edges.slice()) {
		if (e.structural) continue;
		const v = g.node(e.v);
		const w = g.node(e.w);
		const { path, lca } = pathBetween(clusterOfEnd(v.id), clusterOfEnd(w.id));
		let at = 0;
		const ownerAt = (r) => {
			while (at < lca && r > ranksOf(path[at]).bottom) at++;
			while (at >= lca && at < path.length - 1 && ranksOf(path[at + 1]).top <= r) at++;
			return path[at] ?? null;
		};
		const chain = [v.id];
		const label = labels.get(e.original);
		const labelRank = label ? labelRankOf(v.rank, w.rank) : -1;
		g.removeEdge(e);
		let prev = v.id;
		for (let r = v.rank + 1; r < w.rank; r++) {
			const isLabel = !!label && r === labelRank;
			const d = g.addNode({
				id: `\u0000d${dummyId++}`,
				width: isLabel ? label.width : 0,
				height: isLabel ? label.height : 0,
				cluster: ownerAt(r),
				dummy: isLabel ? "label" : "edge",
				edge: e.original
			});
			d.rank = r;
			g.addEdge({
				id: `${e.id}#${r}`,
				v: prev,
				w: d.id,
				minlen: 1,
				weight: e.weight,
				original: e.original,
				reversed: e.reversed
			});
			chain.push(d.id);
			prev = d.id;
		}
		g.addEdge({
			id: `${e.id}#end`,
			v: prev,
			w: w.id,
			minlen: 1,
			weight: e.weight,
			original: e.original,
			reversed: e.reversed
		});
		chain.push(w.id);
		chains.set(e.original, e.reversed ? chain.reverse() : chain);
	}
	addSpines(g, clusters.keys(), parents, top, bottom);
	position(g, order(g, parents, 24, input.transpose ?? false), parents, spacing);
	const frames = clusterFrames(g, parents, spacing.clusterPadding, spacing.frameLeft);
	const clusterBoxes = /* @__PURE__ */ new Map();
	const descendants = /* @__PURE__ */ new Map();
	for (const n of g.nodes.values()) {
		let c = n.cluster;
		while (c !== null) {
			const list = descendants.get(c) ?? [];
			list.push(n);
			descendants.set(c, list);
			c = parents.get(c) ?? null;
		}
	}
	const depth = (c) => {
		let d = 0;
		let p = parents.get(c) ?? null;
		while (p !== null) {
			d++;
			p = parents.get(p) ?? null;
		}
		return d;
	};
	const byDepth = [...clusters.keys()].sort((a, b) => depth(b) - depth(a));
	const vertical = /* @__PURE__ */ new Map();
	for (const c of byDepth) {
		let t = Infinity;
		let b = -Infinity;
		for (const n of descendants.get(c) ?? []) {
			t = Math.min(t, n.y - n.height / 2);
			b = Math.max(b, n.y + n.height / 2);
		}
		for (const k of clusters.values()) {
			if ((k.parent ?? null) !== c) continue;
			const inner = vertical.get(k.id);
			if (inner) {
				t = Math.min(t, inner.top);
				b = Math.max(b, inner.bottom);
			}
		}
		const pad = spacing.clusterPadding;
		vertical.set(c, {
			top: t - (direction === "TB" ? 0 : pad),
			bottom: b + (direction === "BT" ? 0 : pad)
		});
	}
	for (const c of clusters.keys()) {
		const f = frames.get(c);
		const v = vertical.get(c);
		const left = f.left;
		clusterBoxes.set(c, {
			x: (left + f.right) / 2,
			y: (v.top + v.bottom) / 2,
			width: f.right - left,
			height: v.bottom - v.top
		});
	}
	let maxX = 0;
	let maxY = 0;
	let minX = 0;
	let minY = 0;
	for (const n of g.nodes.values()) {
		maxX = Math.max(maxX, n.x + n.width / 2);
		maxY = Math.max(maxY, n.y + n.height / 2);
	}
	for (const b of clusterBoxes.values()) {
		minX = Math.min(minX, b.x - b.width / 2);
		minY = Math.min(minY, b.y - b.height / 2);
		maxX = Math.max(maxX, b.x + b.width / 2);
		maxY = Math.max(maxY, b.y + b.height / 2);
	}
	const W = maxX - minX;
	const H = maxY - minY;
	const turn = (p) => {
		const x = p.x - minX;
		const y = p.y - minY;
		switch (direction) {
			case "BT": return {
				x,
				y: H - y
			};
			case "LR": return {
				x: y,
				y: x
			};
			case "RL": return {
				x: H - y,
				y: x
			};
			default: return {
				x,
				y
			};
		}
	};
	const turnBox = (b) => {
		const c = turn(b);
		return horizontal ? {
			x: c.x,
			y: c.y,
			width: b.height,
			height: b.width
		} : {
			...c,
			width: b.width,
			height: b.height
		};
	};
	const nodes = /* @__PURE__ */ new Map();
	for (const n of input.nodes) {
		const c = turn(g.node(n.id));
		nodes.set(n.id, {
			x: c.x,
			y: c.y,
			width: n.width,
			height: n.height
		});
	}
	const clustersOut = /* @__PURE__ */ new Map();
	for (const [id, b] of clusterBoxes) clustersOut.set(id, turnBox(b));
	const rankHeight = /* @__PURE__ */ new Map();
	const rankNodes = /* @__PURE__ */ new Map();
	for (const n of g.nodes.values()) {
		if (n.dummy) continue;
		rankHeight.set(n.rank, Math.max(rankHeight.get(n.rank) ?? 0, n.height));
		rankNodes.set(n.rank, [...rankNodes.get(n.rank) ?? [], n]);
	}
	const edges = /* @__PURE__ */ new Map();
	for (const e of input.edges) {
		if (e.from === e.to && !clusters.has(e.from)) {
			edges.set(e.id, selfLoopRoute(nodes.get(e.from), direction, e.label));
			continue;
		}
		const chain = chains.get(e.id);
		if (!chain) {
			edges.set(e.id, { points: [] });
			continue;
		}
		const inner = chain.slice(1, -1).map((id) => g.node(id));
		const upward = chain.length > 1 && g.node(chain[chain.length - 1]).rank < g.node(chain[0]).rank;
		const route = { points: inner.flatMap((n) => {
			const half = (rankHeight.get(n.rank) ?? 0) / 2;
			if (!(rankNodes.get(n.rank) ?? []).some((o) => Math.abs(o.x - n.x) - o.width / 2 < spacing.nodeSep * 2) || n.dummy === "label" || half <= n.height / 2) return [turn(n)];
			const band = [turn({
				x: n.x,
				y: n.y - half
			}), turn({
				x: n.x,
				y: n.y + half
			})];
			return upward ? band.reverse() : band;
		}) };
		const labelNode = inner.find((n) => n.dummy === "label");
		if (labelNode) route.label = turn(labelNode);
		if (clusters.has(e.from) || clusters.has(e.to)) clipAtClusters(route, turn(g.node(chain[0])), turn(g.node(chain[chain.length - 1])), {
			from: clusters.has(e.from) ? clustersOut.get(e.from) : void 0,
			to: clusters.has(e.to) ? clustersOut.get(e.to) : void 0
		});
		edges.set(e.id, route);
	}
	return {
		width: horizontal ? H : W,
		height: horizontal ? W : H,
		nodes,
		clusters: clustersOut,
		edges
	};
}
function inside(box, p) {
	return Math.abs(p.x - box.x) <= box.width / 2 && Math.abs(p.y - box.y) <= box.height / 2;
}
/** Where the segment from `a` (outside) to `b` (inside) enters the box. */
function entry(box, a, b) {
	let lo = 0;
	let hi = 1;
	for (let i = 0; i < 30; i++) {
		const mid = (lo + hi) / 2;
		if (inside(box, {
			x: a.x + (b.x - a.x) * mid,
			y: a.y + (b.y - a.y) * mid
		})) hi = mid;
		else lo = mid;
	}
	return {
		x: a.x + (b.x - a.x) * hi,
		y: a.y + (b.y - a.y) * hi
	};
}
/**
* Cuts an edge laid out to a node inside a cluster at the cluster's frame,
* and records the cut as the edge's explicit end.
*/
function clipAtClusters(route, start, end, frames) {
	let line = [
		start,
		...route.points,
		end
	];
	if (frames.to && !inside(frames.to, start)) {
		for (let i = 1; i < line.length; i++) if (inside(frames.to, line[i])) {
			const p = entry(frames.to, line[i - 1], line[i]);
			line = [...line.slice(0, i), p];
			break;
		}
		route.end = line[line.length - 1];
	}
	if (frames.from && !inside(frames.from, line[line.length - 1])) {
		for (let i = line.length - 2; i >= 0; i--) if (inside(frames.from, line[i])) {
			line = [entry(frames.from, line[i + 1], line[i]), ...line.slice(i + 1)];
			break;
		}
		route.start = line[0];
	}
	route.points = line.slice(1, -1);
}
/**
* Lays out a graph, first taking out every cluster that no node outside it
* links into: such a cluster is laid out on its own — in its own direction,
* if it has one — and placed in its parent as a single box. This is what
* Mermaid does, and it is what makes `direction` inside a subgraph work.
* A cluster with edges crossing its frame stays part of the whole layout.
*/
function layout(input) {
	return clearTitles(layoutNested(input), input);
}
function layoutNested(input) {
	const clusters = input.clusters ?? [];
	if (clusters.length === 0) return layoutCore(input);
	const parent = new Map(clusters.map((c) => [c.id, c.parent ?? null]));
	const within = (cluster, root) => {
		let c = cluster ?? null;
		let guard = 0;
		while (c !== null && guard++ <= clusters.length) {
			if (c === root) return true;
			c = parent.get(c) ?? null;
		}
		return false;
	};
	const nodeCluster = new Map(input.nodes.map((n) => [n.id, n.cluster ?? null]));
	const home = (id) => parent.has(id) ? {
		cluster: id,
		isCluster: true
	} : {
		cluster: nodeCluster.get(id) ?? null,
		isCluster: false
	};
	const isolated = (c) => {
		for (const e of input.edges) {
			const a = home(e.from);
			const b = home(e.to);
			const aIn = a.isCluster ? within(a.cluster, c) && a.cluster !== c : within(a.cluster, c);
			if (aIn !== (b.isCluster ? within(b.cluster, c) && b.cluster !== c : within(b.cluster, c))) {
				const outsideEnd = aIn ? b : a;
				if (!(outsideEnd.isCluster && outsideEnd.cluster === c)) return false;
			}
		}
		return true;
	};
	const extracted = clusters.filter((c) => isolated(c.id) && !clusters.some((o) => o.id !== c.id && within(c.id, o.id) && isolated(o.id)));
	if (extracted.length === 0) return layoutCore(input);
	const pad = input.clusterPadding ?? 12;
	const parentDirection = input.direction ?? "TB";
	const inner = /* @__PURE__ */ new Map();
	const removedNodes = /* @__PURE__ */ new Set();
	const removedClusters = /* @__PURE__ */ new Set();
	const removedEdges = /* @__PURE__ */ new Set();
	for (const c of extracted) {
		const sub = {
			...input,
			direction: c.direction ?? parentDirection,
			nodes: input.nodes.filter((n) => within(n.cluster, c.id)).map((n) => ({
				...n,
				cluster: n.cluster === c.id ? void 0 : n.cluster
			})),
			clusters: clusters.filter((k) => k.id !== c.id && within(k.id, c.id)).map((k) => ({
				...k,
				parent: k.parent === c.id ? void 0 : k.parent
			})),
			edges: input.edges.filter((e) => {
				const a = home(e.from);
				const b = home(e.to);
				const aIn = within(a.cluster, c.id) && !(a.isCluster && a.cluster === c.id);
				const bIn = within(b.cluster, c.id) && !(b.isCluster && b.cluster === c.id);
				return aIn && bIn;
			})
		};
		for (const n of sub.nodes) removedNodes.add(n.id);
		for (const k of sub.clusters ?? []) removedClusters.add(k.id);
		removedClusters.add(c.id);
		for (const e of sub.edges) removedEdges.add(e.id);
		const result = layoutNested(sub);
		const title = c.label && c.label.height > 0 ? c.label.height + 6 : 0;
		const width = Math.max(result.width, c.label?.width ?? 0) + pad * 2;
		const height = result.height + pad * 2 + title;
		inner.set(c.id, {
			result,
			title,
			width,
			height
		});
	}
	const result = layoutNested({
		...input,
		nodes: [...input.nodes.filter((n) => !removedNodes.has(n.id)), ...extracted.map((c) => ({
			id: c.id,
			width: inner.get(c.id).width,
			height: inner.get(c.id).height,
			cluster: c.parent
		}))],
		clusters: clusters.filter((k) => !removedClusters.has(k.id)),
		edges: input.edges.filter((e) => !removedEdges.has(e.id))
	});
	for (const c of extracted) {
		const box = result.nodes.get(c.id);
		result.nodes.delete(c.id);
		result.clusters.set(c.id, box);
		const { result: r, title } = inner.get(c.id);
		const dx = box.x - box.width / 2 + (box.width - r.width) / 2;
		const dy = box.y - box.height / 2 + pad + title;
		const move = (p) => ({
			x: p.x + dx,
			y: p.y + dy
		});
		for (const [id, b] of r.nodes) result.nodes.set(id, {
			...b,
			...move(b)
		});
		for (const [id, b] of r.clusters) result.clusters.set(id, {
			...b,
			...move(b)
		});
		for (const [id, route] of r.edges) result.edges.set(id, {
			...route,
			points: route.points.map(move),
			label: route.label && move(route.label),
			start: route.start && move(route.start),
			end: route.end && move(route.end)
		});
	}
	return result;
}
/**
* Edge labels off the cluster titles. A title is drawn across the top of its
* frame; a label that lands there (an edge entering the frame from above has
* its label on the frame's top rank) is slid along its edge to the nearest
* spot that clears every title, node and the labels already placed. A label
* with no such spot stays where it was.
*/
function clearTitles(result, input) {
	const bands = [];
	for (const c of input.clusters ?? []) {
		const box = result.clusters.get(c.id);
		if (!box || !c.label || c.label.height <= 0) continue;
		const height = c.label.height + 14;
		bands.push({
			x: box.x,
			y: box.y - box.height / 2 + height / 2,
			width: box.width,
			height
		});
	}
	if (bands.length === 0) return result;
	const sizes = new Map(input.edges.map((e) => [e.id, e.label]));
	const hits = (a, b) => Math.abs(a.x - b.x) * 2 < a.width + b.width && Math.abs(a.y - b.y) * 2 < a.height + b.height;
	const placed = [];
	const moving = [];
	for (const [id, route] of result.edges) {
		const size = sizes.get(id);
		if (!route.label || !size || route.selfLoop) continue;
		const box = {
			...route.label,
			width: size.width + 8,
			height: size.height + 4
		};
		if (bands.some((b) => hits(box, b))) moving.push(id);
		else placed.push(box);
	}
	const obstacles = [...bands, ...result.nodes.values()];
	for (const id of moving) {
		const route = result.edges.get(id);
		const size = sizes.get(id);
		const edge = input.edges.find((e) => e.id === id);
		const from = result.nodes.get(edge.from) ?? result.clusters.get(edge.from);
		const to = result.nodes.get(edge.to) ?? result.clusters.get(edge.to);
		const path = [
			route.start ?? from,
			...route.points,
			route.end ?? to
		].filter((p) => !!p);
		const origin = route.label;
		let best = null;
		for (let i = 0; i + 1 < path.length; i++) {
			const a = path[i];
			const b = path[i + 1];
			const length = Math.hypot(b.x - a.x, b.y - a.y);
			for (let t = 0; t <= length; t += 4) {
				const at = {
					x: a.x + (b.x - a.x) * t / length,
					y: a.y + (b.y - a.y) * t / length
				};
				const cost = Math.hypot(at.x - origin.x, at.y - origin.y);
				if (best && cost >= best.cost) continue;
				const box = {
					...at,
					width: size.width + 8,
					height: size.height + 4
				};
				if (obstacles.some((o) => hits(box, o)) || placed.some((o) => hits(box, o))) continue;
				best = {
					at,
					cost
				};
			}
		}
		if (!best) continue;
		result.edges.set(id, {
			...route,
			label: best.at
		});
		placed.push({
			...best.at,
			width: size.width + 8,
			height: size.height + 4
		});
	}
	return result;
}
/** The innermost cluster containing both, or null. */
function commonCluster(a, b, parents) {
	const chainOf = (c) => {
		const out = [];
		while (c !== null) {
			out.push(c);
			c = parents.get(c) ?? null;
		}
		return out;
	};
	const ca = new Set(chainOf(a));
	for (const c of chainOf(b)) if (ca.has(c)) return c;
	return null;
}
/**
* Network simplex leaves a border node anywhere its zero-cost slack allows;
* pull each top border down to just above the cluster and each bottom one
* up to just below it, so frames are no taller than their content.
*/
function pullBordersTight(g, clusterIds, top, bottom) {
	const ids = [...clusterIds];
	for (let pass = 0; pass < ids.length + 1; pass++) {
		let changed = false;
		for (const c of ids) {
			const t = g.node(top(c));
			const b = g.node(bottom(c));
			const below = g.out(t.id).map((e) => g.node(e.w).rank);
			const above = g.in(b.id).map((e) => g.node(e.v).rank);
			const incoming = g.in(t.id).map((e) => g.node(e.v).rank + e.minlen);
			const outgoing = g.out(b.id).map((e) => g.node(e.w).rank - e.minlen);
			if (below.length > 0) {
				const want = Math.min(...below) - 1;
				const limit = incoming.length > 0 ? Math.max(...incoming) : -Infinity;
				const r = Math.max(want, limit);
				if (r !== t.rank && r <= Math.min(...below) - 1) {
					t.rank = r;
					changed = true;
				}
			}
			if (above.length > 0) {
				const want = Math.max(...above) + 1;
				const limit = outgoing.length > 0 ? Math.min(...outgoing) : Infinity;
				const r = Math.min(want, limit);
				if (r !== b.rank && r >= Math.max(...above) + 1) {
					b.rank = r;
					changed = true;
				}
			}
		}
		if (!changed) break;
	}
}
function addSpines(g, clusterIds, parents, top, bottom) {
	const present = /* @__PURE__ */ new Map();
	for (const n of g.nodes.values()) {
		let c = n.cluster;
		while (c !== null) {
			let set = present.get(c);
			if (!set) present.set(c, set = /* @__PURE__ */ new Set());
			set.add(n.rank);
			c = parents.get(c) ?? null;
		}
	}
	let id = 0;
	for (const c of clusterIds) {
		const from = g.node(top(c)).rank;
		const to = g.node(bottom(c)).rank;
		const set = present.get(c) ?? /* @__PURE__ */ new Set();
		for (let r = from + 1; r < to; r++) {
			if (set.has(r)) continue;
			const s = g.addNode({
				id: `\u0000spine${id++}`,
				width: 0,
				height: 0,
				cluster: c,
				dummy: "spine"
			});
			s.rank = r;
			let p = c;
			while (p !== null) {
				let ps = present.get(p);
				if (!ps) present.set(p, ps = /* @__PURE__ */ new Set());
				ps.add(r);
				p = parents.get(p) ?? null;
			}
		}
	}
}
/** A loop on the side of the node that faces away from the flow. */
function selfLoopRoute(box, direction, label) {
	const horizontal = direction === "LR" || direction === "RL";
	const d = SELF_LOOP;
	if (!horizontal) {
		const xr = box.x + box.width / 2;
		const y0 = box.y - box.height / 4;
		const y1 = box.y + box.height / 4;
		return {
			selfLoop: true,
			points: [
				{
					x: xr,
					y: y0
				},
				{
					x: xr + d,
					y: y0 - 4
				},
				{
					x: xr + d,
					y: y1 + 4
				},
				{
					x: xr,
					y: y1
				}
			],
			label: label ? {
				x: xr + d + 4 + label.width / 2,
				y: box.y
			} : void 0
		};
	}
	const yb = box.y + box.height / 2;
	const x0 = box.x - box.width / 4;
	const x1 = box.x + box.width / 4;
	return {
		selfLoop: true,
		points: [
			{
				x: x0,
				y: yb
			},
			{
				x: x0 - 4,
				y: yb + d
			},
			{
				x: x1 + 4,
				y: yb + d
			},
			{
				x: x1,
				y: yb
			}
		],
		label: label ? {
			x: box.x,
			y: yb + d + 4 + label.height / 2
		} : void 0
	};
}
// src/diagrams/flowchart/render.ts
/**
* Drawing a parsed flowchart: measure, lay out, then paint clusters, edges,
* edge labels and nodes in that order (nodes on top, as a reader expects).
*/
/** Shapes with strokes that must not be filled (limbs, ticks). */
var FIGURE_SHAPES = /* @__PURE__ */ new Set([
	"actor",
	"boundary",
	"control",
	"entity",
	"node",
	"frame",
	"artifact",
	"note",
	"file",
	"queue",
	"stack"
]);
/** Markdown strings wrap at this width, as in Mermaid. */
var MARKDOWN_WRAP = 200;
function label(text, markdown, measure, font = BASE_FONT) {
	let l = parseLabel(text, { markdown });
	if (markdown) l = wrapLabel(l, MARKDOWN_WRAP, font, measure);
	return measureLabel(l, font, measure);
}
function marker(end) {
	return end === "none" ? null : end;
}
function styleFor$3(classes, own, defs) {
	return mergeStyles(defs.get("default"), ...classes.map((c) => defs.get(c)), own);
}
function renderFlowchart(chart, measure, id, title) {
	const nodeLabels = /* @__PURE__ */ new Map();
	const nodeSizes = /* @__PURE__ */ new Map();
	for (const node of chart.nodes.values()) {
		const measured = label(node.text, node.markdown, measure);
		nodeLabels.set(node.id, measured);
		nodeSizes.set(node.id, shapeSize$1(node.shape, measured.width, Math.max(measured.height, BASE_FONT.size * 1.25)));
	}
	const titleFont = {
		...BASE_FONT,
		weight: "bold"
	};
	const clusterLabels = /* @__PURE__ */ new Map();
	for (const sub of chart.subgraphs.values()) if (sub.title.trim() !== "") clusterLabels.set(sub.id, label(sub.title, sub.markdown, measure, titleFont));
	const edgeLabels = /* @__PURE__ */ new Map();
	const layoutEdges = chart.edges.map((e, i) => {
		let lbl;
		if (e.text !== void 0 && e.text !== "") {
			const measured = label(e.text, e.markdown, measure);
			if (!isEmptyLabel(measured.label)) {
				edgeLabels.set(i, measured);
				lbl = {
					width: measured.width + 8,
					height: measured.height + 4
				};
			}
		}
		return {
			id: String(i),
			from: e.from,
			to: e.to,
			minlen: e.length,
			label: lbl
		};
	});
	const result = layout({
		direction: chart.direction,
		nodes: [...chart.nodes.values()].map((n) => ({
			id: n.id,
			...nodeSizes.get(n.id),
			cluster: n.subgraph
		})),
		edges: layoutEdges,
		clusters: [...chart.subgraphs.values()].map((s) => {
			const l = clusterLabels.get(s.id);
			return {
				id: s.id,
				parent: s.parent,
				direction: s.direction,
				label: l ? {
					width: l.width,
					height: l.height
				} : void 0
			};
		}),
		nodeSep: 50,
		rankSep: 50,
		clusterPadding: 14
	});
	const depth = (sid) => {
		let d = 0;
		let p = chart.subgraphs.get(sid)?.parent;
		while (p) {
			d++;
			p = chart.subgraphs.get(p)?.parent;
		}
		return d;
	};
	const titleEls = [];
	const clusterEls = [...chart.subgraphs.values()].sort((a, b) => depth(a.id) - depth(b.id)).map((sub) => {
		const box = result.clusters.get(sub.id);
		const style = styleFor$3(sub.classes, sub.style, chart.classDefs);
		const l = clusterLabels.get(sub.id);
		const titleTop = sub.kind === "folder" ? 14 : sub.kind === "node" ? 14 : sub.kind === "cloud" ? 12 : sub.kind === "frame" ? 2 : 6;
		const frame = el("g", {
			class: "dg-cluster",
			"data-id": sub.id
		}, [sub.kind && sub.kind !== "rect" ? drawShape(sub.kind, box, {
			className: "dg-cluster-box",
			style: cssText(style.shape)
		}) : el("rect", {
			class: "dg-cluster-box",
			x: box.x - box.width / 2,
			y: box.y - box.height / 2,
			width: box.width,
			height: box.height,
			rx: 4,
			style: cssText(style.shape)
		})]);
		if (l) {
			const halo = style.shape.fill ? { stroke: style.shape.fill } : {};
			titleEls.push(el("g", {
				class: "dg-cluster-title",
				"data-id": sub.id
			}, [renderLabel(l, sub.kind === "frame" ? box.x - box.width / 2 + 40 + l.width / 2 : box.x, box.y - box.height / 2 + titleTop + l.height / 2, {
				className: "dg-cluster-label",
				style: cssText({
					...halo,
					...style.text
				})
			})]));
		}
		return frame;
	});
	const endBox = (ref) => {
		const node = chart.nodes.get(ref);
		if (node) {
			const box = result.nodes.get(ref);
			return {
				box,
				clip: (p) => intersectShape(node.shape, box, p)
			};
		}
		const box = result.clusters.get(ref);
		return {
			box,
			clip: (p) => intersectShape("rect", box, p)
		};
	};
	const usedMarkers = [];
	const edgeEls = [];
	const labelEls = [];
	chart.edges.forEach((e, i) => {
		const route = result.edges.get(String(i));
		if (!route) return;
		if (e.stroke === "invisible") return;
		let points;
		if (route.selfLoop) points = route.points;
		else {
			const from = endBox(e.from);
			const to = endBox(e.to);
			const first = route.points[0] ?? to.box;
			const last = route.points[route.points.length - 1] ?? from.box;
			points = [
				route.start ?? from.clip(first),
				...route.points,
				route.end ?? to.clip(last)
			];
		}
		const style = e.style ?? {
			shape: {},
			text: {}
		};
		const startMarker = marker(e.start);
		const endMarker = marker(e.end);
		if (startMarker) usedMarkers.push(startMarker);
		if (endMarker) usedMarkers.push(endMarker);
		const classes = [
			"dg-edge",
			e.stroke === "thick" ? "dg-edge-thick" : "",
			e.stroke === "dotted" ? "dg-edge-dotted" : ""
		].filter(Boolean).join(" ");
		edgeEls.push(el("path", {
			class: classes,
			d: basisPath(points),
			"marker-start": startMarker ? `url(#${markerId(id, startMarker, true)})` : void 0,
			"marker-end": endMarker ? `url(#${markerId(id, endMarker)})` : void 0,
			style: cssText(style.shape),
			"data-from": e.from,
			"data-to": e.to
		}));
		const measured = edgeLabels.get(i);
		if (measured && route.label) {
			const w = measured.width + 8;
			const h = measured.height + 4;
			labelEls.push(el("g", { class: "dg-edge-label-group" }, [el("rect", {
				class: "dg-edge-label-box",
				x: route.label.x - w / 2,
				y: route.label.y - h / 2,
				width: w,
				height: h,
				rx: 3
			}), renderLabel(measured, route.label.x, route.label.y, {
				className: "dg-edge-label",
				style: cssText(style.text)
			})]));
		}
	});
	const nodeEls = [...chart.nodes.values()].map((node) => {
		const box = result.nodes.get(node.id);
		if (!box) throw new DiagramError(`Node "${node.id}" was not laid out`);
		const style = styleFor$3(node.classes, node.style, chart.classDefs);
		const classes = ["dg-node", ...node.classes.map((c) => `dg-class-${c.replace(/[^\w-]/g, "")}`)].join(" ");
		const measuredLabel = nodeLabels.get(node.id);
		const at = labelCentre(node.shape, box, measuredLabel.height);
		const group = el("g", {
			class: classes + (node.shape === "note" ? " dg-node-note" : labelBelow(node.shape) ? " dg-node-figure" : ""),
			"data-id": node.id
		}, [
			node.tooltip || node.link?.tooltip ? el("title", {}, [{ text: node.link?.tooltip ?? node.tooltip ?? "" }]) : null,
			drawShape(node.shape, box, { style: cssText(style.shape) }),
			renderLabel(measuredLabel, at.x, at.y, { style: cssText(style.text) })
		]);
		if (node.link) return el("a", {
			href: node.link.href,
			target: node.link.target,
			rel: node.link.target === "_blank" ? "noopener noreferrer" : void 0
		}, [group]);
		return group;
	});
	const shapes = new Set([...chart.nodes.values()].map((n) => n.shape));
	const css = [
		`#${id} .dg-edge-label-group text{fill:${v("--dg-text")}}`,
		shapes.has("note") ? `#${id} .dg-node-note .dg-shape{fill:${v("--dg-note-fill")};stroke:${v("--dg-note-stroke")}}#${id} .dg-node-note .dg-label{fill:${v("--dg-note-text")}}` : "",
		[...shapes].some((k) => FIGURE_SHAPES.has(k)) ? `#${id} .dg-shape-line{fill:none}` : "",
		titleEls.length > 0 ? frameTitleCss(id) : ""
	].join("");
	const layers = [
		el("g", { class: "dg-clusters" }, clusterEls),
		el("g", { class: "dg-edges" }, edgeEls),
		el("g", { class: "dg-cluster-titles" }, titleEls),
		el("g", { class: "dg-edge-labels" }, labelEls),
		el("g", { class: "dg-nodes" }, nodeEls)
	];
	const heading = chart.title ? measureLabel(parseLabel(chart.title), {
		...BASE_FONT,
		size: 18,
		weight: "bold"
	}, measure) : null;
	const top = heading ? heading.height + 14 : 0;
	const width = Math.max(result.width, heading?.width ?? 0);
	return documentSvg({
		id,
		type: "flowchart",
		width,
		height: result.height + top,
		title: title ?? chart.accessibility.title ?? chart.title ?? "Flowchart",
		description: chart.accessibility.description,
		defs: markerDefs(id, usedMarkers),
		body: heading ? [renderLabel(heading, width / 2, heading.height / 2, { className: "dg-title" }), el("g", { transform: `translate(${Math.round((width - result.width) / 2 * 100) / 100},${Math.round(top * 100) / 100})` }, layers)] : layers,
		css: heading ? `${css}#${id} .dg-title{fill:${v("--dg-text")};font-size:18px;font-weight:bold}` : css
	});
}
// src/diagrams/sequence/layout.ts
/**
* Sequence diagrams: the layout.
*
* Two passes. The horizontal one places the participants: each gap is wide
* enough for its neighbours' boxes, and for the widest message or note that
* has to fit between any two participants — a constraint per pair, solved in
* one sweep because every constraint points left to right. The vertical one
* walks the events top to bottom, handing each its band of height, and
* records geometry as it goes: arrows, notes, activations, block frames.
*
* Nothing here produces SVG; the result is plain numbers for the renderer.
*/
var TAB_FONT = {
	...BASE_FONT,
	size: 13,
	weight: "bold"
};
var GUARD_FONT = {
	...BASE_FONT,
	size: 13
};
var TITLE_FONT$3 = {
	...BASE_FONT,
	size: 18,
	weight: "bold"
};
var ACTOR_MIN_WIDTH = 90;
var ACTOR_MIN_HEIGHT = 40;
var GAP$4 = 40;
var BOX_GAP = 24;
var MESSAGE_MARGIN = 28;
var NUMBER_SPACE = 20;
var NOTE_WRAP = 240;
var NOTE_OFFSET = 12;
var ACTIVATION_STEP = 6;
var SELF_HEIGHT = 20;
var FRAME_PAD = 10;
var FRAME_ACTOR_MARGIN = 18;
var GROUP_PAD = 12;
/** Participants in drawing order: members of one box kept together. */
function ordered(diagram) {
	const out = [];
	const seen = /* @__PURE__ */ new Set();
	for (const p of diagram.participants) {
		if (seen.has(p)) continue;
		if (p.box === void 0) {
			out.push(p);
			seen.add(p);
			continue;
		}
		for (const member of diagram.participants) if (member.box === p.box && !seen.has(member)) {
			out.push(member);
			seen.add(member);
		}
	}
	return out;
}
function layoutSequence(diagram, measure) {
	const participants = ordered(diagram);
	const index = new Map(participants.map((p, i) => [p.id, i]));
	const idx = (id) => index.get(id);
	const labels = participants.map((p) => measureLabel(parseLabel(p.label), BASE_FONT, measure));
	const figured = (p) => p.kind !== "participant";
	const widths = participants.map((p, i) => figured(p) ? Math.max(labels[i].width + 8, 50) : Math.max(labels[i].width + 32, ACTOR_MIN_WIDTH));
	let rowHeight = ACTOR_MIN_HEIGHT;
	participants.forEach((p, i) => {
		const h = figured(p) ? 38 + labels[i].height : labels[i].height + 20;
		rowHeight = Math.max(rowHeight, h);
	});
	const eventLabels = diagram.events.map((event) => {
		if (event.kind === "message") {
			const label = parseLabel(event.text);
			return isEmptyLabel(label) ? null : measureLabel(label, BASE_FONT, measure);
		}
		if (event.kind === "note") return measureLabel(wrapLabel(parseLabel(event.text), NOTE_WRAP, BASE_FONT, measure), BASE_FONT, measure);
		if ((event.kind === "divider" || event.kind === "delay") && event.text.trim() !== "") return measureLabel(parseLabel(event.text), event.kind === "divider" ? TAB_FONT : GUARD_FONT, measure);
		return null;
	});
	const need = /* @__PURE__ */ new Map();
	const require = (i, j, distance) => {
		if (i === j || i < 0 || j < 0 || i >= participants.length || j >= participants.length) return;
		const key = `${Math.min(i, j)},${Math.max(i, j)}`;
		need.set(key, Math.max(need.get(key) ?? 0, distance));
	};
	diagram.events.forEach((event, k) => {
		const label = eventLabels[k];
		if (event.kind === "message") {
			const a = idx(event.from);
			const b = idx(event.to);
			const textWidth = (label?.width ?? 0) + (event.number !== void 0 ? NUMBER_SPACE : 0);
			if (a === b) require(a, a + 1, Math.max(textWidth + 28, 62));
			else require(a, b, textWidth + MESSAGE_MARGIN);
		} else if (event.kind === "note" && label) {
			const noteWidth = label.width + 16;
			const ids = event.actors.map(idx).sort((x, y) => x - y);
			const a = ids[0];
			const b = ids[ids.length - 1];
			if (event.placement === "right") require(a, a + 1, noteWidth + NOTE_OFFSET + 12);
			else if (event.placement === "left") require(a - 1, a, noteWidth + NOTE_OFFSET + 12);
			else if (a === b) {
				require(a - 1, a, noteWidth / 2 + 16);
				require(a, a + 1, noteWidth / 2 + 16);
			} else require(a, b, noteWidth - 24);
		}
	});
	const xs = [];
	participants.forEach((p, j) => {
		if (j === 0) {
			xs.push(widths[0] / 2);
			return;
		}
		const prev = participants[j - 1];
		const boxed = (prev.box !== void 0 || p.box !== void 0) && prev.box !== p.box;
		let x = xs[j - 1] + widths[j - 1] / 2 + GAP$4 + (boxed ? BOX_GAP : 0) + widths[j] / 2;
		for (let i = 0; i < j; i++) {
			const d = need.get(`${i},${j}`);
			if (d !== void 0) x = Math.max(x, xs[i] + d);
		}
		xs.push(x);
	});
	const xOf = (id) => xs[idx(id)];
	const widthOf = (id) => widths[idx(id)];
	let y = 0;
	let title = null;
	if (diagram.title) {
		const label = measureLabel(parseLabel(diagram.title), TITLE_FONT$3, measure);
		title = {
			label,
			x: 0,
			y: label.height / 2
		};
		y = label.height + 14;
	}
	const groupTop = y;
	if (diagram.boxes.length > 0) {
		const labelHeight = Math.max(0, ...diagram.boxes.map((b) => b.label ? measureLabel(parseLabel(b.label), BASE_FONT, measure).height : 0));
		y += 8 + (labelHeight > 0 ? labelHeight + 6 : 0);
	}
	const actorsTop = y;
	const actors = [];
	const lifelineStart = /* @__PURE__ */ new Map();
	const lifelineEnd = /* @__PURE__ */ new Map();
	const pendingCreate = /* @__PURE__ */ new Set();
	participants.forEach((p, i) => {
		if (p.created) {
			pendingCreate.add(p.id);
			return;
		}
		actors.push({
			id: p.id,
			kind: p.kind,
			label: labels[i],
			x: xs[i],
			top: actorsTop,
			width: widths[i],
			height: rowHeight
		});
		lifelineStart.set(p.id, actorsTop + rowHeight);
	});
	y = actorsTop + rowHeight + 10;
	const stacks = /* @__PURE__ */ new Map();
	const activations = [];
	const messages = [];
	const notes = [];
	const frames = [];
	const rects = [];
	const open = [];
	const crosses = [];
	const dividers = [];
	const delays = [];
	const pendingDestroy = /* @__PURE__ */ new Set();
	let lastMessageY = null;
	const extend = (min, max) => {
		for (const f of open) {
			f.min = Math.min(f.min, min);
			f.max = Math.max(f.max, max);
		}
	};
	const involve = (id) => extend(xOf(id) - FRAME_ACTOR_MARGIN, xOf(id) + FRAME_ACTOR_MARGIN);
	const stackOf = (id) => {
		let s = stacks.get(id);
		if (!s) {
			s = [];
			stacks.set(id, s);
		}
		return s;
	};
	const activationLeft = (id, level) => xOf(id) - 5 + level * ACTIVATION_STEP;
	/** The edge of the participant's innermost activation on the given side, or its lifeline. */
	const edge = (id, side) => {
		const s = stackOf(id);
		const top = s[s.length - 1];
		if (!top) return xOf(id);
		const left = activationLeft(id, top.level);
		return side > 0 ? left + 10 : left;
	};
	const activate = (id, at) => {
		const s = stackOf(id);
		s.push({
			top: at,
			level: s.length
		});
	};
	const deactivate = (id, at) => {
		const entry = stackOf(id).pop();
		if (!entry) return;
		activations.push({
			left: activationLeft(id, entry.level),
			top: entry.top,
			bottom: Math.max(at, entry.top + 8)
		});
	};
	const place = (id, centerY) => {
		pendingCreate.delete(id);
		const i = idx(id);
		const p = participants[i];
		actors.push({
			id,
			kind: p.kind,
			label: labels[i],
			x: xs[i],
			top: centerY - rowHeight / 2,
			width: widths[i],
			height: rowHeight
		});
		lifelineStart.set(id, centerY + rowHeight / 2);
		extend(xs[i] - widths[i] / 2, xs[i] + widths[i] / 2);
	};
	/** A created participant used by something other than a message: drawn first, on its own band. */
	const placeBeforeUse = (ids) => {
		const waiting = ids.filter((id) => pendingCreate.has(id));
		if (waiting.length === 0) return;
		for (const id of waiting) place(id, y + rowHeight / 2);
		y += rowHeight + 10;
	};
	const destroyAt = (id, at) => {
		pendingDestroy.delete(id);
		while (stackOf(id).length > 0) deactivate(id, at);
		lifelineEnd.set(id, at);
		crosses.push({
			x: xOf(id),
			y: at
		});
	};
	diagram.events.forEach((event, k) => {
		const label = eventLabels[k] ?? null;
		switch (event.kind) {
			case "message": {
				const textHeight = label?.height ?? 0;
				const textTop = y + 6;
				if (event.from === event.to) {
					placeBeforeUse([event.from]);
					const x = xOf(event.from);
					const x1 = edge(event.from, 1);
					const loopTop = label ? y + 6 + textHeight + 4 : y + 12;
					const loopBottom = loopTop + SELF_HEIGHT;
					if (event.deactivateSource) deactivate(event.from, loopTop);
					if (event.activateTarget) activate(event.to, loopBottom);
					const x2 = edge(event.to, 1);
					const loopRight = Math.max(x1, x2) + 34;
					const labelX = x1 + 4 + (event.number !== void 0 ? 12 : 0);
					messages.push({
						x1,
						x2,
						y: loopTop,
						y2: loopBottom,
						self: true,
						loopRight,
						line: event.line,
						head: event.head,
						bidirectional: event.bidirectional,
						label,
						labelX,
						labelY: y + 6 + textHeight / 2,
						anchor: "start",
						number: event.number
					});
					extend(x - FRAME_ACTOR_MARGIN, Math.max(loopRight, labelX + (label?.width ?? 0)));
					if (pendingDestroy.has(event.from)) destroyAt(event.from, loopBottom);
					y = loopBottom + 10;
					lastMessageY = loopBottom;
					break;
				}
				const createSource = pendingCreate.has(event.from);
				const createTarget = pendingCreate.has(event.to);
				let arrowY = label ? textTop + textHeight + 4 : y + 14;
				if (createSource || createTarget) arrowY = Math.max(arrowY, y + rowHeight / 2 + 4);
				if (createSource) place(event.from, arrowY);
				if (createTarget) place(event.to, arrowY);
				const dir = xOf(event.to) > xOf(event.from) ? 1 : -1;
				const x1 = createSource ? xOf(event.from) + dir * widthOf(event.from) / 2 : edge(event.from, dir);
				if (event.deactivateSource) deactivate(event.from, arrowY);
				if (event.activateTarget) activate(event.to, arrowY);
				const x2 = createTarget ? xOf(event.to) - dir * widthOf(event.to) / 2 : edge(event.to, dir === 1 ? -1 : 1);
				messages.push({
					x1,
					x2,
					y: arrowY,
					y2: arrowY,
					self: false,
					loopRight: 0,
					line: event.line,
					head: event.head,
					bidirectional: event.bidirectional,
					label,
					labelX: (x1 + x2) / 2,
					labelY: arrowY - 4 - textHeight / 2,
					anchor: "middle",
					number: event.number
				});
				involve(event.from);
				involve(event.to);
				if (label) extend((x1 + x2) / 2 - label.width / 2, (x1 + x2) / 2 + label.width / 2);
				for (const id of [event.from, event.to]) if (pendingDestroy.has(id)) destroyAt(id, arrowY);
				y = arrowY + 10;
				if (createSource || createTarget) y = Math.max(y, arrowY + rowHeight / 2 + 10);
				lastMessageY = arrowY;
				break;
			}
			case "note": {
				if (!label) break;
				placeBeforeUse(event.actors);
				const noteWidth = label.width + 16;
				const noteHeight = label.height + 16;
				const top = y + 6;
				const xa = Math.min(...event.actors.map(xOf));
				const xb = Math.max(...event.actors.map(xOf));
				let left;
				let width = noteWidth;
				if (event.placement === "right") left = xa + NOTE_OFFSET;
				else if (event.placement === "left") left = xa - NOTE_OFFSET - noteWidth;
				else {
					width = Math.max(noteWidth, xb - xa + (xa === xb ? 0 : 32));
					left = (xa + xb) / 2 - width / 2;
				}
				notes.push({
					left,
					top,
					width,
					height: noteHeight,
					label
				});
				for (const id of event.actors) involve(id);
				extend(left, left + width);
				y = top + noteHeight + 8;
				lastMessageY = null;
				break;
			}
			case "activate":
				placeBeforeUse([event.actor]);
				activate(event.actor, lastMessageY ?? y);
				involve(event.actor);
				if (lastMessageY === null) y += 4;
				break;
			case "deactivate":
				deactivate(event.actor, lastMessageY ?? y);
				if (lastMessageY === null) y += 4;
				break;
			case "destroy":
				pendingDestroy.add(event.actor);
				break;
			case "divider":
				y += 10;
				dividers.push({
					y: y + (label?.height ?? 14) / 2,
					label
				});
				y += (label?.height ?? 14) + 10;
				lastMessageY = null;
				break;
			case "delay": {
				const h = Math.max(30, (label?.height ?? 0) + 16);
				delays.push({
					y: y + h / 2,
					label
				});
				y += h;
				lastMessageY = null;
				break;
			}
			case "space":
				y += event.height;
				lastMessageY = null;
				break;
			case "block-start":
				if (event.block === "rect") {
					y += 6;
					const frame = {
						block: "rect",
						left: 0,
						right: 0,
						top: y,
						bottom: 0,
						tab: null,
						tabWidth: 0,
						guard: null,
						sections: [],
						color: event.color
					};
					open.push({
						frame,
						min: Infinity,
						max: -Infinity
					});
					y += 6;
				} else {
					y += 8;
					const group = event.block === "group";
					const tab = measureLabel(parseLabel(group ? event.text || "group" : event.block), TAB_FONT, measure);
					const guard = !group && event.text ? measureLabel(parseLabel(`[${event.text}]`), GUARD_FONT, measure) : null;
					const frame = {
						block: event.block,
						left: 0,
						right: 0,
						top: y,
						bottom: 0,
						tab,
						tabWidth: tab.width + 16,
						guard,
						sections: []
					};
					open.push({
						frame,
						min: Infinity,
						max: -Infinity
					});
					y += Math.max(20, guard ? guard.height + 4 : 0) + 6;
				}
				lastMessageY = null;
				break;
			case "block-section": {
				const current = open[open.length - 1];
				y += 6;
				const guard = event.text ? measureLabel(parseLabel(`[${event.text}]`), GUARD_FONT, measure) : null;
				current.frame.sections.push({
					y,
					guard
				});
				y += (guard ? guard.height + 4 : 0) + 6;
				lastMessageY = null;
				break;
			}
			case "block-end": {
				const current = open.pop();
				const { frame } = current;
				y += frame.block === "rect" ? 6 : 8;
				frame.bottom = y;
				let min = current.min;
				let max = current.max;
				if (!Number.isFinite(min)) {
					min = xs[0] - 40;
					max = xs[0] + 40;
				}
				frame.left = min - FRAME_PAD;
				frame.right = max + FRAME_PAD;
				if (frame.block !== "rect") {
					const guards = [frame.guard, ...frame.sections.map((s) => s.guard)];
					let needed = frame.tabWidth + (frame.guard ? frame.guard.width + 8 : 0) + 16;
					for (const g of guards) if (g) needed = Math.max(needed, g.width + 24);
					if (frame.right - frame.left < needed) frame.right = frame.left + needed;
					frames.push(frame);
				} else rects.push(frame);
				extend(frame.left, frame.right);
				y += frame.block === "rect" ? 4 : 6;
				lastMessageY = null;
				break;
			}
		}
	});
	for (const id of pendingCreate) placeBeforeUse([id]);
	for (const id of pendingDestroy) destroyAt(id, y);
	for (const [id, s] of stacks) while (s.length > 0) deactivate(id, y);
	y += 12;
	const bottomTop = y;
	if (!diagram.hideFootbox) participants.forEach((p, i) => {
		if (lifelineEnd.has(p.id)) return;
		actors.push({
			id: p.id,
			kind: p.kind,
			label: labels[i],
			x: xs[i],
			top: bottomTop,
			width: widths[i],
			height: rowHeight
		});
	});
	let height = diagram.hideFootbox ? bottomTop : bottomTop + rowHeight;
	const lifelines = participants.map((p, i) => ({
		x: xs[i],
		y1: lifelineStart.get(p.id) ?? bottomTop,
		y2: lifelineEnd.get(p.id) ?? bottomTop
	}));
	const groups = [];
	if (diagram.boxes.length > 0) {
		height += 8;
		diagram.boxes.forEach((box, b) => {
			const members = participants.map((p, i) => ({
				p,
				i
			})).filter(({ p }) => p.box === b);
			if (members.length === 0) return;
			let left = Math.min(...members.map(({ i }) => xs[i] - widths[i] / 2)) - GROUP_PAD;
			let right = Math.max(...members.map(({ i }) => xs[i] + widths[i] / 2)) + GROUP_PAD;
			const label = box.label ? measureLabel(parseLabel(box.label), BASE_FONT, measure) : null;
			if (label && right - left < label.width + 16) {
				const grow = (label.width + 16 - (right - left)) / 2;
				left -= grow;
				right += grow;
			}
			groups.push({
				left,
				right,
				top: groupTop,
				bottom: height,
				color: box.color,
				label
			});
		});
	}
	let minX = Infinity;
	let maxX = -Infinity;
	const span = (a, b) => {
		minX = Math.min(minX, a, b);
		maxX = Math.max(maxX, a, b);
	};
	for (const a of actors) span(a.x - a.width / 2, a.x + a.width / 2);
	for (const g of groups) span(g.left, g.right);
	for (const f of [...frames, ...rects]) span(f.left, f.right);
	for (const n of notes) span(n.left, n.left + n.width);
	const widest = Math.max(0, ...[...dividers, ...delays].map((d) => d.label ? d.label.width + 40 : 0));
	if (maxX - minX < widest) {
		const grow = (widest - (maxX - minX)) / 2;
		minX -= grow;
		maxX += grow;
	}
	for (const m of messages) {
		span(m.x1, m.x2);
		if (m.self) span(m.loopRight, m.labelX + (m.label?.width ?? 0));
		else if (m.label) span(m.labelX - m.label.width / 2, m.labelX + m.label.width / 2);
		if (m.number !== void 0) span(m.x1 - 10, m.x1 + 10);
	}
	let width = maxX - minX;
	let offsetX = -minX;
	if (title) {
		if (title.label.width > width) {
			offsetX += (title.label.width - width) / 2;
			width = title.label.width;
		}
		title.x = width / 2;
	}
	return {
		width,
		height,
		offsetX,
		title,
		groups,
		rects,
		frames,
		lifelines,
		activations,
		messages,
		notes,
		actors,
		crosses,
		dividers,
		delays,
		span: {
			left: minX,
			right: maxX
		}
	};
}
// src/diagrams/sequence/parser.ts
/**
* Sequence diagrams: the parser.
*
*     sequenceDiagram
*         participant A as Alice
*         A->>+John: Hello John
*         John-->>-A: Hi Alice
*
* The result is the list of participants and a flat list of events in
* source order. Blocks (`loop … end`) stay events too — a start, separators
* and an end — because the layout walks the diagram top to bottom anyway,
* and nesting is checked here so the layout never sees an unbalanced list.
*/
var ICON_KINDS = /* @__PURE__ */ new Set([
	"boundary",
	"control",
	"entity",
	"database",
	"collections",
	"queue"
]);
var ARROWS = [
	{
		token: "<<-->>",
		line: "dotted",
		head: "arrow",
		both: true
	},
	{
		token: "<<->>",
		line: "solid",
		head: "arrow",
		both: true
	},
	{
		token: "-->>",
		line: "dotted",
		head: "arrow",
		both: false
	},
	{
		token: "->>",
		line: "solid",
		head: "arrow",
		both: false
	},
	{
		token: "--x",
		line: "dotted",
		head: "cross",
		both: false
	},
	{
		token: "--)",
		line: "dotted",
		head: "open",
		both: false
	},
	{
		token: "-->",
		line: "dotted",
		head: "none",
		both: false
	},
	{
		token: "-x",
		line: "solid",
		head: "cross",
		both: false
	},
	{
		token: "-)",
		line: "solid",
		head: "open",
		both: false
	},
	{
		token: "->",
		line: "solid",
		head: "none",
		both: false
	}
];
var ARROW_LIST = ARROWS.map((a) => a.token).join(", ");
/** Characters an id cannot contain: they belong to arrows and separators. */
var BAD_ID = /[<>:,;+]|^-|-$/;

/**
* Validates a colour through the shared style rules, so a box or rect
* colour can never be anything but a colour.
*/
function validColor(value, line, column) {
	return parseStyle(`fill:${value}`, line, column).shape.fill;
}
/**
* Splits statements on `;` — Mermaid's other statement separator — except
* where the `;` ends an entity such as `#59;`.
*/
function splitStatements(list) {
	const out = [];
	for (const s of list) {
		let start = 0;
		for (let i = 0; i < s.text.length; i++) {
			if (s.text[i] !== ";") continue;
			const before = s.text.slice(start, i);
			if (/#[a-zA-Z0-9]+$/.test(before)) continue;
			push$1(out, s, start, i);
			start = i + 1;
		}
		push$1(out, s, start, s.text.length);
	}
	return out;
}
function push$1(out, s, start, end) {
	const raw = s.text.slice(start, end);
	const text = raw.trim();
	if (text === "") return;
	const leading = raw.length - raw.trimStart().length;
	out.push({
		text,
		line: s.line,
		column: s.column + start + leading
	});
}
var Parser = class {
	constructor(list) {
		this.list = list;
		this.diagram = {
			type: "sequence",
			participants: [],
			boxes: [],
			events: [],
			accessibility: {}
		};
		this.byId = /* @__PURE__ */ new Map();
		this.stack = [];
		this.active = /* @__PURE__ */ new Map();
		this.destroyed = /* @__PURE__ */ new Set();
		this.pendingDestroy = /* @__PURE__ */ new Set();
		this.numbering = null;
		this.currentBox = null;
	}
	run() {
		const head = this.list[0];
		if (!head || !/^sequenceDiagram\s*$/.test(head.text)) throw new DiagramError("A sequence diagram starts with \"sequenceDiagram\"", head?.line ?? 1, head?.column ?? 1);
		for (let i = 1; i < this.list.length; i++) {
			const consumed = accessibilityStatement(this.list, i, this.diagram.accessibility);
			if (consumed > 0) {
				i += consumed - 1;
				continue;
			}
			this.statement(this.list[i]);
		}
		const open = this.stack[this.stack.length - 1];
		if (open) throw new DiagramError(`The "${open.block}" opened here is never closed`, open.line, 0, "Add \"end\" after its last statement.");
		return this.diagram;
	}
	statement(s) {
		const t = s.text;
		let m;
		if (this.currentBox !== null && !/^(create\s+)?(participant|actor)\b|^end$/i.test(t)) throw new DiagramError("Only participant and actor declarations belong inside a box", s.line, s.column, "Close the box with \"end\" first.");
		if (m = /^title(?:\s*:\s*|\s+)(.*)$/i.exec(t)) {
			this.diagram.title = m[1].trim();
			return;
		}
		if (m = /^autonumber(?:\s+(.*))?$/i.exec(t)) {
			this.autonumber(m[1]?.trim() ?? "", s);
			return;
		}
		if (m = /^(create\s+)?(participant|actor)\s+(.+)$/i.exec(t)) {
			this.declare(m[3], m[2].toLowerCase(), !!m[1], s, t.length - m[3].length);
			return;
		}
		if (m = /^destroy\s+(.+)$/i.exec(t)) {
			const id = this.id(m[1], s, t.length - m[1].length);
			if (!this.byId.has(id)) throw new DiagramError(`"${id}" is not a participant`, s.line, s.column);
			this.pendingDestroy.add(id);
			this.diagram.events.push({
				kind: "destroy",
				actor: id,
				sourceLine: s.line
			});
			return;
		}
		if (m = /^box(?:\s+(.*))?$/i.exec(t)) {
			this.box(m[1]?.trim() ?? "", s);
			return;
		}
		if (m = /^(activate|deactivate)\s+(.+)$/i.exec(t)) {
			const kind = m[1].toLowerCase();
			const id = this.use(m[2], s, t.length - m[2].length);
			if (kind === "activate") this.activate(id);
			else this.deactivate(id, s);
			this.diagram.events.push({
				kind,
				actor: id,
				sourceLine: s.line
			});
			return;
		}
		if (m = /^note\s+(left of|right of|over)\s+([^:]+?)\s*:\s?(.*)$/i.exec(t)) {
			const placement = m[1].toLowerCase().split(" ")[0];
			const names = m[2].split(",").map((n) => n.trim());
			if (names.length > 2 || names.length === 2 && placement !== "over") throw new DiagramError("Only \"over\" spans two participants", s.line, s.column, "Note over A,B: text");
			const offset = t.indexOf(m[2]);
			const actors = names.map((n) => this.use(n, s, offset));
			this.diagram.events.push({
				kind: "note",
				placement,
				actors,
				text: m[3].trim(),
				sourceLine: s.line
			});
			return;
		}
		if (/^note\b/i.test(t)) throw new DiagramError(`"${t}" is not a note`, s.line, s.column, "Note left of A: text, Note right of A: text, Note over A,B: text");
		if (m = /^(loop|alt|opt|par|critical|break)(?:\s+(.*))?$/i.exec(t)) {
			const block = m[1].toLowerCase();
			this.stack.push({
				block,
				line: s.line
			});
			this.diagram.events.push({
				kind: "block-start",
				block,
				text: m[2]?.trim() ?? "",
				sourceLine: s.line
			});
			return;
		}
		if (m = /^rect(?:\s+(.*))?$/i.exec(t)) {
			const colorText = m[1]?.trim() ?? "";
			if (colorText === "") throw new DiagramError("\"rect\" needs a colour", s.line, s.column, "rect rgb(200, 220, 255)");
			const color = validColor(colorText, s.line, s.column + 5);
			this.stack.push({
				block: "rect",
				line: s.line
			});
			this.diagram.events.push({
				kind: "block-start",
				block: "rect",
				text: "",
				color,
				sourceLine: s.line
			});
			return;
		}
		if (m = /^(else|and|option)(?:\s+(.*))?$/i.exec(t)) {
			const keyword = m[1].toLowerCase();
			const expected = {
				else: "alt",
				and: "par",
				option: "critical"
			}[keyword];
			const top = this.stack[this.stack.length - 1];
			if (!top || top.block !== expected) throw new DiagramError(`"${keyword}" belongs inside "${expected}"`, s.line, s.column);
			this.diagram.events.push({
				kind: "block-section",
				keyword,
				text: m[2]?.trim() ?? "",
				sourceLine: s.line
			});
			return;
		}
		if (/^end$/i.test(t)) {
			const top = this.stack.pop();
			if (!top) throw new DiagramError("\"end\" without a block to close", s.line, s.column);
			if (top.block === "box") this.currentBox = null;
			else this.diagram.events.push({
				kind: "block-end",
				sourceLine: s.line
			});
			return;
		}
		this.message(s);
	}
	autonumber(rest, s) {
		if (rest === "") this.numbering = {
			next: 1,
			step: 1
		};
		else if (/^off$/i.test(rest)) this.numbering = null;
		else {
			const m = /^([0-9]+)(?:\s+([0-9]+))?$/.exec(rest);
			if (!m) throw new DiagramError(`"${rest}" is not a valid autonumber`, s.line, s.column, "autonumber [start [step]] or autonumber off");
			this.numbering = {
				next: Number(m[1]),
				step: m[2] ? Number(m[2]) : 1
			};
		}
	}
	box(rest, s) {
		if (this.stack.length > 0) throw new DiagramError("A box cannot be nested inside a block or another box", s.line, s.column);
		let color;
		let label = rest;
		const fn = /^((?:rgb|rgba|hsl|hsla)\([^)]*\))\s*(.*)$/i.exec(rest);
		const word = /^(#[0-9a-fA-F]{3,8}|[a-zA-Z]+)(?:\s+(.*))?$/.exec(rest);
		if (fn) {
			color = validColor(fn[1], s.line, s.column + 4);
			label = fn[2].trim();
		} else if (word && (word[1].startsWith("#") || CSS.supports("text-shadow", "0 0 " + word[1]))) {
			color = validColor(word[1], s.line, s.column + 4);
			label = word[2]?.trim() ?? "";
		}
		this.diagram.boxes.push({
			label: label === "" ? void 0 : label,
			color
		});
		this.currentBox = this.diagram.boxes.length - 1;
		this.stack.push({
			block: "box",
			line: s.line
		});
	}
	id(raw, s, offset) {
		const id = raw.trim();
		if (id === "" || BAD_ID.test(id)) throw new DiagramError(`"${id}" is not a valid participant name`, s.line, s.column + offset);
		return id;
	}
	declare(rest, kind, created, s, offset) {
		const meta = /^(.*?)@\{(.*)\}\s*(.*)$/.exec(rest);
		if (meta) {
			const type = /["']?type["']?\s*:\s*["']?(\w+)["']?/.exec(meta[2])?.[1]?.toLowerCase();
			if (!type || !(ICON_KINDS.has(type) || type === "participant" || type === "actor")) throw new DiagramError(`"${meta[2].trim()}" is not a participant type`, s.line, s.column + offset + rest.indexOf("@"), "participant A@{ \"type\": \"boundary\" } — boundary, control, entity, database, collections, queue, actor.");
			kind = type;
			rest = `${meta[1].trim()}${meta[3] ? ` ${meta[3].trim()}` : ""}`;
		}
		const m = /^(.+?)\s+as\s+(.+)$/.exec(rest);
		const id = this.id(m ? m[1] : rest, s, offset);
		const label = m ? unquote(m[2]) : id;
		const existing = this.byId.get(id);
		if (created && existing) throw new DiagramError(`"${id}" already exists and cannot be created again`, s.line, s.column + offset);
		if (existing) {
			existing.label = label;
			existing.kind = kind;
			if (this.currentBox !== null) existing.box = this.currentBox;
			return;
		}
		const participant = {
			id,
			label,
			kind,
			created
		};
		if (this.currentBox !== null) participant.box = this.currentBox;
		this.byId.set(id, participant);
		this.diagram.participants.push(participant);
	}
	/** A participant mentioned by an event: declared implicitly when new. */
	use(raw, s, offset) {
		const id = this.id(raw, s, offset);
		if (this.destroyed.has(id)) throw new DiagramError(`"${id}" was destroyed earlier and cannot be used`, s.line, s.column + offset);
		if (!this.byId.has(id)) {
			const participant = {
				id,
				label: id,
				kind: "participant",
				created: false
			};
			this.byId.set(id, participant);
			this.diagram.participants.push(participant);
		}
		return id;
	}
	activate(id) {
		this.active.set(id, (this.active.get(id) ?? 0) + 1);
	}
	deactivate(id, s) {
		const depth = this.active.get(id) ?? 0;
		if (depth <= 0) throw new DiagramError(`"${id}" is not active, so it cannot be deactivated`, s.line, s.column);
		this.active.set(id, depth - 1);
	}
	message(s) {
		const t = s.text;
		const colon = t.indexOf(":");
		const head = colon >= 0 ? t.slice(0, colon) : t;
		const text = colon >= 0 ? t.slice(colon + 1).trim() : "";
		const candidates = [];
		for (let i = 0; i < head.length; i++) {
			const arrow = ARROWS.find((a) => head.startsWith(a.token, i));
			if (arrow) {
				candidates.push({
					at: i,
					arrow
				});
				i += arrow.token.length - 1;
			}
		}
		if (candidates.length === 0) throw new DiagramError(`"${t}" is not a statement`, s.line, s.column, `Messages are written A->>B: text, with one of ${ARROW_LIST}.`);
		const pick = candidates.find((c) => this.byId.has(head.slice(0, c.at).trim())) ?? candidates.find((c) => c.arrow.head !== "cross") ?? candidates[0];
		const left = head.slice(0, pick.at);
		let right = head.slice(pick.at + pick.arrow.token.length);
		const arrowColumn = pick.at;
		const rightOffset = pick.at + pick.arrow.token.length;
		let activateTarget = false;
		let deactivateSource = false;
		const sign = /^\s*([+-])/.exec(right);
		if (sign) {
			if (sign[1] === "+") activateTarget = true;
			else deactivateSource = true;
			right = right.slice(sign[0].length);
		}
		const unknownArrow = (segment, at) => {
			if (/^[<>=)-]|[<>=-]$/.test(segment.trim())) throw new DiagramError(`"${t.slice(0, colon >= 0 ? colon : t.length).trim()}" does not use a known arrow`, s.line, s.column + at, `Arrows: ${ARROW_LIST}.`);
		};
		unknownArrow(right, rightOffset);
		unknownArrow(left, arrowColumn);
		const from = this.use(left, s, 0);
		const to = this.use(right, s, rightOffset);
		if (deactivateSource) this.deactivate(from, s);
		if (activateTarget) this.activate(to);
		for (const id of [from, to]) if (this.pendingDestroy.has(id)) {
			this.pendingDestroy.delete(id);
			this.destroyed.add(id);
		}
		const event = {
			kind: "message",
			from,
			to,
			line: pick.arrow.line,
			head: pick.arrow.head,
			bidirectional: pick.arrow.both,
			text,
			activateTarget,
			deactivateSource,
			sourceLine: s.line
		};
		if (this.numbering) {
			event.number = this.numbering.next;
			this.numbering.next += this.numbering.step;
		}
		this.diagram.events.push(event);
	}
};
function parseSequence(source) {
	const diagram = new Parser(splitStatements(statements(source))).run();
	if (diagram.participants.length === 0) throw new DiagramError("The sequence diagram has no participants", 0, 0, "Add a message such as A->>B: Hello");
	return diagram;
}
// src/diagrams/sequence/render.ts
/**
* Sequence diagrams: geometry to SVG.
*
* Painted back to front: participant boxes and `rect` backgrounds, then
* lifelines, block frames, activations, messages and notes, and the actors
* last so nothing is drawn across a participant's name.
*/
var NUMBER_RADIUS = 9;
function markerFor(head) {
	switch (head) {
		case "arrow": return "arrow";
		case "open": return "open-arrow";
		case "cross": return "cross";
		default: return null;
	}
}
/** The UML robustness and storage icons, drawn in the figure's space above the name. */
function icon(a) {
	const cx = a.x;
	const top = a.top;
	const cls = "dg-actor-figure";
	switch (a.kind) {
		case "boundary": return [el("path", {
			class: `${cls} dg-actor-limbs`,
			d: new PathBuilder().moveTo(cx - 16, top + 5).lineTo(cx - 16, top + 29).moveTo(cx - 16, top + 17).lineTo(cx - 7, top + 17).toString()
		}), el("circle", {
			class: cls,
			cx: cx + 5,
			cy: top + 17,
			r: 12
		})];
		case "control": return [el("circle", {
			class: cls,
			cx,
			cy: top + 19,
			r: 12
		}), el("path", {
			class: `${cls} dg-actor-limbs`,
			d: new PathBuilder().moveTo(cx + 5, top + 3).lineTo(cx - 1, top + 7).lineTo(cx + 5, top + 11).toString()
		})];
		case "entity": return [el("circle", {
			class: cls,
			cx,
			cy: top + 15,
			r: 12
		}), el("line", {
			class: cls,
			x1: cx - 12,
			y1: top + 30,
			x2: cx + 12,
			y2: top + 30
		})];
		case "database": {
			const l = cx - 14;
			const w = 28;
			const t = top + 2;
			const h = 30;
			const ry = 5;
			return [el("path", {
				class: cls,
				d: new PathBuilder().moveTo(l, t + ry).arcTo(w / 2, ry, 0, false, false, l + w, t + ry).lineTo(l + w, t + h - ry).arcTo(w / 2, ry, 0, false, true, l, t + h - ry).close().toString()
			}), el("path", {
				class: `${cls} dg-actor-limbs`,
				d: new PathBuilder().moveTo(l, t + ry).arcTo(w / 2, ry, 0, false, true, l + w, t + ry).toString()
			})];
		}
		case "collections": return [el("rect", {
			class: cls,
			x: cx - 10,
			y: top + 4,
			width: 26,
			height: 20
		}), el("rect", {
			class: cls,
			x: cx - 16,
			y: top + 10,
			width: 26,
			height: 20
		})];
		case "queue": {
			const l = cx - 20;
			const w = 40;
			const t = top + 6;
			const h = 22;
			const rx = 5;
			return [el("path", {
				class: cls,
				d: new PathBuilder().moveTo(l + rx, t).lineTo(l + w - rx, t).arcTo(rx, h / 2, 0, false, true, l + w - rx, t + h).lineTo(l + rx, t + h).arcTo(rx, h / 2, 0, false, true, l + rx, t).close().toString()
			}), el("path", {
				class: `${cls} dg-actor-limbs`,
				d: new PathBuilder().moveTo(l + w - rx, t).arcTo(rx, h / 2, 0, false, false, l + w - rx, t + h).toString()
			})];
		}
		default: return [];
	}
}
function actor(a) {
	if (a.kind !== "actor" && a.kind !== "participant") return el("g", { class: `dg-actor dg-actor-${a.kind}` }, [...icon(a), renderLabel(a.label, a.x, a.top + 34 + 4 + a.label.height / 2, { className: "dg-actor-label" })]);
	if (a.kind === "actor") {
		const cx = a.x;
		const top = a.top;
		const head = 7;
		const neck = top + 14;
		const hips = neck + 13;
		const feet = top + 34;
		const figure = new PathBuilder().moveTo(cx, neck).lineTo(cx, hips).moveTo(cx - 12, neck + 5).lineTo(cx + 12, neck + 5).moveTo(cx, hips).lineTo(cx - 10, feet).moveTo(cx, hips).lineTo(cx + 10, feet);
		return el("g", { class: "dg-actor" }, [
			el("circle", {
				class: "dg-actor-figure",
				cx,
				cy: top + head,
				r: head
			}),
			el("path", {
				class: "dg-actor-figure dg-actor-limbs",
				d: figure.toString()
			}),
			renderLabel(a.label, cx, feet + 4 + a.label.height / 2, { className: "dg-actor-label" })
		]);
	}
	return el("g", { class: "dg-actor" }, [el("rect", {
		class: "dg-actor-box",
		x: a.x - a.width / 2,
		y: a.top,
		width: a.width,
		height: a.height,
		rx: 4,
		ry: 4
	}), renderLabel(a.label, a.x, a.top + a.height / 2, { className: "dg-actor-label" })]);
}
/** A block's outline and section rules: drawn under the activation bars. */
function frame(f) {
	const parts = [el("rect", {
		class: "dg-block",
		x: f.left,
		y: f.top,
		width: f.right - f.left,
		height: f.bottom - f.top
	})];
	for (const section of f.sections) parts.push(el("line", {
		class: "dg-block-sep",
		x1: f.left,
		y1: section.y,
		x2: f.right,
		y2: section.y
	}));
	return el("g", { class: `dg-frame dg-frame-${f.block}` }, parts);
}
/**
* A block's tab and guard texts: drawn over the activation bars, which would
* otherwise cut through a label like "loop" that sits on a lifeline.
*/
function frameLabels(f) {
	const parts = [];
	if (f.tab) {
		const w = f.tabWidth;
		const tab = [
			[f.left, f.top],
			[f.left + w, f.top],
			[f.left + w, f.top + 20 - 6],
			[f.left + w - 6, f.top + 20],
			[f.left, f.top + 20]
		].map(([x, y]) => `${Math.round(x * 100) / 100},${Math.round(y * 100) / 100}`).join(" ");
		parts.push(el("polygon", {
			class: "dg-block-tab",
			points: tab
		}), renderLabel(f.tab, f.left + w / 2, f.top + 10, { className: "dg-block-label" }));
	}
	if (f.guard) parts.push(renderLabel(f.guard, f.left + f.tabWidth + 8, f.top + Math.max(20, f.guard.height) / 2, {
		anchor: "start",
		className: "dg-block-guard"
	}));
	for (const section of f.sections) if (section.guard) parts.push(renderLabel(section.guard, (f.left + f.right) / 2, section.y + 4 + section.guard.height / 2, { className: "dg-block-guard" }));
	return el("g", { class: `dg-frame-labels dg-frame-${f.block}` }, parts.filter((p) => !!p));
}
function message(m, prefix) {
	const kind = markerFor(m.head);
	const end = kind ? `url(#${markerId(prefix, kind)})` : void 0;
	const start = kind && m.bidirectional ? `url(#${markerId(prefix, kind, true)})` : void 0;
	const cls = `dg-message${m.line === "dotted" ? " dg-message-dotted" : ""}`;
	const parts = [];
	if (m.self) {
		const path = new PathBuilder().moveTo(m.x1, m.y).lineTo(m.loopRight, m.y).lineTo(m.loopRight, m.y2).lineTo(m.x2, m.y2);
		parts.push(el("path", {
			class: cls,
			d: path.toString(),
			"marker-end": end,
			"marker-start": start
		}));
	} else parts.push(el("line", {
		class: cls,
		x1: m.x1,
		y1: m.y,
		x2: m.x2,
		y2: m.y,
		"marker-end": end,
		"marker-start": start
	}));
	if (m.label) parts.push(renderLabel(m.label, m.labelX, m.labelY, {
		anchor: m.anchor,
		className: "dg-message-text"
	}));
	if (m.number !== void 0) parts.push(el("circle", {
		class: "dg-number",
		cx: m.x1,
		cy: m.y,
		r: NUMBER_RADIUS
	}), el("text", {
		class: "dg-number-text",
		x: m.x1,
		y: m.y,
		"text-anchor": "middle",
		"dominant-baseline": "central"
	}, [txt(String(m.number))]));
	return el("g", { class: "dg-message-group" }, parts);
}
function renderSequenceLayout(layout, id, title, description) {
	const markers = /* @__PURE__ */ new Set();
	for (const m of layout.messages) {
		const kind = markerFor(m.head);
		if (kind) markers.add(kind);
	}
	const content = [
		el("g", { class: "dg-groups" }, layout.groups.map((g) => el("g", { class: "dg-group" }, [el("rect", {
			class: "dg-group-box",
			x: g.left,
			y: g.top,
			width: g.right - g.left,
			height: g.bottom - g.top,
			rx: 4,
			style: g.color ? `fill:${g.color}` : void 0
		}), g.label ? renderLabel(g.label, (g.left + g.right) / 2, g.top + 4 + g.label.height / 2, { className: "dg-group-label" }) : null]))),
		el("g", { class: "dg-rects" }, layout.rects.map((r) => el("rect", {
			class: "dg-rect",
			x: r.left,
			y: r.top,
			width: r.right - r.left,
			height: r.bottom - r.top,
			style: r.color ? `fill:${r.color}` : void 0
		}))),
		el("g", { class: "dg-lifelines" }, layout.lifelines.filter((l) => l.y2 > l.y1).map((l) => el("line", {
			class: "dg-lifeline",
			x1: l.x,
			y1: l.y1,
			x2: l.x,
			y2: l.y2
		}))),
		el("g", { class: "dg-frames" }, layout.frames.map(frame)),
		el("g", { class: "dg-activations" }, layout.activations.map((a) => el("rect", {
			class: "dg-activation",
			x: a.left,
			y: a.top,
			width: 10,
			height: a.bottom - a.top
		}))),
		el("g", { class: "dg-frame-label-layer" }, layout.frames.map(frameLabels)),
		el("g", { class: "dg-messages" }, layout.messages.map((m) => message(m, id))),
		el("g", { class: "dg-notes" }, layout.notes.map((n) => el("g", { class: "dg-note-group" }, [el("rect", {
			class: "dg-note",
			x: n.left,
			y: n.top,
			width: n.width,
			height: n.height,
			rx: 2
		}), renderLabel(n.label, n.left + n.width / 2, n.top + n.height / 2, { className: "dg-note-text" })]))),
		el("g", { class: "dg-crosses" }, layout.crosses.map((c) => el("path", {
			class: "dg-destroy",
			d: new PathBuilder().moveTo(c.x - 9, c.y - 9).lineTo(c.x + 9, c.y + 9).moveTo(c.x - 9, c.y + 9).lineTo(c.x + 9, c.y - 9).toString()
		}))),
		el("g", { class: "dg-actors" }, layout.actors.map(actor))
	];
	if (layout.dividers.length > 0) content.push(el("g", { class: "dg-dividers" }, layout.dividers.map((d) => {
		const mid = (layout.span.left + layout.span.right) / 2;
		const w = (d.label?.width ?? 0) + 20;
		const h = (d.label?.height ?? 0) + 8;
		return el("g", { class: "dg-divider" }, [
			el("line", {
				class: "dg-divider-line",
				x1: layout.span.left,
				y1: d.y - 1.5,
				x2: layout.span.right,
				y2: d.y - 1.5
			}),
			el("line", {
				class: "dg-divider-line",
				x1: layout.span.left,
				y1: d.y + 1.5,
				x2: layout.span.right,
				y2: d.y + 1.5
			}),
			d.label ? el("rect", {
				class: "dg-divider-box",
				x: mid - w / 2,
				y: d.y - h / 2,
				width: w,
				height: h,
				rx: 3
			}) : null,
			d.label ? renderLabel(d.label, mid, d.y, { className: "dg-divider-text" }) : null
		]);
	})));
	if (layout.delays.some((d) => d.label)) content.push(el("g", { class: "dg-delays" }, layout.delays.filter((d) => d.label).map((d) => renderLabel(d.label, (layout.span.left + layout.span.right) / 2, d.y, { className: "dg-delay-text" }))));
	const body = [];
	if (layout.title) body.push(renderLabel(layout.title.label, layout.title.x, layout.title.y, { className: "dg-title" }));
	body.push(el("g", { transform: `translate(${Math.round(layout.offsetX * 100) / 100},0)` }, content));
	const r = `#${id}`;
	const css = [
		`${r} .dg-title{fill:${v("--dg-text")};font-size:18px;font-weight:bold}`,
		`${r} .dg-actor-box{fill:${v("--dg-actor-fill")};stroke:${v("--dg-actor-stroke")};stroke-width:1.5px}`,
		`${r} .dg-actor-figure{fill:${v("--dg-actor-fill")};stroke:${v("--dg-actor-stroke")};stroke-width:1.5px}`,
		`${r} .dg-actor-limbs{fill:none}`,
		`${r} .dg-actor-label{fill:${v("--dg-text")}}`,
		`${r} .dg-lifeline{stroke:${v("--dg-lifeline")};stroke-width:1px;stroke-dasharray:4 3}`,
		`${r} .dg-activation{fill:${v("--dg-activation-fill")};stroke:${v("--dg-actor-stroke")};stroke-width:1px}`,
		`${r} .dg-message{fill:none;stroke:${v("--dg-line")};stroke-width:1.5px}`,
		`${r} .dg-message-dotted{stroke-dasharray:4 3}`,
		`${r} .dg-message-text{fill:${v("--dg-text")}}`,
		`${r} .dg-number{fill:${v("--dg-line")}}`,
		`${r} .dg-number-text{fill:${v("--dg-number-text")};font-size:11px;font-weight:bold}`,
		`${r} .dg-note{fill:${v("--dg-note-fill")};stroke:${v("--dg-note-stroke")};stroke-width:1px}`,
		`${r} .dg-note-text{fill:${v("--dg-note-text")}}`,
		`${r} .dg-block{fill:none;stroke:${v("--dg-block-stroke")};stroke-width:1.5px}`,
		`${r} .dg-block-tab{fill:${v("--dg-block-label-fill")};stroke:${v("--dg-block-stroke")};stroke-width:1px}`,
		`${r} .dg-block-label{fill:${v("--dg-text")};font-size:13px;font-weight:bold}`,
		`${r} .dg-block-guard{fill:${v("--dg-text-muted")};font-size:13px}`,
		`${r} .dg-block-sep{stroke:${v("--dg-block-stroke")};stroke-width:1px;stroke-dasharray:4 3}`,
		`${r} .dg-rect{fill:${v("--dg-rect-fill")}}`,
		`${r} .dg-group-box{fill:none;stroke:${v("--dg-cluster-stroke")};stroke-width:1px}`,
		`${r} .dg-group-label{fill:${v("--dg-cluster-text")};font-weight:600}`,
		`${r} .dg-destroy{fill:none;stroke:${v("--dg-line")};stroke-width:2px}`,
		...layout.dividers.length > 0 ? [
			`${r} .dg-divider-line{stroke:${v("--dg-block-stroke")};stroke-width:1px}`,
			`${r} .dg-divider-box{fill:${v("--dg-block-label-fill")};stroke:${v("--dg-block-stroke")};stroke-width:1px}`,
			`${r} .dg-divider-text{fill:${v("--dg-text")};font-size:13px;font-weight:bold}`
		] : [],
		...layout.delays.some((d) => d.label) ? [`${r} .dg-delay-text{fill:${v("--dg-text-muted")};font-size:13px;font-style:italic}`] : []
	].join("");
	return documentSvg({
		id,
		type: "sequence",
		width: layout.width,
		height: layout.height,
		title,
		description,
		defs: markerDefs(id, markers),
		body,
		css
	});
}
// src/diagrams/sequence/index.ts
function renderSequence(diagram, measure, id, title) {
	return renderSequenceLayout(layoutSequence(diagram, measure), id, title ?? diagram.accessibility.title ?? diagram.title ?? "Sequence diagram", diagram.accessibility.description);
}
// src/diagrams/mindmap/parser.ts
/**
* Mind maps: a tree written as an indented outline.
*
*     mindmap
*       root((Project))
*         Goals
*           id1[Ship 2.0]
*           ::icon(fa fa-rocket)
*         Risks
*           id2))Deadline((
*
* A node's parent is the nearest node above it that is indented less —
* Mermaid's rule, which tolerates uneven indentation. Every whitespace
* character counts as one column, tabs included. There is one root: a
* second node at the root's level is an error.
*/
var MAX_NODES = 500;
/** Openers in the order they must be tried: longer delimiters first. */
var SHAPES$1 = [
	{
		open: "((",
		close: "))",
		shape: "circle"
	},
	{
		open: "))",
		close: "((",
		shape: "bang"
	},
	{
		open: "{{",
		close: "}}",
		shape: "hexagon"
	},
	{
		open: "(",
		close: ")",
		shape: "rounded"
	},
	{
		open: ")",
		close: "(",
		shape: "cloud"
	},
	{
		open: "[",
		close: "]",
		shape: "square"
	}
];
/** Whether `text` opens a "`markdown string`" that does not close on the same line. */
function opensMarkdown(text) {
	const open = text.indexOf("\"`");
	return open >= 0 && text.indexOf("`\"", open + 2) < 0;
}
/** `"text"` or "`markdown`" as the whole of `text`, or null. */
function unquoteLabel(text) {
	const t = text.trim();
	if (t.length < 2 || !t.startsWith("\"") || !t.endsWith("\"")) return null;
	const inner = t.slice(1, -1);
	if (inner.length >= 2 && inner.startsWith("`") && inner.endsWith("`")) return {
		label: inner.slice(1, -1),
		markdown: true
	};
	return {
		label: inner,
		markdown: false
	};
}
function parseNode(text, s, autoId) {
	let rest = text;
	let icon;
	const classes = [];
	for (;;) {
		const iconMatch = /\s*::icon\(([^)]*)\)\s*$/.exec(rest);
		if (iconMatch && !rest.slice(0, iconMatch.index).endsWith(":")) {
			icon = iconMatch[1].trim();
			rest = rest.slice(0, iconMatch.index);
			continue;
		}
		const classMatch = /\s*:::\s*([\w-]+(?:\s+[\w-]+)*)\s*$/.exec(rest);
		if (classMatch) {
			classes.unshift(...classMatch[1].split(/\s+/));
			rest = rest.slice(0, classMatch.index);
			continue;
		}
		break;
	}
	rest = rest.trimEnd();
	const quoted = unquoteLabel(rest);
	if (quoted) return {
		id: autoId(),
		...quoted,
		shape: "default",
		icon,
		classes
	};
	const start = rest.search(/[[(){}]/);
	if (start < 0) return {
		id: rest,
		label: rest,
		markdown: false,
		shape: "default",
		icon,
		classes
	};
	const spec = SHAPES$1.find((candidate) => rest.startsWith(candidate.open, start));
	if (!spec) throw new DiagramError(`"${rest[start]}" does not start a node shape`, s.line, s.column + start, "Shapes: [square], (rounded), ((circle)), ))bang((, )cloud(, {{hexagon}}");
	if (!rest.endsWith(spec.close) || rest.length < start + spec.open.length + spec.close.length) throw new DiagramError(`The "${spec.open}" shape is not closed at the end of the line`, s.line, s.column + start, `End the node with "${spec.close}", or put text with brackets in quotes: id["text (note)"]`);
	const raw = rest.slice(start + spec.open.length, rest.length - spec.close.length);
	const { label: inner, markdown } = unquoteLabel(raw) ?? {
		label: raw.trim(),
		markdown: false
	};
	if (inner.trim() === "") throw new DiagramError("The node has no text", s.line, s.column + start, `Write id${spec.open}text${spec.close}`);
	const id = rest.slice(0, start).trim();
	return {
		id: id === "" ? autoId() : id,
		label: inner,
		markdown,
		shape: spec.shape,
		icon,
		classes
	};
}
function parseMindmap(source) {
	const list = statements(source);
	const head = list[0];
	const m = head ? /^mindmap\b\s*(.*)$/.exec(head.text) : null;
	if (!head || !m) throw new DiagramError("A mind map starts with \"mindmap\"", head?.line ?? 1, 1);
	if (m[1].trim() !== "") throw new DiagramError(`Unexpected "${m[1].trim()}" after "mindmap"`, head.line, head.column + 8, "Put the root on the next line");
	const accessibility = {};
	let root = null;
	let last = null;
	let count = 0;
	const stack = [];
	const autoId = () => `node-${count}`;
	for (let i = 1; i < list.length; i++) {
		const s = list[i];
		const consumed = accessibilityStatement(list, i, accessibility);
		if (consumed > 0) {
			i += consumed - 1;
			continue;
		}
		const indent = s.column - 1;
		let text = s.text;
		while (opensMarkdown(text)) {
			if (i + 1 >= list.length) throw new DiagramError("The markdown string is not closed", s.line, s.column + text.indexOf("\"`"), "End it with `\"");
			i++;
			text += "\n" + list[i].text;
		}
		const decoration = /^(::icon\(([^)]*)\)|:::\s*([\w-]+(?:\s+[\w-]+)*))$/.exec(text);
		if (decoration) {
			if (!last) throw new DiagramError(`"${text}" comes before any node`, s.line, s.column, "Put it under the node it belongs to");
			if (decoration[2] !== void 0) last.icon = decoration[2].trim();
			else last.classes.push(...decoration[3].split(/\s+/));
			continue;
		}
		const parsed = parseNode(text, s, autoId);
		const node = {
			...parsed,
			children: [],
			line: s.line,
			column: s.column
		};
		while (stack.length > 0 && stack[stack.length - 1].indent >= indent) stack.pop();
		const parent = stack[stack.length - 1];
		if (!parent) {
			if (root) throw new DiagramError(`A mind map has one root; "${parsed.label}" is a second one`, s.line, s.column, `Indent it under "${root.label}" (line ${root.line})`);
			root = node;
		} else parent.node.children.push(node);
		stack.push({
			node,
			indent
		});
		last = node;
		count++;
		if (count > MAX_NODES) throw tooLarge("nodes", count, MAX_NODES);
	}
	if (!root) throw new DiagramError("The mind map is empty", 0, 0, "Add a root node on the line after \"mindmap\"");
	return {
		type: "mindmap",
		root,
		accessibility
	};
}
// src/diagrams/mindmap/render.ts
/**
* Mind maps: the root in the middle, its branches split between the right
* and the left so the two sides are about as tall as each other, each
* branch a horizontal tidy tree in its own colour.
*
* Branches are read clockwise, as on paper: the first ones go down the right
* side from the top, the rest come back up the left. The layout is a pure
* function of the outline and the label sizes — no force simulation, no
* randomness — so the same source always draws the same map.
*/
var ROOT_FONT = {
	...BASE_FONT,
	size: 16,
	weight: "bold"
};
var BRANCH_FONT = {
	...BASE_FONT,
	weight: "bold"
};
var LEAF_FONT = {
	...BASE_FONT,
	size: 13
};
var WRAP = 200;
var FIT = 1.06;
var GAP_X_ROOT = 56;
var GAP_X$1 = 36;
var GAP_Y_BRANCH = 22;
var GAP_Y$1 = 10;
function fontFor(depth) {
	return depth === 0 ? ROOT_FONT : depth === 1 ? BRANCH_FONT : LEAF_FONT;
}
/** The size a shape needs around a label of `w` × `h`. */
function shapeSize(shape, w, h, depth) {
	const px = depth === 0 ? 22 : 14;
	const py = depth === 0 ? 13 : 8;
	switch (shape) {
		case "circle": {
			const d = Math.max(Math.hypot(w, h) + 16, depth === 0 ? 72 : 44);
			return {
				width: d,
				height: d
			};
		}
		case "bang": {
			const a = (w / 2 + 8) * Math.SQRT2 * 1.3;
			const b = (h / 2 + 6) * Math.SQRT2 * 1.3;
			return {
				width: a * 2,
				height: b * 2
			};
		}
		case "cloud": return {
			width: w + px * 2 + 18,
			height: h + py * 2 + 16
		};
		case "hexagon": {
			const height = h + py * 2;
			return {
				width: w + px * 2 + height / 2,
				height
			};
		}
		default: return {
			width: w + px * 2,
			height: h + py * 2
		};
	}
}
function layoutTree(node, depth, branch, measure) {
	const font = fontFor(depth);
	const label = measureLabel(wrapLabel(parseLabel(node.label, { markdown: node.markdown }), WRAP, font, measure), font, measure);
	const size = shapeSize(node.shape, label.width * FIT, label.height, depth);
	const children = node.children.map((child, i) => layoutTree(child, depth + 1, depth === 0 ? i : branch, measure));
	const gap = depth === 0 ? GAP_Y_BRANCH : GAP_Y$1;
	const span = children.reduce((sum, c) => sum + c.block, 0) + gap * Math.max(0, children.length - 1);
	return {
		node,
		depth,
		branch,
		label,
		...size,
		x: 0,
		y: 0,
		block: Math.max(size.height, span),
		children
	};
}
/** Places a subtree with its near edge at `edge`, growing to the right (side 1) or the left (-1) from `top`. */
function place$1(n, side, edge, top) {
	n.x = edge + side * n.width / 2;
	n.y = top + n.block / 2;
	const gap = n.depth === 0 ? GAP_Y_BRANCH : GAP_Y$1;
	const span = n.children.reduce((sum, c) => sum + c.block, 0) + gap * Math.max(0, n.children.length - 1);
	let childTop = top + (n.block - span) / 2;
	const next = n.x + side * (n.width / 2 + GAP_X$1);
	for (const child of n.children) {
		place$1(child, side, next, childTop);
		childTop += child.block + gap;
	}
}
/**
* How many first branches go to the right: the split whose two sides are
* closest in height, preferring the right side on a tie.
*/
function split(blocks) {
	if (blocks.length <= 1) return blocks.length;
	const total = blocks.reduce((a, b) => a + b, 0);
	let best = 1;
	let bestDiff = Infinity;
	let acc = 0;
	for (let k = 1; k <= blocks.length; k++) {
		acc += blocks[k - 1];
		const diff = Math.abs(acc - (total - acc));
		if (diff < bestDiff - 1e-9) {
			best = k;
			bestDiff = diff;
		}
	}
	return Math.min(best, blocks.length - 1);
}
function cloudPath(x, y, w, h) {
	const bump = 7;
	const left = x - w / 2 + bump;
	const top = y - h / 2 + bump;
	const iw = w - 14;
	const ih = h - 14;
	const corners = [
		{
			x: left,
			y: top
		},
		{
			x: left + iw,
			y: top
		},
		{
			x: left + iw,
			y: top + ih
		},
		{
			x: left,
			y: top + ih
		}
	];
	const path = new PathBuilder().moveTo(left, top);
	corners.forEach((from, i) => {
		const to = corners[(i + 1) % 4];
		const length = Math.hypot(to.x - from.x, to.y - from.y);
		const count = Math.max(1, Math.round(length / 26));
		const chord = length / count;
		for (let k = 1; k <= count; k++) {
			const px = from.x + (to.x - from.x) * k / count;
			const py = from.y + (to.y - from.y) * k / count;
			path.arcTo(chord * .6, chord * .6, 0, false, true, px, py);
		}
	});
	return path.close().toString();
}
function bangPath(x, y, w, h) {
	const ax = w / 2;
	const ay = h / 2;
	const perimeter = Math.PI * (ax + ay);
	const spikes = Math.max(10, Math.min(28, Math.round(perimeter / 30)));
	const path = new PathBuilder();
	for (let i = 0; i < spikes * 2; i++) {
		const angle = -Math.PI / 2 + i * Math.PI / spikes;
		const r = i % 2 === 0 ? 1 : .8;
		const px = x + Math.cos(angle) * ax * r;
		const py = y + Math.sin(angle) * ay * r;
		if (i === 0) path.moveTo(px, py);
		else path.lineTo(px, py);
	}
	return path.close().toString();
}
function defaultPath(x, y, w, h) {
	const r = 6;
	const l = x - w / 2;
	const t = y - h / 2;
	return new PathBuilder().moveTo(l, t + h).lineTo(l, t + r).quadTo(l, t, l + r, t).lineTo(l + w - r, t).quadTo(l + w, t, l + w, t + r).lineTo(l + w, t + h).close().toString();
}
function drawNode(n, colour) {
	const style = colour ? `fill:${colour};stroke:${colour}` : void 0;
	const box = {
		x: n.x,
		y: n.y,
		width: n.width,
		height: n.height
	};
	const cls = "dg-mm-shape";
	switch (n.depth === 0 && n.node.shape === "default" ? "rounded" : n.node.shape) {
		case "square": return [drawShape("rect", box, {
			className: cls,
			style
		})];
		case "rounded": return [el("rect", {
			class: cls,
			style,
			x: n.x - n.width / 2,
			y: n.y - n.height / 2,
			width: n.width,
			height: n.height,
			rx: 10,
			ry: 10
		})];
		case "circle": return [drawShape("circle", box, {
			className: cls,
			style
		})];
		case "hexagon": return [drawShape("hexagon", box, {
			className: cls,
			style
		})];
		case "cloud": return [el("path", {
			class: cls,
			style,
			d: cloudPath(n.x, n.y, n.width, n.height)
		})];
		case "bang": return [el("path", {
			class: cls,
			style,
			d: bangPath(n.x, n.y, n.width, n.height)
		})];
		default: return [el("path", {
			class: `${cls} dg-mm-default`,
			style: colour ? `fill:${colour}` : void 0,
			d: defaultPath(n.x, n.y, n.width, n.height)
		}), el("line", {
			class: "dg-mm-bar",
			x1: n.x - n.width / 2,
			y1: n.y + n.height / 2,
			x2: n.x + n.width / 2,
			y2: n.y + n.height / 2,
			style: colour ? `stroke:${colour}` : void 0
		})];
	}
}
function renderMindmap(diagram, measure, id, title) {
	const root = layoutTree(diagram.root, 0, -1, measure);
	const k = split(root.children.map((c) => c.block));
	const right = root.children.slice(0, k);
	const left = root.children.slice(k).reverse();
	const sideHeight = (list) => list.reduce((sum, c) => sum + c.block, 0) + GAP_Y_BRANCH * Math.max(0, list.length - 1);
	root.x = 0;
	root.y = 0;
	let top = -sideHeight(right) / 2;
	for (const child of right) {
		place$1(child, 1, root.width / 2 + GAP_X_ROOT, top);
		top += child.block + GAP_Y_BRANCH;
	}
	top = -sideHeight(left) / 2;
	for (const child of left) {
		place$1(child, -1, -root.width / 2 - GAP_X_ROOT, top);
		top += child.block + GAP_Y_BRANCH;
	}
	const all = [];
	const walk = (n) => {
		all.push(n);
		n.children.forEach(walk);
	};
	walk(root);
	const minX = Math.min(...all.map((n) => n.x - n.width / 2));
	const maxX = Math.max(...all.map((n) => n.x + n.width / 2));
	const minY = Math.min(...all.map((n) => n.y - n.height / 2));
	const maxY = Math.max(...all.map((n) => n.y + n.height / 2));
	const edges = [];
	const nodes = [];
	for (const n of all) {
		const colour = n.depth === 0 ? void 0 : paletteVar(n.branch);
		for (const child of n.children) {
			const side = child.x >= n.x ? 1 : -1;
			const x0 = n.x + side * n.width / 2;
			const x1 = child.x - side * child.width / 2;
			const dx = (x1 - x0) / 2;
			const path = new PathBuilder().moveTo(x0, n.y).curveTo(x0 + dx, n.y, x1 - dx, child.y, x1, child.y);
			edges.push(el("path", {
				class: `dg-mm-edge dg-mm-edge-${Math.min(child.depth, 3)}`,
				d: path.toString(),
				style: `stroke:${paletteVar(child.branch)}`
			}));
		}
		const classes = [
			"dg-node",
			"dg-mm-node",
			n.depth === 0 ? "dg-mm-root" : `dg-mm-depth-${Math.min(n.depth, 2)}`
		];
		nodes.push(el("g", {
			class: classes.join(" "),
			"data-id": /^[\w.:-]+$/.test(n.node.id) ? n.node.id : void 0
		}, [...drawNode(n, colour), renderLabel(n.label, n.x, n.y, { className: n.depth === 0 ? "dg-mm-root-text" : "dg-mm-text" })]));
	}
	const r = `#${id}`;
	const css = [
		`${r} .dg-mm-edge{fill:none;stroke-linecap:round}`,
		`${r} .dg-mm-edge-1{stroke-width:3px}`,
		`${r} .dg-mm-edge-2{stroke-width:2px}`,
		`${r} .dg-mm-edge-3{stroke-width:1.5px}`,
		`${r} .dg-mm-shape{stroke-width:1.5px}`,
		`${r} .dg-mm-root .dg-mm-shape{fill:${v("--dg-node-fill")};stroke:${v("--dg-node-stroke")};stroke-width:2px}`,
		`${r} .dg-mm-depth-1 .dg-mm-shape{fill-opacity:0.24;stroke-width:2px}`,
		`${r} .dg-mm-depth-2 .dg-mm-shape{fill-opacity:0.1}`,
		`${r} .dg-mm-bar{stroke-width:3px;stroke-linecap:round}`,
		`${r} .dg-mm-depth-2 .dg-mm-bar{stroke-width:2px}`,
		`${r} .dg-mm-text{fill:${v("--dg-text")}}`,
		`${r} .dg-mm-depth-2 .dg-mm-text{font-size:13px}`,
		`${r} .dg-mm-root-text{fill:${v("--dg-node-text")};font-size:16px;font-weight:bold}`,
		`${r} .dg-mm-depth-1 .dg-mm-text{font-weight:bold}`
	].join("");
	return documentSvg({
		id,
		type: "mindmap",
		width: maxX - minX,
		height: maxY - minY,
		title: title ?? diagram.accessibility.title ?? "Mind map",
		description: diagram.accessibility.description,
		body: [el("g", { transform: `translate(${num(-minX)},${num(-minY)})` }, [el("g", { class: "dg-mm-edges" }, edges), ...nodes])],
		css
	});
}
const engines = new Map([
	["flowchart", [parseFlowchart, renderFlowchart]], ["graph", [parseFlowchart, renderFlowchart]],
	["sequenceDiagram", [parseSequence, renderSequence]], ["gantt", [parseGantt, renderGantt]], ["mindmap", [parseMindmap, renderMindmap]]
]);
return (source, id) => {
	const engine = engines.get(header(source)?.keyword);

	if (! engine) return null;
	return engine[1](engine[0](source), defaultMeasurer(), id).svg;
};
})();
