/**
 * LLM Service - Handle OpenAI API interactions
 */

const { OpenAI } = require('openai');
const { FINANCIAL_SYSTEM_PROMPT, QUERY_PROMPT_TEMPLATE } = require('../utils/promptTemplates');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

class LLMService {
  /**
   * Generate response using OpenAI API
   * @param {string} query - User question
   * @param {string} context - Retrieved context from vector DB
   * @returns {Promise<string>} - LLM response
   */
  async generateResponse(query, context) {
    try {
      const prompt = QUERY_PROMPT_TEMPLATE
        .replace('{context}', context)
        .replace('{query}', query);

      const response = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: FINANCIAL_SYSTEM_PROMPT,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 500,
      });

      return response.choices[0].message.content;
    } catch (error) {
      console.error('LLM Error:', error.message);
      throw new Error(`LLM generation failed: ${error.message}`);
    }
  }

  /**
   * Estimate tokens for a query (rough estimate)
   * @param {string} text - Text to tokenize
   * @returns {number} - Approximate token count
   */
  estimateTokens(text) {
    return Math.ceil(text.length / 4);
  }
}

module.exports = new LLMService();
