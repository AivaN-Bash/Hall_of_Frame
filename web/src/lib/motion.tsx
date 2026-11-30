import * as React from "react";
import { motion, type Transition } from "motion/react";

/**
 * Apple-style quintic deceleration curve: brisk launch, weightless settle.
 */
export const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Critically damped tactile spring for layout indicators, pills, and cards.
 */
export const APPLE_SPRING: Transition = {
  type: "spring",
  stiffness: 360,
  damping: 34,
  mass: 0.85,
};

/**
 * Slower cinematic spring suited for modals and focal hero elements.
 */
export const APPLE_SPRING_GENTLE: Transition = {
  type: "spring",
  stiffness: 240,
  damping: 30,
  mass: 1,
};

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}

/**
 * Smooth scroll-triggered reveal with subtle vertical glide and focus-in.
 */
export function Reveal({ children, delay = 0, y = 18, className }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y, filter: "blur(4px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.65, delay, ease: APPLE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Route-level Apple fade/glide transition wrapper.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.38, ease: APPLE_EASE }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Minimal geometric triquetra motif inspired by DARK (Winden).
 */
export function TriquetraMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M16 4C21.5 11.5 21.5 20.5 16 27.5C10.5 20.5 10.5 11.5 16 4Z" />
      <path d="M5.5 22.5C14.5 22.5 22 18 26.5 10.5C17.5 10.5 10 15 5.5 22.5Z" />
      <path d="M26.5 22.5C22 15 14.5 10.5 5.5 10.5C10 18 17.5 22.5 26.5 22.5Z" />
      <circle cx="16" cy="16.5" r="7.5" strokeOpacity="0.45" />
    </svg>
  );
}
