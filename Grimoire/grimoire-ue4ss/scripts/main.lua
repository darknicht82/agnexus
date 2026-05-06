-- ============================================================
-- GRIMOIRE: Palworld Professional Trainer (v2.4.0)
-- MODO PASIVO: Sin bucle agresivo, solo hooks de posesión
-- ============================================================

local JSON = require("JSON")
local IPC_PATH = "F:\\Projects\\agnexus\\Grimoire\\ipc.json"
local LOG_PATH = "H:\\SteamLibrary\\steamapps\\common\\Palworld\\Pal\\Binaries\\Win64\\Mods\\Grimoire\\grimoire_log.txt"
local DUMP_PATH = "F:\\Projects\\agnexus\\Grimoire\\pawn_dump.txt"
local GrimoireState = {}
local dumpDone = false
local lastIPCContent = ""

local function logToFile(text)
    local f = io.open(LOG_PATH, "a")
    if f then
        f:write(os.date("%Y-%m-%d %H:%M:%S") .. " - " .. text .. "\n")
        f:close()
    end
end

logToFile("Motor v2.4.0 (Modo Pasivo) iniciado")
logToFile("Script Lua cargado correctamente")

-- Intento adicional de log en ruta anterior para depuración
local fallbackLog = io.open("F:\\Projects\\agnexus\\Grimoire\\grimoire_log.txt", "a")
if fallbackLog then
    fallbackLog:write(os.date("%Y-%m-%d %H:%M:%S") .. " - Script Lua cargado (fallback)\n")
    fallbackLog:close()
end

-- También intentar escribir en la ruta del mod para verificar permisos
local modLog = io.open("H:\\SteamLibrary\\steamapps\\common\\Palworld\\Pal\\Binaries\\Win64\\Mods\\Grimoire\\grimoire_log.txt", "a")
if modLog then
    modLog:write(os.date("%Y-%m-%d %H:%M:%S") .. " - Script Lua cargado (mod)\n")
    modLog:close()
else
    -- Si no puede escribir, intentar en F:\
    local altLog = io.open("F:\\Projects\\agnexus\\Grimoire\\grimoire_log.txt", "a")
    if altLog then
        altLog:write(os.date("%Y-%m-%d %H:%M:%S") .. " - Script Lua cargado (fallback2)\n")
        altLog:close()
    end
end

-- Función para actualizar el archivo session.json
local function updateSessionFile(sessionState)
    local sessionPath = "H:\\SteamLibrary\\steamapps\\common\\Palworld\\Pal\\Binaries\\Win64\\Mods\\Grimoire\\session.json"
    local f = io.open(sessionPath, "w")
    if f then
        f:write('{"session": "' .. sessionState .. '"}')
        f:close()
        logToFile("session.json actualizado a: " .. sessionState)
    else
        logToFile("ERROR: No se pudo abrir session.json para escritura")
    end
end

-- Lee el IPC y detecta cambios
local function updateState()
    logToFile("updateState() ejecutado")
    local f = io.open(IPC_PATH, "r")
    if f then
        local content = f:read("*a")
        f:close()
        if content and content ~= "" and content ~= lastIPCContent then
            lastIPCContent = content
            local ok, data = pcall(JSON.decode, content)
            if ok and data then
                for k, v in pairs(data) do
                    if GrimoireState[k] ~= v then
                        local status = v and "ACTIVADO" or "DESACTIVADO"
                        if type(v) == "boolean" then
                            logToFile(string.format("IPC -> %s: %s", k, status))
                        end
                    end
                    GrimoireState[k] = v
                end
                -- Aplicar cambios inmediatamente
                local pc = FindFirstOf("PlayerController")
                if pc and pc:IsValid() and pc.Pawn then
                    applyCheats(pc.Pawn)
                end
            end
        end
    end
    
    -- Actualizar session.json según el estado del jugador
    local pc = FindFirstOf("PlayerController")
    if pc and pc:IsValid() and pc.Pawn then
        updateSessionFile("Partida en curso")
    else
        updateSessionFile("Menu Principal")
    end
end

-- Verificar si ya hay un PlayerController y Pawn al cargar el script
local function checkInitialState()
    local pc = FindFirstOf("PlayerController")
    if pc and pc:IsValid() and pc.Pawn then
        logToFile("Jugador ya presente al cargar el script")
        performDump(pc.Pawn)
        applyCheats(pc.Pawn)
        updateSessionFile("Partida en curso")
    else
        logToFile("No se encontró jugador al cargar el script, esperando hook de posesión")
        updateSessionFile("Menu Principal")
    end
