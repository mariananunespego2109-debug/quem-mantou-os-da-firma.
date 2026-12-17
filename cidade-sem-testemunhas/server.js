const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');
const QRCode = require('qrcode');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
// Localiza a pasta dos arquivos do site. Aceita "public/" (padrão) ou arquivos soltos
// na raiz do repositório (caso o upload para o GitHub tenha perdido a pasta).
const fs = require('fs');
const STATIC_DIR = [path.join(__dirname, 'public'), __dirname, process.cwd(), path.join(process.cwd(), 'public')]
  .find(d => fs.existsSync(path.join(d, 'index.html'))) || path.join(__dirname, 'public');
console.log('Servindo arquivos estáticos de:', STATIC_DIR, '| index.html:', fs.existsSync(path.join(STATIC_DIR, 'index.html')));
const sendPage = name => (_, res) => {
  const file = path.join(STATIC_DIR, name);
  if (!fs.existsSync(file)) return res.status(500).send(`Arquivo ${name} não encontrado no servidor (pasta: ${STATIC_DIR}). Verifique se a pasta "public" foi enviada ao GitHub.`);
  res.sendFile(file);
};
// Nunca expõe o código do servidor, mesmo no layout sem pasta public.
app.use((req, res, next) => /^\/(server\.js|package(-lock)?\.json|render\.yaml|node_modules|\.)/i.test(req.path) ? res.status(404).end() : next());
app.use(express.static(STATIC_DIR, { index: false }));
app.get('/', sendPage('index.html'));
app.get('/tv', sendPage('tv.html'));
app.get('/join', sendPage('index.html'));
app.get('/health', (_, res) => res.json({ ok: true }));

