// Simulador de la economía del salón: ejecuta la lógica real del juego con un jugador-bot.
// Uso: node sim.js [minutos] [override.js]
const fs=require('fs');
// Carga solo la lógica del juego (sin Phaser ni interfaz), en el mismo orden que index.html.
const LOGIC_FILES=['util','sprites','state','machines/serpiente','machines/bloques','machines/invasores','machines/comecocos','machines/carretera','machines/motocross','loop'];
const logic=LOGIC_FILES.map(f=>fs.readFileSync(__dirname+'/../js/'+f+'.js','utf8')).join('\n');
const MIN=+(process.argv[2]||180);
const OV=process.argv[3]?fs.readFileSync(process.argv[3],'utf8'):'';

const bot=`
const T0=1e12;
A=aFresh();S=sFresh();K=kFresh();I=iFresh();C=cFresh();RD=rFresh();MO=mFresh();newSnake();build();
${OV}
const DT=50,END=${MIN}*60000;const seen={},ev=[];
const mark=(k)=>{if(seen[k]==null){seen[k]=T;ev.push([(T/60000).toFixed(1).padStart(6),k])}};
const giftReady=()=>A.fichas<1&&Date.now()>=A.giftAt;
const claim=()=>{if(giftReady()){A.fichas+=giftAmt();A.giftAt=Date.now()+giftCd();stats.gifts++}};
const stats={gifts:0,boughtF:0,spentT_F:0,insS:0,insK:0,deathsS:0,overK:0,manualS:0};
bus.on('insert',(id)=>{id==='serpiente'?stats.insS++:stats.insK++});
bus.on('over',(id)=>{id==='serpiente'?stats.deathsS++:stats.overK++});let jk=0,mw=0,cw=0,kj={four:0,clean:0};bus.on('kjack',(bi,k)=>{kj[k]++;if(kj[k]===1)mark('primer '+k)});bus.on('badge',(id,w)=>{const n=w==='ESCAMA'?S.scales:w==='MEDALLA'?I.medals:w==='CORONA'?C.crowns:w==='COPA'?RD.cups:w==='TROFEO'?MO.tro:K.gems;if([1,5,10,20,30].includes(n))mark(w+' '+n)});const TT={serpiente:0,bloques:0,invasores:0,come:0,carretera:0,moto:0};bus.on('tq',(id,n)=>TT[id]+=n);bus.on('jackpot',()=>{jk++;mark('pantalla llena #'+jk)});
let hc=0,hcx=-1,hcy=-1,hk=0,lastBuy=0,lastLog=0,lastTot=0;const rows=[];
function human(dt){
 const playM=A.owned.moto&&!A.hired.moto;
 if(playM){if(!MX.playing&&!(MX.flash>0)){if(A.fichas<price('moto')){claim();return}mInsert()}if(MX.playing){MX.paused=false;if(MX.air){if(!MX.hp){const L=mLanding(),rate=mLean(ml_('lean'))*D2R,need=L.ga-MX.a;let tgt=L.ga;if(ml_('lean')>=3&&(need+2*Math.PI)/rate<L.t-.25)tgt+=2*Math.PI;tgt+=(Math.random()-.5)*mTol(ml_('susp'))*D2R*1.1;MX.hp={tgt}}const r=MX.hp.tgt-MX.a;mKeys.l=r>.05?1:0;mKeys.r=r<-.05?1:0}else{MX.hp=null;mKeys.l=mKeys.r=0}}return}
 const playR=A.owned.carretera&&!A.hired.carretera;
 if(playR){if(!WG.playing&&!(WG.flash>0)){if(A.fichas<price('carretera')){claim();return}rInsert()}if(WG.playing){WG.paused=false;const d=rPilot(dt);rKeys.l=d<0?1:0;rKeys.r=d>0?1:0;rKeys.b=WG.brake}return}
 const playC=A.owned.come&&!A.hired.come;
 if(playC){if(!Z.playing&&!(Z.flash>0)){if(A.fichas<price('come')){claim();return}cInsert()}if(Z.playing){Z.paused=false;if(!Z.pl.moving||Z.pl.prog<.15){if(Z.pl.x!==hcx||Z.pl.y!==hcy||!Z.pl.moving){hcx=Z.pl.x;hcy=Z.pl.y;cKeys.nd=cPilot(3)}}}return}
 const playI=A.owned.invasores&&!A.hired.invasores, playK=!playI&&A.owned.bloques&&!A.hired.bloques, playS=!playI&&!playK&&!A.hired.serpiente;
 if(playI){if(!V.playing&&!(V.flash>0)){if(A.fichas<price('invasores')){claim();return}iInsert()}if(V.playing){V.paused=false;const d=iPilot(dt,2);iKeys.l=d<0?1:0;iKeys.r=d>0?1:0}return}
 if(playS){ // juega a la serpiente a mano
  if(!G.playing&&G.flash<=0){if(A.fichas<price('serpiente')){claim();return}sInsert()}
  if(G.playing){G.paused=false;G.q=[Math.random()<.12?randDir():pilot()]}
 }else if(playK){ // juega a bloques a mano
  const b0=boards[0];kpaused=false;K.autoOn=false;
  if(!b0.playing&&b0.flash<=0){if(A.fichas<price('bloques')){claim();return}if(spendFicha('bloques'))kStart(b0)}
  hk+=dt;const sv=K.up.exp;K.up.exp=0;while(hk>=600&&b0.playing){hk-=600;aiStep(b0)}K.up.exp=sv;
 }
}
function shopBuy(defs,lv,cur,pay,set,lock){let did=true;while(did){did=false;let best=null;
 for(const u of defs){const l=lv(u.id);if(l>=u.max||(lock&&lock(u)))continue;const c=ucost(u,l);if(!best||c<best.c)best={u,c,l}}
 if(best&&cur()>=best.c){pay(best.c);set(best.u,best.l);did=true}}}
function salon(){
 const c=[];
 for(const m of MA){if(m.soon)continue;if(!A.owned[m.id])c.push({k:'abre '+m.id,c:m.unlock,ms:1,f:()=>{A.owned[m.id]=1;build()}});else if(!A.hired[m.id]&&!hireLock(m.id))c.push({k:'contrata '+m.id,c:m.hire,ms:1,f:()=>{A.hired[m.id]=1;m.id==='serpiente'?S.autoOn=true:K.autoOn=true}})}
 for(const p of PR){const l=pl(p.id);if(l<p.max&&A.totalT>=p.req)c.push({k:p.id+' '+(l+1),c:ucost(p,l),f:()=>{A.prize[p.id]=l+1}})}
 if(pl('gigante')&&!A.own)c.push({k:'SALÓN COMPRADO',c:BAL.final,ms:1,f:()=>{A.own=1}});
 if(!c.length)return;
 const ms=c.filter(x=>x.ms).sort((x,y)=>x.c-y.c)[0],ch=c.filter(x=>!x.ms).sort((x,y)=>x.c-y.c)[0];
 const t=ms&&(!ch||ms.c<=4*ch.c)?ms:ch;
 if(A.tiques>=t.c){A.tiques-=t.c;t.f();mark(t.k);return true}
}
function fichas(){
 if(A.fichas>=Math.max(price('serpiente'),A.owned.bloques?price('bloques'):0,A.owned.invasores?price('invasores'):0,A.owned.come?price('come'):0,A.owned.carretera?price('carretera'):0,A.owned.moto?price('moto'):0))return;
 if(giftReady())return claim();
 const need=(A.hired.serpiente&&!G.playing)||(A.hired.bloques&&boards.some(b=>!b.playing))||(A.hired.invasores&&!V.playing)||(A.hired.come&&!Z.playing)||(A.hired.carretera&&!WG.playing)||(A.hired.moto&&!MX.playing);
 if(need&&A.tiques>=10*BAL.fichaT&&Date.now()+8000<A.giftAt){A.tiques-=10*BAL.fichaT;A.fichas+=10;stats.boughtF+=10;stats.spentT_F+=10*BAL.fichaT}
}
function prestige(){}
for(T=0;T<END;T+=DT){
 human(DT);tickAll(DT);
 if(T-lastBuy>=1000&&typeof __NOBUY==='undefined'){lastBuy=T;fichas();for(let i=0;i<5&&salon();i++);
  shopBuy(UP,sl,()=>S.coins,c=>S.coins-=c,(u,l)=>{S.up[u.id]=l+1;if(u.id==='size'){if(!G.playing)newSnake();else{G.snake=G.snake.filter(p=>p.x<N()&&p.y<N());fill()}}else fill()},u=>(u.need&&!A.hired.serpiente)||(u.after&&!sl(u.after)));
  if(A.owned.moto)shopBuy(MU,ml_,()=>MO.pts,c=>MO.pts-=c,(u,l)=>{MO.up[u.id]=l+1},u=>u.need&&!A.hired.moto);
  if(A.owned.carretera)shopBuy(RU,rl_,()=>RD.pts,c=>RD.pts-=c,(u,l)=>{RD.up[u.id]=l+1},u=>u.need&&!A.hired.carretera);
  if(A.owned.come)shopBuy(CU,cl_,()=>C.pts,c=>C.pts-=c,(u,l)=>{C.up[u.id]=l+1},u=>u.need&&!A.hired.come);
  if(A.owned.invasores)shopBuy(IU,il,()=>I.pts,c=>I.pts-=c,(u,l)=>{I.up[u.id]=l+1},u=>u.need&&!A.hired.invasores);
  if(A.owned.bloques)shopBuy(KU,kl,()=>K.pts,c=>K.pts-=c,(u,l)=>{K.up[u.id]=l+1;if(u.id==='width'||u.id==='boards')build()},u=>u.need&&!kHired());
  prestige();
  for(const u of UP)if(sl(u.id)>0)mark('S.'+u.id+' 1');for(const u of KU)if(kl(u.id)>0)mark('K.'+u.id+' 1');if(A.owned.carretera)for(const u of RU){const l=rl_(u.id);if(l>0)mark('R.'+u.id+' '+l)}if(A.owned.moto)for(const u of MU){const l=ml_(u.id);if(l>0)mark('M.'+u.id+' '+l)}
  for(const u of IU)if(il(u.id)>=u.max)mark('I.'+u.id+' MAX');if(I.best>=mw+10){mw=Math.floor(I.best/10)*10;mark('oleada '+mw)}if(UP.every(u=>sl(u.id)>=u.max))mark('SERPIENTE COMPLETA');if(KU.every(u=>kl(u.id)>=u.max))mark('BLOQUES COMPLETA');if(A.owned.invasores&&IU.every(u=>il(u.id)>=u.max))mark('INVASORES COMPLETA');if(A.owned.come&&CU.every(u=>cl_(u.id)>=u.max))mark('COMECOCOS COMPLETA');if(A.owned.carretera&&RU.every(u=>rl_(u.id)>=u.max))mark('CARRETERA COMPLETA');if(A.owned.moto&&MU.every(u=>ml_(u.id)>=u.max))mark('MOTOCROSS COMPLETA');if(C.best>=(cw||0)+5){cw=Math.floor(C.best/5)*5;mark('laberinto '+cw)}
  if(PR.filter(p=>p.id!=='gigante').every(p=>pl(p.id)>=p.max))mark('PREMIOS COMPLETOS');
  for(const m of MA)if(m.soon&&A.totalT>=m.unlock)mark('alcanza '+m.id);
  if(kl('boards')>=1)mark('2 tableros');if(kl('boards')>=4)mark('5 tableros');if(kl('boards')>=5)mark('6 tableros');
 }
 if(T-lastLog>=(T<60*60000?2*60000:10*60000)||T+DT>=END){const r=(A.totalT-lastTot)/((T-lastLog)/1000||1);lastTot=A.totalT;lastLog=T;
  rows.push([(T/60000|0)+' min','tiq '+fmt(A.tiques),'total '+fmt(A.totalT),r.toFixed(1)+'/s','fichas '+Math.floor(A.fichas),'S$ '+fmt(S.coins),'K$ '+fmt(K.pts),'I$tot '+fmt(I.total)+' w'+I.best+' m'+I.medals,'len '+S.best,'tabl '+boards.length,'regalos '+stats.gifts,'compradas '+stats.boughtF,'S/K/I/C '+fmt(TT.serpiente)+'/'+fmt(TT.bloques)+'/'+fmt(TT.invasores)+'/'+fmt(TT.come)+'/'+fmt(TT.carretera)+'/'+fmt(TT.moto),'partidasS '+stats.insS,'partidasK '+stats.insK].join(' | '))}
}
if(typeof __dump!=='undefined')__dump();console.log('HITOS');for(const e of ev)console.log(e.join('  '));
console.log('\\nRESUMEN CADA 10 MIN');for(const r of rows)console.log(r);
console.log('\\nPREMIOS',JSON.stringify(A.prize),'MEJORAS S',JSON.stringify(S.up),'MEJORAS K',JSON.stringify(K.up),'MEJORAS C',JSON.stringify(C.up),'I',JSON.stringify(I.up),'cocos',fmt(C.pts),'tiq',fmt(A.tiques));
`;
const doc={getElementById:()=>({classList:{remove(){},add(){}},offsetWidth:0,textContent:'',style:{}})};
const f=new Function('document','performance','Date','setTimeout','clearTimeout','Phaser',
 `let T=0;performance.now=()=>T;Date.now=()=>1e12+T;{${logic}\n${bot}}`);
const t0=process.hrtime.bigint();
f(doc,{now:()=>0},{now:()=>0},()=>0,()=>0,{});
console.log('\n(simulado en',Number(process.hrtime.bigint()-t0)/1e9|0,'s)');
