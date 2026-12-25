-- 公寓各独立模型只改变本实例的展示，保留活动的资源根以支持重玩。
---@displayName 海盐公寓场景反馈
---@start
---@var Part:string="Water"
---@name 展示部件
---@end

local Logger = require("official.core.logger")
local RuntimeScope = require("official.core.runtime_scope")
local log = Logger.create("leak-part")
local scope, reason = RuntimeScope.from(self)
local story, root
if scope ~= nil then
    story, reason = scope:GetRuntimeHostScript("leak-story.lua")
    root = scope:GetResourceRoot()
end
local V = CS.UnityEngine.Vector3
local time = CS.UnityEngine.Time
local pivot, rest, rotation, renderers, barriers
local lastRevision, lastTurn = -1, -1
local threshold = {Gate1 = 1, Gate2 = 2, Gate3 = 3, Gate4 = 6}
local lamps = {Jelly2 = 4, Jelly1 = 5, Jelly3 = 6}
local support = Part == "CollisionBase" or Part == "CollisionUpper" or Part == "Guards"
local visible, lit = false, false

local function present(flag)
    visible = flag
    if renderers ~= nil then
        for i = 0, renderers.Length - 1 do renderers[i].enabled = flag end
    end
    if barriers ~= nil then
        for i = 0, barriers.Length - 1 do barriers[i].enabled = flag end
    end
end

local function sync()
    local step = story.GetStep()
    if support then
        -- 只关闭渲染。物理表面和触发区须在关水与重玩时一直有效。
        present(false)
    elseif threshold[Part] then
        present(step <= threshold[Part])
    elseif Part == "Rainbow" then
        present(step == 8)
    elseif Part == "Valve" or Part == "Cloud" then
        present(true)
    else
        present(step < 8)
    end
    lit = lamps[Part] ~= nil and step > lamps[Part]
    lastRevision = story.GetRevision()
end

function Start()
    if root == nil or story == nil or type(story.GetStep) ~= "function" then
        log:warnOnce("host", "公寓部件没有关联查漏进度", reason)
        return
    end
    pivot = root.transform
    rest = pivot.localPosition
    rotation = pivot.localEulerAngles
    renderers = root:GetComponentsInChildren(typeof(CS.UnityEngine.Renderer), true)
    if threshold[Part] then
        barriers = root:GetComponentsInChildren(typeof(CS.UnityEngine.Collider), true)
    end
    sync()
end

function Update()
    if pivot == nil then return end
    if story.GetRevision() ~= lastRevision then sync() end
    if not visible then return end
    local t = time.time
    if Part == "Valve" then
        local step = story.GetStep()
        local turn = step == 8 and 3 or (step == 7 and story.GetCount() or 0)
        if turn ~= lastTurn then
            pivot.localEulerAngles = V(rotation.x, rotation.y, rotation.z + turn * 76)
            lastTurn = turn
        end
    elseif Part == "Whale" then
        local tickle = story.GetStep() == 3 and story.GetCount() or 0
        pivot.localPosition = V(rest.x + .09 * math.sin(t), rest.y + .13 * math.sin(t * 1.4) + tickle * .07, rest.z)
    elseif lamps[Part] then
        local phase = t * 1.58 + lamps[Part]
        pivot.localPosition = V(rest.x, rest.y + .12 * math.sin(phase) + (lit and .34 or 0), rest.z)
        pivot.localEulerAngles = V(rotation.x, rotation.y + 12 * math.sin(phase), rotation.z)
    elseif Part == "Cloud" then
        pivot.localPosition = V(rest.x + .13 * math.sin(t * .82), rest.y + .105 * math.cos(t), rest.z)
    end
end
