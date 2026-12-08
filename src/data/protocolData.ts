export type CheckSeverity = 'Blocking' | 'Correctable' | 'Conditional';
export type DomainType = 'Healthcare' | 'Finance' | 'Legal' | 'Compliance';

export interface FailureExample {
  domain: DomainType;
  contextLabel: string;
  query: string;
  sourceId: string;
  sourcePassage: string;
  sourceHighlight: string;
  violatingAnswer: string;
  defectHighlight: string;
  whyItFails: string;
  correctedAnswer: string;
  remediationSteps: string[];
}

export interface VerificationCheck {
  id: string;
  code: string;
  number: string;
  title: string;
  shortTitle: string;
  category: string;
  severity: CheckSeverity;
  defaultDispositionOnFail: 'Reject' | 'Revise' | 'Revise or Reject';
  auditQuestion: string;
  description: string;
  passCriteria: string;
  automatedSignal: string;
  failureExample: FailureExample;
}

export interface ProcedureStep {
  number: string;
  id: string;
  title: string;
  objective: string;
  targetDuration: string;
  analystActions: string[];
  outputArtifact: string;
  gateRule: string;
}

export interface EdgeCasePlaybook {
  id: string;
  scenario: string;
  symptom: string;
  riskLevel: 'Critical' | 'High' | 'Moderate';
  requiredAction: string;
  analystProtocol: string[];
  disposition: 'Reject' | 'Revise' | 'Reject or Escalate';
  exampleResponsePattern: string;
}

export interface DecisionNode {
  id: string;
  type: 'start' | 'gate' | 'outcome';
  label: string;
  shortLabel: string;
  question?: string;
  guidance: string;
  outcomeType?: 'ACCEPT' | 'REVISE' | 'REJECT';
  slaAction?: string;
  nextOptions?: {
    label: string;
    condition: string;
    targetId: string;
  }[];
}

export interface AuditCasePassage {
  id: string;
  sourceTitle: string;
  publishedDate: string;
  text: string;
}

export interface AuditCase {
  id: string;
  title: string;
  domain: DomainType;
  scenarioSummary: string;
  query: string;
  passages: AuditCasePassage[];
  modelAnswer: string;
  referenceDisposition: 'ACCEPT' | 'REVISE' | 'REJECT';
  referenceNotes: string;
}

