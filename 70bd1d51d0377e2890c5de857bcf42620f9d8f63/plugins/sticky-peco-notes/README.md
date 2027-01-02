# StickyPecoNotes 自黏便籤

A new fence opens in **Quick notes**. Press **＋** to start a note. Each fence has its own notebook. Expand a note in the sidebar to see its MD or TXT content and its images. A new note is titled with its local creation time in 24-hour `yyyy/mm/dd-hh:mm:ss` format. Clearing the title when renaming restores that time. **Rename note** changes the displayed title immediately. **Save** or **Ctrl+S** writes the title to the note. Its ID and storage filename stay the same. Use **MD / TXT** to change the format. Press **×** to close a tab. Choose **Discard draft** to keep the saved version, or **Cancel** to keep editing. Closing a new, untouched note discards the blank tab. **Delete note** removes the note and its private attachments.

In a Quick **MD** note, paste a PNG, JPEG or WebP with **Ctrl+V** in the editor. **View** shows the result. For an image copied in File Explorer the note keeps its original path. Its preview needs a PecoFence version with `pf.folder.url()` and permission for the source folder. A missing or inaccessible original shows its path. A screenshot pasted as pixels can be previewed immediately. **Ctrl+S** or **Save** stores it with the note. Discarding the draft leaves no attachment. If the fence restarts before you save, paste the screenshot again. **TXT** accepts plain text.

Click the note title to open its content. Expand the arrow to see one **【md】title** or **【txt】title** entry and the **Images** group. Right-click either row to rename or delete that note. The format prefix is read-only while renaming. Use the format selector in the content editor to change it. Confirming deletion removes the whole note. This removes its private attachments and leaves original files in place. Right-click empty space in the sidebar to create a note.

Expand an image to see its thumbnail. The context menu on an image name or thumbnail offers **Delete image** only. Images keep their saved names. An unnamed screenshot uses its image ID and format (for example, `0123456789abcdef.png`). Removing the last Markdown reference still keeps the image with the note on Save, even on its first save.

Confirm **Delete image** to remove the selected attachment from the draft. **Save** commits the removal. Discarding the draft restores a previously saved attachment. Deleting an image leaves its Markdown text intact and preserves any original file outside the notebook.

To work on files with your editor or AI, use the bottom-left mode button to switch to **Project**. Then choose **Open project folder**, or continue in your last project. Each mode remembers its own tabs. An existing fence with a project or pending project drafts opens in Project mode on upgrade.

Quick notes are saved locally under PecoFence’s `plugins-data/sticky-peco-notes/`. The index is `<fence-id>-index.json`. Each new note stores its full ID (`<fence-id>-<yyyymmddhhmmssmmm>-<UUIDv4>`), custom title, display order, format and text in JSON. To fit PecoFence’s 64-character filename limit, the data filename uses the fence ID, timestamp and first four UUID digits. The plugin checks for filename collisions before assigning an ID. Renaming a note keeps its ID and filename. The index can be rebuilt from those files. Uninstalling the plugin removes these private notes. Project notes live in the folder you chose.

PecoFence draws the fence material and native title. Changes to the fence tint, opacity and title appearance apply there. The editor and preview use the light or dark text selected by PecoFence for this fence.

Choose a project folder. The sidebar shows UTF-8 `.md` and `.txt` files, including uppercase extensions. A folder appears when the notebook finds a matching file in it or any of its subfolders. Click a file to open it in a tab. Click a folder to choose where **＋** creates a file. Click the project name or the empty space below the file list to choose the root. You can change the destination while the filename field is open. Each tab has its own **×**. Scroll the tab strip horizontally to reach more notes. A dot beside a filename indicates unsaved edits. In the editor, a thin bar marks changed lines and a short notch marks a deletion. In both modes, **Save** or **Ctrl+S** writes only the active note. Other edited tabs keep their dots. Reopening the fence restores pending edits as drafts. **Recycle file** shows the active file’s relative path for confirmation and moves it to the Windows Recycle Bin. Save or resolve any draft before recycling its file.

Choose folders in the fence. Hover over **Folder** to see the path or click to change it. The fence remembers the last project it opened. A path only typed in an old setting and never opened may need to be selected once. Use **Allow folder access** to renew permission. Switching waits for pending drafts to be saved or resolved. Existing notes stay where they were.

