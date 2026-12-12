从 `v0.2.3-alpha.4` 到 `v0.3.0-alpha.1`，对自定义 Super-agent 影响最大的变化是 **Agent 创建和恢复统一走 `ctx.agents`、会话状态归到 `SessionData`、SDK 可以装载 Web 的 Agent Preset**。这三项分别影响 Worker 的启动、状态读取和能力配置。版本对比共涉及 3,763 个文件，新增 156,644 行、删除 34,699 行，统计包含文档、测试和生成文件。

# 核心架构变化

| 领域 | 新版行为 | 对定制插件的影响 |
| - | - | - |
| Agent 创建与恢复 | `ctx.agents.create()`、`resume()`、`createFromData()` 返回由调用方 Cordis 上下文持有的 `AgentHandle`。`agent-loop` 移除声明式 `config.agents`。 | 原有启动项迁入负责 Agent 生命周期的应用插件。`agents: []` 也会触发配置校验失败。 |
| 可继续的子 Agent | 本地 provider 声明 `continuable: true`。子 Agent 管理器创建实例、提交首条消息，并按 `inheritsParentContext` 决定是否继承父会话已完成回合。 | `prepareContinuable()` 需要迁移。`startActivation()` 返回的 `childId` 和 `messageId` 表示首条消息已被收件箱接收，回合启动和结果仍需分别跟踪。 |
| 会话状态与投影 | `SessionData` 持有事件日志和按 key 注册、读取的 State Map。`session-projection` 负责把状态转成视图，`session-projection-cache` 负责存储与写入时机。 | 检查使用 `evaluateState` 或旧 checkpoint API 的插件。状态读取改走 `getState()` / `getStates()`，客户端视图走 `getProjections()` 或 `getProjectionsFromCache()`。 |
| SDK 与 Preset | 新增 `sdk-preset` Profile，复用 Web 的 `standard`、`ptc`、`chat`、`minimal` 和 `cordis`。默认是 `standard`，通过启动 Patch 设置 registry 默认值。恢复时优先使用会话记录的 Preset。 | 要复用 Web 的工具、提示词和技能组合，可从 `sdk-preset` 开始。修改 Preset 子插件时，Patch 应指向 Preset 声明内的配置。已有 `sdk` 和 `sdk-minimal` 仍可使用。 |
| 工具执行环境 | `environment` 系列重命名为 `exec-host`，服务改为 `ctx.execHosts`、`ctx.toolExecHosts`，`workspace-root/change` 的持久化字段改为 `host`。 | 使用旧包名、插件 ID、注入服务或投影名的 Profile、Patch 和自定义工具需要检查。 |

# 桌面端和使用体验

- **聊天 Preset**增加轻量的 `chat`。它包含简短的系统提示词、搜索与网页读取工具，以及每轮的日期等上下文提醒。Host 注册的可选工具和 MCP 工具仍可进入该 Preset。

- **已导入会话可选 Preset**。会话即使已有历史，只要尚未在一个已记录的 Preset 下启动回合，就仍可选择。Web 中首次以该 Preset 运行时会写入会话日志。Headless one-shot runner 会拒绝已有 Preset 记录的会话。

- **MCP 配置导入**。Connectors 可扫描 Codex 的 `config.toml` 和 Claude Code 的 `.claude.json`，导入远程地址或本地命令及参数。认证需要在 DSH 中重新配置。本地命令在导入时单独确认。

- **Windows Computer Use**按动作区分空闲输入要求，显示窗口、前台激活和系统输入可采用不同策略。窗口观察会跟踪外部输入，供下一次模型请求判断先前观察是否可能过时。操作动画由独立的原生进程绘制。

- **自定义 Anthropic 路由**可声明会话中途更新系统消息和工具的能力。经过第三方网关时，需验证网关是否转发相应请求格式。

# 对 DSH Super-agent 的设计启发

**Agent Preset + `tool-subagent` 可以继续作为第一步。** 先给代码、科研和审查 Worker 各自确定模型、工具和技能，再验证真实模型请求中出现的工具。`chat` 的实现也表明，Host 注册的工具可能进入多个 Preset，所以应一并检查 Host 工具暴露范围。

