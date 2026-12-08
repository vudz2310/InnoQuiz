$graphifyPython = Join-Path $PSScriptRoot '../tools/graphify-venv/Scripts/python.exe'
if (-not (Test-Path -LiteralPath $graphifyPython)) {
    throw 'Graphify runtime missing. Follow .agents/README.md to restore it.'
}
& $graphifyPython -m graphify @args
exit $LASTEXITCODE
