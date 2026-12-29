param(
    [string]$LocalSource,
    [string]$WebView2Package
)

$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$framework = Join-Path $env:windir 'Microsoft.NET\Framework64\v4.0.30319'
$compiler = Join-Path $framework 'csc.exe'
$speechAssembly = Join-Path $framework 'WPF\System.Speech.dll'
if (!(Test-Path -LiteralPath $compiler) -or !(Test-Path -LiteralPath $speechAssembly)) {
    throw 'This build requires Windows x64 with .NET Framework.'
}

$usingLocalSource = [bool]$LocalSource
if ($usingLocalSource) {
    $LocalSource = (Resolve-Path -LiteralPath $LocalSource).Path
    $assets = @('web\bank.js', 'web\avatar.png', 'app.ico') +
        (1..22 | ForEach-Object { "audio\$_.mp3" })
    foreach ($asset in $assets) {
        if (!(Test-Path -LiteralPath (Join-Path $LocalSource $asset) -PathType Leaf)) {
            throw "The local installation is missing $asset."
        }
    }
}

$version = '1.0.2903.40'
$cache = Join-Path $project '.cache'
New-Item -ItemType Directory -Path $cache -Force | Out-Null
$filename = "microsoft.web.webview2.$version.nupkg"
$archive = Join-Path $cache "$filename.zip"
if ($WebView2Package) {
    Copy-Item -LiteralPath $WebView2Package -Destination $archive -Force
} elseif (!(Test-Path -LiteralPath $archive)) {
    $uri = "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/$filename"
    Invoke-WebRequest -UseBasicParsing -Uri $uri -OutFile "$archive.download"
    Move-Item -LiteralPath "$archive.download" -Destination $archive -Force
}
$sdk = Join-Path $cache "webview2-$version"
Expand-Archive -LiteralPath $archive -DestinationPath $sdk -Force
$core = Join-Path $sdk 'lib\net462\Microsoft.Web.WebView2.Core.dll'
$winForms = Join-Path $sdk 'lib\net462\Microsoft.Web.WebView2.WinForms.dll'
$loader = Join-Path $sdk 'runtimes\win-x64\native\WebView2Loader.dll'

$variant = if ($usingLocalSource) { 'local' } else { 'demo' }
$output = Join-Path $project "dist\$variant"
$web = Join-Path $output 'web'
New-Item -ItemType Directory -Path $web -Force | Out-Null
Copy-Item -Path (Join-Path $project 'web\*') -Destination $web -Force
Copy-Item -LiteralPath $core, $winForms, $loader -Destination $output -Force
Copy-Item -LiteralPath (Join-Path $sdk 'LICENSE.txt') -Destination (Join-Path $output 'WebView2-LICENSE.txt') -Force
Copy-Item -LiteralPath (Join-Path $sdk 'NOTICE.txt') -Destination (Join-Path $output 'WebView2-NOTICE.txt') -Force

$exe = Join-Path $output 'IELTSDictation.exe'
$options = @('/nologo', '/codepage:65001', '/target:winexe', '/platform:x64', '/optimize+', "/out:$exe",
    "/reference:$core", "/reference:$winForms", "/reference:$speechAssembly")
if ($usingLocalSource) {
    $options += "/win32icon:$(Join-Path $LocalSource 'app.ico')"
    Copy-Item -LiteralPath (Join-Path $LocalSource 'web\bank.js'), (Join-Path $LocalSource 'web\avatar.png') -Destination $web -Force
    $audio = Join-Path $output 'audio'
    New-Item -ItemType Directory -Path $audio -Force | Out-Null
    foreach ($chapter in 1..22) {
        Copy-Item -LiteralPath (Join-Path $LocalSource "audio\$chapter.mp3") -Destination $audio -Force
    }
    $index = Join-Path $web 'index.html'
    $html = [IO.File]::ReadAllText($index).Replace('<span class="brandMark" aria-hidden="true">Aa</span>', '<img src="avatar.png" alt="">')
    [IO.File]::WriteAllText($index, $html)
}

& $compiler @options (Join-Path $project 'src\Main.cs')
if ($LASTEXITCODE -ne 0) { throw "Compilation failed with exit code $LASTEXITCODE." }
Write-Host $exe
