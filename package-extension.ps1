# Package API Sniffer Pro for Chrome Web Store
# This script creates a ZIP file ready for submission

Write-Host "📦 Packaging API Sniffer Pro for Chrome Web Store..." -ForegroundColor Green
Write-Host ""

# Get version from manifest.json
$manifest = Get-Content "manifest.json" | ConvertFrom-Json
$version = $manifest.version
Write-Host "Version: $version" -ForegroundColor Cyan

# Create package directory name
$packageName = "api-sniffer-pro-v$version"
$packagePath = ".\$packageName"
$zipName = "$packageName.zip"

# Remove old package if exists
if (Test-Path $packagePath) {
    Write-Host "Removing old package directory..." -ForegroundColor Yellow
    Remove-Item $packagePath -Recurse -Force
}

if (Test-Path $zipName) {
    Write-Host "Removing old ZIP file..." -ForegroundColor Yellow
    Remove-Item $zipName -Force
}

# Create package directory
Write-Host "Creating package directory..." -ForegroundColor Cyan
New-Item -ItemType Directory -Path $packagePath | Out-Null

# Copy required files
Write-Host "Copying files..." -ForegroundColor Cyan

# Copy manifest.json
Copy-Item "manifest.json" $packagePath

# Copy dist folder
Copy-Item "dist" $packagePath -Recurse

# Copy icons folder if exists
if (Test-Path "icons") {
    Copy-Item "icons" $packagePath -Recurse
}

# Copy README
if (Test-Path "README.md") {
    Copy-Item "README.md" $packagePath
}

# Create ZIP file
Write-Host "Creating ZIP file..." -ForegroundColor Cyan
Compress-Archive -Path "$packagePath\*" -DestinationPath $zipName -Force

# Get ZIP file size
$zipSize = (Get-Item $zipName).Length / 1MB
$zipSizeFormatted = "{0:N2}" -f $zipSize

Write-Host ""
Write-Host "✅ Package created successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "📄 Package Details:" -ForegroundColor Cyan
Write-Host "   Name: $zipName"
Write-Host "   Size: $zipSizeFormatted MB"
Write-Host "   Location: $(Get-Location)\$zipName"
Write-Host ""
Write-Host "📋 Next Steps:" -ForegroundColor Yellow
Write-Host "   1. Test the extension by loading the ZIP in Chrome"
Write-Host "   2. Go to chrome://extensions/"
Write-Host "   3. Enable 'Developer mode'"
Write-Host "   4. Click 'Load unpacked' and select the '$packageName' folder"
Write-Host "   5. Test all features"
Write-Host "   6. Upload '$zipName' to Chrome Web Store"
Write-Host ""
Write-Host "🌐 Chrome Web Store Developer Dashboard:" -ForegroundColor Cyan
Write-Host "   https://chrome.google.com/webstore/devconsole"
Write-Host ""

# Clean up package directory (optional)
$cleanup = Read-Host "Do you want to remove the package directory? (Y/N)"
if ($cleanup -eq "Y" -or $cleanup -eq "y") {
    Remove-Item $packagePath -Recurse -Force
    Write-Host "✅ Package directory removed" -ForegroundColor Green
}

Write-Host ""
Write-Host "🚀 Ready for submission!" -ForegroundColor Green