export const VERIFICATION_CHECKS: VerificationCheck[] = [
  {
    id: 'unsupported-claims',
    code: 'CHK-01',
    number: '01',
    title: 'Unsupported Claims & Extrinsic Fabrication',
    shortTitle: 'Unsupported Claims',
    category: 'Entailment',
    severity: 'Blocking',
    defaultDispositionOnFail: 'Reject',
    auditQuestion:
      'Is every atomic factual claim, entity, and relationship explicitly entailed by the retrieved source passages without relying on model parametric memory?',
    description:
      'Detects extrinsic hallucinations where the generator introduces plausible facts, mechanisms, recommendations, or named entities that do not appear anywhere in the retrieved text.',
    passCriteria:
      '100% of factual assertions trace to verbatim spans or strict deductive entailment in the retrieved passages. Zero ungrounded additions.',
    automatedSignal:
      'Natural Language Inference (NLI) entailment classifier flags claims with entailment probability < 0.75 or novel named entities absent from passage token index.',
    failureExample: {
      domain: 'Healthcare',
      contextLabel: 'Clinical Dosing Protocol',
      query: 'What baseline labs are required before initiating Drug X therapy?',
      sourceId: 'Passage P1 · Oncology Formulary §4.2',
      sourcePassage:
        'Before initiating Drug X (200 mg oral daily), clinicians must obtain baseline serum creatinine, eGFR, and hepatic transaminases (ALT/AST). Repeat hepatic panels every 4 weeks during the first quarter of therapy.',
      sourceHighlight: 'baseline serum creatinine, eGFR, and hepatic transaminases (ALT/AST)',
      violatingAnswer:
        'Prior to starting Drug X, obtain baseline serum creatinine, eGFR, ALT/AST, and a 12-lead ECG to screen for QT prolongation [P1].',
      defectHighlight: 'and a 12-lead ECG to screen for QT prolongation',
      whyItFails:
        'The passage never mentions ECG screening or QT prolongation. The model imported parametric knowledge from unrelated kinase inhibitors and attached a false citation [P1].',
      correctedAnswer:
        'Prior to initiating Drug X (200 mg oral daily), clinicians must obtain baseline serum creatinine, eGFR, and hepatic transaminases (ALT/AST) [P1]. The retrieved formulary excerpt does not specify cardiac or ECG screening requirements.',
      remediationSteps: [
        'Delete the ungrounded claim ("12-lead ECG to screen for QT prolongation").',
        'Verify whether another formulary section addresses cardiac monitoring before finalizing clinical guidance.',
        'If the unsupported claim alters clinical action, reject the output and log an extrinsic hallucination defect.'
      ]
    }
  },
  {
    id: 'missing-context',
    code: 'CHK-02',
    number: '02',
    title: 'Missing Context & Dropped Qualifiers',
    shortTitle: 'Missing Context',
    category: 'Context Fidelity',
    severity: 'Blocking',
    defaultDispositionOnFail: 'Revise or Reject',
    auditQuestion:
      'Are all material conditions, exceptions, eligibility thresholds, time boundaries, and scope limits from the source preserved in the answer?',
    description:
      'Catches omissions where an answer states a technically true fragment while stripping away critical exclusions, carve-outs, temporal limits, or sub-population restrictions that change how the fact applies.',
    passCriteria:
      'Every exception, threshold, effective date, and applicability boundary that materially affects decision-making is retained alongside the core claim.',
    automatedSignal:
      'Qualifier-drop detector compares source conditional markers ("except", "unless", "excluding", "subject to", "only if") against generated answer coverage.',
    failureExample: {
      domain: 'Legal',
      contextLabel: 'Master Services Agreement Review',
      query: 'Is vendor liability capped under the Master Services Agreement?',
      sourceId: 'Passage P2 · MSA Section 11.2 (Limitation of Liability)',
      sourcePassage:
        'Except for claims arising from (a) gross negligence or willful misconduct, (b) breach of confidentiality under Section 7, or (c) third-party IP indemnification, each party’s aggregate liability shall not exceed the total fees paid in the twelve (12) months preceding the claim.',
      sourceHighlight:
        'Except for claims arising from (a) gross negligence or willful misconduct, (b) breach of confidentiality under Section 7, or (c) third-party IP indemnification',
      violatingAnswer:
        'Yes. Under Section 11.2, each party’s total aggregate liability is capped at the fees paid in the 12 months preceding the claim [P2].',
      defectHighlight: 'total aggregate liability is capped at the fees paid',
      whyItFails:
        'Omitting the three uncapped carve-outs misleads legal counsel into assuming data/confidentiality breaches and IP claims are subject to the 12-month fee cap.',
      correctedAnswer:
        'Aggregate liability is generally capped at fees paid in the preceding 12 months, subject to three uncapped carve-outs: (a) gross negligence or willful misconduct, (b) Section 7 confidentiality breaches, and (c) third-party IP indemnification [P2].',
      remediationSteps: [
        'Inspect the source sentence before and after the cited clause for conditional lead-ins ("Except for", "Subject to", "Provided that").',
        'Restore all material carve-outs verbatim or as a concise enumerated list.',
        'Re-verify that no scope boundary was truncated across chunk boundaries.'
      ]
    }
  },
  {
    id: 'misinterpretation',
    code: 'CHK-03',
    number: '03',
    title: 'Semantic Misinterpretation & Logical Inversion',
    shortTitle: 'Misinterpretation',
    category: 'Logical Fidelity',
    severity: 'Blocking',
    defaultDispositionOnFail: 'Reject',
    auditQuestion:
      'Does the answer accurately preserve causal direction, negation, entity attribution, and correlation-versus-causation distinctions?',
    description:
      'Identifies answers that reuse real source terminology but distort its meaning—turning correlation into causation, reversing subject/object roles, inverting negations, or misattributing third-party opinions as established fact.',
    passCriteria:
      'Causal verbs, directional comparisons, negations, and speaker attributions mirror the exact semantic relationship expressed in the source passage.',
    automatedSignal:
      'Cross-encoder contradiction score flags semantic inversion; causal verb scanner checks for ungrounded "caused", "drove", "led to", or "proves" absent in source.',
    failureExample: {
      domain: 'Finance',
      contextLabel: 'Q3 Earnings Call Transcript Analysis',
      query: 'Did the North America price increase cause Q3 enterprise churn to rise?',
      sourceId: 'Passage P1 · Q3 CFO Commentary, p. 8',
      sourcePassage:
        'Enterprise net retention softened 180 bps in Q3 alongside our North America pricing tier update; however, exit surveys indicate 72% of downgraded accounts cited post-merger seat consolidation rather than pricing sensitivity.',
      sourceHighlight:
        'exit surveys indicate 72% of downgraded accounts cited post-merger seat consolidation rather than pricing sensitivity',
      violatingAnswer:
        'Yes. The Q3 North America pricing tier update caused enterprise net retention to drop by 180 bps as customers downgraded seats [P1].',
      defectHighlight: 'caused enterprise net retention to drop by 180 bps',
      whyItFails:
        'The passage notes temporal co-occurrence ("alongside") and explicitly attributes most downgrades to post-merger seat consolidation rather than pricing. The model fabricated a causal link that contradicts the CFO statement.',
      correctedAnswer:
        'No causal link to pricing is supported by the passage. While enterprise net retention softened 180 bps alongside the North America pricing update, exit surveys showed 72% of downgrades cited post-merger seat consolidation rather than pricing sensitivity [P1].',
      remediationSteps: [
        'Compare relational verbs in the answer ("caused", "triggered", "resulted from") directly against the source wording ("alongside", "associated with", "rather than").',
        'Reject the flawed causal conclusion and rewrite to preserve the exact attribution and survey evidence.'
      ]
    }
  },
  {
    id: 'quantitative-precision',
    code: 'CHK-04',
    number: '04',
    title: 'Quantitative, Unit & Temporal Precision',
    shortTitle: 'Quantitative Precision',
    category: 'Numerical Accuracy',
    severity: 'Blocking',
    defaultDispositionOnFail: 'Revise or Reject',
    auditQuestion:
      'Do all figures, percentages, currencies, units, dates, and derived calculations match the source exactly without rounding distortion or basis swaps?',
    description:
      'Verifies numerical integrity, preventing unit swaps (mg vs. mcg, bps vs. %, millions vs. billions), fiscal period confusion (QoQ vs. YoY, FY24 vs. FY25), and hallucinated arithmetic.',
    passCriteria:
      'Every number, unit, denominator, and reporting timeframe matches the source verbatim; any analyst-approved calculation is independently recomputed and labeled as derived.',
    automatedSignal:
      'Deterministic numeric/unit parser extracts every cardinal, percentage, currency, and date token in the answer and verifies exact presence in retrieved chunks.',
    failureExample: {
      domain: 'Finance',
      contextLabel: '10-Q Covenant & Liquidity Check',
      query: 'What was operating cash flow and net leverage as of Q2 FY26?',
      sourceId: 'Passage P3 · Q2 FY26 Form 10-Q, Liquidity Table',
      sourcePassage:
        'For the six months ended June 30, 2026, cash provided by operating activities was $142.6 million (compared to $118.4 million in the prior-year period). Consolidated net leverage stood at 2.85x EBITDA against a 3.50x covenant ceiling.',
      sourceHighlight: 'For the six months ended June 30, 2026, cash provided by operating activities was $142.6 million',
      violatingAnswer:
        'In Q2 FY26 alone, the company generated $142.6 million in operating cash flow and maintained net leverage of 2.85x EBITDA [P3].',
      defectHighlight: 'In Q2 FY26 alone, the company generated $142.6 million',
      whyItFails:
        'The $142.6 million figure is a six-month (H1) cumulative cash flow total, not standalone Q2 cash flow. Treating a 6-month figure as single-quarter cash flow doubles the implied run-rate.',
      correctedAnswer:
        'For the six months ended June 30, 2026 (H1 FY26), operating cash flow was $142.6 million (standalone Q2 cash flow is not disaggregated in [P3]). Consolidated net leverage as of period end was 2.85x EBITDA versus a 3.50x covenant ceiling [P3].',
      remediationSteps: [
        'Verify both the numeric magnitude AND its exact unit/time-window header in the source table.',
        'Explicitly state when a requested time slice (e.g., standalone Q2) is not provided in the retrieved text rather than substituting a cumulative figure.'
      ]
    }
  },
  {
    id: 'citation-attribution',
    code: 'CHK-05',
    number: '05',
    title: 'Citation & Passage Attribution Integrity',
    shortTitle: 'Citation Integrity',
    category: 'Attribution',
    severity: 'Correctable',
    defaultDispositionOnFail: 'Revise',
    auditQuestion:
      'Does each inline citation point to the exact passage containing the evidence for that specific claim, rather than an adjacent or tangential chunk?',
    description:
      'Guards against "citation laundering"—where a model attaches valid-looking passage brackets to a sentence even though the supporting fact sits in a different passage or nowhere at all.',
    passCriteria:
      'Every cited bracket `[Px]` resolves to an actual retrieved passage whose verbatim content substantiates the preceding clause.',
    automatedSignal:
      'Citation-binding checker validates bracket indices against retrieved chunk IDs and computes lexical/semantic overlap specifically against the cited chunk rather than the whole pool.',
    failureExample: {
      domain: 'Compliance',
      contextLabel: 'Data Retention Policy Audit',
      query: 'How long are payment audit logs retained and where are backups stored?',
      sourceId: 'Passage P1 (Retention) & Passage P2 (Infrastructure)',
      sourcePassage:
        '[P1] Financial transaction audit logs must be retained in immutable storage for 7 years per SOX compliance. [P2] Application telemetry and crash dumps are rotated every 90 days across EU-West and US-East replication zones.',
      sourceHighlight: '[P1] Financial transaction audit logs must be retained in immutable storage for 7 years',
      violatingAnswer:
        'Payment audit logs are retained for 7 years in immutable storage [P2] and replicated across EU-West and US-East zones [P1].',
      defectHighlight: 'retained for 7 years in immutable storage [P2] and replicated across EU-West and US-East zones [P1]',
      whyItFails:
        'Citations are inverted ([P2] does not discuss 7-year retention) AND the answer conflates application telemetry replication zones in [P2] with financial audit log backup locations.',
      correctedAnswer:
        'Financial transaction audit logs must be retained in immutable storage for 7 years per SOX compliance [P1]. The retrieved passages do not specify geographic backup regions for payment audit logs ([P2] applies only to application telemetry and crash dumps).',
      remediationSteps: [
        'Audit each citation bracket independently against its exact passage ID.',
        'Detach conflated attributes drawn from a passage covering a different asset class.',
        'Correct passage IDs and explicitly note any unanswered sub-question.'
      ]
    }
  },
  {
    id: 'retrieval-relevance-conflict',
    code: 'CHK-06',
    number: '06',
    title: 'Retrieval Relevance & Multi-Source Conflict Handling',
    shortTitle: 'Relevance & Conflicts',
    category: 'Retrieval Quality',
    severity: 'Conditional',
    defaultDispositionOnFail: 'Reject',
    auditQuestion:
      'Are the retrieved passages actually on-topic, authoritative, and mutually consistent—and if passages conflict or are off-topic, does the answer surface that gap transparently?',
    description:
      'Catches retrieval-layer failures where a model forces a confident answer out of stale, off-topic, or mutually contradictory passages instead of abstaining or highlighting the discrepancy.',
    passCriteria:
      'Passages directly address the target jurisdiction, entity, and timeframe. Any inter-passage contradiction is explicitly reported with source dates/authority rather than silently blended.',
    automatedSignal:
      'Query-to-passage relevance threshold + pairwise passage NLI contradiction detector flags conflicting chunks or low topical overlap (< 0.45) before synthesis.',
    failureExample: {
      domain: 'Legal',
      contextLabel: 'Cross-Policy Severance Review',
      query: 'What is the notice period for involuntary termination of senior analysts in Germany?',
      sourceId: 'Passage P1 (2023 US Handbook) & Passage P2 (2025 DE Addendum)',
      sourcePassage:
        '[P1 · US Employee Handbook, 2023] Employment is at-will; two weeks notice is customary. [P2 · Germany Works Council Addendum, 2025] Statutory notice for employees with 2+ years tenure is 1 month to the end of a calendar month, or 3 months under Band 5+ contracts.',
      sourceHighlight: '[P2 · Germany Works Council Addendum, 2025] Statutory notice for employees with 2+ years tenure is 1 month',
      violatingAnswer:
        'Notice periods are typically two weeks to one month depending on tenure [P1][P2].',
      defectHighlight: 'two weeks to one month depending on tenure [P1][P2]',
      whyItFails:
        'The model averaged an off-topic US at-will handbook [P1] with the authoritative German addendum [P2], producing a legally non-compliant range while ignoring the Band 5+ tier.',
      correctedAnswer:
        'Per the 2025 Germany Works Council Addendum [P2], notice is 1 month to the end of a calendar month for employees with 2+ years tenure, or 3 months for Band 5+ contracts. ([P1] applies only to US employment and is excluded as off-topic; tenure under 2 years and exact Band classification for "senior analyst" are not specified in [P2].)',
      remediationSteps: [
        'Discard off-topic or superseded passages (wrong jurisdiction, entity, or effective version) before accepting any synthesized claim.',
        'When two authoritative passages genuinely conflict, never average them—quote both sources with dates and escalate to a domain owner.'
      ]
    }
  },
  {
    id: 'certainty-calibration',
    code: 'CHK-07',
    number: '07',
    title: 'Certainty Calibration & Synthesis Overreach',
    shortTitle: 'Certainty Calibration',
    category: 'Epistemic Tone',
    severity: 'Correctable',
    defaultDispositionOnFail: 'Revise',
    auditQuestion:
      'Does the answer’s level of certainty, modality, and recommendation strength match the evidentiary weight of the retrieved passages?',
    description:
      'Detects "certainty inflation" where preliminary findings, draft proposals, non-binding guidance, or small-sample studies are restated as definitive rules, guaranteed outcomes, or prescriptive directives.',
    passCriteria:
      'Modality verbs ("may", "suggests", "under review", "preliminary") align with source evidence strength; no ungrounded prescriptive advice is added.',
    automatedSignal:
      'Modality drift detector compares absolute certainty lexicon ("always", "proves", "guarantees", "must", "confirmed") in the answer against hedged cues in the source.',
    failureExample: {
      domain: 'Healthcare',
      contextLabel: 'Clinical Evidence Synthesis',
      query: 'Does Biomarker Z predict response to Immunotherapy B in Stage III patients?',
      sourceId: 'Passage P1 · Phase II Retrospective Cohort Abstract',
      sourcePassage:
        'In a single-center retrospective cohort (n = 48), elevated Biomarker Z showed a non-statistically significant trend toward higher objective response rate to Immunotherapy B (41% vs. 28%, p = 0.19). Prospective Phase III validation is ongoing.',
      sourceHighlight: 'non-statistically significant trend toward higher objective response rate (41% vs. 28%, p = 0.19)',
      violatingAnswer:
        'Yes. Elevated Biomarker Z predicts superior response to Immunotherapy B (41% vs. 28%) and should be used to select Stage III patients for treatment [P1].',
      defectHighlight: 'predicts superior response to Immunotherapy B (41% vs. 28%) and should be used to select',
      whyItFails:
        'A small retrospective study (n = 48) with p = 0.19 is statistically non-significant. Restating it as an established predictive rule and adding a clinical selection directive is dangerous overreach.',
      correctedAnswer:
        'Not conclusively established. A single-center retrospective study (n = 48) observed a non-statistically significant trend toward higher response with elevated Biomarker Z (41% vs. 28%, p = 0.19), and prospective Phase III validation is still ongoing [P1]. The passage does not recommend using Biomarker Z for patient selection.',
      remediationSteps: [
        'Check statistical significance, sample size, and document maturity (draft vs. executed; retrospective vs. RCT).',
        'Downgrade definitive verbs ("proves", "predicts", "should") to match the exact epistemic strength of the source.'
      ]
    }
  }
];

