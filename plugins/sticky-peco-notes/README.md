# StickyPecoNotes 自黏便籤

A new fence opens in **Quick notes**. Press **＋** and start typing. Each fence has its own notebook. A note’s initial title is its local creation time in 24-hour `yyyy/mm/dd-hh:mm:ss` format. Use **Rename note** in the sidebar to change it. Clear the title to restore the timestamp. The first nonblank line is the sidebar preview. Use **MD / TXT** to change the note format. Press **×** to close a tab. If it has unsaved changes, choose **Discard draft** to close it and keep the previously saved version, or **Cancel** to continue editing. Click a saved note in the sidebar to reopen it, or use **Delete note** to remove it. Closing a new, untouched note discards the blank tab.

To work on files with your editor or AI, use the bottom-left mode button to switch to **Project**. Then choose **Open project folder**, or continue in your last project. The folder button and the project path setting take effect only in Project mode. Each mode remembers its own tabs. An existing fence with a project or pending project drafts opens in Project mode on upgrade.

Quick notes are saved locally under PecoFence’s `plugins-data/sticky-peco-notes/`. The index is `<fence-id>-index.json`. Each new note stores its full ID (`<fence-id>-<yyyymmddhhmmssmmm>-<UUIDv4>`), custom title, display order, format and text in JSON. To fit PecoFence’s 64-character filename limit, the data filename uses the fence ID, timestamp and first four UUID digits. The plugin checks for filename collisions before assigning an ID. Renaming a note keeps its ID and filename. The index can be rebuilt from those files. Uninstalling the plugin removes these private notes. Project notes live in the folder you chose.

PecoFence draws the fence material and native title. Changes to the fence tint, opacity and title appearance apply there. The editor and preview use the light or dark text selected by PecoFence for this fence.

Choose a project folder. The sidebar shows UTF-8 `.md` and `.txt` files, including uppercase extensions. A folder appears when the notebook finds a matching file in it or any of its subfolders. Click a file to open it in a tab. Click a folder to choose where **＋** creates a file. Click the project name or the empty space below the file list to choose the root. You can change the destination while the filename field is open. Each tab has its own **×**. Scroll the tab strip horizontally to reach more notes. A dot beside a filename indicates unsaved edits. In the editor, a thin bar marks changed lines and a short notch marks a deletion. In both modes, **Save** or **Ctrl+S** writes only the active note. Other edited tabs keep their dots. Reopening the fence restores pending edits as drafts. **Recycle file** shows the active file’s relative path for confirmation and moves it to the Windows Recycle Bin. Save or resolve any draft before recycling its file.

In PecoFence's plugin settings, **Project folder path** accepts an existing absolute path such as `D:\Notes`. The default is blank. Choose a folder inside the notebook, or use **Allow folder access** if the configured folder needs permission. The **Folder** button shows the folder name; hover for its full path or click to choose another folder in Windows. The fence remembers the last folder you opened, including after a restart. Changing the path in plugin settings applies the new setting. A switch waits for pending drafts to be saved or resolved. Existing notes stay where they were.

**View** renders Markdown offline, including tables, quotes, nested lists, task checkboxes, emphasis, strikethrough and code blocks. In `.txt` files it shows the original text. **Edit** opens the source. **Save** writes the current tab back to the same file. Hover over **Save** to see its full path.

Use `[Decisions](#decisions)` to scroll smoothly to a heading or `[Plan](../docs/Plan.md#decisions)` to open a note relative to the current file inside the project. Windows’ reduced-motion preference selects immediate scrolling. Spaces in headings become hyphens. Repeated headings get suffixes such as `-1`. A missing target shows a message. External links display their labels and show the address on hover.

Use `![Block diagram](./images/board.svg)` to display a local vector drawing. The preview reads SVG files up to 512 KiB from the project and draws their paths, shapes, text and basic colours. Embedded images, external resources and document styles are omitted. PNG, JPEG and WebP files show the description and path because PecoFence’s folder reader returns UTF-8 text.

