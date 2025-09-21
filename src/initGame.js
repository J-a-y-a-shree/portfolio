// src/initGame.js
import { PALETTE } from "./constants.js";
import makeKaplayCtx from "./kaplayCtx.js";
import makePlayer from "./entities/Player.js";
import makeSection from "./components/Section.js";
import makeProjectCard from "./components/ProjectCard.js";
import makeSkillIcon from "./components/SkillIcon.js";
import makeWorkExperienceCard from "./components/WorkExperienceCard.js";
import makeSocialIcon from "./components/SocialIcon.js";
import { store, cameraZoomValueAtom } from "./store.js";

/* reveal on proximity */
function revealOnFirstTouch(k, section, container) {
  if (!section || !container) return;
  let revealed = false;
  const halfW = 120, halfH = 120;
  const un = k.onUpdate(() => {
    const player = k.get("player")?.[0];
    if (!player) return;
    const dx = Math.abs(player.pos.x - section.pos.x);
    const dy = Math.abs(player.pos.y - section.pos.y);
    if (!revealed && dx <= halfW && dy <= halfH) {
      revealed = true;
      container.interactable = true;

      // If a one-time hook exists, fire it when we reveal
      if (typeof container.onReveal === "function") container.onReveal();

      const from = container.opacity ?? 0;
      k.tween(from, 1, 0.5, (val) => {
        container.opacity = val;
        // ensure children fade with the container on all Kaplay/Kaboom versions
        for (const child of container.children) {
          child.opacity = val;
          for (const gc of child.children) gc.opacity = val;
        }
      });
      un.cancel();
    }
  });
}

/* fetch helper */
async function fetchJSON(primary, fallback) {
  try {
    const r = await fetch(primary);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } catch (e) {
    if (!fallback) throw e;
    const r2 = await fetch(fallback);
    if (!r2.ok) throw new Error(`HTTP ${r2.status}`);
    return await r2.json();
  }
}

