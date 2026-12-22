param(
  [switch]$VerifyOnly,
  [switch]$CommitChecks
)

$ErrorActionPreference = "Stop"
$repo = (Get-Location).Path
$queue = Join-Path $repo "docs/project/AUTOMATION_QUEUE.md"
if (-not (Test-Path $queue)) { throw "Fila de automação ausente: $queue" }

$status = git status --short
# Este diretório pode existir como alteração local pré-existente; ele é ignorado,
# mas continua fora de qualquer comando de staging do executor.
if ($status -match "^ UU |^AA |^DD |^AU |^UA ") { throw "Parada segura: existem conflitos Git não resolvidos." }

Write-Host "Fila: $queue"
Write-Host "Branch: $(git branch --show-current)"
Write-Host "Próximas tarefas pendentes:"
Select-String -Path $queue -Pattern "^- \[ \]" | Select-Object -First 3 | ForEach-Object { Write-Host $_.Line }

if ($VerifyOnly) { exit 0 }

Write-Host "Executando gates locais..."
pnpm --filter @saas-lead/api typecheck
pnpm --filter @saas-lead/api lint
pnpm --filter @saas-lead/worker typecheck
pnpm --filter @saas-lead/worker lint
git diff --check

if ($CommitChecks) {
  if (-not (git diff --quiet)) { throw "Há alterações não commitadas; o executor não fará staging amplo." }
  Write-Host "Gates passaram. Nenhuma alteração para commitar."
}

Write-Host "Ciclo concluído: revise o diff e execute a próxima implementação."
