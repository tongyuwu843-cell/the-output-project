# The Output Project

支持自定义名字的双人记录面板。界面为英语，所有记录、跨日和 16:00 提醒按香港时间计算。提供免安装离线版和基于 Supabase 的双人实时同步版。

## 免安装离线版

**[下载 Windows 免安装包（含中文说明）](https://github.com/tongyuwu843-cell/the-output-project/releases/latest/download/The-Output-Project-Portable.zip)** · [只下载 HTML 单文件](https://github.com/tongyuwu843-cell/the-output-project/releases/latest/download/The-Output-Project.html)

1. 将 ZIP 解压到固定文件夹，双击 `The-Output-Project.html`，用 Chrome 或 Edge 打开。只下载 HTML 的用户可直接双击。无需安装 Node.js、注册账号或联网。
2. 选择颜色，输入名字，点击 **Open profile**。从右上角名字菜单选择 **Set up roommate** 添加第二人。两个档案共用此浏览器，无密码隔离。离线版只在打开页面时显示提醒，不跨设备同步。
3. **记录保存在浏览器里。** 请使用普通窗口。移动文件、改名、升级、换电脑或清理浏览器数据前，先点右上角名字 → **Save backup** 保存两个档案的 JSON。打开新文件后，点击 **Restore backup** 导入。

## 联网使用

打开 [The Output Project](https://the-output-project.vercel.app/)，填写显示名、邮箱和至少 8 位的密码。新用户点 **Create account**，已有账号点 **Sign in**。一人点 **Create room**，另一人用自己的账号和 16 位邀请码点 **Join room**。两人加入后邀请码失效。请只把邀请码交给你愿意共享记录的人。

## 从源码启动

安装 Node.js 24 和 npm，在项目根目录运行以下命令。没有配置 Supabase 环境变量时，默认使用本机演示模式。

```sh
npm ci
npm run dev
```

运行 `npm run build:portable` 可在 `portable/` 下生成独立 HTML，Windows 上还会生成带中文说明的 ZIP。安装了 Chrome 的开发者可用 `npm run test:portable` 在断网模式下验证单文件版。

## 从源码运行本机服务

1. 双击 `Start local.cmd`。窗口打开时保持运行，浏览器会进入 [The Output Project](http://127.0.0.1:5173/)。若窗口已经运行，直接打开同一地址即可。用完可关闭启动窗口或按 Ctrl+C。不要直接双击 index.html。
2. 首次登录选青色 **Profile 1** 或橙色 **Profile 2**，在 **Display name** 填入自己的名字，点 **Sign in**。已有记录请选原先的颜色。点击右上角的名字，选择 **Edit name** 改名、**Set up roommate** 设置另一位的名字、**Switch to …** 切换身份，或 **Sign out** 回到登录页。在同一浏览器配置下打开两个标签页，各选一人，就可以同时查看变化。两个身份共用这个浏览器里的数据，切换身份不需要密码。本机版只监听回环地址，其他设备不能直接连接。
3. **Daily Steps** 每人每天只有一个总步数。选择日期后填入手机显示的全天总数，点 **Save steps**。例如先填 8,000，后来填 9,000 并按 **Update total**，当天计 9,000 步。加号只调整输入框。**Clear total** 可清除当天步数。手机底栏可点 **Steps**。旧数据按成员和香港日期合并原有步数，重复保存可更正。
4. **Quick Session Logger** 可每天多次保存活动或健身时间，不会增减步数。**When** 留空表示现在，补录格式为 `2026-12-01 17:05`。在 **Shared Matrix Table → Edit** 里通过 **Edit steps** 或 **Edit entry** 分别更正。删除活动只影响对应的活动明细和统计。室友记录可用 **View** 查看。
5. **Stealth** 在旁人经过时模糊画面。它不加密数据。**Ping / Nudge** 在本机版只会通知同一浏览器中打开的另一身份标签页。
6. 点铃铛，再点 **Enable alerts** 授权本机提醒。当天 16:00 起如果仍无记录，会在该身份页面打开时检查。浏览器关闭或休眠时不能保证送达。**Test notification** 只测试本机显示权限，不代表云端推送已经接通。

## 备份

请用固定的普通浏览器、同一个用户配置和 `http://127.0.0.1:5173/` 地址。浏览器数据与启动程序分开保存，换成 localhost、其他浏览器、无痕模式或其他电脑都会看到另一份数据。清除站点数据可能丢失本机记录。

- 右上角名字 → **Save backup** 下载含两人的名字、明细和校准系数的 JSON。妥善保管。备份不包含临时提醒、界面偏好或计时器。
- 名字 → **Restore backup** 选择 JSON。只追加当前缺少的记录，已保存的名字和系数优先。恢复老备份可能找回已删除的记录。
- **Export CSV** 按当前表格筛选结果导出每日汇总，适合电子表格。要还原每次记录，请用 JSON。
- 联网版的房间独立于本机版。日后切换前先保存 JSON，个人数据不会自动上传。

## 计算约定

- 一次提交可记多次，统一归入选择的小时。不同时间的事件应分别提交。多个来源都显示该条记录的参与次数，按选择顺序均分整分钟和余数，总次数以记录为准。
- 水瓶按已保存的次数自动计算，默认每次 3.5 mL，旧版已经设定的系数会保留。没有手动加液入口。日、近七日、累计各自按 15、75、250 mL 分瓶，合并模式容量翻倍。满瓶以小瓶展示，余量进入下一瓶。刚好装满时，下一瓶从零开始。多个满瓶可横向滚动，超过 32 瓶后用数量汇总剩余满瓶。
- 今日指数为 0.45 × 步数 / 100 + 0.35 × 健身分钟 + 2 × 次数。连续记录按有任一指标的自然日计算。七天趋势包含今天，缺失天按零计算。30 天外推基于七日平均。回归只取同一成员有记录的相邻日期，合并双方样本，缺少变化时不展示相关系数。恢复曲线是公式演示。
- 热力图按香港时间汇总全部记录。不同成员的时间分布用余弦相似度比较。

## 维护和测试

仓库不包含编译产物。使用 Node.js 24 和 npm，在 Windows 上可执行下列命令。浏览器测试使用已安装的 Chrome 和隔离的临时浏览器配置，请在未配置云变量的本地环境运行。

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run test:browser
npm.cmd start
```

开发时使用 `npm.cmd run dev`。修改后运行 `npm.cmd run build` 更新本机版。开发服务器和本机版不要同时占用 5173。界面沿用提供的 HTML、SVG 和 Tailwind 样式。时间和统计逻辑在 src/model.js，数据访问在 src/store.js，界面逻辑在 src/main.js 和 src/dashboard.js。

自建联网版请参阅 [CLOUD.md](CLOUD.md)。
