# Runbook — Resposta a Incidentes

## Visão Geral

Este runbook descreve os procedimentos para responder a incidentes de segurança e operacionais no SaaS Lead.

## Níveis de Severidade

| Severidade | Descrição | Tempo de Resposta | Escalação |
|------------|-----------|-----------------|-----------|
| Crítico | Serviço indisponível, vazamento de dados, perda de dados | 15 min | Nível 3 (CTO) |
| Alto | Funcionalidade crítica indisponível, degradação severa | 30 min | Nível 2 (Líder Técnico) |
| Médio | Funcionalidade parcialmente afetada | 1 hora | Nível 1 (Suporte) |
| Baixo | Problema menor, não afeta usuários | 4 horas | Nível 1 (Suporte) |

## Incidentes Comuns

### 1. Serviço API Indisponível

**Sintomas**:
- Todas as requisições à API retornam erro 500 ou timeout
- Health check falha

**Diagnóstico**:
1. Verificar se o container está rodando: `docker ps | grep api`
2. Verificar logs do container: `docker logs <api-container>`
3. Verificar se o banco de dados está acessível: `psql -h <db-host> -U postgres -d saas_lead`
4. Verificar se o Redis está acessível: `redis-cli -h <redis-host> ping`

**Resolução**:
1. Reiniciar o container: `docker restart <api-container>`
2. Se o banco estiver fora do ar, restaurar do backup mais recente
3. Se for problema de código, fazer rollback para a versão anterior

### 2. Vazamento de Credenciais

**Sintomas**:
- Token de acesso exposto em repositório público
- Usuário relata acesso não autorizado

**Diagnóstico**:
1. Verificar logs de acesso para identificar quem usou o token vazado
2. Verificar logs de auditoria: `SELECT * FROM audit_logs WHERE actor_id = '<user-id>' ORDER BY occurred_at DESC;`
3. Verificar se houve acesso a dados sensíveis

**Resolução**:
1. Imediatamente revogar o token vazado
2. Gerar novo token e atualizar em todos os locais
3. Auditar todas as ações realizadas com o token vazado
4. Notificar usuários afetados se necessário

### 3. Webhook da Meta não é Processado

**Sintomas**:
- Mensagens não são entregues
- Status de entrega não é atualizado
- Webhook events não são persistidos

**Diagnóstico**:
1. Verificar se o endpoint está acessível externamente
2. Verificar logs do webhook: `SELECT * FROM webhook_events WHERE status != 'PROCESSED';`
3. Verificar se o `META_WEBHOOK_VERIFY_TOKEN` está correto
4. Verificar se a assinatura do webhook está sendo validada corretamente

**Resolução**:
1. Corrigir a configuração do webhook no dashboard da Meta
2. Reprocessar eventos pendentes manualmente
3. Implementar retry automático para webhooks falhados

### 4. Limite de Plano Atingido

**Sintomas**:
- Usuários não conseguem enviar mensagens
- Erro `LIMIT_EXCEEDED` ao tentar enviar

**Diagnóstico**:
1. Verificar uso atual: `GET /subscriptions/usage`
2. Verificar limites do plano: `GET /subscriptions/current`
3. Verificar se o plano está ativo

**Resolução**:
1. Fazer upgrade do plano da organização
2. Ou aguardar renovação do ciclo de cobrança
3. Notificar o usuário sobre o limite atingido

### 5. Erro de Autenticação

**Sintomas**:
- Usuários não conseguem fazer login
- Sessões expiram prematuramente

**Diagnóstico**:
1. Verificar se o `META_APP_SECRET` está correto
2. Verificar se as sessões estão sendo criadas corretamente
3. Verificar se o Redis está armazenando sessões corretamente

**Resolução**:
1. Corrigir configuração de segredos
2. Invalidar sessões problemáticas
3. Reautenticar usuários afetados

## Contatos de Emergência

| Função | Nome | Contato |
|--------|------|---------|
| CTO | — | — |
| Líder Técnico | — | — |
| Suporte | — | — |
| Suporte ao Cliente | — | — |

## Pós-Incidente

Após resolver um incidente:

1. Criar um relatório de incidente (post-mortem)
2. Documentar causa raiz e ações corretivas
3. Atualizar este runbook se necessário
4. Implementar melhorias para evitar recorrência
5. Notificar partes afetadas se necessário

## Checklist de Resposta

- [ ] Identificar a gravidade do incidente
- [ ] Notificar as partes envolvidas
- [ ] Investigar a causa raiz
- [ ] Implementar correção temporária (se necessário)
- [ ] Implementar correção permanente
- [ ] Verificar se o serviço está funcionando
- [ ] Documentar o incidente
- [ ] Atualizar runbooks se necessário
