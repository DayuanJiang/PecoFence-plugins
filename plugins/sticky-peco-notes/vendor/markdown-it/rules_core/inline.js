/* markdown-it 15.0.3 | Vitaly Puzrin, Alex Kocharin | MIT License. See README.md. */
export default function inline (state){
  const tokens = state.tokens

  // Parse inlines
  for (let i = 0, l = tokens.length; i < l; i++) {
    const tok = tokens[i]
    if (tok.type === 'inline') {
      state.md.inline.parse(tok.content, state.md, state.env, tok.children)
    }
  }
}
