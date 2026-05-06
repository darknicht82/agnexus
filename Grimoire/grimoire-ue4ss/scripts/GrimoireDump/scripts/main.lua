-- GrimoireDump - Script de diagnóstico para inspeccionar el Pawn del jugador
-- Corre SOLO UNA VEZ y vuelca los datos a F:\Projects\agnexus\Grimoire\pawn_dump.txt

local UEHelpers = require("UEHelpers")
local dumpPath = "F:\\Projects\\agnexus\\Grimoire\\pawn_dump.txt"

local function dumpToFile(text)
    local f = io.open(dumpPath, "a")
    if f then
        f:write(text .. "\n")
        f:close()
    end
end

-- Limpiar dump anterior
local f = io.open(dumpPath, "w")
if f then f:write("=== GRIMOIRE PAWN DUMP ===\n") f:close() end

-- Función para obtener todas las propiedades de un objeto (incluyendo heredadas)
local function dumpAllProperties(obj, prefix)
    if not obj or not obj:IsValid() then return end
    
    -- Obtener la clase del objeto
    local objClass = obj:GetClass()
    if not objClass or not objClass:IsValid() then return end
    
    -- Recorrer la jerarquía de clases
    local currentClass = objClass
    while currentClass and currentClass:IsValid() do
        local className = currentClass:GetFullName()
        dumpToFile(string.format("\n  [CLASE] %s", className))
        
        -- Obtener propiedades de esta clase
        pcall(function()
            for k, v in pairs(currentClass) do
                local kStr = tostring(k)
                -- Solo propiedades que empiezan con mayúscula (son propiedades reales)
                if kStr:match("^[A-Z]") then
                    local vType = type(v)
                    local vStr = tostring(v)
                    -- Truncar valores largos
                    if #vStr > 100 then vStr = vStr:sub(1, 100) .. "..." end
                    dumpToFile(string.format("    [%s] %s = %s", vType, kStr, vStr))
                end
            end
        end)
        
        -- Subir a la clase padre
        currentClass = currentClass:GetSuperClass()
    end
end

-- Función para buscar propiedades específicas en un objeto
local function searchProperties(obj, keywords)
    if not obj or not obj:IsValid() then return end
    
    for k, v in pairs(obj) do
        local kStr = tostring(k):lower()
        for _, kw in ipairs(keywords) do
            if kStr:find(kw) then
                dumpToFile(string.format("  >> %s = %s", tostring(k), tostring(v)))
                break
            end
        end
    end
end

LoopAsync(3000, function()
    local pc = UEHelpers.GetPlayerController()
    if not pc or not pc:IsValid() then
        dumpToFile("[DUMP] Esperando PlayerController...")
        return false
    end

    local pawn = pc.Pawn
    if not pawn or not pawn:IsValid() then
        dumpToFile("[DUMP] PlayerController ok, esperando Pawn (entra a una partida)...")
        return false
    end

    dumpToFile("\n[DUMP] Pawn encontrado: " .. tostring(pawn:GetFullName()))
    dumpToFile("[DUMP] Clase del Pawn: " .. tostring(pawn:GetClass():GetFullName()))
    
    -- Dump de todas las propiedades del Pawn
    dumpToFile("\n=== PROPIEDADES DEL PAWN ===")
    dumpAllProperties(pawn)
    
    -- Buscar componentes específicos
    dumpToFile("\n=== COMPONENTES DEL PAWN ===")
    for k, v in pairs(pawn) do
        if type(v) == "userdata" then
            pcall(function()
                if v:IsValid() then
                    local compName = tostring(k)
                    local compClass = v:GetClass():GetFullName()
                    dumpToFile(string.format("\n[COMPONENTE] %s (%s)", compName, compClass))
                    
                    -- Buscar propiedades de peso, carga, inventario
                    dumpToFile("  --- Propiedades de interés ---")
                    searchProperties(v, {"weight", "carry", "cargo", "inventory", "max", "stamina", "health", "satiety"})
                    
                    -- Dump completo de este componente
                    dumpToFile("  --- Todas las propiedades ---")
                    dumpAllProperties(v)
                end
            end)
        end
    end
    
    -- Buscar también en el PlayerController
    dumpToFile("\n=== PLAYER CONTROLLER ===")
    dumpToFile("Clase: " .. tostring(pc:GetClass():GetFullName()))
    searchProperties(pc, {"weight", "carry", "cargo", "inventory", "max", "stamina", "health"})
    
    -- Buscar PalGameSetting global
    dumpToFile("\n=== PAL GAME SETTING ===")
    pcall(function()
        local settings = FindAllOf("PalGameSetting")
        if settings then
            for _, s in ipairs(settings) do
                if s and s:IsValid() then
                    dumpToFile("Encontrado PalGameSetting: " .. tostring(s:GetFullName()))
                    searchProperties(s, {"weight", "inventory", "max", "stamina", "fly", "speed"})
                end
            end
        end
    end)
    
    -- Buscar PalCharacterParameterComponent directamente
    dumpToFile("\n=== PAL CHARACTER PARAMETER COMPONENT ===")
    pcall(function()
        local paramComp = pawn:GetComponentByClass(StaticFindObject("/Script/Pal.PalCharacterParameterComponent"))
        if paramComp and paramComp:IsValid() then
            dumpToFile("Componente encontrado: " .. tostring(paramComp:GetFullName()))
            dumpAllProperties(paramComp)
            searchProperties(paramComp, {"weight", "carry", "cargo", "inventory", "max", "stamina", "health", "satiety"})
        else
            dumpToFile("No se encontró PalCharacterParameterComponent")
            -- Intentar con nombres alternativos
            local altNames = {
                "PalCharacterParameterComponent",
                "BP_PalCharacterParameterComponent_C",
                "PalCharacterParameterComponent_C"
            }
            for _, name in ipairs(altNames) do
                local altComp = pawn:GetComponentByClass(StaticFindObject("/Script/Pal." .. name))
                if altComp and altComp:IsValid() then
                    dumpToFile("Encontrado con nombre alternativo: " .. name)
                    dumpAllProperties(altComp)
                    searchProperties(altComp, {"weight", "carry", "cargo", "inventory", "max", "stamina", "health", "satiety"})
                end
            end
        end
    end)

    dumpToFile("\n=== DUMP COMPLETADO ===")
    print("[GrimoireDump] Dump completado en " .. dumpPath)
    
    return true -- true = detener el loop (solo correr una vez)
end)

print("[GrimoireDump] Esperando al Pawn para hacer el dump...")
