// Ícones em pixel art desenhados como matrizes de caracteres e renderizados em SVG.
// Cada caractere representa um "pixel"; '.' é transparente e 'c' usa currentColor.

export const ICON_PALETTE: Record<string, string | undefined> = {
  k: "#131a26", // contorno escuro
  w: "#ffffff",
  c: "currentColor",
  g: "#b6c2d6", // cinza claro
  G: "#7e8ca5", // cinza médio
  d: "#4a5872", // ardósia
  l: "#d3d4f7", // lavanda claro
  L: "#ececff", // lavanda mais claro
  p: "#9c9cd8", // lavanda escuro
  m: "#63d9a6", // menta
  M: "#3eb987", // menta escuro
  n: "#c9f3de", // menta claro
  b: "#66b5ec", // azul
  B: "#3f8fd4", // azul escuro
  s: "#c3e4fb", // azul claro
  y: "#f7c948", // dourado
  Y: "#d99b1f", // dourado escuro
  q: "#fbe7a6", // dourado claro
  o: "#f29c4b", // laranja
  r: "#ee7b7b", // coral
  R: "#c95656", // vermelho escuro
  v: "#b58cf2", // violeta
  e: "#2fbf83", // verde esmeralda
  E: "#1f9e6a", // verde escuro
};

type Grid = string[][];

function grid(rows: string[]): Grid {
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
  return rows.map((row) => [...row.padEnd(width, ".")]);
}

function paint(g: Grid, x: number, y: number, w: number, h: number, ch: string): void {
  for (let yy = y; yy < y + h; yy++) {
    if (yy < 0 || yy >= g.length) continue;
    for (let xx = x; xx < x + w; xx++) {
      if (xx < 0 || xx >= g[yy].length) continue;
      g[yy][xx] = ch;
    }
  }
}

function paintPixels(g: Grid, pixels: Array<[number, number]>, ch: string): void {
  for (const [x, y] of pixels) {
    if (y >= 0 && y < g.length && x >= 0 && x < g[y].length) g[y][x] = ch;
  }
}