const rooms = new Map();
const randomId = (n = 5) => crypto.randomBytes(n).toString('hex');
const makeCode = () => crypto.randomBytes(3).toString('hex').toUpperCase();
const shuffle = list => { const a = [...list]; for (let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
const CAST_SIZE = 18;
const MAX_PLAYERS = 15;
const TUTORIAL_SLIDE_SECONDS = 9, TUTORIAL_SLIDES = 8;
const isConnected = p => !!(p.socketId && io.sockets.sockets.get(p.socketId));
const SCALE = Number(process.env.PHASE_SCALE) || 1; // só para testes
const TUTORIAL_SECONDS = TUTORIAL_SLIDE_SECONDS * TUTORIAL_SLIDES * (Number(process.env.PHASE_SCALE) || 1);
const PHASE_SECONDS = { night: 45*SCALE, discussion: 75*SCALE, vote: 30*SCALE };

function publicBaseUrl(req) {
  const configured = process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL;
  if (configured) return configured.replace(/\/$/, '');
  const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  return `${proto}://${host}`;
}
function roleSet(n, assassins) {
  const roles = [];
  for (let i = 0; i < assassins; i++) roles.push('Assassino');
  roles.push('Detetive');
  if (n >= 5) roles.push('Médico');
  while (roles.length < n) roles.push('Cidadão');
  return shuffle(roles.slice(0, n));
}
const MIN_FOR_TWO = 6;
const effAssassins = room => (room.assassins === 2 && room.players.length >= MIN_FOR_TWO) ? 2 : 1;
function getRoom(socket) { return rooms.get(socket.data.room); }
function getPlayer(room, socket) { return room?.players.find(p => p.socketId === socket.id); }
function publicState(room) {
  return {
    code: room.code, phase: room.phase, round: room.round,
    players: room.players.map(p => ({ id:p.id, name:p.name, character:p.character ?? null, alive:p.alive, role:(p.alive && room.phase!=='ended') ? null : p.role, connected:isConnected(p), score:room.phase==='ended'?(p.score||0):0 })),
    voted: room.phase==='vote' ? room.players.filter(p=>p.alive&&p.vote).length : 0, aliveCount: room.players.filter(p=>p.alive).length, lastTally: room.lastTally || null,
    events: room.events.slice(-16), deadline: room.deadline, winner: room.winner,
    minPlayers: 4, maxPlayers: room.maxPlayers, castSize: CAST_SIZE, canStart: room.phase === 'lobby' && room.players.length >= 4,
    assassins: effAssassins(room), assassinsChosen: room.assassins, minForTwo: MIN_FOR_TWO, lastNightSummary: room.lastNightSummary || null, tutorialAt: room.phase==='tutorial' ? room.tutorialAt : null, tutorialSlides: TUTORIAL_SLIDES, tutorialSlideSeconds: TUTORIAL_SLIDE_SECONDS
  };
}
function emitState(room) { io.to(room.code).emit('state', publicState(room)); }
function log(room, text, kind='info') { room.events.push({text,kind,at:Date.now()}); if(room.events.length>60) room.events.shift(); }
function sendPrivate(player, data) { const s=io.sockets.sockets.get(player.socketId); if(s) s.emit('private',data); }
function roleInfo(room, player) {
  const partners = player.role === 'Assassino' ? room.players.filter(p=>p.role==='Assassino'&&p.id!==player.id) : [];
  const partner = partners[0]||null;
  return { type:'role', role:player.role, partner:partner?.name||null, partnerCharacter:partner?.character??null, partners:partners.map(p=>({id:p.id,name:p.name,character:p.character})), alive:player.alive, round:room.round };
}
function clearTimer(room) { if(room.timer) clearTimeout(room.timer); room.timer=null; }
function setPhase(room, phase, seconds) {
  clearTimer(room); room.phase=phase; room.deadline=Date.now()+seconds*1000; 
  room.timer=setTimeout(()=>advancePhase(room,phase),seconds*1000);
  emitState(room);
}
function checkWinner(room) {
  const alive=room.players.filter(p=>p.alive), bad=alive.filter(p=>p.role==='Assassino').length, good=alive.length-bad;
  if(bad===0){finish(room,'Moradores',room.startAssassins>1?'Os dois assassinos foram descobertos. Os moradores venceram.':'O assassino foi descoberto. Os moradores venceram.');return true;}
  if(bad>=good){finish(room,'Assassinos','Os assassinos assumiram o controle da cidade.');return true;}
  return false;
}
function finish(room,winner,message){clearTimer(room);room.phase='ended';room.deadline=null;room.winner=winner;log(room,message,'win');emitState(room);}
function resolveNight(room) {
  const alive=room.players.filter(p=>p.alive), assassins=alive.filter(p=>p.role==='Assassino');
  const picks=assassins.map(p=>p.action?.target).filter(Boolean);
  const targetId=picks.length>0&&picks.length===assassins.length&&picks.every(x=>x===picks[0])?picks[0]:null;
  const doctor=alive.find(p=>p.role==='Médico'), guard=alive.find(p=>p.role==='Guarda-costas');
  let killed=null, saved=false, detail='Nenhuma morte foi registrada nesta noite.';
  if(targetId){const target=room.players.find(p=>p.id===targetId&&p.alive);if(target){if(doctor?.action?.target===targetId){detail='Uma tentativa de assassinato foi impedida.';saved=true;}else if(guard?.action?.target===targetId){guard.alive=false;killed=guard;detail=guard.name+' morreu protegendo alguém.';}else{killed=target;detail=target.name+' foi encontrado morto.';}}}
  if(killed){killed.alive=false;log(room,detail+' Papel revelado: '+killed.role+'.','death');}else log(room,detail,saved?'save':'info');
  const detective=alive.find(p=>p.role==='Detetive'&&p.action?.target);
  if(detective){const t=room.players.find(p=>p.id===detective.action.target);if(t)sendPrivate(detective,{type:'result',text:t.name+(t.role==='Assassino'?' pertence à equipe dos assassinos.':' não pertence à equipe dos assassinos.')});}
  const expert=alive.find(p=>p.role==='Perito'&&p.action?.target&&p.expertUses>0);
  if(expert){const t=room.players.find(p=>p.id===expert.action.target);if(t){expert.expertUses--;sendPrivate(expert,{type:'result',text:'Laudo: '+t.name+(t.role==='Assassino'?' está ligado aos assassinatos.':' não está ligado aos assassinatos.')});}}
  const sil=alive.find(p=>p.role==='Chantagista'&&p.action?.target);
  if(sil){const t=room.players.find(p=>p.id===sil.action.target&&p.alive);if(t){t.silenced=true;sendPrivate(t,{type:'notice',text:'Você foi silenciado nesta discussão. Ainda pode votar.'});log(room,'Uma pessoa amanheceu sob ameaça e não poderá falar nesta discussão.','silence');}}
  room.players.forEach(p=>p.action=null);room.lastNightSummary=detail;room.round++;
  if(!checkWinner(room)) setPhase(room,'discussion',PHASE_SECONDS.discussion);
}
function resolveVote(room) {
  const counts={}; room.players.filter(p=>p.alive&&p.vote).forEach(p=>counts[p.vote]=(counts[p.vote]||0)+1);
  const max=Math.max(0,...Object.values(counts)); const leaders=Object.keys(counts).filter(id=>counts[id]===max&&max>0);
  room.lastTally=Object.entries(counts).map(([id,n])=>({id,name:room.players.find(p=>p.id===id)?.name,count:n})).sort((a,b)=>b.count-a.count);
  if(room.lastTally.length)log(room,'Apuração: '+room.lastTally.map(t=>t.name+' ('+t.count+')').join(', ')+'.','vote');
  if(leaders.length===1){const target=room.players.find(p=>p.id===leaders[0]&&p.alive);if(target){target.alive=false;log(room,target.name+' foi eliminado pela cidade. Papel revelado: '+target.role+'.','death');}}
  else log(room,'A votação terminou empatada. Ninguém foi eliminado.');
  room.players.forEach(p=>{p.vote=null;p.silenced=false;});
  if(!checkWinner(room)){log(room,'A cidade voltou a dormir.');setPhase(room,'night',PHASE_SECONDS.night);}
}
function advancePhase(room, expected) {
  if(!rooms.has(room.code)||room.phase!==expected) return;
  room.timer=null;room.deadline=null;
  if(expected==='tutorial') beginGame(room);
  else if(expected==='night') resolveNight(room);
  else if(expected==='discussion'){log(room,'O tempo de discussão terminou. A votação começou.');setPhase(room,'vote',PHASE_SECONDS.vote);}
  else if(expected==='vote') resolveVote(room);
}
function startGame(room, withTutorial) {
  if(room.phase!=='lobby'||room.players.length<4) return false;
  if(withTutorial){ room.tutorialAt=Date.now(); log(room,'O tutorial vai começar na TV.','info'); setPhase(room,'tutorial',TUTORIAL_SECONDS); return true; }
  return beginGame(room);
}
function beginGame(room) {
  if(room.phase!=='lobby'&&room.phase!=='tutorial'||room.players.length<4) return false;
  if(room.assassins===2&&room.players.length<MIN_FOR_TWO)room.assassins=1;
  const roles=roleSet(room.players.length,effAssassins(room));room.startAssassins=effAssassins(room);
  room.players.forEach((p,i)=>{p.role=roles[i];p.alive=true;p.vote=null;p.action=null;p.silenced=false;p.expertUses=2;p.usedForgery=false;});
  room.round=1;room.winner=null;room.lastNightSummary=null;room.lastTally=null;room.events=[];room.chat=[];
  const taken=new Set(room.players.map(p=>p.character).filter(c=>c!=null));
  const free=shuffle([...Array(CAST_SIZE).keys()].filter(i=>!taken.has(i)));
  room.players.forEach(p=>{if(p.character==null)p.character=free.pop();});
  log(room,'A partida começou. A cidade adormeceu.','start');
  room.players.forEach(p=>sendPrivate(p,roleInfo(room,p)));
  setPhase(room,'night',PHASE_SECONDS.night);return true;
}

app.get('/api/room/:code/qr', async (req,res)=>{
  const room=rooms.get(String(req.params.code||'').toUpperCase());
  if(!room) return res.status(404).json({ok:false,error:'Sala não encontrada.'});
  try { const joinUrl=`${publicBaseUrl(req)}/join?code=${encodeURIComponent(room.code)}`; const qr=await QRCode.toDataURL(joinUrl,{errorCorrectionLevel:'M',margin:2,width:420,color:{dark:'#160d12',light:'#ffffff'}});res.json({ok:true,joinUrl,qr}); }
  catch { res.status(500).json({ok:false,error:'Não foi possível gerar o QR Code.'}); }
});

const urlsFor=(socket,code)=>{const base=publicBaseUrl({headers:socket.handshake.headers,protocol:'https'});return {joinUrl:`${base}/join?code=${code}`,tvUrl:`${base}/tv?room=${code}`};};
function attach(socket,room,player){player.socketId=socket.id;socket.join(room.code);socket.data.room=room.code;socket.data.playerId=player.id;}
function dropEmptyRoom(room){if(room.players.length===0){clearTimer(room);rooms.delete(room.code);}}
setInterval(()=>{const now=Date.now();for(const r of rooms.values()){if(r.players.some(isConnected)||[...io.sockets.adapter.rooms.get(r.code)||[]].length)r.lastSeen=now;else if(now-(r.lastSeen||now)>2*3600*1000){clearTimer(r);rooms.delete(r.code);}}},10*60*1000);
io.on('connection',socket=>{
  socket.on('create-room',({name='Jogador',maxPlayers=MAX_PLAYERS}={},cb)=>{
    let code;do{code=makeCode();}while(rooms.has(code));
    const clean=String(name||'').trim().slice(0,24);if(!clean)return cb?.({ok:false,error:'Digite seu nome.'});
    const room={code,players:[],maxPlayers:Math.max(4,Math.min(MAX_PLAYERS,Number(maxPlayers)||MAX_PLAYERS)),assassins:1,phase:'lobby',round:0,events:[],chat:[],deadline:null,timer:null,winner:null,lastSeen:Date.now()};
    const player={id:randomId(),name:clean,character:null,socketId:null,alive:true,role:null,action:null,vote:null,score:0};room.players.push(player);rooms.set(code,room);attach(socket,room,player);
    log(room,clean+' criou a sala e entrou na firma.','join');
    cb?.({ok:true,code,playerId:player.id,chat:[],...urlsFor(socket,code)});emitState(room);
  });
  socket.on('join-room',({code,name,playerId}={},cb)=>{
    const room=rooms.get(String(code||'').trim().toUpperCase());if(!room)return cb?.({ok:false,error:'Sala não encontrada.'});
    const clean=String(name||'').trim().slice(0,24);
    let existing=playerId?room.players.find(p=>p.id===playerId):null;
    if(!existing&&clean)existing=room.players.find(p=>p.name.toLowerCase()===clean.toLowerCase());
    if(existing){
      if(isConnected(existing)&&existing.socketId!==socket.id&&existing.id!==playerId)return cb?.({ok:false,error:'Esse nome já está sendo usado por alguém conectado.'});
      attach(socket,room,existing);if(room.phase!=='lobby'){sendPrivate(existing,roleInfo(room,existing));}
      log(room,existing.name+' voltou para a firma.','join');
      cb?.({ok:true,rejoined:true,code:room.code,playerId:existing.id,character:existing.character,chat:room.chat.slice(-30),...urlsFor(socket,room.code)});emitState(room);return;
    }
    if(!clean)return cb?.({ok:false,error:'Digite seu nome.'});
    if(room.phase!=='lobby')return cb?.({ok:false,error:'A partida já começou. Para voltar, use o mesmo nome de antes.'});
    if(room.players.length>=room.maxPlayers)return cb?.({ok:false,error:'A sala está cheia.'});
    const player={id:randomId(),name:clean,character:null,socketId:null,alive:true,role:null,action:null,vote:null,score:0};room.players.push(player);attach(socket,room,player);
    log(room,clean+' entrou na firma.','join');
    cb?.({ok:true,code:room.code,playerId:player.id,chat:room.chat.slice(-30),...urlsFor(socket,room.code)});emitState(room);
  });
  socket.on('leave-room',(_,cb)=>{
    const room=getRoom(socket),p=getPlayer(room,socket);if(!room||!p){socket.data.room=null;return cb?.({ok:true});}
    socket.leave(room.code);socket.data.room=null;
    if(room.phase==='lobby'){room.players=room.players.filter(x=>x!==p);log(room,p.name+' saiu da sala.','leave');}
    else{p.socketId=null;log(room,p.name+' saiu da firma. Pode voltar com o mesmo nome.','leave');}
    emitState(room);dropEmptyRoom(room);cb?.({ok:true});
  });
  socket.on('pick-character',({index}={},cb)=>{
    const room=getRoom(socket),p=getPlayer(room,socket);if(!p||room.phase!=='lobby')return cb?.({ok:false,error:'Só dá para escolher no lobby.'});
    const i=Number(index);if(!Number.isInteger(i)||i<0||i>=CAST_SIZE)return cb?.({ok:false,error:'Personagem inválido.'});
    if(room.players.some(x=>x!==p&&x.character===i))return cb?.({ok:false,error:'Esse personagem já foi escolhido.'});
    p.character=i;emitState(room);cb?.({ok:true});
  });
  socket.on('chat',({text}={},cb)=>{
    const room=getRoom(socket),p=getPlayer(room,socket);if(!p)return cb?.({ok:false,error:'Entre em uma sala.'});
    const msg=String(text||'').trim().slice(0,200);if(!msg)return cb?.({ok:false,error:'Mensagem vazia.'});
    if(room.phase==='discussion'){if(!p.alive)return cb?.({ok:false,error:'Mortos não falam.'});if(p.silenced)return cb?.({ok:false,error:'Você foi silenciado nesta discussão.'});}
    else if(room.phase!=='lobby'&&room.phase!=='ended')return cb?.({ok:false,error:'A cidade está em silêncio agora.'});
    const m={from:p.name,character:p.character,text:msg,at:Date.now()};room.chat.push(m);if(room.chat.length>60)room.chat.shift();
    io.to(room.code).emit('chat',m);
    cb?.({ok:true});
  });
  socket.on('restart',(_,cb)=>{
    const room=getRoom(socket),p=getPlayer(room,socket);if(!p||room.phase!=='ended')return cb?.({ok:false,error:'A partida ainda não terminou.'});
    clearTimer(room);room.players=room.players.filter(isConnected);
    room.players.forEach(x=>{x.role=null;x.alive=true;x.vote=null;x.action=null;x.silenced=false;});
    room.phase='lobby';room.round=0;room.winner=null;room.deadline=null;room.events=[];room.chat=[];room.lastTally=null;log(room,'Nova partida! Todos voltaram ao lobby.','join');
    room.players.forEach(x=>sendPrivate(x,{type:'reset'}));emitState(room);cb?.({ok:true});
  });
  socket.on('skip-tutorial',(_,cb)=>{const room=getRoom(socket);if(!room||!getPlayer(room,socket)&&!socket.data.tv)return cb?.({ok:false,error:'Entre em uma sala primeiro.'});if(room.phase!=='tutorial')return cb?.({ok:false,error:'Não há tutorial em andamento.'});clearTimer(room);beginGame(room);cb?.({ok:true});});
  socket.on('start-game',({tutorial}={},cb)=>{const room=getRoom(socket);if(!room||!getPlayer(room,socket))return cb?.({ok:false,error:'Entre em uma sala primeiro.'});if(room.players.length<4)return cb?.({ok:false,error:'São necessários pelo menos 4 jogadores.'});if(!startGame(room,!!tutorial))return cb?.({ok:false,error:'A partida já começou.'});cb?.({ok:true});});
  socket.on('player-action',({target}={},cb)=>{const room=getRoom(socket),p=getPlayer(room,socket);if(!p||!p.alive||room.phase!=='night')return cb?.({ok:false,error:'Ação indisponível agora.'});if(!['Assassino','Detetive','Médico','Perito','Guarda-costas','Chantagista','Falsificador'].includes(p.role))return cb?.({ok:false,error:'Seu personagem não possui ação noturna.'});if(p.role==='Falsificador'){if(p.usedForgery)return cb?.({ok:false,error:'Você já usou sua falsificação.'});p.usedForgery=true;log(room,'Uma evidência anônima foi plantada.','info');emitState(room);return cb?.({ok:true});}const t=room.players.find(x=>x.id===target&&x.alive);if(!t)return cb?.({ok:false,error:'Alvo inválido.'});if(p.role==='Assassino'&&t.role==='Assassino')return cb?.({ok:false,error:'Você não pode escolher seu parceiro.'});p.action={target};cb?.({ok:true});});
  socket.on('assassin-chat',({text}={},cb)=>{const room=getRoom(socket),p=getPlayer(room,socket);if(!p||!p.alive||p.role!=='Assassino')return cb?.({ok:false,error:'Canal restrito aos assassinos.'});const msg=String(text||'').trim().slice(0,300);if(!msg)return cb?.({ok:false,error:'Mensagem vazia.'});room.players.filter(x=>x.alive&&x.role==='Assassino').forEach(a=>sendPrivate(a,{type:'assassin-chat',from:p.name,text:msg,at:Date.now()}));cb?.({ok:true});});
  socket.on('vote',({target}={},cb)=>{const room=getRoom(socket),p=getPlayer(room,socket);if(!p||!p.alive||room.phase!=='vote')return cb?.({ok:false,error:'Votação indisponível.'});if(!room.players.some(x=>x.id===target&&x.alive))return cb?.({ok:false,error:'Alvo inválido.'});p.vote=target;cb?.({ok:true});});

  socket.on('set-config',({assassins}={},cb)=>{const room=getRoom(socket),p=getPlayer(room,socket);if(!p||room.phase!=='lobby')return cb?.({ok:false,error:'Só dá para configurar no lobby.'});const n=Number(assassins);if(n!==1&&n!==2)return cb?.({ok:false,error:'Escolha 1 ou 2 assassinos.'});if(n===2&&room.players.length<MIN_FOR_TWO)return cb?.({ok:false,error:'Com 2 assassinos são necessários pelo menos '+MIN_FOR_TWO+' jogadores.'});room.assassins=n;log(room,'Configuração: '+n+' assassino'+(n>1?'s':'')+' na partida.','info');emitState(room);cb?.({ok:true});});
  socket.on('join-tv',({code}={},cb)=>{const room=rooms.get(String(code||'').trim().toUpperCase());if(!room)return cb?.({ok:false,error:'Sala não encontrada. Confira o código.'});socket.join(room.code);socket.data.tv=true;socket.data.room=room.code;cb?.({ok:true,code:room.code,state:publicState(room)});});
  socket.on('disconnect',()=>{const room=getRoom(socket);if(!room)return;const p=getPlayer(room,socket);if(p){log(room,p.name+' perdeu a conexão.','leave');emitState(room);}});
});

const PORT=process.env.PORT||3000;server.listen(PORT,()=>console.log(`Cidade Sem Testemunhas online na porta ${PORT}`));
