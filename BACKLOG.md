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

Sección para ir armando juntos qué falta/qué es indispensable antes de
publicar la primera versión. Todavía sin definir — pendiente de que el
usuario aporte la lista de "esto sí tiene que estar". En cuanto la
tengamos, va acá como checklist, priorizada.

**Fecha objetivo (usuario, 2026-12-05):** el 14 de este mes (diciembre
2026) — va a probar la PWA actual primero, y "muy probablemente" decida
convertirlo a `.APK` y/o `.exe` para esa fecha (ver conversación: ambos
son viables sin herramientas locales, vía GitHub Actions — Android
SDK/Gradle y un runner de Windows, igual que ya hace `deploy-pages.yml`
para la PWA). Sin alcance confirmado todavía más allá de "probar y
decidir" — cuando confirme que sí, se arman los workflows nuevos.

---

## Pendientes activos (pedidos ya hechos, sin resolver)

### 1. Variantes de "Caja de empalme" (2/3/5 entradas/bocas)
- **De dónde salió:** feedback por lote del usuario, 2026-12-01/02.
- **Qué falta:** hoy "Caja de empalme" es un solo símbolo genérico en
  el Plano. Falta definir si la cantidad de entradas/bocas es un campo
  nuevo del marcador existente, o si son símbolos/variantes separadas.
- **Antes de programar:** candidato a una pregunta corta con
  `AskUserQuestion` (2-3 opciones concretas) antes de tocar código,
  siguiendo la regla de CLAUDE.md.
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

### 3. Texto que se selecciona accidentalmente en el Diagrama unifilar
- **De dónde salió:** usuario, 2026-12-06, probando en su PC
  ("MEDIDOR"/"GND" quedaron resaltados en azul en una captura, típico
  de selección de texto del navegador en vez de arrastrar el nodo).
- **Qué falta:** reproducirlo y confirmar el gesto exacto que lo
  dispara (¿arrastrar un nodo? ¿Autoorganizar?) — probablemente falte
  un `user-select: none` en los nodos/etiquetas del lienzo del
  Diagrama. Priorizado DESPUÉS de los ítems 4 y 5 de esta sección
  (menor impacto: molesta pero no rompe nada).

### 4. "Autoorganizar" no reacomoda al cambiar de Horizontal a Vertical
- **De dónde salió:** usuario, 2026-12-06, probando en su PC: "cuando
  quiero cambiar de horizontal a vertical y toco autoorganizar no
  sucede nada... a pesar que todo ya está vinculado y ordenado".
- **Qué falta:** investigar por qué no reacomoda — sin ningún aviso,
  posible falla silenciosa (viola el criterio del proyecto de nunca
  fallar en silencio). Es el próximo a resolver, después de haber
  arreglado el `window.prompt()` que sacaba de pantalla completa.

### 5. Diagrama unifilar: no entran 5+ circuitos sin alejar demasiado
- **De dónde salió:** usuario, 2026-12-06: "todavía tengo el problema
  del espacio... a partir de 5 [circuitos] no puedo alcanzar ver
  todos... tengo que alejarlo y se ve pequeño".
- **Qué falta:** investigar qué hay construido hoy (zoom/auto-fit,
  layout horizontal/vertical) antes de proponer opciones concretas —
  pinta a casi cualquier instalación real de tamaño normal, no un caso
  raro, así que es importante aunque no sea un bug puntual.

### 6. Fuentes de energía: el panel de edición se auto-abre tras crear (percepción de "formulario duplicado")
- **De dónde salió:** usuario, 2026-12-06, viendo el mismo campo "Rol
  en la instalación" 2 veces seguidas al crear una fuente.
- **Confirmado que NO es un bug de datos** — es el mismo patrón que ya
  usa Tableros (formulario de creación rápida + panel de edición
  completo), pero `alCrear` en `PanelFuentesEnergia.tsx` auto-expande
  el panel de edición inmediatamente después de crear, mostrando los
  mismos campos (Nombre/Tipo/Rol) que recién se llenaron.
- **Qué falta:** decidir la solución (candidatos discutidos: no
  auto-expandir tras crear, o dejar el panel de edición colapsado por
  defecto) — pendiente de confirmar con el usuario antes de tocar
  código.

---

## Ideas futuras (sin empezar, sin alcance definido)

### 4. Etiquetado de conductores vinculado a los consumidores que conecta
- **De dónde salió:** usuario, 2026-11-22, compartida "como idea para
  más adelante".
