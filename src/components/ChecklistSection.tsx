import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  ChevronRight,
  SlidersHorizontal,
  List,
  Columns2
} from 'lucide-react';
import {
  VERIFICATION_CHECKS,
  VerificationCheck,
  CheckSeverity
} from '../data/protocolData';

function renderHighlightedText(
  fullText: string,
  highlight: string,
  variant: 'source' | 'defect'
) {
  if (!highlight) return fullText;
  const idx = fullText.toLowerCase().indexOf(highlight.toLowerCase());
  if (idx === -1) return fullText;

  const before = fullText.slice(0, idx);
  const match = fullText.slice(idx, idx + highlight.length);
  const after = fullText.slice(idx + highlight.length);

  const markClass =
    variant === 'source'
      ? 'bg-emerald-50 text-emerald-950 underline decoration-emerald-400 decoration-2 underline-offset-2 px-0.5 rounded-xs'
      : 'bg-red-50 text-red-950 underline decoration-red-400 decoration-2 underline-offset-2 px-0.5 rounded-xs';

  return (
    <>
      {before}
      <mark className={markClass}>{match}</mark>
      {after}
    </>
  );
}

function SeverityLabel({ severity }: { severity: CheckSeverity }) {
  const color =
    severity === 'Blocking'
      ? 'text-red-700'
      : severity === 'Conditional'
        ? 'text-amber-700'
        : 'text-slate-600';
  return <span className={`font-medium ${color}`}>{severity} Severity</span>;
}

