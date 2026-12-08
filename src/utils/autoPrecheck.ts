import { AuditCasePassage } from '../data/protocolData';

export interface ClaimAnalysis {
  id: string;
  index: number;
  text: string;
  citations: string[];
  invalidCitations: string[];
  matchedTerms: string[];
  unmatchedTerms: string[];
  groundingRatio: number;
  numbersFound: string[];
  unverifiedNumbers: string[];
  certaintyTerms: string[];
  flags: {
    type: 'warning' | 'critical' | 'ok';
    message: string;
  }[];
}

export interface AutoPrecheckReport {
  claims: ClaimAnalysis[];
  totalNumbers: number;
  unverifiedNumbersCount: number;
  invalidCitationsCount: number;
  droppedQualifierAlert: boolean;
  sourceQualifiersFound: string[];
  answerQualifiersFound: string[];
  certaintyDriftAlert: boolean;
  answerCertaintyTerms: string[];
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'have', 'were', 'been',
  'which', 'their', 'there', 'about', 'would', 'could', 'should', 'shall',
  'into', 'than', 'then', 'also', 'only', 'such', 'when', 'where', 'what',
  'does', 'into', 'over', 'after', 'before', 'under', 'above', 'below',
  'between', 'through', 'during', 'without', 'within', 'across', 'per',
  'are', 'was', 'has', 'had', 'not', 'but', 'all', 'any', 'can', 'may',
  'will', 'must', 'being', 'been', 'its', 'they', 'them', 'other', 'more',
  'most', 'some', 'these', 'those', 'each', 'both', 'either', 'neither'
]);

const SOURCE_QUALIFIERS = [
  'except',
  'unless',
  'excluding',
  'subject to',
  'provided that',
  'notwithstanding',
  'avoid use',
  'contraindicated',
  'unlikely',
  'where feasible',
  'not been studied',
  'non-statistically significant',
  'preliminary',
  'may offset',
  'rather than',
  'uncapped'
];

const ABSOLUTE_CERTAINTY_TERMS = [
  'always',
  'never',
  'strictly because',
  'all stages',
  'guarantees',
  'guaranteed',
  'proves',
  'definitely',
  'certainly',
  'continuous',
  'safe across all',
  'exclusively',
  'undoubtedly'
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/\[p\d+\]/gi, ' ')
    .replace(/[^a-z0-9%$.-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ''))
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t));
}

function extractNumbers(text: string): string[] {
  const cleaned = text.replace(/\[P\d+\]/gi, '');
  const matches = cleaned.match(/\$?\d+(?:,\d{3})*(?:\.\d+)?(?:%|x|m|b|k)?/gi) || [];
  return Array.from(new Set(matches.map((m) => m.toLowerCase())));
}

export function splitIntoClaims(answer: string): string[] {
  const normalized = answer.trim();
  if (!normalized) return [];
  // Split on sentence boundaries while avoiding decimals like 41.8% or §2.4
  const parts = normalized.match(/[^.!?]+(?:[.!?]+(?:\s*\[[^\]]+\])*|$)/g) || [normalized];
  return parts.map((p) => p.trim()).filter((p) => p.length > 0);
}

