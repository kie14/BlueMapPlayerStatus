(() => {
  'use strict';
  if (window.bmpsStop) window.bmpsStop();
  let players = new Map(), last = 0, stopped = false, frame, timer;
  const overlays = new Map();
  const make = (tag, cls) => Object.assign(document.createElement(tag), {className: cls});
  function remove(id) { overlays.get(id)?.box.remove(); overlays.delete(id); }
  function create(id) {
    const box = make('div','bmps-native-overlay'), arrow = make('div','bmps-native-arrow'), panel = make('div','bmps-native-panel');
    box.append(arrow,panel); document.body.append(box);
    const rows = ['Health','Food','Armor'].map((name,i) => {
      const row = make('div','bmps-native-row bmps-color-'+i), label=make('span',''), bar=make('div','bmps-native-bar'), fill=make('i','');
      bar.append(fill); row.append(label,bar); panel.append(row); return {name,label,fill};
    });
    const coords=make('div','bmps-native-coords'); panel.append(coords);
    const o={box,arrow,panel,rows,coords}; overlays.set(id,o); return o;
  }
  function render() {
    try {
      const root=window.bluemap?.playerMarkerManager?.root, seen=new Set();
      if(root && Date.now()-last<5000) root.traverse(m=>{
        if(!m.isPlayerMarker) return;
        let id;
        try {
        id=String(m.data?.playerUuid ?? "").toLowerCase();
        const p=players.get(id), img=m.playerHeadElement;
        if(!p || !img?.isConnected || !img.getClientRects().length || !m.element?.checkVisibility?.() && m.element?.checkVisibility) return;
        for(let n=m;n;n=n.parent) if(n.visible===false) return;
        const r=img.getBoundingClientRect(); if(!r.width||!r.height||r.right<0||r.bottom<0||r.left>innerWidth||r.top>innerHeight) return;
        const o=overlays.get(id)||create(id);
        o.box.style.left=`${r.left+r.width/2}px`; o.box.style.top=`${r.top+r.height/2}px`;
        const yaw=Number(m.data.rotation?.yaw ?? p.yaw); const a=yaw*Math.PI/180;
        let angle=yaw+180;
        try {
        const T=window.BlueMap?.Three, viewer=window.bluemap.mapViewer;
        const camera=[viewer?.camera,viewer?.camera?.camera,viewer?.camera?.activeCamera,viewer?.activeCamera].find(c=>c?.isCamera);
        if(T?.Vector3 && camera){
          const pos=m.getWorldPosition(new T.Vector3()), end=pos.clone().add(new T.Vector3(-Math.sin(a),0,Math.cos(a)));
          pos.project(camera); end.project(camera);
          const dx=(end.x-pos.x)*innerWidth, dy=-(end.y-pos.y)*innerHeight;
          if(Math.hypot(dx,dy)>0.00001) angle=Math.atan2(dx,-dy)*180/Math.PI;
        }
        } catch { /* Use north-relative fallback. */ }
        o.arrow.style.transform=`rotate(${angle}deg) translateY(-${Math.max(r.width,r.height)/2+9}px)`;
        o.panel.style.top=`${r.height/2+12}px`;
        [[p.health,p.max],[p.food,20],[p.armor,20]].forEach(([v,max],i)=>{const row=o.rows[i];row.label.textContent=`${row.name} ${Math.round(v*10)/10} / ${max}`;row.fill.style.width=`${Math.max(0,Math.min(100,100*v/max))}%`;});
        o.coords.textContent=`X: ${p.x}  Y: ${p.y}  Z: ${p.z}`;
        seen.add(id);
        } catch { if(id) remove(id); }
      });
      for(const id of overlays.keys()) if(!seen.has(id)) remove(id);
    } catch { /* Retry on the next frame. */ }
    if(!stopped) frame=requestAnimationFrame(render);
  }
  async function poll(){try{const r=await fetch('player-status/players.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error(r.status);const data=await r.json();if(!Array.isArray(data)) throw Error("Invalid player data"); if(stopped) return; players=new Map(data.filter(p=>typeof p?.uuid==="string").map(p=>[p.uuid.toLowerCase(),p]));last=Date.now();}catch { /* Keep last valid snapshot until expiry. */ }finally{if(!stopped)timer=setTimeout(poll,1000);}}
  window.bmpsStop=()=>{stopped=true;cancelAnimationFrame(frame);clearTimeout(timer);for(const id of overlays.keys())remove(id);};
  poll();render();
})();
