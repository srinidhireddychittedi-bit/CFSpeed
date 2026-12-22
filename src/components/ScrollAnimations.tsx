"use client";

import { useEffect, useRef, useState, ReactNode } from "react";

interface ScrollFadeProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

/** Fade-in + slide-up on scroll. Respects prefers-reduced-motion. */
export function ScrollFade({ children, className = "", delay = 0 }: ScrollFadeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReduced(mq.matches);
    if (mq.matches) {
      setIsVisible(true);
      return;
    }

    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => setIsVisible(true), delay);
          observer.unobserve(el);
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -10% 0px" }
    );

    observer.observe(el);

    // Failsafe: ensure content is visible even if observer never fires
    const failsafe = setTimeout(() => setIsVisible(true), 600 + delay);

    return () => {
      observer.disconnect();
      clearTimeout(failsafe);
    };
  }, [delay]);

  return (
    <div
      ref={ref}
      className={className}
      style={
        prefersReduced
          ? {}
          : {
              opacity: isVisible ? 1 : 0,
              transform: isVisible ? "translateY(0)" : "translateY(20px)",
              transition: "opacity 0.7s cubic-bezier(0.16,1,0.3,1), transform 0.7s cubic-bezier(0.16,1,0.3,1)",
              willChange: "opacity, transform",
            }
      }
    >
      {children}
    </div>
  );
}

/** Scale-in on scroll. Respects prefers-reduced-motion. */
export function ScrollScale({ children, className = "", delay = 0 }: ScrollFadeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReduced(mq.matches);
    if (mq.matches) {
      setIsVisible(true);
      return;
    }

    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => setIsVisible(true), delay);
          observer.unobserve(el);
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);

    const failsafe = setTimeout(() => setIsVisible(true), 600 + delay);

    return () => {
      observer.disconnect();
      clearTimeout(failsafe);
    };
  }, [delay]);

  return (
    <div
      ref={ref}
      className={className}
      style={
        prefersReduced
          ? {}
          : {
              opacity: isVisible ? 1 : 0,
              transform: isVisible ? "scale(1)" : "scale(0.98)",
              transition: "opacity 0.6s cubic-bezier(0.16,1,0.3,1), transform 0.6s cubic-bezier(0.16,1,0.3,1)",
              willChange: "opacity, transform",
            }
      }
    >
      {children}
    </div>
  );
}
