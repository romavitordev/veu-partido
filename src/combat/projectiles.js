import { COMBAT } from '../config/combat.js';
import * as THREE from 'three';
import { tongueRoot } from './tongue.js';
import { applyHit, npcDamage } from './damage.js';
import { igniteFighter } from './burn.js';
import { beeCloud, stingSwarm } from './bees.js';
import { addFireZone } from './cristinoAbilities.js';
import { inBounds } from './positioning.js';
import { distXZ } from '../core/util.js';
import { glowMat } from '../models/rig.js';
import { knife, leoneKnife, mutilatorAxe, baluAxe, demonMace, chaosSkate, chainHatchet, maedbHatchet, ironMace, flameArrow, vigiliaArrow, huntArrow, woodBarrel, barBottle } from '../models/weapons.js';
import { khopesh, spear, doubleDagger } from '../models/ordoWeapons.js';
import { createMistZone } from './abilities.js';
import { addBloodPool } from './bloodPools.js';
import { inscribe } from './kianPowers.js';
import { TRANSTORNADOS_VISUALS } from './transtornadosPowers.js';
import { ESPIAS_VISUALS } from './espiasPowers.js';
import { COURACAS_VISUALS } from './couracasPowers.js';
import { LOCO_KICKS } from '../anim/locomotionClips.js';

// Gerencia projéteis (balas, faca arremessada, ondas de corte, ondas de impacto).
// A aparência vem de `visual` na definição do ataque; a lógica é a mesma para todos.

