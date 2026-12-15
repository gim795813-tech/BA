// The server loads combat rules from the packaged HTML, so balance changes stay in sync.
function buildEngine(html){
 const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 function between(a,b){const x=js.indexOf(a),y=js.indexOf(b,x+1);if(x<0||y<0)throw Error('Missing combat section: '+a);return js.slice(x,y)}
 const rules=between('const floors=','let phase=');
 const fighter=between('function fighter(','const weaponIcons=');
 const combat=between('const clamp=','// Tactical opponent:').replace(/function burst\([\s\S]*?(?=function effect\()/,'function burst(x,y,color,n,power){events.push({type:"burst",x,y,color,n:Math.min(n,36),power})}\n');
 const visuals=between('function stepShots(','function line(');
 return new Function('kinds',[
 'const W=1100,H=540,R=40,F=490,S=R/59,navigator={};',
 rules,fighter,
 'let p=fighter(280,1,"#55a9fa",kinds[0]),b=fighter(820,-1,"#e57386",kinds[1]),shots=[],fx=[],particles=[],texts=[],clock=0,stop=0,shake=0,flash=0,go=0,combo=0,comboTime=0,events=[],winner=null;',
 'const sound=(k,vol=1)=>events.push({type:"sound",k,vol});',
 combat,visuals,
 `const players=[p,b],controls=players.map(()=>({held:new Set(),edges:new Set(),buffer:new Map(),last:-100}));
 const keys=['left','right','up','down','a1','a2','ult'];
 function input(i,held,edges){const c=controls[i];if(!c||!Array.isArray(held)||!Array.isArray(edges))return;c.held=new Set(held.filter(k=>keys.includes(k)));for(const k of edges)if(keys.includes(k))c.edges.add(k);c.last=clock}
 function consume(o,c){for(const k of ['a1','a2','ult'])if(c.edges.has(k))c.buffer.set(k,clock+.25);if(c.edges.has('up')){o.jumpBuffer=.22;o.dropBuffer=0}if(c.edges.has('down')){o.dropBuffer=.22;o.jumpBuffer=0}c.edges.clear()}
 function move(o,c){if(clock-c.last>.5)c.held.clear();if(o.jumpBuffer>0)jump(o);if(o.dropBuffer>0&&drop(o))o.dropBuffer=0;if(c.held.has('down')&&o.ground<0&&!locked(o)&&!focusing(o)&&o.cast?.k!=='a2')o.fastFall=Math.max(o.fastFall,.10);
 const m=Number(c.held.has('right'))-Number(c.held.has('left'));
 if(m&&!locked(o)&&(!o.cast||(o.cast.k==='a1'&&!o.cast.done))){o.face=m;if(o.cast)o.cast.face=m}
 if(c.buffer.has('ult')){if(c.buffer.get('ult')>=clock)startAttack(o,'ult');c.buffer.delete('ult')}
 for(const k of ['a2','a1'])if((c.held.has(k)||c.buffer.get(k)>=clock)&&startAttack(o,k)){c.buffer.delete(k);break}
 for(const [k,v] of c.buffer)if(v<clock)c.buffer.delete(k);return m}
 function tick(dt=1/120){if(winner!==null){visualStep(dt);return}clock+=dt;for(const o of players)drainShield(o,dt);shake=approach(shake,0,dt*38);flash=Math.max(0,flash-dt);players.forEach((o,i)=>consume(o,controls[i]));if(stop>0){stop=Math.max(0,stop-dt);return}players.forEach(o=>status(o,dt));const moves=players.map((o,i)=>move(o,controls[i]));players.forEach((o,i)=>physics(o,dt,moves[i]));castStep(p,b,dt);castStep(b,p,dt);stepShots(dt);visualStep(dt);if(p.hp<=0||b.hp<=0){winner=p.hp<=0&&b.hp<=0?-1:p.hp<=0?1:0;p.shield=b.shield=false}}
 function wire(a){const {owner,trail,...rest}=a;return owner?{...rest,owner:owner===p?0:1}:rest}
 function snapshot(){const out={players:players.map(o=>({...o,cast:o.cast?{...o.cast}:null,cd:{...o.cd}})),shots:shots.map(wire),fx:fx.map(wire),texts:texts.map(t=>({...t})),shake,flash,clock,winner,events:events.splice(0)};return out}
 return {input,tick,snapshot,players,hit,skills,gunSkills};`
 ].join('\n'));
}
if(typeof module!=='undefined')module.exports={buildEngine};
