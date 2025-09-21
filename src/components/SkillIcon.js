// // src/components/SkillIcon.js
// import makeIcon from "../components/Icon";

// export default function makeSkillIcon(k, parent, posVec2, imageData, subtitle) {
//   const [icon, subtitleText] = makeIcon(k, parent, posVec2, imageData, subtitle);

//   // start hidden; section container controls visibility
//   icon.opacity = 0;
//   subtitleText.opacity = 0;

//   // --- physics-y params (tweak to taste) ---
//   const w = imageData.width ?? 96;
//   const h = imageData.height ?? 96;
//   const RADIUS = Math.max(w, h) * 0.5;   // for spin
//   const IMPULSE = 900;                   // how hard the player "kicks" it
//   const DRAG = 1.4;                      // lower = more glide (per second)
//   const MAX_SPEED = 900;                 // clamp runaway speed

//   // collision / hover shape ~ sprite rect
//   icon.use(
//     k.area({
//       shape: new k.Rect(k.vec2(-w / 2, -h / 2), w, h),
//     })
//   );

//   // --- rolling state ---
//   icon.vel = k.vec2(0, 0);

//   // integrate velocity + spin each frame
//   icon.onUpdate(() => {
//     // exponential drag, framerate independent
//     const damp = Math.exp(-DRAG * k.dt());
//     icon.vel = icon.vel.scale(damp);

//     // clamp max speed
//     if (icon.vel.len && icon.vel.len() > MAX_SPEED) {
//       icon.vel = icon.vel.unit().scale(MAX_SPEED);
//     }

//     // move
//     icon.pos = icon.pos.add(icon.vel.scale(k.dt()));

//     // spin based on rolling speed (v = ωr  →  ω = v / r)
//     const speed = icon.vel.len ? icon.vel.len() : Math.hypot(icon.vel.x, icon.vel.y);
//     if (RADIUS > 1 && speed > 0.01) {
//       // convert rad/s to deg/frame
//       const degPerSec = (speed / RADIUS) * (180 / Math.PI);
//       // pick a sign based on horizontal direction for a nice feel
//       const sign = icon.vel.x >= 0 ? 1 : -1;
//       icon.angle += sign * degPerSec * k.dt();
//     }
//   });

//   // give it an impulse when the player bumps into it
//   icon.onCollide("player", (player) => {
//     if (!icon.parent?.interactable) return;

//     // use player's current move direction if available (you already set this in Player.js)
//     let dir = player?.direction;
//     if (!dir || (dir.x === 0 && dir.y === 0)) {
//       // fallback: from player → icon
//       const v = icon.pos.sub(player.pos);
//       dir = v.len && v.len() > 0.001 ? v.unit() : k.vec2(1, 0);
//     }

//     const kick = dir.scale ? dir.scale(IMPULSE) : k.vec2(IMPULSE, 0);
//     icon.vel = icon.vel.add(kick);
//   });

//   return icon;
// }


// src/components/SkillIcon.js
import makeIcon from "../components/Icon";

export default function makeSkillIcon(k, parent, posVec2, imageData, subtitle) {
  const [icon, subtitleText] = makeIcon(k, parent, posVec2, imageData, subtitle);

  // start hidden; section container controls visibility
  icon.opacity = 0;
  subtitleText.opacity = 0;

  // --- physics parameters ---
  const w = imageData.width ?? 96;
  const h = imageData.height ?? 96;
  const RADIUS = Math.max(w, h) * 0.5;   // for spin
  const IMPULSE = 900;                   // base kick strength
  const DRAG = 1.4;                      // lower = more glide
  const MAX_SPEED = 900;                 // cap top speed
  const JITTER = 0.18;                   // small random angle/offset

  // util rand (works even if k.rand isn't available)
  const rand = (a, b) =>
    typeof k.rand === "function" ? k.rand(a, b) : a + Math.random() * (b - a);

  // hit area ~ sprite rect
  icon.use(
    k.area({
      shape: new k.Rect(k.vec2(-w / 2, -h / 2), w, h),
    })
  );

  // rolling state
  icon.vel = k.vec2(0, 0);

  icon.onUpdate(() => {
    // exponential drag, framerate independent
    const damp = Math.exp(-DRAG * k.dt());
    icon.vel = icon.vel.scale(damp);

    // clamp speed
    const speedLen = icon.vel.len ? icon.vel.len() : Math.hypot(icon.vel.x, icon.vel.y);
    if (speedLen > MAX_SPEED) {
      icon.vel = icon.vel.unit().scale(MAX_SPEED);
    }

    // move
    icon.pos = icon.pos.add(icon.vel.scale(k.dt()));

    // spin like a rolling ball: ω = v / r
    if (RADIUS > 1 && speedLen > 0.01) {
      const degPerSec = (speedLen / RADIUS) * (180 / Math.PI);
      const sign = icon.vel.x >= 0 ? 1 : -1;
      icon.angle += sign * degPerSec * k.dt();
    }
  });

  // simple cooldown so one overlap doesn't spam impulses
  icon.touchCooldown = 0;
  icon.onUpdate(() => {
    icon.touchCooldown = Math.max(0, icon.touchCooldown - k.dt());
  });

  icon.onCollide("player", (player) => {
    if (!icon.parent?.interactable) return;
    if (icon.touchCooldown > 0) return;
    icon.touchCooldown = 0.08;

    // ---- KEY CHANGE: use vector from player → this icon (per-icon direction) ----
    let dir = icon.pos.sub(player.pos);
    const len = dir.len ? dir.len() : Math.hypot(dir.x, dir.y);
    if (len > 0.001) {
      dir = dir.unit();
    } else {
      // extreme overlap fallback
      const dx = Math.sign(player?.direction?.x || 1);
      const dy = Math.sign(player?.direction?.y || 0);
      dir = k.vec2(dx || 1, dy).unit();
    }

    // add tiny random jitter so neighbors don't fly perfectly parallel
    dir = dir.add(k.vec2(rand(-JITTER, JITTER), rand(-JITTER, JITTER))).unit();

    // slight randomness in kick magnitude feels nicer
    const kickMag = IMPULSE * (1 + rand(-0.1, 0.1));

    icon.vel = icon.vel.add(dir.scale(kickMag));
  });

  return icon;
}
