// src/components/WorkExperienceCard.js
import { PALETTE } from "../constants";
import { opacityTrickleDown } from "../utils";

export default function makeWorkExperienceCard(
  k,
  parent,
  posVec2,
  cardHeight,          // comes from exp.cardHeight in your JSON
  roleData
) {
  const BOX_W  = 800;   // same width as before
  const RADIUS = 8;
  const PAD    = 24;
  const BORDER = 4;

  // Root (TOP-LEFT anchored so the position never shifts)
  const card = parent.add([
    k.pos(posVec2),
    k.opacity(0),
    k.z(5),
    k.offscreen({ hide: true, distance: 300 }),
  ]);

  // Background rectangle (also top-left)
  const bg = card.add([
    k.rect(BOX_W, cardHeight, { radius: RADIUS }),
    k.outline(BORDER, k.Color.fromHex(PALETTE.color1)),
    k.color(k.Color.fromHex(PALETTE.color2)),
    k.area(), // optional, keeps hitbox equal to the box
    k.opacity(0),
  ]);

  // Inner content group with padding (top-left origin)
  const inner = card.add([
    k.pos(PAD, PAD),
  ]);
  const innerWidth = BOX_W - PAD * 2;

  // Title
  const title = inner.add([
    k.text(roleData.title ?? "", {
      font: "ibm-bold",
      size: 32,
      width: innerWidth,
    }),
    k.color(k.Color.fromHex(PALETTE.color1)),
    k.opacity(0),
  ]);

  // Company & dates line
  const companyLine = [
    roleData.company?.name ?? "",
    roleData.company?.startDate && roleData.company?.endDate
      ? ` — ${roleData.company.startDate}–${roleData.company.endDate}`
      : "",
  ].join("");

  const company = inner.add([
    k.text(companyLine, {
      font: "ibm-regular",
      size: 20,
      width: innerWidth,
    }),
    k.color(k.Color.fromHex(PALETTE.color1)),
    k.pos(0, title.height + 10),
    k.opacity(0),
  ]);

  // Description (already bullet-formatted in your JSON)
  const description = inner.add([
    k.text(roleData.description ?? "", {
      font: "ibm-regular",
      size: 22,        // slightly smaller so long bullets fit better
      width: innerWidth,
      lineSpacing: 8,
    }),
    k.color(k.Color.fromHex(PALETTE.color1)),
    k.pos(0, title.height + 10 + company.height + 14),
    k.opacity(0),
  ]);

  // Auto-grow the background to fit content (top-left stays fixed)
  card.onAdd(() => {
    const contentH =
      PAD + title.height + 10 + company.height + 14 + description.height + PAD;

    if (contentH > cardHeight) {
      bg.height = contentH;                   // extend downward
      // (top-left corner unchanged thanks to top-left anchoring)
    }
  });

  // Fade all parts together
  opacityTrickleDown(parent, [bg, title, company, description]);

  return card;
}
