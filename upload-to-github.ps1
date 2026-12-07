# Выгрузка проекта на GitHub одним запуском. Запускайте через upload-to-github.bat
Set-Location $PSScriptRoot

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  Write-Host "Git не установлен. Скачайте: https://git-scm.com/download/win , установите и запустите скрипт снова." -ForegroundColor Red
  Read-Host "Нажмите Enter"; exit 1
}

Write-Host ""
Write-Host "1) Создайте на github.com ПУСТОЙ репозиторий (New repository, без README и .gitignore)."
Write-Host "2) Скопируйте его ссылку, например https://github.com/ivan/wardrobe-os-api.git"
Write-Host ""
$url = Read-Host "Вставьте ссылку на репозиторий"
if ($url -notmatch '^https://github\.com/.+/.+') {
  Write-Host "Ссылка должна начинаться с https://github.com/" -ForegroundColor Red
  Read-Host "Нажмите Enter"; exit 1
}

if (-not (Test-Path .git)) { git init | Out-Null }

if (-not (git config user.name))  { $n = Read-Host "Ваше имя (для коммита)";   git config user.name  $n }
if (-not (git config user.email)) { $m = Read-Host "Ваша почта (для коммита)"; git config user.email $m }

git add .

# защита: секреты и тяжёлые папки не должны попасть в репозиторий
$bad = git ls-files | Where-Object { $_ -match '^(\.env$|node_modules/|\.pgdata/)' }
if ($bad) {
  Write-Host "ОСТАНОВЛЕНО: в коммит попали запрещённые файлы:" -ForegroundColor Red
  $bad
  Read-Host "Нажмите Enter"; exit 1
}

git commit -m "WARDROBE OS: REST API и фронтенд" | Out-Null
git branch -M main
if (git remote | Select-String -SimpleMatch "origin") { git remote remove origin }
git remote add origin $url

Write-Host "Отправляю на GitHub (может открыться окно входа в браузере)..."
git push -u origin main
if ($LASTEXITCODE -eq 0) {
  Write-Host ""
  Write-Host "Готово! Репозиторий: $($url -replace '\.git$','')" -ForegroundColor Green
} else {
  Write-Host "Не удалось отправить. Проверьте ссылку и что репозиторий пустой. Если просит пароль — используйте Personal Access Token." -ForegroundColor Red
}
Read-Host "Нажмите Enter для выхода"
