import { addKaiserProps, addArthurProps, addJouiProps, addAghataProps, addGalSalProps, addKianProps, addErinProps, addAguiarProps, addLabirintoProps, addXandeProps, addLirioProps, addFerreiroProps, addJuanProps, addKemiProps, addFantasmaProps, addBaluProps, addErinCaosProps, addLabirintoElmoProps, addAguiarMutiladorProps, addArnaldoProps, addAnfitriaoProps, addVerissimoProps, addJaeProps, addJaeXProps, addDalmoProps, addColossoProps, addGuizoProps, addGuizoETProps, addKianCalamidadeProps, addJuanOdioProps, addMagistradaProps, addGuizoBombadoProps, addGuizoVelhoProps, addCristinoProps, addCristinoDesertorProps, addDanteProps, addDanteAbertoProps, addJouiShinokageProps, addRazielProps, addRazielVerdadeiroProps, addCelestineProps, addCelestineMagistradaProps, addSeitaProps, addGaiusProps, addAmphitruoProps, addDoppelProps, addAmaliaProps, addMoratoProps, addDaraProps, addChicoProps, addCarinaProps, addCarinaLeoneProps, addRubensProps, addBeatriceProps, addBeatriceExistidaProps, addEspreitadorProps, addDegolificadaProps, addFernandoProps, addLucianoProps, addTristanProps, addIveteProps, addBorisProps, addDamirProps, addArtemisProps, addEloyProps, addSabaraProps, addAlviraProps, addCindyProps, addCaioProps, addFrancoProps, addAleProps, addZeferoProps } from './props.js';
import { addAaronProps } from './aaronProps.js';
import { addClarissaProps, addAlexiaProps, addSamanthaProps, addClarissaCalamidadeProps } from './espiasProps.js';
import { addBranProps, addBranInquebravelProps, addMaelProps, addMaelHeroiProps, addGwayneProps, addGwayneMortoProps, addZuriProps, addZuriGuerreiraProps, addEileenProps, addEileenFantasiaProps, addMaedbProps, addMaedbAssombracaoProps, addFergusProps, addFergusAssombracaoProps, addMarbanProps, addMarbanTuathaProps, addAedProps, addCathalProps, addTadgProps, addAedAssombracaoProps, addCathalAssombracaoProps, addTadgAssombracaoProps } from './vigiliaProps.js';
import { addVeritusProps, addVeritusKianProps, addVeritusRancorProps, addNeroProps, addFaustusProps, addMariusProps, addRemusProps, addCascadiaProps, addCorneliusProps, addKariseProps, addMarcellusProps } from './ordoProps.js';
import { addMiaProps, addMiaOutroProps, addCalistoEnigmaProps } from './miaProps.js';
import { addMostoProps, addMostoSemMascaraProps } from './mostoProps.js';
import { addCaitoProps, addCaitoOdioProps, addDamirHexProps } from './sacrificeProps.js';
import { addLizProps } from './lizProps.js';
import { addLizIniciacaoProps, addLizDesconjuracaoProps } from './lizVersoesProps.js';
import { addThiagoProps, addMineradorProps, addPorteiroProps, addDoutorProps } from './santoBercoProps.js';
import { addKenanProps } from './kenanProps.js';
import { addMiguelProps } from './miguelProps.js';
import { addGiovanniProps, addNandoProps, addCleoProps, addTarrafaProps, addThiagoIniciacaoProps } from './transtornadosProps.js';
import { addCarenteProps } from './carenteProps.js';
import { addMarianaProps, addArthurFlorestaProps, addJouiFlorestaProps, addCesarFlorestaProps } from './florestaProps.js';
import { addJaserProps, addDesassombradoProps } from './jaserProps.js';
import { loadGLBRetry as loadWithRetry, rigFromGLB, forgetGLB } from './glbRig.js';
import { gfxProfile } from '../config/settings.js';
import { preloadNpcModels } from './npcRig.js';