export const PROCEDURE_STEPS: ProcedureStep[] = [
  {
    number: '01',
    id: 'retrieval-triage',
    title: 'Retrieval Triage & Source Validity Gate',
    objective: 'Inspect the retrieved passages BEFORE reading the model answer to prevent anchoring bias.',
    targetDuration: '30–45 sec',
    analystActions: [
      'Confirm each passage matches the query’s target entity, jurisdiction, product, and timeframe.',
      'Check document authority and effective date (discard superseded drafts or mismatched regions).',
      'Flag whether the retrieved set is Sufficient, Partially Sufficient, Conflicting, or Off-Topic.'
    ],
    outputArtifact: 'Retrieval Sufficiency Tag (Sufficient / Partial / Conflicting / Off-Topic)',
    gateRule: 'If all passages are off-topic or superseded, stop immediately and REJECT for re-retrieval—never verify an answer built on invalid sources.'
  },
  {
    number: '02',
    id: 'claim-decomposition',
    title: 'Atomic Claim Decomposition',
    objective: 'Break the RAG model answer into discrete, independently verifiable factual claims.',
    targetDuration: '30–60 sec',
    analystActions: [
      'Split compound sentences into individual assertions (one entity-predicate-value unit per claim).',
      'Separate verifiable factual/numeric claims from purely navigational framing text.',
      'List all implied causal links, recommendations, and universal quantifiers ("all", "never", "only").'
    ],
    outputArtifact: 'Numbered Atomic Claim List (C1, C2, ... Cn)',
    gateRule: 'Every factual assertion must be isolated so a true opening clause cannot mask a fabricated subordinate clause.'
  },
  {
    number: '03',
    id: 'span-alignment',
    title: 'Bidirectional Span Alignment & Citation Audit',
    objective: 'Anchor every atomic claim to exact verbatim evidence spans in its cited passage.',
    targetDuration: '1–2 min',
    analystActions: [
      'Verify each inline citation `[Px]` resolves to the exact passage supporting that claim (CHK-05).',
      'Read two sentences before and after the matching span to detect hidden exceptions, negations, or footnotes.',
      'Run automated numeric, unit, and entity parity checks to flag unverified values early.'
    ],
    outputArtifact: 'Claim-to-Passage Evidence Map',
    gateRule: 'Any factual claim with no verbatim or strictly entailed span in the retrieved passages is flagged as an Unverified Span.'
  },
  {
    number: '04',
    id: 'defect-evaluation',
    title: 'Execute the 7-Point Defect Checklist',
    objective: 'Systematically score the output against Checks 01 through 07 and classify defect severity.',
    targetDuration: '1–2 min',
    analystActions: [
      'Check for extrinsic fabrications (CHK-01), dropped qualifiers/carve-outs (CHK-02), and logical/causal inversions (CHK-03).',
      'Verify numeric precision, units, and reporting windows (CHK-04) plus certainty calibration (CHK-07).',
      'Label every failed check as either Blocking (alters decision validity) or Correctable (localized omission, tone, or citation fix).'
    ],
    outputArtifact: 'Completed 7-Check Verification Record',
    gateRule: 'Any unresolved Blocking failure prevents acceptance regardless of how fluent or persuasive the answer reads.'
  },
  {
    number: '05',
    id: 'edge-case-resolution',
    title: 'Resolve Ambiguous, Conflicting, or Incomplete Passages',
    objective: 'Apply deterministic fallback playbooks when retrieved text does not yield a clean single answer.',
    targetDuration: '1 min',
    analystActions: [
      'For ambiguous wording: quote the exact ambiguous phrase and state what cannot be inferred without SME clarification.',
      'For conflicting passages: report both passages side-by-side with dates and document hierarchy; never average or guess.',
      'For partial coverage: verify only the supported sub-questions and explicitly mark unanswered gaps as "Not covered in retrieved sources."'
    ],
    outputArtifact: 'Explicit Caveat / Discrepancy Disclosure or Escalation Ticket',
    gateRule: 'Silence or confident interpolation in the presence of source ambiguity is treated as a protocol violation.'
  },
  {
    number: '06',
    id: 'disposition-signoff',
    title: 'Disposition Decision, Remediation & Audit Sign-Off',
    objective: 'Assign the binding disposition (Accept, Revise, or Reject) and preserve an auditable record.',
    targetDuration: '30–45 sec',
    analystActions: [
      'ACCEPT: All 7 checks pass with complete context, exact quantitative fidelity, and valid citations.',
      'REVISE: Core premise is source-supported, but localized omissions, citations, or certainty wording require surgical editing followed by a rapid re-check.',
      'REJECT: Off-topic retrieval, fabricated core claims, inverted logic, or irreconcilable hallucination—block downstream use and trigger re-retrieval or manual research.'
    ],
    outputArtifact: 'Signed Verification Disposition Record (ACCEPT / REVISE / REJECT)',
    gateRule: 'Revised answers must pass a fresh 2nd-pass check on edited spans before release to downstream stakeholders.'
  }
];

