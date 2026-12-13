[English](README.md) / **中文版**

<a name="zh"></a>

# 一本书，两个世界

这里演示一条普通链接如何连接两个作品。要看百卷版，请打开[星夜图书馆](../worlds/README.zh-CN.md)。在主厅点雪山书，再点极光小屋左上角的图标回馆。[把同一枚图标放进你的世界](../docs/README.zh-CN.md#icon-zh)。

把整个示例放在本机。用浏览器打开 [library/index.html](library/index.html#zh)，点书上的雪山。到达小屋后，点灯笼旁的木门，或者用浏览器后退。藏书室左上角的“连接原理”会显示当前链接。

点顶部的“转场”，选择一个效果预览。预览会留在原地。再点书或木门，就会带着这个效果穿越。每个入口可以有自己的动画。也可以[自己设计一种](transitions/README.zh-CN.md#zh)。

## 给自己的世界加一个入口

先用未登录的浏览器试开目标网址。选择能直接进入作品的公开 HTTPS 地址。把下面的示例地址换成它。作者只需要改自己的世界。

```html
<a href="https://example.org/world/" referrerpolicy="no-referrer">走进雪山</a>
```

可以把链接放在一张图片上，也可以像这个示例一样，把链接的可点击区域放在画面里的书上。如果用 Three.js、Canvas 或游戏引擎，在已有的物体点击事件里调用下面这行代码。先让访客看清目标域名。

```js
window.location.assign("https://example.org/world/");
```

**给编程助手的提示词**

> 在我的世界里选一件物品，给它一点来自另一个世界的线索。先显示目标域名。仅在访客点选这件物品后，在当前标签页直接打开 [对方作品的公开 HTTPS 网址]。保留原有交互。不要预先加载对方页面、嵌入 iframe、引入第三方脚本或要求对方改代码。

## 两个作者各自托管时

1. 每位作者单独托管自己的文件夹。两边无需共用服务器或安装依赖。若要保留动画菜单，每个站点都放一份同级的 `transitions/` 文件夹。只需普通链接时，删去页面中引用该文件夹的标签即可。单独托管小屋时，在 `id="libraryHome"` 处填入[回馆代码](../docs/README.zh-CN.md#icon-zh)里的 `href` 和 `src`。也可以移除这枚图标。
2. 在 [藏书室](library/index.html#zh) 找到 `id="passage"`，把 `href="../cabin/index.html"` 换成小屋的完整网址。同步更新链接里的目标名称和 `<small>` 内的域名，方便关闭脚本的访客查看。只使用作者选定的固定地址。
3. 对方可以自己决定是否放回链。要改小屋的入口，在 [小屋](cabin/index.html#zh) 改 `href="../library/index.html"` 和对应文字即可。两页的语言切换只给这对本地示例加 `#en` 或 `#zh`。其他作品的查询参数和定位片段保持原样。
4. 如果链接失效或出现异常，按[报告说明](../docs/SECURITY.zh-CN.md#zh)处理。

## 验证跨站连接

如果有 Python 3，在此目录运行 `python serve.py`。打开输出的 Library 地址。两个站点只在本机运行。它们使用不同主机名和端口。访问时没有中转。用 Ctrl+C 停止。

两个站点均禁止 iframe 嵌入，均未开放跨域数据读取。点书后地址栏会从 `127.0.0.1` 变成 `localhost`。这是浏览器导航。目标站负责自己的画面、加载、登录和进度。浏览器后退能回到上一页，能否回到原位置取决于该页如何保存状态。

自动测试另需 Playwright。在独立的 Python 环境中运行下方命令。测试包含无脚本页面、拒绝嵌入、浏览器后退和一个完全没有回链的第三方样本。全部样本在本机运行。

### 可选测试

```sh
python -m pip install playwright==1.66.0
python -m playwright install chromium firefox webkit
python verify.py
```

[超链接](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a) · [同源规则](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy) · [嵌入限制](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors)
