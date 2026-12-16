// Interactive spots over the Ark's original camp props (public/camp.js, drawn by
// camp-art.js). Each entry names the prop by kind and anchor cell, so the
// highlight follows the drawn picture; `rect` (in cells) overrides it for
// places that are not a single prop. Fields follow the map-details contract:
//   look: { t, d }   examine card
//   shop: '<id>'     opens that shop (public/shops.js)
//   act:  '<kind>'   radio, board, well, jukebox, grave, scope, egg
// Easter eggs ('egg') keep their reveal text on the server (interact.js):
// this file only has the teaser everyone may read.
import { camp, dimensions, propWidth } from './camp.js';

export const ARK_SPOTS = [
  // ---- shops ----
  { key: 'banca-trocas', kind: 'stall', at: [64, 52], shop: 'feira',
    look: { t: 'Banca de Trocas', d: 'Toldo listrado, caixotes de lata e uma placa pintada à mão. O Mercante jura que tudo ali funciona.' } },
  { key: 'ferro-velho', kind: 'stall', at: [69, 61], shop: 'sucata',
    look: { t: 'Ferro-Velho', d: 'Uma montanha organizada de coisas desorganizadas. Cheira a óleo queimado e a oportunidade.' } },
  { key: 'bar-brasa', kind: 'stall', at: [72, 55], shop: 'birita',
    look: { t: 'Bar da Brasa', d: 'Um balcão de tábua sobre dois tambores, panela de caldo no fogo. Copos de lata pendurados num arame tilintam com o vento.' } },
  { key: 'oficina-onibus', kind: 'bus', at: [46, 51], shop: 'oficina',
    look: { t: 'Oficina no Ônibus', d: 'Um ônibus sem rodas virou bancada. Faíscas saem pelas janelas quebradas e alguém xinga lá dentro.' } },
  { key: 'tenda-enfermaria', kind: 'tent', at: [43, 35], shop: 'enfermaria',
    look: { t: 'Tenda da Enfermaria', d: 'Lona remendada com faixas brancas. Lá dentro, ferro em brasa, pano fervido e um cheiro de álcool forte.' } },
  { key: 'caixa-dagua', kind: 'tower', at: [97, 21], shop: 'agua',
    look: { t: 'Caixa-d’água', d: 'Um tanque azul sobre pernas de ferro. A torneira pinga num balde, e cada gota tem dono.' } },

  // ---- things to do ----
  { key: 'vitrola', kind: 'stall', at: [80, 63], act: 'jukebox',
    look: { t: 'Vitrola de Manivela', d: 'Uma caixa de som remendada com fita e um disco riscado. Gire a manivela e torça.' } },
  { key: 'mural-oficina', kind: 'sign', at: [40, 57], act: 'board',
    look: { t: 'Mural de Recados', d: 'Papéis presos com prego, cuspe e esperança. Alguns estão escritos dos dois lados.' } },
  { key: 'mural-praca', kind: 'sign', at: [87, 61], act: 'board',
    look: { t: 'Quadro da Praça', d: 'Um pedaço de porta pregado num poste, coberto de recados e boatos.' } },
  { key: 'antena', kind: 'tower', at: [93, 85], act: 'radio',
    look: { t: 'Torre da Antena', d: 'Fios descem da torre até uma caixa de rádio que chia sozinha. Às vezes, entre o chiado, alguém fala.' } },
  { key: 'luneta-vigia', kind: 'tower', at: [41, 17], act: 'scope',
    look: { t: 'Torre de Vigia', d: 'Uma luneta presa no parapeito aponta para a Zona. O vigia deixa olhar, desde que ninguém toque no foco.' } },
  { key: 'placa-ausentes', kind: 'sign', at: [17, 72], act: 'grave',
    look: { t: 'Placa dos Ausentes', d: 'Nomes riscados a faca numa chapa de metal. Quem sai em expedição e não volta ganha uma linha aqui.' } },
  { key: 'cisterna', rect: { x: 96, y: 15, w: 3, h: 3 }, act: 'well',
    look: { t: 'Cisterna', d: 'Água parada, coberta por uma tela. Uma caneca de lata presa numa corrente espera o próximo sedento.' } },

  // ---- places to look at ----
  { key: 'pastel', kind: 'stall', at: [56, 56], look: { t: 'Banca de Pastel', d: 'Massa frita em óleo de motor (dizem que é de cozinha). O recheio é surpresa, inclusive para a cozinheira.' } },
  { key: 'frutas', kind: 'stall', at: [60, 62], look: { t: 'Banca de Frutas', d: 'Maçãs pequenas, tortas e brilhantes demais. A placa diz FRUTAS; o contador Geiger da vizinha diz outra coisa.' } },
  { key: 'palco-arena', rect: { x: 60, y: 38, w: 7, h: 3 }, look: { t: 'Palco da Arena', d: 'Tábuas, caixas de som mortas e bandeiras com o sol. Aqui se discursa, se luta e, às vezes, se canta.' } },
  { key: 'tanque-gerador', kind: 'tower', at: [102, 56], look: { t: 'Tanque do Gerador', d: 'A água daqui esfria o motor que acende as luzes da praça. Tem um aviso: NÃO BEBER. Alguém riscou o NÃO.' } },
  { key: 'tenda-anciao', kind: 'tent', at: [58, 18], look: { t: 'Tenda do Ancião', d: 'A maior lona da Arca, com amuletos de osso na entrada. Lá dentro se fala baixo e se decide alto.' } },
  { key: 'armario-vigia', rect: { x: 43, y: 19, w: 1, h: 1 }, look: { t: 'Armário de Ferro', d: 'Pesado demais para o tamanho dele. O chão em volta está gasto, como se alguém o arrastasse de vez em quando.' } },
  { key: 'casco', kind: 'hulk', at: [120, 64], look: { t: 'Casco do Navio', d: 'Um navio encalhado há gerações. A ferrugem escorre como cera de vela pelo costado.' } },
  { key: 'onibus-ferroviario', kind: 'bus', at: [63, 81], look: { t: 'Vagão do Pátio', d: 'Um ônibus que alguém tentou pôr nos trilhos. Não deu certo, mas ninguém desistiu da ideia.' } },
  { key: 'varal', kind: 'line', at: [51, 68], look: { t: 'Varal', d: 'Roupas remendadas secando ao vento. Uma meia solitária balança, órfã do par.' } },

  // ---- easter eggs ----
  { key: 'garrafa', kind: 'boat', at: [109, 72], act: 'egg',
    look: { t: 'Barco Encalhado', d: 'Algo brilha preso entre as tábuas do fundo.' } },
  { key: 'boneca', kind: 'stack', at: [49, 93], act: 'egg',
    look: { t: 'Pilha de Sucata', d: 'Um par de olhos de vidro observa você do alto da pilha.' } },
  { key: 'placar', kind: 'bus', at: [34, 10], act: 'egg',
    look: { t: 'Ônibus Coberto de Riscos', d: 'Marcas de faca cobrem o teto por dentro, em colunas organizadas.' } },
];

// drawn height of each prop kind, in sprite pixels (see camp-art.js)
const HEIGHT = { tent: 44, stall: 47, bus: 34, tower: 68, boat: 40, fire: 20, line: 26, sign: 22, hulk: 70, stack: 62 };

// the area a spot covers, in cells (fractions allowed: it follows the picture)
export function arkRect(spot) {
  if (spot.rect) return spot.rect;
  const [x, y] = spot.at;
  const prop = camp.find((p) => p.kind === spot.kind && p.x === x && p.y === y) || { kind: spot.kind, x, y, size: 1 };
  const w = propWidth(prop), scale = w / dimensions[prop.kind][0];
  const h = (HEIGHT[prop.kind] || 30) * scale;
  const bottom = y + 13 / 16 + 0.15;
  return { x: x + 0.5 - w / 2, y: bottom - h, w, h };
}
