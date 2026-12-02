# This test creates a competing file association on a disposable GitHub Windows runner.
param([ValidateSet('Prepare','Installed','Removed')][string]$Stage,[string]$InstallDir)
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_OS -ne 'Windows') { throw 'This check requires a disposable Windows runner' }
$classes = 'HKCU:\Software\Classes'
$types = @{ ter='LiterStudio.Script'; terproj='LiterStudio.Project'; teraddon='LiterStudio.Addon' }
function Read-Default([string]$Key) {
  if (Test-Path -LiteralPath $Key) { return (Get-Item -LiteralPath $Key).GetValue('') }
}
if ($Stage -eq 'Prepare') {
  $key = Join-Path $classes '.ter'
  if (Read-Default $key) { throw 'Expected an unused test extension' }
  New-Item -Path $key -Force | Out-Null
  Set-Item -LiteralPath $key -Value 'Liter.Test.Preexisting'
  $other = New-Item -Path (Join-Path $key 'OpenWithProgids') -Force
  New-ItemProperty -LiteralPath $other.PSPath -Name 'Liter.Test.OtherEditor' -Value '' | Out-Null
  return
}
if ((Read-Default (Join-Path $classes '.ter')) -ne 'Liter.Test.Preexisting') { throw 'Preexisting file handler changed' }
if ((Get-Item -LiteralPath (Join-Path $classes '.ter\OpenWithProgids')).GetValueNames() -notcontains 'Liter.Test.OtherEditor') { throw 'Other application removed from Open With' }
foreach ($ext in $types.Keys) {
  $id = $types[$ext]
  $entry = Join-Path $classes $id
  $extension = Join-Path $classes ".$ext"
  $list = Join-Path $extension 'OpenWithProgids'
  if ($Stage -eq 'Removed') {
    if (Test-Path -LiteralPath $entry) { throw "Left registered handler for $ext" }
    if ((Test-Path -LiteralPath $list) -and (Get-Item -LiteralPath $list).GetValueNames() -contains $id) { throw "Left OpenWith entry for $ext" }
    if ((Read-Default $extension) -eq $id) { throw "Left default for $ext" }
    continue
  }
  $expected = '"' + (Join-Path $InstallDir 'Liter Studio.exe') + '" "%1"'
  if ((Read-Default (Join-Path $entry 'shell\open\command')) -ne $expected) { throw "Incorrect open command for $ext" }
  $icon = Join-Path $InstallDir "resources\file-icons\$ext.ico"
  if ((Read-Default (Join-Path $entry 'DefaultIcon')) -ne ('"'+$icon+'",0')) { throw "Incorrect Explorer icon for $ext" }
  if ((Get-FileHash -LiteralPath $icon).Hash -ne (Get-FileHash -LiteralPath "build/file-icons/$ext.ico").Hash) { throw "Changed icon for $ext" }
  if ((Get-Item -LiteralPath $list).GetValueNames() -notcontains $id) { throw "Missing OpenWith for $ext" }
  if ($ext -ne 'ter' -and (Read-Default $extension) -ne $id) { throw "Missing default for $ext" }
}
