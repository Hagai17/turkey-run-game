// Gobble Dash — the particle system. Feathers fly when the turkey is
// clipped, corn sparkles when a cob is grabbed, dust puffs off its feet
// while it runs, and the forest gate celebrates with falling leaves.
// Particles are plain objects in one pool; each kind knows its colour,
// gravity and drag so the update loop stays simple.

const KIND_STYLE = {
  feather: { gravity: 300, drag: 1.6, spin: true },
  spark: { gravity: -60, drag: 0.4, spin: false },
  dust: { gravity: -30, drag: 1.2, spin: false },
  leaf: { gravity: 130, drag: 1.1, spin: true },
  crumb: { gravity: 700, drag: 0.2, spin: true },
};

export class Particles {
  constructor() {
    this.pool = [];
  }

  clear() {
    this.pool.length = 0;
  }

  spawn(kind, x, y, opts = {}) {
    if (this.pool.length > 420) return;
    const style = KIND_STYLE[kind];
    const angle = opts.angle ?? Math.random() * Math.PI * 2;
    const speed = opts.speed ?? 60 + Math.random() * 120;
    this.pool.push({
      kind,
      x,
      y,
      vx: Math.cos(angle) * speed + (opts.vx ?? 0),
      vy: Math.sin(angle) * speed + (opts.vy ?? 0),
      life: 0,
      ttl: opts.ttl ?? 0.6 + Math.random() * 0.7,
      size: opts.size ?? 3 + Math.random() * 4,
      color: opts.color ?? '#ffffff',
      gravity: style.gravity * (opts.gravityScale ?? 1),
      drag: style.drag,
      spin: style.spin ? (Math.random() - 0.5) * 12 : 0,
      rot: Math.random() * Math.PI * 2,
    });
  }

  feathers(x, y, count = 10) {
    const shades = ['#c89b62', '#a87c48', '#e8dcc3', '#8a5a33'];
    for (let i = 0; i < count; i++) {
      this.spawn('feather', x, y, {
        color: shades[i % shades.length],
        speed: 90 + Math.random() * 170,
        size: 4 + Math.random() * 5,
        ttl: 0.8 + Math.random() * 0.8,
      });
    }
  }

  sparkle(x, y, golden) {
    const color = golden ? '#ffe066' : '#ffd94a';
    for (let i = 0; i < (golden ? 16 : 9); i++) {
      this.spawn('spark', x, y, { color, speed: 40 + Math.random() * 110, size: 2 + Math.random() * 3, ttl: 0.4 + Math.random() * 0.4 });
    }
  }

  dust(x, y) {
    this.spawn('dust', x, y, {
      color: 'rgba(190,150,100,0.5)',
      angle: Math.PI + (Math.random() - 0.5) * 0.7,
      speed: 30 + Math.random() * 50,
      size: 3 + Math.random() * 5,
      ttl: 0.35 + Math.random() * 0.3,
    });
  }

  leaves(x, y, count = 14) {
    const shades = ['#d97b2f', '#b8522a', '#e8a13c', '#7fae3f'];
    for (let i = 0; i < count; i++) {
      this.spawn('leaf', x + (Math.random() - 0.5) * 160, y - Math.random() * 60, {
        color: shades[i % shades.length],
        vx: (Math.random() - 0.5) * 60,
        vy: 10 + Math.random() * 40,
        speed: 12,
        size: 4 + Math.random() * 5,
        ttl: 1.4 + Math.random() * 1.2,
      });
    }
  }

  crumbs(x, y) {
    for (let i = 0; i < 8; i++) {
      this.spawn('crumb', x, y, { color: '#ffd94a', speed: 60 + Math.random() * 120, size: 2 + Math.random() * 2.5, ttl: 0.4 + Math.random() * 0.3 });
    }
  }

  update(dt) {
    const pool = this.pool;
    for (let i = pool.length - 1; i >= 0; i--) {
      const p = pool[i];
      p.life += dt;
      if (p.life >= p.ttl) {
        pool.splice(i, 1);
        continue;
      }
      const damp = Math.max(0, 1 - p.drag * dt);
      p.vx *= damp;
      p.vy = p.vy * damp + p.gravity * dt;
      if (p.kind === 'leaf') p.vx += Math.sin(p.life * 5 + p.rot) * 26 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
    }
  }

  draw(ctx) {
    for (const p of this.pool) {
      const fade = 1 - p.life / p.ttl;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, fade * 1.4));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.kind === 'feather' || p.kind === 'leaf') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'dust') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (1 + p.life * 2), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      }
      ctx.restore();
    }
  }
}
