// FORMAS: definições completas de personagem que NÃO aparecem na seleção — o lutador vira uma delas no meio da luta
// (ver combat/forms.js). Ex.: Ferreiro → Deus da Morte; Juan → Ódio do Diabo → Diabo (dois estágios); Kemi → Fantasma.
import deusMorte from './deus_morte.js';
import diabo from './diabo.js';
import fantasma from './fantasma.js';
import labirintoElmo from './labirinto_elmo.js';
import aguiarMutilador from './aguiar_mutilador.js';
import erinCaos from './erin_caos.js';
import anfitriao from './anfitriao.js';
import jaeX from './jae_x.js';
import colosso from './colosso.js';
import guizoEt from './guizo_et.js';
import kianCalamidade from './kian_calamidade.js';
import juanOdio from './juan_odio.js';
import guizoBombado from './guizo_bombado.js';
import guizoVelho from './guizo_velho.js';
import cristinoDesertor from './cristino_desertor.js';
import danteAberto from './dante_aberto.js';
import jouiShinokage from './joui_shinokage.js';
import razielVerdadeiro from './raziel_verdadeiro.js';
import celestineMagistrada from './celestine_magistrada.js';
import amphitruo from './amphitruo.js';
import carinaLeone from './carina_leone.js';
import beatriceExistida from './beatrice_existida.js';
import luciano from './luciano.js';
import veritusKian from './veritus_kian.js';
import quibungoKerberos from './quibungo_kerberos.js';
import branInquebravel from './bran_inquebravel.js';
import maelHeroi from './mael_heroi.js';
import gwayneMorto from './gwayne_morto.js';
import zuriGuerreira from './zuri_guerreira.js';
import eileenFantasia from './eileen_fantasia.js';
import maedbAssombracao from './maedb_assombracao.js';
import fergusAssombracao from './fergus_assombracao.js';
import marbanTuatha from './marban_tuatha.js';
import cathal from './cathal.js';
import tadg from './tadg.js';
import aedAssombracao from './aed_assombracao.js';
import miaOutroFinal from './mia_outro_final.js';
import jaserDesassombrado from './jaser_desassombrado.js';
import thiagoLuzidio from './thiago_luzidio.js';
import mostoSemMascara from './mosto_sem_mascara.js';
import caitoOdio from './caito_odio.js';
import { cathalAssombracao, tadgAssombracao } from './vigilia_ghosts.js';

export const FORMS = {};

export function registerForm(def) {
  FORMS[def.id] = def;
  return def;
}

export function getForm(id) {
  return FORMS[id];
}

[deusMorte, diabo, fantasma, labirintoElmo, aguiarMutilador, erinCaos, anfitriao, jaeX, colosso, guizoEt, kianCalamidade, juanOdio, guizoBombado, guizoVelho, cristinoDesertor, danteAberto, jouiShinokage, razielVerdadeiro, celestineMagistrada, amphitruo, carinaLeone, beatriceExistida, luciano, veritusKian, quibungoKerberos, branInquebravel, maelHeroi, gwayneMorto, zuriGuerreira, eileenFantasia, maedbAssombracao, fergusAssombracao, marbanTuatha, cathal, tadg, aedAssombracao, miaOutroFinal, thiagoLuzidio, jaserDesassombrado, cathalAssombracao, tadgAssombracao, mostoSemMascara, caitoOdio].forEach(registerForm);
