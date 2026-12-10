import { describe, expect, it } from 'vitest';
import {
	classifyTags,
	lastPage,
	lenientJson,
	parseCarJson,
	parseCarList,
	parseLength,
	parseSkins,
	parseTrackJson,
	parseTrackList,
	plainText
} from './content-parse.ts';

const carList = `
<a href="/cars?page=0">1</a><a href="/cars?page=13">14</a>
<div class="car-wrapper"> <div class="card"><img class="img img-fluid car-image" src="/content/cars/3dgas_ferrari360gt/skins/00_rosso_corsa/preview.jpg" alt="x">
<h3 class="mb-0">Ferrari 360 GT</h3> <span class="badge bg-mod">Mod</span>
<a class="download-car" target="_blank" href="https://www.overtake.gg/downloads/ferrari-360-gt.72293/"><i></i></a>
<span class="badge"><a class="text-black-50" href="/cars?q=%2Btags:%22race%22" >race</a></span>
<span class="badge"><a class="text-black-50" href="/cars?q=%2Btags:%22%23GT&#43;Classic%22" >#GT Classic</a></span>
</div> <a href="/car/3dgas_ferrari360gt" class="car-link"> </a> </div>
<div class="car-wrapper"> <img class="img img-fluid car-image" src="/content/cars/abarth500/skins/0_white_scorpion/preview.jpg">
<h3 class="mb-0">Abarth 500 EsseEsse</h3> <span class="badge bg-default-content">Default</span>
<a href="/car/abarth500" class="car-link"> </a> </div>`;

const trackList = `
<div class="track-wrapper"> <img class="img track-image" src="content/tracks/angleseynew/ui/angleseyclub/preview.png">
<h3 class="mb-0">Anglesey</h3> <span class="badge bg-mod">Mod</span>
<small>angleseyclub, angleseycoastal</small>
<a class="download-track" target="_blank" href="https://www.racedepartment.com/downloads/anglesey-circuit.9100/download"></a>
<a href="/track/angleseynew" class="track-link"> </a> </div>
<div class="track-wrapper"> <h3 class="mb-0">Nürburgring 2025</h3> <span class="badge bg-default-content">Default</span>
<small>&lt;default&gt;</small> <a href="/track/N%c3%bcrburgring%202025%201.0" class="track-link"></a> </div>`;

describe('list pages', () => {
	it('finds the last page', () => {
		expect(lastPage(carList)).toBe(13);
		expect(lastPage('<div></div>')).toBe(0);
	});

	it('parses cars', () => {
		const cars = parseCarList(carList);
		expect(cars).toHaveLength(2);
		expect(cars[0]).toEqual({
			model: '3dgas_ferrari360gt',
			name: 'Ferrari 360 GT',
			isMod: true,
			downloadUrl: 'https://www.overtake.gg/downloads/ferrari-360-gt.72293/',
			previewPath: '/content/cars/3dgas_ferrari360gt/skins/00_rosso_corsa/preview.jpg',
			tags: ['race', '#GT Classic']
		});
		expect(cars[1]).toMatchObject({ model: 'abarth500', isMod: false, downloadUrl: null });
	});

	it('parses tracks, including the default layout and encoded folder names', () => {
		const tracks = parseTrackList(trackList);
		expect(tracks[0]).toMatchObject({
			track: 'angleseynew',
			title: 'Anglesey',
			isMod: true,
			layouts: ['angleseyclub', 'angleseycoastal']
		});
		expect(tracks[1]).toMatchObject({
			track: 'Nürburgring 2025 1.0',
			isMod: false,
			downloadUrl: null,
			layouts: ['']
		});
	});

	it('lists skins once each', () => {
		const html = `<img src="/content/cars/abarth500/skins/pearl/preview.jpg"><img src="/content/cars/abarth500/skins/black_red/preview.jpg"><img src="/content/cars/abarth500/skins/pearl/preview.jpg">`;
		expect(parseSkins(html, 'abarth500')).toEqual(['pearl', 'black_red']);
	});
});

describe('lenientJson', () => {
	it('repairs common hand-written mistakes', () => {
		expect(lenientJson('\uFEFF{"name": "A",}')).toEqual({ name: 'A' });
		expect(lenientJson('{"description": "line one\nline two", "tags": ["a", "b",]}')).toEqual({
			description: 'line one line two',
			tags: ['a', 'b']
		});
		expect(lenientJson('null')).toBeNull();
		expect(lenientJson('{ broken')).toBeNull();
	});
});

describe('parseLength', () => {
	it.each([
		['4529 m', 4529],
		['4.182m', 4182],
		['3.809 m', 3809],
		['4.574km', 4574],
		['3,6km', 3600],
		['6.299 Km', 6299],
		['2.176 miles', 3502],
		['25809', 25809],
		[1287, 1287],
		['', null],
		['n/a', null]
	])('%s -> %s', (input, metres) => {
		expect(parseLength(input)).toBe(metres);
	});
});

describe('ui json', () => {
	it('reads car specs from strings', () => {
		const car = parseCarJson({
			brand: 'Abarth',
			class: 'Street',
			year: '2010',
			description: 'Fast.<br/><br/>Very &amp; agile.',
			tags: ['fwd', 'manual', '#small sports', 'fwd'],
			specs: {
				bhp: '160bhp',
				torque: '230Nm',
				weight: '1025kg',
				topspeed: '211km/h',
				acceleration: '7.4s 0-100',
				pwratio: '6.40kg/hp'
			}
		});
		expect(car).toMatchObject({
			brand: 'Abarth',
			class: 'street',
			year: 2010,
			description: 'Fast.\n\nVery & agile.',
			tags: ['fwd', 'manual', '#small sports'],
			bhp: 160,
			torqueNm: 230,
			weightKg: 1025,
			topSpeedKmh: 211,
			accelerationS: 7.4,
			pwRatio: 6.4
		});
		expect(parseCarJson(null).bhp).toBeNull();
		expect(parseCarJson({ class: 'Racing' }).class).toBe('race');
		expect(parseCarJson({ specs: { bhp: '--', acceleration: '--s 0-100' } })).toMatchObject({
			bhp: null,
			accelerationS: null
		});
	});

	it('reads track info', () => {
		expect(
			parseTrackJson({
				name: 'Anglesey Club',
				country: 'Great Britain',
				length: '1287',
				width: '12m',
				pitboxes: '18',
				run: 'Clockwise',
				year: '1995'
			})
		).toMatchObject({ lengthM: 1287, width: '12m', pitboxes: 18, run: 'clockwise', year: 1995 });
		expect(parseTrackJson({ run: 'Anti-Clockwise', width: 'm' })).toMatchObject({
			run: 'anticlockwise',
			width: null
		});
	});

	it('strips html from descriptions', () => {
		expect(plainText('<p>A</p><p>B<br>C</p>')).toBe('A\n\nB\nC');
	});

	it('classifies tags', () => {
		expect(classifyTags(['race', 'RWD', 'semiautomatic', '#GTC60', '#'])).toEqual({
			drivetrain: 'RWD',
			transmission: 'semiautomatic',
			series: ['#GTC60']
		});
	});
});