function paintLine(
  g: Grid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  ch: string,
  onlyIfEmpty = false,
): void {
  let x = x0;
  let y = y0;
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    if (y >= 0 && y < g.length && x >= 0 && x < g[y].length) {
      if (!onlyIfEmpty || g[y][x] === ".") g[y][x] = ch;
    }
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function finish(g: Grid): string[] {
  return g.map((row) => row.join(""));
}

function emptyGrid(width: number, height: number): Grid {
  return Array.from({ length: height }, () => Array.from({ length: width }, () => "."));
}

// ---------------------------------------------------------------------------
// Ícones monocromáticos (herdam a cor do texto)
// ---------------------------------------------------------------------------

const HOME = [
  "................",
  ".......cc.......",
  "......cccc......",
  ".....cccccc.....",
  "....cccccccc....",
  "...cccccccccc...",
  "..cccccccccccc..",
  ".cccccccccccccc.",
  "....cccccccc....",
  "....ccc..ccc....",
  "....ccc..ccc....",
  "....ccc..ccc....",
  "....ccc..ccc....",
  "....cccccccc....",
  "................",
  "................",
];

const SWAP = [
  "................",
  "........cc......",
  "........cccc....",
  ".cccccccccccccc.",
  ".cccccccccccccc.",
  "........cccc....",
  "........cc......",
  "................",
  "................",
  "......cc........",
  "....cccc........",
  ".cccccccccccccc.",
  ".cccccccccccccc.",
  "....cccc........",
  "......cc........",
  "................",
];

const TARGET = [
  "................",
  ".....cccccc.....",
  "...cccccccccc...",
  "..cccc....cccc..",
  ".cccc......cccc.",
  ".ccc..cccc..ccc.",
  ".ccc.cccccc.ccc.",
  "ccc..cc..cc..ccc",
  "ccc..cc..cc..ccc",
  ".ccc.cccccc.ccc.",
  ".ccc..cccc..ccc.",
  ".cccc......cccc.",
  "..cccc....cccc..",
  "...cccccccccc...",
  ".....cccccc.....",
  "................",
];

const BARS = [
  "................",
  "................",
  ".............cc.",
  ".............cc.",
  ".............cc.",
  ".........cc..cc.",
  ".........cc..cc.",
  ".........cc..cc.",
  ".....cc..cc..cc.",
  ".....cc..cc..cc.",
  ".....cc..cc..cc.",
  ".cc..cc..cc..cc.",
  ".cc..cc..cc..cc.",
  ".cc..cc..cc..cc.",
  ".cc..cc..cc..cc.",
  "................",
];

const GEAR = [
  "................",
  ".....cc..cc.....",
  "..cc.cc..cc.cc..",
  "..cccccccccccc..",
  "...cccccccccc...",
  ".cccccccccccccc.",
  ".ccccc....ccccc.",
  "cccccc....cccccc",
  "cccccc....cccccc",
  ".ccccc....ccccc.",
  ".cccccccccccccc.",
  "...cccccccccc...",
  "..cccccccccccc..",
  "..cc.cc..cc.cc..",
  ".....cc..cc.....",
  "................",
];

const LOGOUT = [
  "................",
  "..cccccc........",
  "..cc..cc........",
  "..cc..cc.cc.....",
  "..cc..cc..cc....",
  "..cc..cccccccc..",
  "..cc..cccccccc..",
  "..cc..cc..cc....",
  "..cc..cc.cc.....",
  "..cc..cc........",
  "..cccccc........",
  "................",
  "................",
  "................",
  "................",
  "................",
];

const PLUS = [
  "................",
  "................",
  ".......cc.......",
  ".......cc.......",
  ".......cc.......",
  ".......cc.......",
  ".......cc.......",
  "..cccccccccccc..",
  "..cccccccccccc..",
  ".......cc.......",
  ".......cc.......",
  ".......cc.......",
  ".......cc.......",
  ".......cc.......",
  "................",
  "................",
];

const ARROW_RIGHT = [
  "................",
  "................",
  "........cc......",
  ".........cc.....",
  "..........cc....",
  "...........cc...",
  "............cc..",
  "ccccccccccccccc.",
  "ccccccccccccccc.",
  "............cc..",
  "...........cc...",
  "..........cc....",
  ".........cc.....",
  "........cc......",
  "................",
  "................",
];

const CHEVRON_DOWN = [
  "................",
  "................",
  ".cc..........cc.",
  ".ccc........ccc.",
  "..ccc......ccc..",
  "...ccc....ccc...",
  "....ccc..ccc....",
  ".....cccccc.....",
  "......cccc......",
  ".......cc.......",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
];

const CHECK = [
  "................",
  "................",
  ".............cc.",
  "............ccc.",
  "...........ccc..",
  "..........ccc...",
  ".........ccc....",
  "........ccc.....",
  ".cc....ccc......",
  ".ccc..ccc.......",
  "..cccccc........",
  "...cccc.........",
  "....cc..........",
  "................",
  "................",
  "................",
];

const DOTS = [
  "................",
  "................",
  ".......ccc......",
  ".......ccc......",
  ".......ccc......",
  "................",
  "................",
  ".......ccc......",
  ".......ccc......",
  ".......ccc......",
  "................",
  "................",
  ".......ccc......",
  ".......ccc......",
  ".......ccc......",
  "................",
];

const CLOSE = [
  "................",
  "................",
  "..cc........cc..",
  "..ccc......ccc..",
  "...ccc....ccc...",
  "....ccc..ccc....",
  ".....cccccc.....",
  "......cccc......",
  "......cccc......",
  ".....cccccc.....",
  "....ccc..ccc....",
  "...ccc....ccc...",
  "..ccc......ccc..",
  "..cc........cc..",
  "................",
  "................",
];

const EYE = [
  "................",
  "................",
  "................",
  ".....cccccc.....",
  "...cc......cc...",
  "..c...cccc...c..",
  ".c...cccccc...c.",
  "c...cccccccc...c",
  "c...cccccccc...c",
  ".c...cccccc...c.",
  "..c...cccc...c..",
  "...cc......cc...",
  ".....cccccc.....",
  "................",
  "................",
  "................",
];

const EYE_CLOSED = [
  "................",
  "................",
  "................",
  "................",
  "................",
  ".cc..........cc.",
  "..cc........cc..",
  "...cc......cc...",
  "....cccccccc....",
  "..c...cccc...c..",
  ".c.c...cc...c.c.",
  "c...c......c...c",
  "................",
  "................",
  "................",
  "................",
];

const MAIL = [
  "................",
  "................",
  "................",
  "..cccccccccccc..",
  "..c..........c..",
  "..cc........cc..",
  "..c.cc....cc.c..",
  "..c...cc.cc..c..",
  "..c....cc....c..",
  "..c..........c..",
  "..c..........c..",
  "..cccccccccccc..",
  "................",
  "................",
  "................",
  "................",
];

const LOCK = [
  "................",
  "................",
  ".....cccccc.....",
  "....cc....cc....",
  "...cc......cc...",
  "...cc......cc...",
  "..cccccccccccc..",
  "..cccccccccccc..",
  "..ccccc..ccccc..",
  "..ccccc..ccccc..",
  "..cccccccccccc..",
  "..ccccc..ccccc..",
  "..cccccccccccc..",
  "..cccccccccccc..",
  "................",
  "................",
];

const USER = [
  "................",
  "................",
  "......cccc......",
  ".....cccccc.....",
  "....cccccccc....",
  "....cccccccc....",
  "....cccccccc....",
  ".....cccccc.....",
  "......cccc......",
  "....cccccccc....",
  "..cccccccccccc..",
  ".cccccccccccccc.",
  ".cccccccccccccc.",
  "cccccccccccccccc",
  "................",
  "................",
];

const SUN = [
  "................",
  ".......cc.......",
  ".......cc.......",
  "..cc...cc...cc..",
  "...cc.cccc.cc...",
  ".....cccccc.....",
  "....cccccccc....",
  "cc.cccccccccc.cc",
  "cc.cccccccccc.cc",
  "....cccccccc....",
  ".....cccccc.....",
  "...cc.cccc.cc...",
  "..cc...cc...cc..",
  ".......cc.......",
  ".......cc.......",
  "................",
];

const MOON = [
  "................",
  "......cccc......",
  "....cccccc......",
  "...ccccccc......",
  "..cccccc........",
  "..ccccc.........",
  ".cccccc.........",
  ".ccccc..........",
  ".ccccc..........",
  ".cccccc.........",
  "..ccccc.........",
  "..ccccc.........",
  "...ccccccc......",
  "....cccccc......",
  "......cccc......",
  "................",
];

const CALENDAR = [
  "................",
  "..cc........cc..",
  "..cc........cc..",
  "..cccccccccccc..",
  "..cccccccccccc..",
  "..c..........c..",
  "..c..........c..",
  "..c.cc.cc.cc.c..",
  "..c..........c..",
  "..c.cc.cc.cc.c..",
  "..c..........c..",
  "..c.cc.cc.cc.c..",
  "..c..........c..",
  "..cccccccccccc..",
  "................",
  "................",
];

const TRASH = [
  "................",
  "......cccc......",
  "....cccccccc....",
  "..cccccccccccc..",
  "..cccccccccccc..",
  "....c......c....",
  "....c..cc..c....",
  "....c..cc..c....",
  "....c..cc..c....",
  "....c..cc..c....",
  "....c..cc..c....",
  "....c..cc..c....",
  ".....c.cc.c.....",
  "......cccc......",
  "................",
  "................",
];

const EDIT = [
  "................",
  "...........ccc..",
  "..........ccccc.",
  ".........cccc...",
  "........cccc....",
  ".......cccc.....",
  "......cccc......",
  ".....cccc.......",
  "....cccc........",
  "...cccc.........",
  "..cccc..........",
  ".ccc............",
  ".cc.............",
  "................",
  "................",
  "................",
];

const FLAG = [
  "..cc............",
  "..cc............",
  "..cccccccccccc..",
  "..cccccccccccc..",
  "..cccccccccccc..",
  "..cccccccccccc..",
  "..cccccccccccc..",
  "..cccccccccccc..",
  "..cc............",
  "..cc............",
  "..cc............",
  "..cc............",
  "..cc............",
  "..cc............",
  ".cccc...........",
  "................",
];

const CARET_UP = [
  "................",
  "................",
  "......cccc......",
  ".....cccccc.....",
  "....cccccccc....",
  "...cccccccccc...",
  "..cccccccccccc..",
  ".cccccccccccccc.",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
];

const CARET_DOWN = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  ".cccccccccccccc.",
  "..cccccccccccc..",
  "...cccccccccc...",
  "....cccccccc....",
  ".....cccccc.....",
  "......cccc......",
  "................",
  "................",
  "................",
];

