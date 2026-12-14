# Owner-run wrapper: hidden PowerShell input, same one-attempt Node probe.
$probeKeySecure = Read-Host "Open-Meteo API-lykill" -AsSecureString
$probeKeyAgainSecure = Read-Host "Stadfestu lykilinn" -AsSecureString
$probePreviousKey = [Environment]::GetEnvironmentVariable("OPEN_METEO_API_KEY", "Process")
try {
    $probeKeyText = [System.Net.NetworkCredential]::new("", $probeKeySecure).Password
    $probeKeyAgainText = [System.Net.NetworkCredential]::new("", $probeKeyAgainSecure).Password
    if ([string]::IsNullOrWhiteSpace($probeKeyText) -or $probeKeyText -cne $probeKeyAgainText) {
        Write-Host "Lyklar passa ekki eda eru tomir. Ekkert kall sent."
        return
    }
    [Environment]::SetEnvironmentVariable("OPEN_METEO_API_KEY", $probeKeyText, "Process")
    Write-Host "Keyri eina heimilada tilraun (hamark 30 sek.)."
    & node (Join-Path $PSScriptRoot "fb07-probe.mjs") --live
} finally {
    [Environment]::SetEnvironmentVariable("OPEN_METEO_API_KEY", $probePreviousKey, "Process")
    Remove-Variable probeKeyText, probeKeyAgainText -ErrorAction SilentlyContinue
    $probeKeySecure.Dispose()
    $probeKeyAgainSecure.Dispose()
    Remove-Variable probePreviousKey, probeKeySecure, probeKeyAgainSecure -ErrorAction SilentlyContinue
}
