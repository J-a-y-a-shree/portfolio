import { PALETTE } from "../constants";

export default function makeSection(k, posVec2, sectionName) {
  const section = k.add([
    k.rect(200, 200, { radius: 10 }),
    k.anchor("center"),
    k.pos(posVec2),
    k.color(PALETTE.color1),
    k.area(),            // simple; uses the rect's geometry
    sectionName,
  ]);

  section.add([
    k.text(sectionName, { font: "ibm-bold", size: 64 }),
    k.color(k.Color.fromHex(PALETTE.color1)),
    k.anchor("center"),
    k.pos(0, -150),
  ]);

  return section;
}