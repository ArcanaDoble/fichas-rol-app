// El asta pertenece a la moneda. Al declarar el golpe, el estandarte
// nombra a quien lo lanza y lleva su arma bordada en el extremo de la tela.
const estandarteDeAtaque = (() => {
  let zona;
  function agresor(m) {
    if (m?.cantera?.intencion) return m.cantera.intencion.actor;
    const a=m?.attack;
    // Trabajar sólo con las peanas que ha recibido este puesto.
    if (!a || !m.actors.some(t=>t.id===a.to&&t.kind==='hero'))return null;
    return m.actors.find(t=>t.id===a.from&&t.kind==='enemy'&&!t.defeated)?.id;
  }
  function tejido(actor, lado, perfil) {
    const tela = document.createElement('canvas');
    tela.width = 768;
    tela.height = 160;
    const g = tela.getContext('2d');
    const trazo = new Path2D('M5 8L758 8L711 81L758 152L5 152Z');
    g.save();
    if (lado < 0) { g.translate(768,0); g.scale(-1,1); }
    g.lineJoin = 'round';
    g.lineWidth = 12;
    g.strokeStyle = '#220f09';
    g.stroke(trazo);
    const color = g.createLinearGradient(0,0,0,160);
    for (const [k,v] of [[0,'#390d0c'],[.11,'#842620'],[.5,'#9b3225'],[.86,'#5d1414'],[1,'#2c0c0a']])
      color.addColorStop(k,v);
    g.fillStyle = color;
    g.fill(trazo);
    g.clip(trazo);
    for (let x=2;x<768;x+=4) {
      g.fillStyle = x%12 ? '#ffc57910' : '#1a000022';
      g.fillRect(x,0,2,160);
    }
    const pliegue = g.createLinearGradient(0,0,768,0);
    for (const [i,v] of ['#180603b0','#ffd2784a','#19050570','#ffc17716','#24060437','#e375450f','#18080466'].entries())
      pliegue.addColorStop(i/6,v);
    g.fillStyle=pliegue;
    g.fillRect(0,0,768,160);
    g.strokeStyle='#e2b568'; g.lineWidth=7; g.stroke(trazo);
    g.strokeStyle='#fdcc7a99'; g.lineWidth=4; g.setLineDash([11,6]);
    g.stroke(new Path2D('M0 20H737L696 81L737 140H0'));
    g.setLineDash([]);
    g.fillStyle='#ffda82'; g.fillRect(13,0,6,160);
    g.translate(88,80);
    g.lineCap='round';g.lineJoin='round';
    g.strokeStyle='#ffdd89';g.fillStyle='#ffe295';
    g.shadowColor='#210705';g.shadowOffsetY=5;g.shadowBlur=3;
    g.lineWidth=8;
    if(perfil==='arquero'){
      g.stroke(new Path2D('M-32 -47Q49 0 -32 47M-30 -44V44M-46 0H44'));
      g.fill(new Path2D('M23 -19L54 0L23 19L28 0Z'));
    }else if(perfil==='lancero'){
      g.stroke(new Path2D('M-44 44L17 -17M-9 -9L10 10'));
      g.fill(new Path2D('M5 -30L48 -48L30 -5L12 -7Z'));
    }else if(perfil==='ogro'){
      g.rotate(.72);
      g.stroke(new Path2D('M0 -3V51M-11 45H11'));
      g.fill(new Path2D('M-18 13L-29 -35L-17 -49L18 -49L29 -35L18 13Z'));
      g.fillStyle='#642118'; g.fillRect(-28,-33,56,8);g.fillRect(-22,-7,44,7);
    }else{
      g.rotate(.72);
      g.fill(new Path2D('M0 -56L12 -28L8 16H-8L-12 -28Z'));
      g.stroke(new Path2D('M0 16V50M-24 13Q0 24 24 13M-7 47H7'));
      g.fillStyle='#762d1b';g.fill(new Path2D('M-3 -18L0 -37L3 -18L0 12Z'));
    }
    g.restore();
    g.textBaseline='middle';g.textAlign='center';
    g.font='bold 95px "Cinzel de clase", Georgia, serif';
    g.shadowColor='#260600';g.shadowOffsetY=6;g.shadowBlur=5;
    g.fillStyle='#fff0c1';
    g.fillText(actor.name,lado>0?410:358,86,515);
    return tela;
  }

  // El reparto de los dados reserva la misma silueta que tiene el paño en
  // la cámara de juego. En móvil la cola puede superar una losa y media.
  function medidas(x,tamano) {
    const s=view.tile*camaraMapa.scale;
    const ancho=clamp(s*1.08,99,188)/s,alto=ancho/4.8;
    // Con el móvil apaisado la ficha ocupa el costado derecho. Medir
    // sólo el mapa visible evita meter el paño detrás del tirador.
    const izq=Math.max(0,screenPoint({x:view.left,y:0}).x);
    const der=Math.min(innerWidth,screenPoint({x:view.left+view.cols*view.tile,y:0}).x);
    const lado=screenPoint({x,y:0}).x>(izq+der)*.5?-1:1;
    return {ancho,alto,lado,z:.23*tamano+alto*1.54};
  }
  function reservar(a,obstaculos) {
    const {ancho,alto,lado,z}=medidas(project(a.x,a.y).x,a.tamano);
    // Proyecta el centro de la tela hasta la altura media de un dado.
    const altoAsta=(a.z||0)+.118*a.tamano+z-.16;
    const y=-.382*a.tamano+(.52*alto-altoAsta*view.lift)/view.q;
    const n=Math.ceil(ancho/.16);
    for(let i=0;i<=n;i++){
      const d=oriented(lado*ancho*i/n,y);
      obstaculos.push({x:a.x+d.x,y:a.y+d.y,r:.66*alto+.03});
    }
  }
  function montar(t, item, point, dims) {
    const m=direccion.estado;
    if (!item.key || agresor(m)!==item.key) return false;
    const actor=m.actors.find(a=>a.id===item.key);
    if(!actor) return false;
    const {matrix,hardware,tube,orb,screen,spin}=volumen;
    const inicio=point.vadd(matrix(vec(0,-.382,.118),dims));
    // En mesa la trama debe seguir siendo legible. En órbita el paño
    // conserva sus dimensiones, inclinación, reverso y sombra en 3D.
    const {ancho,alto,lado,z}=medidas(screen(inicio).x,item.size);
    const altoAsta=z+.065*ancho;
    hardware(t,'asta-de-ataque',inicio,poly=>{
      tube(poly,[vec(0,0,0),vec(0,0,1)],.024,3,12);
      tube(poly,[vec(0,0,.91),vec(0,0,.965)],.042,19,12);
      orb(poly,vec(0,0,.04),.052,3);
      orb(poly,vec(0,0,1),.048,19);
    },{basis:spin(0,altoAsta)});
    const modelo=t.mesh('gallardete/'+lado,poly=>{
      const vertice=(u,v)=>{
        const onda=Math.sin(u*8.6);
        const p=vec(lado*(.008+u),.026*onda+.097*v,-.207*v-.027*onda);
        return {p,uv:{x:lado>0?u:1-u,y:v},n:unit(vec(-.22*lado*Math.cos(u*8.6),.89,.45))};
      };
      for(let j=0;j<28;j++){
        const a=j/28,b=(j+1)/28;
        const fila=[vertice(a,0),vertice(b,0),vertice(b,1),vertice(a,1)];
        if(lado<0)fila.reverse();
        poly(fila.map(v=>v.p),fila.map(v=>v.n),fila.map(v=>v.uv),8);
      }
    });
    const arma=m.attack?.weapon||'';
    const perfil=actor.perfil||(/arco|ballesta/i.test(arma)?'arquero':/lanza/i.test(arma)?'lancero':
      /garrote|maza/i.test(arma)?'ogro':'espada');
    const textura=t.skin('estandarte/'+actor.name+'/'+perfil+'/'+lado,()=>tejido(actor,lado,perfil));
    const altoPalo=inicio.vadd(vec(0,0,z));
    t.add(modelo,textura,altoPalo,spin(0,ancho),{signal:1});
    const p=screen(altoPalo);
    zona={id:actor.id,x:p.x+lado*ancho*view.tile*.5,y:p.y+alto*view.tile*.52,
          w:ancho*view.tile,h:alto*view.tile*1.3};
    return true;
  }
  function resumen(m){
    if(!zona||agresor(m)!==zona.id||camaraLibre.activa)return null;
    return {actor:zona.id,centro:screenPoint(zona),ancho:zona.w*camaraMapa.scale,alto:zona.h*camaraMapa.scale};
  }
  return {montar,agresor,reservar,resumen,rect:id=>id===zona?.id?zona:null};
})();
