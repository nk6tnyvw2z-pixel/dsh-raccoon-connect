# dsh-raccoon-connect

在 DeepSeek Harness 里使用 **商汤小浣熊（[xiaohuanxiong.com](https://xiaohuanxiong.com)）** 账号的 Token 积分，把它当成一个 LLM 供应商：SenseNova、GLM、Kimi 等模型会出现在 DSH 常用的模型选择器里，每次对话按模型倍率消耗小浣熊账号的积分。

## 功能

- **扫码登录**：在设置卡片里点「扫码登录」，卡片会显示二维码；用手机微信扫码并在手机上完成登录。二维码在取消或过期后会自动生成新的；登录成功后卡片自动刷新为「已登录」。
- **账号与积分**：显示头像/昵称、可用积分与积分构成（奖励 / 每日 / 会员 / 充值）；支持「领取登录奖励」和退出登录。
- **模型目录**：从小浣熊 `/api/web/llm/v2/model_catalog` 拉取可见模型，列出名称与倍率（免费、x0.25 等促销价），可逐项启用/停用或一键全开/全关。
- **模型选择器集成**：启用后的模型出现在 DSH 模型选择器中，provider 名为 `raccoon` / 显示名 `小浣熊`；同时上报模型能力（100 万上下文、视觉输入、各模型支持的思考档位）。
- **流式对话与工具调用**：插件在回环地址起一个 OpenAI-compatible shim，把 DSH（pi-ai）的请求转成小浣熊 `/api/web/llm/v2/chat/completions` 协议；支持 SSE 流式输出、`tool_calls` 与 `reasoning_content` 透传，并把 DSH 的思考档位映射为后端顶层字段 `raccoon_thinking_level`。
- **Token 自动刷新**：凭据存入 DSH 凭据库，过期前自动用 `refresh_token` 刷新；刷新失败会提示重新扫码登录。
- **目录定时刷新**：每 30 分钟刷新一次模型目录与账号信息。
- **本地安全**：设置卡片路由只接受回环地址（localhost / 127.x / ::1）请求，且写操作需要进程内随机控制键；错误信息会抹掉 token、邮箱等敏感内容。

## 安装

要求：DSH 桌面版或 `dsh` CLI，版本满足 `engines.dsh`（`^0.3.0-rc.2`），Node `^22.19.0 || >=24.0.0`。

从本地目录安装到 profile（示例为 `desktop`）：

```powershell
dsh plugin --profile desktop add "link:D:/DSH/plugins/dsh-raccoon-connect"
```

（`dsh` 即 `D:\Program Files (x86)\DSH\resources\runtime\cli\bin\dsh.cmd`；隔离/自定义 DSH_HOME 时先设置 `$env:DSH_HOME`。）

安装后重启 DSH（或重启当前 DSH 宿主）让新插件进入 profile 的 bundle 列表。确认安装：

```powershell
Get-Content "$env:USERPROFILE\.dsh\profiles\desktop\package.json"
# dependencies 中出现 "@jamesguooo/dsh-raccoon-connect": "link:..."，dsh.profile.bundles 中出现 "@jamesguooo/dsh-raccoon-connect"
```

也可直接从 npm 安装（若已发布）：

```powershell
dsh plugin --profile desktop add @jamesguooo/dsh-raccoon-connect
```

也可以在 DSH 的插件市场索引中添加仓库里的 `market/index.json`（发布并推送后可用）：

`https://raw.githubusercontent.com/nk6tnyvw2z-pixel/dsh-raccoon-connect/main/market/index.json`

添加索引后在“发现”页搜索 `@jamesguooo/dsh-raccoon-connect`，安装 `0.1.2`。自建索引的更新与托管方式见 [market/index.json](https://github.com/nk6tnyvw2z-pixel/dsh-raccoon-connect/blob/main/market/index.json)。

## 使用

1. 打开 **设置 → 插件设置 → 小浣熊连接器**（卡片标题 `小浣熊`）。
2. 「账号」标签页里点 **扫码登录**：卡片会显示登录二维码，用手机微信扫码并在手机上完成登录；登录成功后卡片自动刷新为「已登录」。未扫码时显示「等待扫码…」，扫码后在手机上确认期间显示「已扫码，请在手机上确认」。二维码有效期 5 分钟（由上游 IAM 返回）；取消扫码、二维码过期或被上游作废后卡片会自动换一张新二维码。登录成功后会先向上游确认会话再保存凭据；若确认失败卡片会提示重新扫码。卡片里的「打开小浣熊工作台」按钮指向 [https://xiaohuanxiong.com/work/home](https://xiaohuanxiong.com/work/home)，可用来在浏览器里查看账号，但登录仍需在卡片里扫码完成。
3. 登录后到「模型」标签页勾选要启用的模型。未登录时模型标签页只显示提示，不展示模型。
4. 回到对话，在模型选择器里选择 `小浣熊` 下的模型即可开始对话。每次对话按模型倍率消耗账号积分（在卡片里能看到当前积分）。
5. 卡片里可随时 **刷新** 账号信息、**领取登录奖励** 或 **退出登录**。

> 关闭/卸载插件后模型会从选择器消失；登录凭据仍保留在 DSH 凭据库中，重新启用插件后可继续使用。

## 数据与凭据

- **登录凭据**：保存在 DSH 凭据库中（`credentialKey('dsh-raccoon-connect', 'account')`），不会写入插件自己的数据目录。
- **模型目录快照与模型启用设置**：写入 `<profile>/.dsh-raccoon-connect/state/`（例如 `settings.json` 里的 `disabledModels` 与 `catalog.json`）。可用环境变量 `DSH_RACCOON_DATA_DIR` 覆盖插件数据目录。
- **本地上游 shim**：仅在 `127.0.0.1` 的随机端口上监听，用进程内随机 token 鉴权，供 pi-ai 把请求转发到小浣熊；不对外网暴露。
- **完整隐私与权限声明**：见 [PRIVACY.md](./PRIVACY.md)。

## 架构

| 文件 | 作用 |
| --- | --- |
| `lib/index.js` | 宿主端入口：注册 `raccoon` provider 与可配置供应商；挂载 `/plugins/dsh-raccoon-connect/{status,login,models,auth}` 路由；定时刷新目录 |
| `lib/adapter.js` | 把模型目录适配为 pi-ai 的 OpenAI-completions 模型；provider id `raccoon`，显示名 `小浣熊` |
| `lib/shim.js` | 本地 OpenAI-compatible HTTP 服务：转发 chat/completions，处理后端 SSE/JSON 与重试 |
| `lib/upstream.js` | 小浣熊 HTTP 协议封装：IAM 小程序扫码登录（创建/轮询/取消二维码、登录会话 confirm）、token 刷新、用户信息、积分、模型目录、登录奖励、chat |
| `lib/qr.js` + `lib/vendor/qrcode.cjs` | 把登录链接渲染成卡片里的二维码（内置 MIT 的 qrcode-generator） |
| `lib/store.js` | DSH 凭据库读写、过期前自动刷新、导入 token 校验 |
| `lib/catalog.js` | 模型目录与启用/停用设置持久化 |
| `lib/paths.js` | 插件数据目录解析（profile 下 `.dsh-raccoon-connect`） |
| `client.js` | 浏览器端设置卡片（注册到共享「插件设置」区域与 `plugin-settings.item` 槽位） |
| `cordis.patch.yml` | 向 profile 插入 `id: llm-raccoon` 插件行 |

## 开发与验证

在隔离 DSH_HOME 下可以无副作用启动 Web 宿主验证插件：

```powershell
$env:DSH_HOME = 'D:\DSH\iso-home'
dsh --profile iso-raccoon --from-default-profile web --dump-config
dsh plugin --profile iso-raccoon add "link:D:/DSH/plugins/dsh-raccoon-connect"
Start-Process -FilePath 'D:\Program Files (x86)\DSH\resources\runtime\cli\bin\dsh.cmd' `
  -ArgumentList @('--profile','iso-raccoon','--no-open','--port','0') `
  -RedirectStandardOutput 'D:\DSH\iso-host.out' -RedirectStandardError 'D:\DSH\iso-host.err'
```

启动日志会打印带 token 的 `http://127.0.0.1:<port>/?token=...` URL。用该 URL 建立会话后可访问：

- `GET /plugins/dsh-raccoon-connect/status`：返回 `status:"ok"`、版本、登录状态、积分、模型快照、`shimFailed` 以及三个控制键（用于登录/模型/账号写路由）。
- `POST /plugins/dsh-raccoon-connect/login`：`{"action":"begin"}` / `poll` / `cancel`，需带 `x-dsh-raccoon-connect-key` 请求头。`begin` 会向上游 IAM 创建一次性二维码；`poll` 在二维码被取消或过期时自动取消旧码并换新码，返回 `stage:"refreshed"` 与新二维码。
- `POST /plugins/dsh-raccoon-connect/models`：`set-model` / `set-all` / `refresh`。
- `POST /plugins/dsh-raccoon-connect/auth`：`logout` / `import-token` / `reward` / `refresh`（设置卡片只提供扫码登录，`import-token` 保留给脚本/兼容调用）。

## 排障

- **设置里看不到「小浣熊连接器」**：确认已装进当前 profile 并重启 DSH；检查 `package.json` 的 `dsh.profile.bundles` 是否包含 `dsh-raccoon-connect`。
- **扫码一直等待**：请用手机微信扫描卡片里当前显示的二维码并在手机上完成登录（二维码被取消或过期后卡片会自动换新，请以卡片当前显示的为准）；二维码有效期 5 分钟，过期自动换新，也可点「取消」后重新点「扫码登录」。
- **提示「登录确认失败」**：扫码已通过但向上游确认会话失败，通常是网络抖动或上游会话失效；点「扫码登录」重新扫码即可。
- **模型选择器里没有模型**：先登录；登录后模型目录会从上游刷新，或到「模型」标签页点刷新。免费/折扣模型以卡片列表的倍率显示为准。
- **对话报错 `param model unsupport`（400）**：当前会话选中的模型 ID 已不在上游目录里（常见于升级后仍沿用旧模型）；到「模型」标签页点刷新，再重新选择一个模型。
- **对话报错认证失败**：到卡片里点刷新看账号状态，必要时重新扫码登录。
- **插件加载失败**：查看宿主日志中的 `dsh-raccoon-connect:` 前缀消息（路由注册、适配器注册、启动刷新失败都会带此前缀）。

## 许可

MIT，见 [LICENSE](./LICENSE)。版本变更见 [RELEASE_NOTES.md](./RELEASE_NOTES.md)。
