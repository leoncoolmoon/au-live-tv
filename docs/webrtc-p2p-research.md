# WebRTC P2P 能不能优化这个站的“网络效率”？

调研日期：2026-12-19 ｜ 对应版本：`82669be`（备份见下）
状态：**研究结论，未改任何线上代码。**

---

## 0. 一句话结论

**现在不值得做。** 我们的视频流量不经过自己的服务器，P2P 省不到我们的一分钱带宽；
而它会增加手机用户的上传流量和耗电，在“医院里用移动数据看 480p”这个场景下几乎只有坏处。
真正能省流量、改善体验的是码率上限/省流量模式，不是 P2P。

---

## 1. 先看现状：数据是怎么走的

```
用户手机 ──(1) HTML/JS/JSON (~100 KB)──▶ GitHub Pages（免费）
用户手机 ──(2) HLS 分片 (连续, 几百 MB/小时)──▶ 广播方的 CDN（Akamai 等）
```

- 我们只付 (1) 的托管，GitHub Pages 免费且不计量；
- (2) 是广播方 CDN 直接到用户，**不经过我们的任何服务器**，我们也不付钱；
- 全站没有后端、没有数据库、没有流媒体服务器；
- 观众规模：44 个频道分散在澳大利亚各地，同时在线同一频道的人数大概率是个位数。

**P2P 优化的对象是“源站/CDN 的出口带宽”。我们恰好没有这个成本。**

---

## 2. P2P 能带来什么、带不来什么

| 维度 | 会不会变好 |
|---|---|
| 我们的托管成本 | ❌ 本来就没有视频带宽成本，无可省 |
| 广播方 CDN 费用 | ✅ 会省一点——但省的是广播方的钱，不是我们的 |
| 观众下载量 | ❌ 一个字节都不会少（省的是把分片发给别人，自己仍要收） |
| 观众上行流量 | ❌ 会增加（用他们的移动流量与电量替 CDN 分发） |
| 起播速度 | ⚠️ 通常更慢：先握 WebRTC、找 peer、建 DataChannel |
| 弱网/卡顿 | ⚠️ 有利有弊：peer 够多、上传够好时可能更稳；移动网络下多半更差 |
| 实现复杂度 | ❌ 多一个信令/跟踪服务器，还可能要用 TURN 中转 |

**关键点：P2P 不是“加速器”，它是“把分发成本转嫁给观众”的机制。**
对家庭宽带、桌面端、长视频站点它是划算的；对移动数据用户（正是我们的病人）不划算。

---

## 3. 现有技术选项（2026 年的现状）

### A. P2P Media Loader（开源，Novage）

- 用 **WebRTC DataChannel** 在浏览器之间传 HLS / DASH 分片，和 CDN 混合使用（先试 peer，拿不到再回源）。
- 仓库：<https://github.com/novage/p2p-media-loader>（有 hls.js / dash.js / shaka 插件）。
- 需要：**WebTorrent tracker 做信令**（WSS）+ **STUN**，NAT 打不通时还要 **TURN** 中转。
- 官方的默认配置可以用公共 tracker 和 STUN，但公共服务的稳定性和匿名性不适合上线。
- 可以直接配合我们正在用的 hls.js（有官方 HLS 插件，接管 hls.js 的 loader）。

### B. SwarmCloud / CDNBye（商业 SDK）

- 同样的 WebRTC DataChannel + 类 BitTorrent 协议。
- 按流量卖套餐（控制台里有日/月/补充流量包，支付宝/PayPal）——**要花钱，和我们“零成本”的现状相反**。

### C. Peer5（被 Microsoft 收购，属于企业 eCDN）

- 面向企业内部直播/大型活动，按 1000 名观众级别才能体现 P2P 价值，不适合我们。

### D. 自研

- 要自己写信令、peer 发现、分片调度、失败回源；对一个静态小站是不成比例的投入。

---

## 4. 什么规模才划算：并发人数门槛

P2P 的收益跟 **“同时看同一个频道的人数”** 成正比，而不是总访问量：

- 行业资料一般要 **同一直播间 10–20 个并发观众**，P2P 才开始真正接手分发；
  在此之前 peer 之间互相找不到，全部回源，还白白付出握手成本。
  （参考：欧盟 CORDIS 的 P2P 直播研究里引用过 BitTorrent 的“10–20 并发起效”说法）
- Microsoft eCDN 的官方例子是 **1000 名观众 × 2 Mbps ≈ 90% P2P 卸载**，这是企业内网。
- 我们的估计：整个站在线人数都未必到 100，还要分摊到 44 个频道 → **单个频道 1–3 人**。
  这个规模 P2P 的效率基本是 0。

---

## 5. 我们这个场景特有的问题

