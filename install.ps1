# Подключает каждый скилл из папки skills\ к Claude Code как личный скилл
# через ссылку (junction): правки в репозитории сразу видны в Claude Code.
# Запуск: powershell -ExecutionPolicy Bypass -File install.ps1
$repo = Split-Path -Parent $MyInvocation.MyCommand.Path
$target = Join-Path $env:USERPROFILE ".claude\skills"
New-Item -ItemType Directory -Force $target | Out-Null
Get-ChildItem (Join-Path $repo "skills") -Directory | ForEach-Object {
  $link = Join-Path $target $_.Name
  if (Test-Path $link) {
    $item = Get-Item $link -Force
    if ($item.LinkType -eq "Junction") { Write-Host "уже подключён: $($_.Name)"; return }
    Write-Warning "пропущен $($_.Name): $link уже существует и это не ссылка"; return
  }
  New-Item -ItemType Junction -Path $link -Target $_.FullName | Out-Null
  Write-Host "подключён: $($_.Name) -> $($_.FullName)"
}
