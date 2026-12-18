// Compact, short inventory labels keyed by the three dice (Brazilian edition, pp. 264–266).
import { itemFrom, sanitizeItem, rollD666 } from './items.js';
const rows = `Abre-latas|Álbum|Alto-falante partido|Andador|Aparador de cerca|Apito
Aquário vazio|Aspirador|Balas de morango|Bandeira rasgada|Bandeja|Baralho
Barbeador|Barbeador elétrico|Furadeira|Batom|Betoneira|Bíblia
Bijuterias|Boina|Bola vazia|Bola de borracha|Bola de tênis|Bolinhos
Bomba de bicicleta|Boneca|Boneco|Botas de borracha|Botas de caminhada|Botas femininas
Cabide|Cabo de rede|Cachecol|Cadeira articulada|Caderno ilustrado|Café solúvel
Cereais|Chocolates|Registradora|Jeans|Calota|Camisa 10
Camisa esportiva|Candelabro|Caneleira|Cano|Canudos|Carnê
Carranca|Carrinho de bebê|Carrinho de brinquedo|Carrinho de lanches|Carrinho de compras|Carta de amor
Cartão|Carteira|Cartola|Casaco acolchoado|Cavalete|CDs
Chapéu|Chave de roda|Chaveiro|Chiclete|Chupeta|Cofrinho
Colchonete|Cones|Controle remoto|Livro de RPG|Copo ilustrado|Corrente de bicicleta
Cortador de grama|Hidratante|Cuia|Cuíca|Dados|Desenho
Desodorante|Despertador|Detergente|Dinossauro|Disco de vinil|Dissertação
DVDs|Escada|Escova sanitária|Escova de dentes|Espada de brinquedo|Espelho
Esqueleto de plástico|Extensão|Extintor|Faca de mesa|Fichário|Fita isolante
VHS|Flauta|Flores artificiais|Fogos|Fones|Fórmula infantil
Micro-ondas|Foto de gato|Foto de família|Frigideira|Galinha de arame|Galo colorido
Garfo|Garrafa de uísque|Vinho contaminado|Garrafa esportiva|Garrafa plástica|Garrafa térmica
Gel|Gibi|Globo|Grampeador|Gravata|Grelha
Guarda-chuva|Guitarra|Haltere|Lâmpadas|Lanterna quebrada|Lenços
Lupa|Livro de colorir|Livro de matemática|Luminária de chão|Luminária de mesa|Lustre
Luva|Macacão|Macaco hidráulico|Macarrão|Cigarros|Maleta
Manete de totó|Máquina de escrever|Marcador|Máscara animal|Máscara de esqueleto|Máscara de mergulho
Máscara natalina|Máscara de solda|Medalha|Megafone|Moldura|Notebook
Óculos de natação|Meias|Pandeiro|Panela|Patim|Patins de gelo
Pato de borracha|Pé de cabra|Pente|Peruca|Pimenteiro|Pinga
Pipoca|Pinturas|Brinquedo de água|Pneu|Poltrona|Videogame
Pôster|Prancha de cerâmica|Prancha de surfe|Presas falsas|Quadro de bicicleta|Quebra-cabeça
Relógio de parede|Relógio quebrado|Rímel|Romance policial|Romance de fantasia|Fantasia de coelho
Roupa de mergulho|Fantasia de herói|Roupa de surfe|Roupa íntima|Sabão líquido|Sacos
Sais|Sapatos|Secador|Sementes|Sintetizador|Skate
Snorkel|Sofá|Suspensórios|Taças|Taco de hóquei|Tacho
Taco de beisebol|Taco de golfe|Talheres|Tapete|Teclado|Telefone
Termômetro|Tiara|Trator de brinquedo|Trem|TV|Urso de pelúcia
Varão|Vaso|Ventilador|Vestido|Vibrador|Walkman`.split(/[|\n]/);
export const salvageList = rows.map((name, i) => {
  const roll = 111 + Math.floor(i / 36) * 100 + (Math.floor(i / 6) % 6) * 10 + i % 6;
  return { name: roll + ' · ' + name, roll };
});
export function salvage(n, d, id) {
  if (!/^[1-6]{3}$/.test(n)) return null;
  const pt = rows[(Math.floor(n / 100) - 1) * 36 + ((Math.floor(n / 10) % 10) - 1) * 6 + (n % 10) - 1];
  const gear = {
    115: 'scrapknife',
    224: 'club',
    266: 'chain',
    344: 'scrapknife',
    364: 'club',
    461: 'club',
    641: 'bat',
    642: 'club',
  }[n];
  if (gear) return { ...itemFrom('gear', gear, d, id), pt };
  let res = {},
    note = '',
    skill = '';
  if ([146, 212, 356, 454].includes(n)) res.grub = d();
  if (n === 123) res.grub = 1;
  if (n === 536) res.booze = d();
  if ([163, 244, 613].includes(n)) {
    skill = 'endure';
    note = 'Somente contra frio';
  }
  if (n === 155) {
    skill = 'endure';
    note = 'Em caminhada';
  }
  if (n === 332) {
    skill = 'move';
    note = 'Ao escalar';
  }
  if (n === 413) note = 'Podridão +1 se beber';
  const units = [246, 262, 315, 331, 353, 354, 434, 634, 643].includes(n)
    ? d()
    : n === 436
      ? rollD666(d)
      : n === 616
        ? 10 * d() + d()
        : n === 253
          ? d() + d()
          : 0;
  if (units) note = units + ' unidades';
  if (n === 162) note = (d() + d()) * 30 + ' cm';
  return sanitizeItem(
    {
      name: pt,
      pt,
      key: 'd' + n,
      src: 'scrap',
      kind: 'scrap',
      weight: 1,
      res,
      note,
      notePt: note,
      skill,
      bonus: skill ? 1 : 0,
    },
    id,
  );
}