export default async function initGame() {
  const k = makeKaplayCtx();
  window.k = k;

  await preloadAssets(k);

  k.scene("main", () => {
    // --- camera ZOOM helpers (you already had these) ---
    const setScale = (s) => {
      if (typeof k.setCamScale === "function") return k.setCamScale(s);
      return k.camScale(k.vec2 ? k.vec2(s) : s);
    };
    const getScale = () => {
      if (typeof k.getCamScale === "function") {
        const v = k.getCamScale();
        return typeof v === "number" ? v : (v?.x ?? 1);
      }
      const v = k.camScale?.();
      return typeof v === "number" ? v : (v?.x ?? 1);
    };

    // --- camera POSITION helpers (NEW) ---
    const setCamPos = (p) => {
      if (typeof k.setCamPos === "function") return k.setCamPos(p);
      return k.camPos(k.vec2 ? k.vec2(p.x, p.y) : p);
    };
    const getCamPos = () => {
      if (typeof k.getCamPos === "function") return k.getCamPos();
      const v = k.camPos?.();
      return v ?? k.vec2(0, 0);
    };

    // --- initial zoom stored in jotai ---
    const setInitCamZoomValue = () => {
      const initial = k.width() < 1000 ? 0.5 : 0.8;
      setScale(initial);
      store.set(cameraZoomValueAtom, initial);
    };
    setInitCamZoomValue();

    k.onResize(() => setScale(store.get(cameraZoomValueAtom)));
    k.onUpdate(() => {
      const desired = store.get(cameraZoomValueAtom);
      if (desired !== getScale()) setScale(desired);
    });

    /* =================== GLOBAL CURSOR MANAGER =================== */
    (() => {
      const canvasEl = k.canvas || (k.getCanvas?.() ?? document.body);
      k.onUpdate(() => {
        let hovered = false;
        const nodes = k.get("hover-pointer") || [];
        for (const n of nodes) {
          if (typeof n.isHovering === "function" && n.isHovering()) {
            hovered = true;
            break;
          }
        }
        canvasEl.style.cursor = hovered ? "pointer" : "default";
      });
    })();
    /* ============================================================= */

    // --- world / player ---
    const player = makePlayer(k, k.center(), 700);
    window.player = player;
    k.debug.inspect = false;

    // ---- CAMERA FOLLOW (NEW) ----
    setCamPos(player.pos); // start centered on player

    // Smooth follow; raise FOLLOW for tighter tracking, lower for looser.
    const FOLLOW = 10; // per-second stiffness
    k.onUpdate(() => {
      const cur = getCamPos();
      const tgt = player.pos;
      const t = 1 - Math.exp(-FOLLOW * k.dt()); // framerate independent lerp
      const nx = cur.x + (tgt.x - cur.x) * t;
      const ny = cur.y + (tgt.y - cur.y) * t;
      setCamPos(k.vec2(nx, ny));
    });
    // (If you prefer hard lock: replace the block above with setCamPos(player.pos) each frame.)

    (async () => {
      try {
        const [general, projectsData, skillsData, experiencesData, socialsData] =
          await Promise.all([
            fetchJSON("/configs/generalData.json"),
            fetchJSON("/configs/projectsData.json", "/configs/projectData.json"),
            fetchJSON("/configs/skillsData.json"),
            fetchJSON("/configs/experiencesData.json"),
            fetchJSON("/configs/socialsData.json").catch(() => []),
          ]);

        // spacing for the diamond layout
        const GAP_FACTOR = 0.26;
        const DX_MULT = 1.60;
        const DY_MULT = 1.35;

        // checkerboard tile size (matches bgCanvas.js `tile: 80`)
        const TILE_PX = 80;
        // shift skills grid this many columns to the LEFT
        const SKILLS_SHIFT_COLS = 2.25;

        const center = k.center();
        const shortEdge = Math.min(k.width(), k.height());
        const gap = shortEdge * GAP_FACTOR;
        const DX = gap * DX_MULT;
        const DY = gap * DY_MULT;

        const aboutPos    = k.vec2(center.x,      center.y - DY);
        const skillsPos   = k.vec2(center.x - DX, center.y);
        const workPos     = k.vec2(center.x + DX, center.y);
        const projectsPos = k.vec2(center.x,      center.y + DY);

        const aboutSection    = makeSection(k, aboutPos,    general.section1Name || "About");
        const skillsSection   = makeSection(k, skillsPos,   general.section2Name || "Skills");
        const workSection     = makeSection(k, workPos,     general.section3Name || "Work Experience");
        const projectsSection = makeSection(k, projectsPos, general.section4Name || "Projects");

        const aboutContainer    = k.add([ k.pos(aboutPos),    k.opacity(0), { interactable: false }, "about-container" ]);
        const skillsContainer   = k.add([ k.pos(skillsPos),   k.opacity(0), { interactable: false }, "skills-container" ]);
        const workContainer     = k.add([ k.pos(workPos),     k.opacity(0), { interactable: false }, "work-container" ]);
        const projectsContainer = k.add([ k.pos(projectsPos), k.opacity(0), { interactable: false }, "projects-container" ]);

        // initial left shift so it looks correct before the first resize/place call
        skillsContainer.pos.x -= TILE_PX * SKILLS_SHIFT_COLS;

        /* --------------------- ABOUT CONTENT LAYOUT ----------------------
           Center the socials row horizontally and place it ABOVE the About
           square. Title + subtitle are added as children of the container
           with opacity 0 so they only appear when the container reveals.
        ----------------------------------------------------------------- */
        const SOCIALS_ROW_Y = -300;  // how far above the About square

        const avgSocialX =
          socialsData.length > 0
            ? socialsData.reduce((s, it) => s + (it.pos?.x ?? 0), 0) / socialsData.length
            : 0;

        if (Array.isArray(socialsData)) {
          for (const s of socialsData) {
            const localX = (s.pos?.x ?? 0) - avgSocialX; // center over About
            const localY = SOCIALS_ROW_Y;                // fixed row above
            makeSocialIcon(
              k,
              aboutContainer,
              k.vec2(localX, localY),
              s.logoData,
              s.name,
              s.link,
              s.description
            );
          }
        }

        // Title + subtitle (centered, same color as section labels) — just ABOVE the socials row
        const headerTitleText = general?.header?.title ?? "";
        const headerSubtitleText = general?.header?.subtitle ?? "";

        const TITLE_Y    = SOCIALS_ROW_Y - 130;
        const SUBTITLE_Y = SOCIALS_ROW_Y - 90;

        if (headerTitleText) {
          aboutContainer.add([
            k.text(headerTitleText, { font: "ibm-bold", size: 56, align: "center" }),
            k.anchor("center"),
            k.color(k.Color.fromHex(PALETTE.color1)),
            k.opacity(0),
            k.pos(0, TITLE_Y),
          ]);
        }

        if (headerSubtitleText) {
          aboutContainer.add([
            k.text(headerSubtitleText, { font: "ibm-regular", size: 32, align: "center" }),
            k.anchor("center"),
            k.color(k.Color.fromHex(PALETTE.color1)),
            k.opacity(0),
            k.pos(0, SUBTITLE_Y),
          ]);
        }

        // --- SKILLS (icons are positioned relative to skillsContainer) ---
        for (const skill of skillsData) {
          makeSkillIcon(
            k,
            skillsContainer,
            k.vec2(skill.pos.x, skill.pos.y),
            skill.logoData,
            skill.name
          );
        }

        // --- WORK EXPERIENCE ---
        for (const exp of experiencesData) {
          makeWorkExperienceCard(
            k,
            workContainer,
            k.vec2(exp.pos.x, exp.pos.y),
            exp.cardHeight,
            exp.roleData
          );
        }

        // --- PROJECTS ---
        for (const proj of projectsData) {
          makeProjectCard(
            k,
            projectsContainer,
            k.vec2(proj.pos.x, proj.pos.y),
            proj.data,
            proj.thumbnail
          );
        }

        /* keep sections/containers in place on resize */
        function place() {
          const c  = k.center();
          const se = Math.min(k.width(), k.height());
          const g  = se * GAP_FACTOR;
          const dx = g * DX_MULT;
          const dy = g * DY_MULT;

          aboutSection.pos    = k.vec2(c.x,      c.y - dy);
          skillsSection.pos   = k.vec2(c.x - dx, c.y);
          workSection.pos     = k.vec2(c.x + dx, c.y);
          projectsSection.pos = k.vec2(c.x,      c.y + dy);

          aboutContainer.pos    = aboutSection.pos.clone();
          skillsContainer.pos   = skillsSection.pos.clone();
          workContainer.pos     = workSection.pos.clone();
          projectsContainer.pos = projectsSection.pos.clone();

          // keep the SKILLS ICON GRID shifted left on resize
          skillsContainer.pos.x -= TILE_PX * SKILLS_SHIFT_COLS;
        }
        place();
        k.onResize(place);

        // reveal wiring
        revealOnFirstTouch(k, aboutSection,    aboutContainer);
        revealOnFirstTouch(k, skillsSection,   skillsContainer);
        revealOnFirstTouch(k, workSection,     workContainer);
        revealOnFirstTouch(k, projectsSection, projectsContainer);
      } catch (e) {
        console.error("[init] failed to build world from configs", e);
      }
    })();
  });

  k.go("main");
}

