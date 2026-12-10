import { getContext, setContext } from 'svelte';
import { prettyName } from './format.ts';

/** Readable car names from the catalogue (content_cars), keyed by folder name. */
export class CarNames {
	#byModel: Map<string, string>;

	constructor(rows: [model: string, name: string][]) {
		this.#byModel = new Map(rows);
	}

	/** Catalogue name, or a name guessed from the folder when the car is not installed. */
	get(model: string | null | undefined): string {
		if (!model) return '–';
		return this.#byModel.get(model) ?? prettyName(model);
	}

	/** Whether the car has a catalogue page with details. */
	has(model: string | null | undefined): boolean {
		return !!model && this.#byModel.has(model);
	}
}

const KEY = Symbol('car-names');

export function setCarNames(names: () => CarNames) {
	setContext(KEY, names);
}

/** Returns a getter, so components see updates after navigation. */
export function getCarNames(): () => CarNames {
	return getContext<() => CarNames>(KEY);
}
