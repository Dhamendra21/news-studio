"use client";

import React from "react";

export default function FormattedMarkdown({ content }) {
  if (!content) return null;

  // Split lines
  const lines = content.split("\n");
  const renderedElements = [];
  let currentList = [];

  const flushList = (keyPrefix) => {
    if (currentList.length > 0) {
      renderedElements.push(
        <ul key={`${keyPrefix}-list`} className="space-y-1.5 my-2 pl-4 list-disc marker:text-[#FF5A36]">
          {currentList.map((item, idx) => (
            <li key={idx} className="text-xs text-[#E5E5E5] leading-relaxed">
              {formatInline(item)}
            </li>
          ))}
        </ul>
      );
      currentList = [];
    }
  };

  const formatInline = (text) => {
    // Bold text **word**
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={index} className="font-bold text-[#F7F4EF]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();

    // Check if empty line
    if (!trimmed) {
      flushList(index);
      return;
    }

    // Headers
    if (trimmed.startsWith("### ")) {
      flushList(index);
      renderedElements.push(
        <h4
          key={index}
          className="font-heading font-bold text-sm text-[#FF5A36] mt-4 mb-2 tracking-wide uppercase"
        >
          {trimmed.slice(4)}
        </h4>
      );
      return;
    }

    if (trimmed.startsWith("## ")) {
      flushList(index);
      renderedElements.push(
        <h3
          key={index}
          className="font-heading font-extrabold text-base text-[#F7F4EF] mt-5 mb-2 pb-1 border-b border-[#3B3B3F]"
        >
          {trimmed.slice(3)}
        </h3>
      );
      return;
    }

    if (trimmed.startsWith("# ")) {
      flushList(index);
      renderedElements.push(
        <h2
          key={index}
          className="font-heading font-extrabold text-lg text-[#F7F4EF] mt-6 mb-3 pb-2 border-b border-[#FF5A36]/40"
        >
          {trimmed.slice(2)}
        </h2>
      );
      return;
    }

    // Numbered or Section Headers like "1. CHANNEL OVERVIEW"
    if (/^\d+\.\s+[A-Z\s]+$/.test(trimmed)) {
      flushList(index);
      renderedElements.push(
        <div
          key={index}
          className="mt-6 mb-2 px-3 py-1.5 rounded-lg bg-[#292A2E] border-l-4 border-[#FF5A36]"
        >
          <h3 className="font-heading font-extrabold text-xs tracking-wider text-[#F7F4EF] uppercase">
            {trimmed}
          </h3>
        </div>
      );
      return;
    }

    // List items (* or -)
    if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
      currentList.push(trimmed.slice(2));
      return;
    }

    // Regular paragraphs
    flushList(index);
    renderedElements.push(
      <p key={index} className="text-xs text-[#D1D1D1] leading-relaxed my-2">
        {formatInline(trimmed)}
      </p>
    );
  });

  flushList("final");

  return <div className="space-y-1">{renderedElements}</div>;
}

