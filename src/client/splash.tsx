import "./index.css";
import { StrictMode } from "react";
import type { MouseEvent } from "react";
import { createRoot } from "react-dom/client";
import { requestExpandedMode } from "@devvit/web/client";

function Splash() {
  const startGame = (event: MouseEvent<HTMLButtonElement>) => {
    try {
      requestExpandedMode(event.nativeEvent, "game");
    } catch (error) {
      console.error("Could not open the game:", error);
    }
  };

  return (
    <main className="shortcut-splash">
      <div className="splash-content">
        <div className="splash-brand">
          <span className="splash-logo">r/</span>
          <span>REDDIT DAILY GAME</span>
        </div>

        <div className="splash-art" aria-hidden="true">
          <span className="splash-route-line" />
          <span className="splash-route-vertical" />
          <span className="splash-node splash-start">S</span>
          <span className="splash-node splash-upvote">▲</span>
          <span className="splash-node splash-goal">r/</span>
        </div>

        <p className="splash-kicker">TODAY’S COMMUNITY MAZE</p>
        <h1>
          Snoo’s <span>Shortcut</span>
        </h1>
        <p className="splash-description">
          Find your way through the comment maze, collect upvotes, and reach
          today’s fresh thread.
        </p>

        <button className="splash-play" type="button" onClick={startGame}>
          Play today’s maze <span aria-hidden="true">→</span>
        </button>

        <p className="splash-footer">
          Same maze for everyone. Compare your route in the comments!
        </p>
      </div>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Splash />
  </StrictMode>,
);