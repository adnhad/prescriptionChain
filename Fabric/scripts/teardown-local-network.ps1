param(
  [string]$FabricSamplesDir = "C:\Users\ORIGINAL\IdeaProjects\PrescriptionChain\fabric-samples",
  [string]$GitBashPath = "C:\Program Files\Git\bin\bash.exe"
)

$ErrorActionPreference = "Stop"

if (!(Test-Path $GitBashPath)) {
  throw "Git Bash was not found at $GitBashPath"
}

$escapedSamplesDir = $FabricSamplesDir.Replace("\", "/")

& $GitBashPath -lc "
set -e
cd '$escapedSamplesDir/test-network'
./network.sh down
"
