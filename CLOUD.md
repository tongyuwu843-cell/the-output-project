# 部署双人联网版

以下步骤用于部署新实例。本机版无需执行这些步骤。建议先导出本地 JSON 备份，联网版默认从空记录开始。仓库只包含环境变量示例，不包含线上密钥或用户数据。

## 1. 数据库

1. 在 Supabase 创建空项目，地区建议 Singapore。进入 SQL Editor，新项目只需复制 [setup-new-project.sql](supabase/setup-new-project.sql) 的全部内容并运行一次，已包含以下三份脚本。请勿重复执行。已有项目请按顺序检查 [001_room.sql](supabase/migrations/001_room.sql)、[002_daily_steps.sql](supabase/migrations/002_daily_steps.sql) 和 [003_profile_names.sql](supabase/migrations/003_profile_names.sql)，只补齐尚未执行的脚本。项目需要默认的 auth.users、authenticated、service_role、anon 和 supabase_realtime publication。脚本在空项目执行一次即可。
2. 打开邮箱密码登录。若保留邮箱验证，请先配置[自定义 SMTP](https://supabase.com/docs/guides/auth/auth-smtp)，默认邮件服务只给项目团队成员发信。仅供两人试用时，也可以在 Auth 设置中暂时关闭 **Confirm Email**，两人在各自手机上注册后立即关闭 **Allow new users to sign up**。此方式没有验证邮箱归属，未配邮件服务时也无法依靠邮件重置密码。配置认证回跳网址为部署后的 HTTPS 地址。前端使用邮箱和密码跨设备登录，邀请码只使用一次。请勿与他人共享个人账号。
3. 取项目 URL 和 Publishable Key。前端只需项目公开参数。数据库密码、service role 和 VAPID 私钥只能留在服务端。

## 2. 部署网站

Vercel 导入本项目目录或私有 Git 仓库，框架 Vite，构建命令 `npm run build`，输出 `dist`。在项目的 Environment Variables 中配置：

```text
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
VITE_VAPID_PUBLIC_KEY=YOUR_PUBLIC_VAPID_KEY
```

第三项只在启用推送时填写。每次改环境变量后重新构建。前两项都留空会构建本机版，不应发布该版本用作共享服务。

两人分别填写显示名，用不同邮箱点击 **Create account**，如果启用了邮箱验证，确认邮箱后登录。两人的名字需要不同，登录后可在右上角通过 **Edit name** 修改。第一人点 **Create room**，把 16 位邀请码交给室友。第二人用自己的账号点 **Join room** 加入。房间仅限两人，邀请码自动失效。换设备用原账号登录。双方均可读、导出全房记录，各自编辑删除自己的条目。每天独立维护一个步数总计，瓶内体积按保存的次数自动计算。

两台手机都应显示 **Live**，而非 **Local preview**。配对后，一台手机保存当天步数，另一台不刷新页面应看到更新。再交换方向，检查两个人的记录是否各自独立。在两台设备上对照验证登录、在线状态、双方新增、编辑和删除、断线重连、跨日切换、只读限制和 Nudge。数据库策略在本地 PostgreSQL 兼容测试环境中验证过，仍需在真实项目上验收。

## 3. 安卓安装和云提醒

使用 Fairphone 和 OPPO 上的 Android Chrome 打开正式 HTTPS 网站，在浏览器菜单选择安装应用。用个人账号登录后，每台设备分别开启通知。PWA 可从主屏幕打开，未提供 APK。云版需要网络读写。

1. 在可信的管理环境生成一次 Web Push VAPID 密钥对，例如在维护者终端运行 `npx web-push generate-vapid-keys`。再生成一段独立的长随机字符串用于内部定时请求。在本地妥善保存，勿提交到仓库。
2. 在 Supabase Edge Functions 的 Secrets 配置 `VAPID_PUBLIC_KEY`、`VAPID_PRIVATE_KEY`、`VAPID_SUBJECT`（如 mailto:管理员邮箱）和 `OUTPUT_CRON_TOKEN`。把同一公钥同步到 Vercel 的 VITE_VAPID_PUBLIC_KEY。函数使用项目自动注入的 SUPABASE_URL 和 SUPABASE_SERVICE_ROLE_KEY。不要把服务端密钥放进 Vite。
3. 通过 Supabase CLI 在项目根目录运行 `npx supabase login`、`npx supabase link --project-ref YOUR_PROJECT_REF`、`npx supabase functions deploy daily-reminders`。使用已提供的 supabase/config.toml，函数在入口核对独立的 x-output-token。
4. 在 Supabase Vault 新增 `project_url`（项目根网址，末尾不含斜杠）和 `output_cron_token`（与 OUTPUT_CRON_TOKEN 相同）。在 SQL Editor 执行 [schedule.sql](supabase/schedule.sql)。每分钟检查香港时间，16:00 起只对无次数的用户创建一次提醒和设备发送队列。过期订阅会清除，待发送的失败任务最多尝试五次。
5. 每台手机打开铃铛菜单，点击 **Enable alerts**。**Test notification** 验证显示权限。真正验收需要一人当天有记录、一人无记录，在香港时间 16:00 前锁屏，随后核对两台手机、activity_feed 和 push_queue。手机系统、网络和浏览器均可能延迟投递。

参考 [Supabase 区域](https://supabase.com/docs/guides/platform/regions)、[定时函数](https://supabase.com/docs/guides/functions/schedule-functions)、[Realtime](https://supabase.com/docs/guides/realtime/postgres-changes) 和 [Chrome 安装说明](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=zh-Hans)。