const VISUALS = {
  ...ESPIAS_VISUALS, // a faca no cabo da Samantha
  ...TRANSTORNADOS_VISUALS, // o arpão e a rede do Tarrafa
  ...COURACAS_VISUALS, // as hastes da coroa da Escarlata
  // Lodo da Morte (Nubi): uma massa compacta de Lodo Preto, brilho molhado, com tentáculos curtos que se mexem no voo
  lodoMass(color) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0x0a080c, emissive: 0x050406 });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), mat);
    core.scale.set(1, 0.85, 1.15);
    g.add(core);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0x5a5866, transparent: true, opacity: 0.55 }));
    shine.position.set(0.09, 0.12, 0.1);
    g.add(shine);
    const arms = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 5), mat);
      t.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.17, -0.12);
      t.rotation.set(Math.PI / 2 + Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
      arms.add(t);
    }
    g.add(arms);
    g.userData.spin = arms;
    return g;
  },
  // CARTAS DO DESTINO (Damir, cânone): a carta de baralho preta com o círculo dos Lukic dourado aceso, girando no voo
  card(color) {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    g.add(spin);
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.38, 0.012), new THREE.MeshToonMaterial({ color: 0x141216, emissive: 0x0a080c }));
    spin.add(face);
    const gold = glowMat(color, 0.95);
    for (const z of [-0.008, 0.008]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.01, 6, 20), gold);
      ring.position.z = z;
      spin.add(ring);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.22, 0.004), gold);
      bar.position.z = z;
      spin.add(bar);
    }
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    spin.add(halo);
    spin.rotation.x = -Math.PI / 2.4;
    g.userData.spin = spin;
    return g;
  },
  // Decadenza (Dante): nuvem de fumaça preta com núcleo escuro e anel cinza
  decay(color) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 }));
    g.add(core);
    const haze = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), new THREE.MeshBasicMaterial({ color: 0x3a3444, transparent: true, opacity: 0.32, depthWrite: false }));
    g.add(haze);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 6, 24), glowMat(0x9a94ae, 0.6));
    g.add(ring);
    g.userData.spin = ring;
    return g;
  },
  // Impacto Sigilar (Kian): uma ONDA DE ESCRITA — fileiras de glifos dourados num arco que avança
  scriptWave(color) {
    const g = new THREE.Group();
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const x = c.getContext('2d');
    const set = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
    x.fillStyle = '#ffe6a8'; x.font = 'bold 40px serif';
    for (let row = 0; row < 2; row++) for (let i = 0; i < 14; i++) x.fillText(set[(i * 7 + row * 3) % set.length], 8 + i * 36, 52 + row * 54);
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, color });
    const text = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.55, 24, 1, true, -1.1, 2.2), mat);
    text.rotation.x = Math.PI / 2;
    text.rotation.z = Math.PI;
    g.add(text);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 6, 24, Math.PI * 0.75), glowMat(color, 0.8));
    arc.rotation.z = Math.PI * 0.125;
    g.add(arc);
    return g;
  },
  // Invadir Mente (Guizo): a RAJADA MENTAL — o sigilo de Conhecimento (círculo, triângulo e o olho no meio) girando
  // em dourado, com um rastro de linhas geométricas
  mindSigil(color) {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 6, 28), glowMat(color, 0.95));
    spin.add(ring);
    const tri = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.02, 3, 3), glowMat(color, 0.9));
    tri.rotation.z = Math.PI / 2;
    spin.add(tri);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), glowMat(0xffffff, 0.9));
    eye.scale.set(1.4, 0.7, 0.5);
    spin.add(eye);
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.012, 4, 6), glowMat(color, 0.5));
    spin.add(outer);
    g.add(spin);
    g.userData.spin = spin;
    return g;
  },
  bullet(color) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 5), glowMat(color, 1));
    m.geometry.rotateX(Math.PI / 2);
    return m;
  },
  sniper(color) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), glowMat(color, 1));
    core.geometry.rotateX(Math.PI / 2);
    g.add(core);
    const halo = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.02, 3.2, 8), glowMat(0xff9a40, 0.35));
    halo.geometry.rotateX(Math.PI / 2);
    halo.position.z = -0.6;
    g.add(halo);
    return g;
  },
  // Kemi / Fantasma: bala de Morte — núcleo cinza-claro com uma espiral de lodo preto girando em volta
  deathSpiral(color) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.6, 6), glowMat(color, 1));
    core.geometry.rotateX(Math.PI / 2);
    g.add(core);
    const spiral = new THREE.Group();
    const dark = new THREE.MeshBasicMaterial({ color: 0x0a080c });
    for (let i = 0; i < 14; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.05 - i * 0.0022, 6, 4), dark);
      const ang = i * 0.9;
      b.position.set(Math.cos(ang) * 0.14, Math.sin(ang) * 0.14, -i * 0.12);
      spiral.add(b);
    }
    g.add(spiral);
    g.userData.spin = spiral;
    return g;
  },
  // Pistola Transtornada: bala enrolada em arame farpado
  barbed(color) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), glowMat(color, 1));
    g.add(core);
    const wire = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 4, 14), new THREE.MeshBasicMaterial({ color: 0x8a8a90 }));
    g.add(wire);
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.07, 3), new THREE.MeshBasicMaterial({ color: 0x8a8a90 }));
      const a = (i / 6) * Math.PI * 2;
      s.position.set(Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0);
      s.rotation.z = a - Math.PI / 2;
      wire.add(s);
    }
    g.userData.spin = wire;
    return g;
  },
  // a faca de arremesso da Carina com a cabeça de leão (models/weapons.js → leoneKnife)
  leoneKnife(color) {
    const g = new THREE.Group();
    const k = leoneKnife();
    k.rotation.x = Math.PI / 2;
    g.add(k);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), glowMat(color, 0.3));
    g.add(glow);
    g.userData.spin = k;
    return g;
  },
  knife(color) {
    const g = new THREE.Group();
    const k = knife();
    k.rotation.x = Math.PI / 2;
    g.add(k);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), glowMat(color, 0.35));
    g.add(glow);
    g.userData.spin = k;
    return g;
  },
  // Lança de Sangue (O Diabo): lança longa de sangue coagulado com farpas, ponta brilhando (aponta para +Z)
  bloodSpear(color) {
    const g = new THREE.Group();
    const dark = new THREE.MeshBasicMaterial({ color: 0x3a0006 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.8, 7), dark);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = -0.55;
    g.add(shaft);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.6, 6), glowMat(color, 1));
    head.rotation.x = Math.PI / 2;
    head.position.z = 0.55;
    g.add(head);
    for (let i = 0; i < 6; i++) { // farpas para trás, em espiral
      const b = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.26, 4), glowMat(color, 0.85));
      const a = i * 2.1;
      b.position.set(Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0.2 - i * 0.2);
      b.rotation.set(-Math.PI / 2 + 0.5 * Math.sin(a), 0, 0);
      b.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), a);
      g.add(b);
    }
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), glowMat(color, 0.35));
    glow.position.z = 0.45;
    g.add(glow);
    return g;
  },
  // Lâmina de Sangue (Juan): meia-lua de sangue cortada pela faca, deitada, com o fio claro na frente (aponta para +Z)
  // corte da FOICE DE OSSOS da Marionete arremessado (só quando o Dante a invoca transformado): o mesmo crescente, em osso
  boneCrescent(color) {
    const g = new THREE.Group();
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.06, 6, 28, Math.PI), glowMat(color, 0.9));
    arc.rotation.x = Math.PI / 2;
    arc.scale.set(1, 1, 0.35);
    g.add(arc);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.02, 4, 28, Math.PI), glowMat(0xf2fffa, 0.95));
    edge.rotation.x = Math.PI / 2;
    g.add(edge);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), glowMat(0x0c0a0e, 0.85));
    core.position.z = 0.6;
    g.add(core);
    return g;
  },
  bloodCrescent(color) {
    const g = new THREE.Group();
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.07, 6, 28, Math.PI), glowMat(color, 0.95));
    arc.rotation.x = Math.PI / 2; // deitada no plano do chão, a curva para a frente
    arc.scale.set(1, 1, 0.35);
    g.add(arc);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.022, 4, 28, Math.PI), glowMat(0xffd0d0, 0.9));
    edge.rotation.x = Math.PI / 2;
    g.add(edge);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), glowMat(0x5a0008, 0.8));
    core.position.z = 0.55;
    g.add(core);
    return g;
  },
  crossWave(color) {
    const g = new THREE.Group();
    for (const r of [0.75, -0.75]) {
      const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 1.8), glowMat(color, 0.95));
      blade.material.side = THREE.DoubleSide;
      blade.rotation.z = r;
      g.add(blade);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), glowMat(0xffffff, 0.7));
    g.add(core);
    return g;
  },
  // Rebirth: tiro amaldiçoado com energia vermelha
  cursedSniper(color) {
    const g = VISUALS.sniper(color);
    const aura = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), glowMat(color, 0.6));
    aura.scale.set(1, 1, 4);
    g.add(aura);
    g.userData.lightning = true;
    return g;
  },
  // Joui: sombra rasteira com espinhos escuros
  shadow() {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.7, 20), new THREE.MeshBasicMaterial({ color: 0x050307, transparent: true, opacity: 0.85, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2;
    disc.scale.set(1, 1.8, 1);
    disc.position.y = -0.12;
    g.add(disc);
    const spikeMat = new THREE.MeshBasicMaterial({ color: 0x0a0608 });
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.6, 5), spikeMat);
      s.position.set((Math.random() - 0.5) * 0.6, 0.15, (Math.random() - 0.5) * 0.6);
      s.rotation.set((Math.random() - 0.5) * 0.6, 0, (Math.random() - 0.5) * 0.6);
      g.add(s);
    }
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.72, 24), glowMat(0xd01830, 0.6));
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = -0.1;
    g.add(rim);
    return g;
  },
  // Injustiça: ponta de lâmina presa na corrente
  chainHook(color) {
    const g = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.5, 4), new THREE.MeshToonMaterial({ color: 0x5b544a, emissive: 0x3a2a08 }));
    blade.rotation.x = Math.PI / 2;
    g.add(blade);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), glowMat(color, 0.5));
    g.add(glow);
    return g;
  },
  // sem peça: o próprio efeito é o golpe (a ponta da língua esticada do Quibungo)
  none() {
    return new THREE.Group();
  },
  // Amigo Imaginário: a ponta do tentáculo — três garras negras pingando tinta
  inkClaw(color) {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0x1a100c, emissive: 0x1a0804 });
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.38, 5), mat);
      c.rotation.x = Math.PI / 2;
      c.position.set((i - 1) * 0.08, 0, 0.05);
      c.rotation.y = (i - 1) * -0.3;
      g.add(c);
    }
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), glowMat(color, 0.35)));
    return g;
  },
  // granada (Erin): corpo arredondado com faixa colorida e alavanca; gira no ar
  grenade(color) {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3a4a2a, roughness: 0.6 }));
    body.scale.set(1, 1.2, 1);
    spin.add(body);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 14), new THREE.MeshBasicMaterial({ color }));
    band.rotation.x = Math.PI / 2;
    spin.add(band);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 8), new THREE.MeshStandardMaterial({ color: 0x8a8a90, metalness: 0.7, roughness: 0.3 }));
    cap.position.y = 0.17;
    spin.add(cap);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.015), cap.material);
    lever.position.set(0.09, 0.08, 0);
    lever.rotation.z = -0.3;
    spin.add(lever);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), glowMat(0xffc040, 1));
    spark.position.y = 0.22;
    spin.add(spark);
    g.add(spin);
    g.userData.tumble = spin;
    return g;
  },
  // o BARRIL do Bran rolando no ar; ability.lit (O Inquebrável): pegando fogo
  barrel(color, ability) {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    const b = woodBarrel();
    b.rotation.z = Math.PI / 2;
    spin.add(b);
    if (ability && ability.lit) {
      // as labaredas ficam fora do giro (sempre para cima), finas para o barril de madeira continuar aparecendo
      for (let i = 0; i < 3; i++) {
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42 + (i % 2) * 0.16, 6, 1, true), glowMat(i === 1 ? 0xffa030 : color, 0.4));
        fl.position.set((i - 1) * 0.2, 0.42, 0);
        g.add(fl);
      }
    }
    g.add(spin);
    g.userData.tumble = spin;
    return g;
  },
  // um objeto do mapa arremessado (arena/fieldProps.js: caixote, pedra): o mesmo modelo que estava no chão, girando
  mapProp(color, ability) {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    spin.add(ability.model());
    g.add(spin);
    g.userData.tumble = spin;
    return g;
  },
  // a garrafa do Suvaco Seco (Ivete): a long neck girando de ponta a ponta
  bottle() {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    const b = barBottle();
    b.scale.setScalar(1.3);
    spin.add(b);
    g.add(spin);
    g.userData.tumble = spin;
    return g;
  },
  // machado do Mutilador: cabo de madeira e lâmina vermelha, girando
  axe(color) {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    // o mesmo machado da mão do Aguiar, girando em volta do meio do cabo
    const axe = mutilatorAxe();
    axe.position.y = 0.3;
    spin.add(axe);
    g.add(spin);
    g.userData.tumble = spin;
    return g;
  },
  // Skate Caótico (Xande): prancha amarela com raios verdes, girando
  // Machado em Giro (Balu): o Machado Lancinante girando de ponta a ponta (volta para a mão)
  // a maça de sangue do Machado Demônio (Balu) girando no arremesso
  demonMace() {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    const mace = demonMace();
    mace.position.y = 0.33;
    spin.add(mace);
    g.add(spin);
    g.userData.tumble = spin;
    return g;
  },
  // MAEDB: a machadinha do cinto arremessada, girando de ponta a ponta
  maedbHatchet() {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    const h = maedbHatchet();
    h.position.y = 0.14;
    h.scale.setScalar(1.25);
    spin.add(h);
    g.add(spin);
    g.userData.tumble = spin;
    return g;
  },
  // CELESTINE: a machadinha arremessada presa na corrente, girando (a corrente sai da mão — ability.chain)
  hatchet() {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    const h = chainHatchet();
    h.position.y = 0.18;
    spin.add(h);
    g.add(spin);
    g.userData.tumble = spin;
    return g;
  },
  // AMALIA: a flecha flamejante ciano
  flameArrow(color) {
    return flameArrow(color);
  },
  // LIZ: o cartucho do sinalizador, um núcleo quase branco com a chama vermelha arrastando atrás (blending normal: chão claro)
  flare(color) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff0cf })));
    [[0.13, 0.5, 0.55, color], [0.075, 0.34, 0.85, 0xffb066]].forEach(([r, len, opacity, c]) => {
      const f = new THREE.Mesh(new THREE.ConeGeometry(r, len, 9), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity, depthWrite: false }));
      f.rotation.x = -Math.PI / 2;
      f.position.z = -len / 2 + 0.03;
      g.add(f);
    });
    return g;
  },
  // GWAYNE: a flecha comum, de penas vermelhas
  arrow() {
    return huntArrow();
  },
  // GWAYNE — O MORTO QUE CAMINHA: a flecha da Vigília
  vigiliaArrow(color) {
    return vigiliaArrow(color);
  },
  // VIROTE da balestra (Beatrice): a haste curta escura, a ponta de aço e as penas claras atrás (aponta para +Z)
  // as HASTES DE METAL da Alvira (cânone: as varetas que ela crava no Damir): ferro vermelho-escuro, fino e pontudo
  metalRod(color) {
    const g = new THREE.Group();
    const iron = new THREE.MeshBasicMaterial({ color: 0x4a0a10 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.56, 6), iron);
    shaft.rotation.x = Math.PI / 2;
    g.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.09, 6), new THREE.MeshBasicMaterial({ color: 0x8a2a30 }));
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.32;
    g.add(tip);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), glowMat(color, 0.35));
    glow.rotation.x = Math.PI / 2;
    g.add(glow);
    return g;
  },
  bolt(color) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 6), new THREE.MeshBasicMaterial({ color: 0x4a3a2a }));
    shaft.rotation.x = Math.PI / 2;
    g.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 6), new THREE.MeshBasicMaterial({ color: 0xd8dce2 }));
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.19;
    g.add(tip);
    for (const r of [0, Math.PI / 2]) {
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.07), new THREE.MeshBasicMaterial({ color: 0xece8e0, side: THREE.DoubleSide }));
      fl.rotation.set(Math.PI / 2, r, 0);
      fl.position.z = -0.14;
      g.add(fl);
    }
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), glowMat(color, 0.3)));
    return g;
  },
  // ORDO CALAMITAS (v5.32.0): o KHOPESH da Cascadia girando, a LANÇA do Cornelius de ponta e a ADAGA DE PONTA DUPLA da
  // Karise girando pelas duas pontas
  khopesh() {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    const m = khopesh();
    m.position.y = 0.2;
    spin.add(m);
    g.add(spin);
    g.userData.tumble = spin;
    return g;
  },
  pilum(color) {
    const g = new THREE.Group();
    const sp = spear(color);
    sp.rotation.x = -Math.PI / 2; // a ponta (−Y) vira para a frente (+z)
    sp.position.z = -0.9;
    g.add(sp);
    return g;
  },
  doubleDagger() {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    const m = doubleDagger();
    m.position.y = 0.04;
    spin.add(m);
    g.add(spin);
    g.userData.tumble = spin;
    return g;
  },
  // GAIUS: a maça de ferro arremessada, girando
  ironMace() {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    const m = ironMace();
    m.position.y = -0.05;
    spin.add(m);
    g.add(spin);
    g.userData.tumble = spin;
    return g;
  },
  // CELESTINE — SALA DA MORTE: a CAVEIRA do jogo de Morte do Anfitrião (Calamidade ep. 6), que persegue quem está na
  // sala. Crânio de osso encarando o alvo (+z), as órbitas fundas acesas e o maxilar batendo
  deathSkull() {
    const g = new THREE.Group();
    const bone = new THREE.MeshToonMaterial({ color: 0xd8d0bc });
    const dark = new THREE.MeshBasicMaterial({ color: 0x0a0808 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), bone);
    head.scale.set(0.95, 1, 1.05);
    g.add(head);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), bone); // a parte da frente, mais estreita
    face.position.set(0, -0.12, 0.13);
    face.scale.set(1, 0.9, 0.9);
    g.add(face);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), dark);
      eye.position.set(0.1 * s, 0.0, 0.25);
      g.add(eye);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), glowMat(0x9ad8ff, 0.95));
      glow.position.set(0.1 * s, 0.0, 0.3);
      g.add(glow);
    }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 3), dark);
    nose.position.set(0, -0.11, 0.33);
    nose.rotation.x = Math.PI;
    g.add(nose);
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.2, 0.05);
    const jm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.24), bone);
    jm.position.set(0, -0.04, 0.1);
    jaw.add(jm);
    for (let i = 0; i < 6; i++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.045, 0.02), bone);
      tooth.position.set(-0.075 + i * 0.03, 0.0, 0.22);
      jaw.add(tooth);
    }
    g.add(jaw);
    const t0 = Math.random() * 10;
    jm.onBeforeRender = () => { jaw.rotation.x = 0.15 + 0.15 * Math.sin(performance.now() / 90 + t0); }; // bate os dentes
    return g;
  },
  baluAxe() {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    const axe = baluAxe();
    axe.position.y = 0.33; // gira em volta do meio do cabo
    spin.add(axe);
    g.add(spin);
    g.userData.tumble = spin;
    return g;
  },
  skate(color, ability = {}, owner = null) {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    // o Skate Caótico do modelo atual (o mesmo da mão do Xande): clona a peça da mão do dono ou instancia chaosSkate()
    const prop = owner && owner.rig && owner.rig.props && owner.rig.props.skate;
    const model = prop ? prop.clone(true) : chaosSkate();
    model.visible = true;
    // deitado: a lixa para cima, as rodas para baixo e o comprimento na direção do voo, girando em volta do meio
    model.rotation.set(0, Math.PI / 2, Math.PI / 2, 'YXZ');
    model.position.set(0, 0, 0.3);
    spin.add(model);
    const glowB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.01, 0.7), glowMat(0x5aff6a, 0.35));
    glowB.position.y = -0.03;
    spin.add(glowB);
    g.add(spin);
    g.userData.spinY = spin;
    return g;
  },
  // Rajada Caótica (Labirinto): esfera de energia com coroa de faíscas
  // Disparo do Caos do Anfitrião: a cor diz o efeito; color2 = segunda cor (combinação) no anel. O PRETO tem miolo
  // escuro (sem brilho aditivo) com o anel roxo.
  chaos(color, a = {}) {
    const g = new THREE.Group();
    const dark = color < 0x303030;
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), dark ? new THREE.MeshBasicMaterial({ color: 0x050008 }) : glowMat(0xffffff, 0.9)));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), dark ? new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false }) : glowMat(color, 0.45)));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.03, 4, 16), glowMat(a.color2 ?? color, 0.9));
    g.add(ring);
    g.userData.spin = ring;
    return g;
  },
  // chumbo de escopeta: pontinho brilhante
  // PEDRAS DO DRUIDA (Mael, A Vigília): as três pedras do suspensório (verde, roxa e vermelha) acesas de Energia,
  // girando no voo com um halo da própria cor
  // o POTE DE ABELHAS da Eileen (cânone: Arremessar Abelhas): o vidro com a tampa de pano, as abelhas zunindo dentro
  beeJar(color, ability) {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.22, 10), new THREE.MeshStandardMaterial({ color: 0xc8d8c0, transparent: true, opacity: 0.45, roughness: 0.2 }));
    spin.add(glass);
    const honey = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.09, 0.08, 10), new THREE.MeshToonMaterial({ color: 0xd89a2a }));
    honey.position.y = -0.06;
    spin.add(honey);
    const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.12, 0.05, 10), new THREE.MeshToonMaterial({ color: 0xe8dcc0 }));
    cloth.position.y = 0.13;
    spin.add(cloth);
    for (let i = 0; i < 5; i++) {
      const bee = new THREE.Mesh(new THREE.SphereGeometry(0.022, 5, 4), glowMat(i % 2 ? color : 0x2a2010, 1));
      bee.position.set(Math.cos(i * 1.3) * 0.05, -0.02 + (i % 3) * 0.04, Math.sin(i * 1.3) * 0.05);
      spin.add(bee);
    }
    if (ability && ability.big) spin.scale.setScalar(1.25); // o pote maior da fantasia do Samhain
    g.add(spin);
    if (ability && ability.lit) {
      // o POTE PEGANDO FOGO (a fantasia): o pano da tampa em chamas, as labaredas fora do giro (sempre para cima)
      for (let i = 0; i < 3; i++) {
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3 + (i % 2) * 0.12, 6, 1, true), glowMat(i === 1 ? 0xffa030 : 0xff6a1a, 0.45));
        fl.position.set((i - 1) * 0.07, 0.3, 0);
        g.add(fl);
      }
    }
    g.userData.tumble = spin;
    return g;
  },
  // a PEDRA DA FUNDA da Eileen: o seixo de rio girando
  slingStone(color) {
    const g = new THREE.Group();
    const spin = new THREE.Group();
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshToonMaterial({ color }));
    s.scale.set(1.2, 0.85, 1);
    spin.add(s);
    g.add(spin);
    g.userData.tumble = spin;
    return g;
  },
  druidStone(color, ability) {
    const cs = ability && ability.colors;
    if (cs && cs.length) color = cs[(VISUALS.druidStone.n = ((VISUALS.druidStone.n || 0) + 1) % cs.length)];
    const g = new THREE.Group();
    const spin = new THREE.Group();
    const stone = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshToonMaterial({ color, emissive: color, emissiveIntensity: 0.6 }));
    stone.scale.set(1, 0.8, 1.1);
    spin.add(stone);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), glowMat(color, 0.35));
    spin.add(halo);
    g.add(spin);
    g.userData.tumble = spin;
    return g;
  },
  pellet(color) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 4), glowMat(color, 1));
    return m;
  },
  // a LUZ PARANORMAL da Mia: o feixe verde do Cristal (o núcleo claro, o halo e o cone de luz para trás)
  paranormalLight(color) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), glowMat(0xe8ffe8, 0.95));
    g.add(core);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), glowMat(color, 0.4));
    g.add(halo);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.1, 12, 1, true), glowMat(color, 0.28));
    beam.geometry.rotateX(-Math.PI / 2);
    beam.position.z = -0.55;
    g.add(beam);
    g.userData.pulse = [halo];
    return g;
  },
  shockwave(color) {
    const g = new THREE.Group();
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 6, 20, Math.PI), glowMat(color, 0.9));
    arc.rotation.set(0, 0, 0);
    g.add(arc);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 6, 16, Math.PI), glowMat(0xffffff, 0.8));
    g.add(inner);
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), glowMat(color, 0.5));
    fist.position.y = 0.3;
    g.add(fist);
    g.userData.pulse = [arc, inner];
    return g;
  },
};

