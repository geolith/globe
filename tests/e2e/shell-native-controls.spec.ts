import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// MapLibre's native controls on the shell (zoom, compass, scale) take their
// surface, text and border from the shell's tokens in both schemes. Why: on
// 7 Dec 2026 the owner saw the scale's stock 2px rule glare white on the dark
// console ("hurting my eyes").

/**
 * Teach the page to turn any CSS colour (oklch, color-mix) into `rgb(r, g, b)`
 * through a canvas, so tokens and controls compare in one form.
 */
async function installRgb(page: Page): Promise<void> {
  await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    (window as unknown as { __rgb: (c: string) => string }).__rgb = (
      colour: string,
    ) => {
      if (context === null) return colour;
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = colour;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
      return `rgb(${r}, ${g}, ${b})`;
    };
  });
}

/** WCAG contrast of two `rgb(r, g, b)` strings. */
function contrast(a: string, b: string): number {
  const lum = (colour: string) => {
    const [r, g, bl] = (colour.match(/\d+/g) ?? []).map(Number).map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (bl ?? 0);
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

/** The shell's tokens as the browser resolves them (rgb strings). */
async function tokens(page: Page) {
  return page.evaluate(() => {
    const rgb = (window as unknown as { __rgb: (c: string) => string }).__rgb;
    const shell = document.querySelector('.globe-shell');
    const probe = document.createElement('span');
    shell?.append(probe);
    const read = (value: string) => {
      probe.style.color = value;
      return rgb(getComputedStyle(probe).color);
    };
    const out = {
      solid: read('var(--_solid)'),
      ink: read('var(--_ink)'),
      line: read('var(--_line)'),
    };
    probe.remove();
    return out;
  });
}

/** Computed colours of every native control the shell shows. */
async function controls(page: Page) {
  return page.evaluate(() => {
    const rgb = (window as unknown as { __rgb: (c: string) => string }).__rgb;
    const visible = (element: Element) => {
      const box = element.getBoundingClientRect();
      return box.width > 0 && box.height > 0;
    };
    const style = (element: Element) => {
      const css = getComputedStyle(element);
      return {
        background: rgb(css.backgroundColor),
        color: rgb(css.color),
        border: [
          rgb(css.borderRightColor),
          rgb(css.borderBottomColor),
          rgb(css.borderLeftColor),
        ],
        borderWidth: [
          css.borderRightWidth,
          css.borderBottomWidth,
          css.borderLeftWidth,
        ],
      };
    };
    const scale = [
      ...document.querySelectorAll('.globe-shell .maplibregl-ctrl-scale'),
    ].filter(visible);
    const groups = [
      ...document.querySelectorAll('.globe-shell .maplibregl-ctrl-group'),
    ].filter(visible);
    const buttons = groups.flatMap((group) => [
      ...group.querySelectorAll('button'),
    ]);
    const icons = buttons
      .map((button) => button.querySelector('.maplibregl-ctrl-icon'))
      .filter((icon): icon is Element => icon !== null)
      .map((icon) => getComputedStyle(icon).filter);
    return {
      scale: scale.map(style),
      groups: groups.map(style),
      buttons: buttons.map(
        (button) => getComputedStyle(button).backgroundColor,
      ),
      icons,
    };
  });
}

for (const scheme of ['dark', 'light'] as const) {
  test(`the native controls wear the tokens (${scheme})`, async ({
    page,
  }, info) => {
    await page.goto(`/shell?country=in&scheme=${scheme}&motion=reduce`);
    await page
      .locator('[data-globe-status="ready"]')
      .waitFor({ timeout: 30_000 });
    await page.locator('.maplibregl-ctrl-scale').waitFor();
    await installRgb(page);
    const token = await tokens(page);
    const seen = await controls(page);

    expect(seen.scale.length, 'a scale').toBeGreaterThan(0);
    for (const scale of seen.scale) {
      expect(scale.background).toBe(token.solid);
      expect(scale.color).toBe(token.ink);
      // The panels' hairline: 1 px in the line colour, never the ink.
      expect(scale.border).toEqual([token.line, token.line, token.line]);
      expect(scale.borderWidth).toEqual(['1px', '1px', '1px']);
      expect(contrast(scale.color, scale.background)).toBeGreaterThanOrEqual(
        4.5,
      );
    }
    // A phone pinches: no zoom buttons there.
    if (info.project.name === 'chromium-1440') {
      expect(seen.groups.length, 'zoom and compass').toBeGreaterThan(0);
      for (const group of seen.groups) {
        expect(group.background).toBe(token.solid);
        expect(group.border).toEqual([token.line, token.line, token.line]);
      }
      // The group is the solid surface; its buttons draw no fill of their own.
      for (const background of seen.buttons)
        expect(background).toBe('rgba(0, 0, 0, 0)');
      for (const filter of seen.icons)
        expect(filter).toBe(scheme === 'dark' ? 'invert(1)' : 'none');
    }
    if (scheme === 'dark') {
      // A dark host: the surface really is dark (not the light fallback).
      expect(contrast(token.solid, 'rgb(0, 0, 0)')).toBeLessThan(2);
      const all = [
        ...seen.scale.flatMap((s) => [s.background, s.color, ...s.border]),
        ...seen.groups.flatMap((g) => [g.background, ...g.border]),
        ...seen.buttons,
      ];
      expect(all).not.toContain('rgb(255, 255, 255)');
      expect(all).not.toContain('rgb(0, 0, 0)');
    }
  });
}
