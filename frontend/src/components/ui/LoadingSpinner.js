"use client";

import React from "react";
import { Loader2 } from "lucide-react";

export default function LoadingSpinner({
  size = "md",
  message = "Loading live data from newsroom engine...",
  fullScreen = false,
}) {
  const sizeClasses = {
    sm: "w-5 h-5",
    md: "w-8 h-8",
    lg: "w-12 h-12",
  };

  const spinner = (
    <div className="flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-300">
      <div className="relative mb-3">
        <Loader2
          className={`${sizeClasses[size] || sizeClasses.md} text-[#FF5A36] animate-spin`}
        />
      </div>
      {message && (
        <p className="text-xs font-semibold text-[#AAA5A0] tracking-wide animate-pulse">
          {message}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-[400px] w-full flex items-center justify-center">
        {spinner}
      </div>
    );
  }

  return spinner;
}

