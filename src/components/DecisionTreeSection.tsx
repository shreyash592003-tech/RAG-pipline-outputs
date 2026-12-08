import React, { useState } from 'react';
import {
  DECISION_NODES,
  DecisionNode
} from '../data/protocolData';
import {
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  XOctagon,
  ArrowRight
} from 'lucide-react';

interface SvgNodeCoords {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const NODE_LAYOUT: Record<string, SvgNodeCoords> = {
  start: { id: 'start', x: 30, y: 185, w: 140, h: 66 },
  'gate-retrieval': { id: 'gate-retrieval', x: 215, y: 175, w: 165, h: 86 },
  'gate-ambiguity': { id: 'gate-ambiguity', x: 430, y: 318, w: 165, h: 82 },
  'gate-entailment': { id: 'gate-entailment', x: 430, y: 175, w: 165, h: 86 },
  'gate-context': { id: 'gate-context', x: 645, y: 175, w: 155, h: 86 },
  'outcome-reject-retrieval': { id: 'outcome-reject-retrieval', x: 215, y: 32, w: 165, h: 72 },
  'outcome-reject-hallucination': { id: 'outcome-reject-hallucination', x: 430, y: 32, w: 165, h: 72 },
  'outcome-revise': { id: 'outcome-revise', x: 645, y: 318, w: 165, h: 82 },
  'outcome-accept': { id: 'outcome-accept', x: 830, y: 182, w: 130, h: 72 }
};

interface SvgEdge {
  from: string;
  to: string;
  path: string;
  label: string;
  labelX: number;
  labelY: number;
}

const SVG_EDGES: SvgEdge[] = [
  {
    from: 'start',
    to: 'gate-retrieval',
    path: 'M 170 218 L 215 218',
    label: 'Audit',
    labelX: 192,
    labelY: 208
  },
  {
    from: 'gate-retrieval',
    to: 'outcome-reject-retrieval',
    path: 'M 297 175 L 297 104',
    label: 'Off-Topic / Stale',
    labelX: 297,
    labelY: 142
  },
  {
    from: 'gate-retrieval',
    to: 'gate-entailment',
    path: 'M 380 218 L 430 218',
    label: 'Relevant',
    labelX: 405,
    labelY: 208
  },
  {
    from: 'gate-retrieval',
    to: 'gate-ambiguity',
    path: 'M 297 261 L 297 359 L 430 359',
    label: 'Ambiguous / Conflicting',
    labelX: 356,
    labelY: 349
  },
  {
    from: 'gate-ambiguity',
    to: 'gate-entailment',
    path: 'M 512 318 L 512 261',
    label: 'Disclosed',
    labelX: 547,
    labelY: 293
  },
  {
    from: 'gate-ambiguity',
    to: 'outcome-revise',
    path: 'M 595 359 L 645 359',
    label: 'Masked',
    labelX: 620,
    labelY: 349
  },
  {
    from: 'gate-entailment',
    to: 'outcome-reject-hallucination',
    path: 'M 512 175 L 512 104',
    label: 'Core Fail',
    labelX: 512,
    labelY: 142
  },
  {
    from: 'gate-entailment',
    to: 'gate-context',
    path: 'M 595 218 L 645 218',
    label: 'Entailed',
    labelX: 620,
    labelY: 208
  },
  {
    from: 'gate-entailment',
    to: 'outcome-revise',
    path: 'M 565 261 L 565 292 L 700 292 L 700 318',
    label: 'Minor Drift',
    labelX: 632,
    labelY: 284
  },
  {
    from: 'gate-context',
    to: 'outcome-accept',
    path: 'M 800 218 L 830 218',
    label: 'Pass',
    labelX: 815,
    labelY: 208
  },
  {
    from: 'gate-context',
    to: 'outcome-revise',
    path: 'M 727 261 L 727 318',
    label: 'Fix Caveats',
    labelX: 766,
    labelY: 293
  }
];

function getNodeColors(
  node: DecisionNode,
  isCurrent: boolean,
  isVisited: boolean
) {
  if (node.type === 'outcome') {
    if (node.outcomeType === 'ACCEPT') {
      return {
        fill: isCurrent ? '#DCFCE7' : isVisited ? '#F0FDF4' : '#FFFFFF',
        stroke: isCurrent ? '#15803D' : '#86EFAC',
        text: '#14532D'
      };
    }
    if (node.outcomeType === 'REVISE') {
      return {
        fill: isCurrent ? '#FEF3C7' : isVisited ? '#FFFBEB' : '#FFFFFF',
        stroke: isCurrent ? '#B45309' : '#FCD34D',
        text: '#78350F'
      };
    }
    return {
      fill: isCurrent ? '#FEE2E2' : isVisited ? '#FEF2F2' : '#FFFFFF',
      stroke: isCurrent ? '#B91C1C' : '#FCA5A5',
      text: '#7F1D1D'
    };
  }

  if (isCurrent) {
    return { fill: '#EFF6FF', stroke: '#1D4ED8', text: '#1E3A8A' };
  }
  if (isVisited) {
    return { fill: '#F8FAFC', stroke: '#1D4ED8', text: '#0F172A' };
  }
  return { fill: '#FFFFFF', stroke: '#CBD5E1', text: '#334155' };
}

export default function DecisionTreeSection() {
  const [path, setPath] = useState<string[]>(['start', 'gate-retrieval']);

  const currentId = path[path.length - 1];
  const currentNode = DECISION_NODES[currentId];

  const handleChooseNext = (targetId: string) => {
    setPath((prev) => [...prev, targetId]);
  };

  const handleJumpToNode = (nodeId: string) => {
    const existingIdx = path.indexOf(nodeId);
    if (existingIdx !== -1) {
      setPath(path.slice(0, existingIdx + 1));
      return;
    }
    // Jump directly to inspect any node cleanly with a sensible shortest path
    const canonicalPaths: Record<string, string[]> = {
      start: ['start'],
      'gate-retrieval': ['start', 'gate-retrieval'],
      'outcome-reject-retrieval': ['start', 'gate-retrieval', 'outcome-reject-retrieval'],
      'gate-ambiguity': ['start', 'gate-retrieval', 'gate-ambiguity'],
      'gate-entailment': ['start', 'gate-retrieval', 'gate-entailment'],
      'outcome-reject-hallucination': [
        'start',
        'gate-retrieval',
        'gate-entailment',
        'outcome-reject-hallucination'
      ],
      'gate-context': ['start', 'gate-retrieval', 'gate-entailment', 'gate-context'],
      'outcome-revise': [
        'start',
        'gate-retrieval',
        'gate-entailment',
        'gate-context',
        'outcome-revise'
      ],
      'outcome-accept': [
        'start',
        'gate-retrieval',
        'gate-entailment',
        'gate-context',
        'outcome-accept'
      ]
    };
    setPath(canonicalPaths[nodeId] || ['start', nodeId]);
  };

  const isEdgeActive = (from: string, to: string) => {
    for (let i = 0; i < path.length - 1; i++) {
      if (path[i] === from && path[i + 1] === to) return true;
    }
    return false;
  };

  return (
    <section
      id="decision-tree"
      className="py-16 md:py-20 border-b border-slate-200 scroll-mt-16"
    >
      <div className="max-w-[1200px] mx-auto px-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
          <div className="max-w-2xl">
            <p className="text-xs font-mono text-slate-500 mb-2">
              Section 03 · Disposition Governance
            </p>
            <h2 className="font-editorial text-3xl md:text-4xl font-medium text-slate-900 tracking-tight text-balance">
              Verification Decision Tree
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Follow the decision gates from initial RAG intake to a binding disposition
              (Accept, Revise, or Reject). Click any node on the flow diagram or step
              through the interactive evaluator below.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setPath(['start', 'gate-retrieval'])}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Decision Path</span>
          </button>
        </div>

        {/* Interactive SVG Flow Diagram */}
        <div className="mt-8 bg-white border border-slate-200 rounded-lg p-4 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-100 text-xs text-slate-500">
            <span>
              Interactive Flow Diagram · Click any gate or outcome node to inspect its criteria
            </span>
            <span className="font-mono">
              Active Path: {path.map((id) => DECISION_NODES[id].shortLabel).join(' → ')}
            </span>
          </div>

          <div className="overflow-x-auto">
            <svg
              viewBox="0 0 985 430"
              className="w-full min-w-[780px] h-auto"
              role="img"
              aria-label="RAG Source Verification Decision Tree Flow Diagram leading to Accept, Revise, or Reject"
            >
              <defs>
                <marker
                  id="arrow-default"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#94A3B8" />
                </marker>
                <marker
                  id="arrow-active"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#1D4ED8" />
                </marker>
              </defs>

              {/* Edges */}
              {SVG_EDGES.map((edge) => {
                const active = isEdgeActive(edge.from, edge.to);
                return (
                  <g key={`${edge.from}-${edge.to}`}>
                    <path
                      d={edge.path}
                      fill="none"
                      stroke={active ? '#1D4ED8' : '#CBD5E1'}
                      strokeWidth={active ? 2.5 : 1.5}
                      markerEnd={active ? 'url(#arrow-active)' : 'url(#arrow-default)'}
                    />
                    <rect
                      x={edge.labelX - edge.label.length * 3.2 - 5}
                      y={edge.labelY - 10}
                      width={edge.label.length * 6.4 + 10}
                      height={16}
                      rx={3}
                      fill="#FFFFFF"
                    />
                    <text
                      x={edge.labelX}
                      y={edge.labelY + 2}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fontWeight={active ? 600 : 500}
                      fill={active ? '#1D4ED8' : '#64748B'}
                    >
                      {edge.label}
                    </text>
                  </g>
                );
              })}

              {/* Nodes */}
              {Object.values(NODE_LAYOUT).map((coords) => {
                const node = DECISION_NODES[coords.id];
                const isCurrent = coords.id === currentId;
                const isVisited = path.includes(coords.id);
                const colors = getNodeColors(node, isCurrent, isVisited);

                const subline =
                  node.id === 'start'
                    ? 'Query + Passages + Answer'
                    : node.id === 'gate-retrieval'
                      ? 'On-topic & authoritative?'
                      : node.id === 'gate-ambiguity'
                        ? 'Conflict transparently stated?'
                        : node.id === 'gate-entailment'
                          ? 'CHK-01, 03, 04 supported?'
                          : node.id === 'gate-context'
                            ? 'CHK-02, 05, 07 verified?'
                            : node.id === 'outcome-reject-retrieval'
                              ? 'Block · Re-retrieve sources'
                              : node.id === 'outcome-reject-hallucination'
                                ? 'Block · Log core defect'
                                : node.id === 'outcome-revise'
                                  ? 'Edit caveats & re-verify'
                                  : 'Approve & sign off';

                return (
                  <g
                    key={coords.id}
                    onClick={() => handleJumpToNode(coords.id)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleJumpToNode(coords.id);
                      }
                    }}
                  >
                    <rect
                      x={coords.x}
                      y={coords.y}
                      width={coords.w}
                      height={coords.h}
                      rx={8}
                      fill={colors.fill}
                      stroke={colors.stroke}
                      strokeWidth={isCurrent ? 2.2 : 1.25}
                    />
                    <text
                      x={coords.x + coords.w / 2}
                      y={coords.y + coords.h / 2 - 6}
                      textAnchor="middle"
                      fontSize="12.5"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fontWeight={700}
                      fill={colors.text}
                    >
                      {node.shortLabel}
                    </text>
                    <text
                      x={coords.x + coords.w / 2}
                      y={coords.y + coords.h / 2 + 13}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fontWeight={400}
                      fill="#475569"
                    >
                      {subline}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Interactive Step-Through Decision Navigator */}
        <div className="mt-6 bg-white border border-slate-200 rounded-lg p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              {path.map((nodeId, idx) => (
                <React.Fragment key={`${nodeId}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => setPath(path.slice(0, idx + 1))}
                    className={`hover:text-blue-700 transition-colors cursor-pointer ${
                      idx === path.length - 1
                        ? 'font-semibold text-slate-900'
                        : 'text-slate-500'
                    }`}
                  >
                    {DECISION_NODES[nodeId].shortLabel}
                  </button>
                  {idx < path.length - 1 && (
                    <span aria-hidden="true" className="text-slate-300">
                      /
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
            <span className="text-xs font-mono text-slate-400">
              Step {path.length} of Decision Flow
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7">
              {currentNode.type === 'outcome' ? (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    {currentNode.outcomeType === 'ACCEPT' && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                    )}
                    {currentNode.outcomeType === 'REVISE' && (
                      <AlertCircle className="w-5 h-5 text-amber-700" aria-hidden="true" />
                    )}
                    {currentNode.outcomeType === 'REJECT' && (
                      <XOctagon className="w-5 h-5 text-red-700" aria-hidden="true" />
                    )}
                    <span
                      className={`text-xs font-mono font-semibold ${
                        currentNode.outcomeType === 'ACCEPT'
                          ? 'text-emerald-700'
                          : currentNode.outcomeType === 'REVISE'
                            ? 'text-amber-700'
                            : 'text-red-700'
                      }`}
                    >
                      BINDING DISPOSITION: {currentNode.outcomeType}
                    </span>
                  </div>
                  <h3 className="font-editorial text-2xl font-medium text-slate-900">
                    {currentNode.label}
                  </h3>
                  <p className="mt-3 text-sm md:text-base text-slate-700 leading-relaxed">
                    {currentNode.guidance}
                  </p>
                  {currentNode.slaAction && (
                    <div className="mt-5 p-4 bg-[#F8F9FB] border border-slate-200 rounded-md">
                      <div className="text-xs font-semibold text-slate-500">
                        Required Analyst Action
                      </div>
                      <p className="mt-1 text-sm font-medium text-slate-900 leading-relaxed">
                        {currentNode.slaAction}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <div className="text-xs font-mono text-blue-700 mb-1.5">
                    Active Decision Gate
                  </div>
                  <h3 className="font-editorial text-2xl font-medium text-slate-900">
                    {currentNode.label}
                  </h3>
                  {currentNode.question && (
                    <p className="mt-3 text-base font-medium text-slate-900 leading-relaxed">
                      {currentNode.question}
                    </p>
                  )}
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                    {currentNode.guidance}
                  </p>
                </div>
              )}
            </div>

            {/* Branch Selector */}
            <div className="lg:col-span-5">
              {currentNode.nextOptions && currentNode.nextOptions.length > 0 ? (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-slate-500 mb-2">
                    Select Verification Finding to Advance
                  </div>
                  {currentNode.nextOptions.map((opt) => (
                    <button
                      key={opt.targetId}
                      type="button"
                      onClick={() => handleChooseNext(opt.targetId)}
                      className="w-full text-left p-4 bg-[#F8F9FB] hover:bg-blue-50/70 border border-slate-200 hover:border-blue-300 rounded-md transition-colors flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {opt.label}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {opt.condition}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-5 bg-[#F8F9FB] border border-slate-200 rounded-md">
                  <div className="text-xs font-semibold text-slate-500">
                    Terminal Outcome Reached
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    You have reached a binding protocol disposition. Test another branch
                    or apply this workflow directly to a live case in the Audit Workbench.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setPath(['start', 'gate-retrieval'])}
                      className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Evaluate Another Path
                    </button>
                    <a
                      href="#workbench"
                      className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      Open Audit Workbench
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
