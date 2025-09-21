// src/components/ProjectCard.js
import { PALETTE } from "../constants";
import {
  isProjectModalVisibleAtom,
  chosenProjectDataAtom,
  store,
} from "../store";
import { opacityTrickleDown } from "../utils";

export default function makeProjectCard(k, parent, posVec2, data, thumbnail) {
  const IMG_W = 640;
  const IMG_H = 360;

  const DOT_R = 18;
  const DOT_GAP = 12;

  const card = parent.add([
    k.anchor("center"),
    k.pos(posVec2),
    k.opacity(0),
    k.offscreen({ hide: true, distance: 300 }),
  ]);

  const maskComp = k.mask ? k.mask("intersect") : null;
  const cardMask = card.add([
    k.rect(IMG_W, IMG_H, { radius: 10 }),
    k.anchor("center"),
    ...(maskComp ? [maskComp] : []),
    k.opacity(0),
  ]);

  const image = cardMask.add([
    k.sprite(thumbnail, { width: IMG_W, height: IMG_H }),
    k.anchor("center"),
    k.opacity(0),
  ]);

  // make sure walking into the image can’t trigger anything
  card.collisionIgnore = ["player"];
  cardMask.collisionIgnore = ["player"];
  image.collisionIgnore = ["player"];

  const cardTitle = card.add([
    k.text(data.title, {
      font: "ibm-bold",
      size: 28,
      width: IMG_W,
      lineSpacing: 10,
      align: "center",
    }),
    k.color(k.Color.fromHex(PALETTE.color1)),
    k.anchor("center"),
    k.pos(0, IMG_H / 2 + 42),
    k.opacity(0),
  ]);

  // ---------- the ONLY trigger: the round bullet at the right ----------
  const bulletX = IMG_W / 2 + DOT_R + DOT_GAP;
  const bullet = card.add([
    k.pos(bulletX, 0),
    k.circle(DOT_R),
    k.anchor("center"),
    k.area({ isStatic: true }),
    k.color(k.Color.fromHex(PALETTE.color1)),
    k.opacity(0),
    "project-bullet",
    "hover-pointer", // <— mark as hoverable for the global cursor manager
  ]);

  const openProjectModal = () => {
    if (!card.parent?.interactable) return;
    store.set(isProjectModalVisibleAtom, true);
    store.set(chosenProjectDataAtom, data);
  };

  if (typeof bullet.onClick === "function") bullet.onClick(openProjectModal);

  opacityTrickleDown(parent, [cardMask, image, cardTitle, bullet]);
  return card;
}
