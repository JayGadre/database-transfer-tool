# Database Transfer Agent Build Script
# Builds the agent for multiple platforms and creates distribution packages

param(
    [string]$Version = "1.0.0",
    [string]$OutputDir = "..\backend\downloads\agents"
)

$ErrorActionPreference = "Stop"

# Ensure we are in the script's directory
Set-Location $PSScriptRoot

Write-Host "Building Agent Version: $Version"

# Build timestamp
$BuildTime = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
$GitCommit = "unknown"

# Create output directory
$VersionDir = Join-Path $OutputDir "v$Version"
if (!(Test-Path $VersionDir)) {
    New-Item -ItemType Directory -Force -Path $VersionDir | Out-Null
}

Write-Host "Output directory: $VersionDir"

# Build configurations
$builds = @(
    @{ OS = "windows"; Arch = "amd64"; Name = "agent-windows-amd64.exe" },
    @{ OS = "linux"; Arch = "amd64"; Name = "agent-linux-amd64" },
    @{ OS = "darwin"; Arch = "amd64"; Name = "agent-darwin-amd64" },
    @{ OS = "darwin"; Arch = "arm64"; Name = "agent-darwin-arm64" }
)

# Build flags
$ldflags = "-X agents/internal/version.BuildTime=$BuildTime -X agents/internal/version.GitCommit=$GitCommit -s -w"

$buildResults = @()

foreach ($build in $builds) {
    $platform = $build.OS + "/" + $build.Arch
    $outputPath = Join-Path $VersionDir $build.Name
    
    Write-Host "Building for $platform..."
    
    $env:GOOS = $build.OS
    $env:GOARCH = $build.Arch
    $env:CGO_ENABLED = "0"
    
    try {
        go build -ldflags $ldflags -o $outputPath .
        
        if ($LASTEXITCODE -eq 0) {
            $fileInfo = Get-Item $outputPath
            $fileSize = $fileInfo.Length
            
            Write-Host "  Success"
            
            # Generate SHA256 checksum
            $hashObj = Get-FileHash -Path $outputPath -Algorithm SHA256
            $hash = $hashObj.Hash
            
            $hashFile = $outputPath + ".sha256"
            $hashContent = $hash + "  " + $build.Name
            Set-Content -Path $hashFile -Value $hashContent
            
            $buildResults += @{
                Platform = $platform
                Name = $build.Name
                Size = $fileSize
                SHA256 = $hash
                Success = $true
            }
        } else {
            Write-Host "  Failed"
        }
    } catch {
        Write-Host "  Error: $_"
    }
}

# Create metadata.json
$platformsList = @()
foreach ($result in $buildResults) {
    if ($result.Success) {
        $platformsList += @{
            name = $result.Platform
            filename = $result.Name
            size = $result.Size
            sha256 = $result.SHA256
        }
    }
}

$metadata = @{
    version = $Version
    build_time = $BuildTime
    git_commit = $GitCommit
    platforms = $platformsList
}

$metadataJson = $metadata | ConvertTo-Json -Depth 10
$metadataPath = Join-Path $VersionDir "metadata.json"
Set-Content -Path $metadataPath -Value $metadataJson

Write-Host "Created metadata.json"

# Create latest.json
$platformNames = @()
foreach ($p in $platformsList) {
    $platformNames += $p.name
}

$latestInfo = @{
    version = $Version
    build_time = $BuildTime
    download_url_template = "/api/v1/downloads/agent/$Version/{platform}"
    platforms = $platformNames
}

$latestJson = $latestInfo | ConvertTo-Json -Depth 10
$latestPath = Join-Path $OutputDir "latest.json"
Set-Content -Path $latestPath -Value $latestJson

Write-Host "Updated latest.json"
Write-Host "Done."
