// La presión sólo se paga al soltar. El relieve de Vida anticipa el resultado
// con las piedras de la ficha, sin tocar su soporte físico ni sus destinos.
const defensaDeBran=(()=>{
  let mesa=null, espera=null, anterior=0, leer=false;
  const alturas=new Map();
  const pendiente=()=>tallaBran.activa&&mesa?.attack?.to==='bran'&&
    mesaRoguelite.estadoGolpe(mesa)==='defensa';
  const cd=()=>heroCD()+Number(!!mesa?.magia?.barreras?.some(b=>b.actor==='bran'));
  const propia=actor=>actor?.id==='bran'&&!actor.hidden&&!actor.defeated;
  const disponible=d=>d?.value&&!d.bankKey&&['ready','reserve'].includes(d.use);
  const pista=d=>'Lleva el '+d.value+' a Bran';
  function recibir(a,prev){
    if(prev?.scene.instance!==a.scene.instance||prev?.round!==a.round){
      alturas.clear();anterior=0;
    }
    const antes=prev?.attack;
    if(!antes||antes.rolls[0]!==a.attack?.rolls[0]||antes.guard!==a.attack?.guard){
      if(heldDie?.defensa)delete heldDie.defensa;
      espera=null;
    }
    mesa=a;
    // La primera revisión puede llegar antes de montar la ficha en WebGL.
    // El lector anuncia la defensa real, nunca las pruebas de arrastre.
    leer=true;
    if(!a.attack)canvas.removeAttribute('aria-description');
  }
  function agarrar(h,actor){
    if(!pendiente()||h.kind!=='stock')return false;
    const d=mesa.pool[h.index];
    if(!disponible(d))return false;
    const enBran=propia(actor);
    const saldo=mesa.attack.pressure-mesa.attack.guard-d.value;
    const texto=!enBran?pista(d):saldo<0?(saldo===-1?'Sobra 1':'Sobran '+(-saldo)):
      saldo>=cd()?'Suelta para cubrir':mesa.cantera||dueloFisico.libre?'Suelta para defender':'Suelta y toca a Bran';
    h.defensa={valor:d.value,enBran,texto};
    hint(texto,'Tu defensa sólo cambia al soltar el dado.');
    return true;
  }
  // La bandeja de Gastados admite el borde de un dado por comodidad.
  // Durante un golpe sólo la peana puede recibirlo, también en dos toques.
  function devolver(h,client,actor){
    const d=mesa.pool[h.index];
    if(!d||d.bankKey)return false;
    const sobreFuria=tallaBran.sobreFuria(client);
    if(!mesa.attack&&!sobreFuria)return false;
    const defendiendo=mesa.attack?.to==='bran'&&disponible(d);
    if(defendiendo&&propia(actor))return false;
    transitoDeDados.devolver(h);
    // Cancelar sobre el paño de origen es una decisión válida.
    if(d.use==='reserve'&&overManualReserve(client))return true;
    direccion.aviso(defendiendo?pista(d):mesa.attack?'Termina el golpe':'Al rival o a la funda');
    return true;
  }
  function confirmar(h,promesa){
    if(!pendiente())return promesa;
    const pago=espera={valor:h.source.value};
    return promesa.finally(()=>{
      if(espera===pago){espera=null;visualDirty=true;}
    });
  }
  function resumen(){
    if(!pendiente())return null;
    const a=mesa.attack;
    const mano=heldDie?.moved&&!heldDie.release?heldDie.defensa:null;
    const dado=espera?.valor||(mano?.enBran?mano.valor:0);
    const neto=a.pressure-a.guard,queda=neto-dado;
    const presion=Math.max(0,queda),umbral=cd();
    const amenaza=Math.min(room.heroHP,Math.floor(presion/umbral));
    return {presion:neto,cd:umbral,dado,prevista:presion,excedente:Math.max(0,-queda),amenaza};
  }
  function leyenda(){
    const d=resumen();
    if(!d){
      const a=mesa?.attack;
      return a?.to==='bran'&&a.guard>a.pressure?'Excedente '+(a.guard-a.pressure):'';
    }
    if(d.excedente)return 'Excedente '+d.excedente;
    return 'Presión '+d.prevista;
  }
  function actualizar(){
    const ahora=performance.now(),dt=clamp(ahora-anterior,1,55);
    anterior=ahora;
    const piedras=room.bench.stones;
    const situacion=resumen();
    if(leer){
      leer=false;
      if(situacion){
        const atacante=mesa.actors.find(a=>a.id===mesa.attack.from);
        const quien=atacante?atacante.name+' te ataca. ':'';
        const toque=mesa.cantera||dueloFisico.libre?'Toca su dado para aceptar. ':'';
        canvas.setAttribute('aria-description',quien+'Presión '+situacion.presion+', CD '+situacion.cd+'. '+toque+
          (mesa.cantera?'Pulsa Intro para resolver la defensa.':'Con Bran seleccionado, pulsa Intro para resolver la defensa.'));
      }
      else canvas.removeAttribute('aria-description');
    }
    let n=situacion?.amenaza||0;
    if(!n&&!alturas.size)return;
    let animando=false;
    for(let i=piedras.length-1;i>=0;i--){
      const id='vida'+i;
      if(!Number.isInteger(piedras[i])||seatingCards.has(id)||benchGrip?.material===id){
        alturas.delete(id);continue;
      }
      const arriba=n>0?1:0;
      if(arriba)n--;
      if(!arriba&&!alturas.has(id))continue;
      const valor=reduced.matches?arriba:mix(alturas.get(id)||0,arriba,1-Math.exp(-dt/(arriba?69:45)));
      if(Math.abs(arriba-valor)<.008){
        if(arriba)alturas.set(id,1);else alturas.delete(id);
      }else{
        alturas.set(id,valor);animando=true;
      }
    }
    if(animando)requestAnimationFrame(()=>{visualDirty=true;});
  }
  return {agarrar,devolver,recibir,confirmar,leyenda,resumen,actualizar,pendiente,
    relieve:id=>(alturas.get(id)||0)*.099};
})();
