[English](../README.md) / **中文版**

<a name="zh"></a>

# 星夜图书馆

**让我们把各自的世界连起来。**

有了 AI，每个人都能创造令人惊叹的 3D 世界。如果从一个世界出发，就能一路逛到另一个世界呢？

我们建了星夜图书馆，把这些世界连在一起。推开一扇窗，用望远镜选一颗星，或者随手翻开一本书。下一站会是哪儿？

<!-- catalog-counts -->
**全馆 226 个项目，其中 102 款游戏**
<!-- /catalog-counts -->

[**进入图书馆**](https://thestarlibrary.com/#zh/hall) · [浏览完整图录](https://thestarlibrary.com/#zh/hall/index/table) · [只看游戏](https://thestarlibrary.com/#zh/hall/index/table/game) · [**让 Agent 使用 connect-worlds 技能**](#prompt-zh)

https://github.com/user-attachments/assets/16f026f5-9523-46b0-a399-ce285db60dd5

[观看 45 秒高清演示（1080p）](../media/tour-zh.mp4)

## 想先去哪儿？

点左边的图走进馆内，或点右边的图直接翻开一本书。

<p align="center">
  <a href="https://thestarlibrary.com/#zh/gallery"><img src="../media/gallery/gallery-zh.jpg" width="49%" alt="走进书廊，窗外是土星"></a>
  <a href="https://thestarlibrary.com/#zh/hall/book/011"><img src="../media/gallery/garden-zh.jpg" width="49%" alt="翻开第 011 卷《水月间 · 姑苏园林》"></a><br>
  <a href="https://thestarlibrary.com/#zh/shelf/4"><img src="../media/gallery/shelf-zh.jpg" width="49%" alt="浏览第 04 架的海底世界"></a>
  <a href="https://thestarlibrary.com/#zh/shelf/4/book/032"><img src="../media/gallery/aquarium-zh.jpg" width="49%" alt="翻开第 032 卷《黑潮大水槽》"></a><br>
  <a href="https://thestarlibrary.com/#zh/lens/3"><img src="../media/gallery/lens-zh.jpg" width="49%" alt="透过望远镜看「飞出引力井」的星空"></a>
  <a href="https://thestarlibrary.com/#zh/lens/3/book/021"><img src="../media/gallery/jupiter-zh.jpg" width="49%" alt="翻开第 021 卷《木星云层飞行》"></a>
</p>

<a name="prompt-zh"></a>

## Link Our Worlds · 连接世界

**下次造世界时，留一扇门。**

比如，图书馆的桌上有一本正在下雪的书。轻触书页，就能走进[极光小屋](https://thestarlibrary.com/examples/cabin/index.html?library=star#zh)。推开小屋的木门，就回到了图书馆。

[![走进极光下的雪山小屋](../media/gallery/cabin-zh.jpg)](https://thestarlibrary.com/examples/cabin/index.html?library=star#zh)

选一件自己世界里的物品，再选一个公开的 HTTPS 网址。把 [**connect-worlds 接入技能**](../skills/connect-worlds/SKILL.zh-CN.md)交给你的 AI Agent，试着这样说：

> 用 `connect-worlds` 把我场景中的窗户变成通往星夜图书馆的入口，地址为 `https://thestarlibrary.com/#zh/hall`。让几颗星星从玻璃上飘过。访客离开前要能看清目的地。用鼠标、键盘和触屏分别测试。

门通往哪里，由你决定。回链自愿。如果希望访客能随时回馆，让 Agent 加上[技能目录](../skills/connect-worlds/)里的[回馆图标](../skills/connect-worlds/assets/insignia.svg)就行。

<a name="icon-zh"></a>

<details>
<summary>查看极光小屋入口和回馆图标的 HTML 示例</summary>

```html
<a href="https://thestarlibrary.com/examples/cabin/index.html?library=star#zh" referrerpolicy="no-referrer">走进雪山</a>
```

```html
<a href="https://thestarlibrary.com/#zh/hall" referrerpolicy="no-referrer">
  <img src="https://thestarlibrary.com/worlds/insignia.svg" width="48" height="48"
       alt="回到星夜图书馆" referrerpolicy="no-referrer">
</a>
```

[双向连接示例](../examples/README.zh-CN.md#zh) · [转场效果](../examples/transitions/README.zh-CN.md#zh)

</details>

## 找一个世界

打开[世界总表](https://thestarlibrary.com/#zh/hall/index/table)，搜「日本」。你可能本来想坐一趟东京地铁，最后却在庭院里看起了锦鲤。

[![在图录中搜索「日本」找到五个作品](../media/index-zh.png)](https://thestarlibrary.com/#zh/hall/index/table)

可以搜名称、关键词、编号、域名或 X 账号，也可以按主题筛选、收藏作品或[下载完整 CSV 总表](../catalog/worlds.csv)。进入独立网站后，用浏览器后退就能回来。想保留当前书页，可以选「新标签页」。

> **安全提醒**　遇到疑似钓鱼页面或恶意下载，请立即关闭页面。发现可疑或失效的链接，请在 [GitHub Issues](https://github.com/cocofoxfox/Star-Library/issues/new?template=broken-link.zh-CN.md) 公开报告，提醒其他访客。写明世界编号和现象即可，请勿贴出网址或个人信息。我们可以暂停、修正或移除有问题的链接。

## 社区

[Discord](https://thestarlibrary.com/community/discord/#zh) · [微信交流群](https://thestarlibrary.com/community/wechat/#zh) · [社区主页](https://thestarlibrary.com/community/#zh)

来 Discord 的 `#general` 聊聊，中文讨论请到 `#中文交流`。在 `#share-your-world` 分享自己的世界，在 `#discover-worlds` 发现和推荐别人的作品。

[推荐作品](https://github.com/cocofoxfox/Star-Library/issues/new?template=suggest-world.zh-CN.md) · [本机运行](../worlds/README.zh-CN.md#local) · [更新总表](../catalog/README.zh-CN.md#zh) · [报告问题](SECURITY.zh-CN.md#zh)

### 微信交流群

用微信扫码加入 **The Star Library**。微信标注的到期日为 **2026-12-20**。点击图片可查看原图。

<a href="../wechat/group.png"><img src="../wechat/group.png" width="285" alt="星夜图书馆微信群二维码"></a>

[查看最新群码](https://thestarlibrary.com/community/wechat/#zh) · [群码失效？提交 Issue 提醒更新](https://github.com/cocofoxfox/Star-Library/issues/new?template=wechat.zh-CN.md)

我们收录通往各个世界的链接，创作者保有其作品的权利。封面为 AI 情境插画。详见[项目及创作者权利说明](RIGHTS.zh-CN.md#zh)。