// a altura do peito do alvo do arco: nem todo NPC tem chestPos (mobs, baús que quebram). Sem isto o arremesso quebrava no
// meio e deixava uma pedra parada no ar a cada clique (dono, 2026-12-22: "a pedra se multiplica no ar")
const chestY = (o) => (o.chestPos ? o.chestPos().y : (o.pos.y || 0) + 1);

export class Projectiles {
  // o modelo de um projétil avulso (cenas que montam o próprio voo, como a Vigília em equipe)
  visual(name, color, ability) {
    return projectileVisual(name, color, ability);
  }

  constructor(world) {
    this.world = world;
    this.list = [];
  }

  spawn(owner, ability, origin, dir) {
    // limite de disparos simultâneos: o mais antigo some quando passa do limite
    const vid = ability.volley ?? (owner.volleySeq = (owner.volleySeq || 0) + 1);
    const mine = [...new Set(this.list.filter((q) => q.owner === owner).map((q) => q.volley))];
    if (!mine.includes(vid) && mine.length >= COMBAT.maxVolleys) {
      const oldest = mine[0];
      for (const q of this.list.filter((x) => x.owner === owner && x.volley === oldest)) this.remove(q, true);
    }
    const mesh = (VISUALS[ability.visual] || VISUALS.bullet)(ability.color ?? 0xffffff, ability, owner);
    mesh.position.copy(origin);
    mesh.lookAt(origin.clone().add(dir));
    this.world.scene.add(mesh);
    // o corpo de quem dispara sente o coice (mais forte no tiro de precisão)
    if (owner && owner.anim && owner.anim.kick) owner.anim.kick(LOCO_KICKS.recoil, 0.18, /sniper/i.test(ability.visual || '') ? 1.3 : 0.7);
    const p = {
      owner, ability, mesh, volley: vid,
      pos: origin.clone(),
      dir: dir.clone().normalize(),
      traveled: 0,
      age: 0,
    };
    // arco (granada / machado arremessado): sai para cima e cai no alvo com gravidade
    if (ability.gravity) {
      // o alvo do arco: o que veio pedido (lobTarget), senão quem está na MIRA da câmera, senão o adversário VISÍVEL.
      // No Outro Lado o "adversário" é o dono escondido das criaturas, fora do mapa: mirar nele mandava o barril para
      // longe (dono, 2026-12-14: "os objetos arremessados estão indo pra longe")
      let opp = ability.lobTarget || (owner && owner.aimYaw != null && owner.aimTarget ? owner.aimTarget(ability.range) : null);
      if (!opp) {
        const o = this.world.opponentOf(owner);
        if (o && o.visible !== false && !o.lurking && o.state !== 'ko' && Math.hypot(o.pos.x - origin.x, o.pos.z - origin.z) <= ability.range) opp = o;
      }
      const flat = dir.clone().setY(0).normalize();
      let dist = ability.range * 0.5;
      let dy = 0;
      if (opp) {
        dist = Math.min(ability.range, Math.hypot(opp.pos.x - origin.x, opp.pos.z - origin.z));
        dy = (ability.lobTo === 'feet' ? opp.pos.y + 0.15 : chestY(opp)) - origin.y; // (campo com morros: os pés de verdade)
      }
      const t = Math.max(0.25, dist / ability.speed);
      p.vel = flat.multiplyScalar(dist / t);
      p.vel.y = (dy + 0.5 * ability.gravity * t * t) / t;
    }
    // corrente ligando a mão ao projétil (Injustiça)
    if (ability.chain) {
      const hand = ability.origin === 'back' ? owner.rig.sockets.back : owner.rig.sockets.handR; // a língua das costas do Quibungo
      // hideProp: a corda É a peça do modelo esticada (a língua das costas do Quibungo): a enrolada some e a mesma
      // língua (o material dela, saindo da raiz dela) estica até o projétil
      const root = ability.hideProp ? tongueRoot(owner.rig, ability.hideProp) : null;
      if (root) {
        p.chainFx = this.world.fx.fleshTongue(root, () => p.pos.clone(), { material: root.material, radius: ability.ropeThick ?? 0.09 });
        const fx = p.chainFx;
        const stop = fx.stop;
        owner.rig.showProp(ability.hideProp, false);
        fx.stop = () => { stop(); if (owner.rig) owner.rig.showProp(ability.hideProp, true); };
      } else {
        p.chainFx = this.world.fx.chain(() => hand.getWorldPosition(new THREE.Vector3()), () => p.pos.clone(), { links: 30, sag: 0.1, rope: !!ability.rope, ...(ability.ropeColor ? { color: ability.ropeColor, glow: 0x0a0402, thick: ability.ropeThick } : {}) });
      }
    }
    this.list.push(p);
  }

