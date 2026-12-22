/* =========================================================================
   seats3d.js — قاعة النهر (ساقية الصاوي) بمنظور ثلاثي الأبعاد
   Built from the organizer's own River Hall technical plan:
     - 650 seats (Level A), standing Level B
     - stage 12m wide x 6m deep x 1m high, 1.8m apron, backdrop 12 x 5.2m
     - open hall on the Nile side, low walls ~2.4m, roof fans, F&B at the back
   Row/seat layout and floor finish are our approximation (labelled on page).
   Units are metres so the seat view can report honest distance and angle.
   ========================================================================= */
(function () {
  'use strict';

  var HALL = {
    halfWidth: 10,        // 20m across
    stageW: 12, stageD: 6, stageH: 1, apron: 1.8, backdropH: 5.2,
    rowStartZ: 3.0, rowPitch: 0.85, rows: 26,
    seatPitch: 0.56, perRow: 25, aisle: 1.15,
    backZ: 26, roofY: 7.2, wallH: 2.6
  };

  var COL = {
    floor: 0x24262a, floorHi: 0x2e3136,
    wall: 0x3b3733, wallDark: 0x2a2724,
    stage: 0x6b4f36, stageSide: 0x3a2b1f,
    backdrop: 0x14161a,
    seatFree: 0x2e3c3d, seatSold: 0x453d34, seatSel: 0x10b981,
    truss: 0x1d1f22,
    sky: 0x070a10
  };

  function texNoise(base, spread, size) {
    var c = document.createElement('canvas');
    c.width = c.height = size || 256;
    var g = c.getContext('2d');
    var img = g.createImageData(c.width, c.height);
    var b = parseInt(base.slice(1), 16), r0 = (b >> 16) & 255, g0 = (b >> 8) & 255, b0 = b & 255;
    for (var i = 0; i < img.data.length; i += 4) {
      var n = (Math.random() - 0.5) * spread;
      img.data[i] = Math.max(0, Math.min(255, r0 + n));
      img.data[i + 1] = Math.max(0, Math.min(255, g0 + n));
      img.data[i + 2] = Math.max(0, Math.min(255, b0 + n));
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  function labelSprite(text, size, color) {
    var c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    var g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    g.font = 'bold 84px ui-sans-serif, system-ui, -apple-system, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = color || 'rgba(228,236,240,.85)';
    g.fillText(text, 64, 68);
    var tex = new THREE.CanvasTexture(c);
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    var s = new THREE.Sprite(mat);
    s.scale.set(size, size, 1);
    return s;
  }

  function build(opts) {
    var sold = {};
    (opts.sold || []).forEach(function (s) { sold[s] = true; });

    var canvas = opts.canvas;
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    var scene = new THREE.Scene();
    scene.background = new THREE.Color(COL.sky);
    scene.fog = new THREE.Fog(COL.sky, 30, 90);

    var camera = new THREE.PerspectiveCamera(46, 1, 0.1, 260);

    /* ------------------------------ lights ------------------------------ */
    var hemi = new THREE.HemisphereLight(0x1c2836, 0x0a0806, 0.5);
    scene.add(hemi);
    var top = new THREE.DirectionalLight(0x9fb4c8, 0.22);
    top.position.set(-6, 14, 16);
    scene.add(top);

    var key = new THREE.SpotLight(0xffd2a0, 1.35, 55, Math.PI / 5.6, 0.72, 1.3);
    key.position.set(0, 6.2, -0.5);
    key.target.position.set(0, 1.05, -1.2);
    scene.add(key); scene.add(key.target);

    var fillL = new THREE.SpotLight(0x9ecbff, 0.55, 44, Math.PI / 4, 0.75, 1.5);
    fillL.position.set(-7.5, 6.4, 5.5); fillL.target.position.set(-3, 1, 0);
    scene.add(fillL); scene.add(fillL.target);
    var fillR = new THREE.SpotLight(0x9ecbff, 0.55, 44, Math.PI / 4, 0.75, 1.5);
    fillR.position.set(7.5, 6.4, 5.5); fillR.target.position.set(3, 1, 0);
    scene.add(fillR); scene.add(fillR.target);

    var warmRow = new THREE.PointLight(0xffc78a, 0.4, 30, 1.7);
    warmRow.position.set(0, 5.4, 13);
    scene.add(warmRow);
    var nile = new THREE.PointLight(0x6fa8d8, 0.3, 38, 1.7);
    nile.position.set(-13, 4.5, 12);
    scene.add(nile);
    var spill = new THREE.PointLight(0xffb877, 0.28, 30, 1.6);
    spill.position.set(0, 2.2, 3.4);
    scene.add(spill);
    // house lights at quarter, three cans down the room
    [7, 13, 19].forEach(function (hz) {
      var hl = new THREE.PointLight(0xffe0bb, 0.16, 20, 1.8);
      hl.position.set(0, 5.6, hz);
      scene.add(hl);
    });

    /* ------------------------------- floor ------------------------------ */
    var floorTex = texNoise('#24262a', 16, 256);
    floorTex.repeat.set(10, 14);
    var floorMat = new THREE.MeshStandardMaterial({ map: floorTex, color: COL.floor, roughness: 0.78, metalness: 0.06 });
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 36), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 10);
    scene.add(floor);

    /* ------------------------------- stage ------------------------------ */
    var deckTex = (function () {
      var c = document.createElement('canvas'); c.width = 256; c.height = 256;
      var g = c.getContext('2d');
      g.fillStyle = '#7a5533'; g.fillRect(0, 0, 256, 256);
      for (var y = 0; y < 256; y += 32) {
        g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, y, 256, 1.5);
        for (var i = 0; i < 90; i++) {
          g.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.035) + ')';
          g.fillRect(Math.random() * 256, y + Math.random() * 32, 40, 0.6);
        }
      }
      var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2);
      return t;
    })();
    var stageMat = new THREE.MeshStandardMaterial({ map: deckTex, color: 0x9a6b40, roughness: 0.58, metalness: 0.04 });
    var stage = new THREE.Mesh(new THREE.BoxGeometry(HALL.stageW, HALL.stageH, HALL.stageD + HALL.apron), stageMat);
    stage.position.set(0, HALL.stageH / 2, -(HALL.stageD - HALL.apron) / 2);
    scene.add(stage);

    var riser = new THREE.Mesh(
      new THREE.BoxGeometry(HALL.stageW + 0.6, HALL.stageH, 0.18),
      new THREE.MeshStandardMaterial({ color: COL.stageSide, roughness: 0.9 })
    );
    riser.position.set(0, HALL.stageH / 2, 0.09);
    scene.add(riser);

    var backdrop = new THREE.Mesh(
      new THREE.BoxGeometry(HALL.stageW, HALL.backdropH, 0.25),
      new THREE.MeshStandardMaterial({ color: COL.backdrop, roughness: 0.95 })
    );
    backdrop.position.set(0, HALL.stageH + HALL.backdropH / 2, -HALL.stageD);
    scene.add(backdrop);

    // LED screen (rented 12m screen per the hall plan) — dark, faintly glowing
    var ledTex = (function () {
      var c = document.createElement('canvas'); c.width = 64; c.height = 32;
      var g = c.getContext('2d');
      var grd = g.createLinearGradient(0, 0, 0, 32);
      grd.addColorStop(0, '#1b2b3a'); grd.addColorStop(0.55, '#243544'); grd.addColorStop(1, '#3a2b1e');
      g.fillStyle = grd; g.fillRect(0, 0, 64, 32);
      var r = g.createRadialGradient(32, 26, 2, 32, 26, 26);
      r.addColorStop(0, 'rgba(255,186,120,.55)'); r.addColorStop(1, 'rgba(255,186,120,0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 32);
      return new THREE.CanvasTexture(c);
    })();
    var led = new THREE.Mesh(
      new THREE.PlaneGeometry(9.2, 3.4),
      new THREE.MeshBasicMaterial({ map: ledTex })
    );
    led.position.set(0, HALL.stageH + 2.9, -HALL.stageD + 0.14);
    scene.add(led);

    // side wings + rear wall behind stage
    var wingMat = new THREE.MeshStandardMaterial({ color: 0x3a342e, roughness: 0.95 });
    [-1, 1].forEach(function (s) {
      var wing = new THREE.Mesh(new THREE.BoxGeometry(4, 6.2, 6.4), wingMat);
      wing.position.set(s * 8, 3.1, -3);
      scene.add(wing);
    });

    /* ------------------------- walls, columns, Nile --------------------- */
    var wallMat = new THREE.MeshStandardMaterial({ color: COL.wall, roughness: 0.94, metalness: 0.02 });
    var east = new THREE.Mesh(new THREE.BoxGeometry(0.4, HALL.wallH, 32), wallMat);
    east.position.set(HALL.halfWidth, HALL.wallH / 2, 10);
    scene.add(east);

    var backWall = new THREE.Mesh(new THREE.BoxGeometry(20.4, HALL.wallH, 0.4), wallMat);
    backWall.position.set(0, HALL.wallH / 2, HALL.backZ);
    scene.add(backWall);

    // Nile side: low wall + columns, open above (the hall overlooks the river)
    var westWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.05, 32), wallMat);
    westWall.position.set(-HALL.halfWidth, 0.52, 10);
    scene.add(westWall);
    for (var cz = -4; cz <= 24; cz += 4) {
      var col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, HALL.roofY, 10), wallMat);
      col.position.set(-HALL.halfWidth, HALL.roofY / 2, cz);
      scene.add(col);
    }
    // dark water hint beyond the Nile wall
    var water = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 40),
      new THREE.MeshStandardMaterial({ color: 0x0b1520, roughness: 0.25, metalness: 0.5 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(-19, -0.4, 10);
    scene.add(water);

    /* -------------------------------- roof ------------------------------ */
    var roofGroup = new THREE.Group(); scene.add(roofGroup);
    var roof = new THREE.Mesh(
      new THREE.BoxGeometry(21, 0.25, 33),
      new THREE.MeshStandardMaterial({ color: 0x191c20, roughness: 0.96 })
    );
    roof.position.set(0, HALL.roofY, 10);
    roofGroup.add(roof);

    var trussMat = new THREE.MeshStandardMaterial({ color: COL.truss, roughness: 0.6, metalness: 0.5 });
    for (var tz = -1; tz <= 23; tz += 4) {
      var truss = new THREE.Mesh(new THREE.BoxGeometry(20, 0.22, 0.22), trussMat);
      truss.position.set(0, HALL.roofY - 0.45, tz);
      roofGroup.add(truss);
    }
    // lighting bar over the stage with visible fixtures
    var bar = new THREE.Mesh(new THREE.BoxGeometry(11, 0.18, 0.18), trussMat);
    bar.position.set(0, 6.1, -0.6);
    scene.add(bar);
    var lampMat = new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.5, metalness: 0.6 });
    var glowMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
    for (var lx = -5; lx <= 5; lx += 1.25) {
      var lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.34, 8), lampMat);
      lamp.position.set(lx, 5.9, -0.6);
      lamp.rotation.x = 0.5;
      scene.add(lamp);
      var glow = new THREE.Mesh(new THREE.CircleGeometry(0.09, 8), glowMat);
      glow.position.set(lx, 5.72, -0.46);
      glow.rotation.x = -Math.PI / 2 + 0.5;
      scene.add(glow);
    }
    // ceiling fans (the hall has them)
    for (var fx = -6; fx <= 6; fx += 6) {
      for (var fz = 4; fz <= 20; fz += 8) {
        var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6), trussMat);
        stem.position.set(fx, HALL.roofY - 0.75, fz);
        roofGroup.add(stem);
        var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 10), lampMat);
        hub.position.set(fx, HALL.roofY - 1.0, fz);
        roofGroup.add(hub);
        for (var bl = 0; bl < 3; bl++) {
          var blade = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.22), lampMat);
          blade.position.set(fx + Math.cos(bl * 2.1) * 0.75, HALL.roofY - 1.02, fz + Math.sin(bl * 2.1) * 0.75);
          blade.rotation.y = -bl * 2.1;
          roofGroup.add(blade);
        }
      }
    }

    // F&B outlet at the back (yellow block on their plan)
    var fb = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 1.1, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x8a6a1f, roughness: 0.8 })
    );
    fb.position.set(6.4, 0.55, HALL.backZ - 1.2);
    scene.add(fb);

    var wedgeMat = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.85 });
    [-3.6, -1.2, 1.2, 3.6].forEach(function (wx) {
      var wedge = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.34, 0.5), wedgeMat);
      wedge.position.set(wx, HALL.stageH + 0.17, 1.35);
      wedge.rotation.x = -0.22;
      scene.add(wedge);
    });
    [-1, 1].forEach(function (sx) {
      var stack = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.1, 0.7), wedgeMat);
      stack.position.set(sx * 6.4, HALL.stageH + 1.05, -1.4);
      scene.add(stack);
      var stack2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.7), wedgeMat);
      stack2.position.set(sx * 6.4, HALL.stageH + 2.65, -1.4);
      scene.add(stack2);
    });
    var riser2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x111417, roughness: 0.9 }));
    riser2.position.set(2.6, HALL.stageH + 0.17, -4.2);
    scene.add(riser2);
    var kit = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.42, 12),
      new THREE.MeshStandardMaterial({ color: 0x6b5a4a, roughness: 0.55, metalness: 0.25 }));
    kit.position.set(2.6, HALL.stageH + 0.55, -4.2);
    scene.add(kit);
    var piano = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x0d0f12, roughness: 0.42, metalness: 0.2 }));
    piano.position.set(-3.6, HALL.stageH + 0.5, -4.6);
    piano.rotation.y = 0.28;
    scene.add(piano);
    // stage front fascia and two steps at the side
    var fascia = new THREE.Mesh(new THREE.BoxGeometry(HALL.stageW, HALL.stageH, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x2a2019, roughness: 0.95 }));
    fascia.position.set(0, HALL.stageH / 2, 1.82);
    scene.add(fascia);
    [0, 1].forEach(function (k) {
      var st = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5 * (k + 1), 0.5),
        new THREE.MeshStandardMaterial({ color: 0x2a2019, roughness: 0.95 }));
      st.position.set(-7.2, 0.25 * (k + 1), 1.9 - k * 0.5);
      scene.add(st);
    });

    var figMat = new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: 0.95 });
    var torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.62, 0.22), figMat);
    torso.position.set(-0.4, HALL.stageH + 1.28, -2.6);
    scene.add(torso);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), figMat);
    head.position.set(-0.4, HALL.stageH + 1.68, -2.6);
    scene.add(head);
    var hips = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 0.2), figMat);
    hips.position.set(-0.4, HALL.stageH + 0.55, -2.6);
    scene.add(hips);

    // mic stand centre stage
    var micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), wedgeMat);
    micPole.position.set(-0.4, HALL.stageH + 0.75, -2.6);
    scene.add(micPole);

    /* ------------------------------- seats ------------------------------ */
    var seatIndex = [];   // {id, x, z, i}
    var xStart = -((HALL.perRow * HALL.seatPitch + 2 * HALL.aisle) / 2) + HALL.seatPitch / 2;
    for (var r = 0; r < HALL.rows; r++) {
      var z = HALL.rowStartZ + r * HALL.rowPitch;
      var x = xStart;
      for (var n = 1; n <= HALL.perRow; n++) {
        var id = String.fromCharCode(65 + r) + n;
        seatIndex.push({ id: id, x: x, z: z, row: r });
        x += HALL.seatPitch;
        if (n === 8 || n === 17) x += HALL.aisle;
      }
    }

    var panGeo = new THREE.BoxGeometry(0.46, 0.09, 0.44);
    var backGeo = new THREE.BoxGeometry(0.46, 0.54, 0.08);
    var seatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.08 });
    var pans = new THREE.InstancedMesh(panGeo, seatMat, seatIndex.length);
    var backs = new THREE.InstancedMesh(backGeo, seatMat.clone(), seatIndex.length);
    pans.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    backs.instanceMatrix.setUsage(THREE.StaticDrawUsage);

    var m4 = new THREE.Matrix4();
    var q = new THREE.Quaternion();
    var cFree = new THREE.Color(COL.seatFree), cSold = new THREE.Color(COL.seatSold), cSel = new THREE.Color(COL.seatSel);
    var state = new Array(seatIndex.length);

    function paint(i, mode) {
      state[i] = mode;
      var c = mode === 'sel' ? cSel : (mode === 'sold' ? cSold : cFree);
      pans.setColorAt(i, c);
      backs.setColorAt(i, mode === 'sel' ? c.clone().multiplyScalar(0.85) : c.clone().multiplyScalar(0.9));
      pans.instanceColor.needsUpdate = true;
      backs.instanceColor.needsUpdate = true;
    }

    seatIndex.forEach(function (s, i) {
      q.setFromEuler(new THREE.Euler(0, 0, 0));
      m4.compose(new THREE.Vector3(s.x, 0.45, s.z), q, new THREE.Vector3(1, 1, 1));
      pans.setMatrixAt(i, m4);
      m4.compose(new THREE.Vector3(s.x, 0.74, s.z + 0.2), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, 0)), new THREE.Vector3(1, 1, 1));
      backs.setMatrixAt(i, m4);
      paint(i, sold[s.id] ? 'sold' : 'free');
    });
    pans.instanceMatrix.needsUpdate = true;
    backs.instanceMatrix.needsUpdate = true;
    scene.add(pans); scene.add(backs);

    // row letters along the Nile-side aisle
    for (var lr = 0; lr < HALL.rows; lr++) {
      var lbl = labelSprite(String.fromCharCode(65 + lr), 0.58);
      lbl.position.set(-9.6, 0.42, HALL.rowStartZ + lr * HALL.rowPitch);
      scene.add(lbl);
    }

    /* ---------------------------- camera moves --------------------------- */
    var mode = 'hall';
    var orbit = { az: Math.PI, el: 0.72, r: 29, target: new THREE.Vector3(0, 1.0, 6.0) };
    var lookYaw = 0, lookPitch = 0;
    var current = null;

    function applyOrbit() {
      var ce = Math.cos(orbit.el);
      camera.position.set(
        orbit.target.x + Math.sin(orbit.az) * orbit.r * ce,
        orbit.target.y + Math.sin(orbit.el) * orbit.r,
        orbit.target.z + Math.cos(orbit.az) * orbit.r * ce
      );
      camera.lookAt(orbit.target);
      camera.fov = 46;
      camera.updateProjectionMatrix();
    }

    function setMode(m) {
      mode = m;
      roofGroup.visible = (m !== 'hall');
      if (m === 'hall') { applyOrbit(); }
      else if (m === 'audience') {
        camera.position.set(0, 5.2, HALL.backZ - 0.8);
        camera.fov = 54; camera.updateProjectionMatrix();
        camera.lookAt(new THREE.Vector3(0, 1.7, -2.5));
      } else if (m === 'seat' && current) {
        lookYaw = 0; lookPitch = 0;
        applySeatCam();
      }
      render();
      if (opts.onMode) opts.onMode(m);
    }

    function applySeatCam() {
      var s = current;
      camera.position.set(s.x, 1.2, s.z + 0.05);
      camera.fov = 69; camera.updateProjectionMatrix();
      var t = new THREE.Vector3(0, 1.55, -3.4);
      camera.lookAt(t);
      if (lookYaw || lookPitch) {
        camera.rotateY(lookYaw);
        camera.rotateX(lookPitch);
      }
    }

    function info(id) {
      var s = null;
      for (var i = 0; i < seatIndex.length; i++) if (seatIndex[i].id === id) { s = seatIndex[i]; break; }
      if (!s) return null;
      var dz = Math.abs(s.z + 3);          // stage centre line
      var dist = Math.sqrt(s.x * s.x + dz * dz);
      var ang = Math.atan2(Math.abs(s.x), dz) * 180 / Math.PI;
      return { id: id, dist: dist, angle: ang, row: String.fromCharCode(65 + s.row), z: s.z, x: s.x };
    }

    /* ---------------------------- interaction --------------------------- */
    var down = null, dragged = false;
    function onDown(e) {
      down = { x: e.clientX, y: e.clientY };
      dragged = false;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    }
    function onMove(e) {
      if (!down) return;
      var dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) dragged = true;
      if (!dragged) return;
      if (mode === 'hall') {
        orbit.az -= dx * 0.005;
        orbit.el = Math.max(0.14, Math.min(1.3, orbit.el + dy * 0.004));
        applyOrbit();
      } else if (mode === 'seat') {
        lookYaw = Math.max(-0.6, Math.min(0.6, lookYaw - dx * 0.004));
        lookPitch = Math.max(-0.3, Math.min(0.3, lookPitch - dy * 0.003));
        applySeatCam();
      } else {
        orbit.az -= dx * 0.004;
        applyOrbit();
        camera.position.set(0, 5.2, HALL.backZ - 0.8);
        camera.lookAt(new THREE.Vector3(0, 1.7, -2.5));
      }
      down = { x: e.clientX, y: e.clientY };
      render();
    }
    function onUp(e) {
      if (!down) return;
      var wasDrag = dragged;
      down = null;
      if (wasDrag) return;
      var rect = canvas.getBoundingClientRect();
      var p = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      var ray = new THREE.Raycaster();
      ray.setFromCamera(p, camera);
      var hits = ray.intersectObjects([pans, backs], false);
      if (!hits.length) return;
      var idx = hits[0].instanceId;
      if (idx === undefined || idx === null) return;
      var s = seatIndex[idx];
      if (state[idx] === 'sold') { if (opts.onSold) opts.onSold(s.id); return; }
      select(s.id);
    }
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', function () { down = null; });

    function select(id) {
      var found = -1;
      for (var i = 0; i < seatIndex.length; i++) if (seatIndex[i].id === id) { found = i; break; }
      if (found < 0) return null;
      if (current) {
        var prev = -1;
        for (var j = 0; j < seatIndex.length; j++) if (seatIndex[j].id === current.id) { prev = j; break; }
        if (prev >= 0) paint(prev, sold[seatIndex[prev].id] ? 'sold' : 'free');
      }
      paint(found, 'sel');
      current = seatIndex[found];
      render();
      if (opts.onPick) opts.onPick(id);
      return info(id);
    }

    /* ------------------------------ rendering --------------------------- */
    var pending = false;
    function render() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () {
        pending = false;
        renderer.render(scene, camera);
      });
    }

    function resize() {
      var w = canvas.clientWidth || 320;
      var h = canvas.clientHeight || 240;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      render();
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
    window.addEventListener('resize', resize);

    roofGroup.visible = false;
    applyOrbit();
    resize();

    return {
      select: select,
      info: info,
      hall: function () { setMode('hall'); },
      audience: function () { setMode('audience'); },
      viewSeat: function (id) {
        if (id) select(id);
        if (!current) return null;
        setMode('seat');
        return info(current.id);
      },
      resize: resize,
      dispose: function () {
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', onUp);
        renderer.dispose();
      },
      rows: HALL.rows,
      perRow: HALL.perRow
    };
  }

  window.SAK3D = { build: build, HALL: HALL };
})();
