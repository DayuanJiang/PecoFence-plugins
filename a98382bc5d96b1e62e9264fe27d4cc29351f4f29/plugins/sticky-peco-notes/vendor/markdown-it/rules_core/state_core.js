/* markdown-it 15.0.3 | Vitaly Puzrin, Alex Kocharin | MIT License. See README.md. */
import Token from '../token.js'

/** Mutable state passed through the core rules chain. */
class StateCore {

  tokens= []
  inlineMode = false

  // re-export Token class to use in core rules
  Token = Token

  constructor (src, md, env) {
    this.src = src
    this.env = env
    this.md = md // link to parser instance
  }
}

export default StateCore