function CheckDetailView({ check }: { check: VerificationCheck }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg">
      {/* Header */}
      <div className="p-6 md:p-8 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums mb-3">
          <span className="font-semibold text-slate-900">{check.code}</span>
          <span aria-hidden="true">·</span>
          <span className="font-sans">{check.category}</span>
          <span aria-hidden="true">·</span>
          <span className="font-sans">
            <SeverityLabel severity={check.severity} />
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-sans">
            Fail Disposition: <strong className="text-slate-800">{check.defaultDispositionOnFail}</strong>
          </span>
        </div>

        <h3 className="font-editorial text-2xl md:text-3xl font-medium text-slate-900 tracking-tight text-balance">
          {check.number}. {check.title}
        </h3>
        <p className="mt-3 text-sm md:text-base text-slate-600 leading-relaxed max-w-3xl">
          {check.description}
        </p>

        {/* Core Audit Question & Criteria */}
        <dl className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100">
          <div>
            <dt className="text-xs font-semibold text-slate-500 tracking-wide mb-1.5">
              Analyst Verification Question
            </dt>
            <dd className="text-sm font-medium text-slate-900 leading-relaxed">
              {check.auditQuestion}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-slate-500 tracking-wide mb-1.5">
              Mandatory Pass Criteria
            </dt>
            <dd className="text-sm text-slate-700 leading-relaxed">
              {check.passCriteria}
            </dd>
          </div>
        </dl>

        <div className="mt-5 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-baseline gap-2">
          <span className="text-xs font-semibold text-blue-700 shrink-0">
            Automated Pre-Check Signal:
          </span>
          <span className="text-xs md:text-sm text-slate-600 leading-relaxed">
            {check.automatedSignal}
          </span>
        </div>
      </div>

      {/* Concrete Failure Example & Correction */}
      <div className="p-6 md:p-8 bg-slate-50/60">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h4 className="text-base font-semibold text-slate-900">
              Failure Example & Remediation
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {check.failureExample.domain} · {check.failureExample.contextLabel} · Query: “{check.failureExample.query}”
            </p>
          </div>
        </div>

        {/* Retrieved Passage */}
        <div className="pb-5 border-b border-slate-200">
          <div className="text-xs font-mono text-slate-500 mb-2">
            Retrieved Source · {check.failureExample.sourceId}
          </div>
          <p className="text-sm text-slate-800 leading-relaxed bg-white border border-slate-200 rounded-md p-4">
            {renderHighlightedText(
              check.failureExample.sourcePassage,
              check.failureExample.sourceHighlight,
              'source'
            )}
          </p>
        </div>

        {/* Violating vs Corrected Comparison */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 py-5 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-red-700 mb-2">
              <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Violating Model Output</span>
            </div>
            <p className="text-sm text-slate-800 leading-relaxed bg-white border border-red-200 rounded-md p-4">
              {renderHighlightedText(
                check.failureExample.violatingAnswer,
                check.failureExample.defectHighlight,
                'defect'
              )}
            </p>
            <p className="mt-3 text-xs md:text-sm text-slate-600 leading-relaxed">
              <strong className="text-slate-900">Why it fails: </strong>
              {check.failureExample.whyItFails}
            </p>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 mb-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Verified Corrected Answer</span>
            </div>
            <p className="text-sm text-slate-800 leading-relaxed bg-white border border-emerald-200 rounded-md p-4">
              {check.failureExample.correctedAnswer}
            </p>
            <div className="mt-3">
              <div className="text-xs font-semibold text-slate-900 mb-1.5">
                How to Correct It:
              </div>
              <ol className="space-y-1.5 text-xs md:text-sm text-slate-600 list-decimal list-inside">
                {check.failureExample.remediationSteps.map((step, i) => (
                  <li key={i} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ChecklistSection() {
  const [severityFilter, setSeverityFilter] = useState<'all' | 'Blocking' | 'Other'>('all');
  const [viewMode, setViewMode] = useState<'inspector' | 'full'>('inspector');
  const [selectedId, setSelectedId] = useState<string>(VERIFICATION_CHECKS[0].id);

  const filteredChecks = VERIFICATION_CHECKS.filter((c) => {
    if (severityFilter === 'all') return true;
    if (severityFilter === 'Blocking') return c.severity === 'Blocking';
    return c.severity !== 'Blocking';
  });

  const activeCheck =
    filteredChecks.find((c) => c.id === selectedId) || filteredChecks[0];

  const activeIndex = filteredChecks.findIndex((c) => c.id === activeCheck.id);

  return (
    <section
      id="checklist"
      className="py-16 md:py-20 border-b border-slate-200 scroll-mt-16"
    >
      <div className="max-w-[1200px] mx-auto px-6">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
          <div className="max-w-2xl">
            <p className="text-xs font-mono text-slate-500 mb-2">
              Section 01 · Seven-Point Verification Standard
            </p>
            <h2 className="font-editorial text-3xl md:text-4xl font-medium text-slate-900 tracking-tight text-balance">
              Source Verification Checklist
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Seven distinct verification checks designed to expose extrinsic hallucinations,
              omitted scope qualifiers, logical inversions, numerical drift, and citation
              misattribution before an analyst acts on a RAG output.
            </p>
          </div>

          {/* Interactive Filter & View Controls */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80"
              role="group"
              aria-label="Filter checks by severity"
            >
              <button
                type="button"
                onClick={() => setSeverityFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  severityFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Checks (7)
              </button>
              <button
                type="button"
                onClick={() => setSeverityFilter('Blocking')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  severityFilter === 'Blocking'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Blocking (4)
              </button>
              <button
                type="button"
                onClick={() => setSeverityFilter('Other')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  severityFilter === 'Other'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Correctable / Conditional (3)
              </button>
            </div>

            <div
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80"
              role="group"
              aria-label="Checklist layout mode"
            >
              <button
                type="button"
                onClick={() => setViewMode('inspector')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'inspector'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Inspector</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('full')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'full'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Full Document</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        {viewMode === 'inspector' ? (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Index Rail */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {filteredChecks.map((check) => {
                const isSelected = check.id === activeCheck.id;
                return (
                  <button
                    key={check.id}
                    type="button"
                    onClick={() => setSelectedId(check.id)}
                    className={`w-full text-left p-4 transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/70 text-slate-900'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-500">
                        <span
                          className={
                            isSelected ? 'text-blue-700 font-semibold' : 'text-slate-500'
                          }
                        >
                          {check.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">{check.severity}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">{check.failureExample.domain}</span>
                      </div>
                      <div
                        className={`mt-1 text-sm font-semibold leading-snug ${
                          isSelected ? 'text-blue-950' : 'text-slate-900'
                        }`}
                      >
                        {check.title}
                      </div>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 mt-1 transition-transform ${
                        isSelected ? 'text-blue-700 translate-x-0.5' : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}

              <div className="p-4 bg-slate-50/70 flex items-center justify-between text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  Showing {filteredChecks.length} of {VERIFICATION_CHECKS.length} checks
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (activeIndex + 1) % filteredChecks.length;
                    setSelectedId(filteredChecks[nextIdx].id);
                  }}
                  className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Next Check</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Right Inspector Panel */}
            <div className="lg:col-span-8">
              <CheckDetailView check={activeCheck} />
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-8">
            {filteredChecks.map((check) => (
              <CheckDetailView key={check.id} check={check} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
