import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import { sheetParts } from '../src/utils/sheet';

describe('the phone sheet', () => {
  it('keeps the topic tabs, the day control and the legend with an area open', () => {
    // An open area adds its detail on top; the choices stay, so a topic with no
    // district numbers (Wind) never strands the visitor.
    expect(sheetParts(true)).toEqual(['detail', 'controls', 'time', 'legend']);
    expect(sheetParts(false)).toEqual(['controls', 'time', 'legend']);
  });

  it('the shell draws its sheet from sheetParts, with no state that hides the choices', () => {
    const shell = readFileSync(
      resolve(process.cwd(), 'src/components/GlobeShell.vue'),
      'utf8',
    );
    const sheet = shell.slice(
      shell.indexOf('<VMapPanel'),
      shell.indexOf('</VMapPanel>'),
    );
    expect(sheet).toContain('sheetParts(');
    // 0.3.12 hid the controls, the time bar and the legend while an area was
    // open on a phone (`!detailSheet`): the root of the stranded sheet.
    expect(sheet.match(/!detailSheet/g)).toBeNull();
  });
});
