import { usableWeapon } from './combat-stats.js';

export const say = (pt,en) => document.documentElement.lang === 'en' ? en : pt;

export function loadout(s,b,e) {
  const title = !b.action ? say('Sem ação · somente consulta','Action spent · inspect only') : say('Trocar arma · 1 ação · sem ataque','Switch weapon · 1 action · no attack');
  const list = s.items.filter(i=>['fight','shoot'].includes(i.skill));
  return '<div class="tx-load"><strong>'+title+'</strong>'+list.map(i=>{
    const current = i.id === b.selected;
    const reserve = i.ammo ? s.res.bullets : i.key==='flamer' ? s.res.booze : i.doses;
    const status = !usableWeapon(i) ? say('Indisponível','Unavailable') :
      reserve===0 ? say('Sem munição','No ammo') : b.reload[i.id] ? say('Recarregar','Reload') : say('Pronta','Ready');
    const replaced = !i.slot && s.items.find(o=>o.slot==='main');
    return '<button data-order="swap" data-item="'+e(i.id)+'" '+(current || !usableWeapon(i) || !b.action ? 'disabled':'')+'>'+
      '<b>'+(current?'✓ ':'')+e(i.pt || i.name)+'</b><span>'+say('Dano ','Damage ')+(i.dmg || 1)+' · +'+(i.bonus||0)+
      ' · '+e(i.range || 'arm')+' · '+status+(reserve!=null?' ×'+reserve:'')+
      (replaced?say(' · guarda ',' · stows ')+e(replaced.pt||replaced.name):'')+'</span></button>';
  }).join('')+(list.length?'':say('Sem armas','No weapons'))+'</div>';
}

export function recap(S, e, expanded=false) {
  const rows = (S.table.fight || S.table.outcome)?.recap;
  if (!rows?.length) return '';
  const name = key => e(S.tokens.find(t=>t.id===key && !t.hidden)?.label || '?');
  const totals = new Map(), dealt = new Map();
  const lines = rows.map(row=>{
    const parts = row.changes.map(({from,to,loss,attr})=>{
      if (from && from!==to && loss>0 && attr==='str') dealt.set(from,(dealt.get(from)||0)+loss);
      const hit = row.effects?.find(h=>h.to===to && attr==='str');
      if (loss>0 && attr==='str') totals.set(to,(totals.get(to)||0)+loss);
      return (from && from!==row.from ? name(from)+' → ' : '')+name(to)+' '+(loss>0?'−':'+')+Math.abs(loss)+' '+attr.toUpperCase()+
        (hit?.blocked?' ('+hit.incoming+' − '+hit.blocked+' 🛡)':'');
    });
    if (row.target && !row.changes.some(c=>c.to===row.target && ['str','veh'].includes(c.attr)))
      parts.unshift(name(row.target)+' '+(row.hit?say('Bloqueou','Blocked'):say('Errou','Miss')));
    return '#'+row.round+' '+name(row.from)+' → '+parts.join(' · ');
  });
  return '<details class="tx-recap" '+(expanded?'open':'')+'><summary>'+lines.at(-1)+'</summary>'+
    '<b>'+say('Dano recebido','Damage taken')+' · '+[...totals].map(([key,n])=>name(key)+' −'+n).join(' · ')+'</b>'+
    '<div>'+say('Dano causado','Damage dealt')+' · '+[...dealt].map(([key,n])=>name(key)+' '+n).join(' · ')+'</div>'+
    lines.slice(0,-1).reverse().map(line=>'<div>'+line+'</div>').join('')+'</details>';
}
