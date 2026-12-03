"use strict";

const languageLabels = {
	js: "JavaScript", javascript: "JavaScript", ts: "TypeScript", typescript: "TypeScript", py: "Python",
	cpp: "C++", csharp: "C#", cs: "C#", fsharp: "F#", sh: "Shell", bash: "Bash", ps1: "PowerShell",
	powershell: "PowerShell", html: "HTML", xml: "XML", json: "JSON", yaml: "YAML", sql: "SQL", c: "C"
};
const grammarAliases = new Map([["c++", "cpp"], ["c#", "csharp"], ["f#", "fsharp"], ["ps1", "powershell"], ["shellscript", "bash"], ["yml", "yaml"], ["systemverilog", "verilog"]]);

function appendCodeTokens(parent, tokens) {
	for (const token of [].concat(tokens)) {
		if (typeof token === "string") {
			parent.append(token);
			continue;
		}

		const span = document.createElement("span");

		span.classList.add("token", token.type, ...[].concat(token.alias || []).filter(alias => /^[\w-]+$/.test(alias)));
		appendCodeTokens(span, token.content);
		parent.append(span);
	}

}

function drawingSvg(svg, id = "") {
	if (! svg || /<!DOCTYPE|<\?xml-stylesheet/i.test(svg)) return null;

	// Copy drawing primitives into the page. Links, embedded content and inline CSS stay out.
	const namespace = "http://www.w3.org/2000/svg";
	const parsed = new DOMParser().parseFromString(svg, "application/xml").documentElement;
	const tags = new Set("svg title desc defs marker path g rect circle ellipse polygon polyline line text tspan".split(" "));
	const geometry = new Set("width height viewBox preserveAspectRatio markerUnits orient refX refY markerWidth markerHeight d transform x y x1 y1 x2 y2 cx cy r rx ry dx dy points text-anchor dominant-baseline stroke-width stroke-dasharray stroke-linecap stroke-linejoin fill-rule fill-opacity stroke-opacity opacity font-family font-weight font-size".split(" "));
	const paint = /^(?:#[\da-f]{3,8}|[a-z]+|rgba?\([\d.,%\s]+\))$/i;
	let count = 0;

	function copy(node) {
		if (++count > 12000) throw new Error("SVG too large");
		if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.textContent);
		if (node.namespaceURI !== namespace || (! tags.has(node.localName) && node.localName !== "a")) return null;

		const element = (node.localName === "a") ? document.createDocumentFragment() : document.createElementNS(namespace, node.localName);

		if (element.nodeType === Node.ELEMENT_NODE) for (const { name, value } of node.attributes) {
			if (geometry.has(name)) element.setAttribute(name, value);
			else if (/^(fill|stroke|color)$/.test(name) && paint.test(value)) element.setAttribute(name, value);
			else if (id && name === "class") element.setAttribute(name, value.split(/\s+/).filter(c => /^dg(?:-[\w-]+)?$/.test(c)).join(" "));
			else if (id && (name === "id" || name === "aria-labelledby") && (value === id || value.startsWith(id + "-"))) element.setAttribute(name, value);
			else if (id && /^marker-(?:start|end)$/.test(name) && value.startsWith("url(#" + id + "-") && /^url\(#[\w-]+\)$/.test(value)) element.setAttribute(name, value);
			else if (name === "style") for (const declaration of value.split(";")) {
				const pair = /^(fill|stroke|color):\s*(#[\da-f]{3,8}|[a-z]+|var\(--dg-[\w-]+,\s*#[\da-f]{3,8}\)|rgba?\([\d.,%\s]+\))$/i.exec(declaration.trim());

				if (pair && (id || paint.test(pair[2]))) element.setAttribute(pair[1], pair[2]);
			}

		}

		for (const child of node.childNodes) {
			const safe = copy(child);

			if (safe) element.append(safe);
		}

		return element;
	}

	if (parsed.localName !== "svg" || parsed.namespaceURI !== namespace) return null;

	const drawing = copy(parsed);

	if (! drawing.querySelector("rect,circle,ellipse,line,polyline,polygon,path,text")) return null;
	drawing.setAttribute("role", "img");
	return drawing;
}

function renderFence(token, strings, id) {
	const block = document.createElement("figure");
	const caption = document.createElement("figcaption");
	const pre = document.createElement("pre");
	const code = document.createElement("code");
	const info = token.info.trim().split(/\s+/, 1)[0];
	const language = (/^[\w+#.-]{1,64}$/.test(info)) ? info.toLowerCase() : "";
	const grammar = grammarAliases.get(language) || language;

	block.className = "code-block";
	caption.textContent = (language === "mermaid") ? "Mermaid" : (Object.hasOwn(languageLabels, language) ? languageLabels[language] : info.slice(0, 64)) || strings.plainCode;
	block.append(caption);
	if (language) code.className = "language-" + language;
	try {
		if (language === "mermaid" && token.content.length <= 32000) {
			const svg = drawingSvg(renderNoteDiagram(token.content, id), id);

			if (svg) {
				block.classList.add("diagram");
				block.append(svg);
				return block;
			}

		}

		else if (token.content.length <= 64000 && Object.hasOwn(Prism.languages, grammar) && typeof Prism.languages[grammar] === "object") {
			const env = { code: token.content, language: grammar, grammar: Prism.languages[grammar] };

			Prism.hooks.run("before-tokenize", env);
			env.tokens = Prism.tokenize(env.code, env.grammar);
			Prism.hooks.run("after-tokenize", env);
			appendCodeTokens(code, env.tokens);
		}

	}

	catch {
		code.textContent = token.content;
	}

	if (language === "mermaid") caption.textContent = "Mermaid · " + strings.diagramSource;
	if (! code.hasChildNodes()) code.textContent = token.content;
	pre.append(code);
	block.append(pre);
	return block;
}
