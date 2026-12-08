import React, { useState } from 'react';
import ChecklistSection from './components/ChecklistSection';
import ProcedureSection from './components/ProcedureSection';
import DecisionTreeSection from './components/DecisionTreeSection';
import AuditWorkbenchSection from './components/AuditWorkbenchSection';
import ExportSopModal from './components/ExportSopModal';
import { ArrowRight } from 'lucide-react';

export default function App() {
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-slate-900 flex flex-col">
      {/* Strictly 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200 no-print">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#overview"
            className="font-editorial text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            RAG Audit Protocol
          </a>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav
            aria-label="Protocol sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#overview"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#checklist"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Checklist
            </a>
            <a
              href="#procedure"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Procedure
            </a>
            <a
              href="#decision-tree"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Decision Tree
            </a>
            <a
              href="#workbench"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Workbench
            </a>
          </nav>

          {/* Zone 3: 1 primary CTA action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Export SOP
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Institutional Hero & Mandate */}
        <section
          id="overview"
          className="pt-14 pb-16 md:pt-20 md:pb-20 border-b border-slate-200 bg-white scroll-mt-16"
        >
          <div className="max-w-[1200px] mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Left 7 Columns: Editorial Title & Rationale */}
              <div className="lg:col-span-7 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 mb-4">
                    <span>Standard Operating Protocol</span>
                    <span aria-hidden="true">·</span>
                    <span>Analyst Verification Manual</span>
                    <span aria-hidden="true">·</span>
                    <span>High-Stakes RAG Governance</span>
                  </div>

                  <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-slate-900 tracking-tight leading-[1.12] text-balance">
                    Source Verification Protocol for RAG Outputs
                  </h1>

                  <p className="mt-5 text-base md:text-lg text-slate-600 leading-relaxed max-w-2xl">
                    A structured, auditable protocol for verifying that answers generated
                    by a Retrieval-Augmented Generation system are strictly supported by
                    their retrieved source passages before any analyst acts on them.
                  </p>

                  <p className="mt-4 text-sm md:text-base text-slate-700 leading-relaxed max-w-2xl font-medium">
                    RAG systems combine powerful generation with retrieval, but the burden
                    of proof lies with the human verifier—never the model.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <a
                    href="#workbench"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Launch Audit Workbench</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <a
                    href="#checklist"
                    className="inline-flex items-center px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    Inspect 7-Point Checklist
                  </a>
                </div>
              </div>

              {/* Right 5 Columns: Institutional Specification Table (Accession Grid) */}
              <div className="lg:col-span-5 bg-[#F8F9FB] border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono text-slate-500 pb-3 border-b border-slate-200">
                    Protocol Specification & Governance Scope
                  </div>
                  <dl className="divide-y divide-slate-200 text-sm">
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-slate-500">Verification Checks</dt>
                      <dd className="font-medium text-slate-900 text-right font-mono tabular-nums">
                        7 Distinct Checks (4 Blocking)
                      </dd>
                    </div>
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-slate-500">Operational Workflow</dt>
                      <dd className="font-medium text-slate-900 text-right">
                        6-Phase Source-First SOP
                      </dd>
                    </div>
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-slate-500">Binding Dispositions</dt>
                      <dd className="font-medium text-slate-900 text-right font-mono">
                        ACCEPT / REVISE / REJECT
                      </dd>
                    </div>
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-slate-500">Edge-Case Coverage</dt>
                      <dd className="font-medium text-slate-900 text-right">
                        Off-Topic, Ambiguous, Conflicting
                      </dd>
                    </div>
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-slate-500">Pre-Check Automation</dt>
                      <dd className="font-medium text-slate-900 text-right">
                        Claim Split, Numeric & Citation Scan
                      </dd>
                    </div>
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-slate-500">Target Audit Cadence</dt>
                      <dd className="font-medium text-slate-900 text-right font-mono tabular-nums">
                        4–6 min per response
                      </dd>
                    </div>
                  </dl>
                </div>

                <p className="mt-4 pt-3 border-t border-slate-200 text-xs text-slate-500 leading-relaxed">
                  Designed for clinical, financial, legal, and regulatory analyst teams
                  requiring traceable evidence trails.
                </p>
              </div>
            </div>

            {/* Real-World High-Stakes Domain Strip (Full-Width Row Below Hero Split) */}
            <div className="mt-12 pt-10 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <div className="text-xs font-mono text-slate-500 mb-1.5">
                  01 · Healthcare & Clinical
                </div>
                <h2 className="text-base font-semibold text-slate-900 font-sans">
                  Dosing, Contraindications & Evidence Strength
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Dropped renal contraindications, fabricated lab orders, or overstating
                  retrospective phase-II signals directly threaten patient safety.
                </p>
              </div>

              <div className="md:border-l md:border-slate-200 md:pl-8">
                <div className="text-xs font-mono text-slate-500 mb-1.5">
                  02 · Finance & Investment Research
                </div>
                <h2 className="text-base font-semibold text-slate-900 font-sans">
                  GAAP/Non-GAAP Parity & Causal Attribution
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Swapping 6-month cash flow for standalone quarterly results or inventing
                  causal pricing narratives skews valuation and credit covenant checks.
                </p>
              </div>

              <div className="md:border-l md:border-slate-200 md:pl-8">
                <div className="text-xs font-mono text-slate-500 mb-1.5">
                  03 · Legal & Regulatory Compliance
                </div>
                <h2 className="text-base font-semibold text-slate-900 font-sans">
                  Carve-Outs, Jurisdiction & Citation Binding
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Omitting uncapped liability carve-outs or blending outdated regional
                  handbooks exposes organizations to binding contractual and statutory risk.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: 7-Point Verification Checklist + Failure Examples */}
        <ChecklistSection />

        {/* Section 2: 6-Step Analyst Procedure + Pipeline + Edge-Case Playbooks */}
        <ProcedureSection />

        {/* Section 3: Interactive SVG Decision Tree + Step-Through Evaluator */}
        <DecisionTreeSection />

        {/* Section 4: Live Interactive RAG Audit Workbench */}
        <AuditWorkbenchSection />
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-slate-200 bg-[#F8F9FB] py-10 no-print">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-editorial font-semibold text-slate-900 text-sm">
              RAG Audit Protocol
            </span>
            <span className="mx-2 text-slate-300" aria-hidden="true">
              ·
            </span>
            <span>
              The burden of proof lies with the human verifier, not the generative model.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a href="#checklist" className="hover:text-slate-900 transition-colors">
              Checklist
            </a>
            <a href="#procedure" className="hover:text-slate-900 transition-colors">
              Procedure
            </a>
            <a href="#decision-tree" className="hover:text-slate-900 transition-colors">
              Decision Tree
            </a>
            <a href="#workbench" className="hover:text-slate-900 transition-colors">
              Workbench
            </a>
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              Export SOP
            </button>
          </div>
        </div>
      </footer>

      <ExportSopModal isOpen={exportOpen} onClose={() => setExportOpen(false)} />
    </div>
  );
}
