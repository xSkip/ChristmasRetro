import { STATIONS } from '../src/content/content';
import { initialState, reducer, type Action } from '../src/game/state';
import type { AppState } from '../src/game/types';

export const MIN = 60_000;
export const ELVES = ['Zimtzapfen', 'Glitzerbart', 'Lebkuchennase', 'Funkelmütze', 'Schneeflocke'];

/** Small driver around the pure reducer with a controllable clock. */
export class Game {
  state: AppState;
  now = 1_000_000;
  constructor(state: AppState = initialState()) {
    this.state = state;
  }
  do(...actions: Action[]) {
    for (const a of actions) this.state = reducer(this.state, a, this.now);
    return this;
  }
  wait(ms: number) {
    this.now += ms;
    return this;
  }
  get run() {
    if (!this.state.current) throw new Error('no run');
    return this.state.current;
  }
  get station() {
    return STATIONS[this.run.stationIndex];
  }
  newRun(teamName = 'Team Rudolph', elves = ELVES, isTrial = false, id = 'run-1') {
    return this.do({ type: 'NEW_RUN', id, teamName, elves, isTrial });
  }
  /** Advance with NEXT until the given station/phase is reached. */
  goTo(stationId: string, phase: string = 'briefing', guard = 200) {
    while (!(this.station.id === stationId && this.run.phase === phase)) {
      if (--guard < 0) throw new Error(`could not reach ${stationId}/${phase}`);
      this.do({ type: 'NEXT' });
    }
    return this;
  }
  check(stationId: string, ...ids: string[]) {
    for (const keystoneId of ids) this.do({ type: 'TOGGLE_KEYSTONE', stationId, keystoneId });
    return this;
  }
}
