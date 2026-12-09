
(() => {
  "use strict";

  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");

  const loader = document.getElementById("loader");
  const progressBar = document.getElementById("progress");
  const percent = document.getElementById("percent");
  const message = document.getElementById("message");

  const CFG = {
    fps: 30,
    particles: 2800,
    snow: 85,
    skyStars: 150,
    meteorInterval: 1.2
  };

  let W = 0;
  let H = 0;
  let dpr = 1;

  let phase = "loading";
  let phaseTime = 0;
  let lastFrame = 0;
  let rotation = 0;
  let lastMeteor = 0;

  const tree = [];
  const snow = [];
  const sky = [];
  const meteors = [];
  const sparkles = [];

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const ease = t => t * t * (3 - 2 * t);

  // Canvas setup
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    W = window.innerWidth;
    H = window.innerHeight;

    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", resize);
  resize();

  // =================================
  // TREE PARTICLES
  // =================================

  for (let i = 0; i < CFG.particles; i++) {

    const y = Math.random() * 3.7;
    const angle = rand(0, Math.PI * 2);

    // Tree radius expands downward
    const radius = (0.08 + y * 0.34) * Math.sqrt(Math.random());

    tree.push({
      x: Math.cos(angle) * radius,
      y: y,
      z: Math.sin(angle) * radius,

      startX: rand(-5, 5),
      startY: rand(-4, 5),
      startZ: rand(-4, 4),

      delay: Math.random(),
      size: rand(.65, 1.5),
      color: Math.random()
    });
  }

  // =================================
  // SKY AND SNOW
  // =================================

  function initializeSky() {
    sky.length = 0;
    snow.length = 0;

    for (let i = 0; i < CFG.skyStars; i++) {
      sky.push({
        x: rand(0, W),
        y: rand(0, H),
        size: rand(.5, 1.6),
        phase: rand(0, 6.28),
        speed: rand(.5, 2)
      });
    }

    for (let i = 0; i < CFG.snow; i++) {
      snow.push({
        x: rand(0, W),
        y: rand(0, H),
        size: rand(.6, 2),
        speed: rand(15, 42),
        drift: rand(-10, 10)
      });
    }
  }

  initializeSky();

  // =================================
  // 3D PROJECTION
  // =================================

  function project(x, y, z, size = 1) {

    const c = Math.cos(rotation);
    const s = Math.sin(rotation);

    const rx = x * c - z * s;
    const rz = x * s + z * c;

    // Smaller scale creates space for greeting
    const unit = Math.min(W, H) / 7.2;

    const perspective = 7 / (7 + rz);

    return {
      x: W * .5 + rx * unit * perspective,

      // IMPORTANT:
      // Small Y = TOP
      // Large Y = BOTTOM
      y: H * .42 + (y - 1.85) * unit * perspective,

      size: size * perspective
    };
  }

  // =================================
  // BACKGROUND
  // =================================

  function drawBackground(t) {

    ctx.fillStyle = "#020704";
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(
      W * .5, H * .4, 2,
      W * .5, H * .42, Math.min(W, H) * .65
    );

    glow.addColorStop(0, "rgba(32,90,48,.35)");
    glow.addColorStop(.55, "rgba(10,35,20,.15)");
    glow.addColorStop(1, "rgba(0,0,0,0)");

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Twinkling stars
    for (const s of sky) {

      const alpha =
        .25 + .55 *
        (.5 + .5 * Math.sin(t * .001 * s.speed + s.phase));

      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#fff0c5";

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  // =================================
  // SNOW
  // =================================

  function drawSnow(dt) {

    ctx.fillStyle = "#f4f3e9";

    for (const f of snow) {

      f.y += f.speed * dt;
      f.x += (f.drift + Math.sin(f.y * .01) * 5) * dt;

      if (f.y > H + 5) {
        f.y = -5;
        f.x = rand(0, W);
      }

      if (f.x < -5) f.x = W + 5;
      if (f.x > W + 5) f.x = -5;

      ctx.globalAlpha = .65;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  // =================================
  // METEORS
  // =================================

  function spawnMeteor() {

    const fromLeft = Math.random() < .5;

    const startX = fromLeft
      ? rand(0, W * .22)
      : rand(W * .78, W);

    const startY = rand(0, H * .38);

    meteors.push({
      x: startX,
      y: startY,

      vx: fromLeft
        ? rand(170, 290)
        : rand(-290, -170),

      vy: rand(120, 220),

      length: rand(65, 130),
      life: 1,
      width: rand(1, 2.2)
    });
  }

  function drawMeteors(dt, t) {

    if (t - lastMeteor > CFG.meteorInterval * 1000) {
      spawnMeteor();
      lastMeteor = t;
    }

    for (let i = meteors.length - 1; i >= 0; i--) {

      const m = meteors[i];

      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.life -= dt * .38;

      const tailX = m.x - m.vx / Math.abs(m.vx) * m.length;
      const tailY = m.y - m.length * .65;

      const gradient = ctx.createLinearGradient(
        tailX, tailY, m.x, m.y
      );

      gradient.addColorStop(0, "rgba(255,225,155,0)");
      gradient.addColorStop(1, "rgba(255,245,205,.95)");

      ctx.globalAlpha = clamp(m.life, 0, 1);

      ctx.strokeStyle = gradient;
      ctx.lineWidth = m.width;
      ctx.lineCap = "round";

      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();

      ctx.fillStyle = "#fff4d3";
      ctx.shadowColor = "#ffe8ad";
      ctx.shadowBlur = 12;

      ctx.beginPath();
      ctx.arc(m.x, m.y, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;

      if (
        m.life <= 0 ||
        m.x < -150 ||
        m.x > W + 150 ||
        m.y > H * .75
      ) {
        meteors.splice(i, 1);
      }
    }

    ctx.globalAlpha = 1;
  }

  // =================================
  // STAR SHAPE
  // =================================

  function starPath(x, y, outer, inner, rotationAngle = 0) {

    ctx.beginPath();

    for (let i = 0; i < 10; i++) {

      const a =
        -Math.PI / 2 +
        i * Math.PI / 5 +
        rotationAngle;

      const r = i % 2 === 0 ? outer : inner;

      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;

      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }

    ctx.closePath();
  }

  // =================================
  // TOP STAR EFFECT
  // =================================

  function drawTopStar(t, reveal) {

    if (reveal < .8) return;

    /*
      IMPORTANT FIX:

      The tree's smallest Y is 0.
      Therefore the actual tree top is:

      project(0, 0, 0)

      NOT project(0, 3.7, 0)

      The star is anchored directly to this
      same point, then raised slightly above it.
    */

    const top = project(0, 0, 0);

    const starX = top.x;
    const starY = top.y - 22;

    const pulse = 1 + Math.sin(t * .003) * .12;

    const alpha = clamp((reveal - .8) / .2, 0, 1);

    ctx.save();
    ctx.globalAlpha = alpha;

    // Large golden halo
    const halo = ctx.createRadialGradient(
      starX, starY, 1,
      starX, starY, 60 * pulse
    );

    halo.addColorStop(0, "rgba(255,240,185,.8)");
    halo.addColorStop(.35, "rgba(255,220,130,.25)");
    halo.addColorStop(1, "rgba(255,220,130,0)");

    ctx.fillStyle = halo;

    ctx.beginPath();
    ctx.arc(starX, starY, 60 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Outer rotating glow
    ctx.translate(starX, starY);
    ctx.rotate(t * .00025);

    ctx.strokeStyle = "rgba(255,235,175,.55)";
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.arc(0, 0, 27 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Main star
    ctx.rotate(-t * .00025);

    ctx.shadowColor = "#ffe5a0";
    ctx.shadowBlur = 28;

    ctx.fillStyle = "#fff2c4";

    starPath(0, 0, 19 * pulse, 7 * pulse);
    ctx.fill();

    ctx.shadowBlur = 0;

    // Four-point light rays
    ctx.strokeStyle = "#fff1c2";
    ctx.lineWidth = 1.5;

    const ray = 30 * pulse;

    ctx.beginPath();
    ctx.moveTo(-ray, 0);
    ctx.lineTo(ray, 0);

    ctx.moveTo(0, -ray);
    ctx.lineTo(0, ray);
    ctx.stroke();

    ctx.restore();

    // Small orbiting particles around star
    for (let i = 0; i < 12; i++) {

      const a = t * .0007 + i * Math.PI / 6;

      const radius = 33 + Math.sin(t * .004 + i) * 5;

      const x = starX + Math.cos(a) * radius;
      const y = starY + Math.sin(a) * radius;

      ctx.globalAlpha = alpha *
        (.3 + .7 * Math.abs(Math.sin(t * .004 + i)));

      ctx.fillStyle = "#fff0c0";

      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  // =================================
  // CHRISTMAS TREE
  // =================================

  function drawTree(t) {

    const gatherProgress = phase === "gather"
      ? clamp(phaseTime / 4.8, 0, 1)
      : 1;

    const reveal = ease(gatherProgress);

    rotation += .00035;

    // Tree particles
    for (const p of tree) {

      const local = clamp(
        (gatherProgress - p.delay * .14) / .86,
        0,
        1
      );

      const e = ease(local);

      const x = p.startX + (p.x - p.startX) * e;
      const y = p.startY + (p.y - p.startY) * e;
      const z = p.startZ + (p.z - p.startZ) * e;

      const q = project(x, y, z, p.size);

      ctx.globalAlpha = .15 + .85 * e;

      if (p.color > .96) {
        ctx.fillStyle = "#f6e5b0";
      } else if (p.color > .5) {
        ctx.fillStyle = "#4c9e61";
      } else {
        ctx.fillStyle = "#185e35";
      }

      ctx.beginPath();
      ctx.arc(q.x, q.y, q.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;

    // Star on the exact top
    drawTopStar(t, reveal);

    // Spiral decorative lights
    if (phase === "reveal" || phase === "greeting") {

      const lightAlpha = clamp(phaseTime / 2.5, 0, 1);

      for (let i = 0; i < 180; i++) {

        const y = i / 179 * 3.65;

        const a =
          y * Math.PI * 2 * 7 +
          rotation * 2;

        const radius = .09 + y * .33;

        const q = project(
          Math.cos(a) * radius,
          y,
          Math.sin(a) * radius,
          1
        );

        const twinkle =
          .5 + .5 * Math.sin(t * .004 + i * .7);

        ctx.globalAlpha = lightAlpha * twinkle;

        ctx.fillStyle =
          i % 4 === 0 ? "#f6dfa1" : "#b9e7b6";

        ctx.beginPath();
        ctx.arc(q.x, q.y, i % 4 === 0 ? 2 : 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
    }
  }

  // =================================
  // MAIN ANIMATION
  // =================================

  function animate(timestamp) {

    requestAnimationFrame(animate);

    if (timestamp - lastFrame < 1000 / CFG.fps) return;

    const dt = lastFrame
      ? Math.min((timestamp - lastFrame) / 1000, .05)
      : 1 / CFG.fps;

    lastFrame = timestamp;

    phaseTime += dt;

    // Loading
    if (phase === "loading") {

      const p = clamp(phaseTime / 2.5, 0, 1);

      progressBar.style.width = (p * 100) + "%";
      percent.textContent = Math.floor(p * 100) + "%";

      if (p >= 1) {
        phase = "gather";
        phaseTime = 0;
        loader.classList.add("done");
      }
    }

    // Reveal tree
    else if (phase === "gather" && phaseTime >= 4.8) {
      phase = "reveal";
      phaseTime = 0;
    }

    // Show greeting
    else if (phase === "reveal" && phaseTime >= 3.5) {
      phase = "greeting";
      phaseTime = 0;
      message.classList.add("visible");
    }

    // Render
    drawBackground(timestamp);
    drawMeteors(dt, timestamp);
    drawSnow(dt);
    drawTree(timestamp);
  }

  requestAnimationFrame(animate);

})();
