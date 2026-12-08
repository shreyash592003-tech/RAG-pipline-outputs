import React, { useState } from 'react';
import {
  PROCEDURE_STEPS,
  EDGE_CASE_PLAYBOOKS
} from '../data/protocolData';
import { ArrowRight, AlertTriangle, Copy, Check } from 'lucide-react';

export default function ProcedureSection() {
  const [activePlaybookId, setActivePlaybookId] = useState<string>(
    EDGE_CASE_PLAYBOOKS[0].id
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activePlaybook =
    EDGE_CASE_PLAYBOOKS.find((p) => p.id === activePlaybookId) ||
    EDGE_CASE_PLAYBOOKS[0];

  const handleCopyPattern = (id: string, text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    });
  };

  return (
    <section
      id="procedure"
      className="py-16 md:py-20 border-b border-slate-200 bg-white scroll-mt-16"
    >
      <div className="max-w-[1200px] mx-auto px-6">
        {/* Section Heading */}
        <div className="max-w-3xl pb-10 border-b border-slate-200">
          <p className="text-xs font-mono text-slate-500 mb-2">
            Section 02 · Standard Operating Procedure
          </p>
          <h2 className="font-editorial text-3xl md:text-4xl font-medium text-slate-900 tracking-tight text-balance">
            Step-by-Step Analyst Verification Procedure
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Follow this six-stage operational sequence whenever auditing a new RAG output.
            The workflow enforces source-first inspection to counter anchoring bias and
            pairs automated deterministic pre-checks with binding human sign-off.
          </p>
        </div>

        {/* Automated + Human Verification Pipeline Architecture Diagram */}
        <div className="py-10 border-b border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
            <h3 className="text-base font-semibold text-slate-900">
              Automated Pre-Check & Human Verification Pipeline
            </h3>
            <span className="text-xs text-slate-500 font-mono">
              Target End-to-End Audit Time: 4–6 minutes per high-stakes response
            </span>
          </div>

          <div className="bg-[#F8F9FB] border border-slate-200 rounded-lg p-5 md:p-6 overflow-x-auto">
            <div className="min-w-[820px] grid grid-cols-4 gap-4 items-stretch">
              {/* Stage 1 */}
              <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono text-slate-500">Stage 01 · Input</div>
                  <div className="mt-1 text-sm font-semibold text-slate-900">
                    RAG Response Bundle
                  </div>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                    User query, ranked retrieved passages <span className="font-mono">[P1..Pn]</span> with document metadata, and generated candidate answer.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
                  <span>Source-first triage</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                </div>
              </div>

              {/* Stage 2 */}
              <div className="bg-white border border-blue-200 rounded-md p-4 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono text-blue-700">Stage 02 · Automated</div>
                  <div className="mt-1 text-sm font-semibold text-slate-900">
                    Fact-Checking Pre-Checks
                  </div>
                  <ul className="mt-2 space-y-1 text-xs text-slate-600">
                    <li>1. Atomic sentence decomposition</li>
                    <li>2. NLI entailment & lexical grounding</li>
                    <li>3. Numeric, unit & date parity</li>
                    <li>4. Citation index & qualifier scan</li>
                  </ul>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-blue-700 flex items-center justify-between">
                  <span>Flags defect candidates</span>
                  <ArrowRight className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                </div>
              </div>

              {/* Stage 3 */}
              <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono text-slate-500">Stage 03 · Human Verifier</div>
                  <div className="mt-1 text-sm font-semibold text-slate-900">
                    7-Point Analyst Audit
                  </div>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                    Analyst validates semantic entailment, surrounding clause context, logical direction, conflict rules, and epistemic calibration.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
                  <span>Burden of proof</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                </div>
              </div>

              {/* Stage 4 */}
              <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono text-slate-500">Stage 04 · Binding Gate</div>
                  <div className="mt-1 text-sm font-semibold text-slate-900">
                    Disposition & Sign-Off
                  </div>
                  <div className="mt-2 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-emerald-700">ACCEPT</span>
                      <span className="text-slate-600">Release & log</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-amber-700">REVISE</span>
                      <span className="text-slate-600">Edit & re-check</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-red-700">REJECT</span>
                      <span className="text-slate-600">Block & re-query</span>
                    </div>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
                  Auditable decision trail
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 6-Step Editorial Sequence */}
        <div className="py-10 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900 mb-6">
            Six-Phase Audit Sequence
          </h3>

          <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
            {PROCEDURE_STEPS.map((step) => (
              <div
                key={step.id}
                className="py-6 grid grid-cols-1 lg:grid-cols-12 gap-6"
              >
                {/* Left Index */}
                <div className="lg:col-span-4">
                  <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-500">
                    <span className="font-semibold text-blue-700">Step {step.number}</span>
                    <span aria-hidden="true">·</span>
                    <span>Est. {step.targetDuration}</span>
                  </div>
                  <h4 className="mt-1.5 text-lg font-semibold text-slate-900">
                    {step.title}
                  </h4>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {step.objective}
                  </p>
                </div>

                {/* Middle Actions */}
                <div className="lg:col-span-5">
                  <div className="text-xs font-semibold text-slate-500 mb-2">
                    Required Analyst Actions
                  </div>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {step.analystActions.map((action, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                        <span className="font-mono text-xs text-slate-400 mt-1 shrink-0 tabular-nums">
                          {step.number}.{idx + 1}
                        </span>
                        <span>{action}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Right Output & Gate */}
                <div className="lg:col-span-3 flex flex-col justify-between gap-4 bg-[#F8F9FB] border border-slate-200 rounded-md p-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-500">
                      Output Artifact
                    </div>
                    <div className="mt-1 text-xs font-medium text-slate-900">
                      {step.outputArtifact}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-200">
                    <div className="text-xs font-semibold text-slate-500">
                      Gate Rule
                    </div>
                    <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                      {step.gateRule}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Handling Ambiguous, Conflicting, or Off-Topic Passages */}
        <div className="pt-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
            <div className="max-w-2xl">
              <h3 className="font-editorial text-2xl font-medium text-slate-900 tracking-tight">
                Handling Ambiguous, Conflicting & Off-Topic Passages
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Retrieval layers frequently surface imperfect context. Select a failure
                scenario below to view the mandatory escalation and disclosure protocol.
              </p>
            </div>

            <div
              className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80"
              role="tablist"
              aria-label="Edge case handling playbooks"
            >
              {EDGE_CASE_PLAYBOOKS.map((playbook) => {
                const active = playbook.id === activePlaybook.id;
                const shortName =
                  playbook.id === 'off-topic'
                    ? 'Off-Topic'
                    : playbook.id === 'ambiguous'
                      ? 'Ambiguous'
                      : playbook.id === 'conflicting'
                        ? 'Conflicting'
                        : 'Truncated';
                return (
                  <button
                    key={playbook.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActivePlaybookId(playbook.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {shortName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Playbook Panel */}
          <div className="bg-[#F8F9FB] border border-slate-200 rounded-lg p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                  <span className="font-semibold text-slate-800">
                    {activePlaybook.riskLevel} Risk
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Binding Disposition:{' '}
                    <strong className="text-slate-900">{activePlaybook.disposition}</strong>
                  </span>
                </div>
                <h4 className="mt-1.5 text-xl font-semibold text-slate-900">
                  {activePlaybook.scenario}
                </h4>
              </div>

              <div className="text-xs font-medium text-blue-700">
                Action: {activePlaybook.requiredAction}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-5">
                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-1.5">
                    Diagnostic Symptom
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {activePlaybook.symptom}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-2">
                    Mandatory Analyst Protocol
                  </div>
                  <ol className="space-y-2 text-sm text-slate-800 list-decimal list-inside">
                    {activePlaybook.analystProtocol.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-slate-200 rounded-md p-5">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Standard Team Disclosure Template
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyPattern(
                          activePlaybook.id,
                          activePlaybook.exampleResponsePattern
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedId === activePlaybook.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-sm text-slate-800 leading-relaxed font-editorial italic">
                    {activePlaybook.exampleResponsePattern}
                  </p>
                </div>

                <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
                  Use this phrasing in the audit log or stakeholder brief whenever source
                  limitations prevent a direct verified answer.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
