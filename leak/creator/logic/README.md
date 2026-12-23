# 造世界编辑器 · 海盐公寓交互

适用于官方编辑器的 WPrefab。这个目录只包含本地源码和 Scene SDK 操作生成器，不含账号、工作区、模型包或云端地址。

## 装配前提

- 选定正确的编辑器实例、工作区和全新预制体，按 `douyin-world guide platform` 核对当前安装版本的 `triggerData`、`scripts.bind` 与 `scripts.setScopeRole`。先完成模型、地面和楼梯碰撞装配。
- 以 `LeakHouse` 为共同根。模型均为直系子实例，独立命名为 `Water`、`Whale`、`Jelly1`、`Jelly2`、`Jelly3`、`Valve`、`Cloud`、`Shower`、`Rainbow`。保留各模型根的启用状态，彩虹在运行开始时由脚本隐藏。
- 可选的 `Gate1` 至 `Gate4` 需是四个独立横杆模型实例且各有实体碰撞。没有这些模型时，四处楼梯口只提供寻找线索的提示，玩家可以自由上下楼，调查仍须按顺序完成。
- 所有位置均以公寓首层中心为原点，单位为米。触发器使用官方 GLB 导入约定，在 Three.js 坐标基础上镜像 X 轴。移动或旋转整栋公寓时请操作共同根。

## 安装交互

在 `DS_WORK2` 下运行第一条命令仅生成本地 JS 文件。确认目标后，将后续命令的 `PREFAB_ID` 换为当前实际预制体 ID。第二条会通过官方编辑器修改该预制体。

```powershell
node leak/creator/logic/index.cjs .qa/leak/logic.js
douyin-world authoring prefab execute PREFAB_ID --file .qa/leak/logic.js
douyin-world authoring prefab validate PREFAB_ID
```

如果已有自己的 Scene SDK 装配脚本，可改用 `require('./leak/creator/logic/index.cjs').statement('host', 'parts')` 生成语句，放在已有装配脚本最后一个 `return` 之前。`host` 是根节点句柄，`parts` 按上述英文名保存各子实例句柄。两种方式任选一种，每个新预制体安装一次。

编辑器负责分配脚本 ID，写入 3 个脚本定义和 11 个 Box Trigger。7 处线索与 4 处楼梯提示均将回调脚本绑定到触发器所在节点。保存返回的脚本路径与 ID。后续更新请使用官方 `authoring prefab files read/write` 读写对应路径并保留原来的 `---@id` 和 `---@referenceName`，不要重复安装。

## 预览检查

在运行预览中从码头进入，按顺序检查水桶、收线、挠三下鲸鱼、面向拱窗依次点中左右三灯、拧三次阀门。楼内供水及海洋生物应在最后消失，虹桥出现。返回水桶可重玩。每位玩家单独调查，未启用跨端进度或持久化存档。

首次联调请用真实走动和按钮输入检查焦点、方向、离场清理和关水效果。可在官方运行调试器中对 `leak-story.lua` 读取 `return GetStep(), GetCount(), GetHint()`。步骤 8 代表查漏完成。仅通过语法检查或脚本模拟无法确认运行时的碰撞、用户界面与手机端表现。
