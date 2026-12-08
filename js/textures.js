/* Procedural 16x16 Minecraft-style pixel textures using CanvasTexture */
(function (global) {
  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function createPixelCanvas(size, drawFn) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    return tex;
  }

  function makeNoiseTexture(basePalette, seed) {
    const rand = seededRandom(seed);
    return createPixelCanvas(16, (ctx) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          ctx.fillStyle = basePalette[Math.floor(rand() * basePalette.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
  }

  function makeGrassSideTexture() {
    const rand = seededRandom(101);
    const dirtColors = ["#6e482b", "#7a5132", "#5e3d24", "#835938"];
    const grassColors = ["#4fb848", "#5ccb54", "#44a13e", "#6ad860"];
    return createPixelCanvas(16, (ctx) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const overhang = 3 + Math.floor(rand() * 3);
          if (y < overhang) {
            ctx.fillStyle = grassColors[Math.floor(rand() * grassColors.length)];
          } else {
            ctx.fillStyle = dirtColors[Math.floor(rand() * dirtColors.length)];
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
  }

  function makePlankTexture(palette, seed) {
    const rand = seededRandom(seed);
    return createPixelCanvas(16, (ctx) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          if (y % 4 === 0 || (x === 7 && y % 8 < 4) || (x === 15 && y % 8 >= 4)) {
            ctx.fillStyle = palette[0];
          } else {
            ctx.fillStyle = palette[1 + Math.floor(rand() * (palette.length - 1))];
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
  }

  function makeStoneBrickTexture() {
    const rand = seededRandom(205);
    const stones = ["#747a82", "#828992", "#696f77", "#8c939c"];
    return createPixelCanvas(16, (ctx) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const isMortar =
            y === 0 || y === 8 ||
            (y < 8 && (x === 0 || x === 8)) ||
            (y >= 8 && (x === 4 || x === 12));
          ctx.fillStyle = isMortar ? "#4e5359" : stones[Math.floor(rand() * stones.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
  }

  function makeOreTexture(stonePalette, oreColor, oreHighlight, seed) {
    const rand = seededRandom(seed);
    const specks = [
      [3, 3], [4, 3], [3, 4],
      [10, 4], [11, 4], [11, 5],
      [5, 10], [6, 10], [6, 11],
      [11, 11], [12, 12], [9, 8]
    ];
    return createPixelCanvas(16, (ctx) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          ctx.fillStyle = stonePalette[Math.floor(rand() * stonePalette.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      specks.forEach(([sx, sy], idx) => {
        ctx.fillStyle = idx % 3 === 0 ? oreHighlight : oreColor;
        ctx.fillRect(sx, sy, 1, 1);
      });
    });
  }

  function makeFrameBlockTexture(borderColor, fillPalette, seed) {
    const rand = seededRandom(seed);
    return createPixelCanvas(16, (ctx) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          if (x === 0 || y === 0 || x === 15 || y === 15) {
            ctx.fillStyle = borderColor;
          } else {
            ctx.fillStyle = fillPalette[Math.floor(rand() * fillPalette.length)];
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
  }

  function makeLogSideTexture() {
    const rand = seededRandom(303);
    const bark = ["#563c24", "#66482b", "#49321d", "#715132"];
    return createPixelCanvas(16, (ctx) => {
      for (let x = 0; x < 16; x++) {
        const stripeBias = x % 3 === 0 ? 0 : 1;
        for (let y = 0; y < 16; y++) {
          const idx = (stripeBias + Math.floor(rand() * 3)) % bark.length;
          ctx.fillStyle = bark[idx];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
  }

  function makeLogTopTexture() {
    return createPixelCanvas(16, (ctx) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const dist = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
          if (dist > 6.5) ctx.fillStyle = "#523820";
          else if (dist > 4.5) ctx.fillStyle = "#b88c58";
          else if (dist > 2.5) ctx.fillStyle = "#9b7142";
          else ctx.fillStyle = "#c99f6a";
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
  }

  function makePlayerFaceTexture() {
    return createPixelCanvas(8, (ctx) => {
      // Skin
      ctx.fillStyle = "#e6b893";
      ctx.fillRect(0, 0, 8, 8);
      // Hair
      ctx.fillStyle = "#3a2518";
      ctx.fillRect(0, 0, 8, 2);
      ctx.fillRect(0, 2, 1, 2);
      ctx.fillRect(7, 2, 1, 2);
      // Eyes
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(1, 4, 2, 1);
      ctx.fillRect(5, 4, 2, 1);
      ctx.fillStyle = "#2b67c4";
      ctx.fillRect(2, 4, 1, 1);
      ctx.fillRect(5, 4, 1, 1);
      // Nose & smile
      ctx.fillStyle = "#c9926b";
      ctx.fillRect(3, 5, 2, 1);
      ctx.fillStyle = "#7c4732";
      ctx.fillRect(3, 6, 2, 1);
    });
  }

  function mat(tex, extra) {
    return new THREE.MeshLambertMaterial(Object.assign({ map: tex }, extra || {}));
  }

  function createBlockLibrary() {
    const grassTop = makeNoiseTexture(["#54c44d", "#60d458", "#4ab144", "#6fe064"], 11);
    const grassSide = makeGrassSideTexture();
    const dirt = makeNoiseTexture(["#6e482b", "#7a5132", "#5e3d24", "#835938"], 12);
    const oakPlanks = makePlankTexture(["#7a542f", "#b68854", "#c4945e", "#a97b49"], 13);
    const oakLogSide = makeLogSideTexture();
    const oakLogTop = makeLogTopTexture();
    const leaves = makeNoiseTexture(["#337d31", "#3e943b", "#2a6928", "#47a343"], 14);
    const stone = makeNoiseTexture(["#6f757d", "#7b828a", "#636970", "#868d96"], 15);
    const stoneBrick = makeStoneBrickTexture();
    const iron = makeFrameBlockTexture("#b4bcc4", ["#dde3e9", "#eef3f7", "#cfd6de"], 16);
    const redstone = makeOreTexture(["#686f78", "#747b85", "#5c626b"], "#e62c2c", "#ff7a7a", 17);
    const redstoneLamp = makeFrameBlockTexture("#5c2218", ["#ff9a3d", "#ffd266", "#ff6d2e"], 18);
    const diamond = makeOreTexture(["#4e555e", "#5b626c", "#434952"], "#3ee4f5", "#aefaff", 19);
    const deepslate = makeNoiseTexture(["#3b4048", "#454b54", "#32373e", "#4d535d"], 20);
    const emerald = makeOreTexture(["#4a524d", "#555f59", "#3f4642"], "#25db6b", "#92ffba", 21);
    const obsidian = makeNoiseTexture(["#181124", "#241936", "#110c1a", "#31204a"], 22);
    const purpur = makePlankTexture(["#6e487a", "#9f6db0", "#b280c4", "#8e5f9e"], 23);
    const gold = makeFrameBlockTexture("#c98714", ["#ffcf38", "#ffe775", "#f0b422"], 24);
    const glowstone = makeFrameBlockTexture("#8f6224", ["#ffe27a", "#fff2b3", "#ffbe47"], 25);

    const grassTopMat = mat(grassTop);
    const grassSideMat = mat(grassSide);
    const dirtMat = mat(dirt);
    const logSideMat = mat(oakLogSide);
    const logTopMat = mat(oakLogTop);

    return {
      // [right, left, top, bottom, front, back]
      grass: [grassSideMat, grassSideMat, grassTopMat, dirtMat, grassSideMat, grassSideMat],
      dirt: dirtMat,
      oakPlanks: mat(oakPlanks),
      oakLog: [logSideMat, logSideMat, logTopMat, logTopMat, logSideMat, logSideMat],
      leaves: mat(leaves),
      stone: mat(stone),
      stoneBrick: mat(stoneBrick),
      iron: mat(iron),
      redstone: mat(redstone),
      redstoneLamp: new THREE.MeshLambertMaterial({
        map: redstoneLamp,
        emissive: new THREE.Color("#ff5b1f"),
        emissiveIntensity: 0.45
      }),
      diamond: mat(diamond),
      deepslate: mat(deepslate),
      emerald: mat(emerald),
      obsidian: mat(obsidian),
      purpur: mat(purpur),
      gold: mat(gold),
      glowstone: new THREE.MeshLambertMaterial({
        map: glowstone,
        emissive: new THREE.Color("#ffc94a"),
        emissiveIntensity: 0.55
      }),
      playerFace: mat(makePlayerFaceTexture()),
      playerSkin: new THREE.MeshLambertMaterial({ color: "#e6b893" }),
      playerHair: new THREE.MeshLambertMaterial({ color: "#3a2518" }),
      playerShirt: new THREE.MeshLambertMaterial({ color: "#2ea8b8" }),
      playerPants: new THREE.MeshLambertMaterial({ color: "#3b4899" }),
      playerShoes: new THREE.MeshLambertMaterial({ color: "#2b2f36" })
    };
  }

  global.VoxelTextures = {
    createBlockLibrary: createBlockLibrary
  };
})(window);