async function preloadAssets(k) {
  await Promise.all([
    k.loadFont("ibm-regular", "/fonts/IBMPlexSans-Regular.ttf"),
    k.loadFont("ibm-bold", "/fonts/IBMPlexSans-Bold.ttf"),
  ]);

  const idleFiles = {
    "idle-up": "/sprites/NorthFacingSt.png",
    "idle-down": "/sprites/SouthFacingSt.png",
    "idle-left": "/sprites/WestFacingSt.png",
    "idle-right": "/sprites/EastFacingSt.png",
    "idle-left-up": "/sprites/NorthWestFacingSt.png",
    "idle-left-down": "/sprites/SouthWestFacingSt.png",
    "idle-right-up": "/sprites/NorthEastFacingSt.png",
    "idle-right-down": "/sprites/SouthEastFacingSt.png",
  };

  const walkPrefix = {
    up: "n", down: "s", left: "w", right: "e",
    "left-up": "nw", "left-down": "sw", "right-up": "ne", "right-down": "se",
  };

  async function safeLoad(name, src) {
    try { await k.loadSprite(name, src); console.log("[loadSprite OK]", name, "←", src); }
    catch (e) { console.error("[loadSprite FAILED]", name, "←", src, e); }
  }

  await safeLoad("idle-right", "/sprites/EastFacingSt.png");
  await Promise.all(
    Object.entries(idleFiles)
      .filter(([key]) => key !== "idle-right")
      .map(([key, url]) => safeLoad(key, url))
  );

  const loads = [];
  for (const [dir, prefix] of Object.entries(walkPrefix)) {
    for (let i = 1; i <= 6; i++) loads.push(safeLoad(`walk-${dir}-${i}`, `/sprites/${prefix}${i}.png`));
  }
  await Promise.all(loads);

  await Promise.all([
    safeLoad("sonic-js", "/projects/sonic-js.png"),
    safeLoad("kirby-ts", "/projects/kirby-ts.png"),
    safeLoad("platformer-js", "/projects/platformer-js.png"),
  ]);

  await Promise.all([
    safeLoad("github-logo", "/logos/github-logo.png"),
    safeLoad("youtube-logo", "/logos/youtube-logo.png"),
    safeLoad("x-logo", "/logos/x-logo.png"),
    safeLoad("linkedin-logo", "/logos/linkedin-logo.png"),
    safeLoad("substack-logo", "/logos/substack-logo.png"),
    safeLoad("email-logo", "/logos/email-logo.png"),
    safeLoad("react-logo", "/logos/react-logo.png"),
    safeLoad("html-logo", "/logos/html-logo.png"),
    safeLoad("css-logo", "/logos/css-logo.png"),
    safeLoad("javascript-logo", "/logos/js-logo.png"),
    safeLoad("typescript-logo", "/logos/ts-logo.png"),
    safeLoad("tailwind-logo", "/logos/tailwind-logo.png"),
    safeLoad("python-logo", "/logos/python-logo.png"),
    safeLoad("nextjs-logo", "/logos/nextjs-logo.png"),
    safeLoad("postgres-logo", "/logos/postgres-logo.png"),
  ]);
}
