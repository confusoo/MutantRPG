import { faceCamera } from './world3d/projection.js';
import { iconSvg } from './tokens.js';
import { weaponArt } from './field-art.js';
import { portraitUrl } from './portraits.js';
import { itemIconSvg } from './item-icons.js';

export function battleView(view, dock, escape) {
  const rail = document.createElement('div');
  rail.className = 'battle-rail';
  rail.dataset.noi18n = '';
  view.c.parentElement.append(rail);
  let speed = 1, tween, home, units = [], last, state;
  let timer, loss, detached=false, origin, returnTimer;
  const cancel = () => { clearTimeout(timer); home = tween = null; };
  function impact(result) {
    if (result.damage && !view.reducedMotion?.matches) loss = { id:result.to, amount:result.damage, start:performance.now(), duration:780/speed };
    clearTimeout(timer);
    timer = setTimeout(restore,560/speed);
  }
  function detach() {
    clearTimeout(returnTimer);
    if (state?.table.fight) detached=true;
    cancel();
  }
  view.c.addEventListener('wheel', detach, { passive: true });
  view.c.addEventListener('pointermove', ev => { if (ev.buttons) detach(); });
  function glide(to) {
    if (!view.cam) return;
    if (view.reducedMotion?.matches) {
      Object.assign(view.cam, to);
      view.dirty = true;
      return;
    }
    tween = { from: {...view.cam}, to, start: performance.now(), ms: 320 / speed };
  }
  function frame(a, b = a) {
    clearTimeout(timer);
    if (!view.cam || !a || !b || !view.c.clientWidth) return;
    if (a !== b) home ||= {...view.cam};
    else home = null;
    // Frame both figures, including the drop to the far end of a shot.
    const centre = t => view.world?.covil ? view.tokenAnchor(t,.55) : {x:t.x+t.size/2,y:t.y+t.size/2};
    const start = centre(a), end = centre(b);
    const side = matchMedia('(max-height:500px)').matches;
    const w = view.c.clientWidth - (side ? dock.offsetWidth + 6 : 0);
    const h = view.c.clientHeight - (side ? 0 : dock.offsetHeight + 20);
    // On a phone the tool column covers the left edge of the map.
    const inset = side || matchMedia('(max-width:760px)').matches ? 46 : 0;
    const dxGrid = view.world?.covil ? start.x-end.x : a.x-b.x;
    const dyGrid = view.world?.covil ? start.y-end.y : a.y-b.y;
    const delta=view.world?.axes.project(dxGrid,dyGrid)||{x:dxGrid,y:dyGrid};
    const z = Math.max(.22, Math.min(a === b ? Math.max(.75,view.cam.z) : Math.max(1.15, view.cam.z),
      (w-inset) / ((Math.abs(delta.x)+3)*view.g), h / ((Math.abs(delta.y)+4)*view.g)));
    const u = z * view.g;
    const dx=(w+inset-view.c.clientWidth)/2,dy=(h-view.c.clientHeight)/2+32;
    const offset=view.world?.axes.inverse(dx,dy)||{x:dx,y:dy};
    glide({z, x:view.c.clientWidth/2+offset.x - (start.x+end.x)*u/2,
      y:view.c.clientHeight/2+offset.y - (start.y+end.y)*u/2});
  }
  function restore() {
    if (home) glide(home);
    home = null;
  }
  rail.onclick = ev => {
    const btn = ev.target.closest('button');
    if (!btn) return;
    if (btn.dataset.unit !== undefined) return frame(units[btn.dataset.unit]);
    speed = speed === 1 ? 2 : 1;
    btn.textContent = speed+'×';
    view.battleSpeed = speed;
  };
  function update(S, actor, sheet, key) {
    state = S;
    const fight = S.table.fight;
    rail.hidden = !fight;
    if (!fight && origin) {
      const saved=origin;
      origin=null;
      const restoreView=()=>{Object.assign(view.cam,saved); view.dirty=true;};
      if (S.table.outcome?.last && !view.reducedMotion?.matches) returnTimer=setTimeout(restoreView,1100);
      else restoreView();
    }
    if (!fight) { loss=null; cancel(); last = null; rail.replaceChildren(); return; }
    clearTimeout(returnTimer);
    origin ||= {...view.cam};
    const visible = S.tokens.filter(t => !t.hidden && fight.turn[t.id]);
    units = (S.campaign.init.list?.length ? S.campaign.init.list : visible).map(i => visible.find(t => t.id === i.id)).filter(Boolean);
    rail.innerHTML = '<div>'+units.map((t,i) => {
      const s = sheet(t), b = fight.turn[t.id], name = escape(t.label || s?.name || 'Mutante');
      const hp = s?.attrs && Math.max(0,s.attrs.str-s.dmg.str);
      const art = s?.avatar || t.img || (s?.role && portraitUrl(s.role));
      return `<button data-unit="${i}" title="${name}" class="${fight.active===t.id?'current':b.acted?'spent':''}">
        ${art ? '<img alt="" src="'+escape(art)+'">' : iconSvg(t.icon,52) || '<strong>'+escape((t.label || s?.name || '?').slice(0,2))+'</strong>'}
        <small>${escape((t.label || s?.name || 'Mutante').split(' ')[0])}</small>
        ${hp != null ? '<meter min="0" max="'+s.attrs.str+'" value="'+hp+'"></meter>' : ''}
        <span>${b.action?'◆':'◇'} ${b.moves?'◆':'◇'}</span></button>`;
    }).join('')+'</div><button title="Velocidade das animações">'+speed+'×</button>';
    if (key !== last) {
      detached=false;
      cancel();
      last = key;
      if (actor) {
        // Measure the new turn dock after its contents have been laid out.
        queueMicrotask(() => { if (last === key && !detached) frame(actor); });
      }
      else restore();
    }
  }
  function health(ctx,g,z) {
    const f = state?.table.fight;
    if (!f || z*g < 24) return;
    for (const t of units) {
      const s = t.owner ? state.sheets[t.owner] : state.table.npc[t.id];
      if (!s?.attrs || (t.owner !== state.me && view.underRoof?.(t.x+t.size/2,t.y+t.size/2))) continue;
      const p = view.glidePos?.(t.id) || t;
      const max = s.attrs.str, hp = Math.max(0,max-s.dmg.str);
      ctx.save();
      if (view.world?.covil) {
        const head = view.tokenAnchor(t,1.28,p);
        faceCamera(ctx,head.x*g,head.y*g);
      } else ctx.translate((p.x+t.size/2)*g,p.y*g);
      ctx.scale(1/z,1/z);
      const w = Math.min(50,z*g*t.size);
      ctx.fillStyle = '#101419';
      ctx.fillRect(-w/2-2,-6,w+4,8);
      for (let i=0;i<max;i++) {
        const fading = loss?.id===t.id && i>=hp && i<hp+loss.amount;
        ctx.fillStyle = fading ? '#ffcc75' : i>=hp?'#393538':t.owner?'#acc55b':'#e46047';
        ctx.globalAlpha = fading ? Math.min(1,Math.max(0,2*(1-(performance.now()-loss.start)/loss.duration))) : 1;
        ctx.fillRect(-w/2+i*w/max,-4,Math.max(1,w/max-1),4);
      }
      ctx.restore();
    }
  }
  function tick(now) {
    if (loss) {
      view.dirty=true;
      if (now-loss.start >= loss.duration) loss=null;
    }
    if (!tween) return false;
    const k = Math.min(1,Math.max(0,(now-tween.start)/tween.ms));
    for (const a of ['x','y','z']) view.cam[a] = tween.from[a]+(tween.to[a]-tween.from[a])*k*k*(3-2*k);
    if (k===1) tween=null;
    view.dirty=true;
    return true;
  }
  return {update,frame,restore,health,tick,impact,
    follow(a,b) { if (!detached) frame(a,b); },
    resume(a,b) { detached=false; frame(a,b); }
  };
}

export function weaponStrip(s,b,gun,escape) {
  if (!gun) return '';
  const ammo = gun.ammo ? s.res.bullets : gun.key==='flamer' ? s.res.booze : gun.doses;
  return `<div class="battle-weapon">${weaponArt(gun.key) || itemIconSvg(gun,42)}<b>${escape(gun.pt || gun.name || 'Arma')}</b>
    <span>Dano ${gun.dmg || 1}</span><strong>${gun.skill==='fight'?'Corpo a corpo':b.reload[gun.id]?'Recarregar':ammo!=null?'Reserva '+ammo:'Pronta'}</strong></div>`;
}
