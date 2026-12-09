/**
 * CafeGames 3D Background Engine
 * Renders realistic 3D rotating dice, arcade/poker chips, gaming controllers,
 * and brilliant-cut gems with true 3D perspective details, specular lighting,
 * and a subtle perspective cyber-grid floor.
 */

export function initBg3D() {
  const canvas = document.getElementById('bg-3d-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let animId = null;

  const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let scrollY = 0;
  let targetScrollY = 0;

  function resize() {
    dpr = 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('mousemove', (e) => {
    if (!width || !height) return;
    mouse.targetX = (e.clientX / width - 0.5) * 2;
    mouse.targetY = (e.clientY / height - 0.5) * 2;
  }, { passive: true });
  window.addEventListener('scroll', () => {
    targetScrollY = window.scrollY;
  }, { passive: true });

  resize();

  // ─── 3D Math Utilities ───
  // Coordinate system: +X right, +Y down, +Z into screen (away from camera).
  const FOV = 520;

  function rotateVec(v, rot) {
    let x = v[0], y = v[1], z = v[2];
    const cx = Math.cos(rot[0]), sx = Math.sin(rot[0]);
    const cy = Math.cos(rot[1]), sy = Math.sin(rot[1]);
    const cz = Math.cos(rot[2]), sz = Math.sin(rot[2]);

    // Rotate X
    let y1 = y * cx - z * sx;
    let z1 = y * sx + z * cx;
    y = y1; z = z1;

    // Rotate Y
    let x2 = x * cy + z * sy;
    let z2 = -x * sy + z * cy;
    x = x2; z = z2;

    // Rotate Z
    let x3 = x * cz - y * sz;
    let y3 = x * sz + y * cz;
    return [x3, y3, z];
  }

  function transformPoint(p, rot, pos) {
    const r = rotateVec(p, rot);
    return [r[0] + pos[0], r[1] + pos[1], r[2] + pos[2]];
  }

  function project(p, cx, cy) {
    const z = p[2] + FOV;
    if (z <= 20) return null;
    const scale = FOV / z;
    return {
      x: cx + p[0] * scale,
      y: cy + p[1] * scale,
      scale,
      z: p[2]
    };
  }

  // Faces are wound clockwise when viewed from OUTSIDE the object.
  // Therefore v0 -> v1 -> v2 has outward normal = (v2 - v0) x (v1 - v0)
  // Wait: on screen (+X right, +Y down, +Z away):
  // v0=(-1,-1,0), v1=(1,-1,0), v2=(1,1,0) => v1-v0=(2,0,0), v2-v0=(2,2,0)
  // (v2-v0) x (v1-v0) = (0, 0, -4) -> points toward camera (-Z), which IS outward!
  function outwardNormal(v0, v1, v2) {
    const ax = v2[0] - v0[0], ay = v2[1] - v0[1], az = v2[2] - v0[2];
    const bx = v1[0] - v0[0], by = v1[1] - v0[1], bz = v1[2] - v0[2];
    const nx = ay * bz - az * by;
    const ny = az * bx - ax * bz;
    const nz = ax * by - ay * bx;
    const len = Math.hypot(nx, ny, nz) || 1;
    return [nx / len, ny / len, nz / len];
  }

  // Light direction pointing FROM surface TOWARD light (top-left-front)
  const rawLight = [-0.4, -0.65, -0.64];
  const lightLen = Math.hypot(...rawLight);
  const L = rawLight.map(n => n / lightLen);

  // Secondary rim light (bottom-right) for realistic 3D separation
  const rawRim = [0.55, 0.45, -0.35];
  const rimLen = Math.hypot(...rawRim);
  const L_RIM = rawRim.map(n => n / rimLen);

  // ─── 1. REALISTIC CHAMFERED DICE (Closed 26-face bevelled cube) ───
  function createDiceMesh(size = 44, style = 'ivory') {
    const h = size / 2;
    const c = h * 0.80; // inset for bevel
    const vertices = [];

    // 6 faces * 4 vertices = 24 vertices
    // Front (-Z): 0..3 (TL, TR, BR, BL when looking at -Z from outside)
    vertices.push([-c, -c, -h], [c, -c, -h], [c, c, -h], [-c, c, -h]);
    // Back (+Z): 4..7 (looking from +Z toward origin: +X is left, -X is right)
    vertices.push([c, -c, h], [-c, -c, h], [-c, c, h], [c, c, h]);
    // Right (+X): 8..11 (looking from +X toward origin: -Z is left, +Z is right)
    vertices.push([h, -c, -c], [h, -c, c], [h, c, c], [h, c, -c]);
    // Left (-X): 12..15 (looking from -X toward origin: +Z is left, -Z is right)
    vertices.push([-h, -c, c], [-h, -c, -c], [-h, c, -c], [-h, c, c]);
    // Top (-Y): 16..19 (looking from -Y down: -X is left, +X is right, +Z is up, -Z is down)
    vertices.push([-c, -h, h], [c, -h, h], [c, -h, -c], [-c, -h, -c]);
    // Bottom (+Y): 20..23 (looking from +Y up: -X is left, +X is right, -Z is up, +Z is down)
    vertices.push([-c, h, -c], [c, h, -c], [c, h, h], [-c, h, h]);

    const isObsidian = style === 'obsidian';
    const bodyCol = isObsidian ? [32, 30, 44] : [248, 245, 238];
    const bevelCol = isObsidian ? [44, 40, 62] : [232, 228, 220];
    const edgeCol = isObsidian ? 'rgba(251, 191, 36, 0.35)' : 'rgba(200, 194, 184, 0.45)';
    const pipMain = isObsidian ? '#f8fafc' : '#1e1b2e';
    const pipAccent = isObsidian ? '#fbbf24' : '#dc2626';

    const faces = [
      // 6 Main Faces
      { v: [0, 1, 2, 3], dots: 1, baseCol: bodyCol, edgeCol, dotCol: pipAccent, shininess: 40, specStr: 0.45 },
      { v: [4, 5, 6, 7], dots: 6, baseCol: bodyCol, edgeCol, dotCol: pipMain, shininess: 40, specStr: 0.45 },
      { v: [8, 9, 10, 11], dots: 3, baseCol: bodyCol, edgeCol, dotCol: pipMain, shininess: 40, specStr: 0.45 },
      { v: [12, 13, 14, 15], dots: 4, baseCol: bodyCol, edgeCol, dotCol: pipMain, shininess: 40, specStr: 0.45 },
      { v: [16, 17, 18, 19], dots: 2, baseCol: bodyCol, edgeCol, dotCol: pipMain, shininess: 40, specStr: 0.45 },
      { v: [20, 21, 22, 23], dots: 5, baseCol: bodyCol, edgeCol, dotCol: pipMain, shininess: 40, specStr: 0.45 },

      // 12 Edge Bevels (all wound CW from outside)
      // Front-Top, Front-Right, Front-Bottom, Front-Left
      { v: [19, 18, 1, 0], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [1, 8, 11, 2], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [3, 2, 21, 20], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [13, 0, 3, 14], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      // Back-Top, Back-Right, Back-Bottom, Back-Left
      { v: [17, 16, 5, 4], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [9, 4, 7, 10], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [7, 6, 23, 22], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [5, 12, 15, 6], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      // Side Vertical Edges (Top-Right, Top-Left, Bottom-Right, Bottom-Left)
      { v: [18, 17, 9, 8], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [16, 19, 13, 12], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [11, 10, 22, 21], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [15, 14, 20, 23], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },

      // 8 Corner Triangles
      { v: [0, 13, 19], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [1, 18, 8], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [2, 11, 21], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [3, 20, 14], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [4, 9, 17], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [5, 16, 12], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [6, 15, 23], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
      { v: [7, 22, 10], baseCol: bevelCol, edgeCol, shininess: 60, specStr: 0.6 },
    ];

    return { type: 'dice', size, vertices, faces };
  }

  // ─── 2. REALISTIC ARCADE / CASINO CHIP ───
  function createChipMesh(radius = 40, thickness = 10, segments = 24, theme = 'royal') {
    const vertices = [];
    const ht = thickness / 2;
    // Top circle (y = -ht): 0..segments-1
    // In XZ plane, going around Y-axis: looking from -Y down, +X is right, +Z is up, -Z is down.
    // Angle a: x = cos(a)*r, z = -sin(a)*r goes CCW from top? Let's check:
    // a=0: (r, 0), a=90: (0, -r) -> top-to-bottom on screen is CW! So (cos(a), -ht, sin(a))
    // Wait: a=0:(r,0), a=90:(0,r) -> looking from -Y down, +Z is UP on screen? No, if camera is at -Y looking +Y:
    // +X is right, +Z is UP? Let's check: (r, -ht, 0) -> (0, -ht, r) -> (-r, -ht, 0).
    // Vector 1: (-r, 0, r), Vector 2: (-2r, 0, 0).
    // (v2) x (v1) = (-2r, 0, 0) x (-r, 0, r) = (0, +2r^2, 0) -> +Y (downward/inward)!
    // So to get outward normal -Y (upward), we want (cos(a), -ht, -sin(a))!
    // Let's verify: v0=(r,0,0), v1=(0,0,-r), v2=(-r,0,0).
    // v1-v0=(-r,0,-r), v2-v0=(-2r,0,0).
    // (v2-v0) x (v1-v0) = (-2r,0,0) x (-r,0,-r) = (0, -2r^2, 0) -> -Y (outward)!
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      vertices.push([Math.cos(a) * radius, -ht, -Math.sin(a) * radius]);
    }
    // Bottom circle (y = +ht): segments..2*segments-1
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      vertices.push([Math.cos(a) * radius, ht, -Math.sin(a) * radius]);
    }

    const isGold = theme === 'gold';
    const mainCol = isGold ? [185, 125, 22] : [135, 28, 86];
    const stripeCol = isGold ? [250, 235, 200] : [245, 240, 250];
    const accentHex = isGold ? '#fbbf24' : '#e879f9';

    const faces = [];
    const topV = [];
    for (let i = 0; i < segments; i++) topV.push(i);
    faces.push({
      v: topV,
      isChipFace: true,
      chipRadius: radius,
      chipTheme: theme,
      baseCol: mainCol,
      edgeCol: 'rgba(255,255,255,0.2)',
      shininess: 28,
      specStr: 0.35
    });

    const botV = [];
    for (let i = segments - 1; i >= 0; i--) botV.push(i + segments);
    faces.push({
      v: botV,
      isChipFace: true,
      chipRadius: radius,
      chipTheme: theme,
      baseCol: mainCol,
      edgeCol: 'rgba(255,255,255,0.2)',
      shininess: 28,
      specStr: 0.35
    });

    // Side faces — CW from outside: [top_next, top_cur, bot_cur, bot_next]
    // Wait: check winding of [next, i, i+segments, next+segments]:
    // at a=0: i=(r,-ht,0), next=(r*cos, -ht, -r*sin), i+seg=(r,+ht,0).
    // v0=next, v1=i, v2=i+seg => v1-v0=(0,0,+), v2-v0=(0,+2ht,+).
    // (v2-v0) x (v1-v0) = (0,+2ht,+) x (0,0,+) = (+2ht*+, 0, 0) -> +X (outward)!
    for (let i = 0; i < segments; i++) {
      const next = (i + 1) % segments;
      const isStripe = (i % 4) === 0;
      faces.push({
        v: [next, i, i + segments, next + segments],
        isSide: true,
        noStroke: true, // seamless cylinder shading
        baseCol: isStripe ? stripeCol : mainCol,
        edgeCol: accentHex,
        shininess: 20,
        specStr: 0.25
      });
    }

    return { type: 'chip', radius, thickness, vertices, faces };
  }

  // ─── 3. REALISTIC 3D GAMING CONTROLLER ───
  function createControllerMesh(scale = 1) {
    const s = scale;
    // Build a solid 3D gamepad with center body, angled ergonomic grips,
    // L1/R1 shoulder bumpers, plus local-space 3D controls drawn on the front plane!
    const zF = -8 * s; // Front face (facing camera at rot=0)
    const zB = 8 * s;  // Back face
    const zGF = -5 * s;
    const zGB = 7 * s;

    const vertices = [
      // Center Body Front (0..5) - wide ergonomic top, tapered bottom bridge
      [-48*s, -16*s, zF], // 0: Top-Left
      [ 48*s, -16*s, zF], // 1: Top-Right
      [ 54*s,   4*s, zF], // 2: Mid-Right
      [ 28*s,  16*s, zF], // 3: Inner-Bottom-Right
      [-28*s,  16*s, zF], // 4: Inner-Bottom-Left
      [-54*s,   4*s, zF], // 5: Mid-Left

      // Center Body Back (6..11)
      [-46*s, -14*s, zB], // 6
      [ 46*s, -14*s, zB], // 7
      [ 50*s,   4*s, zB], // 8
      [ 26*s,  14*s, zB], // 9
      [-26*s,  14*s, zB], // 10
      [-50*s,   4*s, zB], // 11

      // Left Grip Tip (12..15)
      [-60*s,  34*s, zGF], // 12: Outer-Front
      [-40*s,  36*s, zGF], // 13: Inner-Front
      [-38*s,  34*s, zGB], // 14: Inner-Back
      [-56*s,  32*s, zGB], // 15: Outer-Back

      // Right Grip Tip (16..19)
      [ 40*s,  36*s, zGF], // 16: Inner-Front
      [ 60*s,  34*s, zGF], // 17: Outer-Front
      [ 56*s,  32*s, zGB], // 18: Outer-Back
      [ 38*s,  34*s, zGB], // 19: Inner-Back

      // Left Bumper L1 (20..23 front, 24..27 back)
      [-44*s, -21*s, zF + 1*s], [-22*s, -21*s, zF + 1*s], [-22*s, -16*s, zF], [-46*s, -16*s, zF],
      [-42*s, -19*s, zB - 2*s], [-22*s, -19*s, zB - 2*s], [-22*s, -14*s, zB], [-44*s, -14*s, zB],

      // Right Bumper R1 (28..31 front, 32..35 back)
      [ 22*s, -21*s, zF + 1*s], [ 44*s, -21*s, zF + 1*s], [ 46*s, -16*s, zF], [ 22*s, -16*s, zF],
      [ 22*s, -19*s, zB - 2*s], [ 42*s, -19*s, zB - 2*s], [ 44*s, -14*s, zB], [ 22*s, -14*s, zB],
    ];

    const shell = [42, 44, 58];
    const shellDark = [28, 30, 42];
    const gripCol = [34, 36, 48];
    const bumperCol = [68, 72, 92];
    const edge = 'rgba(168, 85, 247, 0.35)';
    const edgeBumper = 'rgba(192, 132, 252, 0.45)';

    const faces = [
      // Front Faceplate (CW from -Z)
      {
        v: [0, 1, 2, 3, 4, 5],
        isControllerFront: true,
        ctrlScale: s,
        ctrlFrontZ: zF,
        baseCol: shell,
        edgeCol: edge,
        shininess: 35,
        specStr: 0.4
      },
      // Back Shell (CW from +Z)
      { v: [7, 6, 11, 10, 9, 8], baseCol: shellDark, edgeCol: edge, shininess: 20, specStr: 0.2 },

      // Center Top, Bottom, Sides
      { v: [6, 7, 1, 0], baseCol: shellDark, edgeCol: edge },
      { v: [4, 3, 9, 10], baseCol: shellDark, edgeCol: edge },
      { v: [6, 0, 5, 11], baseCol: shellDark, edgeCol: edge },
      { v: [1, 7, 8, 2], baseCol: shellDark, edgeCol: edge },

      // Left Grip (front, back, outer, inner, cap)
      { v: [5, 4, 13, 12], baseCol: gripCol, edgeCol: edge, shininess: 25, specStr: 0.3 },
      { v: [10, 11, 15, 14], baseCol: shellDark, edgeCol: edge },
      { v: [11, 5, 12, 15], baseCol: gripCol, edgeCol: edge },
      { v: [4, 10, 14, 13], baseCol: shellDark, edgeCol: edge },
      { v: [12, 13, 14, 15], baseCol: [24, 24, 34], edgeCol: edge },

      // Right Grip (front, back, outer, inner, cap)
      { v: [3, 2, 17, 16], baseCol: gripCol, edgeCol: edge, shininess: 25, specStr: 0.3 },
      { v: [8, 9, 19, 18], baseCol: shellDark, edgeCol: edge },
      { v: [2, 8, 18, 17], baseCol: gripCol, edgeCol: edge },
      { v: [9, 3, 16, 19], baseCol: shellDark, edgeCol: edge },
      { v: [16, 17, 18, 19], baseCol: [24, 24, 34], edgeCol: edge },

      // Left Bumper L1
      { v: [20, 21, 22, 23], baseCol: bumperCol, edgeCol: edgeBumper, shininess: 50, specStr: 0.5 },
      { v: [24, 25, 21, 20], baseCol: bumperCol, edgeCol: edgeBumper, shininess: 50, specStr: 0.5 },
      { v: [25, 24, 27, 26], baseCol: shellDark, edgeCol: edge },
      { v: [24, 20, 23, 27], baseCol: bumperCol, edgeCol: edgeBumper },
      { v: [21, 25, 26, 22], baseCol: bumperCol, edgeCol: edgeBumper },

      // Right Bumper R1
      { v: [28, 29, 30, 31], baseCol: bumperCol, edgeCol: edgeBumper, shininess: 50, specStr: 0.5 },
      { v: [32, 33, 29, 28], baseCol: bumperCol, edgeCol: edgeBumper, shininess: 50, specStr: 0.5 },
      { v: [33, 32, 35, 34], baseCol: shellDark, edgeCol: edge },
      { v: [32, 28, 31, 35], baseCol: bumperCol, edgeCol: edgeBumper },
      { v: [29, 33, 34, 30], baseCol: bumperCol, edgeCol: edgeBumper },
    ];

    return { type: 'controller', scale: s, vertices, faces };
  }

  // ─── 4. REALISTIC BRILLIANT-CUT DIAMOND ───
  function createDiamondMesh(radius = 30) {
    const r = radius;
    const tableR = r * 0.56;
    const crownH = r * 0.36;
    const pavilionH = r * 1.05;
    const sides = 8;
    const vertices = [];

    // 0: table center (top)
    vertices.push([0, -crownH, 0]);
    // 1..8: table octagon (y = -crownH), going (cos(a), -sin(a)) in XZ so top face normal points -Y
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      vertices.push([Math.cos(a) * tableR, -crownH, -Math.sin(a) * tableR]);
    }
    // 9..16: girdle octagon (y = 0)
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      vertices.push([Math.cos(a) * r, 0, -Math.sin(a) * r]);
    }
    // 17: culet (bottom point)
    vertices.push([0, pavilionH, 0]);

    const faces = [];
    // Table (top flat facets, outward normal -Y)
    for (let i = 0; i < sides; i++) {
      const tCur = i + 1;
      const tNext = ((i + 1) % sides) + 1;
      faces.push({
        v: [0, tCur, tNext],
        isGem: true,
        baseCol: [145, 215, 255],
        edgeCol: 'rgba(224, 242, 254, 0.7)',
        shininess: 80,
        specStr: 0.9
      });
    }
    // Crown facets (table edge to girdle, CW from outside: [tNext, tCur, gCur, gNext])
    for (let i = 0; i < sides; i++) {
      const tCur = i + 1;
      const tNext = ((i + 1) % sides) + 1;
      const gCur = i + 9;
      const gNext = ((i + 1) % sides) + 9;
      const alt = i % 2 === 0;
      faces.push({
        v: [tNext, tCur, gCur, gNext],
        isGem: true,
        baseCol: alt ? [110, 190, 250] : [165, 180, 255],
        edgeCol: 'rgba(224, 242, 254, 0.55)',
        shininess: 90,
        specStr: 0.95
      });
    }
    // Pavilion facets (girdle to culet, CW from outside: [gNext, gCur, 17])
    for (let i = 0; i < sides; i++) {
      const gCur = i + 9;
      const gNext = ((i + 1) % sides) + 9;
      const alt = i % 2 === 0;
      faces.push({
        v: [gNext, gCur, 17],
        isGem: true,
        baseCol: alt ? [75, 145, 235] : [125, 130, 240],
        edgeCol: 'rgba(186, 230, 253, 0.45)',
        shininess: 90,
        specStr: 0.85
      });
    }

    return { type: 'diamond', radius, vertices, faces };
  }

  // ─── Scene Objects (Scattered along edges/corners) ───
  const objects = [
    {
      mesh: createDiceMesh(42, 'ivory'),
      pos: [0, 0, 120], relPos: [-0.39, -0.31, 120],
      rot: [0.45, 0.65, 0.2], rotVel: [0.0055, 0.0085, 0.0035],
      floatSpeed: 0.0014, floatAmp: 15, phase: 0.4
    },
    {
      mesh: createChipMesh(38, 10, 24, 'royal'),
      pos: [0, 0, 105], relPos: [0.40, -0.29, 105],
      rot: [0.85, -0.45, 0.35], rotVel: [0.007, 0.0055, 0.0065],
      floatSpeed: 0.0016, floatAmp: 14, phase: 1.8
    },
    {
      mesh: createControllerMesh(1.05),
      pos: [0, 0, 130], relPos: [-0.42, 0.07, 130],
      rot: [0.25, -0.35, -0.15], rotVel: [0.0045, 0.0065, 0.0025],
      floatSpeed: 0.0012, floatAmp: 17, phase: 3.2
    },
    {
      mesh: createDiamondMesh(30),
      pos: [0, 0, 115], relPos: [0.42, 0.09, 115],
      rot: [0.3, 0.8, 0.15], rotVel: [0.008, 0.011, 0.005],
      floatSpeed: 0.0018, floatAmp: 16, phase: 4.5
    },
    {
      mesh: createDiceMesh(36, 'obsidian'),
      pos: [0, 0, 155], relPos: [0.35, 0.35, 155],
      rot: [-0.5, 0.9, 0.3], rotVel: [0.0055, 0.0075, 0.006],
      floatSpeed: 0.0015, floatAmp: 16, phase: 2.1
    },
    {
      mesh: createControllerMesh(0.80),
      pos: [0, 0, 165], relPos: [-0.36, 0.34, 165],
      rot: [0.55, 0.45, -0.25], rotVel: [0.006, 0.0045, 0.005],
      floatSpeed: 0.0013, floatAmp: 14, phase: 5.4
    },
    {
      mesh: createChipMesh(31, 8, 24, 'gold'),
      pos: [0, 0, 185], relPos: [0.19, -0.40, 185],
      rot: [1.15, 0.35, 0.65], rotVel: [0.0075, 0.009, 0.004],
      floatSpeed: 0.0017, floatAmp: 12, phase: 0.9
    }
  ];

  // ─── Floating Particles ───
  const PARTICLE_COUNT = 30;
  const particles = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push({
      x: (Math.random() - 0.5) * 900,
      y: (Math.random() - 0.5) * 800,
      z: Math.random() * 450 - 50,
      size: Math.random() * 2 + 0.8,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.28 - 0.08,
      vz: (Math.random() - 0.5) * 0.14,
      type: Math.random() > 0.5 ? 'gold' : 'purple',
      alpha: Math.random() * 0.45 + 0.2,
      pulseSpeed: Math.random() * 0.025 + 0.008,
      phase: Math.random() * Math.PI * 2
    });
  }

  // ─── Perspective Cyber Grid ───
  const GRID_COLS = 16;
  const GRID_ROWS = 12;
  const GRID_SPACING_X = 64;
  const GRID_SPACING_Z = 52;

  function drawCyberGrid(cx, cy, time) {
    const gridScrollZ = (time * 0.04) % GRID_SPACING_Z;
    const floorY = 220;
    const cameraTilt = mouse.y * 12;

    ctx.save();
    ctx.lineWidth = 1.1 * dpr;

    const points = [];
    for (let r = 0; r <= GRID_ROWS; r++) {
      points[r] = [];
      const z = r * GRID_SPACING_Z - gridScrollZ + 80;
      const progress = r / GRID_ROWS;
      const rowAlpha = Math.sin(progress * Math.PI) * 0.28;

      for (let c = -GRID_COLS / 2; c <= GRID_COLS / 2; c++) {
        const x = c * GRID_SPACING_X;
        const wave = Math.sin(c * 0.4 + time * 0.002) * 6 * (1 - progress);
        const y = floorY + wave + cameraTilt;
        const p = project([x, y, z], cx, cy);
        points[r].push({ p, alpha: rowAlpha });
      }
    }

    for (let r = 0; r <= GRID_ROWS; r++) {
      const row = points[r];
      if (!row || row.length === 0) continue;
      const alpha = row[0].alpha;
      if (alpha <= 0.02) continue;
      ctx.beginPath();
      let started = false;
      for (let c = 0; c < row.length; c++) {
        const pt = row[c].p;
        if (!pt) continue;
        if (!started) { ctx.moveTo(pt.x * dpr, pt.y * dpr); started = true; }
        else ctx.lineTo(pt.x * dpr, pt.y * dpr);
      }
      ctx.strokeStyle = `rgba(168, 85, 247, ${alpha * 0.38})`;
      ctx.stroke();
    }

    const colCount = points[0] ? points[0].length : 0;
    for (let c = 0; c < colCount; c += 2) {
      ctx.beginPath();
      let started = false;
      let colAlpha = 0.2;
      for (let r = 0; r <= GRID_ROWS; r++) {
        const pt = points[r] && points[r][c] ? points[r][c].p : null;
        if (!pt) continue;
        colAlpha = points[r][c].alpha;
        if (!started) { ctx.moveTo(pt.x * dpr, pt.y * dpr); started = true; }
        else ctx.lineTo(pt.x * dpr, pt.y * dpr);
      }
      ctx.strokeStyle = `rgba(192, 132, 252, ${colAlpha * 0.28})`;
      ctx.stroke();
    }

    for (let r = 2; r < GRID_ROWS - 2; r += 3) {
      const row = points[r];
      for (let c = 1; c < colCount - 1; c += 4) {
        const pt = row[c].p;
        if (!pt) continue;
        const pulse = Math.sin(time * 0.003 + r + c) * 0.5 + 0.5;
        if (pulse > 0.45) {
          ctx.beginPath();
          ctx.arc(pt.x * dpr, pt.y * dpr, 1.8 * pt.scale * dpr, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(251, 191, 36, ${pulse * row[c].alpha * 0.65})`;
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // ─── Face Processing & Phong-style Shading ───
  function processFace(face, transformedVerts, cx, cy) {
    const vi = face.v;
    const v0 = transformedVerts[vi[0]];
    const v1 = transformedVerts[vi[1]];
    const v2 = transformedVerts[vi[2]];

    const N = outwardNormal(v0, v1, v2);

    const projected = [];
    let avgZ = 0;
    for (let i = 0; i < vi.length; i++) {
      const p = project(transformedVerts[vi[i]], cx, cy);
      if (!p) return null;
      projected.push(p);
      avgZ += p.z;
    }
    avgZ /= vi.length;

    // Back-face culling via screen winding
    const e1x = projected[1].x - projected[0].x;
    const e1y = projected[1].y - projected[0].y;
    const e2x = projected[2].x - projected[0].x;
    const e2y = projected[2].y - projected[0].y;
    if (e1x * e2y - e1y * e2x <= 0) return null;

    // Diffuse + Rim + Blinn-Phong Specular
    const nDotL = Math.max(0, N[0] * L[0] + N[1] * L[1] + N[2] * L[2]);
    const rim = Math.max(0, N[0] * L_RIM[0] + N[1] * L_RIM[1] + N[2] * L_RIM[2]) * 0.25;

    // Halfway vector between L and view direction (0, 0, -1)
    const hx = L[0], hy = L[1], hz = L[2] - 1;
    const hLen = Math.hypot(hx, hy, hz) || 1;
    const nDotH = Math.max(0, (N[0] * hx + N[1] * hy + N[2] * hz) / hLen);
    const shininess = face.shininess || 24;
    const specStr = face.specStr || 0.25;
    const spec = Math.pow(nDotH, shininess) * specStr;

    const ambient = 0.34;
    const light = ambient + nDotL * 0.68 + rim;

    const bc = face.baseCol || [40, 40, 50];
    const r = Math.min(255, Math.floor(bc[0] * light + spec * 255));
    const g = Math.min(255, Math.floor(bc[1] * light + spec * 255));
    const b = Math.min(255, Math.floor(bc[2] * light + spec * 255));
    const alpha = face.isGem ? 0.80 : 0.96;

    return {
      face,
      projected,
      avgZ,
      fillStyle: `rgba(${r}, ${g}, ${b}, ${alpha})`,
      edgeCol: face.edgeCol || 'rgba(255,255,255,0.15)',
      N
    };
  }

  // ─── Helper: Project a 3D face-plane local point/circle into 2D screen space ───
  // Maps a local 2D plane (centered at center3D, with 3D axes uAxis, vAxis) onto Canvas
  function getPlaneTransform(center3D, uAxis3D, vAxis3D, cx, cy) {
    const pC = project(center3D, cx, cy);
    const pU = project([center3D[0] + uAxis3D[0], center3D[1] + uAxis3D[1], center3D[2] + uAxis3D[2]], cx, cy);
    const pV = project([center3D[0] + vAxis3D[0], center3D[1] + vAxis3D[1], center3D[2] + vAxis3D[2]], cx, cy);
    if (!pC || !pU || !pV) return null;
    return {
      cx: pC.x * dpr,
      cy: pC.y * dpr,
      ux: (pU.x - pC.x) * dpr,
      uy: (pU.y - pC.y) * dpr,
      vx: (pV.x - pC.x) * dpr,
      vy: (pV.y - pC.y) * dpr,
      scale: pC.scale * dpr
    };
  }

  // ─── True 3D-Projected Dice Pips ───
  function drawDicePips(fd, cx, cy) {
    const { face, projected } = fd;
    if (!face.dots || projected.length < 4) return;

    // Use the actual 3D vertices of the face to build an exact tangent basis
    const verts = fd.transformedVerts;
    const v0 = verts[face.v[0]];
    const v1 = verts[face.v[1]];
    const v2 = verts[face.v[2]];
    const v3 = verts[face.v[3]];

    const center3D = [
      (v0[0] + v1[0] + v2[0] + v3[0]) / 4,
      (v0[1] + v1[1] + v2[1] + v3[1]) / 4,
      (v0[2] + v1[2] + v2[2] + v3[2]) / 4,
    ];
    const uAxis = [(v1[0] - v0[0]) * 0.5, (v1[1] - v0[1]) * 0.5, (v1[2] - v0[2]) * 0.5];
    const vAxis = [(v3[0] - v0[0]) * 0.5, (v3[1] - v0[1]) * 0.5, (v3[2] - v0[2]) * 0.5];

    const xf = getPlaneTransform(center3D, uAxis, vAxis, cx, cy);
    if (!xf) return;

    ctx.save();
    // Affine transform from local [-1..1]x[-1..1] face space to screen pixels!
    ctx.setTransform(xf.ux, xf.uy, xf.vx, xf.vy, xf.cx, xf.cy);

    const pipR = face.dots === 1 ? 0.23 : 0.165;
    const d = 0.54;

    function drawPip(lx, ly) {
      ctx.beginPath();
      ctx.arc(lx, ly, pipR, 0, Math.PI * 2);
      ctx.fillStyle = face.dotCol || '#1e1b2e';
      ctx.fill();

      // Subtle inner specular rim on pip edge
      ctx.beginPath();
      ctx.arc(lx + pipR * 0.15, ly + pipR * 0.15, pipR * 0.85, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 0.03;
      ctx.stroke();
    }

    const n = face.dots;
    if (n === 1) {
      drawPip(0, 0);
    } else if (n === 2) {
      drawPip(-d, -d); drawPip(d, d);
    } else if (n === 3) {
      drawPip(-d, -d); drawPip(0, 0); drawPip(d, d);
    } else if (n === 4) {
      drawPip(-d, -d); drawPip(d, -d);
      drawPip(-d, d); drawPip(d, d);
    } else if (n === 5) {
      drawPip(-d, -d); drawPip(d, -d);
      drawPip(0, 0);
      drawPip(-d, d); drawPip(d, d);
    } else if (n === 6) {
      drawPip(-d, -0.62); drawPip(d, -0.62);
      drawPip(-d, 0); drawPip(d, 0);
      drawPip(-d, 0.62); drawPip(d, 0.62);
    }

    ctx.restore();
  }

  // ─── True 3D-Projected Poker / Arcade Chip Face ───
  function drawChipFace(fd, cx, cy) {
    const { face, obj } = fd;
    const r = face.chipRadius;
    const isTop = face.v[0] === 0; // top ring starts at 0
    const ht = obj.mesh.thickness / 2;
    const localY = isTop ? -ht : ht;

    const center3D = transformPoint([0, localY, 0], obj.rot, obj.pos);
    // Local tangent axes (in plane y = localY)
    const uAxis = rotateVec([r, 0, 0], obj.rot);
    const vAxis = rotateVec([0, 0, isTop ? -r : r], obj.rot);

    const xf = getPlaneTransform(center3D, uAxis, vAxis, cx, cy);
    if (!xf) return;

    ctx.save();
    ctx.setTransform(xf.ux, xf.uy, xf.vx, xf.vy, xf.cx, xf.cy);

    const isGold = face.chipTheme === 'gold';
    const spotCol = isGold ? 'rgba(255, 248, 225, 0.92)' : 'rgba(248, 245, 255, 0.92)';
    const inlayBg = isGold ? '#1e1610' : '#181024';
    const ringCol = isGold ? '#fcd34d' : '#f0abfc';

    // 6 Edge-spot inlays around outer rim (matching the 24-segment side stripes at i%4===0)
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * Math.PI * 2 - 0.14;
      const a1 = a0 + 0.28;
      ctx.beginPath();
      ctx.arc(0, 0, 0.98, a0, a1);
      ctx.arc(0, 0, 0.74, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = spotCol;
      ctx.fill();
    }

    // Dashed inner track ring
    ctx.beginPath();
    ctx.arc(0, 0, 0.66, 0, Math.PI * 2);
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = 0.04;
    ctx.setLineDash([0.14, 0.10]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Center recessed inlay disc
    ctx.beginPath();
    ctx.arc(0, 0, 0.52, 0, Math.PI * 2);
    ctx.fillStyle = inlayBg;
    ctx.fill();
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = 0.035;
    ctx.stroke();

    // Crisp center denomination / emblem
    ctx.fillStyle = ringCol;
    ctx.font = "bold 0.44px 'JetBrains Mono', monospace";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isGold ? '100' : '50', 0, 0.03);

    ctx.restore();
  }

  // ─── True 3D-Projected Controller Controls & Raised 3D Sticks ───
  function drawControllerFrontFeatures(fd, cx, cy) {
    const { face, obj } = fd;
    const s = face.ctrlScale;
    const zF = face.ctrlFrontZ;

    // Helper: transform a local 3D point on the controller
    const tp = (lx, ly, lz) => transformPoint([lx * s, ly * s, zF + lz * s], obj.rot, obj.pos);

    // 1. Flat 3D-projected surface controls (D-pad, ABXY buttons, Guide, Start/Select)
    const center3D = tp(0, 0, -0.3);
    const uAxis = rotateVec([s, 0, 0], obj.rot);
    const vAxis = rotateVec([0, s, 0], obj.rot);
    const xf = getPlaneTransform(center3D, uAxis, vAxis, cx, cy);

    if (xf) {
      ctx.save();
      ctx.setTransform(xf.ux, xf.uy, xf.vx, xf.vy, xf.cx, xf.cy);

      // Left D-Pad well
      ctx.beginPath();
      ctx.arc(-28, -2, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#181822';
      ctx.fill();

      // D-Pad Cross
      ctx.fillStyle = '#2d3042';
      ctx.strokeStyle = 'rgba(168,85,247,0.45)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.roundRect(-30.5, -9, 5, 14, 1.2);
      ctx.roundRect(-35, -4.5, 14, 5, 1.2);
      ctx.fill();

      // ABXY Button Cluster (right side)
      const abxy = [
        { x: 28, y: -8.5, col: '#facc15' }, // Y
        { x: 34.5, y: -2, col: '#ef4444' }, // B
        { x: 28, y: 4.5, col: '#22c55e' },  // A
        { x: 21.5, y: -2, col: '#3b82f6' }, // X
      ];
      for (const b of abxy) {
        // Button bezel shadow
        ctx.beginPath();
        ctx.arc(b.x, b.y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#12121a';
        ctx.fill();
        // Glossy button cap
        ctx.beginPath();
        ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = b.col;
        ctx.fill();
        // Specular highlight dot
        ctx.beginPath();
        ctx.arc(b.x - 0.7, b.y - 0.7, 0.8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fill();
      }

      // Center Guide / Home Button + Start/Select pills
      ctx.beginPath();
      ctx.arc(0, -6, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = '#181822';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -6, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = '#a855f7';
      ctx.fill();

      // View & Menu pills
      ctx.fillStyle = '#71717a';
      ctx.beginPath();
      ctx.roundRect(-9.5, -1.5, 4, 2, 1);
      ctx.roundRect(5.5, -1.5, 4, 2, 1);
      ctx.fill();

      ctx.restore();
    }

    // 2. Raised 3D Analog Thumbsticks (base -> stalk -> domed cap in true 3D!)
    const stickPositions = [
      { x: -16, y: 7 },
      { x: 16, y: 7 },
    ];
    // Sort sticks back-to-front by Z
    const sticks = stickPositions.map(sp => {
      const base3D = tp(sp.x, sp.y, -0.5);
      const top3D = tp(sp.x, sp.y, -6.5);
      const pBase = project(base3D, cx, cy);
      const pTop = project(top3D, cx, cy);
      return { sp, base3D, top3D, pBase, pTop, avgZ: top3D[2] };
    }).sort((a, b) => b.avgZ - a.avgZ);

    for (const st of sticks) {
      if (!st.pBase || !st.pTop) continue;

      // Draw stick stalk connecting base to top
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(st.pBase.x * dpr, st.pBase.y * dpr);
      ctx.lineTo(st.pTop.x * dpr, st.pTop.y * dpr);
      ctx.strokeStyle = '#181822';
      ctx.lineWidth = 6.5 * st.pTop.scale * s * dpr;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();

      // Draw 3D-projected thumbstick cap using plane transform at top3D
      const capXf = getPlaneTransform(st.top3D, uAxis, vAxis, cx, cy);
      if (capXf) {
        ctx.save();
        ctx.setTransform(capXf.ux, capXf.uy, capXf.vx, capXf.vy, capXf.cx, capXf.cy);
        // Outer rubberized grip rim
        ctx.beginPath();
        ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
        ctx.fillStyle = '#272736';
        ctx.fill();
        ctx.strokeStyle = '#52526b';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // Inner concave thumb pad
        ctx.beginPath();
        ctx.arc(0, 0, 4.8, 0, Math.PI * 2);
        ctx.fillStyle = '#1a1a26';
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // ─── Main Animation Loop ───
  let lastRenderTime = 0;
  const hubViewEl = document.getElementById('hub-view');

  function render(time) {
    animId = requestAnimationFrame(render);
    if (hubViewEl && !hubViewEl.classList.contains('active')) return;
    if (time - lastRenderTime < 42) return;
    lastRenderTime = time;

    mouse.x += (mouse.targetX - mouse.x) * 0.05;
    mouse.y += (mouse.targetY - mouse.y) * 0.05;
    scrollY += (targetScrollY - scrollY) * 0.08;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const cx = width / 2 + mouse.x * 28;
    const cy = height / 2 + mouse.y * 18;

    // 1. Cyber Grid Floor
    drawCyberGrid(cx, cy, time);

    // 2. Ambient Stardust Particles
    ctx.save();
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.z += p.vz;
      if (p.y < -450) p.y = 450;
      if (p.y > 450) p.y = -450;
      if (p.x < -500) p.x = 500;
      if (p.x > 500) p.x = -500;

      const proj = project([p.x + mouse.x * 32, p.y + mouse.y * 22, p.z], cx, cy);
      if (!proj) continue;

      const pulse = Math.sin(time * p.pulseSpeed + p.phase) * 0.4 + 0.6;
      const alpha = p.alpha * pulse * (1 - Math.abs(proj.z) / 600);
      if (alpha <= 0.04) continue;

      const rad = p.size * proj.scale * dpr;
      ctx.beginPath();
      ctx.arc(proj.x * dpr, proj.y * dpr, rad, 0, Math.PI * 2);
      ctx.fillStyle = p.type === 'gold'
        ? `rgba(251, 191, 36, ${alpha})`
        : `rgba(192, 132, 252, ${alpha})`;
      ctx.fill();
    }
    ctx.restore();

    // 3. Transform Objects & Collect Visible Faces
    const renderFaces = [];

    for (const obj of objects) {
      obj.rot[0] += obj.rotVel[0];
      obj.rot[1] += obj.rotVel[1];
      obj.rot[2] += obj.rotVel[2];

      const depthFactor = (obj.relPos[2] + FOV) / FOV;
      const baseX = obj.relPos[0] * width * depthFactor;
      const baseY = obj.relPos[1] * height * depthFactor;
      const floatOffset = Math.sin(time * obj.floatSpeed + obj.phase) * obj.floatAmp;

      obj.pos[0] = baseX + mouse.x * 12;
      obj.pos[1] = baseY + floatOffset - (scrollY * 0.1) + mouse.y * 10;
      obj.pos[2] = obj.relPos[2];

      const transformedVerts = obj.mesh.vertices.map(v =>
        transformPoint(v, obj.rot, obj.pos)
      );

      for (const face of obj.mesh.faces) {
        const fd = processFace(face, transformedVerts, cx, cy);
        if (fd) {
          fd.obj = obj;
          fd.transformedVerts = transformedVerts;
          renderFaces.push(fd);
        }
      }
    }

    // Painter's algorithm: draw furthest faces first
    renderFaces.sort((a, b) => b.avgZ - a.avgZ);

    // 4. Render All Faces & Perspective Surface Details
    for (const f of renderFaces) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(f.projected[0].x * dpr, f.projected[0].y * dpr);
      for (let i = 1; i < f.projected.length; i++) {
        ctx.lineTo(f.projected[i].x * dpr, f.projected[i].y * dpr);
      }
      ctx.closePath();

      ctx.fillStyle = f.fillStyle;
      ctx.fill();

      if (!f.face.noStroke) {
        ctx.strokeStyle = f.edgeCol;
        ctx.lineWidth = Math.max(0.5, 1.0 * f.projected[0].scale * dpr);
        ctx.stroke();
      }
      ctx.restore();

      if (f.face.dots) {
        drawDicePips(f, cx, cy);
      } else if (f.face.isChipFace) {
        drawChipFace(f, cx, cy);
      } else if (f.face.isControllerFront) {
        drawControllerFrontFeatures(f, cx, cy);
      }
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (animId) cancelAnimationFrame(animId);
      animId = null;
    } else {
      if (!animId) animId = requestAnimationFrame(render);
    }
  });

  animId = requestAnimationFrame(render);
}
