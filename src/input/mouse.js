// MOUSE PRESO (câmera livre do Outro Lado): com o ponteiro travado, o navegador usa o primeiro Esc só para soltar o mouse e o
// jogo nunca recebe a tecla: era preciso apertar duas vezes para pausar. Quem solta o mouse de propósito (menu, porta,
// Símbolo) passa por soltarMouse(); qualquer outra perda da trava foi o Esc do jogador.
let nosso = false;

export function soltarMouse() {
  if (!document.pointerLockElement) return;
  nosso = true;
  document.exitPointerLock();
}

export function aoPerderMouse(fn) {
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement) return;
    const foiNosso = nosso;
    nosso = false;
    if (!foiNosso) fn();
  });
}