// Registro de MODELOS, separado das habilidades.
// Todo personagem tem o seu modelo do Blender (.glb em public/models, gerado por tools/blender/char_<id>.py). Os modelos
// procedurais antigos (corpos provisórios montados em código) foram APAGADOS: quando um .glb falhava ao carregar o jogo
// mostrava o corpo antigo de outro personagem (ex.: a Erin com a Aghata antiga). Agora o carregamento tenta de novo.
// Modelos do Blender + armas/acessórios adicionados em código
const BLENDER_MODELS = {
  kaiser: { url: 'models/kaiser.glb', props: addKaiserProps },
  arthur: { url: 'models/arthur.glb', props: addArthurProps },
  joui: { url: 'models/joui.glb', props: addJouiProps },
  aghata: { url: 'models/aghata.glb', props: addAghataProps },
  gal_sal: { url: 'models/gal_sal.glb', props: addGalSalProps },
  kian: { url: 'models/kian.glb', props: addKianProps },
  nubi: { url: 'models/nubi.glb', props: null }, // a bengala de chacal vem no próprio modelo
  damir: { url: 'models/damir.glb', props: addDamirProps }, // Escriptas: a bengala de prata e o caderninho
  boris: { url: 'models/boris.glb', props: addBorisProps }, // Escriptas: a gadanha, a Foice Amaldiçoada e o Elmo Sangrento
  artemis: { url: 'models/artemis.glb', props: addArtemisProps }, // Escriptas: o Apache e o rifle (o Gambá é o companheiro)
  eloy: { url: 'models/eloy.glb', props: addEloyProps }, // PSIKOLERA: as baquetas (a focinheira vem no modelo)
  cindy: { url: 'models/cindy.glb', props: addCindyProps }, // PSIKOLERA: o Fuzil Baixo (a máscara branca vem no modelo)
  caio: { url: 'models/caio.glb', props: addCaioProps }, // PSIKOLERA: a Espada Microfone (a máscara PARE vem no modelo)
  franco: { url: 'models/franco.glb', props: addFrancoProps }, // PSIKOLERA: a Guitarra Lança-Chamas, o tanque e a máscara de gás (props.js)
  ale: { url: 'models/ale.glb', props: addAleProps }, // PSIKOLERA: a Lâmina Keytar (props.js) e a máscara de corpse paint (prop_maskOn)
  velisar: { url: 'models/velisar.glb' }, // Vampiros: sem arma (as garras são do modelo)
  zefero: { url: 'models/zefero.glb', props: addZeferoProps }, // Vampiros: o grilhão é do modelo; a corrente que arrasta no chão é simulada (props.js)
  alvira: { url: 'models/alvira.glb', props: addAlviraProps }, // Vampiros: o Cajado da Cruz de Sangue (costas parada, mão nos golpes)
  sabara: { url: 'models/sabara.glb', props: addSabaraProps }, // Vampiros: a espada e a adaga cerimonial
  dante: { url: 'models/dante.glb', props: addDanteProps }, // sem armas (Calamidade, de olhos fechados)
  erin: { url: 'models/erin.glb', props: addErinProps },
  aguiar: { url: 'models/aguiar.glb', props: addAguiarProps },
  labirinto: { url: 'models/labirinto.glb', props: addLabirintoProps },
  xande: { url: 'models/xande.glb', props: addXandeProps },
  lirio: { url: 'models/lirio.glb', props: addLirioProps },
  ferreiro: { url: 'models/ferreiro.glb', props: addFerreiroProps }, // o Luzidio de Santo Berço
  deus_morte: { url: 'models/deus_morte.glb', props: null }, // forma de chefe (sem armas)
  thiago: { url: 'models/thiago.glb', props: null }, // Thiago Fritz (Equipe E): acompanha o grupo em Santo Berço (pve/thiago.js)
  porteiro: { url: 'models/porteiro.glb', props: null }, // o Luzidio que foi Manancial: aparece nas Minas depois da luta (pve/minas.js)
  thiago_luzidio: { url: 'models/thiago_luzidio.glb', props: null }, // o Thiago depois que leva o Símbolo (pve/thiago.js becomeLuzidio)
  kenan: { url: 'models/kenan.glb', props: null }, // o Kenan velho: a cela da Caverna Central de Santo Berço (pve/caverna.js); a mochila entra pelo jogo
  doutor: { url: 'models/doutor.glb', props: null }, // NPC de conversa da vila de Santo Berço: na porta do consultório (pve/vila.js)
  taverneiro: { url: 'models/taverneiro.glb', props: null }, // NPC da Taverna de Santo Berço: atrás do balcão, serve os pratos (pve/vila.js)
  hoteleiro: { url: 'models/hoteleiro.glb', props: null }, // NPC do Hotel de Santo Berço: atrás do balcão, dá a cama em troca de ajuda (pve/hotel.js)
  carente: { url: 'models/carente.glb', props: addCarenteProps },
  carente_menino: { url: 'models/carente_menino.glb', props: null }, // a forma infantil, na porta do Hotel
  minerador: { url: 'models/minerador.glb', props: null }, // NPC de conversa do Ato 1 de Santo Berço: espera na Taverna (a picareta vem no modelo)
  fazendeira: { url: 'models/fazendeira.glb', props: null }, // NPC de conversa do Ato 1 de Santo Berço: a dona da vaca Jennifer (o forcado vem no modelo)
  morato: { url: 'models/morato.glb', props: addMoratoProps }, // Os Cinco: o líder (faixa vermelha, jaqueta azul, colar militar)
  chico: { url: 'models/chico.glb', props: addChicoProps }, // Os Cinco: o técnico (óculos com gambiarra, fones, bolsa com toca-discos)
  carina: { url: 'models/carina.glb', props: addCarinaProps }, // Equipe Abutres: a artista marcial (o Mangual do pai na mão, Glock no □)
  bran: { url: 'models/bran.glb', props: addBranProps }, // A Vigília: a lança "Justiça", o broquel e as azagaias (vigiliaProps.js)
  mael: { url: 'models/mael.glb', props: addMaelProps }, // A Vigília: a machadinha (vigiliaProps.js); a fantasia vem do Blender
  gwayne: { url: 'models/gwayne.glb', props: addGwayneProps }, // A Vigília: o arco da Gwyneth e a adaga (vigiliaProps.js); a fantasia vem do Blender
  zuri: { url: 'models/zuri.glb', props: addZuriProps }, // A Vigília: a faca (vigiliaProps.js); a fantasia vem do Blender
  aed: { url: 'models/aed.glb', props: addAedProps }, // A Vigília: o soldado loiro com o arco e a aljava (vigiliaProps.js)
  cathal: { url: 'models/cathal.glb', props: addCathalProps }, // o soldado corpulento com o cutelo
  tadg: { url: 'models/tadg.glb', props: addTadgProps }, // o soldado sério com a espada
  marban: { url: 'models/marban.glb', props: addMarbanProps }, // A Vigília: o cajado torcido com a ametista (vigiliaProps.js)
  fergus: { url: 'models/fergus.glb', props: addFergusProps }, // A Vigília: a espada pequena e o escudo pequeno (vigiliaProps.js)
  mia: { url: 'models/mia.glb', props: addMiaProps }, // Enigma do Medo: a Espada Sombria, a Lanterna de Luz Paranormal e o Rádio do Déjà Vu (miaProps.js)
  jaser: { url: 'models/jaser.glb', props: addJaserProps }, // Enigma do Medo: a Espada e as algemas (jaserProps.js)
  maedb: { url: 'models/maedb.glb', props: addMaedbProps }, // A Vigília: o machado de lenhadora e a machadinha do cinto (vigiliaProps.js)
  eileen: { url: 'models/eileen.glb', props: addEileenProps }, // A Vigília: a foice (vigiliaProps.js); a fantasia vem do Blender
  rubens: { url: 'models/rubens.glb', props: addRubensProps }, // Equipe Abutres: o paramédico (o Martelo nas duas mãos, Glock Silenciada no □)
  fernando: { url: 'models/fernando.glb', props: addFernandoProps }, // o casal Carvalho: o corpo do Luciano com o Fernando no controle (olhos rosa)
  luciano: { url: 'models/luciano.glb', props: addLucianoProps }, // o mesmo corpo com o Luciano no controle (olhos amarelos, a M4)
  tristan: { url: 'models/tristan.glb', props: addTristanProps }, // Desconjuração: a jaqueta de Veríssimo nos ombros e o lança-chamas nas costas
  ivete: { url: 'models/ivete.glb', props: addIveteProps }, // Desconjuração: a jaqueta jeans, o coque grisalho e a espingarda com o cinto de cartuchos
  beatrice: { url: 'models/beatrice.glb', props: addBeatriceProps },
  degolificada: { url: 'models/degolificada.glb', props: addDegolificadaProps }, // OUTRO LADO: a chefe da Escola Nostradamus (jogável no modo de luta desde 2026-11-06)
  espreitador: { url: 'models/espreitador.glb', props: addEspreitadorProps }, // OUTRO LADO: o chefe da Mansão (jogável no modo de luta desde 2026-11-06) // Força D: a florista (o canivete na mão, a balestra no □, o Orpheu no ombro)
  dara: { url: 'models/dara.glb', props: addDaraProps }, // Os Cinco: a médica de campo (lanterna, bolsa e walkie-talkie no modelo)
  // Santo Berço no modo de luta (2026-12-18): o mesmo .glb da história, com a arma no punho (models/santoBercoProps.js)
  liz_iniciacao: { url: 'models/liz_iniciacao.glb', props: addLizIniciacaoProps }, // de jaleco: a faca de cozinha, a pistola, o M16A1 e a câmera (lizVersoesProps.js)
  liz_desconjuracao: { url: 'models/liz_desconjuracao.glb', props: addLizDesconjuracaoProps }, // de sobretudo: a faca, a Glock, a Faca Sanguinária e o sinalizador
  liz: { url: 'models/liz.glb', props: addLizProps }, // a Liz com a roupa de Santo Berço: as duas foices, a Desert Eagle e o sinalizador (lizProps.js)
  thiago_luta: { url: 'models/thiago.glb', props: addThiagoProps },
  thiago_luzidio_luta: { url: 'models/thiago_luzidio.glb', props: addThiagoProps }, // a Transformação do Thiago (OSNF): luzidio, com a espada
  kenan_jovem: { url: 'models/kenan_jovem.glb', props: addKenanProps }, // Equipe Kelvin (v7.16): a pistola, as cargas, o detonador e o molotov (kenanProps.js)
  kenan_luta: { url: 'models/kenan.glb', props: addKenanProps }, // o Kenan velho da cela, no modo de luta
  mariana: { url: 'models/mariana.glb', props: addMarianaProps }, // Equipe Kelvin: a lança, a faca e as duas pistolas (florestaProps.js)
  aaron: { url: 'models/aaron.glb', props: addAaronProps }, // o Aaron (Ordo Realitas): o rifle .50 silenciado e o gancho (aaronProps.js)
  clarissa: { url: 'models/clarissa.glb', props: addClarissaProps }, // as três Espiãs (Ordo Realitas): pistolas, óculos, faca, Uzis e aparelhos (espiasProps.js)
  alexia: { url: 'models/alexia.glb', props: addAlexiaProps },
  samantha: { url: 'models/samantha.glb', props: addSamanthaProps },
  clarissa_calamidade: { url: 'models/clarissa_calamidade.glb', props: addClarissaCalamidadeProps },
  nando: { url: 'models/nando.glb', props: addNandoProps }, // Nando Salles (Transtornados, Sacrifício do Orgulho): a pistola no arame (transtornadosProps.js)
  escarlata: { url: 'models/escarlata.glb' }, // Couraças: a coroa, as garras e a saia-gaiola vêm no corpo
  giovanni: { url: 'models/giovanni.glb', props: addGiovanniProps }, // Transtornados: o revólver de arame e os punhos (transtornadosProps.js)
  cleo: { url: 'models/cleo.glb', props: addCleoProps },
  tarrafa: { url: 'models/tarrafa.glb', props: addTarrafaProps },
  thiago_iniciacao: { url: 'models/thiago_iniciacao.glb', props: addThiagoIniciacaoProps }, // o jornalista: a espada do Arnaldo e a pistola
  miguel: { url: 'models/miguel.glb', props: addMiguelProps }, // Equipe Kelvin: a Magnum e o machado da mestra (miguelProps.js); o Ferreiro é outro personagem
  arthur_osnf: { url: 'models/arthur_osnf.glb', props: addArthurFlorestaProps }, // o trio mais novo de O Segredo na Floresta
  joui_osnf: { url: 'models/joui_osnf.glb', props: addJouiFlorestaProps },
  cesar_osnf: { url: 'models/cesar_osnf.glb', props: addCesarFlorestaProps },
  minerador_luta: { url: 'models/minerador.glb', props: addMineradorProps },
  minerador_furia: { url: 'models/minerador_furia.glb', props: null }, // a forma de FÚRIA do chefe das Minas (ep. 13): tools/blender/char_minerador_furia.py; a picareta ensanguentada vem no modelo
  porteiro_luta: { url: 'models/porteiro.glb', props: addPorteiroProps },
  doutor_luta: { url: 'models/doutor.glb', props: addDoutorProps },
  succ: { url: 'models/succ.glb', props: null }, // a escultura do mini chefe no esqueleto de lutador: tools/blender/char_succ.py
  quibungo: { url: 'models/quibungo.glb', props: null }, // o Quibungo jogável (a escultura do chefe no esqueleto de lutador: tools/blender/char_quibungo.py)
  kerberos: { url: 'models/kerberos.glb', props: null }, // a TRANSFORMAÇÃO do Quibungo (tools/blender/char_kerberos.py; deitado: as patas da frente nos braços)
  carnical: { url: 'models/carnical.glb', props: null }, // o Carniçal jogável (garras no modelo); o NPC é public/npcs/carnical.glb
  juan: { url: 'models/juan.glb', props: addJuanProps },
  diabo: { url: 'models/diabo.glb', props: null }, // Portador do Trono (garras)
  o_diabo: { url: 'models/o_diabo.glb', props: null }, // O Diabo de Ordem Paranormal (o Portador do Trono é a transformação dele)
  magistrada: { url: 'models/magistrada.glb', props: addMagistradaProps },
  estrangeiro: { url: 'models/estrangeiro.glb', props: null },
  amigo: { url: 'models/amigo.glb', props: null }, // o Amigo Imaginário (O Segredo na Ilha)
  manancial: { url: 'models/manancial.glb', props: null }, // os Mananciais (invocação do Ferreiro; fora da seleção)
  kemi: { url: 'models/kemi.glb', props: addKemiProps },
  fantasma: { url: 'models/fantasma.glb', props: addFantasmaProps }, // forma das Faixas
  balu: { url: 'models/balu.glb', props: addBaluProps }, // Antônio "Balu" Pontevedra (Machado Lancinante)
  arnaldo: { url: 'models/arnaldo.glb', props: addArnaldoProps }, // Arnaldo Fritz (Desconjuração/Calamidade)
  calisto: { url: 'models/calisto.glb' }, // Calisto Besatt (Sinais do Outro Lado): o casaco marrom, os papéis e a trança
  calisto_enigma: { url: 'models/calisto_enigma.glb', props: addCalistoEnigmaProps }, // Calisto (Enigma do Medo): a Interventus e a pistola (miaProps.js)
  caito: { url: 'models/caito.glb', props: addCaitoProps }, // Caíto (PSIKOLERA, Sacrifício do Rancor): o .38 e os óculos (sacrificeProps.js)
  damir_hexatombe: { url: 'models/damir_hexatombe.glb', props: addDamirHexProps }, // Damir no Hexatombe (Sacrifício da Culpa): a bengala e o caderninho
  mosto: { url: 'models/mosto.glb', props: addMostoProps }, // Mosto (Transtornados): o cutelo (mostoProps.js); o saco de pão é o prop_bag do modelo
  anfitriao: { url: 'models/anfitriao.glb', props: addAnfitriaoProps }, // O Anfitrião (máscara fundida, cabos)
  verissimo: { url: 'models/verissimo.glb', props: addVerissimoProps }, // Senhor Veríssimo (Calamidade)
  jae: { url: 'models/jae.glb', props: addJaeProps }, // Park Jae-Yoon (Hexatombe)
  dalmo: { url: 'models/dalmo.glb', props: addDalmoProps }, // Dalmo Magno, o Colosso (Hexatombe)
  guizo: { url: 'models/guizo.glb', props: addGuizoProps }, // Guilherme "Guizo" Santos (Sinais do Outro Lado)
  cristino: { url: 'models/cristino.glb', props: addCristinoProps }, // Cristino, o Cangaceiro (Transtornados, Hexatombe)
  cristopher: { url: 'models/cristopher.glb', props: null }, // Cristopher Cohen, o dublê (Ordo Realitas, OSNF) — luta de punhos
  raziel: { url: 'models/raziel.glb', props: addRazielProps }, // Raziel, o líder dos Vampiros (Hexatombe)
  celestine: { url: 'models/celestine.glb', props: addCelestineProps }, // Celestine, guerreira da Ordo Calamitas (Calamidade, 67 d.C.)
  seita: { url: 'models/seita.glb', props: addSeitaProps }, // membro da Seita das Máscaras (as invocações da Magistrada)
  gaius: { url: 'models/gaius.glb', props: addGaiusProps }, // Gaius (Ordo Calamitas, Calamidade, 67 d.C.)
  amalia: { url: 'models/amalia.glb', props: addAmaliaProps }, // Amalia, a arqueira da Ordo Calamitas (Calamidade, 67 d.C.)
  veritus: { url: 'models/veritus.glb', props: addVeritusProps }, // Ordo Calamitas (v5.32.0)
  veritus_rancor: { url: 'models/veritus_rancor.glb', props: addVeritusRancorProps }, // Ordo Calamitas (v5.32.0)
  nero: { url: 'models/nero.glb', props: addNeroProps }, // Ordo Calamitas (v5.32.0)
  faustus: { url: 'models/faustus.glb', props: addFaustusProps }, // Ordo Calamitas (v5.32.0)
  marius: { url: 'models/marius.glb', props: addMariusProps }, // Ordo Calamitas (v5.32.0)
  remus: { url: 'models/remus.glb', props: addRemusProps }, // Ordo Calamitas (v5.32.0)
  cascadia: { url: 'models/cascadia.glb', props: addCascadiaProps }, // Ordo Calamitas (v5.32.0)
  cornelius: { url: 'models/cornelius.glb', props: addCorneliusProps }, // Ordo Calamitas (v5.32.0)
  karise: { url: 'models/karise.glb', props: addKariseProps }, // Ordo Calamitas (v5.32.0)
  marcellus: { url: 'models/marcellus.glb', props: addMarcellusProps }, // Ordo Calamitas (v5.32.0)
  interflorado: { url: 'models/interflorado.glb', props: null }, // Interflorado aflorado (o Ninho do Estrangeiro; fora da seleção)
  doppel: { url: 'models/doppel.glb', props: addDoppelProps }, // Doppelganger, um dos Homens de Terno (as invocações do Estrangeiro)
};

