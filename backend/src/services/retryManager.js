/**
 * Error Recovery & Retry System
 * Handles automatic retry for failed downloads with exponential backoff
 */

import { EventEmitter } from 'events';
import logger from '../utils/logger.js';

class RetryManager extends EventEmitter {
    constructor(options = {}) {
        super();
        this.maxRetries = options.maxRetries || 3;
        this.baseDelay = options.baseDelay || 5000; // 5 seconds
        this.maxDelay = options.maxDelay || 60000; // 1 minute
        this.retryQueue = new Map(); // downloadId -> retryInfo
    }

    /**
     * Calculate delay with exponential backoff
     * @param {number} attempt - Current attempt number
     * @returns {number} Delay in milliseconds
     */
    getDelay(attempt) {
        const delay = Math.min(
            this.baseDelay * Math.pow(2, attempt),
            this.maxDelay
        );
        // Add some jitter (±20%)
        const jitter = delay * 0.2 * (Math.random() - 0.5);
        return Math.floor(delay + jitter);
    }

    /**
     * Schedule a retry for a failed download
     * @param {string} downloadId - Download ID
     * @param {Object} downloadInfo - Original download info
     * @param {string} errorMessage - Error that caused failure
     * @returns {Object} Retry info or null if max retries exceeded
     */
    scheduleRetry(downloadId, downloadInfo, errorMessage) {
        const existing = this.retryQueue.get(downloadId) || { attempts: 0 };

        if (existing.attempts >= this.maxRetries) {
            logger.warn(`Max retries (${this.maxRetries}) exceeded for download: ${downloadId}`);
            this.retryQueue.delete(downloadId);
            this.emit('maxRetriesExceeded', { downloadId, downloadInfo, errorMessage });
            return null;
        }

        const attempt = existing.attempts + 1;
        const delay = this.getDelay(attempt);
        const retryAt = new Date(Date.now() + delay);

        const retryInfo = {
            downloadId,
            downloadInfo,
            attempts: attempt,
            lastError: errorMessage,
            retryAt: retryAt.toISOString(),
            delay
        };

        this.retryQueue.set(downloadId, retryInfo);

        logger.info(`Scheduling retry ${attempt}/${this.maxRetries} for ${downloadId} in ${delay}ms`);
        this.emit('retryScheduled', retryInfo);

        // Set timer for retry
        setTimeout(() => {
            this.executeRetry(downloadId);
        }, delay);

        return retryInfo;
    }

    /**
     * Execute a scheduled retry
     * @param {string} downloadId - Download ID
     */
    executeRetry(downloadId) {
        const retryInfo = this.retryQueue.get(downloadId);
        if (!retryInfo) return;

        logger.info(`Executing retry ${retryInfo.attempts} for ${downloadId}`);
        this.emit('retryExecuting', retryInfo);
    }

    /**
     * Cancel a scheduled retry
     * @param {string} downloadId - Download ID
     * @returns {boolean} Whether retry was cancelled
     */
    cancelRetry(downloadId) {
        if (this.retryQueue.has(downloadId)) {
            this.retryQueue.delete(downloadId);
            logger.info(`Cancelled retry for ${downloadId}`);
            return true;
        }
        return false;
    }

    /**
     * Mark a download as successfully completed (clear retry info)
     * @param {string} downloadId - Download ID
     */
    markSuccess(downloadId) {
        this.retryQueue.delete(downloadId);
    }

    /**
     * Get retry info for a download
     * @param {string} downloadId - Download ID
     * @returns {Object|null} Retry info
     */
    getRetryInfo(downloadId) {
        return this.retryQueue.get(downloadId) || null;
    }

    /**
     * Get all pending retries
     * @returns {Array} List of pending retries
     */
    getPendingRetries() {
        return Array.from(this.retryQueue.values());
    }

    /**
     * Check if error is retryable
     * @param {string} errorMessage - Error message
     * @returns {boolean} Whether error should trigger retry
     */
    isRetryableError(errorMessage) {
        const retryablePatterns = [
            /network/i,
            /timeout/i,
            /ECONNRESET/i,
            /ECONNREFUSED/i,
            /ETIMEDOUT/i,
            /socket hang up/i,
            /rate limit/i,
            /429/,
            /503/,
            /502/,
            /temporary/i
        ];

        return retryablePatterns.some(pattern => pattern.test(errorMessage));
    }
}

const retryManager = new RetryManager();
export default retryManager;
