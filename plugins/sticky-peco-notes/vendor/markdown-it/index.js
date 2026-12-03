/* markdown-it 15.0.3 | Vitaly Puzrin, Alex Kocharin | MIT License. See README.md. */
import { callable } from './common/utils.js'
import MarkdownIt from './markdownit.js'

/**
 * Default package export.
 *
 * For backward compatibility, the {@link MarkdownIt} class is wrapped so
 * legacy code can call it without `new`. New code should instantiate it as a
 * regular class with `new`. The compatibility wrapper may be removed in a
 * future release.
 *
 * @category Main
 */
const MarkdownItCallable = callable(MarkdownIt)

export default MarkdownItCallable
