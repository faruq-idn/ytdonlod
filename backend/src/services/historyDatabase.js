import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';
import config from '../config/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Download History Database - JSON-based storage for download history
 */
class HistoryDatabase {
    constructor() {
        this.dbPath = path.join(config.downloadPath, 'history.json');
        this.history = [];
        this.load();
    }

    /**
     * Load history from file
     */
    load() {
        try {
            if (fs.existsSync(this.dbPath)) {
                const data = fs.readFileSync(this.dbPath, 'utf-8');
                this.history = JSON.parse(data);
                logger.info(`Loaded ${this.history.length} history entries`);
            }
        } catch (error) {
            logger.error(`Failed to load history: ${error.message}`);
            this.history = [];
        }
    }

    /**
     * Save history to file
     */
    save() {
        try {
            fs.writeFileSync(this.dbPath, JSON.stringify(this.history, null, 2));
        } catch (error) {
            logger.error(`Failed to save history: ${error.message}`);
        }
    }

    /**
     * Add a download to history
     * @param {Object} download - Download details
     */
    add(download) {
        const entry = {
            id: download.id,
            url: download.url,
            title: download.title,
            thumbnail: download.thumbnail,
            format: download.format,
            quality: download.quality,
            audioOnly: download.audioOnly,
            outputFormat: download.outputFormat,
            outputPath: download.outputPath,
            filesize: download.filesize,
            duration: download.duration,
            channel: download.channel,
            status: download.status,
            completedAt: new Date().toISOString(),
            createdAt: download.createdAt
        };

        // Remove duplicate if exists (same URL)
        this.history = this.history.filter(h => h.url !== download.url);

        // Add to beginning
        this.history.unshift(entry);

        // Keep only last 500 entries
        if (this.history.length > 500) {
            this.history = this.history.slice(0, 500);
        }

        this.save();
        logger.info(`Added to history: ${download.title}`);

        return entry;
    }

    /**
     * Get all history entries
     * @param {Object} options - Filter options
     */
    getAll(options = {}) {
        const { limit = 50, offset = 0, status = null, search = null } = options;

        let filtered = [...this.history];

        if (status) {
            filtered = filtered.filter(h => h.status === status);
        }

        if (search) {
            const searchLower = search.toLowerCase();
            filtered = filtered.filter(h =>
                h.title.toLowerCase().includes(searchLower) ||
                h.channel?.name?.toLowerCase().includes(searchLower)
            );
        }

        return {
            items: filtered.slice(offset, offset + limit),
            total: filtered.length,
            limit,
            offset
        };
    }

    /**
     * Get history entry by ID
     */
    getById(id) {
        return this.history.find(h => h.id === id) || null;
    }

    /**
     * Get history by URL
     */
    getByUrl(url) {
        return this.history.find(h => h.url === url) || null;
    }

    /**
     * Delete history entry
     */
    delete(id) {
        const index = this.history.findIndex(h => h.id === id);
        if (index !== -1) {
            this.history.splice(index, 1);
            this.save();
            return true;
        }
        return false;
    }

    /**
     * Clear all history
     */
    clearAll() {
        this.history = [];
        this.save();
        logger.info('History cleared');
    }

    /**
     * Get statistics
     */
    getStats() {
        const stats = {
            totalDownloads: this.history.length,
            completedToday: 0,
            totalSize: 0,
            byFormat: {},
            byChannel: {}
        };

        const today = new Date().toDateString();

        for (const entry of this.history) {
            // Count today's downloads
            if (new Date(entry.completedAt).toDateString() === today) {
                stats.completedToday++;
            }

            // Sum file sizes
            if (entry.filesize) {
                stats.totalSize += entry.filesize;
            }

            // Count by format
            const format = entry.outputFormat || 'unknown';
            stats.byFormat[format] = (stats.byFormat[format] || 0) + 1;

            // Count by channel
            const channel = entry.channel?.name || 'Unknown';
            stats.byChannel[channel] = (stats.byChannel[channel] || 0) + 1;
        }

        return stats;
    }
}

export default new HistoryDatabase();
