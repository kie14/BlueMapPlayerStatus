$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
docker run --rm -v "${PWD}:/workspace" -w /workspace maven:3.9-eclipse-temurin-21 mvn -B clean package
if ($LASTEXITCODE -ne 0) { throw 'Build failed; see Maven output.' }
Write-Host 'JAR: target/bluemap-player-status-1.0.1.jar'
