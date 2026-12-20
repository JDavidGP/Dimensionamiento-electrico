import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, Fragment, type CSSProperties, type PointerEvent as ReactPointerEvent, type WheelEvent, type MouseEvent as ReactMouseEvent } from "react";
import { colores, colorAmbiente } from "../styles/colores.ts";
import { ApplicationMediator as App } from "../core/ApplicationMediator.ts";
import { SimboloDiagrama } from "./simbolosDiagrama.tsx";
import type {
  NodoPlano,
  SegmentoPlano,
  MarcadorEquipoPlano,
  HabitacionPlano,
  Punto,
  LineaCandidata,
  ResultadoDeteccionParedes,
} from "../modules/plano/tipos.ts";
import type { ImagenPlano } from "../hooks/useCircuitos.ts";
import type { TransformVista } from "../modules/geometria/vistaZoomPan.ts";
import type { ColorConductor } from "../modules/normativa/tipos.ts";

// Mismo mapa categoría->color que ya usa DiagramaUnifilar.jsx — un
// equipo marcado en el plano se ve del mismo color que su nodo en el
// diagrama unifilar, coherencia visual entre las dos vistas de la
// misma entidad (ver nota de arquitectura en modules/plano/index.js).
const COLOR_POR_CATEGORIA: Record<string, string> = {
  fuente: colores.ok,
  medicion_proteccion: colores.warn,
  distribucion: colores.simboloDistribucion,
  control: colores.simboloControl,
  carga: colores.textDim,
  arquitectura: colores.textDim,
};

function colorDeEquipo(tipo: string): string {
  const comp = App.plano.obtenerComponente(tipo);
  return (comp && COLOR_POR_CATEGORIA[comp.categoria]) ?? colores.border;
}

// Color real (hex) por nombre de conductor — diagrama MULTIFILAR
// (BACKLOG.md item 20, usuario 2026-12-20). El NOMBRE ("Negro",
// "Marrón (L1)", ...) es el dato verificado contra normativa (ver
// Normativa.coloresConductor en modules/normativa/{nec,iec/es}.ts);
// este mapa es SOLO para poder pintarlo en el canvas, no agrega ni
// cambia ningún dato normativo. Un nombre no mapeado (normativa futura
// con un color no listado acá) cae en colores.copper — el genérico que
// ya usaba el plano antes de este cambio, nunca se inventa un hex.
const HEX_POR_NOMBRE_COLOR: Record<string, string> = {
  Negro: "#2b2b2b",
  "Negro (L2)": "#2b2b2b",
  Rojo: "#e2493d",
  Azul: "#2d7fd6",
  Blanco: "#f2f2ec",
  Verde: "#2e9e4f",
  "Verde con franja amarilla": "#2e9e4f",
  "Desnudo (sin aislamiento)": "#b5a642",
  "Marrón (L1)": "#6b4423",
  "Gris (L3)": "#8a8a8a",
};

function hexDeColorConductor(c: ColorConductor): string {
  return HEX_POR_NOMBRE_COLOR[c.color] ?? colores.copper;
}

// Modos que arrastran un rectángulo de esquina a esquina — mismo gesto
// visual (vista previa punteada + onTrazarRectangulo al soltar), el
// PADRE decide qué hacer con las 2 esquinas según cuál de los dos
// modos esté activo (crear un ambiente, o acotar "Reconocer paredes"
// a esa zona — usuario, 2026-11-24).
function esModoArrastreRectangulo(modo: string): boolean {
  return modo === "rectangulo" || modo === "area_paredes";
}

// Escalar el símbolo de equipo al tamaño real del plano (usuario,
// 2026-11-24: "se escale al tamaño del plano para una mejor
// presentación") — antes era un ícono de tamaño fijo en pantalla
// (22px, SIEMPRE igual sin importar el zoom), lo que lo hacía ver
// "pegado" en vez de parte del dibujo cuando las paredes/ambientes sí
// escalaban con el zoom. 0,3 m es un tamaño de PRESENTACIÓN (no la
// medida eléctrica real de ningún equipo puntual — una caja de
// empalme, un interruptor y un tablero no miden lo mismo) — se acota
// entre 14 y 48px en pantalla para que nunca sea invisible al alejar
// ni gigante al acercar demasiado. Sin calibrar, no hay "tamaño real"
// que escalar — se mantiene el tamaño fijo de siempre.
const TAMANO_REAL_EQUIPO_M = 0.3;
const TAMANO_MIN_PANTALLA_PX = 14;
const TAMANO_MAX_PANTALLA_PX = 48;
function tamanoMarcadorPx(escalaMetrosPorPixel: number | null | undefined, zoom: number): number {
  if (!escalaMetrosPorPixel) return 22 / zoom;
  const enPantalla = (TAMANO_REAL_EQUIPO_M / escalaMetrosPorPixel) * zoom;
  const acotado = Math.max(TAMANO_MIN_PANTALLA_PX, Math.min(TAMANO_MAX_PANTALLA_PX, enPantalla));
  return acotado / zoom;
}

// Enganche automático de "Mover ambiente" (usuario, 2026-11-28: "se
// siente tosco arrastrar... no se acercan o pasan de largo") — el radio
// de enganche vivía fijo en METROS reales (RADIO_SNAP_METROS, ver
// enganchePuzzle.ts), así que a un zoom alejado 30cm eran apenas un par
// de píxeles (nunca parecía "agarrar") y a un zoom muy acercado esos
// mismos 30cm eran un salto grande en pantalla (se sentía que "se
// pasaba"/tosco). Mismo truco que tamanoMarcadorPx: un radio FIJO EN
// PANTALLA (siempre se siente igual sin importar el zoom), convertido a
// metros reales recién acá, donde SÍ se conoce el zoom — el hook
// (moverHabitacionPlano) sigue sin saber nada de píxeles de pantalla.
const RADIO_ENGANCHE_PANTALLA_PX = 10;

// Motor de renderizado — ver PLANO_INTELIGENTE_DISENO.md §2. Es el
// ÚNICO componente que sabe de `transformVista` (zoom/pan, efímero) y
// de SVG/DOM; NO sabe qué significa un click (calibrar/trazar pared/
// borrar) — eso lo decide quien lo use, vía `onClickImagen`, que
// recibe el punto YA convertido a espacio IMAGEN (píxeles del archivo
// cargado, antes de aplicar la escala de calibración). Tampoco calcula
// ninguna distancia/área — eso es modules/geometria/ vía PlanoMediator,
// llamado por el padre, nunca acá.
//
// `nodos`/`segmentos` llegan en METROS (espacio modelo) — para
// dibujarlos sobre la imagen de fondo (en píxeles) se convierten de
// vuelta con `modeloAImagen` usando la escala de calibración. Esta es
// la única razón por la que este componente necesita la escala: para
// posicionar el fondo correctamente, nunca para calcular nada.
interface ConexionDiagramaEnPlano {
  id?: string;
  puntoOrigen: Punto;
  puntoDestino: Punto;
}

export interface PlanoCanvasHandle {
  detectarParedesCandidatas: (region?: { x?: number; y?: number; ancho?: number; alto?: number }) => ResultadoDeteccionParedes;
}

interface PlanoCanvasProps {
  imagen: ImagenPlano | null;
  mostrarImagenFondo?: boolean;
  nodos?: NodoPlano[];
  segmentos?: SegmentoPlano[];
  marcadoresEquipo?: MarcadorEquipoPlano[];
  etiquetaCircuitoPorMarcadorId?: Record<string, string>;
  habitaciones?: HabitacionPlano[];
  habitacionResaltadaId?: string | null;
  escalaMetrosPorPixel?: number | null;
  puntosGuiaPendientes?: Punto[];
  nodoIdsTrazoActual?: string[];
  modo: string;
  asistenciaBordes?: boolean;
  paredesCandidatas?: LineaCandidata[];
  puertasCandidatas?: LineaCandidata[];
  candidatosTriangulacion?: Punto[];
  conexionesDiagrama?: ConexionDiagramaEnPlano[];
  /** Cantidad de circuitos/tableros vinculados que pasan por cada segmento "conductor" (clave: App.plano.conteoVinculosPorSegmento) — BACKLOG.md item 6 Parte A, usuario 2026-12-08. Solo trae claves con count > 0; un segmento ausente no dibuja nada. */
  conteoVinculosPorSegmento?: Record<string, number>;
  /** Conductores físicos (fase/neutro/tierra) por segmento "conductor", para el diagrama MULTIFILAR (clave: App.plano.conductoresPorSegmento) — BACKLOG.md item 20, usuario 2026-12-20. Un segmento ausente dibuja la línea genérica de siempre, no una lista vacía. */
  conductoresPorSegmento?: Record<string, ColorConductor[]>;
  onClickImagen?: (puntoImagen: Punto) => void;
  onContextMenuImagen?: (puntoImagen: Punto) => void;
  onClickMarcador?: (marcador: MarcadorEquipoPlano) => void;
  onArrastrarHabitacion?: (habitacionId: string, deltaModelo: Punto, radioEngancheM: number) => void;
  onArrastrarMarcador?: (marcadorId: string, deltaModelo: Punto) => void;
  onArrastrarNodo?: (nodoId: string, deltaModelo: Punto) => void;
  onIniciarArrastre?: () => void;
  onClickParedCandidata?: (candidata: LineaCandidata) => void;
  onTrazarRectangulo?: (inicio: Punto, actual: Punto) => void;
  ocuparAltoDisponible?: boolean;
  pantallaCompleta?: boolean;
  onTogglePantallaCompleta?: () => void;
}

