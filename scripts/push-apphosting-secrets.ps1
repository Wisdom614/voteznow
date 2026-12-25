param(
  [string]$ProjectId = "voteznow",
  [string]$BackendId = "voteznow-web",
  [string]$EnvFile = ".env.local"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $EnvFile)) {
  Write-Error "Could not find $EnvFile in the current directory."
  exit 1
}

$secretNames = @(
  "FIREBASE_ADMIN_CLIENT_EMAIL",
  "FIREBASE_ADMIN_PRIVATE_KEY",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET"
)

$envMap = @{}
foreach ($line in Get-Content $EnvFile) {
  $trimmed = $line.Trim()
  if (-not $trimmed -or $trimmed.StartsWith("#")) { continue }
  $eqIndex = $trimmed.IndexOf("=")
  if ($eqIndex -lt 1) { continue }
  $key = $trimmed.Substring(0, $eqIndex).Trim()
  $val = $trimmed.Substring($eqIndex + 1)
  if (($val.StartsWith('"') -and $val.EndsWith('"')) -or ($val.StartsWith("'") -and $val.EndsWith("'"))) {
    $val = $val.Substring(1, $val.Length - 2)
  }
  $envMap[$key] = $val
}

foreach ($name in $secretNames) {
  if (-not $envMap.ContainsKey($name) -or [string]::IsNullOrWhiteSpace($envMap[$name])) {
    Write-Warning "Skipping $name (not found or empty in $EnvFile)."
    continue
  }

  Write-Host "Uploading secret $name to project $ProjectId..." -ForegroundColor Cyan
  $tmpFile = [System.IO.Path]::GetTempFileName()
  try {
    [System.IO.File]::WriteAllText($tmpFile, $envMap[$name], (New-Object System.Text.UTF8Encoding($false)))
    firebase apphosting:secrets:set $name --project $ProjectId --data-file $tmpFile --force
    if ($LASTEXITCODE -ne 0) {
      throw "Failed to set secret $name."
    }

    Write-Host "Granting backend '$BackendId' access to $name..." -ForegroundColor Cyan
    firebase apphosting:secrets:grantaccess $name --project $ProjectId --backend $BackendId
    if ($LASTEXITCODE -ne 0) {
      throw "Failed to grant access for secret $name."
    }
  } finally {
    if (Test-Path $tmpFile) {
      Remove-Item $tmpFile -Force
    }
  }
}

Write-Host "All secrets uploaded and granted to backend '$BackendId'." -ForegroundColor Green
