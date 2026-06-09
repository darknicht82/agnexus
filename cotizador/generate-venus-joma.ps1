# Regenera las 12 proformas HTML Venus/Joma Ecuador desde JSON
# Uso: .\generate-venus-joma.ps1
# Desde: f:\Projects\agnexus\cotizador

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host "Rebuilding JSON from scope (estándar cotizador)..."
node scripts\build-venus-joma-cotizaciones.js
if ($LASTEXITCODE -ne 0) { throw "build-venus-joma-cotizaciones.js failed" }

$refs = @(
    "VENUS-PLASTICAUCHO-2026-EC-DIAG-PARTNER",
    "VENUS-PLASTICAUCHO-2026-EC-DIAG-CLIENTE",
    "VENUS-PLASTICAUCHO-2026-EC-PARTNER-PARTNER",
    "VENUS-PLASTICAUCHO-2026-EC-PARTNER-CLIENTE",
    "VENUS-PLASTICAUCHO-2026-EC-PLUS-PARTNER",
    "VENUS-PLASTICAUCHO-2026-EC-PLUS-CLIENTE",
    "JOMA-EC-2026-MVP-PARTNER",
    "JOMA-EC-2026-MVP-CLIENTE",
    "JOMA-EC-2026-STD-PARTNER",
    "JOMA-EC-2026-STD-CLIENTE",
    "JOMA-EC-2026-PREM-PARTNER",
    "JOMA-EC-2026-PREM-CLIENTE"
)

foreach ($r in $refs) {
    Write-Host "Generating PROFORMA-$r.html ..."
    node generate.js "cotizaciones/$r.json" --out outputs
}

Write-Host ""
Write-Host "Done. Outputs (canónico):"
Get-ChildItem outputs\PROFORMA-VENUS-*.html, outputs\PROFORMA-JOMA-*.html | ForEach-Object { $_.FullName }
