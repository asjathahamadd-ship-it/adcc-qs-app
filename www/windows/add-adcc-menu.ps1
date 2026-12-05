# ADCC QS Register - adds "Upload to ADCC QS Register" to the Windows right-click menu
# Run once AFTER installing the app from Edge or Chrome (address bar -> Install app).
$ErrorActionPreference = 'Stop'
Write-Host ""
Write-Host "  ADCC QS Register - right-click menu setup" -ForegroundColor Yellow
Write-Host ""
$roots = @("$env:APPDATA\Microsoft\Windows\Start Menu\Programs", "$env:ProgramData\Microsoft\Windows\Start Menu\Programs", "$env:USERPROFILE\Desktop", "$env:PUBLIC\Desktop")
$lnk = Get-ChildItem -Path $roots -Recurse -Filter "*.lnk" -ErrorAction SilentlyContinue | Where-Object { $_.BaseName -like "ADCC QS*" } | Select-Object -First 1
if (-not $lnk) {
  Write-Host "  The ADCC QS Register app is not installed on this laptop yet." -ForegroundColor Red
  Write-Host "  Open https://asjathahamadd-ship-it.github.io/adcc-qs-app/ in Edge or Chrome,"
  Write-Host "  click the 'Install app' icon in the address bar, then run this again."
  Read-Host "  Press Enter to close"; exit 1
}
$sh = New-Object -ComObject WScript.Shell
$s = $sh.CreateShortcut($lnk.FullName)
if ($s.Arguments -notmatch '--app-id=') {
  Write-Host "  Found a shortcut, but it is not the installed app. Install the app from Edge/Chrome first." -ForegroundColor Red
  Read-Host "  Press Enter to close"; exit 1
}
$key = 'HKCU:\Software\Classes\*\shell\ADCCQSRegister'
New-Item -Path 'HKCU:\Software\Classes\*\shell' -Force -ErrorAction SilentlyContinue | Out-Null
New-Item -LiteralPath $key -Force | Out-Null
Set-ItemProperty -LiteralPath $key -Name '(default)' -Value 'Upload to ADCC QS Register'
Set-ItemProperty -LiteralPath $key -Name 'Icon' -Value $s.IconLocation
Set-ItemProperty -LiteralPath $key -Name 'MultiSelectModel' -Value 'Player'
New-Item -LiteralPath "$key\command" -Force | Out-Null
$cmd = '"' + $s.TargetPath + '" ' + $s.Arguments + ' "%1"'
Set-ItemProperty -LiteralPath "$key\command" -Name '(default)' -Value $cmd
Write-Host "  Done!  Right-click any PDF, photo, video, Excel or Word file" -ForegroundColor Green
Write-Host "  and choose 'Upload to ADCC QS Register'."
Write-Host "  (Windows 11: it is under 'Show more options'.)"
Write-Host ""
Read-Host "  Press Enter to close"