While editing Markdown, **Syntax** shows the number of suggestions. Open it for examples and click a line to select its source. The check uses the preview parser to flag likely heading, link, local section and code fence mistakes. It leaves the text untouched and never blocks saving. It skips plain text and notes over 524,288 UTF-16 units and displays up to 100 suggestions.

**View** renders Markdown offline, including tables, quotes, nested lists, task checkboxes, emphasis, strikethrough and code blocks. In `.txt` files it shows the original text. **Edit** opens the source. **Save** writes the current tab back to the same file. Hover over **Save** to see its full path.

Use `[Decisions](#decisions)` to scroll smoothly to a heading or `[Plan](../docs/Plan.md#decisions)` to open a note relative to the current file inside the project. Windows’ reduced-motion preference selects immediate scrolling. Spaces in headings become hyphens. Repeated headings get suffixes such as `-1`. A missing target shows a message. External links display their labels and show the address on hover.

In Project mode, `![Block diagram](./images/board.png)` looks for the image relative to the Markdown file. On PecoFence versions that provide `pf.folder.url()`, PNG, JPG/JPEG and WebP images display offline from the selected project. An older host, a missing file or an image that cannot be loaded leaves the description and path visible. Local SVG previews display paths, shapes, text and basic colours from drawings up to 512 KiB. Embedded images, external resources and document styles are omitted.

Fenced code shows its language and uses bundled Prism grammars, including C, C++, ARM assembly, Bash, CMake, JavaScript, Python, Verilog and VHDL. Mermaid flowcharts, sequence diagrams, Gantt charts and mind maps render locally. Other diagram types and invalid diagrams show their original source. Code over 64,000 characters and diagrams over 32,000 characters use the source view. Editing always preserves the fence syntax.

An editor or AI with access to the same folder can read, create or edit notes directly, even while PecoFence is closed. While visible, the fence checks the project root and the active file’s folder about every 1.5 seconds and when it regains focus. The open sidebar prioritizes expanded folders and recently changed paths so that moves, renames and deletions appear without reopening the project. It checks other folders in rotation. Deep or large projects may take several rounds to refresh. Opening a folder refreshes it immediately.

Before saving, the plugin compares the current file with the version you started editing. If another editor changed or removed it, **Save draft as a copy** preserves both versions. If the parent folder was removed or renamed, the recovery button offers to save the copy in the project root. **Discard draft** accepts the external change. PecoFence replaces whole files and offers no conditional write, so simultaneous writes in the interval between comparison and save can still race.

If the project root becomes unavailable, the saved drafts stay accessible in their tabs. Choose a recovery folder, then save each draft as a copy or explicitly discard it. Notes under a dot-prefixed path such as `.github/README.md` open read-only.

The plugin requests read/write access to folders you choose and clipboard read access to identify files when you paste into a Quick MD note. Each fence remembers its folder, selected tab and unsaved drafts locally. The editor reports save or recovery-storage failures. PecoFence limits a single outgoing WebView message to 1 MB and a directory listing to 2,000 items. When a listing is incomplete, an existing note can still be saved if it appears in that listing.

## Scripts and coding agents

PecoFence 0.5.7 or later exposes five local methods to **any program running under your Windows account**. They can read, create and replace saved note text in this fence's active mode. The plugin sends nothing to an AI service. A separate agent may send the content it reads to its own provider. Older PecoFence versions can still use the editor.

In PowerShell, find the fence with `script.path` equal to `plugin:sticky-peco-notes`. Use its ID, especially if titles repeat. The first commands only read data.

```powershell
$OutputEncoding = [Text.UTF8Encoding]::new($false)
$plugin = 'sticky-peco-notes'
pecofence-cli plugin list
pecofence-cli plugin describe $plugin
pecofence-cli fence list --fields 'id,title,script.path'
$fence = '<fence ID>'
function Invoke-StickyNoteMethod($method, $params = @{}) {
    $reply = $params | ConvertTo-Json -Compress | pecofence-cli plugin call $plugin $method --fence $fence --stdin
    if ($LASTEXITCODE -ne 0) { throw "Plugin call failed" }
    $reply | ConvertFrom-Json
}
$listing = Invoke-StickyNoteMethod listNotes
$listing.entries
Invoke-StickyNoteMethod checkMarkdown @{ text = '#Heading' }
```

This example writes a **new** Quick note, reads it and appends a line to that note. In Project mode use `mode = 'project'` and a relative file name such as `Docs/Plan.md` for `title`. The directory must exist. The file extension sets the project format.

