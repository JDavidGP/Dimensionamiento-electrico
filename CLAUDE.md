# Instrucciones para Claude Code en este repo

## Cómo pedir cambios (regla del usuario, 2026-12-02)

Josué está cuidando cuánto gasta en tokens. La forma más efectiva de
ayudar con eso NO es cambiar de modelo a mitad de conversación (eso no
es algo que el asistente pueda hacer solo, ver más abajo) — es que cada
pedido venga **acotado a un solo problema concreto**, no una lista
larga de cosas mezcladas en un mismo mensaje.

Si Josué manda un mensaje con varios reportes/ideas juntos:
1. Separalos mentalmente, uno por uno.
2. Para cada uno, si ya está claro qué hacer (un bug concreto, un pedido
   simple), hacelo directo.
3. Si hay varias formas razonables de resolver algo y elegir mal
   implica rehacer trabajo, preguntá ANTES de programar (con
   `AskUserQuestion`, opciones concretas) — es más barato una pregunta
   corta que una implementación que hay que tirar.
4. Si son muchos items en un mismo mensaje y no es obvio cuál priorizar,
   ofrecé un orden y preguntá cuál primero, en vez de intentar todo de
   una.

## Sobre repartir el trabajo entre modelos (Opus/Sonnet/Haiku)

Josué investigó usar Opus como "director" (piensa/decide), Sonnet para
escribir código y Haiku ("Explorer") para tareas de lectura/búsqueda —
con Opus entrando solo si Sonnet o Haiku se traban mucho tiempo. La
idea de fondo es correcta y es justo cómo funcionan los subagentes en
Claude Code: un agente puede delegar una tarea a un sub-agente con su
propio modelo (ver la herramienta `Agent`/Task, y `.claude/agents/` para
definir tipos de agente con un modelo fijo). PERO una sesión de chat
normal (como esta) corre en UN SOLO modelo de punta a punta — no hay
forma de que el propio asistente "se convierta" en otro modelo a mitad
de una respuesta. Para lograr el esquema que describís de verdad hace
falta configurar subagentes explícitos.

Recomendación concreta si se quiere ir por ahí:
- **Lectura/búsqueda/exploración** (leer varios archivos, buscar dónde
  vive algo, resumir una sección grande): buen candidato para un
  subagente en un modelo barato. Bajo riesgo — si se equivoca, se nota
  rápido y no rompe nada.
- **Escribir código en ESTE repo específicamente**: no lo delegaría a
  Haiku. Este proyecto tiene convenciones bien establecidas (ver
  `ARCHITECTURE.md`, el patrón Mediator, "nunca inventar una cita
  normativa", persistencia/diagrama como vista sobre el modelo
  canónico, etc.) y una batería de +150 pruebas que hay que mantener
  verdes. Un modelo más débil escribiendo código ahí tiende a violar
  esas convenciones sin darse cuenta — eso después hay que revisarlo y
  corregirlo igual, con el gasto doble (lo que costó escribirlo mal +
  lo que cuesta corregirlo). El ahorro termina siendo negativo.
- **Opus como "director" que arbitra cuando algo se traba**: esto sí
  tiene sentido tal cual lo planteás, siempre que el trabajo real
  (leer+escribir código) lo siga haciendo un modelo que conozca bien el
  repo.

Si en algún momento querés armar esto de verdad (subagentes con modelo
fijo por tipo de tarea), decime y lo armamos como `.claude/agents/`
— es una sesión aparte, no algo que se resuelve en un mensaje.

## Comandos de verificación estándar (para no tener que redescubrirlos)

```bash
npx tsc --noEmit                          # typecheck
npm run build                             # build de producción (necesario antes de correr tests)

# Suite completa (arranca su propio servidor):
PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/run-all.mjs

# Un solo test (con un preview ya corriendo en :4343):
npx vite preview --port 4343 --strictPort &
PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/<archivo>.mjs
```

`test_ruta_automatica_plano_ui` es un flake conocido bajo concurrencia
alta (falla a veces en `run-all.mjs`, pasa siempre solo o con
`TEST_CONCURRENCY=3`) — no es una regresión real si aparece solo.

## Rama de trabajo

Única rama: `claude/proyecto-dec-setup-zubpxr`. Nunca pushear a otra sin que Josué lo pida explícito.

## Reglas de dominio que no se negocian

- Nunca inventar una cita de normativa (ITC-BT, NEC, etc.) que no esté
  verificada contra el texto real.
- El diagrama unifilar y el plano son VISTAS sobre el modelo canónico
  (circuitos/equipos/tableros) — nunca una copia paralela de datos
  eléctricos (ver "anti-bucle tabla ↔ diagrama" en `ARCHITECTURE.md`).
- Nunca forzar un valor que el usuario o un documento importado dio —
  si no calza con lo esperado, se avisa, no se corrige en silencio.
