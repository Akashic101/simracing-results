/**
 * Shape of the result files written by Assetto Corsa Server Manager
 * (`/results/download/<file>.json`). Seen with format Version 0, 5 and 7.
 * Every field is treated as possibly missing or null: older versions leave
 * arrays as null and omit weather data.
 */

export interface RawDriver {
	Guid?: string | null;
	GuidsList?: string[] | null;
	Name?: string | null;
	Nation?: string | null;
	Team?: string | null;
	ClassID?: string | null;
}

export interface RawCar {
	BallastKG?: number | null;
	CarId?: number | null;
	Driver?: RawDriver | null;
	Model?: string | null;
	Restrictor?: number | null;
	Skin?: string | null;
	ClassID?: string | null;
	MinPing?: number | null;
	MaxPing?: number | null;
}

export interface RawResult {
	BallastKG?: number | null;
	BestLap?: number | null;
	CarId?: number | null;
	CarModel?: string | null;
	DriverGuid?: string | null;
	DriverName?: string | null;
	Restrictor?: number | null;
	TotalTime?: number | null;
	NumLaps?: number | null;
	HasPenalty?: boolean | null;
	/** Nanoseconds (Go time.Duration). */
	PenaltyTime?: number | null;
	LapPenalty?: number | null;
	Disqualified?: boolean | null;
	ClassID?: string | null;
	GridPosition?: number | null;
}

export interface RawConditions {
	Ambient?: number | null;
	Road?: number | null;
	Grip?: number | null;
	WindSpeed?: number | null;
	WindDirection?: number | null;
	RainIntensity?: number | null;
	RainWetness?: number | null;
	RainWater?: number | null;
}

export interface RawLap {
	BallastKG?: number | null;
	CarId?: number | null;
	CarModel?: string | null;
	Cuts?: number | null;
	DriverGuid?: string | null;
	DriverName?: string | null;
	LapTime?: number | null;
	Restrictor?: number | null;
	Sectors?: number[] | null;
	/** Unix seconds from Version 5; a server-relative counter in Version 0. */
	Timestamp?: number | null;
	Tyre?: string | null;
	ClassID?: string | null;
	ContributedToFastestLap?: boolean | null;
	SpeedTrapHits?: unknown[] | null;
	Conditions?: RawConditions | null;
}

export interface RawVector {
	X?: number | null;
	Y?: number | null;
	Z?: number | null;
}

export interface RawEvent {
	CarId?: number | null;
	Driver?: RawDriver | null;
	ImpactSpeed?: number | null;
	OtherCarId?: number | null;
	OtherDriver?: RawDriver | null;
	RelPosition?: RawVector | null;
	Type?: string | null;
	WorldPosition?: RawVector | null;
	Timestamp?: number | null;
	AfterSessionEnd?: boolean | null;
	ReplayURL?: string | null;
}

export interface RawPenalty {
	DriverName?: string | null;
	DriverGUID?: string | null;
	CarID?: number | null;
	GivenOnLap?: number | null;
	GivenAtTime?: string | null;
	InfractionType?: number | null;
	PenaltyType?: number | null;
	BoPAmount?: number | null;
	BoPClearedInNumLaps?: number | null;
	DriveThroughNumLaps?: number | null;
	/** Nanoseconds (Go time.Duration). */
	TimePenaltyDuration?: number | null;
}

export interface RawSession {
	Version?: number | null;
	Cars?: RawCar[] | null;
	Events?: RawEvent[] | null;
	Laps?: RawLap[] | null;
	Result?: RawResult[] | null;
	Penalties?: RawPenalty[] | null;
	TrackConfig?: string | null;
	TrackName?: string | null;
	Type?: string | null;
	Date?: string | null;
	SessionFile?: string | null;
	SessionConfig?: Record<string, unknown> | null;
	ChampionshipID?: string | null;
	RaceWeekendID?: string | null;
	EventName?: string | null;
}
