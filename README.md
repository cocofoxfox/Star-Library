**English** / [中文版](docs/README.zh-CN.md)

<a name="en"></a>

# The Star Library

**Let’s connect all our worlds.**

AI can now help anyone build extraordinary 3D worlds. What if you could wander from one to the next?

We built The Star Library to bring them together. Look through a window, point the telescope at a star, or open a book. You never know where you’ll land.

<!-- catalog-counts -->
**226 worlds, including 102 games**
<!-- /catalog-counts -->

[**Enter the library**](https://thestarlibrary.com/#en/hall) · [Browse all worlds](https://thestarlibrary.com/#en/hall/index/table) · [Games only](https://thestarlibrary.com/#en/hall/index/table/game) · [**Use the connect-worlds skill**](#prompt-en)

https://github.com/user-attachments/assets/0bb8cd84-f7f5-40e8-85cb-42ca0bdabb99

[Watch the 45-second tour in 1080p](media/tour-en.mp4)

## Where will you go first?

Choose a scene on the left or open a book on the right.

<p align="center">
  <a href="https://thestarlibrary.com/#en/gallery"><img src="media/gallery/gallery-en.jpg" width="49%" alt="Visit the gallery with ten bookshelves and a view of Saturn"></a>
  <a href="https://thestarlibrary.com/#en/hall/book/011"><img src="media/gallery/garden-en.jpg" width="49%" alt="Open Shuiyue Garden, book 011"></a><br>
  <a href="https://thestarlibrary.com/#en/shelf/4"><img src="media/gallery/shelf-en.jpg" width="49%" alt="Browse the underwater worlds on shelf 04"></a>
  <a href="https://thestarlibrary.com/#en/shelf/4/book/032"><img src="media/gallery/aquarium-en.jpg" width="49%" alt="Open Kuroshio Aquarium, book 032"></a><br>
  <a href="https://thestarlibrary.com/#en/lens/3"><img src="media/gallery/lens-en.jpg" width="49%" alt="Look through the telescope at the stars of Beyond gravity"></a>
  <a href="https://thestarlibrary.com/#en/lens/3/book/021"><img src="media/gallery/jupiter-en.jpg" width="49%" alt="Open Jovian Depths, book 021"></a>
</p>

<a name="prompt-en"></a>

## Link Our Worlds

**Next time you build a world, leave one door open.**

For example, snow falls on an open book in the library. Touch the page to step into [Aurora Cabin](https://thestarlibrary.com/examples/cabin/index.html?library=star#en). Open the wooden door to return.

[![Visit Aurora Cabin beneath the northern lights](media/gallery/cabin-en.jpg)](https://thestarlibrary.com/examples/cabin/index.html?library=star#en)

Pick an object in your own world and a public HTTPS link. Give your AI agent the [**connect-worlds skill**](skills/connect-worlds/SKILL.md) and a request like this:

> Use `connect-worlds` to turn the window in my scene into a passage to `https://thestarlibrary.com/#en/hall`. Let a few stars drift across the glass. Show the destination before visitors leave. Test it with a mouse, a keyboard and a touchscreen.

You choose where it leads. A return link is optional. To give visitors a way back to the library, ask your agent to add the [return icon](skills/connect-worlds/assets/insignia.svg) from the [skill folder](skills/connect-worlds/).

<a name="icon-en"></a>

<details>
<summary>See the HTML for the cabin link and the return icon</summary>

```html
<a href="https://thestarlibrary.com/examples/cabin/index.html?library=star#en" referrerpolicy="no-referrer">Step into the snow</a>
```

```html
<a href="https://thestarlibrary.com/#en/hall" referrerpolicy="no-referrer">
  <img src="https://thestarlibrary.com/worlds/insignia.svg" width="48" height="48"
       alt="Return to Star Library" referrerpolicy="no-referrer">
</a>
```

[Two connected worlds](examples/README.md#en) · [Transitions](examples/transitions/README.md#en)

</details>

## Find a world

[Open the index](https://thestarlibrary.com/#en/hall/index/table) and search for `Japan`. You might come for the Tokyo subway and stay for the koi pond.

[![The index shows five matches for Japan](media/index-en.png)](https://thestarlibrary.com/#en/hall/index/table)

Search by title, keyword, ID, domain or X handle. Filter by theme, save worlds for later or [get the full CSV catalog](catalog/worlds.csv). On independent sites, use **Back** to return, or choose **New tab** before you leave.

> **Stay safe.** If you suspect phishing or malware, close the page. Report unsafe or broken links in [GitHub Issues](https://github.com/cocofoxfox/Star-Library/issues/new?template=broken-link.md) to warn other visitors. Share the world ID and a brief description. Omit URLs and personal details. We can disable, fix or remove the link.

## Community

[Discord](https://thestarlibrary.com/community/discord/) · [WeChat](https://thestarlibrary.com/community/wechat/) · [Community hub](https://thestarlibrary.com/community/)

On Discord, chat in `#general` or `#中文交流` (Chinese). Share your work in `#share-your-world` and discover and recommend other worlds in `#discover-worlds`.

[Suggest a world](https://github.com/cocofoxfox/Star-Library/issues/new?template=suggest-world.md) · [Run locally](worlds/README.md#local) · [Update the catalog](catalog/README.md#en) · [Report a problem](SECURITY.md#en)

We curate links to worlds. Their creators retain ownership. Covers are AI illustrations. See [project and creator rights](docs/RIGHTS.md#en).
