/**
 * Clipboard Monitor Service
 * Watches clipboard for YouTube URLs and auto-adds to queue
 */

import { EventEmitter } from 'events';
import logger from '../utils/logger.js';

// YouTube URL patterns
const YOUTUBE_PATTERNS = [
    /(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?v=[\w-]+/,
    /(?:https?:\/\/)?(?:www\.)?youtube\.com\/shorts\/[\w-]+/,
    /(?:https?:\/\/)?youtu\.be\/[\w-]+/,
    /(?:https?:\/\/)?(?:www\.)?youtube\.com\/playlist\?list=[\w-]+/,
    /(?:https?:\/\/)?(?:www\.)?youtube\.com\/@[\w-]+/,
    /(?:https?:\/\/)?(?:www\.)?youtube\.com\/channel\/[\w-]+/
];

class ClipboardMonitor extends EventEmitter {
    constructor() {
        super();
        this.isRunning = false;
        this.lastClipboard = '';
        this.checkInterval = 1000; // Check every second
        this.intervalId = null;
        this.autoAddEnabled = false;
        this.processedUrls = new Set(); // Track processed URLs to avoid duplicates
    }

    /**
     * Check if text contains YouTube URL
     * @param {string} text - Text to check
     * @returns {string|null} Extracted URL or null
     */
    extractYouTubeUrl(text) {
        if (!text) return null;

        for (const pattern of YOUTUBE_PATTERNS) {
            const match = text.match(pattern);
            if (match) {
                return match[0];
            }
        }
        return null;
    }

    /**
     * Process clipboard content
     * @param {string} clipboardText - Current clipboard text
     */
    processClipboard(clipboardText) {
        if (clipboardText === this.lastClipboard) return;
        this.lastClipboard = clipboardText;

        const url = this.extractYouTubeUrl(clipboardText);
        if (!url) return;

        // Check if already processed
        if (this.processedUrls.has(url)) return;
        this.processedUrls.add(url);

        // Limit processed URLs to prevent memory leak
        if (this.processedUrls.size > 1000) {
            const iterator = this.processedUrls.values();
            for (let i = 0; i < 500; i++) {
                this.processedUrls.delete(iterator.next().value);
            }
        }

        logger.info(`Detected YouTube URL in clipboard: ${url}`);
        this.emit('youtubeUrlDetected', { url, autoAdd: this.autoAddEnabled });

        if (this.autoAddEnabled) {
            this.emit('addToQueue', { url });
        }
    }

    /**
     * Start monitoring clipboard (requires external clipboard reading)
     * Note: In Node.js, we need to receive clipboard updates from the frontend
     * This service acts as a receiver and processor
     */
    start() {
        if (this.isRunning) return;
        this.isRunning = true;
        logger.info('Clipboard monitor started');
        this.emit('started');
    }

    /**
     * Stop monitoring clipboard
     */
    stop() {
        if (!this.isRunning) return;
        this.isRunning = false;
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        logger.info('Clipboard monitor stopped');
        this.emit('stopped');
    }

    /**
     * Set auto-add to queue option
     * @param {boolean} enabled - Enable auto-add
     */
    setAutoAdd(enabled) {
        this.autoAddEnabled = enabled;
        logger.info(`Auto-add to queue: ${enabled}`);
        this.emit('autoAddChanged', { enabled });
    }

    /**
     * Get current status
     * @returns {Object} Status info
     */
    getStatus() {
        return {
            isRunning: this.isRunning,
            autoAddEnabled: this.autoAddEnabled,
            processedCount: this.processedUrls.size
        };
    }

    /**
     * Manually check a URL (called from frontend/API)
     * @param {string} text - Text to check
     * @returns {Object} Result
     */
    checkUrl(text) {
        const url = this.extractYouTubeUrl(text);
        return {
            isYouTube: !!url,
            url,
            type: this.getUrlType(url)
        };
    }

    /**
     * Get type of YouTube URL
     * @param {string} url - YouTube URL
     * @returns {string} URL type
     */
    getUrlType(url) {
        if (!url) return 'unknown';
        if (url.includes('/playlist')) return 'playlist';
        if (url.includes('/shorts/')) return 'short';
        if (url.includes('/@') || url.includes('/channel/')) return 'channel';
        return 'video';
    }

    /**
     * Clear processed URLs history
     */
    clearHistory() {
        this.processedUrls.clear();
        this.lastClipboard = '';
    }
}

const clipboardMonitor = new ClipboardMonitor();
export default clipboardMonitor;
