param([string]$LicenseKey)
# Test License Validation Script (PowerShell)
# This script tests the license validation API

$API_URL = "https://us-central1-fournotfouraaps.cloudfunctions.net/api"
# Usage: .\test-license.ps1 -LicenseKey <key>   (or set $env:LICENSE_KEY)
$LICENSE_KEY = if ($LicenseKey) { $LicenseKey } elseif ($env:LICENSE_KEY) { $env:LICENSE_KEY } else { "404APP-00000000-000000" }

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Testing API Sniffer License Validation" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

# Test 1: Health Check
Write-Host "Test 1: Health Check" -ForegroundColor Yellow
Write-Host "---------------------" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$API_URL/health" -Method Get
    $response | ConvertTo-Json
} catch {
    Write-Host "Error: $_" -ForegroundColor Red
}
Write-Host ""

# Test 2: Validate License
Write-Host "Test 2: Validate License" -ForegroundColor Yellow
Write-Host "------------------------" -ForegroundColor Yellow
Write-Host "License Key: $LICENSE_KEY"
try {
    $body = @{
        key = $LICENSE_KEY
        extensionVersion = "1.0.0"
    } | ConvertTo-Json

    $response = Invoke-RestMethod -Uri "$API_URL/license/validate" -Method Post -Body $body -ContentType "application/json"
    $response | ConvertTo-Json
} catch {
    Write-Host "Error: $_" -ForegroundColor Red
}
Write-Host ""

# Test 3: Validate Invalid License
Write-Host "Test 3: Validate Invalid License" -ForegroundColor Yellow
Write-Host "---------------------------------" -ForegroundColor Yellow
try {
    $body = @{
        key = "INVALID-KEY-0000-0000"
        extensionVersion = "1.0.0"
    } | ConvertTo-Json

    $response = Invoke-RestMethod -Uri "$API_URL/license/validate" -Method Post -Body $body -ContentType "application/json"
    $response | ConvertTo-Json
} catch {
    Write-Host "Error: $_" -ForegroundColor Red
}
Write-Host ""

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Tests Complete" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
