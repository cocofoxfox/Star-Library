**English** / [中文版](README.zh-CN.md)

<a name="en"></a>

# World catalog

<!-- catalog-counts -->
**226 worlds, including 102 games**
<!-- /catalog-counts -->

[Open the CSV](worlds.csv) · [Browse the bookshelves](../worlds/README.md) · [Suggest a world](https://github.com/cocofoxfox/Star-Library/issues/new?template=suggest-world.md)

Press `/` in Star Library. Try `Suzhou rain`, `Tokyo train`, `@skynet_tiantian` or `#011`. All search terms must match. Choose **Table** to scan rows. Select **ID** to reverse the order. Enter a page number and press Enter. Use the download icon at the top right to get the full catalog as a CSV file. To back up bookmarks, open **Bookmarks** and choose **Export saved**.

Select **Games only** to browse games. Open a book and choose **Enter world** to visit the original site. Find related videos and sources on the page or in the full CSV.

## Suggest a world

In GitHub Issues, choose **Suggest a world**. Give the title, a direct public HTTPS link and one detail worth finding. You can include a public post. The person who shared it may be different from the creator. Omit personal details, credentials and temporary preview links. For security concerns, use the [reporting guide](../SECURITY.md#en).

## Maintain the catalog

1. Edit only [worlds.csv](worlds.csv). Use one UTF-8 row per world. Give each work a new permanent positive integer `id`. Add at least one title, the direct address and a theme. Check the destination and look for duplicates.
2. Leave `slot` empty to add a world to the next build. To feature it, transfer a position from the same theme. Clear the previous occupant’s slot. Keep both IDs. Sorting and changing slots preserve bookmarks and book links. Do not reuse retired IDs.
3. Run the commands below from the repository root with Python 3.10 or later. Review the changes and open `index.html` to test search, opening a book and returning. Commit the CSV and any changed generated files. The build is offline. Do not edit generated data directly.
4. Append `#en/hall/book/011` to the library address to share a book. Use `#en/hall/index/table` for the table. Change the prefix to `#zh` for Chinese.

## Fields

| CSV | Purpose |
|---|---|
| `id` | Permanent number. The UI pads small numbers to three digits. |
| `title`, `title_zh` | English and Chinese titles. One can stand in for the other. |
| `url` | Public HTTPS URL of the world. |
| `theme` | One theme code from the list below. |
| `tags` | Search terms in either language. |
| `x` | Optional public X post. |
| `hint`, `hint_zh` | A clue for visitors. |
| `slot` | Featured position, 1–100. Ten per theme. Leave empty for other listings. |
| `notice`, `notice_zh` | A warning such as flashing lights. |
| `kind` | Category. Use `game`, `explore`, `science`, `art`, `music`, `make` or `story`. |
| `genre`, `device` | Give a genre for games only. Use `web`, `desktop`, `touch` or `webgpu` for the device. |
| `video`, `source` | Optional links to a video and a supporting source. |

Themes follow shelf order. Use `other` when no theme fits.

`transit` · `gardens` · `space` · `ocean` · `architecture` · `nature` · `motion` · `night` · `cities` · `art` · `other`

## Build and check

```sh
python -B catalog/build.py
python -B catalog/build.py --check
```

The build updates both languages with the world and game counts. Run `python -B catalog/build.py --about` to preview the repository description. Update that setting separately.

`worlds/worlds.js` holds the featured entries and the total count. The library loads `worlds/directory.js` when visitors open the catalog or follow a link to another entry. The CSV generates both files. A page shows up to 24 covers or 50 rows. The single-file edition includes all data.

Optional tests use Playwright and three browsers. Simulated entries stay in temporary directories.

```sh
python -B catalog/verify_scale.py chromium firefox webkit
```
