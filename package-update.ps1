# PowerShell script to package the updated extension for Chrome Web Store resubmission

# Set variables
$version = "1.1.1"
$sourceDir = "."
$distDir = "./dist"
$zipFile = "./v_$version/api-sniffer-pro-v$version.zip"

# Create directories if they don't exist
if (-not (Test-Path -Path $distDir)) {
    New-Item -Path $distDir -ItemType Directory
}

if (-not (Test-Path -Path "./v_$version")) {
    New-Item -Path "./v_$version" -ItemType Directory
}

# Clean dist directory
Remove-Item -Path "$distDir/*" -Recurse -Force -ErrorAction SilentlyContinue

# Build the extension
Write-Host "Building extension..."
npm run build

# Update version in manifest if needed
$manifestPath = "$distDir/manifest.json"
$manifest = Get-Content -Path $manifestPath -Raw | ConvertFrom-Json
$manifest.version = $version
$manifest | ConvertTo-Json -Depth 10 | Set-Content -Path $manifestPath

# Create zip file
Write-Host "Creating zip file..."
Compress-Archive -Path "$distDir/*" -DestinationPath $zipFile -Force

Write-Host "Extension packaged successfully!"
Write-Host "Zip file created at: $zipFile"
Write-Host ""
Write-Host "Ready for Chrome Web Store submission!"