// ---------------------------------------------------------------------------
// Círculos coloridos (atividades e indicadores)
// ---------------------------------------------------------------------------

function buildCircle(fill: "e" | "b", shape: "up" | "down" | "plus" | "minus"): string[] {
  const g = emptyGrid(16, 16);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = x + 0.5 - 8;
      const dy = y + 0.5 - 8;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d <= 5.5) g[y][x] = fill;
      else if (d <= 7.1) g[y][x] = "k";
    }
  }

  const accent: Array<[number, number]> = [];
  if (shape === "up" || shape === "down") {
    const my = (y: number) => (shape === "down" ? 15 - y : y);
    accent.push([7, my(4)], [8, my(4)]);
    for (let x = 6; x <= 9; x++) accent.push([x, my(5)]);
    for (let x = 5; x <= 10; x++) accent.push([x, my(6)]);
    for (let y = 7; y <= 11; y++) accent.push([7, my(y)], [8, my(y)]);
  } else if (shape === "plus") {
    for (let x = 5; x <= 10; x++) accent.push([x, 7], [x, 8]);
    for (let y = 4; y <= 11; y++) accent.push([7, y], [8, y]);
  } else {
    for (let x = 5; x <= 10; x++) accent.push([x, 7], [x, 8]);
  }
  paintPixels(g, accent, "w");
  return finish(g);
}

