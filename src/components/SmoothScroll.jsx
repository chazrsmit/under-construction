import { forwardRef, useMemo } from "react";
import { ReactLenis } from "lenis/react";
import { useReducedMotion } from "framer-motion";
import "lenis/dist/lenis.css";

// Each instance owns its own scroll container. Touch stays native.
const SmoothScroll = forwardRef(function SmoothScroll({ children, className, ...props }, ref) {
  const reducedMotion = useReducedMotion();
  const options = useMemo(() => ({
    lerp: 0.1,
    smoothWheel: !reducedMotion,
    syncTouch: false,
    autoResize: true,
  }), [reducedMotion]);
  return (
    <ReactLenis ref={ref} className={className} options={options} {...props}>
      {children}
    </ReactLenis>
  );
});
export default SmoothScroll;
