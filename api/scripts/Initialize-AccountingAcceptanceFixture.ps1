#requires -Version 7.2
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
if (!$IsWindows) { throw 'Windows credential encryption is required for this fixture.' }
$fixture = Join-Path $PSScriptRoot 'AccountingAcceptanceFixture'
$credentialDirectory = Join-Path $env:LOCALAPPDATA 'ErpSystem/AccountingAcceptance'
[IO.Directory]::CreateDirectory($credentialDirectory) | Out-Null
$names = 'FULL','VIEW','ARCHIVE','RESTORE','OPEN','BEGINCLOSING','CLOSE','LOCK','REOPEN','SETCURRENT','DENIED','READONLY'
$secrets = @{}
foreach ($name in $names) {
    $id = "FY-$name"
    $path = Join-Path $credentialDirectory "$id.xml"
    if (-not (Test-Path -LiteralPath $path)) {
        $password = 'Qa9!' + [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(16))
        [pscredential]::new($id, (ConvertTo-SecureString $password -AsPlainText -Force)) |
            Export-Clixml -LiteralPath $path -NoClobber
    }
    $credential = Import-Clixml -LiteralPath $path
    if ($credential.UserName -cne $id) { throw "Unexpected credential file for $id." }
    $secrets[$id] = $credential.GetNetworkCredential().Password
}
Push-Location $fixture
try {
    dotnet restore --verbosity quiet
    if ($LASTEXITCODE) { throw 'Fixture restore failed.' }
    dotnet build -c Release --no-restore --verbosity quiet
    if ($LASTEXITCODE) { throw 'Fixture build failed.' }
    $secrets | ConvertTo-Json -Compress | dotnet bin/Release/net10.0/Setup.dll
    if ($LASTEXITCODE) { throw 'Fixture initialization failed. Check the demo scope and existing accounts.' }
} finally {
    Pop-Location
}
Write-Host "Fixture credentials are stored under $credentialDirectory."
Write-Host "Use Test-FiscalYearDemo.ps1 for API checks. Do not commit the credential files."
