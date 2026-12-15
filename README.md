# Chainsaw · CF-Server-Monitor 第三方主题

独立 Vue 3 + Vite 主题，支持 hash 路由、响应式卡片、资源和网络历史、GPU、磁盘 IO、深浅色、中英文和多 Worker。生产页面不附带模拟数据。

V3.2「门后什么也没有」在月夜天台上加入倒悬城市、开裂的月亮和一扇黑门。电次、帕瓦、早川秋、玛琪玛、蕾塞、姬野分别出现在节点卡片中。分镜由规范化的 Worker 来源和服务器 ID 决定，名称、排序或筛选变化不影响角色。详情页沿用同一分镜。多台服务器可使用同一角色，角色与节点状态无关。波奇塔出现在统计、载入、离线、空结果和页脚。紧凑模式隐藏节点分镜。素材说明见 [ASSETS.md](ASSETS.md)。

顶部数字取自已成功读取的站点快照。多个站点中若有一个站点读取失败，页面标出已加载站点数，可以单独重试失败站点。已载入站点中有某项统计缺失时，该项显示“—”。在线比例按有效的在线数和总数计算。网络柱图最多展示 12 个下载较快的在线节点，按下载速率排列。

节点在最近一次上报满五分钟后转为离线，快照统计保持原值。离线时显示上次上报时间和资源用量，实时网速改为“—”，仍可进入详情查看历史。资源使用率高于 85% 时增加斜纹和文字提示。小图及历史图表通过不同线型和标记区分线路。点击图例或用键盘空格键切换显示，至少保留一条可见线路。

首页列出全部已载入的节点。筛选或搜索时，列表标题显示“匹配数 / 已载入总数”，顶部快照不随筛选变化。可按状态筛选节点，搜索名称、ID、分组、地区或标签。默认保留后端顺序，也可按名称升序或 CPU、内存占用率、下载速率降序排列。数值排序会随实时数据更新，缺失值排在末尾。筛选、搜索和排序均在浏览器内完成，进入详情再返回时保留，刷新后重置。“清除筛选”会恢复所有节点并保留排序方式。

## 本地使用

需要 Node.js 22 或更新版本。

```sh
npm ci
npm run dev
npm run check
```

默认读取同源后端。静态或本地跨域部署需要 `API_BASE` 环境变量，也可以在 HTML 的 `meta[name="apiBase"]` 中配置一个或多个 Worker **origin**，英文逗号分隔。不要填路径、账号、查询字符串。

```sh
# 在当前终端设置 API_BASE 后运行
npm run build
```

构建产物在 `dist/`，严格只有 `index.html` 和 `assets/`；脚本和样式使用相对地址。源码根目录与构建目录是两种不同交付物，请勿把整个源码目录作为主题产物提交。

首页 `/#/`；详情 `/#/server/:id`。多站详情附带 `?site=<后端索引>`，不改变详情路由格式。后台入口使用所选 Worker 的 `/admin#/admin`，主题不实现登录或管理功能。

## GitHub Pages

1. 把本目录内容放在主题仓库根目录，提交源码和 `package-lock.json`。
2. Settings → Secrets and variables → Actions 添加 Repository Secrets：`API_BASE`、`TITLE`、`BACKGROUND_IMAGE`、`CSP_API`、`CSP_STATIC`。不使用的可留空。Worker 地址只放 Secret，不写进源码。构建后地址必然会作为浏览器运行时配置出现，Secret 注入并不使公开前端的后端地址保密。
3. `CSP_API` 和 `CSP_STATIC` 填允许的完整 origin，逗号或空格分隔。远程背景、字体和自定义外部脚本的来源需放进 `CSP_STATIC`。API 与对应 WS origins 从 `API_BASE` 自动加入 CSP。
4. Settings → Actions → General → Workflow permissions 允许读写；workflow 已声明 `contents: write`。
5. 推送 `main` / `master` 或手动运行 workflow。它会构建并向 `dist` 分支**追加提交**，保留源码 HEAD 的完整提交说明。没有 force push，并使用 concurrency 串行部署。源码说明通过文件传给 Git，不作为 shell 命令执行。
6. Settings → Pages → Deploy from a branch，选择 `dist` / root。