// ---------------------------------------------------------------------------
// Ícones coloridos dos objetivos
// ---------------------------------------------------------------------------

const CAR = [
  "..................",
  "......kkkkkkk.....",
  ".....krrrrrrrk....",
  "....krsssksssrk...",
  "....krrrrrrrrrk...",
  ".krrrrrrrrrrrrrrk.",
  "krrrrrrrkrrrrrrrrk",
  "krrrrrrrkrrrrrrryk",
  "krrrrrrrrrrrrrrrrk",
  "kkkkkkkkkkkkkkkkkk",
  "..kkkkk....kkkkk..",
  "..kgggk....kgggk..",
  "..kgggk....kgggk..",
  "..kkkkk....kkkkk..",
];

const HOUSE = [
  "................",
  ".......kk.......",
  "......krrk......",
  ".....krrrrk.....",
  "....krrrrrrk....",
  "...krrrrrrrrk...",
  "..krrrrrrrrrrk..",
  ".krrrrrrrrrrrrk.",
  "kkkkkkkkkkkkkkkk",
  "..kwwwwwwwwwwk..",
  "..kwsswwwwsswk..",
  "..kwsswwwwsswk..",
  "..kwwwwkbbkwwk..",
  "..kwwwwkbbkwwk..",
  "..kkkkkkkkkkkk..",
  "................",
];

