// Sunset Cup configuration: pitch geometry, teams, formations and tuning.
export const CANVAS_W = 960;
export const CANVAS_H = 600;
export const PITCH = { x: 78, y: 56, w: 804, h: 488 };
export const GOAL = { half: 62, depth: 26 };
export const MATCH_SECONDS = 180;
export const PLAYER_R = 13;
export const BALL_R = 7;

export const TEAMS = [
  { name: 'Ember Foxes', short: 'FOX', main: '#ff6b35', dark: '#c73e0d', trim: '#ffd166', keeper: '#f2b705' },
  { name: 'Azure Waves', short: 'WAV', main: '#2aa8ff', dark: '#0f5fb8', trim: '#bfe9ff', keeper: '#7ee081' },
];

// Formation spots as fractions of the pitch (x from own goal, y across).
// Roles: GK, DF, DF, MF, FW. Home attacks right, away attacks left.
export const FORMATION = [
  { role: 'GK', x: 0.05, y: 0.50, num: 1 },
  { role: 'DF', x: 0.24, y: 0.26, num: 2 },
  { role: 'DF', x: 0.24, y: 0.74, num: 3 },
  { role: 'MF', x: 0.46, y: 0.50, num: 4 },
  { role: 'FW', x: 0.66, y: 0.50, num: 5 },
];

export const TUNING = {
  playerAccel: 1500,
  playerMax: 235,
  sprintMax: 305,
  friction: 0.86,
  ballFriction: 0.988,
  ballWallBounce: 0.62,
  passSpeed: 520,
  shotMin: 430,
  shotMax: 860,
  tackleRange: 24,
  staminaDrain: 34,
  staminaRegen: 13,
};

export function pitchPoint(fx, fy, team) {
  const x = PITCH.x + (team === 0 ? fx : 1 - fx) * PITCH.w;
  const y = PITCH.y + fy * PITCH.h;
  return { x, y };
}

export function goalCenter(team) {
  // team 0 defends the left goal, team 1 the right goal.
  return team === 0
    ? { x: PITCH.x, y: PITCH.y + PITCH.h / 2 }
    : { x: PITCH.x + PITCH.w, y: PITCH.y + PITCH.h / 2 };
}

export function attackGoal(team) {
  return goalCenter(1 - team);
}
