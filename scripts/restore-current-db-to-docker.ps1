$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
Push-Location $projectRoot

function Read-EnvFile($path) {
  $values = @{}
  foreach ($line in Get-Content -LiteralPath $path) {
    $match = [regex]::Match($line, '^\s*([^#=\s]+)\s*=\s*(.*)$')
    if (-not $match.Success) {
      continue
    }

    $key = $match.Groups[1].Value.Trim()
    $value = $match.Groups[2].Value.Trim()
    if (($value.StartsWith('"') -and $value.EndsWith('"')) -or
        ($value.StartsWith("'") -and $value.EndsWith("'"))) {
      $value = $value.Substring(1, $value.Length - 2)
    }
    $values[$key] = $value
  }
  return $values
}

function Get-EnvValue($values, $key, $defaultValue) {
  if ($values.ContainsKey($key) -and $values[$key]) {
    return $values[$key]
  }
  return $defaultValue
}

$dumpPath = $null
$previousPgPassword = $env:PGPASSWORD

try {
  $sourceEnvPath = Join-Path $projectRoot '.env'
  $targetEnvPath = Join-Path $projectRoot '.env.docker'
  if (-not (Test-Path -LiteralPath $sourceEnvPath)) {
    throw 'File .env sumber tidak ditemukan. File ini diperlukan untuk membaca koneksi PostgreSQL lokal.'
  }
  if (-not (Test-Path -LiteralPath $targetEnvPath)) {
    throw 'File .env.docker tidak ditemukan. Salin .env.docker.example lalu isi kredensial lokal terlebih dahulu.'
  }

  $source = Read-EnvFile $sourceEnvPath
  $target = Read-EnvFile $targetEnvPath
  $sourceHost = Get-EnvValue $source 'DB_HOST' 'localhost'
  $sourcePort = Get-EnvValue $source 'DB_PORT' '5432'
  $sourceUser = Get-EnvValue $source 'DB_USER' 'postgres'
  $sourcePassword = Get-EnvValue $source 'DB_PASSWORD' 'root'
  $sourceDatabase = Get-EnvValue $source 'DB_NAME' 'ews_db'
  $targetUser = Get-EnvValue $target 'DB_USER' 'ews'
  $targetDatabase = Get-EnvValue $target 'DB_NAME' 'ews_db'

  $pgDump = Get-Command pg_dump.exe -ErrorAction SilentlyContinue
  $pgDumpPath = if ($pgDump) { $pgDump.Source } else { 'C:\laragon\bin\postgresql\postgresql\bin\pg_dump.exe' }
  if (-not (Test-Path -LiteralPath $pgDumpPath)) {
    throw 'pg_dump.exe tidak ditemukan. Tambahkan PostgreSQL bin ke PATH atau sesuaikan pgDumpPath pada script.'
  }

  & docker compose --env-file .env.docker up -d db
  if ($LASTEXITCODE -ne 0) {
    throw 'Gagal menjalankan container PostgreSQL Docker.'
  }

  $ready = $false
  for ($attempt = 0; $attempt -lt 30; $attempt++) {
    & docker compose --env-file .env.docker exec -T db pg_isready -U $targetUser -d $targetDatabase *> $null
    if ($LASTEXITCODE -eq 0) {
      $ready = $true
      break
    }
    Start-Sleep -Seconds 2
  }
  if (-not $ready) {
    throw 'PostgreSQL Docker belum siap. Periksa log dengan docker compose --env-file .env.docker logs db.'
  }

  $tableCountOutput = & docker compose --env-file .env.docker exec -T db psql -U $targetUser -d $targetDatabase -At -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog', 'information_schema')"
  if ($LASTEXITCODE -ne 0) {
    throw 'Gagal memeriksa database Docker.'
  }
  $tableCount = [int](($tableCountOutput | Out-String).Trim())
  if ($tableCount -gt 0) {
    throw 'Database Docker sudah berisi tabel. Restore dibatalkan agar data yang ada tidak ditimpa.'
  }

  $dumpPath = Join-Path $env:TEMP ('ews-current-' + [guid]::NewGuid().ToString('N') + '.dump')
  $env:PGPASSWORD = $sourcePassword
  & $pgDumpPath --host $sourceHost --port $sourcePort --username $sourceUser --no-password --format=custom --no-acl --file $dumpPath $sourceDatabase
  if ($LASTEXITCODE -ne 0) {
    throw 'pg_dump gagal. Pastikan PostgreSQL lokal hidup dan nilai DB_* pada .env benar.'
  }
  $env:PGPASSWORD = $previousPgPassword

  & docker compose --env-file .env.docker cp $dumpPath db:/tmp/ews-current.dump
  if ($LASTEXITCODE -ne 0) {
    throw 'Gagal menyalin dump ke container PostgreSQL.'
  }
  & docker compose --env-file .env.docker exec -T db pg_restore -U $targetUser -d $targetDatabase --no-owner --no-acl /tmp/ews-current.dump
  if ($LASTEXITCODE -ne 0) {
    throw 'pg_restore gagal. Database Docker mungkin sudah berubah; periksa log sebelum mencoba lagi.'
  }
  & docker compose --env-file .env.docker exec -T db rm -f /tmp/ews-current.dump

  Write-Host "Database $sourceDatabase berhasil disalin ke PostgreSQL Docker ($targetDatabase)."
  Write-Host 'Dump sementara tidak disimpan di repository.'
}
finally {
  $env:PGPASSWORD = $previousPgPassword
  if ($dumpPath -and (Test-Path -LiteralPath $dumpPath)) {
    Remove-Item -LiteralPath $dumpPath -Force
  }
  Pop-Location
}
