# Zen 时段天气 / Zen Hourly Weather

街道级 5 天 / 5 时段天气，布局与交互参考 Apple 天气小组件和 `wanghcongcong-lulu/MacDock` 天气组件，颜色跟随 PecoFence 主题（磨砂黑/浅色自动适配，不单独写死蓝色）。

## 功能
- 在「插件设置」里填完整地址（如 `北京市朝阳区`），插件自动拆出街道名并匹配省/市，解析到街道级坐标；查不到街道时自动退回区/市级。
- 可选填「手动经纬度」（`纬度,经度`）直接指定精确位置。
- **默认显示含今天在内的 5 天日期**：第 1 天显示「今天」，其余 4 天按真实日期推算显示星期（如「周五」「周六」「周日」「周一」），每列显示天气图标与当天「低温~高温」。
- **点右上「时段 ›」胶囊或组件下方切换为 5 个时段**：第 1 格固定为「现在」，后面 4 格依次 +1 小时，每过一小时自动往前滚动，跨午夜顺延到次日；再点一下切回 5 天。
- **点右上「隐藏 / 显示」按钮或地址本身**，即可隐藏/显示地址（默认显示，录屏时可一键隐藏，状态会记住）；按钮文字会随当前状态变化，再点一次恢复；「时段 ›」切换按钮不受影响。
- 可选在时段视图下显示降水概率。
- 数据源 Open-Meteo（免费、无需密钥）；强调色默认跟随主题。

## Network access / 联网说明

Sends only the address words derived from your setting (e.g. "朝阳") to `geocoding-api.open-meteo.com` to resolve coordinates, and the resulting latitude/longitude to `api.open-meteo.com` to fetch public weather forecasts. No local files are uploaded.

仅将插件设置中地址拆出的地名（如「朝阳」）发送至 `geocoding-api.open-meteo.com` 查询坐标，并将得到的经纬度发送至 `api.open-meteo.com` 获取公开天气预报；不上传本机文件。

## Notes
- Weather grid resolution is a few kilometres; very local showers cannot be guaranteed.
- No API key required. Manual coordinates override address lookup.
