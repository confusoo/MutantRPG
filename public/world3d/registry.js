export const rigged = [
  'enforcer',
  'gearhead',
  'stalker',
  'fixer',
  'doghandler',
  'chronicler',
  'boss',
  'slave',
  'arkmutant',
  'merchant',
  'medic',
];
export const landmarks = ['watertower', 'bar', 'fieldtent'];
const roles = new Map(
  Object.entries({
    mechanic: 'gearhead',
    trader: 'merchant',
    scribe: 'chronicler',
    archivist: 'chronicler',
    chief: 'boss',
    helldriver: 'gearhead',
    dealer: 'fixer',
    scrappirate: 'stalker',
    piratecaptain: 'boss',
    nomad: 'stalker',
    exile: 'slave',
    novice: 'arkmutant',
    elder: 'chronicler',
    oracle: 'chronicler',
    gardener: 'gearhead',
  }),
);
export function roleOf(id) {
  return id ? roles.get(id) || id : 'arkmutant';
}
