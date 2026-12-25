# 《楼下说我家漏水了》造世界工程

本次修复使用抖音造世界编辑器 2.0.2 标准模式与官方 `douyin-world` CLI，无需另装 Unity。建筑、家具、海洋生物和岛屿由仓库内的 Three.js 源码生成。以下 PowerShell 7.4 示例从仓库根目录 `DS_WORK2` 执行，使用 Node.js 22.2 或更新版本。

## 1. 生成模型

```powershell
node leak/creator/split.cjs
node leak/creator/collision-mesh.cjs
node leak/tests/native-models.cjs
```

`.qa/leak/parts/manifest.json` 记录 15 件可见模型的尺寸和中心。另有三件仅用于碰撞的模型，共 18 件。`CollisionBase` 覆盖码头和首层，`CollisionUpper` 承载上层通道。`Guards` 是独立的防跌落护栏，使用第 9 层，避免在剖面开口处把跟随相机推向角色。三个碰撞件在游戏中都关闭渲染，并保留建筑原点和物理表面。

三个命令可接收相同的自定义输出目录作为首个参数。检查程序直接读取二进制模型，验证法线、重面、纹理采样、索引、四层水面和鲸鱼动画活动范围。手机端仍需使用「手机预览」复核水面透明度、角色显示和画面裁切。

## 2. 导入全新预制体

在编辑器打开目标项目，用 `douyin-world instance list` 和 `douyin-world project workspace list` 核对实例及工作区。以下示例中的占位值需换成当前项目的值。每次完整重建使用新的预制体名称，避免重复挂载。

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$env:AWC_INSTANCE = '<实例 ID>'
$workspace = '<项目目录>/ai-sessions/<工作区 ID>'
$prefab = '<新预制体 ID>'
douyin-world -w $workspace authoring prefab create $prefab
$manifest = Get-Content -Raw -Encoding utf8 .qa/leak/parts/manifest.json | ConvertFrom-Json
$names = @($manifest.parts.name) + @('CollisionBase', 'CollisionUpper', 'Guards')
foreach ($name in $names) {
    $model = 'model-' + $name.ToLowerInvariant()
    douyin-world -w $workspace authoring resource model import $model --prefab $prefab --glb ".qa/leak/parts/$name.glb"
    douyin-world -w $workspace authoring resource model check $model --prefab $prefab
    $archive = douyin-world -w $workspace authoring resource archive $model --kind model --prefab $prefab --json | ConvertFrom-Json
    if (!$archive.data.uri) { throw "缺少模型归档地址 $name" }
    douyin-world -w $workspace authoring prefab attach $prefab --kind model --uri $archive.data.uri --json |
        Set-Content -Encoding utf8 ".qa/leak/attach-$name.json"
}
```

## 3. 装配与归档

装配脚本从本次回执读取实例句柄，将模型中心的 X 坐标反向，再把共同根 `LeakHouse` 绕 Y 轴旋转 180°，统一缩放到 0.76，使剖面朝向起始角色。无需逐层手动翻转。按以下顺序执行，交互脚本在同一预制体上只安装一次。

```powershell
node leak/creator/assemble.cjs .qa/leak 0.76
node leak/creator/logic/index.cjs .qa/leak/logic.js $prefab
$rev = (Get-Content -Raw .qa/leak/attach-Guards.json | ConvertFrom-Json).data.revision
foreach ($file in @('.qa/leak/assemble.js','leak/creator/collision.js','.qa/leak/logic.js')) {
    $edit = douyin-world -w $workspace authoring prefab execute $prefab --file $file --revision $rev --json | ConvertFrom-Json
    if (!$edit.ok -or !$edit.data.revision) { throw "请检查装配步骤 $file" }
    $rev = $edit.data.revision
}
douyin-world -w $workspace authoring prefab validate $prefab
douyin-world -w $workspace authoring prefab build $prefab
douyin-world -w $workspace authoring result archive $prefab --name 楼下说我家漏水了 --json
```

## 4. 导入主场景并检查

使用上一步返回的预制体归档地址。本项目出生点约为 `(119.742, 80, 88.64)`，公寓落位为 `(119.742, 79.65, 97.49)`。新项目按实际出生点与地形高度换算，码头正面朝向角色，避免原地面遮住海面。`lighting.json` 记录本作阳光和海雾参数，以下环境命令仅用于还原这套光照。每次新导入或保存各用一个新请求 ID。

```powershell
douyin-world -w $workspace scene import --uri '<预制体归档地址>' --name 海盐公寓 --position '<x,y,z>' --request-id '<导入请求 ID>'
douyin-world -w $workspace scene environment set --mode patch --file leak/creator/lighting.json --request-id '<光照请求 ID>'
douyin-world -w $workspace runtime start --timeout-ms 60000 --json
```

从码头走到水桶，依次检查收线、挠鲸鱼三次、按中左右顺序点灯、拧阀门三次。确认水退和彩虹出现，再回一楼检查重玩。详见[交互说明](logic/README.md)。

```powershell
douyin-world -w $workspace runtime verifyNoTempHooks --runtime-id '<本次运行 ID>'
douyin-world -w $workspace runtime stop --runtime-id '<本次运行 ID>'
douyin-world -w $workspace scene save --request-id '<保存请求 ID>' --json
```

核对保存回执为 `committed` 且 `hasUnsavedChanges` 为 `false`。本地回执与生成的操作文件仅适用于本次工作区，保留在 `.qa/leak/`。
