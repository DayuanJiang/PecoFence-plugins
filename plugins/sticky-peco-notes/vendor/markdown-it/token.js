/* markdown-it 15.0.3 | Vitaly Puzrin, Alex Kocharin | MIT License. See README.md. */
// Token class

/** @inline */

/** @inline */

/**
 * Represents one item in the parsed token stream, storing parsed data and
 * providing helpers for managing HTML attributes.
 */
class Token {
  /**
   * Type of the token (string, e.g. "paragraph_open")
   */

  /**
   * html tag name, e.g. "p"
   */

  /** Html attributes. Format: `[ [ name1, value1 ], [ name2, value2 ] ]` */

  /**
   * Source map info. Format: `[ line_begin, line_end ]`
   */
  map= null

  /**
   * Level change (number in {-1, 0, 1} set), where:
   *
   * -  `1` means the tag is opening
   * -  `0` means the tag is self-closing
   * - `-1` means the tag is closing
   */

  /**
   * nesting level, the same as `state.level`
   */
  level = 0

  /**
   * An array of child nodes (inline and img tokens)
   */
  children= null

  /**
   * In a case of self-closing tag (code, html, fence, etc.),
   * it has contents of this tag.
   */
  content = ''

  /**
   * '*' or '_' for emphasis, fence string for fence, etc.
   */
  markup = ''

  /**
   * Additional information:
   *
   * - Info string for "fence" tokens
   * - The value "auto" for autolink "link_open" and "link_close" tokens
   * - The string value of the item marker for ordered-list "list_item_open" tokens
   */
  info = ''

  /** A place for plugins to store an arbitrary data */

  /**
   * True for block-level tokens, false for inline tokens.
   * Used in renderer to calculate line breaks
   */
  block = false

  /**
   * If it's true, ignore this element when rendering. Used for tight lists
   * to hide paragraphs.
   */
  hidden = false

  constructor (type, tag, nesting) {
    this.type = type
    this.tag = tag

    this.attrs = null

    this.nesting = nesting

    this.meta = null
  }

  /**
   * Search attribute index by name.
   */
  attrIndex (name){
    if (!this.attrs) { return -1 }

    const attrs = this.attrs

    for (let i = 0, len = attrs.length; i < len; i++) {
      if (attrs[i][0] === name) { return i }
    }
    return -1
  }

  /**
   * Add `[ name, value ]` attribute to list. Init attrs if necessary
   */
  attrPush (attrData){
    if (this.attrs) {
      this.attrs.push(attrData)
    } else {
      this.attrs = [attrData]
    }
  }

  /**
   * Set `name` attribute to `value`. Override old value if exists.
   */
  attrSet (name, value){
    const idx = this.attrIndex(name)
    const attrData= [name, value]

    if (idx < 0) {
      this.attrPush(attrData)
    } else {
      this.attrs[idx] = attrData
    }
  }

  /**
   * Get the value of attribute `name`, or null if it does not exist.
   */
  attrGet (name){
    const idx = this.attrIndex(name)
    let value = null
    if (idx >= 0) {
      value = this.attrs[idx][1]
    }
    return value
  }

  /**
   * Join value to existing attribute via space. Or create new attribute if not
   * exists. Useful to operate with token classes.
   */
  attrJoin (name, value){
    const idx = this.attrIndex(name)

    if (idx < 0) {
      this.attrPush([name, value])
    } else {
      this.attrs[idx][1] = `${this.attrs[idx][1]} ${value}`
    }
  }
}

export default Token
