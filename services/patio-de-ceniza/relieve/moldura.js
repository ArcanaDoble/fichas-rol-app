// Bastidor de Velada. Un herraje compartido, cuatro ingletes y las marcas
// de la misma regla. La longitud del listón cambia sin estirar la textura.
const bastidorDeTaller = (() => {
  const piezas = new WeakMap();
  function imported(data) {
    if (piezas.has(data)) return piezas.get(data);
    const bytes = (s) =>
      new DataView(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
    const v = bytes(data.vertices),
      e = bytes(data.indices);
    // Las normales de cada arista ya vienen separadas de Blender.
    const buf = new Float32Array((v.byteLength / 10) * 9);
    for (let k = 0, j = 0; k < v.byteLength; k += 10) {
      for (let a = 0; a < 6; a += 2) buf[j++] = v.getInt16(k + a, true) / 16000;
      for (let a = 6; a < 9; a++) buf[j++] = v.getInt8(k + a) / 127;
      buf[j++] = (v.getUint8(k + 9) + 0.5) * 0.1;
      buf[j++] = 0.5;
      buf[j++] = 45;
    }
    const elements = new Uint16Array(e.byteLength / 2);
    for (let i = 0; i < elements.length; i++)
      elements[i] = e.getUint16(i * 2, true);
    const malla = { vertices: buf, elements };
    piezas.set(data, malla);
    return malla;
  }

  // El sobre de cada alojamiento es parte del listón. El relieve avanza sólo
  // desde la segunda moldura hacia fuera, sin ensanchar el pentagrama interior.
  function apoyos(cols, rim) {
    if (!canteria.controls) return [[], [], [], []];
    const { norte, sur } = relojeriaDeMesa.reparto();
    function perfil(grupo, inverso) {
      if (!grupo.length) return [];
      function tramo(primero, ultimo) {
        const x0 = primero.centro.x - 0.5 * primero.largo;
        const x1 = ultimo.centro.x + 0.5 * ultimo.largo;
        const lado = inverso ? cols - x1 : x0;
        const fin = inverso ? cols - x0 : x1;
        const k = Math.max(primero.escala, ultimo.escala);
        const prof = Math.max(0, primero.distancia + 0.246 * k - 0.86 * rim);
        return { lado, fin, k, prof };
      }
      const uno = grupo[0],
        dos = grupo[grupo.length - 1];
      const hueco = dos.centro.x - uno.centro.x - (uno.largo + dos.largo) * 0.5;
      const tramos =
        inverso || hueco < 0.623 * Math.max(uno.escala, dos.escala)
          ? [tramo(uno, dos)]
          : grupo.map((d) => tramo(d, d));
      const out = [];
      for (const { lado, fin, k, prof } of tramos) {
        if (!prof) continue;
        const arranque = Math.min(0.29 * k, lado - 0.06, cols - fin - 0.06);
        const curva = [
          [1, 0],
          [0.8, 0.019],
          [0.62, 0.092],
          [0.485, 0.221],
          [0.39, 0.462],
          [0.282, 0.727],
          [0.15, 0.88],
          [0.017, 0.956],
          [-0.12, 0.99],
          [-0.31, 1],
        ];
        for (const [x, y] of curva) out.push([lado - arranque * x, y * prof]);
        for (const [x, y] of curva.slice().reverse())
          out.push([fin + arranque * x, y * prof]);
      }
      return out;
    }
    return [perfil(norte, false), [], perfil(sur, true), []];
  }

  function build(t, cols, rows, rim, height, nx, ny) {
    if (!canteria?.frame) return false;
    // Nada más entrar, los herrajes ya necesitan su asiento. Si tarda
    // la veta fina, el larguero comparte de momento el nogal de la mesa.
    const wood =
      (piedrasDeMesa.moldura && relieveDeZonas.paper('moldura', t)) ||
      deskWalnut;
    const art = t.skin(wood, () => wood);
    const anchors = [
      [0, 0],
      [cols, 0],
      [cols, rows],
      [0, rows],
    ];
    const { spin } = volumen;
    const style = { brass: true, joinery: true };
    const apoyosPorLado = apoyos(cols, rim);
    const clave = apoyosPorLado
      .map((f) =>
        f.map((p) => p.map((x) => Math.round(x * 1e4)).join(':')).join(',')
      )
      .join('/');
    const panel = t.mesh(
      'listones-taller/' + [cols, rows, nx, ny, clave].join('/'),
      (poly) => {
        for (const [side, [x, y]] of anchors.entries()) {
          const c = [1, 0, -1, 0][side],
            b = [0, 1, 0, -1][side];
          const w = side % 2 ? rows : cols;
          const recorte = apoyosPorLado[side];
          const place = (u, v, z) =>
            vec(x + c * u - b * v, y + b * u + c * v, z);
          function face(vs, mat, uv) {
            const n = unit(vs[1].vsub(vs[0]).cross(vs[2].vsub(vs[0])));
            const kind = mat === 9 ? 13 : 45;
            poly(
              vs,
              n,
              uv || vs.map(() => ({ x: (mat + 0.5) * 0.1, y: 0.5 })),
              kind
            );
          }
          let before;
          for (const [breadth, h, mat] of troquelMarco.perfil) {
            const d = breadth * rim;
            const inset = tallerNogal.cut * breadth;
            // El pie toca el sobre a la misma altura en los mapas grandes.
            const z = h < 0 ? h * 0.288 : h * rim;
            const m = d - inset * 0.5;
            const curva = recorte.map(([u, adelanto]) => {
              const y = adelanto * ease(clamp((breadth - 0.526) / 0.32, 0, 1));
              return [u, -d - y, y];
            });
            const row = [
              [-m, -m],
              [inset - d, -d],
              ...curva,
              [w + d - inset, -d],
              [w + m, -m],
            ].map(([u, v, f = 0]) => ({
              p: place(u, v, z),
              uv: {
                x: u / 4.5 + 0.21 + side * 0.349,
                y: 0.058 + 0.399 * breadth - h * 0.78 + f * 0.562,
              },
            }));
            if (before)
              for (let j = 0; j < row.length - 1; j++) {
                const strip = [before[j], row[j], row[j + 1], before[j + 1]];
                // El vértice sobre la bisectriz coincide en la boca interior.
                const unique = strip.filter(
                  ({ p }, k) =>
                    !strip
                      .slice(0, k)
                      .some(
                        (q) => q.p.x === p.x && q.p.y === p.y && q.p.z === p.z
                      )
                );
                if (unique.length < 3) continue;
                face(
                  unique.map((a) => a.p),
                  mat,
                  mat === 9 ? unique.map((a) => a.uv) : null
                );
              }
            before = row;
          }
          // Engaste continuo. El pie del rombo se clava en la madera.
          const diamond = (s, d) => {
            let borde;
            for (const [u, v, z, mat] of [
              [0.465, 0.135, 0.0, 0],
              [0.434, 0.119, 0.012, 0],
              [0.403, 0.105, 0.018, 1],
              [0.329, 0.089, 0.023, 2],
              [0.106, 0.084, 0.027, 5],
            ]) {
              const ring = [
                [-u, 0],
                [0, -v],
                [u, 0],
                [0, v],
              ].map(([a, b]) => place(s + a * rim, d + b * rim, z * rim));
              if (borde)
                for (let j = 0; j < 4; j++) {
                  const k = (j + 1) % 4;
                  face([borde[j], borde[k], ring[k], ring[j]], mat);
                }
              borde = ring;
            }
            const punta = place(s, d, 0.062 * rim);
            for (let j = 0; j < 4; j++)
              face([borde[j], borde[(j + 1) % 4], punta], 3);
          };
          const divisiones = side % 2 ? ny : nx;
          const paso = w / divisiones;
          for (let i = 1; i < 10 * divisiones; i++) {
            const q = i % 10;
            if ((q >= 4 && q <= 6) || (paso < 0.6 && q)) continue;
            const x = i * 0.1 * paso;
            const long = q === 0;
            const a = long ? 0.363 : q % 2 ? 0.247 : 0.283;
            const r = long ? 0.014 : 0.009;
            const rect = (w, z, start, end, mat) => {
              face(
                [
                  place(x - w * rim, -end * rim, z),
                  place(x + w * rim, -end * rim, z),
                  place(x + w * rim, -start * rim, z),
                  place(x - w * rim, -start * rim, z),
                ],
                mat
              );
            };
            rect(r * 1.52, -0.00142, 0.128, a + 0.008, 0);
            rect(r, 0.00006, 0.135, a, long ? 3 : 8);
            if (long) {
              const leaf = -0.219 * rim;
              face(
                [
                  place(x, -0.139 * rim, 0.0007),
                  place(x - rim * 0.042, leaf, 0.0007),
                  place(x + rim * 0.042, leaf, 0.0007),
                ],
                3
              );
            }
            if (!long || paso < rim) continue;
            const debajo = recorte.some(
              ([u], i) =>
                i % 20 === 0 &&
                x > u - rim * 0.41 &&
                x < recorte[i + 19][0] + rim * 0.41
            );
            if (!debajo) diamond(x, -0.691 * rim);
          }
        }
      }
    );
    t.add(panel, art, vec(0, 0, height), undefined, style);
    const corner = t.mesh('cantonera-taller', imported(troquelMarco));
    for (const [i, [x, y]] of anchors.entries())
      t.add(
        corner,
        art,
        vec(x, y, height),
        spin((i * Math.PI) / 2, rim),
        style
      );
    return true;
  }
  return { build, imported };
})();
