// Fixed scenery for Vozes da Arca. Actors, handouts, discoveries and votes
// belong to the GM. Reopening the factory must work for either visit.
export function voices(m, env) {
  const put = (...list) => {
    for (const [type,x,y,v=1] of list) m.prop(type,x,y,1,1,v);
  };
  if (env === 'arca') {
    // Serve from the east side of the stall. The queue runs south from
    // the merchant, with the old sign still at the arena entrance.
    put(['radio',66,52], ['paper',67,52], ['pan',66,53], ['cup',67,53]);
    // A small tribute by the old sign, without revealing whose voice is heard.
    put(['flower',58,50], ['candle',59,50]);
  }
  if (env === 'fabricas') {
    // A stranded carriage on sleepers next to the freight line, with the
    // bell outside and an unobstructed route through the sliding doors.
    m.building({env,name:'Vagão sem rodas',x:55,y:107,w:18,h:6,
      wall:'h',floor:'N',door:'s',roof:2,windows:false,props:['lamp','chain']});
    const sign = m.details.find(d=>d.type==='sign' && d.x===65 && d.y===114);
    sign.y = 115;
    put(['bell',62,113],['rope',61,113],['radio',59,110],['tape',60,110],
        ['bowl',66,111],['bowl',67,111],['battery',58,110]);
    // Follow the power plant pipe south. The fourth crossing opens onto
    // the pump room. The rear door leads out along the eastern fence.
    m.building({env,name:'Casa das bombas',x:147,y:87,w:14,h:9,
      wall:'#',floor:'x',door:'s',back:'e',props:['gauge','pipe','toolbox','valve']});
    m.rect(138,99,26,3,'w',true);
    for (const x of [140,144,148,152]) {
      m.rect(x,99,2,3,'k',true);
      put(['arch',x,101]);
    }
    // Closed intake and discharge gratings at the ends of the channel.
    for(const x of [137,164]) for(let y=99;y<=101;y++) m.put(x,y,'f');
    m.label(140,103,'Canal dos quatro arcos');
    put(['pump',151,91],['valve',152,91],['gauge',153,91],['pipe',151,92],
        ['pipe',151,93],['pipe',151,94],['pipe',151,96],['pipe',151,97],
        ['pipe',151,98],['bottle',157,93],['bucket',158,93],['sign',162,91]);
  }
  if (env === 'ruinas_intactas') {
    // Relay on the south wall of the telephone exchange. Sira can stand
    // between the equipment and the building, clear of the western door.
    m.prop('relay',123,66,2,3,1);
    put(['wire',122,68],['battery',121,68],['terminal',121,67],
        ['satellite',125,66],['tape',122,67],['sign',126,69]);
    m.label(123,70,'Torre de retransmissão');
  }
}

// The six chambers have different functions. Keep the central paths,
// cupboard exit, ritual fires and positions of the three residents clear.
export function chambers(f,cols) {
  const rows = [
    ['rope',41,17],['bucket',42,17],['lamp',45,18],
    ['bed',49,33],['bed',49,35],['bed',63,33],['bed',63,35],
    ['cup',50,33],['lamp',62,33],['rug',56,35],
    ['banner',76,21],['banner',78,21],['candle',75,23],['candle',79,23],
    ['plaque',77,22],['rug',77,25],
    ['wire',71,51],['terminal',70,51],['battery',72,52],['gauge',83,56],
    ['pump',38,59],['valve',38,60],['pipe',38,61],['bucket',43,62],['bottle',44,62],
    ['archive',54,69],['archive',55,69],['archive',65,69],['archive',66,69],
    ['paper',56,70],['journal',64,70],['candle',63,70],['tape',65,71],
  ];
  const tiles = f.tiles.split('');
  for (const [type,x,y] of rows) {
    const i = y*cols+x;
    if (tiles[i] !== 'x') throw Error('Chamber prop off floor: '+type+' '+x+','+y);
    if (type === 'bed') tiles[i]='Q';
    if (type === 'archive') tiles[i]='J';
    f.details.push({type,x,y,w:1,h:1,v:1});
  }
  f.tiles = tiles.join('');
}
