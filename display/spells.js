/**
 * 各咒语特效定义
 */

const { Particle, randomRange, randomColor, hexToRGBA } = window.ParticleSystemLibs;

const PALETTES = {
  patronum: ['#C0E8FF', '#D6F0FF', '#FFFFFF', '#A0D8F0', '#E8F8FF'],
  lumos: ['#FFD700', '#FFF5C0', '#FFFFFF', '#FFA500', '#FFE680'],
  wingardium: ['#40E0D0', '#20B2AA', '#87CEEB', '#00CED1', '#48D1CC'],
};

function emitSpellText(spellName, subName, color) {
  const el = document.getElementById('spell-text');
  el.innerHTML = `
    <div class="title" style="color:${color}">${spellName}</div>
    <div class="subtitle" style="color:${color}">${subName}</div>
  `;
  el.classList.remove('show');
  void el.offsetWidth; // 强制重排
  el.classList.add('show');

  // 屏幕边缘发光
  const glow = document.getElementById('screen-glow');
  glow.style.setProperty('--glow-color', hexToRGBA(color, 0.25));
  glow.classList.add('active');
  setTimeout(() => glow.classList.remove('active'), 1200);
}

// ── Expecto Patronum ─────────────────────────
function spellExpectoPatronum(ps, w, h) {
  emitSpellText('EXPECTO PATRONUM', 'The Patronus Charm', '#C0E8FF');

  const cx = w / 2;
  const cy = h / 2;
  const count = randomRange(800, 1200);

  ps.addMany(count, () => {
    const angle = randomRange(0, Math.PI * 2);
    const speed = randomRange(2, 10);
    return new Particle(cx, cy, {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomRange(1.5, 3.0),
      size: randomRange(1, 4),
      color: randomColor(PALETTES.patronum),
      decay: randomRange(0.008, 0.025),
      friction: randomRange(0.96, 0.99),
      gravity: randomRange(-0.02, 0.02),
      shape: Math.random() > 0.3 ? 'circle' : 'star',
      rotation: randomRange(0, Math.PI * 2),
      rotSpeed: randomRange(-0.1, 0.1),
    });
  });

  // 中心爆发闪光粒子
  ps.addMany(60, () => {
    const angle = randomRange(0, Math.PI * 2);
    const speed = randomRange(0.5, 3);
    return new Particle(cx, cy, {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomRange(0.4, 0.9),
      size: randomRange(8, 20),
      color: '#FFFFFF',
      decay: randomRange(0.04, 0.08),
      friction: 0.95,
      grow: -0.3,
    });
  });
}

// ── Lumos ────────────────────────────────────
function spellLumos(ps, w, h) {
  emitSpellText('LUMOS', 'The Wand-Lighting Charm', '#FFD700');

  const cx = w / 2;
  const cy = h / 2;

  // 中心光芒爆发（向全屏扩散）
  ps.addMany(600, () => {
    const angle = randomRange(0, Math.PI * 2);
    const speed = randomRange(1, 14);
    return new Particle(cx, cy, {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomRange(0.8, 1.8),
      size: randomRange(1, 5),
      color: randomColor(PALETTES.lumos),
      decay: randomRange(0.015, 0.04),
      friction: randomRange(0.94, 0.98),
      shape: Math.random() > 0.4 ? 'circle' : 'star',
      rotation: randomRange(0, Math.PI * 2),
      rotSpeed: randomRange(-0.05, 0.05),
    });
  });

  // 环形冲击波
  ps.addMany(80, () => {
    const angle = randomRange(0, Math.PI * 2);
    const speed = randomRange(6, 10);
    return new Particle(cx, cy, {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomRange(0.3, 0.7),
      size: randomRange(2, 5),
      color: '#FFFFFF',
      decay: randomRange(0.05, 0.1),
      shape: 'ring',
      grow: 1.5,
    });
  });

  // 全屏洒落金光
  ps.addMany(200, () => {
    const x = randomRange(0, w);
    const y = randomRange(0, h);
    return new Particle(x, y, {
      vx: randomRange(-0.5, 0.5),
      vy: randomRange(-0.5, 0.5),
      life: randomRange(0.5, 1.5),
      size: randomRange(0.5, 2.5),
      color: randomColor(PALETTES.lumos),
      decay: randomRange(0.02, 0.05),
      shape: 'circle',
    });
  });
}

// ── Wingardium Leviosa ───────────────────────
function spellWingardiumLeviosa(ps, w, h) {
  emitSpellText('WINGARDIUM LEVIOSA', 'The Levitation Charm', '#40E0D0');

  // 从屏幕底部升起多股粒子流
  const streams = 5;
  for (let s = 0; s < streams; s++) {
    const sx = w * (0.2 + 0.6 * (s / (streams - 1)));
    const sy = h;

    ps.addMany(300, () => {
      const angle = randomRange(-0.3, 0.3) - Math.PI / 2;
      const speed = randomRange(1, 4);
      return new Particle(sx + randomRange(-40, 40), sy + randomRange(-20, 20), {
        vx: Math.cos(angle) * speed + randomRange(-0.5, 0.5),
        vy: Math.sin(angle) * speed - randomRange(0.5, 1.5),
        life: randomRange(2.0, 4.0),
        size: randomRange(1, 3.5),
        color: randomColor(PALETTES.wingardium),
        decay: randomRange(0.005, 0.015),
        friction: 0.99,
        gravity: -0.02,
        trail: true,
        trailMax: 8,
        shape: 'circle',
      });
    });
  }

  // 漂浮光点
  ps.addMany(150, () => {
    const x = randomRange(0, w);
    const y = randomRange(h * 0.6, h);
    return new Particle(x, y, {
      vx: randomRange(-0.3, 0.3),
      vy: randomRange(-0.8, -2.5),
      life: randomRange(2.5, 5.0),
      size: randomRange(0.5, 2),
      color: randomColor(PALETTES.wingardium),
      decay: randomRange(0.003, 0.01),
      friction: 0.995,
      gravity: -0.01,
      trail: true,
      trailMax: 5,
    });
  });
}

// ── 统一触发接口 ─────────────────────────────
function triggerSpell(spellName, ps, w, h) {
  switch (spellName) {
    case 'Expecto Patronum':
      spellExpectoPatronum(ps, w, h);
      break;
    case 'Lumos':
      spellLumos(ps, w, h);
      break;
    case 'Wingardium Leviosa':
      spellWingardiumLeviosa(ps, w, h);
      break;
    default:
      console.warn('未知咒语:', spellName);
  }
}

window.SpellEffects = { triggerSpell, spellExpectoPatronum, spellLumos, spellWingardiumLeviosa };
