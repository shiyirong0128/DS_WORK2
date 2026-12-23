-- 挂在有 Box Trigger 的本地交互点，进入时只开按钮，点击才提交进度。
---@displayName 查漏线索与楼梯指引
---@start
---@var Station:int=1
---@name 交互点
---@enum 1=接水桶,2=浮漂,3=鲸鱼,4=中灯,5=左灯,6=右灯,7=总阀门,8=一楼楼梯,9=二楼楼梯,10=三楼楼梯,11=四楼楼梯
---@end

local Logger = require("official.core.logger")
local RuntimeScope = require("official.core.runtime_scope")
local log = Logger.create("leak-action")
local scope, reason = RuntimeScope.from(self)
local story
if scope ~= nil then story, reason = scope:GetRuntimeHostScript("leak-story.lua") end
if story == nil or type(story.IsReady) ~= "function" or type(story.TryAction) ~= "function" then
    log:warnOnce("host", "查漏脚本未关联到公寓", reason)
    story = nil
end

local labels = {"查水桶", "收线", "挠下巴", "点中灯", "点左灯", "点右灯", "拧阀门"}
local time = CS.UnityEngine.Time
local near, armed, entered = false, false, 0
local button, label

local function bite()
    return story.GetCount() >= 2 or (time.time - entered) % 2.35 > 1.15
end

local function refresh()
    if label == nil then return end
    local text = labels[Station]
    if Station == 2 then text = bite() and "现在收线" or "等一等" end
    if Station == 1 and story.GetStep() == 8 then text = "再查一次" end
    if label.text ~= text then label.text = text end
end

function OnLostFocus(handType)
    if button ~= nil then
        local old = button
        button, label = nil, nil
        self:RemoveInteractorButton(old)
    end
end

local function close()
    if armed then
        armed = false
        self:DisableInteraction()
    end
    OnLostFocus()
end

local function arm()
    if near and not armed and story.IsReady(Station) then
        armed = true
        self:EnableInteraction()
    end
end

function OnActorTriggerEnter(actor)
    if not actor or not actor.isLocal or not story or near then return end
    near = true
    entered = time.time
    if Station >= 8 then
        local gate = ({1, 2, 3, 6})[Station - 7]
        if story.GetStep() <= gate then
            CS.DouyinUtility.Toast(story.GetHint())
        elseif story.GetStep() < 8 then
            CS.DouyinUtility.Toast("沿外楼梯往上走，出楼梯左转  ·  " .. story.GetHint())
        end
        return
    end
    if not story.IsReady(Station) then
        CS.DouyinUtility.Toast(story.GetHint())
        return
    end
    arm()
end

function OnActorTriggerExit(actor)
    if not actor or not actor.isLocal then return end
    near = false
    close()
end

function OnFocus(handType)
    if not armed or button ~= nil or not story.IsReady(Station) then return end
    button = self:AddInteractorButton()
    if not button then return end
    label = button:GetComponentInChildren(typeof(CS.UnityEngine.UI.Text), true)
    if label then label.gameObject:SetActive(true) end
    refresh()
end

function OnInteractorButtonClick(index)
    if index ~= 1 or not near or not armed or not button or not story.IsReady(Station) then return end
    if story.TryAction(Station, Station == 2 and bite()) then close() else refresh() end
end

function Update()
    if not near or Station >= 8 then return end
    -- 相邻两灯触发区可能同时接触大体型角色。
    if not armed then arm() end
    if Station == 2 and label then refresh() end
end

function OnDisable()
    near = false
    close()
end

function OnActorDespawned(actor)
    if actor and actor.isLocal then OnDisable() end
end
