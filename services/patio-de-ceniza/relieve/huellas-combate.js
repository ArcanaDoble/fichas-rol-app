// Un impacto por víctima. Leer los puntos de Vida de la sala, no la fuerza
// del golpe: el daño absorbido y el exceso sobre un enemigo caído no cuentan.
const huellasDeCombate=(()=>{
  let marcas=[];
  function recibir(a,prev){
    if(!prev||a.scene.instance!==prev.scene.instance){marcas=[];return;}
    const now=performance.now(),golpe=peanasDirigidas.golpe();
    for(const victima of a.actors){
      const id=victima.id,antes=prev.actors.find(x=>x.id===id);
      if(!Number.isFinite(antes?.hp)||!Number.isFinite(victima.hp)||antes.hp<=victima.hp||antes.hidden)continue;
      // Rectificar la cura (devolver la poción o volver a tirar) no es un
      // impacto. Un ataque posterior a la cura conserva su lectura normal.
      if(id==='bran'&&prev.roguelite?.potion?.used&&!prev.attack&&
        prev.roguelite.potion.result!==a.roguelite?.potion?.result)continue;
      const p=peanasDirigidas.asiento(id);
      if(!p)continue;
      const otro=peanasDirigidas.asiento(golpe?.from);
      const lado=p.tamano<.8?(id==='bran'?1:-1):otro&&otro.x>p.x?1:-1;
      marcas.push({id,position:p,altura:.42*p.tamano,lado,blocks:antes.hp-victima.hp,
        llegada:now,inicio:golpe?.to===id&&!golpe.hit?null:now});
    }
    if(marcas.length)visualDirty=true;
  }
  function pintar(){
    if(!marcas.length)return;
    const now=performance.now(),golpe=peanasDirigidas.golpe();
    marcas=marcas.filter(m=>{
      if(m.inicio===null){
        if(m.id===golpe?.to&&!golpe.hit&&now-m.llegada<750)return true;
        m.inicio=now;
      }
      const edad=(now-m.inicio)/1680;
      if(edad>=.99)return false;
      drawDamageNumber(m,edad);
      return true;
    });
    if(marcas.length)requestAnimationFrame(()=>{visualDirty=true;});
  }
  return {recibir,pintar,resumen:()=>marcas.map(m=>({id:m.id,perdida:m.blocks,visible:m.inicio!==null}))};
})();
