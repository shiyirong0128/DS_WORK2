-- Station1 ... Station5 follow the storeys. Station6/7 are the side lanterns.
-- Progress lives in each client's scene.
-- No persistent data, timers, network authority or account services are needed.
local actions = { "查看水桶", "收线", "挠挠下巴", "点中灯", "转动阀门", "点左灯", "点右灯" }
local hints = {
    "1F   楼下说漏水了，去看看接水桶",
    "2F   沿右侧楼梯上楼，找红白浮漂",
    "3F   继续上楼，挠挠鲸鱼的下巴",
    "4F   去楼上点亮中间的水母",
    "天台   拧紧云朵下面的红色阀门",
    "4F   顺着水流，去点亮左边的灯",
    "4F   最后点亮右边的灯",
    [0] = "漏水止住了！回一楼可再查一次"
}
local nextStation = { 2, 3, 4, 6, 0, 7, 5 }
local replies = {
    "金鱼的鳍上缠着一根鱼线，一直伸到二楼。",
    "钓上来一根水管！管子那头好像有动静。",
    "鲸鱼打了个喷嚏。楼上亮了一下！",
    "中间的水母亮了。",
    "原来是有人给云浇水，忘了关花洒！",
    "左边的水母也亮了。",
    "三盏灯照亮了去天台的路。"
}

local n, hint, wet, sunny, wheel, glow, fish, whale, jelly, button
local gates, beacons, drips, lanterns = {}, {}, {}, {}
local since, progress = 0, 0
local buttonText
local near, armed = false, false

function Awake()
    n = tonumber(string.match(self.gameObject.name, "Station(%d+)"))
    self.autoUpdate = n == 1 or n == 2 or n == 6 or n == 7
    local root = self.transform.parent
    wet = root:Find("Wet").gameObject
    sunny = root:Find("Sunny").gameObject
    wheel = root:Find("Valve")
    glow = root:Find("Wet/LightPath").gameObject
    hint = root:Find("HUD/Panel/Hint"):GetComponent(typeof(CS.UnityEngine.UI.Text))
    for i = 1, 7 do
        beacons[i] = root:Find("Beacon" .. i).gameObject
        if i < 5 then gates[i] = root:Find("Gate" .. i).gameObject end
    end
    for _, i in ipairs({4, 6, 7}) do lanterns[i] = root:Find("Wet/Lantern" .. i).gameObject end
    if n == 1 then
        fish = root:Find("Wet/Fish")
        whale = root:Find("Wet/Whale")
        jelly = root:Find("Wet/Jelly")
        for i = 0, 2 do drips[i] = root:Find("Wet/wet_drop" .. i) end
    end
end

local function localPlayer(player)
    if not player then return false end
    local actor = player:GetActor()
    return actor ~= nil and actor.isLocal
end

local function available()
    return beacons[n].activeSelf or (n == 1 and sunny.activeSelf)
end

local function arm()
    if near and not armed and available() then
        armed = true
        self:EnableInteraction()
    end
end

local function disarm()
    if armed then
        armed = false
        self:DisableInteraction()
    end
end

function OnPlayerTriggerEnter(player)
    if near or not localPlayer(player) then return end
    near = true
    since = CS.UnityEngine.Time.time
    arm()
end

function OnPlayerTriggerExit(player)
    if not localPlayer(player) then return end
    near = false
    disarm()
end

function OnFocus()
    if button or not near or not available() then return end
    button = self:AddInteractorButton()
    if not button then return end
    local icon = CS.DouyinUIService.GetDefaultIcon(CS.IconType.Interactive)
    if icon and button.image then button.image.sprite = icon end
    buttonText = button:GetComponentInChildren(typeof(CS.UnityEngine.UI.Text), true)
    if buttonText then
        buttonText.gameObject:SetActive(true)
        buttonText.text = sunny.activeSelf and "再查一次" or actions[n]
    end
end

function OnLostFocus()
    if button then self:RemoveInteractorButton(button) end
    button, buttonText = nil, nil
end

function OnDisable()
    near = false
    disarm()
    OnLostFocus()
end

function OnPlayerLeft(actor)
    if actor and actor.isLocal then OnDisable() end
end

local function biting()
    return progress >= 2 or (CS.UnityEngine.Time.time - since) % 2.35 > 1.15
end

function OnInteractorButtonClick()
    if not button or not near or not available() then return end
    if sunny.activeSelf then
        -- Replay starts at the bucket. The same press inspects it again.
        sunny:SetActive(false)
        wet:SetActive(true)
        glow:SetActive(false)
        wheel.localRotation = CS.UnityEngine.Quaternion.identity
        for i = 1, 4 do gates[i]:SetActive(true) end
        for _, ring in pairs(lanterns) do ring:SetActive(false) end
    elseif n == 2 and not biting() then
        progress = progress + 1
        hint.text = "2F   等提示变成「现在收线」再拉"
        return
    elseif n == 3 or n == 5 then
        progress = progress + 1
        if n == 5 then wheel.localRotation = CS.UnityEngine.Quaternion.Euler(0, 0, progress * 76) end
        if progress < 3 then
            hint.text = actions[n] .. "    " .. progress .. " / 3"
            return
        end
    end
    progress = 0
    beacons[n]:SetActive(false)
    if lanterns[n] then lanterns[n]:SetActive(true) end
    if n < 4 then gates[n]:SetActive(false) end
    if n == 7 then
        gates[4]:SetActive(false)
        glow:SetActive(true)
    end
    local nextId = nextStation[n]
    if nextId > 0 then
        beacons[nextId]:SetActive(true)
    else
        wet:SetActive(false)
        sunny:SetActive(true)
    end
    hint.text = hints[nextId]
    disarm()
    CS.DouyinUtility.Toast(replies[n])
end

function Update()
    -- A wide avatar can reach the next bell before its clue is unlocked.
    if n == 6 or n == 7 then
        arm()
        return
    end
    if n == 2 and buttonText then
        local label = biting() and "现在收线" or "等一等"
        if buttonText.text ~= label then buttonText.text = label end
    end
    if n ~= 1 or not wet.activeSelf then return end
    local t = CS.UnityEngine.Time.time
    local vec = CS.UnityEngine.Vector3
    fish.localPosition = vec(.55 * math.sin(.84 * t), .075 * math.sin(2.1 * t), .07 * math.cos(t))
    whale.localPosition = vec(.11 * math.sin(t), .14 * math.sin(.94 * t), 0)
    jelly.localPosition = vec(0, .19 * math.sin(1.5 * t), .08 * math.cos(.8 * t))
    for i = 0, 2 do
        if drips[i] then
            local phase = (t + .333 * i) % 1
            drips[i].localPosition = vec(0, 2.17 - .93 * i - 2.66 * phase * phase, 0)
        end
    end
end
