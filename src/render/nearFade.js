// O que fica colado na câmera some aos poucos (pontilhado, sem transparência): tronco, galho ou pata gigante entre a
// câmera e o jogador não tapa a cena. `de` = distância em que já não se vê nada; `ate` = onde volta a ser sólido.
const pronto = new WeakSet();
export function nearFade(mat, de = 1.6, ate = 3.4) {
  if (!mat || pronto.has(mat)) return mat;
  pronto.add(mat);
  const antes = mat.onBeforeCompile, chave = mat.customProgramCacheKey?.bind(mat);
  mat.onBeforeCompile = function (sh, r) {
    antes?.call(this, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  { vec4 nfP = vec4(gl_FragCoord.xy, 0., 0.); float nfZ = 1.0 / gl_FragCoord.w; float nfK = smoothstep(${de.toFixed(2)}, ${ate.toFixed(2)}, nfZ);
    if (nfK < 0.999 && fract(52.9829189 * fract(dot(floor(nfP.xy), vec2(0.06711056, 0.00583715)))) >= nfK) discard; }`);
  };
  mat.customProgramCacheKey = () => `${chave ? chave() : ''}|nf${de},${ate}`;
  mat.needsUpdate = true;
  return mat;
}
