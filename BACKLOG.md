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

## Pendientes activos (pedidos ya hechos, sin resolver)

### 1. Variantes de "Caja de empalme" (2/3/5 entradas/bocas)
- **De dónde salió:** feedback por lote del usuario, 2026-12-01/02.
- **Qué falta:** hoy "Caja de empalme" es un solo símbolo genérico en
  el Plano. Falta definir si la cantidad de entradas/bocas es un campo
  nuevo del marcador existente, o si son símbolos/variantes separadas.
- **Antes de programar:** candidato a una pregunta corta con
  `AskUserQuestion` (2-3 opciones concretas) antes de tocar código,
  siguiendo la regla de CLAUDE.md.

### 2. Distancia pedida 2 veces en el formulario de tablero/fuente de energía
- **De dónde salió:** mismo lote, 2026-12-01/02.
- **Qué falta:** confirmado que NO es un bug (son 2 datos distintos
  dentro del formulario), pero la UI no lo deja claro y genera
  confusión. Falta mejorar el texto/ubicación de los campos para que
  se entienda que no es una duplicación por error.

### 3. Posible confusión tri/bifásico en una importación por IA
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