**Telegram 的话题绑定可以用于确定工单归属。** 已绑定的话题可以把原消息写入工单，按需异步提交给 Worker。工单归属、收件箱接收、回合启动和结果回传分别记录。新版的 `startActivation()` 回执提供了一个可参照的接收边界。需要理解意图、澄清或与人讨论时，再由 Personal Agent 介入。

**会话状态可以给工单提供执行进度。** `SessionData` 适合承载由会话事件重建的状态。工单与 Telegram 请求的对应关系，以及跨任务复用的知识和经验，仍需在 Super-agent 中明确归属和读写入口。

# 迁移核对

1. 比较旧、新 Profile 的 `--dump-config`，检查自定义 Patch 是否仍命中对应的插件行，并排查 `config.agents` 和旧 `environment` 名称。

2. 用一个已有 Worker 会话验证创建、恢复、Preset 记录、消息接收和结果回传。对照真实模型请求检查模型与工具列表。

3. 在 Windows 测试实际使用的 MCP 和 GenUI。旧版遇到的兼容问题需以新版装载结果为准。

# 对照材料

- `dsh-diff-stat.txt` 第 3,764 行记录变更规模。`dsh-changed-files.txt` 提供文件路径索引。

- `dsh-alpha4-to-alpha1.diff` 第 1,574、1,954、2,579、3,762、3,871、4,010 行起分别对应会话 Preset、状态归属、SDK Preset、聊天 Preset、MCP 导入与 Windows 输入规则。第 39,999、40,307、40,465、41,653 行起是 Agent Registry、声明配置、执行环境与子 Agent provider 的迁移指南。这些指南在差异中的目录名仍为 `v0.2.3-alpha.4`。

