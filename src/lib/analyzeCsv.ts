import type {
  AnalysisResult,
  Complaint,
  FeatureRequest,
  PraisedFeature,
  Recommendation,
} from '../data/placeholder';

type Review = {
  text: string;
  rating?: number;
};

type Theme = {
  name: string;
  category: string;
  complaintTitle: string;
  requestTitle: string;
  recommendationTitle: string;
  terms: string[];
  praiseTerms: string[];
  rationale: string;
};

type ThemeStats = {
  theme: Theme;
  mentions: number;
  positiveRatings: number[];
  negativeExamples: string[];
  requestMentions: number;
};

const themes: Theme[] = [
  {
    name: 'Performance & speed',
    category: 'Performance',
    complaintTitle: 'Performance feels slow',
    requestTitle: 'Faster performance on larger workloads',
    recommendationTitle: 'Improve performance in the slowest workflows',
    terms: ['slow', 'lag', 'loading', 'latency', 'freeze', 'freezes', 'crash', 'crashes', 'timeout'],
    praiseTerms: ['fast', 'quick', 'speed', 'smooth', 'responsive'],
    rationale: 'Prioritize the slowest workflow and measure completion time after the improvement ships.',
  },
  {
    name: 'Reliability & syncing',
    category: 'Reliability',
    complaintTitle: 'Syncing and reliability need attention',
    requestTitle: 'More reliable syncing and offline access',
    recommendationTitle: 'Strengthen reliability and recovery flows',
    terms: ['sync', 'synchron', 'offline', 'disconnect', 'connection', 'network', 'timeout', 'unavailable', 'error'],
    praiseTerms: ['reliable', 'stable', 'dependable', 'consistent'],
    rationale: 'Reduce repeated failures with clearer recovery states and a resilient retry path.',
  },
  {
    name: 'Usability & onboarding',
    category: 'Experience',
    complaintTitle: 'The experience is difficult to use',
    requestTitle: 'A simpler, clearer user experience',
    recommendationTitle: 'Simplify the most confusing user journey',
    terms: ['confusing', 'difficult', 'hard to use', 'complicated', 'unclear', 'intuitive', 'onboard', 'setup'],
    praiseTerms: ['easy', 'simple', 'intuitive', 'clear', 'onboarding', 'straightforward'],
    rationale: 'Remove friction from the first-use journey and validate the changes with new users.',
  },
  {
    name: 'Features & workflow',
    category: 'Capability',
    complaintTitle: 'Important workflow capabilities are missing',
    requestTitle: 'More workflow flexibility',
    recommendationTitle: 'Close the highest-volume workflow gap',
    terms: ['feature', 'missing', 'integrat', 'export', 'import', 'custom', 'automate', 'automation', 'report'],
    praiseTerms: ['feature', 'powerful', 'automation', 'integrat', 'customizable', 'flexible'],
    rationale: 'Bundle the most repeated request into a focused workflow improvement with a clear success metric.',
  },
  {
    name: 'Support & communication',
    category: 'Service',
    complaintTitle: 'Customers need better support',
    requestTitle: 'Faster and clearer customer support',
    recommendationTitle: 'Improve support response and communication',
    terms: ['support', 'response', 'respond', 'help', 'ticket', 'documentation', 'docs', 'answer'],
    praiseTerms: ['support', 'helpful', 'friendly', 'responsive', 'service'],
    rationale: 'Make the most common support question easier to answer and track response quality.',
  },
  {
    name: 'Pricing & value',
    category: 'Value',
    complaintTitle: 'Customers question the price or value',
    requestTitle: 'Clearer pricing and better value',
    recommendationTitle: 'Clarify value at the point of purchase',
    terms: ['price', 'pricing', 'expensive', 'cost', 'billing', 'subscription', 'refund', 'value'],
    praiseTerms: ['affordable', 'worth', 'value', 'reasonable', 'fair price'],
    rationale: 'Clarify the value of the most-used capabilities and address the recurring pricing friction.',
  },
  {
    name: 'Notifications & controls',
    category: 'Control',
    complaintTitle: 'Notifications and controls are frustrating',
    requestTitle: 'More control over notifications and settings',
    recommendationTitle: 'Give customers better control over settings',
    terms: ['notification', 'alert', 'email', 'mute', 'setting', 'permission', 'control'],
    praiseTerms: ['control', 'settings', 'notification'],
    rationale: 'Add focused controls for the settings customers mention most often and make defaults clearer.',
  },
];

