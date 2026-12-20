import { colores, fuentes } from "../styles/colores.ts";
import { SimboloDiagrama } from "./simbolosDiagrama.tsx";
import MenuOpciones, { type PropsCuenta } from "./MenuOpciones.tsx";

interface HeaderProps extends PropsCuenta {
  umbralDesbalanceFasesPct: number;
  setUmbralDesbalanceFasesPct: (valor: number | string) => void;
}

// Marca en el header (usuario, 2026-12-14: "quiero que se combine con
// el tema en uso... y que no se vea como recuadro pegado sino que se
// mezcle naturalmente con la UI") — antes era el ícono PNG de la app
// (icon-512.png: fondo navy fijo + 3 letras en naranja/amarillo/teal,
// SIEMPRE esos colores, sin importar el tema claro/musgo activo — por
// eso se veía como una pegatina ajena).
//
// Usuario, 2026-12-20 (2 rondas): primero "los símbolos deberían estar
// debajo del acrónimo" (bloque vertical, no 2 elementos sueltos);
// después, viendo el ícono real de la app (icon-512.png: cada letra
// D/E/C es una "bornera" — baja una línea desde la letra hasta un
// símbolo en un círculo) — "hazlo como en el icono... cada letra
// representa una bornera, cuida la simetría". Esta versión reproduce
// esa composición (letra -> bajante -> círculo con símbolo), con 3
// columnas IGUALES en ancho (simetría) y un solo color (`colores.copper`,
// el mismo acento de siempre) en vez de los 3 colores fijos del ícono
// original — eso es lo que ya se corrigió en la ronda anterior para que
// combine con el tema, y se mantiene acá.
//
// El símbolo de la "C" reusa el círculo-M real del catálogo
// (SimboloDiagrama "motor" — YA es exactamente un círculo con "M", no
// hay que redibujarlo). Los símbolos de "D" (2 barras dentro de un
// círculo) y "E" (una X dentro de un círculo) son geometría simple
// propia de ESTE logo — no símbolos de diagrama unifilar reales, así
// que no correspondía sacarlos del catálogo de símbolos de instalación
// (ese catálogo es para equipos/protecciones reales, no para arte de
// marca) — dibujados a mano, mismo criterio de "nunca copiar de
// terceros" que ya sigue simbolosDiagrama.tsx.
const ANCHO_COLUMNA = 36;
const RADIO_CIRCULO = 9;
function Marca() {
  const alto = 46;
  const ancho = ANCHO_COLUMNA * 3;
  const colX = (i: number) => ANCHO_COLUMNA * i + ANCHO_COLUMNA / 2;
  const cy = 35;
  const tamanoMotor = RADIO_CIRCULO / (11 / 32); // misma proporción círculo/caja que motor.svg (r=11 en viewBox 32)
  return (
    <svg width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} style={{ flexShrink: 0 }} role="img" aria-label="DEC">
      {(["D", "E", "C"] as const).map((letra, i) => (
        <g key={letra}>
          <text x={colX(i)} y={14} textAnchor="middle" fontFamily={fuentes.condensada} fontWeight={700} fontSize={18} fill={colores.textMain}>
            {letra}
          </text>
          <line x1={colX(i)} y1={18} x2={colX(i)} y2={26} stroke={colores.copper} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      ))}
      {/* D: círculo con 2 barras paralelas (bornera doble) */}
      <g stroke={colores.copper} strokeWidth={1.8} strokeLinecap="round" fill="none">
        <circle cx={colX(0)} cy={cy} r={RADIO_CIRCULO} />
        <line x1={colX(0) - 3.5} y1={cy - 5} x2={colX(0) - 3.5} y2={cy + 5} />
        <line x1={colX(0) + 3.5} y1={cy - 5} x2={colX(0) + 3.5} y2={cy + 5} />
      </g>
      {/* E: círculo con X (bornera de conmutación) */}
      <g stroke={colores.copper} strokeWidth={1.8} strokeLinecap="round" fill="none">
        <circle cx={colX(1)} cy={cy} r={RADIO_CIRCULO} />
        <line x1={colX(1) - 6} y1={cy - 6} x2={colX(1) + 6} y2={cy + 6} />
        <line x1={colX(1) - 6} y1={cy + 6} x2={colX(1) + 6} y2={cy - 6} />
      </g>
      {/* C: círculo-M real del catálogo (motor) */}
      <SimboloDiagrama tipo="motor" x={colX(2) - tamanoMotor / 2} y={cy - tamanoMotor / 2} size={tamanoMotor} color={colores.copper} />
    </svg>
  );
}

// Compactado (usuario, 2026-12-14: "mucho espacio libre que no me
// gusta... quiero ver todo completo a pantalla sin tener que moverte
// abajo") — antes eran 3 líneas de texto (título + 2 párrafos
// descriptivos) en su propia franja con borde propio, separada de
// BarraProyecto por otro borde más. Ahora es el logo (DEC + símbolos,
// apilados — ver nota de Marca arriba) + la única línea que de verdad
// importa mantener (el aviso de "orientativo", por seguridad — el
// resto de la explicación ya vive en el menú "Ayuda"). El menú ⋮ pasa
// de position:absolute a formar parte del mismo flex row, para no
// depender de un contenedor con altura fija.
export default function Header({ umbralDesbalanceFasesPct, setUmbralDesbalanceFasesPct, ...propsCuenta }: HeaderProps) {
  return (
    <div style={{ padding: "14px 24px 10px 24px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* El <h1> real (semántico, para lectores de pantalla/SEO) queda
              acá pero sin mostrarse — el texto visible "DEC" ya lo dibuja
              Marca (role="img" aria-label="DEC" en su <svg>), así que
              mostrar los 2 a la vez duplicaría el título en pantalla. */}
          <h1 style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)", margin: 0 }}>DEC</h1>
          <Marca />
          <p style={{ color: colores.warn, fontSize: 11.5, margin: "4px 0 0 0" }}>
            ⚠ Resultados orientativos — verificar antes de instalar.
          </p>
        </div>
        <MenuOpciones
          umbralDesbalanceFasesPct={umbralDesbalanceFasesPct}
          setUmbralDesbalanceFasesPct={setUmbralDesbalanceFasesPct}
          {...propsCuenta}
        />
      </div>
    </div>
  );
}