  // `onHit` num NPC (Assombração, Zumbi, fera...): dono, 2026-11-21 — "o machado com corda do aguiar nao está puxando
  // as assombrações pra perto". Os NPCs não têm o pullTo do lutador: o World (n.pull) os arrasta até a frente de quem
  // puxou e os deixa parados um instante (stunT), para combar. Chefes e bichos grandes não se movem (o puxão só prende).
  applyOnHitNpc(p, npc) {
    const a = p.ability;
    const w = this.world;
    const pull = a.onHit && a.onHit.pull;
    if (!pull || !npc.alive || !npc.pos || npc.isCloset) return;
    const o = p.owner;
    const heavy = (npc.radius ?? 0.5) >= 0.9 || (npc.maxHp ?? npc.hp ?? 0) >= 800;
    const F = new THREE.Vector3().subVectors(npc.pos, o.pos).setY(0);
    if (F.lengthSq() < 1e-6) F.set(Math.sin(o.yaw), 0, Math.cos(o.yaw));
    F.normalize();
    const d = (pull.distance ?? 1.6) + (npc.radius ?? 0.5);
    const to = new THREE.Vector3(o.pos.x + F.x * d, npc.pos.y || 0, o.pos.z + F.z * d);
    const time = pull.time ?? 0.3;
    if (!heavy && distXZ(npc.pos, to) > 0.2) npc.pull = { from: npc.pos.clone(), to, t: 0, time, after: pull.after ?? 0.6 };
    else npc.stunT = Math.max(npc.stunT || 0, (pull.after ?? 0.6) * 0.5);
    if (o.anim) o.anim.play(pull.anim || 'chain_pull', { restart: true, duration: 0.4 });
    w.audio.play(pull.sound || 'chainPull');
    if (p.chainFx) {
      const fx = p.chainFx;
      const hand = a.origin === 'back' ? o.rig.sockets.back : o.rig.sockets.handR;
      const chest = () => new THREE.Vector3(npc.pos.x, (npc.pos.y || 0) + (npc.height ?? 1.8) * 0.55, npc.pos.z);
      fx.toFn = chest;
      fx.fromFn = () => hand.getWorldPosition(new THREE.Vector3());
      w.after(time + 0.08, () => fx.stop());
      p.chainFx = null;
    }
  }

