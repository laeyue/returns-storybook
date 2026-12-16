param([switch]$Watch)

$ErrorActionPreference = 'Stop'
$esbuild = Join-Path $PSScriptRoot 'node_modules/.bin/esbuild.cmd'

function Invoke-Esbuild {
    & $esbuild @args
    if ($LASTEXITCODE -ne 0) {
        throw "esbuild failed with exit code $LASTEXITCODE."
    }
}

function Build-Storybook {
    New-Item -ItemType Directory -Force -Path 'dist/assets' | Out-Null
    Invoke-Esbuild src/main.js --bundle --format=iife --minify --platform=browser --target=es2018 --loader:.jpg=dataurl --loader:.png=dataurl --loader:.webp=dataurl --loader:.glb=binary --outfile=dist/assets/app.js
    Invoke-Esbuild src/styles/main.css --bundle --minify --outfile=dist/assets/main.css
    Copy-Item -LiteralPath 'public/index.html' -Destination 'dist/index.html' -Force
}

function Get-InputSnapshot {
    $inputDirectories = @('src', 'public')
    return (Get-ChildItem -LiteralPath $inputDirectories -File -Recurse -Force |
        Sort-Object FullName |
        ForEach-Object { "$($_.FullName)|$($_.Length)|$($_.LastWriteTimeUtc.Ticks)" }) -join "`n"
}

Push-Location -LiteralPath $PSScriptRoot
try {
    if (!(Test-Path -LiteralPath $esbuild -PathType Leaf)) {
        throw 'Local esbuild is missing. Run npm install first.'
    }
    if ($Watch) {
        $snapshot = Get-InputSnapshot
    }
    Build-Storybook

    if ($Watch) {
        Write-Host 'Watching src and public. Press Ctrl+C to stop.'
        while ($true) {
            Start-Sleep -Milliseconds 400
            $nextSnapshot = Get-InputSnapshot
            if ($nextSnapshot -cne $snapshot) {
                $snapshot = $nextSnapshot
                try {
                    Build-Storybook
                }
                catch {
                    Write-Warning $_.Exception.Message
                }
            }
        }
    }
}
finally {
    Pop-Location
}
