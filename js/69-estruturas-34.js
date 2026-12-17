/* Quiosque, posto de salva-vidas, bicicleta e bloco de gelo em 3/4: o topo aparece (telhado, plataforma, rodas em elipse) e a frente fica com a fachada.
   Antes eram fachadas retas, de frente, que pareciam deitadas no chao. Desenho chamado de drawDecoration0 (js/13) por estrutura34(). */
(function(){
const X=(x,y,w,h,c)=>R(x,y,w,h,c);
const E34={
  kiosk(x,y){
    /* telhado listrado visto de cima, faixa da frente, parede com janela e balcao que sai da parede */
    for(let i=0;i<13;i++){const c=i%2?'#f4f1e8':'#e2503c';X(x-27+i*4.3,y-47,5,9,c);}
    X(x-27,y-47,56,1,'rgba(255,255,255,.35)');X(x-27,y-39,56,1,'rgba(0,0,0,.18)');
    for(let i=0;i<13;i++){const c=i%2?'#e2d8c0':'#c8402e';X(x-27+i*4.3,y-38,5,4,c);}
    for(let i=0;i<13;i++)X(x-27+i*4.3+1,y-34,3,1,i%2?'#e2d8c0':'#c8402e');            // franjas
    X(x-12,y-56,24,8,'#2a8fd0');X(x-12,y-56,24,1,'#6ac0f0');X(x-9,y-53,18,1,'#f4f1e8');X(x-12,y-48,24,1,'#1a5f90');   // letreiro em cima do telhado
    X(x-24,y-33,48,29,'#f2e9d2');X(x+19,y-33,5,29,'#d9cfb4');                           // parede e canto sombreado
    X(x-24,y-4,48,4,'#bdb293');X(x-24,y-1,48,1,'#8a8068');
    X(x-18,y-30,36,11,'#2e4a63');X(x-18,y-30,36,1,'#1e3346');X(x-16,y-28,8,4,'rgba(255,255,255,.12)');   // janela
    X(x-21,y-19,42,2,'#c09868');X(x-21,y-17,42,3,'#8a6a44');X(x-21,y-14,42,1,'#5a4228');                // balcao: topo claro e frente
    X(x-14,y-12,6,5,'#e8c040');X(x+4,y-12,6,5,'#d84040');                                               // mercadoria na frente
  },
  lifeguard(x,y){
    const wd='#a8845a',wl='#c8a478',wk='#6a4e2c';
    /* pernas de tras (mais curtas) e da frente, escada e plataforma com o topo aparecendo */
    X(x-9,y-18,3,8,wk);X(x+6,y-18,3,8,wk);
    X(x-11,y-22,22,5,wl);X(x-11,y-17,22,3,wd);X(x-11,y-14,22,1,wk);                                   // plataforma: topo e beiral da frente
    X(x-10,y-14,3,14,wd);X(x+7,y-14,3,14,wd);X(x-10,y-14,1,14,wl);X(x+7,y-14,1,14,wl);                // pernas da frente
    X(x-8,y-7,16,1,wk);                                                                                // travessa
    for(let k=0;k<4;k++)X(x-3,y-13+k*4,6,1,wl);X(x-3,y-14,1,14,wk);X(x+2,y-14,1,14,wk);                // escada
    /* cabine: parede da frente e lado, janela, telhado visto de cima */
    X(x-9,y-40,18,18,'#ece4d2');X(x+6,y-40,3,18,'#cfc6b2');X(x-6,y-36,12,7,'#2e4a63');X(x-6,y-36,12,1,'#1e3346');
    X(x-6,y-29,12,1,'#f4f1e8');
    X(x-13,y-47,26,5,'#e2503c');X(x-13,y-47,26,1,'#f08070');X(x-13,y-42,26,2,'#a83020');             // telhado: topo claro e beiral
    X(x-13,y-52,26,5,'#c8402e');X(x-13,y-52,26,1,'#e06a58');                                           // face de cima do telhado (inclinada)
    X(x+11,y-66,1,16,'#444');X(x+12,y-66,8+Math.round(Math.sin(T*4)*1),5,'#e2503c');X(x+12,y-66,8,1,'#f08070');
  },
  bike(x,y){
    /* de lado em 3/4: rodas achatadas em elipse (a bicicleta e vista de cima e de frente ao mesmo tempo) */
    ctx.strokeStyle='#2c2c30';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.ellipse(x-6,y-3,3.6,2.6,0,0,6.283);ctx.stroke();
    ctx.beginPath();ctx.ellipse(x+6,y-3,3.6,2.6,0,0,6.283);ctx.stroke();
    ctx.strokeStyle='#c83a2a';ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(x-6,y-3);ctx.lineTo(x-1,y-8);ctx.lineTo(x+4,y-8);ctx.lineTo(x+6,y-3);ctx.moveTo(x-1,y-8);ctx.lineTo(x+1,y-3);ctx.lineTo(x-6,y-3);ctx.stroke();
    X(x-4,y-11,5,2,'#2c2c30');X(x+4,y-12,1,4,'#8a929a');X(x+2,y-13,5,1,'#2c2c30');                      // banco e guidao
  },
  frozen(x,y){
    /* bloco de gelo com o corpo dentro: topo claro, frente e lado mais escuro */
    X(x-7,y-20,14,4,'#e4f4fc');X(x-7,y-20,14,1,'#ffffff');
    X(x-7,y-16,14,17,'#9cc4e0');X(x+4,y-16,3,17,'#6f9cc0');X(x-7,y-16,2,17,'#c0def0');
    X(x-3,y-14,6,3,'#5a4636');X(x-3,y-11,6,8,'#3a5a82');X(x-3,y-3,2,3,'#2a2a34');X(x+1,y-3,2,3,'#2a2a34');   // vulto: cabeca, corpo e pernas
    X(x-6,y-1,14,2,'rgba(255,255,255,.5)');
  }
};
window.estrutura34=function(t,x,y){const f=E34[t];if(!f)return false;f(x,y);return true;};
})();
