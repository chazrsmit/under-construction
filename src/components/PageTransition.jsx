import { useState, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import "./page-transition.css";

// --------------------------------
// ANIMATION SETTINGS
// --------------------------------

const transitionEase = [0.76, 0, 0.24, 1];

const verticalDuration = 0.65;
const horizontalDuration = 0.45;
const revealDuration = 0.7;

const coverDuration = verticalDuration + horizontalDuration;
const expansionPoint = verticalDuration / coverDuration;

// Same dimensions as the homepage rectangle
const rectangleLeft = "calc(16px + (100% - 32px) * .203)";
const rectangleRight = "21%";
const rectangleColor = "#ebebeb";

// --------------------------------
// NAVIGATION LOGIC
// --------------------------------

export function usePageTransition(navigate, isMobile) {
  const [phase, setPhase] = useState("idle");

  const destinationRef = useRef(null);
  const busyRef = useRef(false);

  const transitionTo = useCallback(
    (destination) => {
      if (isMobile) {
        navigate(destination);
        return;
      }

      if (busyRef.current) return;

      busyRef.current = true;
      destinationRef.current = destination;

      setPhase("cover");
    },
    [navigate, isMobile]
  );

  function handleCovered() {
    if (phase !== "cover") return;

    navigate(destinationRef.current);

    setPhase("reveal");
  }

  function handleRevealed() {
    busyRef.current = false;
    destinationRef.current = null;

    setPhase("idle");
  }

  return {
    phase,
    transitionTo,
    handleCovered,
    handleRevealed,
  };
}

// --------------------------------
// TRANSITION COMPONENT
// --------------------------------

export default function PageTransition({
  phase,
  onCovered,
  onRevealed,
}) {
  if (phase === "idle") return null;

  const isCovering = phase === "cover";

  return createPortal(
    <motion.div
      className="page-transition"
      aria-hidden="true"

      style={{
        position: "fixed",
        width: "auto",
        height: "auto",
        background: rectangleColor,
        zIndex: 110000,
      }}

      initial={{
        top: "100%",
        bottom: "0%",
        left: rectangleLeft,
        right: rectangleRight,
      }}

      animate={
        isCovering
          ? {
              top: ["100%", "0%", "0%"],
              bottom: "0%",
              left: [
                rectangleLeft,
                rectangleLeft,
                "0px",
              ],
              right: [
                rectangleRight,
                rectangleRight,
                "0%",
              ],
            }
          : {
              top: "0%",
              bottom: "100%",
              left: "0px",
              right: "0%",
            }
      }

      transition={
        isCovering
          ? {
              duration: coverDuration,
              times: [0, expansionPoint, 1],
              ease: [transitionEase, transitionEase],
            }
          : {
              duration: revealDuration,
              ease: transitionEase,
            }
      }

      onAnimationComplete={() => {
        if (phase === "cover") {
          onCovered();
        } else if (phase === "reveal") {
          onRevealed();
        }
      }}
    />,
    document.body
  );
}