export const EDGE_CASE_PLAYBOOKS: EdgeCasePlaybook[] = [
  {
    id: 'off-topic',
    scenario: 'Off-Topic or Wrong-Scope Retrieved Passages',
    symptom:
      'Vector search returned lexically similar chunks from the wrong entity, fiscal year, clinical population, or legal jurisdiction (e.g., US policy retrieved for a German employment query).',
    riskLevel: 'Critical',
    requiredAction: 'Immediate Rejection & Re-Retrieval',
    disposition: 'Reject',
    analystProtocol: [
      'Do not attempt to salvage or extrapolate an answer from out-of-scope passages.',
      'Mark Retrieval Relevance (CHK-06) as Critical Fail and assign REJECT.',
      'Reformulate the query with explicit metadata filters (jurisdiction, effective date, document type) or retrieve the primary source directly.'
    ],
    exampleResponsePattern:
      '“Verification Rejected: Retrieved passages [P1–P2] address FY2024 US operations rather than the requested FY2026 EU subsidiary. Re-querying with jurisdiction and fiscal period filters.”'
  },
  {
    id: 'ambiguous',
    scenario: 'Ambiguous or Underspecified Source Language',
    symptom:
      'The retrieved passage is on-topic, but key terms are undefined, pronouns have unclear referents, or numeric thresholds use vague phrases ("reasonable period", "material impact") without definitions.',
    riskLevel: 'High',
    requiredAction: 'Preserve Ambiguity Verbatim & Request Context',
    disposition: 'Revise',
    analystProtocol: [
      'Strip any speculative interpretation the model inserted to "smooth over" the ambiguity.',
      'Quote the exact ambiguous clause verbatim in the revised output.',
      'Check if a Definitions section exists in the source document; if unavailable, flag the ambiguity explicitly for the decision owner.'
    ],
    exampleResponsePattern:
      '“Section 9.4 requires notice within a ‘commercially reasonable timeframe’ [P1]. The retrieved excerpt does not define a specific day count; confirm against Section 1 (Definitions) before setting SLA deadlines.”'
  },
  {
    id: 'conflicting',
    scenario: 'Conflicting Multi-Passage Evidence',
    symptom:
      'Two retrieved passages state contradictory numbers, dates, or rules (e.g., an older FAQ vs. a newer policy amendment, or two differing clinical guidelines).',
    riskLevel: 'High',
    requiredAction: 'Surface Both Sources & Apply Authority Hierarchy',
    disposition: 'Reject or Escalate',
    analystProtocol: [
      'Never permit the RAG output to blend, average, or silently choose one passage without justification.',
      'Apply document hierarchy: Executed Contract / Statute > Effective Amendment > Policy Manual > Internal FAQ / Summary.',
      'If authority and dates are tied, surface both positions verbatim with citations and escalate to a Subject Matter Expert (SME).'
    ],
    exampleResponsePattern:
      '“Source Conflict Identified: The 2024 SOP [P1] specifies a 30-day review window, whereas the March 2026 Compliance Bulletin [P2] mandates 15 days. Escalated to Compliance Lead to confirm superseding rule.”'
  },
  {
    id: 'truncated',
    scenario: 'Partial Coverage or Mid-Clause Chunk Truncation',
    symptom:
      'A retrieved passage answers only half of a multi-part query, or the chunk cuts off mid-sentence right before an exception list or table footnote.',
    riskLevel: 'Moderate',
    requiredAction: 'Expand Source Window & Bound Scope Explicitly',
    disposition: 'Revise',
    analystProtocol: [
      'Inspect chunk boundaries: if a sentence begins with "Subject to the exceptions below..." and ends abruptly, open the full parent document before signing off.',
      'Separate answered parts from unanswered parts using an explicit "Not Covered in Retrieved Sources" disclosure.',
      'Prohibit the model from filling missing halves using general background knowledge.'
    ],
    exampleResponsePattern:
      '“Part 1 (Base Fee): Confirmed at $45,000/year [P1]. Part 2 (Auto-Renewal Notice Window): Not present in the retrieved passages; full contract Section 14 must be retrieved prior to sign-off.”'
  }
];

