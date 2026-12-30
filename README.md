# 长白山秘境 · 延吉四日游

从二道白河的雾凇漂流，到延吉街头的夜市。用四天时间线、互动地图和雪景相册，记录一段东北冬日旅程。

![长白山秘境首页，天池群峰与行程入口](docs/home.jpg)

## 四天怎么走

| 第一天 · 抵达 | 第二天 · 北坡 | 第三天 · 雪岭 | 第四天 · 延吉 |
| --- | --- | --- | --- |
| 浦东出发，夜游二道白河 | 雾凇漂流、天池、长白瀑布 | 驯鹿园、雪岭林海、转往延吉 | 民俗村、市区漫步、返程 |

![四日行程卡片](docs/itinerary.jpg)

### 在地图上查看第二天的路线

按天切换景点，查看沿途停靠点和驾车路线。侧栏可单独查找酒店、机场和周边滑雪场。

![高德地图上的第二天游览路线与地点标记](docs/map.jpg)

### 同一刻，四天分别在做什么

四列共用一条时间轴。每小时占 54 像素，短暂停留和长途车程按分钟等比显示，跨午夜的行程标注次日。

![四天并排的行程时间线](docs/timeline.jpg)

### 手机上查看当天安排

<p align="center">
  <img src="docs/mobile.jpg" width="38%" alt="移动端首页">
  <img src="docs/mobile-timeline.jpg" width="38%" alt="移动端第二天时间线">
</p>

### 天池的四个视角

![雪峰、云海、冰湖和雪岭相册](docs/gallery.jpg)

<details>
<summary>查看统计后台截图（模拟数据）</summary>

![模拟浏览量、点赞与渠道统计](docs/admin.jpg)

</details>

## 本地预览

需要 Python 3。进入仓库根目录后运行以下命令，在浏览器中打开 localhost 的 8082 端口。

```sh
python -m http.server 8082 --bind localhost --directory site
```

- 首页、相册、时间线和打印版可直接查看。示例日期、人数和航班均为演示数据。
- 地图需要自己的高德 Web 端 JS API 配置。将 `site/config.example.js` 复制为 `site/config.js`，填写 Key 和安全密钥，配置本地访问白名单后打开 `map.html`。请勿提交配置文件。截图使用已配置的地图，仓库不附带预计算路线。
- 统计默认关闭，点赞只在当前页面演示。可选的 PHP 8 和 MySQL 接口源码见 `backend/api.php`，需自行准备数据库及服务端配置。启用前请明确告知访客采集范围并取得同意。

## 修改行程

| 文件 | 用途 |
| --- | --- |
| `site/index.html` | 首页文案、四日卡片和相册 |
| `site/data.js` | 地点、每日路线、行程与提示 |
| `site/timeline.html` | 交互时间线及分日锚点 |
| `draft/长白山延吉4日时间线.html` | 单页打印稿 |
| `scripts/precompute.js` | 用本机 Chrome 和自备地图配置生成路线缓存 |

修改两份时间线中的 `DAYS` 后，运行 `node draft/_check.js` 校验打印稿的时间范围、重叠和类别。重新导出打印稿时，同步更新 `site/assets/` 下的时间线 PDF 和海报。

## 许可与署名

原创代码采用 [MIT 许可证](LICENSE)。雪景照片及截图中的对应影像保留各自的 CC BY-SA 许可，作者、原图和许可见[图片来源](site/assets/bg/CREDITS.md)。地图截图保留高德地图署名，第三方地图内容不在代码许可范围内。
