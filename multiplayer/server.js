const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {randomInt}=require('node:crypto');
const {performance}=require('node:perf_hooks');
const {WebSocketServer,WebSocket}=require('ws');
const {buildEngine}=require('./engine');
const html=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/index.html'),'utf8');
const makeEngine=buildEngine(html),protocol=1,rooms=new Map(),MAX_ROOMS=100;
const server=http.createServer((req,res)=>{if(req.method!=='GET'){res.writeHead(405);return res.end()}if(req.url==='/health'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({ok:true,rooms:rooms.size}))}if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(html)}res.writeHead(404);res.end()});
const wss=new WebSocketServer({server,path:'/arena',maxPayload:4096,perMessageDeflate:false});
function send(ws,data){if(ws.readyState===WebSocket.OPEN&&ws.bufferedAmount<256000)ws.send(JSON.stringify(data))}
const err=(ws,message)=>send(ws,{type:'error',message});
function broadcast(r,data){for(const x of r.members)send(x.ws,data)}
function lobby(r){r.touched=Date.now();for(let i=0;i<r.members.length;i++)send(r.members[i].ws,{type:'room',code:r.code,slot:i,members:r.members.map(({kind,ready})=>({kind,ready})),phase:r.phase})}
function closeRoom(r,message){if(!rooms.has(r.code))return;rooms.delete(r.code);for(const x of r.members){x.ws.room=null;send(x.ws,{type:'closed',message})}}
function leave(ws){if(ws.room)closeRoom(ws.room,'상대가 방을 나갔습니다.');ws.room=null}
function maybeStart(r){if(r.members.length!==2||!r.members.every(x=>x.ready))return;r.engine=makeEngine(r.members.map(x=>x.kind));r.phase='countdown';r.start=performance.now()+3000;r.acc=0;r.last=performance.now();r.nextSnap=0;for(const x of r.members)x.ready=false;broadcast(r,{type:'start',countdown:3000,state:r.engine.snapshot()})}
function handle(ws,m){if(!m||typeof m!=='object')return;
 if(m.type==='hello'){if(m.protocol!==protocol){err(ws,'게임 버전이 호환되지 않습니다.');return ws.close(1008)}ws.hello=true;return send(ws,{type:'hello',protocol})}if(!ws.hello)return err(ws,'연결 초기화 필요');
 if(m.type==='create'){if(ws.room)return err(ws,'이미 참가한 방이 있습니다.');if(rooms.size>=MAX_ROOMS)return err(ws,'서버가 가득 찼습니다.');let code;do{code=String(randomInt(100000,1000000))}while(rooms.has(code));const r={code,members:[{ws,kind:'warrior',ready:false}],phase:'lobby',touched:Date.now()};rooms.set(code,r);ws.room=r;return lobby(r)}
 if(m.type==='join'){if(ws.room)return err(ws,'이미 참가한 방이 있습니다.');const r=rooms.get(String(m.code));if(!r||r.phase!=='lobby'||r.members.length!==1)return err(ws,'참가할 수 없는 방입니다.');r.members.push({ws,kind:'warrior',ready:false});ws.room=r;return lobby(r)}
 if(m.type==='leave')return leave(ws);
 const r=ws.room;if(!r)return err(ws,'먼저 방에 참가하세요.');const i=r.members.findIndex(x=>x.ws===ws);if(i<0)return;
 if(m.type==='select'&&r.phase==='lobby'&&['warrior','gunner'].includes(m.kind)){r.members[i].kind=m.kind;r.members[i].ready=false;return lobby(r)}
 if(m.type==='ready'&&(r.phase==='lobby'||r.phase==='done')){r.members[i].ready=!!m.ready;if(r.phase==='lobby')lobby(r);else broadcast(r,{type:'rematch',ready:r.members.map(x=>x.ready)});return maybeStart(r)}
 if(m.type==='input'&&r.phase==='battle'){r.engine.input(i,m.held,m.edges);return}
}
wss.on('connection',ws=>{ws.alive=true;ws.msgCount=0;ws.window=Date.now();ws.on('pong',()=>ws.alive=true);ws.on('message',raw=>{const now=Date.now();if(now-ws.window>=1000){ws.window=now;ws.msgCount=0}if(++ws.msgCount>100)return ws.close(1008,'rate limit');try{handle(ws,JSON.parse(raw.toString()))}catch{err(ws,'잘못된 요청입니다.')}});ws.on('close',()=>leave(ws));ws.on('error',()=>leave(ws))});
setInterval(()=>{const now=performance.now();for(const r of rooms.values()){
 if((r.phase==='lobby'||r.phase==='done')&&Date.now()-r.touched>15*60*1000){closeRoom(r,'대기 시간 초과');continue}
 if(r.phase==='countdown'&&now>=r.start){r.phase='battle';r.last=now;r.acc=0;broadcast(r,{type:'fight'})}
 if(r.phase!=='battle')continue;r.acc+=Math.min(.1,(now-r.last)/1000);r.last=now;while(r.acc>=1/120){r.engine.tick();r.acc-=1/120}
 if(now>=r.nextSnap){r.nextSnap=now+1000/30;const state=r.engine.snapshot();broadcast(r,{type:'state',state});if(state.winner!==null){r.phase='done';r.touched=Date.now()}}
}},8);
setInterval(()=>{for(const ws of wss.clients){if(!ws.alive){ws.terminate();continue}ws.alive=false;ws.ping()}},15000);
server.listen(Number(process.env.PORT)||8080,'0.0.0.0',()=>console.log('Bounce Arena multiplayer listening'));
