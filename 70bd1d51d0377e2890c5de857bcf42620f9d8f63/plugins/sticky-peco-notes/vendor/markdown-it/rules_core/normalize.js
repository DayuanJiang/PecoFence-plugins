/* markdown-it 15.0.3 | Vitaly Puzrin, Alex Kocharin | MIT License. See README.md. */
// Normalize input string

// spec.commonmark.org/0.29/#line-ending
const UNNORMALIZED_NEWLINE_RE = /\r\n?/g
const NULL_RE = /\0/g

export default function normalize (state){
  let str

  // Normalize newlines
  str = state.src.replace(UNNORMALIZED_NEWLINE_RE, '\n')

  // Replace NULL characters
  str = str.replace(NULL_RE, '\uFFFD')

  state.src = str
}
