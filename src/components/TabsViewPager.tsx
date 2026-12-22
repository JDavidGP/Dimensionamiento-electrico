import { useRef, useState, type TouchEvent } from "react";
import { colores, fuentes } from "../styles/colores.ts";
import type { Panel } from "./SubTabs.tsx";

interface Gesto {
  startX: number;
  startY: number;
  direccion: "horizontal" | "vertical" | null;
  delta: number;
}

interface TabsViewPagerProps {
  paneles: Panel[];
  // Para que quien use esto (App.jsx) sepa qué pestaña está activa SIN
  // meterse adentro — necesario para el botón flotante de "Circuitos y
  // resultados" (usuario, 2026-12-12), que solo debe existir en ESA
  // pestaña. No se puede leer `activo` desde afuera porque vive como
  // estado privado acá.
  onCambiarPanel?: (id: string) => void;
}

// Tab layout + "ViewPager2" (pedido del usuario, 2026-11-20/2026-11-19:
// "un menú arriba, horizontal, que se desliza de izquierda a derecha...
// tabs tipo ViewPager2 — swipe, no solo click"). Todos los paneles se
// montan siempre (no se desmontan al cambiar de pestaña) — así el
// estado interno de cada uno (scroll, formularios abiertos, tarjetas
// expandidas) sobrevive al cambiar de pestaña, igual que un ViewPager2
// real mantiene vivas las páginas adyacentes.
//
// El swipe se implementa SOLO con eventos táctiles (touchstart/move/end),
// nunca con mousedown/mousemove — un swipe por mouse chocaría con el
// arrastre de nodos del diagrama unifilar (DiagramaUnifilar.jsx ya usa
// mousedown/mousemove para mover nodos) y con la selección de texto en
// los formularios. En desktop (sin touch) la navegación es 100% por
// click en las pestañas, sin ningún riesgo para esas interacciones. En
// touch, mover un nodo del diagrama arrastrándolo YA no funcionaba antes
// de este cambio (el editor solo escucha mouse) — limitación preexistente,
// no algo que este cambio introduce.
//
// Decisión de qué cuenta como "swipe" vs. "scroll vertical": se espera
// a que el gesto se mueva más de UMBRAL_DECISION_PX en algún eje antes
// de decidir; si predomina el eje vertical, se deja pasar el scroll
// normal de la página (no se llama preventDefault) — así no se rompe
// el scroll dentro de una pestaña larga.

const UMBRAL_DECISION_PX = 10;
const UMBRAL_CAMBIO_FRACCION = 0.22; // arrastrar > 22% del ancho del panel cambia de pestaña al soltar
const UMBRAL_CAMBIO_PX_MIN = 50; // o al menos este tanto en píxeles (paneles muy anchos)

