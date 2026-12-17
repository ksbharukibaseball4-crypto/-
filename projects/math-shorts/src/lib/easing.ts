export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const easeOutBack = (x: number) => { const c = 1.70158, t = clamp(x) - 1; return 1 + (c + 1) * t * t * t + c * t * t; };
export const easeInOutSine = (x: number) => -(Math.cos(Math.PI * clamp(x)) - 1) / 2;
