// The fixture must hydrate with no mismatch. It builds with
// HYDRATION_DETAILS=1 (Vue then names the mismatching node), previews the app,
// and loads the page in Chromium, light and dark. Any console message
// containing "Hydration" fails it.
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { get } from 'node:http';
import { chromium } from '@playwright/test';
import { expect, test } from 'vite-plus/test';

// vp test runs from the repo root; the happy-dom environment has no useful
// import.meta.url for a file path.
const root = `${process.cwd()}/fixture/`;
const PORT = 4388;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function ping(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const request = get(url, (response) => {
      response.resume();
      resolve((response.statusCode ?? 0) < 500);
    });
    request.on('error', () => resolve(false));
    request.setTimeout(2000, () => {
      request.destroy();
      resolve(false);
    });
  });
}

async function ready(url: string, tries = 240): Promise<void> {
  if (await ping(url)) return;
  if (tries <= 0) throw new Error(`the preview did not answer at ${url}`);
  await sleep(500);
  return ready(url, tries - 1);
}

// A machine without the browser (the CI runner, unless it installs one) skips:
// the guard enforces wherever Playwright can launch.
const hasBrowser = existsSync(chromium.executablePath());

test.skipIf(!hasBrowser)(
  'the fixture build hydrates without a mismatch',
  { timeout: 900_000 },
  async () => {
    // The library first: the fixture imports @geolith/globe from its dist.
    execFileSync('pnpm', ['build'], {
      cwd: process.cwd(),
      stdio: 'pipe',
    });
    execFileSync('sh', ['-c', 'HYDRATION_DETAILS=1 pnpm build'], {
      cwd: root,
      stdio: 'pipe',
    });
    const preview: ChildProcess = spawn(
      'sh',
      ['-c', `PORT=${PORT} pnpm preview`],
      {
        cwd: root,
        stdio: 'ignore',
        detached: true,
      },
    );
    try {
      await ready(`http://localhost:${PORT}/`);
      const browser = await chromium.launch();
      try {
        const mismatches: string[] = [];
        for (const scheme of ['light', 'dark'] as const) {
          const page = await browser.newPage({
            viewport: { width: 1440, height: 900 },
            colorScheme: scheme,
          });
          page.on('console', (message) => {
            if (/Hydration/i.test(message.text()))
              mismatches.push(`${scheme}: ${message.text()}`);
          });
          page.on('pageerror', (error) => {
            if (/Hydration/i.test(String(error)))
              mismatches.push(`${scheme}: ${String(error)}`);
          });
          await page.goto(`http://localhost:${PORT}/`, {
            waitUntil: 'load',
            timeout: 90_000,
          });
          await page.waitForTimeout(2000);
          await page.close();
        }
        expect(mismatches).toEqual([]);
      } finally {
        await browser.close();
      }
    } finally {
      if (preview.pid !== undefined) {
        try {
          process.kill(-preview.pid, 'SIGTERM');
        } catch {
          preview.kill('SIGTERM');
        }
      }
    }
  },
);
