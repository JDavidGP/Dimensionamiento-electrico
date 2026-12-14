# Registro de cambios — DEC

Historial de qué se arregló y qué se agregó, en orden, para consultar
rápido sin tener que leer el `git log` ni la prosa larga de
`README.md` → "Hoja de ruta". Pensado para responder rápido: "¿cuándo
se arregló X?" / "¿qué se hizo esta semana?".

**Cómo se generó:** a partir del historial real de commits (`git log`),
clasificado automáticamente por palabras clave del mensaje. La
clasificación es heurística, no perfecta — algún ✨ puede llevar un
arreglo chico adentro, o viceversa. Para el detalle completo y exacto
de una entrada puntual, el mensaje de commit real (`git log --grep`) o
`README.md` → "Hoja de ruta" tienen la versión larga.

**Leyenda:** 🐛 arreglo de bug · ✨ función nueva / mejora · 🔧
infraestructura (CI, migración, limpieza) · 📝 documentación · 🎯
decisión de producto (recorte/cambio de alcance deliberado)

**De acá en adelante:** cada vez que se cierra un item del
`BACKLOG.md`, se agrega como entrada nueva acá (al final, en la sección
del mes que corresponda) — así este archivo se mantiene al día solo.

---

## Vista rápida: solo bugs (🐛)

- `2026-11-19` Fix: la tensión del alimentador de un tablero ya respeta la normativa activa
- `2026-11-19` Corregir desborde visual en "Circuitos y resultados" en móvil
- `2026-11-19` Elimina el rol fijo de FuenteEnergia (entraba en conflicto con el rol por tablero)
- `2026-11-20` Rediseñar el símbolo de luminaria en el diagrama unifilar (no se veía bien)
- `2026-11-21` Arreglar CI: reintentar "npm ci" ante un bug conocido de npm, y luego cambiar a pnpm
- `2026-11-21` Ajustar tolerancia de test_plano tras confirmar CI con pnpm
- `2026-11-23` Quitar archivos residuales del origen en Replit del proyecto
- `2026-11-23` Corregir confusión bi/tri en el prompt de importación por IA
- `2026-11-23` Corregir duplicación de circuitos y etiqueta "Demanda NEC" fija
- `2026-11-24` Corregir nota de validación desactualizada en REBT (IEC_ES)
- `2026-11-25` Arreglar símbolos de equipo invisibles en Plano y layout de Plano en celular
- `2026-11-25` Plano: corrige regresión de altura del agrupamiento de modos (de un commit anterior)
- `2026-11-26` Protección AFCI: corrige pérdida silenciosa de diferencialId
- `2026-11-26` Auditoría: corrige rutas huérfanas, checkbox fantasma y colorEstadoDe duplicada
- `2026-11-27` Fix: "Deshacer" sacaba de pantalla completa en desktop
- `2026-11-27` Fix: comentario desactualizado decía "25 símbolos" en vez de 33
- `2026-11-28` Corregir puerto default de ORIGEN_PERMITIDO en .env.example
- `2026-11-28` Plano: arreglar pantalla completa fantasma + pulir ambientes
- `2026-11-28` Importar PDF (IA local): no confundir los dispositivos del cuadro (ICP/IGA/diferencial/DPS) con circuitos reales
- `2026-11-28` Importar PDF (IA local): no usar la corriente nominal de un dispositivo del cuadro como si fuera carga de un circuito

---

## Registro completo por mes

### Agosto 2026

- ✨ `2026-08-31` Import proyecto Dimensionamiento Eléctrico Completo (DEC)
- 🔧 `2026-08-31` Permitir servidor de desarrollo Vite desde Replit

### Septiembre 2026

- ✨ `2026-09-02` Conectar el alimentador de tablero a la UI (longitud, material, fases, tableroPadreId)
- 🔧 `2026-09-02` Agregar package-lock.json
- 📝 `2026-09-02` Documentar por qué factorSimultaneidadManual queda manual (sin tabla por normativa)
- ✨ `2026-09-02` Chequeo adicional de caída de tensión acumulada (5% provisional)
- ✨ `2026-09-03` Caída de tensión acumulada en cadena, recorriendo tableroPadreId hacia arriba
- ✨ `2026-09-03` Agregación bottom-up del árbol de tableros + módulo origen (fundación)
- ✨ `2026-09-03` Conectar calcularAlimentadorAgregado a la UI y a la cadena de caída acumulada
- ✨ `2026-09-03` Botón "+ Subtablero" contextual — crear subpanel sin buscar el padre en un dropdown
- 📝 `2026-09-03` Documentar la fuente real del 5% de caída acumulada (sin cambiar el valor)
- 📝 `2026-09-03` Anotar decisión de planificación: Transformador espera a media tensión
- ✨ `2026-09-03` Conectar validación de integridad de tablero a PanelTableros
- ✨ `2026-09-03` Motor de balance de fases (dato + cálculo + agregación con subtableros)
- ✨ `2026-09-04` Umbral de desbalance de fases: confirmado en 10%, modificable, con advertencia seria

### Noviembre 2026 (semana 1: 15-19)

- 📝 `2026-11-15` Añadir README del proyecto
- ✨ `2026-11-15` Aviso de responsabilidad, nota de privacidad, fuentes locales y contraste AA
- ✨ `2026-11-18` Integrar avisos legales, privacidad y accesibilidad
- ✨ `2026-11-18` Agrega menú de opciones, entidad Transformador (sin conectar) y config de equipos especiales
- ✨ `2026-11-18` Conecta balance de fases a la UI: asignación de líneas, colores y sugerencias
- ✨ `2026-11-19` Cierra el pendiente de verificación de ampacidad 3/0-500 kcmil (NEC 310.16)
- 🐛 `2026-11-19` Fix: la tensión del alimentador de un tablero ya respeta la normativa activa
- ✨ `2026-11-19` Agrega el selector de tipo de instalación (domiciliaria/industrial)
- ✨ `2026-11-19` Conecta fuentes de energía (Batería/Generador) como origen de un tablero
- ✨ `2026-11-19` Agrega conmutación entre fuentes de energía (red local/batería/generador) a la UI
- ✨ `2026-11-19` Diagrama unifilar — Fase 1: modelo de datos (nodos, conexiones, biblioteca)
- ✨ `2026-11-19` Diagrama unifilar — Fase 2: motor de reglas eléctricas
- ✨ `2026-11-19` Diagrama unifilar — Fase 3: editor mínimo (dibuja + conecta, sin cálculos)
- ✨ `2026-11-19` Dibuja a mano los 25 símbolos del catálogo del diagrama unifilar
- ✨ `2026-11-19` Sincroniza el diagrama unifilar con tableros/equipos/fuentesEnergia (y el caso inverso)
- ✨ `2026-11-19` Cambia la UI a layout por pestañas tipo ViewPager2 (swipe + click)
- ✨ `2026-11-19` Agrega lista propia de fuentes de energía con CRUD completo y su advertencia
- ✨ `2026-11-19` Conecta Transformador como origen seleccionable (solo instalación industrial)
- ✨ `2026-11-19` Amplía tipo de instalación a 3 niveles y oculta trifásico en el básico
- ✨ `2026-11-19` Implementa factores de simultaneidad REBT ITC-BT-10 a nivel de tablero
- ✨ `2026-11-19` Implementa memoria técnica / informe en PDF (5ta pestaña)
- 🐛 `2026-11-19` Corregir desborde visual en "Circuitos y resultados" en móvil
- ✨ `2026-11-19` Renombra Origen a Fuente de energía y corrige Tri en el alimentador
- ✨ `2026-11-19` Fuente de energía — roles primero (principal/secundaria/auxiliar)
- 🐛 `2026-11-19` Elimina el rol fijo de FuenteEnergia (entraba en conflicto con el rol por tablero)

### Noviembre 2026 (semana 2: 20-21)

