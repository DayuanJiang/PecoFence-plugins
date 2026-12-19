let template;

export function decodeHTMLStrict(reference) {
	if (! /^&[a-z][a-z0-9]*;$/i.test(reference)) return reference;
	template ??= document.createElement("template");

	// Attribute decoding preserves unknown names, including ones with a valid prefix.
	template.innerHTML = '<i title="' + reference + '"></i>';
	return template.content.firstChild.getAttribute("title");
}
