// Pitch and formant offsets are semitones. Other controls are percentages.
export const controls = {
  pitch: ['Tom', -12, 12], formant: ['Timbre', -8, 8], rasp: ['Aspereza'], mix: ['Intensidade'],
  air: ['Sopro'], resonance: ['Ressonância', -100, 100], tremor: ['Tremor'], metal: ['Metálico'],
  double: ['Voz dupla'], echo: ['Eco'], room: ['Reverberação'], distortion: ['Distorção'],
};

export function settings(values = {}) {
  const result = {};
  for (const [key, [, min = 0, max = 100]] of Object.entries(controls)) {
    const v = values[key];
    result[key] = Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : key === 'mix' ? 100 : 0;
  }
  return result;
}

export const PRESETS = [];
function group(category) {
  return (id, icon, name, values, fx = {}) => PRESETS.push({ id, icon, name, category, values: settings(values), fx });
}

const classic = group('Clássicas');
classic('natural', '🙂', 'Natural', {});
classic('monstro', '👹', 'Monstro', { pitch:-8, formant:-7, resonance:-85, distortion:42 }, { high:3200 });
classic('criatura', '🐀', 'Criatura', { pitch:9, formant:8, resonance:48 }, { low:320 });
classic('robo', '🤖', 'Robô', { metal:90 }, { low:380, high:2700, hz:55 });
classic('radio', '📻', 'Rádio', { distortion:70 }, { low:550, high:2700, hiss:.012 });
classic('caverna', '🕳️', 'Caverna', { pitch:-2, formant:-2, echo:70, room:72 });
classic('vozes', '🌀', 'Vozes', { double:90, room:50, air:25 }, { interval:4, chorus:true });

const human = group('Humanos');
human('anciao', '👴', 'Ancião', { pitch:-1, formant:1, tremor:35, air:24, rasp:30 });
human('jovem', '🧑', 'Jovem', { pitch:4, formant:3, resonance:16 });
human('chefe', '⚔️', 'Chefe de guerra', { pitch:-4, formant:-3, rasp:39, resonance:-50, distortion:12 });
human('narrador', '📖', 'Narrador', { pitch:-2, formant:-2, resonance:-32, room:12 });
human('estranho', '🕵️', 'Estranho', { pitch:-3, formant:4, air:34, resonance:35 });

const mutant = group('Mutantes');
mutant('bruto', '🦍', 'Bruto', { pitch:-6, formant:-4, rasp:80, resonance:-68 });
mutant('inseto', '🪲', 'Inseto', { pitch:6, formant:7, metal:60, tremor:70, resonance:82 }, { hz:116, speed:27 });
mutant('reptil', '🦎', 'Réptil', { pitch:-4, formant:2, air:70, rasp:45, resonance:55 }, { low:200 });
mutant('rato', '🐁', 'Homem-rato', { pitch:5, formant:6, rasp:48, tremor:33 }, { speed:11 });
mutant('duplo', '👥', 'Duas cabeças', { pitch:-3, formant:-2, double:100 }, { interval:7, delay:.085 });

const spirit = group('Sobrenatural');
spirit('fantasma', '👻', 'Fantasma', { pitch:3, formant:1, room:97, air:64, echo:44 });
spirit('demonio', '😈', 'Demônio', { pitch:-9, formant:-6, double:76, distortion:60, rasp:66 }, { interval:12 });
spirit('possesso', '🧿', 'Possuído', { pitch:1, formant:-5, double:90, tremor:64, room:40 }, { interval:-8, speed:8 });
spirit('sussurro', '🌬️', 'Sussurro', { air:95, room:24, resonance:30 }, { low:340 });
spirit('deus', '🌌', 'Deus antigo', { pitch:-7, formant:-8, double:92, room:100, echo:55, resonance:-80 }, { interval:7, chorus:true });

const machine = group('Máquinas');
machine('androide', '🦾', 'Androide', { pitch:2, formant:-1, metal:36, double:46 }, { hz:85, interval:.35 });
machine('quebrado', '🔧', 'Robô avariado', { metal:87, tremor:94, distortion:62 }, { hz:72, speed:13, high:2300 });
machine('ia', '💠', 'IA supervisora', { pitch:4, formant:2, metal:25, room:34, echo:19 }, { hz:148 });
machine('ciborgue', '⚙️', 'Ciborgue', { pitch:-4, formant:-2, metal:56, distortion:30, double:46 }, { interval:5, hz:38 });

const zone = group('Zona');
zone('mascara', '😷', 'Máscara de gás', { air:50, resonance:60, distortion:28 }, { low:230, high:1550 });
zone('interfone', '📢', 'Interfone', { resonance:88, distortion:46, echo:26 }, { low:720, high:3500, time:.09 });
zone('avaria', '📡', 'Rádio avariado', { tremor:98, distortion:95, metal:24 }, { low:600, high:2100, speed:9, hiss:.045 });
zone('agua', '🌊', 'Submerso', { pitch:-2, formant:-5, tremor:64, room:66, double:60 }, { high:790, speed:3, interval:.6 });
zone('infectado', '🧟', 'Infectado', { pitch:-5, formant:3, rasp:92, air:37, tremor:48, distortion:32 });
