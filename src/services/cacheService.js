/**
 * Cache Service - Redis-based caching
 */

const { getRedisClient } = require('../config/db');

class CacheService {
  /**
   * Get cached value
   * @param {string} key - Cache key
   * @returns {Promise<any>} - Cached value or null
   */
  async get(key) {
    try {
      const client = getRedisClient();
      const value = await client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('Cache GET Error:', error.message);
      return null; // Gracefully handle cache miss
    }
  }

  /**
   * Set cached value with TTL
   * @param {string} key - Cache key
   * @param {any} value - Value to cache
   * @param {number} ttl - Time to live in seconds
   */
  async set(key, value, ttl = 600) {
    try {
      const client = getRedisClient();
      await client.setEx(key, ttl, JSON.stringify(value));
    } catch (error) {
      console.error('Cache SET Error:', error.message);
      // Non-critical error, continue without cache
    }
  }

  /**
   * Delete cache entry
   * @param {string} key - Cache key
   */
  async delete(key) {
    try {
      const client = getRedisClient();
      await client.del(key);
    } catch (error) {
      console.error('Cache DELETE Error:', error.message);
    }
  }

  /**
   * Clear all cache
   */
  async clear() {
    try {
      const client = getRedisClient();
      await client.flushDb();
    } catch (error) {
      console.error('Cache CLEAR Error:', error.message);
    }
  }

  /**
   * Generate cache key
   * @param {string} prefix - Cache prefix
   * @param {string} identifier - Unique identifier
   * @returns {string} - Cache key
   */
  generateKey(prefix, identifier) {
    return `${prefix}:${identifier}`;
  }
}

module.exports = new CacheService();