export function runAutomatedPrecheck(
  answer: string,
  passages: AuditCasePassage[]
): AutoPrecheckReport {
  const combinedSource = passages.map((p) => p.text).join(' ');
  const combinedSourceLower = combinedSource.toLowerCase();
  const sourceTokenSet = new Set(tokenize(combinedSource));
  const sourceNumbers = new Set(extractNumbers(combinedSource));
  const validPassageIds = new Set(passages.map((p) => p.id.toUpperCase()));

  const passageMap = new Map<string, Set<string>>();
  for (const p of passages) {
    passageMap.set(p.id.toUpperCase(), new Set(tokenize(p.text)));
  }

  const rawClaims = splitIntoClaims(answer);
  const claims: ClaimAnalysis[] = rawClaims.map((text, idx) => {
    const citationMatches = Array.from(text.matchAll(/\[(P\d+)\]/gi)).map((m) =>
      m[1].toUpperCase()
    );
    const citations = Array.from(new Set(citationMatches));
    const invalidCitations = citations.filter((cid) => !validPassageIds.has(cid));

    const claimTokens = Array.from(new Set(tokenize(text)));
    const matchedTerms = claimTokens.filter((t) => sourceTokenSet.has(t));
    const unmatchedTerms = claimTokens.filter((t) => !sourceTokenSet.has(t));
    const groundingRatio =
      claimTokens.length > 0 ? matchedTerms.length / claimTokens.length : 1;

    const numbersFound = extractNumbers(text);
    const unverifiedNumbers = numbersFound.filter((num) => {
      if (sourceNumbers.has(num)) return false;
      // Also allow substring match for simple numeric parity like "48" inside "(48)"
      const bare = num.replace(/[$%,x]/g, '');
      return !combinedSourceLower.includes(bare);
    });

    const textLower = text.toLowerCase();
    const certaintyTerms = ABSOLUTE_CERTAINTY_TERMS.filter((term) =>
      textLower.includes(term)
    );

    const flags: ClaimAnalysis['flags'] = [];

    if (citations.length === 0) {
      flags.push({
        type: 'warning',
        message: 'No inline citation `[Px]` attached to this claim (CHK-05).'
      });
    }

    if (invalidCitations.length > 0) {
      flags.push({
        type: 'critical',
        message: `References non-existent passage ID: ${invalidCitations.join(', ')} (CHK-05).`
      });
    } else if (citations.length > 0 && claimTokens.length >= 4) {
      // Check lexical overlap specifically against the cited passage(s)
      const citedTokenPool = new Set<string>();
      for (const cid of citations) {
        const set = passageMap.get(cid);
        if (set) set.forEach((t) => citedTokenPool.add(t));
      }
      const citedOverlap =
        claimTokens.filter((t) => citedTokenPool.has(t)).length / claimTokens.length;
      if (citedOverlap < 0.35 && groundingRatio >= 0.45) {
        flags.push({
          type: 'warning',
          message: `Low lexical overlap with specifically cited ${citations.join(', ')}—verify citation binding (CHK-05).`
        });
      }
    }

    if (unverifiedNumbers.length > 0) {
      flags.push({
        type: 'critical',
        message: `Unverified figure(s) not found verbatim in passages: ${unverifiedNumbers.join(', ')} (CHK-04).`
      });
    }

    if (groundingRatio < 0.45 && claimTokens.length >= 4) {
      flags.push({
        type: 'critical',
        message: 'High proportion of novel terms absent from retrieved passages—inspect for extrinsic hallucination (CHK-01).'
      });
    } else if (groundingRatio < 0.65 && claimTokens.length >= 4) {
      flags.push({
        type: 'warning',
        message: 'Moderate novel vocabulary—verify paraphrases and causal wording against source (CHK-01/03).'
      });
    }

    if (certaintyTerms.length > 0) {
      flags.push({
        type: 'warning',
        message: `Strong certainty phrasing detected ("${certaintyTerms.join('", "')}")—verify calibration (CHK-07).`
      });
    }

    if (flags.length === 0) {
      flags.push({
        type: 'ok',
        message: 'Deterministic lexical, numeric, and citation pre-checks nominal; complete human semantic review.'
      });
    }

    return {
      id: `C${idx + 1}`,
      index: idx + 1,
      text,
      citations,
      invalidCitations,
      matchedTerms,
      unmatchedTerms,
      groundingRatio,
      numbersFound,
      unverifiedNumbers,
      certaintyTerms,
      flags
    };
  });

  const answerLower = answer.toLowerCase();
  const sourceQualifiersFound = SOURCE_QUALIFIERS.filter((q) =>
    combinedSourceLower.includes(q)
  );
  const answerQualifiersFound = SOURCE_QUALIFIERS.filter((q) =>
    answerLower.includes(q)
  );
  const droppedQualifierAlert =
    sourceQualifiersFound.length > 0 && answerQualifiersFound.length === 0;

  const answerCertaintyTerms = Array.from(
    new Set(claims.flatMap((c) => c.certaintyTerms))
  );
  const certaintyDriftAlert = answerCertaintyTerms.length > 0;

  return {
    claims,
    totalNumbers: claims.reduce((sum, c) => sum + c.numbersFound.length, 0),
    unverifiedNumbersCount: claims.reduce(
      (sum, c) => sum + c.unverifiedNumbers.length,
      0
    ),
    invalidCitationsCount: claims.reduce(
      (sum, c) => sum + c.invalidCitations.length,
      0
    ),
    droppedQualifierAlert,
    sourceQualifiersFound,
    answerQualifiersFound,
    certaintyDriftAlert,
    answerCertaintyTerms
  };
}
