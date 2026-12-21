# 流派数据每日热更新指南（仅更新 `meta.json`）

本工程已内置 **流派数据免审核热更新** 能力，阵容图与玩家村庄数据不受影响。

## 读取优先级
1. **远端最新数据**（配置 `META_REMOTE_URL` 后每次进入「配兵」页静默拉取，校验通过才覆盖缓存）
2. **本机缓存**（`meta-remote-v1`，下次打开秒开最新数据）
3. **包内兜底**（`miniprogram/config/meta.json`，断网或远端异常时永远不会白屏）

## 一次性启用步骤
1. 把最新的 `meta.json` 传到任意 HTTPS 对象存储（推荐微信云开发云存储、腾讯云 COS、阿里云 OSS 或 Cloudflare R2）。
2. 在微信公众平台 → 开发管理 → 开发设置 → **request 合法域名** 中添加该域名。
3. 打开 `miniprogram/services/station.js`，填入你的 HTTPS 地址：
   ```js
   const META_REMOTE_URL = 'https://你的域名/meta.json'
   ```
4. 上传一次小程序代码审核通过后，**以后更新流派数据只需覆盖云端的 `meta.json`，不用再提审**。

## 每天更新只需 2 步
1. 校验新数据格式与使用率合计（防止写错覆盖线上）：
   ```bash
   node scripts/check_meta.cjs path/to/new-meta.json
   ```
2. 看到 `PASS` 后，上传覆盖云端的 `meta.json` 即可。

## 安全保护
- 内置 `isValidRemoteMeta()`：当云端返回空内容、JSON 损坏、或已核实记录少于 5 条时，自动丢弃并保留现有好数据。
- `META_REMOTE_URL` 留空时完全不发网络请求，离线预览与本地开发零报错。