Fenced code shows its language and uses bundled Prism grammars, including C, C++, ARM assembly, Bash, CMake, JavaScript, Python, Verilog and VHDL. Mermaid flowcharts, sequence diagrams, Gantt charts and mind maps render locally. Other diagram types and invalid diagrams show their original source. Code over 64,000 characters and diagrams over 32,000 characters use the source view. Editing always preserves the fence syntax.

An editor or AI with access to the same folder can read, create or edit notes directly, even while PecoFence is closed. For example, ask it to create `Open questions.md` in the notebook folder. While visible, the fence refreshes the root and the active file’s directory about every three seconds and, while the sidebar is open, checks the other project folders in rotation. Opening a directory refreshes it immediately. New files appear in the sidebar. Your open tabs stay selected across refreshes.

Before saving, the plugin compares the current file with the version you started editing. If another editor changed or removed it, **Save draft as a copy** preserves both versions. If the parent folder was removed or renamed, the recovery button offers to save the copy in the project root. **Discard draft** accepts the external change. PecoFence replaces whole files and offers no conditional write, so simultaneous writes in the interval between comparison and save can still race.

If the project root becomes unavailable, the saved drafts stay accessible in their tabs. Choose a recovery folder, then save each draft as a copy or explicitly discard it. Notes under a dot-prefixed path such as `.github/README.md` open read-only.

The only permission is read/write access to the folder you choose. Each fence remembers its folder, selected tab and unsaved drafts locally. The editor reports save or recovery-storage failures. PecoFence limits a single outgoing WebView message to 1 MB and a directory listing to 2,000 items. When a listing is incomplete, an existing note can still be saved if it appears in that listing.

---

圍欄材質、色調、透明度及原生標題由 PecoFence 繪製。編輯器和預覽會跟隨 PecoFence 為這個圍欄選擇的深色或淺色文字。

新圍欄預設開啟 **隨手記**。按 **＋** 就能寫，每個圍欄各有一本筆記本。預設名稱是建立時的本機時間，採 24 小時制 `yyyy/mm/dd-hh:mm:ss`。在側欄按「重新命名便箋」即可修改，清空名稱會恢復時間標題。第一個有內容的行是側欄摘要。可用 **MD / TXT** 切換格式。按 **×** 可關閉分頁。有未儲存變更時，可按 **捨棄草稿** 關閉並保留上次儲存的版本，或按 **取消** 繼續編輯。點「所有便箋」裡的標題可再開啟。未寫過的空白頁關閉就會消失，已存的便箋要用「刪除便箋」移除。

要與編輯器或 AI 共用檔案，先按左下角的模式鈕切到 **專案**，再按 **開啟專案資料夾**，或繼續使用上次的專案。資料夾按鈕只在專案模式顯示，設定中的專案路徑也只在此模式套用。兩種模式各自記住分頁。升級前已選過專案或留下專案草稿的圍欄，會回到專案模式。

隨手記存於 PecoFence 的 `plugins-data/sticky-peco-notes/`。每個圍欄有一份 `<圍欄ID>-index.json` 索引。每張新便箋的 JSON 保存完整 ID（`<圍欄ID>-<年月日時分秒毫秒>-<完整 UUIDv4>`）、自訂名稱、順序、格式與正文。PecoFence 的資料檔名限 64 字元，磁碟檔名使用圍欄 ID、時間戳和 UUID 的前四碼，建立前會檢查是否重名。修改顯示名稱會沿用原本的 ID 和檔名。索引可從便箋資料重建。解除安裝外掛會移除這些私人便箋；專案檔案則存在所選的資料夾。

