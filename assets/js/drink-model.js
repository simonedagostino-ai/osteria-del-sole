/* =========================================================
   LUMIÈRE — modello 3D del cocktail (condiviso)
   Un unico costruttore procedurale di bicchiere + liquido + ghiaccio +
   guarnizione, usato dal Bar 3D del sito e dall'anteprima del pannello:
   quello che il ristoratore vede modificando il modello è esattamente
   quello che il cliente trova online.

   Il bicchiere è una vera parete di vetro (profilo esterno + interno),
   il liquido riempie la cavità interna e il ghiaccio viene calcolato
   dentro la cavità: nessun cubetto può uscire dal bicchiere.

   Nessuna credenziale, nessuna API: solo geometria.
   ========================================================= */
(function (global) {
  'use strict';

  var THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

  var GLASS_LABELS = {
    coupe: 'Coupe',
    highball: 'Highball',
    rocks: 'Tumbler basso',
    flute: 'Fl\u00fbte',
    martini: 'Martini'
  };
  var GARNISH_LABELS = {
    wheel: 'Fetta d\u2019arancia',
    peel: 'Nastro d\u2019arancia',
    mint: 'Menta fresca',
    none: 'Senza guarnizione'
  };
  var ICE_LABELS = {
    none: 'Senza ghiaccio',
    cubes: 'Cubetti di ghiaccio',
    big: 'Ghiaccio pieno'
  };
  var ICE_TYPES = ['none', 'cubes', 'big'];

  /* Preset di guarnizione: colori compresi, così il pannello salva solo il tipo. */
  var GARNISH_PRESETS = {
    wheel: { type: 'wheel', color: 0xe08a2a, rind: 0x8a3a0e },
    peel: { type: 'peel', color: 0xe0812a },
    mint: { type: 'mint', leaf: 0x3d6b32, leaf2: 0x548a3e },
    none: { type: 'none' }
  };

  /* Ghiaccio e guarnizione di riserva, legati alla forma del bicchiere. */
  var DEFAULT_ICE = { coupe: 'none', flute: 'none', martini: 'none', highball: 'cubes', rocks: 'big' };
  var DEFAULT_GARNISH = { coupe: 'wheel', flute: 'none', martini: 'peel', highball: 'wheel', rocks: 'peel' };

  /* Colori di riserva per un drink senza colore scelto nel pannello. */
  var PALETTE = [0x9c4514, 0xe0a02b, 0xb0351a, 0xc2ddb2, 0xa9d6c4, 0x8f3350, 0x3f6f9f, 0x6b4a8f, 0xd8c07a, 0xb45c2a];

  /* Profili del vetro: raggi campionati dal fondo (t=0) al bordo (t=1).
     `wall` è lo spessore della parete, `fillTop` il livello del liquido. */
  var GEOMETRY = {
    coupe: {
      h: 1.24, wall: 0.04, footH: 0.07, footR: 1.18, stemH: 1.12, stemR: [0.09, 0.062], fillTop: 0.70,
      radii: [0.13, 0.44, 0.72, 0.94, 1.08, 1.16, 1.19, 1.19, 1.17, 1.14]
    },
    highball: {
      h: 2.62, wall: 0.05, footH: 0.2, footR: 0.63, stemH: 0, fillTop: 0.74,
      radii: [0.60, 0.62, 0.63, 0.645, 0.655, 0.665, 0.675, 0.685, 0.695, 0.70]
    },
    rocks: {
      h: 1.22, wall: 0.055, footH: 0.2, footR: 0.73, stemH: 0, fillTop: 0.68,
      radii: [0.70, 0.74, 0.78, 0.81, 0.83, 0.85, 0.865, 0.875, 0.88, 0.88]
    },
    flute: {
      h: 2.06, wall: 0.028, footH: 0.055, footR: 0.64, stemH: 1.0, stemR: [0.075, 0.05], fillTop: 0.80,
      radii: [0.11, 0.17, 0.225, 0.27, 0.295, 0.305, 0.30, 0.285, 0.265, 0.25]
    },
    martini: {
      h: 1.02, wall: 0.032, footH: 0.055, footR: 1.16, stemH: 1.52, stemR: [0.085, 0.055], fillTop: 0.84,
      radii: [0.045, 0.16, 0.32, 0.47, 0.62, 0.76, 0.90, 1.02, 1.11, 1.17]
    }
  };

  /* ---------- profilo del vetro ---------- */
  function clamp01(value) { return value < 0 ? 0 : (value > 1 ? 1 : value); }

  /* Catmull-Rom uniforme: curva morbida tra i raggi campionati. */
  function sampleProfile(radii, t) {
    var n = radii.length;
    if (!n) { return 0.05; }
    if (n === 1) { return radii[0]; }
    var u = clamp01(t) * (n - 1);
    var i = Math.min(n - 2, Math.floor(u));
    var f = u - i;
    var p0 = radii[Math.max(0, i - 1)];
    var p1 = radii[i];
    var p2 = radii[i + 1];
    var p3 = radii[Math.min(n - 1, i + 2)];
    var v = 0.5 * ((2 * p1) + (-p0 + p2) * f +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f +
      (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f);
    return Math.max(0.02, v);
  }

  function specFor(glass) { return GEOMETRY[glass] || GEOMETRY.highball; }
  function radiusAt(glass, t) { return sampleProfile(specFor(glass).radii, t); }
  function innerAt(glass, t) {
    var spec = specFor(glass);
    return Math.max(0.016, radiusAt(glass, t) - spec.wall);
  }
  function bowlBase(glass) {
    var spec = specFor(glass);
    return spec.footH + spec.stemH;
  }
  function rimHeight(glass) { return bowlBase(glass) + specFor(glass).h; }
  function floorHeight(glass) { return bowlBase(glass) + specFor(glass).wall; }
  function liquidHeight(glass) { return bowlBase(glass) + specFor(glass).fillTop * specFor(glass).h; }

  /* ---------- normalizzazione del drink ---------- */
  function colorNumber(value, fallback) {
    if (typeof value === 'number' && isFinite(value)) { return value; }
    var text = String(value == null ? '' : value).trim().replace(/^#/, '');
    if (/^[0-9a-f]{6}$/i.test(text)) { return parseInt(text, 16); }
    return fallback;
  }

  function normalizeHex(value) {
    var text = String(value == null ? '' : value).trim();
    return /^#[0-9a-f]{6}$/i.test(text) ? text.toLowerCase() : '';
  }

  function drinkSpec(drink, index) {
    drink = drink || {};
    var glass = GLASS_LABELS[drink.glass] ? drink.glass : 'highball';
    var garnishType = drink.garnish && typeof drink.garnish === 'object'
      ? String(drink.garnish.type || '')
      : String(drink.garnish || '');
    if (garnishType === 'none') { garnishType = 'none'; }
    else if (!GARNISH_PRESETS[garnishType] || garnishType === 'none') {
      garnishType = DEFAULT_GARNISH[glass] || 'none';
    }
    var preset = GARNISH_PRESETS[garnishType] || GARNISH_PRESETS.none;
    var garnish = {};
    Object.keys(preset).forEach(function (key) { garnish[key] = preset[key]; });
    if (drink.garnish && typeof drink.garnish === 'object') {
      Object.keys(drink.garnish).forEach(function (key) {
        if (drink.garnish[key] != null && key !== 'type') { garnish[key] = drink.garnish[key]; }
      });
    }
    var ice = ICE_TYPES.indexOf(drink.ice) >= 0 ? drink.ice : (DEFAULT_ICE[glass] || 'none');
    var fallbackColor = PALETTE[Math.abs(Number(index) || 0) % PALETTE.length];
    return {
      glass: glass,
      ice: ice,
      garnish: garnish,
      color: colorNumber(drink.color, fallbackColor)
    };
  }

  /* ---------- ghiaccio dentro la cavità ---------- */
  function cubeCorners(size) {
    var h = size / 2;
    return [
      [-h, -h, -h], [h, -h, -h], [-h, h, -h], [h, h, -h],
      [-h, -h, h], [h, -h, h], [-h, h, h], [h, h, h]
    ];
  }

  /* Rotazione R = Rx · Ry · Rz, la stessa che three.js applica con Euler 'XYZ'. */
  function rotationMatrix(rx, ry, rz) {
    var cx = Math.cos(rx), sx = Math.sin(rx);
    var cy = Math.cos(ry), sy = Math.sin(ry);
    var cz = Math.cos(rz), sz = Math.sin(rz);
    return [
      cy * cz, -cy * sz, sy,
      cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy,
      sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy
    ];
  }

  function transform(m, v) {
    return [
      m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
      m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
      m[6] * v[0] + m[7] * v[1] + m[8] * v[2]
    ];
  }

  function cubeExtent(size, m) {
    var yMin = Infinity, yMax = -Infinity, radial = 0;
    cubeCorners(size).forEach(function (corner) {
      var p = transform(m, corner);
      if (p[1] < yMin) { yMin = p[1]; }
      if (p[1] > yMax) { yMax = p[1]; }
      var r = Math.hypot(p[0], p[2]);
      if (r > radial) { radial = r; }
    });
    return { yMin: yMin, yMax: yMax, radial: radial };
  }

  function minInnerBetween(glass, yFrom, yTo) {
    var spec = specFor(glass);
    var lo = Math.max(0, Math.min(yFrom, yTo) / spec.h);
    var hi = Math.min(1, Math.max(yFrom, yTo) / spec.h);
    var min = Infinity, i, y;
    for (i = 0; i <= 6; i++) {
      y = lo + (hi - lo) * (i / 6);
      min = Math.min(min, innerAt(glass, y));
    }
    return min;
  }

  var ICE_ROTATIONS = [
    [0.26, 0.5, 0.18], [0.52, 1.7, 0.3], [0.12, 2.8, 0.44],
    [0.62, 4.1, 0.22], [0.36, 5.2, 0.38], [0.28, 3.4, 0.5]
  ];

  /* Posizioni del ghiaccio in coordinate del bicchiere (y = 0 sul fondo della
     coppa). Ogni cubo nasce già dentro la cavità: se non ci sta, rimpicciolisce. */
  function planIce(glass, iceType, options) {
    var type = ICE_TYPES.indexOf(iceType) >= 0 ? iceType : 'none';
    if (type === 'none') { return []; }
    var spec = specFor(glass);
    var floor = spec.wall;
    var ceiling = Math.min(spec.fillTop * spec.h, spec.h - spec.wall * 1.8);
    var available = ceiling - floor;
    if (available < 0.06) { return []; }
    var count = type === 'big' ? 1 : ((options && options.lowPower) ? 3 : 5);
    var widest = 0;
    for (var s = 0; s <= 10; s++) {
      widest = Math.max(widest, innerAt(glass, (s / 10) * spec.fillTop));
    }
    var baseSize = type === 'big'
      ? Math.min(available * 0.7, widest * 0.9)
      : Math.min(available * 0.42, widest * 0.6);
    var listed = [];

    for (var attempt = 0; attempt < 10; attempt++) {
      var scale = Math.pow(0.86, attempt);
      listed = [];
      var ok = true;
      for (var i = 0; i < count; i++) {
        var size = baseSize * scale * (type === 'big' ? 1 : (0.86 + ((i * 37) % 11) / 44));
        if (size < 0.03) { ok = false; break; }
        var rot = type === 'big' ? [0.06, 0.42, 0.03] : ICE_ROTATIONS[i % ICE_ROTATIONS.length];
        var m = rotationMatrix(rot[0], rot[1], rot[2]);
        var ext = cubeExtent(size, m);
        var ringFactor = type === 'big' ? 0 : (i % 2 ? 0.74 : 0.3);
        var angle = type === 'big' ? 0 : (i / count) * Math.PI * 2 + 0.65;
        var layer = type === 'big' ? 0 : (i % 3) * (available * 0.16);
        // il ghiaccio galleggia: parte dall'alto del liquido e scende di poco,
        // così resta nella parte larga della coppa senza mai uscire dal vetro
        var lowest = floor + Math.abs(ext.yMin) + 0.012;
        var highest = ceiling - ext.yMax - 0.012;
        if (highest < lowest) { ok = false; break; }
        var centerY = Math.max(lowest, highest - layer);
        var room = minInnerBetween(glass, centerY + ext.yMin, centerY + ext.yMax) * 0.93 - ext.radial;
        if (room < 0.01) { ok = false; break; }
        var ring = Math.max(0, room) * ringFactor;
        listed.push({
          size: size,
          x: Math.cos(angle) * ring,
          y: centerY,
          z: Math.sin(angle) * ring,
          rx: rot[0], ry: rot[1], rz: rot[2],
          matrix: m
        });
      }
      if (ok && iceVerticesInside(glass, listed)) { return listed; }
    }
    return [];
  }

  /* Verifica reale: ogni vertice di ogni cubo deve stare dentro la parete
     interna del bicchiere e sotto il bordo. */
  function iceVerticesInside(glass, cubes) {
    var spec = specFor(glass);
    for (var i = 0; i < cubes.length; i++) {
      var cube = cubes[i];
      var m = cube.matrix || rotationMatrix(cube.rx, cube.ry, cube.rz);
      var corners = cubeCorners(cube.size);
      for (var k = 0; k < corners.length; k++) {
        var p = transform(m, corners[k]);
        var y = cube.y + p[1];
        var radius = Math.hypot(cube.x + p[0], cube.z + p[2]);
        if (y < spec.wall - 0.004) { return false; }
        if (y > spec.h - spec.wall * 1.5) { return false; }
        if (radius > innerAt(glass, y / spec.h) - 0.001) { return false; }
      }
    }
    return true;
  }

  function iceFits(glass, iceType, options) {
    if (!GEOMETRY[glass]) { return false; }
    var type = ICE_TYPES.indexOf(iceType) >= 0 ? iceType : 'none';
    if (type === 'none') { return true; }
    var plan = planIce(glass, type, options);
    return plan.length > 0 && iceVerticesInside(glass, plan);
  }

  /* ---------- costruzione con three.js ---------- */
  function build(THREE, drink, options) {
    options = options || {};
    var lowPower = !!options.lowPower;
    var seg = options.seg || (lowPower ? 26 : 56);
    var steps = options.steps || (lowPower ? 14 : 26);
    var spec = drinkSpec(drink, options.index || 0);
    var glass = spec.glass;
    var geo = specFor(glass);
    var base = bowlBase(glass);
    var rimY = base + geo.h;
    var floorY = base + geo.wall;
    var liquidY = base + geo.fillTop * geo.h;
    var rTop = radiusAt(glass, 1);

    var group = new THREE.Group();
    var materials = [];
    var geometries = [];

    function material(opts) {
      var made = new THREE.MeshPhysicalMaterial(opts);
      materials.push(made);
      return made;
    }
    function mesh(geometry, mat) {
      geometries.push(geometry);
      return new THREE.Mesh(geometry, mat);
    }

    /* Il vetro non scrive la profondità: altrimenti la parete davanti
       nasconderebbe liquido e ghiaccio che stanno dentro la coppa. */
    var glassMat = material(lowPower
      ? { color: 0xffffff, metalness: 0, roughness: 0.06, transparent: true, opacity: 0.26, envMapIntensity: 2, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }
      : { color: 0xffffff, metalness: 0, roughness: 0.028, transmission: 0.97, thickness: 0.42, ior: 1.45, envMapIntensity: 2.1, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide });

    /* --- base: piede (o fondo spesso) e stelo --- */
    var foot = mesh(new THREE.CylinderGeometry(geo.footR, geo.footR * 1.01, geo.footH, seg, 1), glassMat);
    foot.position.y = geo.footH / 2;
    group.add(foot);
    var footEdge = mesh(new THREE.TorusGeometry(geo.footR, Math.max(0.012, geo.footH * 0.16), 8, seg), glassMat);
    footEdge.rotation.x = Math.PI / 2;
    footEdge.position.y = geo.footH;
    group.add(footEdge);

    if (geo.stemH) {
      var stem = mesh(new THREE.CylinderGeometry(geo.stemR[1], geo.stemR[0], geo.stemH, lowPower ? 12 : 24, 1), glassMat);
      stem.position.y = geo.footH + geo.stemH / 2;
      group.add(stem);
      var knop = mesh(new THREE.SphereGeometry(geo.stemR[1] * 1.5, lowPower ? 10 : 16, lowPower ? 8 : 12), glassMat);
      knop.position.y = geo.footH + geo.stemH * 0.42;
      group.add(knop);
    }

    /* --- coppa: parete di vetro (esterno, bordo, interno, fondo) --- */
    var profile = [new THREE.Vector2(0.004, 0)];
    var i, t;
    for (i = 0; i <= steps; i++) {
      t = i / steps;
      profile.push(new THREE.Vector2(radiusAt(glass, t), t * geo.h));
    }
    profile.push(new THREE.Vector2(innerAt(glass, 1), geo.h));
    for (i = steps; i >= 0; i--) {
      t = i / steps;
      profile.push(new THREE.Vector2(innerAt(glass, t), t * geo.h));
    }
    profile.push(new THREE.Vector2(0.004, geo.wall));
    var bowl = mesh(new THREE.LatheGeometry(profile, seg), glassMat);
    bowl.position.y = base;
    group.add(bowl);

    /* --- liquido: riempie la cavità dal fondo al livello scelto --- */
    var liquidMat = material({
      color: 0xffffff, roughness: 0.09, metalness: 0.04, transparent: true, opacity: 0.74, depthWrite: false,
      clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x000000, emissiveIntensity: 0.32
    });
    var surfaceMat = material({ color: 0xffffff, roughness: 0.06, metalness: 0.12, transparent: true, opacity: 0.42, depthWrite: false, clearcoat: 1 });

    var tFloor = geo.wall / geo.h;
    var liquidPoints = [new THREE.Vector2(0.004, 0)];
    for (i = 0; i <= steps; i++) {
      t = tFloor + (geo.fillTop - tFloor) * (i / steps);
      liquidPoints.push(new THREE.Vector2(Math.max(0.008, innerAt(glass, t) * 0.985), t * geo.h - geo.wall));
    }
    var liquidGroup = new THREE.Group();
    liquidGroup.position.y = floorY;
    liquidGroup.add(mesh(new THREE.LatheGeometry(liquidPoints, seg), liquidMat));

    var surfaceGeo = new THREE.CircleGeometry(Math.max(0.01, innerAt(glass, geo.fillTop) * 0.97), seg);
    surfaceGeo.rotateX(-Math.PI / 2);
    surfaceGeo.translate(0, liquidY - floorY, 0);
    liquidGroup.add(mesh(surfaceGeo, surfaceMat));
    group.add(liquidGroup);

    var color = new THREE.Color(spec.color);
    liquidMat.color.copy(color);
    liquidMat.emissive.copy(color).multiplyScalar(0.5);
    surfaceMat.color.copy(color).lerp(new THREE.Color(0xffffff), 0.2);

    /* --- ghiaccio: posizioni calcolate dentro la cavità --- */
    var iceMat = material({
      color: 0xe9f3ff, roughness: 0.24, metalness: 0,
      transmission: lowPower ? 0 : 0.16, thickness: 0.3, ior: 1.31,
      transparent: true, opacity: 0.93, depthWrite: false, envMapIntensity: 1.7,
      clearcoat: 1, clearcoatRoughness: 0.2, emissive: 0x1d3345, emissiveIntensity: 0.18
    });
    var iceGroup = new THREE.Group();
    iceGroup.position.y = base;
    planIce(glass, spec.ice, { lowPower: lowPower }).forEach(function (cube) {
      var cubeGeo = new THREE.BoxGeometry(cube.size, cube.size, cube.size);
      var piece = mesh(cubeGeo, iceMat);
      piece.position.set(cube.x, cube.y, cube.z);
      piece.rotation.set(cube.rx, cube.ry, cube.rz);
      iceGroup.add(piece);
    });
    group.add(iceGroup);

    /* --- guarnizione --- */
    var garnishTop = 0;
    var garn = spec.garnish;
    if (garn.type === 'wheel') {
      var wheelR = Math.min(rTop * 0.5, 0.62);
      var rindMat = material({ roughness: 0.42, metalness: 0.05, clearcoat: 0.6 });
      rindMat.color.setHex(garn.rind);
      var fleshMat = material({ roughness: 0.26, metalness: 0.04, clearcoat: 0.9, transmission: lowPower ? 0 : 0.22, thickness: 0.2 });
      fleshMat.color.setHex(garn.color);
      var pithMat = material({ roughness: 0.62, metalness: 0 });
      pithMat.color.setHex(0xf6efdf);
      var wheel = new THREE.Group();
      var disc = mesh(new THREE.CylinderGeometry(wheelR, wheelR, Math.max(0.03, wheelR * 0.06), lowPower ? 20 : 36, 1), rindMat);
      disc.rotation.x = Math.PI / 2;
      wheel.add(disc);
      var flesh = mesh(new THREE.CylinderGeometry(wheelR * 0.9, wheelR * 0.9, Math.max(0.036, wheelR * 0.07), lowPower ? 18 : 32, 1), fleshMat);
      flesh.rotation.x = Math.PI / 2;
      wheel.add(flesh);
      var slices = lowPower ? 3 : 5;
      for (i = 0; i < slices; i++) {
        var sep = mesh(new THREE.BoxGeometry(wheelR * 0.05, wheelR * 1.82, Math.max(0.04, wheelR * 0.08)), pithMat);
        sep.rotation.z = (i / slices) * Math.PI;
        wheel.add(sep);
      }
      wheel.position.set(rTop * 0.6, rimY + wheelR * 0.34, rTop * 0.12);
      wheel.rotation.set(0, -0.34, 0.16);
      group.add(wheel);
      garnishTop = rimY + wheelR * 1.5;
    } else if (garn.type === 'peel') {
      var peelMat = material({ roughness: 0.3, metalness: 0.06, clearcoat: 1, side: THREE.DoubleSide });
      peelMat.color.setHex(garn.color);
      var spiral = [];
      var turns = 1.3, radius0 = rTop * 0.86;
      for (i = 0; i <= 12; i++) {
        var u = i / 12;
        spiral.push(new THREE.Vector3(
          Math.cos(u * Math.PI * 2 * turns) * radius0 * (1 - u * 0.28),
          rimY - 0.34 + u * (0.42 + rTop * 0.34),
          Math.sin(u * Math.PI * 2 * turns) * radius0 * (1 - u * 0.28)
        ));
      }
      var peelGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral), lowPower ? 22 : 46, Math.max(0.018, rTop * 0.032), lowPower ? 6 : 10, false);
      group.add(mesh(peelGeo, peelMat));
      garnishTop = rimY + 0.6;
    } else if (garn.type === 'mint') {
      var leafMatA = material({ roughness: 0.55, metalness: 0, side: THREE.DoubleSide, clearcoat: 0.4 });
      var leafMatB = material({ roughness: 0.6, metalness: 0, side: THREE.DoubleSide, clearcoat: 0.3 });
      leafMatA.color.setHex(garn.leaf);
      leafMatB.color.setHex(garn.leaf2);
      var shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.bezierCurveTo(0.17, 0.13, 0.19, 0.45, 0, 0.68);
      shape.bezierCurveTo(-0.19, 0.45, -0.17, 0.13, 0, 0);
      var leafGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: false, curveSegments: lowPower ? 5 : 9 });
      geometries.push(leafGeo);
      leafGeo.translate(0, 0, -0.007);
      var leaves = lowPower ? 4 : 6;
      for (i = 0; i < leaves; i++) {
        var leaf = new THREE.Mesh(leafGeo, i % 2 ? leafMatB : leafMatA);
        var angle = (i / leaves) * Math.PI * 2 + 0.4;
        leaf.position.set(Math.cos(angle) * rTop * 0.18, rimY - 0.06, Math.sin(angle) * rTop * 0.18);
        leaf.rotation.set(0, angle, 0.5 + (i % 2) * 0.16);
        leaf.scale.setScalar(0.86 + (i % 3) * 0.14);
        group.add(leaf);
      }
      var strawMat = material({ roughness: 0.35, metalness: 0.1, clearcoat: 0.8 });
      strawMat.color.setHex(0x22283a);
      var goldMat = material({ color: 0xc8a24c, metalness: 1, roughness: 0.22 });
      var strawLen = geo.h * 1.04;
      var straw = mesh(new THREE.CylinderGeometry(rTop * 0.075, rTop * 0.075, strawLen, lowPower ? 10 : 18, 1, true), strawMat);
      straw.position.set(-rTop * 0.44, base + strawLen / 2 - 0.06, rTop * 0.2);
      straw.rotation.set(-0.1, 0, 0.14);
      group.add(straw);
      var band = mesh(new THREE.CylinderGeometry(rTop * 0.086, rTop * 0.086, 0.07, 16, 1), goldMat);
      band.position.y = strawLen / 2 - 0.18;
      straw.add(band);
      garnishTop = rimY + 0.45;
    }

    /* Ordine di disegno degli strati trasparenti: 0 vetro, 1 ghiaccio,
       2 liquido, 3 superficie, 4 guarnizione. Così il ghiaccio resta visibile
       dentro il drink invece di sparire dietro la parete o sotto il liquido. */
    group.traverse(function (o) {
      if (o.isMesh && o.material !== glassMat) { o.renderOrder = 4; }
    });
    iceGroup.traverse(function (o) { if (o.isMesh) { o.renderOrder = 1; } });
    liquidGroup.children.forEach(function (child, index) {
      if (child.isMesh) { child.renderOrder = index === 0 ? 2 : 3; }
    });

    /* Inquadratura: ogni bicchiere riempie la stessa scatola. */
    var span = Math.max(garnishTop + 0.3, rimY * 1.06 + 0.3, rTop * 2.35, 1.3);

    function dispose() {
      geometries.forEach(function (item) { if (item && item.dispose) { item.dispose(); } });
      materials.forEach(function (item) { if (item && item.dispose) { item.dispose(); } });
    }

    return {
      group: group,
      liquidGroup: liquidGroup,
      iceGroup: iceGroup,
      glass: glass,
      ice: spec.ice,
      garnish: garn.type || 'none',
      color: spec.color,
      height: rimY,
      rimY: rimY,
      bowlBase: base,
      floorY: floorY,
      liquidY: liquidY,
      rTop: rTop,
      footR: geo.footR,
      span: span,
      dispose: dispose
    };
  }

  /* ---------- anteprima per il pannello ---------- */
  /* Monta un piccolo renderer su un canvas già presente nella pagina: si
     aggiorna quando il ristoratore cambia bicchiere, ghiaccio o colore. */
  function mountPreview(canvas, drink, options) {
    options = options || {};
    var state = { drink: drink, running: false, disposed: false };
    var THREE = null, renderer = null, scene = null, camera = null, current = null;
    var raf = 0, lastTime = 0, ry = 0;

    function fail(message) {
      if (typeof options.onError === 'function') { options.onError(message || 'Anteprima non disponibile.'); }
    }

    function sizeNow() {
      var w = Math.max(1, Math.round(canvas.clientWidth || 320));
      var h = Math.max(1, Math.round(canvas.clientHeight || 320));
      if (renderer) { renderer.setSize(w, h, false); }
      if (camera) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
      return { w: w, h: h };
    }

    function rebuild() {
      if (!THREE || state.disposed) { return; }
      if (current) {
        current.dispose();
        scene.remove(current.group);
        current = null;
      }
      var built = build(THREE, state.drink, { lowPower: false, seg: 44, steps: 20 });
      var s = 3.05 / built.span;
      built.group.scale.setScalar(s);
      built.group.position.y = -(built.rimY * s) / 2;
      current = built;
      scene.add(built.group);
      /* stato leggibile dall'esterno: utile per le prove automatiche */
      canvas.setAttribute('data-model', built.glass + '/' + built.ice + '/' + built.garnish + '/#' + ('000000' + built.color.toString(16)).slice(-6));
      draw();
    }

    function draw() {
      if (!renderer || !current) { return; }
      sizeNow();
      current.group.rotation.y = ry;
      renderer.render(scene, camera);
    }

    function loop(now) {
      if (state.disposed || !state.running) { return; }
      var dt = lastTime ? Math.min(64, now - lastTime) : 16;
      lastTime = now;
      ry += dt * 0.00034;
      draw();
      raf = requestAnimationFrame(loop);
    }

    function start() {
      if (state.running || state.disposed) { return; }
      state.running = true;
      lastTime = 0;
      raf = requestAnimationFrame(loop);
    }

    function stop() {
      state.running = false;
      if (raf) { cancelAnimationFrame(raf); }
      raf = 0;
    }

    function init() {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(0, 0.55, 9.8);
      camera.lookAt(0, 0, 0);

      scene.add(new THREE.AmbientLight(0xffffff, 0.62));
      var key = new THREE.DirectionalLight(0xfff0d2, 2.5);
      key.position.set(4, 7.5, 6);
      scene.add(key);
      var back = new THREE.DirectionalLight(0x9fb4ff, 1.4);
      back.position.set(-6, 2.5, -5);
      scene.add(back);
      var warm = new THREE.PointLight(0xffc061, 22, 24);
      warm.position.set(2.6, 4.6, 3.4);
      scene.add(warm);

      try {
        var c = document.createElement('canvas');
        c.width = 256; c.height = 128;
        var x = c.getContext('2d');
        var grd = x.createLinearGradient(0, 0, 0, 128);
        grd.addColorStop(0, '#4a3d22'); grd.addColorStop(0.45, '#16161c'); grd.addColorStop(1, '#050508');
        x.fillStyle = grd; x.fillRect(0, 0, 256, 128);
        x.globalAlpha = 0.9;
        x.fillStyle = '#f6e3b0';
        x.beginPath(); x.ellipse(66, 30, 46, 20, 0, 0, 6.3); x.fill();
        x.fillStyle = '#93a8ff';
        x.beginPath(); x.ellipse(198, 46, 42, 18, 0, 0, 6.3); x.fill();
        var tex = new THREE.CanvasTexture(c);
        tex.mapping = THREE.EquirectangularReflectionMapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        var pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromEquirectangular(tex).texture;
        pmrem.dispose();
        tex.dispose();
      } catch (err) { /* senza env map il vetro è meno brillante, ma si vede */ }

      var shadowTex = (function () {
        var c = document.createElement('canvas');
        c.width = c.height = 128;
        var x = c.getContext('2d');
        var grd = x.createRadialGradient(64, 64, 3, 64, 64, 62);
        grd.addColorStop(0, 'rgba(0,0,0,.8)');
        grd.addColorStop(0.55, 'rgba(0,0,0,.28)');
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = grd; x.fillRect(0, 0, 128, 128);
        var tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      })();
      var shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(4.4, 4.4),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.7, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      scene.add(shadow);

      if (typeof ResizeObserver === 'function') {
        var observer = new ResizeObserver(function () { draw(); });
        observer.observe(canvas);
        canvas.__lumiereObserver = observer;
      }
      if (typeof options.onReady === 'function') { options.onReady(); }
    }

    import(/* webpackIgnore: true */ THREE_CDN).then(function (mod) {
      if (state.disposed) { return; }
      THREE = mod;
      try {
        init();
        rebuild();
        start();
      } catch (err) {
        fail('Anteprima 3D non disponibile su questo dispositivo.');
      }
    }).catch(function () {
      fail('Anteprima non disponibile: serve una connessione per scaricare three.js.');
    });

    return {
      update: function (nextDrink) {
        state.drink = nextDrink || state.drink;
        if (THREE) { rebuild(); }
      },
      resize: function () { draw(); },
      dispose: function () {
        state.disposed = true;
        stop();
        if (canvas && canvas.__lumiereObserver) {
          canvas.__lumiereObserver.disconnect();
          canvas.__lumiereObserver = null;
        }
        if (current) { current.dispose(); current = null; }
        if (renderer) { renderer.dispose(); renderer = null; }
        scene = null;
      }
    };
  }

  global.LUMIERE_DRINK3D = {
    VERSION: '2',
    GLASS_LABELS: GLASS_LABELS,
    GARNISH_LABELS: GARNISH_LABELS,
    ICE_LABELS: ICE_LABELS,
    ICE_TYPES: ICE_TYPES,
    GARNISH_PRESETS: GARNISH_PRESETS,
    DEFAULT_ICE: DEFAULT_ICE,
    DEFAULT_GARNISH: DEFAULT_GARNISH,
    PALETTE: PALETTE,
    GEOMETRY: GEOMETRY,
    radiusAt: radiusAt,
    innerAt: innerAt,
    normalizeHex: normalizeHex,
    colorNumber: colorNumber,
    drinkSpec: drinkSpec,
    planIce: planIce,
    iceFits: iceFits,
    iceVerticesInside: iceVerticesInside,
    build: build,
    mountPreview: mountPreview
  };
})(typeof window !== 'undefined' ? window : globalThis);
