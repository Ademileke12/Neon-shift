
export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAMEOVER = 'GAMEOVER',
  TRANSITION = 'TRANSITION'
}

export enum ShapeType {
  CUBE = 'CUBE',
  TRIANGLE = 'TRIANGLE',
  SPHERE = 'SPHERE'
}

export interface Vector2D {
  x: number;
  y: number;
}

export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  dy: number;
  shape: ShapeType;
  isGrounded: boolean;
  trail: Vector2D[];
  rotation: number;
}

export interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'SPIKE' | 'BLOCK' | 'MATRIX';
  targetShape?: ShapeType;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}
