// The story of each place on the table (data in zone-lore.js): players ask for
// the place they are in and get its public part; the GM gets everything. The
// GM can also set off a place's signature moment (the silo lid opening, the
// hawk's cry, the ship lurching): everyone hears it, the map shakes or flashes,
// and the log says what happened.
import { LORE, loreFor } from './zone-lore.js';
import { activeSector } from './sectors.js';

// the signature moments: sound for every browser, an optional shake, a log line
export const MOMENTS = {
  silo: { env: 'esp_culto_nova', label: 'A chapa se abre', shake: 'quake', log: 'Com um estrondo de metal, a grande chapa desliza. Vapor sobe do fundo, e vozes cantam lá embaixo.' },
  chant: { env: 'esp_culto_nova', label: 'Cantos do culto', log: 'Um canto em uníssono sobe do chão, em transe, sem pausa para respirar.' },
  hawk: { env: 'esp_estacao', label: 'O Gavião grita', log: 'Um grito agudo desce do alto da chaminé. Uma sombra enorme passa sobre a água.' },
  deep: { env: 'esp_estacao', label: 'O Profundo acorda', shake: 'quake', log: 'A água dos tanques ferve. Algo imenso se revira no saguão dos poços.' },
  searchlight: { env: 'esp_outra_arca', label: 'O holofote acha vocês', shake: 'flash', log: 'O cone do holofote para em cima de vocês. Lá em cima do muro, armas se viram.' },
  shot: { env: 'esp_outra_arca', label: 'Tiro de aviso', log: 'Um tiro passa por cima das cabeças. Uma voz grossa de mulher manda parar.' },
  engines: { env: 'esp_helldrivers', label: 'Motores roncando', log: 'Dezenas de motores roncam ao mesmo tempo. Os Helldrivers vão sair.' },
  explosion: { env: 'esp_helldrivers', label: 'Tanque explode', shake: 'boom', log: 'Um tanque de combustível explode. O fogo corre pelo estacionamento; a fumaça se vê a quilômetros.' },
  lurch: { env: 'esp_castelo', label: 'O navio aderna', shake: 'quake', log: 'Um trovão sacode o Castelo, e o navio inteiro se inclina. No Mercado, todos correm para os barcos.' },
  horn: { env: 'esp_castelo', label: 'Apito do Brasão de Aço', log: 'O apito rouco do Brasão de Aço ecoa na baía.' },
  gate: { env: 'esp_delta', label: 'O portão se abre', shake: 'quake', log: 'O leitor apita, a luz fica verde, e o portão de aço sobe para dentro da rocha. Uma voz gravada dá boas-vindas "aos convocados do Projeto Éden".' },
  sonar: { env: 'esp_delta', label: 'Luzes apagam, cliques no escuro', log: 'As luzes do corredor morrem de uma vez. No escuro, cliques curtos e ritmados vêm de várias direções.' },
  countdown: { env: 'esp_delta', label: 'Contagem do foguete', shake: 'quake', log: 'Uma sirene grave enche o poço do silo. Uma voz calma começa a contar: dez minutos para o lançamento.' },
};

export function registerLore(on, { addLog, broadcast, emitRoom }) {
  // a player gets only the place they are in (and the Ark); the GM any place
  on('lore:get', {}, (room, p, { env } = {}) => {
    const here = activeSector(room)?.env;
    const want = String(env || here || '');
    if (!LORE[want]) return { lore: null };
    if (!p.isGM && want !== here && want !== 'arca') return { error: 'Você não está nesse lugar.' };
    const moments = p.isGM ? Object.entries(MOMENTS).filter(([, m]) => m.env === want).map(([id, m]) => ({ id, label: m.label })) : undefined;
    return { lore: loreFor(want, p.isGM), env: want, moments };
  });
  on('lore:moment', { gm: true }, (room, _p, { id } = {}) => {
    const m = MOMENTS[id];
    if (!m) return { error: 'Momento desconhecido.' };
    emitRoom(room, 'lore:moment', { id });
    if (m.shake) emitRoom(room, 'scene:shake', { kind: m.shake });
    addLog(room, { type: 'system', text: '✦ {text}', args: { text: m.log } });
    broadcast(room);
    return { ok: true };
  });
}
