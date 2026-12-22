"use client";

import { useEffect, useState, useRef } from "react";

interface TimerProps {
  initialSeconds: number;
  onComplete: () => void;
  isActive: boolean;
}

export default function Timer({ initialSeconds, onComplete, isActive }: TimerProps) {
  const [timeLeft, setTimeLeft] = useState(initialSeconds);
  const onCompleteRef = useRef(onComplete);
  const hasCompletedRef = useRef(false);

  // Keep ref up to date without re-running the interval
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Reset timer when not active or when problem changes
  useEffect(() => {
    if (!isActive) {
      setTimeLeft(initialSeconds);
      hasCompletedRef.current = false;
    }
  }, [initialSeconds, isActive]);

  // High-accuracy countdown using wall-clock anchoring
  useEffect(() => {
    if (!isActive) return;

    const targetEndTime = Date.now() + initialSeconds * 1000;

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((targetEndTime - Date.now()) / 1000));
      setTimeLeft(remaining);

      if (remaining <= 0 && !hasCompletedRef.current) {
        hasCompletedRef.current = true;
        clearInterval(interval);
        onCompleteRef.current();
      }
    }, 100); // 100ms precision

    return () => clearInterval(interval);
  }, [isActive, initialSeconds]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progress = initialSeconds > 0 ? (timeLeft / initialSeconds) * 100 : 0;
  const isUrgent = timeLeft < 60;
  const isCritical = timeLeft < 30;

  const strokeWidth = 6;
  const mobileR = 72;
  const desktopR = 96;

  return (
    <div className="flex flex-col items-center">
      <div className="relative mb-4 md:mb-6 flex h-40 w-40 md:h-52 md:w-52 items-center justify-center">
        {/* Ambient glow */}
        <div
          className={`absolute inset-0 rounded-full blur-xl md:blur-2xl transition-all duration-500 ${
            isCritical
              ? "bg-red-500/20"
              : isUrgent
              ? "bg-orange-500/15"
              : "bg-rose-500/10"
          }`}
        />

        {/* Background ring */}
        <div className="absolute inset-0 rounded-full bg-[#0d0d0f] border border-white/[0.06]" />

        {/* SVG — Mobile */}
        <svg className="absolute inset-0 h-full w-full -rotate-90 transform md:hidden">
          <circle
            cx="80" cy="80" r={mobileR}
            fill="none"
            className="stroke-white/[0.04]"
            strokeWidth={strokeWidth}
          />
          <circle
            cx="80" cy="80" r={mobileR}
            fill="none"
            className={`transition-all duration-1000 ease-linear ${
              isCritical ? "stroke-red-500" : isUrgent ? "stroke-orange-500" : "stroke-rose-500"
            }`}
            strokeWidth={strokeWidth}
            strokeDasharray={2 * Math.PI * mobileR}
            strokeDashoffset={2 * Math.PI * mobileR * (1 - progress / 100)}
            strokeLinecap="round"
          />
        </svg>

        {/* SVG — Desktop */}
        <svg className="absolute inset-0 h-full w-full -rotate-90 transform hidden md:block">
          <circle
            cx="104" cy="104" r={desktopR}
            fill="none"
            className="stroke-white/[0.04]"
            strokeWidth={strokeWidth + 2}
          />
          <circle
            cx="104" cy="104" r={desktopR}
            fill="none"
            className={`transition-all duration-1000 ease-linear ${
              isCritical ? "stroke-red-500" : isUrgent ? "stroke-orange-500" : "stroke-rose-500"
            }`}
            strokeWidth={strokeWidth + 2}
            strokeDasharray={2 * Math.PI * desktopR}
            strokeDashoffset={2 * Math.PI * desktopR * (1 - progress / 100)}
            strokeLinecap="round"
          />
        </svg>

        {/* Time display */}
        <div className="relative flex flex-col items-center z-10">
          <span
            className={`font-mono text-4xl md:text-5xl font-semibold tracking-tight transition-colors ${
              isCritical ? "text-red-500" : isUrgent ? "text-orange-400" : "text-white"
            }`}
          >
            {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
          </span>
          <span className="text-[10px] md:text-xs font-medium text-zinc-600 uppercase tracking-wider mt-0.5 md:mt-1">
            remaining
          </span>
        </div>
      </div>
    </div>
  );
}
