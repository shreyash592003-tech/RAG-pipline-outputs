import React, { useEffect, useMemo, useState } from 'react';
import {
  BENCHMARK_CASES,
  VERIFICATION_CHECKS,
  AuditCasePassage
} from '../data/protocolData';
import { runAutomatedPrecheck } from '../utils/autoPrecheck';
import {
  CheckCircle2,
  AlertCircle,
  XOctagon,
  Plus,
  Trash2,
  Copy,
  Check,
  RotateCcw,
  Eye,
  EyeOff,
  Save
} from 'lucide-react';

type CheckStatus = 'pending' | 'pass' | 'minor' | 'fail';

interface SavedAuditRecord {
  id: string;
  timestamp: string;
  caseTitle: string;
  domain: string;
  disposition: 'ACCEPT' | 'REVISE' | 'REJECT';
  failedChecks: string[];
  minorChecks: string[];
  analystNote: string;
}

const STORAGE_KEY = 'rag_verification_audit_log_v1';

function highlightTokensInText(text: string, tokens: string[]) {
  if (!tokens || tokens.length === 0) return text;
  const escaped = tokens
    .filter((t) => t.length >= 3)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (escaped.length === 0) return text;

  const regex = new RegExp(`\\b(${escaped.join('|')})\\b`, 'gi');
  const parts = text.split(regex);
  const lowerSet = new Set(tokens.map((t) => t.toLowerCase()));

  return parts.map((part, idx) =>
    lowerSet.has(part.toLowerCase()) ? (
      <mark
        key={idx}
        className="bg-blue-100 text-blue-950 rounded-xs px-0.5 font-medium"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

function createInitialScores(): Record<string, CheckStatus> {
  const map: Record<string, CheckStatus> = {};
  VERIFICATION_CHECKS.forEach((c) => {
    map[c.id] = 'pending';
  });
  return map;
}

export default function AuditWorkbenchSection() {
  const [selectedMode, setSelectedMode] = useState<string>(BENCHMARK_CASES[0].id);

  // Custom editable state
  const [customQuery, setCustomQuery] = useState<string>(
    'What is the maximum reimbursement cap for out-of-network emergency visits?'
  );
  const [customPassages, setCustomPassages] = useState<AuditCasePassage[]>([
    {
      id: 'P1',
      sourceTitle: 'Policy Schedule B · Emergency Coverage §3.2',
      publishedDate: 'Effective Jan 2026',
      text: 'Out-of-network emergency room visits are reimbursed at 80% of usual and customary charges up to $5,000 per occurrence, except when stabilization requires inpatient admission within 24 hours, which converts to in-network benefit tiers.'
    }
  ]);
  const [customAnswer, setCustomAnswer] = useState<string>(
    'Out-of-network emergency visits are always reimbursed at 80% up to $5,000 per year [P1]. Pre-authorization from a primary physician is required within 48 hours [P2].'
  );

  // Per-audit interactive scoring state
  const [scores, setScores] = useState<Record<string, CheckStatus>>(createInitialScores);
  const [selectedClaimId, setSelectedClaimId] = useState<string | null>(null);
  const [analystSummary, setAnalystSummary] = useState<string>('');
  const [revisedDraft, setRevisedDraft] = useState<string>('');
  const [showReferenceKey, setShowReferenceKey] = useState<boolean>(false);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);

  // Persistent local audit log
  const [auditLog, setAuditLog] = useState<SavedAuditRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedAuditRecord[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(auditLog));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [auditLog]);

  const activeBenchmark = BENCHMARK_CASES.find((c) => c.id === selectedMode);
  const isCustom = selectedMode === 'custom';

  const currentQuery = isCustom ? customQuery : activeBenchmark!.query;
  const currentPassages = isCustom ? customPassages : activeBenchmark!.passages;
  const currentAnswer = isCustom ? customAnswer : activeBenchmark!.modelAnswer;
  const currentTitle = isCustom ? 'Custom RAG Output Audit' : activeBenchmark!.title;
  const currentDomain = isCustom ? 'Custom' : activeBenchmark!.domain;

  const precheck = useMemo(
    () => runAutomatedPrecheck(currentAnswer, currentPassages),
    [currentAnswer, currentPassages]
  );

  const selectedClaim =
    precheck.claims.find((c) => c.id === selectedClaimId) || null;

  const handleSelectCase = (modeId: string) => {
    setSelectedMode(modeId);
    setScores(createInitialScores());
    setSelectedClaimId(null);
    setAnalystSummary('');
    setRevisedDraft('');
    setShowReferenceKey(false);
  };

  const handleScoreChange = (checkId: string, status: CheckStatus) => {
    setScores((prev) => ({ ...prev, [checkId]: status }));
  };

  const handleResetScores = () => {
    setScores(createInitialScores());
    setAnalystSummary('');
    setRevisedDraft('');
  };

  // Rule-based deterministic disposition calculation aligned with Decision Tree
  const completedCount = VERIFICATION_CHECKS.filter(
    (c) => scores[c.id] !== 'pending'
  ).length;

  const failedBlocking = VERIFICATION_CHECKS.filter(
    (c) =>
      scores[c.id] === 'fail' &&
      (c.severity === 'Blocking' || c.severity === 'Conditional')
  );
  const failedAny = VERIFICATION_CHECKS.filter((c) => scores[c.id] === 'fail');
  const minorAny = VERIFICATION_CHECKS.filter((c) => scores[c.id] === 'minor');

  const computedDisposition: 'ACCEPT' | 'REVISE' | 'REJECT' | 'IN PROGRESS' =
    failedBlocking.length > 0
      ? 'REJECT'
      : completedCount === VERIFICATION_CHECKS.length
        ? failedAny.length > 0 || minorAny.length > 0
          ? 'REVISE'
          : 'ACCEPT'
        : 'IN PROGRESS';

  const handleAddPassage = () => {
    const nextNum = customPassages.length + 1;
    setCustomPassages((prev) => [
      ...prev,
      {
        id: `P${nextNum}`,
        sourceTitle: `Retrieved Passage ${nextNum}`,
        publishedDate: 'Current',
        text: ''
      }
    ]);
  };

  const handleUpdatePassage = (
    idx: number,
    field: 'sourceTitle' | 'text',
    value: string
  ) => {
    setCustomPassages((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p))
    );
  };

  const handleRemovePassage = (idx: number) => {
    if (customPassages.length <= 1) return;
    setCustomPassages((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((p, i) => ({ ...p, id: `P${i + 1}` }))
    );
  };

  const buildAuditMarkdownReport = () => {
    const checkRows = VERIFICATION_CHECKS.map(
      (c) =>
        `| ${c.code} | ${c.shortTitle} | ${c.severity} | ${scores[c.id].toUpperCase()} |`
    ).join('\n');

    return `# RAG Source Verification Audit Record

- **Audit Case:** ${currentTitle} (${currentDomain})
- **Date:** ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC
- **Binding Disposition:** **${computedDisposition}**
- **Query:** ${currentQuery}

## Automated Pre-Check Summary
- Atomic Claims Decomposed: ${precheck.claims.length}
- Unverified Numeric Figures Flagged: ${precheck.unverifiedNumbersCount}
- Invalid Passage Citations: ${precheck.invalidCitationsCount}
- Dropped Qualifier Alert: ${precheck.droppedQualifierAlert ? 'YES (' + precheck.sourceQualifiersFound.join(', ') + ')' : 'No'}

## Seven-Point Checklist Results
| Code | Verification Check | Severity | Status |
| :--- | :--- | :--- | :--- |
${checkRows}

## Analyst Findings
${analystSummary.trim() || 'No additional narrative notes entered.'}
${revisedDraft.trim() ? `\n## Verified Revised Answer\n${revisedDraft.trim()}\n` : ''}
`;
  };

  const handleCopyReport = () => {
    navigator.clipboard.writeText(buildAuditMarkdownReport()).then(() => {
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 1800);
    });
  };

  const handleSaveToLog = () => {
    if (computedDisposition === 'IN PROGRESS') return;
    const record: SavedAuditRecord = {
      id: `AUD-${Date.now().toString().slice(-5)}`,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      }),
      caseTitle: currentTitle,
      domain: currentDomain,
      disposition: computedDisposition,
      failedChecks: failedAny.map((c) => c.code),
      minorChecks: minorAny.map((c) => c.code),
      analystNote:
        analystSummary.trim() ||
        (computedDisposition === 'ACCEPT'
          ? 'All 7 verification checks passed.'
          : 'Defects identified per protocol checklist.')
    };
    setAuditLog((prev) => [record, ...prev]);
  };

  return (
    <section
      id="workbench"
      className="py-16 md:py-20 bg-white scroll-mt-16"
    >
      <div className="max-w-[1200px] mx-auto px-6">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
          <div className="max-w-2xl">
            <p className="text-xs font-mono text-slate-500 mb-2">
              Section 04 · Interactive Audit Workbench
            </p>
            <h2 className="font-editorial text-3xl md:text-4xl font-medium text-slate-900 tracking-tight text-balance">
              Live Source Verification Workbench
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Apply the protocol to real high-stakes RAG cases or paste your own passages
              and model answer. Deterministic automated pre-checks decompose claims and
              surface numeric, citation, and qualifier anomalies for human sign-off.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetScores}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Scores</span>
            </button>
            <button
              type="button"
              onClick={handleCopyReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedReport ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Report Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Audit Report</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Case Selector Bar */}
        <div className="mt-6 flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200/80">
          {BENCHMARK_CASES.map((c) => {
            const active = selectedMode === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectCase(c.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {c.domain}: {c.title}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleSelectCase('custom')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isCustom
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            + Custom RAG Input
          </button>
        </div>

        {/* Automated Pre-Check Telemetry Strip (Real Deterministic Outputs Only) */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4 border border-slate-200 rounded-lg bg-[#F8F9FB] p-4">
          <div>
            <div className="text-xs text-slate-500">Atomic Claims Parsed</div>
            <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900">
              {precheck.claims.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Unverified Figures</div>
            <div
              className={`mt-1 text-xl font-semibold font-mono tabular-nums ${
                precheck.unverifiedNumbersCount > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {precheck.unverifiedNumbersCount} / {precheck.totalNumbers}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Invalid Citations</div>
            <div
              className={`mt-1 text-xl font-semibold font-mono tabular-nums ${
                precheck.invalidCitationsCount > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {precheck.invalidCitationsCount}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Qualifier & Tone Scan</div>
            <div className="mt-1 text-sm font-medium text-slate-900">
              {precheck.droppedQualifierAlert
                ? 'Potential Dropped Qualifier'
                : precheck.certaintyDriftAlert
                  ? 'Strong Certainty Detected'
                  : 'No Lexical Alerts'}
            </div>
          </div>
        </div>

        {/* Main 2-Column Split Workspace */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 Columns: Query, Retrieved Passages, Model Answer & Atomic Claim Inspector */}
          <div className="lg:col-span-7 space-y-6">
            {/* Query Box */}
            <div className="border border-slate-200 rounded-lg p-5 bg-white">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-mono text-slate-500">
                  User Query · {currentDomain}
                </span>
                {selectedClaim && (
                  <button
                    type="button"
                    onClick={() => setSelectedClaimId(null)}
                    className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    Clear Span Highlight ({selectedClaim.id})
                  </button>
                )}
              </div>
              {isCustom ? (
                <input
                  type="text"
                  value={customQuery}
                  onChange={(e) => setCustomQuery(e.target.value)}
                  aria-label="Custom analyst query"
                  className="w-full text-sm font-medium text-slate-900 bg-[#F8F9FB] border border-slate-300 rounded-md px-3 py-2"
                />
              ) : (
                <p className="text-sm md:text-base font-medium text-slate-900">
                  {currentQuery}
                </p>
              )}
            </div>

            {/* Retrieved Source Passages */}
            <div className="border border-slate-200 rounded-lg bg-white">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Retrieved Source Passages ({currentPassages.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Inspect source scope and caveats first. Click any claim below to highlight overlapping terms here.
                  </p>
                </div>
                {isCustom && (
                  <button
                    type="button"
                    onClick={handleAddPassage}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Passage</span>
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-200">
                {currentPassages.map((passage, idx) => (
                  <div key={passage.id} className="p-5">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-900">
                          [{passage.id}]
                        </span>
                        <span aria-hidden="true">·</span>
                        {isCustom ? (
                          <input
                            type="text"
                            value={passage.sourceTitle}
                            onChange={(e) =>
                              handleUpdatePassage(idx, 'sourceTitle', e.target.value)
                            }
                            aria-label={`Source title for ${passage.id}`}
                            className="text-xs font-medium text-slate-800 bg-[#F8F9FB] border border-slate-300 rounded px-2 py-0.5 w-64"
                          />
                        ) : (
                          <span className="font-medium text-slate-700">
                            {passage.sourceTitle}
                          </span>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{passage.publishedDate}</span>
                      </div>

                      {isCustom && currentPassages.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemovePassage(idx)}
                          aria-label={`Remove ${passage.id}`}
                          className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {isCustom ? (
                      <textarea
                        rows={3}
                        value={passage.text}
                        onChange={(e) =>
                          handleUpdatePassage(idx, 'text', e.target.value)
                        }
                        aria-label={`Passage text for ${passage.id}`}
                        className="w-full text-sm text-slate-800 leading-relaxed bg-[#F8F9FB] border border-slate-300 rounded-md p-3"
                      />
                    ) : (
                      <p className="text-sm text-slate-800 leading-relaxed">
                        {selectedClaim
                          ? highlightTokensInText(
                              passage.text,
                              selectedClaim.matchedTerms
                            )
                          : passage.text}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Candidate Model Answer & Atomic Claim Pre-Check */}
            <div className="border border-slate-200 rounded-lg bg-white">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h3 className="text-sm font-semibold text-slate-900">
                  RAG Model Output & Automated Claim Decomposition
                </h3>
                <p className="text-xs text-slate-500">
                  Click an atomic claim to inspect its lexical overlap in the passages above.
                </p>
              </div>

              <div className="p-5 border-b border-slate-200 bg-[#F8F9FB]">
                {isCustom ? (
                  <textarea
                    rows={3}
                    value={customAnswer}
                    onChange={(e) => setCustomAnswer(e.target.value)}
                    aria-label="Custom RAG model answer"
                    className="w-full text-sm text-slate-900 leading-relaxed bg-white border border-slate-300 rounded-md p-3"
                  />
                ) : (
                  <p className="text-sm text-slate-900 leading-relaxed">
                    {currentAnswer}
                  </p>
                )}

                {precheck.droppedQualifierAlert && (
                  <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-amber-800 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
                    <span>
                      <strong>Dropped Qualifier Alert (CHK-02):</strong> Source passages contain conditional/exclusion markers (
                      <span className="font-mono">
                        {precheck.sourceQualifiersFound.join(', ')}
                      </span>
                      ) that do not appear in the model answer.
                    </span>
                  </div>
                )}
              </div>

              {/* Atomic Claims Breakdown */}
              <div className="divide-y divide-slate-200">
                {precheck.claims.length === 0 ? (
                  <div className="p-5 text-sm text-slate-500">
                    Enter a model answer above to decompose atomic claims and run deterministic pre-checks.
                  </div>
                ) : (
                  precheck.claims.map((claim) => {
                    const isSelected = selectedClaimId === claim.id;
                    const hasCritical = claim.flags.some((f) => f.type === 'critical');
                    const hasWarning = claim.flags.some((f) => f.type === 'warning');
                    return (
                      <button
                        key={claim.id}
                        type="button"
                        onClick={() =>
                          setSelectedClaimId(isSelected ? null : claim.id)
                        }
                        className={`w-full text-left p-4 transition-colors cursor-pointer ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-blue-700">
                              {claim.id}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="text-slate-600">
                              Lexical Overlap: {Math.round(claim.groundingRatio * 100)}%
                            </span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="text-slate-600">
                              Citations:{' '}
                              {claim.citations.length > 0
                                ? claim.citations.join(', ')
                                : 'None'}
                            </span>
                          </div>
                          <span
                            className={`font-sans font-semibold ${
                              hasCritical
                                ? 'text-red-700'
                                : hasWarning
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                            }`}
                          >
                            {hasCritical
                              ? 'Critical Signal'
                              : hasWarning
                                ? 'Review Signal'
                                : 'Pre-Check Nominal'}
                          </span>
                        </div>

                        <p className="mt-1.5 text-sm text-slate-800 leading-relaxed">
                          {claim.text}
                        </p>

                        <ul className="mt-2 space-y-1">
                          {claim.flags.map((flag, fIdx) => (
                            <li
                              key={fIdx}
                              className={`text-xs leading-relaxed ${
                                flag.type === 'critical'
                                  ? 'text-red-700'
                                  : flag.type === 'warning'
                                    ? 'text-amber-700'
                                    : 'text-slate-500'
                              }`}
                            >
                              {flag.type === 'critical'
                                ? 'Critical: '
                                : flag.type === 'warning'
                                  ? 'Caution: '
                                  : 'Note: '}
                              {flag.message}
                            </li>
                          ))}
                        </ul>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Interactive 7-Check Human Audit Scorecard & Disposition */}
          <div className="lg:col-span-5 space-y-5">
            {/* Live Disposition Banner */}
            <div
              className={`border rounded-lg p-5 ${
                computedDisposition === 'ACCEPT'
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : computedDisposition === 'REVISE'
                    ? 'bg-amber-50/70 border-amber-200'
                    : computedDisposition === 'REJECT'
                      ? 'bg-red-50/70 border-red-200'
                      : 'bg-[#F8F9FB] border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {computedDisposition === 'ACCEPT' && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                  )}
                  {computedDisposition === 'REVISE' && (
                    <AlertCircle className="w-5 h-5 text-amber-700" aria-hidden="true" />
                  )}
                  {computedDisposition === 'REJECT' && (
                    <XOctagon className="w-5 h-5 text-red-700" aria-hidden="true" />
                  )}
                  <span className="text-xs font-mono font-semibold text-slate-600">
                    PROTOCOL DISPOSITION
                  </span>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {completedCount} / {VERIFICATION_CHECKS.length} Scored
                </span>
              </div>

              <div
                className={`mt-2 font-editorial text-2xl font-medium ${
                  computedDisposition === 'ACCEPT'
                    ? 'text-emerald-900'
                    : computedDisposition === 'REVISE'
                      ? 'text-amber-900'
                      : computedDisposition === 'REJECT'
                        ? 'text-red-900'
                        : 'text-slate-900'
                }`}
              >
                {computedDisposition === 'ACCEPT'
                  ? 'ACCEPT — Approved for Use'
                  : computedDisposition === 'REVISE'
                    ? 'REVISE — Edit & Re-Verify'
                    : computedDisposition === 'REJECT'
                      ? 'REJECT — Block Release'
                      : 'Audit In Progress'}
              </div>

              <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">
                {computedDisposition === 'ACCEPT'
                  ? 'All 7 verification checks passed. Ready to sign off and record in the audit log.'
                  : computedDisposition === 'REVISE'
                    ? 'No blocking fabrication found, but localized omissions, citations, or tone require correction and re-check.'
                    : computedDisposition === 'REJECT'
                      ? `Blocking defect(s) recorded (${failedBlocking.map((c) => c.code).join(', ')}). Block downstream use immediately.`
                      : 'Score all 7 checks below to compute the binding protocol disposition.'}
              </p>
            </div>

            {/* 7-Check Interactive Scoring Table */}
            <div className="border border-slate-200 rounded-lg bg-white divide-y divide-slate-200">
              <div className="px-4 py-3 bg-[#F8F9FB] flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Human Analyst Checklist</span>
                <span>Pass / Minor / Fail</span>
              </div>

              {VERIFICATION_CHECKS.map((check) => {
                const status = scores[check.id];
                return (
                  <div
                    key={check.id}
                    className="p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-mono text-slate-500">
                        <span className="font-semibold text-slate-900">
                          {check.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">{check.severity}</span>
                      </div>
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {check.shortTitle}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md shrink-0"
                      role="group"
                      aria-label={`Score for ${check.shortTitle}`}
                    >
                      {(['pass', 'minor', 'fail'] as const).map((opt) => {
                        const active = status === opt;
                        const activeStyle =
                          opt === 'pass'
                            ? 'bg-emerald-700 text-white'
                            : opt === 'minor'
                              ? 'bg-amber-600 text-white'
                              : 'bg-red-700 text-white';
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleScoreChange(check.id, opt)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-xs transition-colors capitalize whitespace-nowrap shrink-0 cursor-pointer ${
                              active
                                ? activeStyle
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Analyst Notes, Revision Draft & Sign-Off */}
            <div className="border border-slate-200 rounded-lg p-5 bg-white space-y-4">
              <div>
                <label
                  htmlFor="analyst-notes"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Analyst Findings & Evidence Notes
                </label>
                <textarea
                  id="analyst-notes"
                  rows={2}
                  value={analystSummary}
                  onChange={(e) => setAnalystSummary(e.target.value)}
                  placeholder="Document specific unsupported spans, dropped exceptions, or citation mismatches..."
                  className="w-full text-xs md:text-sm text-slate-800 bg-[#F8F9FB] border border-slate-300 rounded-md p-2.5"
                />
              </div>

              {computedDisposition === 'REVISE' && (
                <div>
                  <label
                    htmlFor="revised-draft"
                    className="block text-xs font-semibold text-amber-800 mb-1.5"
                  >
                    Verified Revised Answer (Required for REVISE Disposition)
                  </label>
                  <textarea
                    id="revised-draft"
                    rows={3}
                    value={revisedDraft}
                    onChange={(e) => setRevisedDraft(e.target.value)}
                    placeholder="Draft the corrected, source-grounded response with restored caveats and fixed citations..."
                    className="w-full text-xs md:text-sm text-slate-800 bg-amber-50/40 border border-amber-300 rounded-md p-2.5"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  disabled={computedDisposition === 'IN PROGRESS'}
                  onClick={handleSaveToLog}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    computedDisposition === 'IN PROGRESS'
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : 'bg-slate-900 text-white hover:bg-slate-800 cursor-pointer'
                  }`}
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Off & Log Audit</span>
                </button>

                {!isCustom && activeBenchmark && (
                  <button
                    type="button"
                    onClick={() => setShowReferenceKey((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {showReferenceKey ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Hide Reference Key</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Reveal Reference Key</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {showReferenceKey && !isCustom && activeBenchmark && (
                <div className="mt-3 p-4 bg-[#F8F9FB] border border-slate-200 rounded-md text-xs text-slate-700 leading-relaxed">
                  <div className="font-semibold text-slate-900 mb-1">
                    Reference Benchmark Disposition:{' '}
                    <span
                      className={
                        activeBenchmark.referenceDisposition === 'ACCEPT'
                          ? 'text-emerald-700'
                          : activeBenchmark.referenceDisposition === 'REVISE'
                            ? 'text-amber-700'
                            : 'text-red-700'
                      }
                    >
                      {activeBenchmark.referenceDisposition}
                    </span>
                  </div>
                  <p>{activeBenchmark.referenceNotes}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Local Analyst Audit Log Table */}
        <div className="mt-12 pt-10 border-t border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Session Audit Sign-Off Log
              </h3>
              <p className="text-xs text-slate-500">
                Completed verification records stored locally in your browser for team review.
              </p>
            </div>
            {auditLog.length > 0 && (
              <button
                type="button"
                onClick={() => setAuditLog([])}
                className="text-xs font-medium text-slate-500 hover:text-red-700 cursor-pointer"
              >
                Clear Log
              </button>
            )}
          </div>

          {auditLog.length === 0 ? (
            <div className="border border-slate-200 rounded-lg bg-[#F8F9FB] p-6 text-center">
              <p className="text-sm font-medium text-slate-700">
                No completed audits logged yet.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Score all 7 checks on any benchmark or custom case above and click “Sign Off & Log Audit” to record a verification trail.
              </p>
            </div>
          ) : (
            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8F9FB] border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Audit ID</th>
                    <th className="py-3 px-4">Time</th>
                    <th className="py-3 px-4">Case & Domain</th>
                    <th className="py-3 px-4">Disposition</th>
                    <th className="py-3 px-4">Flagged Checks</th>
                    <th className="py-3 px-4">Notes</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {auditLog.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                        {row.id}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                        {row.timestamp}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">
                          {row.caseTitle}
                        </div>
                        <div className="text-xs text-slate-500">{row.domain}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-mono font-semibold ${
                            row.disposition === 'ACCEPT'
                              ? 'text-emerald-700'
                              : row.disposition === 'REVISE'
                                ? 'text-amber-700'
                                : 'text-red-700'
                          }`}
                        >
                          {row.disposition}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600">
                        {row.failedChecks.length === 0 &&
                        row.minorChecks.length === 0
                          ? 'None'
                          : [
                              ...row.failedChecks.map((c) => `${c} (Fail)`),
                              ...row.minorChecks.map((c) => `${c} (Minor)`)
                            ].join(', ')}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                        {row.analystNote}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setAuditLog((prev) =>
                              prev.filter((item) => item.id !== row.id)
                            )
                          }
                          aria-label={`Delete audit ${row.id}`}
                          className="text-slate-400 hover:text-red-700 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
