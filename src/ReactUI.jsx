import CameraController from "./reactComponents/CameraController";
import EmailModal from "./reactComponents/EmailModal.jsx";
import ProjectModal from "./reactComponents/ProjectModal.jsx";
import SocialModal from "./reactComponents/SocialModal.jsx";
export default function ReactUI() {
  return (
    <>
    <p
  className="controls-message"
  style={{ fontSize: '40px' }}  // increase as you like
>
  Tap/Click around to move
</p>
    <CameraController />
    <EmailModal />
    <ProjectModal />
    <SocialModal />
    </>
  );
}
