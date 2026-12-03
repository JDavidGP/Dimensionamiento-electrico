# Qué es DEC y cómo está armado

Esta hoja responde 3 preguntas simples, para no tener que andar
preguntando o adivinando cada vez: **qué es** el proyecto, **dónde
vive**, y **cómo está construido** por dentro. Es la puerta de entrada;
los demás documentos (abajo hay un mapa) entran en detalle cuando haga
falta.

---

## 1. Qué es

**DEC (Dimensionamiento Eléctrico Completo)** es una calculadora de
instalaciones eléctricas para electricistas: calcula calibre de
conductor, breaker, caída de tensión, demanda, etc. bajo **NEC**,
**CIEN** e **IEC-España (REBT)**, y además incluye:

- **Plano inteligente**: cargar el plano de una vivienda/local, calibrar
  la escala, trazar paredes/ambientes/rutas de conductor y ubicar los
  equipos reales (tomas, luces, interruptores, tableros) sobre el plano.
- **Diagrama unifilar**: editor de la topología eléctrica (tableros →
  protecciones → circuitos), sincronizado con la tabla de circuitos.
- **Importación de proyectos desde PDF** usando una IA local (Ollama) —
  nunca manda el PDF a un servicio externo. *Decisión de producto,
  2026-12-03: oculta de la UI en esta ronda para no atrasar la primera
  publicación — el código sigue intacto, se reactiva en una
  actualización futura. Ver `BACKLOG.md`.*
- **Memoria técnica en PDF** con todo lo anterior embebido.
- Funciona como **PWA**: se puede instalar en el celular y calcula sin
  internet (todo corre en el navegador).

No es un producto genérico: cada regla de cálculo está pensada para que
Josué (electricista, Nicaragua) pueda confiar en el número que la app
le da, con la normativa citada.

## 2. Dónde vive

| Qué | Dónde |
|---|---|
| Código | GitHub: `JDavidGP/Dimensionamiento-electrico` |
| Rama de trabajo (única) | `claude/proyecto-dec-setup-zubpxr` — nunca se pushea a otra sin pedirlo explícito |
| App publicada (solo frontend, sin cuenta en la nube) | GitHub Pages, se publica solo con cada push a la rama de trabajo (ver `.github/workflows/deploy-pages.yml`) |
| Backend (cuentas + guardar en la nube) | vive en `backend/`, **no** se despliega automático todavía — hay que correrlo a mano/en un servidor propio |

## 3. Tipo de proyecto y stack

- **Frontend**: React 18 + TypeScript + Vite. SPA (una sola página, sin
  recargar). Compila a estático — no necesita servidor propio para
  funcionar, por eso se puede alojar gratis en GitHub Pages.
- **PWA**: `vite-plugin-pwa` genera el service worker — instalable y
  funciona offline. Detalle en `PWA.md`.
- **PDF**: `pdf-lib` (generar memoria técnica) + `pdfjs-dist` (leer PDF
  importado). Todo en el navegador, nada se sube a un servidor para esto.
- **Backend** (opcional, `backend/`): Node + Express + TypeScript +
  PostgreSQL (`pg`), con JWT para sesiones. Sirve **solo** para la
  función "Guardar en la nube" — el cálculo y el resto de la app
  funcionan sin él. `docker-compose.yml` levanta Postgres para desarrollo
  local.
- **IA local para importar PDF**: Ollama corriendo en la máquina del
  usuario (`modules/iaLocal/`) — nunca un servicio de IA en la nube.
- **Pruebas**: Node (`node tests/x.mjs`) + Playwright (UI real, con
  Chromium). `tests/run-all.mjs` corre toda la suite. CI en GitHub
  Actions corre esto mismo en cada push (`.github/workflows/tests.yml`).

## 4. Mapa de carpetas (frontend, `src/`)

```
src/
  core/            Mediadores (orquestan entre módulos) + servicios compartidos
  modules/         Lógica de dominio pura: motor de cálculo, normativa
                   (NEC/CIEN/IEC-España), validación, plano, diagrama,
                   persistencia, IA local, etc. — sin React, testeable aparte
  hooks/           useCircuitos: el estado real de la app en React
  components/      UI (pantallas/paneles/formularios)
  shared/          Tablas de datos estáticas, utilidades, constantes
  styles/          Colores/temas (claro/oscuro)
```

El **por qué** de esta separación (qué puede llamar a qué, dónde va
cada tipo de lógica) está en `ARCHITECTURE.md` — es el contrato técnico
que se sigue al agregar código nuevo. Esta hoja es el resumen rápido;
`ARCHITECTURE.md` es la letra chica para cuando hay dudas de dónde poner
algo.

## 5. Comandos esenciales

Ya están en `CLAUDE.md` para que Claude los use sin preguntar — acá el
resumen para uso manual:

```bash
npx tsc --noEmit    # typecheck
npm run build       # build de producción (necesario antes de correr tests)
PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium node tests/run-all.mjs   # suite completa
```

## 6. Mapa de documentos del repo

Para no perderse entre archivos — qué pregunta responde cada uno:

| Archivo | Para qué sirve |
|---|---|
| **ESTRUCTURA_PROYECTO.md** (este archivo) | Qué es, dónde vive, cómo está armado — punto de entrada |
| **README.md** | Documentación de producto: qué hace la app, normativas soportadas, historial detallado de todo lo construido ("Hoja de ruta") |
| **ARCHITECTURE.md** | Contrato técnico interno: reglas de qué módulo puede depender de cuál, para mantener el código ordenado a largo plazo |
| **PWA.md** | Detalle de cómo funciona la instalación como app/PWA |
| **BACKLOG.md** | Pedidos y feedback pendientes de resolver — la lista de "lo que falta" |
| **REGISTRO_DE_CAMBIOS.md** | Historial de qué se arregló/agregó, en orden, para consulta rápida |
| **CLAUDE.md** | Reglas de cómo trabajar con Claude Code en este repo (pedidos acotados, comandos, rama de trabajo) |
