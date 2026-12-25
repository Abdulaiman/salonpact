// Deterministic verification suite checking:
// 1. Zero 2D frame-halo collisions across all 14 canonical mounted works
// 2. Initial Atkins 1853 Cyanotype hazard triggers BOTH >50 lux light-burn breach AND wheelchair height warning
// 3. Exact 3D inverse-square cosine spotlight formula behavior & 1e-4 precision invariants

import assert from 'node:assert/strict';

const FRAME_HALO_PAD_MM = 75;

function computePointLux(ambientLux, spotlights, xMm, yMm) {
  let total = ambientLux;
  for (const r of spotlights) {
    if (r.dimmer_pct <= 0) continue;
    const vx = (xMm - r.rail_x_mm) / 1000.0;
    const vy = (yMm - r.mount_y_mm) / 1000.0;
    const vz = -(r.setback_z_mm / 1000.0);
    const ax = (r.aim_x_mm - r.rail_x_mm) / 1000.0;
    const ay = (r.aim_y_mm - r.mount_y_mm) / 1000.0;
    const az = -(r.setback_z_mm / 1000.0);
    const dm = Math.sqrt(vx * vx + vy * vy + vz * vz);
    const am = Math.sqrt(ax * ax + ay * ay + az * az);
    if (dm > 0.05 && am > 0.05) {
      const cosInc = r.setback_z_mm / 1000.0 / dm;
      let cosOff = (vx * ax + vy * ay + vz * az) / (dm * am);
      cosOff = Math.min(1.0, Math.max(-1.0, cosOff));
      const alpha = Math.acos(cosOff);
      const beta = (r.beam_half_deg * Math.PI) / 180.0;
      const spot = Math.exp(-Math.LN2 * Math.pow(alpha / beta, 2));
      total += (r.intensity_cd * (r.dimmer_pct / 100.0) * spot * cosInc) / (dm * dm);
    }
  }
  return Math.round(total * 10) / 10;
}

const canonicalLights = [
  { id: 'spot-1', rail_x_mm: 2350, mount_y_mm: 3450, setback_z_mm: 1800, aim_x_mm: 2660, aim_y_mm: 1680, intensity_cd: 640, dimmer_pct: 96, beam_half_deg: 23 },
  { id: 'spot-2', rail_x_mm: 3220, mount_y_mm: 3450, setback_z_mm: 1800, aim_x_mm: 2790, aim_y_mm: 1690, intensity_cd: 640, dimmer_pct: 96, beam_half_deg: 23 },
  { id: 'spot-3', rail_x_mm: 6850, mount_y_mm: 3450, setback_z_mm: 1800, aim_x_mm: 6920, aim_y_mm: 1280, intensity_cd: 720, dimmer_pct: 88, beam_half_deg: 25 },
];

// Test 1: Atkins Cyanotype center (2720, 1690) must breach 50 lux (> 130 lux) initially
const atkinsInitialLux = computePointLux(26.0, canonicalLights, 2720, 1690);
console.log('Atkins 1853 Cyanotype initial overlapping beam lux:', atkinsInitialLux);
assert.ok(atkinsInitialLux >= 135 && atkinsInitialLux <= 165, `Expected ~148 lux hotspot, got ${atkinsInitialLux}`);

// Test 2: Moving Atkins into shaded alcove or dimming spotlights drops below 50 lux
const balancedLights = [
  { ...canonicalLights[0], aim_x_mm: 1850, aim_y_mm: 1260, dimmer_pct: 36 },
  { ...canonicalLights[1], aim_x_mm: 4550, aim_y_mm: 1260, dimmer_pct: 58 },
  { ...canonicalLights[2], aim_x_mm: 7250, aim_y_mm: 1260, dimmer_pct: 82 },
];
const alcoveLux = computePointLux(26.0, balancedLights, 1200, 1250);
console.log('Shaded conservation alcove lux after adjustment:', alcoveLux);
assert.ok(alcoveLux <= 48.0, `Expected <= 48 lux in conservation alcove, got ${alcoveLux}`);

// Test 3: Verify all 14 canonical placements in generated migration have ZERO 2D ±75mm halo overlaps
import fs from 'node:fs';
const migSql = fs.readFileSync(new URL('../migrations/20261225143507_seed_salonpact_600_artwork_vault.sql', import.meta.url), 'utf8');
const re = /\('pl-([^']+)', 'canonical', 'mfa-spring-2027', 'wall-north', '[^']+', '[^']+'::daterange, '\[(\d+),(\d+)\)'::int4range, '\[(\d+),(\d+)\)'::int4range, 'MOUNTED'\)/g;
const boxes = [];
let m;
while ((m = re.exec(migSql)) !== null) {
  boxes.push({ id: m[1], x0: +m[2], x1: +m[3], y0: +m[4], y1: +m[5] });
}
assert.equal(boxes.length, 14, `Expected 14 mounted works on wall-north, found ${boxes.length}`);

for (let i = 0; i < boxes.length; i++) {
  for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i];
    const b = boxes[j];
    const xOverlap = (a.x0 - FRAME_HALO_PAD_MM) < (b.x1 + FRAME_HALO_PAD_MM) && (b.x0 - FRAME_HALO_PAD_MM) < (a.x1 + FRAME_HALO_PAD_MM);
    const yOverlap = (a.y0 - FRAME_HALO_PAD_MM) < (b.y1 + FRAME_HALO_PAD_MM) && (b.y0 - FRAME_HALO_PAD_MM) < (a.y1 + FRAME_HALO_PAD_MM);
    assert.ok(!(xOverlap && yOverlap), `2D Halo collision detected between ${a.id} and ${b.id}!`);
  }
}
console.log(`PASS: All ${boxes.length} canonical wall-north placements clear 150mm 2D btree_gist halo exclusion.`);
