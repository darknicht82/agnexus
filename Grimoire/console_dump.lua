-- Script de dump inmediato ejecutado via consola UE4SS
-- Pegar completo en la consola (F10) y presionar Enter

local UEHelpers = require("UEHelpers")
local pc = UEHelpers.GetPlayerController()
local f = io.open("F:\\Projects\\agnexus\\Grimoire\\pawn_dump.txt", "w")
f:write("=== DUMP MANUAL ===\n")
f:write("Fecha: " .. os.date("%Y-%m-%d %H:%M:%S") .. "\n\n")

if not pc or not pc:IsValid() then
    f:write("ERROR: No PlayerController\n")
    f:close()
    print("[Grimoire] ERROR: No PlayerController")
    return
end

local pawn = pc.Pawn
if not pawn or not pawn:IsValid() then
    f:write("ERROR: No Pawn (estás en el menú principal?)\n")
    f:close()
    print("[Grimoire] ERROR: No Pawn")
    return
end

f:write("Pawn: " .. pawn:GetFullName() .. "\n")
f:write("Clase: " .. pawn:GetClass():GetFullName() .. "\n\n")

-- Función para listar propiedades de un objeto
local function listProperties(obj, indent)
    if not obj or not obj:IsValid() then return end
    
    for k, v in pairs(obj) do
        local t = type(v)
        local kStr = tostring(k)
        local vStr = tostring(v)
        if #vStr > 100 then vStr = vStr:sub(1, 100) .. "..." end
        f:write(string.format("%s[%s] %s = %s\n", indent, t, kStr, vStr))
    end
end

-- Listar propiedades del Pawn
f:write("--- PROPIEDADES DEL PAWN ---\n")
listProperties(pawn, "")

-- Listar componentes
f:write("\n--- COMPONENTES ---\n")
for k, v in pairs(pawn) do
    local t = type(v)
    f:write(string.format("[%s] %s\n", t, tostring(k)))
    if t == "userdata" then
        pcall(function()
            if v:IsValid() then
                f:write(string.format("  Clase: %s\n", v:GetClass():GetFullName()))
                -- Buscar propiedades de interés
                for k2, v2 in pairs(v) do
                    local k2l = tostring(k2):lower()
                    if k2l:find("weight") or k2l:find("carry") or k2l:find("max") or k2l:find("cargo") or k2l:find("stamina") or k2l:find("health") or k2l:find("satiety") or k2l:find("fly") or k2l:find("speed") or k2l:find("jump") then
                        f:write(string.format("   >> %s = %s\n", tostring(k2), tostring(v2)))
                    end
                end
            end
        end)
    end
end

-- Buscar PalCharacterParameterComponent
f:write("\n--- PAL CHARACTER PARAMETER COMPONENT ---\n")
pcall(function()
    local paramComp = pawn:GetComponentByClass(StaticFindObject("/Script/Pal.PalCharacterParameterComponent"))
    if paramComp and paramComp:IsValid() then
        f:write("Encontrado: " .. paramComp:GetFullName() .. "\n")
        listProperties(paramComp, "  ")
    else
        f:write("No encontrado con nombre exacto\n")
        local altNames = {
            "PalCharacterParameterComponent",
            "BP_PalCharacterParameterComponent_C",
            "PalCharacterParameterComponent_C"
        }
        for _, name in ipairs(altNames) do
            local altComp = pawn:GetComponentByClass(StaticFindObject("/Script/Pal." .. name))
            if altComp and altComp:IsValid() then
                f:write("Encontrado con nombre alternativo: " .. name .. "\n")
                listProperties(altComp, "  ")
            end
        end
    end
end)

f:write("\n=== FIN DEL DUMP ===\n")
f:close()
print("[Grimoire] Dump manual completado en F:\\Projects\\agnexus\\Grimoire\\pawn_dump.txt")