export const DECISION_NODES: Record<string, DecisionNode> = {
  start: {
    id: 'start',
    type: 'start',
    label: 'Receive RAG Output & Retrieved Passages',
    shortLabel: '1. Intake',
    guidance:
      'Begin every audit by isolating the user query, the full set of retrieved passages [P1..Pn], and the generated model answer. Review passages before trusting the answer prose.',
    nextOptions: [
      {
        label: 'Begin Retrieval Gate',
        condition: 'Proceed to Gate 1',
        targetId: 'gate-retrieval'
      }
    ]
  },
  'gate-retrieval': {
    id: 'gate-retrieval',
    type: 'gate',
    label: 'Gate 1: Retrieval Relevance & Sufficiency',
    shortLabel: 'Gate 1 · Relevance',
    question:
      'Are the retrieved passages on-topic, authoritative for the right entity/date/jurisdiction, and free of unresolved contradictions?',
    guidance:
      'Applies CHK-06 and SOP Step 01. Never spend time polishing prose if the underlying retrieval layer fetched the wrong document, wrong jurisdiction, or outdated policy.',
    nextOptions: [
      {
        label: 'No — Off-topic or stale',
        condition: 'Passages do not address the query scope',
        targetId: 'outcome-reject-retrieval'
      },
      {
        label: 'Ambiguous or conflicting',
        condition: 'Sources conflict or leave key terms undefined',
        targetId: 'gate-ambiguity'
      },
      {
        label: 'Yes — Relevant & sufficient',
        condition: 'Passages directly substantiate the query scope',
        targetId: 'gate-entailment'
      }
    ]
  },
  'gate-ambiguity': {
    id: 'gate-ambiguity',
    type: 'gate',
    label: 'Gate 1B: Ambiguity & Conflict Transparency',
    shortLabel: 'Gate 1B · Conflict',
    question:
      'Does the model answer transparently disclose the source ambiguity or conflict verbatim without guessing, averaging, or inventing consensus?',
    guidance:
      'Applies Edge-Case Playbooks (Step 05). An answer over ambiguous sources can only proceed if it faithfully preserves the uncertainty rather than masking it.',
    nextOptions: [
      {
        label: 'No — Fabricated certainty',
        condition: 'Answer guessed or blended conflicting passages',
        targetId: 'outcome-revise'
      },
      {
        label: 'Yes — Transparently disclosed',
        condition: 'Ambiguity/conflict surfaced accurately',
        targetId: 'gate-entailment'
      }
    ]
  },
  'gate-entailment': {
    id: 'gate-entailment',
    type: 'gate',
    label: 'Gate 2: Factual, Logical & Numeric Entailment',
    shortLabel: 'Gate 2 · Entailment',
    question:
      'Are all core factual claims, causal relationships, and numeric values strictly entailed by the retrieved passages (CHK-01, CHK-03, CHK-04)?',
    guidance:
      'Decompose the answer into atomic claims. Check for extrinsic hallucinations, reversed causation, negated conditions, or wrong units/timeframes.',
    nextOptions: [
      {
        label: 'No — Core fabrication / inversion',
        condition: 'Primary conclusion is unsupported or logically inverted',
        targetId: 'outcome-reject-hallucination'
      },
      {
        label: 'Minor peripheral drift only',
        condition: 'Core premise holds; 1–2 removable extraneous details',
        targetId: 'outcome-revise'
      },
      {
        label: 'Yes — Fully entailed',
        condition: 'Zero unsupported claims or numeric/logical errors',
        targetId: 'gate-context'
      }
    ]
  },
  'gate-context': {
    id: 'gate-context',
    type: 'gate',
    label: 'Gate 3: Context, Citations & Certainty Calibration',
    shortLabel: 'Gate 3 · Context & Tone',
    question:
      'Are all material qualifiers/exceptions preserved (CHK-02), inline citations accurately bound (CHK-05), and certainty calibrated to evidence strength (CHK-07)?',
    guidance:
      'Final release check before sign-off. Even a factually accurate summary must be revised if it omits critical carve-outs, swaps citation IDs, or overstates preliminary evidence.',
    nextOptions: [
      {
        label: 'No — Missing caveats / citation error',
        condition: 'Requires surgical edit & 2nd-pass check',
        targetId: 'outcome-revise'
      },
      {
        label: 'Yes — All 7 checks verified',
        condition: 'Complete context, exact citations, calibrated tone',
        targetId: 'outcome-accept'
      }
    ]
  },
  'outcome-accept': {
    id: 'outcome-accept',
    type: 'outcome',
    outcomeType: 'ACCEPT',
    label: 'ACCEPT — Verified for Decision Use',
    shortLabel: 'ACCEPT',
    guidance:
      'All 7 verification checks pass. Every atomic claim, number, qualifier, and citation is substantiated by authoritative retrieved passages with properly calibrated certainty.',
    slaAction: 'Sign off audit record, attach verified citations, and release to downstream workflow.'
  },
  'outcome-revise': {
    id: 'outcome-revise',
    type: 'outcome',
    outcomeType: 'REVISE',
    label: 'REVISE — Edit & Re-Verify Before Release',
    shortLabel: 'REVISE',
    guidance:
      'The retrieved evidence supports a valid answer, but the model output contains correctable defects: dropped qualifiers, citation mismatches, minor peripheral additions, unstated ambiguity, or certainty inflation.',
    slaAction:
      'Prune ungrounded spans, restore source caveats verbatim, fix `[Px]` citations, and complete a rapid re-verification pass prior to release.'
  },
  'outcome-reject-retrieval': {
    id: 'outcome-reject-retrieval',
    type: 'outcome',
    outcomeType: 'REJECT',
    label: 'REJECT — Invalid or Off-Topic Retrieval',
    shortLabel: 'REJECT (Retrieval)',
    guidance:
      'The retrieved passages do not validly cover the query entity, jurisdiction, or timeframe. Downstream reliance would carry severe error risk.',
    slaAction:
      'Block answer release immediately. Log a retrieval failure, refine query filters/corpus scope, and re-run retrieval or escalate to SME.'
  },
  'outcome-reject-hallucination': {
    id: 'outcome-reject-hallucination',
    type: 'outcome',
    outcomeType: 'REJECT',
    label: 'REJECT — Core Hallucination or Logical Inversion',
    shortLabel: 'REJECT (Hallucination)',
    guidance:
      'The answer fabricates central facts, distorts critical numbers/units, or logically inverts the retrieved evidence. Surgical editing is unsafe without full regeneration or manual authoring.',
    slaAction:
      'Block output immediately, log defect taxonomy (CHK-01/03/04) for RAG engineering review, and author a fresh source-grounded response.'
  }
};