  // Efeitos extras ao acertar, definidos em `onHit` do ataque
  applyOnHit(p, target) {
    const a = p.ability;
    const w = this.world;
    if (!a.onHit || target.state === 'ko') return;
    if (a.onHit.pull) {
      // LANÇAR → PRENDER → PUXAR → COMBAR
      const o = p.owner;
      const F = new THREE.Vector3().subVectors(target.pos, o.pos).setY(0).normalize();
      const to = new THREE.Vector3(o.pos.x + F.x * (a.onHit.pull.distance ?? 1.6), target.pos.y, o.pos.z + F.z * (a.onHit.pull.distance ?? 1.6));
      target.pullTo(to, { time: a.onHit.pull.time ?? 0.3, after: a.onHit.pull.after ?? 0.6 });
      o.anim.play(a.onHit.pull.anim || 'chain_pull', { restart: true, duration: 0.4 });
      w.audio.play(a.onHit.pull.sound || 'chainPull');
      if (p.chainFx) {
        const fx = p.chainFx;
        const hand = a.origin === 'back' ? o.rig.sockets.back : o.rig.sockets.handR; // a língua continua saindo das costas
        fx.toFn = () => target.chestPos();
        fx.fromFn = () => hand.getWorldPosition(new THREE.Vector3());
        w.after((a.onHit.pull.time ?? 0.3) + 0.08, () => fx.stop());
        p.chainFx = null;
      }
      w.onPull && w.onPull(o, target);
      // atrair → posicionar → atacar (Emissor do Arnaldo): quando o alvo chega, a espada já sai em estocada
      const follow = a.onHit.pull.follow;
      if (follow) {
        w.after((a.onHit.pull.time ?? 0.3) + 0.02, () => {
          if (o.state !== 'ranged' && o.state !== 'idle') return;
          if (o.seq && o.seq.cancel) o.seq.cancel();
          o.seq = null;
          o.setState('idle');
          o.startStrike(follow);
          w.cameraRig.shake(0.12, 0.12);
        });
      }
    }
    if (a.onHit.stun) target.stun(a.onHit.stun, a.onHit.stunAnim || 'stagger');
    // aviso na tela de quem leva (ex.: Invadir Mente do Guizo: "OS CINCO! OS CINCO!" na cabeça do alvo)
    if (a.onHit.label) target.notify(a.onHit.label, true);
    if (a.onHit.script) inscribe(w, p.owner, target, a.onHit.script); // Impacto Sigilar (Kian): marcas da Escrita
    if (a.onHit.distort) w.fx.distort(target.chestPos(), { color: a.color, radius: 1.4, life: 0.3 });
    if (a.onHit.impale) {
      // empalado: a lança atravessa e prende os pés no chão por um instante
      const old = target.findBuff('impaled');
      if (old) old.time = a.onHit.impale.time;
      else target.addBuff({ type: 'impaled', name: 'EMPALADO', time: a.onHit.impale.time, duration: a.onHit.impale.time, speedMult: a.onHit.impale.mult ?? 0.1 });
      w.fx.burst(target.chestPos(), { count: 22, color: a.color ?? 0xc01020, speed: 4, life: 0.5, size: 0.18, gravity: 8 });
    }
    if (a.onHit.bleed) target.applyBleed(a.onHit.bleed, p.owner); // ex.: decadência da Decadenza
    // o Lodo que tira SANIDADE (o Manancial que fica longe, do Ferreiro)
    if (a.onHit.drainSanity && target.drainEnergy) {
      const lost = target.drainEnergy(a.onHit.drainSanity);
      if (lost > 0) {
        target.notify(`−${Math.round(lost)} SANIDADE`, true);
        w.fx.burst(target.chestPos(), { count: 14, color: 0x2a2632, kind: 'smoke', speed: 1.4, up: 0.8, life: 0.6, size: 0.35 });
      }
    }
    if (a.onHit.slow) {
      // ex.: arame farpado da Pistola Transtornada
      const old = target.findBuff(a.onHit.slow.type || 'projSlow');
      if (old) old.time = a.onHit.slow.time;
      else target.addBuff({ type: a.onHit.slow.type || 'projSlow', name: a.onHit.slow.name || 'LENTO', time: a.onHit.slow.time, duration: a.onHit.slow.time, speedMult: a.onHit.slow.mult });
    }
  }

