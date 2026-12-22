# Fila de automação do SaaS Lead

O executor processa um bloco por vez e para automaticamente quando um gate falha.
Nenhum bloco faz merge, push forçado ou altera `SaaS-Lead-integration/`.

## Fila

- [x] `F4-01` Motor de política e score — `8061add`
- [x] `F4-02` Relatório diário JARVIS — `22dee6a`
- [x] `F4-03` Tarefas prioritárias — `fe94b68`
- [x] `F4-04` Calendário tenant-safe — `f2132de`
- [x] `F4-05` Telefonia e comandos — `c0dd7e8`
- [ ] `F4-06` Confirmação de ações sensíveis
- [ ] `F4-07` Auditoria de decisões
- [ ] `F4-08` Integração dos serviços no runtime da API
- [ ] `F4-09` Smoke test completo API + web + worker
- [ ] `F4-10` Checklist de release e revisão final

## Contrato de cada ciclo

1. Ler `AGENTS.md`, `BOARD.md` e inboxes.
2. Reservar arquivos antes de editar.
3. Implementar uma unidade coesa.
4. Rodar testes direcionados, typecheck, lint e `git diff --check`.
5. Fazer commit pequeno e registrar o resultado.
6. Parar em erro; não repetir automaticamente a mesma falha.

## Limites de segurança

- Nunca usar `git add .`.
- Nunca fazer merge ou `push --force`.
- Nunca editar `SaaS-Lead-integration/`.
- Nunca editar arquivos reservados por outra IA.
- O executor não envia mensagens externas nem usa credenciais reais.
