**English** / [中文版](README.zh-CN.md)

<a name="en"></a>

# Design your own transition

Open the [library](../library/index.html) or [cabin](../cabin/index.html). Select **Effects** and choose a preview. Select the book or the door to travel. Press Esc during the animation to cancel. Choose **No effect** for a direct link.

<details>
<summary>Compare the three transitions in a loop</summary>

| Frost bloom | Amber gate | Star tunnel |
|:---:|:---:|:---:|
| ![Ice grows from the book](previews/frost.webp) | ![Two panels swing open](previews/lantern.webp) | ![Stars rush past](previews/orbit.webp) |

</details>

[Frost bloom](frost.js) · 1.30 s　 [Amber gate](lantern.js) · 1.55 s　 [Star tunnel](orbit.js) · 1.45 s

## Use one effect

Put [crossing.js](crossing.js) and your chosen file beside your page. Replace the address and label. Set `data-crossing` on each link. The destination needs no changes.

```html
<a href="https://example.org/world/" data-crossing="frost" referrerpolicy="no-referrer">
  Step into the snow · example.org
</a>
<script src="./crossing.js"></script>
<script src="./frost.js"></script>
```

## Add an effect

1. Copy [starter.js](starter.js) to `tide.js`. Set the ID to `tide`. Supply English and Chinese names. Set a duration from 100 to 2000 milliseconds.
2. Draw in `draw`. Each frame supplies the canvas context `ctx`, progress `t` from 0 to 1, size `w/h` and origin `x/y`. Coordinates use CSS pixels. To start at a specific object, mark it with `data-origin` inside the link.
3. In the demo, add `<script src="../transitions/tide.js"></script>` before `picker.js`. The picker lists the new file automatically. To make it the default, use `data-crossing="tide"`. Restart the local test server after changes. For local HTML files, reload the page.
4. Test preview, navigation, Esc, Back and scripts off. A preview must stay on the page without contacting the destination. With reduced motion on, links open directly.

**Prompt for a coding assistant**

> Use starter.js to make a standalone tide.js. A drop falls from the link. Ripples spread until the sea fills the screen. Use 1400 milliseconds. Use only the supplied canvas context and progress. Do not make requests, access storage or change the URL. Keep the registration format. Give the effect English and Chinese names.

**Share your work.** You can contribute an effect without building a world. Include the file, both names, duration, preview, asset sources and intended use in your pull request. Omit remote loads, tracking, navigation and timers. Scripts run with page privileges. Review the source and test locally before use. The demo does not load contributions automatically.