interface ArrastreVista {
  x: number;
  y: number;
  seMovio: boolean;
}

interface ArrastreAmbiente {
  habitacionId: string;
  x: number;
  y: number;
  seMovio: boolean;
}

interface ArrastreMarcador {
  marcadorId: string;
  x: number;
  y: number;
  seMovio: boolean;
}

// BACKLOG.md item 18 — arrastre de UN vértice/nodo individual de una
// pared/ruta ya trazada, modo "mover-vertice". Mismo contrato que
// ArrastreMarcador (arranca en el onPointerDown del propio nodo, no
// en un hit-test de polígono como "mover-ambiente").
interface ArrastreVertice {
  nodoId: string;
  x: number;
  y: number;
  seMovio: boolean;
}

interface RectanguloArrastre {
  inicio: Punto;
  actual: Punto;
}

const PlanoCanvas = forwardRef<PlanoCanvasHandle, PlanoCanvasProps>(function PlanoCanvas(
  {
    imagen,
    mostrarImagenFondo = true,
    nodos = [],
    segmentos = [],
    marcadoresEquipo = [],
    etiquetaCircuitoPorMarcadorId = {},
    habitaciones = [],
    habitacionResaltadaId = null,
    escalaMetrosPorPixel,
    puntosGuiaPendientes = [],
    nodoIdsTrazoActual = [],
    modo,
    asistenciaBordes = false,
    paredesCandidatas = [],
    puertasCandidatas = [],
    candidatosTriangulacion = [],
    conexionesDiagrama = [],
    conteoVinculosPorSegmento = {},
    conductoresPorSegmento = {},
    onClickImagen,
    onContextMenuImagen,
    onClickMarcador,
    onArrastrarHabitacion,
    onArrastrarMarcador,
    onArrastrarNodo,
    onIniciarArrastre,
    onClickParedCandidata,
    onTrazarRectangulo,
    ocuparAltoDisponible = false,
    pantallaCompleta = false,
    onTogglePantallaCompleta,
  },
  ref
) {
  const contenedorRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [tamanoCanvas, setTamanoCanvas] = useState({ ancho: 0, alto: 0 });
  const [transformVista, setTransformVista] = useState<TransformVista>(() => App.plano.transformVistaInicial());
  const arrastreRef = useRef<ArrastreVista | null>(null); // { xInicial, yInicial, transformInicial } — solo en modo "mover"
  // Arrastre de un ambiente entero — modo "mover-ambiente", separado
  // del de arriba (uno mueve la VISTA, este mueve DATOS del proyecto).
  // { habitacionId, x, y, seMovio }.
  const arrastreAmbienteRef = useRef<ArrastreAmbiente | null>(null);
  // Arrastre de un equipo ya colocado — modo "mover-equipo" (usuario,
  // 2026-11-24: "genera un grupo... que puedes mover a placer").
  // { marcadorId, x, y, seMovio } — mismo contrato que arrastreAmbienteRef,
  // pero arranca en el onPointerDown del propio marcador (necesita
  // acertarle al ícono, no "cualquier punto del ambiente" como una
  // habitación) en vez del contenedor entero.
  const arrastreMarcadorRef = useRef<ArrastreMarcador | null>(null);
  // Arrastre de un vértice/nodo suelto — modo "mover-vertice" (BACKLOG.md
  // item 18). Mismo contrato que arrastreMarcadorRef: arranca en el
  // onPointerDown del propio círculo del nodo.
  const arrastreVerticeRef = useRef<ArrastreVertice | null>(null);
  // Pellizco de 2 dedos (zoom + pan táctil) — usuario, 2026-11-26,
  // "continuemos con el mobile táctil". Antes de esto, el único zoom
  // era la rueda del mouse (alWheel); en un teléfono no hay rueda, y
  // "pan-y" en touchAction bloqueaba incluso el pinch-zoom NATIVO del
  // navegador sobre el lienzo, así que no había NINGUNA forma táctil
  // de acercar/alejar salvo los botones +/-. punterosRef rastrea cada
  // dedo por su pointerId (nunca por posición), para que un 2do dedo
  // que cae por accidente durante un arrastre de 1 dedo no lo
  // corrompa (antes, alPointerMove mezclaba clientX/Y de cualquier
  // puntero sin distinguirlos). pinchRef guarda la distancia/punto
  // medio del pellizco activo, para medir el DELTA cuadro a cuadro
  // (nunca el total desde el inicio, que se desalinearía cada vez que
  // se recalibra el punto medio).
  const punterosRef = useRef(new Map<number, Punto>());
  const pinchRef = useRef<{ distancia: number; medio: Punto } | null>(null);
  // Arrastre de un rectángulo nuevo — modo "rectangulo" (usuario,
  // 2026-11-23: "click en una esquina... estiramos hacia la otra
  // esquina"). `inicio`/`actual` en espacio IMAGEN (mismo contrato que
  // onClickImagen) — SOLO para dibujar la vista previa en vivo acá; el
  // rectángulo real lo arma el padre (onTrazarRectangulo) recién al
  // soltar, nunca mientras se arrastra.
  const [rectanguloArrastre, setRectanguloArrastre] = useState<RectanguloArrastre | null>(null);
  // Ambiente que se está arrastrando ahora mismo (modo "mover ambiente")
  // — usuario, 2026-11-28: "demasiados números amontonados" al tener
  // varios ambientes juntos. Mientras se arrastra uno, sus medidas (para
  // guiar el enganche) siguen visibles, pero las de los DEMÁS ambientes
  // se ocultan igual que en modo "Mover vista" — antes se mostraban
  // SIEMPRE las de todos los ambientes en este modo (ver mostrarMedida
  // más abajo), que es justo lo que generaba el amontonamiento.
  const [habitacionArrastrandoId, setHabitacionArrastrandoId] = useState<string | null>(null);
  // Nodo que se está arrastrando ahora mismo (modo "mover-vertice") —
  // mismo propósito que habitacionArrastrandoId: resaltar visualmente
  // CUÁL nodo es el que se está moviendo.
  const [nodoArrastrandoId, setNodoArrastrandoId] = useState<string | null>(null);
  // Leyenda: abierta por defecto (todo el sentido de "fija en el
  // lienzo" es que se vea sin tocar nada) — colapsable para cuando
  // estorba en pantallas chicas o con muchos símbolos distintos.
  const [leyendaAbierta, setLeyendaAbierta] = useState(true);
  // Canvas oculto con los píxeles de la imagen cargada — solo para que
  // alClick pueda leer un parche chico y "pegarse" al borde más
  // cercano (ver modules/plano/deteccionBordes.js). Se arma UNA vez
  // por imagen, no en cada click.
  const contextoPixelesRef = useRef<CanvasRenderingContext2D | null>(null);

  // Único método expuesto al padre (PlanoInteligente.jsx): "Sugerir
  // paredes" (usuario, 2026-11-20) necesita leer TODOS los píxeles de
  // la imagen (no un parche chico como ajustarABorde) — se expone así,
  // en vez de duplicar el acceso al canvas oculto afuera, porque este
  // sigue siendo el ÚNICO componente que toca el DOM/canvas (ver nota
  // de cabecera del archivo).
  useImperativeHandle(ref, () => ({
    // `region` opcional (usuario, 2026-11-24: "seleccione una área
    // determinada arrastrando... que se quiere reconocer" — acotar la
    // detección a una zona, en vez de siempre la imagen completa, da
    // menos ruido/falsos positivos en un plano grande) — {x, y, ancho,
    // alto} en espacio IMAGEN, ya recortado/clampeado por el padre. Se
    // recorta el ImageData ahí mismo (más simple que enseñarle región
    // al algoritmo de deteccionLineas.ts) y se devuelven las
    // coordenadas YA desplazadas de vuelta a espacio imagen completo,
    // para que el resto del código (aceptarParedCandidata, etc.) no
    // necesite saber que hubo un recorte.
    detectarParedesCandidatas(region): ResultadoDeteccionParedes {
      const ctx = contextoPixelesRef.current;
      if (!ctx) return { paredes: [], puertas: [] };
      const origenX = region?.x ?? 0;
      const origenY = region?.y ?? 0;
      const ancho = region?.ancho ?? ctx.canvas.width;
      const alto = region?.alto ?? ctx.canvas.height;
      if (ancho <= 0 || alto <= 0) return { paredes: [], puertas: [] };
      const datos = ctx.getImageData(origenX, origenY, ancho, alto).data;
      const grises = new Float32Array(ancho * alto);
      for (let i = 0; i < ancho * alto; i++) {
        grises[i] = 0.299 * datos[i * 4] + 0.587 * datos[i * 4 + 1] + 0.114 * datos[i * 4 + 2];
      }
      const resultado = App.plano.detectarParedesCandidatas(grises, ancho, alto, { escalaMetrosPorPixel: escalaMetrosPorPixel ?? undefined });
      if (!origenX && !origenY) return resultado;
      const desplazar = (l: LineaCandidata): LineaCandidata => ({ ...l, x1: l.x1 + origenX, y1: l.y1 + origenY, x2: l.x2 + origenX, y2: l.y2 + origenY });
      return { paredes: resultado.paredes.map(desplazar), puertas: resultado.puertas.map(desplazar) };
    },
  }));

  // Mide el contenedor al montar y en cada resize/orientation-change —
  // así "ajustar a ventana" siempre usa el tamaño REAL del dispositivo
  // actual, nunca uno guardado de otro dispositivo. SOLO en pantalla
  // completa (usuario, 2026-11-26, "mobile táctil") se agrega un
  // ResizeObserver sobre el propio contenedor, porque ahí el tamaño
  // cambia (position:fixed, ver PlanoInteligente) sin disparar un
  // resize de ventana. Bug real encontrado probándolo: activar el
  // ResizeObserver SIEMPRE (no solo en pantalla completa) refitea la
  // vista (ajustarAVentana, más abajo) cada vez que CUALQUIER cosa de
  // la página — ni siquiera el propio lienzo — hace que este
  // contenedor cambie 1px (ej. la lista de "Ambientes" creciendo
  // empuja el layout) — eso corría la vista a mitad de un arrastre de
  // mouse, haciendo que un "Mover ambiente" cayera 1px off. Fuera de
  // pantalla completa, "resize" de window (solo pasa si la VENTANA
  // cambia, nunca por un vecino de layout) es la única fuente —
  // exactamente el comportamiento de siempre, sin tocar nada.
  useEffect(() => {
    if (!contenedorRef.current) return;
    function medir() {
      if (!contenedorRef.current) return;
      const rect = contenedorRef.current.getBoundingClientRect();
      // Bail-out con epsilon — un ancho/alto en "calc(100vh - ...)"
      // puede devolver un valor con un pelo de diferencia entre dos
      // frames consecutivos por redondeo de subpíxel, y como el
      // objeto nuevo nunca es === al anterior, React re-renderiza en
      // CADA frame sin ningún cambio real. Devolver la MISMA
      // referencia cuando no cambió nada (más de 0.5px) deja que
      // React descarte el update sin repintar.
      setTamanoCanvas((anterior) => {
        if (Math.abs(anterior.ancho - rect.width) < 0.5 && Math.abs(anterior.alto - rect.height) < 0.5) return anterior;
        return { ancho: rect.width, alto: rect.height };
      });
    }
    medir();
    if (!ocuparAltoDisponible) {
      window.addEventListener("resize", medir);
      return () => window.removeEventListener("resize", medir);
    }
    const observador = new ResizeObserver(medir);
    observador.observe(contenedorRef.current);
    return () => observador.disconnect();
  }, [ocuparAltoDisponible]);

  // Al cargar una imagen nueva (o cambiar el tamaño del canvas), ajustar
  // la vista para que entre completa — ver ajustarAVentana en
  // modules/plano/coordenadas.js. Se recalcula siempre desde el tamaño
  // ACTUAL del canvas, nunca se restaura un zoom/pan guardado.
  useEffect(() => {
    if (!imagen || !tamanoCanvas.ancho || !tamanoCanvas.alto) return;
    setTransformVista(App.plano.ajustarAVentana(imagen.anchoPx, imagen.altoPx, tamanoCanvas.ancho, tamanoCanvas.alto));
  }, [imagen?.dataUrl, tamanoCanvas.ancho, tamanoCanvas.alto]);

  // Decodifica la imagen en un <canvas> oculto para poder leer sus
  // píxeles — ver alClick/ajustarABorde. Se rehace solo cuando cambia
  // la imagen, nunca en cada click/frame.
  useEffect(() => {
    contextoPixelesRef.current = null;
    if (!imagen) return;
    let cancelado = false;
    const img = new Image();
    img.onload = () => {
      if (cancelado) return;
      const lienzo = document.createElement("canvas");
      lienzo.width = imagen.anchoPx;
      lienzo.height = imagen.altoPx;
      const ctx = lienzo.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      contextoPixelesRef.current = ctx;
    };
    img.src = imagen.dataUrl;
    return () => {
      cancelado = true;
    };
  }, [imagen?.dataUrl]);

  /**
   * Ajusta un punto en espacio IMAGEN al borde más fuerte dentro de un
   * radio chico — si no hay ninguno claro, devuelve el punto tal cual.
   * Es solo una AYUDA al trazado manual, nunca detección automática de
   * paredes (ver la nota larga en modules/plano/deteccionBordes.js).
   */
  function ajustarABorde(puntoImagen: Punto): Punto {
    const ctx = contextoPixelesRef.current;
    if (!ctx) return puntoImagen;
    const radio = App.plano.RADIO_BUSQUEDA_BORDE_PX;
    const cx = Math.round(puntoImagen.x);
    const cy = Math.round(puntoImagen.y);
    const margen = radio + 2;
    const x0 = Math.max(0, cx - margen);
    const y0 = Math.max(0, cy - margen);
    const ancho = Math.min(ctx.canvas.width - x0, margen * 2 + 1);
    const alto = Math.min(ctx.canvas.height - y0, margen * 2 + 1);
    if (ancho < 3 || alto < 3) return puntoImagen;

    const datos = ctx.getImageData(x0, y0, ancho, alto).data;
    const grises = new Float32Array(ancho * alto);
    for (let i = 0; i < ancho * alto; i++) {
      grises[i] = 0.299 * datos[i * 4] + 0.587 * datos[i * 4 + 1] + 0.114 * datos[i * 4 + 2];
    }

    const mejor = App.plano.pixelBordeMasFuerte(grises, ancho, alto, cx - x0, cy - y0, radio, App.plano.UMBRAL_MAGNITUD_BORDE);
    return mejor ? { x: x0 + mejor.x, y: y0 + mejor.y } : puntoImagen;
  }

  function puntoPantallaDesdeCliente(clientX: number, clientY: number): Punto {
    const rect = svgRef.current!.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  function puntoPantallaDesdeEvento(e: { clientX: number; clientY: number }): Punto {
    return puntoPantallaDesdeCliente(e.clientX, e.clientY);
  }

  // Helpers puros del pellizco de 2 dedos — trabajan en coordenadas de
  // CLIENTE (clientX/Y), antes de restar el offset del lienzo, porque
  // ahí es donde llegan desde punterosRef.
  function distanciaEntreClientes(a: Punto, b: Punto): number {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function puntoMedioDeClientes(a: Punto, b: Punto): Punto {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  /** Puntos (espacio MODELO, metros) de los nodos de una habitación, en el orden que ya trae — para el hit-test de arrastre y nada más (el área/perímetro YA están calculados, esto no los vuelve a tocar). */
  function puntosDeHabitacion(h: HabitacionPlano): Punto[] {
    return h.nodoIds.map((id) => nodos.find((n) => n.id === id)?.punto).filter((p): p is Punto => Boolean(p));
  }

  /** Claves (par de nodos ordenado) de los segmentos que forman el perímetro de una habitación — para saber qué paredes "pertenecen" a un ambiente resaltado (ver clavesParedesResaltadas más abajo). Un mismo segmento puede pertenecer a 2 ambientes contiguos, por eso esto se recalcula por ambiente y nunca se guarda en el segmento. */
  function clavesSegmentosDeHabitacion(h: HabitacionPlano): Set<string> {
    const claves = new Set<string>();
    for (let i = 0; i < h.nodoIds.length; i++) {
      const a = h.nodoIds[i];
      const b = h.nodoIds[(i + 1) % h.nodoIds.length];
      claves.add([a, b].sort().join("|"));
    }
    return claves;
  }

  /** Posición (ya en metros/zoom del lienzo) y ángulo para una etiqueta de medida pegada a un segmento — gira con la pared (usuario, 2026-11-28: "si la pared es horizontal va horizontal el dato... si es vertical se gira y pega al contorno de esa pared") en vez de quedar siempre horizontal sin importar la orientación real. `ladoSigno` separa la medida de longitud (-1, arriba/izquierda de la pared) del espesor (+1, abajo/derecha) para que no se pisen. */
  function etiquetaDeSegmento(a: Punto, b: Punto, offsetPx: number, ladoSigno: 1 | -1): { x: number; y: number; angulo: number } {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const largo = Math.hypot(dx, dy) || 1;
    // Perpendicular unitario a la pared, para offsetear la etiqueta HACIA
    // UN LADO de la pared (nunca a lo largo de ella, que sería invisible
    // en una pared vertical si se usara un offset vertical fijo como antes).
    const nx = (-dy / largo) * ladoSigno;
    const ny = (dx / largo) * ladoSigno;
    const offset = offsetPx / transformVista.zoom;
    let angulo = Math.atan2(dy, dx) * (180 / Math.PI);
    // Nunca cabeza abajo: un texto rotado 100° se lee mejor rotado -80°.
    if (angulo > 90) angulo -= 180;
    if (angulo < -90) angulo += 180;
    return { x: (a.x + b.x) / 2 + nx * offset, y: (a.y + b.y) / 2 + ny * offset, angulo };
  }

  /** La habitación (si alguna) bajo `puntoImagen` — convierte a espacio modelo para el point-in-polygon, ya que ahí es donde viven los nodos. */
  function habitacionEn(puntoImagen: Punto): HabitacionPlano | null {
    if (!escalaMetrosPorPixel) return null;
    const puntoModelo = App.plano.imagenAModelo(puntoImagen, escalaMetrosPorPixel);
    return habitaciones.find((h) => App.plano.puntoDentroDePoligono(puntoModelo, puntosDeHabitacion(h))) ?? null;
  }

  function alClick(e: ReactMouseEvent<SVGSVGElement>): void {
    if (!imagen || !onClickImagen || arrastreRef.current?.seMovio || arrastreAmbienteRef.current?.seMovio || arrastreMarcadorRef.current?.seMovio || arrastreVerticeRef.current?.seMovio) return;
    if (modo === "mover-ambiente" || modo === "mover-equipo" || modo === "mover-vertice" || esModoArrastreRectangulo(modo)) return; // esos modos son solo para arrastrar, un click sin arrastre no hace nada
    let puntoImagen = App.plano.aModelo(puntoPantallaDesdeEvento(e), transformVista);
    if (asistenciaBordes && (modo === "pared" || modo === "conductor" || modo === "calibrar-perimetro" || modo === "espesor")) puntoImagen = ajustarABorde(puntoImagen);
    onClickImagen(puntoImagen);
  }

  // Click DERECHO (usuario, 2026-11-29: "borrar pared de forma más
  // fácil... que esté presente en todas las opciones de edición") —
  // SIEMPRE disponible, en CUALQUIER modo, a diferencia de alClick (que
  // hace algo distinto según `modo` y se bloquea en los modos de puro
  // arrastre). preventDefault SIEMPRE que haya imagen cargada, para que
  // el menú contextual nativo del navegador no tape el lienzo — incluso
  // si el llamador no pasó onContextMenuImagen.
  function alContextMenu(e: ReactMouseEvent<SVGSVGElement>): void {
    if (!imagen) return;
    e.preventDefault();
    if (!onContextMenuImagen) return;
    const puntoImagen = App.plano.aModelo(puntoPantallaDesdeEvento(e), transformVista);
    onContextMenuImagen(puntoImagen);
  }

  function alWheel(e: WheelEvent<SVGSVGElement>): void {
    if (!imagen) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    setTransformVista((actual) => App.plano.aplicarZoom(actual, factor, puntoPantallaDesdeEvento(e)));
  }

  function alPointerDown(e: ReactPointerEvent<SVGSVGElement>): void {
    if (!imagen) return;
    punterosRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punterosRef.current.size >= 2) {
      // El 2do dedo cancela cualquier arrastre de 1 dedo que ya
      // hubiera arrancado con el primero (mover vista/ambiente/equipo,
      // o un rectángulo a medio arrastrar) — el pellizco toma el
      // control completo mientras haya 2+ dedos en pantalla.
      arrastreRef.current = null;
      arrastreAmbienteRef.current = null;
      arrastreMarcadorRef.current = null;
      arrastreVerticeRef.current = null;
      setRectanguloArrastre(null);
      const [p1, p2] = [...punterosRef.current.values()];
      pinchRef.current = { distancia: distanciaEntreClientes(p1, p2), medio: puntoMedioDeClientes(p1, p2) };
      return;
    }
    if (modo === "mover") {
      arrastreRef.current = { x: e.clientX, y: e.clientY, seMovio: false };
      return;
    }
    if (modo === "mover-ambiente" && onArrastrarHabitacion) {
      const puntoImagen = App.plano.aModelo(puntoPantallaDesdeEvento(e), transformVista);
      const habitacion = habitacionEn(puntoImagen);
      if (habitacion) {
        onIniciarArrastre?.();
        arrastreAmbienteRef.current = { habitacionId: habitacion.id, x: e.clientX, y: e.clientY, seMovio: false };
        setHabitacionArrastrandoId(habitacion.id);
      }
    }
    if (esModoArrastreRectangulo(modo)) {
      const puntoImagen = App.plano.aModelo(puntoPantallaDesdeEvento(e), transformVista);
      setRectanguloArrastre({ inicio: puntoImagen, actual: puntoImagen });
    }
  }

  function alPointerMove(e: ReactPointerEvent<SVGSVGElement>): void {
    if (punterosRef.current.has(e.pointerId)) punterosRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punterosRef.current.size >= 2 && pinchRef.current) {
      // Zoom Y pan de 2 dedos a la vez (igual que cualquier mapa
      // táctil) — funciona en CUALQUIER modo, es un gesto de la VISTA,
      // no de los datos del proyecto. Siempre contra el cuadro
      // ANTERIOR (nunca el total desde que empezó el pellizco), para
      // que no se acumule un error de redondeo ni un salto si el punto
      // medio se desplaza mucho entre cuadros.
      const [p1, p2] = [...punterosRef.current.values()];
      const distanciaNueva = distanciaEntreClientes(p1, p2);
      const medioNuevo = puntoMedioDeClientes(p1, p2);
      if (pinchRef.current.distancia > 0) {
        const factor = distanciaNueva / pinchRef.current.distancia;
        const medioAnterior = pinchRef.current.medio;
        const medioLocalAnterior = puntoPantallaDesdeCliente(medioAnterior.x, medioAnterior.y);
        setTransformVista((actual) => {
          const conZoom = App.plano.aplicarZoom(actual, factor, medioLocalAnterior);
          return App.plano.aplicarPan(conZoom, { x: medioNuevo.x - medioAnterior.x, y: medioNuevo.y - medioAnterior.y });
        });
      }
      pinchRef.current = { distancia: distanciaNueva, medio: medioNuevo };
      return;
    }
    if (arrastreRef.current && modo === "mover") {
      const dx = e.clientX - arrastreRef.current.x;
      const dy = e.clientY - arrastreRef.current.y;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) arrastreRef.current.seMovio = true;
      setTransformVista((actual) => App.plano.aplicarPan(actual, { x: dx, y: dy }));
      arrastreRef.current.x = e.clientX;
      arrastreRef.current.y = e.clientY;
      return;
    }
    if (arrastreAmbienteRef.current && modo === "mover-ambiente" && escalaMetrosPorPixel) {
      const dx = e.clientX - arrastreAmbienteRef.current.x;
      const dy = e.clientY - arrastreAmbienteRef.current.y;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        arrastreAmbienteRef.current.seMovio = true;
        // pantalla -> imagen: el pan se cancela en una resta de dos
        // puntos, solo queda dividir por el zoom (ver coordenadas.js).
        const deltaImagen = { x: dx / transformVista.zoom, y: dy / transformVista.zoom };
        const deltaModelo = App.plano.imagenAModelo(deltaImagen, escalaMetrosPorPixel);
        const radioEngancheM = (RADIO_ENGANCHE_PANTALLA_PX / transformVista.zoom) * escalaMetrosPorPixel;
        onArrastrarHabitacion?.(arrastreAmbienteRef.current.habitacionId, deltaModelo, radioEngancheM);
        arrastreAmbienteRef.current.x = e.clientX;
        arrastreAmbienteRef.current.y = e.clientY;
      }
    }
    if (arrastreMarcadorRef.current && modo === "mover-equipo" && escalaMetrosPorPixel) {
      const dx = e.clientX - arrastreMarcadorRef.current.x;
      const dy = e.clientY - arrastreMarcadorRef.current.y;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        arrastreMarcadorRef.current.seMovio = true;
        const deltaImagen = { x: dx / transformVista.zoom, y: dy / transformVista.zoom };
        const deltaModelo = App.plano.imagenAModelo(deltaImagen, escalaMetrosPorPixel);
        onArrastrarMarcador?.(arrastreMarcadorRef.current.marcadorId, deltaModelo);
        arrastreMarcadorRef.current.x = e.clientX;
        arrastreMarcadorRef.current.y = e.clientY;
      }
    }
    if (arrastreVerticeRef.current && modo === "mover-vertice" && escalaMetrosPorPixel) {
      const dx = e.clientX - arrastreVerticeRef.current.x;
      const dy = e.clientY - arrastreVerticeRef.current.y;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        arrastreVerticeRef.current.seMovio = true;
        const deltaImagen = { x: dx / transformVista.zoom, y: dy / transformVista.zoom };
        const deltaModelo = App.plano.imagenAModelo(deltaImagen, escalaMetrosPorPixel);
        onArrastrarNodo?.(arrastreVerticeRef.current.nodoId, deltaModelo);
        arrastreVerticeRef.current.x = e.clientX;
        arrastreVerticeRef.current.y = e.clientY;
      }
    }
    if (rectanguloArrastre && esModoArrastreRectangulo(modo)) {
      const puntoImagen = App.plano.aModelo(puntoPantallaDesdeEvento(e), transformVista);
      setRectanguloArrastre({ inicio: rectanguloArrastre.inicio, actual: puntoImagen });
    }
  }

  function alPointerUp(e?: ReactPointerEvent<SVGSVGElement>): void {
    if (e) punterosRef.current.delete(e.pointerId);
    if (punterosRef.current.size < 2) pinchRef.current = null;
    arrastreRef.current = null;
    arrastreMarcadorRef.current = null;
    arrastreAmbienteRef.current = null;
    arrastreVerticeRef.current = null;
    setHabitacionArrastrandoId(null);
    setNodoArrastrandoId(null);
    if (rectanguloArrastre && esModoArrastreRectangulo(modo) && onTrazarRectangulo) {
      onTrazarRectangulo(rectanguloArrastre.inicio, rectanguloArrastre.actual);
    }
    setRectanguloArrastre(null);
  }

  function alPointerLeave(e: ReactPointerEvent<SVGSVGElement>): void {
    alPointerUp(e);
  }

  function zoomBoton(factor: number): void {
    const centro = { x: tamanoCanvas.ancho / 2, y: tamanoCanvas.alto / 2 };
    setTransformVista((actual) => App.plano.aplicarZoom(actual, factor, centro));
  }

  function ajustarVista(): void {
    if (!imagen) return;
    setTransformVista(App.plano.ajustarAVentana(imagen.anchoPx, imagen.altoPx, tamanoCanvas.ancho, tamanoCanvas.alto));
  }

  // píxeles de imagen de un punto en metros (modelo) — para dibujar.
  function px(puntoModelo: Punto): Punto {
    return escalaMetrosPorPixel ? App.plano.modeloAImagen(puntoModelo, escalaMetrosPorPixel) : puntoModelo;
  }

  const grosorLinea = 3 / transformVista.zoom;
  const radioNodo = 5 / transformVista.zoom;

  // Paredes del ambiente resaltado (click, ver PlanoInteligente.tsx) —
  // usuario, 2026-11-28: "ocultamos los datos y se muestran una vez que
  // hacemos click en ese ambiente". Mientras se está editando (cualquier
  // modo salvo "mover"/"mover-ambiente") la medida en vivo de CADA pared
  // sigue siempre visible, sea del ambiente resaltado o no — ese es el
  // caso que ya pedía "no perderse después de trazar varias" (nota más
  // abajo); el ocultamiento es solo para cuando se está mirando el plano
  // ya hecho o reacomodando ambientes (ver "modoQuieto" más abajo).
  const habitacionResaltada = habitacionResaltadaId ? habitaciones.find((h) => h.id === habitacionResaltadaId) ?? null : null;
  const clavesParedesResaltadas = habitacionResaltada ? clavesSegmentosDeHabitacion(habitacionResaltada) : null;
  // Ambiente que se arrastra ahora (ver habitacionArrastrandoId) —
  // mismo tratamiento que el resaltado, para que sus medidas sigan
  // visibles como guía mientras se reposiciona.
  const habitacionArrastrando = habitacionArrastrandoId ? habitaciones.find((h) => h.id === habitacionArrastrandoId) ?? null : null;
  const clavesParedesArrastrando = habitacionArrastrando ? clavesSegmentosDeHabitacion(habitacionArrastrando) : null;
  // "Mover vista" (pan) y "Mover ambiente" (arrastrar) son los 2 modos de
  // solo MIRAR/reacomodar, no de trazar algo nuevo — en ambos se oculta
  // el amontonamiento de medidas de TODOS los ambientes (usuario,
  // 2026-11-28: "demasiados números amontonados"), mostrando solo lo
  // relevante (resaltado/arrastrado/hover). En cualquier otro modo
  // (trazando pared, generando ambiente, etc.) se sigue mostrando todo,
  // sin cambios — ahí la medida en vivo de cada pared es la que guía el
  // trazado.
  const modoQuieto = modo === "mover" || modo === "mover-ambiente";

  // Leyenda fija del lienzo (usuario, 2026-12-05, mirando referencias
  // reales de planos eléctricos: "la mayoría tiene un cuadro de
  // leyenda siempre visible" — hasta ahora esto no existía en ninguna
  // parte de DEC). Se arma SOLO con los tipos de equipo que de verdad
  // están colocados en ESTE plano (no el catálogo completo) — un
  // plano real nunca lista símbolos que no usa. `marcadoresEquipo` ya
  // viene filtrado por la capa "Equipos" (ver PlanoInteligente.tsx,
  // capasVisibles.equipos) — ocultar esa capa también oculta la
  // leyenda sin lógica aparte, mismo criterio de "la leyenda refleja
  // lo que el lienzo dibuja ahora mismo". Orden alfabético por nombre:
  // simple y estable, sin depender del orden interno del catálogo.
  const leyenda = useMemo(() => {
    const vistos = new Map<string, string>();
    for (const m of marcadoresEquipo) {
      if (vistos.has(m.tipo)) continue;
      const nombre = App.plano.obtenerComponente(m.tipo)?.nombre ?? m.tipo;
      vistos.set(m.tipo, nombre);
    }
    return [...vistos.entries()].map(([tipo, nombre]) => ({ tipo, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [marcadoresEquipo]);

  return (
    <div style={{ position: "relative" }}>
      {/* className "plano-canvas-vacio" (usuario, celular, captura
          adjunta, 2026-12-11: "un rectángulo negro... que se ve
          sospechoso") — los 480px fijos de este placeholder (pensados
          para una pantalla de escritorio, donde queda proporcionado
          junto al resto del panel) ocupan ~2/3 de la pantalla en un
          celular angosto: un bloque negro sólido sin nada adentro salvo
          un texto chico, que se lee como roto/sin estilar en vez de
          una zona de carga. Solo se achica en el estado SIN imagen
          cargada (una vez que hay plano, el alto real lo determina el
          contenido) y nunca en pantalla completa (ocuparAltoDisponible
          ya calcula su propio alto ahí, a propósito). */}
      <div
        ref={contenedorRef}
        className={!imagen && !ocuparAltoDisponible ? "plano-canvas-vacio" : undefined}
        style={{ width: "100%", height: ocuparAltoDisponible ? "calc(100vh - 140px)" : 480, background: "#0d0c0a", border: `1px solid ${colores.border}`, borderRadius: 4, overflow: "hidden", touchAction: imagen ? "none" : "pan-y" }}
      >
        {!imagen ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: colores.textDim, fontSize: 13 }}>
            Cargá un plano para empezar.
          </div>
        ) : (
          <svg
            ref={svgRef}
            width={tamanoCanvas.ancho}
            height={tamanoCanvas.alto}
            style={{ display: "block", cursor: modo === "mover" || modo === "mover-ambiente" ? "grab" : "crosshair", userSelect: "none", WebkitUserSelect: "none" }}
            onClick={alClick}
            onContextMenu={alContextMenu}
            onWheel={alWheel}
            onPointerDown={alPointerDown}
            onPointerMove={alPointerMove}
            onPointerUp={alPointerUp}
            onPointerCancel={alPointerUp}
            onPointerLeave={alPointerLeave}
          >
            <defs>
              {/* Flecha de las conexiones del diagrama superpuestas — ver
                  nota junto a conexionesDiagrama más abajo. */}
              <marker id="flecha-plano-diagrama" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill={colores.textDim} />
              </marker>
            </defs>
            <g transform={`translate(${transformVista.panX},${transformVista.panY}) scale(${transformVista.zoom})`}>
              {/* Ocultar la imagen de fondo (usuario, 2026-11-24: "una
                  vez realizado el trazado y calibrado... quitarlo...
                  para tener una imagen más nítida y profesional") —
                  solo visual, el dato sigue ahí (recalibrar, exportar
                  DXF, etc. no dependen de que esté mostrándose). */}
              {mostrarImagenFondo && (
                <image href={imagen.dataUrl} x={0} y={0} width={imagen.anchoPx} height={imagen.altoPx} />
              )}

              {/* Sombreado por ambiente (usuario, 2026-11-27, pensando en
                  concepto abierto: "un sombreado para determinar cada
                  ambiente... para que se distingan entre sí"). Color
                  categórico ESTABLE por habitación (colorAmbiente, nunca
                  por posición en el array), semi-transparente y SIN
                  pointerEvents (nunca intercepta un click que ya iba a
                  otra cosa — paredes/equipos siguen siendo lo clickeable).
                  Se dibuja ANTES que las paredes/conductores/equipos a
                  propósito: es un fondo de zona, nunca tapa nada real. Al
                  "abrir" un ambiente (borrar la pared de un lado, ya
                  posible con "Borrar" — las habitaciones guardan su
                  polígono por NODOS, no por segmentos, así que esto no
                  rompe nada) 2 ambientes contiguos sin pared entre sí se
                  ven como 2 zonas de color distinto que se tocan, sin
                  línea — igual que un concepto abierto en un plano CAD
                  real. */}
              {habitaciones.map((h) => {
                const puntos = puntosDeHabitacion(h);
                if (puntos.length < 3) return null;
                const puntosPx = puntos.map((p) => px(p));
                return (
                  <polygon
                    key={`sombreado-${h.id}`}
                    points={puntosPx.map((p) => `${p.x},${p.y}`).join(" ")}
                    fill={colorAmbiente(h.id)}
                    fillOpacity={0.14}
                    stroke="none"
                    pointerEvents="none"
                  />
                );
              })}

              {/* Conexiones del diagrama unifilar superpuestas sobre el plano
                  (usuario, 2026-11-22: "continuemos con diagrama unifilar y
                  planos como dos lienzos separados" -> "Superponer el diagrama
                  SOBRE el plano"). Ya vienen resueltas a puntos en espacio
                  MODELO (metros) por PlanoMediator.conexionesDiagramaEnPlano —
                  este componente solo las dibuja, igual que cualquier otro
                  segmento. Es una aproximación en línea recta entre las
                  posiciones físicas de las dos entidades (NO una ruta trazada
                  real), por eso un trazo punto-raya distinto de pared (sólido)
                  y conductor (punteado) — para que no se confunda con ninguno. */}
              {conexionesDiagrama.map((cx) => {
                const a = px(cx.puntoOrigen);
                const b = px(cx.puntoDestino);
                return (
                  <line
                    key={`diag-${cx.id}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={colores.textDim}
                    strokeWidth={grosorLinea * 0.6}
                    strokeDasharray={`${grosorLinea * 2} ${grosorLinea} ${grosorLinea * 0.3} ${grosorLinea}`}
                    strokeLinecap="round"
                    markerEnd="url(#flecha-plano-diagrama)"
                    opacity={0.8}
                  />
                );
              })}

              {segmentos.map((seg) => {
                const nodoA = nodos.find((n) => n.id === seg.nodoAId);
                const nodoB = nodos.find((n) => n.id === seg.nodoBId);
                if (!nodoA || !nodoB) return null;
                const a = px(nodoA.punto);
                const b = px(nodoB.punto);
                const enTrazo = nodoIdsTrazoActual.includes(seg.nodoAId) && nodoIdsTrazoActual.includes(seg.nodoBId);
                const esConductor = seg.tipo === "conductor";
                // Medida en vivo (usuario, 2026-11-27: "que se señale las
                // medidas de cada pared... cuando se dibuja" — para no
                // perderse después de trazar varias). El espacio MODELO
                // ya está en metros reales (ver puntosDeHabitacion arriba,
                // mismo criterio) — ningún cálculo de escala nuevo, es la
                // MISMA distancia entre nodos que ya usa el resto del
                // motor del Plano (ej. longitudPolilinea de una ruta).
                const largoM = App.plano.distancia(nodoA.punto, nodoB.punto);
                // Ocultar la medida en los modos "quietos" (ver
                // modoQuieto más arriba) salvo que esta pared pertenezca
                // al ambiente resaltado por click o al que se está
                // arrastrando ahora — mientras se EDITA (cualquier otro
                // modo) la medida en vivo de cada pared sigue siempre
                // visible, ese es un caso distinto (ver nota de arriba).
                const claveSegmento = [seg.nodoAId, seg.nodoBId].sort().join("|");
                const perteneceAResaltada = clavesParedesResaltadas?.has(claveSegmento) ?? false;
                const perteneceAArrastrando = clavesParedesArrastrando?.has(claveSegmento) ?? false;
                const mostrarMedida = esConductor || !modoQuieto || perteneceAResaltada || perteneceAArrastrando;
                const etiquetaLargo = etiquetaDeSegmento(a, b, 13, -1);
                const etiquetaEspesor = etiquetaDeSegmento(a, b, 10, 1);
                // Conductores físicos (fase/neutro/tierra) de este tramo,
                // para el diagrama MULTIFILAR (BACKLOG.md item 20, usuario
                // 2026-12-20) — "mejorar el Plano existente" en vez de una
                // vista nueva: en lugar de la línea genérica punteada de
                // siempre, un tramo con vínculos YA confirmados dibuja UNA
                // línea paralela por cada conductor real, con su color de
                // normativa (App.plano.conductoresPorSegmento). Un tramo
                // sin vínculos (o normativa sin esquema de color
                // verificado) sigue mostrando la línea genérica de antes.
                const conductoresSegmento = esConductor ? conductoresPorSegmento[claveSegmento] : undefined;
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const largoPx = Math.hypot(dx, dy) || 1;
                const perpX = -dy / largoPx;
                const perpY = dx / largoPx;
                const espaciadoConductor = 2.4 / transformVista.zoom;
                return (
                  <Fragment key={seg.id}>
                    {conductoresSegmento && conductoresSegmento.length > 0 ? (
                      conductoresSegmento.map((conductor, i) => {
                        const offset = (i - (conductoresSegmento.length - 1) / 2) * espaciadoConductor;
                        const ox = perpX * offset;
                        const oy = perpY * offset;
                        return (
                          <Fragment key={i}>
                            {/* Halo del color de fondo del plano — para que el
                                conductor se distinga igual en tema claro u
                                oscuro, incluso si su color real es claro
                                (ej. "Blanco" para neutro). */}
                            <line x1={a.x + ox} y1={a.y + oy} x2={b.x + ox} y2={b.y + oy} stroke={colores.bg} strokeWidth={grosorLinea * 0.55} strokeLinecap="round" />
                            <line
                              x1={a.x + ox}
                              y1={a.y + oy}
                              x2={b.x + ox}
                              y2={b.y + oy}
                              stroke={hexDeColorConductor(conductor)}
                              strokeWidth={grosorLinea * 0.32}
                              strokeLinecap="round"
                            />
                          </Fragment>
                        );
                      })
                    ) : (
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={enTrazo ? colores.warn : esConductor ? colores.copper : colores.ok}
                        strokeWidth={esConductor ? grosorLinea * 0.7 : grosorLinea}
                        strokeDasharray={esConductor ? `${grosorLinea} ${grosorLinea}` : undefined}
                        strokeLinecap="round"
                      />
                    )}
                    {mostrarMedida && (
                      <text
                        x={etiquetaLargo.x}
                        y={etiquetaLargo.y}
                        textAnchor="middle"
                        fontSize={10 / transformVista.zoom}
                        fill={colores.textDim}
                        pointerEvents="none"
                        transform={`rotate(${etiquetaLargo.angulo} ${etiquetaLargo.x} ${etiquetaLargo.y})`}
                      >
                        {largoM.toFixed(2)}m
                      </text>
                    )}
                    {/* Espesor medido (usuario, 2026-11-20: "medir el ancho visible de
                        una pared, 2 clicks") — solo registro visual, no alimenta ningún
                        cálculo todavía. */}
                    {mostrarMedida && seg.tipo === "pared" && seg.espesorM !== "" && seg.espesorM > 0 && (
                      <text
                        x={etiquetaEspesor.x}
                        y={etiquetaEspesor.y}
                        textAnchor="middle"
                        fontSize={11 / transformVista.zoom}
                        fill={colores.textDim}
                        pointerEvents="none"
                        transform={`rotate(${etiquetaEspesor.angulo} ${etiquetaEspesor.x} ${etiquetaEspesor.y})`}
                      >
                        {(seg.espesorM * 100).toFixed(1)}cm
                      </text>
                    )}
                    {/* Conteo de circuitos/tableros vinculados que comparten
                        este tramo de ducto (usuario, 2026-12-08, BACKLOG.md
                        item 6 Parte A: "el plano muestra... la cantidad que
                        va bajando tramo a tramo"). Mismo lado que el espesor
                        (offset +1, libre acá porque espesor es solo para
                        "pared") — nunca se dibuja un "0", esa clave
                        simplemente no viene en el mapa. */}
                    {esConductor && conteoVinculosPorSegmento[claveSegmento] > 0 && (
                      <text
                        x={etiquetaEspesor.x}
                        y={etiquetaEspesor.y}
                        textAnchor="middle"
                        fontSize={11 / transformVista.zoom}
                        fontWeight={700}
                        fill={colores.copper}
                        pointerEvents="none"
                        transform={`rotate(${etiquetaEspesor.angulo} ${etiquetaEspesor.x} ${etiquetaEspesor.y})`}
                      >
                        {conteoVinculosPorSegmento[claveSegmento]}×
                      </text>
                    )}
                  </Fragment>
                );
              })}

              {/* Área/perímetro de cada ambiente ya generado, directo
                  sobre el plano (mismo pedido del usuario: "que se
                  señale las medidas... de cada ambiente" — antes solo
                  vivían en la lista lateral "AMBIENTES", nunca sobre el
                  propio dibujo). Centroide simple (promedio de sus nodos)
                  — alcanza para un rectángulo/polígono convexo típico de
                  un ambiente; no intenta resolver el centroide "real" de
                  un polígono cóncavo raro. */}
              {habitaciones.map((h) => {
                const puntos = puntosDeHabitacion(h);
                if (puntos.length < 3) return null;
                const centroideModelo = {
                  x: puntos.reduce((acc, p) => acc + p.x, 0) / puntos.length,
                  y: puntos.reduce((acc, p) => acc + p.y, 0) / puntos.length,
                };
                const c = px(centroideModelo);
                const resaltada = h.id === habitacionResaltadaId;
                const arrastrando = h.id === habitacionArrastrandoId;
                // Nombre SIEMPRE visible (usuario, 2026-12-05, mirando
                // referencias reales de planos eléctricos: "en TODAS las
                // referencias el nombre del ambiente se ve siempre" —
                // antes solo aparecía al pasar el cursor/tocarlo/
                // arrastrarlo, revelado bajo demanda). A diferencia del
                // área/perímetro de abajo (2 números, más pesado visual,
                // con su propio ocultamiento ya resuelto para "demasiados
                // números amontonados" en modoQuieto), un solo nombre
                // corto es justo lo que SIEMPRE se ve en las 8 referencias
                // revisadas (incluso las de muchos ambientes chicos), así
                // que no se le aplica el mismo ocultamiento — el
                // resaltado en negrita/acento se conserva para cuando SÍ
                // se está interactuando con ese ambiente en particular.
                return (
                  <Fragment key={`medidas-${h.id}`}>
                    <text
                      x={c.x}
                      y={c.y - 14 / transformVista.zoom}
                      textAnchor="middle"
                      fontSize={13 / transformVista.zoom}
                      fontWeight={resaltada || arrastrando ? "bold" : undefined}
                      fill={resaltada || arrastrando ? colores.copper : colores.textMain}
                      pointerEvents="none"
                    >
                      {h.nombre || "(sin nombre)"}
                    </text>
                    {(!modoQuieto || resaltada || arrastrando) && (
                      <text
                        x={c.x}
                        y={c.y}
                        textAnchor="middle"
                        fontSize={11 / transformVista.zoom}
                        fill={colores.textDim}
                        pointerEvents="none"
                      >
                        {h.areaM2.toFixed(2)}m² · {h.perimetroM.toFixed(2)}m perímetro
                      </text>
                    )}
                  </Fragment>
                );
              })}

              {/* Vínculo interruptor → luminaria(s) que controla (usuario,
                  2026-11-25: "ubicar geográficamente los interruptores
                  conmutados junto su punto de luz"; generalizado
                  2026-12-02 a CUALQUIER interruptor, y a VARIOS vínculos
                  a la vez — un "doble" dibuja 2 líneas, una por cada
                  luminaria independiente que controla) — conector
                  punteado puramente visual, antes de dibujar los
                  marcadores para que el ícono quede encima de la línea. Si
                  una luminaria vinculada ya no existe (se eliminó), esa
                  línea en particular simplemente no se dibuja — referencia
                  suave, sin romper nada ni afectar las otras. */}
              {marcadoresEquipo.flatMap((interruptor) =>
                (interruptor.controlaMarcadorIds ?? []).map((luminariaId) => {
                  const luminaria = marcadoresEquipo.find((m) => m.id === luminariaId);
                  if (!luminaria) return null;
                  const a = px(interruptor.punto);
                  const b = px(luminaria.punto);
                  return (
                    <line
                      key={`controla-${interruptor.id}-${luminariaId}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={colores.textDim}
                      strokeWidth={1.3 / transformVista.zoom}
                      strokeDasharray={`${4 / transformVista.zoom} ${4 / transformVista.zoom}`}
                      pointerEvents="none"
                    />
                  );
                })
              )}

              {marcadoresEquipo.map((marcador) => {
                const p = px(marcador.punto);
                const tamano = tamanoMarcadorPx(escalaMetrosPorPixel, transformVista.zoom);
                // Solo intercepta el click (y detiene su propagación) en los
                // modos que de verdad hacen algo con un marcador —
                // "triangular" (usarlo de referencia) y "eliminar" (borrarlo).
                // Usuario, 2026-11-22 ("pegar una ruta de conductor a la
                // posición EXACTA de un equipo marcado"): en cualquier OTRO
                // modo (sobre todo "conductor") el click debe LLEGAR al
                // handler general del lienzo para que agregarNodoPlano
                // pueda pegarse al punto del marcador — antes se perdía acá
                // sin más, aunque alClickMarcador no fuera a hacer nada con
                // él (mismo problema latente para "pared"/"ambiente", no
                // solo para conductor).
                const marcadorInterceptaClick = onClickMarcador && (modo === "triangular" || modo === "eliminar");
                // "Mover equipo" (usuario, 2026-11-24) — arranca el
                // arrastre JUSTO en el ícono del marcador (a diferencia
                // de "mover-ambiente", que acepta un click en cualquier
                // punto dentro del polígono): un marcador es un punto,
                // no tiene "adentro". stopPropagation para que el
                // onPointerDown genérico del lienzo (modo "mover", pan
                // de vista) no también dispare.
                const marcadorArrastrable = modo === "mover-equipo" && onArrastrarMarcador;
                return (
                  <g
                    key={marcador.id}
                    transform={`translate(${p.x - tamano / 2},${p.y - tamano / 2})`}
                    style={{ cursor: marcadorInterceptaClick ? "pointer" : marcadorArrastrable ? "grab" : undefined }}
                    onClick={(e) => {
                      if (!marcadorInterceptaClick) return;
                      e.stopPropagation();
                      onClickMarcador(marcador);
                    }}
                    onPointerDown={(e) => {
                      if (!marcadorArrastrable) return;
                      e.stopPropagation();
                      onIniciarArrastre?.();
                      arrastreMarcadorRef.current = { marcadorId: marcador.id, x: e.clientX, y: e.clientY, seMovio: false };
                    }}
                  >
                    <circle cx={tamano / 2} cy={tamano / 2} r={tamano / 2 + 3 / transformVista.zoom} fill={colores.panel} opacity={0.85} />
                    <SimboloDiagrama tipo={marcador.tipo} x={0} y={0} size={tamano} color={colorDeEquipo(marcador.tipo)} />
                  </g>
                );
              })}

              {/* ID del circuito junto a cada equipo real (usuario,
                  2026-11-27: "en el plano solo se observará
                  tomacorrientes, puntos de luces con sus interruptores
                  y motores... el ID señala qué equipo o circuito se
                  encuentra vinculado") — ya resuelto en
                  PlanoInteligente.jsx (etiquetaCircuitoPorMarcadorId);
                  este componente solo lo dibuja, nunca resuelve nada de
                  circuitos/equipos por su cuenta (sigue sin conocer esos
                  dominios, mismo criterio de siempre). Capa aparte (no
                  dentro del <g> del marcador) para que quede SIEMPRE
                  legible encima del símbolo, sin heredar su transform. */}
              {marcadoresEquipo.map((marcador) => {
                const etiqueta = etiquetaCircuitoPorMarcadorId[marcador.id];
                if (!etiqueta) return null;
                const p = px(marcador.punto);
                const tamano = tamanoMarcadorPx(escalaMetrosPorPixel, transformVista.zoom);
                return (
                  <text
                    key={`circuito-${marcador.id}`}
                    x={p.x}
                    y={p.y + tamano / 2 + 11 / transformVista.zoom}
                    textAnchor="middle"
                    fontSize={9.5 / transformVista.zoom}
                    fontWeight="bold"
                    fill={colores.copper}
                    pointerEvents="none"
                  >
                    {etiqueta}
                  </text>
                );
              })}

              {nodos.map((nodo) => {
                const p = px(nodo.punto);
                const enTrazo = nodoIdsTrazoActual.includes(nodo.id);
                // "Mover vértice" (BACKLOG.md item 18) — mismo criterio que
                // marcadorArrastrable: el onPointerDown vive en el propio
                // círculo del nodo (ya se dibuja siempre, acá solo se le
                // agrega interactividad cuando el modo activo lo permite).
                const nodoArrastrable = modo === "mover-vertice" && onArrastrarNodo;
                const arrastrandoEsteNodo = nodo.id === nodoArrastrandoId;
                return (
                  <circle
                    key={nodo.id}
                    cx={p.x}
                    cy={p.y}
                    r={enTrazo || arrastrandoEsteNodo ? radioNodo * 1.4 : radioNodo}
                    fill={enTrazo || arrastrandoEsteNodo ? colores.copper : colores.ok}
                    style={{ cursor: nodoArrastrable ? "grab" : undefined }}
                    onPointerDown={(e) => {
                      if (!nodoArrastrable) return;
                      e.stopPropagation();
                      onIniciarArrastre?.();
                      arrastreVerticeRef.current = { nodoId: nodo.id, x: e.clientX, y: e.clientY, seMovio: false };
                      setNodoArrastrandoId(nodo.id);
                    }}
                  />
                );
              })}

              {/* Puntos guía pendientes — mismo dibujo para la calibración (2 puntos)
                  y para la corrección de perspectiva (4 puntos, ver modo "perspectiva"):
                  un círculo por punto + la poligonal abierta que los va conectando; con
                  4 puntos se cierra el cuadrilátero para que se vea la forma completa
                  antes de confirmar. */}
              {puntosGuiaPendientes.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r={radioNodo * 1.4} fill="none" stroke={colores.warn} strokeWidth={grosorLinea} />
              ))}
              {puntosGuiaPendientes.length >= 2 &&
                puntosGuiaPendientes.slice(1).map((p, i) => (
                  <line
                    key={i}
                    x1={puntosGuiaPendientes[i].x}
                    y1={puntosGuiaPendientes[i].y}
                    x2={p.x}
                    y2={p.y}
                    stroke={colores.warn}
                    strokeWidth={grosorLinea}
                    strokeDasharray={`${grosorLinea * 2} ${grosorLinea * 2}`}
                  />
                ))}
              {puntosGuiaPendientes.length === 4 && (
                <line
                  x1={puntosGuiaPendientes[3].x}
                  y1={puntosGuiaPendientes[3].y}
                  x2={puntosGuiaPendientes[0].x}
                  y2={puntosGuiaPendientes[0].y}
                  stroke={colores.warn}
                  strokeWidth={grosorLinea}
                  strokeDasharray={`${grosorLinea * 2} ${grosorLinea * 2}`}
                />
              )}

              {/* Vista previa en vivo del rectángulo que se está arrastrando
                  (modo "rectangulo") — puramente visual, el ambiente real
                  recién se crea al soltar (ver alPointerUp → onTrazarRectangulo).
                  Mismo espacio IMAGEN que puntosGuiaPendientes, sin pasar por px(). */}
              {rectanguloArrastre && (
                <rect
                  x={Math.min(rectanguloArrastre.inicio.x, rectanguloArrastre.actual.x)}
                  y={Math.min(rectanguloArrastre.inicio.y, rectanguloArrastre.actual.y)}
                  width={Math.abs(rectanguloArrastre.actual.x - rectanguloArrastre.inicio.x)}
                  height={Math.abs(rectanguloArrastre.actual.y - rectanguloArrastre.inicio.y)}
                  fill={colores.ok}
                  fillOpacity={0.12}
                  stroke={colores.ok}
                  strokeWidth={grosorLinea}
                  strokeDasharray={`${grosorLinea * 2} ${grosorLinea * 2}`}
                />
              )}

              {/* Paredes candidatas (usuario, 2026-11-20, "asistencia mejorada") —
                  sugerencias, no datos del proyecto todavía: un click las confirma
                  (crea la pared real), nada se crea solo. Ya vienen en espacio
                  IMAGEN (píxeles), igual que puntosGuiaPendientes — sin pasar por px(). */}
              {paredesCandidatas.map((c, i) => (
                <line
                  key={`pc-${i}`}
                  x1={c.x1}
                  y1={c.y1}
                  x2={c.x2}
                  y2={c.y2}
                  stroke={colores.copper}
                  strokeWidth={grosorLinea * 1.3}
                  strokeDasharray={`${grosorLinea * 2.5} ${grosorLinea * 1.5}`}
                  strokeLinecap="round"
                  style={{ cursor: onClickParedCandidata ? "pointer" : "default" }}
                  onClick={(e) => {
                    if (!onClickParedCandidata) return;
                    e.stopPropagation();
                    onClickParedCandidata(c);
                  }}
                />
              ))}
              {puertasCandidatas.map((c, i) => (
                <line
                  key={`pt-${i}`}
                  x1={c.x1}
                  y1={c.y1}
                  x2={c.x2}
                  y2={c.y2}
                  stroke={colores.warn}
                  strokeWidth={grosorLinea * 1.3}
                  strokeDasharray={`${grosorLinea} ${grosorLinea}`}
                  strokeLinecap="round"
                />
              ))}

              {/* Candidatos de triangulación (usuario, 2026-11-21) — 1 o 2
                  soluciones geométricas pendientes de confirmar: el siguiente
                  click en el lienzo (en espacio imagen, ya convertido por
                  onClickImagen) elige la más cercana a ese click y recién ahí
                  se crea el equipo real. Puramente visual, nunca se crea solo. */}
              {candidatosTriangulacion.map((c, i) => (
                <circle key={`ct-${i}`} cx={c.x} cy={c.y} r={radioNodo * 2} fill="none" stroke={colores.copper} strokeWidth={grosorLinea} strokeDasharray={`${grosorLinea} ${grosorLinea}`} />
              ))}
            </g>
          </svg>
        )}
      </div>

      {imagen && (
        <div style={{ position: "absolute", bottom: 10, right: 10, display: "flex", gap: 4 }}>
          <button type="button" onClick={() => zoomBoton(1 / 1.3)} style={botonZoomEstilo}>
            −
          </button>
          <button type="button" onClick={ajustarVista} style={{ ...botonZoomEstilo, width: "auto", padding: "0 10px", fontSize: 10.5 }}>
            Ajustar
          </button>
          <button type="button" onClick={() => zoomBoton(1.3)} style={botonZoomEstilo}>
            +
          </button>
        </div>
      )}

      {/* Leyenda fija — esquina libre (arriba-derecha ya tiene pantalla
          completa, abajo-derecha ya tiene el zoom). Nada que listar
          (ningún equipo colocado, o la capa "Equipos" está apagada) =
          no se dibuja el cuadro, en vez de uno vacío sin sentido.
          Punto de color (no el símbolo vectorial completo) a
          PROPÓSITO: un <svg> nuevo acá adentro rompería la convención
          ya establecida en ~47 pruebas de "el último <svg>/<g> de la
          página es el lienzo principal" (cualquier <svg> nuevo,
          aunque esté afuera del lienzo, se cuela en esa cuenta). El
          color es el MISMO que ya pinta el símbolo real en el lienzo
          (colorDeEquipo, por categoría) — "qué es este punto violeta"
          se responde mirando la leyenda, sin duplicar el dibujo. */}
      {imagen && leyenda.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: 10,
            left: 10,
            maxWidth: 190,
            maxHeight: "60%",
            display: "flex",
            flexDirection: "column",
            background: colores.panel,
            border: `1px solid ${colores.border}`,
            borderRadius: 4,
            opacity: 0.95,
            overflow: "hidden",
          }}
        >
          <button
            type="button"
            onClick={() => setLeyendaAbierta((v) => !v)}
            style={{
              background: "none",
              border: "none",
              color: colores.textMain,
              cursor: "pointer",
              fontSize: 11,
              fontWeight: 700,
              padding: "6px 8px",
              textAlign: "left",
              display: "flex",
              alignItems: "center",
              gap: 6,
              flex: "0 0 auto",
            }}
          >
            <span style={{ color: colores.copper }}>{leyendaAbierta ? "▾" : "▸"}</span>
            Leyenda ({leyenda.length})
          </button>
          {leyendaAbierta && (
            <div style={{ overflowY: "auto", padding: "0 8px 8px", display: "flex", flexDirection: "column", gap: 6 }}>
              {leyenda.map(({ tipo, nombre }) => (
                <div key={tipo} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <span
                    style={{
                      flex: "0 0 auto",
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      background: colorDeEquipo(tipo),
                      border: `1px solid ${colores.border}`,
                    }}
                  />
                  <span style={{ fontSize: 11, color: colores.textMain, lineHeight: 1.25 }}>{nombre}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pantalla completa — DENTRO del lienzo, como el botón de un
          reproductor de video (usuario, 2026-11-26: "el botón de
          pantalla completa debería ir dentro del lienzo en una
          esquina"). Vive acá, no en PlanoInteligente.jsx, por el mismo
          motivo que los botones de zoom: es del LIENZO, no del panel
          de controles alrededor. */}
      {imagen && onTogglePantallaCompleta && (
        <button
          type="button"
          onClick={onTogglePantallaCompleta}
          title={pantallaCompleta ? "Salir de pantalla completa" : "Pantalla completa"}
          style={{ ...botonZoomEstilo, position: "absolute", top: 10, right: 10, width: "auto", padding: "0 10px", fontSize: 10.5 }}
        >
          {pantallaCompleta ? "⤡" : "⛶"}
        </button>
      )}
    </div>
  );
});

export default PlanoCanvas;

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
