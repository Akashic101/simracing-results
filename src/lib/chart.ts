/** One lap in the lap-time chart. */
export interface ChartLap {
	/** Identifies the driver + car the lap belongs to. */
	key: string;
	name: string;
	lap: number;
	ms: number;
	cuts: number;
}