// Formas que reaproveitam o .glb de outro modelo, só com os acessórios diferentes (máscaras dos Mascarados, Erin)
const MODEL_VARIANTS = {
  erin_caos: { base: 'erin', props: addErinCaosProps }, // máscara de gás (Em Nome do Caos)
  labirinto_elmo: { base: 'labirinto', props: addLabirintoElmoProps }, // Capacete do ???
  aguiar_mutilador: { base: 'aguiar', props: addAguiarMutiladorProps }, // máscara do Mutilador Noturno
  jae_x: { base: 'jae', props: addJaeXProps }, // capuz do X
  colosso: { base: 'dalmo', props: addColossoProps }, // o escafandro e as Manoplas
  mosto_sem_mascara: { base: 'mosto', props: addMostoSemMascaraProps }, // sem o saco de pão (o rosto desfigurado)
  caito_odio: { base: 'caito', props: (rig) => { addCaitoOdioProps(rig); rig.showProp('ears', true); } }, // Ódio Suprimido: rosto e braços trocados + orelhas pontudas (sem o revólver nem os óculos)
  guizo_et: { base: 'guizo', props: addGuizoETProps },
  guizo_bombado: { base: 'guizo', props: addGuizoBombadoProps }, // Distorcer Aparência: a versão bombada
  guizo_velho: { base: 'guizo', props: addGuizoVelhoProps }, // Distorcer Aparência: a versão velha
  juan_odio: { base: 'juan', props: addJuanOdioProps }, // Ódio do Diabo: garras de sangue, capuz e o olho vermelho
  carina_leone: { base: 'carina', props: addCarinaLeoneProps }, // Todos os Leone: mechas e olhos dourados, nunchaku dourado e o Grimório de Arnaldo
  beatrice_existida: { base: 'beatrice', props: addBeatriceExistidaProps }, // a Existida: a pele de textos, os olhos brancos, sem o Orpheu
  bran_inquebravel: { base: 'bran', props: addBranInquebravelProps }, // a fantasia de corvo do Samhain: a máscara de crânio e as penas
  mael_heroi: { base: 'mael', props: addMaelHeroiProps }, // a fantasia do Samhain: a máscara de casca, a gola de folhas e a capa
  zuri_guerreira: { base: 'zuri', props: addZuriGuerreiraProps }, // a fantasia do Samhain: o crânio de cervo, o capuz e a capa
  cathal_assombracao: { base: 'cathal', props: addCathalAssombracaoProps }, // v6.1.0: a Assombração de Cathal (o cutelo vira espírito)
  tadg_assombracao: { base: 'tadg', props: addTadgAssombracaoProps }, // v6.1.0: a Assombração de Tadg (a espada vira espírito)
  aed_assombracao: { base: 'aed', props: addAedAssombracaoProps }, // a Assombração de Aed: azul translúcido, sem o arco, as garras
  marban_tuatha: { base: 'marban', props: addMarbanTuathaProps }, // Marban — Tuatha Dé Danann: tudo desbotado em preto e cinza, mais alto, os dedos longos
  fergus_assombracao: { base: 'fergus', props: addFergusAssombracaoProps }, // a Assombração de Fergus: azul translúcido, sem o manto
  maedb_assombracao: { base: 'maedb', props: addMaedbAssombracaoProps }, // a Assombração de Maedb: o corpo azul translúcido e as chamas frias
  eileen_fantasia: { base: 'eileen', props: addEileenFantasiaProps }, // a fantasia do Samhain: o saco costurado, os galhos, o capuz preto e o escudo
  gwayne_morto: { base: 'gwayne', props: addGwayneMortoProps }, // a fantasia do Samhain: o crânio de lobo, a pele cinza e o poncho
  dante_aberto: { base: 'dante', props: addDanteAbertoProps }, // Olhos Abertos: olhos pretos, as faixas, as tatuagens e as orelhas pontudas
  mia_outro_final: { base: 'mia', props: addMiaOutroProps }, // O Outro Final: o Interventus e as mechas brancas
  jaser_desassombrado: { base: 'jaser', props: addDesassombradoProps }, // O Desassombrado: sem algemas, os elos quebrados e a chama verde
  cristino_desertor: { base: 'cristino', props: addCristinoDesertorProps }, // Tocado pela Coroa: rabiscos vermelhos e o rifle
  joui_shinokage: { base: 'joui', props: addJouiShinokageProps }, // sem a máscara, com a Shi no Kage (fase final)
  raziel_verdadeiro: { base: 'raziel', props: addRazielVerdadeiroProps }, // rasga as vestes: costelas, braços rasgados, a língua
  celestine_magistrada: { base: 'celestine', props: addCelestineMagistradaProps }, // a Máscara do Desespero no rosto
  amphitruo: { base: 'gaius', props: addAmphitruoProps }, // Amphitruo: o Gaius com a máscara da Relíquia de Energia e as chamas roxas
  kian_calamidade: { base: 'kian', props: addKianCalamidadeProps }, // a barba cheia e as faixas
  veritus_kian: { base: 'veritus', props: addVeritusKianProps }, // A Revelação: sem elmo, aura dourada, olhos amarelos
};

