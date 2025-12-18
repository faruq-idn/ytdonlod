/**
 * Download Scheduler Service
 * Schedule downloads for later execution
 */

import { EventEmitter } from 'events';
import fs from 'fs';
import path from 'path';
import logger from '../utils/logger.js';
import config from '../config/index.js';

class DownloadScheduler extends EventEmitter {
    constructor() {
        super();
        this.scheduledDownloads = new Map();
        this.timers = new Map();
        this.dataFile = path.join(config.downloadPath, 'scheduled.json');
        this.loadScheduledDownloads();
    }

    /**
     * Load scheduled downloads from file
     */
    loadScheduledDownloads() {
        try {
            if (fs.existsSync(this.dataFile)) {
                const data = JSON.parse(fs.readFileSync(this.dataFile, 'utf8'));
                for (const item of data) {
                    this.scheduledDownloads.set(item.id, item);
                    // Re-schedule if time hasn't passed
                    if (new Date(item.scheduledTime) > new Date()) {
                        this.setTimer(item);
                    }
                }
                logger.info(`Loaded ${this.scheduledDownloads.size} scheduled downloads`);
            }
        } catch (error) {
            logger.error(`Failed to load scheduled downloads: ${error.message}`);
        }
    }

    /**
     * Save scheduled downloads to file
     */
    saveScheduledDownloads() {
        try {
            const data = Array.from(this.scheduledDownloads.values());
            fs.writeFileSync(this.dataFile, JSON.stringify(data, null, 2));
        } catch (error) {
            logger.error(`Failed to save scheduled downloads: ${error.message}`);
        }
    }

    /**
     * Schedule a download for later
     * @param {Object} downloadOptions - Download configuration
     * @param {Date|string} scheduledTime - When to start the download
     * @returns {Object} Scheduled download info
     */
    schedule(downloadOptions, scheduledTime) {
        const id = `scheduled_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const scheduledDate = new Date(scheduledTime);

        if (scheduledDate <= new Date()) {
            throw new Error('Scheduled time must be in the future');
        }

        const scheduledItem = {
            id,
            ...downloadOptions,
            scheduledTime: scheduledDate.toISOString(),
            createdAt: new Date().toISOString(),
            status: 'scheduled'
        };

        this.scheduledDownloads.set(id, scheduledItem);
        this.setTimer(scheduledItem);
        this.saveScheduledDownloads();

        logger.info(`Scheduled download: ${id} for ${scheduledDate.toISOString()}`);
        this.emit('downloadScheduled', scheduledItem);

        return scheduledItem;
    }

    /**
     * Set timer for a scheduled download
     * @param {Object} item - Scheduled download item
     */
    setTimer(item) {
        const delay = new Date(item.scheduledTime) - new Date();

        if (delay <= 0) {
            this.triggerDownload(item.id);
            return;
        }

        // Clear existing timer if any
        if (this.timers.has(item.id)) {
            clearTimeout(this.timers.get(item.id));
        }

        const timer = setTimeout(() => {
            this.triggerDownload(item.id);
        }, delay);

        this.timers.set(item.id, timer);
    }

    /**
     * Trigger a scheduled download
     * @param {string} id - Scheduled download ID
     */
    triggerDownload(id) {
        const item = this.scheduledDownloads.get(id);
        if (!item) return;

        item.status = 'triggered';
        this.saveScheduledDownloads();

        logger.info(`Triggering scheduled download: ${id}`);
        this.emit('downloadTriggered', item);

        // Cleanup timer
        if (this.timers.has(id)) {
            clearTimeout(this.timers.get(id));
            this.timers.delete(id);
        }
    }

    /**
     * Cancel a scheduled download
     * @param {string} id - Scheduled download ID
     * @returns {boolean} Success
     */
    cancel(id) {
        if (!this.scheduledDownloads.has(id)) {
            return false;
        }

        if (this.timers.has(id)) {
            clearTimeout(this.timers.get(id));
            this.timers.delete(id);
        }

        this.scheduledDownloads.delete(id);
        this.saveScheduledDownloads();

        logger.info(`Cancelled scheduled download: ${id}`);
        this.emit('downloadCancelled', { id });

        return true;
    }

    /**
     * Get all scheduled downloads
     * @returns {Array} List of scheduled downloads
     */
    getAll() {
        return Array.from(this.scheduledDownloads.values())
            .filter(item => item.status === 'scheduled')
            .sort((a, b) => new Date(a.scheduledTime) - new Date(b.scheduledTime));
    }

    /**
     * Get a specific scheduled download
     * @param {string} id - Scheduled download ID
     * @returns {Object|null} Scheduled download or null
     */
    getById(id) {
        return this.scheduledDownloads.get(id) || null;
    }

    /**
     * Reschedule a download
     * @param {string} id - Scheduled download ID
     * @param {Date|string} newTime - New scheduled time
     * @returns {Object|null} Updated scheduled download
     */
    reschedule(id, newTime) {
        const item = this.scheduledDownloads.get(id);
        if (!item) return null;

        const newDate = new Date(newTime);
        if (newDate <= new Date()) {
            throw new Error('New scheduled time must be in the future');
        }

        item.scheduledTime = newDate.toISOString();
        item.status = 'scheduled';
        this.setTimer(item);
        this.saveScheduledDownloads();

        this.emit('downloadRescheduled', item);
        return item;
    }

    /**
     * Schedule multiple downloads (batch)
     * @param {Array} downloads - Array of {downloadOptions, scheduledTime}
     * @returns {Array} Scheduled downloads
     */
    scheduleBatch(downloads) {
        const results = [];
        for (const { downloadOptions, scheduledTime } of downloads) {
            try {
                const scheduled = this.schedule(downloadOptions, scheduledTime);
                results.push(scheduled);
            } catch (error) {
                results.push({ error: error.message, ...downloadOptions });
            }
        }
        return results;
    }

    /**
     * Cleanup triggered/completed scheduled downloads
     */
    cleanup() {
        for (const [id, item] of this.scheduledDownloads) {
            if (item.status !== 'scheduled') {
                this.scheduledDownloads.delete(id);
            }
        }
        this.saveScheduledDownloads();
    }
}

const scheduler = new DownloadScheduler();
export default scheduler;