export default function TabsViewPager({ paneles, onCambiarPanel }: TabsViewPagerProps) {
  const [activo, setActivo] = useState(0);
  const [deltaArrastre, setDeltaArrastre] = useState(0);
  const [arrastrando, setArrastrando] = useState(false);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const activoRef = useRef(activo);
  activoRef.current = activo;
  // gesto.current.delta vive en un ref (no solo en el estado) porque una
  // secuencia de touchmove/touchend puede llegar en el mismo tick de
  // React (p. ej. un swipe rápido) ANTES de que el re-render con el
  // nuevo `deltaArrastre` llegue a confirmarse — si alTocarFin leyera
  // el `deltaArrastre` del cierre de React, podía leer un valor viejo
  // (0) y nunca disparar el cambio de pestaña. El ref siempre tiene el
  // último valor real, sin depender de que React ya haya renderizado.
  const gesto = useRef<Gesto | null>(null);

  function irA(indice: number): void {
    const siguiente = Math.max(0, Math.min(paneles.length - 1, indice));
    setActivo(siguiente);
    onCambiarPanel?.(paneles[siguiente].id);
  }

  function alTocarInicio(e: TouchEvent<HTMLDivElement>): void {
    const t = e.touches[0];
    gesto.current = { startX: t.clientX, startY: t.clientY, direccion: null, delta: 0 };
  }

  function alTocarMover(e: TouchEvent<HTMLDivElement>): void {
    if (!gesto.current) return;
    const t = e.touches[0];
    const dx = t.clientX - gesto.current.startX;
    const dy = t.clientY - gesto.current.startY;

    if (gesto.current.direccion === null) {
      if (Math.abs(dx) < UMBRAL_DECISION_PX && Math.abs(dy) < UMBRAL_DECISION_PX) return;
      gesto.current.direccion = Math.abs(dx) > Math.abs(dy) ? "horizontal" : "vertical";
      if (gesto.current.direccion === "horizontal") setArrastrando(true);
    }

    if (gesto.current.direccion !== "horizontal") return; // deja el scroll vertical nativo intacto (touch-action: pan-y ya evita que el navegador lo capture como gesto propio)

    const esPrimero = activoRef.current === 0 && dx > 0;
    const esUltimo = activoRef.current === paneles.length - 1 && dx < 0;
    const valor = esPrimero || esUltimo ? dx / 3 : dx; // resistencia en los extremos, como un ViewPager real
    gesto.current.delta = valor;
    setDeltaArrastre(valor);
  }

  function alTocarFin(): void {
    if (gesto.current?.direccion === "horizontal") {
      const delta = gesto.current.delta;
      const anchoPanel = contenedorRef.current?.offsetWidth || 1;
      const cambia = Math.abs(delta) / anchoPanel > UMBRAL_CAMBIO_FRACCION || Math.abs(delta) > UMBRAL_CAMBIO_PX_MIN * 3;
      if (cambia) {
        if (delta < 0) irA(activoRef.current + 1);
        else irA(activoRef.current - 1);
      }
    }
    setArrastrando(false);
    setDeltaArrastre(0);
    gesto.current = null;
  }

  return (
    <div className="tabs-viewpager-raiz">
      {/* className "tabs-viewpager-tabbar" (usuario, 2026-11-26, "layout
          mobile general"): esta fila YA era overflowX:auto — con 6
          pestañas, en un celular angosto se corta a mitad de
          "Esquemas" sin ningún indicio visual de que hay más pestañas
          (Informe técnico, Directorio) para deslizar. El fundido del
          borde derecho (mask-image, solo bajo 680px — ver App.jsx) es
          una pista puramente visual, nunca un cambio de comportamiento:
          las pestañas ya eran alcanzables por swipe/scroll antes de
          esto, lo que faltaba era que se notara. */}
      <div
        className="tabs-viewpager-tabbar"
        style={{
          display: "flex",
          gap: 2,
          overflowX: "auto",
          borderBottom: `1px solid ${colores.border}`,
          padding: "0 24px",
        }}
      >
        {paneles.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => irA(i)}
            style={{
              padding: "10px 16px",
              background: "none",
              border: "none",
              borderBottom: `2px solid ${i === activo ? colores.copper : "transparent"}`,
              color: i === activo ? colores.textMain : colores.textDim,
              fontFamily: fuentes.display,
              fontWeight: i === activo ? 700 : 500,
              fontSize: 13,
              whiteSpace: "nowrap",
              cursor: "pointer",
              transition: "color 0.15s ease, border-color 0.15s ease",
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* className "tabs-viewpager-contenedor": sin uso en el CSS hasta
          ahora (usuario, 2026-12-22, bug visual real en la APK — ver
          App.tsx): en celular esto pasa a ser el alto que queda
          disponible DEBAJO de encabezado+pestañas (flex:1), para que
          cada panel (más abajo) scrollee SOLO él mismo, nunca la
          ventana entera — así el encabezado nunca necesita
          position:fixed (poco confiable durante el scroll en el
          WebView de Android, según lo reportado). En desktop esta
          clase no hace nada (sin media query que la toque). */}
      <div
        ref={contenedorRef}
        className="tabs-viewpager-contenedor"
        style={{ overflow: "hidden", touchAction: "pan-y" }}
        onTouchStart={alTocarInicio}
        onTouchMove={alTocarMover}
        onTouchEnd={alTocarFin}
        onTouchCancel={alTocarFin}
      >
        {/* className (no solo inline style) a propósito: App.jsx la usa para
            anular el transform al imprimir — un transform en un ancestro
            vuelve a ESE ancestro el "contenedor de posicionamiento" para
            cualquier descendiente con position:absolute (ver el CSS
            @media print de App.jsx, InformeTecnico.jsx) — sin esto, el
            informe terminaba posicionado fuera de pantalla al imprimir. */}
        <div
          className="tabs-viewpager-strip"
          style={{
            display: "flex",
            alignItems: "flex-start",
            transform: `translateX(calc(${-activo * 100}% + ${deltaArrastre}px))`,
            transition: arrastrando ? "none" : "transform 0.25s ease",
          }}
        >
          {/* overflow:hidden en cada panel (no solo en contenedorRef más
              arriba) — defensa extra: si el contenido de UN panel se
              desborda de su propia caja (ej. una grilla con columnas de
              ancho mínimo fijo que no entra en un celular angosto), que
              no se "filtre" visualmente hacia el panel vecino — ver el
              bug visual reportado por el usuario, 2026-11-19. */}
          {paneles.map((p) => (
            <div key={p.id} style={{ flex: "0 0 100%", minWidth: 0, overflow: "hidden" }}>
              {p.contenido}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
