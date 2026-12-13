[English](README.md) / **中文版**

<a name="zh"></a>

# 设计你的穿越动画

在[藏书室](../library/index.html#zh)或[小屋](../cabin/index.html#zh)里点“转场”。点选缩略图即可预览。再次点书或木门，才会前往另一个世界。按 Esc 可以取消尚未完成的动画。选择“直接进入”可关闭出场动画。

<details>
<summary>展开对比三种穿越动画（循环播放）</summary>

| 雪晶绽放 | 琥珀之门 | 星海穿梭 |
|:---:|:---:|:---:|
| ![冰晶从书页长出](previews/frost.webp) | ![金色拱门向两侧打开](previews/lantern.webp) | ![星光从身边掠过](previews/orbit.webp) |

</details>

[雪晶绽放](frost.js) · 1.30 秒　 [琥珀之门](lantern.js) · 1.55 秒　 [星海穿梭](orbit.js) · 1.45 秒

## 只用一种效果

把 [crossing.js](crossing.js) 和选中的动画文件放在自己的网页旁边。把下面的示例网址和文字换成实际目的地。给其他入口设置不同的 `data-crossing` 即可。目标站无需改动。

```html
<a href="https://example.org/world/" data-crossing="frost" referrerpolicy="no-referrer">
  走进雪山 · example.org
</a>
<script src="./crossing.js"></script>
<script src="./frost.js"></script>
```

## 添加自己的效果

1. 复制 [starter.js](starter.js)，例如命名为 `tide.js`。把 `id` 改为 `tide`，填写中英文名称。时长范围为 100 至 2000 毫秒。
2. 只在 `draw` 中绘制。每帧会收到画笔 `ctx`、进度 `t`（0 到 1）、画布宽高 `w/h` 和入口中心 `x/y`。单位是 CSS 像素。可给链接内的物体加 `data-origin`，让效果从该物体开始。
3. 在示例的 `picker.js` 之前加入 `<script src="../transitions/tide.js"></script>`，刷新后菜单会自动多出一项。要设为默认值，把入口改成 `data-crossing="tide"`。本地服务器会在启动时读取文件，修改后需重启。直接打开 HTML 时只需刷新。
4. 试一下预览、实际点击、按 Esc 取消、浏览器后退和关闭脚本。预览不应访问目标站。系统开启“减少动态效果”时，链接应直接打开。

**给编程助手的提示词**

> 参考 starter.js，为我写一个独立的 tide.js。让一滴水从入口落下，涟漪逐圈扩散，最后海水漫过屏幕。总时长 1400 毫秒。只用传入的 Canvas 画笔和进度。不发请求，不读存储，不改网址。沿用现有注册方式，给效果起中英文名字。

**分享作品**。可以只分享动画，无需自建世界。提交 PR 时附上效果文件、中英文名、时长、预览和素材来源。说明想用在哪种入口。请勿附带远程加载、跟踪、网址跳转或额外定时器。动画脚本有页面权限，合并或引用前须审查源码并在本机试用。项目不会自动执行别人提交的文件。