```powershell
$new = Invoke-StickyNoteMethod createNote @{ mode = 'quick'; title = 'Plan'; format = 'md'; text = '# Plan' }
$note = Invoke-StickyNoteMethod readNote @{ id = $new.id }
if (-not $note.dirty) {
    Invoke-StickyNoteMethod updateNote @{ id = $note.id; revision = $note.revision; text = $note.text + "`n- [ ] Review" }
}
```

- `listNotes` returns up to 100 entries. Pass a folder ID as `directory` and the non-null `nextOffset` as `offset` for another page. `cut` means the host listing or notebook is incomplete.
- `readNote` returns saved text only. `updateNote` preserves the title, format and attachments. It refuses pending edits (`busy`) and stale revisions (`stale_revision`). Re-read and reconcile changes before retrying. After a timeout, check what was saved first. Arguments and replies must each fit the host's 1 MB message limit.
- `checkMarkdown` checks supplied text without saving it. It reports one-based line numbers. The CLI cannot delete notes, choose folders or import backups through these methods.

**Example request** — “Use PecoFence's Sticky Peco Notes methods to find my Plan note in the Work fence. Show the proposed change first. After approval, append a Review task with the revision you read. If there are multiple matches, unsaved edits or a conflict, stop and tell me.”

---

圍欄材質、色調、透明度及原生標題由 PecoFence 繪製。編輯器和預覽會跟隨 PecoFence 為這個圍欄選擇的深色或淺色文字。

新圍欄預設開啟 **隨手記**。按 **＋** 開始寫，每個圍欄各有一本筆記本。展開左側的便箋可看到 MD 或 TXT 正文和圖片。新便箋以本機建立時間為標題，格式為 24 小時制 `yyyy/mm/dd-hh:mm:ss`。改名時清空名稱即可恢復時間標題。「重新命名便箋」會立即更新畫面上的名稱，按 **儲存** 或 **Ctrl+S** 才寫入便箋，原有 ID 和檔名都會保留。可用 **MD / TXT** 切換格式。按 **×** 可關閉分頁，有變更時選「捨棄草稿」保留上次儲存的版本，或選「取消」繼續編輯。關閉未寫過的空白頁會捨棄該頁。「刪除便箋」會移除整張便箋和它的私人附件。

在隨手記 **MD** 的編輯區按 **Ctrl+V** 可以貼上 PNG、JPEG 或 WebP，按「檢視」可預覽。從檔案總管複製圖片時，便箋只記原始路徑。預覽原圖需要支援 `pf.folder.url()` 的 PecoFence，以及來源資料夾的授權。原圖移走或無法讀取時，會顯示路徑。只有像素的截圖可以直接預覽，按 **Ctrl+S** 或「儲存」後才會成為這張便箋的附件。捨棄草稿不會留下附件。在儲存前重開圍欄需要重新貼圖。**TXT** 維持純文字。

點便箋名稱可直接開啟正文。展開箭頭會看到唯一的「【md】便箋名稱」或「【txt】便箋名稱」，以及「圖片」群組。右鍵點便箋或正文可以重新命名或刪除整張便箋。改名時只能編輯名稱，前綴會跟隨正文編輯區的格式選擇器。確認刪除後會一併刪除其私人附件，從檔案總管引用的原檔仍在原處。在側欄空白處按右鍵可新增便箋。

展開圖片可看到縮圖，右鍵點圖片名稱或縮圖只會出現「刪除圖片」。圖片沿用已儲存的名稱，沒有原名的截圖顯示圖片 ID 和格式，例如 `0123456789abcdef.png`。即使在第一次儲存前移除正文中的最後一個引用，儲存時仍會保留這張圖片。

確認「刪除圖片」後，該圖片會從草稿移除，按 **Ctrl+S** 才會寫入。捨棄草稿可恢復先前已儲存的圖片。刪除附件會保留正文裡的 Markdown 引用，也會保留筆記本外的原始圖片。

要與編輯器或 AI 共用檔案，先按左下角的模式鈕切到 **專案**，再按 **開啟專案資料夾**，或繼續使用上次的專案。兩種模式各自記住分頁。升級前已選過專案或留下專案草稿的圍欄，會回到專案模式。

隨手記存於 PecoFence 的 `plugins-data/sticky-peco-notes/`。每個圍欄有一份 `<圍欄ID>-index.json` 索引。每張新便箋的 JSON 保存完整 ID（`<圍欄ID>-<年月日時分秒毫秒>-<完整 UUIDv4>`）、自訂名稱、順序、格式與正文。PecoFence 的資料檔名限 64 字元，磁碟檔名使用圍欄 ID、時間戳和 UUID 的前四碼，建立前會檢查是否重名。修改顯示名稱會沿用原本的 ID 和檔名。索引可從便箋資料重建。解除安裝外掛會移除這些私人便箋；專案檔案則存在所選的資料夾。

選擇專案根資料夾後，左側檔案樹只列出 UTF-8 `.md`、`.txt` 檔，副檔名不分大小寫。找到筆記後，側欄會顯示從根目錄通往這份筆記的每一層資料夾。點檔案可開分頁，每頁的 **×** 只會關閉該頁。分頁列可水平捲動。檔名前的圓點表示該檔案有未儲存的內容；編輯區左側的細線標出改動的行，短橫線標出刪除的位置。兩種模式都要按 **儲存** 或 **Ctrl+S** 才會寫回目前分頁，其他分頁會保留未儲存圓點。重開圍欄時會還原未儲存草稿。點左側資料夾後按 **＋**，檔案會建在該資料夾。點專案名稱或檔案清單下方的空白處可選回根目錄。輸入檔名時也能改選位置。**移到回收筒** 會顯示目前檔案的相對路徑，確認後才移到 Windows 資源回收筒。有草稿時，請先儲存或處理衝突。

在圍欄左下角將游標移到 **資料夾** 可查看完整路徑，點擊即可選擇其他資料夾。重新開啟圍欄會回到上次的專案。若之前只在舊設定填過路徑，從未在圍欄開啟，可能需要重新選擇一次。需要恢復存取權時，請按 **授權資料夾**。切換前會等草稿儲存或處理完畢，原有筆記仍留在原處。

編輯 Markdown 時，**語法** 會顯示建議數量。點開可看語法範例，點選提示會跳到對應行並選取原文。檢查會沿用預覽解析器，提示可能的標題格式、連結括號、頁內標題連結和程式碼區塊問題。提示不會修改內容或阻止儲存。純文字及超過 524,288 個 UTF-16 單位的筆記會略過檢查，每次最多列出 100 項。

**檢視** 可離線顯示 Markdown 表格、引用、巢狀清單、核取清單、粗斜體、刪除線與程式碼區塊。純文字檔會保留原本的排版。**編輯** 開啟原始文字，**儲存** 寫回目前的檔案。游標移到 **儲存** 上可看到完整路徑。

用 `[結論](#結論)` 跳到本頁標題，或用 `[開啟計畫](./計畫.md#結論)` 切到同資料夾另一篇筆記的標題。標題內的空白轉成連字號，重複標題依序加上 `-1`、`-2`。找不到目標時會顯示提示。外部連結顯示文字，游標移上去可看網址。

在專案模式寫下 `![方塊圖](./images/board.png)`，預覽會從這份 Markdown 所在的資料夾尋找圖片。提供 `pf.folder.url()` 的 PecoFence 版本可離線顯示所選專案內的 PNG、JPG／JPEG 和 WebP。使用舊版、檔案不存在或圖片載入失敗時，會保留替代文字和路徑。SVG 沿用原有預覽，可繪製 512 KiB 以內的向量圖，包含路徑、形狀、文字與基本色彩，略過內嵌圖片、外部資源及文件樣式。

頁內跳轉有加減速捲動效果，開啟系統「減少動畫」時會立即定位。跨資料夾連結以目前筆記為基準，例如 `[規格](../硬體/規格.md#電源)`。程式碼區塊顯示語言名稱，內建 Prism 語法上色包含 C、C++、ARM 組合語言、Bash、CMake、JavaScript、Python、Verilog、VHDL 等。Mermaid 可離線繪製流程圖、循序圖、甘特圖及心智圖。其他圖種、解析失敗及超過 32,000 字元的圖會顯示原始碼；超過 64,000 字元的程式碼保留純文字。

可以請有資料夾存取權的 AI「在筆記資料夾建立 `待確認事項.md`」。圍欄顯示時約每 1.5 秒檢查根目錄和目前檔案所在的目錄，重新取得焦點時也會檢查。側欄開啟時會優先檢查已展開的資料夾和最近變動的路徑，再輪流檢查其他資料夾。在外部移動、重新命名或刪除檔案後，不必重新開啟專案。大型或層級較深的專案可能要等幾輪才會更新。展開資料夾時會立即讀取。每個圍欄各自記住資料夾、已開啟的分頁及未儲存的草稿。

儲存前會重新讀取檔案。若 AI 或其他編輯器已修改或移除同一頁，可選 **將草稿另存副本** 保留雙方內容，或 **捨棄草稿** 採用外部版本。原資料夾被移除或改名時，可將草稿副本存到專案根目錄。比對與寫入之間仍有極短的競爭區間。外掛使用所選資料夾的讀寫權限，以及剪貼簿讀取權限，讓隨手記 MD 在貼上時取得檔案路徑。

專案根目錄失去存取權時，仍能從分頁讀取先前的草稿。選擇復原資料夾後，可逐份另存副本或明確捨棄。含點號開頭路徑的筆記（例如 `.github/README.md`）可唯讀檢視。

## 讓腳本與 Agent 讀寫筆記

PecoFence 0.5.7 起，**同一個 Windows 帳戶下執行的程式**可透過 CLI 讀取、新增及更新目前圍欄、目前模式中已儲存的筆記。插件本身不會把內容傳給 AI 服務，外部 Agent 可能會傳送它讀到的資料。上方「Scripts and coding agents」有完整 PowerShell 範例。

1. 用 `pecofence-cli plugin describe sticky-peco-notes` 查看方法與參數。用 `pecofence-cli fence list --fields 'id,title,script.path'` 找到圍欄 ID。
2. 用 `listNotes` 取得筆記 ID。專案子目錄可傳入 `directory`，有下一頁時把 `nextOffset` 傳給 `offset`。用 `readNote` 讀取已儲存的內容與 `revision`。
3. `createNote` 在隨手記模式接受標題和 md／txt 格式，在專案模式則把相對路徑填入 `title`，例如 `Docs/計畫.md`。用 `checkMarkdown` 檢查文字，不會寫入筆記。
4. `updateNote` 使用原本的 `id` 和 `revision` 更新全文，保留附件。遇到草稿或版本衝突要先確認內容。逾時後請先確認是否已寫入，避免重複新增。

**可貼給 Agent 的範例**

> 請透過 PecoFence 的 Sticky Peco Notes CLI，在「工作」圍欄找到「週計畫」，讀取已儲存的內容並列出修改建議。等我確認後，用讀取時取得的 revision 在原文末尾加上「- [ ] 整理會議紀錄」。若有同名筆記、未儲存草稿或版本衝突，請停止寫入並告訴我。

## Third-party notices

The offline parser uses markdown-it 15.0.3. Files under `vendor/markdown-it/` correspond to the original source modules in the release's browser source map. They use native JavaScript imports with TypeScript annotations removed. The same release provides mdurl and punycode.js. The notebook uses explicit links and omits automatic link detection. Two small adapters use the WebView's HTML attribute decoder for named references and Unicode character classes for punctuation and symbols. [Upstream release](https://github.com/markdown-it/markdown-it/tree/15.0.3)

### MIT notices

PrismJS 1.30.0, copyright (c) 2012 Lea Verou. The local build contains the readable tokenizer, grammar helpers and selected language components. HTML serialization and browser automation are omitted. Long keyword lists are wrapped. [PrismJS source](https://github.com/PrismJS/prism/tree/v1.30.0)

@dskripchenko/diagrams 1.4.0, copyright (c) 2026 Denis Skripchenko. The plugin bundles the readable core, layered layout and four diagram modules from the published ESM distribution. Its static drawing styles are included in `vendor/diagrams.css`. [Diagrams source](https://github.com/dskripchenko/diagrams)

Copyright (c) 2014 Vitaly Puzrin, Alex Kocharin.

mdurl: Copyright (c) 2015 Vitaly Puzrin, Alex Kocharin.
The mdurl URL parser includes portions copyright Joyent, Inc. and other Node contributors. All rights reserved.
punycode.js: Copyright Mathias Bynens <https://mathiasbynens.be/>.

Permission is hereby granted, free of charge, to any person
obtaining a copy of this software and associated documentation
files (the "Software"), to deal in the Software without
restriction, including without limitation the rights to use,
copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following
conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
OTHER DEALINGS IN THE SOFTWARE.
