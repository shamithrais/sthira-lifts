import * as THREE from "./sthira-lifts/vendor/three.module.min.js";

const PAPER = 0xe9f0f3;
const INK = 0x111c26;
const SHAFT = 0x0a3859;
const LAMP = 0xf0b135;
const RULE = 0xb5bfc6;

const frame = document.getElementById("hero-frame");
if (frame) init();

function init() {
  const canvas = document.createElement("canvas");
  canvas.className = "hero-canvas";
  canvas.setAttribute("aria-hidden", "true");

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance"
    });
  } catch (error) {
    return;
  }

  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const isPhone = () => window.matchMedia("(max-width: 720px)").matches;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isPhone() ? 1.75 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SHAFT);

  const camera = new THREE.PerspectiveCamera(32, 0.7, 0.1, 40);
  const CAM_Y = 1.9;
  const LOOK_Y = 1.36;
  const FIT_W = 3.55;
  let baseZ = 9;
  let camY = CAM_Y;
  let lookY = LOOK_Y;

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  /* ---------- Procedural textures, all built from theme colours ---------- */

  function canvasTexture(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    draw(ctx, w, h);
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = maxAniso;
    return texture;
  }

  function brushedTexture(vertical, strength) {
    return canvasTexture(512, 512, (ctx, w, h) => {
      ctx.fillStyle = "#c6d1d8";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1500; i += 1) {
        const lane = Math.random() * (vertical ? w : h);
        const start = Math.random() * (vertical ? h : w);
        const len = 180 + Math.random() * 520;
        const light = Math.random() > 0.5;
        ctx.strokeStyle = light
          ? "rgba(233,240,243," + (0.015 + Math.random() * 0.06 * strength).toFixed(3) + ")"
          : "rgba(17,28,38," + (0.01 + Math.random() * 0.04 * strength).toFixed(3) + ")";
        ctx.lineWidth = 0.4 + Math.random() * 0.9;
        ctx.beginPath();
        if (vertical) {
          ctx.moveTo(lane, start);
          ctx.lineTo(lane + (Math.random() - 0.5) * 0.8, start + len);
        } else {
          ctx.moveTo(start, lane);
          ctx.lineTo(start + len, lane + (Math.random() - 0.5) * 0.8);
        }
        ctx.stroke();
      }
    });
  }

  function floorTexture() {
    const texture = canvasTexture(1024, 1024, (ctx, w, h) => {
      const cols = 3;
      const rows = 3;
      const tw = w / cols;
      const th = h / rows;
      ctx.fillStyle = "#8b9ba6";
      ctx.fillRect(0, 0, w, h);
      const tones = ["#dfe7ea", "#d7e1e6", "#dce5e9", "#d3dee4", "#e1e9ec"];
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const x = c * tw;
          const y = r * th;
          ctx.fillStyle = tones[(r * cols + c * 2) % tones.length];
          ctx.fillRect(x + 5, y + 5, tw - 10, th - 10);
          for (let i = 0; i < 26; i += 1) {
            const px = x + 14 + Math.random() * (tw - 28);
            const py = y + 14 + Math.random() * (th - 28);
            const rad = 14 + Math.random() * 58;
            const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
            const light = Math.random() > 0.5;
            grad.addColorStop(0, light ? "rgba(233,240,243,0.12)" : "rgba(17,28,38,0.06)");
            grad.addColorStop(1, "rgba(17,28,38,0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(px, py, rad, 0, Math.PI * 2);
            ctx.fill();
          }
          for (let i = 0; i < 180; i += 1) {
            ctx.fillStyle = Math.random() > 0.5
              ? "rgba(233,240,243,0.2)"
              : "rgba(17,28,38,0.1)";
            ctx.fillRect(
              x + 8 + Math.random() * (tw - 16),
              y + 8 + Math.random() * (th - 16),
              1 + Math.random() * 1.8,
              1 + Math.random() * 1.8
            );
          }
        }
      }
    });
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2.4, 2.4);
    return texture;
  }

  const displayCanvas = document.createElement("canvas");
  displayCanvas.width = 512;
  displayCanvas.height = 192;
  const displayCtx = displayCanvas.getContext("2d");
  const displayTex = new THREE.CanvasTexture(displayCanvas);
  displayTex.colorSpace = THREE.SRGBColorSpace;
  displayTex.anisotropy = maxAniso;

  function drawDisplay() {
    displayCtx.fillStyle = "#0d1821";
    displayCtx.fillRect(0, 0, 512, 192);
    displayCtx.fillStyle = "rgba(240,177,53,0.07)";
    for (let y = 10; y < 192; y += 8) {
      displayCtx.fillRect(0, y, 512, 1);
    }
    displayCtx.fillStyle = "#f0b135";
    displayCtx.font = '600 122px "Technor", "Public Sans", Arial, sans-serif';
    displayCtx.textAlign = "center";
    displayCtx.textBaseline = "middle";
    displayCtx.fillText("04", 256, 98);
    displayCtx.fillRect(26, 22, 54, 7);
    displayCtx.fillRect(432, 22, 54, 7);
    displayTex.needsUpdate = true;
  }
  drawDisplay();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(drawDisplay);
  }

  const steelTex = brushedTexture(true, 1.0);
  steelTex.wrapS = steelTex.wrapT = THREE.RepeatWrapping;
  const portalTex = brushedTexture(true, 0.28);
  portalTex.wrapS = portalTex.wrapT = THREE.RepeatWrapping;
  const doorFaceTex = brushedTexture(true, 1.3);
  doorFaceTex.wrapS = doorFaceTex.wrapT = THREE.RepeatWrapping;
  const panelTex = brushedTexture(false, 0.6);
  panelTex.wrapS = panelTex.wrapT = THREE.RepeatWrapping;
  const wallBrushTex = brushedTexture(true, 0.45);
  wallBrushTex.wrapS = wallBrushTex.wrapT = THREE.RepeatWrapping;

  /* ---------- Reflection environment for polished steel ---------- */

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(SHAFT);
  const addEnvPanel = (color, mult, w, h, pos, rot) => {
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
  addEnvPanel(PAPER, 3.2, 3.4, 2.4, [-3.2, 2.2, 3.2], [0, Math.PI / 3, 0]);
  addEnvPanel(PAPER, 1.7, 1.4, 4.4, [3.4, 1.5, 1.6], [0, -Math.PI / 2.4, 0]);
  addEnvPanel(LAMP, 2.6, 1.5, 0.6, [0.5, 3.8, 0.8], [Math.PI / 2, 0, 0]);
  addEnvPanel(LAMP, 1.9, 0.9, 2.4, [2.6, 0.6, -0.8], [0, -Math.PI / 2, 0]);
  addEnvPanel(RULE, 1.0, 0.5, 4, [0, 0, 4.2], [0, Math.PI, 0]);
  addEnvPanel(INK, 0.65, 8, 8, [0, -2.4, 0], [-Math.PI / 2, 0, 0]);
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.95;
  pmrem.dispose();
  envScene.traverse((object) => {
    if (object.isMesh) {
      object.geometry.dispose();
      object.material.dispose();
    }
  });

  /* ---------- Lights ---------- */

  const hemi = new THREE.HemisphereLight(PAPER, SHAFT, 0.72);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(PAPER, 2.4);
  key.position.set(-2.8, 4.4, 4.4);
  key.target.position.set(0, 1.2, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -3.2;
  key.shadow.camera.right = 3.2;
  key.shadow.camera.top = 4.6;
  key.shadow.camera.bottom = -1.8;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 14;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);

  const fill = new THREE.DirectionalLight(RULE, 0.9);
  fill.position.set(3.4, 2.0, 3.4);
  scene.add(fill);

  const spill = new THREE.SpotLight(LAMP, 22, 9, 0.62, 0.9, 1.8);
  spill.position.set(0, 3.9, 2.9);
  spill.target.position.set(0, 0.05, 0.95);
  scene.add(spill, spill.target);

  /* ---------- Materials ---------- */

  const std = (options) => new THREE.MeshStandardMaterial(options);

  const doorMat = std({ map: steelTex, metalness: 0.88, roughness: 0.27, envMapIntensity: 1.25 });
  const doorFaceMat = std({ map: doorFaceTex, metalness: 0.9, roughness: 0.22, envMapIntensity: 1.35 });
  const portalMat = std({ map: portalTex, metalness: 0.82, roughness: 0.3, envMapIntensity: 1.1 });
  const brightSteel = std({ color: PAPER, metalness: 0.92, roughness: 0.2, envMapIntensity: 1.35 });
  const railSteel = std({ color: RULE, metalness: 0.85, roughness: 0.3, envMapIntensity: 1.05 });
  const darkMetal = std({ color: INK, metalness: 0.6, roughness: 0.42, envMapIntensity: 0.75 });
  const wallMat = std({ color: SHAFT, map: wallBrushTex, metalness: 0.28, roughness: 0.48, envMapIntensity: 0.55 });
  const cabinSideMat = std({ map: wallBrushTex, color: INK, metalness: 0.55, roughness: 0.4, envMapIntensity: 0.75 });
  const backMat = std({ map: panelTex, color: RULE, metalness: 0.76, roughness: 0.38, envMapIntensity: 0.8 });
  const floorMat = std({ map: floorTexture(), roughness: 0.34, metalness: 0.1, envMapIntensity: 0.7 });
  const cabinFloorMat = std({ color: SHAFT, metalness: 0.42, roughness: 0.28, envMapIntensity: 0.85 });
  const trimMat = std({ color: RULE, metalness: 0.5, roughness: 0.5, envMapIntensity: 0.6 });
  const flutedBlue = "#" + new THREE.Color(SHAFT).lerp(new THREE.Color(RULE), 0.3).getHexString();
  const reedMat = std({ map: panelTex, color: flutedBlue, metalness: 0.55, roughness: 0.42, envMapIntensity: 0.55 });
  const matMat = std({ color: INK, metalness: 0.0, roughness: 0.96, envMapIntensity: 0.2 });

  const seamMat = std({ color: LAMP, emissive: LAMP, emissiveIntensity: 2.6, roughness: 0.4, metalness: 0.1 });
  const headerLightMat = std({ color: LAMP, emissive: LAMP, emissiveIntensity: 2.0, roughness: 0.4, metalness: 0.1 });
  const cabinLampMat = std({ color: LAMP, emissive: LAMP, emissiveIntensity: 3.0, roughness: 0.4, metalness: 0.1 });
  const sconceMat = std({ color: LAMP, emissive: LAMP, emissiveIntensity: 1.8, roughness: 0.4, metalness: 0.1 });
  const litButtonMat = std({ color: LAMP, emissive: LAMP, emissiveIntensity: 2.4, roughness: 0.4, metalness: 0.1 });
  const dimButtonMat = std({ color: RULE, metalness: 0.55, roughness: 0.38, envMapIntensity: 0.9 });
  const displayMat = new THREE.MeshBasicMaterial({ map: displayTex, toneMapped: false });

  function box(w, h, d, mat, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    return mesh;
  }

  /* ---------- Lobby floor and walls ---------- */

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 2.4);
  floor.receiveShadow = true;
  scene.add(floor);

  function wallPlane(w, h, x, y, mat) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat || wallMat);
    mesh.position.set(x, y, 0.06);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }
  wallPlane(3.2, 6.4, -2.55, 3.0);
  wallPlane(3.2, 6.4, 2.55, 3.0);
  wallPlane(1.9, 3.8, 0, 4.5);

  /* Wall panel grooves and baseboards */
  scene.add(box(0.016, 5.6, 0.018, trimMat, -1.68, 2.9, 0.07));
  scene.add(box(0.016, 5.6, 0.018, trimMat, 1.68, 2.9, 0.07));
  scene.add(box(3.37, 0.014, 0.018, trimMat, 0, 3.52, 0.07));
  scene.add(box(2.0, 0.12, 0.028, darkMetal, -2.19, 0.06, 0.078));
  scene.add(box(2.0, 0.12, 0.028, darkMetal, 2.19, 0.06, 0.078));

  /* ---------- Portal frame ---------- */

  [-1, 1].forEach((side) => {
    const jamb = box(0.2, 2.86, 0.28, portalMat, side * 1.05, 1.43, 0.03);
    jamb.castShadow = true;
    jamb.receiveShadow = true;
    scene.add(jamb);

    const jambEdge = box(0.03, 2.86, 0.045, brightSteel, side * 1.145, 1.43, 0.155);
    scene.add(jambEdge);

    const gasket = box(0.034, 2.6, 0.18, darkMetal, side * 0.962, 1.3, 0.0);
    scene.add(gasket);
  });

  const header = box(2.5, 0.34, 0.28, portalMat, 0, 2.77, 0.03);
  header.castShadow = true;
  header.receiveShadow = true;
  scene.add(header);
  scene.add(box(2.58, 0.05, 0.31, darkMetal, 0, 2.965, 0.03));
  scene.add(box(2.3, 0.032, 0.18, darkMetal, 0, 2.6, 0.0));
  scene.add(box(0.56, 0.2, 0.035, darkMetal, 0, 2.78, 0.16));

  const display = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.165), displayMat);
  display.position.set(0, 2.78, 0.18);
  scene.add(display);

  scene.add(box(1.72, 0.018, 0.05, headerLightMat, 0, 2.592, 0.16));

  const sill = box(2.02, 0.018, 0.28, brightSteel, 0, 0.009, 0.14);
  sill.receiveShadow = true;
  scene.add(sill);

  /* ---------- Sliding doors ---------- */

  const doorL = new THREE.Group();
  const doorR = new THREE.Group();
  scene.add(doorL, doorR);

  function buildDoor(group, side) {
    const panel = box(0.95, 2.58, 0.05, doorMat, 0, 0, 0);
    panel.castShadow = true;
    panel.receiveShadow = true;
    group.add(panel);

    group.add(box(0.82, 2.38, 0.006, darkMetal, 0, 0, 0.028));

    const inset = box(0.795, 2.355, 0.012, doorFaceMat, 0, 0, 0.032);
    inset.receiveShadow = true;
    group.add(inset);

    group.add(box(0.95, 0.1, 0.056, darkMetal, 0, -1.24, 0));
    group.add(box(0.82, 0.012, 0.012, seamMat, 0, -1.185, 0.032));
    group.add(box(0.012, 2.44, 0.014, seamMat, side < 0 ? 0.47 : -0.47, 0.02, 0.033));
  }
  buildDoor(doorL, -1);
  buildDoor(doorR, 1);

  /* ---------- Lift car interior ---------- */

  [-0.635, 0, 0.635].forEach((x) => {
    const panel = box(0.63, 2.56, 0.04, backMat, x, 1.3, -2.08);
    panel.receiveShadow = true;
    scene.add(panel);
  });
  scene.add(box(0.014, 2.56, 0.02, darkMetal, -0.318, 1.3, -2.055));
  scene.add(box(0.014, 2.56, 0.02, darkMetal, 0.318, 1.3, -2.055));

  [-0.95, 0.95].forEach((x) => {
    const side = box(0.04, 2.56, 2.0, cabinSideMat, x, 1.3, -1.1);
    side.receiveShadow = true;
    scene.add(side);
    scene.add(box(0.032, 2.56, 0.05, brightSteel, x * 0.977, 1.3, -0.12));
  });

  scene.add(box(1.9, 0.05, 2.0, cabinSideMat, 0, 2.605, -1.1));

  const cabinFloor = box(1.88, 0.04, 2.0, cabinFloorMat, 0, 0.02, -1.03);
  cabinFloor.receiveShadow = true;
  scene.add(cabinFloor);

  /* Warm cove lighting inside the car */
  scene.add(box(1.56, 0.055, 0.045, cabinLampMat, 0, 2.48, -2.03));

  /* Steel skirting */
  scene.add(box(1.86, 0.07, 0.03, railSteel, 0, 0.085, -2.025));

  /* Fluted feature wall across the back of the car */
  const fluted = box(1.04, 2.3, 0.026, reedMat, 0, 1.285, -2.05);
  fluted.receiveShadow = true;
  scene.add(fluted);
  for (let i = -5; i <= 5; i += 1) {
    const rib = box(0.034, 2.24, 0.04, reedMat, i * 0.09, 1.285, -2.02);
    rib.castShadow = true;
    rib.receiveShadow = true;
    scene.add(rib);
  }
  scene.add(box(1.1, 0.024, 0.04, brightSteel, 0, 2.43, -2.025));

  /* Vertical lamp on the left of the back wall */
  scene.add(box(0.085, 1.34, 0.034, darkMetal, -0.735, 1.42, -2.035));
  scene.add(box(0.03, 1.22, 0.026, cabinLampMat, -0.735, 1.42, -2.012));

  /* Floor mat */
  scene.add(box(1.28, 0.012, 0.82, railSteel, 0, 0.046, -1.02));
  const cabinMat = box(1.22, 0.016, 0.76, matMat, 0, 0.054, -1.02);
  cabinMat.receiveShadow = true;
  scene.add(cabinMat);

  /* Handrail */
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.12, 20), brightSteel);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(-0.14, 1.02, -1.965);
  rail.castShadow = true;
  scene.add(rail);
  [-0.64, 0.36].forEach((x) => {
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.038, 0.075, 16), darkMetal);
    mount.rotation.x = Math.PI / 2;
    mount.position.set(x, 1.02, -1.995);
    scene.add(mount);
  });

  /* Cabin control panel */
  const panelX = 0.72;
  scene.add(box(0.24, 1.02, 0.032, railSteel, panelX, 1.32, -2.035));
  scene.add(box(0.18, 0.92, 0.024, darkMetal, panelX, 1.32, -2.011));
  const miniDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.135, 0.065), displayMat);
  miniDisplay.position.set(panelX, 1.675, -1.996);
  scene.add(miniDisplay);
  const buttonGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.022, 24);
  const ringGeo = new THREE.TorusGeometry(0.035, 0.006, 8, 24);
  [1.065, 1.155, 1.245, 1.335, 1.425].forEach((y, index) => {
    const button = new THREE.Mesh(buttonGeo, index === 4 ? litButtonMat : dimButtonMat);
    button.rotation.x = Math.PI / 2;
    button.position.set(panelX, y, -1.998);
    scene.add(button);
    const ring = new THREE.Mesh(ringGeo, brightSteel);
    ring.position.set(panelX, y, -1.99);
    scene.add(ring);
  });

  /* ---------- Exterior details ---------- */

  const callPlate = box(0.17, 0.34, 0.022, darkMetal, 1.46, 1.3, 0.075);
  scene.add(callPlate);
  const callGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.018, 28);
  const callUp = new THREE.Mesh(callGeo, litButtonMat);
  callUp.rotation.x = Math.PI / 2;
  callUp.position.set(1.46, 1.385, 0.096);
  scene.add(callUp);
  const callDown = new THREE.Mesh(callGeo, dimButtonMat);
  callDown.rotation.x = Math.PI / 2;
  callDown.position.set(1.46, 1.24, 0.096);
  scene.add(callDown);

  scene.add(box(0.03, 0.58, 0.025, sconceMat, -1.46, 2.08, 0.08));
  scene.add(box(0.09, 0.03, 0.04, darkMetal, -1.46, 2.385, 0.08));
  scene.add(box(0.09, 0.03, 0.04, darkMetal, -1.46, 1.775, 0.08));

  /* ---------- Interior and doorway lights ---------- */

  const cabinWarm = new THREE.PointLight(LAMP, 0.5, 5.8, 2);
  cabinWarm.position.set(-0.2, 2.1, -1.15);
  scene.add(cabinWarm);

  const cabinAccent = new THREE.PointLight(LAMP, 0, 3.0, 2);
  cabinAccent.position.set(-0.55, 1.45, -1.45);
  scene.add(cabinAccent);

  const cabinSoft = new THREE.PointLight(PAPER, 0.2, 4.8, 2);
  cabinSoft.position.set(0, 2.3, -0.3);
  scene.add(cabinSoft);

  const doorSpill = new THREE.PointLight(LAMP, 0.3, 3.6, 2);
  doorSpill.position.set(0, 2.42, 0.5);
  scene.add(doorSpill);

  const sconceGlow = new THREE.PointLight(LAMP, 1.7, 2.8, 2);
  sconceGlow.position.set(-1.46, 2.08, 0.45);
  scene.add(sconceGlow);

  /* ---------- Animation state ---------- */

  const state = {
    pointerX: 0,
    pointerY: 0,
    targetX: 0,
    targetY: 0,
    startAt: 0,
    duration: 1750,
    dirty: true
  };

  function updateScene(open, now) {
    const slide = open * 0.99;
    doorL.position.set(-0.475 - slide, 1.305, 0.012 - open * 0.125);
    doorR.position.set(0.475 + slide, 1.305, 0.012 - open * 0.125);

    const pulse = reduceQuery.matches ? 0 : Math.sin(now * 0.006) * 0.22 * (1 - open);
    seamMat.emissiveIntensity = 0.35 + 2.6 * (1 - open) + pulse;
    headerLightMat.emissiveIntensity = 1.2 + 1.5 * open;
    cabinLampMat.emissiveIntensity = 0.5 + 1.7 * open;
    cabinWarm.intensity = 0.4 + 3.1 * open;
    cabinAccent.intensity = 0.5 * open;
    cabinSoft.intensity = 0.15 + 0.9 * open;
    doorSpill.intensity = 0.3 + 1.4 * open;
    spill.intensity = 15 + 9 * open;
  }

  /* ---------- Controls, resize, loop ---------- */

  if (finePointer.matches) {
    frame.addEventListener("pointermove", (event) => {
      if (reduceQuery.matches) return;
      const rect = frame.getBoundingClientRect();
      state.targetX = (event.clientX - rect.left) / rect.width - 0.5;
      state.targetY = (event.clientY - rect.top) / rect.height - 0.5;
    });
    frame.addEventListener("pointerleave", () => {
      state.targetX = 0;
      state.targetY = 0;
    });
  }

  function resize() {
    const rect = frame.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w < 10 || h < 10) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isPhone() ? 1.75 : 2));
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    const phone = isPhone();
    camY = phone ? 2.0 : CAM_Y;
    lookY = phone ? 1.6 : LOOK_Y;
    baseZ = ((phone ? 3.9 : FIT_W) / 2) / (Math.tan(THREE.MathUtils.degToRad(16)) * aspect);
    camera.position.set(state.pointerX * 0.32, camY - state.pointerY * 0.16, baseZ);
    camera.lookAt(0, lookY, 0);
    camera.updateProjectionMatrix();
    state.dirty = true;
  }

  if (window.ResizeObserver) {
    let pending = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(resize);
    });
    observer.observe(frame);
  }
  window.addEventListener("resize", resize);

  if (reduceQuery.addEventListener) {
    reduceQuery.addEventListener("change", () => {
      state.pointerX = 0;
      state.pointerY = 0;
      state.targetX = 0;
      state.targetY = 0;
      state.dirty = true;
    });
  }

  let visible = true;
  if ("IntersectionObserver" in window) {
    const watcher = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
    }, { threshold: 0.01 });
    watcher.observe(frame);
  }

  frame.appendChild(canvas);
  resize();
  state.startAt = performance.now() + 450;
  updateScene(reduceQuery.matches ? 1 : 0, performance.now());
  renderer.render(scene, camera);
  frame.classList.add("has-hero3d");

  let last = performance.now();

  function tick(now) {
    requestAnimationFrame(tick);
    if (!visible || document.hidden) {
      last = now;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.0001, (now - last) / 1000));
    last = now;
    const reduced = reduceQuery.matches;

    if (reduced && !state.dirty) {
      return;
    }

    let open = 1;
    if (!reduced) {
      const t = Math.min(1, Math.max(0, (now - state.startAt) / state.duration));
      open = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const ease = Math.min(1, dt * 6);
      state.pointerX += (state.targetX - state.pointerX) * ease;
      state.pointerY += (state.targetY - state.pointerY) * ease;
    } else {
      state.pointerX = 0;
      state.pointerY = 0;
    }

    camera.position.set(state.pointerX * 0.32, camY - state.pointerY * 0.16, baseZ);
    camera.lookAt(0, lookY, 0);

    updateScene(open, now);
    renderer.render(scene, camera);
    state.dirty = false;
  }

  requestAnimationFrame(tick);
}
