/* 3D Minecraft-style Parkour World Builder & Path Evaluator */
(function (global) {
  const STAGES = [
    {
      id: "home",
      label: "HOME",
      biome: "Spawn Plains",
      skyColor: "#78b8ff",
      fogColor: "#78b8ff",
      center: { x: 0, y: 0, z: 0 },
      cardSide: "left",
      theme: "plains"
    },
    {
      id: "about",
      label: "ABOUT",
      biome: "Oak Meadow",
      skyColor: "#6fb3e8",
      fogColor: "#6fb3e8",
      center: { x: 6, y: 2, z: -20 },
      cardSide: "right",
      theme: "meadow"
    },
    {
      id: "projects",
      label: "PROJECTS",
      biome: "Redstone Workshop",
      skyColor: "#3a4d6e",
      fogColor: "#3a4d6e",
      center: { x: -4, y: 4, z: -41 },
      cardSide: "left",
      theme: "workshop"
    },
    {
      id: "skills",
      label: "SKILLS",
      biome: "Diamond Cavern",
      skyColor: "#1f304a",
      fogColor: "#1f304a",
      center: { x: 5, y: 6, z: -62 },
      cardSide: "right",
      theme: "cavern"
    },
    {
      id: "activities",
      label: "ACTIVITIES",
      biome: "Emerald Temple",
      skyColor: "#243b42",
      fogColor: "#243b42",
      center: { x: -5, y: 8, z: -83 },
      cardSide: "left",
      theme: "temple"
    },
    {
      id: "contact",
      label: "CONTACT",
      biome: "Beacon Finish",
      skyColor: "#282647",
      fogColor: "#282647",
      center: { x: 0, y: 11, z: -105 },
      cardSide: "right",
      theme: "beacon"
    }
  ];

  // Stepping-stone blocks connecting stage i's front edge (z - 3) to stage i+1's back edge (z + 3)
  const PARKOUR_BRIDGES = [
    // 0 -> 1: Home (0, 0, -3) to About (6, 2, -17)
    [
      { x: 1, y: 0.5, z: -6.5, block: "oakPlanks" },
      { x: 3, y: 1.0, z: -10, block: "grass" },
      { x: 5, y: 1.5, z: -13.5, block: "oakPlanks" }
    ],
    // 1 -> 2: About (6, 2, -23) to Projects (-4, 4, -38)
    [
      { x: 4, y: 2.5, z: -26.5, block: "stoneBrick" },
      { x: 1, y: 3.0, z: -30, block: "iron" },
      { x: -2, y: 3.5, z: -34, block: "redstoneLamp" }
    ],
    // 2 -> 3: Projects (-4, 4, -44) to Skills (5, 6, -59)
    [
      { x: -2, y: 4.5, z: -47.5, block: "deepslate" },
      { x: 1, y: 5.0, z: -51.5, block: "diamond" },
      { x: 3, y: 5.5, z: -55, block: "deepslate" }
    ],
    // 3 -> 4: Skills (5, 6, -65) to Activities (-5, 8, -80)
    [
      { x: 3, y: 6.5, z: -68.5, block: "obsidian" },
      { x: 0, y: 7.0, z: -72.5, block: "emerald" },
      { x: -3, y: 7.5, z: -76, block: "purpur" }
    ],
    // 4 -> 5: Activities (-5, 8, -86) to Contact (0, 11, -102)
    [
      { x: -4, y: 8.8, z: -89.5, block: "gold" },
      { x: -2, y: 9.6, z: -93.5, block: "glowstone" },
      { x: -1, y: 10.3, z: -97.5, block: "gold" }
    ]
  ];

  // Build exact piecewise segments for each transition i -> i+1
  const TRANSITIONS = PARKOUR_BRIDGES.map((steps, i) => {
    const startCenter = STAGES[i].center;
    const endCenter = STAGES[i + 1].center;
    const launch = { x: startCenter.x, y: startCenter.y, z: startCenter.z - 3 };
    const landing = { x: endCenter.x, y: endCenter.y, z: endCenter.z + 3 };

    return [
      { from: startCenter, to: launch, t0: 0.0, t1: 0.14, type: "walk" },
      { from: launch, to: steps[0], t0: 0.14, t1: 0.34, type: "jump" },
      { from: steps[0], to: steps[1], t0: 0.34, t1: 0.54, type: "jump" },
      { from: steps[1], to: steps[2], t0: 0.54, t1: 0.74, type: "jump" },
      { from: steps[2], to: landing, t0: 0.74, t1: 0.90, type: "jump" },
      { from: landing, to: endCenter, t0: 0.90, t1: 1.00, type: "walk" }
    ];
  });

  function evaluatePath(progress) {
    const clamped = Math.max(0, Math.min(STAGES.length - 1, progress));
    if (clamped >= STAGES.length - 1) {
      const last = STAGES[STAGES.length - 1].center;
      return {
        x: last.x,
        y: last.y,
        z: last.z,
        dx: 0,
        dz: -1,
        isAirborne: false,
        jumpBlend: 0
      };
    }

    const idx = Math.floor(clamped);
    const localT = clamped - idx;
    const segs = TRANSITIONS[idx];

    let seg = segs[segs.length - 1];
    for (let s = 0; s < segs.length; s++) {
      if (localT <= segs[s].t1 || s === segs.length - 1) {
        seg = segs[s];
        break;
      }
    }

    const span = Math.max(0.0001, seg.t1 - seg.t0);
    const u = Math.max(0, Math.min(1, (localT - seg.t0) / span));

    const x = THREE.MathUtils.lerp(seg.from.x, seg.to.x, u);
    const z = THREE.MathUtils.lerp(seg.from.z, seg.to.z, u);
    let y = THREE.MathUtils.lerp(seg.from.y, seg.to.y, u);
    let isAirborne = false;
    let jumpBlend = 0;

    if (seg.type === "jump") {
      const dy = Math.abs(seg.to.y - seg.from.y);
      const arcBoost = Math.max(1.25, dy * 0.5 + 1.05);
      y += 4 * arcBoost * u * (1 - u);
      isAirborne = u > 0.02 && u < 0.98;
      jumpBlend = Math.sin(u * Math.PI);
    }

    return {
      x: x,
      y: y,
      z: z,
      dx: seg.to.x - seg.from.x,
      dz: seg.to.z - seg.from.z,
      isAirborne: isAirborne,
      jumpBlend: jumpBlend
    };
  }

  function buildWorld(scene, materials) {
    const worldGroup = new THREE.Group();
    const blockGeo = new THREE.BoxGeometry(1, 1, 1);

    function addBlock(x, yTop, z, matKey, parent) {
      const mesh = new THREE.Mesh(blockGeo, materials[matKey]);
      // Top surface sits cleanly at yTop
      mesh.position.set(x, yTop - 0.5, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      (parent || worldGroup).add(mesh);
      return mesh;
    }

    function addTree(x, baseTopY, z) {
      addBlock(x, baseTopY + 1, z, "oakLog");
      addBlock(x, baseTopY + 2, z, "oakLog");
      addBlock(x, baseTopY + 3, z, "oakLog");
      for (let lx = -1; lx <= 1; lx++) {
        for (let lz = -1; lz <= 1; lz++) {
          addBlock(x + lx, baseTopY + 4, z + lz, "leaves");
          if (Math.abs(lx) + Math.abs(lz) <= 1) {
            addBlock(x + lx, baseTopY + 5, z + lz, "leaves");
          }
        }
      }
    }

    function buildIslandBase(stage) {
      const cx = stage.center.x;
      const cy = stage.center.y;
      const cz = stage.center.z;

      const palette = {
        plains: { top: "grass", sub: "dirt", core: "stone" },
        meadow: { top: "oakPlanks", border: "grass", sub: "dirt", core: "stoneBrick" },
        workshop: { top: "stoneBrick", border: "iron", sub: "stone", core: "deepslate" },
        cavern: { top: "deepslate", border: "stone", sub: "deepslate", core: "obsidian" },
        temple: { top: "purpur", border: "obsidian", sub: "obsidian", core: "deepslate" },
        beacon: { top: "gold", border: "iron", sub: "obsidian", core: "deepslate" }
      }[stage.theme];

      // 7x7 main platform surface (top at y = cy)
      for (let ox = -3; ox <= 3; ox++) {
        for (let oz = -3; oz <= 3; oz++) {
          const isEdge = Math.abs(ox) === 3 || Math.abs(oz) === 3;
          const topMat = isEdge && palette.border ? palette.border : palette.top;
          addBlock(cx + ox, cy, cz + oz, topMat);

          // Tapered floating island underside
          if (Math.abs(ox) <= 2 && Math.abs(oz) <= 2) {
            addBlock(cx + ox, cy - 1, cz + oz, palette.sub);
          }
          if (Math.abs(ox) <= 1 && Math.abs(oz) <= 1) {
            addBlock(cx + ox, cy - 2, cz + oz, palette.core);
          }
        }
      }

      // Biome-specific props placed around edges (leaving center walk lane clear)
      if (stage.theme === "plains") {
        addTree(cx - 2, cy, cz - 2);
        addBlock(cx + 2, cy + 1, cz + 2, "oakLog");
        addBlock(cx + 2, cy + 2, cz + 2, "glowstone");
        addBlock(cx - 2, cy + 1, cz + 2, "oakPlanks");
      } else if (stage.theme === "meadow") {
        addTree(cx + 2, cy, cz - 2);
        addBlock(cx - 2, cy + 1, cz - 2, "oakLog");
        addBlock(cx - 2, cy + 2, cz - 2, "oakLog");
        addBlock(cx - 2, cy + 3, cz - 2, "oakPlanks");
        addBlock(cx - 2, cy + 1, cz + 2, "glowstone");
      } else if (stage.theme === "workshop") {
        // 1st floor workshop accents (keep z = -41..-39 clear for walking to the rope)
        addBlock(cx - 3, cy + 1, cz - 3, "iron");
        addBlock(cx - 3, cy + 2, cz - 3, "redstoneLamp");
        addBlock(cx + 3, cy + 1, cz - 3, "iron");
        addBlock(cx + 3, cy + 2, cz - 3, "redstoneLamp");
        addBlock(cx + 2, cy + 1, cz + 2, "redstone");
        addBlock(cx - 2, cy + 1, cz + 2, "redstone");
      } else if (stage.theme === "cavern") {
        addBlock(cx - 2, cy + 1, cz - 2, "diamond");
        addBlock(cx - 2, cy + 2, cz - 2, "diamond");
        addBlock(cx + 2, cy + 1, cz - 2, "deepslate");
        addBlock(cx + 2, cy + 2, cz - 2, "glowstone");
        addBlock(cx + 2, cy + 1, cz + 2, "diamond");
        addBlock(cx - 2, cy + 1, cz + 2, "deepslate");
      } else if (stage.theme === "temple") {
        const corners = [[-3, -3], [3, -3], [-3, 3], [3, 3]];
        corners.forEach(([px, pz]) => {
          addBlock(cx + px, cy + 1, cz + pz, "obsidian");
          addBlock(cx + px, cy + 2, cz + pz, "purpur");
          addBlock(cx + px, cy + 3, cz + pz, px > 0 ? "emerald" : "glowstone");
        });
      } else if (stage.theme === "beacon") {
        // Golden corners + sky beacon behind center
        const corners = [[-3, -3], [3, -3], [-3, 3], [3, 3]];
        corners.forEach(([px, pz]) => {
          addBlock(cx + px, cy + 1, cz + pz, "gold");
          addBlock(cx + px, cy + 2, cz + pz, "glowstone");
        });
        addBlock(cx, cy + 1, cz - 2, "emerald");
        addBlock(cx, cy + 2, cz - 2, "glowstone");
      }
    }

    STAGES.forEach(buildIslandBase);

    // Projects Island 2nd Floor Loft, 3 Directional Branches (1:A, 2:W, 3:D) & Hanging Rope
    const workshop = STAGES[2].center; // (-4, 4, -41)
    const loftY = workshop.y + 5; // yTop = 9

    function makeSignTexture(label, accent) {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 64;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#1c242e";
      ctx.fillRect(0, 0, 128, 64);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, 122, 58);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 24px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 64, 34);
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      return tex;
    }

    function addSignBoard(x, y, z, label, accent) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 1.1, 0.16),
        materials.oakLog[0]
      );
      post.position.set(x, y + 0.55, z);
      post.castShadow = true;

      const boardMat = new THREE.MeshBasicMaterial({ map: makeSignTexture(label, accent) });
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.85, 0.14), boardMat);
      board.position.set(x, y + 1.3, z);
      worldGroup.add(post, board);
    }

    // Rear support pillars from 1st floor (y=4) up to 2nd floor (y=9)
    [workshop.x - 3, workshop.x + 3].forEach((px) => {
      for (let py = workshop.y + 1; py <= loftY - 1; py++) {
        addBlock(px, py, workshop.z - 3, py % 2 === 1 ? "iron" : "stoneBrick");
      }
    });

    // Central 2nd-floor hub (x: -5..-3, z: -43..-40, yTop = 9)
    for (let ox = -1; ox <= 1; ox++) {
      for (let oz = -2; oz <= 1; oz++) {
        const matKey = oz === 1 ? "iron" : "stoneBrick";
        addBlock(workshop.x + ox, loftY, workshop.z + oz, matKey);
      }
    }

    // Branch 1 (Left / A / ArrowLeft): Logic Gates
    for (let dx = -2; dx >= -5; dx--) {
      addBlock(workshop.x + dx, loftY, workshop.z, dx === -5 ? "gold" : "stoneBrick");
    }
    addBlock(workshop.x - 5, loftY + 1, workshop.z - 1, "redstoneLamp");
    addSignBoard(workshop.x - 5, loftY, workshop.z - 1.5, "1: A / <", "#ffd447");

    // Branch 2 (Forward / W / ArrowUp): Hour of AI
    for (let dz = -3; dz >= -6; dz--) {
      addBlock(workshop.x, loftY, workshop.z + dz, dz === -6 ? "diamond" : "stoneBrick");
    }
    addBlock(workshop.x - 1, loftY + 1, workshop.z - 6, "redstoneLamp");
    addSignBoard(workshop.x - 1.25, loftY, workshop.z - 6.3, "2: W / ^", "#52e5ff");

    // New small platform off Project 2 with Pressure Plate
    addBlock(workshop.x, loftY, workshop.z - 7, "stoneBrick");
    for (let ox = -1; ox <= 1; ox++) {
      for (let oz = -10; oz <= -8; oz++) {
        const isCenter = ox === 0 && oz === -9;
        const matKey = isCenter ? "stoneBrick" : Math.abs(ox) === 1 ? "purpur" : "diamond";
        addBlock(workshop.x + ox, loftY + 0.5, workshop.z + oz, matKey);
      }
    }
    addBlock(workshop.x - 1, loftY + 1.5, workshop.z - 10, "glowstone");
    addBlock(workshop.x + 1, loftY + 1.5, workshop.z - 10, "glowstone");

    const plateRestY = loftY + 0.5 + 0.05;
    const platePressedY = loftY + 0.5 + 0.015;
    const pressurePlateMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.09, 0.78),
      materials.gold
    );
    pressurePlateMesh.position.set(workshop.x, plateRestY, workshop.z - 9);
    pressurePlateMesh.castShadow = true;
    pressurePlateMesh.receiveShadow = true;
    worldGroup.add(pressurePlateMesh);

    // Branch 3 (Right / D / ArrowRight): Robotics
    for (let dx = 2; dx <= 5; dx++) {
      addBlock(workshop.x + dx, loftY, workshop.z, dx === 5 ? "emerald" : "stoneBrick");
    }
    addBlock(workshop.x + 5, loftY + 1, workshop.z - 1, "redstoneLamp");
    addSignBoard(workshop.x + 5, loftY, workshop.z - 1.5, "3: D / >", "#2fd67b");

    // Pulley beam & Hanging Rope at front edge of 2nd floor
    const ropeX = workshop.x;
    const ropeZ = workshop.z + 1.8; // -39.2, just in front of 2nd floor lip (-40)
    const beamMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.32, 1.5),
      materials.oakPlanks
    );
    beamMesh.position.set(ropeX, loftY + 1.35, workshop.z + 1.15);
    beamMesh.castShadow = true;
    worldGroup.add(beamMesh);

    const beamPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 1.4, 0.32),
      materials.iron
    );
    beamPost.position.set(ropeX - 0.55, loftY + 0.7, workshop.z + 0.8);
    beamPost.castShadow = true;
    worldGroup.add(beamPost);

    const ropePivot = new THREE.Group();
    ropePivot.position.set(ropeX, loftY + 1.2, ropeZ);
    const ropeLength = loftY + 1.2 - (workshop.y + 0.55); // hangs down to 0.55 above floor 1
    const ropeMat = new THREE.MeshLambertMaterial({ color: "#c99b56" });
    const knotMat = new THREE.MeshLambertMaterial({ color: "#8c6230" });
    const ropeShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, ropeLength, 8),
      ropeMat
    );
    ropeShaft.position.set(0, -ropeLength / 2, 0);
    ropeShaft.castShadow = true;
    ropePivot.add(ropeShaft);

    for (let k = 0.7; k < ropeLength - 0.3; k += 0.9) {
      const knot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.22), knotMat);
      knot.position.set(0, -k, 0);
      ropePivot.add(knot);
    }
    const ropeHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.24, 0.32),
      materials.glowstone
    );
    ropeHandle.position.set(0, -ropeLength + 0.45, 0);
    ropePivot.add(ropeHandle);
    worldGroup.add(ropePivot);

    const PROJECTS_LOFT = {
      floor1Center: { x: workshop.x, y: workshop.y, z: workshop.z },
      ropeBase: { x: ropeX, y: workshop.y, z: ropeZ },
      ropeTop: { x: ropeX, y: loftY, z: ropeZ },
      loftEntry: { x: workshop.x, y: loftY, z: workshop.z + 1 },
      hub: { x: workshop.x, y: loftY, z: workshop.z },
      stations: {
        1: { x: workshop.x - 4.5, y: loftY, z: workshop.z },
        2: { x: workshop.x, y: loftY, z: workshop.z - 5.5 },
        3: { x: workshop.x + 4.5, y: loftY, z: workshop.z }
      },
      pressurePlate: { x: workshop.x, y: loftY + 0.5, z: workshop.z - 9 }
    };

    // Stepping stones & glowing under-markers
    PARKOUR_BRIDGES.forEach((steps) => {
      steps.forEach((step) => {
        addBlock(step.x, step.y, step.z, step.block);
      });
    });

    // Beacon beam at Contact finish island
    const lastStage = STAGES[STAGES.length - 1];
    const beamGeo = new THREE.CylinderGeometry(0.28, 0.28, 42, 8);
    const beamMat = new THREE.MeshBasicMaterial({
      color: "#7effd4",
      transparent: true,
      opacity: 0.42
    });
    const beaconBeam = new THREE.Mesh(beamGeo, beamMat);
    beaconBeam.position.set(lastStage.center.x, lastStage.center.y + 23, lastStage.center.z - 2);
    worldGroup.add(beaconBeam);

    // Blocky Minecraft Clouds floating in the sky
    const clouds = [];
    const cloudMat = new THREE.MeshLambertMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.78
    });
    for (let c = 0; c < 18; c++) {
      const cloudGroup = new THREE.Group();
      const blocksInCloud = 3 + (c % 3);
      for (let b = 0; b < blocksInCloud; b++) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(4, 0.8, 3), cloudMat);
        slab.position.set(b * 2.8, (b % 2) * 0.2, (b % 2) * 1.4);
        cloudGroup.add(slab);
      }
      cloudGroup.position.set(
        ((c % 2 === 0 ? 1 : -1) * (14 + (c * 5) % 24)),
        15 + (c % 4) * 3,
        6 - c * 7.2
      );
      clouds.push({ mesh: cloudGroup, baseX: cloudGroup.position.x, speed: 0.25 + (c % 3) * 0.12 });
      worldGroup.add(cloudGroup);
    }

    // Floating ambient voxel particles
    const particleCount = 90;
    const particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const particleMat = new THREE.MeshBasicMaterial({ color: "#aefaff", transparent: true, opacity: 0.75 });
    const particles = [];
    for (let p = 0; p < particleCount; p++) {
      const m = new THREE.Mesh(particleGeo, particleMat);
      m.position.set(
        Math.sin(p * 1.7) * 16,
        (p % 15) - 1,
        4 - (p / particleCount) * 116
      );
      particles.push({ mesh: m, baseY: m.position.y, phase: p * 0.6 });
      worldGroup.add(m);
    }

    scene.add(worldGroup);

    function animateDecor(time, isPlatePressed) {
      beaconBeam.rotation.y = time * 0.9;
      ropePivot.rotation.z = Math.sin(time * 2.1) * 0.03;
      const targetPlateY = isPlatePressed ? platePressedY : plateRestY;
      pressurePlateMesh.position.y = THREE.MathUtils.lerp(
        pressurePlateMesh.position.y,
        targetPlateY,
        0.25
      );
      clouds.forEach((c) => {
        c.mesh.position.x = c.baseX + Math.sin(time * 0.12 * c.speed) * 2.5;
      });
      particles.forEach((pt) => {
        pt.mesh.position.y = pt.baseY + Math.sin(time * 1.3 + pt.phase) * 0.45;
        pt.mesh.rotation.y = time + pt.phase;
      });
    }

    return {
      STAGES: STAGES,
      PROJECTS_LOFT: PROJECTS_LOFT,
      evaluatePath: evaluatePath,
      animateDecor: animateDecor
    };
  }

  global.VoxelWorld = {
    STAGES: STAGES,
    buildWorld: buildWorld
  };
})(window);
