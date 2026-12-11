import { useState, useRef, type CSSProperties, type MouseEvent as ReactMouseEvent, type WheelEvent } from "react";
import { colores } from "../styles/colores.ts";
import { ApplicationMediator as App } from "../core/ApplicationMediator.ts";
import { ContenidoSvgDiagrama, cajaEnvolvente } from "./DiagramaSvgContenido.tsx";
import type { NodoDiagrama, ConexionDiagrama } from "../modules/diagrama/tipos.ts";
import type { Tablero, FuenteEnergia, Transformador } from "../core/services/DataProvider.ts";
import type { Circuito, Equipo, Diferencial } from "../modules/validacion/tipos.ts";
import type { TransformVista } from "../modules/geometria/vistaZoomPan.ts";
import type { Punto } from "../modules/geometria/index.ts";

// Editor mínimo del diagrama unifilar — Fase 3 de la spec del usuario
// (2026-11-20, segunda ronda: "primero lo mínimo"). Símbolos dibujados
// a mano (ver simbolosDiagrama.jsx) tras investigar fuentes externas y
// no encontrar ninguna que cubriera el catálogo completo con licencia
// y estilo consistentes — decisión explícita del usuario: "Dibujalo tu
// mismo".
//
// ZOOM/PAN Y AUTOORGANIZACIÓN (usuario, 2026-11-20, segundo pedido de
// su lista para el diagrama): el zoom/pan reusa el MISMO núcleo
// matemático que ya usa Plano (modules/geometria/vistaZoomPan.js, ver
// PlanoCanvas.jsx para el patrón original) — rueda del mouse (o los
// botones +/−) para zoom hacia donde apunta el cursor, arrastrar
// espacio VACÍO del lienzo en modo "Mover" para desplazar la vista
// (arrastrar un NODO en ese mismo modo lo mueve a él, no la vista —
// se distinguen porque el mousedown de un nodo hace stopPropagation
// antes de llegar acá). La autoorganización (modules/diagrama/
// autoorganizar.js) acomoda los nodos en capas según el sentido de las
// conexiones — nunca se dispara sola, es un botón; se puede seguir
// moviendo nodos a mano después.
//
// Reusa el modelo de datos y la validación YA construidos
// (modules/diagrama/*, DiagramaMediator) — este componente es
// puramente la vista, no duplica ninguna regla acá.
//
// SINCRONIZACIÓN CON LA TABLA (2026-11-19, "sincronización de
// diagramas con la tabla de circuitos"): un nodo cuyo tipo tiene
// entidadVinculada (tablero_electrico, contacto/luminaria/motor/carga_
// especial, generador/banco_baterias) puede vincularse a su entidad
// real (tablero/equipo/fuenteEnergia) — modo "Vincular", o al crearlo.
// Una vez vinculado, el NOMBRE que se dibuja es el de la entidad real
// (vivo, leído en cada render vía DiagramaMediator.resolverEntidad), no
// una copia — así sigue el modelo canónico de ARCHITECTURE.md §9: el
// diagrama es una VISTA, nunca una segunda fuente de verdad. Si la
// entidad vinculada se borra en la tabla, el hook (useCircuitos.js)
// desvincula el nodo automáticamente (entidadId -> null), nunca queda
// apuntando a un id muerto. La relación es 1 a 1 (una entidad no puede
// estar vinculada a dos nodos a la vez) — DiagramaMediator.
// candidatosEntidad ya excluye las que están en uso. Vincular es
// OPCIONAL siempre: un nodo sin vínculo sigue siendo válido (se dibuja
// la topología antes de tener todos los datos reales cargados, mismo
// criterio ya usado en fuentesEnergia/conmutación).

