
import { ShapeType } from './types';

export const CANVAS_WIDTH = 1200;
export const CANVAS_HEIGHT = 600;
export const GROUND_Y = 500;

export const PHYSICS = {
  [ShapeType.CUBE]: {
    jumpForce: -14,
    gravity: 0.65,
    color: '#00ffff', // Cyan
    glow: 'rgba(0, 255, 255, 0.8)',
  },
  [ShapeType.TRIANGLE]: {
    jumpForce: -18,
    gravity: 1.1,
    color: '#ff00ff', // Magenta
    glow: 'rgba(255, 0, 255, 0.8)',
  },
  [ShapeType.SPHERE]: {
    jumpForce: -10,
    gravity: 0.5,
    color: '#ffff00', // Yellow
    glow: 'rgba(255, 255, 0, 0.8)',
  }
};

export const BASE_SPEED = 8;
export const MAX_TRAIL_LENGTH = 15;
export const SPEED_SCALING_FACTOR = 0.0001; // Speed increase per distance unit (pixel)
export const MAX_SPEED = 22;
