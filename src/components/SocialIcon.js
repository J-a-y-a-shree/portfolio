// src/components/SocialIcon.js
import { PALETTE } from "../constants";
import {
  isSocialModalVisibleAtom,
  selectedLinkAtom,
  selectedLinkDescriptionAtom,
  store,
} from "../store";
import makeIcon from "./Icon";

function openSocialModal(link, description) {
  store.set(isSocialModalVisibleAtom, true);
  store.set(selectedLinkAtom, link);
  store.set(selectedLinkDescriptionAtom, description);
}

export default function makeSocialIcon(
  k,
  parent,
  posVec2,
  imageData,
  subtitle,
  link,
  description
) {
  // Sprite + subtitle (whatever your makeIcon draws)
  const [icon, subtitleText] = makeIcon(k, parent, posVec2, imageData, subtitle);

  // Do NOT let player collisions or the icon itself trigger anything
  icon.collisionIgnore = ["player"];
  subtitleText.collisionIgnore = ["player"];

  // Ensure the icon itself is NOT a click surface (only our invisible area is)
  // (No icon.use(k.area(...)) here on purpose.)

  // --- Invisible click target: area only, NO draw component ---
  // This won’t be affected by your fade-in loop because there’s nothing to draw.
  const w = imageData?.width ?? 120;
  const h = imageData?.height ?? 120;

  const clickTarget = icon.add([
    k.area({
      isStatic: true,
      shape: new k.Rect(k.vec2(-w / 2, -h / 2), w, h),
    }),
    "hover-pointer", // your global cursor manager can flip to pointer on hover
  ]);

  // Click = open modal (only after section is revealed)
  if (typeof clickTarget.onClick === "function") {
    clickTarget.onClick(() => {
      if (!icon.parent?.interactable) return;
      openSocialModal(link, description);
    });
  }

  // Nothing on collide/hover needed; pointer styling handled globally via tag.
  return icon;
}