interface DiagramaUnifilarProps {
  nodosDiagrama: NodoDiagrama[];
  crearNodoDiagrama: (datos: Parameters<typeof App.diagrama.crearNodo>[0]) => NodoDiagrama;
  crearNodoDiagramaConPadre: (
    datos: Parameters<typeof App.diagrama.crearNodo>[0],
    padreId: string
  ) => { nodo: NodoDiagrama; conexion: { ok: boolean; motivo?: string } };
  editarNodoDiagrama: (id: string, cambios: Parameters<typeof App.diagrama.editarNodo>[1]) => void;
  eliminarNodoDiagrama: (id: string) => void;
  autoorganizarDiagrama?: (orientacion?: "vertical" | "horizontal") => NodoDiagrama[];
  conexionesDiagrama: ConexionDiagrama[];
  crearConexionDiagrama: (datos: Parameters<typeof App.diagrama.crearConexionValidada>[0]) => { ok: boolean; motivo?: string; conexion?: ConexionDiagrama };
  eliminarConexionDiagrama: (id: string | undefined) => void;
  tableros?: Tablero[];
  equipos?: Equipo[];
  circuitos?: Circuito[];
  diferenciales?: Diferencial[];
  fuentesEnergia?: FuenteEnergia[];
  transformadores?: Transformador[];
  normativaActiva?: string;
}

interface Arrastre {
  nodoId: string;
  offsetX: number;
  offsetY: number;
}