function buildGraduation(): string[] {
  const g = grid([
    "..................",
    "........kk........",
    "......kkddkk......",
    "....kkddddddkk....",
    "..kkddddddddddkk..",
    "kkddddddddddddddkk",
    "..kkddddddddddkk..",
    "....kkddddddkk....",
    "....kddddddddk....",
    "....kddddddddk....",
    "....kddddddddk....",
    ".....kkkkkkkk.....",
    "..................",
    "..................",
  ]);
  // Tassel dourado pendurado no lado direito.
  paintPixels(g, [[14, 5], [15, 6], [15, 7], [15, 8], [15, 9]], "y");
  paint(g, 14, 10, 2, 2, "y");
  return finish(g);
}

const RING = [
  "................",
  ".....kkkkkk.....",
  "....kbsbbsbk....",
  "...ksbswwsbsk...",
  "...kbbswwsbbk...",
  "....kkkkkkkk....",
  ".....kyyyyk.....",
  "...kyyyyyyyyk...",
  "..kyyyk..kyyyk..",
  ".kyyyk....kyyyk.",
  ".kyyyk....kyyyk.",
  ".kyyyk....kyyyk.",
  "..kyyyk..kyyyk..",
  "...kyyyyyyyyk...",
  ".....kyyyyk.....",
  ".....kkkkkk.....",
];

function buildLaptop(): string[] {
  const g = grid([
    "..................",
    "..kkkkkkkkkkkkkk..",
    "..kssssssssssssk..",
    "..kssssssssssssk..",
    "..kssssssssssssk..",
    "..kssssssssssssk..",
    "..kssssssssssssk..",
    "..kkkkkkkkkkkkkk..",
    ".kkkkkkkkkkkkkkkk.",
    "kggggggkGGGGkggggk",
    "kGGGGGGGGGGGGGGGGk",
    ".kkkkkkkkkkkkkkkk.",
    "..................",
    "..................",
  ]);
  // Linhas de "código" na tela.
  paint(g, 5, 3, 4, 1, "m");
  paint(g, 5, 4, 2, 1, "d");
  paint(g, 8, 4, 2, 1, "d");
  paint(g, 6, 5, 5, 1, "m");
  paint(g, 6, 6, 2, 1, "d");
  paint(g, 11, 3, 1, 1, "y");
  return finish(g);
}

const GIFT = [
  "................",
  "...kkk....kkk...",
  "..krrrk..krrrk..",
  "...krrrkkrrrk...",
  ".kkkkkkkkkkkkkk.",
  ".kyyyyyrryyyyyk.",
  ".kyyyyyrryyyyyk.",
  "kkkkkkkkkkkkkkkk",
  "..kyyyyrryyyyk..",
  "..kyyyyrryyyyk..",
  "..kyyyyrryyyyk..",
  "..kyyyyrryyyyk..",
  "..kyyyyrryyyyk..",
  "..kyyyyrryyyyk..",
  "..kkkkkkkkkkkk..",
  "................",
];

function buildBike(): string[] {
  const g = grid([
    "..................",
    "..................",
    "..................",
    "..................",
    "..................",
    "..kkk........kkk..",
    ".k...k......k...k.",
    "k.....k....k.....k",
    "k..g..k....k..g..k",
    "k.....k....k.....k",
    ".k...k......k...k.",
    "..kkk........kkk..",
    "..................",
    "..................",
  ]);
  // Selim e guidão.
  paint(g, 3, 2, 4, 1, "d");
  paint(g, 11, 1, 4, 1, "d");
  paintLine(g, 12, 2, 12, 3, "d");
  // Quadro (só pinta onde ainda está vazio para preservar os pneus).
  paintLine(g, 5, 3, 12, 3, "b", true);
  paintLine(g, 12, 3, 7, 8, "b", true);
  paintLine(g, 5, 3, 7, 8, "b", true);
  paintLine(g, 3, 8, 7, 8, "b", true);
  paintLine(g, 12, 3, 14, 8, "b", true);
  paintLine(g, 5, 3, 3, 8, "b", true);
  return finish(g);
}

