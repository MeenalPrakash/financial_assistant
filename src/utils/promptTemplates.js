/**
 * Prompt templates for financial queries
 */

const FINANCIAL_SYSTEM_PROMPT = `You are an expert financial advisor and analyst with deep knowledge of:
- Stock market fundamentals
- Company financial health
- Market trends and analysis
- Investment strategies
- Risk assessment

Always provide accurate, data-backed responses. Use the provided context to answer questions.
If information is not available in the context, state that clearly.`;

const QUERY_PROMPT_TEMPLATE = `Context:
{context}

Question: {query}

Answer based on the provided context. Be specific and cite relevant data points.`;

const COMPARISON_PROMPT_TEMPLATE = `Context:
{context}

Compare the following companies/stocks:
{query}

Provide a comprehensive comparison covering:
- Financial metrics
- Growth trends
- Risk factors
- Investment potential`;

const SUMMARY_PROMPT_TEMPLATE = `Context:
{context}

Provide a detailed summary of: {query}

Include:
- Company overview
- Current financial status
- Key metrics and ratios
- Recent performance
- Investment outlook`;

module.exports = {
  FINANCIAL_SYSTEM_PROMPT,
  QUERY_PROMPT_TEMPLATE,
  COMPARISON_PROMPT_TEMPLATE,
  SUMMARY_PROMPT_TEMPLATE,
};