export default function DiagramaUnifilar({
  nodosDiagrama,
  crearNodoDiagrama,
  crearNodoDiagramaConPadre,
  editarNodoDiagrama,
  eliminarNodoDiagrama,
  autoorganizarDiagrama,
  conexionesDiagrama,
  crearConexionDiagrama,
  eliminarConexionDiagrama,
  tableros = [],
  equipos = [],
  circuitos = [],
  diferenciales = [],
  fuentesEnergia = [],
  transformadores = [],
  normativaActiva,
}: DiagramaUnifilarProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const familiaNormativa = App.normativa.obtener(normativaActiva)?.familia ?? null;
  const categorias = App.diagrama.componentesPorCategoria();
  const primeraCategoria = Object.keys(categorias)[0];
  const [tipoSeleccionado, setTipoSeleccionado] = useState(categorias[primeraCategoria]?.[0]?.id ?? "");
  const [nombreNuevoNodo, setNombreNuevoNodo] = useState("");
  const [entidadNuevoNodo, setEntidadNuevoNodo] = useState(""); // id de tablero/equipo/fuenteEnergia a vincular, o "" = sin vincular
  const [modo, setModo] = useState<"mover" | "conectar" | "eliminar" | "vincular" | "hijo">("mover");
  const [origenPendiente, setOrigenPendiente] = useState<string | null>(null);
  // Modo "+ Hijo" — usuario, 2026-12-06 (BACKLOG item 7, Parte B):
  // "reducir cuántos modos/clics hacen falta para armar tablero→
  // circuito→protección→equipo". Antes eran 2 acciones separadas
  // ("Agregar" un nodo suelto + modo "Conectar" origen→destino); clic
  // en un nodo YA existente en este modo fija ese nodo como PADRE del
  // próximo nodo a crear — el formulario de abajo (mismo tipo+nombre
  // que "Agregar" de la barra) crea el nodo Y la conexión al padre en
  // un solo paso, y encadena directo al paso de "Vincular" si el tipo
  // elegido lo admite (ver crearHijo más abajo).
  const [nodoPadreHijo, setNodoPadreHijo] = useState<string | null>(null);
  const [arrastre, setArrastre] = useState<Arrastre | null>(null);
  const [posicionesArrastre, setPosicionesArrastre] = useState<Record<string, Punto>>({}); // nodoId -> {x,y} mientras se arrastra
  const [aviso, setAviso] = useState("");
  const [nodoVinculando, setNodoVinculando] = useState<string | null>(null); // id del nodo cuyo vínculo se está editando
  const [entidadEdicion, setEntidadEdicion] = useState("");
  const [transformVista, setTransformVista] = useState<TransformVista>(() => App.diagrama.transformVistaInicial());
  // Vista de "Autoorganizar" (usuario, 2026-11-29: "cuando son muchos
  // circuitos la vista vertical no contiene todo... pensé que una vista
  // en horizontal puede arreglar eso") — puramente de presentación
  // (igual criterio que transformVista/zoom: no se guarda en el
  // proyecto, cada apertura empieza en "vertical").
  const [orientacionAutoorganizar, setOrientacionAutoorganizar] = useState<"vertical" | "horizontal">("vertical");
  const arrastreVistaRef = useRef<Punto | null>(null); // último punto de PANTALLA mientras se arrastra la VISTA (pan) — null = no se está arrastrando

  const entidadesPorRef = { tableros, equipos, fuentesEnergia, transformadores, circuitos, diferenciales };

  function mostrarAviso(texto: string): void {
    setAviso(texto);
    setTimeout(() => setAviso(""), 5000);
  }

  /** Nombre/contexto legible de una entidad candidata, para las listas de vínculo. */
  function etiquetaEntidad(tipoNodo: string, entidad: { nombre?: string; etiqueta?: string; circuitoId?: string | null }): string {
    const comp = App.diagrama.obtenerComponente(tipoNodo);
    if (comp?.entidadVinculada === "equipo") {
      const circuito = circuitos.find((c) => c.id === entidad.circuitoId);
      const tablero = circuito ? tableros.find((t) => t.id === circuito.tableroId) : null;
      const contexto = [circuito?.nombre, tablero?.nombre].filter(Boolean).join(" · ");
      return contexto ? `${entidad.nombre || "Equipo sin nombre"} (${contexto})` : entidad.nombre || "Equipo sin nombre";
    }
    // Circuito (PIA) — mismo criterio que el resto de la app: la
    // etiqueta corta (ej. "TD1-C3") identifica mejor que el nombre
    // largo, con el nombre como respaldo.
    if (comp?.entidadVinculada === "circuito") {
      return entidad.etiqueta || entidad.nombre || "Circuito sin nombre";
    }
    return entidad.nombre || "(sin nombre)";
  }

  function posicionPorDefecto(): Punto {
    const n = nodosDiagrama.length;
    return { x: 40 + (n % 6) * 150, y: 20 + Math.floor(n / 6) * 125 };
  }

  function agregarNodo(): void {
    const comp = App.diagrama.obtenerComponente(tipoSeleccionado);
    if (!comp) return;
    crearNodoDiagrama({
      tipo: tipoSeleccionado,
      nombre: nombreNuevoNodo.trim() || comp.nombre,
      posicion: posicionPorDefecto(),
      entidadId: entidadNuevoNodo || null,
    });
    setNombreNuevoNodo("");
    setEntidadNuevoNodo("");
  }

  /**
   * "+ Agregar hijo aquí" (BACKLOG item 7, Parte B) — crea un nodo del
   * tipo/nombre elegidos Y la conexión `padre` → nodo nuevo en un solo
   * paso (antes: crear el nodo suelto + entrar a modo "Conectar" como
   * 2 acciones separadas). Usa `crearNodoDiagramaConPadre` (no
   * `crearNodoDiagrama` + `crearConexionDiagrama` por separado): la
   * conexión necesita validarse contra un array que YA incluya el nodo
   * recién creado, y el `nodosDiagrama` de este componente (prop, de
   * un render que todavía no vio el nodo nuevo) no alcanza — ver el
   * comentario largo en useCircuitos.ts. Si la conexión no es válida
   * (cardinalidad/categoría, ver validarConexion), el nodo queda creado
   * igual — mismo riesgo que ya existía con el flujo de 2 pasos, no es
   * una regresión — y se avisa el motivo. Si el tipo elegido admite
   * vincularse a una entidad real, encadena directo al paso de
   * "Vincular" para ese nodo nuevo, sin salir del flujo.
   */
  function crearHijo(padreId: string): void {
    const comp = App.diagrama.obtenerComponente(tipoSeleccionado);
    const padre = nodosDiagrama.find((n) => n.id === padreId);
    if (!comp || !padre) return;
    const { nodo: nuevoNodo, conexion: resultado } = crearNodoDiagramaConPadre(
      {
        tipo: tipoSeleccionado,
        nombre: nombreNuevoNodo.trim() || comp.nombre,
        posicion: { x: padre.posicion.x, y: padre.posicion.y + 110 },
        entidadId: null,
      },
      padreId
    );
    if (!resultado.ok) mostrarAviso(resultado.motivo ?? "El nodo se creó, pero no se pudo conectar automáticamente al padre.");
    if (comp.entidadVinculada) {
      setNodoVinculando(nuevoNodo.id ?? null);
      setEntidadEdicion("");
    }
    setNodoPadreHijo(null);
    setNombreNuevoNodo("");
  }

  function puntoPantalla(e: { clientX: number; clientY: number }): Punto {
    const rect = svgRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  /** Punto del evento, YA convertido de pantalla a espacio MODELO (donde viven nodo.posicion) — divide/resta el zoom/pan actual. */
  function coordenadasSvg(e: { clientX: number; clientY: number }): Punto {
    return App.diagrama.aModelo(puntoPantalla(e), transformVista);
  }

  function posicionDe(nodo: NodoDiagrama): Punto {
    return (nodo.id ? posicionesArrastre[nodo.id] : undefined) ?? nodo.posicion;
  }

  /** Click en el LIENZO (no en un nodo — el mousedown de un nodo hace stopPropagation antes de llegar acá) — en modo "Mover", arranca el pan de la vista. */
  function alMouseDownSvg(e: ReactMouseEvent<SVGSVGElement>): void {
    if (modo === "mover") {
      arrastreVistaRef.current = { x: e.clientX, y: e.clientY };
    }
  }

  function alWheelSvg(e: WheelEvent<SVGSVGElement>): void {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    setTransformVista((actual) => App.diagrama.aplicarZoom(actual, factor, puntoPantalla(e)));
  }

  function zoomBoton(factor: number): void {
    const rect = svgRef.current?.getBoundingClientRect();
    const centro = rect ? { x: rect.width / 2, y: rect.height / 2 } : { x: 0, y: 0 };
    setTransformVista((actual) => App.diagrama.aplicarZoom(actual, factor, centro));
  }

  function restablecerVista(): void {
    setTransformVista(App.diagrama.transformVistaInicial());
  }

  /**
   * "Ajustar" (usuario, 2026-12-06, probando en su PC: "a partir de 5
   * circuitos no puedo alcanzar ver todos... tengo que alejarlo y se ve
   * pequeño") — a diferencia de restablecerVista (zoom fijo en 100%,
   * puede no alcanzar para mostrar todo, o sobrar espacio de más si hay
   * pocos nodos), esto calcula el zoom MÁS GRANDE que entra TODO el
   * diagrama en el lienzo actual — mismo criterio que ya usa el botón
   * "Ajustar" del Plano (App.plano.ajustarAVentana con el tamaño real
   * de la imagen cargada), acá con cajaEnvolvente() en vez del tamaño
   * de una imagen. Se recalcula cada vez (nunca se guarda) — el tamaño
   * real del lienzo puede cambiar entre dispositivos.
   */
  function ajustarVistaDiagrama(nodos: NodoDiagrama[] = nodosDiagrama): void {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const caja = cajaEnvolvente(nodos);
    // Tope de zoom propio del Diagrama (usuario, 2026-12-06: "cuando hay
    // pocos circuitos y toco autoorganizar se agrandan bastante los
    // símbolos") — con pocos nodos, el zoom "más grande que entra todo"
    // puede superar varias veces el tamaño natural del símbolo (120x68).
    // 1.5 evita eso sin afectar el tope del Plano (App.plano usa la
    // misma función compartida, con su propio ZOOM_MAX de 8 por defecto).
    setTransformVista(App.diagrama.ajustarAVentana(caja.ancho, caja.alto, rect.width, rect.height, 1.5));
  }

  function alMouseDownNodo(e: ReactMouseEvent, nodo: NodoDiagrama): void {
    e.stopPropagation();
    if (modo === "eliminar") {
      eliminarNodoDiagrama(nodo.id!);
      if (origenPendiente === nodo.id) setOrigenPendiente(null);
      return;
    }
    if (modo === "vincular") {
      const comp = App.diagrama.obtenerComponente(nodo.tipo);
      if (!comp?.entidadVinculada) {
        mostrarAviso(`"${comp?.nombre ?? nodo.tipo}" no se vincula a datos del proyecto — es un nodo puramente de diagrama.`);
        return;
      }
      setNodoVinculando(nodo.id ?? null);
      setEntidadEdicion(nodo.entidadId ?? "");
      return;
    }
    if (modo === "conectar") {
      if (!origenPendiente) {
        setOrigenPendiente(nodo.id ?? null);
      } else if (origenPendiente === nodo.id) {
        setOrigenPendiente(null);
      } else {
        const resultado = crearConexionDiagrama({ nodoOrigenId: origenPendiente, nodoDestinoId: nodo.id! });
        if (!resultado.ok) mostrarAviso(resultado.motivo ?? "No se pudo crear la conexión.");
        setOrigenPendiente(null);
      }
      return;
    }
    if (modo === "hijo") {
      setNodoPadreHijo((actual) => (actual === nodo.id ? null : nodo.id ?? null));
      return;
    }
    const pos = coordenadasSvg(e);
    setArrastre({ nodoId: nodo.id!, offsetX: pos.x - nodo.posicion.x, offsetY: pos.y - nodo.posicion.y });
  }

  function alMouseMoveSvg(e: ReactMouseEvent<SVGSVGElement>): void {
    if (arrastreVistaRef.current) {
      const dx = e.clientX - arrastreVistaRef.current.x;
      const dy = e.clientY - arrastreVistaRef.current.y;
      setTransformVista((actual) => App.diagrama.aplicarPan(actual, { x: dx, y: dy }));
      arrastreVistaRef.current = { x: e.clientX, y: e.clientY };
      return;
    }
    if (!arrastre) return;
    const pos = coordenadasSvg(e);
    setPosicionesArrastre((prev) => ({
      ...prev,
      [arrastre.nodoId]: { x: Math.max(0, pos.x - arrastre.offsetX), y: Math.max(0, pos.y - arrastre.offsetY) },
    }));
  }

  function alMouseUpSvg(): void {
    arrastreVistaRef.current = null;
    if (arrastre) {
      const posicionFinal = posicionesArrastre[arrastre.nodoId];
      if (posicionFinal) editarNodoDiagrama(arrastre.nodoId, { posicion: posicionFinal });
      setArrastre(null);
    }
  }

  const botonModo = (valor: "mover" | "conectar" | "eliminar" | "vincular" | "hijo", label: string) => (
    <button
      type="button"
      onClick={() => {
        setModo(valor);
        setOrigenPendiente(null);
        setNodoVinculando(null);
        setNodoPadreHijo(null);
      }}
      style={{
        padding: "5px 10px",
        borderRadius: 3,
        border: `1px solid ${modo === valor ? colores.copper : colores.border}`,
        background: modo === valor ? colores.copper : "transparent",
        color: modo === valor ? colores.textSobreAcento : colores.textDim,
        fontWeight: 600,
        fontSize: 11.5,
        cursor: "pointer",
      }}
    >
      {label}
    </button>
  );

  return (
    <div style={{ background: colores.panel, border: `1px solid ${colores.border}`, borderRadius: 4, padding: 14 }}>
      <div style={{ fontSize: 11, color: colores.textDim, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 10 }}>
        Diagrama unifilar
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 8 }}>
        <select
          value={tipoSeleccionado}
          onChange={(e) => {
            setTipoSeleccionado(e.target.value);
            setEntidadNuevoNodo("");
          }}
          style={{ padding: "6px 8px", borderRadius: 3, border: `1px solid ${colores.border}`, background: colores.bg, color: colores.textMain, fontSize: 12 }}
        >
          {Object.entries(categorias).map(([cat, items]) => (
            <optgroup key={cat} label={cat}>
              {items.map((c) => (
                <option key={c.id} value={c.id}>
                  {App.diagrama.nombreComponentePorNormativa(c.id, familiaNormativa)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <input
          value={nombreNuevoNodo}
          onChange={(e) => setNombreNuevoNodo(e.target.value)}
          placeholder="Nombre (ej. Q1, TD-01)"
          style={{ padding: "6px 8px", borderRadius: 3, border: `1px solid ${colores.border}`, background: colores.bg, color: colores.textMain, fontSize: 12, width: 140 }}
        />
        {App.diagrama.obtenerComponente(tipoSeleccionado)?.entidadVinculada && (
          <select
            value={entidadNuevoNodo}
            onChange={(e) => setEntidadNuevoNodo(e.target.value)}
            style={{ padding: "6px 8px", borderRadius: 3, border: `1px solid ${colores.border}`, background: colores.bg, color: colores.textMain, fontSize: 12, maxWidth: 220 }}
          >
            <option value="">— Vincular a (opcional) —</option>
            {App.diagrama
              .candidatosEntidad(tipoSeleccionado, { tableros, equipos, fuentesEnergia, transformadores, circuitos, diferenciales, nodos: nodosDiagrama })
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {etiquetaEntidad(tipoSeleccionado, c)}
                </option>
              ))}
          </select>
        )}
        <button
          type="button"
          onClick={agregarNodo}
          style={{ padding: "6px 10px", borderRadius: 3, border: "none", background: colores.copper, color: colores.textSobreAcento, fontWeight: 700, fontSize: 12, cursor: "pointer" }}
        >
          + Agregar
        </button>

        <div style={{ flex: 1 }} />

        {autoorganizarDiagrama && (
          <>
            {/* Sin <div> envolviendo este par: algunas pruebas ubican el
                panel entero subiendo un número fijo de ancestros <div>
                desde el botón "Autoorganizar" (es el único elemento así
                de identificable en este panel) — un wrapper nuevo acá
                corre esa cuenta y las rompe. Un Fragment no agrega nodo
                al DOM, así que el botón sigue siendo hermano directo del
                resto de la barra, como antes de este selector. */}
            <select
              value={orientacionAutoorganizar}
              onChange={(e) => setOrientacionAutoorganizar(e.target.value as "vertical" | "horizontal")}
              title="Hacia dónde crece el diagrama al autoorganizar — 'Horizontal' ayuda cuando un tablero con muchos circuitos queda más ancho que la pantalla."
              style={{ padding: "5px 6px", borderRadius: 3, border: `1px solid ${colores.border}`, background: colores.bg, color: colores.textMain, fontSize: 11.5 }}
            >
              <option value="vertical">↕ Vertical</option>
              <option value="horizontal">↔ Horizontal</option>
            </select>
            <button
              type="button"
              onClick={() => {
                // Usuario, 2026-12-06, probando en su PC: "cuando quiero
                // cambiar de horizontal a vertical y toco autoorganizar
                // no sucede nada" — SÍ recalculaba las posiciones, pero
                // nunca tocaba zoom/pan: si ya estabas acercado/
                // desplazado mirando el layout anterior, el nuevo (en
                // otro lugar del espacio modelo) quedaba fuera de vista.
                // ajustarVistaDiagrama (no restablecerVista) para que de
                // una quede TODO visible, sin importar cuántos nodos
                // tenga — mismo problema que "no entran 5+ circuitos sin
                // alejar tanto que se ve chico" (ítem aparte, mismo lote
                // de feedback). Usa la lista RECIÉN calculada que
                // devuelve autoorganizarDiagrama, no el estado
                // `nodosDiagrama` — ese todavía tendría las posiciones
                // VIEJAS hasta el próximo render.
                const nodosNuevos = autoorganizarDiagrama(orientacionAutoorganizar);
                ajustarVistaDiagrama(nodosNuevos);
              }}
              disabled={nodosDiagrama.length === 0}
              title="Acomoda los nodos en capas según el sentido de las conexiones — se puede seguir moviendo a mano después"
              style={{
                padding: "5px 10px",
                borderRadius: 3,
                border: `1px solid ${colores.border}`,
                background: "transparent",
                color: nodosDiagrama.length === 0 ? colores.textDim : colores.copper,
                fontWeight: 600,
                fontSize: 11.5,
                cursor: nodosDiagrama.length === 0 ? "not-allowed" : "pointer",
              }}
            >
              ⇅ Autoorganizar
            </button>
          </>
        )}

        {botonModo("mover", "Mover")}
        {botonModo("conectar", "Conectar")}
        {botonModo("hijo", "+ Hijo")}
        {botonModo("vincular", "Vincular")}
        {botonModo("eliminar", "Eliminar")}
      </div>

      <div style={{ fontSize: 11, color: colores.textDim, marginBottom: 6 }}>
        {modo === "mover" && "Arrastrá un nodo para reposicionarlo, o el lienzo vacío para mover la vista. Rueda del mouse (o los botones +/−) para zoom."}
        {modo === "conectar" &&
          (origenPendiente
            ? "Hacé click en el nodo de destino (o de nuevo en el mismo para cancelar)."
            : "Hacé click en el nodo de origen, después en el de destino.")}
        {modo === "hijo" &&
          (nodoPadreHijo
            ? "Elegí el tipo/nombre del nodo hijo abajo y confirmá — se crea conectado a este nodo en un solo paso."
            : "Hacé click en el nodo que va a ser el PADRE del nuevo nodo (ej. TD-01 para agregarle un circuito).")}
        {modo === "vincular" && "Hacé click en un nodo (tablero, equipo o fuente de energía) para vincularlo con su dato real del proyecto."}
        {modo === "eliminar" && "Hacé click en un nodo o una conexión para eliminarlo."}
      </div>

      {nodoPadreHijo &&
        (() => {
          const padre = nodosDiagrama.find((n) => n.id === nodoPadreHijo);
          if (!padre) return null;
          return (
            <div
              style={{
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
                alignItems: "center",
                background: colores.bg,
                border: `1px solid ${colores.border}`,
                borderRadius: 3,
                padding: 8,
                marginBottom: 8,
              }}
            >
              <span style={{ fontSize: 11.5, color: colores.textDim }}>+ Agregar hijo de &quot;{padre.nombre}&quot;:</span>
              <select
                value={tipoSeleccionado}
                onChange={(e) => setTipoSeleccionado(e.target.value)}
                style={{ padding: "5px 7px", borderRadius: 3, border: `1px solid ${colores.border}`, background: colores.panel, color: colores.textMain, fontSize: 12 }}
              >
                {Object.entries(categorias).map(([cat, items]) => (
                  <optgroup key={cat} label={cat}>
                    {items.map((c) => (
                      <option key={c.id} value={c.id}>
                        {App.diagrama.nombreComponentePorNormativa(c.id, familiaNormativa)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <input
                value={nombreNuevoNodo}
                onChange={(e) => setNombreNuevoNodo(e.target.value)}
                placeholder="Nombre (ej. Q1, TD-01)"
                style={{ padding: "5px 7px", borderRadius: 3, border: `1px solid ${colores.border}`, background: colores.panel, color: colores.textMain, fontSize: 12, width: 140 }}
              />
              <button
                type="button"
                onClick={() => crearHijo(nodoPadreHijo)}
                style={{ padding: "5px 10px", borderRadius: 3, border: "none", background: colores.copper, color: colores.textSobreAcento, fontWeight: 700, fontSize: 11.5, cursor: "pointer" }}
              >
                Crear y conectar
              </button>
              <button
                type="button"
                onClick={() => setNodoPadreHijo(null)}
                style={{ padding: "5px 10px", borderRadius: 3, border: `1px solid ${colores.border}`, background: "transparent", color: colores.textDim, fontSize: 11.5, cursor: "pointer" }}
              >
                Cancelar
              </button>
            </div>
          );
        })()}

      {nodoVinculando &&
        (() => {
          const nodo = nodosDiagrama.find((n) => n.id === nodoVinculando);
          if (!nodo) return null;
          const candidatos = App.diagrama.candidatosEntidad(nodo.tipo, {
            tableros,
            equipos,
            fuentesEnergia,
            transformadores,
            circuitos,
            diferenciales,
            nodos: nodosDiagrama,
            nodoId: nodo.id,
            conexiones: conexionesDiagrama,
          });
          return (
            <div
              style={{
                display: "flex",
                gap: 8,
                alignItems: "center",
                flexWrap: "wrap",
                background: colores.bg,
                border: `1px solid ${colores.border}`,
                borderRadius: 3,
                padding: 8,
                marginBottom: 8,
              }}
            >
              <span style={{ fontSize: 11.5, color: colores.textDim }}>Vincular "{nodo.nombre}" a:</span>
              <select
                value={entidadEdicion}
                onChange={(e) => setEntidadEdicion(e.target.value)}
                style={{ padding: "5px 7px", borderRadius: 3, border: `1px solid ${colores.border}`, background: colores.panel, color: colores.textMain, fontSize: 12 }}
              >
                <option value="">— Sin vincular —</option>
                {candidatos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {etiquetaEntidad(nodo.tipo, c)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  editarNodoDiagrama(nodo.id!, { entidadId: entidadEdicion || null });
                  setNodoVinculando(null);
                }}
                style={{ padding: "5px 10px", borderRadius: 3, border: "none", background: colores.copper, color: colores.textSobreAcento, fontWeight: 700, fontSize: 11.5, cursor: "pointer" }}
              >
                Guardar
              </button>
              <button
                type="button"
                onClick={() => setNodoVinculando(null)}
                style={{ padding: "5px 10px", borderRadius: 3, border: `1px solid ${colores.border}`, background: "transparent", color: colores.textDim, fontSize: 11.5, cursor: "pointer" }}
              >
                Cancelar
              </button>
            </div>
          );
        })()}

      {aviso && (
        <div style={{ fontSize: 11.5, color: colores.error, background: colores.errorFondo, border: `1px solid ${colores.errorBorde}`, borderRadius: 3, padding: "6px 8px", marginBottom: 8 }}>
          ⚠ {aviso}
        </div>
      )}

      <div style={{ position: "relative" }}>
        <svg
          ref={svgRef}
          width="100%"
          height={420}
          style={{
            background: colores.bg,
            border: `1px solid ${colores.border}`,
            borderRadius: 4,
            display: "block",
            cursor: modo === "mover" ? "grab" : "default",
            // Usuario, 2026-12-06, probando en su PC: nodos como
            // "MEDIDOR"/"GND" quedaban resaltados en azul (selección de
            // texto del navegador) al arrastrar en vez de moverse —
            // mismo fix que ya tiene el <svg> del Plano (PlanoCanvas.jsx)
            // para el mismo problema, nunca aplicado acá.
            userSelect: "none",
            WebkitUserSelect: "none",
          }}
          onMouseDown={alMouseDownSvg}
          onMouseMove={alMouseMoveSvg}
          onMouseUp={alMouseUpSvg}
          onMouseLeave={alMouseUpSvg}
          onWheel={alWheelSvg}
        >
          <g transform={`translate(${transformVista.panX},${transformVista.panY}) scale(${transformVista.zoom})`}>
            <ContenidoSvgDiagrama
              nodosDiagrama={nodosDiagrama}
              conexionesDiagrama={conexionesDiagrama}
              entidadesPorRef={entidadesPorRef}
              posicionDe={posicionDe}
              esSeleccionado={(id) => origenPendiente === id || nodoVinculando === id}
              onMouseDownNodo={alMouseDownNodo}
              onClickConexion={(cx) => modo === "eliminar" && eliminarConexionDiagrama(cx.id)}
              cursorDeNodo={() => (modo === "mover" ? "grab" : "pointer")}
              familiaNormativa={familiaNormativa}
            />
          </g>
        </svg>

        <div style={{ position: "absolute", bottom: 10, right: 10, display: "flex", gap: 4 }}>
          <button type="button" onClick={() => zoomBoton(1 / 1.3)} style={botonZoomEstilo} title="Alejar">
            −
          </button>
          <button type="button" onClick={restablecerVista} style={{ ...botonZoomEstilo, width: "auto", padding: "0 10px", fontSize: 10.5 }} title="Restablecer zoom y posición (100%, sin desplazar)">
            Restablecer
          </button>
          <button
            type="button"
            onClick={() => ajustarVistaDiagrama()}
            disabled={nodosDiagrama.length === 0}
            style={{ ...botonZoomEstilo, width: "auto", padding: "0 10px", fontSize: 10.5, opacity: nodosDiagrama.length === 0 ? 0.5 : 1 }}
            title="Acercar/alejar lo justo para que entren TODOS los nodos, sin importar cuántos sean"
          >
            Ajustar
          </button>
          <button type="button" onClick={() => zoomBoton(1.3)} style={botonZoomEstilo} title="Acercar">
            +
          </button>
        </div>
      </div>

      <div style={{ fontSize: 10.5, color: colores.textDim, lineHeight: 1.4, marginTop: 8 }}>
        Prototipo sin cálculos todavía — solo registra la topología (qué se conecta con qué).
      </div>
    </div>
  );
}

const botonZoomEstilo: CSSProperties = {
  width: 30,
  height: 30,
  borderRadius: 3,
  border: `1px solid ${colores.border}`,
  background: colores.panel,
  color: colores.textMain,
  fontWeight: 700,
  fontSize: 15,
  cursor: "pointer",
};
