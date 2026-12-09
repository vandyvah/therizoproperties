/**
 * AI crawler policy. Phase 4 moves this to a Command Center setting
 * (settings.ai_crawlers_allowed); robots.txt reads it at request time.
 */
export const AI_CRAWLERS_ALLOWED = true;

export const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
];
