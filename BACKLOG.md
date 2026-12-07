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

### 8. Re-evaluar si "Red local" debe seguir siendo una Fuente de energía declarable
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

### 9. Detección automática de "carga no lineal" por equipo (con confirmación del instalador)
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
- **Qué falta:** heurística por palabras clave en nombre/tipo del
  equipo (mismo patrón que `elegirSimboloEquipo` en
  `modules/diagrama/seleccionSimbolo.ts` — LED, variador/VFD,
  electrónico, fuente conmutada...) que PRE-MARQUE la casilla, pero
  dejándola editable y pidiendo confirmación explícita al
  instalador antes de aplicarla al cálculo (nunca forzar un valor
  inferido sin que la persona lo confirme — mismo criterio que el
  resto de DEC). Ojo con el bug de plural que ya se encontró y
  arregló hoy en esa misma heurística (`\b` de regex roto por la "s"
  final) — aplicar el mismo cuidado acá.

### 10. Distancia del conmutado: el desvío físico por el interruptor no se mide solo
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

### 11. Auditoría de citas REBT (2026-12-07) — 2 hallazgos que necesitan al usuario
- **De dónde salió:** usuario pidió revisar todas las citas de
  normativa europea (ITC-BT) del código — auditoría de las 16
  secciones citadas, vía fork de investigación + verificación propia
  con WebSearch.
- **Resultado general:** la gran mayoría está bien — ITC-BT-07
  (profundidad enterrada), ITC-BT-21 (diámetro de tubo), ITC-BT-25
  (máx. 5 circuitos/diferencial), ITC-BT-19 §2.2.2 (caída de tensión
  3%/5%), ITC-BT-10 (Tabla 1 simultaneidad), ITC-BT-27 (volúmenes de
  baño), ITC-BT-47/48 (motores/transformadores) — todas confirmadas,
  varias con cita literal ya verificada en sesiones anteriores.
- **Hallazgo 1 — posible cambio normativo EN CURSO (ITC-BT-23, DPS):**
  encontré indicios (artículos de prensa técnica + presentación de
  COGITI, abril 2026, NO el texto oficial del BOE) de que ITC-BT-23
  tendría una revisión prevista para publicarse en el BOE durante el
  2° semestre de 2026 — justo ahora. La revisión haría OBLIGATORIA la
  protección contra sobretensiones (ya no opcional según análisis de
  riesgo) y distinguiría 2 tipos: "temporales" (ej. rotura de neutro) y
  "transitorias" (rayos — lo que hoy cubre la Clase I/II/III que
  agregamos ayer). Si ya está en vigor, el modelo de "¿Lleva DPS?"
  opcional + Clase I/II/III podría quedar incompleto o desactualizado.
  **No se tocó código** — son fuentes secundarias, no el texto oficial;
  hace falta que el usuario confirme contra el BOE real o aporte el
  texto si lo tiene.
- **Hallazgo 2 — cita probablemente mal atribuida (agrupamiento de
  tubos enterrados):** el código (`shared/data/canalizacionREBT.ts`,
  `modules/motor/canalizacionREBT.ts`, `PanelTableros.tsx`) llama a la
  tabla de factores de corrección por agrupamiento de tubos enterrados
  "ITC-BT-19, Tabla B". 2 búsquedas independientes apuntan a que esa
  tabla en realidad es de **UNE 20460-5-523:2004, Tabla 52-E2**
  ("Factores de reducción por agrupamiento... cables directamente
  enterrados"), no algo publicado nativamente dentro de ITC-BT-19.
  Matiz adicional: esa norma UNE es para cable DIRECTAMENTE enterrado,
  no "1 cable por tubo enterrado" (el caso que modela DEC) — guías
  técnicas del sector usan los mismos valores como aproximación
  conservadora para ese caso, pero no es un calce 1:1 oficial. Los
  VALORES numéricos en sí coinciden con el patrón esperado (no parecen
  inventados) — el problema es la ETIQUETA de la fuente. **No se tocó
  código** — el dato original vino de "el resumen normativo que aportó
  el usuario" (ver comentario en el archivo), así que antes de cambiar
  la cita hace falta confirmar con esa fuente original si la etiqueta
  "ITC-BT-19 Tabla B" vino de ahí tal cual o es una simplificación de
  una sesión anterior.
- **Qué falta:** el usuario confirma/aporta fuente para ambos puntos
  antes de tocar código.