選擇專案根資料夾後，左側檔案樹只列出 UTF-8 `.md`、`.txt` 檔，副檔名不分大小寫。找到筆記後，側欄會顯示從根目錄通往這份筆記的每一層資料夾。點檔案可開分頁，每頁的 **×** 只會關閉該頁。分頁列可水平捲動。檔名前的圓點表示該檔案有未儲存的內容；編輯區左側的細線標出改動的行，短橫線標出刪除的位置。兩種模式都要按 **儲存** 或 **Ctrl+S** 才會寫回目前分頁，其他分頁會保留未儲存圓點。重開圍欄時會還原未儲存草稿。點左側資料夾後按 **＋**，檔案會建在該資料夾。點專案名稱或檔案清單下方的空白處可選回根目錄。輸入檔名時也能改選位置。**移到回收筒** 會顯示目前檔案的相對路徑，確認後才移到 Windows 資源回收筒。有草稿時，請先儲存或處理衝突。

在 PecoFence 的小工具設定中，**專案資料夾路徑** 可以填入已存在的完整路徑，例如 `D:\Notes`。預設為空白，可在筆記本內按 **選擇資料夾**。若設定的路徑尚未授權，請按 **授權資料夾** 並在系統視窗選取資料夾。左下角顯示「資料夾：名稱」，游標移上去可看完整路徑，點擊可開啟 Windows 資料夾選擇視窗。重新開啟時會回到上次選擇的資料夾；手動變更設定值時，會套用新路徑。切換前會等舊頁的草稿儲存或處理完畢，原有筆記仍留在原處。

**檢視** 可離線顯示 Markdown 表格、引用、巢狀清單、核取清單、粗斜體、刪除線與程式碼區塊。純文字檔會保留原本的排版。**編輯** 開啟原始文字，**儲存** 寫回目前的檔案。游標移到 **儲存** 上可看到完整路徑。

用 `[結論](#結論)` 跳到本頁標題，或用 `[開啟計畫](./計畫.md#結論)` 切到同資料夾另一篇筆記的標題。標題內的空白轉成連字號，重複標題依序加上 `-1`、`-2`。找不到目標時會顯示提示。外部連結顯示文字，游標移上去可看網址。

用 `![方塊圖](./images/board.svg)` 顯示專案裡的 SVG。預覽支援 512 KiB 以內的向量圖，會繪製路徑、形狀、文字與基本色彩，略過內嵌圖片、外部資源及文件樣式。PNG、JPEG、WebP 會顯示說明和路徑，因為 PecoFence 從所選資料夾讀檔時會將內容轉成 UTF-8 文字。

頁內跳轉有加減速捲動效果，開啟系統「減少動畫」時會立即定位。跨資料夾連結以目前筆記為基準，例如 `[規格](../硬體/規格.md#電源)`。程式碼區塊顯示語言名稱，內建 Prism 語法上色包含 C、C++、ARM 組合語言、Bash、CMake、JavaScript、Python、Verilog、VHDL 等。Mermaid 可離線繪製流程圖、循序圖、甘特圖及心智圖。其他圖種、解析失敗及超過 32,000 字元的圖會顯示原始碼；超過 64,000 字元的程式碼保留純文字。

可以請有資料夾存取權的 AI「在筆記資料夾建立 `待確認事項.md`」。圍欄顯示時約每三秒更新根目錄和目前檔案所在的目錄，側欄開啟時也會輪流檢查專案中的其他資料夾。展開資料夾時會立即讀取。新增檔案會出現在側欄，點擊即可開啟。每個圍欄各自記住資料夾、已開啟的分頁及未儲存的草稿。

儲存前會重新讀取檔案。若 AI 或其他編輯器已修改或移除同一頁，可選 **將草稿另存副本** 保留雙方內容，或 **捨棄草稿** 採用外部版本。原資料夾被移除或改名時，可將草稿副本存到專案根目錄。比對與寫入之間仍有極短的競爭區間。外掛只要求所選資料夾的讀寫權限。

專案根目錄失去存取權時，仍能從分頁讀取先前的草稿。選擇復原資料夾後，可逐份另存副本或明確捨棄。含點號開頭路徑的筆記（例如 `.github/README.md`）可唯讀檢視。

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
