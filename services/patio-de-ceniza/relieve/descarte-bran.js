// El hueco se despliega junto al tirador de Equipo. El frasco y su d4
// viajan juntos. El dado de Acción que se pagó sigue en Gastados.
const descarteDeBran=(()=>{
  let caja=null,cuenco=null,vuelo=null,punto=null;
  const mesa=()=>direccion.estado;
  const activo=()=>mesa()?.roguelite?.potion;
  const pos=(u,z)=>volumen.pos(caja.x+caja.w*u,caja.y+caja.h*.465,z);
  function contiene(client){
    if(!caja)return false;
    const p=tablePoint(client),r=Math.max(6/camaraMapa.scale,view.tile*.065);
    return bancoDados.area(p)==='discard'||
      p.x>=caja.x-r&&p.x<=caja.x+caja.w+r&&p.y>=caja.y-r&&p.y<=caja.y+caja.h+r;
  }
  function guardar(){
    const p=activo();
    if(!p?.used||mesa()?.cantera?.descarte)return;
    return canteraBran.enviar('descartar',{anchor:p.result});
  }
  function soltar(h,client){
    const p=activo();
    if(!p?.used||p.result!==h.source?.directedId||!contiene(client))return false;
    const v=tablePoint(client);
    punto=volumen.pos(v.x,v.y,.51);
    guardar()?.finally(()=>{punto=null;});
    return true;
  }
  function recibir(a,prev,frasco){
    const uso=a.cantera?.descarte;
    if(!uso||!prev||prev.scene.instance!==a.scene.instance||reduced.matches){vuelo=null;return;}
    if(uso.id===prev.cantera?.descarte?.id)return;
    const tiro=prev.rolls.find(r=>r.id===uso.id);
    const dado=piezasDirigidas.dado('mesa:'+uso.id);
    const desde=dado?.body.position||tiro?.pose;
    vuelo={t:performance.now(),frasco,dado:punto||(desde&&volumen.mesa(desde))};
  }
  function textura(g,w,h,angosto){
    g.drawImage(deskWalnut,0,0,w,h);
    const sombra=g.createLinearGradient(0,0,0,h);
    sombra.addColorStop(0,'#d9aa6c49');sombra.addColorStop(.25,'#461f0a25');
    sombra.addColorStop(.78,'#0c03027a');sombra.addColorStop(1,'#130607ec');
    g.fillStyle=sombra;g.fillRect(0,0,w,h);
    function borde(dx,dy,c,ancho){
      g.beginPath();
      g.moveTo(dx,h);g.lineTo(dx,h*.31);g.lineTo(dx+h*.21,dy);g.lineTo(w-dx-h*.21,dy);
      g.lineTo(w-dx,h*.31);g.lineTo(w-dx,h);g.lineWidth=ancho;g.strokeStyle=c;g.stroke();
    }
    borde(8,9,'#200f07',7);borde(9,8,'#b38959',3);
    const fondo=g.createLinearGradient(0,0,0,h);
    fondo.addColorStop(0,'#100905');fondo.addColorStop(.48,'#3b1b16');fondo.addColorStop(1,'#60352a');
    g.beginPath();g.roundRect(w*.504,h*.119,w*.455,h*.719,h*.16);
    g.strokeStyle='#c3985e';g.lineWidth=7;g.stroke();g.fillStyle=fondo;g.fill();
    g.setLineDash([6,7]);g.lineWidth=1.5;g.strokeStyle='#b38d5f99';
    g.beginPath();g.roundRect(w*.521,h*.189,w*.422,h*.58,h*.098);g.stroke();g.setLineDash([]);
    g.font='650 '+(angosto?43:48)+'px "Cinzel de clase",Georgia,serif';
    g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#160903';g.fillText('Descarte',w*.266,h*.491+4,w*.418);
    g.fillStyle='#f1d4a3';g.fillText('Descarte',w*.266,h*.491,w*.418);
  }
  function preparar({b,t,z},table){
    caja=cuenco=null;
    if(!table.roguelite?.potion?.placed&&!table.cantera.descarte)return;
    const ancho=b.w*.298,alto=Math.min(view.tile*.5,ancho*.284);
    caja={x:b.x+b.w*.693,y:b.y-alto*.95,w:ancho,h:alto};
    const r=volumen.rect(caja,z-.022);
    const angosto=alto/ancho>.255;
    const w=660,h=angosto?188:157;
    const tex=t.surface('descarte-bran',[angosto,document.fonts.status].join('/'),w,h,g=>textura(g,w,h,angosto),1);
    volumen.panel(t,'descarte-bran',r,tex,{
      depth:.119,bevel:.01,cut:r.h*.215,
      holes:[{path:volumen.box(r.w*.447,r.h*.687,r.h*.113,r.w*.508,r.h*.131),depth:.046}]
    });
    const tam=Math.min(.48,r.w*.194);
    cuenco={frasco:pos(.626,z+.19*tam),dado:pos(.839,z+.14*tam),tam};
  }
  function camino(p,desde,k){
    if(!desde||k===1)return p;
    const a=k*k*(3-2*k);
    return vec(mix(desde.x,p.x,a),mix(desde.y,p.y,a),mix(desde.z,p.z,a)+.49*Math.sin(k*Math.PI));
  }
  function montar(t,pieza,cuerpo,gestos,lista,die,now,desc){
    if(!cuenco||!desc)return false;
    let animada=false;
    const ms=vuelo?now-vuelo.t:Infinity;
    for(const id of ['cura','potion']){
      if(id==='cura'&&redomaDeBran.enVuelo)continue;
      const dado=id==='cura',origen=dado?'dado':'frasco',o=lista.find(v=>v.guarda&&v.id===id);
      const h=gestos.moviendo;
      const mano=o&&h?.o.key===o.key,cae=o&&gestos.descenso(o,now);
      const dedo=cae?.p||(mano&&tablePoint(h.last));
      const a=dedo?volumen.pos(dedo.x,dedo.y,.51):vuelo?.[origen];
      const k=cae?.k??(mano?0:clamp((ms-(dado?75:0))/480,0,1));
      const p=camino(cuenco[origen],a,k);
      const d=mix(.58,cuenco.tam,k);
      if(o&&gestos.encima(o))p.z+=.021;
      if(dado){
        const q=o?.q||dockedAttitude(4,desc.valor,view.portrait);
        t.sobreDecorado(()=>die({sides:4,finish:'amber'},{q},d*.422,{point:p,passive:true}));
      }else{
        const basis=volumen.spin(mix(.12,.43,k),d);
        const base=p.vsub(volumen.matrix(cuerpo,basis));
        t.sobreDecorado(()=>pieza(t,'potion',base,basis,{id:'potion'},{abierta:true,vacia:1,partes:[]}));
      }
      if(!mano&&k<1)animada=true;
    }
    if(ms>555&&vuelo){
      vuelo=null;woodSound('seat',.29,0,.81);
    }
    return animada;
  }
  function resumen(){
    if(!caja)return null;
    return {centro:screenPoint({x:caja.x+caja.w*.5,y:caja.y+caja.h*.5}),
      frasco:screenPoint(volumen.screen(cuenco.frasco)),dado:screenPoint(volumen.screen(cuenco.dado))};
  }
  return {preparar,recibir,guardar,soltar,contiene,montar,resumen,get encaje(){return cuenco;}};
})();