- ✨ `2026-11-20` Sistema de etiquetado (código + función) y pestaña Directorio
- ✨ `2026-11-20` Plano inteligente Fase 1 — calibración de escala + trazado manual
- ✨ `2026-11-20` Plano inteligente Fase 2 — soporte de PDF + asistencia de bordes
- ✨ `2026-11-20` Plano inteligente Fase 2 (2da/3ra ronda) — perspectiva, exportación DXF, rutas de conductor, ubicación de equipos
- ✨ `2026-11-20` Directorio como árbol plegable y editable
- ✨ `2026-11-20` Generador de ambiente por dimensión conocida + arrastrar ambiente
- ✨ `2026-11-20` Importación de equipos por texto (alcance acotado)
- ✨ `2026-11-20` Agrupar Diagrama unifilar y Plano bajo "Esquemas" (sub-pestañas)
- ✨ `2026-11-20` Preferencia de representación por circuito (diagrama/plano/ambos/ninguno)
- 🔧 `2026-11-20` Eliminar código muerto detectado en la revisión de interfaz/deuda
- 🐛 `2026-11-20` Rediseñar el símbolo de luminaria en el diagrama unifilar
- ✨ `2026-11-20` Rediseñar Fuentes de energía con rol global y Red local como fuente
- ✨ `2026-11-20` CRUD completo de Transformador con lista propia
- ✨ `2026-11-20` Embeber el diagrama unifilar en la memoria técnica (PDF)
- ✨ `2026-11-20` Zoom/pan y autoorganización en el editor de diagrama unifilar
- ✨ `2026-11-20` Calibrar el plano por perímetro total + medir espesor de pared
- ✨ `2026-11-20` Sugerir paredes y puertas candidatas a partir de bordes del plano
- ✨ `2026-11-21` Ubicar equipos por triangulación (2 distancias desde puntos conocidos)
- ✨ `2026-11-21` Símbolos del diagrama como archivos .svg propios (uno por tipo)
- 🔧 `2026-11-21` Migrar modules/geometria a TypeScript (arranque de la migración incremental)
- ✨ `2026-11-21` Conectar la capacidad del transformador a un cálculo real (NEC 450.3(B))
- ✨ `2026-11-21` Caída de tensión REBT (ITC-BT-19 §2.2.2): tabla completa vivienda/otras/transformador propio
- ✨ `2026-11-21` Protección del transformador bajo IEC_ES (REBT): interruptor general BT + Icc en bornes vía %Z
- ✨ `2026-11-21` Cortocircuito en bornes del transformador: cubrir también monofásico, y más allá de los bornes (X/R real + cadena de tableros)
- ✨ `2026-11-21` Compensación ITC-BT-19 §2.2.2 entre derivación individual e instalación interior
- ✨ `2026-11-21` Espesor de pared conectado a un cálculo real: motor geométrico de cruces + toggle de capas
- ✨ `2026-11-21` Autocompletar distancia del circuito/alimentador desde el plano
- ✨ `2026-11-21` Pegar una ruta de conductor a la posición exacta de un equipo marcado
- ✨ `2026-11-21` Superponer el diagrama unifilar sobre el plano (vista combinada de solo lectura)
- 🔧 `2026-11-21` Red de pruebas en el repo + CI (antes solo vivía en un scratchpad efímero)
- ✨ `2026-11-21` Guardar/abrir proyecto como .pdf con los datos incrustados (en vez de .json)
- ✨ `2026-11-21` Empaquetar como PWA instalable para celular
- ✨ `2026-11-21` Implementar 2 paletas de color propuestas como temas alternables
- ✨ `2026-11-21` Publicar la PWA en GitHub Pages (link público, sin listar)
- 🐛 `2026-11-21` Arreglar CI: reintentar "npm ci" ante un bug conocido de npm → cambiar a pnpm
- 🐛 `2026-11-21` Ajustar tolerancia de test_plano tras confirmar CI con pnpm

### Noviembre 2026 (semana 3: 22-24)

- ✨ `2026-11-22` Eliminar fuente de energía inline duplicada en el form de tablero
- ✨ `2026-11-23` Importar proyecto desde PDF con IA local (Ollama)
- 🐛 `2026-11-23` Quitar archivos residuales del origen en Replit del proyecto
- 🐛 `2026-11-23` Corregir confusión bi/tri en el prompt de importación por IA
- 🐛 `2026-11-23` Corregir duplicación de circuitos y etiqueta "Demanda NEC" fija
- ✨ `2026-11-23` Armar el diagrama unifilar automáticamente al importar PDF con IA
- ✨ `2026-11-23` Usar potencia real en vez de amperaje de breaker, y extraer longitud del alimentador
- ✨ `2026-11-23` Trazar ambiente rectangular por arrastre en el plano
- ✨ `2026-11-23` Símbolos distintos por tipo de control/carga + diagrama automático en importación por texto
- ✨ `2026-11-23` Agregar cálculo de iluminación general por área (NEC/CIEN Tabla 220.12)
- 🐛 `2026-11-24` Corregir nota de validación desactualizada en REBT (IEC_ES)
- ✨ `2026-11-24` Quitar "Bi" de las opciones de fase para REBT (IEC_ES)
- ✨ `2026-11-24` Agregar "Caja de empalme" como marcador nuevo en Plano
- ✨ `2026-11-24` Simplificar "Sugerir paredes" a detección acotada por área
- ✨ `2026-11-24` Generar grupo de equipos por cantidad + mover equipo ya colocado
- ✨ `2026-11-24` Ocultar imagen de fondo + escalar símbolos al tamaño real del plano
- 🔧 `2026-11-24` Saldar toda la deuda de pruebas conocidas (21 → 0)
- ✨ `2026-11-24` Agregar diámetro mínimo de tubo REBT (ITC-BT-21, Tablas 2 y 5)
- ✨ `2026-11-24` Conectar el llenado de conducto NEC a la pantalla de Tableros
- ✨ `2026-11-24` Agregar "plano sin imagen" para instalaciones sin plano previo

### Noviembre 2026 (semana 4: 25-26)

- ✨ `2026-11-25` Renombrar Alto→Largo en Plano y agregar altura de techo real (general + por ambiente)
- ✨ `2026-11-25` Motor de canalizaciones aéreas/subterráneas: agrupamiento NEC y profundidad NEC/REBT
- ✨ `2026-11-25` Conectar diámetro de tubo REBT (ITC-BT-21) + agrupación (ITC-BT-19) + enterrado (ITC-BT-07) a la UI
- ✨ `2026-11-25` Agregar enganche automático a "Mover ambiente" (plano rompecabezas)
- ✨ `2026-11-25` Marcar ambientes como interior/exterior en el Plano
- ✨ `2026-11-25` Agregar Deshacer y Restablecer al Plano
- ✨ `2026-11-25` Plano: vincular equipos ya ingresados y pareja interruptor conmutado-luminaria
- 🐛 `2026-11-25` Arreglar símbolos de equipo invisibles en Plano y layout de Plano en celular
- ✨ `2026-11-25` Plano: detectar automáticamente TODAS las caras del grafo de paredes
- ✨ `2026-11-25` Transformador: completar el campo de conexión Y/Δ en la UI
- ✨ `2026-11-25` Plano: "Generar circuito" — generar de una todos los consumidores de un circuito, ya vinculados
- ✨ `2026-11-25` Plano: "Sugerir ruta automática" — camino más corto sobre la red de conductores ya trazada
- ✨ `2026-11-25` Importación PDF con IA local: avisar cuando el breaker no calza con la carga del circuito
- ✨ `2026-11-25` Plano: marcador de Circuito (PIA), propio y vinculable, movible como unidad
- ✨ `2026-11-25` Diferencial (ID): entidad REBT ITC-BT-25, agrupa circuitos, marcador propio en el Plano
- ✨ `2026-11-25` Plano: agrupar la barra de 17 modos por etapa de trabajo
- 🐛 `2026-11-25` Plano: corrige regresión de altura del agrupamiento de modos (de un commit anterior)
- ✨ `2026-11-25` Altura de instalación del equipo sumada al conductor + aviso de desincronización plano↔circuito
- ✨ `2026-11-26` Protección GFCI por tipo de ambiente — NEC 210.8(A)/(B)
- 🐛 `2026-11-26` Protección AFCI por circuito — NEC 210.12(B) + corrige pérdida silenciosa de diferencialId
- ✨ `2026-11-26` Volúmenes de seguridad del baño — REBT ITC-BT-27 (2D y luego altura real)
- ✨ `2026-11-26` Plano: snap de ángulo al trazar pared/conductor, para trazos más limpios
- 🐛 `2026-11-26` Auditoría: corrige rutas huérfanas, checkbox fantasma y colorEstadoDe duplicada
- ✨ `2026-11-26` Plano: pellizco de 2 dedos (zoom + pan táctil) + pantalla completa + menú colapsable (mobile)
- ✨ `2026-11-26` Plano: reconocer paredes con menos ruido (fusión de pared gruesa + largo mínimo)
- ✨ `2026-11-26` Tableros: conectar la advertencia de desincronización del alimentador
- ✨ `2026-11-26` Plano: la caja de empalme como punto real de la topología de ruteo
- ✨ `2026-11-26` REBT: advertir diferencial faltante (ITC-BT-25 §2.1) + confirmar que no existe AFCI
- ✨ `2026-11-26` Layout mobile general: tablas de Informe técnico + fundido de pestañas
- ✨ `2026-11-26` Informe técnico: materiales — metros de conductor por calibre

