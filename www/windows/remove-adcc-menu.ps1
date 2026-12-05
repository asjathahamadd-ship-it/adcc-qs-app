# Removes "Upload to ADCC QS Register" from the right-click menu
Remove-Item -LiteralPath 'HKCU:\Software\Classes\*\shell\ADCCQSRegister' -Recurse -Force -ErrorAction SilentlyContinue
Write-Host "  Removed. The right-click menu item is gone." -ForegroundColor Green
Read-Host "  Press Enter to close"
