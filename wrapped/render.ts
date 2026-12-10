import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, type Browser } from 'playwright-core';
import type { Card } from './cards/cards.ts';

/** Uses the locally installed Chrome (no browser download). Set CHROME_PATH to override. */
export async function launch(): Promise<Browser> {
	const executablePath = process.env.CHROME_PATH;
	return executablePath
		? chromium.launch({ executablePath })
		: chromium.launch({ channel: 'chrome' });
}

/** Renders cards to PNGs in `dir`. The HTML is written next to them for debugging. */
export async function renderCards(browser: Browser, cards: Card[], dir: string): Promise<string[]> {
	await mkdir(dir, { recursive: true });
	// Remove images from earlier runs so a dropped or renumbered slide doesn't linger.
	for (const f of await readdir(dir)) if (/\.(png|html)$/.test(f)) await rm(join(dir, f));
	const files: string[] = [];
	for (const card of cards) {
		const page = await browser.newPage({
			viewport: { width: card.width, height: card.height },
			deviceScaleFactor: 1
		});
		const htmlFile = join(dir, `${card.slug}.html`);
		await writeFile(htmlFile, card.html);
		await page.goto(`file://${htmlFile}`, { waitUntil: 'load' });
		await page.evaluate(() => document.fonts.ready);
		await page.waitForSelector('body[data-ready="1"]');
		const png = join(dir, `${card.slug}.png`);
		await page.screenshot({ path: png, type: 'png' });
		await page.close();
		files.push(png);
	}
	return files;
}
