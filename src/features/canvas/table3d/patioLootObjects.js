import * as THREE from 'three';
import { makeLootMesh } from './patioLootMoulds';
import { visual } from './rendererSurfaces';

const { LOOT_SPECS } = require('./gameLoot.js');
const moulds = new Map();

function geometryFor(kind) {
  if (moulds.has(kind)) return moulds.get(kind);
  const { vertices, triangles } = makeLootMesh(kind);
  const positions = [],
    normals = [],
    uvs = [],
    surfaces = [];
  const ab = new THREE.Vector3(),
    ac = new THREE.Vector3();
  for (const [a, b, c, surface] of triangles) {
    const v = vertices[a],
      w = vertices[b],
      q = vertices[c];
    const flip =
      ab.subVectors(w.p, v.p).cross(ac.subVectors(q.p, v.p)).dot(v.n) > 0;
    for (const { p, n, u, v: texV } of flip ? [v, q, w] : [v, w, q]) {
      positions.push(p.x, p.z, p.y);
      normals.push(n.x, n.z, n.y);
      uvs.push(u, texV);
      surfaces.push(surface);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute(
    'surface',
    new THREE.Float32BufferAttribute(surfaces, 1)
  );
  moulds.set(kind, geometry);
  return geometry;
}

const vertexShader = `
  attribute float surface;
  varying float tile;
  varying vec2 texel;
  varying vec3 faceNormal;
  varying vec3 relative;
  void main() {
    vec4 v = modelViewMatrix * vec4(position, 1.);
    tile = surface;
    texel = uv;
    faceNormal = normalMatrix * normal;
    relative = (modelMatrix * vec4(position, 0.)).xyz;
    gl_Position = projectionMatrix * v;
  }
`;
// The original material lookup uses a screen-space lamp and a level liquid surface.
const fragmentShader = `
  uniform sampler2D atlas;
  varying float tile;
  varying vec2 texel;
  varying vec3 faceNormal;
  varying vec3 relative;
  void main() {
    float mat = floor(tile + .5);
    vec2 n = normalize(faceNormal).xy * vec2(1., -1.);
    float nz = sqrt(max(0., 1. - dot(n,n)));
    float lambert = max(0., dot(n, vec2(-.45,-.68)) + .58 * nz);
    float h = max(0., dot(n, vec2(-.26,-.40)) + .88 * nz);
    bool metal = mat <= 2. || mat == 14.;
    float diffuse = .52 + .68 * lambert + (metal ? .19 * max(0., n.y) : 0.);
    float gloss = (metal ? 95. * pow(h,16.) + 52. * pow(max(0.,n.y),8.) : 12. * pow(h,10.)) / 255.;
    vec2 st = vec2(mod(mat,4.), floor(mat/4.)) + clamp(texel,vec2(.005),vec2(.995));
    vec3 color = texture2D(atlas, vec2(st.x, 4.-st.y)/4.).rgb * diffuse;
    float alpha = 1.;
    if (mat == 12. || mat == 13.) {
      vec2 stripUV = n + vec2(.36,.38);
      float strip = exp(-dot(stripUV*stripUV, vec2(111.111,7.143)));
      gloss = (150. * strip + 75. * pow(1.-nz,3.) + 65. * pow(h,42.))/255.;
      diffuse = .46 + .78 * lambert + .29 * max(0.,dot(n,vec2(.5,.55)));
      float meniscus = mat == 12. ? max(0.,1.-abs(relative.y-.044)/.005) : 0.;
      vec3 toEye = vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z);
      vec3 liquid = relative + toEye * ((.044-relative.y)/max(.04,toEye.y));
      float chord = .136*.136-dot(liquid,liquid);
      if (mat == 12. && (relative.y < .044 || chord > 0.)) {
        float inner = clamp(chord/.004,0.,1.);
        color = (vec3(103.,12.,29.) + inner*vec3(45.,10.,12.))*diffuse/255.;
        color += gloss * vec3(1.,.75,.83) + meniscus*vec3(50.,19.,23.)/255.;
        color.r += max(0.,dot(n,vec2(.57,.85))) * 48./255.;
        alpha = .976;
      } else {
        color = vec3(123.,154.,144.)*diffuse/255. + gloss*vec3(1.,.97,1.);
        color.r += meniscus*38./255.;
        alpha = clamp((85. + 105.*pow(min(1.,dot(n,n)),2.2) + 58.*meniscus)/255. + gloss*.7,0.,1.);
      }
    } else {
      color += gloss * vec3(1.,.94,metal ? .66 : 1.);
    }
    gl_FragColor = vec4(color, alpha);
  }
`;

export function makeLootObject(lib, kind) {
  const atlas = lib.texture(
    'patio:botin:atlas',
    1024,
    1024,
    (ctx, w, h, image) => {
      const source = image(visual('materiales-3d.webp'));
      if (source) ctx.drawImage(source, 0, 0, w, h);
    }
  );
  // The shader uses the same sRGB math as the original software renderer.
  atlas.colorSpace = THREE.NoColorSpace;
  const mesh = new THREE.Mesh(
    geometryFor(kind),
    new THREE.ShaderMaterial({
      uniforms: { atlas: { value: atlas } },
      vertexShader,
      fragmentShader,
      side: THREE.DoubleSide,
      transparent: kind === 'pocion-de-curacion',
      forceSinglePass: true,
    })
  );
  mesh.userData.releaseMould = () => {};
  return mesh;
}

export function lootPrint(lib, kind) {
  return lib.texture('patio:botin:' + kind, 160, 160, (ctx, w, h, image) => {
    const source = image(visual(LOOT_SPECS[kind].art));
    if (source) ctx.drawImage(source, 0, 0, w, h);
  });
}
