// Perfil exclusivo de la comparativa anterior. Las tallas actuales tienen canto circular.
const perfilGarra=[[.33,-.176],[.425,-.174],[.465,-.127],[.473,-.094],
  [.562,-.036],[.562,.036],[.473,.094],[.465,.127],[.425,.174],[.33,.176]];
function cantoEn(b,dir){
  let r=.43; // Radio exterior del bisel, en unidades de la talla.
  if(b.grande && Math.round(b.tamano)===1 && typeof cunosDeMesa!=='undefined' && cunosDeMesa.anterior){
    const x=Math.abs(dir.x),y=Math.abs(dir.y);
    const u=(x+y)*Math.SQRT1_2,v=(y-x)*Math.SQRT1_2;
    for(const [a,c] of perfilGarra)r=Math.max(r,a*u+c*v);
  }
  return r*b.tamano;
}
function terminarEmbestida(h){
  if(!h.lunge)return h.hit;
  // Si el rival que compartía la loseta cae, la vuelta termina en el
  // asiento central sin saltar al soltar la copia de la embestida.
  const pieza=pieces.get(h.from);
  if(h.hit&&pieza)h.origin=copy(pieza.body);
  return placeBlowSource(h,h.separation);
}

// Coordenadas de una peana sobre la piedra. Su talla física es la misma
// en reposo, al recogerla y en duelo.
function pareja(a,b){
  return a.size<1&&b.size<1&&a.kind!==b.kind&&a.id!==b.id&&
    !a.defeated&&!b.defeated&&!!a.hidden===!!b.hidden&&a.x===b.x&&a.y===b.y;
}
function station(a,all){
  const half=(Math.max(1,a.size)-1)/2;
  const p={x:a.x+half,y:a.y+half};
  if(a.size<1&&all.some(b=>pareja(a,b))){
    const n=a.kind==='hero'?-1:1;
    p.x+=n*.213;
    p.y-=n*.213;
  }
  return p;
}

// Al arrimar dos monedas, la que descansa en la mesa hace sitio. El
// puntero sigue eligiendo la casilla original aunque la mano se aparte.
// La previsualización no asigna movimiento ni modifica la sala.
let entrando=null;
function hacerSitio(a,punto){
  if(a.size>=1||a.defeated)return null;
  const dst=anchor(punto,a),pasos=direccion.estado?.cantera?.destinos;
  if(pasos&&!pasos.some(d=>d.duelo&&d.x===dst.x&&d.y===dst.y))return null;
  const llegada={...a,...dst};
  for(const p of pieces.values()){
    const otro=p.actor;
    if(!pareja(llegada,otro)||p.pending||otro.duel&&otro.duel!==a.id)continue;
    const mano=station(llegada,[otro]),hueco=station(otro,[llegada]);
    // Compensar parte de la perspectiva al bajar la peana hacia su sitio.
    const alzada=.13,ajuste=oriented(0,alzada*view.lift/view.q*.63);
    mano.x+=ajuste.x;
    mano.y+=ajuste.y;
    return {rival:otro.id,hueco,mano,alzada};
  }
  return null;
}
