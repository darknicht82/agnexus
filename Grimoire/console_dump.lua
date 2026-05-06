-- Script de dump inmediato ejecutado via consola UE4SS
-- Pegar completo en la consola (F10) y presionar Enter

local UEHelpers = require("UEHelpers")
local pc = UEHelpers.GetPlayerController()
local f = io.open("F:\\Projects\\agnexus\\Grimoire\\pawn_dump.txt", "w")
f:write("=== DUMP ===\n")

if not pc or not pc:IsValid() then
    f:write("ERROR: No PlayerController\n")
    f:close()
    return
end

local pawn = pc.Pawn
if not pawn or not pawn:IsValid() then
    f:write("ERROR: No Pawn\n")
    f:close()
    return
end

f:write("Pawn: " .. pawn:GetFullName() .. "\n\n")
f:write("--- COMPONENTES ---\n")
for k, v in pairs(pawn) do
    local t = type(v)
    f:write(string.format("[%s] %s\n", t, tostring(k)))
    if t == "userdata" then
        pcall(function()
            if v:IsValid() then
                for k2, v2 in pairs(v) do
                    local k2l = tostring(k2):lower()
                    if k2l:find("weight") or k2l:find("carry") or k2l:find("max") or k2l:find("cargo") then
                        f:write(string.format("   >> %s = %s\n", tostring(k2), tostring(v2)))
                    end
                end
            end
        end)
    end
end
f:write("\n=== FIN ===\n")
f:close()
print("[Grimoire] Dump completado!")
