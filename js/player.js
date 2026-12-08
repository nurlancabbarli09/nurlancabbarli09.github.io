/* Articulated Minecraft-style Voxel Character */
(function (global) {
  function createPlayer(materials) {
    const root = new THREE.Group();

    // Shadows/proportions: 1 unit = 1 Minecraft block, total height ~ 1.82 blocks
    const legGeo = new THREE.BoxGeometry(0.24, 0.56, 0.24);
    const shoeGeo = new THREE.BoxGeometry(0.25, 0.12, 0.26);
    const torsoGeo = new THREE.BoxGeometry(0.50, 0.68, 0.26);
    const armGeo = new THREE.BoxGeometry(0.20, 0.64, 0.22);
    const headGeo = new THREE.BoxGeometry(0.46, 0.46, 0.46);

    function makeLeg(xOffset) {
      const pivot = new THREE.Group();
      pivot.position.set(xOffset, 0.68, 0);

      const upper = new THREE.Mesh(legGeo, materials.playerPants);
      upper.position.set(0, -0.28, 0);
      upper.castShadow = true;
      upper.receiveShadow = true;

      const shoe = new THREE.Mesh(shoeGeo, materials.playerShoes);
      shoe.position.set(0, -0.62, 0.01);
      shoe.castShadow = true;
      shoe.receiveShadow = true;

      pivot.add(upper, shoe);
      return pivot;
    }

    function makeArm(xOffset) {
      const pivot = new THREE.Group();
      pivot.position.set(xOffset, 1.32, 0);

      const sleeve = new THREE.Mesh(
        new THREE.BoxGeometry(0.21, 0.24, 0.23),
        materials.playerShirt
      );
      sleeve.position.set(0, -0.10, 0);
      sleeve.castShadow = true;

      const hand = new THREE.Mesh(armGeo, materials.playerSkin);
      hand.position.set(0, -0.32, 0);
      hand.castShadow = true;
      hand.receiveShadow = true;

      pivot.add(hand, sleeve);
      return pivot;
    }

    const leftLeg = makeLeg(-0.13);
    const rightLeg = makeLeg(0.13);
    const leftArm = makeArm(-0.36);
    const rightArm = makeArm(0.36);

    const torso = new THREE.Mesh(torsoGeo, materials.playerShirt);
    torso.position.set(0, 1.02, 0);
    torso.castShadow = true;
    torso.receiveShadow = true;

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.36, 0);
    // Box faces: [+X, -X, +Y, -Y, +Z (front face), -Z]
    const headMats = [
      materials.playerSkin,
      materials.playerSkin,
      materials.playerHair,
      materials.playerSkin,
      materials.playerFace,
      materials.playerHair
    ];
    const head = new THREE.Mesh(headGeo, headMats);
    head.position.set(0, 0.23, 0);
    head.castShadow = true;
    head.receiveShadow = true;
    headPivot.add(head);

    root.add(leftLeg, rightLeg, torso, leftArm, rightArm, headPivot);

    // Animation state
    let walkPhase = 0;

    function updatePose(opts) {
      const { isAirborne, isClimbing, climbPhase, moveSpeed, time, jumpBlend } = opts;

      if (isClimbing) {
        const pull = Math.sin(climbPhase || 0);
        leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -2.35 + pull * 0.45, 0.28);
        rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -2.35 - pull * 0.45, 0.28);
        leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, 0.18, 0.22);
        rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, -0.18, 0.22);
        leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, -pull * 0.48, 0.24);
        rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, pull * 0.48, 0.24);
        headPivot.rotation.x = THREE.MathUtils.lerp(headPivot.rotation.x, -0.22, 0.2);
      } else if (isAirborne) {
        // Dynamic parkour jump pose
        const targetLeg = 0.65 * (jumpBlend || 1);
        const targetArm = -0.75 * (jumpBlend || 1);
        leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, targetLeg, 0.22);
        rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -targetLeg * 0.8, 0.22);
        leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, targetArm, 0.22);
        rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -targetArm * 0.6, 0.22);
        leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.18, 0.2);
        rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.18, 0.2);
        headPivot.rotation.x = THREE.MathUtils.lerp(headPivot.rotation.x, -0.12, 0.18);
      } else if (moveSpeed > 0.015) {
        // Walking / running cycle driven by path travel speed
        walkPhase += moveSpeed * 1.9;
        const swing = Math.sin(walkPhase) * 0.72;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        leftArm.rotation.x = -swing * 0.85;
        rightArm.rotation.x = swing * 0.85;
        leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.05, 0.2);
        rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.05, 0.2);
        headPivot.rotation.x = Math.sin(walkPhase * 2) * 0.04;
      } else {
        // Calm idle breathing on island
        const idle = Math.sin(time * 2.2) * 0.05;
        leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, 0.16);
        rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, 0.16);
        leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, idle, 0.16);
        rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -idle, 0.16);
        leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.04, 0.16);
        rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.04, 0.16);
        headPivot.rotation.x = THREE.MathUtils.lerp(headPivot.rotation.x, Math.sin(time * 1.4) * 0.04, 0.12);
      }
    }

    return {
      group: root,
      updatePose: updatePose
    };
  }

  global.VoxelPlayer = {
    createPlayer: createPlayer
  };
})(window);