每个 Worker 均需设置 `CORS_ALLOWED_ORIGINS`：只填纯 origin，多个值用逗号分隔，无路径、参数或末尾 `/`。例如填本地开发 origin 及 GitHub Pages origin；多个仓库的 Pages 路径不属于 origin。跨域私有站需要主题所在 origin 的 `localStorage.jwt_token`；Worker origin 的 localStorage 无法跨域自动读取。请按平台支持的登录/凭证交接流程提供 JWT，不在主题内增加登录接口。WS 同源使用 `cfsm_auth` Cookie，跨域附带 `token`。

使用真实 Turnstile 公钥做本地验收时，对应测试组件还需允许预览主机（Hostname Management 填主机名，不含协议和端口）。`110200` 表示主机未授权；主题会显示错误并停止自动重试，由用户配置完成后主动重试。生产组件建议不保留本地主机授权，详见 [Cloudflare 本地测试说明](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)。

## 配置与外观

站点标题、语言、preferred_theme 来自首次缓存的 `/api/config`。背景优先由后台注入的 HTML/CSS 控制；静态托管可通过 Secret `BACKGROUND_IMAGE` 注入 meta。当前官方 `/api/config` 不返回后台的 `custom_bg`、`custom_head`、`custom_script`，它们由 Worker 服务 HTML 时注入，因此纯 GitHub Pages 直连无法仅靠配置 API 同步这些未返回的字段。主题不为此调用管理接口。Worker 托管会保留后台注入内容；未来配置返回背景/脚本字段时也支持读取。后台注入的自定义脚本本身可能发起额外请求，属于管理员的独立代码，不属于主题的内置请求流程。

主题自身 `theme_options` 默认值：

```json
{"density":"comfortable","accent":"#f26b38","showCharts":true}
```

顶部保留首页链接、深浅色切换按钮和管理齿轮，其余主题设置继续由后台控制。`preferred_theme` 支持浅色、深色或跟随系统；访客点击顶部切换按钮会在本地 `localStorage.theme_preference` 保存个人深浅色偏好（与内置后台共用键名，不影响后台配置且不发起额外请求）。`density: compact` 会收起列表分镜，`showCharts: false` 会关闭列表小图。黑白界面独立使用墨色和纸色，保留 `accent` 配置和 CSS 变量供自定义样式使用。自定义背景单独转为灰度，官方 Turnstile 组件保持原样。localStorage 仅用于平台 JWT、按 Worker 隔离的 Turnstile 凭证和本地深浅色偏好，不作为主题选项的唯一存储。

详情页绘图区支持鼠标悬停查看最近的真实样本，提示框显示完整采样日期、时分秒与各条曲线的值；缺失值显示 —，超时显示“超时”，零值正常显示。手机轻点选中、点击图表外关闭，不拦截纵向滚动。图表获得键盘焦点后用左右方向键逐个查看，Home/End 跳到首末样本，Escape 隐藏。实时更新保留所选时间，样本移出窗口或切换时间范围时清除选择。交互仅使用已加载的数据，不发起额外请求。

## 请求预算和已批准的例外

| 事件 | 监控 REST | WS |
| --- | --- | --- |
| 单页初始化，每个 Worker | 配置一次 | 暂无 |
| 首页首次进入，每个 Worker | 列表一次 | subscribe=all + 该后端的 IDs |
| 返回首页 | 使用内存缓存 | 重建首页订阅 |
| 首次进入单台详情 | 当前指标一次 + 默认 0.167 小时历史一次 | subscribe=该 ID |
| 返回已访问详情 | 使用内存缓存，包括已选范围 | subscribe=该 ID |
| 主动切换历史范围 | 所选范围的 history/all 一次 | 保留当前订阅 |
| 页面隐藏 | 无 | 关闭连接和待执行重连 |
| 恢复可见 | 当前页面列表或单台当前指标一次；不重读配置或历史 | 数据载入后重连 |
| 手动重试失败站点 | 仅重试失败的配置或列表，配置恢复后读取列表 | 仅连接该站点 |
| 断线 | 不查询 REST | 1/2/4/8/16/30 秒退避，最多 6 次 |
| 会话时限 | 无自动查询 | 主动关闭，用户点击继续才恢复 |

**用户已批准 Turnstile 验证凭证交换例外**：首次配置读取用于获取公钥；没有缓存凭证、或收到明确的 Turnstile 403 拒绝时，人机验证后额外 GET `/api/config` 携带一次性 token 获取 `turnstile_verified`。此响应仅用于签发凭证，不替换已缓存的配置、不刷新监控数据。并发请求共享一个交换流程。数据请求最多补试一次，再失败会显示错误。官方 `/api/ws` 不执行 Turnstile 验证，但私有站仍执行 JWT/Cookie 验证。

