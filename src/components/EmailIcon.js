// src/components/EmailIcon.js
import { PALETTE } from "../constants";
import { emailAtom, isEmailModalVisibleAtom, store } from "../store";
import { opacityTrickleDown } from "../utils";
import makeIcon from "./Icon";

export default function makeEmailIcon(
  k,
  parent,
  posVec2,
  imageData,
  subtitle,
  email
) {
  const [emailIcon, subtitleText] = makeIcon(
    k,
    parent,
    posVec2,
    imageData,
    subtitle
  );

  // Make the sprite itself collidable for clearer UX
  const w = imageData.width ?? 96;
  const h = imageData.height ?? 96;
  emailIcon.use(
    k.area({
      shape: new k.Rect(k.vec2(-w / 2, -h / 2), w, h),
    })
  );

  emailIcon.touchCooldown = 0;
  emailIcon.onUpdate(() => {
    emailIcon.touchCooldown = Math.max(0, emailIcon.touchCooldown - k.dt());
  });

  function openEmailModal() {
    // switch -> icon -> container (container has `interactable` flag)
    const container = emailIcon.parent;
    if (!container?.interactable) return;
    if (emailIcon.touchCooldown > 0) return;
    if (store.get(isEmailModalVisibleAtom)) return;

    emailIcon.touchCooldown = 0.3;
    store.set(isEmailModalVisibleAtom, true);
    store.set(emailAtom, email);
  }

  emailIcon.onCollide("player", openEmailModal);

  // Optional invisible switch under the icon (kept for parity)
  const emailSwitch = emailIcon.add([
    k.circle(30),
    k.color(k.Color.fromHex(PALETTE.color1)),
    k.anchor("center"),
    k.area(),
    k.pos(0, 150),
    k.opacity(0),
  ]);
  emailSwitch.onCollide("player", openEmailModal);

  opacityTrickleDown(parent, [subtitleText, emailSwitch]);
  return emailIcon;
}


// // src/components/EmailIcon.js
// import { PALETTE } from "../constants";
// import { emailAtom, isEmailModalVisibleAtom, store } from "../store";
// import { opacityTrickleDown } from "../utils";
// import makeIcon from "./Icon";

// export default function makeEmailIcon(
//   k,
//   parent,
//   posVec2,
//   imageData,
//   subtitle,
//   email
// ) {
//   const [emailIcon, subtitleText] = makeIcon(
//     k, parent, posVec2, imageData, subtitle
//   );

//   emailIcon.use(k.area());

//   const open = () => {
//     if (!emailIcon.parent?.interactable) return;
//     store.set(emailAtom, email);
//     store.set(isEmailModalVisibleAtom, true);
//   };
//   emailIcon.onClick(open);

//   if (emailIcon.onHoverUpdate) {
//     emailIcon.onHoverUpdate(() => k.setCursor?.("pointer"));
//     emailIcon.onHoverEnd?.(() => k.setCursor?.("default"));
//   }

//   opacityTrickleDown(parent, [subtitleText]);
//   return emailIcon;
// }
