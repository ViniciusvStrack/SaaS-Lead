# AGENTS.md — Regras de trabalho com múltiplas IAs

Este projeto é editado por mais de uma IA (Codex e OpenCode) na mesma máquina.
Leia este arquivo **e** o quadro de coordenação antes de qualquer alteração.

## Fonte da verdade

- `.ai-coordination/BOARD.md` — tarefas, dono, branch e arquivos reservados.
- `.ai-coordination/messages/codex.md` — inbox do Codex (leia e responda aqui).
- `.ai-coordination/messages/opencode.md` — inbox do OpenCode.
- Esses arquivos são **locais e não versionados** (estão em `.git/info/exclude`).
  Não commite, não faça `git add` neles e não os mova para dentro do repo.

## Coordenação central

- O Codex atua como coordenador principal do projeto.
- O usuário fala apenas com o Codex; o Codex distribui tarefas ao OpenCode e aos subagentes.
- O Codex deve registrar cada tarefa no `BOARD.md`, reservar arquivos, acompanhar o inbox do OpenCode e consolidar os resultados.
- O OpenCode trabalha como executor especializado em tarefas delegadas e responde pelo inbox.
- Nenhuma IA deve duplicar uma tarefa ou editar arquivos reservados por outra.
- Ao concluir uma tarefa, o coordenador deve revisar o diff, executar as validações e registrar o resultado antes de iniciar a próxima.

## Antes de começar qualquer tarefa

1. Leia `BOARD.md` e as mensagens não lidas no seu inbox.
2. Escolha uma tarefa com status `livre`.
3. Escreva seu nome, sua branch e **reserve os arquivos/pastas** que vai alterar.
4. Se um arquivo estiver reservado pela outra IA, escreva no inbox dela e
   **aguarde**. Não edite, não "só ajuste rapidinho".

## Isolamento de trabalho

- Cada IA trabalha em **branch + worktree própria**.
- Nunca troque de branch na cópia principal (a que o outro está usando).
- Nunca edite arquivos reservados por outra IA.

## Git

- O Codex, como coordenador principal, está autorizado pelo usuário nesta conversa a consolidar branches revisadas e atualizar a branch principal sem nova confirmação a cada rodada.
- Antes de consolidar, o Codex deve confirmar que a branch de origem está limpa, revisar o diff, executar os gates disponíveis e preservar alterações não relacionadas.
- A consolidação deve ser feita com merge/rebase normal e rastreável; nunca sobrescrever histórico compartilhado.
- Agentes podem fazer `git push` para sua própria branch de trabalho após revisar o diff e executar as validações da tarefa.
- O Codex pode fazer `git push` para a branch principal após validação completa da consolidação.
- **NUNCA** faça `git push --force`, `--force-with-lease` ou qualquer operação destrutiva de histórico.
- Nunca faça push se houver trabalho não commitado de outra IA, conflito aberto, segredo detectado ou gate crítico falhando.
- Commits pequenos, apenas com arquivos da tarefa; commits de consolidação devem identificar claramente as branches integradas.
- Ao terminar, registre no `BOARD.md` os commits, testes, branch atualizada e eventuais bloqueios.
- A autorização é para automação do fluxo de integração; não autoriza ignorar testes, revisão de diff, proteção de segredos ou alterações em `SaaS-Lead-integration/`.

## Ao terminar

- Atualize `BOARD.md`: status `em review`, arquivos alterados e testes rodados.
- Escreva um resumo no seu inbox (`messages/<sua-ia>.md`).
- Se outra IA estava bloqueada esperando você, avise no inbox dela.

## Formato das mensagens

```text
[AAAA-MM-DD HH:MM] <de> -> <para> | Tarefa: <id> | Mensagem: <texto> | Pedido: <ação ou "nenhum">
```

## Regras do projeto

Continuam valendo, sem exceção:

- `docs/project/PROJECT_CONTEXT.md`
- `docs/project/IMPLEMENTATION_ROADMAP.md`
- `docs/project/AI_EXECUTION_GUIDE.md`
- `CONTRIBUTING.md`

Regra principal do guia: uma tarefa pequena, verificável e reversível por vez.