1. **用户是移动数据**（医院 Wi-Fi 明确不支持视频）。
   WebRTC 上传会消耗他们刚买的 5–30 GB 流量；用别人的流量替 CDN 干活，在道义和体验上都说不过去。
2. **移动网络 NAT / CGNAT** 让端到端直连的成功率下降，需要 TURN 中继；
   TURN 是真正的流量成本，要么自建服务器，要么买服务。
3. **耗电与发热**：WebRTC 长连接需要保活，移动网络下还要处理休眠唤醒（IETF 的移动 WebRTC 草案专门讲过）。
4. **每个频道是独立 swarm**：观众分散在 44 个频道，每个 swarm 都太小。
5. **很多流带 token（如 `hdntl`）或 AES 加密分片**：peer 之间要能共享，签名/密钥得一致；
   广播方流 URL 本来就有时效性，P2P 缓存复用可能直接失败。
6. **条款与版权**：我们现在是“播放器只拉官方流”。开 P2P 后，用户的浏览器会把广播方的流再发给其他用户——
   这是在替广播方再分发，很可能违反其使用条款，并让“版权风险”从‘看’升级为‘传播’。
   这一条比性能更值得警惕。

---

## 6. 如果将来真要试，最小实验怎么做

先不碰线上，在独立分支上：

1. 只在 **单个最热门频道** 上启用 P2P Media Loader 的 hls.js 插件；
2. 信令先用自建或可信的 WebTorrent tracker；写清楚用到的 STUN/TURN；
3. 仅在 `navigator.connection` 不是 `saveData`、不是蜂窝网络、且设备非移动端时才启用；
4. 埋点对比：起播时间、卡顿率、P2P 命中率、上行字节；
5. 跑 2–4 周，看单频道并发有没有到 20+；没有就删掉。

**前置条件**：单频道稳定并发 ≥ 50–100，或者我们自己开始承担流媒体带宽成本。

---

## 7. 比 P2P 更值得做的“网络效率”优化（成本低、风险低）

| 优化 | 收益 | 备注 |
|---|---|---|
| **480p 码率封顶 / 省流量开关** | 直接省 30–60% 流量（相对 720p） | 手机小屏几乎无损；蜂窝网络默认开 |
| 后台自动停流 | 省流量、省电 | `visibilitychange` → `hls.stopLoad()` |
| 起播低码率、再 ABR 上升 | 弱网也能更快出画面 | `abrEwmaDefaultEstimate`、`startLevel` 已调过 |
| 短视频缓冲上限 | 减少预取浪费 | 现在 `maxBufferLength: 12`，可做省流量时降到 8 |
| 只在点播放后才初始化 hls | 免得用户只是打开页面就吃掉流量 | 已部分如此 |
| 清晰度选择器（480p/720p/自动） | 让用户自己决定 | 可加在播放器下面 |

这些都只需改 `index.html` 的配置，**不需要任何服务器**。

---

## 8. 结论

- P2P 技术本身成熟（P2P Media Loader 就是开源的现成方案，能和 hls.js 配合），
  但它解决的是“CDN 出口成本”，不是“用户网络差”。
- 本站视频不走自己的带宽，观众少而分散、以移动数据为主 → **投入产出比是负的**。
- 现在建议把精力放在 480p 封顶与省流量模式上；
  等单频道并发真的起来了、或者我们开始自己托管流媒体时，再重新评估。

---

## 9. 备份与分支

| 名称 | 指向 |
|---|---|
| `main` | 线上版本 `82669be` |
| `backup/au-live-tv-2026-12-19` | 备份分支，同一 commit |
| tag `backup-2026-12-19` | 备份标签 |
| `backups/au-live-tv-82669be-2026-12-19.zip` | 文件级快照（31 KB） |
| `research/webrtc-p2p` | 本研究报告所在分支（代码与 main 相同） |

> P2P 相关改动目前只在研究分支有文档，**没有改站点代码**。

---

## 参考

- P2P Media Loader（Novage）：<https://github.com/novage/p2p-media-loader>
- P2P Media Loader 组件说明（WebRTC DataChannel、STUN、WebTorrent tracker）：
  <https://docsearch.algolia.com/mcp/docs/repo/novage/p2p-media-loader>
- SwarmCloud 文档：<https://docs.swarmcloud.net/>
- Microsoft eCDN FAQ（1000 观众 / 90% 卸载的例子）：<https://learn.microsoft.com/en-us/ecdn/troubleshooting/faq>
- 欧盟 CORDIS 的 P2P 直播测量（并发 6–20 才开始起效）：<https://cordis.europa.eu/docs/projects/cnect/8/318398/080/deliverables/001-318398ECOUSIND33renditionDownload.pdf>
- IETF：RTCweb Considerations for Mobile Devices：<https://datatracker.ietf.org/doc/html/draft-isomaki-rtcweb-mobile>