// todos os modelos que o jogo sabe montar (personagens e formas)
export const MODEL_IDS = [...Object.keys(BLENDER_MODELS), ...Object.keys(MODEL_VARIANTS)];

const loaded = {};
const loading = new Map(); // id → promessa do que está baixando
const used = new Map(); // id → quando foi pedido por último (trimModels)
let useClock = 0;
const baseOf = (id) => (MODEL_VARIANTS[id] ? MODEL_VARIANTS[id].base : id);

function loadModel(id, opts) {
  if (loaded[id] || !BLENDER_MODELS[id]) return Promise.resolve();
  if (!loading.has(id)) {
    const p = (async () => {
      const gltf = await loadWithRetry(import.meta.env.BASE_URL + BLENDER_MODELS[id].url, opts);
      if (gfxProfile().lite && !gltf.userData.lite) {
        gltf.userData.lite = true;
        try { const { simplifyScene } = await import('./lite.js'); await simplifyScene(gltf.scene); } catch (e) { console.warn(`Modelo ${id}: sem a versão simplificada`, e); }
      }
      loaded[id] = gltf;
    })().finally(() => loading.delete(id));
    loading.set(id, p);
  }
  return loading.get(id);
}

// ABRIR O JOGO (2026-12-22): só as invocações e armas (9 MB). Os lutadores vêm com a luta (ensureModels) — antes eram os 105 de
// uma vez, 100 MB na abertura e na memória.
export async function preloadModels() {
  await preloadNpcModels();
}

