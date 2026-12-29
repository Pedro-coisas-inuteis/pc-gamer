import type { CSSProperties, ReactElement } from "react";

import barsHeadingImg from "@/assets/icons/bars-heading.png";
import bitcoinImg from "@/assets/icons/bitcoin.png";
import bulbBigImg from "@/assets/icons/bulb-big.png";
import bulbSmallImg from "@/assets/icons/bulb-small.png";
import chartMiniImg from "@/assets/icons/chart-mini.png";
import circleDownImg from "@/assets/icons/circle-down.png";
import circleUpImg from "@/assets/icons/circle-up.png";
import clipboardImg from "@/assets/icons/clipboard.png";
import gamepadBigImg from "@/assets/icons/gamepad-big.png";
import gamepadImg from "@/assets/icons/gamepad.png";
import piggyImg from "@/assets/icons/piggy.png";
import planeBigImg from "@/assets/icons/plane-big.png";
import planeImg from "@/assets/icons/plane.png";
import starImg from "@/assets/icons/star.png";
import stocksImg from "@/assets/icons/stocks.png";
import targetHeadingImg from "@/assets/icons/target-heading.png";
import targetMiniImg from "@/assets/icons/target-mini.png";
import trendHeadingImg from "@/assets/icons/trend-heading.png";
import walletImg from "@/assets/icons/wallet.png";
import { ICON_PALETTE, SVG_ICONS, type SvgIconName } from "./icons";

/** Ícones coloridos extraídos das artes de referência (PNG com fundo transparente). */
export const RASTER_ICONS = {
  wallet: walletImg,
  "circle-up": circleUpImg,
  "circle-down": circleDownImg,
  star: starImg,
  "chart-mini": chartMiniImg,
  clipboard: clipboardImg,
  "target-mini": targetMiniImg,
  "bulb-small": bulbSmallImg,
  "bulb-big": bulbBigImg,
  gamepad: gamepadImg,
  plane: planeImg,
  bitcoin: bitcoinImg,
  stocks: stocksImg,
  piggy: piggyImg,
  "gamepad-big": gamepadBigImg,
  "plane-big": planeBigImg,
  "bars-heading": barsHeadingImg,
  "target-heading": targetHeadingImg,
  "trend-heading": trendHeadingImg,
} as const;

export type RasterIconName = keyof typeof RASTER_ICONS;
export type IconName = RasterIconName | SvgIconName;

export function isRasterIcon(name: IconName): name is RasterIconName {
  return Object.prototype.hasOwnProperty.call(RASTER_ICONS, name);
}

export interface PixIconProps {
  name: IconName;
  size?: number;
  className?: string;
  style?: CSSProperties;
  /** Texto alternativo (ícones decorativos não precisam). */
  title?: string;
}

/**
 * Renderiza um ícone em pixel art: PNG para os extraídos das referências e
 * SVG (um retângulo por pixel) para os desenhados em matriz.
 */
export function PixIcon({ name, size = 24, className, style, title }: PixIconProps): ReactElement {
  if (isRasterIcon(name)) {
    return (
      <img
        src={RASTER_ICONS[name]}
        alt={title ?? ""}
        draggable={false}
        width={size}
        height={size}
        className={["pix-icon", "pix-icon--raster", className].filter(Boolean).join(" ")}
        style={{ width: size, height: size, ...style }}
      />
    );
  }

  const rows = SVG_ICONS[name as SvgIconName];
  const height = rows.length;
  let width = 0;
  for (const row of rows) width = Math.max(width, row.length);

  const rects: ReactElement[] = [];
  for (let y = 0; y < height; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const color = ICON_PALETTE[row[x]];
      if (!color) continue;
      rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={color} />);
    }
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} ${height}`}
      width={size}
      height={size}
      className={["pix-icon", "pix-icon--svg", className].filter(Boolean).join(" ")}
      style={{ flexShrink: 0, display: "block", ...style }}
      shapeRendering="crispEdges"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {rects}
    </svg>
  );
}