### Noviembre 2026 (semana 5: 27-29)

- 🐛 `2026-11-27` Fix: "Deshacer" sacaba de pantalla completa en desktop
- ✨ `2026-11-27` Plano: medidas directo sobre el lienzo (paredes/conductores + ambientes)
- ✨ `2026-11-27` Plano: nombre del ambiente al tocarlo (modo Mover vista)
- ✨ `2026-11-27` Plano: sombreado por ambiente, base para concepto abierto
- ✨ `2026-11-27` Plano: ID del circuito junto a cada equipo real
- ✨ `2026-11-27` Plano: "Colocar equipo" filtrado a lo que un electricista ubica en planta
- 🐛 `2026-11-27` Fix: comentario desactualizado decía "25 símbolos" en vez de 33
- ✨ `2026-11-27` GFCI en cocina: NEC 2023 210.8(A)(6) ya no condiciona a distancia de mesón/fregadero
- 🔧 `2026-11-27` TypeScript: migración completa de módulos puros, mediadores, hooks y los ~25 componentes a .ts/.tsx (Fase 5)
- ✨ `2026-11-27` Encabezado: renombrar título a "DEC", quitar versión, generalizar descripción
- ✨ `2026-11-27` Agregar backend mínimo: cuentas + guardar/cargar proyectos
- ✨ `2026-11-27` Conectar el frontend al backend: "Guardar en la nube"

### Noviembre 2026 (semana 6: 28-29) / Diciembre 2026

- 🔧 `2026-11-28` Agregar docker-compose.yml para Postgres en desarrollo
- 🐛 `2026-11-28` Corregir puerto default de ORIGEN_PERMITIDO en .env.example
- 🐛 `2026-11-28` Plano: arreglar pantalla completa fantasma + pulir ambientes
- ✨ `2026-11-28` Importar PDF: avisar cuando el voltaje no es estándar de la normativa activa
- ✨ `2026-11-28` Plano: nombre del ambiente al pasar el cursor, medidas giradas a la pared, ocultar datos hasta hacer click
- ✨ `2026-11-28` Plano: enganche automático consistente con el zoom, menos amontonamiento al arrastrar ambientes
- 🐛 `2026-11-28` Importar PDF (IA local): no confundir los dispositivos del cuadro (ICP/IGA/diferencial/DPS) con circuitos reales
- 🐛 `2026-11-28` Importar PDF (IA local): no usar la corriente nominal de un dispositivo del cuadro como si fuera carga de un circuito
- ✨ `2026-11-28` Diagrama unifilar: reflejar la cadena de protección REBT (IGA → DPS → ID → circuitos)
- ✨ `2026-11-29` Importar PDF (IA local): respetar "toma dedicada" como tipo de circuito en vez de caer siempre en "mixto"
- ✨ `2026-11-29` Diagrama unifilar: opción de vista horizontal para "Autoorganizar"
- ✨ `2026-12-02` Plano: click derecho borra pared/conductor/nodo en cualquier modo de edición
- 📝 `2026-12-02` Agregar CLAUDE.md: regla de pedidos acotados + notas sobre reparto de trabajo entre modelos
- ✨ `2026-12-02` Rediseño de interruptores: sencillo/doble/conmutado/conmutado transitorio, vínculo por ID a varias luminarias
- 🎯 `2026-12-03` Decisión de producto: ocultar "Importar PDF (IA local)" de la UI para no atrasar la primera publicación (código intacto, se reactiva más adelante)
- 🎯 `2026-12-03` Simplificación de catálogo: "Circuito (PIA)" y "Diferencial (ID)" se mudan del Plano al Diagrama unifilar (viven mejor ahí); "Puesta a tierra" ahora en ambos formatos
- 🐛 `2026-12-03` Diagrama unifilar: "Vincular a" nunca resolvía nodos de tipo circuito/diferencial (DiagramaMediator no los conocía) ni los liberaba al borrar la entidad real (bug preexistente, independiente del cambio de catálogo)
- ✨ `2026-12-03` Símbolos propios para Calefactor, Termotanque y Aire acondicionado (antes caían en "Carga especial" genérico) — en Plano y Diagrama unifilar, reconocidos también al importar/generar por palabra clave
- ✨ `2026-12-03` "Circuitos y resultados": la lista de circuitos tiene su propia cajita con scroll en celular (antes la página crecía sin límite con muchos circuitos) — sin cambios en desktop
- 🐛 `2026-12-03` Bug de flexbox encontrado al implementar lo anterior: sin `flexShrink:0`, las tarjetas de circuito se aplastaban a ~14px de alto en vez de desbordar y dejar scrollear
- ✨ `2026-12-03` "Circuitos y resultados": los formularios "Datos del circuito"/"Datos del equipo" ahora se pliegan detrás de su propio botón (abiertos por defecto, se auto-reabren al editar/elegir un circuito) — la lista de circuitos/resultados se queda siempre visible, nunca detrás de un botón
- ✨ `2026-12-03` Tableros/Fuentes de energía: aclarar que "distancia" NO está pedida 2 veces por error — son 2 datos distintos (propia del tablero vs. valor por defecto de la fuente); se renombran ambos campos y se cruza referencia en el texto de ayuda de cada uno
- ✨ `2026-12-04` Plano: fusionar "Colocar equipo"/"Generar grupo"/"Generar circuito" en un solo modo con sub-selector inline (mismo gesto de click en los 3, solo cambiaba la cantidad/origen de los marcadores) — el grupo "Equipos" de la barra pasa de 5 a 3 botones, sin perder ninguna capacidad
- ✨ `2026-12-05` Plano: el nombre del ambiente se ve SIEMPRE (antes solo al tocarlo/pasar el cursor), siguiendo el patrón de 8 referencias reales de planos eléctricos revisadas — el área/perímetro sigue igual que antes (oculto por defecto, revelado al tocar/arrastrar ese ambiente)
- ✨ `2026-12-05` Plano: leyenda fija en el lienzo (esquina superior izquierda, colapsable) — lista solo los tipos de equipo realmente colocados (dedup, orden alfabético), con un punto de color por categoría; no existía ninguna leyenda en DEC hasta ahora
- 🐛 `2026-12-06` Plano: terminar una ruta de conductor o cerrar un ambiente ya no saca de pantalla completa — los 3 `window.prompt()` del nombre opcional (ambiente por trazo, "Trazar rectángulo", ruta de conductor) se reemplazan por un formulario propio; un diálogo nativo del navegador forzaba la salida de la Fullscreen API real sea cual sea el motivo
- 🐛 `2026-12-06` Diagrama unifilar: "Autoorganizar" parecía no hacer nada al cambiar de orientación — sí recalculaba las posiciones, pero nunca tocaba zoom/pan; si ya estabas acercado/desplazado mirando el layout anterior, el nuevo quedaba fuera de vista
- ✨ `2026-12-06` Diagrama unifilar: botón "Ajustar" (mismo criterio que el de Plano) — calcula el zoom más grande que entra TODO el diagrama en el lienzo, resolviendo "no entran 5+ circuitos sin alejar tanto que se ve chico"; "Autoorganizar" ahora llama a esto en vez de un reset plano a 100%
- 🐛 `2026-12-06` Diagrama unifilar: arrastrar cerca de la etiqueta de un nodo (ej. "MEDIDOR"/"GND") seleccionaba el texto del navegador en vez de solo mover el nodo — faltaba el `user-select: none` que el `<svg>` del Plano ya tenía para el mismo problema
- 🐛 `2026-12-06` Tableros (Residencial básico): la opción por defecto "Red eléctrica local" nunca tenía dónde cargar su distancia/material de conductor — una simplificación de 2026-11-25 (pensada solo para ocultar el trifásico) se había llevado puesta esos 2 campos también, dejando el cálculo del alimentador "pendiente" sin ninguna forma de resolverlo salvo declarar una Fuente de energía real. Ahora "Distancia propia de este tablero"/"Material del conductor" se ven en los 3 niveles de instalación
- ✨ `2026-12-06` Fuentes de energía: "Rol en la instalación" se saca del formulario de creación — vive único en "Configurar características" (que de todos modos se auto-abre apenas se crea la fuente), evitando que se pueda declarar un rol al crear y uno distinto (contradictorio) al editar esa misma fuente
- 🐛 `2026-12-06` Dependencias: cross-spawn 7.0.6 tenía 3 CVEs de inyección de comandos en Windows (1 crítica) — bump no-breaking a 7.1.2
- 🐛 `2026-12-06` Plano: el selector "¿Equipo ya ingresado?" ocultaba un equipo apenas se colocaba UN marcador suyo, sin importar cuántas unidades tenía declaradas (ej. "4 luminarias") — ahora sigue disponible hasta colocar todas sus unidades, mostrando "(2/4 colocados)"
- 🐛 `2026-12-06` Diagrama unifilar/Plano: nombres de equipo en plural ("tomacorrientes", "luminarias", "motores"...) no matcheaban ninguna palabra clave del reconocimiento automático de símbolo y caían siempre en "Carga especial" genérico — bug de `\b` de regex con la "s" final del plural
- 🐛 `2026-12-06` Diagrama unifilar: "Interruptor" (y sus variantes doble/conmutado/conmutado transitorio) estaban mal categorizados como "carga" en vez de "control" — impedía conectarlos a una luminaria ("2 cargas no pueden conectarse entre sí"), cuando ese es justo el flujo normal control→carga
- ✨ `2026-12-06` Diagrama unifilar: el nodo "Circuito" dice "(PIA)" solo con normativa de familia IEC — con NEC/CIEN dice "(Breaker)", evitando confundir con terminología europea (usuario probando con NEC)
- 🐛 `2026-12-06` Diagrama unifilar: "Autoorganizar"/"Ajustar" podían agrandar demasiado los símbolos cuando había pocos nodos (el zoom "más grande que entra todo" llegaba cerca del tope de 8x) — tope propio de 1.5x para el Diagrama, sin tocar el zoom manual ni el del Plano
- ✨ `2026-12-06` Diagrama unifilar: "Autoorganizar" ahora centra cada nivel (ej. Acometida/Tablero) respecto del nivel más ancho (ej. varios circuitos) en vez de alinearlos todos al mismo borde — presentación más limpia a medida que se agregan circuitos
- 🐛 `2026-12-06` Neutro en trifásico: el llenado de conducto (NEC 310.15(E)(1)(3)) asumía SIEMPRE carga balanceada y nunca contaba el neutro como conductor portador de corriente — ahora cuenta cuando la mayor parte de la carga del circuito (por potencia real) es no lineal (electrónica, LED, variadores de frecuencia), marcado a mano por equipo con la nueva casilla "¿Carga no lineal?"
- ✨ `2026-12-06` Informe técnico: el resumen "N OK · N advertencia(s) · N error(es)" de integridad ahora es clickeable — toca una categoría y despliega la mini-lista con nombres (antes "OK" nunca se nombraba, solo se contaba); la versión impresa/PDF sigue mostrando las 3 categorías siempre abiertas, sin perder nada de lo que ya se imprimía
- 🐛 `2026-12-06` Diagrama unifilar: "Autoorganizar" ordenaba los hermanos de un nivel por orden de creación, sin relación con su padre real — con varios circuitos, sus equipos quedaban entrelazados (zigzag de conexiones cruzadas, reportado como "horizontal colapsa todo") y había que reordenar a mano después de cada Autoorganizar. Ahora usa una heurística de "centro de gravedad" (barycenter): los equipos de un mismo circuito quedan agrupados automáticamente, sin intervención manual (reproducido y verificado con el proyecto real que compartió el usuario)
- ✨ `2026-12-06` Valores propios de las protecciones (faltaban desde siempre): Diferencial ahora declara su Tipo (AC/A/F/B, IEC 61008/61009) con advertencia si protege un motor/carga no lineal en tipo AC; "¿Lleva DPS?" suma Clase (I/II/III) y corriente de descarga (kA); Tablero suma Polos del IGA; el breaker ya calculado del tablero se relabela "Breaker (IGA)" para distinguirlo del "Breaker" (PIA) de cada circuito; el circuito suma Curva de disparo (B/C/D) con advertencia si un motor queda en curva B

