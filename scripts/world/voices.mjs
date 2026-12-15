// Fixed scenery for Vozes da Arca. Actors, handouts, discoveries and votes
// belong to the GM. Reopening the factory must work for either visit.
export function voices(m, env) {
  const put = (...list) => {
    for (const [type,x,y,v=1] of list) m.prop(type,x,y,1,1,v);
  };
  // One footprint for each counter, including its smaller tabletop objects.
  const counter = (x,y,top,metal=false) => {
    m.prop('counter',x,y,2,1,metal?1:0);
    m.details.at(-1).top=top;
  };
  if (env === 'arca') {
    // Serve from the east side of the stall. The queue runs south from
    // the merchant, with the old sign still at the arena entrance.
    m.put(64,53,'.'); // clear the tree growing through the front awning
    m.put(62,53,'.');
    counter(66,52,['radio','paper','pan','cup']);
    // A small tribute by the old sign, without revealing whose voice is heard.
    put(['flower',58,50], ['candle',59,50]);
  }
  if (env === 'fabricas') {
    // A stranded carriage on sleepers next to the freight line, with the
    // bell outside and an unobstructed route through the sliding doors.
    m.building({env,name:'Vagão sem rodas',x:55,y:107,w:18,h:6,
      wall:'U',floor:'N',door:'s',roof:2,windows:false,props:[]});
    const sign = m.details.find(d=>d.type==='sign' && d.x===65 && d.y===114);
    sign.y = 115;
    counter(58,108,['battery','radio','tape']);
    put(['lamp',56,108],['chain',71,108],['chair',59,109],
        ['bowl',66,110],['bowl',67,110],['rug',67,109],
        ['bellpost',62,113],['crate',70,111],['sack',69,111]);
    // The sill sits on sleepers beside the rails, clear of the track.
    for(let x=55;x<73;x++) if(x!==62) m.put(x,113,'N');
    // Follow the power plant pipe south. The fourth crossing opens onto
    // the pump room. The rear door leads out along the eastern fence.
    m.building({env,name:'Casa das bombas',x:147,y:87,w:14,h:9,
      wall:'#',floor:'x',door:'s',back:'e',props:[]});
    m.rect(138,99,26,3,'w',true);
    for (const x of [140,144,148,152]) {
      m.rect(x,99,2,3,'k',true);
      m.prop('crossing',x,99,2,3,1);
    }
    // Closed intake and discharge gratings at the ends of the channel.
    for(const x of [137,164]) for(let y=99;y<=101;y++) m.put(x,y,'f');
    m.label(140,103,'Canal dos quatro arcos');
    // Keep the walk from the bridge to both exits dry.
    m.rect(152,96,9,3,'l',true);
    m.prop('manifold',151,91,3,1,1);
    // Straight intake on both sides of the foundation, no loose pipe icons.
    for(const y of [92,96]) m.prop('intake',151,y,1,3,1);
    counter(157,88,['toolbox','wrench','gauge'],true);
    put(['generator',148,88],['battery',149,88],['locker',159,94],
        ['lamp',148,94],['bucket',150,91],['sign',162,91]);
  }
  if (env === 'ruinas_intactas') {
    // Relay on the south wall of the telephone exchange. Sira can stand
    // between the equipment and the building, clear of the western door.
    m.prop('relay',123,66,2,3,1);
    counter(121,68,['terminal','tape','battery'],true);
    put(['chair',121,69],['sign',126,69]);
    // Service pad and spur to the exchange, clear of the staging area.
    for (let y=64;y<=69;y++) for(let x=120;x<=125;x++)
      if(m.get(x,y)==='l')m.put(x,y,'x');
    m.prop('feed',124,64,1,2,1);
    m.label(123,70,'Torre de retransmissão');
  }
}

// The six chambers have different functions. Keep the central paths,
// cupboard exit, ritual fires and positions of the three residents clear.
export function chambers(f,cols) {
  const rows = [
    ['rope',41,17],['bucket',42,17],['lamp',45,18],
    ['bed',49,33],['bed',49,35],['bed',63,33],['bed',63,35],
    ['lamp',50,33],['lamp',62,33],['rug',50,35],['rug',62,35],
    ['banner',76,21],['banner',78,21],['candle',75,23],['candle',79,23],
    ['plaque',77,22],['rug',77,25],
    ['wire',72,52],['chair',71,52],['lamp',83,56],
    ['pump',38,59],['bucket',38,60],['rope',44,62],
    ['archive',54,69],['archive',55,69],['archive',65,69],['archive',66,69],
    ['chair',56,71],['chair',64,71],['lamp',63,69],
  ];
  const tiles = f.tiles.split('');
  for (const [type,x,y] of rows) {
    const i = y*cols+x;
    if (tiles[i] !== 'x') throw Error('Chamber prop off floor: '+type+' '+x+','+y);
    if (type === 'bed') tiles[i]='Q';
    if (type === 'archive') tiles[i]='J';
    f.details.push({type,x,y,w:1,h:1,v:1});
  }
  for (const [x,y,top] of [[70,51,['terminal','battery','gauge']],
    [55,70,['paper','journal']],[64,70,['candle','tape']]]) {
    for(let u=x;u<x+2;u++){
      if(tiles[y*cols+u]!=='x')throw Error('Desk overlaps chamber at '+u+','+y);
      tiles[y*cols+u]='Q';
    }
    f.details.push({type:'counter',x,y,w:2,h:1,v:y===51?1:0,top});
  }
  f.tiles = tiles.join('');
}
