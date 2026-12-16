// The large props of each place, several squares each (see PROP_INFO in
// public/world-art.js): [type, x, y, variant]. The point is a wish: the
// build puts each one at the nearest spot where it fits (kit.mjs big()),
// clear of doors, stairs, finds and other props. Variants 7-9 are worn or
// broken (a dead tree, a wrecked car).
export const LARGE = {
  campo: [['cart', 60, 80, 0], ['cart', 100, 70, 1], ['watertower', 82, 36, 1], ['bigtree', 36, 50, 0], ['bigtree', 64, 54, 2], ['bigtree', 112, 30, 1], ['stall', 30, 72, 0]],
  cratera: [['firebarrel', 44, 22, 0], ['watertower', 40, 16, 9], ['tank', 120, 108, 2], ['car', 16, 40, 8]],
  // the motorway jam: what was left when the ash came, nose to tail down the old lanes
  deserto: [['firebarrel', 80, 79, 0], ['firebarrel', 120, 64, 9], ['car', 30, 89, 8], ['bus', 40, 83, 9], ['car', 52, 79, 7], ['car', 63, 74, 3], ['bus', 72, 68, 8], ['truck', 86, 62, 9], ['bigtree', 100, 30, 8], ['bigtree', 30, 30, 9], ['watertower', 120, 70, 8], ['car', 97, 58, 9], ['truck', 108, 52, 8], ['car', 142, 37, 9]],
  fabricas: [['press', 50, 16, 0], ['press', 68, 16, 2], ['press', 86, 16, 8], ['truck', 100, 84, 1], ['truck', 116, 84, 3], ['truck', 132, 84, 8],
    ['tank', 62, 84, 0], ['tank', 70, 84, 2], ['watertower', 150, 44, 1], ['car', 40, 40, 4], ['car', 46, 40, 8]],
  mata_densa: [['bigtree', 40, 20, 0], ['bigtree', 90, 30, 1], ['bigtree', 60, 80, 0], ['bigtree', 30, 80, 2], ['bigtree', 100, 60, 1],
    ['bigtree', 140, 60, 0], ['bigtree', 80, 100, 2], ['bigtree', 140, 110, 1]],
  mata_morta: [['firebarrel', 60, 40, 9], ['bigtree', 40, 30, 7], ['bigtree', 90, 40, 8], ['bigtree', 60, 90, 9], ['bigtree', 120, 80, 7], ['bigtree', 130, 20, 8]],
  matagal: [['cart', 96, 86, 0], ['bigtree', 50, 30, 1], ['bigtree', 100, 40, 0], ['bigtree', 60, 70, 2], ['car', 40, 100, 6], ['stall', 90, 80, 1]],
  pantano: [['tank', 114, 28, 2], ['tank', 120, 28, 1], ['bigtree', 40, 40, 1], ['bigtree', 90, 90, 1], ['boat', 60, 70, 3]],
  povoado: [['cart', 74, 60, 0], ['firebarrel', 98, 66, 0], ['stall', 80, 58, 0], ['stall', 86, 58, 1], ['stall', 92, 58, 2], ['stall', 80, 64, 1], ['bigtree', 70, 66, 0],
    ['bigtree', 110, 50, 2], ['car', 50, 70, 3], ['car', 130, 70, 8], ['watertower', 30, 40, 1]],
  ruinas_desabando: [['firebarrel', 64, 66, 0], ['firebarrel', 44, 46, 8], ['bus', 60, 60, 8], ['car', 40, 40, 7], ['car', 100, 90, 9], ['truck', 120, 40, 8]],
  ruinas_deterioradas: [['firebarrel', 76, 106, 0], ['cart', 60, 90, 2], ['bus', 70, 100, 9], ['truck', 120, 100, 8], ['bigtree', 40, 80, 8]],
  ruinas_encobertas: [['firebarrel', 56, 76, 0], ['bigtree', 40, 40, 1], ['bigtree', 100, 60, 0], ['bigtree', 70, 100, 2], ['car', 120, 30, 9], ['bus', 50, 70, 9]],
  ruinas_intactas: [['car', 56, 45, 1], ['car', 105, 45, 3], ['car', 56, 85, 0], ['car', 105, 85, 4], ['bus', 60, 42, 0], ['stall', 66, 66, 2]],
  // the special sectors (special.mjs): what the rulebook puts there
  esp_estacao: [['pod', 134, 46, 0], ['pod', 92, 70, 2], ['tank', 128, 100, 8], ['watertower', 160, 56, 9], ['boat', 40, 90, 3], ['bigtree', 84, 36, 7]],
  esp_outra_arca: [['bus', 100, 108, 8], ['bus', 112, 108, 9], ['car', 30, 50, 8], ['car', 160, 80, 9], ['truck', 40, 108, 8], ['firebarrel', 70, 74, 0], ['watertower', 140, 76, 9], ['cart', 110, 86, 1]],
  esp_culto_nova: [['altar', 112, 72, 0], ['bigtree', 150, 20, 7], ['bigtree', 20, 110, 8], ['cart', 30, 80, 2], ['watertower', 150, 66, 9]],
  esp_helldrivers: [['bike', 60, 56, 0], ['bike', 64, 56, 1], ['bike', 68, 56, 0], ['truck', 126, 84, 1], ['car', 56, 80, 4], ['car', 160, 76, 8], ['bus', 150, 106, 9], ['firebarrel', 30, 70, 0], ['tank', 160, 46, 8]],
  esp_castelo: [['throne', 139, 57, 0], ['boat', 30, 40, 2], ['boat', 24, 120, 3], ['cart', 20, 80, 1], ['stall', 92, 74, 1], ['stall', 98, 64, 2], ['firebarrel', 22, 50, 0]],
};
