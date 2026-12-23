// Los pigmentos del fresno B son comunes a las mesas con y sin lupa.
const piezaDeEstudio = new URLSearchParams(location.search).get('estudio');
const enEstudioVelada = ['arbol','pocion',...Object.keys(esculturasVelada.cinto)].includes(piezaDeEstudio);
const originalDeLupa = enEstudioVelada ? `
  if(kind==71&&!hall){
    // Corteza original del paisaje también bajo la lupa de Tallas.
    float ridge=stoneNoise(local*vec3(106.,118.,18.)+vec3(.87*sin(local.z*17.),.31,0.));
    vec2 fiber=vec2(local.z*1.04,local.y*1.49+local.x*2.7+.072*sin(local.z*18.));
    float v=texture(skin,.02+(1.-abs(fract(fiber*.5)*2.-1.))*vec2(.96,.462),-.32).r;
    vec3 grain=mix(vec3(.114,.077,.064),vec3(.59,.435,.307),smoothstep(.22,.81,ridge*.61+v*.39));
    float micro=stoneNoise(local*177.)-.5;
    float weathering=stoneNoise(local*vec3(19.,23.,31.));
    float moss=smoothstep(.57,.81,weathering+.21*micro+.13*n.z-.21*smoothstep(.06,.27,local.z));
    float high=pow(max(0.,dot(n,normalize(eye+L))),24.);
    float rim=pow(1.-clamp(dot(n,eye),0.,1.),3.);
    vec3 base=mix(grain,vec3(.241,.25,.102)*(.65+.57*ridge+.47*micro),moss);
    base*=.59+.69*max(.0,dot(n,L))+.15*micro+.063*rim;
    pixel=vec4((base+vec3(.074,.042,.022)*high+vec3(.023,.021,.015))*1.034,1.);
    return;
  }
` : '';
const acabadoRedoma = `
    else if(kind==184||kind==185){
      // Bulbo de vidrio ahumado. Muestreo del pigmento a través del cuerpo,
      // halo en la pared gruesa y una línea independiente en el menisco.
      vec3 neck=vec3(.4934,-.8561,.15438);
      float a=dot(local-vec3(.008,.021,.325),neck);
      vec3 axis=normalize(basis*neck);
      vec3 from=normalize(basis*(local-vec3(.008,.021,.325)))*length(local-vec3(.008,.021,.325));
      vec3 inside=refract(-ray,n,.74);
      float rim=pow(1.-facing,3.8);
      float brush=stoneNoise(local*vec3(252.,138.,237.));
      float warp=stoneNoise(local*vec3(62.,48.,93.));
      float streak=stoneNoise(local*vec3(22.,35.,31.));
      float thick=.011/max(.41,sqrt(1.-.452*(1.-facing*facing)));
      vec3 hit=from+inside*thick;
      // Buscar el disco interior refractado. El radio del cuello determina
      // el contorno elíptico que se ve por el lado opuesto del vidrio.
      float level=.085+.042*local.x+.006*sin(local.x*16.)-(hall?.56*dose:0.);
      float along=dot(axis,inside);
      float h=dot(axis,hit)-level-.024*pow(1.-facing,1.3)+.011*facing;
      float distanceToLevel=-h/min(-.002,along);
      vec3 disk=hit+inside*distanceToLevel-axis*level;
      float radius=length(disk)+.024*(1.-facing);
      float aa=clamp(fwidth(radius)*.63,.002,.023);
      float surface=(1.-smoothstep(.173-aa,.173+aa,radius))*step(along,-.001)*step(0.,distanceToLevel);
      float planeAa=clamp(.65*fwidth(h),.002,.012);
      float wine=1.-smoothstep(-planeAa,planeAa,h);
      float ellipse=(1.-smoothstep(.002,.003+aa,abs(radius-.169)))*step(0.,distanceToLevel)*step(along,-.001);
      float line=1.-smoothstep(.0012,.004+planeAa,abs(h));
      float foot=1.-smoothstep(-.43,-.33,a);
      float caustic=pow(max(0.,dot(n,normalize(ray*.38-L))),5.);
      float fiery=exp(-abs(facing-.51)*8.5)*(.22+.77*max(0.,dot(n,-L)));
      float border=smoothstep(.03,.46,facing);
      float pipe=clamp(1.3*(1.-abs(n.z)),.0,1.);
      vec3 red=texture(skin,uv+.032*vec2(sin(h*25.+streak),cos(facing*4.8)),.12).rgb;
      float body=.197+.168*lit+.27*foot+.095*warp;
      vec3 ruby=red*vec3(1.33,.68,.85)*body+vec3(.099,.004,.014);
      ruby+=vec3(.85,.082,.009)*(caustic*.47+fiery*.92+foot*.25)*(.065+.96*red.r+.5*warp);
      ruby+=vec3(.39,.012,.002)*pow(max(0.,red.r-.12)*1.73,2.)*(1.-lit);
      ruby+=vec3(.311,.028,.0)*pow(max(0.,dot(n,normalize(vec3(-.72,.59,.22)))),10.)*(.25+1.6*red.r);
      ruby*=.91-.33*smoothstep(-.13,.0,h);
      vec3 clear=mix(vec3(.137,.048,.045),vec3(.61,.545,.52),.4+.22*lit+.24*facing-.25*pipe+.12*warp);
      clear+=vec3(.081,.069,.069)*sin(facing*24.+.5*warp)+red*.085;
      clear*=1.-.55*smoothstep(.235,.368,a);
      vec3 cap=vec3(.213,.006,.02)+vec3(.31,.038,.045)*smoothstep(.11,.18,radius)+.26*red;
      cap+=vec3(.119,.084,.085)*facing;
      // En un frasco gastado se leen las dos paredes del vidrio y el
      // reflejo de la pizarra en el fondo, con un resto de vino en el talón.
      // El elixir y el vidrio del modelo lleno conservan el acabado B.
      if(hall && dose>.28){
        float vacio=smoothstep(.28,.99,dose);
        float fondo=dot(from,axis);
        vec3 reflejo=reflect(inside,normalize(from+.002));
        float luzFondo=smoothstep(-.75,.92,reflejo.z+.18*warp);
        vec3 pizarra=mix(vec3(.043,.071,.071),vec3(.31,.38,.35),luzFondo)*(.58+.42*lit);
        float anillo=exp(-abs(facing-.465-.023*streak)*42.);
        float canto=exp(-abs(facing-.592-.028*warp)*19.);
        float contra=pow(max(0.,dot(n,normalize(vec3(.69,.58,.21)))),8.);
        float rastro=1.-smoothstep(-.356,-.296,fondo+.021*streak);
        vec3 vidrio=mix(pizarra,vec3(.20,.056,.031),rastro*.85+clamp(.19-fondo,0.,.08));
        vidrio*=1.-.49*canto-.22*pipe;
        vidrio+=vec3(.58,.68,.59)*anillo*(.16+.68*contra);
        vidrio+=vec3(.79,.57,.34)*contra*(.24+.32*warp);
        vidrio+=vec3(.27,.025,.009)*rastro*(.07+.45*caustic);
        clear=mix(clear,vidrio,vacio);
        surface*=1.-vacio;
        ellipse*=1.-vacio;
      }
      col=mix(mix(clear,cap,surface),ruby,wine);
      col+=vec3(.46,.169,.131)*(line*(.19+.44*lit)+ellipse*.354);
      col+=vec3(.29,.275,.293)*smoothstep(.078,.181,a)*exp(-abs(facing-.718)*15.)*lit;
      vec3 r=reflect(-ray,normalize(n+vec3(.021,-.015,.009)*(brush-.5)+.024*vec3(streak-.5,warp-.5,0.)));
      // Dos ventanas del taller. El brillo se rompe en el canto del bulbo
      // y se alarga con la curvatura del cuello en lugar de cruzar el cristal.
      vec3 window=normalize(vec3(-.84,-.51,.24));
      vec3 side=normalize(cross(window,vec3(-.24,.15,.97)));
      vec3 high=cross(side,window);
      vec2 glass=vec2(dot(r,side),dot(r,high));
      float oval=length(glass*vec2(5.2,1.45))+.32*(warp-.5)+.15*(brush-.5);
      float cut=smoothstep(.003,.051,abs(glass.x-.038));
      float key=(1.-smoothstep(.26,1.09,oval))*step(.0,dot(r,window))*(.36+.67*cut);
      float light=pow(max(.0,dot(r,window)),6.);
      float second=smoothstep(.87,.998,dot(r,normalize(vec3(-.92,-.27,.15))))*.29;
      float sky=smoothstep(-.18,1.,r.z)*(.12+.08*lit);
      float sliver=exp(-abs(facing-.225)*37.);
      float wisp=exp(-abs(facing-.36)*31.)*lit;
      float lower=exp(-abs(facing-.41)*21.)*max(0.,dot(n,-L));
      vec3 wall=mix(vec3(.12,.046,.038),vec3(.515,.485,.391),.31+.35*lit+.26*warp);
      col=mix(wall*.78,col,border);
      col+=vec3(.96,.961,1.)*(key*.97+second+.215*light+sky*.31)*(.65+.28*warp+.26*brush);
      col+=vec3(1.,.817,.67)*(sliver*(.117+lit*.265)+wisp*.33+lower*.42);
      col+=vec3(.69,.645,.59)*smoothstep(.945,.994,dot(r,normalize(vec3(-.51,-.85,.13))))*(.37+.53*brush);
      col=mix(col,vec3(.145,.076,.065),.74*rim);
      col+=vec3(.057,.033,.03)*(brush-.5)*(.5+lit);
      if(kind==185)col=col*.64+studio(r)*.164+vec3(.065,.008,.01);
      col*=mix(.54,1.,shade);
      shine=.55;
    }else if(kind>=186&&kind<=189){
      float fiber=stoneNoise(local*vec3(331.,272.,381.));
      float sparkle=pow(max(0.,dot(n,normalize(ray+L))),21.);
      vec3 material=kind==186?vec3(.81,.8,.82):kind==187?
        vec3(1.14,1.15,1.12):kind==188?vec3(.75,.56,.4):vec3(.49,.35,.19);
      col=t*material*(.56+.51*lit+.12*fiber);
      col+=vec3(.19,.176,.145)*sparkle*.47;
      col*=mix(.59,1.,shade);
      if(kind==187)col+=vec3(.052,.058,.068)*(.25+.75*facing);
    }
`;
const acabadoCinto = `
    else if(kind>=190 && kind<=200){
      // La fibra pertenece a la superficie, también en las aristas. La luz
      // rasante se dispersa en el lino, se concentra en la impresión de cera.
      float grano=stoneNoise(local*vec3(244.,269.,377.))-.5;
      float brillo=max(0.,dot(n,normalize(ray+L)));
      float apoyo=smoothstep(.002,.124,local.z);
      float luz=.55+.47*lit+.061*grano;
      if(kind<=192){
        vec3 tejido=mix(t,t.ggg,.33)*vec3(1.09,1.076,1.02);
        float hilaza=pow(1.-facing,2.);
        float canto=kind==191?1.08:kind==192?.42:1.;
        col=(tejido*luz+vec3(.11,.091,.064)*hilaza)*canto;
        col*=.70+.30*apoyo;
        shine=.015;
      }else if(kind==193){
        col=t*vec3(1.13,.91,.89)*luz;
      }else if(kind<=196 || kind==200){
        vec3 piel=mix(t,t.ggg,.32)*vec3(1.078,1.05,1.04);
        col=piel*luz*(kind==195?.73:kind==196?.48:kind==200?.30:1.);
        col+=vec3(.09,.065,.028)*pow(brillo,7.);
      }else if(kind<=198){
        col=(t*vec3(1.42,.96,1.12)+vec3(.028,.004,.014))*luz;
        col+=vec3(.325,.167,.122)*pow(brillo,26.)+vec3(.111,.065,.052)*pow(1.-facing,3.);
        if(kind==198)col*=.53;
        shine=.11;
      }else{
        col=vec3(1.,.803,.47)*(.65+.37*lit+.08*grano)+vec3(.34,.31,.26)*pow(brillo,23.);
        shine=.27;
      }
      col*=mix(vec3(.58,.52,.49),vec3(1.),shade);
    }
`;
const pigmentosVelada = originalDeLupa + `
  if(kind>=180&&kind<=210){
    vec3 ray=normalize(eye-world*convergence);
    if(dot(n,ray)<0.)n=-n;
    float facing=clamp(dot(n,ray),0.,1.);
    float lit=clamp(dot(n,L),0.,1.);
    float shade=hall?visibility(world,lit):1.;
    vec3 col=t;
    float shine=.032;
    if(kind==180){
      float height=smoothstep(.002,.58,local.z);
      float rim=pow(1.-facing,3.);
      col=t*(.67+.55*lit)*(.78+.18*height)+vec3(.11,.084,.047)*rim;
      col*=mix(.65,1.,shade);
      col+=vec3(.044,.036,.022)*(.3+.7*lit);
    }else if(kind==210){
      float borde=pow(1.-facing,1.6);
      float brillo=pow(max(0.,dot(n,normalize(ray+L))),21.);
      col=vec3(.69,.018,.048)*(.58+.54*lit)+vec3(.29,.118,.074)*borde+
        vec3(1.,.876,.724)*brillo+vec3(.29,.06,.029)*pow(1.-lit,3.);
      col+=dose*vec3(.31,.67,.22)*(.46+.49*lit+.39*borde);
      shine=.47;
    }else if(kind<=183){
      // Las manchas de luz pertenecen al brote. El sol modula ambas caras
      // y la copa deja pasar parte de la luz hacia el envés de las hojas.
      float level=smoothstep(.38,.91,local.z);
      if(!hall)shade=.48+.51*smoothstep(.432,.82,local.z+.17*dot(local.xy,L.xy));
      float translucency=smoothstep(.2,.87,abs(dot(n,L)));
      float nest=clamp(.24+.86*length(local.xy)+.57*level,.28,1.);
      vec3 tint=kind==181?vec3(.77,.85,.9):kind==182?vec3(.94,.97,.89):vec3(1.055,1.025,.94);
      col=t/max(.76,lacquer.a)*tint*(.81+.29*lit+.16*translucency)*(.70+.38*nest);
      col*=mix(vec3(.56,.64,.78),vec3(1.),shade);
      col+=vec3(.018,.035,.035)*(1.-level);
    }
    ${acabadoRedoma}
    ${acabadoCinto}
    else if(kind>=201 && kind<=209){
      // La estría y el desgaste se miden en la pieza. La franja de luz
      // se desplaza sobre el relieve cuando el jugador le da la vuelta.
      vec3 r=reflect(-ray,n);
      float filo=pow(1.-facing,3.);
      float peso=dot(t,vec3(.39,.5,.11));
      float veta=stoneNoise(local*vec3(240.,313.,289.))-.5;
      float alto=pow(max(0.,dot(n,normalize(ray+L))),28.);
      float perfil=smoothstep(.77,1.,r.z)*(.76+.24*r.x);
      float bisel=pow(max(0.,dot(r,normalize(vec3(.58,-.34,.83)))),24.);
      if(kind==207){
        float cuenca=smoothstep(.0,.37,length(local.xy));
        col=mix(vec3(.023,.055,.05),t,.73)*(.95+.38*lit-.39*cuenca+.1*veta);
        col+=vec3(.054,.092,.088)*(perfil+alto+.53*filo);
        shine=.14;
      }else if(kind==206){
        col=mix(vec3(.09,.072,.062),t,.7)*(.68+.5*lit+.25*veta);
        col+=vec3(.097,.096,.095)*(alto+.42*filo+.22*perfil);
        shine=.05;
      }else if(kind==205){
        col=mix(t,vec3(.94,.82,.59),.52)*(.63+.45*lit+.127*veta);
        col+=vec3(.14,.12,.08)*(alto+.26*filo);
        shine=.09;
      }else{
        bool brillo=kind==204 || kind==208;
        float virtud=kind==201?.89:kind==202?1.13:kind==203?.44:kind==204?1.42:kind==208?1.57:.17;
        vec3 pan=kind==208?vec3(1.,.875,.594):vec3(.984,.749,.443);
        vec3 color=mix(t,pan,brillo?.43:kind==202?.19:.05);
        float desgaste=smoothstep(.39,.84,peso+.2*veta);
        vec3 lustre=mix(color,vec3(.78,.97,.787),.11*desgaste);
        float paso=dot(local.xy,vec2(.83,.56))+r.x*.24;
        float barrido=1.-smoothstep(.0,.09,abs(paso+.18));
        col=lustre*virtud*(.462+.46*lit+.086*veta+.068*desgaste+.094*barrido);
        col+=vec3(.79,.664,.436)*(.48*alto+.13*perfil+.43*bisel+.19*filo)*virtud*.71;
        shine=brillo?.34:.17;
      }
      col*=mix(vec3(.54,.49,.43),vec3(1.),shade);
    }
    if(hall)col=byLantern(col,world+origin,n,ray,shade,shine,.4);
    pixel=vec4(col,hall?opacity:1.);
    return;
  }
`;

