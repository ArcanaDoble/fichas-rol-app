// Ambas hojas son las páginas reales del cuaderno. La vuelta sólo cambia su recorte.
function encuadernarHojas(libro, orden, app) {
  const papel=libro.querySelector('.md-paper'), pliegos=libro.querySelector('#md-leaves');
  const rizo=libro.querySelector('#md-curl');
  const reducido=matchMedia('(prefers-reduced-motion: reduce)');
  const hoja=id=>document.getElementById('md-'+id);
  const adyacente=sentido=>orden[orden.indexOf(app.actual())+sentido];
  let vuelta=null, dedo=null, cuadro=0, pulsoRueda=0, finRueda=0, ruedaUsada=false, ultimoArrastre=null;

  function dibujar(fraccion) {
    const v=vuelta;
    if (!v) return;
    v.progreso=Math.min(1,Math.max(0,fraccion));
    const p=v.progreso, curva=Math.sin(Math.PI*p);
    const x=(v.sentido>0?1-p:p)*v.ancho;
    const sesgo=v.sentido*curva*Math.min(33,v.ancho*.07);
    const arriba=x+sesgo, abajo=x-sesgo;
    v.origen.style.clipPath=v.sentido>0
      ? 'polygon(0 0,'+arriba+'px 0,'+abajo+'px 100%,0 100%)'
      : 'polygon('+arriba+'px 0,100% 0,100% 100%,'+abajo+'px 100%)';
    const ancho=curva*Math.min(85,v.ancho*.175);
    const inclina=Math.atan2(-2*sesgo,v.alto);
    rizo.style.transform='translateX('+arriba+'px) skewX('+inclina+'rad) scaleX('+(v.sentido*ancho/100)+')';
    rizo.style.opacity=String(Math.min(1,curva*4));
  }
  function acabar(cambiar) {
    cancelAnimationFrame(cuadro);
    if (!vuelta) return;
    const v=vuelta, foco=v.origen.contains(document.activeElement);
    vuelta=null;
    delete pliegos.dataset.girando;
    v.origen.style.clipPath='';
    v.origen.classList.remove('md-hoja-sale');
    v.destino.classList.remove('md-hoja-entra');
    v.destino.removeAttribute('aria-hidden');
    v.destino.hidden=!cambiar;
    v.destino.inert=!cambiar;
    if (cambiar) {
      app.confirmar(v.nombre);
      if(foco) hoja('tab-'+v.nombre).focus({preventScroll:true});
    } else app.descartar(v.nombre);
  }
  function comenzar(nombre) {
    if (!nombre || nombre===app.actual() || !app.abierta()) return false;
    const origen=hoja(app.actual()), destino=hoja(nombre);
    vuelta={nombre, origen, destino, sentido:orden.indexOf(nombre)>orden.indexOf(app.actual())?1:-1,
      ancho:pliegos.clientWidth, alto:Math.max(1,pliegos.clientHeight), progreso:0};
    destino.hidden=false; destino.inert=true; destino.setAttribute('aria-hidden','true');
    destino.classList.add('md-hoja-entra');origen.classList.add('md-hoja-sale');
    pliegos.dataset.girando='';app.preparar(nombre);
    dibujar(0);
    return true;
  }
  function soltar(destino) {
    cancelAnimationFrame(cuadro);
    const v=vuelta;
    if(!v) return;
    if(reducido.matches){acabar(!!destino);return;}
    const inicio=performance.now(), desde=v.progreso;
    const duracion=(destino?270:160)*Math.abs(destino-desde);
    const paso=ahora=>{
      if(vuelta!==v)return;
      const t=Math.min(1,(ahora-inicio)/Math.max(1,duracion));
      dibujar(desde+(destino-desde)*(1-(1-t)**2));
      if(t<1)cuadro=requestAnimationFrame(paso);else acabar(!!destino);
    };
    cuadro=requestAnimationFrame(paso);
  }
  function cancelar() {
    const mano=dedo;dedo=null;
    if(mano && papel.hasPointerCapture(mano.id)) papel.releasePointerCapture(mano.id);
    acabar(false);
  }
  function ir(nombre) {
    if(!nombre)return;
    cancelar();
    if(comenzar(nombre)){app.sonido();soltar(1);}
  }
  function avanzar(sentido){ir(adyacente(sentido));}

  papel.addEventListener('pointerdown',e=>{
    if(!app.abierta()||!e.isPrimary||e.button!==0||vuelta||dedo)return;
    ultimoArrastre=null;
    const interactivo=e.target.closest('button,a,summary,label,input,select,textarea,[role="button"],[contenteditable="true"]');
    if(interactivo&&!interactivo.matches('#md-prev,#md-next,[data-md-entry],:is(#md-bestiario,#md-escena,#md-ronda) summary'))return;
    dedo={id:e.pointerId,x:e.clientX,y:e.clientY,tiempo:performance.now(),gira:false};
  });
  papel.addEventListener('pointermove',e=>{
    if(!dedo||e.pointerId!==dedo.id)return;
    const dx=e.clientX-dedo.x,dy=e.clientY-dedo.y;
    if(!dedo.gira){
      if(Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx)){dedo=null;return;}
      if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.35)return;
      const sentido=dx<0?1:-1;
      if(!comenzar(adyacente(sentido))){dedo=null;return;}
      dedo.gira=true;papel.setPointerCapture(e.pointerId);
    }
    if(e.cancelable)e.preventDefault();
    if(!reducido.matches)dibujar(-dx*vuelta.sentido/vuelta.ancho);
  });
  function termina(e,cancelado) {
    if(!dedo||e.pointerId!==dedo.id)return;
    const mano=dedo;dedo=null;
    if(!mano.gira||!vuelta)return;
    if(!cancelado)ultimoArrastre={x:e.clientX,y:e.clientY,t:performance.now()};
    if(papel.hasPointerCapture(e.pointerId))papel.releasePointerCapture(e.pointerId);
    const distancia=(mano.x-e.clientX)*vuelta.sentido;
    const velocidad=distancia/Math.max(16,performance.now()-mano.tiempo);
    const pasa=!cancelado&&(distancia>Math.min(92,vuelta.ancho*.21)||distancia>35&&velocidad>.38);
    if(pasa)app.sonido();
    soltar(pasa?1:0);
    if(e.cancelable)e.preventDefault();
  }
  papel.addEventListener('pointerup',e=>termina(e,false));
  papel.addEventListener('pointercancel',e=>termina(e,true));
  papel.addEventListener('click',e=>{
    if(!e.isTrusted||!e.detail||!ultimoArrastre||performance.now()-ultimoArrastre.t>600)return;
    if(Math.hypot(e.clientX-ultimoArrastre.x,e.clientY-ultimoArrastre.y)<14){
      e.preventDefault();e.stopImmediatePropagation();ultimoArrastre=null;
    }
  },true);
  papel.addEventListener('lostpointercapture',e=>{if(dedo?.gira&&e.target===papel)termina(e,true);});
  papel.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&dedo&&!dedo.gira)dedo=null;});
  papel.addEventListener('wheel',e=>{
    const dx=e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX;
    if(e.ctrlKey||!dx||!e.shiftKey&&Math.abs(dx)<Math.abs(e.deltaY)*1.5)return;
    e.preventDefault();
    clearTimeout(finRueda);
    finRueda=setTimeout(()=>{pulsoRueda=0;ruedaUsada=false;},160);
    if(ruedaUsada||vuelta)return;
    pulsoRueda+=dx*(e.deltaMode===1?16:1);
    if(Math.abs(pulsoRueda)>=38){ruedaUsada=true;avanzar(Math.sign(pulsoRueda));}
  },{passive:false});
  window.addEventListener('blur',cancelar);
  window.addEventListener('resize',()=>{if(vuelta)cancelar();});
  return {ir,avanzar,cancelar,enMovimiento:()=>!!vuelta};
}