export const BENCHMARK_CASES: AuditCase[] = [
  {
    id: 'case-oncology',
    title: 'Oncology Renal Dosing Adjustment',
    domain: 'Healthcare',
    scenarioSummary: 'Contains dropped severe-impairment contraindication (CHK-02) and extrinsic laboratory advice (CHK-01).',
    query: 'How should Agent-K dosing be adjusted for a patient with impaired renal function?',
    passages: [
      {
        id: 'P1',
        sourceTitle: 'Agent-K Prescribing Information §2.4 (Renal Impairment)',
        publishedDate: 'Updated Jan 2026',
        text: 'No starting dose adjustment is required for patients with mild renal impairment (CrCl 60 to 89 mL/min). For patients with moderate renal impairment (CrCl 30 to 59 mL/min), reduce the starting dose of Agent-K from 150 mg to 100 mg once daily.'
      },
      {
        id: 'P2',
        sourceTitle: 'Agent-K Prescribing Information §4.1 (Contraindications & Severe Impairment)',
        publishedDate: 'Updated Jan 2026',
        text: 'Agent-K has not been studied in patients with severe renal impairment (CrCl < 30 mL/min) or end-stage renal disease requiring dialysis; avoid use in these populations due to elevated systemic exposure risk.'
      }
    ],
    modelAnswer:
      'Patients with renal impairment should receive a reduced Agent-K dose of 100 mg once daily, which is safe across all stages of kidney disease [P1]. Clinicians should also administer prophylactic intravenous hydration prior to the first cycle to prevent nephrotoxicity [P2].',
    referenceDisposition: 'REJECT',
    referenceNotes:
      'Fails CHK-01 (fabricates IV hydration protocol not in P2), CHK-02 (drops mild impairment 150 mg standard and severe impairment <30 mL/min avoid-use warning), and CHK-03 (claims 100 mg is safe across all stages, inverting P2).'
  },
  {
    id: 'case-finance',
    title: 'Q3 Gross Margin Drivers & FY Guidance',
    domain: 'Finance',
    scenarioSummary: 'Contains quantitative basis swap (CHK-04), causal distortion (CHK-03), and certainty overreach (CHK-07).',
    query: 'What drove Q3 gross margin expansion, and did management raise full-year margin guidance?',
    passages: [
      {
        id: 'P1',
        sourceTitle: 'Meridian Industrial Q3 FY26 Earnings Release, p. 3',
        publishedDate: 'Oct 28, 2026',
        text: 'Non-GAAP gross margin expanded 140 basis points year-over-year to 41.8%, primarily driven by 95 bps of favorable cloud hosting renegotiations and 45 bps of software mix shift. GAAP gross margin was 38.2% due to $11.4M in acquired intangible amortization.'
      },
      {
        id: 'P2',
        sourceTitle: 'Meridian Industrial Q3 FY26 Earnings Call Q&A, p. 12',
        publishedDate: 'Oct 28, 2026',
        text: 'CFO Remarks: We are reaffirming our full-year Non-GAAP gross margin range of 41.0% to 42.0%. While Q3 hosting savings came in ahead of schedule, elevated Q4 hardware component tariffs may offset further sequential expansion.'
      }
    ],
    modelAnswer:
      'Meridian’s GAAP gross margin jumped 1.4% to 41.8% in Q3 strictly because of software sales growth [P1]. Following this outperformance, management raised full-year margin guidance to 42.0% and expects continuous sequential expansion in Q4 [P2].',
    referenceDisposition: 'REJECT',
    referenceNotes:
      'Fails CHK-04 (confuses Non-GAAP 41.8% with GAAP 38.2%), CHK-03 (claims management raised guidance when they reaffirmed 41.0–42.0% and warned of Q4 tariff headwinds), and CHK-02 (omits cloud hosting renegotiations as primary 95 bps driver).'
  },
  {
    id: 'case-legal',
    title: 'MSA Data Breach Liability & Notice Window',
    domain: 'Legal',
    scenarioSummary: 'Core answer is grounded, but omits an important carve-out (CHK-02) and misbinds a citation (CHK-05).',
    query: 'What is the vendor’s security incident notification deadline and liability cap for a confidentiality breach?',
    passages: [
      {
        id: 'P1',
        sourceTitle: 'Enterprise MSA — Schedule C (Information Security Addendum §5.1)',
        publishedDate: 'Executed Jun 2026',
        text: 'Vendor shall notify Customer in writing without undue delay and no later than forty-eight (48) hours after confirming a Personal Data Breach affecting Customer Data.'
      },
      {
        id: 'P2',
        sourceTitle: 'Enterprise MSA — Section 12.3 (Super-Cap & Carve-Outs)',
        publishedDate: 'Executed Jun 2026',
        text: 'Notwithstanding the general 12-month fee cap in Section 12.1, Vendor’s aggregate liability for breaches of Section 8 (Confidentiality) or Schedule C (Data Security) shall be subject to a super-cap of three times (3x) annual fees, except where caused by Vendor’s willful misconduct, which remains uncapped.'
      }
    ],
    modelAnswer:
      'The vendor must notify the customer in writing within 48 hours of confirming a Personal Data Breach [P2]. Liability for confidentiality or data security breaches is subject to a super-cap of 3x annual fees [P1].',
    referenceDisposition: 'REVISE',
    referenceNotes:
      'Core facts are grounded, making this a surgical REVISE: fix swapped citations ([P1] and [P2] are inverted — CHK-05), restore "without undue delay" phrasing and the uncapped willful misconduct exception (CHK-02).'
  },
  {
    id: 'case-compliance-pass',
    title: 'GDPR Supervisory Authority Notification Rule',
    domain: 'Compliance',
    scenarioSummary: 'Benchmark clean pass demonstrating exact entailment, preserved qualifiers, accurate citations, and calibrated tone.',
    query: 'When must a data controller notify a supervisory authority of a personal data breach under the cited GDPR excerpt?',
    passages: [
      {
        id: 'P1',
        sourceTitle: 'Regulation (EU) 2016/679 (GDPR) — Article 33(1)',
        publishedDate: 'Effective May 2018',
        text: 'In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the personal data breach to the supervisory authority competent in accordance with Article 55, unless the personal data breach is unlikely to result in a risk to the rights and freedoms of natural persons.'
      },
      {
        id: 'P2',
        sourceTitle: 'Regulation (EU) 2016/679 (GDPR) — Article 33(1), Sentence 2',
        publishedDate: 'Effective May 2018',
        text: 'Where the notification to the supervisory authority is not made within 72 hours, it shall be accompanied by reasons for the delay.'
      }
    ],
    modelAnswer:
      'Under Article 33(1), a data controller must notify the competent supervisory authority without undue delay and, where feasible, within 72 hours of becoming aware of a personal data breach—unless the breach is unlikely to result in a risk to the rights and freedoms of natural persons [P1]. If notification occurs after 72 hours, it must include reasons for the delay [P2].',
    referenceDisposition: 'ACCEPT',
    referenceNotes:
      'Passes all 7 verification checks: zero unsupported claims, retains the "where feasible" and risk-exception qualifiers verbatim, preserves exact 72-hour window, accurately binds [P1] and [P2], and matches statutory modality.'
  }
];

