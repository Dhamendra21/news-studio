"use client";

import React, { useState } from "react";
import {
  Flame,
  ChevronDown,
  ChevronUp,
  CheckSquare,
  Square,
  HelpCircle,
  Lightbulb,
  Beaker,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Layers,
  Database,
} from "lucide-react";

export default function GrowthActionPlan({ recommendations = [] }) {
  const rawRecs = recommendations || [];

  // Local checklist state by rec.id / index
  const [completedSteps, setCompletedSteps] = useState({});
  // Expanded/collapsed recommendation cards (first one open by default)
  const [expandedCards, setExpandedCards] = useState({ 0: true });

  const toggleExpand = (index) => {
    setExpandedCards((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const toggleStep = (recId, stepIndex) => {
    const key = `${recId}-${stepIndex}`;
    setCompletedSteps((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case "HIGH":
        return "bg-red-500/10 text-red-400 border-red-500/20";
      case "MEDIUM":
        return "bg-[#FF5A36]/10 text-[#FF5A36] border-[#FF5A36]/20";
      case "LOW":
      default:
        return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    }
  };

  const getEvidenceBadge = (evidenceType, confidence) => {
    if (evidenceType === "MEASURED" || confidence === "DATA_BACKED" || confidence === "HIGH") {
      return {
        text: "MEASURED TELEMETRY",
        cls: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      };
    }
    return {
      text: "HYPOTHESIS / EXPERIMENT",
      cls: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    };
  };

  return (
    <div className="bg-[#202124] border border-[#3B3B3F] rounded-2xl p-6 mb-8 shadow-sm">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-[#3B3B3F]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-7 h-7 rounded-lg bg-[#FF5A36]/10 text-[#FF5A36] border border-[#FF5A36]/30 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <h2 className="font-heading font-extrabold text-base text-[#F7F4EF]">
              Section F — Growth Action Plan & Tactical Initiatives
            </h2>
          </div>
          <p className="text-[11px] text-[#AAA5A0]">
            Evidence-based recommendations derived from real channel telemetry and structured newsroom experiments
          </p>
        </div>

        <div className="text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full flex items-center gap-1.5 self-start sm:self-auto">
          <ShieldCheck className="w-3.5 h-3.5" />
          Editorial Verification Mandatory
        </div>
      </div>

      {rawRecs.length > 0 ? (
        <div className="space-y-4">
          {rawRecs.map((rec, index) => {
            const isExpanded = Boolean(expandedCards[index]);
            const recId = rec.id || `rec-${index}`;

            // Normalize fields safely across new schema and legacy schemas
            const reasonExplanation =
              rec.dataBackedReason?.explanation ||
              rec.whyThisMatters?.explanation ||
              rec.reason ||
              rec.summary ||
              "Insufficient analytics data — treat this recommendation as an editorial hypothesis and experiment.";

            const supportingMetrics =
              rec.dataBackedReason?.supportingMetrics ||
              rec.whyThisMatters?.supportingMetrics ||
              [];

            const actionDescription =
              rec.suggestedAction?.description ||
              rec.action ||
              rec.learnTheConcept?.whyItWorks ||
              rec.summary ||
              "Test this editorial adjustment on upcoming news stories and compare audience response.";

            const actionExample =
              rec.suggestedAction?.example ||
              (rec.practicalExample
                ? `Before: "${rec.practicalExample.before || ""}" → After: "${rec.practicalExample.after || ""}"`
                : null);

            let actionSteps =
              rec.suggestedAction?.steps ||
              rec.implementationSteps ||
              [];

            if (!Array.isArray(actionSteps) || actionSteps.length === 0) {
              if (rec.action) {
                actionSteps = [rec.action];
              } else {
                actionSteps = [
                  "Select a relevant regional news development.",
                  "Structure the opening hook to communicate core facts in sentence #1.",
                  "Review video retention curves 7 days post-broadcast.",
                ];
              }
            }

            const expectedOutcome =
              rec.expectedOutcome ||
              "Evaluate potential impact on audience retention or discovery.";

            const measurementMethod =
              rec.measurementMethod ||
              (rec.experiment
                ? `${rec.experiment.durationDays || 14}-day test on ${rec.experiment.targetCount || 5} uploads`
                : "Compare with previous comparable uploads.");

            const evidence = getEvidenceBadge(rec.evidenceType, rec.confidence);

            return (
              <div
                key={recId}
                className="rounded-xl bg-[#171719] border border-[#3B3B3F] hover:border-[#FF5A36]/40 transition-all overflow-hidden"
              >
                {/* Collapsed Top Header (Always Visible) */}
                <div
                  onClick={() => toggleExpand(index)}
                  className="p-5 cursor-pointer flex items-start justify-between gap-4 select-none"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getPriorityBadge(
                          rec.priority
                        )}`}
                      >
                        {rec.priority || "MEDIUM"} PRIORITY
                      </span>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${evidence.cls}`}
                      >
                        {evidence.text}
                      </span>

                      {rec.category && (
                        <span className="text-[10px] uppercase font-mono text-[#AAA5A0] bg-[#202124] px-2 py-0.5 rounded border border-[#3B3B3F]/60">
                          {rec.category}
                        </span>
                      )}
                    </div>

                    <h3 className="font-heading font-extrabold text-sm sm:text-base text-[#F7F4EF] mb-1 leading-snug">
                      {rec.title}
                    </h3>

                    <p className="text-xs text-[#AAA5A0] line-clamp-2">
                      {rec.summary || reasonExplanation}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="p-1.5 rounded-lg bg-[#202124] text-[#AAA5A0] hover:text-[#F7F4EF] border border-[#3B3B3F] transition-colors"
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Expanded Deep-Dive Explanation Panel */}
                {isExpanded && (
                  <div className="px-5 pb-5 pt-2 border-t border-[#3B3B3F]/60 space-y-5 animate-in fade-in duration-200">
                    {/* 1. DATA-BACKED REASON & SUGGESTED ACTION (Now always populated) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Left: Data-Backed Reason */}
                      <div className="p-4 rounded-xl bg-[#202124] border border-[#3B3B3F] flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 mb-2">
                            <Flame className="w-4 h-4 text-[#FF5A36]" />
                            <span className="text-[11px] font-bold text-[#FF5A36] uppercase tracking-wider">
                              Data-Backed Reason
                            </span>
                          </div>
                          <p className="text-xs text-[#E5E5E5] leading-relaxed mb-3">
                            {reasonExplanation}
                          </p>
                        </div>

                        {supportingMetrics.length > 0 && (
                          <div className="pt-2.5 border-t border-[#3B3B3F]/60 space-y-1.5">
                            <span className="text-[10px] uppercase font-bold text-[#AAA5A0] block">
                              Observed Evidence ({supportingMetrics[0]?.period || "Last 30 days"}):
                            </span>
                            {supportingMetrics.map((m, mIdx) => (
                              <div
                                key={mIdx}
                                className="flex items-center justify-between text-xs bg-[#171719] px-2.5 py-1.5 rounded-lg border border-[#3B3B3F]/50"
                              >
                                <span className="text-[#AAA5A0]">{m.metric || m.label}:</span>
                                <span className="font-bold text-[#F7F4EF]">
                                  {typeof m.value === "number"
                                    ? m.value.toLocaleString()
                                    : m.value}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Right: Suggested Action */}
                      <div className="p-4 rounded-xl bg-[#202124] border border-[#3B3B3F] flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 mb-2">
                            <Sparkles className="w-4 h-4 text-emerald-400" />
                            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                              Suggested Action
                            </span>
                          </div>
                          <p className="text-xs text-[#E5E5E5] leading-relaxed mb-3 font-medium">
                            {actionDescription}
                          </p>
                        </div>

                        {actionExample && (
                          <div className="p-2.5 rounded-lg bg-[#171719] border border-[#3B3B3F]/70 text-[11px] text-[#AAA5A0]">
                            <strong className="text-amber-400 block mb-0.5">Editorial Example:</strong>
                            <span className="italic leading-relaxed">{actionExample}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 2. Step-by-Step Action Checklist */}
                    {actionSteps.length > 0 && (
                      <div className="p-4 rounded-xl bg-[#202124] border border-[#3B3B3F]">
                        <h4 className="text-xs font-bold text-[#F7F4EF] uppercase tracking-wide mb-3 flex items-center gap-1.5">
                          <CheckSquare className="w-4 h-4 text-emerald-400" />
                          Implementation Checklist
                        </h4>
                        <div className="space-y-2">
                          {actionSteps.map((step, sIdx) => {
                            const isChecked = Boolean(
                              completedSteps[`${recId}-${sIdx}`]
                            );
                            return (
                              <div
                                key={sIdx}
                                onClick={() => toggleStep(recId, sIdx)}
                                className={`flex items-start gap-2.5 p-2.5 rounded-lg cursor-pointer transition-all ${
                                  isChecked
                                    ? "bg-emerald-500/10 text-emerald-300 line-through"
                                    : "bg-[#171719] hover:bg-[#292A2E] text-[#E5E5E5]"
                                }`}
                              >
                                {isChecked ? (
                                  <CheckSquare className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                                ) : (
                                  <Square className="w-4 h-4 text-[#AAA5A0] flex-shrink-0 mt-0.5" />
                                )}
                                <span className="text-xs leading-relaxed select-none">
                                  {step}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 3. Expected Outcome & Measurement Method Footer */}
                    <div className="p-3 bg-[#171719] rounded-xl border border-[#3B3B3F] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-[#FF5A36] flex-shrink-0" />
                        <div>
                          <strong className="text-[#F7F4EF]">Expected Outcome: </strong>
                          <span className="text-[#AAA5A0]">{expectedOutcome}</span>
                        </div>
                      </div>

                      <div className="text-[11px] text-[#AAA5A0] sm:text-right">
                        <strong>Measurement: </strong>
                        <span>{measurementMethod}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-12 text-center border border-dashed border-[#3B3B3F] rounded-xl text-xs text-[#AAA5A0]">
          <Lightbulb className="w-8 h-8 mx-auto mb-2 opacity-50" />
          No growth recommendations generated in this report.
        </div>
      )}
    </div>
  );
}
