# Backlog — pendientes de DEC

Lista única de lo que falta resolver: pedidos de Josué que todavía no
se programaron, o ideas anotadas para más adelante. El objetivo es que
un pedido nunca quede perdido entre capturas de pantalla y mensajes
viejos — si no se resuelve en el momento, se anota ACÁ.

**Cómo se usa de acá en adelante:**
1. Feedback nuevo que no se resuelve de inmediato → se agrega a este
   archivo (sección "Pendientes activos"), con fecha y de dónde salió.
2. Cuando se resuelve un item → se borra de aquí y pasa como entrada
   nueva a `REGISTRO_DE_CAMBIOS.md`.
3. Este archivo **nunca** acumula historial de lo ya resuelto — eso
   vive en `REGISTRO_DE_CAMBIOS.md` (y, para lo más viejo, en el
   historial narrado de `README.md` → "Hoja de ruta"/"Deuda técnica
   pendiente", ya archivado).

---

## Decisión de producto: la IA local queda para una actualización futura

**2026-12-03** — para llegar a publicar en el plazo que el usuario se
comprometió, decidió **no incluir la importación de PDF con IA local
en la primera publicación**. Seguirá trabajándose, pero como tarea
secundaria; se reactiva en una actualización posterior. No es un
bug ni un pendiente a resolver — es un recorte de alcance deliberado.

- La pestaña/bloque "Importar PDF (IA local)" quedó OCULTA de la UI:
  `MOSTRAR_IMPORTAR_PDF_IA = false` en `src/App.tsx`. El componente,
  el hook y `modules/iaLocal/` quedan intactos — se reactiva volviendo
  ese booleano a `true`.
- Las 5 pruebas que dependían de esa UI (`test_importar_pdf_*.mjs`,
  salvo las que ya se integraron a otros flujos) quedan excluidas de
  `tests/run-all.mjs` mientras el flag esté en `false` — ver la nota
  en ese archivo. No son deuda de pruebas, no van en
  `known-failures.json`.
- Cuando se reactive la IA: volver `MOSTRAR_IMPORTAR_PDF_IA` a `true`,
  sacar esos 5 nombres de `PRUEBAS_IA_LOCAL_OCULTA` en
  `tests/run-all.mjs`, correr la suite completa y mover este bloque a
  `REGISTRO_DE_CAMBIOS.md`.

## Decisión de producto: alcance industrial para la v1 — sin diseño de control

**2026-12-05** — investigando referencias de planos para instalaciones
industriales, el usuario trajo esquemas de arranque de motores
(estrella-triángulo con inversión de giro, control de varios motores
con contactores, circuito con PLC). Decisión: **para la v1, DEC cubre
industria hasta el nivel de dimensionamiento** (lo que ya existe) —
**NO** se construye diseño de circuitos de mando/control (lógica de
contactores, enclavamientos, temporizadores de transición
estrella-triángulo, numeración de contactos auxiliares). Eso queda
para una actualización posterior, si se retoma. No es un recorte de
algo que existía — es delimitar el alcance antes de empezar.

- **Lo que YA cubre el dimensionamiento industrial, sin tocar nada
  nuevo:** símbolo "Motor" en el catálogo (`bibliotecaComponentes.ts`)
  con la regla NEC real (125% del motor mayor + 100% del resto) y
  campo opcional de corriente de rotor bloqueado (LRA) — con aviso ya
  existente si falta ("el arranque puede subestimarse"). Diagrama
  unifilar ya tiene categoría "Control" con los símbolos relevantes
  (Contactor, Relé, PLC, Variador de frecuencia, Inversor, Bobina,
  Sensor) para representar a nivel de UNIFILAR que un circuito de
  motor lleva contactor/variador/etc. — sin modelar la lógica interna.
- **Resuelve de paso una duda que había quedado abierta**: en algún
  momento se sugirió ocultar la categoría "Control" del Diagrama para
  simplificarlo — **NO se oculta**, es justo lo que hace falta para
  industria.
- **Lo que NO se construye (deliberado, no por falta de tiempo)**:
  diseño de circuito de mando completo (qué contacto auxiliar
  alimenta qué bobina, enclavamientos entre arranques, temporizadores)
  — es diseño de lógica de control/automatización (dominio de un PLC o
  software tipo EPLAN/CADe_SIMU), un tipo de programa distinto a una
  calculadora de dimensionamiento eléctrico. Si se retoma más adelante,
  es una decisión de producto aparte, no una corrección de alcance.

## Rumbo a publicación

**Fecha objetivo (usuario, 2026-12-05):** el 14 de este mes (diciembre
2026) — va a probar la PWA actual primero, y "muy probablemente" decida
convertirlo a `.APK` y/o `.exe` para esa fecha (ver conversación: ambos
son viables sin herramientas locales, vía GitHub Actions — Android
SDK/Gradle y un runner de Windows, igual que ya hace `deploy-pages.yml`
para la PWA). Sin alcance confirmado todavía más allá de "probar y
decidir" — cuando confirme que sí, se arman los workflows nuevos.

**Alcance de v1 confirmado (usuario, 2026-12-07):** lo indispensable es
normativa (selección + validación), protecciones (AFCI/GFCI/diferencial/
DPS/IGA/PIA, con sus valores propios ya agregados), cálculos de
Tableros/Fuentes de energía + Circuitos y resultados, Diagrama unifilar
+ Plano + Diagrama sobre plano, e Informe técnico — y que todo eso dé
resultados fiables. Dos recortes deliberados de alcance, mismo criterio
ya usado con `MOSTRAR_IMPORTAR_PDF_IA` (ocultar sin borrar código):

- **Registro de cuenta / guardado en la nube** — OCULTO de la UI
  (`MOSTRAR_CUENTA = false` en `MenuOpciones.tsx`, 2026-12-07). Es
  infraestructura para algo futuro (multi-dispositivo); abrir/guardar
  `.json` ya cubre el caso de uso de v1. Hook, componente y wiring de
  App.tsx quedan intactos, listos para reactivar cambiando ese booleano.
- **Directorio** — ya identificado antes (2026-12-05) como no
  indispensable para v1 (referencia, no cálculo).

De acá en más, el trabajo rumbo al 14 es **verificación del núcleo ya
construido** (seguir cazando huecos reales, arreglar los de seguridad),
NO features nuevas — las que vayan saliendo se anotan en "Ideas
futuras" para después de publicar, no se implementan en el camino.

**Decisión confirmada (2026-12-11): sí, .apk — Android primero, solo
instalación directa (sin Google Play por ahora).** Ver `APK.md` para el
detalle completo. Resumen: Bubblewrap (la herramienta oficial) resultó
interactiva y no se pudo automatizar en este entorno de nube — se
eligió **PWABuilder** (pwabuilder.com) en su lugar, mismo mecanismo TWA
por debajo pero sin necesitar terminal. Ya generada la clave de firma
(keystore, fuera del repo — nunca se commitea) y publicado
`public/.well-known/assetlinks.json` (para que abra en pantalla
completa, sin barra de direcciones). Falta: que el usuario genere el
.apk en PWABuilder con esos datos y lo pruebe en un Android real.
Windows (.exe) queda pendiente, sin empezar.

---

## Pendientes activos (pedidos ya hechos, sin resolver)

### 1. Variantes de "Caja de empalme" (2/3/5 entradas/bocas) — RESUELTA
- **De dónde salió:** feedback por lote del usuario, 2026-12-01/02.
- **Decisión (2026-12-07, `AskUserQuestion`):** un campo nuevo
  "Modelo/tamaño" en el marcador YA existente (opción recomendada),
  NO símbolos separados — mantiene la lista de símbolos del Plano
  recortada (no abruma al instalador) y es fácil de ampliar después.
- **Implementado:** `modules/plano/variantesCajaEmpalme.ts` (catálogo
  de las 13 variantes confirmadas: dimensión + entradas + Ø tubo +
  fabricante), nuevo campo opcional `MarcadorEquipoPlano.
  modeloCajaEmpalme` (mismo patrón que `radioVolumen1M` de
  "fuente_agua" — documental, no un segundo dato canónico), selector
  en `PlanoInteligente.tsx` gateado a `normativaActiva === "IEC_ES"`
  (el catálogo solo está confirmado en REBT/mm, NO se inventa un
  equivalente en pulgadas para NEC/CIEN). **Puramente documental por
  ahora** — todavía NO valida contra la cantidad real de conductores
  que pasan por la caja (eso depende del item 6, Parte A, que vincula
  varios circuitos a una misma ruta de ducto). Test
  `tests/test_variante_caja_empalme_ui.mjs`.
- **Pendiente suelto que queda abierto** (no bloquea lo anterior):
  confirmar si la Seavi 450×215×65 es "enlazable" para ESA referencia
  puntual (la serie sí lo es), y agregar las entradas de 16/20mm
  (las más comunes en circuitos interiores chicos de vivienda) cuando
  el usuario las confirme contra una fuente real.
- **Investigación de catálogo real, verificada (2026-12-03)** — el
  usuario investigó tamaños/entradas reales de fabricantes y pidió
  verificación contra fuentes reales antes de usarlos (varias rondas
  de ida y vuelta, cazando 2 datos inventados en el camino: una tienda
  "BricoEléctrico" que SÍ resultó ser real tras una segunda verificación
  más a fondo, y una caja "450×215×65" que resultó real pero de
  **Seavi**, no Solera). Tabla confirmada (NEC/CIEN usa pulgadas; esto
  es todo REBT/mm, falta el equivalente en pulgadas para NEC/CIEN):

  | Dimensión (mm) | Entradas | Ø tubo (mm) | Fabricante/ref. |
  |---|---|---|---|
  | Ø60×40 | 7 | 16 | Solera 513 |
  | Ø100×50 | 6 | 32 | Solera 515 |
  | 100×100×45 | 12 | 25 | genérico (Obramat) |
  | 160×100×50 | 16 | 25 | Solera 563 / Obramat |
  | 150×150×50 | 12 | 32 | Solera 223/623 |
  | 200×130×60 | 20 | 32 | genérico (Obramat) |
  | 200×200×65 | 16 | 40 | genérico (Obramat) |
  | 300×200×60 | 20 | 40 | Solera 5502GW |
  | 250×250×60 | 20 | 40 | genérico (Obramat) |
  | 300×500×60 (⚠ NO 85mm) | 50 | 40 | Solera 5506HGW/5507 |
  | 400×160×70 | 30 | 40 | Solera 5540 |
  | 450×215×65 | 12×Ø40 + 16×Ø32 | 40 y 32 | **Seavi** ref. 23324 (empotrar) / 23219 (pladur) |
  | 500×160×70 | 12×Ø40 + 18×Ø50 | 40 y 50 | Solera 5550 |

  Pendiente suelto que el usuario sigue cazando por su cuenta: ficha
  que confirme "enlazable" específicamente para la Seavi 450×215×65
  (es un rasgo de la serie, pero no confirmado para ESA referencia
  puntual). Todo lo demás de la tabla ya está confirmado por al menos
  2 fuentes independientes (incluido el fabricante en varios casos).
  No incluye todavía diámetros de entrada 16/20mm (los más comunes en
  circuitos interiores de vivienda, según la Tabla 2 real de la
  ITC-BT-21 — ver conversación, 25/32/40mm es lo típico para
  derivación individual/entradas más grandes, no para circuitos
  interiores chicos).

### 2. Posible confusión tri/bifásico en una importación por IA
- **De dónde salió:** mismo lote, 2026-12-01/02. El usuario reportó un
  caso donde pudo haber un error de la IA local al extraer tri/bi
  fásico de un PDF, pero sin un PDF concreto para reproducirlo (ya se
  corrigió una confusión bi/tri parecida antes, 2026-11-23 — puede ser
  la misma familia de error reapareciendo, o un caso nuevo).
- **Qué falta:** la próxima vez que pase, pedir el PDF o una captura
  concreta del caso — no se puede arreglar a ciegas sin un ejemplo
  reproducible.
- **Pausado para esta entrega (decisión del usuario, 2026-12-10):**
  además, la importación por IA local ya está fuera de esta entrega
  (ver "Decisión de producto: la IA local queda para una actualización
  futura" más arriba) — este item depende de esa misma función oculta,
  así que no bloquea la publicación. Se retoma junto con la IA local.

---

## Ideas futuras (sin empezar, sin alcance definido)

### 4. Etiquetado de conductores vinculado a los consumidores que conecta — RESUELTO
- **De dónde salió:** usuario, 2026-11-22, compartida "como idea para
  más adelante"; retomada y diseñada junto con el usuario el
  2026-12-10 ("diseñemos juntos").
- **La idea:** cada consumidor (toma, punto de luz, motor) ya tiene su
  etiqueta. La idea es que los CONDUCTORES también tengan la suya,
  derivada de qué cajas de registro conecta en cada extremo (en vez de
  una etiqueta arbitraria).
- **Corrección de diseño durante la conversación:** el usuario describió
  el flujo real de una instalación (panel → distribución de
  contactos/luminarias → cajas de empalme como referente entre el panel
  y los equipos → rutas de conductor). Eso expuso que una caja de
  empalme NO está necesariamente en un EXTREMO de la ruta — el caso real
  más común es un solo ducto continuo panel → caja → equipo, con la
  caja EN EL MEDIO del camino. Confirmado contra el código:
  `entidadesPorCajaEmpalme` (BACKLOG, 2026-11-26) ya asumía esto mismo
  (`ruta.nodoIds.includes(nodo.id)` en cualquier posición del camino,
  no solo en las puntas) — se reusó el mismo mecanismo.
- **Formato acordado:** `"{extremoA} → {caja(s) de empalme en el medio}
  → {extremoB}"`, o `"{extremoA} ↔ {extremoB}"` si no hay ninguna caja
  en el medio. Cada extremo se resuelve: tablero (etiqueta/nombre) >
  equipo vinculado (`idCortoEquipo`, ej. "C1-E1") > nombre del propio
  marcador > `"(suelto)"` si no hay ningún marcador ahí (nunca se
  inventa un nombre).
- **Implementado:** `PlanoMediator.etiquetaRuta`/`etiquetasDerivadasRutas`
  (nuevo) — puramente derivado, recalculado siempre a partir de
  `ruta.nodoIds` + los marcadores ya colocados, reusando `nodoCercano`
  (mismo mecanismo que `entidadesPorCajaEmpalme`, en sentido inverso:
  dado un nodo del camino, qué marcador cae encima) e `idCortoEquipo`
  (import cruzado a `modules/etiquetado/`, mismo precedente que
  `OrigenMediator → modules/motor/transformador`). NUNCA toca
  `ruta.nombre` (el nombre libre, editable con "Renombrar ruta") ni
  `ruta.vinculos` (el vínculo eléctrico circuito/tablero) — se muestra
  como un dato ADICIONAL junto al nombre libre, en "Rutas de conductor"
  del Plano (ícono `↪`). Wireado `useCircuitos.ts` (nuevo
  `etiquetasRutasConductor`) → `App.tsx` → `PlanoInteligente.tsx`.
  Tests `test_etiqueta_ruta_puro.mjs` (caja en el medio, sin caja
  intermedia, el mismo tramo partido en 2 rutas, "(suelto)" cuando no
  hay marcador, equipo cuyo circuito no tiene etiqueta) +
  `test_etiqueta_ruta_ui.mjs` (flujo real: tablero + caja + luminaria,
  un solo ducto trazado por los 3 puntos).
- **De paso, 2 ideas más del usuario para las rutas de conductor
  (mismo mensaje, 2026-12-10):**
  1. *"tocar el panel, abrir una ruta, tocar la caja, conectar"* —
     confirmado que YA EXISTE: `agregarNodoPlano(..., pegarAEquipo=true)`
     ya engancha el trazo al marcador más cercano (tablero, caja o
     equipo, sin filtrar por tipo) al trazar en modo "conductor". No
     necesitó cambios.
  2. *Editar el camino de una ruta YA TRAZADA moviendo sus vértices
     individuales* (como mover esquinas de un polígono) — confirmado
     que NO existe (solo hay mover el grupo de nodos de una
     HABITACIÓN completa, `moverNodos`; ningún vértice individual de
     una ruta/pared se puede arrastrar solo). Pasa como item NUEVO a
     "Ideas futuras" (ver más abajo) — alcance propio, no se mezcló con
     este item.

### 5. Compartir proyecto directo entre dispositivos cercanos (tipo Xender)
- **De dónde salió:** usuario, 2026-12-05 — pensando cómo evitar pagar
  servidores propios para guardar datos de clientes de terceros sin que
  lo pidan explícitamente, compartió un PDF con una arquitectura más
  grande ("Burbujas P2P": Host por proyecto, roles, sincronización
  diferencial, CRDT, cifrado por proyecto — queda archivado como
  visión a futuro, NO es el alcance de este item). Conversando se
  acotó a algo mucho más chico y concreto: transferencia punto a punto
  de un archivo, estilo Xender/AirDrop — sin servidor, sin internet,
  sin edición simultánea ni resolución de conflictos.
- **La idea confirmada (alcance acotado):** un botón para enviar el
  `.json` del proyecto directo a otro dispositivo cercano (ej. vía
  WebRTC — conexión punto a punto entre navegadores, sin que el
  archivo pase por ningún servidor propio), como alternativa a
  USB/email/WhatsApp. Es el MISMO formato que ya usa "Guardar (.json)"/
  "Abrir" — el dispositivo que lo recibe lo abre igual que cualquier
  otro `.json` y tiene acceso normal a TODAS las funciones locales
  (incluido "Guardar (.pdf)"), sin ninguna diferencia.
- **Explícitamente FUERA de este item** (eso sí sería la parte grande
  del PDF original, no resuelto ni empezado): 2+ personas editando EL
  MISMO proyecto a la vez en dispositivos distintos, con fusión de
  cambios y resolución de conflictos. Si en algún momento se necesita
  eso de verdad, es una conversación aparte.
- **Qué falta:** no programado todavía — el usuario sigue priorizando
  mejoras al Plano (referencias visuales de planos eléctricos reales)
  antes de retomar esto. WebRTC típicamente necesita algún mecanismo
  mínimo de intercambio inicial (ej. código/QR) para que los 2
  dispositivos se encuentren — a definir cuál, sin que ese intercambio
  en sí exponga datos del proyecto.
- **Confirmado fuera de esta entrega (decisión del usuario, 2026-12-10):**
  no entra en la v1 — queda como idea para una entrega posterior.

### 6. Ductos del Plano: conteo de conductores + conexión interactiva en caja de empalme — Partes A/B y lista de materiales RESUELTAS, nivel 2 relegado
- **De dónde salió:** usuario, 2026-12-05, evaluando "color por
  circuito en los conductores" (una de las 3 mejoras del Plano
  identificadas con referencias reales) — descartada esa idea en
  concreto (pintar cada conductor por separado amontona el dibujo
  cuando varios circuitos comparten el mismo ducto físico, caso normal
  en una instalación real), pero surgió esta idea alternativa en su
  lugar, que son en realidad 2 partes distintas:

  **Parte A — conteo de conductores por ducto — RESUELTA (2026-12-08).**
  El Plano muestra solo el ducto/tubería por donde transitan los
  conductores, con la CANTIDAD que pasa por ahí (un número, no un
  color por conductor) — cantidad que va bajando tramo a tramo a
  medida que los conductores se derivan hacia sus consumidores en
  cada caja. Decidido con el usuario vía `AskUserQuestion` (2
  preguntas, ambas con la opción recomendada): (1) "cantidad" =
  cantidad de CIRCUITOS/TABLEROS vinculados a esa ruta (mismo criterio
  simplificado que ya usa el bloque de diámetro de tubo REBT —
  NO fases+neutro+tierra reales por circuito, eso sería mucho más
  trabajo y no es lo que ya existe en el resto de la app); (2) se
  dibuja SOBRE el ducto en el Plano mismo (no solo en la lista
  lateral).
  - **Cambio de datos implementado:** `RutaConductorPlano.entidadId`
    (uno solo) → `RutaConductorPlano.vinculos: {entidadId,
    entidadTipo}[]` (varios) — ver `modules/plano/tipos.ts`. Si varios
    circuitos comparten físicamente un ducto, ya NO hace falta trazar
    rutas superpuestas: se traza UNA sola ruta para el tramo
    compartido y se vincula a todos los circuitos que pasan por ahí
    (chips, mismo patrón que interruptor→luminaria), más una ruta
    propia por cada tramo donde se separan.
  - **Dónde vive:** `modules/plano/index.ts` (vincularRutaConductor
    ahora agrega en vez de reemplazar, nuevo desvincularRutaConductor,
    migrarRutaConductor para proyectos guardados con el formato
    viejo, conteoVinculosPorSegmento calcula el conteo por tramo),
    `core/mediators/PlanoMediator.ts` (candidatosEntidadRuta ya NO
    excluye globalmente — un circuito puede estar en varias rutas
    seguidas, mismo criterio que controlaMarcadorIds;
    resolverEntidadesRuta devuelve una lista; entidadesPorCajaEmpalme
    sigue funcionando igual, ahora recorriendo varios vínculos por
    ruta), `PlanoInteligente.tsx` (UI de chips + "Usar esta longitud"
    aplica a TODOS los vínculos a la vez), `PlanoCanvas.tsx` (dibuja
    "N×" sobre el segmento, mismo lado que el espesor de pared — libre
    ahí porque espesor es solo para "pared"), `modules/validacion/
    referencial.ts` (la detección de rutas huérfanas ahora reporta
    cada vínculo roto por separado, sin afectar los vínculos sanos de
    la misma ruta). Test `tests/test_conteo_ducto_ui.mjs` + los ya
    existentes de vínculo/huérfanos reescritos para la nueva forma.
  - **Pendiente real (no es parte de esto):** el Informe técnico
    todavía no lista los ductos con su conteo (ver más abajo).

  **Parte B — detalle por ducto en la caja de empalme — RESUELTA
  (versión simplificada, 2026-12-08).** El pedido original ("doble
  click para conectar/asignar conductores según la instalación") se
  acotó, en conversación con el usuario, a 2 niveles posibles: (1) un
  resumen de SOLO LECTURA (qué trae cada ducto, agrupado por ruta) vs.
  (2) un editor real de conexión interna (qué conductor de cada ducto
  entrante continúa hacia cuál saliente). El usuario eligió
  explícitamente el (1) ahora — "procedamos con el primero, lo segundo
  puede funcionar en una versión más adelante como tutorial de
  conexión". Implementado: botón "Ver detalle por ducto (N)" en el
  marcador de la caja (panel lateral, no doble-click sobre el SVG —
  más táctil-friendly, consistente con el resto de la app) que expande
  una lista agrupada POR RUTA: cada ducto que converge en esa caja
  aparece como su propio bloque, con los circuitos/tableros que trae
  (o "todavía sin ningún circuito/tablero vinculado" si el ducto ya
  está trazado pero nadie lo vinculó) — a diferencia de "Pasan por
  acá" (lista plana y deduplicada, ya existente), esto SÍ distingue
  qué trae cada ducto por separado. Nueva función pura
  `PlanoMediator.detallePorCajaEmpalme`. Test
  `tests/test_detalle_caja_empalme_ui.mjs`.
  - **Editor de conexión interna (nivel 2, explícitamente pospuesto):**
    sigue sin diseño — la caja de empalme sigue siendo un punto de
    topología de ruteo, sin ningún concepto de "conexión interna
    configurable". El usuario lo imagina como un posible "tutorial de
    conexión" en una versión futura, no como edición de datos reales.
  - **Confirmado fuera de esta entrega (decisión del usuario,
    2026-12-10):** este nivel 2 queda relegado a una entrega futura,
    como contenido educativo de cómo se conectan los conductores y/o
    como función más avanzada — no entra en la v1. La Parte B
    simplificada (de solo lectura, arriba) SÍ queda en esta entrega —
    ya está resuelta, no hace falta nada más ahí.

  **Limitación conocida (2026-12-08): 2 tubos físicos distintos
  trazados EXACTAMENTE superpuestos.** Caso real que planteó el
  usuario: por una misma "ruta" del dibujo pueden ir 2 tubos físicos
  separados (ej. uno con circuito mixto + dedicado de iluminación,
  otro con un dedicado que por algún motivo no puede compartir tubo
  con los anteriores), ambos llegando a la misma caja. La forma
  correcta de trazarlos es como 2 rutas INDEPENDIENTES (cada una con
  sus propios vínculos) — y lo ideal es dibujarlas con un pequeño
  offset visual (igual que en la realidad, donde los tubos van
  separados unos centímetros), no exactamente una encima de la otra.
  Si el instalador SÍ las traza sobre los mismos nodos exactos, el
  número "N×" que se dibuja sobre el ducto (`conteoVinculosPorSegmento`,
  que suma por SEGMENTO geométrico) las mezcla en un solo número (ej.
  "3×" en vez de "2×" y "1×" por separado) — pierde la distinción
  visual de que son 2 tubos. El botón "Ver detalle por ducto" de la
  caja NO tiene este problema (agrupa por ruta, no por segmento), así
  que el dato real sigue siendo correcto, solo el número dibujado en
  el Plano es el que puede confundir en ese caso puntual.
  - **Qué falta:** nada urgente (no es un error de cálculo, es una
    limitación de visualización en un caso de trazado específico) —
    posible mejora futura: detectar cuando 2 rutas comparten
    exactamente el mismo segmento y, en vez de sumarlas en un número,
    mostrarlas apiladas/separadas en el dibujo (ej. "2× + 1×" o 2
    líneas paralelas generadas automáticamente). El usuario señaló que
    el programa en general tiene su curva de aprendizaje para el
    instalador ("le va a costar un poco acostumbrarse a estas
    mecánicas") — candidato, cuando se retome, a agregar una
    explicación/tooltip corta en la UI sobre "tubos distintos = rutas
    distintas, trazalas con un poco de separación" en vez de solo
    confiar en que el instalador lo intuya.

  **Informe técnico — RESUELTO (2026-12-10), como parte de "Lista de
  materiales":** el usuario confirmó que esto es material de obra real
  ("figura como material de obra cuando se hace una instalación nueva
  o se hace reemplazo"). Creció más allá de solo mostrar el conteo —
  ahora también calcula cuántos TRAMOS de tubo comercial hay que
  comprar por ducto. El usuario mismo no recordaba con certeza la
  longitud exacta del tramo comercial ("18 o 22 pies, tengo tiempo que
  no hago esas compras") — investigado antes de asumir nada: la ficha
  técnica de Wavin Centroamérica (misma familia NFPA-70/código
  centroamericano que ya usa DEC) confirma que NO hay un solo valor —
  PVC liviano/EMT ≈3.05m (~10 pies), PVC pesado ≈6.1m (~20 pies, la
  memoria del usuario apuntaba justo a esto). Decisión vía
  `AskUserQuestion`: el instalador ingresa el tramo real a mano por
  ducto (nunca un valor asumido/inventado) — nueva
  `RutaConductorPlano.tramoComercialM`, campo editable en "Rutas de
  conductor" (Plano). Nuevo `PlanoMediator.tramosNecesarios`
  (redondea hacia arriba, null sin un tramo válido) +
  `materialesDuctos` (agrupa por ruta Y por longitud de tramo — tramos
  de 3.05m y 6.1m son productos físicos distintos, nunca se suman
  entre sí). Nueva sección "Materiales — tramos de tubo por ducto" en
  Informe técnico (con el total agregado por longitud de tramo),
  junto a la ya existente "Materiales — metros de conductor por
  calibre" (2026-11-26) — esa también cierra la cantidad de
  circuitos/tableros vinculados por ducto (columna nueva, el dato que
  faltaba del pedido original). Tests `test_materiales_ductos_puro.mjs`
  + `test_materiales_ductos_ui.mjs`.
  - **Bug real encontrado y corregido en el mismo cambio:** el texto
    nuevo de ayuda en el Informe técnico usaba la palabra "longitud" en
    una oración — un test YA EXISTENTE (`test_plano_rutas_equipos.mjs`)
    busca el texto "longitud trazada X m" del Plano con un selector
    `.last()` que recorre TODA la página (TabsViewPager mantiene el
    Informe técnico montado en paralelo) y pasó a coincidir con la
    oración nueva en vez de la del Plano. Corregido reformulando esa
    oración sin la palabra suelta "longitud" — el selector del test
    viejo no se tocó (es una fragilidad preexistente de ese test, no
    algo a rediseñar de paso).
  - **RESUELTO (2026-12-11):** el hueco de arriba ("metros de
    conductor por calibre" sumaba la distancia 1 sola vez, sin
    multiplicar por conductor real) se cierra con una sección NUEVA y
    SEPARADA — "Materiales — conductores por color y calibre" — en vez
    de tocar la de 2026-11-26 (que se queda igual, documentando su
    propio alcance). El usuario propuso usar el voltaje/fases para
    determinar los conductores y pidió el color según normativa.
    Investigado antes de escribir nada (nunca inventar una cita
    normativa): el color de FASE **NO** lo exige el NEC (200.6 solo
    exige blanco/gris para el neutro, 250.119 verde/verde-amarillo
    para la tierra — la fase es "cualquier otro color", negro/rojo/azul
    es convención de la cuadrilla) — a diferencia de IEC/REBT, donde
    SÍ está codificado (IEC 60445: L1 marrón, L2 negro, L3 gris, neutro
    azul, tierra verde-amarillo). Decisión del usuario vía
    `AskUserQuestion`: mostrar el color de fase NEC igual, pero
    rotulado "(convención, no es cita normativa)".
    - La cantidad de conductores de FASE es estructural según
      Mono/Bi/Tri (1/2/3, `cantidadFasesDe`) — nunca ambiguo. Neutro y
      tierra SÍ son ambiguos en la práctica real (ej. un 240V bifásico
      típico no lleva neutro) — decisión del usuario vía
      `AskUserQuestion`: nuevos campos EDITABLES `Circuito.
      conductoresNeutro`/`conductoresTierra`, con una sugerencia al
      crear el circuito (`sugerirConductoresRol` —
      `modules/motor/cantidadConductores.ts`) que el instalador corrige
      si su instalación real es distinta. undefined (circuito creado
      antes de este campo) = esas 2 filas no aparecen en el desglose
      nuevo, nunca se inventa un conteo.
    - Nuevo `Normativa.coloresConductor` (contrato opcional, mismo
      criterio que `canalizaciones`) con el esquema verificado de
      NEC/CIEN (heredado por spread) e IEC_ES por separado. Nueva
      `resumenMaterialesPorColor` (`modules/documento/memoriaTecnica.ts`)
      separa cada conductor por ROL (fase L1/L2/L3, neutro, tierra) y
      COLOR, multiplicando los metros reales. Nueva sección en Informe
      técnico, con la nota de la fuente citada.
    - Tests `test_materiales_color_puro.mjs` (cantidadFasesDe,
      sugerirConductoresRol, el desglose real NEC vs. IEC_ES, un
      circuito viejo sin el campo nuevo) + `test_materiales_color_ui.mjs`
      (sugerencia en el formulario, el aviso de convención en el
      informe, corregir el neutro a mano y verlo desaparecer).

### 7. Vincular equipos por ID (C1-E1, C1-E2) en Plano y Diagrama unifilar — RESUELTO (Parte A y B)
- **De dónde salió:** usuario, 2026-12-06, probando en su PC —
  propuesta propia para simplificar cómo se vinculan los equipos.
- **La idea original:** en el Plano, colocar símbolos genéricos (caja
  de breaker/panel, punto de luz, interruptor, tomacorriente, puesta a
  tierra, equipo especial de autoconsumo) y, al tocar uno, asignarle
  el equipo real por un ID corto (ej. "C1-E1", "C1-E2" = circuito
  1/equipo 1, circuito 1/equipo 2) en vez de elegirlo de una lista
  larga. La MISMA filosofía aplicada al Diagrama unifilar: tocar
  TD-01 → agregar C1 → elegir tipo de protección → vincular equipo
  (toma, punto de luz, mixto, motor/alto consumo) sin salir de ahí.
- **Alcance ya acotado (2026-12-06, 2 preguntas cerradas con el
  usuario — diseño cerrado, listo para implementar):**

  **Parte A — Plano: el ID es solo un selector rápido, NO crea nada
  nuevo.** Confirmado: "C1-E1" vincula a un equipo YA creado en
  "Circuitos y resultados" — nunca crea un equipo ahí mismo pidiendo
  datos eléctricos (eso violaría la regla de "Plano es vista, nunca
  entrada paralela de datos"). Es un cambio de UI chico, sin tocar
  modelo de datos ni arquitectura:
  - El circuito ya tiene una "Etiqueta" editable (ej. "C1", sugerida
    por defecto, el usuario puede renombrarla — si la renombra, el ID
    compuesto simplemente refleja esa etiqueta, ej. "Cocina-E1", y
    sigue siendo válido).
  - Falta un índice corto POR EQUIPO dentro de su circuito (E1, E2...
    según el orden en que se agregaron) — se calcula al vuelo a partir
    del array de equipos del circuito, no se guarda como campo nuevo
    (mismo criterio que otras etiquetas calculadas ya existentes en el
    código, p.ej. las de marcador por ambiente).
  - El dropdown existente "¿Equipo ya ingresado?" (en el formulario de
    colocar equipo del Plano) pasa a mostrar el ID compuesto
    ("C1-E1 — luz habitación 2") como PREFIJO del texto de cada
    opción. Esto además da "buscar escribiendo" gratis: el
    `<select>` nativo del navegador salta a la primera opción cuya
    etiqueta visible empieza con lo tecleado, así que escribir
    "C1-E1" ya salta directo a esa opción sin código extra de
    búsqueda.
  - Implementación: función pura que compute el índice E# por
    circuito + el string del ID, usada al armar las opciones del
    `<select>`. Sin tocar el modelo canónico, sin tocar Diagrama.

  **Parte B — Diagrama unifilar: menos pasos/modos para armar la
  cadena.** Confirmado: el objetivo es reducir CUÁNTOS modos/clics
  hacen falta para armar tablero→circuito→protección→equipo — no es
  un problema de "encontrar el nodo" (eso ya se resolvió hoy con
  Autoorganizar + "Ajustar", ver items 3 y 4 arriba). Hoy son 3 modos
  separados: "Agregar nodo" (crea un nodo suelto, sin padre) → cambiar
  a modo "Conectar" (clic origen + clic destino) → "Vincular" (clic
  nodo, elegir la entidad real de una lista). Rediseño propuesto:
  - Al hacer clic en un nodo YA existente (ej. TD-01), aparece una
    acción contextual nueva "+ Agregar hijo aquí" (al lado de donde
    hoy aparece la UI de "Vincular" al hacer clic en un nodo).
  - Esa acción abre el MISMO formulario de "agregar nodo" (tipo +
    nombre) que existe hoy, pero con el origen precargado y fijo = el
    nodo que se tocó. Al confirmar, crea el nodo nuevo Y la conexión
    al padre en un solo paso (hoy son 2 acciones separadas: crear nodo
    suelto + entrar a modo Conectar).
  - El paso de "Vincular" a la entidad real (circuito/equipo/tablero)
    sigue existiendo igual que hoy — solo que ahora se llega a él
    inmediatamente después de crear el nodo hijo, sin salir del flujo
    ni cambiar de modo global.
  - Esto no cambia el modelo de datos del Diagrama (sigue siendo nodos
    + conexiones + vínculo a entidad real) — es una reorganización de
    la interacción: de "3 modos independientes" a "una acción
    contextual por nodo que encadena los mismos 3 pasos".
  - Falta por definir mañana, ya con el componente abierto: el detalle
    exacto de dónde aparece el botón "+ Agregar hijo aquí" en la UI
    (mismo lugar que el "Vincular" actual, probablemente) y si los
    modos "Agregar nodo"/"Conectar" sueltos se eliminan del todo o
    quedan como alternativa para casos sin padre claro (ej. el primer
    nodo del diagrama, la fuente de energía). Esto es detalle de
    implementación, no decisión de diseño pendiente.

- **Implementado (2026-12-09):**
  - **Parte A:** nueva función pura `idCortoEquipo` (`modules/etiquetado/
    index.ts`, expuesta en `App.etiquetado.idCorto`) — a diferencia de
    `Equipo.etiqueta`/`sugerirEtiquetaEquipo` (una SUGERENCIA fija al
    crear el equipo, que queda vieja si el circuito se renombra
    después), este ID se recalcula SIEMPRE al vuelo a partir de la
    etiqueta ACTUAL del circuito + la posición del equipo en su array
    (nunca un campo nuevo). `PlanoInteligente.tsx` lo usa como prefijo
    en `etiquetaEntidadEquipo` — alcanza a los 4 selectores de equipo
    del Plano que ya reusaban esa función (no solo "¿Equipo ya
    ingresado?"). Tests `test_id_corto_equipo_puro.mjs` +
    `test_id_corto_equipo_ui.mjs` (incluye el caso de renombrar el
    circuito y ver el prefijo actualizarse).
  - **Parte B:** nuevo modo "+ Hijo" en `DiagramaUnifilar.tsx` — clic en
    un nodo existente lo fija como padre; el mismo formulario de tipo/
    nombre que ya tenía "+ Agregar" crea el nodo hijo Y la conexión al
    padre en un solo paso ("Crear y conectar"), encadenando directo al
    paso de "Vincular" si el tipo elegido admite entidad real. Los
    modos "Agregar"/"Conectar" sueltos NO se eliminaron (quedan para el
    primer nodo del diagrama, que no tiene padre). Bug real encontrado
    y corregido en el camino: `crearNodoDiagrama` + `crearConexionDiagrama`
    por separado, en el mismo handler, reventaba con "el nodo de
    destino no existe" — `crearConexionDiagrama` valida contra el
    `nodosDiagrama` de React, que todavía no incluye el nodo recién
    creado (estado async). Nueva `crearNodoDiagramaConPadre`
    (useCircuitos.ts) valida contra un array LOCAL ya actualizado y
    dispara ambos `setState` juntos. Test `test_diagrama_agregar_hijo_ui.mjs`.

### 8. Re-evaluar si "Red local" debe seguir siendo una Fuente de energía declarable — RESUELTO
- **De dónde salió:** usuario, 2026-12-06, probando en su PC — al
  preguntarle por qué "Red local" seguía figurando en "Declarar fuente
  de energía" si el formulario de crear TABLERO ya pide esos mismos
  datos (distancia/material) para la opción implícita "— Red eléctrica
  local (acometida/poste) —", el propio usuario se replanteó la
  pregunta de fondo: *"es necesario que 'Red local' siga figurando en
  la declaración de fuentes de energía... en la configuración de dicha
  fuente es necesario que siga representándose la opción de conexión
  principal? ahora que lo pienso sí es necesario en caso que 'Red
  local' no sea la fuente principal, hay que pensar y volver a evaluar
  esta parte"*.
- **Por qué no se tocó hoy:** el propio usuario pidió pausarlo para
  pensarlo con calma, no es un bug — hay 2 caminos de "Red local" hoy
  que no quedaron claros ni para él ni evaluados a fondo:
  1. La opción IMPLÍCITA del selector de Tablero ("— Red eléctrica
     local (acometida/poste) —", valor `""`) — sin declarar nada,
     siempre disponible, con su propia distancia/material por tablero
     (arreglado hoy, ver 🐛 2026-12-06 más arriba).
  2. Una Fuente de energía EXPLÍCITA de tipo `red_local` (creable desde
     "Declarar fuente de energía") — pensada originalmente (ver
     `modules/origen/fuentesEnergia.ts`) para el caso donde la red local
     NO es la principal (ej. conmuta con generador/batería y necesita
     su propio Rol/datos como fuente secundaria o auxiliar).
- **Qué falta:** decidir si (1) y (2) deben seguir coexistiendo tal
  cual, si (2) debería SOLO ofrecerse cuando hace falta declarar un rol
  distinto a "principal" (ocultarla del todo si no), o si hay que
  unificar el concepto. Conversación de diseño propia, no implementar
  sin volver a hablarlo.
- **Hallazgo al repasar el código (2026-12-10):** `rol`
  (principal/secundaria/auxiliar) es HOY puramente informativo — no
  cambia ningún cálculo ni decide qué tablero usa qué fuente (eso lo
  decide `tableroPadreId`, tablero por tablero, aparte). Cuando la red
  local es la ÚNICA fuente, declararla explícita es exactamente la
  MISMA data (distancia/material) que el tablero ya pide por su opción
  implícita — pura redundancia, confirmando la sospecha del usuario.
- **Decisión (`AskUserQuestion`):** ocultar "Red local" de "Declarar
  fuente de energía" mientras sea la única fuente posible — aparece
  recién cuando ya hay otra fuente (Batería/Generador) declarada, que
  es el caso real donde sirve (conmutación, declarar su rol/horario
  junto a las demás). No se unifica ni se elimina la opción implícita
  del tablero (sigue el flujo mínimo de siempre para el caso común).
- **Implementado:** `PanelFuentesEnergia.tsx` filtra el pill "Red
  local" del formulario de CREAR (no del de editar una ya existente,
  que no se toca) según `fuentesEnergia.some(f => f.tipo !== "red_local")`,
  con una nota aclaratoria cuando se oculta. Ninguna "Red local" ya
  creada se borra ni se ve afectada — solo se oculta la opción de
  crear una NUEVA cuando no hace falta. Test `test_panel_fuentes_ui.mjs`
  actualizado (orden de creación invertido: Generador primero, Red
  local después, que es como ahora se puede usar de verdad).

### 9. Detección automática de "carga no lineal" por equipo (con confirmación del instalador) — RESUELTO
- **De dónde salió:** usuario, 2026-12-06, al decidir cómo marcar
  "carga no lineal" para el cálculo del neutro en trifásico (NEC
  310.15(E)(1)(3), ver REGISTRO_DE_CAMBIOS.md) — eligió la casilla
  manual por ahora, pero pidió explícitamente que en futuras versiones
  se detecte sola: *"en futuras versiones quiero que se haga de manera
  automática, y con la confirmación de los datos con el electricista o
  instalador encargado"*.
- **Ya implementado (base sobre la que construir esto):** casilla
  manual "¿Carga no lineal?" en `FormularioEquipo.tsx`, campo
  `Equipo.cargaNoLineal`, y `mayoriaCargaNoLineal()` en
  `modules/motor/cargaCombinada.ts` (compara potencia real no lineal
  vs. total del circuito — "mayoría" es más de la mitad, no presencia).
- **Decisión de alcance (`AskUserQuestion`, 2026-12-10):** "sugerencia
  sin marcar, un clic para confirmar" — la casilla NUNCA se marca sola
  (`Equipo.cargaNoLineal` sigue en `false` hasta que el instalador haga
  clic), descartando la alternativa de pre-marcarla automáticamente.
- **Implementado:** `sugerirCargaNoLineal` (nuevo,
  `modules/motor/deteccionCargaNoLineal.ts`, expuesto en
  `App.motor.sugerirCargaNoLineal`) — mismo patrón que
  `elegirSimboloEquipo` (`modules/diagrama/seleccionSimbolo.ts`):
  heurística pura por palabras clave con singular Y plural explícitos
  (mismo cuidado que el bug de `\b` roto por la "s" final, ya
  encontrado en esa otra heurística). Lista acotada a lo que el propio
  usuario citó (LED, variador/VFD, electrónico, fuente conmutada) +
  inversor/balasto electrónico (mismos ejemplos de libro de texto,
  ambos son fuentes conmutadas) — deliberadamente NO exhaustiva, para
  no entrenar al instalador a ignorar la sugerencia a fuerza de falsos
  positivos. `FormularioEquipo.tsx` muestra un aviso con la palabra
  clave detectada y un botón "Marcar" mientras la casilla sigue sin
  marcar; desaparece al marcarla, reaparece si se desmarca después.
  Tests `test_sugerencia_carga_no_lineal_puro.mjs` +
  `test_sugerencia_carga_no_lineal_ui.mjs`.

### 10. Distancia del conmutado: el desvío físico por el interruptor no se mide solo — RESUELTO
- **De dónde salió:** usuario, 2026-12-07, revisando cómo DEC
  interpreta la distancia de un circuito/equipo.
- **El hueco:** un interruptor conmutado controla una luminaria
  (`controlaMarcadorIds`, ver `modules/plano/tipos.ts`), pero esa
  relación es puramente LÓGICA/documental — no alimenta ningún
  cálculo de distancia. Si el conductor real va panel → interruptor →
  luminaria (desvío físico real), DEC solo mide ese desvío si el
  usuario traza la ruta en el Plano pasando literalmente por donde
  está el interruptor. Si traza un camino directo panel→luminaria
  (ignorando el desvío), la distancia calculada queda corta —
  silenciosamente, sin ningún aviso.
- **Qué falta:** decidir si vale la pena detectar el caso (interruptor
  conmutado "en el camino" entre tablero y su luminaria controlada) y
  sumar el desvío automáticamente, o si alcanza con una nota/aviso que
  recuerde trazar el desvío a mano cuando aplique. Dos formas
  razonables de resolverlo — antes de programar, decidir con el
  usuario cuál prefiere (candidato a `AskUserQuestion`).
- **Decisión de alcance (`AskUserQuestion`, 2026-12-10):** aviso/nota,
  SIN detectar geometría — no se intenta reconstruir ni medir si la
  ruta trazada pasa cerca del interruptor o no (eso requeriría inventar
  un trazo que el instalador no dibujó, contra el criterio de que el
  Plano es la verdad trazada por él).
- **Implementado:** nueva `advertenciasDesvioConmutado` (useCircuitos.ts)
  — dispara siempre que un interruptor controla una luminaria
  (`controlaMarcadorIds`, cualquier tipo de interruptor), universal
  (no depende de la normativa activa, es práctica de instalación, no
  cita legal). Mismo patrón dual de siempre (Plano junto al marcador +
  "Circuitos y resultados" junto al equipo) que ya usan GFCI/AFCI. Test
  `test_desvio_conmutado_ui.mjs`.
- **De paso, bug real encontrado y corregido:** los avisos de GFCI/AFCI
  (Plano y "Circuitos y resultados") seguían citando los checkboxes
  "Protegido por GFCI"/"Protegido por AFCI" que se eliminaron ayer al
  consolidar `Circuito.proteccionFalla` (BACKLOG item 16) — quedaron
  stale, apuntando a un campo que ya no existe. Corregido para citar
  el selector nuevo ("Protección contra falla del breaker").

### 11. Auditoría de citas REBT (2026-12-07) — RESUELTA, ambos hallazgos cerrados
- **De dónde salió:** usuario pidió revisar todas las citas de
  normativa europea (ITC-BT) del código — auditoría de las 16
  secciones citadas, vía fork de investigación + verificación propia
  con WebSearch; cerrada con 4 archivos que aportó el usuario
  (`UNE.docx`, `ITC_BT19.docx`, `ITC_BT23.docx` — transcripciones de su
  propia investigación previa — y el PDF oficial del BOE, "Reglamento
  electrotécnico para baja tensión e ITC", edición consolidada con
  última modificación 3-sep-2025, fuente PRIMARIA usada para confirmar
  ambos puntos).
- **Resultado general:** la gran mayoría ya estaba bien — ITC-BT-07
  (profundidad enterrada), ITC-BT-21 (diámetro de tubo), ITC-BT-25
  (máx. 5 circuitos/diferencial), ITC-BT-19 §2.2.2 (caída de tensión
  3%/5%), ITC-BT-10 (Tabla 1 simultaneidad), ITC-BT-27 (volúmenes de
  baño), ITC-BT-47/48 (motores/transformadores) — todas confirmadas,
  varias con cita literal ya verificada en sesiones anteriores.
- **Hallazgo 1 — ITC-BT-23/DPS — CONFIRMADO: sin cambios de código.**
  Se leyó el texto oficial de ITC-BT-23 directamente del PDF del BOE
  (págs. 149-151 de la edición, actualizada a 3-sep-2025). El texto EN
  VIGOR hoy (2026-12-07) sigue siendo la estructura "clásica": objeto
  limitado a sobretensiones TRANSITORIAS (rayo, maniobras, defectos de
  red — nunca menciona "temporales"/rotura de neutro), 4 categorías
  (I-IV), y DPS exigido solo en "situación controlada" (según tipo de
  acometida/riesgo), nunca obligatorio sin análisis de riesgo. Esto
  coincide EXACTAMENTE con el modelo "¿Lleva DPS?" opcional +
  Clase I/II/III que ya tiene DEC — no hay ninguna revisión en vigor
  que obligue a cambiarlo. La revisión que haría el DPS obligatorio en
  todo caso (con "sobretensiones temporales" como concepto nuevo) sigue
  en trámite, NO publicada en el BOE a la fecha de este reglamento
  consolidado — nada que hacer por ahora; revisar de nuevo si el
  usuario ve que se publica.
- **Hallazgo 2 — cita "ITC-BT-19 Tabla B" — CONFIRMADO mal atribuida,
  CORREGIDA.** Se leyó el texto oficial de ITC-BT-19 §2.2.3 (pág. 126
  del PDF del BOE): dice literalmente "las intensidades máximas
  admisibles se regirán en su totalidad por lo indicado en la Norma UNE
  20.460-5-523... así como para conductores enterrados, consultar la
  Norma UNE 20.460-5-523" — ITC-BT-19 NO publica ninguna tabla de
  agrupamiento propia, solo remite a la norma UNE. Se corrigió la
  etiqueta en `shared/data/canalizacionREBT.ts`,
  `modules/motor/instalacionEnterradaREBT.ts`, `PanelTableros.tsx` (UI
  y comentarios) y los 2 tests que mencionaban la cita vieja —
  "ITC-BT-19 Tabla B" → "UNE 20.460-5-523" (sucesora armonizada:
  UNE-HD 60364-5-52, Anexo C). **Los valores numéricos de la tabla NO
  se tocaron** — no hay forma de confirmarlos palabra por palabra
  contra el texto de la propia norma UNE (de pago, no está dentro del
  reglamento consolidado del BOE); solo se corrigió de qué norma vienen.
  `npx tsc --noEmit` limpio tras el cambio.

### 12. Puesta a tierra — hueco grande encontrado (2026-12-08), conductor de protección RESUELTO (NEC/CIEN incluido)
- **De dónde salió:** "sigamos revisando el núcleo, busquemos más
  huecos" — auditoría dedicada a puesta a tierra, a pedido del usuario
  tras cerrar el item 6 (caja de empalme).
- **Hallazgo:** "Puesta a tierra" era puramente un símbolo decorativo
  (`puesta_tierra` en `bibliotecaComponentes.ts`, `entidadVinculada:
  null`) — CERO dato real en todo el programa. Ni el `Circuito` tenía
  campo de conductor de protección (si lleva uno, ni su sección), ni
  existía la tabla REBT de sección mínima (ITC-BT-19 §2.3, Tabla 2) ni
  el equivalente NEC (Tabla 250.122), ni cálculo de electrodo/
  resistencia de tierra, ni se registraba el esquema de red (TN-S/
  TN-C/TT/IT) en ningún lado — a pesar de que GFCI/diferencial dependen
  conceptualmente de que exista una puesta a tierra funcional.
- **Decisión del usuario (`AskUserQuestion`):** para esta versión de
  entrega, resolver solo la opción recomendada — **conductor de
  protección por circuito**. El electrodo/resistencia de tierra y el
  esquema de red (TN/TT/IT) quedan para la PRÓXIMA versión, como
  solución más estructural — "me gusta mucho más que sea seguro este
  programa".
- **Implementado — conductor de protección por circuito:**
  `Normativa.seccionConductorProteccion` (campo opcional del contrato,
  `modules/normativa/tipos.ts`), implementado SOLO para IEC_ES
  (`modules/normativa/iec/es.ts`) con la Tabla 2 de ITC-BT-19 §2.3,
  texto oficial leído directo del BOE (edición consolidada, última
  modificación 3-sep-2025): S≤16→S, 16<S≤35→16, S>35→S/2 (rama no
  alcanzable todavía con el catálogo actual, que no pasa de 35mm², pero
  implementada correcta igual). `ResultadoCircuitoOk.seccionProteccion`
  /`.areaMm2Proteccion` (null si la normativa no lo define todavía).
  Visible en "Circuitos y resultados" (`PE=X mm²` junto a la sección) y
  en el Informe técnico (`(PE X mm²)` en la columna Calibre). Tests
  `test_conductor_proteccion_puro.mjs` + `test_conductor_proteccion_ui.mjs`.
- **NEC/CIEN — RESUELTO (2026-12-09):** `seccionConductorProteccionNEC`
  (`modules/normativa/nec.ts`) implementa la Tabla 250.122 por amperaje
  del breaker (no por sección de fase — estructura distinta a REBT),
  cubriendo las filas 15-200A alcanzables con `BREAKERS_NEC` (las filas
  300-6000A de la tabla oficial no son alcanzables hoy, igual criterio
  que la rama ">35mm²" de REBT). El contrato
  `seccionConductorProteccion` se extendió con dos parámetros opcionales
  (`breakerA`, `material`) que REBT ignora. CIEN la hereda
  automáticamente por el spread `{...NEC}` — su propia nota de
  validación ya confirmaba que adopta "la misma estructura y
  numeración de artículos que el NEC (Arts. 100-250)", lo que cubre el
  Art. 250 usado acá.
  - **Fuente y verificación:** el usuario subió un documento de
    investigación propio (`Puesta_a_tierra_según_el_NEC.docx`) que el
    propio texto admitía no haber verificado contra el NEC vigente. Se
    contrastó cada fila contra 2 rondas de búsqueda web independiente
    (10+ fuentes secundarias coincidentes entre sí) — mismo criterio ya
    usado para la ampacidad NEC (sin acceso directo al texto NFPA 70,
    que es de pago). El docx tenía errores reales en varias filas (ej.
    400A cobre decía "3/0 AWG"; el valor verificado y usado es "3
    AWG") — NO se usó el docx, se usaron los valores de las fuentes
    cruzadas. Valores finales (15-200A): 15A→Cu14/Al12,
    20A→Cu12/Al10, 30-60A→Cu10/Al8, 100A→Cu8/Al6, 200A→Cu6/Al4.
  - Tests extendidos: `test_conductor_proteccion_puro.mjs` (tabla +
    integración NEC/CIEN) y `test_conductor_proteccion_ui.mjs` (NEC
    ahora muestra `PE=14 AWG` / `(PE 14 AWG)`, antes no mostraba nada).
- **Qué falta (explícitamente pospuesto a la próxima versión):**
  - Lo mismo para alimentadores/tableros (`calcularAlimentador.ts` no
    pasa por este cálculo todavía — hoy es solo por circuito).
  - Electrodo/resistencia de tierra a nivel de proyecto completo (tipo
    de electrodo, resistividad del terreno, fórmulas R=0,8ρ/P / ρ/L /
    2ρ/L, límites 24V/50V — todo esto SÍ está en el texto oficial del
    BOE que ya leímos, §9-12 de la parte general del reglamento, pero
    no implementado).
  - Esquema de red (TN-S/TN-C/TT/IT) — no se registra en ningún lado;
    de esto depende tanto la sensibilidad exigida al diferencial como
    si el neutro puede combinarse con la protección (conductor CPN,
    ITC-BT-24).

### 13. Cortocircuito — Icu vs. Icc e Icc mínima, AMBOS RESUELTOS
- **De dónde salió:** "sigamos con cortocircuito" — auditoría dedicada
  tras cerrar el item 12 (puesta a tierra).
- **Resultado general:** la física del módulo (`modules/motor/
  cortocircuito.ts`) está muy bien hecha — fórmulas verificadas contra
  ejemplos numéricos reales, reparto R/X con tabla X/R citada,
  `TableroMediator.cortocircuitoDesdeTablero` recorre toda la cadena
  ascendente sumando la impedancia de cada alimentador (más completo
  de lo que el comentario de cabecera del archivo sugería — quedó
  desactualizado, no se corrigió en esta ronda por no afectar ningún
  cálculo). Dos huecos reales encontrados, ambos del mismo tipo: se
  calculaba el dato pero nunca se usaba para validar nada automático.
- **Hallazgo 1 — Icu nunca se comparaba contra la Icc — RESUELTO.**
  `verificarCapacidadInterrupcion(iccA, capacidadInterrupcionKA)`
  existía, lista y correcta, pero NUNCA se llamaba desde la app real —
  no había ningún campo para guardar la capacidad de interrupción
  (Icu, kA) de ningún breaker, así que el aviso solo le decía al
  instalador "verificá vos mismo". Decisión del usuario (confirmada
  con `AskUserQuestion`): el dato vive en 2 lugares, porque son 2
  dispositivos físicos distintos que ven la MISMA Icc del tablero —
  - `Circuito.capacidadInterrupcionKA` (Icu del breaker de CADA
    circuito — idea original del usuario: "representa el poder de
    corte de los circuitos... vinculado con la sensibilidad del
    interruptor"). Mismo patrón documental que `curvaDisparo`
    (`modules/validacion/tipos.ts`, `formularios.ts`, `plantillas.ts`,
    campo nuevo en `FormularioCircuito.tsx`).
  - `Tablero.capacidadInterrupcionIGAKA` (Icu del IGA — el interruptor
    general del tablero es OTRO dispositivo distinto, y el aviso ya
    existente literalmente decía "verificar que el interruptor de
    **este tablero**..."). Mismo patrón que `polosIGA`
    (`modules/tablero/tipos.ts`/`index.ts`, campo nuevo en el
    formulario "Editar tablero" de `PanelTableros.tsx`).
  - `BloqueCortocircuito` (PanelTableros.tsx) ahora compara la Icc real
    contra el Icu del IGA y el de CADA circuito del tablero, mostrando
    ✓/✗ explícito, o un aviso neutro (no es un error) cuando falta el
    dato en vez de inventar nada. Tests
    `test_capacidad_interrupcion_puro.mjs` + `test_capacidad_interrupcion_ui.mjs`.
- **Hallazgo 2 — Icc MÍNIMA, nunca calculada — RESUELTO (2026-12-09).**
  Las fórmulas tenían un parámetro `factorC` (IEC 60909: c≈1.0 caso
  máximo para capacidad de ruptura — lo único que se usaba — vs. c≈0.95
  caso mínimo, para verificar que la protección SÍ dispara ante una
  falla en el extremo MÁS LEJANO de un circuito) que nunca se llamaba
  con otro valor que el default.
  - **Decisión de alcance (`AskUserQuestion`):** comparar la Icc mínima
    contra el disparo magnético GARANTIZADO de la curva declarada por
    circuito (`Circuito.curvaDisparo`, B/C/D) — ✓/✗ automático, mismo
    patrón que el Icu/Icc del hallazgo 1. Si el circuito no declaró
    curva, se expone igual el dato (útil de por sí) pero sin comparar
    nada (no se inventa una curva).
  - **Multiplicadores verificados (IEC 60898-1):** B=5×In, C=10×In,
    D=20×In — el límite SUPERIOR de cada rango (3-5/5-10/10-20×In), no
    el inferior: es el único valor que garantiza que CUALQUIER unidad
    conforme a la norma (dentro de tolerancia de fabricación) dispare
    instantáneo. Verificado cruzando 2 fuentes independientes Y
    retro-calculado contra una tabla real de Zs máxima (Eaton, BS EN
    60898, 230V/0,4s/32A): 1,44Ω (B) y 0,72Ω (C) — exactamente
    230V/(5×32A) y 230V/(10×32A), confirmando el límite superior.
  - **Implementado:** `TableroMediator.cortocircuitoDesdeTablero` ahora
    acepta `factorC` (default 1.0, sin romper a los llamadores
    existentes del hallazgo 1) y expone `rTotalOhm`/`xTotalOhm`
    (impedancia acumulada hasta la barra). Nueva
    `TableroMediator.iccMinimaCircuito(circuitoId, ...)`: reusa eso con
    `factorC:0.95`, encadena la impedancia PROPIA del circuito hasta su
    extremo (su propia distancia/material/sección ya dimensionada,
    mismo patrón que cada alimentador de la cadena) usando las
    fases/tensión del CIRCUITO (no del transformador — un mono colgado
    de un origen trifásico falla línea-neutro en SU propio extremo), y
    compara contra `verificarDisparoMinimo` (nuevo, `cortocircuito.ts`).
    `BloqueCortocircuito` (PanelTableros.tsx) muestra el aviso real
    (✗ circuitos con curva insuficiente / aviso neutro para los sin
    curva declarada). Tests `test_icc_minima_puro.mjs` +
    `test_icc_minima_ui.mjs`.

### 14. Diagrama unifilar automático — nodo "Circuito (PIA)" integrado; ciclos indirectos pospuesto
- **De dónde salió:** "sigamos con el diagrama unifilar automático" —
  auditoría dedicada tras cerrar el item 13 (cortocircuito).
- **Hallazgo 1 — referencia rota, YA RESUELTO.** El catálogo
  (`bibliotecaComponentes.ts`) tenía un comentario que decía "Integrarlo
  a la sincronización automática es trabajo aparte (ver BACKLOG.md)"
  desde que el tipo "circuito" se mudó del Plano al Diagrama
  (2026-12-03) — pero esa entrada NUNCA existió acá, quedó como una
  referencia rota. El hueco real: `sincronizarCadenaProteccionREBT`
  (botón "↻ Cadena de protección REBT") conectaba los equipos directo
  IGA→Barra→(Diferencial)→Equipo, saltándose por completo el nodo
  "Circuito (PIA)" que representa el breaker de cada circuito — el
  instalador tenía que colocarlo y cablearlo a mano, y un equipo nuevo
  agregado después se auto-conectaba otra vez salteándoselo. **Resuelto
  (2026-12-08):** la sincronización ahora inserta un nodo "circuito"
  (reusado por `circuito.id`, uno por circuito — no uno por equipo)
  entre el Diferencial/Barra y cada equipo, mismo patrón idempotente
  que ya usaba Diferencial. Test ampliado en
  `test_cadena_proteccion_rebt_ui.mjs` (C1 con diferencial, C2 sin
  diferencial, ambos verificados + idempotencia).
  - **Limitación compartida que SIGUE (diferencial y circuito por
    igual, no se tocó):** si el instalador coloca a mano un nodo
    "circuito"/"diferencial" vinculado a la entidad real pero SIN
    conectarlo a nada todavía, la sincronización no lo encuentra
    (busca por conexión existente, no por entidadId suelto) y crea uno
    nuevo — queda un nodo duplicado sin cablear. Preexistente (no lo
    introdujo este cambio), de alcance aparte si se quiere resolver.
- **Hallazgo 2 — ciclos indirectos en el grafo del diagrama, POSPUESTO
  por decisión del usuario.** `validarConexion` (modules/diagrama/
  index.ts) solo bloquea la auto-conexión directa (A→A) y respeta
  cardinalidad/reglas de categoría — pero nunca verifica alcanzabilidad
  transitiva, así que en teoría se podría cerrar un ciclo indirecto
  (A→B→C→A) sin ningún aviso, si la cardinalidad y las categorías lo
  permiten en cada paso. Como el Diagrama es puramente documental (no
  alimenta ningún cálculo — ARCHITECTURE.md §9), esto no corrompe
  ningún resultado, solo permitiría dibujar una topología sin sentido
  eléctrico. El usuario decidió no atacarlo ahora (prioridad baja, dado
  que no afecta seguridad ni cálculos) — si se retoma, la solución es
  una verificación de alcanzabilidad (DFS/BFS desde el destino
  propuesto, buscando si ya puede llegar al origen) agregada a
  `validarConexion`.

### 15. Para la próxima sesión (2026-12-08, anotado al cerrar por hoy) — LOS 3 PUNTOS RESUELTOS (2026-12-09)
- **Puesta a tierra, NEC/CIEN:** el usuario trae el material para
  verificar la Tabla 250.122 (sección mínima del conductor de
  protección según amperaje del breaker) y el equivalente CIEN — cierra
  el item 12 (hoy solo IEC_ES quedó implementado, a propósito, por
  falta de fuente verificada para NEC/CIEN).
- **Icc mínima:** retomar el item 13 (coordinación de disparo en el
  extremo de un circuito largo, factorC≈0.95 IEC 60909) — pospuesto hoy
  por decisión del usuario, sigue pendiente de alcance (¿a nivel de qué
  circuitos aplica? ¿qué margen de disparo se exige?).
- **Selección explícita del tipo de protección POR CIRCUITO (idea
  nueva del usuario, sin programar todavía):** al ingresar un circuito,
  elegir qué protección usará — bajo NEC/CIEN, 3 opciones (GFCI, AFCI,
  "dual protection" — breaker combinado GFCI+AFCI, existe como
  producto real); bajo REBT, por curva de disparo (ya existe
  `Circuito.curvaDisparo` B/C/D — a definir si esto es lo mismo o un
  concepto nuevo). Objetivo del usuario: "hacer más precisa la
  selección de protecciones para cada circuito, dependiendo del
  requerimiento de esa instalación en particular". Falta definir en la
  próxima sesión: cómo se relaciona esto con lo YA existente
  (`Equipo.proteccionAFCI`/`proteccionGFCI` por EQUIPO — ver
  conversación sobre el "conflicto" AFCI-por-circuito vs GFCI-por-equipo,
  BACKLOG histórico — y `Circuito.curvaDisparo` para REBT), para no
  duplicar un concepto que ya tiene dueño en otro nivel.

### 16. Protección contra falla por circuito (GFCI/AFCI/Dual) — RESUELTO, con una corrección a la Icc mínima de ayer
- **De dónde salió:** 3er punto de la agenda del item 15 — "un pequeño
  formulario cuando se esté ingresando los datos de los circuitos" para
  elegir el tipo de protección (usuario, 2026-12-09).
- **Duda planteada por el usuario, CONFIRMADA investigando:** "los
  breaker americanos (NEC, CIEN) no utilizan curvas de corte, ¿podés
  confirmarlo?" — cierto en lo esencial. Los breakers NEC/CIEN típicos
  de tablero (Square D QO, Eaton BR/CH) NO llevan clasificación B/C/D
  (eso es un concepto de MCB tipo IEC 60898). Sí existen breakers
  "dual-listados" UL 489/1077 + IEC 60898 (comunes en tableros de
  control/industrial) que SÍ la llevan, pero con umbrales algo
  distintos a los IEC (ej. curva C arranca en 7×In según un fabricante,
  no 5×In) — no universal, no verificado.
  - **Corrección a la Icc mínima (BACKLOG item 13, implementada ayer):**
    el ✓/✗ contra el disparo magnético de la curva quedó **gateado a
    `normativa.familia === "IEC"`** en `TableroMediator.
    iccMinimaCircuito` — los multiplicadores verificados (5/10/20×In)
    son IEC 60898, no confirmados para NEC/CIEN. `iccMinA` (física
    pura) sigue calculándose para cualquier normativa.
  - **El selector "Curva de disparo" en sí (`Circuito.curvaDisparo`,
    FormularioCircuito.tsx) sigue visible para TODAS las normativas,
    sin gatear** — tiene otro uso previo e independiente (advertencia
    "motor en curva B", 2026-12-06, `validarCircuito`) que no depende
    de los multiplicadores IEC exactos, solo de la idea general de que
    una curva "rápida" no tolera el arranque de un motor. Gatearlo a
    IEC por el error de arriba rompió esa advertencia bajo NEC —
    detectado por `test_tipo_equipo_nec_ui.mjs`, corregido en la misma
    ronda.
- **Decisión de alcance (`AskUserQuestion`):** nuevo `Circuito.
  proteccionFalla` ("" | "GFCI" | "AFCI" | "DUAL"), gateado a NEC/CIEN
  en la UI — es el equivalente NEC/CIEN de "curva" (que para REBT ya
  cubre junto con el Tipo del Diferencial AC/A/F/B). **Consolida y
  reemplaza** 2 campos sueltos que había antes para la misma idea:
  `Circuito.proteccionAFCI` (boolean) y `Equipo.proteccionGFCI`
  (boolean, uno por cada equipo) — partidos entre 2 niveles distintos
  del modelo, ahora un solo dato por circuito.
  - **Migración:** `migrarProteccionFalla` (modules/validacion/
    formularios.ts, expuesta en `App.validacion`) combina los 2 campos
    viejos de un proyecto guardado ANTES de este cambio — AFCI del
    circuito + GFCI de CUALQUIERA de sus equipos → "DUAL"; solo uno de
    los 2 → ese; ninguno → "" (no se inventa un valor). Se corre UNA
    sola vez al abrir el proyecto (`aplicarProyectoCargado` en
    useCircuitos.ts). Un circuito que YA trae `proteccionFalla` (creado
    después de este cambio) no se recalcula.
  - `advertenciasGFCI`/`advertenciasAFCI` (useCircuitos.ts) ahora miran
    `circuito.proteccionFalla` (GFCI/DUAL suprime la de GFCI, AFCI/DUAL
    suprime la de AFCI) en vez de los 2 campos viejos — mismo criterio
    de requerimiento por ambiente de siempre (`requiereProteccionGFCI`/
    `requiereProteccionAFCI`, sin cambios).
  - Tests: `test_migracion_proteccion_falla_puro.mjs` (nuevo, la
    migración en sí) + `test_proteccion_gfci_ui.mjs`/
    `test_proteccion_afci_ui.mjs` (actualizados al selector nuevo) +
    `test_circuito_formulario_passthrough.mjs` (actualizado) +
    `test_icc_minima_puro.mjs` (caso nuevo: NEC con curva declarada no
    compara) + `test_tipo_equipo_nec_ui.mjs` (regresión real detectada
    y corregida, ver arriba).

### 17. Para la próxima sesión (2026-12-09, anotado al cerrar por hoy)
- **De dónde salió:** "dejemoslo aquí por hoy, mañana terminamos el
  BACKLOG" — cierre de sesión tras resolver items 12, 13, 15/16 y 7.
- **Siguiente candidato ya elegido (confirmado con el usuario):** item
  9, detección automática de "carga no lineal" por equipo — heurística
  por palabras clave (LED, variador/VFD, electrónico...) que PRE-MARQUE
  la casilla ya existente (`Equipo.cargaNoLineal`), pidiendo
  confirmación explícita del instalador antes de aplicarla al cálculo.
  Ojo con el bug de plural ya encontrado y corregido en una heurística
  parecida (`\b` de regex roto por la "s" final, ver REGISTRO_DE_CAMBIOS
  2026-12-06) — aplicar el mismo cuidado acá.
- **Lo que sigue después, sin orden fijo todavía (repasar con el
  usuario):** item 4 (etiquetado de conductores — necesita cerrar
  diseño de datos antes de programar), item 8 (re-evaluar "Red local"
  como Fuente de energía — el usuario pidió pausarlo para pensarlo con
  calma) e item 10 (distancia del conmutado — candidato a
  `AskUserQuestion` antes de programar). Items 1 y 2 siguen abiertos
  pero necesitan algo del usuario (una fuente que sigue buscando, un
  PDF reproducible) — no son candidatos para arrancar solos.

### 18. Editar el camino de una ruta de conductor ya trazada moviendo sus vértices — RESUELTO (2026-12-13)
- **De dónde salió:** usuario, 2026-12-10, mismo mensaje donde se diseñó
  el item 4 (etiquetado de conductores) — una idea adicional, separada
  a propósito ("eso da más exactitud topográfica de la instalación").
- **La idea:** una vez trazada una ruta de conductor, poder arrastrar
  UN vértice/nodo individual del camino (no el grupo completo) para
  ajustar por dónde dobla el ducto — como mover la esquina de un
  polígono.
- **Decisión de diseño (usuario, vía AskUserQuestion, 2026-12-13):** si
  el nodo arrastrado es compartido con otra pared/ruta, se mueve TODO
  lo que lo comparte (opción recomendada, elegida sobre "separarlo en
  un nodo nuevo").
- **Resuelto:** nuevo modo "Mover vértice" (grupo "Paredes y
  conductores") en el Plano. No hizo falta ninguna lógica especial de
  "nodo compartido" — los segmentos ya guardan IDs de nodo, no
  coordenadas copiadas, así que `App.plano.moverNodos([nodoId], deltaM,
  nodos)` (ya genérico, pensado desde antes para esto) mueve
  automáticamente todo lo que referencia ese nodo. Mecánica de arrastre
  calcada de "Mover equipo" (`onPointerDown` en el propio nodo, no un
  hit-test de polígono como "Mover ambiente") — los nodos ya se
  dibujaban siempre como círculos, solo les faltaba interactividad.
  Ver `tests/test_mover_vertice_ui.mjs` (traza 2 rutas que comparten un
  nodo en la esquina, arrastra el nodo compartido, confirma que la
  medida en vivo de AMBAS rutas cambia a la vez).

### 19. Backend para uso empresarial — escalón planeado, sin empezar
- **De dónde salió:** usuario, 2026-12-13, el mismo día que publicó
  v1.0.0 y armó el .exe (Tauri) y el APK nativo (Capacitor) — pensando
  ya en el paso que sigue si la app agarra tracción.
- **La idea, en 3 escalones (palabras del propio usuario):**
  1. **Ahora:** nada — DEC sigue 100% local/sin servidor, como está hoy.
  2. **Si hay más demanda:** armar un backend apoyándose en **servicios
     externos** (no se nombró cuál todavía — tipo Supabase/Firebase/
     similar, a decidir cuando llegue el momento), para no gastar
     esfuerzo en infraestructura propia sin necesidad comprobada.
  3. **Más adelante, en paralelo:** evaluar **VPS** como escalón
     intermedio mientras monta **su propia infraestructura** (servidores
     y hardware propios) — la meta de largo plazo es ser dueño de la
     infraestructura, no depender de terceros para siempre.
- **Por qué esto es más que "agregar un backend"**: hoy el README y el
  pie de la propia app prometen explícitamente "no usa cookies ni
  servidor, los proyectos se guardan solo en tu equipo" — un backend
  (aunque sea opcional/para empresas) choca de frente con esa promesa
  si no se diseña con cuidado. Antes de programar nada de esto hace
  falta decidir, como mínimo: ¿opt-in explícito, nunca por defecto?
  ¿"modo local" (como hoy) y "modo con cuenta" conviven como 2 caminos
  separados, o se fusionan? ¿qué datos viajarían y cuáles seguirían
  siendo 100% locales? Nada de esto se decidió todavía — es,
  literalmente, la primera pregunta a responder el día que se retome.
- **Qué falta:** todo — no hay alcance definido, ningún proveedor
  elegido, ningún diseño de qué sincroniza y qué no. Queda anotado acá
  para no perderlo de vista, se retoma el día que haya demanda real
  (criterio explícito del propio usuario: no construir esto a ciegas).

### 20. Repensar el flujo Diagrama/Plano — "Diagrama multifilar", "Diagrama sobre plano" oculta, "Plano de fuerza"/"Plano de luminarias" — RESUELTO (lo que falta: cableado interno del tablero, ver abajo)
- **De dónde salió:** usuario, 2026-12-14, idea suelta mientras se
  trabajaba en otra cosa (el rediseño visual del header/barra) — "se me
  ocurrió una idea interesante", explícitamente pedido solo ANOTAR acá
  antes de seguir con lo que estaba en curso, no implementar todavía.
- **La idea, tal como la planteó:** eliminar la sub-pestaña "Diagrama
  sobre plano" (hoy existe, `VistaCombinadaEsquemas.tsx` — vista de solo
  lectura que superpone el Plano con sus conexiones de diagrama). El
  flujo de trabajo pasaría a ser, en este orden: **Diagrama unifilar →
  Diagrama multifilar → Plano**. Trabajando desde el Diagrama unifilar
  (más el multifilar nuevo) se podría "validar de una vez" el Plano —
  y con eso ya no haría falta la idea pendiente de "conexión de empalme
  dentro del Plano" (el editor de conexión interna nivel 2 del item 6,
  hoy pospuesto — ver más arriba: "qué conductor de cada ducto entrante
  continúa hacia cuál saliente").
- **"Diagrama multifilar", aclarado por el usuario (2026-12-14, con 2
  imágenes de referencia tipo "Mega Tips"/"Mundo da Elétrica" — infografías
  sueltas de redes sociales, NUNCA una fuente normativa, solo ilustran la
  idea):** confirma la sospecha de abajo — sí es una línea POR CONDUCTOR
  real (fase/neutro/tierra por separado, con sus colores), no una línea
  por circuito. Las 2 referencias mostraban: (1) un breaker alimentando 3
  tomacorrientes en cadena, con el conductor de fase/neutro/tierra
  corriendo de uno a otro (no un "home run" individual por toma); (2) un
  interruptor de pared cableado a una lámpara, con fase/neutro/retorno de
  interruptor como 3 conductores distintos y su "ligação interna" (cómo
  se conectan los 2 contactos del interruptor por dentro). En palabras del
  usuario: "se representa el panel eléctrico con todas sus protecciones
  como están conectado y de ahí como se conecta los circuitos con sus
  equipos" — es decir, parte del PANEL (barras, breakers, cómo está
  conectado cada uno) y de ahí sigue el cableado real circuito por
  circuito hasta cada equipo, con cada conductor dibujado por separado.
- **Qué NO existe todavía y hay que diseñar antes de tocar código**
  (la aclaración de arriba responde QUÉ es, pero no estas preguntas):
  - Hoy solo existe el Diagrama **unifilar** (una línea por circuito,
    documental — ARCHITECTURE.md §9). De dónde sale el dato de qué
    terminal/borne de qué breaker conecta a qué conductor (el modelo
    canónico hoy no guarda ese nivel de detalle de conexión física
    interna del tablero) y cómo se relaciona esto con circuitos/equipos/
    tableros ya existentes — nada de esto está definido.
  - **Qué significa "validar el Plano" desde los diagramas** tampoco
    está definido: ¿validar qué, contra qué regla, con qué resultado
    visible para el instalador? Sin esto concretado no se puede ni
    estimar el tamaño del trabajo.
  - **Por qué dejaría de hacer falta la conexión de empalme interna**
    — la conexión entre la validación por diagrama y por qué eso
    reemplaza específicamente esa idea (y no otra cosa del Plano)
    tampoco se explicó todavía; a confirmar con el usuario cuando se
    retome.
  - Eliminar "Diagrama sobre plano" es borrar una función YA
    construida y en producción (no un pendiente) — antes de tocarla
    hace falta una confirmación explícita aparte, no alcanza con esta
    nota.
- **Regla de arquitectura que cualquier diseño de esto tiene que
  respetar** (ARCHITECTURE.md, "anti-bucle tabla ↔ diagrama"): el
  Diagrama y el Plano son VISTAS sobre el modelo canónico, nunca una
  copia paralela de datos eléctricos — un "Diagrama multifilar" nuevo
  no puede ser la excepción.
- **Qué falta:** todo — esto es una idea de producto recién anotada,
  sin AskUserQuestion todavía sobre ninguno de los puntos de arriba. No
  arrancar a programar nada de esto sin pasar primero por esas
  preguntas.
- **Dirección elegida (usuario, 2026-12-20, AskUserQuestion):
  "Mejorar el Plano existente"** — en vez de una vista nueva separada,
  el Plano YA TRAZA las rutas reales de conductor nodo a nodo
  (`RutaConductorPlano`) y ya sabe cuántos vínculos (circuitos/
  tableros) pasan por cada tramo (`conteoVinculosPorSegmento`, item 6
  Parte A) — el multifilar es "lo mismo pero resuelto a conductores
  reales en vez de a un número". Esto resolvió también el punto
  pendiente de arriba ("de dónde sale el dato de conexión física
  interna del tablero"): NO hace falta ese dato para esta primera
  versión — el multifilar se queda en el tramo circuito/tablero→
  equipo, igual que el resto del Plano; el cableado INTERNO del
  tablero (terminal de breaker a barra) sigue sin modelarse, sin
  inventar un dato que el usuario no cargó.
- **RESUELTO — primera versión implementada (2026-12-20):**
  `App.plano.conductoresPorSegmento({rutas, circuitos, tableros,
  normativaActiva})` (PlanoMediator.ts) resuelve cada vínculo de cada
  ruta a su circuito/tablero real y arma, por segmento, la lista de
  conductores físicos reales con su color de
  `Normativa.coloresConductor` (dato YA verificado contra NEC
  200.6/250.119 e IEC 60445, no uno nuevo inventado para esto):
  - circuito: fase = `cantidadFasesDe(fases)` colores L1/L2/L3; neutro/
    tierra SOLO si `circuito.conductoresNeutro/Tierra` ya está cargado
    (si no, no se dibuja — no se inventa un valor que el instalador no
    confirmó).
  - tablero: solo fase (`cantidadFasesDe(tablero.fases)`) — el
    alimentador de un tablero no guarda conductoresNeutro/Tierra
    propios en el modelo hoy, así que ese vínculo no aporta neutro ni
    tierra (mismo criterio: no inventar).
  - Normativa sin `coloresConductor` verificado → `{}`, ningún tramo
    dibuja colores (hoy no aplica a ninguna normativa del catálogo,
    es defensivo para una futura).
  `PlanoCanvas.tsx` dibuja, por cada tramo con conductores resueltos,
  UNA línea paralela por conductor (offset perpendicular al segmento,
  con un halo del color de fondo del Plano para que se distinga en
  tema claro u oscuro) en vez de la línea genérica punteada de antes;
  un tramo sin vínculos (o sin esquema de color) sigue con la línea
  genérica — automático, sin un toggle nuevo (mismo criterio que la
  insignia "N×" de conteoVinculosPorSegmento). Mapa color→hex
  (`HEX_POR_NOMBRE_COLOR` en PlanoCanvas.tsx) es solo para PINTAR el
  nombre ya verificado, nunca una cita normativa en sí misma. Prueba:
  `tests/test_plano_multifilar.mjs`.
- **RESUELTO — "Diagrama sobre plano" ocultado, "Diagrama multifilar"
  en su lugar (usuario, 2026-12-20: "vamos con ocultar Diagrama sobre
  plano y poner multifilar en su lugar"):** nueva constante
  `MOSTRAR_DIAGRAMA_SOBRE_PLANO = false` en App.tsx, mismo patrón que
  `MOSTRAR_IMPORTAR_PDF_IA` — `VistaCombinadaEsquemas.tsx` y su prueba
  de UI quedan intactos (reactivables con ese booleano), solo dejan de
  ofrecerse. La sub-pestaña "Esquemas" → 3er slot ahora es
  `DiagramaMultifilar.tsx` (componente nuevo, mismo molde que
  `VistaCombinadaEsquemas.tsx`: solo lectura, monta `<PlanoCanvas
  modo="mover">` perezoso — igual criterio anti-`svg.last()` de antes):
  en vez de superponer las conexiones ABSTRACTAS del diagrama unifilar
  (lo que hacía la vista vieja), dibuja el PLANO REAL ya trazado con
  `App.plano.conductoresPorSegmento` resuelto — mismos datos, mismo
  modelo canónico, nunca una copia paralela. Prueba:
  `tests/test_plano_multifilar_ui.mjs` (confirma que "Diagrama sobre
  plano" ya no es un botón visible y que "Diagrama multifilar" dibuja
  líneas de color reales, no la genérica).
- **CORREGIDO, 2026-12-21 — "Diagrama multifilar" ya NO es sobre el
  Plano.** Usuario, viendo la versión de arriba: "el diagrama
  multifilar es similar que el unifilar solo que se ve la cantidad de
  conductores y cómo están conectado... es casi como una
  representación topográfica de las conexiones, no es necesario tener
  plano para poder montar un diagrama multifilar, de hecho el diagrama
  multifilar facilita el plano". Rehecho: `DiagramaMultifilar.tsx`
  ahora muestra el MISMO grafo de nodos/conexiones que "Diagrama
  unifilar" (nunca el Plano), con `App.diagrama.conductoresPorConexion`
  (DiagramaMediator.ts) resolviendo fase/neutro/tierra por conexión —
  prefiere un extremo que resuelva a CIRCUITO (directo o vía
  `equipo.circuitoId`) sobre uno que resuelva a TABLERO, nunca
  `conexion.fases` directo (ese campo existe en el modelo pero no tiene
  ningún control en la UI todavía, siempre queda en "mono"). `hexDeColorConductor`
  se centralizó en `shared/data/coloresConductor.ts` (antes duplicado
  solo en PlanoCanvas.tsx) para que Plano y Diagrama multifilar pinten
  el mismo nombre con el mismo hex. Pruebas:
  `tests/test_diagrama_multifilar.mjs` (mediador) +
  `tests/test_diagrama_multifilar_ui.mjs` (UI, reemplaza a
  `test_plano_multifilar_ui.mjs`). El Plano sigue teniendo SU PROPIA
  versión de esto (`conductoresPorSegmento`, sin tocar) para cuando sí
  hay rutas trazadas — son 2 vistas independientes del mismo tipo de
  dato, cada una sirviendo a su propia pestaña.
- **RESUELTO — "Plano de fuerza"/"Plano de luminarias" (usuario,
  2026-12-20: "dibujar el plano, colocar el panel eléctrico y las
  cajas de empalme en su lugar, y a partir de ahí separar el plano de
  fuerza del plano de luminarias... aunque también dejaría la opción
  que se vea todas las instalaciones"):** implementado como 2 nuevos
  toggles ("Fuerza"/"Luminarias") dentro del sistema de "capas
  visibles" que ya tenía el Plano (junto a "Imagen de fondo"/"Paredes"/
  "Conductores"/"Equipos") — ambos en `true` por defecto, así que "ver
  todas las instalaciones" sale gratis sin un 3er modo especial, tal
  como se discutió. Nunca un dato nuevo: `App.plano.categoriaEquipoDeMarcador`
  (PlanoMediator.ts) clasifica cada marcador por el MISMO tipo del
  catálogo de componentes que ya existe (`luminaria`/
  `luminaria_conmutada`/`luminaria_cascada` -> "luminarias"; el resto
  de categoría "carga" -> "fuerza"; un interruptor de pared sigue a su
  luminaria vía `controlaMarcadorIds`, que SOLO referencia marcadores
  de luminaria); panel, tableros, cajas de empalme y arquitectura
  (paredes/puertas/ventanas) quedan SIEMPRE visibles bajo cualquier
  filtro (null = infraestructura compartida, nunca de una sola
  categoría) — exactamente la idea del usuario de dejarlos fijos.
  `App.plano.categoriaSegmentosPorRuta` aplica el mismo criterio a los
  TRAMOS de conductor (vía los vínculos circuito/tablero ya
  existentes): un tramo que lleva a equipos de UNA sola categoría se
  filtra con ellos; un tramo de un circuito con equipos MIXTOS, sin
  marcador todavía, o vinculado a un TABLERO (alimentador que reparte a
  circuitos mixtos por definición) queda sin clasificar = SIEMPRE
  visible, nunca se oculta algo que no se puede clasificar con
  certeza. Prueba: `tests/test_plano_fuerza_luminarias.mjs`.
- **Qué queda pendiente / fuera de esta primera versión:**
  - El cableado interno del tablero (qué borne de qué breaker conecta
    a qué conductor) sigue sin modelarse — ver punto de arriba.

