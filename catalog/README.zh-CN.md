[English](README.md) / **中文版**

<a name="zh"></a>

# 世界总表

<!-- catalog-counts -->
**全馆 226 个项目，其中 102 款游戏**
<!-- /catalog-counts -->

[打开 CSV](worlds.csv) · [浏览书架精选](../worlds/README.zh-CN.md) · [推荐一个世界](https://github.com/cocofoxfox/Star-Library/issues/new?template=suggest-world.zh-CN.md)

在星夜图书馆按 `/` 搜索。试试「苏州 雨」「东京 火车」、`@skynet_tiantian` 或 `#011`。多个词要同时匹配。点「总表」逐行查找，点编号旁的箭头调整顺序。可输入页码，按回车跳转。点右上角的下载图标可下载完整 CSV 总表。要备份书签，请到「收藏」中点「导出收藏」。

选择「只看游戏」可以单独浏览游戏。打开书页，点「进入世界」前往原站。相关演示和出处见书页或完整总表。

## 推荐作品

在 GitHub Issues 里选「推荐一个世界」。给出名字、无需登录的 HTTPS 直达链接，以及一个值得发现的细节。可以附上公开原帖，分享者和创作者可能不同。请不要提交私人资料、登录凭据或临时预览链接。安全问题请按[报告说明](../docs/SECURITY.zh-CN.md#zh)处理。

## 怎么维护

1. 只编辑 [worlds.csv](worlds.csv)。每个世界一行，使用 UTF-8。分配一个从未用过的正整数 `id`。至少填写一个标题、直达地址和主题。核对网址和作品是否一致，排除重复收录。
2. 新作品把 `slot` 留空，立即进入下次生成的图录。想放上实体书架时，把相同主题的一个位置转给它。旧作品的 `slot` 留空，保留其编号。改变排序或换架不改变收藏和书页地址。请勿复用已撤下作品的编号。
3. 在仓库根目录用 Python 3.10 或更高版本运行下方命令。检查改动，再打开 `index.html` 试搜、试读和返回。提交 CSV 和生成后有变动的文件。构建不需要联网。不要直接修改生成的数据。
4. 分享单本书时，用主厅页面地址加 `#zh/hall/book/011`。分享总表时用 `#zh/hall/index/table`。换成 `#en` 前缀就是英文入口。

## 字段

| CSV | 用途 |
|---|---|
| `id` | 永久编号。网页显示 001、002 等。 |
| `title`, `title_zh` | 英文和中文名。缺一项时显示另一项。 |
| `url` | 作品的公开 HTTPS 直达链接。 |
| `theme` | 下方的一个主题代码。 |
| `tags` | 可搜索的中英文关键词。 |
| `x` | 可选的公开原帖链接。 |
| `hint`, `hint_zh` | 开书时可读的一句话。 |
| `slot` | 精选位置 1–100。每个主题十个位置。普通收录留空。 |
| `notice`, `notice_zh` | 需要提前说明的内容，例如闪光。 |
| `kind` | 分类，可选 `game`、`explore`、`science`、`art`、`music`、`make`、`story`。 |
| `genre`, `device` | 游戏填写类型，其他留空。设备为 `web`、`desktop`、`touch` 或 `webgpu`。 |
| `video`, `source` | 可选的演示视频与补充出处链接。 |

主题按书架排列。新增作品如无合适主题可选 `other`。

`transit` · `gardens` · `space` · `ocean` · `architecture` · `nature` · `motion` · `night` · `cities` · `art` · `other`

## 生成与检查

```sh
python -B catalog/build.py
python -B catalog/build.py --check
```

构建会根据总表自动更新中英文项目数和游戏数。运行 `python -B catalog/build.py --about` 可以预览仓库简介，简介需单独更新。

`worlds/worlds.js` 只含精选数据和总数。首次进入图录或直达其他作品时才读取 `worlds/directory.js`。两者都从总表生成。每页最多展示 24 张封面或 50 行。离线单文件版内嵌全部数据。

可选测试使用 Playwright 和三个浏览器。模拟记录只存在于临时目录。

```sh
python -B catalog/verify_scale.py chromium firefox webkit
```