### Diciembre 2026 (semana 7: 7+)

- 🐛 `2026-12-07` "Tipo de equipo (NEC)" no tenía NINGÚN selector en el formulario de equipo — un equipo cargado a mano quedaba SIEMPRE en "Carga general", sin poder usar las demandas especiales de Motor/Cocina eléctrica/Secadora/A-C (Art. 430.24/220.53/220.54/220.55/422/440) ya implementadas en factorDemanda.ts pero inalcanzables salvo importando por texto/PDF con la palabra clave exacta. Se agrega el selector (8 tipos) + el campo de corriente de rotor bloqueado (LRA) condicional a Motor, ambos existían de punta a punta salvo la UI — cierra también la advertencia de "curva B + motor" de ayer, que hasta ahora casi nunca podía dispararse en el uso real
- ✨ `2026-12-07` Altura de instalación del equipo: se relabela "Referencia: Desde el techo/Desde el piso" (sonaba a "desde dónde se mide el número") a "¿Por dónde entra el conductor?: Baja desde el techo/Sube desde el piso" + nota explícita — la altura SIEMPRE es la de la caja sobre el piso en los 2 casos, confirmado en el código; el label viejo invitaba a la confusión que el usuario anticipó antes de que nadie la reportara
- 🎯 `2026-12-07` Decisión de producto: alcance de v1 confirmado (normativa + protecciones + Tableros/Fuentes de energía + Circuitos y resultados + Diagrama unifilar/Plano/Diagrama sobre plano + Informe técnico, con resultados fiables) — se oculta el registro de cuenta/guardado en la nube de la UI (`MOSTRAR_CUENTA = false`, mismo criterio que `MOSTRAR_IMPORTAR_PDF_IA`: código intacto, se reactiva después) por no ser indispensable para un electricista usando la app sola en su celular
- 📝 `2026-12-07` Auditoría de las 16 citas ITC-BT (REBT) del código: la mayoría confirmada en orden; se corrige un comentario documental (sin efecto en cálculo) que citaba mal una sección sobre detección de arco en fotovoltaico; se documentan en BACKLOG.md (item 11) 2 hallazgos que necesitan al usuario antes de tocar código — posible revisión 2026 de ITC-BT-23 (DPS) todavía sin confirmar contra el BOE real, y la tabla de agrupamiento de tubos enterrados probablemente mal atribuida a "ITC-BT-19 Tabla B" cuando parece ser de UNE 20460-5-523 Tabla 52-E2
- 📝 `2026-12-07` Cierre del item 11 (BACKLOG): el usuario aportó el texto oficial consolidado del BOE (reglamento + ITC, actualizado a 3-sep-2025) para confirmar los 2 hallazgos contra la fuente primaria. ITC-BT-23 (DPS): texto en vigor hoy sigue siendo la versión "clásica" (sobretensiones transitorias, 4 categorías, DPS por análisis de riesgo) — el modelo Clase I/II/III de DEC ya está correcto, sin cambios. "ITC-BT-19 Tabla B": confirmado que ITC-BT-19 §2.2.3 remite TODO lo de intensidades/agrupamiento a la norma UNE 20.460-5-523 y no publica tabla propia — se corrige la etiqueta (no los valores) en `canalizacionREBT.ts`, `instalacionEnterradaREBT.ts`, `PanelTableros.tsx` y 2 tests
- ✨ `2026-12-07` Variantes reales de "Caja de empalme" (BACKLOG item 1): nuevo selector "Modelo/tamaño" en el marcador del Plano, con las 13 variantes de catálogo confirmadas (dimensión + entradas + Ø tubo + fabricante — `modules/plano/variantesCajaEmpalme.ts`), gateado a REBT (IEC_ES) porque el equivalente en pulgadas para NEC/CIEN todavía no está investigado. Puramente documental, no valida todavía contra cuántos conductores pasan de verdad por ahí (eso queda para el item 6)
- ✨ `2026-12-08` Conteo de conductores por ducto en el Plano (BACKLOG item 6, Parte A): una ruta de conductor ahora puede vincularse a VARIOS circuitos/tableros a la vez (`RutaConductorPlano.entidadId` único → `.vinculos[]`, con migración para proyectos guardados) — ya no hace falta trazar rutas superpuestas cuando varios circuitos comparten físicamente el mismo tramo de ducto. El Plano dibuja "N×" sobre cada tramo según cuántos vínculos pasan por ahí; "Usar esta longitud" aplica el valor trazado a todos los vínculos de una. UI de chips (agregar/quitar vínculo) en vez del selector único de antes
- ✨ `2026-12-08` Detalle por ducto al abrir una caja de empalme (BACKLOG item 6, Parte B simplificada): botón "Ver detalle por ducto (N)" que agrupa, por cada ruta que converge en la caja, qué circuitos/tableros trae — a diferencia de "Pasan por acá" (lista plana ya existente), distingue qué trae cada ducto por separado, incluyendo uno ya trazado pero todavía sin vincular. Solo lectura — el editor de conexión interna real queda pospuesto a una versión futura, por decisión explícita del usuario
- 🐛 `2026-12-08` Hueco grande encontrado en la auditoría del núcleo: "Puesta a tierra" era puramente un símbolo decorativo, sin ningún dato real (ni conductor de protección por circuito, ni electrodo, ni esquema de red TN/TT/IT) a pesar de que GFCI/diferencial dependen conceptualmente de que exista. Resuelto parcialmente para esta versión (decisión del usuario): conductor de protección por circuito (`Normativa.seccionConductorProteccion`, implementado solo para IEC_ES con la Tabla 2 de ITC-BT-19 §2.3 verificada contra el BOE — NEC/CIEN quedan en null a propósito, su Tabla 250.122 no está verificada). Visible en "Circuitos y resultados" y el Informe técnico. Electrodo/resistencia de tierra y esquema de red quedan para la próxima versión (BACKLOG item 12)
- 🐛 `2026-12-08` Otro hueco encontrado, en cortocircuito: la Icc ya se calculaba correctamente (física verificada, reparto R/X con tabla X/R citada, recorre toda la cadena de tableros) pero nunca se comparaba contra la capacidad real de interrupción (Icu) de ningún breaker — el aviso solo le pedía al instalador que lo verificara a mano. Nuevo `Circuito.capacidadInterrupcionKA` (Icu de cada breaker de circuito) + `Tablero.capacidadInterrupcionIGAKA` (Icu del IGA) — ambos comparados automáticamente contra la Icc real del tablero en `BloqueCortocircuito` (✓/✗ explícito, o aviso neutro si falta el dato). La Icc MÍNIMA (coordinación de disparo en el extremo de un circuito largo) queda pospuesta, por decisión del usuario (BACKLOG item 13)
- 🐛 `2026-12-08` 2 bugs reales encontrados auditando tablero/subtablero/alimentadores: (1) `balanceFasesDeTablero` solo comparaba las líneas con AL MENOS un circuito/subtablero asignado — un tablero trifásico con todo puesto por error solo en L1/L2 (nada en L3) no disparaba ninguna advertencia, el caso de desbalance MÁS severo posible quedaba invisible; ahora arranca con las 3 líneas del tablero en 0A, así que una fase sin carga SÍ entra al cálculo. (2) `calcularAlimentadorAgregado` ya bloqueaba correctamente cuando un TABLERO HIJO estaba incompleto, pero un CIRCUITO PROPIO que no calculaba OK (sin equipos, distancia rota) se perdía en silencio — el alimentador se dimensionaba ignorando esa carga, sin avisar que el total ya no representa a todos los circuitos asignados; ahora bloquea igual que un hijo incompleto, nombrando el circuito exacto que falta
- 🐛 `2026-12-08` Diagrama unifilar automático: el nodo "Circuito (PIA)" nunca se había integrado a "↻ Cadena de protección REBT" (una referencia rota en el catálogo apuntaba a un BACKLOG.md que nunca tenía la entrada real) — los equipos se conectaban directo a la Barra/Diferencial, saltándose ese nodo por completo. Ahora la sincronización inserta un nodo "circuito" (uno por circuito, reusado entre sus equipos) entre el Diferencial/Barra y cada equipo, mismo patrón idempotente que ya usaba Diferencial. La falta de detección de ciclos indirectos en el grafo del diagrama (puramente documental, no afecta ningún cálculo) queda anotada en BACKLOG item 14, pospuesta por decisión del usuario
- ✨ `2026-12-09` Conductor de protección por circuito (BACKLOG item 12): ahora también calculado para NEC/CIEN, no solo REBT. `seccionConductorProteccionNEC` implementa la Tabla 250.122 (sección mínima del EGC por amperaje del breaker, no por sección de fase) para las 15-200A alcanzables con el catálogo de breakers NEC; CIEN la hereda automático por el spread `{...NEC}`. El documento que el usuario aportó como referencia tenía errores reales en varias filas (el propio documento admitía no haber verificado contra el NEC vigente) — se usaron en su lugar valores cruzados contra 2 rondas de búsqueda web independiente, mismo criterio ya usado para la ampacidad NEC. "Circuitos y resultados"/Informe técnico ahora muestran `PE=14 AWG`/`(PE 14 AWG)` bajo NEC/CIEN, antes no mostraban nada
- ✨ `2026-12-09` Icc MÍNIMA por circuito (BACKLOG item 13, hallazgo 2 — cierra el último pendiente de la auditoría de cortocircuito): antes solo se verificaba la Icc MÁXIMA en la barra del tablero contra la Icu del breaker (factor c=1.0); ahora también se encadena la impedancia PROPIA de cada circuito hasta su extremo más lejano (c≈0.95, IEC 60909) y se compara contra el disparo magnético GARANTIZADO de su curva declarada (B/C/D) — multiplicadores verificados IEC 60898-1 (límite SUPERIOR de cada rango: B=5×In, C=10×In, D=20×In, retro-calculado contra una tabla real de Zs máxima para confirmarlo). Nueva `TableroMediator.iccMinimaCircuito` + `verificarDisparoMinimo`; "Tableros" muestra el aviso ✗ real cuando un circuito no alcanza, o un aviso neutro cuando no declaró curva
- 🐛 `2026-12-09` Corrección a lo de arriba: el ✓/✗ de Icc mínima contra la curva quedó gateado a IEC — los multiplicadores 5/10/20×In son de IEC 60898, no verificados para breakers NEC/CIEN (la mayoría ni siquiera usa curva B/C/D, duda planteada por el usuario y confirmada). `iccMinA` sigue calculándose para cualquier normativa
- ✨ `2026-12-09` Protección contra falla por circuito (BACKLOG item 15/16): nuevo selector "Protección contra falla del breaker" (GFCI/AFCI/Dual) al ingresar un circuito, gateado a NEC/CIEN — consolida y reemplaza 2 campos sueltos que había antes para la misma idea (`Circuito.proteccionAFCI` + `Equipo.proteccionGFCI`, partidos entre 2 niveles del modelo) en `Circuito.proteccionFalla`, con migración automática para proyectos guardados con los campos viejos. La curva de disparo (B/C/D) sigue visible para todas las normativas — es un dato distinto (velocidad de disparo, no tipo de falla), con otro uso previo (advertencia "motor en curva B") que no depende de la normativa
- ✨ `2026-12-09` ID corto de equipo "C1-E1" como prefijo en los selectores de equipo del Plano (BACKLOG item 7, Parte A): se recalcula siempre al vuelo a partir de la etiqueta ACTUAL del circuito (a diferencia de `Equipo.etiqueta`, una sugerencia fija que queda vieja si el circuito se renombra después) — selector rápido en vez de elegir de una lista larga, con "buscar escribiendo" gratis en el `<select>` nativo
- ✨ `2026-12-09` "+ Hijo" en el Diagrama unifilar (BACKLOG item 7, Parte B): nuevo modo que crea un nodo Y lo conecta a un padre existente en un solo paso (antes eran 2 acciones separadas: crear nodo suelto + modo "Conectar"), encadenando directo al paso de "Vincular" cuando el tipo elegido admite una entidad real
- 🐛 `2026-12-09` Bug real encontrado armando lo de arriba: crear un nodo y conectarlo al padre en el MISMO handler (sin pasar por un re-render) reventaba con "el nodo de destino no existe" — la validación de la conexión corría contra el `nodosDiagrama` de React, que todavía no incluía el nodo recién creado (el `setState` es asíncrono). Nueva `crearNodoDiagramaConPadre` (useCircuitos.ts) valida contra un array local ya actualizado y dispara ambos cambios de estado juntos
- ✨ `2026-12-10` Sugerencia automática de "carga no lineal" por palabras clave en el nombre/función del equipo (BACKLOG item 9): escribir "LED", "variador"/"VFD", "electrónico", "fuente conmutada", "inversor" o "balasto electrónico" muestra un aviso con un botón "Marcar" — la casilla nunca se marca sola, decisión del usuario vía `AskUserQuestion` ("sugerencia sin marcar, un clic para confirmar"). Nueva `sugerirCargaNoLineal` (`modules/motor/deteccionCargaNoLineal.ts`), mismo patrón de palabras clave con singular/plural explícito que `elegirSimboloEquipo`
- ✨ `2026-12-10` Aviso de desvío del interruptor conmutado (BACKLOG item 10): si un interruptor controla una luminaria (`controlaMarcadorIds`), aparece un recordatorio (Plano + "Circuitos y resultados") de trazar a mano el desvío panel→interruptor→luminaria cuando corresponda — sin detectar geometría, decisión del usuario vía `AskUserQuestion`. Universal, no depende de la normativa activa
- 🐛 `2026-12-10` Encontrado de paso: los avisos de GFCI/AFCI seguían citando los checkboxes "Protegido por GFCI"/"Protegido por AFCI" eliminados el día anterior al consolidar `Circuito.proteccionFalla` — quedaron apuntando a un campo que ya no existe. Corregidos para citar el selector nuevo
- ✨ `2026-12-10` "Red local" como Fuente de energía explícita (BACKLOG item 8): repasando el código se confirmó que `rol` es puramente informativo hoy — declararla cuando es la ÚNICA fuente es la misma data que el tablero ya pide por su opción implícita, pura redundancia. Decisión del usuario vía `AskUserQuestion`: "Declarar fuente de energía" solo ofrece "Red local" cuando ya hay otra fuente (Batería/Generador) declarada — el caso real donde sirve (conmutación). Ninguna fuente ya creada se ve afectada
- ✨ `2026-12-10` Etiqueta derivada de una ruta de conductor (BACKLOG item 4): "Rutas de conductor" en el Plano ahora muestra, junto al nombre libre, de dónde a dónde va realmente el ducto — ej. "TD1 → Caja 1 → C1-E1" — resuelto a partir de qué marcadores caen sobre el camino trazado, nunca guardado ni editable a mano. Diseñado junto con el usuario a partir del flujo real de una instalación (panel → distribución → cajas de empalme como referente → rutas); corrigió el diseño inicial al confirmar que una caja de empalme suele estar EN EL MEDIO del camino, no en una punta (mismo criterio que ya usaba `entidadesPorCajaEmpalme`). Nunca toca `ruta.nombre` ni `ruta.vinculos`. De paso: confirmado que "tocar panel, abrir ruta, tocar caja, conectar" ya existe (`agregarNodoPlano` se engancha al marcador más cercano al trazar); mover vértices individuales de una ruta ya trazada NO existe — pasa como item nuevo (18) a "Ideas futuras"
- ✨ `2026-12-10` Lista de materiales — tramos de tubo por ducto (BACKLOG item 6, cierra el "Informe técnico" que había quedado pendiente): el usuario confirmó que esto es material de obra real para cotizar una instalación nueva o un reemplazo. El tramo comercial de tubo NO tiene un solo valor — verificado contra la ficha técnica de Wavin Centroamérica antes de asumir nada: PVC liviano/EMT ≈3.05m, PVC pesado ≈6.1m (coincide con la memoria del usuario de "18 o 22 pies"). Decisión vía `AskUserQuestion`: el instalador ingresa el tramo real a mano por ducto, nunca un valor asumido. Nuevo `RutaConductorPlano.tramoComercialM` + `PlanoMediator.tramosNecesarios`/`materialesDuctos` (agrupa por longitud de tramo, nunca mezcla tramos distintos en una sola suma) + nueva sección en Informe técnico, junto a "Materiales — metros de conductor por calibre" (2026-11-26) que también ganó la columna de circuitos/tableros vinculados por ducto. De paso, bug real encontrado: el texto de ayuda nuevo usaba la palabra "longitud" y chocaba con un selector `.last()` de un test ya existente (`test_plano_rutas_equipos.mjs`, que recorre toda la página porque TabsViewPager mantiene el Informe técnico montado en paralelo) — corregido reformulando esa oración. Pendiente real, NO resuelto y flagueado al usuario: "metros de conductor por calibre" sigue sumando solo 1 longitud por circuito, sin multiplicar por fase+neutro+tierra (decisión deliberada de 2026-11-26, el modelo tampoco distingue hoy si un trifásico de 4 hilos tiene neutro físico) — a decidir si se retoma. Tests `test_materiales_ductos_puro.mjs` + `test_materiales_ductos_ui.mjs`
- ✨ `2026-12-11` Materiales — conductores por color y calibre: cierra el pendiente de arriba (metros de conductor sin multiplicar por fase/neutro/tierra reales), agregado por el usuario ("usar el voltaje/fases para determinar los conductores... metros de cada conductor más el color según normativa"). Verificado antes de escribir nada: el color de FASE NO lo exige el NEC (200.6/250.119 solo exigen neutro blanco/gris y tierra verde/verde-amarillo — la fase es convención de la cuadrilla, negro/rojo/azul), a diferencia de IEC/REBT donde SÍ está codificado (IEC 60445: L1 marrón, L2 negro, L3 gris, neutro azul, tierra verde-amarillo). Decisión del usuario vía `AskUserQuestion`: mostrar el color NEC igual, rotulado "(convención, no es cita normativa)". La cantidad de conductores de FASE es estructural según Mono/Bi/Tri; neutro y tierra son ambiguos en la práctica real, así que son nuevos campos EDITABLES por circuito (`conductoresNeutro`/`conductoresTierra`) con una sugerencia al crear (`sugerirConductoresRol`, nunca forzada). Nuevo `Normativa.coloresConductor` (NEC/CIEN vs. IEC_ES, cada uno con su propio esquema verificado) + `resumenMaterialesPorColor` + nueva sección en Informe técnico, separada de la de 2026-11-26 (que se queda igual, documentando su propio alcance). Tests `test_materiales_color_puro.mjs` + `test_materiales_color_ui.mjs`
- 🐛 `2026-12-11` Pasada de verificación final (cerca de la fecha objetivo del 14) — revisando el PDF del Informe técnico visualmente se encontró un bug real preexistente: la vista de impresión quedaba con todo el fondo oscuro de la app alrededor del informe (desperdiciando tinta, justo lo que el propio diseño de esta vista dice evitar) y una página entera extra en blanco/oscuro de puro padding. Causa: `visibility:hidden` apaga el CONTENIDO de cada elemento pero nunca el fondo de `<body>` en sí (inline en `index.html`, `body *` no lo toca) ni el alto que `TabsViewPager` sigue reservando (invisible no significa fuera del flujo). Corregido con `html, body { background: #fff !important; }` + ocultando con `display:none` cada pestaña HERMANA a la que contiene el informe (nunca un ancestro del informe — eso sí lo recorta, probado y revertido). Extendido `test_informe_tecnico_ui.mjs` para que verifique el fondo blanco y que el alto total no sobre por el resto de la app
- 🐛 `2026-12-11` Siguiendo con la pasada de verificación final: revisando el comportamiento en celular se encontró otro bug real, más serio — el formulario de circuito/equipo en "Circuitos y resultados" se desbordaba ~100-130px más allá del ancho de un celular angosto (390px), dejando campos como "Tierra" (conductores físicos), "cos φ" o "Sube desde el piso" literalmente fuera de pantalla y SIN scroll para llegar a ellos (recorte silencioso por el `overflow:hidden` de cada panel de `TabsViewPager`, no una barra de scroll visible). Causa: el `<label>` de `Campo.tsx` usa `white-space:nowrap` a propósito (para truncar con "…" una etiqueta larga en vez de crecer la fila verticalmente) — pero un descendiente con texto `nowrap`, por defecto, es "inencogible" (`min-width:auto`) para CUALQUIER ancestro flex/grid: una etiqueta larga como "Capacidad de interrupción del breaker — Icu (kA, opcional)" empujaba TODA la tarjeta del formulario más ancha que la pantalla, aunque visualmente se viera truncada (la ellipsis solo recorta el texto pintado, nunca la caja de layout que ya se había forzado ancha). Corregido agregando `minWidth:0` al `<div>` y al `<label>` de `Campo.tsx` — componente compartido por prácticamente todos los formularios de la app, así que el fix alcanza a todos de una. Extendido `test_layout_mobile_general_ui.mjs` para verificar que la tarjeta del formulario de circuito entra en el ancho real del celular
- 📝 `2026-12-11` DEC como .apk (ver `APK.md`): decisión confirmada de empaquetarlo como Android nativo, solo instalación directa por ahora (sin Google Play). Bubblewrap (la herramienta oficial) resultó interactiva y no se pudo automatizar en este entorno de nube — se eligió PWABuilder en su lugar, mismo mecanismo TWA (Trusted Web Activity) por debajo, sin necesitar terminal. Generada la clave de firma (fuera del repo, nunca se commitea) y publicado `public/.well-known/assetlinks.json` con su huella SHA-256, para que la app abra en pantalla completa sin la barra de direcciones de Chrome. Falta que el usuario genere el .apk real en pwabuilder.com y lo pruebe en un Android
- 🐛 `2026-12-11` Primera prueba real del .apk instalado: el usuario reportó texto cortado en las tarjetas Ambientes/Rutas de conductor/Equipos del Plano, más un rectángulo negro que se veía sospechoso. Se descartó lo primero comparando contra el mismo link abierto en el navegador normal del celular (se ve bien apilado ahí) — específico de esa instalación de la APK, no del código. Lo segundo sí era real y reproducible fuera de la APK también: el placeholder de "sin plano cargado" (`PlanoCanvas.jsx`) usa 480px fijos de alto, proporcionados en escritorio pero ~2/3 de la pantalla en un celular angosto — un bloque negro sólido con una sola línea de texto que se lee como roto. Se agrega `className="plano-canvas-vacio"` (solo en el estado sin imagen y fuera de pantalla completa) con un `@media (max-width:680px)` que lo baja a 220px, mismo patrón que `circuitos-grid`/`plano-grid`. Verificado visualmente con Playwright a 393px de ancho
- 🐛 `2026-12-11` Terminología ajena a la normativa activa, encontrada por el usuario probando el .apk: el placeholder de "Capacidad contratada" citaba "básica REBT"/"elevada REBT" sin importar la normativa elegida (confuso bajo NEC/CIEN); ahora el ejemplo con esos términos solo aparece bajo REBT/IEC_ES. Auditado el resto del código buscando el mismo problema — el resto ya estaba correctamente gateado por normativa desde antes (DPS, simultaneidad de viviendas, protección de transformador REBT, volumen de baño, etc.), este era el único caso real. Más específico (pedido del usuario): "IGA" (Interruptor General Automático, terminología IEC/REBT) aparecía sin condicionar en el formulario de Tablero ("Polos del IGA", "Capacidad de interrupción del IGA", columna "Breaker (IGA)", aviso de verificación Icc/Icu) — ahora bajo NEC/CIEN se muestra "breaker principal" en su lugar (`etiquetaIGA`, PanelTableros.tsx — mismo criterio ya usado para "PIA" vs "Breaker" en el Diagrama unifilar, `nombreComponentePorNormativa`). El campo y el cálculo de Icc/Icu siguen siendo los mismos para todas las normativas, solo cambia el nombre mostrado — nunca se ocultó el dato (ocultarlo le habría quitado a NEC/CIEN la verificación automática de cortocircuito que ya tenían)
- ✨ `2026-12-12` El usuario subió un segundo proyecto real y reportó: "sigue siendo un poco molesto estar ingresando los datos en diagrama unifilar". Encontrado el motivo concreto: ya existía un botón que arma el Diagrama unifilar solo a partir de Tableros/Circuitos/Equipos (Tablero→IGA→Barra→[DPS]→[Diferencial]→Circuito→equipos), pero estaba gateado solo a REBT (IEC_ES) desde que se construyó (2026-11-28) porque DPS/Diferencial eran conceptos de esa normativa. Revisando el código, esos 2 pasos YA eran opcionales (solo si `tablero.llevaDPS`/`circuito.diferencialId`, ambos campos a su vez ya gateados a IEC_ES en su propia UI) — bajo NEC/CIEN se saltaban solos sin cambiar nada. Se sacó el gateo (`sincronizarCadenaProteccionREBT` en useCircuitos.ts) y se renombró el botón ("↻ Armar/actualizar diagrama desde este tablero", antes "↻ Cadena de protección REBT en el diagrama") y el nodo del interruptor principal (nuevo "Breaker ppal." bajo NEC/CIEN en vez de "IGA" — abreviado a propósito, "Breaker principal" completo no entra en el límite de 16 caracteres del nodo del diagrama). De paso, respondida su pregunta sobre si el tramo del interruptor de las luces se toma en cuenta en el cálculo: NO automáticamente — las rutas trazadas en el Plano solo alimentan la "Distancia (m)" del circuito si están vinculadas y se usa "Usar esta longitud"; una ruta de interruptor sin vincular (como las de su proyecto) es puramente documental/de materiales, nunca se compara contra la distancia que dimensiona el conductor. Tests `test_cadena_proteccion_nec_ui.mjs` (nuevo) + `test_cadena_proteccion_rebt_ui.mjs` (actualizado, sigue cubriendo la variante IEC_ES completa)
- ✨ `2026-12-11` El usuario subió un proyecto real ("prueba") pidiendo verificar la tabla de ampacidad — los cálculos en sí (ampacidad/breaker/caída de tensión de sus 3 circuitos) salieron correctos, pero se encontró un hueco real al revisarlo a fondo: su circuito "cocina" mezclaba iluminación (4 luminarias) con tomacorrientes (cafetera + uso general) en un solo circuito de 15A/14AWG. Verificado con fuentes reales (NEC es texto de pago, no accesible — citas cruzadas entre ecmag.com/IAEI/Mike Holt/un PDF de un departamento estatal de EE.UU., no el texto primario): NEC 210.11(C)(1) exige MÍNIMO 2 circuitos ramales de 20A dedicados a tomacorrientes de cocina/comedor/desayunador/despensa; 210.52(B) prohíbe que esos circuitos lleven iluminación u otros tomacorrientes. Nuevo `modules/plano/circuitoCocinaComedor.ts` + `avisosCircuitosCocina` en useCircuitos.ts: avisa por circuito cuando mezcla iluminación con un tomacorriente de cocina/comedor, y un banner de proyecto cuando hay tomas de cocina/comedor pero menos de 2 circuitos "limpios" (sin iluminación) de 20A que las sirvan. Mismo mecanismo que GFCI/AFCI (ambiente "Cocina"/"Comedor" ubicado en el Plano) — misma limitación ya aceptada: si el proyecto no usa el Plano, no dispara (fue justo el caso del proyecto "prueba" subido, que no tenía Plano cargado). Gateado a NEC/CIEN. Tests `test_circuito_cocina_comedor.mjs` (puro) + `test_circuito_cocina_comedor_ui.mjs` (UI real, Plano incluido)
- 🐛 `2026-12-11` El usuario subió un proyecto real y reportó: "pude anexar más equipo a un circuito que se supone dedicado... y mezclar equipos de distinto circuito" en el Diagrama unifilar. Confirmado: `DiagramaMediator.candidatosEntidad` para un nodo de equipo devolvía TODOS los equipos libres del proyecto, sin mirar si el nodo colgaba (en el árbol del diagrama) de un circuito distinto al real `equipo.circuitoId` — el diagrama podía mentir sobre el modelo canónico (contradice ARCHITECTURE.md §9: "el diagrama es una vista, nunca una segunda fuente de verdad"). Corregido: si el nodo ya tiene un padre tipo "circuito" en el árbol (vía `conexionesDiagrama`), los candidatos se restringen a los equipos de ESE circuito. Sin padre resuelto (nodo recién creado, sin conectar todavía) sigue mostrando todos los libres — vincular sigue siendo opcional. Verificado con Playwright contra el proyecto real del usuario + nueva prueba pura en `test_sync_diagrama.mjs`
- ✨ `2026-12-11` En el mismo reporte: "pon un nombre o una etiqueta a los equipos mostrados en el diagrama unifilar por si hay una instalación que tenga una gran cantidad de equipos" — con varios equipos llamados igual (ej. "luminarias"/"contactos" repetidos en distintos circuitos), el diagrama no los distinguía de un vistazo. Ahora cada nodo de equipo antepone su ID corto "C1-E1" (mismo mecanismo ya usado en el selector rápido del Plano, `App.etiquetado.idCorto` — se recalcula al vuelo, nunca se guarda)
- ✨ `2026-12-11` En el mismo pedido: en "Circuitos y resultados" el formulario de circuito mostraba "Curva de disparo del breaker/PIA" y "Protección contra falla del breaker" (GFCI/AFCI/Dual, solo NEC/CIEN) como 2 bloques separados y apilados — el primero, aunque universal, se leía como "el de REBT" por la palabra "PIA" en su label. Unificados en un solo bloque "Protección del circuito (opcional)" (mismo patrón visual de sub-etiquetas que "Conductores físicos"): bajo REBT muestra solo la curva (ya sin "PIA" en el label para NEC/CIEN), bajo NEC/CIEN muestra curva + GFCI/AFCI/Dual juntos. Ningún dato ni comportamiento cambia, solo la agrupación visual y el nombre mostrado
- 🐛 `2026-12-11` El usuario cuestionó la curva B/C/D en circuitos NEC: "¿su comportamiento no lo define el fabricante?". Investigado antes de tocar nada (2 rondas de búsqueda web con fuentes reales): confirmado que B/C/D es IEC 60898-1, **no** un estándar UL 489 — un breaker NEC/CIEN normal (incluidos GFCI/AFCI/Dual residenciales: Square D QO, Eaton CH/BR, Siemens Q, Leviton) no lleva esa letra, publica su propia curva tiempo-corriente del fabricante (verificado contra hojas técnicas reales de Square D). Decisión del usuario: ocultar el selector de curva para NEC/CIEN hasta tener un catálogo real UL por fabricante (gateado a familia IEC en FormularioCircuito.tsx), y de paso agregar K y Z al selector IEC — también reglamentarias, pero de IEC 60947-2 (no 60898-1 como B/C/D): K para motores/transformadores/cargas muy inductivas, Z para electrónica sensible/circuitos de control. A diferencia de B/C/D, K/Z no tienen un multiplicador único verificado entre fabricantes (K: 8-14×In según la fuente, Z: 2-3 o 2,4-3,6×In) — se agregan como dato documental en el selector pero NO entran a la verificación automática de Icc mínima (✓/✗), para no inventar un número de seguridad incierto. La advertencia de "curva B + motor" también quedó gateada a IEC (antes universal) — se hizo pasar `familiaNormativa` por 4 capas (`useCircuitos.ts` → `ValidacionMediator` → `modules/validacion/index.ts` → `referencial.ts`) para poder gatearla sin romper el patrón de módulo puro
- 🐛 `2026-12-11` Encontrado de paso en la misma auditoría: "Tipo de equipo (NEC)" (selector Motor/Cocina eléctrica/Secadora/etc. en el formulario de Equipo) se mostraba sin condicionar para todas las normativas, incluida REBT — confirmado que esto NUNCA afectaba el cálculo real (`reglasDemanda` de IEC_ES está vacío a propósito, todo cae en demanda100% de todos modos), así que era puramente una confusión visual, no un bug de cálculo. Gateado a NEC/CIEN (`FormularioEquipo.tsx`, nuevo prop `normativaActiva`) junto con el campo de corriente de rotor bloqueado (LRA) que depende de él. Dato ya existente en un proyecto REBT viejo no se toca
- 🎯 `2026-12-13` Publicada v1.0.0 (PWA en GitHub Pages + Release en GitHub) — primer lanzamiento público. De paso, empaquetado nativo: `.exe`/`.msi` de Windows vía Tauri (WebView2 del propio sistema, instalador de unos MB en vez de los cientos que pesaría con Electron) y un APK nativo de Android vía Capacitor (`com.jdavidgp.dec.app`, assets web empaquetados adentro, funciona offline desde la primera instalación — distinto del `.apk` tipo TWA que ya existía vía PWABuilder, que abre la PWA publicada). Ambos se compilan solos por GitHub Actions (este entorno de nube no tiene SDK de Android ni puede cross-compilar a Windows) y suben el instalador como artifact de la corrida, nunca tocan un Release solos — el usuario revisa y sube a mano, mismo criterio ya establecido para el `.apk` de PWABuilder
- ✨ `2026-12-13` "Profesional responsable" en el Informe técnico (usuario, el mismo día de publicar v1.0.0: "que separe de un apunte técnico a un documento profesional que puedo entregar"). Decisión vía `AskUserQuestion`: solo texto (nombre + N° de licencia/colegiado, opcional este último) + una línea en blanco para firmar a mano sobre el PDF ya impreso — sin canvas de firma digital, más simple y suficiente para el caso real. El bloque de firma solo aparece en el informe si el nombre está completado (nunca se inventa un firmante). Nuevo `ProyectoMeta.profesionalResponsable` (persistencia/tipos.ts) — se recuerda como default de un proyecto a otro vía localStorage (mismo patrón que `ImportarProyectoPDF.tsx`): un proyecto NUEVO lo precarga solo, uno que ya lo tenía (o que el usuario vació a propósito) no se pisa. Test `test_profesional_responsable_ui.mjs`
- ✨ `2026-12-13` "Equipos frecuentes" en el formulario de Equipo (sugerencia propia, aceptada por el usuario) — biblioteca PERSONAL del electricista en localStorage, compartida entre TODOS sus proyectos (a diferencia del profesional responsable de arriba, esto nunca viaja dentro del .json: es sobre el dispositivo, no sobre una instalación puntual). Decisión vía `AskUserQuestion`: guarda solo lo que identifica al EQUIPO (nombre, consumo W/A, cos φ, carga continua/no lineal, tipo NEC/LRA si aplica) — nunca cantidad, etiqueta ni circuito, que cambian cada vez que se reusa el mismo equipo; y un botón aparte "📋 Equipos frecuentes (N)" para administrar la lista (ver/usar/eliminar), no un selector inline. Botón "☆ Guardar como equipo frecuente" junto a "+ Agregar equipo" — guardar el mismo nombre de nuevo actualiza la entrada en vez de duplicarla (upsert por nombre exacto). Test `test_equipos_frecuentes_ui.mjs`
- ✨ `2026-12-13` "Circuitos frecuentes" en el formulario de Circuito (usuario, mismo patrón pedido explícito para completar "equipos frecuentes") — misma biblioteca personal en localStorage, ahora para el TIPO de circuito (tipo dedicado/mixto, fases, voltaje, material, temp. ambiente, protección contra falla/curva de disparo, capacidad de interrupción, conductores neutro/tierra) — nunca nombre, etiqueta, distancia, tablero ni diferencial, propios de cada instalación puntual. Mismo botón "📋 Circuitos frecuentes (N)" + "☆ Guardar como circuito frecuente", mismo upsert por combinación tipo+fases+voltaje. Test `test_circuitos_frecuentes_ui.mjs`
- ✨ `2026-12-13` "Mover vértice" en el Plano (BACKLOG.md item 18, usuario 2026-12-10) — arrastrar UN nodo individual de una pared/ruta ya trazada para ajustar por dónde dobla el ducto, sin mover todo el ambiente. Decisión vía `AskUserQuestion`: si el nodo es compartido con otra pared/ruta, se mueve TODO lo que lo comparte — no hizo falta lógica especial para eso, ya que los segmentos guardan IDs de nodo (no coordenadas copiadas) y `moverNodos` ya era genérico. Mecánica de arrastre calcada de "Mover equipo" (`onPointerDown` en el propio nodo). Test `test_mover_vertice_ui.mjs`
- ✨ `2026-12-14` Primera pasada de orden visual (usuario: "mucho espacio libre que no me gusta... quiero ver todo completo a pantalla sin tener que moverte abajo") — `Header.tsx` pasa de 3 líneas de texto (título + 2 párrafos descriptivos) a una sola fila compacta: el ícono real de la app (antes nunca había logo en pantalla, solo el texto "DEC") + título + la única línea que importa mantener por seguridad (el aviso de "orientativo"; el resto ya vive en el menú "Ayuda"). `BarraProyecto.tsx`: los 4 botones siempre visibles (Guardar .pdf / .json / Abrir / +Nuevo) se colapsan detrás de un único botón "Archivo ▾" (mismo patrón de menú que `MenuOpciones.tsx`). El aviso de responsabilidad/privacidad (antes un `<footer>` siempre visible al fondo de cada pantalla) ahora vive en un modal "Acerca de" (antes "Privacidad y responsabilidad" hacía scroll al pie) — se elimina esa franja fija de cada vista. Toque visual menor en `SelectorNormativa.tsx` (acento de color). Actualizados ~18 tests que referenciaban los botones viejos de `BarraProyecto`
- ✨ `2026-12-14` Logo del header rediseñado (usuario: "quiero que se combine con el tema en uso... y que no se vea como recuadro pegado sino que se mezcle naturalmente con la UI") — en vez del ícono PNG de la app (fondo navy fijo + letras en naranja/amarillo/teal, siempre esos colores sin importar el tema), ahora son 3 símbolos REALES del propio catálogo de diagramas (`SimboloDiagrama`: tablero eléctrico, interruptor termomagnético, motor — los 3 bloques del modelo de DEC), sin fondo propio, coloreados con `colores.copper` — el mismo acento que ya usan los botones primarios, así cambia de tono junto con el tema claro/musgo sin tocar código. Encontrado y corregido de paso: el nuevo `<svg>` del logo (con sus propios `<circle>`) rompía selectores de prueba sin acotar como `"svg circle"`/`"svg > g circle"` en varios tests del Plano, que ahora se acotan al `<svg>` del Plano (`page.locator("svg").last()`)
