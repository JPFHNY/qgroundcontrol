const canvas = document.getElementById('simCanvas');
const ctx = canvas.getContext('2d');

const controls = {
  fps: document.getElementById('fps'),
  sphereCount: document.getElementById('sphereCount'),
  diameter: document.getElementById('diameter'),
  rows: document.getElementById('rows'),
  rowSizeMultiplier: document.getElementById('rowSizeMultiplier'),
  pushSpeed: document.getElementById('pushSpeed'),
  gravity: document.getElementById('gravity'),
};

const outputs = {
  fps: document.getElementById('fpsOut'),
  sphereCount: document.getElementById('sphereCountOut'),
  diameter: document.getElementById('diameterOut'),
  rows: document.getElementById('rowsOut'),
  rowSizeMultiplier: document.getElementById('rowSizeMultiplierOut'),
  pushSpeed: document.getElementById('pushSpeedOut'),
  gravity: document.getElementById('gravityOut'),
};

const restartButton = document.getElementById('restart');
const pauseButton = document.getElementById('pause');

const sim = {
  spheres: [],
  paused: false,
  accumulator: 0,
  lastFrameTime: performance.now(),
};

const cylinder = {
  x: 90,
  y: canvas.height / 2,
  width: 52,
  height: 210,
};

function syncOutputs() {
  Object.keys(controls).forEach((key) => {
    outputs[key].textContent = controls[key].value;
  });
}

function randomHue(index) {
  return (index * 37) % 360;
}

function rebuildSimulation() {
  const count = Number(controls.sphereCount.value);
  const rows = Math.max(1, Number(controls.rows.value));
  const baseDiameter = Number(controls.diameter.value);
  const rowSizeMultiplier = Number(controls.rowSizeMultiplier.value);
  const speed = Number(controls.pushSpeed.value);

  const rowCounts = new Array(rows).fill(Math.floor(count / rows));
  for (let i = 0; i < count % rows; i += 1) {
    rowCounts[i] += 1;
  }

  sim.spheres = [];
  let idx = 0;
  rowCounts.forEach((rowCount, row) => {
    const rowFactor = 1 + ((row - (rows - 1) / 2) * 0.12) * rowSizeMultiplier;
    const diameter = Math.max(4, baseDiameter * rowFactor);
    for (let i = 0; i < rowCount; i += 1) {
      const launchSpread = (row - (rows - 1) / 2) * 28;
      const jitter = (Math.random() - 0.5) * 12;
      sim.spheres.push({
        x: cylinder.x + cylinder.width + i * (diameter * 0.55),
        y: cylinder.y + launchSpread + jitter,
        vx: speed + Math.random() * speed * 0.15,
        vy: launchSpread * 0.35 + jitter * 0.7,
        radius: diameter / 2,
        hue: randomHue(idx),
      });
      idx += 1;
    }
  });
}

function update(dt) {
  const gravity = Number(controls.gravity.value);
  const floorY = canvas.height - 28;

  sim.spheres.forEach((s) => {
    s.vy += gravity * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    if (s.y + s.radius > floorY) {
      s.y = floorY - s.radius;
      s.vy *= -0.58;
      s.vx *= 0.985;
    }

    if (s.x - s.radius > canvas.width) {
      s.x = cylinder.x + cylinder.width - Math.random() * 25;
      s.y = cylinder.y + (Math.random() - 0.5) * cylinder.height * 0.8;
      s.vx = Number(controls.pushSpeed.value) * (0.75 + Math.random() * 0.35);
      s.vy = (Math.random() - 0.5) * 110;
    }
  });
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const floorY = canvas.height - 28;

  ctx.fillStyle = '#2b313f';
  ctx.fillRect(0, floorY, canvas.width, canvas.height - floorY);

  ctx.fillStyle = '#4c5d7e';
  ctx.fillRect(cylinder.x, cylinder.y - cylinder.height / 2, cylinder.width, cylinder.height);

  ctx.beginPath();
  ctx.strokeStyle = '#97b9ff';
  ctx.lineWidth = 2;
  ctx.moveTo(cylinder.x + cylinder.width, cylinder.y - cylinder.height / 2);
  ctx.lineTo(cylinder.x + cylinder.width, cylinder.y + cylinder.height / 2);
  ctx.stroke();

  sim.spheres.forEach((s) => {
    ctx.beginPath();
    ctx.fillStyle = `hsl(${s.hue} 78% 62%)`;
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#cfd8ec';
  ctx.font = '16px system-ui';
  ctx.fillText(`Spheres: ${sim.spheres.length}`, 16, 24);
  ctx.fillText(`FPS target: ${controls.fps.value}`, 16, 44);
}

function tick(now) {
  const targetStep = 1 / Number(controls.fps.value);
  const elapsed = Math.min((now - sim.lastFrameTime) / 1000, 0.1);
  sim.lastFrameTime = now;

  if (!sim.paused) {
    sim.accumulator += elapsed;
    while (sim.accumulator >= targetStep) {
      update(targetStep);
      sim.accumulator -= targetStep;
    }
  }

  draw();
  requestAnimationFrame(tick);
}

Object.values(controls).forEach((control) => {
  control.addEventListener('input', () => {
    syncOutputs();
  });
});

['sphereCount', 'diameter', 'rows', 'rowSizeMultiplier', 'pushSpeed'].forEach((name) => {
  controls[name].addEventListener('change', rebuildSimulation);
});

restartButton.addEventListener('click', rebuildSimulation);
pauseButton.addEventListener('click', () => {
  sim.paused = !sim.paused;
  pauseButton.textContent = sim.paused ? 'Resume' : 'Pause';
});

syncOutputs();
rebuildSimulation();
requestAnimationFrame((t) => {
  sim.lastFrameTime = t;
  tick(t);
});
