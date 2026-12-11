# DEC como .apk (Android nativo, instalación directa)

Pedido del usuario (2026-12-11, retomando la nota de 2026-12-05 en
`BACKLOG.md` → "Rumbo a publicación": "probar la PWA primero, decidir
después"). Decisión confirmada: **Android primero**, **solo instalación
directa** (sideload — sin Google Play por ahora).

## Qué es, técnicamente

Un **TWA** (Trusted Web Activity) — un .apk real, instalable como
cualquier app de Android, que abre la PWA YA PUBLICADA
(`https://jdavidgp.github.io/Dimensionamiento-electrico/`) dentro de una
app nativa sin barra de direcciones del navegador. Reusa el 100% del
trabajo de la PWA (`PWA.md`: manifest + service worker con cache
offline) — no se duplica ningún código, el .apk es solo el empaque.

## Cómo se armó (y por qué así)

- **Bubblewrap CLI** (la herramienta oficial de Google para esto) es
  interactiva — pide nombre, package id y datos de la firma uno por uno
  en un asistente de preguntas. Se probó automatizarla en este entorno
  de nube y no funcionó de forma confiable (el asistente no procesa bien
  respuestas enviadas por tubería sin una terminal real).
- Se eligió en su lugar **PWABuilder** (pwabuilder.com) — mismo
  mecanismo TWA por debajo, pero con una interfaz web que no necesita
  terminal: se pega la URL de la PWA y genera el paquete Android (incluso
  compilado en la nube), sin instalar nada localmente.

### La clave de firma (keystore)

Generada una sola vez, fuera del repo (un keystore **nunca** se commitea
— es, en los hechos, una credencial). Datos:

- **Alias:** `dec`
- **Huella SHA-256:**
  `86:DF:F2:A4:B9:F5:F3:39:0B:7B:D7:87:B6:E9:CB:23:B3:30:28:C4:F7:EB:E0:E7:CD:81:67:54:AD:72:51:D9`
- El archivo `.keystore` y su contraseña se le entregaron al usuario
  directamente (fuera del repositorio) para que los suba a PWABuilder al
  firmar el .apk.
- **Package id elegido:** `com.jdavidgp.dec` — tiene que coincidir
  EXACTO con el que se ponga en PWABuilder al generar el paquete (si se
  cambia ahí, hay que regenerar `assetlinks.json` con el nuevo
  `package_name`).

⚠️ **Si se pierde este keystore, no hay forma de recuperarlo** — una
actualización futura del .apk firmada con OTRA clave Android la trata
como una app distinta (no se instala "encima", hay que desinstalar la
vieja primero). Guardar el archivo y la contraseña en un lugar seguro.

### Digital Asset Links (para que abra en pantalla completa, sin barra de URL)

`public/.well-known/assetlinks.json` (se publica solo, Vite copia
`public/` tal cual a `dist/`) — declara que el .apk firmado con la
huella de arriba está autorizado a representar este dominio. Sin este
archivo, el TWA sigue funcionando pero muestra la barra de direcciones
de Chrome (modo "Custom Tab" en vez de pantalla completa).

## Cómo generar el .apk (PWABuilder)

1. Entrar a **pwabuilder.com**, pegar
   `https://jdavidgp.github.io/Dimensionamiento-electrico/`.
2. "Package for stores" → **Android**.
3. Package id: `com.jdavidgp.dec` (tiene que coincidir con
   `assetlinks.json`).
4. Firma: elegir "usar mi propia clave" y subir el `.keystore` + alias
   `dec` + la contraseña (entregados aparte, no viven en el repo).
5. Descargar el `.apk` firmado resultante.
6. Instalar en Android: habilitar "Instalar apps de fuentes
   desconocidas" la primera vez (fuera de Play Store), abrir el .apk.

## Pendiente, a propósito

- Sin publicar en Google Play todavía (decisión del usuario,
  2026-12-11) — este mismo paquete queda listo para ese paso si se
  retoma más adelante (cuenta de desarrollador de Google, ~$25 pago
  único, firma de release más formal).
- Windows (.exe) — anotado como posible siguiente paso en
  `BACKLOG.md`, no empezado.
- Sin CI automatizada para regenerar el .apk en cada cambio (se genera
  a mano en PWABuilder cuando haga falta una versión nueva) — si se
  retoma Bubblewrap más adelante con acceso a una terminal real, se
  puede automatizar esto en GitHub Actions.
