**English** / [中文版](README.zh-CN.md)

<a name="en"></a>

# One book, two worlds

This small example shows how one link connects two works. In [Star Library](../worlds/README.md), select the snowy book, then the icon at the top left of Aurora Cabin to return to the hall. [Use the icon in your world](../README.md#icon-en).

Keep the example folders together. Open [library/index.html](library/index.html) in a browser. Select the book, then the wooden door by the lantern. You can also use Back. In the library, select **How it works** to see the link.

Select **Effects** to try a transition without leaving the scene. Then select the book or the door to travel. Each link can have its own effect. You can also [design a transition](transitions/README.md#en).

## Add a link to your world

Test the public HTTPS address in a signed-out browser. Use the address of the actual world. Replace the example address below.

```html
<a href="https://example.org/world/" referrerpolicy="no-referrer">Step into the snow</a>
```

You can put the link on an image or over an object. For Three.js, Canvas or a game engine, show the host first. Call this line from the existing click handler for the object.

```js
window.location.assign("https://example.org/world/");
```

**Prompt for a coding assistant**

> Pick an object in my world. Give it a clue from the world on the other side. Show the destination host. Only when a visitor selects the object, open [PUBLIC HTTPS URL] in the same tab. Keep existing interactions. Do not preload the destination, embed it, import its scripts or require changes to the other world.

## Host the two worlds separately

1. Each creator hosts their own folder. To keep the picker, put a local copy of `transitions/` beside that folder on each site. For plain links, remove the tags that reference that folder. To host the cabin alone, use the `href` and `src` from the [public icon link](../README.md#icon-en) in `id="libraryHome"`. You can also remove the icon.
2. Find `id="passage"` in the [library](library/index.html). Replace `href="../cabin/index.html"` with the full address of the cabin. Update the name and the host in `<small>` for visitors who disable scripts. Use an address you select.
3. A return link is optional. To change the [cabin](cabin/index.html) link, edit `href="../library/index.html"` and its label. Only the local pair uses `#en` or `#zh` for language. The demo preserves other destinations' query strings and fragments.
4. For broken or suspicious links, follow the [reporting guide](../SECURITY.md#en).

## Test across origins

If you have Python 3, run `python serve.py` here. Open the Library address it prints. Both sites run on your computer with different hosts and ports. There is no relay. Press Ctrl+C to stop.

Both sites block framing and omit CORS permissions. When you select the book, the address changes from `127.0.0.1` to `localhost`. The other site controls its own scene, load time, sign-in and progress. Back returns to the previous page. Restoring the exact position depends on that page.

For automated tests, use the commands below in a separate Python environment. They test navigation without scripts, blocked framing, Back and a third document with no link back. All test sites run locally.

### Optional tests

```sh
python -m pip install playwright==1.66.0
python -m playwright install chromium firefox webkit
python verify.py
```

[Links](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a) · [Same-origin policy](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy) · [Frame policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors)
