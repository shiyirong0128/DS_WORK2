-- Run from the leak directory with: lua tests/stations.lua
-- Exercise the actual script in separate Lua environments, one per trigger.
-- No Unity, network requests, services or account data are involved.
local source = STATION_SOURCE
if not source then
    local f = assert(io.open("unity/LeakStation.lua", "rb"))
    source = f:read("*a")
    f:close()
end

local nodes, station, messages = {}, {}, {}
local function node(path, active)
    local obj = { activeSelf = active ~= false, name = path }
    function obj:SetActive(flag) self.activeSelf = flag end
    local transform = { gameObject = obj }
    nodes[path] = transform
    return transform
end
local root = node("Leak")
function root:Find(path) return assert(nodes[path], "missing object " .. path) end
local function active(path) return root:Find(path).gameObject.activeSelf end
local hint = node("HUD/Panel/Hint")
function hint:GetComponent() return self end
node("Wet")
node("Sunny", false)
node("Valve")
node("Wet/LightPath", false)
for _, kind in ipairs({"Fish", "Whale", "Jelly"}) do node("Wet/" .. kind) end
for i = 0, 2 do node("Wet/wet_drop" .. i) end
for i = 1, 7 do node("Beacon" .. i, i == 1) end
for i = 1, 4 do node("Gate" .. i) end
for _, n in ipairs({4, 6, 7}) do node("Wet/Lantern" .. n, false) end

local function vec(x, y, z) return {x = x, y = y, z = z} end
local clock = { time = 0 }
local CS = {
    UnityEngine = { UI = {Text = "Text"}, Time = clock, Vector3 = vec,
        Quaternion = { identity = vec(0, 0, 0), Euler = vec } },
    IconType = { Interactive = "tap" },
    DouyinUIService = { GetDefaultIcon = function(icon) return icon end },
    DouyinUtility = { Toast = function(text) messages[#messages + 1] = text end }
}
local me = { GetActor = function() return { isLocal = true } end }
local guest = { GetActor = function() return { isLocal = false } end }
local missing = { GetActor = function() return nil end }

for i = 1, 7 do
    local t = node("Station" .. i)
    t.parent = root
    local obj = { transform = t, gameObject = t.gameObject, autoUpdate = true }
    local env = setmetatable({self = obj, CS = CS, typeof = function(v) return v end}, {__index = _G})
    station[i] = env
    function obj:EnableInteraction()
        assert(not self.enabled, "double registration")
        self.enabled = true
        env.OnFocus()
    end
    function obj:DisableInteraction()
        if self.enabled then
            self.enabled = false
            env.OnLostFocus()
        end
    end
    function obj:AddInteractorButton()
        assert(self.enabled and not self.button, "extra button")
        self.button = {image = {}, label = node("Label" .. i, false)}
        function self.button:GetComponentInChildren() return self.label end
        return self.button
    end
    function obj:RemoveInteractorButton(button)
        assert(self.button == button, "removing wrong button")
        self.button = nil
    end
    if _VERSION == "Lua 5.1" then
        setfenv(assert(loadstring(source, "@LeakStation.lua")), env)()
    else
        assert(load(source, "@LeakStation.lua", "t", env))()
    end
    env.Awake()
end

local function tick(seconds)
    clock.time = clock.time + seconds
    for _, env in ipairs(station) do
        if env.self.autoUpdate then env.Update() end
    end
end
local function button(n)
    return assert(station[n].self.button, "missing button on Station" .. n).label.text
end
local function enter(n)
    station[n].OnPlayerTriggerEnter(me)
    tick(.02)
    assert(button(n) ~= "")
end
local function leave(n)
    station[n].OnPlayerTriggerExit(me)
    assert(not station[n].self.button)
end
local function tap(n, times)
    for i = 1, times or 1 do
        button(n)
        station[n].OnInteractorButtonClick(1)
        tick(.02)
    end
end
local function expect(nextId, unlocked)
    for i = 1, 7 do assert(active("Beacon" .. i) == (nextId == i), "beacon " .. i) end
    for i = 1, 4 do assert(active("Gate" .. i) == (i > unlocked), "gate " .. i) end
end

expect(1, 0)
for _, other in ipairs({guest, missing}) do station[1].OnPlayerTriggerEnter(other) end
station[1].OnPlayerTriggerEnter(nil)
station[1].OnInteractorButtonClick(1)
station[5].OnPlayerTriggerEnter(me)
station[5].OnInteractorButtonClick(1)
leave(5)
expect(1, 0)
assert(#messages == 0 and not station[1].self.button)
enter(1)
assert(nodes["Wet/Fish"].localPosition and nodes["Wet/wet_drop1"].localPosition)
station[1].OnPlayerTriggerExit(guest)
station[1].OnPlayerTriggerEnter(me)
station[1].OnLostFocus()
station[1].OnInteractorButtonClick(1)
expect(1, 0)
station[1].OnFocus()
station[1].OnFocus()
assert(button(1) == "查看水桶")
tap(1)
leave(1)
expect(2, 1)
enter(2)
assert(button(2) == "等一等")
tap(2)
expect(2, 1)
tick(1.21)
assert(button(2) == "现在收线")
tap(2)
leave(2)
expect(3, 2)
enter(3)
tap(3, 2)
leave(3)
station[3].OnInteractorButtonClick(1)
expect(3, 2)
enter(3)
tap(3)
leave(3)
expect(4, 3)

-- A large avatar may overlap two adjacent trigger boxes. The newly available
-- prompt must appear without having to exit and re-enter the second box.
station[6].OnPlayerTriggerEnter(me)
assert(not station[6].self.button)
enter(4)
tap(4)
leave(4)
expect(6, 3)
assert(active("Wet/Lantern4"))
tap(6)
leave(6)
expect(7, 3)
enter(7)
tap(7)
leave(7)
expect(5, 4)
assert(active("Wet/Lantern6") and active("Wet/Lantern7") and active("Wet/LightPath"))
enter(5)
tap(5, 2)
assert(nodes.Valve.localRotation.z == 152 and active("Wet") and not active("Sunny"))
tap(5)
leave(5)
expect(0, 4)
assert(#messages == 7 and hint.text:find("漏水止住了") and active("Sunny") and not active("Wet"))
enter(1)
assert(button(1) == "再查一次")
tap(1)
leave(1)
expect(2, 1)
assert(active("Wet") and not active("Sunny") and nodes.Valve.localRotation.z == 0)
assert(not active("Wet/Lantern4") and not active("Wet/Lantern6") and not active("Wet/Lantern7"))
enter(2)
tap(2, 2)
assert(button(2) == "现在收线")
tap(2)
expect(3, 2)
enter(3)
station[3].OnPlayerLeft(guest:GetActor())
assert(button(3) == "挠挠下巴")
station[3].OnPlayerLeft(me:GetActor())
assert(not station[3].self.button)
enter(3)
for _, env in ipairs(station) do env.OnDisable() end
assert(not station[3].self.button)
print("PASS: local triggers, timed bite, whale, lanterns, valve, replay and cleanup")
return "OK"
