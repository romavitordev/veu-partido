// A PELE ENTALHADA das aranhas da Floresta: nas artes da Aracnasita, corpo e braços são cobertos de espirais talhadas. Aqui elas saem do
// material (a malha só tem a forma), presas à posição LOCAL da peça: andam junto com a pata e não pedem textura nem triângulo.
// Cada ponto da pele segue o centro mais perto, entre pontos espalhados numa grade; em volta dele o sulco roda para fora.
const GLSL = /* glsl */ `
varying vec3 vEntP; varying vec3 vEntN;
vec3 entH(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
vec2 entalhe(vec3 p, vec3 n) { // x: a altura (0 no sulco, 1 na crista); y: quanto a espiral cabe no pixel
  vec3 b = floor(p - .5), q = vec3(0.), hc = vec3(0.); float d = 9.;
  for (int i = 0; i < 8; i++) {
    vec3 g = b + vec3(float(i & 1), float((i >> 1) & 1), float(i >> 2)), h = entH(g);
    vec3 e = p - (g + .5 + (h - .5) * .7);
    e -= n * dot(e, n) * .75; // na superfície: o centro que está por dentro da carne também vale
    float l = dot(e, e);
    if (l < d) { d = l; q = e; hc = h; }
  }
  vec3 t = normalize(cross(n, hc - .5 + vec3(.01, .02, 0.))), u = cross(n, t);
  float x = dot(q, t), y = dot(q, u), r = sqrt(x * x + y * y), v = r * 44. * (.8 + .5 * hc.y);
  float a = atan(y, x) * (hc.x > .5 ? 1. : -1.);
  float w = max(length(dFdx(p)), length(dFdy(p))) * 44.;
  return vec2(smoothstep(-.75, .55, sin(v + a)), 1. - smoothstep(1.1, 3., w));
}
`;
export function entalha(mat, { grade = 5.2, fundo = 0.36, relevo = 0.011 } = {}) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vEntP; varying vec3 vEntN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vEntP = position; vEntN = normal;');
    sh.fragmentShader = GLSL + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec2 ent = entalhe(vEntP * ${grade.toFixed(2)}, normalize(vEntN));
  diffuseColor.rgb *= mix(.86, mix(${fundo.toFixed(2)}, 1.18, ent.x), ent.y);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec3 eX = dFdx(-vViewPosition), eY = dFdy(-vViewPosition), eA = cross(eY, normal), eB = cross(normal, eX);
    float eD = dot(eX, eA); vec3 eG = sign(eD) * (dFdx(ent.x) * eA + dFdy(ent.x) * eB) * ${relevo.toFixed(4)} * ent.y;
    normal = normalize(abs(eD) * normal - eG); }`);
  };
  mat.customProgramCacheKey = () => `entalhe${grade},${fundo},${relevo}`;
  return mat;
}
