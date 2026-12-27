/*
 * Couleur principale choisie dans "Personnalisation" :
 * on en dérive toute la palette (survol, fond sombre, teinte claire)
 * pour que le site reste lisible quelle que soit la couleur.
 */

export const DEFAULT_COLOR = "#4F6332";

const hexToRgb = (hex) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const rgbToHsl = ([r, g, b]) => {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h *= 60;
    }
    return [h, s * 100, l * 100];
};

const hsl = (h, s, l) => `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%)`;

const hslToRgb = (h, s, l) => {
    s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [f(0), f(8), f(4)].map(v => Math.round(v * 255));
};

/** Applique la couleur de marque sur tout le site. */
export function applyBrandColor(hex) {

    const rgb = hexToRgb(hex) || hexToRgb(DEFAULT_COLOR);
    let [h, s, l] = rgbToHsl(rgb);

    // On garde une couleur assez foncée pour que le texte blanc reste lisible
    l = Math.min(Math.max(l, 22), 42);
    s = Math.min(s, 70);

    const root = document.documentElement.style;

    const main = hsl(h, s, l);
    const deep = hsl(h, s, Math.max(l - 8, 14));
    const night = hsl(h, Math.min(s, 35), 13);
    const tint = hsl(h, Math.min(s, 35), 90);
    const mainRgb = hslToRgb(h, s, l);

    root.setProperty("--olive", main);
    root.setProperty("--olive-deep", deep);
    root.setProperty("--olive-night", night);
    root.setProperty("--olive-tint", tint);
    root.setProperty("--bs-success", main);
    root.setProperty("--bs-success-rgb", mainRgb.join(", "));

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", night);
}

export const isValidHex = (hex) => /^#[0-9a-f]{6}$/i.test(hex || "");
