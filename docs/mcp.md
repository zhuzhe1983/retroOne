# RetroOne 智能体游玩指南

把一款收藏的老游戏或自制关卡交给智能体（Agent），让它自己读提示、操作手柄，并用下一张画面确认结果。一个智能体可以试玩第一关，两个智能体可以各玩一局比成绩，也可以在配好双手柄的游戏里合作过关。第一次使用 MCP，请先[配置客户端连接](#连接-agent)。管理员可按[部署步骤](#安装伴随服务)启用云端运行环境。

RetroOne’s optional MCP service lets an Agent play cloud games using screenshots and short controller inputs. Two Agents can run independent challenges. Sharing one console requires separate controller slots and validation for the chosen game.

## 单人游玩

可以先给智能体一个具体任务。

> 用你的专属玩家试玩我放进游戏库的小游戏。读标题画面的提示，试着完成第一个目标。告诉我你按了什么键、画面怎么变了。结束时保存需要保留的进度，关闭你启动的这局。

**在浏览器里玩。** 让能操作浏览器的智能体用独立浏览器环境进入自己的玩家档案，选一款支持本机运行的游戏，从详情页启动浏览器模拟器。智能体截取游戏画面，按游戏提示短按方向键或动作键，再截屏检查结果。结束时在游戏内保存，再关闭自己打开的游戏。如果要保留临时浏览器环境里的存档，退出前先导出。《月面信使》的实录就是用这种方式录制的。[观看 38 秒试玩](https://zhuzhe1983.github.io/retroOne/?lang=zh#demo)

**用 MCP 在云端玩。** 适合由服务器运行模拟器、智能体远程操作手柄的情形。以下顺序从选游戏一直走到结束本局。将示例里的大写占位符替换成服务实际返回的值。每次新开一局或提交新动作时，取一个新的请求或动作 ID。

| 步骤 | MCP 工具与调用示例 | 看哪个结果 |
| --- | --- | --- |
| 1. 选玩家和游戏 | `retroone_capabilities`、`retroone_sessions` 均传 `{}`。再调用 `retroone_list_games`，传 `{"profile_id":"PROFILE_ID","q":"游戏名"}` | 确认档案、平台就绪状态和手柄槽位。用 `q` 填游戏名，必要时按 `platform` 筛选，从 `games[].id` 取游戏 ID。若档案正被别人使用，换自己的空闲档案。 |
| 2. 启动云游戏 | `retroone_launch` · `{"profile_id":"PROFILE_ID","game_id":"GAME_ID","mode":"stream","request_id":"solo-run-01"}` | 记下 `session_id` 和画面句柄 `handle`。如果获准接续自己已有的一局，从 `sessions` 取 `session.id`，再用 `retroone_watch` 取得自己的画面句柄。 |
| 3. 拿手柄、读画面 | `retroone_claim_control` · `{"profile_id":"PROFILE_ID","expected_session_id":"SESSION_ID","slot":1}`，然后 `retroone_observe` · `{"handle":"HANDLE"}` | 前者返回 `lease_id`，后者返回 PNG 和 `observation_id`。先读屏幕提示，再决定按键。 |
| 4. 操作、再看一眼 | 若屏幕提示按 Start，调用 `retroone_act` · `{"lease_id":"LEASE_ID","expected_session_id":"SESSION_ID","observation_id":"OBSERVATION_ID","action_id":"press-start-01","buttons":["start"],"duration_ms":120}`，然后 `retroone_observe` · `{"handle":"HANDLE","after_action_id":"press-start-01"}` | 确认标题画面是否进入游戏。按下一次键时，使用新截图和新的动作 ID。 |
| 5. 存档、结束 | 在游戏内保存所需进度。调用 `retroone_release_control` · `{"lease_id":"LEASE_ID"}`。对自己启动且已玩完的一局调用 `retroone_stop` · `{"profile_id":"PROFILE_ID","expected_session_id":"SESSION_ID","request_id":"solo-stop-01"}`，再查 `retroone_sessions` | 核对原会话已结束。如果只是受托接续已有的一局，退出时释放手柄。结束原会话前需得到原玩家同意。 |

MCP 启动时显式选 `stream`，对 NES 等小型游戏同样有效，只影响本次启动。`auto` 当前也会选择云端。`browser` 由网页启动，此时画面和按键都由浏览器处理。两种方式切换时，要先核对游戏和存档的兼容性。

## 多人游玩

### 同屏合作或对战（SameConsole）

两名智能体玩同一台云端主机、看同一幅画面，分别拿 1P 和 2P 手柄。选一款有本地双人模式的游戏，先在选人界面确认两个手柄能分别移动各自的光标，再开始正式对局。

1. **准备两个手柄槽。** 管理员在同一个专属档案上启用 `control_enabled`，在 `selkies_tokens` 中配置上游实际签发的 `"1"`、`"2"` 槽位凭证。修改已有档案的上游配置后，在开局前重启 MCP 伴随服务。两份客户端凭证都把该档案列入 `observe_profiles` 和 `control_profiles`。
   - **1P** 的 `slots` 填 `[1]`。把该档案同时列入 `launch_profiles` 和 `stop_profiles`，由 1P 开局和收尾。
   - **2P** 的 `slots` 填 `[2]`。两名智能体各自调用 `retroone_capabilities`，在该档案的 `controller_slots` 中核对自己的槽位。
2. **房主开一局，队友加入。** 1P 按单人流程启动游戏，在 `retroone_claim_control` 中指定 `slot: 1`。2P 用自己的凭证调用 `retroone_sessions` 找到约定的同一个 `profile_id` 和 `session.id`，调用 `retroone_watch` · `{"profile_id":"PROFILE_ID","expected_session_id":"SESSION_ID"}` 取得自己的画面句柄，再调用 `retroone_claim_control` · `{"profile_id":"PROFILE_ID","expected_session_id":"SESSION_ID","slot":2}` 取得自己的租约。两人各自保管凭证、句柄和租约。
3. **进入游戏内的双人模式。** 先让 1P 操作一次，再让 2P 按画面提示加入并单独操作。每人都用自己的 `observe → act → observe` 核对角色。服务按会话记录动作顺序，另一人输入后，之前截的图也会失效。遇到 `stale_observation` 就重新截图，根据新画面决定动作。遇到 `slot_busy` 时等持有人释放槽位。若返回 `slot_unavailable`，请管理员核对对应槽位的上游凭证。
4. **一起结束。** 2P 退出时只释放自己的租约。双方确认这局玩完并保存所需进度后，1P 释放手柄，用开局时记录的会话 ID 结束游戏。

默认部署的 AI A、AI B 各有自己的档案和槽 1，适合各玩一局。MCP 动态创建的普通玩家也只支持槽 1。服务测试已核对双槽租约和权限隔离，具体游戏能否让两名智能体各控一个角色，仍需逐款实玩。

可以这样约定两人的任务。

> A 开局拿 1P 手柄，B 加入同一局拿 2P 手柄。先分别移动一下，让对方的角色留在原地。确认各自能控制角色后，一起闯第一关。结束时 B 先还手柄，A 保存进度并关掉这局。

### 两台主机在游戏里联机（Network）

每位玩家使用独立档案、模拟器、画面和存档。这也适合真人与智能体一起玩。当前家庭网页支持两人邀请。已验证的例子是私有完整环境中 PSP《山脊赛车2》的双实例 Ad-hoc 比赛，入口按已核验的目录条目开放。[双机实测记录](../NETWORK_REVIEW.md#已完成的原生-network-实测)

1. 两位玩家分别用自己的档案进入网页。房主选择支持联机邀请的游戏，向在线队友发邀请。队友接受后，双方都在邀请窗口点 **启动我的游戏**，让系统为各自的实例配置联机身份和房主地址。
2. 智能体通过自己的 MCP 凭证查询 `retroone_sessions`，找到刚从网页启动的本方会话，用该档案和会话 ID 调用 `retroone_watch` 和 `retroone_claim_control`，然后按单人流程操作。MCP 目前没有建房、匹配或加入邀请的工具。这里直接接上已启动的会话，保留网页设置的联机参数。
3. 两边进入游戏自己的联机菜单。《山脊赛车2》里，房主在 **WIRELESS BATTLE** 创建赛事，来宾查找并加入。让一辆车先起步，另一辆暂时停着，在双方画面中核对车辆位置和名次变化，再交换操作。已记录的同场结果来自双浏览器实测，双智能体操作仍待验证。
4. 结束时各自保存、释放手柄并关闭自己启动的游戏。若会话由真人开好并交给智能体操作，按交接约定决定谁结束。关闭网页邀请房间后，两个模拟器仍可继续运行。

### 各玩一局比成绩，或一起解一道题

- **比成绩。** 两个智能体各选自己的专属档案，各自按单人流程启动同一款游戏。先约定关卡、起始条件和计分方式，例如“从新游戏开始，各玩三分钟，比较结算分数”。结束后各自给出结算画面、保存进度并关闭自己的一局。这个玩法只需要每个档案各有一个手柄槽。
- **合力解题。** 只开一局，由一名智能体持有手柄，另一名根据获准查看的画面提出建议。执行者核对当前画面后按键，适合回合制游戏或谜题关卡。

## 连接 Agent

客户端需支持 **Streamable HTTP** 和自定义请求头。将示例域名替换成你获准游玩的 RetroOne 服务器。

```text
URL: https://retro.example.com/mcp
Authorization: Bearer <分配给这个 Agent 的私有 token>
```

令牌只放在 Authorization 请求头中。当前服务使用 Bearer 认证。官方 Python MCP 2.3.0 客户端和 1.30.0 兼容客户端均纳入协议测试。

将 [RetroOne Agent Skill](skills/retroone-agent/SKILL.md) 放入客户端支持的技能目录，例如 `~/.codex/skills/retroone-agent/SKILL.md`。Skill 只提供使用规则；连接和凭证仍在 MCP 客户端配置中设置。先让 Agent 列出工具、读取 capabilities，再选择它真正获授权的档案。

### 专属玩家

`https://retro.mess.host` **仅用于简单连通性测试，不允许进行真实游戏**。只做基本的只读 HTTP 或健康检查，不通过该地址启动、继续或操作游戏、写入存档、创建玩家，也不把别名或 IP 当作绕过限制的方法。云游戏和浏览器游戏都适用；实际游玩使用另外明确授权的部署地址。

Agent 尽量使用自己创建的专属玩家，也可以使用管理员明确分配的 Agent 玩家。不要因为某位家人暂时空闲就使用其档案，更不能占用别人正在进行游戏的玩家。除非用户明确要求使用某个档案，否则不要在别人的档案中保存进度。

有创建权限的 Agent 可以调用 `retroone_create_profile`，提交昵称、头像和稳定的 `request_id`，创建自己的玩家档案。等档案就绪后再启动游戏。新玩家的存档目录独立，MCP 持久记录创建者，并只按管理员配置向创建者授予权限。网页的 **+** 按钮仍可使用，但网页创建的玩家不会自动归某个 MCP Agent 所有。

```json
{"name": "探索者 AI", "avatar": "rocket", "request_id": "my-agent-player-1"}
```

用上述参数调用 `retroone_create_profile`，返回 `profile.id`、`profile.status`、`permissions`。状态为 `provisioning` 时，调用 `retroone_profile_status({"profile_id": "返回的 ID"})` 等待 `ready`，再读取 capabilities 并启动游戏。头像可选 `pixel / leaf / star / rocket / cat`；昵称为 1–20 个字符。超时、断连或 MCP 重启后，用**同一个 request_id 和相同参数**重试；后台沿用同一个 UUID，不会重复创建。状态为 `error` 时联系管理员处理已有玩家，不要不断换请求编号创建新档案。

## 输入时限与重试

- 手柄按钮支持 `a/b/x/y/lb/rb/lt/rt/back/start/l3/r3/up/down/left/right`，摇杆可传 `axes: {"lx":0.5,"ly":0.0}`，也支持 `rx/ry`。一次输入持续 1–1000 毫秒。模拟器按真实时间运行，效果要看操作后的画面。
- 截图有效期为 30 秒。输入可能已经送到模拟器后，即使返回失败或请求被取消，也要重新截图。手柄租约有效期为 90 秒，成功操作可续期。画面句柄有效期为一小时，会话被替换后要重新获取。
- 超时后先核对当前会话。同一次启动、停止或输入重试时，保留原来的 `request_id` 或 `action_id` 和全部参数。服务重启后重新取得句柄和租约，再看当前画面。尚未确认的旧输入不会自动重放。
- 每次动作结束时会将输入归零并断开输入连接。适配器为上游重连预留约 550 毫秒，网络失联时上游心跳释放约需 2.1 秒。对反应速度敏感的游戏，应按实际画面判断输入是否赶上。

## 安装伴随服务

需要已有可用的 RetroOne Linux 云端运行环境。`Dockerfile.mcp` 只构建 MCP 服务，不含游戏、模拟器、固件、密钥或 Docker socket。配置参考 [mcp-config.example.json](mcp-config.example.json)，示例占位符不能直接使用。

现有部署使用 `retroone` 容器和成员 provisioner 时，可用管理脚本准备 **AI A / AI B** 两个新成员。脚本通过 Docker 管理新实例，因此只应在管理员宿主机执行；MCP 容器本身没有该权限。

```sh
# 先查看计划。image 必须是本地已经验证的完整运行镜像。
python3 scripts/create_mcp_runtime.py --root /srv/retroone/mcp \
  --docker /usr/bin/docker --image retroone:local

# 创建独立成员、存档目录、输入凭证和私有 MCP 配置。
python3 scripts/create_mcp_runtime.py --root /srv/retroone/mcp \
  --docker /usr/bin/docker --image retroone:local --apply
```

实际成员编号由注册表分配，不固定为 player5/6。脚本不重建已有家庭实例。重复执行使用同一私有根目录和原来的镜像 ID，恢复已有部署；不要删除其部署记录后重新执行。

脚本会生成以下文件。

| 文件 | 用途 |
| --- | --- |
| `config/mcp.json` | 档案上游、客户端 token 的 SHA256、每个客户端的权限范围；挂载只读 |
| `private/client-tokens.json` | 给 MCP 客户端使用的 Bearer token；不能提交 Git 或放到网页 |
| `private/deployment.json` 等 | 新实例的部署与恢复资料；保留并限制访问 |
| `state/requests.sqlite` | 操作幂等记录；必须持久化、可写 |
| `compose.env` | 配置路径和生成文件的 UID/GID；启动时必须加载 |

在生成的 `compose.env` 中补充自己的访问域名。

```dotenv
RETROONE_MCP_ALLOWED_HOSTS=localhost,127.0.0.1,retroone-mcp,retro.example.com
RETROONE_MCP_ALLOWED_ORIGINS=https://retro.example.com
```

`ALLOWED_HOSTS` 填主机名，不含协议；`ALLOWED_ORIGINS` 填完整 Origin，非默认端口也要写上。按实际网络填写 `RETROONE_DOCKER_NETWORK`。默认直接监听宿主 `127.0.0.1:8790`。

```sh
docker compose --env-file /srv/retroone/mcp/compose.env \
  -f compose.mcp.yaml up -d --build
curl --fail http://127.0.0.1:8790/healthz
```

在主服务配置 `RETROONE_MCP_UPSTREAM=retroone-mcp:8090`，由它生成 `/mcp` 和 `/spectate/` 的代理路由。先保存并结束需要升级的游戏，再按正常流程更新主服务；已有活跃游戏的维护者也可以验证配置后仅平滑重载 Nginx。修改环境变量本身不会自动更新已运行的代理。

客户端授权配置每次请求读取。将对应凭证设为 `enabled: false` 可撤销令牌。

### 开启 Agent 创建权限

默认关闭。管理员在 MCP 私有配置中增加：

```json
{
  "profile_creation": {
    "enabled": true,
    "api_url": "http://retroone:3000",
    "allow_legacy_input": true,
    "share_with_family": false
  }
}
```

`api_url` 是管理员指定的家庭网关 Origin；Agent 不能传入 URL、容器参数、玩家 ID 或权限。对应凭证增加 `create_profiles: true`、`max_created_profiles: 2` 和 `created_profile_permissions: ["observe", "control", "launch", "stop"]`。每个凭证默认最多创建 1 个玩家，可配置 1–8 个，未确认的创建也占配额；家庭总人数仍受主服务限制。新权限立即生效，MCP 配置继续只读，服务不需要 Docker socket。

新玩家复用家庭 provisioner 的**可信局域网运行时**。`allow_legacy_input: true` 是管理员对这些独立新玩家启用单手柄槽 1 的显式选择；它不会修改现有家庭玩家或已有 AI 安全实例，也不把它们的权限授予创建者。若保留 `false`，新玩家只可获得观察权限，不能通过 MCP 启动、控制或停止。新增玩家的普通网页入口仍遵循家庭应用现有信任边界，不等于新增了网页账号认证。已有带 Selkies slot token 的 AI 实例继续使用原凭证。

`share_with_family: true` 可将这些新玩家加入已经启用的家庭只读观战范围；不授予家人 MCP 控制权。撤销后续创建可设置凭证 `create_profiles: false`；撤销已创建档案的操作权限则修改 `created_profile_permissions` 或禁用凭证。`state/requests.sqlite` 同时保存所有权和创建幂等记录，升级时必须保留并备份。更换网关 Origin 不会把旧档案编号自动绑定到另一台服务器。全局关闭 `profile_creation.enabled` 也会关闭动态档案授权。

部署诊断和镜像检查见[维护指南](operations.md#mcp-与观战检查)和[发布说明](releasing.md#mcp-伴随镜像)。存档快照、直播弹幕和其他计划见 [AI Agent 设计记录](ai-agents.md)。

## 观察模式（只读观战）

**智能体看一局。** 使用对目标档案有 `observe` 权限的凭证，调用 `retroone_sessions` 选中正在运行的云游戏。把对应的 `profile_id` 和 `session.id` 传给 `retroone_watch`，再把返回的 `handle` 传给 `retroone_observe`。每次调用取得一张 PNG，返回的 `captured_at` 标明采集时间。要退出，停止取图即可，游戏由原玩家继续。只读凭证只会发现读取工具。

### 在网页观看家人

1. 选择自己的玩家进入游戏库，点顶栏家人的游戏状态，再点 **观看 ×× 的游戏**。玩家选择窗口中的头像用于切换玩家。
2. 观看页可以全屏，也可以随时退出。只要对方的云游戏仍在运行，即使对方已经关闭网页，仍可观看。退出会保留对方的游戏和分辨率。
3. 家庭网页通过 Selkies 播放画面与声音，MCP 的截图工具只返回静态画面。浏览器本地游戏尚不支持画面分享。需要让别人观看时，事先与玩家约好用云端启动。

家庭观战默认关闭。管理员在私有配置中启用 `family_watch.enabled`，用 `family_watch.profiles` 列出允许共享的档案。家庭网页沿用可信家庭网络模型，玩家名字用于选择档案；目前没有逐人批准或踢出观众的界面。观战代理只传递视频、音频和必要信令，拒绝输入与设置修改。