- **La idea:** cada consumidor (toma, punto de luz, motor) ya tiene su
  etiqueta. La idea es que los CONDUCTORES también tengan la suya,
  derivada de qué cajas de registro conecta en cada extremo (en vez de
  una etiqueta arbitraria).
- **Qué falta:** no tiene diseño de datos todavía — ¿la caja de
  registro es una entidad nueva del Plano, o se deriva de los nodos
  donde varias rutas de conductor se cruzan/empalman? A definir si se
  retoma. Detalle completo en `README.md` → "Ideas futuras".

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

### 6. Ductos del Plano: conteo de conductores + conexión interactiva en caja de empalme
- **De dónde salió:** usuario, 2026-12-05, evaluando "color por
  circuito en los conductores" (una de las 3 mejoras del Plano
  identificadas con referencias reales) — descartada esa idea en
  concreto (pintar cada conductor por separado amontona el dibujo
  cuando varios circuitos comparten el mismo ducto físico, caso normal
  en una instalación real), pero surgió esta idea alternativa en su
  lugar, que son en realidad 2 partes distintas:

  **Parte A — conteo de conductores por ducto (alcance acordado,
  simplificado):** el Plano muestra solo el ducto/tubería por donde
  transitan los conductores, con la CANTIDAD que pasa por ahí (un
  número, no un color por conductor) — cantidad que va bajando tramo a
  tramo a medida que los conductores se derivan hacia sus consumidores
  en cada caja (comportamiento real correcto: menos conductores cuanto
  más lejos del tablero). El usuario descartó explícitamente mostrar
  colores por fase/neutro/tierra/retorno o un detalle por doble click
  en esta primera versión — "por el momento está bien que el plano
  solo muestre la cantidad".
  - **Qué falta (el cambio de datos real detrás del conteo):** hoy
    `RutaConductorPlano.entidadId` vincula una ruta a **un solo**
    circuito o tablero (ver `modules/plano/tipos.ts`). Si 3 circuitos
    comparten físicamente un ducto, hoy se trazan como 3 rutas
    superpuestas, cada una con su propio vínculo — el número no
    sumaría correctamente sin antes permitir vincular **varios**
    circuitos a la MISMA ruta trazada (cambiar `entidadId: string |
    null` a una lista). Ese cambio de vínculo múltiple es el trabajo
    real, no el conteo en sí (una vez hecho, sumar conductores por
    circuito vinculado — fases/tiene tierra — es directo).

  **Parte B — conexión interactiva en caja de empalme (idea aparte,
  sin acotar todavía):** doble click en una caja de empalme para
  conectar/asignar conductores según la instalación — "un detalle
  bastante interactivo". A diferencia de la Parte A (solo
  visualización), esto es una UI de edición nueva — la caja de
  empalme hoy es un punto de topología de ruteo, sin ningún concepto
  de "conexión interna configurable". Sin diseño todavía; se retoma
  junto con la Parte A o por separado, a definir.

  **Informe técnico:** mostrar los ductos con su cantidad de
  conductores (dentro o fuera del informe) depende de que la Parte A
  exista primero — no hay nada que listar sin el conteo real.

### 7. Vincular equipos por ID (C1-E1, C1-E2) en Plano y Diagrama unifilar
- **De dónde salió:** usuario, 2026-12-06, probando en su PC —
  propuesta propia para simplificar cómo se vinculan los equipos.
- **La idea:** en el Plano, colocar símbolos genéricos (caja de
  breaker/panel, punto de luz, interruptor, tomacorriente, puesta a
  tierra, equipo especial de autoconsumo) y, al tocar uno, asignarle
  el equipo real por un ID corto (ej. "C1-E1", "C1-E2" = circuito
  1/equipo 1, circuito 1/equipo 2) en vez de elegirlo de una lista
  larga. La MISMA filosofía aplicada al Diagrama unifilar: tocar
  TD-01 → agregar C1 → elegir tipo de protección → vincular equipo
  (toma, punto de luz, mixto, motor/alto consumo) sin salir de ahí.
- **Qué falta:** todo — es un cambio de fondo en la mecánica de
  vinculación de equipos en LOS 2 lugares (Plano y Diagrama), no un
  ajuste chico. Se merece su propia conversación de diseño tranquila,
  separada de los bugs sueltos del mismo lote (ver items 3-6 de
  "Pendientes activos"), antes de tocar código.