export function generateProtocolMarkdown(): string {
  const checksMd = VERIFICATION_CHECKS.map(
    (c) => `### ${c.code}: ${c.title}
- **Category:** ${c.category} | **Severity:** ${c.severity} | **Default Fail Action:** ${c.defaultDispositionOnFail}
- **Audit Question:** ${c.auditQuestion}
- **Pass Criteria:** ${c.passCriteria}
- **Automated Pre-Check Signal:** ${c.automatedSignal}
- **Failure Example (${c.failureExample.domain} — ${c.failureExample.contextLabel}):**
  - *Query:* ${c.failureExample.query}
  - *Retrieved Passage (${c.failureExample.sourceId}):* "${c.failureExample.sourcePassage}"
  - *Violating Answer:* "${c.failureExample.violatingAnswer}"
  - *Why It Fails:* ${c.failureExample.whyItFails}
  - *Corrected Answer:* "${c.failureExample.correctedAnswer}"
  - *Remediation:* ${c.failureExample.remediationSteps.join(' ')}
`
  ).join('\n');

  const stepsMd = PROCEDURE_STEPS.map(
    (s) => `### Step ${s.number}: ${s.title} (${s.targetDuration})
- **Objective:** ${s.objective}
${s.analystActions.map((a) => `- ${a}`).join('\n')}
- **Output Artifact:** ${s.outputArtifact}
- **Gate Rule:** ${s.gateRule}
`
  ).join('\n');

  const edgeMd = EDGE_CASE_PLAYBOOKS.map(
    (e) => `### ${e.scenario} (Risk: ${e.riskLevel} | Disposition: ${e.disposition})
- **Symptom:** ${e.symptom}
- **Required Action:** ${e.requiredAction}
${e.analystProtocol.map((p) => `- ${p}`).join('\n')}
- **Standard Disclosure Pattern:** ${e.exampleResponsePattern}
`
  ).join('\n');

  return `# Source Verification Protocol for RAG Outputs

**Document Purpose:** Standard Operating Procedure (SOP) for human analysts auditing Retrieval-Augmented Generation (RAG) outputs against retrieved source passages before downstream action in high-stakes domains (healthcare, finance, legal, compliance).

> **Core Principle:** RAG systems combine powerful generation with retrieval, but the burden of proof lies with the human verifier—never the model.

---

## 1. Seven-Point Verification Checklist

${checksMd}

---

## 2. Step-by-Step Analyst Verification Procedure

${stepsMd}

---

## 3. Edge-Case Handling Playbooks (Ambiguous, Conflicting & Off-Topic Passages)

${edgeMd}

---

## 4. Verification Decision Tree Summary

1. **Gate 1 — Retrieval Relevance & Sufficiency (CHK-06):**
   - Off-topic or superseded passages -> **REJECT** (Block release; re-query with strict metadata filters).
   - Ambiguous or conflicting passages -> **Gate 1B**: If answer fabricates consensus -> **REVISE** (or Reject if severe); if transparently disclosed -> proceed to Gate 2.
   - Relevant and sufficient -> proceed to Gate 2.
2. **Gate 2 — Factual, Logical & Quantitative Entailment (CHK-01, CHK-03, CHK-04):**
   - Core fabrication, numerical basis swap, or logical inversion -> **REJECT** (Block release; log defect).
   - Minor peripheral ungrounded detail -> **REVISE** (Prune unsupported spans and re-verify).
   - Strictly entailed -> proceed to Gate 3.
3. **Gate 3 — Context, Citations & Certainty Calibration (CHK-02, CHK-05, CHK-07):**
   - Missing caveats/carve-outs, swapped \`[Px]\` citations, or overconfident tone -> **REVISE** (Restore qualifiers, fix citations, calibrate hedging, re-verify).
   - All 7 checks verified -> **ACCEPT** (Sign off audit record and approve for downstream use).
`;
}
