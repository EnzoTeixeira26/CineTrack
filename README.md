último commit importante foi colocado a persistência com ionic. Aqui ta as logs do último commit se eu ja tiver dado outro commit por fix e não encontrar mas é 
basicamente o maior commit entre todos.

feat: persistência nativa, cache offline, notificações e correções de CORS/DataLoader

## Backend (Spring Boot)

### CORS
- SecurityConfig: expandido allowedOriginPatterns para cobrir dev em qualquer
  porta (http://localhost:*, 127.0.0.1:*, Vite 5173, Ionic serve 8100) e
  origens do Capacitor (capacitor://, ionic://, https://localhost)
- SecurityConfig: adicionado permitAll() explícito para OPTIONS /** para
  garantir que o preflight CORS seja respondido antes do JwtAuthFilter
- SecurityConfig: exposto header Authorization via setExposedHeaders
- WebConfig: allowedOriginPatterns atualizado com wildcards de porta para
  consistência com o SecurityConfig

### DataLoader
- seedObras refatorado de "skip if exists" para upsert real:
  * Localiza obra existente via findByTmdbId
  * Atualiza todos os campos gerenciados pelo seed (título, sinopse, URLs,
    duração, temporadas, gêneros)
  * Preserva notaMedia (calculado pelas avaliações) e dataCriacao original
  * Adicionado verificarOrfas() que loga obras no banco fora do seed atual
  * Adicionado logSeedObras() com contagem de inseridas/atualizadas
- Corrigido URLs de pôsteres trocadas no seed (Batman, Coringa, etc.)

## Frontend (Ionic React)

### Parte 1 - Persistência nativa
- services/storage.ts (novo): camada unificada de persistência
  * @capacitor/preferences no device, localStorage na web
  * Cache em memória para leitura síncrona (necessário para o interceptor
    síncrono do axios)
  * Migração one-shot de dados legados do localStorage para Preferences
  * API: hydrate(), getItem(), setItem(), removeItem(), isHydrated()
- services/api.ts: refatorado para ler token do cache em memória em vez de
  localStorage direto (mantém o interceptor síncrono)
- contexts/AuthContext.tsx: refatorado para usar storage.ts
  * persist() e logout() continuam síncronos do ponto de vista do caller
  * Sessão do usuário sobrevive a fechar/reabrir o app no Android
- main.tsx: hydrate() é aguardado antes de renderizar o App, evitando o
  flicker em que o ProtectedRoute redirecionava para /principal no boot

### Parte 2 - Cache offline
- services/cache.ts (novo): wrapper @ionic/storage com TTL
  * Drivers: IndexedDB (web) e SQLite (device)
  * API: set/get/remove/clear com controle de staleness
- services/obras.ts: cache integrado em listar/buscarPorId/buscarPorTitulo/
  buscarPorTipo/buscarPorGenero (TTL 1h para listas, 24h para detalhes)
- services/generos.ts: cache integrado (TTL 7 dias, raramente mudam)
- services/listas.ts: cache por usuário + invalidação automática em
  criar/atualizar/deletar/adicionarItem/removerItem
- services/avaliacoes.ts: cache por obra e por usuário + invalidação em
  criar/atualizar
- hooks/useNetworkStatus.ts (novo): detecção de conexão via
  @capacitor/network com fallback para navigator.onLine na web
- components/OfflineBanner.tsx + ComponentsCSS/OfflineBanner.css (novo):
  banner vermelho no topo quando offline
- components/TabsLayout.tsx: OfflineBanner renderizado antes do RouterOutlet

### Parte 3 - Notificações locais
- services/notifications.ts (novo): gerenciamento de lembretes
  * requestPermission(), scheduleReleaseNotification(), cancelForObra()
  * IDs agendados persistidos em Preferences (@cinetrack:scheduled_notifs)
- pages/ObraDetalhe.tsx: handleStatus integrado
  * Status QUERO_VER com data futura -> agenda notificação de estreia
  * Outros status -> cancela a notificação daquela obra
- pages/Perfil.tsx: toggle de notificações
  * IonToggle com checkPermissions/requestPermissions
  * IonToast para feedback de erro/negação de permissão

### Configuração nativa
- capacitor.config.ts: plugin LocalNotifications configurado (smallIcon,
  iconColor, sound) e webDir apontando para dist
- android/app/src/main/AndroidManifest.xml: permissões adicionadas
  * POST_NOTIFICATIONS (obrigatória no Android 13+)
  * SCHEDULE_EXACT_ALARM (agendamento em horário exato)
  * RECEIVE_BOOT_COMPLETED (reagendar após reboot)
  * WAKE_LOCK (disparo com tela apagada)
- android/app/src/main/res/drawable/ic_stat_icon.png: ícone monocromático
  branco para notificações

### Dependências
- @capacitor/preferences@8
- @ionic/storage
- @capacitor/network@8
- @capacitor/local-notifications@8
- @capacitor/core, @capacitor/cli atualizados para ^8.6.0
- @capacitor/android@8

### Migração / breaking changes
- Banco precisa ser limpo antes do primeiro boot com o novo DataLoader
  (ver SQL de migração: TRUNCATE TABLE lista_item, avaliacao, historico,
  obra_genero, obra RESTART IDENTITY CASCADE)
- Schema do banco não mudou
- Variáveis de ambiente inalteradas
- Nenhuma mudança de contrato de API
