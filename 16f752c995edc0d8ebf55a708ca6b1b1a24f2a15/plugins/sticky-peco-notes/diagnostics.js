"use strict";

const syntaxLabels = {
	en: {
		label: "Syntax", clear: "No issues found", line: "Line", more: "Showing the first 100 issues.",
		large: "Syntax checks cover up to 524,288 UTF-16 units.", failed: "Could not parse this note.",
		fence: "Close this code block with a matching fence.", heading: "Add a space after the heading marks.",
		depth: "Headings use one to six # marks.", link: "Finish the link with a closing parenthesis.",
		target: "Check the heading name in this link.", tips: "# Heading   ·   **bold**   ·   - [ ] task   ·   [label](#heading)"
	},
	"zh-TW": {
		label: "語法", clear: "未發現問題", line: "行", more: "僅顯示前 100 項。",
		large: "筆記超過 524,288 個字元，已略過語法檢查。", failed: "無法解析這份筆記。",
		fence: "請用相同的符號結束程式碼區塊。", heading: "標題的 # 後要加空格。",
		depth: "標題只能用一到六個 #。", link: "請在連結網址後補上右括號。",
		target: "找不到連結指向的標題，請檢查標題名稱。", tips: "# 標題   ·   **粗體**   ·   - [ ] 待辦   ·   [文字](#標題)"
	},
	"zh-CN": {
		label: "语法", clear: "未发现问题", line: "行", more: "仅显示前 100 项。",
		large: "笔记超过 524,288 个字符，已跳过语法检查。", failed: "无法解析这篇笔记。",
		fence: "请用相同的符号结束代码块。", heading: "标题的 # 后要加空格。",
		depth: "标题只能用一到六个 #。", link: "请在链接地址后补上右括号。",
		target: "找不到链接指向的标题，请检查标题名称。", tips: "# 标题   ·   **粗体**   ·   - [ ] 待办   ·   [文字](#标题)"
	}
};

// Markdown treats many typos as plain text. Report suggestions without changing the source.
function checkMarkdown(text, strings = syntaxLabels.en) {
	if (text.length > 524288) throw new Error(strings.large);
	const tokens = parseMarkdown(editorText(text));
	const headings = new Map(), issues = [];
	let truncated = false;

	function report(code, row) {
		if (issues.length === 100) truncated = true;
		else issues.push({ code, line: row + 1, message: strings[code] });
	}

	for (const [i, token] of tokens.entries()) {
		if (token.type === "heading_open") headingId(inlineText(tokens[i + 1].children), headings);
	}

	for (const [i, token] of tokens.entries()) {
		if (truncated) break;
		if (token.type === "fence") {
			const [start, end] = token.map;
			const bodyLines = token.content ? token.content.replace(/\n$/, "").split("\n").length : 0;

			if (end - start < bodyLines + 2) report("fence", start);
		}

		if (token.type !== "inline" || ! token.map) continue;
		let row = token.map[0];
		const lines = token.content.split("\n");

		if (tokens[i - 1]?.type === "paragraph_open") {
			if (/^#{7,}(?:\s|$)/.test(lines[0])) report("depth", row);
			else if (/^#{1,6}[^\s#\d]/.test(lines[0])) report("heading", row);
		}

		// Inline code and valid link destinations are separate tokens, not ordinary text.
		for (const child of token.children) {
			if (child.type === "softbreak" || child.type === "hardbreak") row++;
			if (child.type === "link_open") {
				const href = child.attrGet("href") || "";
				const section = href.startsWith("#") && notebookLink(href, null)?.section;

				if (section && ! headings.has(section)) report("target", row);
			}
			if (child.type === "text") {
				const at = child.content.lastIndexOf("](");

				if (at > 0 && child.content.lastIndexOf("[", at) >= 0 && ! child.content.includes(")", at)
					&& ! lines[row - token.map[0]]?.includes("\\[")) report("link", row);
			}
		}
	}

	return { issues, truncated };
}

let syntaxTimer = 0, checkedText = null, checkedLabels = null;

function updateMarkdownCheck() {
	const available = visible && ! ui.editPane.hidden && (mode === "quick" ? ui.noteFormat.value === "md" : /\.md$/i.test(name));
	const strings = syntaxLabels[document.documentElement.lang] || syntaxLabels.en;

	ui.check.hidden = ! available;
	ui.diagnostics.hidden = ! available || ui.check.getAttribute("aria-expanded") !== "true";
	if (available && checkedText === ui.editor.value && checkedLabels === strings) return;
	clearTimeout(syntaxTimer);
	checkedText = null;
	ui.issues.replaceChildren();
	if (! available) return;
	checkedText = ui.editor.value;
	checkedLabels = strings;
	ui.check.textContent = strings.label + " …";
	ui.syntaxTips.textContent = strings.tips;
	syntaxTimer = setTimeout(() => {
		try {
			const { issues, truncated } = checkMarkdown(checkedText, strings);

			ui.check.textContent = strings.label + (issues.length ? " · " + issues.length + (truncated ? "+" : "") : " ✓");
			if (! issues.length) ui.issues.textContent = strings.clear;
			for (const issue of issues) {
				const button = document.createElement("button");

				button.type = "button";
				button.dataset.line = issue.line;
				button.textContent = strings.line + " " + issue.line + " · " + issue.message;
				ui.issues.append(button);
			}
			if (truncated) ui.issues.append(strings.more);
		}
		catch (error) {
			ui.check.textContent = strings.label + " !";
			ui.issues.textContent = error.message === strings.large ? strings.large : strings.failed;
		}
	}, 300);
}

function bindMarkdownCheck() {
	ui.check.onclick = () => {
		ui.diagnostics.hidden = ! ui.diagnostics.hidden;
		ui.check.setAttribute("aria-expanded", String(! ui.diagnostics.hidden));
	};
	ui.issues.onclick = event => {
		const line = Number(event.target.dataset.line);

		if (! line || checkedText !== ui.editor.value) return;
		const lines = checkedText.split("\n");
		const start = lines.slice(0, line - 1).reduce((offset, value) => offset + value.length + 1, 0);
		const mirror = ui.changeLines.cloneNode(false);
		const marker = document.createElement("span");

		// Measure wrapped lines using the editor gutter's typography and available width.
		mirror.removeAttribute("id");
		mirror.className = "line-measure";
		marker.textContent = "\u200b";
		mirror.append(checkedText.slice(0, start), marker);
		ui.editPane.append(mirror);
		const top = marker.offsetTop;
		mirror.remove();
		ui.editor.focus();
		ui.editor.setSelectionRange(start, start + lines[line - 1].length);
		ui.editor.scrollTop = top - ui.editor.clientHeight / 3;
	};
}
