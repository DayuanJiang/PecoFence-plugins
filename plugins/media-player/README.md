# Media Player

Plays the music and the videos of a folder (sub-folders included) or of a playlist in a fence, and
free internet radios. It is the Media Player of the PecoFence script fences (pull request #221 of
PecoFence), made a web plugin.

It needs PecoFence 0.5.5 or later: it plays files with `pf.folder.url`, radios with the `streams`
permission and takes the media keys with `mediakeys`, all new in that version.

## What it does

- **Playback** (the buttons and rows of the script fence it replaces): Previous (restarts the file
  after 3 s; its tooltip and Next's name the file they lead to), Play and Pause (each drawn pressed
  in while it is what goes on; Play on a radio joins the live stream again), Stop, Next, Repeat
  (off, all, one file), Shuffle, Crossfade (the last seconds of a file fade into the next, at
  constant power; not into or out of a video), a position slider, a volume slider with its
  percentage and Mute, and the speed from 0.25 to 4 in steps of 0.25 with the buttons beside it (a
  click on the value goes back to 1.00; the pitch is kept). A click on a video's picture plays or pauses it. The keyboard's media keys (play/pause, next,
  previous, stop; also those of many mice and headsets) drive the player from the moment it plays
  until it stops, then go back to the other programs (`mediakeys` permission). The page also sets the
  browser's media session (title, artist, cover).
- **Files**: audio (mp3, m4a, m4b, aac, wav, flac, ogg, opus, weba, and mka, aif, au, mp2 where
  the browser plays them) and video (mp4, m4v, mov, webm, ogv, mkv, 3gp, and what else Edge's
  engine plays). A file the engine cannot play is left out of the list; one that fails while it
  plays is skipped, and the bottom of the player says so.