end

checkInitialState()

-- Función para hacer dump de todas las propiedades de un objeto
local function dumpObjectProperties(obj, prefix, f)
    if not obj or not obj:IsValid() then return end
    
    local objClass = obj:GetClass()
    if not objClass or not objClass:IsValid() then return end
    
    local currentClass = objClass
    while currentClass and currentClass:IsValid() do
        local className = currentClass:GetFullName()
        f:write(string.format("\n  [CLASE] %s\n", className))
        
        pcall(function()
            for k, v in pairs(currentClass) do
                local kStr = tostring(k)
                if kStr:match("^[A-Z]") then
                    local vType = type(v)
                    local vStr = tostring(v)
                    if #vStr > 100 then vStr = vStr:sub(1, 100) .. "..." end
                    f:write(string.format("    [%s] %s = %s\n", vType, kStr, vStr))
                end
            end
        end)
        
        currentClass = currentClass:GetSuperClass()
    end
end

-- Función para buscar propiedades por palabras clave
local function searchProperties(obj, keywords, f)
    if not obj or not obj:IsValid() then return end
    
    for k, v in pairs(obj) do
        local kStr = tostring(k):lower()
        for _, kw in ipairs(keywords) do
            if kStr:find(kw) then
                f:write(string.format("  >> %s = %s\n", tostring(k), tostring(v)))
                break
            end
        end
    end
end

-- Función para hacer dump completo del Pawn
local function performDump(pawn)
    if dumpDone then return end
    dumpDone = true
    
    local f = io.open(DUMP_PATH, "w")
    if not f then
        logToFile("ERROR: No se pudo abrir " .. DUMP_PATH)
        return
    end
    
    f:write("=== GRIMOIRE PAWN DUMP ===\n")
    f:write("Fecha: " .. os.date("%Y-%m-%d %H:%M:%S") .. "\n\n")
    
    f:write("[DUMP] Pawn: " .. tostring(pawn:GetFullName()) .. "\n")
    f:write("[DUMP] Clase: " .. tostring(pawn:GetClass():GetFullName()) .. "\n")
    
    -- Dump de todas las propiedades del Pawn
    f:write("\n=== PROPIEDADES DEL PAWN ===\n")
    dumpObjectProperties(pawn, "", f)
    
    -- Buscar componentes
    f:write("\n=== COMPONENTES DEL PAWN ===\n")
    for k, v in pairs(pawn) do
        if type(v) == "userdata" then
            pcall(function()
                if v:IsValid() then
                    local compName = tostring(k)
                    local compClass = v:GetClass():GetFullName()
                    f:write(string.format("\n[COMPONENTE] %s (%s)\n", compName, compClass))
                    
                    f:write("  --- Propiedades de interés ---\n")
                    searchProperties(v, {"weight", "carry", "cargo", "inventory", "max", "stamina", "health", "satiety", "fly", "speed", "jump"}, f)
                    
                    f:write("  --- Todas las propiedades ---\n")
                    dumpObjectProperties(v, "", f)
                end
            end)
        end
    end
    
    -- Buscar PalCharacterParameterComponent directamente
    f:write("\n=== PAL CHARACTER PARAMETER COMPONENT ===\n")
    pcall(function()
        local paramComp = pawn:GetComponentByClass(StaticFindObject("/Script/Pal.PalCharacterParameterComponent"))
        if paramComp and paramComp:IsValid() then
            f:write("Componente encontrado: " .. tostring(paramComp:GetFullName()) .. "\n")
            dumpObjectProperties(paramComp, "", f)
            searchProperties(paramComp, {"weight", "carry", "cargo", "inventory", "max", "stamina", "health", "satiety"}, f)
        else
            f:write("No se encontró PalCharacterParameterComponent\n")
            local altNames = {
                "PalCharacterParameterComponent",
                "BP_PalCharacterParameterComponent_C",
                "PalCharacterParameterComponent_C"
            }
            for _, name in ipairs(altNames) do
                local altComp = pawn:GetComponentByClass(StaticFindObject("/Script/Pal." .. name))
                if altComp and altComp:IsValid() then
                    f:write("Encontrado con nombre alternativo: " .. name .. "\n")
                    dumpObjectProperties(altComp, "", f)
                    searchProperties(altComp, {"weight", "carry", "cargo", "inventory", "max", "stamina", "health", "satiety"}, f)
                end
            end
        end
    end)
    
    -- Buscar PalGameSetting
    f:write("\n=== PAL GAME SETTING ===\n")
    pcall(function()
        local settings = FindAllOf("PalGameSetting")
        if settings then
            for _, s in ipairs(settings) do
                if s and s:IsValid() then
                    f:write("Encontrado PalGameSetting: " .. tostring(s:GetFullName()) .. "\n")
                    searchProperties(s, {"weight", "inventory", "max", "stamina", "fly", "speed", "jump"}, f)
                end
            end
        end
    end)
    
    f:write("\n=== DUMP COMPLETADO ===\n")
    f:close()
    logToFile("Dump completado en " .. DUMP_PATH)
