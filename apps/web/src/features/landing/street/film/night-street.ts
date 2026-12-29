export interface NightStreet {
  readonly unitsPerDayUnit: number;
  readonly houseX: number;
  readonly houseY: number;
  readonly width: number;
  readonly height: number;
}

export const wideNight: NightStreet = {
  unitsPerDayUnit: 0.8,
  houseX: 678,
  houseY: 232,
  width: 1440,
  height: 560,
};
export const tallNight: NightStreet = {
  unitsPerDayUnit: 0.38,
  houseX: 176,
  houseY: 108,
  width: 390,
  height: 420,
};
