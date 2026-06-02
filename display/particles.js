/**
 * 粒子系统基础框架
 */

// 全局导出供 spells.js 使用
window.ParticleSystemLibs = {};

class Particle {
  constructor(x, y, config) {
    this.x = x;
    this.y = y;
    this.vx = config.vx ?? 0;
    this.vy = config.vy ?? 0;
    this.life = config.life ?? 1.0;
    this.maxLife = this.life;
    this.size = config.size ?? 3;
    this.color = config.color ?? '#ffffff';
    this.decay = config.decay ?? 0.01;
    this.gravity = config.gravity ?? 0;
    this.friction = config.friction ?? 1;
    this.grow = config.grow ?? 0;
    this.shape = config.shape ?? 'circle'; // circle, star, ring
    this.trail = config.trail ?? false;
    this.trailPoints = [];
    this.trailMax = config.trailMax ?? 6;
    this.rotation = config.rotation ?? 0;
    this.rotSpeed = config.rotSpeed ?? 0;
  }

  update() {
    this.vx *= this.friction;
    this.vy *= this.friction;
    this.vy += this.gravity;
    this.x += this.vx;
    this.y += this.vy;
    this.life -= this.decay;
    this.size += this.grow;
    this.rotation += this.rotSpeed;

    if (this.trail) {
      this.trailPoints.push({ x: this.x, y: this.y });
      if (this.trailPoints.length > this.trailMax) {
        this.trailPoints.shift();
      }
    }
  }

  draw(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);

    if (this.trail) {
      for (let i = 0; i < this.trailPoints.length; i++) {
        const pt = this.trailPoints[i];
        const ta = alpha * (i / this.trailPoints.length) * 0.4;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, this.size * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = this.toRGBA(this.color, ta);
        ctx.fill();
      }
    }

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.globalAlpha = alpha;

    if (this.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0, this.size), 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.fill();
      // 内芯高光
      ctx.beginPath();
      ctx.arc(-this.size * 0.2, -this.size * 0.2, this.size * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fill();
    } else if (this.shape === 'star') {
      this.drawStar(ctx, 0, 0, 5, this.size, this.size * 0.5);
      ctx.fillStyle = this.color;
      ctx.fill();
    } else if (this.shape === 'ring') {
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0, this.size), 0, Math.PI * 2);
      ctx.strokeStyle = this.color;
      ctx.lineWidth = this.size * 0.3;
      ctx.stroke();
    }

    ctx.restore();
  }

  drawStar(ctx, cx, cy, spikes, outer, inner) {
    let rot = Math.PI / 2 * 3;
    let x = cx;
    let y = cy;
    let step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outer);
    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * outer;
      y = cy + Math.sin(rot) * outer;
      ctx.lineTo(x, y);
      rot += step;
      x = cx + Math.cos(rot) * inner;
      y = cy + Math.sin(rot) * inner;
      ctx.lineTo(x, y);
      rot += step;
    }
    ctx.lineTo(cx, cy - outer);
    ctx.closePath();
  }

  toRGBA(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  get isDead() {
    return this.life <= 0 || this.size <= 0;
  }
}

class ParticleSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.width = canvas.width;
    this.height = canvas.height;
  }

  resize(w, h) {
    this.width = w;
    this.height = h;
  }

  add(particle) {
    this.particles.push(particle);
  }

  addMany(count, generatorFn) {
    for (let i = 0; i < count; i++) {
      this.particles.push(generatorFn(i));
    }
  }

  update() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update();
      if (this.particles[i].isDead) {
        this.particles.splice(i, 1);
      }
    }
  }

  draw() {
    // 使用 lighter 混合模式让重叠粒子发光
    this.ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      p.draw(this.ctx);
    }
    this.ctx.globalCompositeOperation = 'source-over';
  }

  clear() {
    this.particles = [];
  }
}

// 工具函数
function randomRange(min, max) {
  return Math.random() * (max - min) + min;
}

function randomColor(colors) {
  return colors[Math.floor(Math.random() * colors.length)];
}

function hexToRGBA(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

window.ParticleSystemLibs = {
  Particle,
  ParticleSystem,
  randomRange,
  randomColor,
  hexToRGBA
};
