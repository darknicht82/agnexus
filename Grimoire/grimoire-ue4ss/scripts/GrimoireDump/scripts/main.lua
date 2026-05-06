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
    dumpToFile("\n--- PROPIEDADES DEL PAWN ---")

    -- Listar TODOS los componentes del Pawn
    local componentsFound = {}
    for k, v in pairs(pawn) do
        local vType = type(v)
        local line = string.format("  [%s] %s = %s", vType, tostring(k), tostring(v))
        dumpToFile(line)
        if vType == "userdata" then
            table.insert(componentsFound, {name = k, comp = v})
        end
    end

    -- Para cada componente, listar sus propiedades (buscando "weight", "carga", "max")
    dumpToFile("\n--- PROPIEDADES DE COMPONENTES (buscar 'weight'/'carry') ---")
    for _, item in ipairs(componentsFound) do
        local ok, compClass = pcall(function()
            if item.comp:IsValid() then
                return item.comp:GetClass():GetFullName()
            end
        end)
        if ok and compClass then
            dumpToFile(string.format("\n  [COMP] %s (%s)", item.name, compClass))
            pcall(function()
                for k2, v2 in pairs(item.comp) do
                    local k2str = tostring(k2):lower()
                    if k2str:find("weight") or k2str:find("carry") or k2str:find("cargo") or k2str:find("max") then
                        dumpToFile(string.format("    >> %s = %s", tostring(k2), tostring(v2)))
                    end
                end
            end)
        end
    end

    dumpToFile("\n=== DUMP COMPLETADO ===")
    print("[GrimoireDump] Dump completado en " .. dumpPath)
    
    return true -- true = detener el loop (solo correr una vez)
end)

print("[GrimoireDump] Esperando al Pawn para hacer el dump...")