function buildShield(): string[] {
  const g = grid([
    "................",
    "..kkkkkkkkkkkk..",
    "..kbbbbbbbbbbk..",
    "..kbsbbbbbbbsk..",
    "..kbsbbbbbbbsk..",
    "..kbbbbbbbbbbk..",
    "..kbbbbbbbbbbk..",
    "..kbbbbbbbbbbk..",
    "..kbbbbbbbbbbk..",
    "...kbbbbbbbbk...",
    "...kbbbbbbbbk...",
    "....kbbbbbbk....",
    ".....kbbbbk.....",
    "......kbbk......",
    ".......kk.......",
    "................",
  ]);
  // Check branco no centro.
  paintPixels(
    g,
    [
      [10, 5],
      [9, 6],
      [4, 7],
      [8, 7],
      [5, 8],
      [7, 8],
      [6, 9],
    ],
    "w",
  );
  return finish(g);
}

// ---------------------------------------------------------------------------
// Ícones coloridos das categorias de investimento
// ---------------------------------------------------------------------------

function buildPie(): string[] {
  const g = emptyGrid(16, 16);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = x + 0.5 - 8;
      const dy = y + 0.5 - 8;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 7.2) continue;
      if (dist > 5.9) {
        g[y][x] = "k";
        continue;
      }
      const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
      const near = (target: number) => {
        const diff = ((((ang - target) % 360) + 540) % 360) - 180;
        return Math.abs(diff) < 6.5;
      };
      let color = "y";
      if (ang >= -150 && ang < -25) color = "m";
      else if (ang >= -25 && ang < 100) color = "b";
      if (near(-150) || near(-25) || near(100)) color = "k";
      g[y][x] = color;
    }
  }
  return finish(g);
}

const GEM = [
  "................",
  "................",
  "....kkkkkkkk....",
  "...kLLvvvvvvk...",
  "..kLLvvvvvvvvk..",
  "kkkkkkkkkkkkkkkk",
  ".kLLvvvvvvvvvvk.",
  "..kLvvvvvvvvvk..",
  "..kvvvvvvvvvvk..",
  "...kvvvvvvvvk...",
  "...kvvvvvvvvk...",
  "....kvvvvvvk....",
  "....kvvvvvvk....",
  ".....kvvvvk.....",
  "......kvvk......",
  ".......kk.......",
];

export const SVG_ICONS = {
  home: HOME,
  swap: SWAP,
  target: TARGET,
  bars: BARS,
  gear: GEAR,
  logout: LOGOUT,
  plus: PLUS,
  "arrow-right": ARROW_RIGHT,
  "chevron-down": CHEVRON_DOWN,
  check: CHECK,
  dots: DOTS,
  close: CLOSE,
  eye: EYE,
  "eye-closed": EYE_CLOSED,
  mail: MAIL,
  lock: LOCK,
  user: USER,
  sun: SUN,
  moon: MOON,
  calendar: CALENDAR,
  trash: TRASH,
  edit: EDIT,
  flag: FLAG,
  "caret-up": CARET_UP,
  "caret-down": CARET_DOWN,
  "circle-up": buildCircle("e", "up"),
  "circle-down": buildCircle("b", "down"),
  "circle-plus": buildCircle("e", "plus"),
  "circle-minus": buildCircle("b", "minus"),
  car: CAR,
  house: HOUSE,
  graduation: buildGraduation(),
  ring: RING,
  laptop: buildLaptop(),
  gift: GIFT,
  bike: buildBike(),
  shield: buildShield(),
  pie: buildPie(),
  gem: GEM,
} satisfies Record<string, string[]>;

export type SvgIconName = keyof typeof SVG_ICONS;
