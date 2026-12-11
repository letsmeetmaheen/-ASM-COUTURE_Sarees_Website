// Procedural saree artwork (SVG). Used for placeholder catalogue imagery and
// for the live preview in "Design Your Elegance". Pure function — safe on server and client.

export type Motif = "buti" | "jaal" | "paisley" | "stripe" | "check" | "sheer" | "brocade";
export type BorderStyle = "temple" | "zari" | "floral" | "none";
export type View = "drape" | "border" | "pallu" | "detail" | "banner";

export interface ArtOptions {
  body: string;
  accent: string;
  motif: Motif;
  border: BorderStyle;
  view?: View;
  pallu?: "classic" | "dense" | "striped" | "minimal";
  seed?: number;
  tag?: boolean; // show "sample artwork" tag
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, t: number) {
  const A = hexToRgb(a), B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
}
function lum(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function motifPattern(id: string, motif: Motif, body: string, accent: string, scale = 1) {
  const s = 40 * scale;
  const a = accent;
  const soft = mix(body, accent, 0.35);
  switch (motif) {
    case "buti":
      return `<pattern id="${id}" width="${s}" height="${s}" patternUnits="userSpaceOnUse">
        <rect width="${s}" height="${s}" fill="${body}"/>
        <g fill="${a}"><path d="M${s / 2} ${s * 0.22} L${s * 0.62} ${s / 2} L${s / 2} ${s * 0.78} L${s * 0.38} ${s / 2}Z"/>
        <circle cx="0" cy="0" r="${s * 0.06}"/><circle cx="${s}" cy="0" r="${s * 0.06}"/><circle cx="0" cy="${s}" r="${s * 0.06}"/><circle cx="${s}" cy="${s}" r="${s * 0.06}"/></g>
        <circle cx="${s / 2}" cy="${s / 2}" r="${s * 0.05}" fill="${body}"/></pattern>`;
    case "jaal":
      return `<pattern id="${id}" width="${s}" height="${s}" patternUnits="userSpaceOnUse">
        <rect width="${s}" height="${s}" fill="${body}"/>
        <path d="M0 ${s / 2} Q${s / 4} 0 ${s / 2} ${s / 2} T${s} ${s / 2} M0 ${s / 2} Q${s / 4} ${s} ${s / 2} ${s / 2} T${s} ${s / 2}" fill="none" stroke="${a}" stroke-width="${1.2 * scale}" opacity=".85"/>
        <circle cx="${s / 2}" cy="${s / 2}" r="${s * 0.07}" fill="${a}"/></pattern>`;
    case "paisley":
      return `<pattern id="${id}" width="${s * 1.4}" height="${s * 1.4}" patternUnits="userSpaceOnUse">
        <rect width="${s * 1.4}" height="${s * 1.4}" fill="${body}"/>
        <g transform="translate(${s * 0.35} ${s * 0.3}) scale(${scale})"><path d="M14 2 C28 2 32 22 18 30 C8 36 0 28 4 20 C8 13 18 16 16 22 C15 26 10 25 10 22" fill="none" stroke="${a}" stroke-width="1.6"/><circle cx="17" cy="15" r="2" fill="${a}"/></g>
        <g transform="translate(${s * 1.05} ${s * 1.0}) scale(${scale * 0.55})"><circle cx="0" cy="0" r="4" fill="${soft}"/></g></pattern>`;
    case "stripe":
      return `<pattern id="${id}" width="${s * 0.5}" height="${s}" patternUnits="userSpaceOnUse">
        <rect width="${s * 0.5}" height="${s}" fill="${body}"/>
        <rect x="${s * 0.1}" width="${1.4 * scale}" height="${s}" fill="${a}" opacity=".7"/>
        <rect x="${s * 0.32}" width="${0.6 * scale}" height="${s}" fill="${soft}"/></pattern>`;
    case "check":
      return `<pattern id="${id}" width="${s}" height="${s}" patternUnits="userSpaceOnUse">
        <rect width="${s}" height="${s}" fill="${body}"/>
        <rect y="${s * 0.45}" width="${s}" height="${s * 0.1}" fill="${a}" opacity=".55"/>
        <rect x="${s * 0.45}" width="${s * 0.1}" height="${s}" fill="${a}" opacity=".55"/>
        <rect x="${s * 0.2}" width="${0.8 * scale}" height="${s}" fill="${a}" opacity=".35"/></pattern>`;
    case "brocade":
      return `<pattern id="${id}" width="${s * 1.5}" height="${s * 1.5}" patternUnits="userSpaceOnUse">
        <rect width="${s * 1.5}" height="${s * 1.5}" fill="${body}"/>
        <g transform="translate(${s * 0.75} ${s * 0.75})" fill="${a}">
          ${[0, 60, 120, 180, 240, 300].map((r) => `<ellipse rx="${s * 0.09}" ry="${s * 0.26}" transform="rotate(${r}) translate(0 ${-s * 0.24})"/>`).join("")}
          <circle r="${s * 0.1}" fill="${body}"/><circle r="${s * 0.05}"/></g>
        <g fill="${soft}"><circle cx="0" cy="0" r="${s * 0.08}"/><circle cx="${s * 1.5}" cy="0" r="${s * 0.08}"/><circle cx="0" cy="${s * 1.5}" r="${s * 0.08}"/><circle cx="${s * 1.5}" cy="${s * 1.5}" r="${s * 0.08}"/></g></pattern>`;
    case "sheer":
    default:
      return `<pattern id="${id}" width="${s * 0.25}" height="${s * 0.25}" patternUnits="userSpaceOnUse">
        <rect width="${s}" height="${s}" fill="${body}"/>
        <rect width="${s * 0.25}" height="${0.5 * scale}" fill="${mix(body, "#ffffff", 0.35)}" opacity=".5"/></pattern>`;
  }
}

function borderPattern(id: string, style: BorderStyle, body: string, accent: string, h: number) {
  const base = mix(accent, "#000000", lum(accent) > 0.5 ? 0.05 : 0);
  const ground = lum(body) > 0.6 ? mix(accent, "#3B2A22", 0.15) : mix(body, "#000000", 0.25);
  const w = h;
  const inner =
    style === "temple"
      ? `<path d="M0 ${h * 0.75} ${Array.from({ length: 4 }, (_, i) => `L${(i + 0.5) * (w / 4)} ${h * 0.28} L${(i + 1) * (w / 4)} ${h * 0.75}`).join(" ")} Z" fill="${base}"/>`
      : style === "floral"
        ? `<g fill="${base}"><circle cx="${w / 2}" cy="${h / 2}" r="${h * 0.16}"/>${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="${w / 2}" cy="${h / 2 - h * 0.22}" rx="${h * 0.07}" ry="${h * 0.12}" transform="rotate(${r} ${w / 2} ${h / 2})"/>`).join("")}</g>`
        : style === "zari"
          ? `<g fill="${base}"><circle cx="${w * 0.25}" cy="${h / 2}" r="${h * 0.07}"/><circle cx="${w * 0.75}" cy="${h / 2}" r="${h * 0.07}"/><path d="M${w * 0.5} ${h * 0.35} L${w * 0.58} ${h / 2} L${w * 0.5} ${h * 0.65} L${w * 0.42} ${h / 2}Z"/></g>`
          : "";
  return `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">
    <rect width="${w}" height="${h}" fill="${style === "none" ? mix(body, "#000", 0.12) : ground}"/>
    ${style === "none" ? "" : `<rect y="${h * 0.08}" width="${w}" height="${h * 0.05}" fill="${base}"/><rect y="${h * 0.87}" width="${w}" height="${h * 0.05}" fill="${base}"/>`}
    ${inner}</pattern>`;
}

function foldGradient(id: string, n = 9, vertical = false) {
  const stops: string[] = [];
  for (let i = 0; i <= n; i++) {
    const off = (i / n) * 100;
    const light = i % 2 === 0;
    stops.push(`<stop offset="${off}%" stop-color="${light ? "#fff" : "#000"}" stop-opacity="${light ? 0.16 : 0.22}"/>`);
  }
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${stops.join("")}</linearGradient>`;
}

let uid = 0;

export function sareeSVG(o: ArtOptions): string {
  const view = o.view ?? "drape";
  const id = `s${(o.seed ?? 0).toString(36)}${(uid++).toString(36)}`;
  const body = o.body, accent = o.accent;
  const bg1 = "#FAF6EF", bg2 = "#E9DFD0";
  const pallu = o.pallu ?? "classic";
  const tag = o.tag === false ? "" : `<g opacity=".55"><text x="24" y="${view === "banner" ? 776 : 976}" font-family="Jost, sans-serif" font-size="13" letter-spacing="3" fill="#5C463B">ASMÉ · SAMPLE ARTWORK</text></g>`;

  const defs = `<defs>
    <linearGradient id="${id}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient>
    <radialGradient id="${id}glow" cx=".5" cy=".25" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    ${motifPattern(id + "m", o.motif, body, accent)}
    ${motifPattern(id + "mz", o.motif, body, accent, 3.2)}
    ${motifPattern(id + "pd", o.motif === "sheer" ? "buti" : o.motif, mix(body, accent, 0.12), accent, 0.7)}
    ${borderPattern(id + "b", o.border, body, accent, 60)}
    ${borderPattern(id + "bz", o.border, body, accent, 220)}
    ${foldGradient(id + "f", 11)}
    ${foldGradient(id + "fv", 7, true)}
    <pattern id="${id}ps" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="${mix(body, accent, 0.15)}"/><rect width="60" height="10" fill="${accent}" opacity=".8"/><rect y="24" width="60" height="4" fill="${accent}" opacity=".6"/></pattern>
    <filter id="${id}sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="#3B2A22" flood-opacity=".28"/></filter>
  </defs>`;

  const palluFill = pallu === "striped" ? `url(#${id}ps)` : pallu === "minimal" ? body : `url(#${id}pd)`;

  if (view === "drape" || view === "banner") {
    const W = view === "banner" ? 1600 : 800, H = view === "banner" ? 800 : 1000;
    const ox = view === "banner" ? 520 : 70, oy = view === "banner" ? -60 : 40;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${defs}
      <rect width="${W}" height="${H}" fill="url(#${id}bg)"/><rect width="${W}" height="${H}" fill="url(#${id}glow)"/>
      <g transform="translate(${ox} ${oy})" filter="url(#${id}sh)">
        <path d="M60 110 Q280 90 520 110 L560 120 C575 400 590 640 600 900 C540 930 470 905 400 925 C330 945 250 915 180 932 C120 945 70 920 30 905 C40 640 50 380 60 110Z" fill="url(#${id}m)"/>
        <path d="M60 110 Q280 90 520 110 L560 120 C575 400 590 640 600 900 C540 930 470 905 400 925 C330 945 250 915 180 932 C120 945 70 920 30 905 C40 640 50 380 60 110Z" fill="url(#${id}f)"/>
        <path d="M30 905 C70 920 120 945 180 932 C250 915 330 945 400 925 C470 905 540 930 600 900 L602 840 C540 868 470 845 400 865 C330 885 250 855 180 872 C120 885 70 860 33 845Z" fill="url(#${id}b)"/>
        <path d="M330 100 C430 90 560 110 640 140 C660 360 650 600 690 860 C640 880 590 860 540 880 C520 640 470 380 330 100Z" fill="${palluFill}"/>
        <path d="M330 100 C430 90 560 110 640 140 C660 360 650 600 690 860 C640 880 590 860 540 880 C520 640 470 380 330 100Z" fill="url(#${id}f)" opacity=".8"/>
        <path d="M640 140 C660 360 650 600 690 860 L660 866 C625 610 632 370 612 132Z" fill="url(#${id}b)"/>
        <path d="M40 96 Q330 70 660 128" stroke="#A8834A" stroke-width="6" fill="none" stroke-linecap="round"/>
      </g>${tag}</svg>`;
  }
  if (view === "border") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000">${defs}
      <rect width="800" height="1000" fill="url(#${id}mz)"/>
      <rect y="620" width="800" height="220" fill="url(#${id}bz)"/>
      <rect y="840" width="800" height="160" fill="url(#${id}mz)" opacity=".9"/>
      <rect width="800" height="1000" fill="url(#${id}fv)" opacity=".5"/>${tag}</svg>`;
  }
  if (view === "pallu") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000">${defs}
      <rect width="800" height="1000" fill="${palluFill === body ? body : `url(#${id}pd)`}"/>
      <rect width="800" height="1000" fill="url(#${id}ps)" opacity="${pallu === "striped" ? 1 : 0.35}"/>
      <rect y="0" width="800" height="120" fill="url(#${id}b)"/><rect y="880" width="800" height="120" fill="url(#${id}b)"/>
      ${Array.from({ length: 6 }, (_, i) => `<rect x="${60 + i * 120}" y="160" width="6" height="680" fill="${accent}" opacity=".5"/>`).join("")}
      <rect width="800" height="1000" fill="url(#${id}f)" opacity=".6"/>${tag}</svg>`;
  }
  // detail
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000">${defs}
    <rect width="800" height="1000" fill="url(#${id}mz)"/>
    <rect width="800" height="1000" fill="url(#${id}fv)" opacity=".35"/>
    <rect width="800" height="1000" fill="url(#${id}glow)"/>${tag}</svg>`;
}

export function svgDataUri(svg: string) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