- 旧版基线见 [DSH v0.2.3-alpha.4 插件架构与 Token 消耗](https://chatgpt.com/space/page_8c772b94a1708191b385277faff4caf8)。

本文依据版本差异中的实现说明和迁移指南整理。Windows 安装包、自定义插件兼容性与 Super-agent 端到端行为仍待实测。

# 本仓库针对 0.3.0-alpha.1 的适配

`@daweifu/capability-menu` 原本依赖 0.2.x 的投影入口，在 0.3.0-alpha.1 下会出现两类症状：被设为按需的工具仍然出现在模型的工具列表里，以及策略整体不生效。

## 工具驻留投影改用 `tools.restrict()`

0.3 取消了 `tools.resolve()` 这个投影点。一个模型步骤能调用哪些工具，由 `tools.getAll(agent)` 的返回值决定，直接调用不在声明里的工具会被拒绝。旧实现靠投影函数过滤，在新版本下等于没做。

新实现改为在 `agent/pre-step` 里对 `agent.ctx` 施加 `restrict({ deny })`，把非驻留的工具名挂上限制。限制只影响该 Agent 的视图，注册本体仍然保留，所以 `meta_invoke` 的嵌套执行照常可用。限制在作用域链上取交集，子 Agent 只能继承得更严，不能放宽。

三个必须注意的点：

- **过滤器里不能写 `run_code`。** 它是 PTC 的保留程序入口，`restrict()` 碰到会直接抛错；抛出后如果被上层 catch 掉，整条准入会静默失效，表现就是"配了策略但工具一个没少"。
- **未限定范围的 `getAll()` 可能抛错。** 同名工具还有多份定义时它会抛。两个列举来源要分别读，一个失败不能连累另一个，否则同样会静默跳过。
- **工具名集合只能增不能减。** 每次都从 `agent.ctx` 读当前可见集合的话，第二次同步会读到被自己挡掉的结果，然后把刚挂上的限制又卸掉。
- **`agent/pre-step` 太晚，必须挂在 `agent/created`。** 这一步实测踩到过：`dsh-agent-loop/lib/index.js` 的 `preStep()` 里，第 712 行先执行 `ToolStep.capture(this.loopCtx.tools, this)` 抓取声明，第 719 行才派发 `agent/pre-step`。所以在 `pre-step` 里挂限制，永远晚于本次声明捕获——日志显示 `mounted 184 denied` 一切正常，模型侧的工具却一个没少。限制层是持久的，在 `agent/created`（早于首次捕获）挂上才真正改变声明；`pre-step` 里保留一次同步，只用于追补会话中途新注册的工具（效果从下一步开始）。

准入层会把每次同步的结果写入诊断日志，便于确认策略是否真的生效：设置 `DSH_CAPABILITY_MENU_DEBUG_LOG` 可指定路径；**不设置时完全不写**，避免正常使用中无限增长。日志里出现 `mounted N denied` 表示限制已挂上，`restrict FAILED: <原因>` 表示被宿主拒绝，`names=N denied=0` 表示这一轮没有任何工具需要隐藏。写日志失败不会影响步骤执行。

## 技能目录改为按需

`skills.resident` 置空、`skills.on-demand` 设为 `*` 之后，启动时注入的 `available_skills` 目录不再出现，只保留一句指向 `meta_search` / `meta_invoke` 的提示。

## 版本声明：`engines.dsh` 是唯一的闸门

宿主在 `dsh-app-boot/lib/index.js` 第 7990–8010 行判断插件是否兼容。规则是：**只要清单里有 `engines.dsh`，就由它单独决定，`peerDependencies` 整段不再检查**；只有缺了 `engines.dsh` 时，才会逐个核对 `@deepseek-ai/dsh` 与 `@deepseek-ai/dsh-*` 这些 peer。

因此本仓库把 `engines.dsh` 声明为 `^0.3.0-alpha.1`。宿主的 `satisfies()`（同文件第 7987–7988 行）带 `includePrerelease: true`，所以这个范围覆盖 `0.3.0-alpha.1` 本身、`0.3.0-alpha.2`、`0.3.0` 乃至 `0.3.1-alpha.1`，到 `0.4.0` 为止。

一个要留意的陷阱：`engines.dsh` 同时也在**保护**这 18 条 peer 声明。实际安装的 `@deepseek-ai/cordis` 是 `4.2.0-alpha.4`，不满足声明的 `^4.0.2`；asar 内的 `schemastery` 是 `3.20.0-alpha.4`，也不满足 `^3.18.4`。这两条现在被跳过，只是因为 `engines.dsh` 存在。**删掉 `engines.dsh` 会让 peer 检查变成致命项**，插件随即被拒。

不兼容的后果不是警告而是拒绝加载：打包层会直接抛错并把整个 bundle 跳过（第 9618–9619 行），单条目预检也会把该行置为 `disabled`（第 10114–10131 行）。

## 与 billion-context 共存

billion-context 的压缩依赖模型主动调用 `compress`，而它的提醒语是直接给出工具名。如果把 `compress`、`decompress`、`acp_status`、`search_context` 一律设为按需，模型看不到工具就不会触发压缩，表现为"上下文很长但一直没有压缩"。这四个工具需要留在 `tools.resident` 里。

## 已知限制

- **`restrict()` 只约束继承来的工具。** Agent 自身作用域直接注册的工具不受限制。Preset 插件是 `ctx.plugin()` 挂到子 fiber、注册进全局层并按作用域打标的，属于可约束范围；但若有插件直接在 Agent 上注册工具，那部分隐藏不掉。
- **热更新不会跟踪目录联接的目标。** 用 junction 把 `node_modules` 指向工作副本时，改完源码重新构建也不会热加载，必须重启。
- **pnpm 会把 `link:` 换成注册表副本。** 一次 `pnpm install` 之后，指向工作副本的联接可能被换回 npm 上的版本。版本号对得上才容易发现，装完要同时核对 `version` 和目录属性里有没有 `ReparsePoint`。
- **插件市场更新失败会留下空目录。** 正在被进程加载的包无法原地卸载，更新会在 `remove` 步骤失败，结果是旧包被删、新包没装上，而配置文件仍然引用它，启动时报找不到 bundle。修复方式是重新安装该包，或改用应用内的插件设置。
