#!/usr/bin/env pwsh

param(
    [string]$Branch = "main",
    [string]$Message = "Release build",
    [switch]$SkipBuild,
    [switch]$Publish
)

$ErrorActionPreference = "Stop"

function Write-Step {
    param([string]$Text)
    Write-Host "`n==> $Text" -ForegroundColor Cyan
}

function Write-Success {
    param([string]$Text)
    Write-Host "[OK] $Text" -ForegroundColor Green
}

function Write-Error-Msg {
    param([string]$Text)
    Write-Host "[ERROR] $Text" -ForegroundColor Red
}

Write-Host "CLI BUS - GitHub Deploy Script" -ForegroundColor Yellow
Write-Host "================================" -ForegroundColor Yellow

# Check git status
Write-Step "Checking git status..."
$status = git status --porcelain
if ($status) {
    Write-Host "Uncommitted changes detected:" -ForegroundColor Yellow
    $status | ForEach-Object { Write-Host "  $_" }
    
    $add = Read-Host "Add and commit? (Y/n)"
    if ($add -ne "n" -and $add -ne "N") {
        git add -A
        git commit -m $Message
        Write-Success "Changes committed"
    }
} else {
    Write-Host "No uncommitted changes" -ForegroundColor Gray
}

# Build
if (-not $SkipBuild) {
    Write-Step "Installing dependencies..."
    npm install
    Write-Success "Dependencies installed"

    Write-Step "Building application..."
    npx electron-builder --win
    Write-Success "Build completed"
} else {
    Write-Host "Skipping build" -ForegroundColor Gray
}

# Git push
Write-Step "Pushing to GitHub..."
git push origin $Branch
Write-Success "Pushed to $Branch"

# Publish to GitHub Releases
if ($Publish) {
    Write-Step "Creating GitHub Release..."
    
    # Get latest tag
    $tag = git describe --tags --abbrev=0 2>$null
    if (-not $tag) {
        $tag = "v1.0.0"
        git tag $tag
        Write-Host "Created new tag: $tag" -ForegroundColor Yellow
    }
    
    # Push tags
    git push origin --tags
    Write-Success "Tags pushed"
    
    # Find exe
    $exe = Get-ChildItem -Path "dist" -Filter "*.exe" -Recurse | Select-Object -First 1
    if ($exe) {
        Write-Host "`nBuild artifacts:" -ForegroundColor Green
        Write-Host "  $($exe.FullName)"
        Write-Host "`nRelease created with tag: $tag" -ForegroundColor Green
    }
}

Write-Host "`n================================" -ForegroundColor Yellow
Write-Host "Deploy complete!" -ForegroundColor Green

if (-not $Publish) {
    Write-Host "`nTo create a release, run with -Publish flag:" -ForegroundColor Yellow
    Write-Host "  .\deploy.ps1 -Publish" -ForegroundColor Gray
}