end

-- Función para modificar propiedades dinámicamente
local function applyCheats(pawn)
    if not pawn or not pawn:IsValid() then return end
    
    pcall(function()
        local paramComp = pawn:GetComponentByClass(StaticFindObject("/Script/Pal.PalCharacterParameterComponent"))
        if not paramComp or not paramComp:IsValid() then
            local altNames = {
                "PalCharacterParameterComponent",
                "BP_PalCharacterParameterComponent_C",
                "PalCharacterParameterComponent_C"
            }
            for _, name in ipairs(altNames) do
                paramComp = pawn:GetComponentByClass(StaticFindObject("/Script/Pal." .. name))
                if paramComp and paramComp:IsValid() then break end
            end
        end
        
        if paramComp and paramComp:IsValid() then
            if GrimoireState.zeroWeight or GrimoireState.vuxWeight100k then
                local weightProps = {"MaxWeight", "WeightMax", "DefaultMaxInventoryWeight", "AddMaxInventoryWeightPerStatusPoint", "WeightMaxAddByStatusPoint", "InventoryMaxWeight"}
                for _, prop in ipairs(weightProps) do
                    pcall(function()
                        paramComp[prop] = 100000.0
                    end)
                end
                
                if paramComp.IndividualParameter and paramComp.IndividualParameter:IsValid() then
                    pcall(function()
                        paramComp.IndividualParameter.InventoryMaxWeight = 100000.0
                        paramComp.IndividualParameter.MaxWeight = 100000.0
                    end)
                end
            end
            
            if GrimoireState.infiniteHealth then
                pcall(function()
                    paramComp.CurrentHealth = paramComp.MaxHealth
                end)
            end
            
            if GrimoireState.infiniteStamina or GrimoireState.vuxFlightStamina then
                pcall(function()
                    paramComp.CurrentStamina = paramComp.MaxStamina
                end)
            end
            
            if GrimoireState.infiniteSatiety then
                pcall(function()
                    if paramComp.CurrentSatiety then
                        paramComp.CurrentSatiety = paramComp.MaxSatiety
                    end
                end)
            end
        end
        
        pcall(function()
            local settings = FindAllOf("PalGameSetting")
            if settings then
                for _, s in ipairs(settings) do
                    if s and s:IsValid() then
                        if GrimoireState.vuxWeight100k then
                            pcall(function()
                                s.DefaultMaxInventoryWeight = 100000.0
                                s.AddMaxInventoryWeightPerStatusPoint = 100000.0
                            end)
                        end
                        if GrimoireState.vuxFlightStamina or GrimoireState.noFlyingStamina then
                            pcall(function()
                                s.FlyHorizon_SP = 0.0
                                s.FlyHorizon_Dash_SP = 0.0
                                s.FlyHover_SP = 0.0
                                s.FlyVertical_SP = 0.0
                            end)
                        end
                    end
                end
            end
        end)
    end)
end

-- Hook de posesión: se ejecuta cuando el jugador aparece en el mundo
RegisterHook("/Script/Engine.PlayerController:ServerAcknowledgePossession", function(self)
    logToFile("Hook de posesión disparado")
    local pc = self:get()
    if pc and pc.Pawn then
        performDump(pc.Pawn)
        applyCheats(pc.Pawn)
        updateSessionFile("Partida en curso")
        logToFile("Hook de posesión ejecutado correctamente")
    else
        logToFile("Hook de posesión: pc o pc.Pawn no válido")
    end
end)

-- Bucle lento solo para detectar cambios en IPC (cada 10 segundos)
LoopAsync(10000, function()
    updateState()
    return false
end)

logToFile("Motor v2.4.0 (Modo Pasivo) iniciado")
print("[Grimoire] Motor v2.4.0 (Modo Pasivo) ACTIVADO.")
