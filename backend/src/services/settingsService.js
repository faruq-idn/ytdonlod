/**
 * Settings Service
 * Persistent application settings management
 */

import fs from 'fs';
import path from 'path';
import logger from '../utils/logger.js';
import config from '../config/index.js';

const DEFAULT_SETTINGS = {
    // Download settings
    downloadPath: config.downloadPath,
    maxConcurrentDownloads: config.maxConcurrentDownloads,
    createSubfolders: true,
    filenameTemplate: '%(title)s.%(ext)s',

    // Quality preferences
    defaultVideoQuality: 'best',
    defaultAudioFormat: 'mp3',
    defaultAudioBitrate: 192,
    preferCodec: 'h264',

    // Behavior settings
    embedThumbnail: true,
    embedMetadata: true,
    autoStartDownload: true,
    downloadSubtitles: false,
    subtitleLanguage: 'en',

    // Network settings
    rateLimit: null, // KB/s, null = unlimited
    proxyUrl: null,

    // UI preferences
    theme: 'dark',
    notificationsEnabled: true,
    minimizeToTray: false,

    // Advanced
    ffmpegPath: 'ffmpeg',
    ytdlpPath: 'yt-dlp'
};

class SettingsService {
    constructor() {
        this.settingsFile = path.join(config.downloadPath, 'settings.json');
        this.settings = { ...DEFAULT_SETTINGS };
        this.load();
    }

    /**
     * Load settings from file
     */
    load() {
        try {
            if (fs.existsSync(this.settingsFile)) {
                const data = JSON.parse(fs.readFileSync(this.settingsFile, 'utf8'));
                this.settings = { ...DEFAULT_SETTINGS, ...data };
                logger.info('Settings loaded');
            } else {
                this.save();
                logger.info('Created default settings file');
            }
        } catch (error) {
            logger.error(`Failed to load settings: ${error.message}`);
            this.settings = { ...DEFAULT_SETTINGS };
        }
    }

    /**
     * Save settings to file
     */
    save() {
        try {
            fs.writeFileSync(this.settingsFile, JSON.stringify(this.settings, null, 2));
            logger.info('Settings saved');
        } catch (error) {
            logger.error(`Failed to save settings: ${error.message}`);
        }
    }

    /**
     * Get all settings
     * @returns {Object} Current settings
     */
    getAll() {
        return { ...this.settings };
    }

    /**
     * Get a specific setting
     * @param {string} key - Setting key
     * @returns {*} Setting value
     */
    get(key) {
        return this.settings[key];
    }

    /**
     * Update settings
     * @param {Object} updates - Settings to update
     * @returns {Object} Updated settings
     */
    update(updates) {
        // Validate updates
        for (const key of Object.keys(updates)) {
            if (!(key in DEFAULT_SETTINGS)) {
                logger.warn(`Unknown setting key: ${key}`);
                delete updates[key];
            }
        }

        // Apply updates
        this.settings = { ...this.settings, ...updates };
        this.save();

        return this.settings;
    }

    /**
     * Reset settings to defaults
     * @param {Array<string>} keys - Specific keys to reset, or all if empty
     * @returns {Object} Reset settings
     */
    reset(keys = []) {
        if (keys.length === 0) {
            this.settings = { ...DEFAULT_SETTINGS };
        } else {
            for (const key of keys) {
                if (key in DEFAULT_SETTINGS) {
                    this.settings[key] = DEFAULT_SETTINGS[key];
                }
            }
        }
        this.save();
        return this.settings;
    }

    /**
     * Get default settings
     * @returns {Object} Default settings
     */
    getDefaults() {
        return { ...DEFAULT_SETTINGS };
    }

    /**
     * Validate a setting value
     * @param {string} key - Setting key
     * @param {*} value - Value to validate
     * @returns {Object} Validation result
     */
    validate(key, value) {
        const validators = {
            maxConcurrentDownloads: (v) => ({
                valid: Number.isInteger(v) && v >= 1 && v <= 10,
                message: 'Must be between 1 and 10'
            }),
            defaultAudioBitrate: (v) => ({
                valid: [64, 128, 192, 256, 320].includes(v),
                message: 'Must be 64, 128, 192, 256, or 320'
            }),
            rateLimit: (v) => ({
                valid: v === null || (Number.isInteger(v) && v > 0),
                message: 'Must be null or positive integer'
            }),
            downloadPath: (v) => ({
                valid: typeof v === 'string' && v.length > 0,
                message: 'Must be a valid path'
            })
        };

        if (validators[key]) {
            return validators[key](value);
        }

        return { valid: true };
    }

    /**
     * Export settings to JSON string
     * @returns {string} Settings JSON
     */
    export() {
        return JSON.stringify(this.settings, null, 2);
    }

    /**
     * Import settings from JSON string
     * @param {string} jsonString - Settings JSON
     * @returns {Object} Imported settings
     */
    import(jsonString) {
        try {
            const imported = JSON.parse(jsonString);
            return this.update(imported);
        } catch (error) {
            throw new Error(`Invalid settings JSON: ${error.message}`);
        }
    }
}

const settingsService = new SettingsService();
export default settingsService;