// os modelos destes ids (formas inclusive: a base delas), baixando os que faltam na frente da fila
export async function ensureModels(ids, onProgress) {
  const need = [...new Set(ids.map(baseOf))].filter((id) => BLENDER_MODELS[id]);
  let done = 0;
  await Promise.all(need.map(async (id) => {
    used.set(id, ++useClock);
    await loadModel(id);
    if (onProgress) onProgress(++done / need.length);
  }));
}

// PC: depois de aberto, o resto do elenco vai chegando no fim da fila, dois por vez (a primeira luta de cada um sai na hora).
// No celular não: gastaria os dados e a memória de quem vai usar dois.
export async function preloadRest() {
  const ids = Object.keys(BLENDER_MODELS).filter((id) => !BLENDER_MODELS[id].lazy && !loaded[id]);
  const worker = async () => {
    for (let id = ids.shift(); id; id = ids.shift()) {
      try { await loadModel(id, { later: true }); } catch (e) { console.warn(`Modelo ${id} adiado`, e); }
      await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 500 }) : setTimeout(r, 60)));
    }
  };
  await Promise.all([worker(), worker()]);
}

// CELULAR: solta os modelos parados há mais tempo, para a memória não crescer luta após luta. Só entre lutas.
export function trimModels(keep = [], max = 8) {
  const hold = new Set(keep.map(baseOf));
  const free = Object.keys(loaded).filter((id) => !hold.has(id)).sort((a, b) => (used.get(a) || 0) - (used.get(b) || 0));
  const out = free.slice(0, Math.max(0, free.length - Math.max(0, max - hold.size)));
  for (const id of out) {
    loaded[id].scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    delete loaded[id];
    forgetGLB(import.meta.env.BASE_URL + BLENDER_MODELS[id].url);
  }
  return out;
}

export function isModelLoaded(id) {
  return !!loaded[MODEL_VARIANTS[id] ? MODEL_VARIANTS[id].base : id];
}

export function buildModel(id) {
  const variant = MODEL_VARIANTS[id];
  const base = variant ? variant.base : id;
  const gltf = loaded[base];
  if (!gltf) {
    // faltou na lista da luta (models/needs.js): a luta segue com um corpo emprestado e o de verdade chega para a próxima
    const spare = Object.keys(loaded).find((k) => !BLENDER_MODELS[k].lazy);
    if (!spare) throw new Error(`Modelo não carregado: ${id}`);
    console.error(`Modelo ${id} pedido sem estar carregado; usando ${spare}`);
    ensureModels([id]).catch(() => {});
    return buildModel(spare);
  }
  const rig = rigFromGLB(gltf);
  const props = variant ? variant.props : BLENDER_MODELS[id] && BLENDER_MODELS[id].props;
  if (props) props(rig);
  return rig.finish();
}