  update(dt) {
    const w = this.world;
    const au = w.audio;
    const prevEmitter = au && au.emitter;
    try {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      if (au) au.emitter = p.pos; // SOM 3D: o estouro/impacto sai de onde o projétil está
      const a = p.ability;
      p.age += dt;
      // zonas paranormais do adversário (névoa) desaceleram ou engolem projéteis
      let speed = a.speed;
      for (const z of w.zones) {
        if (z.owner === p.owner || !w.inZone(z, p.pos)) continue;
        if (z.eatsProjectiles) {
          w.fx.burst(p.pos, { count: 12, color: 0x7a4ab8, kind: 'smoke', speed: 1.5, life: 0.6, size: 0.6 });
          p.traveled = a.range;
        }
        if (z.projectileSlow) speed *= 1 - z.projectileSlow;
      }
      // bumerangue (Skate Caótico): vai até a metade do alcance e volta para a mão de quem jogou
      if (a.boomerang) {
        if (!p.back && p.traveled >= a.range * 0.5) p.back = true;
        if (p.back) {
          const home = p.owner.chestPos();
          const to = home.clone().sub(p.pos);
          if (to.length() < 0.9 || p.age > 3) {
            this.giveBack(p);
            w.scene.remove(p.mesh);
            p.mesh.traverse((o) => { if (o.material) o.material.dispose(); });
            this.list.splice(i, 1);
            continue;
          }
          p.dir.lerp(to.normalize(), Math.min(1, dt * 10)).normalize();
          p.traveled = 0; // não "acaba o alcance" na volta
        }
        if (p.mesh.userData.spinY) p.mesh.userData.spinY.rotation.y += dt * 18;
      }
      if (a.visual === 'chaos' && Math.random() < 0.7) w.fx.lightning(p.pos, p.pos.clone().add(new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(1.4)), { color: a.color2 && (Math.random() < 0.5 || a.color < 0x303030) ? a.color2 : a.color, life: 0.08 });
      // BALA CURVA (Disparo Espiral da Fantasma — cânone: "nega toda cobertura que não seja completa"): com o alvo à
      // vista, vai direto nele; com parede/obstáculo no meio, calcula uma rota pelo mapa (refeita a cada 0,25 s) e segue
      // o ponto mais distante dela que já está à vista — passa por qualquer brecha (porta, vão, janela) e acerta. Só a
      // cobertura COMPLETA (sem rota) para a bala. É quase certeira, mas dá para ESQUIVAR: esquivando com ela perto,
      // a bala perde o alvo e segue reto.
      if (a.curve) {
        const tg = w.opponentOf(p.owner);
        if (tg && !p.lost && tg.state === 'dodge' && tg.pos.distanceTo(p.pos) < 7) p.lost = true;
        const alive = tg && tg.state !== 'ko' && tg.visible && !p.lost && !(tg.untrackable && tg.untrackable(p.owner));
        let goal = null;
        if (alive) {
          const aim = tg.chestPos();
          if (this.clearLine(p.pos, aim, a.radius * 0.5)) {
            goal = aim;
            p.path = null;
          } else {
            p.replan = (p.replan || 0) - dt;
            if (!p.path || p.replan <= 0) {
              p.path = this.planPath(p.pos, aim, a.radius);
              p.replan = 0.25;
            }
            if (p.path) {
              // descarta os pontos já alcançados e mira no mais distante que já está à vista
              while (p.path.length > 1 && p.path[0].distanceTo(p.pos) < 0.5) p.path.shift();
              for (let k = Math.min(p.path.length - 1, 24); k >= 0; k--) {
                if (p.path[k].distanceTo(p.pos) > 0.3 && this.clearLine(p.pos, p.path[k], a.radius * 0.5)) { goal = p.path[k]; break; }
              }
            }
          }
        }
        if (goal) {
          const to = goal.clone().sub(p.pos);
          const dist = tg ? tg.pos.distanceTo(p.pos) : 20;
          const want = to.normalize();
          // seguindo a rota (contornando cobertura) ou já perto do alvo, a curva é fechada na hora (quase certeira);
          // de longe e à vista, curva forte mas suave
          if (p.path || dist < 14) p.dir.copy(want);
          else {
            const turn = a.homing * (1 + 2.5 * Math.max(0, 1 - dist / 14));
            const ang = p.dir.angleTo(want);
            if (ang > 1e-3) p.dir.lerp(want, Math.min(1, (turn * dt) / ang)).normalize();
          }
        }
        if (p.mesh) p.mesh.lookAt(p.pos.clone().add(p.dir));
      }
      // projétil que procura o alvo (ex.: Corrente de Captura): gira devagar na direção dele
      if (a.homing && !a.curve) {
        const tg = w.opponentOf(p.owner);
        if (tg && tg.state !== 'ko' && tg.visible && !(tg.untrackable && tg.untrackable(p.owner))) {
          const want = tg.chestPos().sub(p.pos).normalize();
          const ang = p.dir.angleTo(want);
          if (ang > 1e-3) p.dir.lerp(want, Math.min(1, (a.homing * dt) / ang)).normalize();
          if (p.mesh) p.mesh.lookAt(p.pos.clone().add(p.dir));
        }
      }
      // projétil em arco: integra a velocidade com gravidade; explode no chão
      if (p.vel) {
        const prev = p.pos.clone();
        p.vel.y -= a.gravity * dt;
        p.pos.addScaledVector(p.vel, dt);
        p.traveled += p.vel.length() * dt;
        if (p.mesh.userData.tumble) p.mesh.userData.tumble.rotation.x += dt * (a.visual === 'axe' ? 22 : 9);
        p.mesh.position.copy(p.pos);
        let dead = false;
        const target = w.opponentOf(p.owner);
        if (a.trail) w.fx.burst(p.pos, { count: 1, color: a.trail, kind: 'smoke', speed: 0.2, life: 0.4, size: 0.25 });
        // os mobs do Outro Lado (o arco só via o adversário: a pedra e o machado atravessavam as criaturas)
        const npc = w.npcs.find((n) => n.alive && n.owner !== p.owner && n.hitTest && n.hitTest(p.pos, a.radius));
        if (npc) {
          if (a.explode) this.explode(p);
          else {
            const nd = npcDamage(p.owner, a.damage, a.kind || 'ranged');
            npc.hitBy(p.owner, nd, { kind: 'ranged', element: a.element, fire: !!a.burn });
            if (p.owner && p.owner.pveMods && p.owner.pveMods.onNpcHit) p.owner.pveMods.onNpcHit(npc, nd, a.kind || 'ranged');
            w.fx.impact(p.pos.clone(), a.color ?? 0xffffff, a.impactScale || 1);
            if (a.hitSound) w.audio.play(a.hitSound, { volume: 0.8 });
            this.applyOnHitNpc(p, npc);
          }
          dead = true;
        } else if (target && target.state !== 'ko' && !target.isInvulnerable() && target.hitTestPoint(p.pos, a.radius)) {
          if (a.explode) this.explode(p);
          else {
            const res = applyHit(w, p.owner, target, {
              damage: a.damage, kind: a.kind || 'ranged', knockback: a.knockback, hitstun: a.hitstun, launch: !!a.launch, lowLaunch: !!a.launch,
              element: a.element, dir: p.vel.clone().setY(0).normalize(), color: a.color, sound: a.hitSound, scale: a.impactScale || 1, pos: p.pos.clone(),
              reaction: !(a.onHit && a.onHit.pull),
            });
            if (typeof res === 'number' && res >= 0) this.applyOnHit(p, target);
          }
          dead = true;
        } else if (p.pos.y <= this.floorAt(p.pos) + 0.12 || this.wall(p.pos, a.radius * 0.5) || p.age > 4) {
          p.pos.copy(prev).setY(Math.max(this.floorAt(prev) + 0.12, prev.y));
          if (a.explode) this.explode(p);
          else w.fx.burst(p.pos, { count: 8, color: a.color, speed: 2, life: 0.3, size: 0.25 });
          dead = true;
        }
        if (dead) {
          if (p.chainFx) p.chainFx.stop();
          w.scene.remove(p.mesh);
          p.mesh.traverse((o) => { if (o.material) o.material.dispose(); });
          this.giveBack(p);
          this.list.splice(i, 1);
        }
        continue;
      }
      const stepLen = speed * dt;
      const steps = Math.max(1, Math.ceil(stepLen / 0.25));
      let dead = false;
      for (let s = 0; s < steps && !dead; s++) {
        const d = stepLen / steps;
        p.pos.addScaledVector(p.dir, d);
        p.traveled += d;
        // a.grow: a nuvem abre conforme anda (Decadenza: as cinzas sopradas se espalham) — raio × (1 + grow × fração)
        p.r = a.radius * (1 + (a.grow || 0) * Math.min(1, p.traveled / a.range));
        if (a.visual === 'shockwave') p.pos.y = 0.55; // a onda corre pelo chão
        if (a.visual === 'shadow') p.pos.y = 0.12;
        const npc = w.npcs.find((n) => n.alive && n.owner !== p.owner && n.hitTest(p.pos, p.r ?? a.radius));
        if (npc) {
          const nd = npcDamage(p.owner, a.damage, a.kind || 'ranged');
          npc.hitBy(p.owner, nd, { kind: 'ranged', element: a.element, fire: !!a.burn });
          if (p.owner && p.owner.pveMods && p.owner.pveMods.onNpcHit) p.owner.pveMods.onNpcHit(npc, nd, a.kind || 'ranged'); // Ricochete (v6.2.0)
          w.fx.impact(p.pos.clone(), a.color ?? 0xffffff, 0.8);
          this.applyOnHitNpc(p, npc);
          dead = true;
          break;
        }
        const target = w.opponentOf(p.owner);
        // a.longRange (Amalia — Longa-Distância): depois de `from` m de voo, a flecha atravessa a esquiva e a defesa
        const far = !!a.longRange && p.traveled >= a.longRange.from;
        if (!p.hitOnce && target && target.state !== 'ko' && (far || !target.isInvulnerable()) && target.hitTestPoint(p.pos, p.r ?? a.radius)) {
          // Sniper da Morte: quem já está morrendo (pouca vida) leva o tiro inteiro da espiral
          const exec = a.execute && target.health / target.maxHealth <= a.execute.below ? a.execute.mult : 1;
          if (exec > 1) target.notify('ESPIRAL DA MORTE', true);
          const res = applyHit(w, p.owner, target, {
            damage: Math.round(a.damage * exec), kind: a.kind || 'ranged', knockback: a.knockback, hitstun: a.hitstun,
            unblockable: !!a.unblockable || far, ignoreInvuln: far, guardCrush: a.guardCrush, element: a.element,
            dir: p.dir, color: a.color, sound: a.hitSound, scale: a.impactScale || 1, pos: p.pos.clone(),
            reaction: !(a.onHit && a.onHit.pull),
            ballistic: a.visual === 'bullet' || a.visual === 'sniper' || a.visual === 'pellet', // bala comum (o Corpo Fechado do Carniçal lê)
            sniper: a.visual === 'sniper', // tiro de sniper (o PONTO FRACO da Perita só é gasto por ele)
          });
          if (far && typeof res === 'number') p.owner.notify && p.owner.notify('LONGA-DISTÂNCIA', true);
          if (typeof res === 'number' && res >= 0) {
            this.applyOnHit(p, target);
            if (a.hitFn && target.state !== 'ko') a.hitFn(w, p.owner, target, p); // efeito da cor do Disparo do Caos
            if (a.burn && target.state !== 'ko') igniteFighter(w, p.owner, target, a.burn); // Flechas Flamejantes (Gwayne): o alvo fica QUEIMANDO
          }
          if (a.pool) addBloodPool(w, p.owner, target.pos.x, target.pos.z, a.pool);
          if (a.boomerang && !p.back) { p.back = true; p.hitOnce = true; break; }
          if (a.cursed) {
            for (let k = 0; k < 4; k++) w.fx.lightning(p.pos, p.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3)), { color: a.color, life: 0.2 });
            w.fx.burst(p.pos, { count: 30, color: a.color, speed: 8, life: 0.5, size: 0.3 });
          }
          dead = true;
          break;
        }
        if (this.wall(p.pos, a.radius * 0.5)) {
          w.fx.impact(p.pos, a.color, 0.6);
          if (a.stick) this.stick(p);
          if (a.pool) this.poolBelow(p);
          if (a.rerollAbility) this.rerollMiss(p.owner, a.rerollAbility);
          dead = true;
          break;
        }
        if (p.traveled >= a.range && !a.boomerang) {
          w.fx.burst(p.pos, { count: 8, color: a.color, speed: 2, life: 0.3, size: 0.25 });
          if (a.expireFn) a.expireFn(w, p); // ex.: o tiro PRETO "falha" e volta de outra direção
          if (a.rerollAbility) this.rerollMiss(p.owner, a.rerollAbility);
          if (a.pool) this.poolBelow(p);
          dead = true;
        }
      }
      p.mesh.position.copy(p.pos);
      if (a.grow && p.r) p.mesh.scale.setScalar(p.r / a.radius);
      if (a.spiral) {
        // balas curvas puxadas pelas faixas: a bala desenha uma espiral em volta da linha de tiro
        const side = new THREE.Vector3().crossVectors(p.dir, new THREE.Vector3(0, 1, 0));
        if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
        side.normalize();
        const up = new THREE.Vector3().crossVectors(side, p.dir);
        const ang = p.age * (a.spiralFreq || 26);
        const amp = a.spiral * Math.min(1, p.age * 6);
        p.mesh.position.addScaledVector(side, Math.cos(ang) * amp).addScaledVector(up, Math.sin(ang) * amp);
      }
      if (p.mesh.userData.spin) p.mesh.userData.spin.rotation.z += dt * 30;
      if (p.mesh.userData.pulse) {
        const s = 1 + Math.sin(p.age * 30) * 0.12 + p.age * 0.6;
        p.mesh.scale.setScalar(s);
      }
      // rastro
      if (a.visual === 'sniper') w.fx.burst(p.pos, { count: 2, color: 0xffd090, speed: 0.3, life: 0.5, size: 0.25, kind: 'smoke' });
      if (a.visual === 'deathSpiral') {
        w.fx.burst(p.mesh.position, { count: 2, color: 0x0a080c, kind: 'smoke', speed: 0.3, life: 0.6, size: 0.3 });
        if (a.drip && Math.random() < 0.5) w.fx.burst(p.mesh.position, { count: 1, color: 0x050406, speed: 0.2, life: 0.6, size: 0.1, gravity: 9 }); // lodo pingando
      }
      if (a.visual === 'crossWave') w.fx.burst(p.pos, { count: 2, color: a.color, speed: 1, life: 0.3, size: 0.3 });
      if (a.visual === 'bloodCrescent' || a.visual === 'bloodSpear') w.fx.burst(p.pos, { count: 1, color: 0xa01018, speed: 0.4, life: 0.5, size: 0.1, gravity: 9 }); // pinga sangue no caminho
      if (a.visual === 'shockwave') {
        w.fx.burst(p.pos.clone().setY(0.1), { count: 3, color: a.color, speed: 2, life: 0.4, size: 0.35, up: 0.8 });
        if (Math.random() < 0.25) w.fx.ring(p.pos.clone().setY(0.08), { color: a.color, radius: 1.6, life: 0.3 });
      }
      if (a.visual === 'cursedSniper' && Math.random() < 0.6) {
        w.fx.lightning(p.pos, p.pos.clone().add(new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(1.6)), { color: a.color, life: 0.08 });
      }
      if (a.visual === 'lodoMass' && Math.random() < 0.7) {
        // pingos de Lodo caindo atrás da massa
        w.fx.burst(p.pos, { count: 2, color: 0x0a080c, speed: 0.6, up: -1.2, life: 0.45, size: 0.09, gravity: 9 });
        if (Math.random() < 0.3) w.fx.burst(p.pos, { count: 1, color: 0x14121a, kind: 'smoke', speed: 0.3, up: 0.1, life: 0.4, size: 0.3 });
      }
      if (a.visual === 'shadow') w.fx.burst(p.pos.clone().setY(0.3), { count: 2, color: 0x0a0608, kind: 'smoke', speed: 0.8, up: 0.8, life: 0.5, size: 0.5 });
      if (a.visual === 'decay') {
        // fumaça preta + CINZAS sopradas (cinza claro), abrindo junto com a nuvem
        const k = (p.r ?? a.radius) / a.radius;
        w.fx.burst(p.pos, { count: 3, color: 0x0c0a0e, kind: 'smoke', speed: 0.5 * k, up: 0.3, life: 0.7, size: 0.55 * k });
        w.fx.burst(p.pos, { count: 4, color: 0x8a8490, speed: 1.2 * k, spread: 0.6, life: 0.5, size: 0.07 });
      }
      if (dead) {
        if (p.chainFx) p.chainFx.stop();
        if (!p.stuck) {
          w.scene.remove(p.mesh);
          p.mesh.traverse((o) => { if (o.material) o.material.dispose(); });
        }
        this.giveBack(p);
        this.list.splice(i, 1);
      }
    }
    } finally { if (au) au.emitter = prevEmitter; }
  }

  // a lança fica cravada na parede por um tempo e some (o mesh passa a ser de um ticker do mundo)
  stick(p) {
    const w = this.world;
    const mesh = p.mesh;
    p.stuck = true;
    mesh.position.copy(p.pos).addScaledVector(p.dir, 0.25);
    let t = 0;
    w.addTicker({
      update(dt) { t += dt; return t >= 1.6; },
      dispose() {
        w.scene.remove(mesh);
        mesh.traverse((o) => { if (o.material) o.material.dispose(); });
      },
    });
  }

  // poça de sangue no chão embaixo de onde o projétil parou (Lança de Sangue)
  poolBelow(p) {
    const w = this.world;
    const back = p.pos.clone().addScaledVector(p.dir, -0.6); // um pouco antes da parede (do lado de dentro)
    if (this.wall(new THREE.Vector3(back.x, 0.5, back.z), 0.3)) return;
    addBloodPool(w, p.owner, back.x, back.z, p.ability.pool);
  }

  // Explosão em área (granadas): fogo, onda, fumaça; acerta quem estiver no raio
  explode(p) {
    const a = p.ability;
    const E = a.explode;
    const w = this.world;
    const c = p.pos.clone();
    // E.splinters (o barril do Bran): em vez da explosão, as tábuas voam
    if (E.splinters) {
      w.fx.burst(c, { count: 22, color: E.splinters, speed: 6, up: 4, life: 0.7, size: 0.18, gravity: 14 });
      w.fx.burst(c, { count: 10, color: 0x3a3a3e, speed: 4, up: 3, life: 0.6, size: 0.12, gravity: 14 });
    } else if (E.bees) {
      // o pote estoura: cacos de vidro, mel e a nuvem de abelhas saindo
      w.fx.burst(c, { count: 14, color: 0xd8e8d8, speed: 5, up: 3, life: 0.5, size: 0.08, gravity: 14 });
      w.fx.burst(c, { count: 40, color: 0xf2c230, speed: 3, up: 2, life: 0.9, size: 0.07, drag: 1.5 });
      w.fx.burst(c, { count: 20, color: 0x1a140a, speed: 3, up: 2, life: 0.9, size: 0.06, drag: 1.5 });
    } else w.fx.play('FX_EXPLOSION', c, { color: E.color ?? 0xff9a30, scale: E.radius });
    w.audio.play(E.sound || 'explosion', { volume: 1 });
    w.cameraRig.shake(E.bees ? 0.1 : 0.35, 0.25);
    // E.fireZone (o pote de abelhas em chamas da Eileen fantasiada): o chão fica pegando fogo onde estourou
    if (E.bees) beeCloud(w, p.owner, c, E.bees, (n) => npcDamage(p.owner, n, 'ability', a.id)); // os monstros em volta também
    if (E.fireZone) addFireZone(w, p.owner, c.x, c.z, E.fireZone);
    if (E.mist) {
      const center = c.clone().setY(0);
      createMistZone(w, p.owner, { center: () => center, radius: E.mist.radius, duration: E.mist.duration, slow: E.mist.slow, enemyRegen: E.mist.enemyRegen, eatsProjectiles: !!E.mist.eatsProjectiles, color: E.mist.color, density: E.mist.pool ? 0.2 : 1, pool: E.mist.pool });
    }
    const target = w.opponentOf(p.owner);
    if (E.damage && target && target.state !== 'ko' && !target.isInvulnerable()) {
      const d = Math.hypot(target.pos.x - c.x, target.pos.z - c.z);
      if (d <= E.radius + target.radius && Math.abs(target.chestPos().y - c.y) < E.radius + 1) {
        const res = applyHit(w, p.owner, target, {
          damage: E.damage, kind: a.kind || 'ranged', knockback: E.knockback ?? 4, hitstun: E.hitstun ?? 0.5,
          launch: !!E.launch, lowLaunch: !!E.launch, guardCrush: E.guardCrush, element: a.element, stun: E.stun, fire: E.fire !== false,
          dir: new THREE.Vector3(target.pos.x - c.x, 0, target.pos.z - c.z).normalize(), color: E.color ?? 0xff8030, sound: 'heavyPunch', scale: 1.4,
        });
        if (typeof res === 'number' && res >= 0) {
          this.applyOnHit(p, target);
          if (E.burn && target.state !== 'ko') igniteFighter(w, p.owner, target, E.burn); // o barril em chamas (Bran O Inquebrável)
          if (E.bees && target.state !== 'ko') stingSwarm(w, p.owner, target, E.bees); // o pote de abelhas (Eileen)
        }
      }
    }
    for (const n of w.npcs) if (n.alive && n.owner !== p.owner && n.hitTest(c, E.radius)) n.hitBy(p.owner, npcDamage(p.owner, E.damage || 0, a.kind || 'ranged'), { kind: 'ranged', element: a.element, fire: E.fire !== false });
  }

  // o chão embaixo do projétil em arco: 0 nas arenas planas; no Campo, o terreno e o que for pisável (telhados)
  floorAt(p) {
    const T = this.world.arena && this.world.arena.terrain;
    return T ? T.groundAt(p.x, p.z, p.y) : 0;
  }

  // parede para o TIRO: os obstáculos do cenário e, nos cenários de retângulos andáveis, tudo fora deles SEM a folga de
  // 0,6 m do blocksPoint — com a folga, os retângulos do salão e da calçada do Bar Suvaco Seco se encostavam e a parede
  // fina entre eles (0,65 m) deixava passar as balas
  wall(p, r) {
    const arena = this.world.arena;
    return arena.blocksPoint(p, r) || (!!arena.bounds && !inBounds(arena, p.x, p.z, 0));
  }

  // linha livre de obstáculos entre dois pontos (amostras a cada 0,2 m)
  clearLine(a, b, radius) {
    const d = b.clone().sub(a);
    const n = Math.max(1, Math.ceil(d.length() / 0.2));
    const q = new THREE.Vector3();
    for (let i = 1; i <= n; i++) {
      q.copy(a).addScaledVector(d, i / n);
      if (this.wall(q, radius)) return false;
    }
    return true;
  }

  // rota curta (busca em largura numa grade de 0,5 m em volta do trajeto) de `from` até `to`, na altura da bala;
  // devolve os pontos da rota ou null
  planPath(from, to, radius) {
    const C = 0.35; // grade fina: cabe numa brecha estreita
    const y = from.y;
    const x0 = Math.min(from.x, to.x) - 12;
    const z0 = Math.min(from.z, to.z) - 12;
    const nx = Math.min(200, Math.ceil((Math.abs(from.x - to.x) + 24) / C));
    const nz = Math.min(200, Math.ceil((Math.abs(from.z - to.z) + 24) / C));
    const cx = (x) => Math.max(0, Math.min(nx - 1, Math.round((x - x0) / C)));
    const cz = (z) => Math.max(0, Math.min(nz - 1, Math.round((z - z0) / C)));
    const q = new THREE.Vector3();
    const blocked = new Int8Array(nx * nz).fill(-1);
    const isBlocked = (i) => {
      if (blocked[i] < 0) {
        q.set(x0 + (i % nx) * C, y, z0 + Math.floor(i / nx) * C);
        blocked[i] = this.wall(q, radius * 0.5) ? 1 : 0;
      }
      return blocked[i] === 1;
    };
    const startI = cz(from.z) * nx + cx(from.x);
    const goalI = cz(to.z) * nx + cx(to.x);
    const prev = new Int32Array(nx * nz).fill(-1);
    prev[startI] = startI;
    const queue = [startI];
    const steps = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (let h = 0; h < queue.length; h++) {
      const i = queue[h];
      if (i === goalI) break;
      const ix = i % nx;
      const iz = Math.floor(i / nx);
      for (const [dx, dz] of steps) {
        const jx = ix + dx;
        const jz = iz + dz;
        if (jx < 0 || jz < 0 || jx >= nx || jz >= nz) continue;
        const j = jz * nx + jx;
        if (prev[j] >= 0 || (j !== goalI && isBlocked(j))) continue;
        prev[j] = i;
        queue.push(j);
      }
    }
    if (prev[goalI] < 0) return null;
    const path = [];
    for (let i = goalI; i !== startI; i = prev[i]) path.push(new THREE.Vector3(x0 + (i % nx) * C, y, z0 + Math.floor(i / nx) * C));
    path.reverse();
    if (path.length) path[path.length - 1] = to.clone();
    return path;
  }

  // há obstáculo nos próximos `len` metros na direção `dir`?
  blockedAhead(pos, dir, len, radius) {
    const q = new THREE.Vector3();
    for (const k of [0.25, 0.5, 0.75, 1]) {
      q.copy(pos).addScaledVector(dir, len * k);
      if (this.wall(q, radius)) return true;
    }
    return false;
  }

  // projétil que é a própria arma (a.returnsProp): a peça volta a aparecer na mão quando ele acaba
  giveBack(p) {
    const a = p.ability;
    if (a.returnsProp && p.owner && p.owner.rig && !(p.owner.propLock && p.owner.propLock[a.returnsProp]) && !this.list.some((q) => q !== p && q.owner === p.owner && q.ability.returnsProp === a.returnsProp)) {
      // a.returnsFallback: o estado acabou no meio do voo (ex.: Machado Demônio) → volta para a mão a arma normal
      const fb = a.returnsFallback;
      const prop = fb && !(p.owner.findBuff && p.owner.findBuff(fb.buff)) ? fb.prop : a.returnsProp;
      p.owner.rig.showProp(prop, true);
    }
  }

  // RELÓGIO DE ARNALDO (Rubens, cânone: gasta PE e rola de novo o dado que caiu 1): uma vez por round, o tiro que erra
  // (acaba o alcance ou bate na parede) devolve a habilidade — recarga zerada e a sanidade de volta
  rerollMiss(owner, abilityId) {
    const P = owner && !owner.watchUsed && (owner.def.passives || []).find((x) => x.type === 'arnaldoWatch');
    const ab = P && owner.def.abilities.find((x) => x.id === abilityId);
    if (!ab || owner.state === 'ko') return;
    owner.watchUsed = true;
    owner.cooldowns[ab.id] = 0;
    owner.energy = Math.min(owner.maxEnergy, owner.energy + Math.max(0, owner.abilityCost(ab) - (P.cost ?? 5)));
    owner.notify('RELÓGIO DE ARNALDO', true);
    this.world.fx.ring(owner.chestPos(), { color: P.color ?? 0xe8c060, radius: 1.1, life: 0.35 });
  }

  remove(p, fizzle = false) {
    const i = this.list.indexOf(p);
    if (i < 0) return;
    if (fizzle) this.world.fx.burst(p.pos.clone(), { count: 6, color: 0x8a8090, kind: 'smoke', speed: 1, life: 0.3, size: 0.3 });
    this.giveBack(p);
    if (p.chainFx) p.chainFx.stop();
    this.world.scene.remove(p.mesh);
    p.mesh.traverse((o) => { if (o.material) o.material.dispose(); });
    this.list.splice(i, 1);
  }

  clear() {
    for (const p of this.list) {
      this.world.scene.remove(p.mesh);
      if (p.chainFx) p.chainFx.stop();
    }
    this.list.length = 0;
  }
}

// um visual de projétil avulso (o pote em chamas do especial da Eileen voa fora do sistema de projéteis)
export function projectileVisual(name, color, ability) {
  return (VISUALS[name] || VISUALS.bullet)(color, ability || {});
}
