# S10-T005 — recuperação do serviço gratuito e ampliação dos testes

Pedido2026-11-30: «corrija e faca mais», depois da aceitação parcial do navegador. Codex continua sozinho na branch fix/study-provider-recovery; autorização de correções/testes/documentação/commit/push normal e integração na main mantém-se. Sem agy, dependências novas, serviço pago ou alterações de dados pessoais.

## Diagnóstico e plano antes de código

GET autenticado de metadados da chave às13:15:40UTC:200,2/50pedidos gratuitos usados,48disponíveis, usage/usage_daily0; sem inferência. Não comprova a origem específica dos429anteriores. As duas primeiras consultas de instrumentação terminaram após o GET por usar response.status() em vez da propriedade status; isso foi corrigido no script diagnóstico, sem alterar a aplicação nem alegar falha do fornecedor.

O adapter atual descarta corpo/cabeçalhos dos erros e transforma402/429em uma mesma indicação de quota. A documentação primária distingue limites da plataforma/capacidade do fornecedor e permite Retry-After em429/503. Primeiro guardar diagnóstico sanitizado de uma tentativa real, sem publicar mensagens/cabeçalhos/IDs privados. Depois corrigir classificação e espera explícita conforme os metadados demonstrados, conservando modelo fixo, validações, preços máximos0 e ausência de retry/fallback automático. Não prometer resolver capacidade externa apenas com tratamento de erro.

Fontes consultadas nesta execução: [limites](https://openrouter.ai/docs/api_reference/limits), [erros e Retry-After](https://openrouter.ai/docs/api_reference/errors-and-debugging), [endpoint do modelo fixo](https://openrouter.ai/api/v1/models/baidu/ernie-5.5-flash-preview:free/endpoints). Escolher por metadados estruturados, não por copiar a mensagem livre do fornecedor para o utilizador. Não trocar de modelo sem decisão/avaliação própria.

Critérios: erros públicos e detalhes internos limitados a enums/inteiros/cabeçalhos seguros; nenhuma credencial ou raw upstream no frontend/log; respeitar Retry-After quando fornecido sem inferência automática; fonte histórica e versões intactas após recusa; autenticação preservada. Testes escritos/executados antes da implementação devem demonstrar a diferença funcional. Regressões HTTP/PG reais, estática, cobertura, navegador e documentação serão registadas separadamente, sem reutilizar PASS de fontes alteradas.

Até seis pedidos externos exclusivamente gratuitos nesta retoma, contabilizando diagnóstico e aceitação: diagnóstico GEN1:1; GEN1:1 após correção; criação JUD; revisão JUD; NUM completo; pergunta/revisão semântica adicional se necessária. Cada tentativa explicitamente registada, sem repetição automática. Se houver Retry-After, esperar o prazo antes de nova tentativa autorizada; não elevar quotas, comprar créditos ou cortar capítulos para obter PASS. Suites determinísticas não consomem esse orçamento.

Ampliar também a regressão/cobertura global frontend e os testes de erros, segurança e persistência do backend conforme o impacto real. Mutação é um gate separado; não declarar DONE sem resultado atual. Testes de navegador usam Chrome existente, API/Vite próprios e biblia_test/biblia_test conferido antes das migrações/preparação. Preservar5173/3000 e os serviços alheios.

## Contrato concreto de recuperação

Uma tentativa diagnóstica GEN1:1 com o código anterior passou200/custo0; indisponibilidade não é constante e não há novo429bruto que permita atribuir retroativamente a causa dos anteriores. A correção é preventiva e verificável contra o contrato documentado, sem alegar aumento de capacidade externa.

-429com metadata.provider_code/provider_name válidos e sem cabeçalho de limite da plataforma significa indisponibilidade do fornecedor:503/`STUDY_PROVIDER_BUSY`, mensagem pública estática «O fornecedor gratuito está temporariamente ocupado. Aguarda e tenta novamente; não será usado um modelo pago.». Outros429/402conservam429/`STUDY_FREE_QUOTA` e a mensagem atual.503do fornecedor usa a indicação de ocupado. Autenticação local mantém-se;401/403upstream continuam setup503, não invalidam a sessão.
- Retry-After é convertido para segundos inteiros1–86400, aceitando delta numérico ou data HTTP futura válida. Valores inválidos/excessivos não são copiados. Só esse inteiro seguro pode atravessar o header HTTP público; nenhum raw/provider_name/provider_code é enviado ou registado pela aplicação.
- Um Retry-After válido em429/503cria espera na instância do adapter. Nova ação explícita antes do prazo falha localmente com o mesmo tipo de erro e segundos restantes, sem GET de catálogo nem POST. Passado o prazo, somente uma nova ação explícita pode fazer chamada. O factory configurado reutiliza essa instância enquanto os bytes da chave forem iguais, relendo a chave a cada operação; rotação legítima cria outra instância. Não há sleeps, fila, retry ou fallback automático. Estado é por processo API, não uma garantia distribuída de quota.
- Reconhecer erro normalizado no corpo de uma resposta200, inclusive no primeiro choice, antes de aceitar conteúdo parcial. Sem persistir uma resposta interrompida.
- Casos de uso conservam a classificação/espera nas três operações (passagem, livro, pergunta). OpenAPI e contratos documentam503novo e header opcional. O cliente frontend pode mostrar o número de segundos validados junto à mensagem já existente, sem acrescentar pagamentos ou retries.

RED/GREEN deve cobrir fornecedor vs plataforma, espera sem novas chamadas, expiração explícita, chave igual/alterada, HTTP200com erro, limites de header/body e ausência de segredos. HTTP/PG real deve comprovar status/Retry-After/sessão/documento inalterado. A cobertura global frontend iniciada antes destas alterações tem fonte anterior identificada; só uma medição posterior aprova o cliente modificado.

Verificação adicional: perfil Stryker diagnóstico instrumenta integralmente o novo helper retry-after.ts com os operadores/checker TypeScript já existentes, sem cache incremental, e os30contratos HTTP afetados. Inventário/assinaturas e score bruto são auditados separadamente. Este relatório de um ficheiro não substitui mutação global nem altera os perfis globais/transport/session ou as suas exclusões.

Seguimento da revisão de mutação: quatro exemplos de contrato adicionais elevam a suite dirigida a34casos, sem alteração de fonte/escopo de produção. Resultados iniciais e repetidos são preservados no relatório, incluindo CompileError/Timeout; nenhuma exclusão de sobreviventes.
