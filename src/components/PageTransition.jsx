import { useState, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import "./page-transition.css";

const transitionEase = [0.76, 0, 0.24, 1];

export function usePageTransition(navigate, isMobile, activeProject) {
  const [phase, setPhase] = useState("idle");
  const [direction, setDirection] = useState("vertical");

  const destinationRef = useRef(null);
  const busyRef = useRef(false);

  const transitionTo = useCallback(
    (destination, requestedDirection = "next") => {
      if (isMobile) {
        navigate(destination);
        return;
      }

      if (busyRef.current || destination === (activeProject ? `/project/${activeProject}` : "/")) return;

      setDirection(activeProject && destination.startsWith("/project/")
        ? requestedDirection : "vertical");

      busyRef.current = true;
      destinationRef.current = destination;

      setPhase("cover");
    },
    [navigate, isMobile, activeProject]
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
    direction,
    transitionTo,
    handleCovered,
    handleRevealed,
  };
}

export default function PageTransition({
  phase,
  direction = "vertical",
  onCovered,
  onRevealed,
}) {
  if (phase === "idle") return null;

  const horizontal = direction !== "vertical";
  const start = direction === "previous" ? "100%" : "-100%";
  const end = direction === "previous" ? "-100%" : "100%";

  return createPortal(
    <motion.div
      className="page-transition"
      aria-hidden="true"
      initial={horizontal ? { x: start, y: 0 } : { x: 0, y: "100%" }}
      animate={horizontal
        ? { x: phase === "cover" ? "0%" : end, y: 0 }
        : { x: 0, y: phase === "cover" ? "0%" : "-100%" }}
      transition={{
        duration: horizontal
          ? (phase === "cover" ? 0.48 : 0.7)
          : (phase === "cover" ? 0.8 : 0.95),

        delay: phase === "reveal" ? 0.15 : 0,

        ease: transitionEase,
      }}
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