const positiveWords = ['love', 'great', 'good', 'excellent', 'amazing', 'helpful', 'easy', 'fast', 'smooth', 'happy', 'perfect', 'recommend'];
const negativeWords = ['bad', 'poor', 'hate', 'terrible', 'awful', 'broken', 'frustrat', 'problem', 'issue', 'bug', 'slow', 'difficult', 'expensive', 'crash', 'error'];
const requestPattern = /\b(wish|would like|please add|need(?:s|ed)?|should have|feature request|could you|it would be great|allow us|support)\b/i;

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const next = text[index + 1];

    if (character === '"' && quoted && next === '"') {
      cell += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === ',' && !quoted) {
      row.push(cell.trim());
      cell = '';
    } else if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && next === '\n') index += 1;
      row.push(cell.trim());
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += character;
    }
  }

  row.push(cell.trim());
  if (row.some((value) => value.length > 0)) rows.push(row);
  return rows;
}

function normalizeHeader(value: string): string {
  return value.replace(/^\uFEFF/, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function findColumn(headers: string[], names: string[]): number {
  const exactMatch = headers.findIndex((header) => names.includes(header));
  if (exactMatch >= 0) return exactMatch;
  return headers.findIndex((header) => {
    const isMetadata = /(?:^|)(id|date|author|name|source)$/.test(header);
    return !isMetadata && names.some((name) => header.includes(name));
  });
}

function parseRating(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const match = value.replace(',', '.').match(/\d+(?:\.\d+)?/);
  if (!match) return undefined;
  const rating = Number(match[0]);
  if (rating >= 1 && rating <= 5) return rating;
  if (rating >= 0 && rating <= 10) return rating / 2;
  return undefined;
}

function toReviews(text: string): Review[] {
  const rows = parseCsv(text);
  if (rows.length < 2) throw new Error('Add a CSV with a header row and at least one review.');

  const headers = rows[0].map(normalizeHeader);
  const textColumn = findColumn(headers, ['reviewtext', 'comment', 'feedback', 'text', 'content', 'body', 'message', 'description', 'review']);
  const ratingColumn = findColumn(headers, ['rating', 'score', 'stars', 'star']);
  const reviews = rows.slice(1).map((values) => {
    const textValue = textColumn >= 0 ? values[textColumn] : values.filter(Boolean).join(' ');
    const reviewText = textValue?.trim() ?? '';
    return {
      text: reviewText,
      rating: parseRating(ratingColumn >= 0 ? values[ratingColumn] : undefined),
    };
  }).filter((review) => review.text.length > 0);

  if (reviews.length === 0) throw new Error('No review text was found. Include a review, comment, feedback, or text column.');
  return reviews;
}

function sentimentScore(review: Review): number {
  if (review.rating !== undefined) return review.rating;
  const value = review.text.toLowerCase();
  const positive = positiveWords.filter((word) => value.includes(word)).length;
  const negative = negativeWords.filter((word) => value.includes(word)).length;
  if (positive === negative) return 3;
  return positive > negative ? 4.5 : 1.5;
}

function sentimentBucket(score: number): 'positive' | 'neutral' | 'negative' {
  if (score >= 3.75) return 'positive';
  if (score <= 2.25) return 'negative';
  return 'neutral';
}

function excerpt(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return `"${clean.length > 180 ? `${clean.slice(0, 177)}...` : clean}"`;
}

function themeStatsFor(reviews: Review[]): ThemeStats[] {
  return themes.map((theme) => {
    const matching = reviews.filter((review) => theme.terms.some((term) => review.text.toLowerCase().includes(term)));
    const positiveRatings = matching
      .filter((review) => sentimentBucket(sentimentScore(review)) === 'positive')
      .map((review) => sentimentScore(review));
    const negativeExamples = matching
      .filter((review) => sentimentBucket(sentimentScore(review)) === 'negative')
      .slice(0, 3)
      .map((review) => review.text);
    const requestMentions = matching.filter((review) => requestPattern.test(review.text)).length;
    return { theme, mentions: matching.length, positiveRatings, negativeExamples, requestMentions };
  });
}

function percentage(value: number, total: number): number {
  return total === 0 ? 0 : Math.round((value / total) * 100);
}

function complaintStats(reviews: Review[], negativeReviews: Review[], stats: ThemeStats[]): Complaint[] {
  const denominator = negativeReviews.length;
  const complaints = stats
    .filter((stat) => stat.negativeExamples.length > 0)
    .sort((a, b) => b.mentions - a.mentions)
    .slice(0, 5)
    .map((stat) => {
      const mentions = reviews.filter((review) => stat.theme.terms.some((term) => review.text.toLowerCase().includes(term)) && sentimentBucket(sentimentScore(review)) === 'negative').length;
      const share = percentage(mentions, denominator);
      return {
        title: stat.theme.complaintTitle,
        mentions,
        share,
        severity: share >= 20 ? 'high' : share >= 10 ? 'medium' : 'low',
        excerpt: excerpt(stat.negativeExamples[0]),
      } satisfies Complaint;
    });

  if (complaints.length > 0) return complaints;
  if (negativeReviews.length === 0) return [];
  return [{
    title: 'General negative feedback',
    mentions: negativeReviews.length,
    share: 100,
    severity: 'high',
    excerpt: excerpt(negativeReviews[0].text),
  }];
}

function praisedStats(stats: ThemeStats[]): PraisedFeature[] {
  return stats
    .filter((stat) => stat.positiveRatings.length > 0)
    .sort((a, b) => b.positiveRatings.length - a.positiveRatings.length)
    .slice(0, 5)
    .map((stat) => ({
      name: stat.theme.name,
      score: stat.positiveRatings.reduce((sum, value) => sum + value, 0) / stat.positiveRatings.length,
      mentions: stat.positiveRatings.length,
      category: stat.theme.category,
    }));
}

function requestStats(stats: ThemeStats[]): FeatureRequest[] {
  return stats
    .filter((stat) => stat.requestMentions > 0)
    .sort((a, b) => b.requestMentions - a.requestMentions)
    .slice(0, 5)
    .map((stat, index) => ({
      title: stat.theme.requestTitle,
      votes: stat.requestMentions,
      priority: index === 0 ? 'critical' : index < 3 ? 'high' : 'medium',
      rationale: `${stat.requestMentions.toLocaleString()} reviews explicitly ask for this improvement or a related capability.`,
    }));
}

function recommendationStats(complaints: Complaint[], requests: FeatureRequest[], stats: ThemeStats[]): Recommendation[] {
  const recommendations: Recommendation[] = [];
  const usedTitles = new Set<string>();

  for (const complaint of complaints.slice(0, 3)) {
    const stat = stats.find((candidate) => candidate.theme.complaintTitle === complaint.title);
    if (!stat || usedTitles.has(stat.theme.recommendationTitle)) continue;
    usedTitles.add(stat.theme.recommendationTitle);
    recommendations.push({
      title: stat.theme.recommendationTitle,
      impact: complaint.severity === 'high' ? 'high' : 'medium',
      effort: complaint.severity === 'high' ? 'medium' : 'low',
      timeframe: complaint.severity === 'high' ? '2–6 weeks' : '1–3 weeks',
      description: `${complaint.mentions.toLocaleString()} negative mentions point to this area. ${stat.theme.rationale}`,
    });
  }

  for (const request of requests.slice(0, 2)) {
    const stat = stats.find((candidate) => candidate.theme.requestTitle === request.title);
    if (!stat || usedTitles.has(stat.theme.recommendationTitle)) continue;
    usedTitles.add(stat.theme.recommendationTitle);
    recommendations.push({
      title: stat.theme.recommendationTitle,
      impact: request.priority === 'critical' ? 'high' : 'medium',
      effort: 'medium',
      timeframe: '2–8 weeks',
      description: `${request.votes.toLocaleString()} explicit requests make this a visible opportunity. ${stat.theme.rationale}`,
    });
  }

  return recommendations.slice(0, 5);
}

export function analyzeCsv(text: string, fileName: string): AnalysisResult {
  const reviews = toReviews(text);
  const scores = reviews.map(sentimentScore);
  const positiveReviews = reviews.filter((review) => sentimentBucket(sentimentScore(review)) === 'positive');
  const neutralReviews = reviews.filter((review) => sentimentBucket(sentimentScore(review)) === 'neutral');
  const negativeReviews = reviews.filter((review) => sentimentBucket(sentimentScore(review)) === 'negative');
  const stats = themeStatsFor(reviews);
  const complaints = complaintStats(reviews, negativeReviews, stats);
  const praised = praisedStats(stats);
  const requests = requestStats(stats);
  const recommendations = recommendationStats(complaints, requests, stats);
  const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  const topComplaint = complaints[0]?.title ?? 'no recurring complaint';
  const topPraise = praised[0]?.name ?? 'the submitted feedback';
  const topRequest = requests[0]?.title;
  const requestSentence = topRequest ? ` The clearest request is ${topRequest.toLowerCase()}.` : '';

  return {
    source: { name: fileName, reviews: reviews.length, uploadedAt: 'Just now' },
    metrics: [
      { label: 'Reviews analyzed', value: reviews.length.toLocaleString(), trend: 'flat' },
      { label: 'Avg. sentiment', value: `${average.toFixed(1)} / 5`, trend: 'flat' },
      { label: 'Themes detected', value: stats.filter((stat) => stat.mentions > 0).length.toString(), trend: 'flat' },
      { label: 'Action items', value: recommendations.length.toString(), trend: 'flat' },
    ],
    executiveSummary: `Across ${reviews.length.toLocaleString()} reviews, ${percentage(positiveReviews.length, reviews.length)}% are positive and ${percentage(negativeReviews.length, reviews.length)}% are negative. Customers most often mention ${topPraise.toLowerCase()} positively, while ${topComplaint.toLowerCase()} is the clearest friction point.${requestSentence}`,
    summaryPoints: [
      { text: `${percentage(positiveReviews.length, reviews.length)}% of reviews are positive, ${percentage(neutralReviews.length, reviews.length)}% are neutral, and ${percentage(negativeReviews.length, reviews.length)}% are negative.` },
      { text: complaints[0] ? `${complaints[0].title} accounts for ${complaints[0].share}% of negative reviews.` : 'No recurring complaint theme was detected.' },
      { text: praised[0] ? `${praised[0].name} is the most frequently praised theme.` : 'No distinct praise theme was detected.' },
      { text: requests[0] ? `${requests[0].votes.toLocaleString()} reviews include a request related to ${requests[0].title.toLowerCase()}.` : 'No explicit feature requests were detected.' },
    ],
    complaints,
    praised,
    requests,
    recommendations,
    sentiment: {
      positive: percentage(positiveReviews.length, reviews.length),
      neutral: percentage(neutralReviews.length, reviews.length),
      negative: 100 - percentage(positiveReviews.length, reviews.length) - percentage(neutralReviews.length, reviews.length),
    },
  };
}
