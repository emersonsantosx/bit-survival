/* ============ RUA DE CIDADE ABANDONADA (cidade, desenho 7) ============
   A rua deixa de ser asfalto liso: rachaduras, buracos, remendos, manchas de oleo, lixo solto, faixa central apagada, mato nas frestas e na calcada.
   Tudo e pintado DENTRO do desenho em blocos das ruas (drawCityRoads, js/13, guardado em cache pelo js/30), entao nao custa nada por quadro.
   Alem do piso, cenas na rua: fila de carros parados numa pista (a outra pista fica livre) e acidente com carro queimado, vidro e marca de freada.
   Nada daqui usa o sorteador do mundo (_rng): so hash da posicao, igual no anfitriao e no convidado, e o resto do mundo nasce igual ao desenho 6.
   Numeros no objeto RUA logo abaixo. */
(function(){
const hsh=(x,y,k)=>(((x|0)*73856093^(y|0)*19349663^(k|0)*83492791)>>>0)%10000/10000;
const RUA={
  cel:22,                       // largura da celula de sorteio ao longo da rua
  asf:'#3a3a40',                // asfalto (igual ao drawCityRoads, js/13)
  calc:'#7c7f84',
  fila:{chance:.05,min:3,max:5,vao:[41,52]},     // chance por trecho de 130 px; carros por fila; distancia entre carros
  acid:{chance:.012},
  dist:760,                     // distancia minima entre cenas
  borda:52,                     // longe de cruzamento
  carro:{w:36,h:20}
};
let cenas=[];
const inter=(x,y,m)=>cityInter.some(q=>x>q.x-m&&x<q.x+q.w+m&&y>q.y-m&&y<q.y+q.h+m);

/* quanto a rua esta acabada naquele pedaco da cidade: 0,3 (conservada) a 1 (destruida), em bairros de 380 px */
const gasto=(x,y)=>.5+.5*hsh(Math.floor(x/380),Math.floor(y/380),7);

function tufo(pen,x,y,k){   // mato: 3 a 4 folhas em tons de verde
  const c=['#2f5f26','#4a8a38','#6aa84a'];
  pen(x,y-2,1,3,c[k%3]);pen(x+1,y-1,1,2,c[(k+1)%3]);pen(x-1,y-1,1,2,c[(k+2)%3]);if(k&1)pen(x,y-3,1,1,c[2]);
}

/* chamado no fim de drawCityRoads (js/13): vr = ruas visiveis, vi = cruzamentos visiveis, pen(x,y,w,h,cor) */
function ruaGasto(vr0,vi0,pen,vx0,vy0,vx1,vy1){
  /* o cache do piso desenha em blocos: o que cai na emenda de dois blocos tem de sair igual nos dois, entao ruas e cruzamentos vem
     de uma lista propria, com folga maior que o maior desenho (a lista do drawCityRoads so tem folga de 8 e 14 px) */
  const M=60,vr=roads.filter(r=>!(r.x-M>vx1||r.x+r.w+M<vx0||r.y-M>vy1||r.y+r.h+M<vy0)),vi=cityInter.filter(q=>!(q.x-M>vx1||q.x+q.w+M<vx0||q.y-M>vy1||q.y+q.h+M<vy0));
  const inI=(x,y,w,h)=>{for(const q of vi)if(x+w>q.x-3&&x<q.x+q.w+3&&y+h>q.y-3&&y<q.y+q.h+3)return true;return false;};
  const inC=(x,y,w,h)=>{for(const q of vi)if(x+w>q.x-14&&x<q.x+q.w+14&&y+h>q.y-14&&y<q.y+q.h+14)return true;return false;};   // faixa de pedestres fica 3 a 11 px fora do cruzamento
  const CEL=RUA.cel;
  for(const r of vr){
    const vert=r.vert,L=vert?r.h:r.w,T=vert?r.w:r.h,a0=vert?r.y:r.x;
    const s0=Math.max(a0,(vert?vy0:vx0)-34),s1=Math.min(a0+L,(vert?vy1:vx1)+34);
    // faixa central apagada: repete a posicao dos tracos do drawCityRoads e cobre parte deles com asfalto
    if(!vert){
      const cy=r.y+Math.floor(r.h/2)-1;
      for(let x=r.x+Math.floor((Math.max(r.x+6,s0)-r.x)/20)*20;x<Math.min(r.x+r.w-6,s1);x+=20){
        if(x<r.x+6||inI(x,cy,11,2))continue;const h=hsh(x,cy,31),g=gasto(x,cy);
        if(h<.3*g)pen(x,cy,11,2,RUA.asf);else if(h<.5*g)pen(x+(h<.4*g?0:5),cy,6,2,RUA.asf);
      }
    }else{
      const cx=r.x+Math.floor(r.w/2)-1;
      for(let y=r.y+Math.floor((Math.max(r.y+6,s0)-r.y)/20)*20;y<Math.min(r.y+r.h-6,s1);y+=20){
        if(y<r.y+6||inI(cx,y,2,11))continue;const h=hsh(cx,y,31),g=gasto(cx,y);
        if(h<.3*g)pen(cx,y,2,11,RUA.asf);else if(h<.5*g)pen(cx,y+(h<.4*g?0:5),2,6,RUA.asf);
      }
    }
    for(let p=Math.floor((s0-a0)/CEL)*CEL;p<s1-a0;p+=CEL){
      const gx=vert?r.x:a0+p,gy=vert?a0+p:r.y,I=gasto(gx,gy),K=vert?91:0;
      const h=k=>hsh(gx,gy,k+K);
      // (u,v) = (ao longo, atravessado) da celula -> retangulo no mundo
      const rc=(u,v,lu,lv,col)=>{const x=vert?r.x+v:a0+p+u,y=vert?a0+p+u:r.y+v,w=vert?lv:lu,hh=vert?lu:lv;if(!inC(x,y,w,hh))pen(x,y,w,hh,col);};
      // rachadura: segue em zigue-zague e, as vezes, termina com mato
      if(h(1)<.55*I){
        let u=Math.floor(h(2)*CEL),v=3+Math.floor(h(3)*(T-8));const n=8+Math.floor(h(4)*18);
        for(let k=0;k<n;k++){rc(u,v,1,1,'#26262b');u++;if(hsh(gx+k,gy,K+5)<.4)v+=hsh(gx,gy+k,K+6)<.5?-1:1;if(v<2||v>T-3)break;
          if(k%7===3&&h(5)<.6){const sg=h(6)<.5?-1:1;rc(u,v+sg,1,1,'#26262b');rc(u+1,v+sg*2,1,1,'#26262b');rc(u+2,v+sg*2,1,1,'#26262b');}}
        if(h(7)<.5&&u<CEL+14){const x=vert?r.x+v:a0+p+u,y=vert?a0+p+u:r.y+v;if(!inC(x,y,2,2))tufo(pen,x,y,Math.floor(h(8)*3));}
      }
      // buraco com borda clara em cima e sombra
      if(h(9)<.12*I){
        const w=7+Math.floor(h(10)*8),d=4+Math.floor(h(11)*4),u=Math.floor(h(12)*(CEL-w)),v=4+Math.floor(h(13)*(T-d-8));
        rc(u+1,v-1,w-2,1,'#4a4a52');rc(u+1,v,w-2,1,'#2e2e33');rc(u,v+1,w,d-2,'#242429');rc(u+1,v+d-1,w-2,1,'#2e2e33');rc(u+2,v+1,2,1,'#1c1c20');
      }
      // remendo de asfalto mais escuro e meio retangular
      if(h(14)<.12*I){
        const w=14+Math.floor(h(15)*8),d=8+Math.floor(h(16)*6),u=Math.floor(h(17)*4),v=3+Math.floor(h(18)*(T-d-6));
        rc(u,v,w,d,'#37373d');rc(u+1,v,w-3,1,'#2f2f35');rc(u+2,v+d-1,w-4,1,'#2f2f35');rc(u,v+1,1,d-3,'#2f2f35');rc(u+w-1,v+2,1,d-3,'#3f3f46');
      }
      // mancha de oleo
      if(h(19)<.18*I){const u=Math.floor(h(20)*(CEL-9)),v=4+Math.floor(h(21)*(T-10));rc(u+1,v,6,1,'#2c2c32');rc(u,v+1,8,2,'#2a2a30');rc(u+2,v+3,4,1,'#2c2c32');}
      // lixo solto, mais perto do meio-fio: papel, folha seca, saco preto, caco de vidro
      if(h(22)<.42*I)for(let m=0,nm=1+Math.floor(h(27)*3);m<nm;m++){
        const u=Math.floor(hsh(gx,gy,K+60+m)*(CEL-4)),v=h(24)<.5?1+Math.floor(hsh(gx,gy,K+65+m)*7):T-8+Math.floor(hsh(gx,gy,K+65+m)*7),k=Math.floor(hsh(gx,gy,K+70+m)*5);
        if(k===4){rc(u,v,3,2,'#6a6c70');rc(u+1,v-1,2,1,'#85888d');rc(u+3,v+1,2,1,'#55575c');}
        else if(k===0){rc(u,v,3,2,'#b9b5a6');rc(u+1,v+1,2,1,'#8f8c80');}
        else if(k===1){rc(u,v,2,2,'#8a5a2a');rc(u+2,v+1,1,1,'#6a4220');}
        else if(k===2){rc(u,v,5,3,'#232327');rc(u+1,v,2,1,'#3a3a40');rc(u+4,v+1,2,1,'#232327');}
        else{rc(u,v,1,1,'#a8cadb');rc(u+3,v+1,1,1,'#dbeaf0');rc(u+1,v+2,1,1,'#dbeaf0');}
      }
      // sangue seco: respingo pequeno e escuro, raro
      if(h(52)<.07*I){const u=Math.floor(h(53)*(CEL-7)),v=4+Math.floor(h(54)*(T-10));rc(u+1,v,4,1,'#4a1c20');rc(u,v+1,6,2,'#3e161a');rc(u+2,v+3,3,1,'#4a1c20');if(h(55)<.5)rc(u+7,v+2,1,1,'#3e161a');}
      // calcada: mato no meio-fio e rachadura de lado a lado
      for(let s=0;s<2;s++){
        const vb=s?T+1+Math.floor(h(30+s)*6):-2-Math.floor(h(30+s)*6);
        if(h(32+s)<.5*I){const x=vert?r.x+vb:a0+p+Math.floor(h(34+s)*(CEL-3))+1,y=vert?a0+p+Math.floor(h(34+s)*(CEL-3))+1:r.y+vb;
          if(!inC(x,y,2,2)){tufo(pen,x,y,Math.floor(h(36+s)*3));if(h(48+s)<.5)tufo(pen,x+3,y+(h(50)<.5?0:1),Math.floor(h(51+s)*3));}}
        if(h(56+s)<.38*I){const u=Math.floor(h(58+s)*(CEL-7)),w=4+Math.floor(h(60+s)*4),vv=s?T+4:-8;rc(u,vv,w,3,'#3d6e30');rc(u+1,vv-(s?0:-3),w-2,1,'#5a9a44');rc(u+2,vv+1,1,1,'#2f5f26');}   // grama invadindo a calcada
        if(h(38+s)<.3*I){const u=Math.floor(h(40+s)*(CEL-6));let uu=u;
          for(let k=0;k<8;k++){const v=s?T+k:-1-k;rc(uu,v,1,1,'#5c5f64');if(hsh(gx+k,gy,K+44+s)<.45)uu+=hsh(gx,gy+k,K+46+s)<.5?-1:1;}}
      }
    }
  }
  /* cenas: manchas e vidro no chao (os carros sao veiculos de verdade, criados em cityRuaGen) */
  for(const c of cenas){
    if(c.x-40>vx1||c.x+c.w+40<vx0||c.y-40>vy1||c.y+c.h+40<vy0)continue;
    for(const q of c.marca){
      if(q.k==='queima'){   // elipse queimada: linhas de largura diferente + borda mais clara de fuligem
        for(let j=-q.ry;j<=q.ry;j++){const w=Math.round(q.rx*Math.sqrt(1-(j*j)/(q.ry*q.ry+.01)));pen(q.x-w,q.y+j,w*2,1,'#1b1b1f');if(Math.abs(j)>=q.ry-1)pen(q.x-w,q.y+j,w*2,1,'#232328');}
        for(let i=0;i<10;i++)pen(q.x+Math.round((hsh(q.x,q.y,i)-.5)*q.rx*3),q.y+Math.round((hsh(q.y,q.x,i+9)-.5)*q.ry*3),2,1,'#26262b');
      }else if(q.k==='freada'){pen(q.x,q.y,q.w,q.h,'#26262b');}
      else if(q.k==='vidro'){for(let i=0;i<q.n;i++){const x=q.x+Math.floor(hsh(q.x,q.y,i)*q.w),y=q.y+Math.floor(hsh(q.y,q.x,i+3)*q.h);pen(x,y,1,1,i%3?'#a8cadb':'#e4f0f4');}}
      else if(q.k==='lixo'){for(let i=0;i<q.n;i++){const x=q.x+Math.floor(hsh(q.x,q.y,i+20)*q.w),y=q.y+Math.floor(hsh(q.y,q.x,i+30)*q.h),t=i%4;
        if(t===0)pen(x,y,3,2,'#b9b5a6');else if(t===1)pen(x,y,2,2,'#8a5a2a');else if(t===2){pen(x,y,5,3,'#232327');pen(x+1,y,2,1,'#3a3a40');}else pen(x,y,4,3,'#7a4a3a');}}
    }
  }
}

/* cenas de rua: chamado depois dos carros da cidade (js/09). Devolve o proximo id de veiculo. */
function cityRuaGen(vId,carCols){
  cenas=[];window.cityScenes=cenas;
  if(selectedMap!=='city'||typeof cityLayout==='undefined'||cityLayout<7)return vId;
  const col=k=>carCols[Math.floor(hsh(k,3,5)*carCols.length)];
  roads.forEach((r,ri)=>{
    const vert=r.vert,L=vert?r.h:r.w,T=vert?r.w:r.h;
    if(T<60)return;
    for(let p=150;p<L-170;p+=90){
      const h=hsh(ri,p,11);   // (passo de 90 px: filas curtas cabem entre dois cruzamentos)
      const tipo=h<RUA.fila.chance?'fila':h>1-RUA.acid.chance?'acidente':null;if(!tipo)continue;
      const lane=hsh(ri,p,12)<.5?.25:.75;                    // mesmo sentido do resto da cidade: .75 vai para leste/norte
      const face=vert?(lane>.5?-Math.PI/2:Math.PI/2):(lane>.5?0:Math.PI);
      const along=vert?(lane>.5?-1:1):(lane>.5?1:-1);                        // sentido de avanco no eixo (+1 cresce)
      const cv=(u,v)=>vert?{x:Math.round(r.x+T*lane+v),y:Math.round(r.y+p+u*along)}:{x:Math.round(r.x+p+u*along),y:Math.round(r.y+T*lane+v)};
      const n=tipo==='fila'?RUA.fila.min+Math.floor(hsh(ri,p,13)*(RUA.fila.max-RUA.fila.min+1)):3;
      const cars=[],gap=RUA.fila.vao[0]+Math.floor(hsh(ri,p,14)*(RUA.fila.vao[1]-RUA.fila.vao[0]));
      let ok=true;
      if(tipo==='fila'){
        for(let i=0;i<n;i++){const q=cv(i*gap+(hsh(ri,p,20+i)-.5)*6,(hsh(ri,p,30+i)-.5)*6);cars.push({x:q.x,y:q.y,face:face+(hsh(ri,p,40+i)-.5)*.1,queimado:false});}
      }else{
        const a=cv(0,0),cs=lane>.5?-1:1;
        const bb=vert?{x:a.x+cs*9,y:cv(32,0).y}:{x:cv(32,0).x,y:a.y+cs*9};
        cars.push({x:a.x,y:a.y,face:face+.05,queimado:false});
        cars.push({x:bb.x,y:bb.y,face:face-.75,queimado:true});
        const c=cv(-46,hsh(ri,p,50)*4);cars.push({x:c.x,y:c.y,face:face+.08,queimado:false});
      }
      // limites: dentro da rua, fora de cruzamento, longe de outras cenas, postes e carros
      const xs=cars.map(c=>c.x),ys=cars.map(c=>c.y),bx0=Math.min(...xs)-22,bx1=Math.max(...xs)+22,by0=Math.min(...ys)-22,by1=Math.max(...ys)+22;
      for(const c of cars){
        if(c.x<r.x+14||c.x>r.x+r.w-14||c.y<r.y+14||c.y>r.y+r.h-14)ok=false;
        if(inter(c.x,c.y,RUA.borda))ok=false;
        for(const v of vehicles)if(Math.abs(v.x-c.x)<46&&Math.abs(v.y-c.y)<46)ok=false;
        for(const d of decorations)if(d.solid&&d.type!=='lamp'&&Math.hypot(d.x-c.x,d.y-c.y)<26)ok=false;
      }
      for(const c of cenas)if(Math.hypot(c.cx-(bx0+bx1)/2,c.cy-(by0+by1)/2)<RUA.dist)ok=false;
      if(!ok)continue;
      const marca=[];
      cars.forEach((c,i)=>{
        vehicles.push({id:vId++,x:c.x,y:c.y,w:RUA.carro.w,h:RUA.carro.h,col:c.queimado?'#2b2622':col(ri*977+p+i),looted:c.queimado||hsh(ri,p,60+i)<.45,spd:0,face:c.face,
          hp:VEH.car.hp,maxHp:VEH.car.hp,cena:1});
        if(c.queimado)marca.push({k:'queima',x:c.x,y:c.y+2,rx:24,ry:14});
      });
      if(tipo==='acidente'){
        const q=cars[1];
        marca.push({k:'vidro',x:q.x-26,y:q.y-20,w:52,h:40,n:26});
        const a=cars[0];   // marca de freada: duas linhas de 20 px atras do primeiro carro
        const ini=along>0?-34:14;
        if(vert)marca.push({k:'freada',x:a.x-5,y:a.y+ini,w:1,h:20},{k:'freada',x:a.x+5,y:a.y+ini,w:1,h:20});
        else marca.push({k:'freada',x:a.x+ini,y:a.y-5,w:20,h:1},{k:'freada',x:a.x+ini,y:a.y+5,w:20,h:1});
      }
      marca.push({k:'lixo',x:bx0+8,y:by0+8,w:bx1-bx0-16,h:by1-by0-16,n:tipo==='fila'?7:11});
      cenas.push({tipo,x:bx0,y:by0,w:bx1-bx0,h:by1-by0,cx:(bx0+bx1)/2,cy:(by0+by1)/2,marca});
    }
  });
  return vId;
}
Object.assign(window,{cityRuaGen,cityRuaGasto:ruaGasto,CITY_RUA:RUA});
window.cityScenes=cenas;
})();
