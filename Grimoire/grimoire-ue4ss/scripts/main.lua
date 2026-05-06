-- ============================================================
-- GRIMOIRE: Palworld Professional Trainer (v2.2.2)
-- DIAGNÓSTICO PROFUNDO: Búsqueda de Propiedades de Peso
-- ============================================================

local JSON = require("JSON")
local IPC_PATH = "F:\\Projects\\agnexus\\Grimoire\\ipc.json"
local GrimoireState = {}

local function updateState()
    local f = io.open(IPC_PATH, "r")
    if f then
        local content = f:read("*a")
        f:close()
        if content and content ~= "" then
            local ok, data = pcall(JSON.decode, content)
            if ok and data then
                for k, v in pairs(data) do GrimoireState[k] = v end
            end
        end
    end
end

-- 🛠️ INYECTOR DE FUERZA BRUTA (WeMod Style)
local function ForceEverything(pawn)
    if not pawn or not pawn:IsValid() then return end
    
    pcall(function()
        -- 1. Intentar en el CharacterParameterComponent
        local paramComp = pawn:GetComponentByClass(StaticFindObject("/Script/Pal.PalCharacterParameterComponent"))
        if paramComp and paramComp:IsValid() then
            if GrimoireState.vuxWeight100k or GrimoireState.zeroWeight then
                -- Inyectamos en todas las posibles variables de peso conocidas
                paramComp.MaxWeight = 100000.0
                paramComp.WeightMax = 100000.0
                
                -- Si hay un IndividualParameter (donde se guarda el progreso)
                if paramComp.IndividualParameter and paramComp.IndividualParameter:IsValid() then
                    paramComp.IndividualParameter.InventoryMaxWeight = 100000.0
                    paramComp.IndividualParameter.MaxWeight = 100000.0
                end
            end
            
            -- Stamina Infinita (Inyectada directamente al componente)
            if GrimoireState.infiniteStamina or GrimoireState.vuxFlightStamina then
                paramComp.CurrentStamina = paramComp.MaxStamina
            end
        end
    end)
end

-- BUCLE DE ALTA VELOCIDAD (500ms para que sea instantáneo)
LoopAsync(500, function()
    updateState()
    
    local pc = FindFirstOf("PlayerController")
    if pc and pc:IsValid() and pc.Pawn then
        ForceEverything(pc.Pawn)
    end
    return false
end)

print("[Grimoire] Motor v2.2.2 (Hyper-Injected) ACTIVADO.")
