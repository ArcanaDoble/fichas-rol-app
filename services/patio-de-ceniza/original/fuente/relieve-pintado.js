// Una sola muestra de la ilustración por píxel. La profundidad suavizada limita la
// deformación cerca de la silueta y el desplazamiento se extingue en los cuatro bordes.
const paintedRelief=(()=>{
  const vertex=`attribute vec2 point;
    varying vec2 uv;
    void main(){ uv=vec2(point.x*.5+.5,.5-point.y*.5); gl_Position=vec4(point,0.,1.); }`;
  const fragment=round=>`precision highp float;
    uniform sampler2D art;
    uniform sampler2D depth;
    uniform vec2 shift;
    varying vec2 uv;
    void main(){
      vec2 margin=min(uv,1.-uv);
      vec2 edge=smoothstep(vec2(0.),vec2(.085),margin);
      float relief=(texture2D(depth,uv).r-.45)*edge.x*edge.y;
      ${round?'relief*=1.-smoothstep(.72,1.,2.*length(uv-.5));':''}
      gl_FragColor=texture2D(art,uv-shift*relief);
    }`;
  const plates=new Map();
  let pointerX=0,pointerY=0,lookX=0,lookY=0;
  function createPlate(image,round=false){
    const sheet=document.createElement('canvas');
    const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
    const scale=Math.min(1,1024/Math.max(w,h));
    sheet.width=Math.round(w*scale);sheet.height=Math.round(h*scale);
    const gl=sheet.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});
    if(!gl)return null;
    const program=gl.createProgram();
    for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment(round)]]){
      const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader);
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
    gl.useProgram(program);
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const point=gl.getAttribLocation(program,'point');
    gl.enableVertexAttribArray(point);gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
    gl.uniform1i(gl.getUniformLocation(program,'art'),0);
    gl.uniform1i(gl.getUniformLocation(program,'depth'),1);
    const textures=new WeakMap();
    function bind(unit,picture){
      gl.activeTexture(gl.TEXTURE0+unit);
      let texture=textures.get(picture);
      if(texture){gl.bindTexture(gl.TEXTURE_2D,texture);return;}
      texture=gl.createTexture();textures.set(picture,texture);gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,picture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    }
    const shift=gl.getUniformLocation(program,'shift');
    let lastX=NaN,lastY=NaN,lastArt,lastMap;
    return (art,map,x,y)=>{
      if(gl.isContextLost())return art;
      if(x!==lastX||y!==lastY||art!==lastArt||map!==lastMap){
        if(art!==lastArt){bind(0,art);lastArt=art;}
        if(map!==lastMap){bind(1,map);lastMap=map;}
        gl.uniform2f(shift,x,y);gl.drawArrays(gl.TRIANGLES,0,3);lastX=x;lastY=y;
      }
      return sheet;
    };
  }
  function illustration(id,image,x,y){
    if(reduced.matches||(!x&&!y))return image;
    const plate=plates.get(id);
    if(!plate?.map)return image;
    if(plate.render===undefined)plate.render=createPlate(image);
    return plate.render?.(image,plate.map,x,y)||image;
  }
  function initialize(el){
    for(const [id,url] of Object.entries(assets.relief)){
      readImage(url).then(map=>{
        plates.set(id,{map});
        if(id==='bran')plates.set('branPawn',{map:portraitMedallion(map,.06)});
        visualDirty=true;
      }).catch(()=>{});
    }
    const reset=()=>{pointerX=pointerY=0;};
    el.addEventListener('pointermove',e=>{
      if(!e.isPrimary||reduced.matches)return;
      const r=el.getBoundingClientRect();
      pointerX=clamp(2*(e.clientX-r.left)/r.width-1,-1,1);
      pointerY=clamp(2*(e.clientY-r.top)/r.height-1,-1,1);
    });
    for(const event of ['pointerleave','pointercancel','lostpointercapture'])el.addEventListener(event,reset);
    el.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')reset();});
    window.addEventListener('blur',reset);
    reduced.addEventListener('change',()=>{reset();visualDirty=true;});
  }
  function step(ms){
    const blend=1-Math.exp(-ms/72);
    const grip=classFrame.grip;
    let targetX=pointerX,targetY=pointerY;
    if(grip?.moved){
      targetX=clamp(grip.ox-classFrame.x,-1,1);
      targetY=clamp(grip.oy-classFrame.y,-1,1);
    }
    if(reduced.matches)targetX=targetY=0;
    if(lookX===targetX&&lookY===targetY)return;
    const follow=(a,b)=>Math.abs(a-b)<.008||reduced.matches?b:a+(b-a)*blend;
    lookX=follow(lookX,targetX);lookY=follow(lookY,targetY);visualDirty=true;
  }
  function portrait(image){return illustration('bran',image,lookX*.017,lookY*.009);}
  function sword(image,x,y){
    // Cuantizar la inclinación física mantiene la pintura quieta en reposo.
    const tiltX=Math.round(x*128)/128,tiltY=Math.round(y*128)/128;
    // Más recorrido al levantar la carta. El límite conjunto evita estirar el filo en diagonal.
    const gain=1/Math.sqrt(.36+tiltX*tiltX+tiltY*tiltY);
    return illustration('greatsword',image,tiltX*gain*.052,tiltY*gain*.042);
  }
  // Todas las peanas comparten una superficie WebGL. El eje vertical, expresado
  // en la base local de la peana, sigue su balanceo incluso en la vista girada.
  let pawnRender;
  function pawn(image,face){
    if(!image||reduced.matches)return image;
    const size=Math.hypot(face.a.z,face.b.z,face.up.z);
    const x=Math.round(256*face.a.z/size)/256,y=Math.round(256*face.b.z/size)/256;
    if(!x&&!y)return image;
    const map=plates.get(medallionArt.get(image))?.map||plates.get('pawn')?.map;
    if(!map)return image;
    if(pawnRender===undefined)pawnRender=createPlate(image,true);
    const travel=.05/Math.hypot(.15,x,y);
    return pawnRender?.(image,map,x*travel,y*travel)||image;
  }
  return {initialize,step,portrait,sword,pawn};
})();
