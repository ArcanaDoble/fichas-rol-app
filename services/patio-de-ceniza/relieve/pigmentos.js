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
