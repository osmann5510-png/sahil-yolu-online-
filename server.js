const WebSocket = require("ws");
const http = require("http");
const port = process.env.PORT || 8080;
const server = http.createServer((req,res)=>{
  res.writeHead(200,{"content-type":"text/plain; charset=utf-8"});
  res.end("Sahil Yolu multiplayer sunucusu çalışıyor.");
});
const wss = new WebSocket.Server({server});
const players = new Map();
let nextId = 1;
function send(ws,data){ if(ws.readyState===WebSocket.OPEN) ws.send(JSON.stringify(data)); }
function broadcast(){
  const list=[...players.entries()].map(([id,p])=>({id,...p}));
  for(const ws of wss.clients) send(ws,{type:"snapshot",self:ws.playerId,players:list});
}
wss.on("connection",ws=>{
  const id="surucu-"+(nextId++);
  ws.playerId=id; players.set(id,{x:0,z:0,a:0});
  send(ws,{type:"welcome",id});
  broadcast();
  ws.on("message",raw=>{
    let m; try{m=JSON.parse(raw.toString())}catch(_){return}
    if(m.type!=="move")return;
    const p=players.get(id); if(!p)return;
    // Reject invalid and unreasonable coordinates.
    if(![m.x,m.z,m.a].every(Number.isFinite))return;
    p.x=Math.max(-10000,Math.min(10000,m.x));
    p.z=Math.max(-1000000,Math.min(1000000,m.z));
    p.a=Math.max(-Math.PI*4,Math.min(Math.PI*4,m.a));
    broadcast();
  });
  ws.on("close",()=>{players.delete(id);for(const c of wss.clients)send(c,{type:"leave",id});broadcast()});
});
server.listen(port,()=>console.log("Multiplayer server listening on "+port));
