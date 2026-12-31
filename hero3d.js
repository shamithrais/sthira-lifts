import * as THREE from "./vendor/three.module.min.js";

const PAPER = 0xe9f0f3;
const INK = 0x111c26;
const SHAFT = 0x0a3859;
const LAMP = 0xf0b135;
const RULE = 0xb5bfc6;

const frame = document.getElementById("hero-frame");
if (frame) init();

function markReady() {
  window.dispatchEvent(new CustomEvent("sthira:ready", { detail: { scene: "hero" } }));
}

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
    markReady();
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
    document.fonts.ready.then(() => {
      drawDisplay();
      drawCop();
    });
  }

  function woodGrainTexture() {
    const texture = canvasTexture(256, 1024, (ctx, w, h) => {
      const base = ctx.createLinearGradient(0, 0, w, 0);
      base.addColorStop(0, "#8a572b");
      base.addColorStop(0.5, "#ad7745");
      base.addColorStop(1, "#845227");
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 180; i += 1) {
        const x = Math.random() * w;
        const light = Math.random() > 0.48;
        ctx.strokeStyle = light
          ? "rgba(242, 200, 142," + (0.05 + Math.random() * 0.16).toFixed(3) + ")"
          : "rgba(56, 28, 10," + (0.05 + Math.random() * 0.15).toFixed(3) + ")";
        ctx.lineWidth = 0.6 + Math.random() * 2.4;
        ctx.beginPath();
        let px = x;
        let py = -12;
        ctx.moveTo(px, py);
        while (py < h + 12) {
          py += 40 + Math.random() * 90;
          px = x + Math.sin(py * 0.006 + i) * (2 + Math.random() * 5);
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    });
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  }

  function stoneTexture() {
    return canvasTexture(256, 512, (ctx, w, h) => {
      ctx.fillStyle = "#ded5c2";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i += 1) {
        const y = Math.random() * h;
        ctx.strokeStyle = Math.random() > 0.5
          ? "rgba(255, 250, 238, " + (0.1 + Math.random() * 0.22).toFixed(3) + ")"
          : "rgba(160, 142, 116, " + (0.05 + Math.random() * 0.12).toFixed(3) + ")";
        ctx.lineWidth = 1 + Math.random() * 5;
        ctx.beginPath();
        ctx.moveTo(-10, y);
        ctx.bezierCurveTo(w * 0.3, y + (Math.random() - 0.5) * 34, w * 0.7, y + (Math.random() - 0.5) * 34, w + 10, y + (Math.random() - 0.5) * 18);
        ctx.stroke();
      }
      for (let i = 0; i < 900; i += 1) {
        ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,252,244,0.14)" : "rgba(130,112,90,0.07)";
        ctx.fillRect(Math.random() * w, Math.random() * h, 1.2, 1.2);
      }
    });
  }

  function terrazzoTexture() {
    return canvasTexture(1024, 1024, (ctx, w, h) => {
      ctx.fillStyle = "#cfc6b2";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i += 1) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const rad = 120 + Math.random() * 220;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, rad);
        grad.addColorStop(0, Math.random() > 0.5 ? "rgba(243,237,223,0.22)" : "rgba(170,152,124,0.12)");
        grad.addColorStop(1, "rgba(170,152,124,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      const chipColours = ["#b88e5c", "#8c6a48", "#f0e9da", "#70787a", "#c9a26c", "#9c8a72", "#5d666b", "#e2c79b"];
      for (let i = 0; i < 1500; i += 1) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const r = 1.6 + Math.random() * 5.2;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.random() * Math.PI);
        ctx.globalAlpha = 0.45 + Math.random() * 0.45;
        ctx.fillStyle = chipColours[Math.floor(Math.random() * chipColours.length)];
        ctx.beginPath();
        ctx.moveTo(-r, -r * 0.5);
        ctx.lineTo(r * 0.7, -r * 0.8);
        ctx.lineTo(r, r * 0.4);
        ctx.lineTo(-r * 0.5, r * 0.9);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    });
  }

  const steelTex = brushedTexture(true, 1.0);
  steelTex.wrapS = steelTex.wrapT = THREE.RepeatWrapping;
  const portalTex = brushedTexture(true, 0.28);
  portalTex.wrapS = portalTex.wrapT = THREE.RepeatWrapping;
  const doorFaceTex = brushedTexture(true, 1.3);
  doorFaceTex.wrapS = doorFaceTex.wrapT = THREE.RepeatWrapping;
  const wallBrushTex = brushedTexture(true, 0.45);
  wallBrushTex.wrapS = wallBrushTex.wrapT = THREE.RepeatWrapping;

  /* Car operating panel, drawn crisp on a canvas */
  const copCanvas = document.createElement("canvas");
  copCanvas.width = 256;
  copCanvas.height = 832;
  const copCtx = copCanvas.getContext("2d");
  const copTex = new THREE.CanvasTexture(copCanvas);
  copTex.colorSpace = THREE.SRGBColorSpace;
  copTex.anisotropy = maxAniso;

  function roundedPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function drawCop() {
    const ctx = copCtx;
    const w = 256;
    const h = 832;
    ctx.clearRect(0, 0, w, h);

    const glass = ctx.createLinearGradient(0, 0, 0, h);
    glass.addColorStop(0, "#152838");
    glass.addColorStop(0.5, "#0c1823");
    glass.addColorStop(1, "#08121b");
    roundedPath(ctx, 3, 3, w - 6, h - 6, 26);
    ctx.fillStyle = glass;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#c8963f";
    ctx.stroke();

    roundedPath(ctx, 15, 15, w - 30, h - 30, 18);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(233,240,243,0.16)";
    ctx.stroke();

    roundedPath(ctx, 34, 32, w - 68, 88, 14);
    ctx.fillStyle = "#050c13";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(240,177,53,0.5)";
    ctx.stroke();
    ctx.fillStyle = "#f0b135";
    ctx.beginPath();
    ctx.moveTo(84, 62);
    ctx.lineTo(106, 96);
    ctx.lineTo(62, 96);
    ctx.closePath();
    ctx.fill();
    ctx.font = '600 54px "Technor", "Public Sans", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("4", 152, 79);

    const paper = "rgba(233,240,243,0.92)";

    function plainButton(cx, cy, draw) {
      ctx.beginPath();
      ctx.arc(cx, cy, 36, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(233,240,243,0.06)";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(233,240,243,0.78)";
      ctx.stroke();
      draw();
    }

    function litButton(cx, cy, text) {
      ctx.beginPath();
      ctx.arc(cx, cy, 37, 0, Math.PI * 2);
      ctx.fillStyle = "#f0b135";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(240,177,53,0.32)";
      ctx.beginPath();
      ctx.arc(cx, cy, 45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#111c26";
      ctx.font = '600 38px "Technor", "Public Sans", Arial, sans-serif';
      ctx.fillText(text, cx, cy + 1);
    }

    function digitButton(cx, cy, text) {
      plainButton(cx, cy, () => {
        ctx.fillStyle = paper;
        ctx.font = '600 36px "Technor", "Public Sans", Arial, sans-serif';
        ctx.fillText(text, cx, cy + 1);
      });
    }

    function arrowButton(cx, cy, outward) {
      plainButton(cx, cy, () => {
        ctx.fillStyle = paper;
        [-1, 1].forEach((dir) => {
          const bx = cx + dir * 15;
          ctx.beginPath();
          if (outward) {
            ctx.moveTo(bx + dir * 11, cy);
            ctx.lineTo(bx - dir * 5, cy - 10);
            ctx.lineTo(bx - dir * 5, cy + 10);
          } else {
            ctx.moveTo(bx - dir * 11, cy);
            ctx.lineTo(bx + dir * 5, cy - 10);
            ctx.lineTo(bx + dir * 5, cy + 10);
          }
          ctx.closePath();
          ctx.fill();
        });
      });
    }

    function bellButton(cx, cy) {
      plainButton(cx, cy, () => {
        ctx.fillStyle = paper;
        ctx.beginPath();
        ctx.arc(cx, cy - 2, 12, Math.PI, 0);
        ctx.lineTo(cx + 15, cy + 8);
        ctx.lineTo(cx - 15, cy + 8);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy + 14, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    litButton(78, 206, "4");
    digitButton(178, 206, "3");
    digitButton(78, 314, "2");
    digitButton(178, 314, "1");
    digitButton(78, 422, "G");
    arrowButton(178, 422, true);
    arrowButton(78, 530, false);
    bellButton(178, 530);

    ctx.fillStyle = "rgba(240,177,53,0.55)";
    ctx.fillRect(70, 618, w - 140, 2);
    ctx.fillStyle = "rgba(233,240,243,0.55)";
    ctx.font = '600 15px "Public Sans", Arial, sans-serif';
    ctx.letterSpacing = "4px";
    ctx.fillText("STHIRA LIFTS", w / 2 + 2, 656);
    ctx.letterSpacing = "0px";

    copTex.needsUpdate = true;
  }
  drawCop();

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
  const cabinSideMat = std({
    map: wallBrushTex,
    color: new THREE.Color(SHAFT).lerp(new THREE.Color(PAPER), 0.24),
    metalness: 0.3,
    roughness: 0.36,
    envMapIntensity: 0.7
  });
  const ceilingMat = std({ color: 0xf1e9da, metalness: 0.05, roughness: 0.6, envMapIntensity: 0.35 });
  const stoneMat = std({ map: stoneTexture(), roughness: 0.66, metalness: 0.02, envMapIntensity: 0.3 });
  const woodMat = std({ map: woodGrainTexture(), roughness: 0.46, metalness: 0.05, envMapIntensity: 0.5 });
  const woodBackMat = std({ color: 0x2a1b10, roughness: 0.64, metalness: 0.08, envMapIntensity: 0.4 });
  const brassMat = std({ color: 0xd9a13f, metalness: 0.9, roughness: 0.28, envMapIntensity: 1.25 });
  const floorMat = std({ map: floorTexture(), roughness: 0.34, metalness: 0.1, envMapIntensity: 0.7 });
  const cabinFloorMat = std({ map: terrazzoTexture(), roughness: 0.3, metalness: 0.05, envMapIntensity: 0.6 });
  const trimMat = std({ color: RULE, metalness: 0.5, roughness: 0.5, envMapIntensity: 0.6 });
  const matMat = std({ color: 0x141d26, metalness: 0.0, roughness: 0.94, envMapIntensity: 0.15 });

  const seamMat = std({ color: LAMP, emissive: LAMP, emissiveIntensity: 2.6, roughness: 0.4, metalness: 0.1 });
  const headerLightMat = std({ color: LAMP, emissive: LAMP, emissiveIntensity: 2.0, roughness: 0.4, metalness: 0.1 });
  const cabinLampMat = std({ color: LAMP, emissive: LAMP, emissiveIntensity: 3.0, roughness: 0.4, metalness: 0.1 });
  const sconceMat = std({ color: LAMP, emissive: LAMP, emissiveIntensity: 1.8, roughness: 0.4, metalness: 0.1 });
  const litButtonMat = std({ color: LAMP, emissive: LAMP, emissiveIntensity: 2.4, roughness: 0.4, metalness: 0.1 });
  const dimButtonMat = std({ color: RULE, metalness: 0.55, roughness: 0.38, envMapIntensity: 0.9 });
  const displayMat = new THREE.MeshBasicMaterial({ map: displayTex, toneMapped: false });
  const copMat = new THREE.MeshBasicMaterial({ map: copTex, toneMapped: false });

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

  // Car shell: navy lacquered side walls, warm ceiling
  [-0.95, 0.95].forEach((x) => {
    const side = box(0.04, 2.56, 2.0, cabinSideMat, x, 1.3, -1.1);
    side.receiveShadow = true;
    scene.add(side);
    scene.add(box(0.032, 2.56, 0.05, brightSteel, x * 0.977, 1.3, -0.12));
  });
  scene.add(box(1.9, 0.05, 2.0, ceilingMat, 0, 2.605, -1.1));

  // Back wall: dark timber backing with warm stone flanks
  scene.add(box(1.86, 2.56, 0.04, woodBackMat, 0, 1.3, -2.085));
  [-0.735, 0.735].forEach((x) => {
    const flank = box(0.39, 2.56, 0.032, stoneMat, x, 1.3, -2.066);
    flank.receiveShadow = true;
    scene.add(flank);
  });

  // Fluted walnut feature wall, framed in brass
  const fluteGeo = new THREE.CylinderGeometry(0.0335, 0.0335, 2.34, 18);
  for (let i = -7; i <= 7; i += 1) {
    const reed = new THREE.Mesh(fluteGeo, woodMat);
    reed.position.set(i * 0.0692, 1.3, -2.045);
    scene.add(reed);
  }
  [-0.546, 0.546].forEach((x) => {
    scene.add(box(0.018, 2.38, 0.05, brassMat, x, 1.3, -2.042));
  });
  scene.add(box(1.11, 0.026, 0.05, brassMat, 0, 2.475, -2.042));
  scene.add(box(1.11, 0.12, 0.05, woodBackMat, 0, 0.07, -2.04));

  // Warm cove light above the feature wall
  scene.add(box(1.06, 0.026, 0.03, cabinLampMat, 0, 2.508, -2.03));

  // Left flank: slim amber wall light
  scene.add(box(0.07, 1.36, 0.03, darkMetal, -0.735, 1.42, -2.044));
  scene.add(box(0.026, 1.26, 0.016, cabinLampMat, -0.735, 1.42, -2.026));
  scene.add(box(0.1, 0.022, 0.036, brassMat, -0.735, 2.112, -2.04));
  scene.add(box(0.1, 0.022, 0.036, brassMat, -0.735, 0.728, -2.04));

  // Right flank: car operating panel
  scene.add(box(0.206, 0.656, 0.018, darkMetal, 0.735, 1.38, -2.05));
  const cop = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.65), copMat);
  cop.position.set(0.735, 1.38, -2.04);
  scene.add(cop);

  // Cabin floor: terrazzo with a brass inlay border
  const cabinFloor = box(1.88, 0.04, 2.0, cabinFloorMat, 0, 0.02, -1.03);
  cabinFloor.receiveShadow = true;
  scene.add(cabinFloor);
  [-0.86, 0.86].forEach((x) => {
    scene.add(box(0.012, 0.005, 1.8, brassMat, x, 0.0425, -1.045));
  });
  [-0.13, -1.96].forEach((z) => {
    scene.add(box(1.732, 0.005, 0.012, brassMat, 0, 0.0425, z));
  });

  // Entry mat with a thin brass trim
  const entryMat = box(1.06, 0.014, 0.7, matMat, 0, 0.047, -0.56);
  entryMat.receiveShadow = true;
  scene.add(entryMat);
  [-0.538, 0.538].forEach((x) => {
    scene.add(box(0.012, 0.009, 0.724, brassMat, x, 0.0455, -0.56));
  });
  [-0.198, -0.922].forEach((z) => {
    scene.add(box(1.088, 0.009, 0.012, brassMat, 0, 0.0455, z));
  });

  // Skirting
  scene.add(box(1.86, 0.06, 0.02, darkMetal, 0, 0.08, -2.062));
  [-0.926, 0.926].forEach((x) => {
    scene.add(box(0.016, 0.06, 1.92, darkMetal, x, 0.08, -1.04));
  });

  // Brushed steel handrails on both side walls
  const railGeo = new THREE.CylinderGeometry(0.024, 0.024, 1.26, 24);
  const armGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.085, 16);
  const roseGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.012, 24);
  [-1, 1].forEach((side) => {
    const rail = new THREE.Mesh(railGeo, brightSteel);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(side * 0.856, 1.02, -1.12);
    scene.add(rail);
    [-0.6, -1.64].forEach((z) => {
      const arm = new THREE.Mesh(armGeo, brightSteel);
      arm.rotation.z = Math.PI / 2;
      arm.position.set(side * 0.886, 1.02, z);
      scene.add(arm);
      const rose = new THREE.Mesh(roseGeo, brassMat);
      rose.rotation.z = Math.PI / 2;
      rose.position.set(side * 0.924, 1.02, z);
      scene.add(rose);
    });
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

  const cabinWarm = new THREE.PointLight(0xffd9aa, 0, 6.2, 2);
  cabinWarm.position.set(0, 2.1, -0.95);
  scene.add(cabinWarm);

  const cabinAccent = new THREE.PointLight(0xffc66f, 0, 2.8, 2);
  cabinAccent.position.set(0, 1.62, -1.5);
  scene.add(cabinAccent);

  const cabinSoft = new THREE.PointLight(0xfff0dc, 0, 5.0, 2);
  cabinSoft.position.set(0, 2.32, -0.35);
  scene.add(cabinSoft);

  const cabinWash = new THREE.SpotLight(0xffe4c0, 0, 6.5, 1.0, 0.9, 1.4);
  cabinWash.position.set(0.1, 2.52, -0.3);
  cabinWash.target.position.set(0, 0.1, -1.15);
  scene.add(cabinWash, cabinWash.target);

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
    startAt: Infinity,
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
    cabinLampMat.emissiveIntensity = 0.6 + 2.6 * open;
    cabinWarm.intensity = 4.8 * open;
    cabinAccent.intensity = 2.0 * open;
    cabinSoft.intensity = 1.9 * open;
    cabinWash.intensity = 10.5 * open;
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
  updateScene(reduceQuery.matches ? 1 : 0, performance.now());
  renderer.render(scene, camera);
  frame.classList.add("has-hero3d");

  let revealed = false;
  function beginReveal() {
    if (revealed) return;
    revealed = true;
    state.startAt = performance.now() + 140;
  }
  if (window.__sthiraRevealed) {
    beginReveal();
  } else {
    window.addEventListener("sthira:reveal", beginReveal, { once: true });
    window.setTimeout(beginReveal, 6000);
  }
  markReady();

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
