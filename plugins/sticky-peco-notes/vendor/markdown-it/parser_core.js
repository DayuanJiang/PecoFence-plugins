/* markdown-it 15.0.3 | Vitaly Puzrin, Alex Kocharin | MIT License. See README.md. */
import Ruler from './ruler.js'
import StateCore from './rules_core/state_core.js'

import r_normalize from './rules_core/normalize.js'
import r_block from './rules_core/block.js'
import r_strip_references from './rules_core/strip_references.js'
import r_inline from './rules_core/inline.js'
import r_replacements from './rules_core/replacements.js'
import r_smartquotes from './rules_core/smartquotes.js'
import r_text_join from './rules_core/text_join.js'

const _rules

= [
  ['normalize', r_normalize],
  ['block', r_block],
  ['strip_references', r_strip_references],
  ['inline', r_inline],
  ['replacements', r_replacements],
  ['smartquotes', r_smartquotes],
  // `text_join` finds `text_special` tokens (for escape sequences)
  // and joins them with the rest of the text
  ['text_join', r_text_join]
]

/**
 * Top-level rules executor. Glues block/inline parsers and does intermediate
 * transformations.
 */
class ParserCore {
  /**
   * {@link Ruler} instance. Keep configuration of core rules.
   */
  ruler = new Ruler()

  State = StateCore

  constructor () {
    for (let i = 0; i < _rules.length; i++) {
      this.ruler.push(_rules[i][0], _rules[i][1])
    }
  }

  /**
   * Executes core chain rules.
   */
  process (state){
    const rules = this.ruler.getRules('')

    for (let i = 0, l = rules.length; i < l; i++) {
      rules[i](state)
    }
  }
}

export default ParserCore
