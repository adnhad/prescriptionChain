param(
  [string]$FabricSamplesDir = "C:\Users\ORIGINAL\IdeaProjects\PrescriptionChain\fabric-samples",
  [string]$GitBashPath = "C:\Program Files\Git\bin\bash.exe"
)

$ErrorActionPreference = "Stop"

if (!(Test-Path $GitBashPath)) {
  throw "Git Bash was not found at $GitBashPath"
}

if (!(Test-Path $FabricSamplesDir)) {
  git clone https://github.com/hyperledger/fabric-samples.git $FabricSamplesDir
}

$escapedSamplesDir = $FabricSamplesDir.Replace("\", "/")
$escapedChaincodeDir = "C:/Users/ORIGINAL/IdeaProjects/PrescriptionChain/Fabric/chaincode/prescription-ledger"

& $GitBashPath -lc "
set -e
cd '$escapedSamplesDir'
if [ ! -d 'bin' ]; then
  curl -sSL https://raw.githubusercontent.com/hyperledger/fabric/main/scripts/install-fabric.sh | bash -s -- -f 2.5.12 -d -s
fi
cd test-network
./network.sh down
./network.sh up createChannel -ca -c prescriptionchannel -s couchdb
./network.sh deployCC -c prescriptionchannel -ccn prescriptionledger -ccp '$escapedChaincodeDir' -ccl javascript
"
