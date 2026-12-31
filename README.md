# TripCanvas

**把旅行计划变成一个可以离线分享的网站。** 按天看高德路线，按分钟看行程，导出一份 HTML 发给同行的人。

Build a self-contained trip website with daily AMap routes and a printable timeline. No account, API key or backend required.

[在线制作](https://apple-666.github.io/CBMountain/#zh) · [Live demo](https://apple-666.github.io/CBMountain/#en) · [下载离线编辑器](https://github.com/apple-666/CBMountain/releases/latest/download/TripCanvas.html) · [English](#english)

[![长白山四日游第 3 天，从驯鹿园到雪岭的高德路线与行程](docs/tc-day3.jpg)](https://apple-666.github.io/CBMountain/?day=3#journey)

**试试这条路线**　[打开第 3 天](https://apple-666.github.io/CBMountain/?day=3#journey)，点「雪岭景区」看从驯鹿园出发的路。再打开「详细时间线」，四天的行程可以并排对照。

如果你想留到下次出发时用，可以点 **Star** 收藏。做行程时卡在哪一步？欢迎[告诉我](https://github.com/apple-666/CBMountain/issues/new)。

[![Release](https://img.shields.io/github/v/release/apple-666/CBMountain?color=155d5b)](https://github.com/apple-666/CBMountain/releases)
[![License](https://img.shields.io/badge/code-MIT-155d5b)](LICENSE)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/apple-666/CBMountain)

## 给同行的人发一份能直接看的行程

1. 打开[在线编辑器](https://apple-666.github.io/CBMountain/#zh)，选「切换旅行」体验长白山四日、云南三日或京都两日。点「编辑行程」修改示例，或点「制作我的旅行」从空白开始。
2. 设置日期和每日站点。可在地图上点选位置，上传照片并选一张做封面。结束时间早于开始时间表示跨午夜。
3. 选「保存并预览」→「导出」。**HTML** 发给同行的人，用浏览器直接打开。**JSON** 留给自己继续编辑。需要纸质版时，选择「打印行程」。

## 试一试长白山四日游

- **高德每日路线**　点日程或地图下方的站名，查看相邻两站之间的驾车路线。选「放大地图」查看细节，下拉框可切回全天路线。第 1 天和第 4 天的航班单独列出。
- **详细时间线**　四天共 75 项活动，按实际时长排列，11 种颜色区分类别，虚线表示自选。点活动看备注，点「当日路线」回到对应日期。手机可横滑切换日期，桌面可把四天并排打印到一张 A3 纸上。

[![四天并排的详细时间线，含住宿、餐饮和活动备注](docs/tc-timeline.jpg)](https://apple-666.github.io/CBMountain/#zh)

| 在浏览器里制作 | 第 2 天的高德驾车路线 |
| --- | --- |
| ![编辑旅行信息、照片和日期](docs/tc-editor.jpg) | ![长白山北坡的日程与路线](docs/tc-route.jpg) |

<details>
<summary>查看云南、京都和手机端截图</summary>

![大理到丽江](docs/tc-yunnan.jpg)
![京都慢行](docs/tc-kyoto.jpg)
<img src="docs/tc-mobile.jpg" width="300" alt="手机端行程">

</details>

## 从 AI 对话导入

点「AI 导入」复制提示词，把它和旅行计划交给你使用的 AI。粘贴返回的 JSON，检查日期、地点和时间后保存。也可以直接粘贴下面的示例。应用自身不调用模型。

```json
{
  "title": "海边一日",
  "region": "青岛",
  "date": "2027-05-08",
  "intro": "沿着海岸慢慢走。",
  "days": [{
    "title": "栈桥的早晨",
    "stops": [
      {"time": "09:00", "end": "10:00", "name": "栈桥", "lat": 36.06, "lng": 120.32, "note": "桥头集合"},
      {"time": "11:30", "name": "午餐"}
    ]
  }]
}
```

支持 1–60 天，每天 1–40 项活动，最多 12 张照片。按时间排序，使用 `HH:MM`。经纬度为 WGS84，可一起省略。示例位置和时间仅供参考，出行前请核对实际地点、开放情况和交通方式。

<details>
<summary>详细时间线和地图的可选字段</summary>

- 每天可以写 `hotel`（住宿）、`meals`（餐饮）、`tip`（提醒）。
- 活动可填 `category`，支持 `rest`、`taxi`、`flight`、`bus`、`sight`、`meal`、`spa`、`hotel`、`free`、`walk`、`sleep`。`optional: true` 标记自选，`nextDay: true` 表示这项活动从次日凌晨开始。
- `place` 指定地图上显示的地点名。`byAir: true` 表示飞抵该站，把这一段从驾车路线中分开。`startHere: true` 适用于先离开酒店、稍后再回酒店的安排，每天最多标记一处。
- 查看[长白山完整示例](studio/changbai.json)中的字段。实际导入请使用上方 JSON 结构，或从编辑器导出 JSON 后修改。

</details>

**数据放在哪里？** 浏览器只保留最近一次保存的草稿，从「切换旅行」恢复或删除。切换设备或清除浏览器数据前先备份 JSON。分享 HTML 和 JSON 前请检查照片及行程中的私人信息。直接转发演示网址只会打开示例。

**离线能做什么？** 从 [Releases](https://github.com/apple-666/CBMountain/releases) 下载 `TripCanvas.html`，用现代桌面浏览器打开即可编辑。地图选点和街道底图只在在线版提供，主动启用时会向 [OpenStreetMap](https://www.openstreetmap.org/copyright) 请求地图瓦片。导出页面内嵌图片、路线示意和详细时间线，可离线查看。示意图连线仅代表先后顺序。

**高德需要联网吗？** 需要。在线版的长白山、云南公开示例默认显示[高德驾车路线](https://lbs.amap.com/api/uri-api/guide/embedded-map/embedded-route)。个人行程、离线编辑器和导出网页默认显示带站名的示意图。启用高德后会发送当前路线的地点名称与坐标，切换日期或路段时同步更新。「高德定位」只传入所选地点。

## English

Try the [English editor](https://apple-666.github.io/CBMountain/#en) or download [the portable editor](https://github.com/apple-666/CBMountain/releases/latest/download/TripCanvas.html). Choose **Explore trips** for Changbai, Yunnan or Kyoto. Edit a sample, start a blank trip, or use **AI import** to copy a prompt and paste structured JSON from your own AI tool. No model calls are made by TripCanvas.

- Add dated stops, notes and photos. Use **Pick on map** online, or enter WGS84 latitude and longitude together. Check sample coordinates before travel.
- The online Changbai and Yunnan examples open with AMap directions. Select a stop for one leg, or choose **Expand map**. Flights appear separately. Personal trips, the portable editor and exported HTML start with a labeled sketch. Enabling AMap sends the relevant stop names and coordinates over the network.
- Open **Detailed timeline** to compare all 75 activities in the four-day Changbai example. Select a block for details, jump to its day or print the schedule.
- **Save & preview** keeps one local draft in this browser. Open **Explore trips** to resume it. Switching languages translates controls and examples. Your writing stays as entered.
- Export **HTML** for a self-contained viewer, **JSON** for editing, or print to PDF. The files contain your photos and trip details. Check them before sharing. The demo URL does not contain your draft.
- Street tiles are opt-in and requested from OpenStreetMap on the web. The offline editor and exported file show a coordinate sketch without fetching tiles.

## 本地开发与部署 / Development

Node.js 20+ 构建，无需安装 npm 依赖。仓库内含 Leaflet 1.9.4 和 gcoord 1.0.8。构建仅使用公开编辑器源码与示例图片。

```sh
node studio/build.mjs
python -m http.server 8082 --bind 127.0.0.1 --directory dist
```

Open [localhost](http://127.0.0.1:8082). Run `python studio/test.py` with Python Playwright and Google Chrome installed. The browser tests start their own loopback server.

- [编辑器与数据校验](studio/editor.js) · [网页](studio/reader.js) · [详细时间线和高德路线](studio/journey.js) · [双语示例](studio/samples.js)
- [一键部署编辑器到 Netlify](https://app.netlify.com/start/deploy?repository=https://github.com/apple-666/CBMountain) · Or host `dist/index.html` and `dist/photos/` together on any static host.
- 只发布一段旅行时，将导出的 HTML 改名为 `index.html` 并单独上传。Please only publish information you intend to make public.

## 项目来源与许可 / Credits

TripCanvas 从[长白山四日游原版](https://apple-666.github.io/CBMountain/classic.html)演变而来。[原版文档](docs/classic.md)介绍保留在 `site/` 的长白山专题及可选后端。新版编辑器不调用该后端。

[原创代码 MIT](LICENSE) · [Leaflet BSD-2-Clause](studio/vendor/Leaflet-LICENSE.txt) · [gcoord MIT](studio/vendor/gcoord-LICENSE.txt) · [示例摄影与截图许可](studio/photos/CREDITS.md)。照片和地图内容不包含在 MIT 许可内。Photos retain their own licenses.