// Materiales 211 a 221 y 223 a 233 del troquel de Blender. El desgaste se fija en el
// metal local, para que las manchas no naden al arrastrar o girar la ficha.
const labraDePeanas = `
    #ifdef CUNOS_LISOS
    // El metal recoge el brillo. La ilustración comparte un plano con ambos cantos.
    vec3 cameo(vec3 n,vec3 L,vec3 pigment){
      vec3 ray=normalize(eye-world*convergence);
      if(dot(n,ray)<0.)n=-n;
      float lit=max(dot(n,L),0.);
      float shade=hall?visibility(world,lit):1.;
      vec3 h=normalize(ray+L);
      float spec=pow(max(0.,dot(n,h)),26.);
      float r=length(local.xy);
      float wear=0.;
      #ifndef SOFTWARE
        float fade=1.-smoothstep(.003,.011,length(fwidth(local)));
        wear=fade*(stoneNoise(local*147.)-.5);
      #endif
      vec3 col;
      float gloss;
      #ifdef BESTIARIO
      if(kind==255){
        // Esmalte vítreo sobre metal oscuro. Luz en la curva, sombra
        // bajo el bisel y una pequeña irregularidad de la laca al trasluz.
        float lacquered=smoothstep(.04,.235,pigment.r-pigment.g*1.83);
        float foil=smoothstep(.225,.635,pigment.g);
        float hollow=smoothstep(.026,.31,uv.y)*(1.-smoothstep(.85,1.,uv.y));
        float burnish=stoneNoise(local*vec3(140.,140.,55.));
        gloss=.024+.205*lacquered+.29*foil;
        vec3 reflection=studio(reflect(-ray,n));
        float glint=pow(max(0.,dot(n,h)),63.);
        col=pigment*(.76+.31*lit+.25*wear+.15*(burnish-.5))*(.61+.39*shade);
        col+=lacquered*(.59+.41*shade)*vec3(.091,.003,.001)*hollow*(.49+.84*burnish);
        col+=gloss*shade*(.50*reflection+vec3(1.,.844,.63)*glint);
        float grain=stoneNoise(local*vec3(440.,440.,295.));
        col*=.88+.12*hollow+.07*foil+(.105+.15*lacquered)*(grain-.5);
      }else
      #endif
      if(kind>=236){
        // Fina imprimación en sombra bajo el bisel y un barniz mate
        // que sólo recoge la luz cuando se inclina la pieza.
        float light=.92+.118*max(0.,dot(normalize(basis[2]),L));
        float lip=smoothstep(.327,.409,r);
        float shadow=1.-.10*lip-.36*lip*lip*lip*lip;
        gloss=.046;
        vec3 paint=max(vec3(.0),(pigment-.29)*1.062+.28);
        col=paint*vec3(1.015,1.008,.985)*light*shadow*(.64+.36*shade);
        col+=vec3(1.,.844,.605)*gloss*shade*spec*(.27+.79*paint.r)*(1.-lip);
        col*=1.+wear*.056;
      }else{
        bool brass=alloy.g>.60;
        bool wood=kind==235;
        float edge=pow(1.-clamp(dot(n,ray),0.,1.),3.);
        float patina=stoneNoise(local*46.);
        float brush=stoneNoise(local*vec3(21.,21.,108.));
        vec3 stock=wood?vec3(.323,.201,.117):
          (brass?vec3(.385,.27,.15):vec3(.32,.171,.12));
        gloss=wood?.073:.42;
        #ifdef BESTIARIO
          bool beast=uv.y<.3;
          if(beast) stock=wood?vec3(.303,.174,.098):vec3(.443,.321,.204);
        #endif
        stock*=.965+.38*(patina-.5)+.39*wear;
        if(wood){
          // Fibra a lo largo del torno. Filtrada al alejar la cámara.
          float fibra=local.z*496.+2.5*brush+9.*local.x+4.*local.y;
          float banda=sin(fibra)*(1.-smoothstep(.67,2.7,fwidth(fibra)));
          stock*=1.02+.73*(brush-.5)+.235*banda;
        }else{
          float rim=smoothstep(.06,.109,local.z);
          float seam=smoothstep(.63,.98,uv.x);
          float rubbed=.63*patina+.37*brush+.37*wear;
          vec3 shine=brass?vec3(.38,.342,.26):vec3(.285,.177,.121);
          stock+=shine*seam*smoothstep(.26,.86,rubbed)*(.59+.41*rim);
          stock*=.88+.20*seam;
          stock*=1.-.38*(1.-smoothstep(.21,.41,rubbed));
          // Una vena más clara sobre el bronce ahumado en el labio interior.
          float hilo=(1.-smoothstep(.408,.411,r))*smoothstep(.102,.107,local.z);
          stock+=hilo*vec3(.26,.205,.117);
          stock*=1.-.28*smoothstep(.415,.421,r);
          #ifdef BESTIARIO
            if(beast) {
              hilo=smoothstep(.414,.418,r)*(1.-smoothstep(.418,.424,r));
              stock+=vec3(.238,.206,.168)*hilo;
            }
          #endif
          gloss*=.66+.48*hilo;
        }
        col=stock*(.32+.68*lit*shade+.09*max(n.z,0.));
        col+=gloss*(.47+.53*shade)*(studio(reflect(-ray,n))*mix(stock,vec3(1.),.36)
          +vec3(.83,.624,.422)*spec+.12*edge);
        if(wood)col+=stock*.19;
        else if(local.z<.02)col+=stock*.22;
        col*=mix(.035,1.,uv.x*uv.x);
        #ifdef BESTIARIO
          if(beast&&wood&&local.z>.018&&local.z<.085){
            // En mesa la tinta se integra en la veta al quedar menos de
            // ocho píxeles de madera. Evita destellos al girar la cámara.
            float nearEdge=1.-smoothstep(.007,.027,fwidth(local.z));
            float foil=smoothstep(.06,.85,pigment.r)*smoothstep(.16,.78,abs(dot(n,ray)));
            foil*=.18+.82*nearEdge;
            vec3 gold=vec3(.755,.545,.305)*(.82+.24*lit+.28*wear);
            gold+=vec3(.32,.259,.175)*studio(reflect(-ray,n));
            col=mix(col,gold*(.69+.31*shade),foil);
          }
        #endif
        if(alloy.b>.95&&!wood)col+=vec3(.28,.211,.125)*smoothstep(.088,.109,local.z)*uv.x*uv.x;
        if(alloy.g<.30)col=mix(col,vec3(.994,.163,.052),.57);
        col+=vec3(.32,.058,.019)*signal;
      }
      return hall?byLantern(col,world+origin,n,ray,shade,gloss,wear):col;
    }
    #endif
    vec3 acunar(vec3 n,vec3 L) {
      vec3 ray=normalize(eye-world*convergence);
      if(dot(n,ray)<0.)n=-n;
      float lit=max(dot(n,L),0.);
      float shade=hall?visibility(world,lit):1.;
      // Los acabados 237–239 tienen el perfil del torno 212–214, con el
      // cobre de la ficha A. Pueden coincidir en la mesa con Alas y Fauce.
      bool copper=kind>=237;
      bool serpent=kind>=223&&!copper;
      int finish=copper?kind-25:serpent?kind-12:kind;
      bool wing=alloy.g>.60&&!serpent;
      bool stone=finish==217||finish==218;
      vec3 metal=wing?vec3(.777,.564,.298):vec3(.661,.358,.252);
      if(serpent)metal=vec3(.62,.421,.226);
      float polish=.32;
      if(finish==211){metal*=vec3(.34,.32,.32);polish=.06;}
      if(finish==212){metal*=vec3(.78,.74,.72);polish=.17;}
      if(finish==214){metal+=vec3(.11,.164,.176);polish=.43;}
      if(finish==215){metal=wing?vec3(.047,.24,.221):vec3(.274,.093,.083);polish=.12;}
      if(finish==216){metal=vec3(.098,.069,.049);polish=.015;}
      if(finish==219){metal*=vec3(.89,.84,.83);polish=.245;}
      if(finish==220){metal=vec3(.985,.896,.692);polish=.31;}
      if(finish==221){metal*=vec3(.41,.389,.39);polish=.06;}
      #ifdef CUNOS_LISOS
        // Cobre sin baño de latón. Los cantos pulidos recogen un tono rosado.
        if(wing&&copper){
          if(finish==212)metal=vec3(.635,.355,.227);
          if(finish==213)metal=vec3(.47,.218,.153);
          if(finish==214)metal=vec3(.771,.471,.314);
        }
      #endif
      if(serpent){
        if(finish==212)metal=vec3(.389,.248,.143);
        if(finish==214)metal=vec3(.889,.689,.435);
        if(finish==216)metal=vec3(.069,.046,.031);
        polish*=.91;
      }
      // La V del troquel sigue las barbas de cada pluma o atraviesa el
      // filo de la mandíbula. El torno y las grapas conservan V = 0,5.
      bool feather=uv.y>.53;
      bool fang=uv.y<.46;
      if(fang){
        metal*=vec3(.845,.805,.73);
        if(finish==214)metal=vec3(.922,.676,.453);
        if(finish==212)metal*=vec3(.842,.838,.832);
        polish*=.81;
      }
      if(feather){
        metal*=finish==214?vec3(1.05,1.04,1.):vec3(.907,.859,.827);
        polish*=.86;
      }
      float edge=pow(1.-clamp(dot(n,ray),0.,1.),3.);
      vec3 ref=reflect(-ray,n);
      float spec=pow(max(0.,dot(n,normalize(ray+L))),stone?92.:41.);
      float wear=0.;
      #ifndef SOFTWARE
        vec3 p=local*vec3(57.,57.,79.);
        float patina=stoneNoise(p*.36);
        float footprint=length(fwidth(local));
        float etch=mix(stoneNoise(p*2.35),.5,smoothstep(.005,.016,footprint));
        float aa=1.-smoothstep(.0012,.0052,footprint);
        float dust=grain(floor(vec2(local.x+.56*local.z,local.y+.35*local.z)*885.));
        float ring=length(local.xy)*1740.+1.2*etch;
        float lathe=sin(ring)*(1.-smoothstep(1.2,3.,fwidth(ring)));
        wear=(patina-.5)*.32+(etch-.5)*.29+(dust-.5)*aa*.135+lathe*.034;
        if(!stone&&finish!=220){
          float pits=1.-smoothstep(.12,.42,.53*patina+.47*etch);
          float oxide=(finish==211||finish==221||finish==212)?.44:.18;
          metal=mix(metal,wing?vec3(.112,.177,.146):vec3(.188,.09,.067),pits*oxide);
          metal*=1.+wear*(serpent?1.48:1.);
          polish*=1.-pits*.57;
          if(finish!=215&&finish!=216&&finish!=221){
            // Pátina interrumpida por el roce. Las incisiones se apagan
            // al alejar la cámara para evitar que centelleen sobre la mesa.
            float relief=.36*patina+.64*etch+.22*(dust-.5)*aa;
            float stain=1.-smoothstep(.21,.471,relief);
            float burnish=smoothstep(.65,.847,relief);
            metal=mix(metal,wing?vec3(.115,.14,.091):vec3(.119,.095,.075),
                      stain*(finish==214?.125:fang?.39:.225));
            metal+=vec3(.147,.115,.089)*burnish;
            polish*=1.+.32*burnish-.24*stain;
            if(feather){
              float vane=uv.y*898.+1.04*etch;
              float stroke=1.-smoothstep(1.3,3.8,fwidth(vane));
              float hatch=cos(vane);
              metal*=1.+stroke*(.057-.204*smoothstep(.53,1.,hatch));
              polish*=1.+stroke*.26*sin(vane);
            }else if(fang){
              float bevel=1.-smoothstep(.047,.094,uv.y+.018*(etch-.5));
              metal=mix(metal,vec3(.957,.718,.511),bevel*.38);
              polish+=.07*bevel;
            }
          }
        }
      #endif
      vec3 reflection=studio(ref);
      float shine=polish*(.42+.58*shade);
      vec3 col=metal*(.38+.53*lit*shade+.085*max(n.z,0.));
      col+=shine*(reflection*mix(metal,vec3(1.),.46)+vec3(.64,.525,.39)*spec+edge*.21);
      if(stone){
        vec3 dye=wing?vec3(.018,.674,.565):vec3(.835,.076,.065);
        float depth=.42+.39*max(dot(-L.xy,n.xy),0.)+.47*lit;
        col=dye*depth*(.72+.28*shade);
        col+=reflection*vec3(.21,.249,.21)+vec3(.94,.94,.87)*spec;
        if(finish==218)col+=vec3(.28,.26,.181)*(.68+.32*lit);
        // El sello está bajo la piedra central. Al inclinarla, el reflejo
        // recorre las facetas y permite entrever una estrella o una pupila.
        // Sin reloj ni destellos en reposo. A escala de juego manda el color.
        #ifndef SOFTWARE
          bool back=local.z<.02;
          if(back||(local.y>.27&&abs(local.x)<.035)){
            vec2 center=back?vec2(0.):vec2(0.,wing?.342:.353);
            vec2 cut=back?(wing?vec2(.042,.061):vec2(.038,.096)):vec2(.045,.063);
            vec2 q=(local.xy-center)/(cut*.62);
            vec2 viewDir=normalize(ray*basis).xy;
            float clarity=1.-smoothstep(.08,.255,length(fwidth(q)));
            vec2 image=q-.23*viewDir;
            float sparkle=exp(-19.*dot(q+.43*viewDir,q+.43*viewDir));
            float rim=abs(q.x)+abs(q.y);
            float bevel=smoothstep(.55,.95,rim);
            float incise=wing
              ? 1.-smoothstep(.52,.65,abs(image.x)+abs(image.y)+6.*abs(image.x*image.y))
              : 1.-smoothstep(.84,1.,abs(image.x)*5.5+image.y*image.y*2.);
            vec3 stamp=wing?vec3(.39,.89,.76):vec3(.105,.014,.021);
            col*=1.-clarity*(.26*bevel+.13);
            col=mix(col,stamp,clarity*incise*(wing?.43:.71));
            col+=clarity*vec3(.25,.213,.165)*sparkle;
          }
        #endif
      }
      #ifdef CUNOS_LISOS
        if(wing&&copper&&finish==212)col+=metal*.126;
      #endif
      col*=mix(.12,1.,uv.x);
      if(alloy.g<.30)col=mix(col,vec3(.994,.163,.052),.57);
      if(hall)col=byLantern(col,world+origin,n,ray,shade,shine,wear);
      return col+vec3(.32,.058,.019)*signal;
    }
`;
