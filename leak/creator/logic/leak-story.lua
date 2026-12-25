-- 本端查漏进度。所有按钮只提交到这一个协调脚本，各玩家独立完成。
---@displayName 海盐公寓查漏进度
---@start
---@var Arrival:string="楼下说漏水了！先看一楼的红色水桶。"
---@name 到访提示
---@end

-- 1 水桶，2 线，3 鲸，4/5/6 中左右三灯，7 阀门，8 已关水。
-- 步骤与本步操作次数只在 TryAction 中变动，离开触发区不会重置。
local step, count, revision = 1, 0, 0
local since = nil
local time = CS.UnityEngine.Time
local hints = {
    "一楼 · 调查红色接水桶",
    "二楼 · 靠近红白浮漂，等它上钩",
    "三楼 · 去挠挠鲸鱼的下巴",
    "四楼 · 面向拱窗，先点中间的水母",
    "四楼 · 再去左边点灯",
    "四楼 · 最后点右边的水母",
    "天台 · 拧紧云下面的红色阀门",
    "漏水止住了！回一楼可再查一次"
}
local outcomes = {
    "金鱼身上缠着线！去右侧楼梯，上二楼找浮漂。",
    "钓上来一根水管！去三楼找打喷嚏的鲸鱼。",
    "阿嚏！四楼全是水。先找中间的水母。",
    "第一盏亮了！面向拱窗，去点左边那盏。",
    "还差最右边一盏！",
    "三盏全亮了！去天台，关掉云下面的红阀门。",
    "原来有人给云浇水，忘关花洒了！"
}

-- 只读接口，供本站点、模型与运行时状态检查使用。
function GetStep() return step end
function GetCount() return count end
function GetRevision() return revision end
function GetHint() return hints[step] end
function IsReady(id) return id == step or (step == 8 and id == 1) end

-- 开场先给出全楼剖面，落到玩家身后。关水后短暂抬头看云。
-- 只用造世界相机服务，玩家开始拖动时立即归还视角控制。
local cam = CS.DouyinCameraService
local input = CS.DouyinInputService
local vec = CS.UnityEngine.Vector3
local shot, from, pitch, yaw, listening = nil, 0, 0, 0, false
local function smooth(t)
    t = math.min(1, math.max(0, t))
    return t * t * (3 - 2 * t)
end
local function release()
    if not shot then return end
    cam.SetOffset(vec(0, 0, 0))
    cam.SetDistance(2.55)
    shot = nil
end
local function begin(kind)
    if not cam or cam.IsPhotographMode() then return end
    from, shot = time.time, kind
    pitch = cam.GetPitch() or 5
    yaw = ((cam.GetYaw() or 0) + 180) % 360 - 180
end
function Start()
    since = time.time
    if input and input.onLookInputStart then
        input.onLookInputStart:AddListener(release)
        listening = true
    end
    begin("entry")
end
function LateUpdate()
    if not shot then return end
    if cam.IsPhotographMode() then release(); return end
    local t = time.time - from
    if shot == "entry" then
        local wide = 1 - smooth((t - 1.65) / 2.05)
        cam.SetDistance(2.55)
        -- 竖屏也给外楼梯留出侧边余量。落到肩后时能看到脚边的线索。
        cam.SetYaw(6 * wide)
        cam.SetPitch(3 + 8 * wide)
        cam.SetOffset(vec(0, 5.3 * wide, -23 * wide))
        if t >= 3.7 then release() end
    else
        local focus = smooth(t / .75) * (1 - smooth((t - 3.6) / .9))
        cam.SetYaw(yaw * (1 - focus))
        cam.SetPitch(pitch + (-18 - pitch) * focus)
        cam.SetOffset(vec(0, 1.1 * focus, -.58 * focus))
        if t >= 4.5 then release() end
    end
end
function OnDestroy()
    if listening then input.onLookInputStart:RemoveListener(release) end
    release()
end

function Update()
    if since ~= nil and time.time - since > 3.75 then
        since = nil
        if step == 1 then CS.DouyinUtility.Toast(Arrival) end
    end
end

-- 仅由有焦点的本地按钮发起。id 是站号，bite 为当前是否可收线。
-- 返回 true 表示本站完成，false 表示还需继续，过期点击不推进。
function TryAction(id, bite)
    if not IsReady(id) then return false end
    if id == 2 and not bite and count < 2 then
        count = count + 1
        CS.DouyinUtility.Toast("先别急！看到「现在收线」再拉。")
        return false
    end
    if id == 3 or id == 7 then
        count = count + 1
        if count < 3 then
            if id == 3 then
                CS.DouyinUtility.Toast(count == 1 and "阿……还差两下！" or "阿、阿……再挠一下！")
            else
                CS.DouyinUtility.Toast("阀门拧了 " .. count .. " / 3 圈")
            end
            return false
        end
    end
    step, count, revision = id + 1, 0, revision + 1
    if id == 7 then begin("reveal") end
    CS.DouyinUtility.Toast(outcomes[id])
    return true
end