以上例外是需求确认后的实现范围，不会以“严格全生命周期只读一次 config”掩盖实际交换请求。

跨域私有请求使用当前 `localStorage.jwt_token`：HTTP 发送 Bearer，WS 仅在不同 origin 时添加 URL token，同源继续使用 HttpOnly Cookie。每次重连重新读取 JWT，避免沿用旧登录。JWT 的 exp 仅作为到期提示，签名仍由后台验证；私有实时连接到期主动关闭并进入内置后台，不增加配置探测或 REST 轮询。依据 [WebSocket 标准](https://websockets.spec.whatwg.org/#feedback-from-the-protocol)，浏览器把握手 401 和其他网络失败统一隐藏为连接失败，因此不把每次 1006 当作已确认的 401；未知失败保持有限退避，并显示停止重试提示。

收到实际 401 时清理本次请求对应的 JWT，并只发起一次后台跳转、关闭现有连接。若响应较晚且 JWT 已被新登录替换，不清除新 JWT，原请求最多用新登录补试一次。仅 HTTP 403 且 JSON 错误为 `Turnstile verification failed` 时清除本次请求对应的旧验证凭证；权限 403、边缘 HTML 拒绝和网络/CORS/CSP 失败均保留验证缓存。并发或迟到响应不会抹掉已经交换的新凭证；重新人工验证和交换最多一次，继续失败就暴露错误。

验证对话框不提供取消入口，Escape 和点击背景不会关闭；验证成功后自动继续。脚本加载失败时保留对话框，显示错误并允许手动重试；重试会重新加载脚本，不复用失败的 Promise。验证交换或数据读取失败后，失败的首页或详情首次加载缓存会释放，允许再次导航进入恢复流程；不自动补拉或轮询。

首页按每台服务器积累增量样本，每秒最多合并一次响应式数据，每个后端每次只遍历列表一次。CPU、内存、Swap、网速及报告级磁盘、GPU、探测字段按字段覆盖，缺失字段保留。首页小图仅使用列表返回的 ping/loss 窗口，没有按服务器补拉历史。总数和在线统计保留后端 stats 的快照口径。

详情所有历史共用 history/all。实时曲线只在内存追加本轮最新样本，不轮询历史。超出 1200 点时按所选时间范围分桶抽样，保留范围两端及代表性的资源峰值、探测超时/空值点，避免 24 小时视图被新样本挤成最近 20 分钟。抽样保留原始记录，不生成平均值或伪造零值。false 和缺失值不画点，探测线路的 null 表示超时，曲线上留空并标记三角。其他指标的 null 表示缺失。0 正常显示。磁盘 IO 只读 disk 对象，历史均缺失时不渲染该图。ram/disk 容量为 MB，转换成字节格式显示；网速为 B/s。

屏幕宽度不超过 700 像素时，每行显示一张节点卡和两张摘要卡。701 到 960 像素显示两张节点卡和两张摘要卡。961 到 1120 像素显示两张节点卡和四张摘要卡。超过 1120 像素显示三张节点卡和四张摘要卡。

## 验证

```sh
npm run check
npx playwright test
```

单独运行 `npx playwright test manga.spec.js` 可检查主题、模拟站点故障、图例切换和 1 至 100 个节点的布局。测试使用隔离数据并在 `test-results/` 下生成浅色和深色首页、详情页截图，生产构建不会包含这些测试数据。

浏览器测试优先使用环境变量 `CHROME_PATH` 指定的可执行文件，然后查找 Windows 默认安装位置的 Chrome 或 Linux 的 `/usr/bin/chromium`。找不到时使用 Playwright 自带的浏览器，可通过 `npx playwright install chromium` 安装。大部分测试使用 mock 后端与 Turnstile；新增原生测试使用只绑定本机的 HTTP/CORS/WebSocket 服务和独立测试 JWT。测试不连接真实 Worker/D1，也不消耗数据库额度。

测试范围及真实后台未完成项见 `VALIDATION.md`。在真实测试 Worker 完成公开/私有 × Turnstile 开/关四种组合验收之前，请勿提交主题商店或宣称已通过真实部署验收。

参考：[官方主题 API 文档](https://github.com/huilang-me/CF-Server-Monitor/blob/main/theme-develop.md)。
