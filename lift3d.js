import * as THREE from "./vendor/three.module.min.js";

const PAPER = 0xe9f0f3;
const INK = 0x111c26;
const SHAFT = 0x0a3859;
const LAMP = 0xf0b135;
const RULE = 0xb5bfc6;

const WORLD_H = 800;
const FOV = 26;
const CAR_W = 46;
const CAR_H = 64;
const CAR_D = 34;
const RAIL_X = 33;
const SHEAVE_R = 26;

const shaft = document.querySelector(".shaft");
if (shaft) init();

function markReady() {
  window.dispatchEvent(new CustomEvent("sthira:ready", { detail: { scene: "shaft" } }));
}

function init() {
  const buttons = Array.from(shaft.querySelectorAll(".floor-btn"));
  if (!buttons.length) {
    markReady();
    return;
  }

  const floors = buttons.map((button) => button.dataset.floor);
  const canvas = document.createElement("canvas");
  canvas.className = "shaft-canvas";
  canvas.setAttribute("aria-hidden", "true");

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
  } catch (error) {
    markReady();
    return;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  shaft.prepend(canvas);
  shaft.classList.add("has-3d");

  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobileQuery = window.matchMedia("(max-width: 720px)");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 0.19, 10, 5000);
  const camZ = (WORLD_H / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  camera.position.set(0, 0, camZ);
  camera.lookAt(0, 0, 0);

  /* Small studio environment, built from the page colours, for steel reflections. */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(SHAFT);
  const envPanel = (color, mult, w, h, pos, rot) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(mult),
        side: THREE.DoubleSide
      })
    );
    mesh.position.set(pos[0], pos[1], pos[2]);
    if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
    envScene.add(mesh);
  };
  envPanel(PAPER, 2.6, 16, 10, [-9, 6, 4], [0, Math.PI / 3, 0]);
  envPanel(PAPER, 1.5, 6, 18, [8, 4, 1], [0, -Math.PI / 2.4, 0]);
  envPanel(LAMP, 2.2, 4, 3, [2, 10, -3], [Math.PI / 2.2, 0, 0]);
  envPanel(RULE, 1.1, 3, 20, [0, 0, 9], [0, Math.PI, 0]);
  envPanel(INK, 0.5, 24, 24, [0, -10, 0], [-Math.PI / 2, 0, 0]);
  const envTarget = pmrem.fromScene(envScene, 0.06);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.85;
  pmrem.dispose();
  envScene.traverse((object) => {
    if (object.isMesh) {
      object.geometry.dispose();
      object.material.dispose();
    }
  });

  /* Lights */
  const hemi = new THREE.HemisphereLight(PAPER, SHAFT, 1.35);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(PAPER, 2.2);
  key.position.set(-90, 180, 430);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -150;
  key.shadow.camera.right = 150;
  key.shadow.camera.top = 450;
  key.shadow.camera.bottom = -450;
  key.shadow.camera.near = 100;
  key.shadow.camera.far = 1400;
  key.shadow.bias = -0.0006;
  scene.add(key);

  const rim = new THREE.DirectionalLight(RULE, 1.25);
  rim.position.set(210, -40, 240);
  scene.add(rim);

  const frontFill = new THREE.DirectionalLight(PAPER, 0.55);
  frontFill.position.set(20, 0, 500);
  scene.add(frontFill);

  /* Materials, all in theme colours */
  const std = (options) => new THREE.MeshStandardMaterial(options);
  const wallMat = std({ color: SHAFT, metalness: 0.2, roughness: 0.82, envMapIntensity: 0.4 });
  const recessMat = std({ color: SHAFT, metalness: 0.3, roughness: 0.7, envMapIntensity: 0.5 });
  const railMat = std({ color: RULE, metalness: 0.8, roughness: 0.32, envMapIntensity: 1.0 });
  const brightSteel = std({ color: PAPER, metalness: 0.78, roughness: 0.26, envMapIntensity: 1.15 });
  const doorSteel = std({ color: PAPER, metalness: 0.66, roughness: 0.36, envMapIntensity: 0.8 });
  const carSteel = std({ color: RULE, metalness: 0.68, roughness: 0.34, envMapIntensity: 0.9 });
  const darkMetal = std({ color: INK, metalness: 0.55, roughness: 0.46, envMapIntensity: 0.75 });
  const ropeMat = std({ color: RULE, metalness: 0.9, roughness: 0.28, envMapIntensity: 1.05 });
  const shelfMat = std({ color: RULE, metalness: 0.62, roughness: 0.4, envMapIntensity: 0.85 });

  /* Back wall */
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wallMat);
  wall.position.set(0, 0, -80);
  wall.receiveShadow = true;
  scene.add(wall);

  const lift = new THREE.Group();
  scene.add(lift);

  const recess = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), recessMat);
  recess.position.z = -72;
  recess.receiveShadow = true;
  lift.add(recess);

  /* Guide rails */
  const railL = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 10), railMat);
  const railR = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 10), railMat);
  railL.castShadow = true;
  railR.castShadow = true;
  lift.add(railL, railR);

  const grooveGeo = new THREE.BoxGeometry(1, 1, 2);
  const grooveL = new THREE.Mesh(grooveGeo, brightSteel);
  const grooveR = new THREE.Mesh(grooveGeo, brightSteel);
  lift.add(grooveL, grooveR);

  /* Floor landings with amber lamp strips */
  const shelfGroups = [];
  buttons.forEach(() => {
    const group = new THREE.Group();

    const shelf = new THREE.Mesh(new THREE.BoxGeometry(62, 4.5, 30), shelfMat);
    shelf.position.set(0, -34.5, -45);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    group.add(shelf);

    const lip = new THREE.Mesh(new THREE.BoxGeometry(62, 1.6, 2.2), railMat);
    lip.position.set(0, -32, -31.2);
    group.add(lip);

    const connL = new THREE.Mesh(new THREE.BoxGeometry(4, 5, 28), darkMetal);
    connL.position.set(-RAIL_X, -34.5, -17);
    const connR = connL.clone();
    connR.position.x = RAIL_X;
    group.add(connL, connR);

    const lampMat = std({
      color: LAMP,
      emissive: LAMP,
      emissiveIntensity: 0.2,
      roughness: 0.45,
      metalness: 0.15
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(42, 3.4, 2.6), lampMat);
    bar.position.set(0, -34, -29.4);
    group.add(bar);

    lift.add(group);
    shelfGroups.push({ group: group, lampMat: lampMat, pulse: 0 });
  });

  /* Traction sheave and its support */
  const sheave = new THREE.Group();
  sheave.position.z = -4;
  lift.add(sheave);

  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(SHEAVE_R, SHEAVE_R, 8, 56), brightSteel);
  wheel.rotation.x = Math.PI / 2;
  wheel.castShadow = true;
  sheave.add(wheel);

  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(SHEAVE_R - 0.6, 2.2, 12, 64), railMat);
  sheave.add(rimRing);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 13, 24), darkMetal);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 1;
  sheave.add(hub);

  for (let k = 0; k < 3; k += 1) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(3.2, 46, 2.4), darkMetal);
    spoke.position.z = 4.7;
    spoke.rotation.z = (k * Math.PI) / 3;
    sheave.add(spoke);
  }

  const support = new THREE.Group();
  lift.add(support);

  const supportBeam = new THREE.Mesh(new THREE.BoxGeometry(88, 9, 14), darkMetal);
  supportBeam.position.set(0, 33, -18);
  supportBeam.castShadow = true;
  support.add(supportBeam);

  for (let s = -1; s <= 1; s += 2) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(5, 30, 8), darkMetal);
    bracket.position.set(s * 17, 14, -12);
    bracket.castShadow = true;
    support.add(bracket);
  }

  /* Lift car */
  const carGroup = new THREE.Group();
  lift.add(carGroup);

  const carBody = new THREE.Group();
  carBody.rotation.y = -0.13;
  carGroup.add(carBody);

  const body = new THREE.Mesh(new THREE.BoxGeometry(CAR_W, CAR_H, CAR_D), carSteel);
  body.castShadow = true;
  body.receiveShadow = true;
  carBody.add(body);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(CAR_W + 2, 5, CAR_D + 2), darkMetal);
  roofCap.position.y = 31.5;
  roofCap.castShadow = true;
  carBody.add(roofCap);

  const baseCap = new THREE.Mesh(new THREE.BoxGeometry(CAR_W + 2, 5, CAR_D + 2), darkMetal);
  baseCap.position.y = -31.5;
  baseCap.castShadow = true;
  carBody.add(baseCap);

  const cornerGeo = new THREE.BoxGeometry(3, 54, 3);
  [
    [-21, -16],
    [-21, 16],
    [21, -16],
    [21, 16]
  ].forEach((corner) => {
    const strip = new THREE.Mesh(cornerGeo, darkMetal);
    strip.position.set(corner[0], 0, corner[1]);
    carBody.add(strip);
  });

  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(32, 46, 1.8), doorSteel);
  doorPanel.position.set(0, -3, 17.5);
  carBody.add(doorPanel);

  const seam = new THREE.Mesh(new THREE.BoxGeometry(1.2, 46, 1), darkMetal);
  seam.position.set(0, -3, 18.4);
  carBody.add(seam);

  const carLampMat = std({
    color: LAMP,
    emissive: LAMP,
    emissiveIntensity: 2.2,
    roughness: 0.35,
    metalness: 0.1
  });

  const headerBar = new THREE.Mesh(new THREE.BoxGeometry(16, 3, 1.4), carLampMat);
  headerBar.position.set(0, 25.5, 17.7);
  carBody.add(headerBar);

  for (let s = -1; s <= 1; s += 2) {
    const dot = new THREE.Mesh(new THREE.BoxGeometry(1.8, 4, 1.6), carLampMat);
    dot.position.set(s * 18, 12, 17.4);
    carBody.add(dot);
    const anchor = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 7), darkMetal);
    anchor.position.set(s * 12, 34.5, 0);
    carBody.add(anchor);
  }

  const underBar = new THREE.Mesh(new THREE.BoxGeometry(30, 1.6, 2), carLampMat);
  underBar.position.set(0, -33.6, 10);
  carBody.add(underBar);

  const carLight = new THREE.PointLight(LAMP, 750, 280, 2);
  carLight.position.set(0, -4, 70);
  carGroup.add(carLight);

  /* Counterweight */
  const cwGroup = new THREE.Group();
  lift.add(cwGroup);

  const cwBody = new THREE.Mesh(new THREE.BoxGeometry(12, 34, 14), darkMetal);
  cwBody.castShadow = true;
  cwGroup.add(cwBody);

  const cwPlate = new THREE.Mesh(new THREE.BoxGeometry(8, 22, 1.6), railMat);
  cwPlate.position.set(0, 0, 7.6);
  cwGroup.add(cwPlate);

  const cwStripeMat = std({
    color: LAMP,
    emissive: LAMP,
    emissiveIntensity: 0.9,
    roughness: 0.45,
    metalness: 0.1
  });
  const cwStripe = new THREE.Mesh(new THREE.BoxGeometry(8, 1.6, 1.6), cwStripeMat);
  cwStripe.position.set(0, 11, 8);
  cwGroup.add(cwStripe);

  /* Pit buffer */
  const buffer = new THREE.Group();
  lift.add(buffer);

  const bufferBody = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 8.5, 18, 20), darkMetal);
  bufferBody.castShadow = true;
  buffer.add(bufferBody);

  const bufferCap = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, 4, 20), railMat);
  bufferCap.position.y = 9;
  buffer.add(bufferCap);

  /* Hoist ropes */
  const ropeGeo = new THREE.CylinderGeometry(1, 1, 1, 8);
  const makeRope = () => {
    const rope = new THREE.Mesh(ropeGeo, ropeMat);
    rope.frustumCulled = false;
    lift.add(rope);
    return rope;
  };
  const ropeL = makeRope();
  const ropeR = makeRope();
  const ropeC = makeRope();

  /* Layout and animation state */
  const state = {
    active: "4",
    carY: 0,
    fromY: 0,
    toY: 0,
    startAt: 0,
    duration: 0,
    animating: false,
    sheaveAngle: 0,
    settleAt: 0
  };
  let floorYs = [];
  let laneX = 0;
  let visibleWidth = 0;
  let sheaveY = 300;
  let introTimer = 0;
  let introStarted = false;
  let hasRevealed = false;
  let lastTime = performance.now();

  const topVec = new THREE.Vector3();
  const bottomVec = new THREE.Vector3();
  const dirVec = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);

  function placeRope(mesh, tx, ty, tz, bx, by, bz) {
    topVec.set(tx, ty, tz);
    bottomVec.set(bx, by, bz);
    dirVec.subVectors(topVec, bottomVec);
    const length = dirVec.length();
    mesh.position.copy(topVec).add(bottomVec).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(upVec, dirVec.normalize());
    mesh.scale.set(1.45, length, 1.45);
  }

  function updateCar(offset, now) {
    if (!floorYs.length) return;
    const lastIndex = floorYs.length - 1;
    const cwY = floorYs[0] + floorYs[lastIndex] - state.carY;

    carGroup.position.y = state.carY + offset;
    cwGroup.position.set(20, cwY, -38);
    sheave.rotation.z = state.sheaveAngle;
    canvas.dataset.carY = state.carY.toFixed(1);

    const carTop = state.carY + 36;
    const leftTopY = sheaveY - Math.sqrt(SHEAVE_R * SHEAVE_R - 12 * 12);
    placeRope(ropeL, -12, leftTopY, -4, -12, carTop, 0);
    placeRope(ropeR, 12, leftTopY, -4, 12, carTop, 0);
    const cwTopY = sheaveY - Math.sqrt(SHEAVE_R * SHEAVE_R - 20 * 20);
    placeRope(ropeC, 20, cwTopY, -4, 20, cwY + 17, -38);

    const activeIndex = floors.indexOf(state.active);
    const quiet = reduceQuery.matches;
    shelfGroups.forEach((shelf, index) => {
      const base = index === activeIndex ? 2.4 : 0.5;
      const breathe = index === activeIndex && !quiet
        ? 0.18 * (0.5 + 0.5 * Math.sin(now * 0.0022))
        : 0;
      shelf.lampMat.emissiveIntensity = base + breathe + shelf.pulse * 3.8;
    });
  }

  function layout() {
    if (mobileQuery.matches) return;
    const rect = shaft.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    if (w < 20 || h < 20) return;

    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    const unit = WORLD_H / h;
    laneX = (w * 0.684 - w / 2) * unit;
    visibleWidth = w * unit;

    floorYs = buttons.map((button) => {
      const br = button.getBoundingClientRect();
      return (h / 2 - (br.top + br.height / 2 - rect.top)) * unit;
    });

    sheaveY = floorYs[0] + 100;
    const topY = sheaveY + 48;
    const bottomY = floorYs[floorYs.length - 1] - 92;
    const railH = topY - bottomY;
    const railCY = (topY + bottomY) / 2;

    wall.scale.set(visibleWidth * 1.8, 900, 1);

    lift.position.x = laneX;
    recess.position.set(0, railCY, -72);
    recess.scale.set(62, railH, 2);

    railL.position.set(-RAIL_X, railCY, -4);
    railR.position.set(RAIL_X, railCY, -4);
    railL.scale.y = railH;
    railR.scale.y = railH;
    grooveL.position.set(-RAIL_X, railCY, 1.8);
    grooveR.position.set(RAIL_X, railCY, 1.8);
    grooveL.scale.y = railH;
    grooveR.scale.y = railH;

    shelfGroups.forEach((shelf, index) => {
      shelf.group.position.y = floorYs[index];
    });

    sheave.position.y = sheaveY;
    support.position.y = sheaveY;
    buffer.position.set(0, floorYs[floorYs.length - 1] - 58, -10);

    const activeIndex = Math.max(0, floors.indexOf(state.active));
    if (state.animating) {
      state.fromY = state.carY;
      state.toY = floorYs[activeIndex];
      state.startAt = performance.now();
    } else {
      state.carY = floorYs[activeIndex];
    }

    updateCar(0, performance.now());
    renderer.render(scene, camera);
  }

  function moveTo(floor) {
    window.clearTimeout(introTimer);
    state.active = floor;
    const index = floors.indexOf(floor);
    if (index < 0 || !floorYs.length) return;
    const targetY = floorYs[index];

    if (reduceQuery.matches) {
      state.carY = targetY;
      state.animating = false;
      state.settleAt = 0;
      updateCar(0, performance.now());
      renderer.render(scene, camera);
      return;
    }

    const distance = Math.abs(targetY - state.carY);
    if (distance < 0.5) {
      state.animating = false;
      return;
    }
    state.fromY = state.carY;
    state.toY = targetY;
    state.duration = Math.min(1500, Math.max(780, 560 + distance * 1.7));
    state.startAt = performance.now();
    state.animating = true;
    state.settleAt = 0;
  }

  window.addEventListener("sthira:floor", (event) => {
    const floor = event.detail && event.detail.floor;
    if (!floor) return;
    if (!hasRevealed) {
      state.active = floor;
      return;
    }
    moveTo(floor);
  });

  if (window.ResizeObserver) {
    let pending = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(layout);
    });
    observer.observe(shaft);
  }
  window.addEventListener("resize", layout);

  if (reduceQuery.addEventListener) {
    reduceQuery.addEventListener("change", () => {
      if (reduceQuery.matches) {
        state.animating = false;
        state.settleAt = 0;
        const index = floors.indexOf(state.active);
        if (index >= 0) state.carY = floorYs[index];
        updateCar(0, performance.now());
      }
    });
  }

  function tick(now) {
    requestAnimationFrame(tick);
    if (mobileQuery.matches || document.hidden || !floorYs.length) {
      lastTime = now;
      return;
    }

    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    let offset = 0;

    if (state.animating && now >= state.startAt) {
      const t = Math.min(1, (now - state.startAt) / state.duration);
      const eased = t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const previousY = state.carY;
      const nextY = state.fromY + (state.toY - state.fromY) * eased;
      state.carY = nextY;

      if (nextY !== previousY) {
        floorYs.forEach((fy, index) => {
          if (previousY !== fy && (previousY - fy) * (nextY - fy) <= 0) {
            shelfGroups[index].pulse = 1;
          }
        });
        state.sheaveAngle += (nextY - previousY) / SHEAVE_R;
      }

      if (t >= 1) {
        state.animating = false;
        state.carY = state.toY;
        state.settleAt = now;
      }
    } else if (!state.animating && state.settleAt && !reduceQuery.matches) {
      const settle = (now - state.settleAt) / 300;
      if (settle < 1) {
        offset = Math.sin(settle * Math.PI * 2.4) * 2.4 * (1 - settle);
      } else {
        state.settleAt = 0;
      }
    }

    shelfGroups.forEach((shelf) => {
      if (shelf.pulse > 0) {
        shelf.pulse *= Math.exp(-dt * 5.5);
        if (shelf.pulse < 0.002) shelf.pulse = 0;
      }
    });

    updateCar(offset, now);
    renderer.render(scene, camera);
  }

  /* Start below the top floor on first load, then ride up once the loader opens. */
  layout();
  const pressed = buttons.find((button) => button.getAttribute("aria-pressed") === "true") || buttons[0];
  state.active = pressed.dataset.floor;
  const startIndex = Math.max(0, floors.indexOf(state.active));
  const startsBelow = !reduceQuery.matches && startIndex === 0 && floorYs.length > 1;

  if (startsBelow) {
    state.carY = floorYs[1];
    updateCar(0, performance.now());
    renderer.render(scene, camera);
  } else {
    state.carY = floorYs[startIndex] || 0;
    updateCar(0, performance.now());
    renderer.render(scene, camera);
  }

  function beginIntro() {
    if (introStarted) return;
    introStarted = true;
    hasRevealed = true;
    if (startsBelow) {
      introTimer = window.setTimeout(() => moveTo(state.active), 420);
    }
  }

  if (window.__sthiraRevealed) {
    beginIntro();
  } else {
    window.addEventListener("sthira:reveal", beginIntro, { once: true });
    window.setTimeout(beginIntro, 6000);
  }

  markReady();
  requestAnimationFrame(tick);
}