- **Library**: the source line shows the folder or playlist (with its icon); Browse... picks a
  folder (the plugin reads it, never writes it); Open playlist... opens Windows' file dialog
  (PecoFence's `pf.folder.pickFile`) for a playlist (`.m3u`, `.m3u8`, `.pls`, `.wpl`): the folder
  that holds it is opened as well, so the files it names play with no second question. The
  **Playlist** tab
  lists the files, numbered, with a mark before each (▶ playing, ● selected, ○ the others; a click
  selects, a double-click plays; it shows the file that plays when it opens), a filter box and the
  playlists as buttons. The folder or playlist is opened again at the next start.
- **Information**: title (with the icon of a song, a video or a radio), artist, album with its year,
  genre with the track's number, of mp3 (ID3v1 and ID3v2), m4a/m4b (MP4 atoms), flac, Ogg Vorbis
  and Opus files, the cover from the tags or from a `cover`, `folder`, `front`, `album` or
  `albumart` picture next to the files, and a line as the script fence wrote it: `mp4, 640x360,
  25 fps, 44,1 kHz, 232 kbit/s` (the kind of file, a video's size and frame rate, the sampling
  rate, the bit depth of a lossless file, the average bit rate).
- **Lyrics and subtitles**: from a `.lrc`, `.srt`, `.vtt` or `.txt` file with the file's name next
  to it, or from the tags ("..." while they are looked for). The lines before the one being sung
  are dimmed, the one being sung is blue with its word bold when the `.lrc` gives word times
  ("enhanced" format), an instrumental part is a note; lyrics without times are spread over the
  song. A mouse wheel on them
  stops the automatic scrolling for 5 seconds. **Synchronize** shifts them by 0.1 s steps (the
  value is kept per file).
- **Online covers** (off until the setting is turned on): a song without a cover (none in its tags,
  none beside it) gets one from [MusicBrainz](https://musicbrainz.org) and its
  [Cover Art Archive](https://coverartarchive.org), looked up by its artist and title once it has
  played 3 seconds. The artist and the title come from its tags, or from `Artist - Title` in its
  title tag or its file name (`Ana Ben - Title.mp3`); a song without an artist is not looked up, and an album of another artist
  (a compilation of "Various Artists") is never taken. The picture is shown while the song plays and
  is not stored (only the identifier of the album that had it is kept).
- **Radios**: the **Radios** tab lists free internet radios from the open directory
  [Radio Browser](https://api.radio-browser.info): popular ones, by country, by genre, favorites
  (up to 200, kept in the fence's own data file, they play without the directory) and a search by
  name. A click selects a radio and shows Play and Add to favorites; a double-click plays it. Only
  MP3 and AAC streams the directory found alive are listed. While a radio plays, Previous and Next go
  to the radio before and after it in its list, a stream that goes silent is opened again up to
  three times, and a radio that cannot be played says so at the bottom.
- Texts in the 11 languages of PecoFence (a text a language lacks is shown in English); light and
  dark theme; errors go to the browser's console, never into the fence.

## Settings

Fence menu, Plugin settings: the crossfade's length (1 to 30 s, default 10), the opensubtitles.com
API key (kept encrypted by PecoFence), the languages of the subtitles (`auto`: PecoFence's language,
then English; or `fr,en`), whether a song without a cover looks one up online (off), and whether
playing a radio tells Radio Browser (off).

## What is sent, and where

Nothing is sent until the user asks for it. Nothing is sent about the files, their names or their
folder, except as listed here.

| To | When | What |
|---|---|---|
| `all.api.radio-browser.info`, `de1.api.radio-browser.info`, `de2.api.radio-browser.info`, `fi1.api.radio-browser.info`, `at1.api.radio-browser.info` | the user clicks a button of the Radios tab | The list of servers is read once; then the request for the popular radios, the countries, the genres, the radios of a country or genre, or the name typed in the search box. PecoFence's `User-Agent` (`PecoFence-plugin/media-player <version>`) names the application and its version, as the directory asks. Only servers of the directory's own domain are used; one that is down is skipped. |
| `de1.api.radio-browser.info` and its sister servers | a radio plays, only when the setting "Tell Radio Browser..." is on (off) | A request that counts a listen (the radio's identifier). The directory then sees this computer's address. |
| the radio's own server | the user plays a radio | The stream is played straight from the server the directory lists for that radio (`streams` permission). That server sees this computer's address, as any radio does. |
| `lrclib.net` | the "Online lyrics" box is ticked (off), a song has no lyrics, and it has played for 3 seconds | Its artist, title, album and duration, in one request. One request at a time, at least 500 ms apart, each song asked once (the answer is kept in the plugin's data files, "not found" for a week), `Retry-After` honoured on 429 and 503. |
| `api.opensubtitles.com` | the "Online subtitles" box is ticked (off), a video has no subtitles, an API key is typed in the settings, and it has played for 3 seconds | The file's fingerprint (its moviehash: its size and a sum over its first and last 64 KB, never the content), else its name without extension, and the languages wanted, in a search; then the id of the chosen subtitle in a download request. The API key goes with every request to this host and to no other. Search parameters are in alphabetical order with `+` for spaces; `Retry-After` is honoured; the daily download quota is respected: each subtitle is downloaded once and kept, and nothing is asked until the quota is back. |
| `musicbrainz.org` | the setting "Look up the cover of a song without one" is on (off), a song has no cover, and it has played for 3 seconds | One search of the official releases of its artist that have its title (both cleaned of brackets, years and file name noise). PecoFence names the plugin, its version and its own address in the User-Agent, as MusicBrainz asks of a program ([rules](https://musicbrainz.org/doc/MusicBrainz_API/Rate_Limiting)). One request at a time, at least 1.1 s apart, each song asked once (the identifier of the album is kept, "none" for a week), `Retry-After` honoured on 429 and 503. |
| `coverartarchive.org`, `archive.org`, `*.archive.org` | right after that search found albums | The front cover (500 pixels) of the albums found, at most 3, one after the other until one has it ([API](https://musicbrainz.org/doc/Cover_Art_Archive/API)), with `fetch` (they answer with CORS). The Cover Art Archive sends each file to a server of archive.org whose name changes (`ia800123.us.archive.org`, `dn711308.ca.archive.org`): that is why `*.archive.org` is declared. These servers see this computer's address, as any picture shown from the internet does. |
| `www.opensubtitles.com` | after that download request | The subtitle file is fetched from the link the API gave (without the key), and the link to make an API key is opened there when the user clicks the hint at the bottom of the player. |

The page loads no script, style or font from the network. The only addresses the `streams`
permission opens are those of the radios' streams: the browser's media elements play them, and the
page's own requests (`fetch`) are still held to the hosts above.

## Permissions

`network` (the hosts above), `background` (the music goes on while the fence is hidden: the page
draws nothing while it is hidden), `folders: read` (the user picks the folder; the plugin reads
its list of files and its playlists, and the page plays the files through `pf.folder.url`),
`streams` (the radios), `mediakeys` (the keyboard's media keys, only while the player plays).

## Credits

Song and album data from [MusicBrainz](https://musicbrainz.org) (public domain, CC0), covers from the
[Cover Art Archive](https://coverartarchive.org), a project of the Internet Archive and MusicBrainz:
each cover belongs to its owner, and the plugin only shows it while the song plays (a free,
non-commercial plugin; nothing is stored or passed on).

The shuffle button's icon is `dices` from [Lucide](https://lucide.dev) 1.86.0 (ISC license), in
`dices.svg` as published, with its license header.

## Known limits

- The player plays what Edge's engine plays. wma, avi, wmv, mpg and aif files are listed only when
  the engine says it plays them; HEVC, AV1 and MPEG-2 video need the free extensions of the
  Microsoft Store, as in Edge.
- The files a playlist names must be inside a folder the plugin may read: the playlist's own folder
  (opened with it, sub-folders included) or one picked with Browse.... A playlist that names files
  of another place (`..\Music\a.mp3` from `E:\Playlists`) needs that place picked with Browse... too.
- The folder is read to 8 levels, 600 folders and 5000 files.
- A click on the source line does not open the folder in File Explorer (a web page cannot), and
  the fence's own footer ("Updated 00:39") is the script fences'.
- Windows' Store codec lines are gone: Edge's engine plays what it plays (Ogg, Opus and WebM now
  play without an extension; HEVC and AV1 need Microsoft's, as in Edge).
