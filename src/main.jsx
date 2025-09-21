import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import ReactUI from "./ReactUI";
import { Provider } from "jotai";
import { store } from "./store";
import initGame from "./initGame";
import { startCheckerBackground } from "./bgCanvas";

const ui = document.getElementById("ui");
const root = createRoot(ui);
root.render(
  <StrictMode>
    <Provider store={store}>
      <ReactUI />
    </Provider>
  </StrictMode>
);

// Initialize the checkerboard background
startCheckerBackground();

initGame();

// App ready: show UI controls
document.body.classList.remove("app-not-ready");