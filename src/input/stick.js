// ZONA MORTA RADIAL dos analógicos: dentro dela é zero; dali para fora a força recomeça do zero (sem o salto de "parado"
// para "15% andando") e satura um pouco antes da borda, para o polegar correr sem ter que esticar até o fim.
export const STICK = { dead: 0.14, full: 0.92 };

export function stickVector(x, y, { dead, full } = STICK) {
  const mag = Math.hypot(x, y);
  if (!(mag > dead)) return [0, 0];
  const k = Math.min(1, (mag - dead) / (full - dead)) / mag;
  return [x * k, y * k];
}
