import express from 'express';
import settingsService from '../services/settingsService.js';
import scheduler from '../services/scheduler.js';
import smartMode from '../services/smartMode.js';
import downloadManager from '../services/downloadManager.js';
import logger from '../utils/logger.js';

const router = express.Router();

// ============================================
// SETTINGS ENDPOINTS
// ============================================

/**
 * @route   GET /api/settings
 * @desc    Get all settings
 */
router.get('/', (req, res) => {
    try {
        const settings = settingsService.getAll();
        res.json({
            success: true,
            data: settings
        });
    } catch (error) {
        logger.error(`Error getting settings: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   PUT /api/settings
 * @desc    Update settings
 */
router.put('/', (req, res) => {
    try {
        const updates = req.body;
        const settings = settingsService.update(updates);
        res.json({
            success: true,
            data: settings,
            message: 'Settings updated successfully'
        });
    } catch (error) {
        logger.error(`Error updating settings: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   POST /api/settings/reset
 * @desc    Reset settings to defaults
 */
router.post('/reset', (req, res) => {
    try {
        const { keys } = req.body;
        const settings = settingsService.reset(keys || []);
        res.json({
            success: true,
            data: settings,
            message: 'Settings reset successfully'
        });
    } catch (error) {
        logger.error(`Error resetting settings: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   GET /api/settings/defaults
 * @desc    Get default settings
 */
router.get('/defaults', (req, res) => {
    try {
        const defaults = settingsService.getDefaults();
        res.json({
            success: true,
            data: defaults
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ============================================
// SCHEDULER ENDPOINTS
// ============================================

/**
 * @route   GET /api/settings/scheduler
 * @desc    Get all scheduled downloads
 */
router.get('/scheduler', (req, res) => {
    try {
        const scheduled = scheduler.getAll();
        res.json({
            success: true,
            data: scheduled
        });
    } catch (error) {
        logger.error(`Error getting scheduled: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   POST /api/settings/scheduler
 * @desc    Schedule a new download
 */
router.post('/scheduler', (req, res) => {
    try {
        const { url, options, scheduledTime } = req.body;

        if (!url || !scheduledTime) {
            return res.status(400).json({
                success: false,
                error: 'URL and scheduledTime are required'
            });
        }

        const scheduled = scheduler.schedule({ url, ...options }, scheduledTime);
        res.json({
            success: true,
            data: scheduled
        });
    } catch (error) {
        logger.error(`Error scheduling: ${error.message}`);
        res.status(400).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   DELETE /api/settings/scheduler/:id
 * @desc    Cancel a scheduled download
 */
router.delete('/scheduler/:id', (req, res) => {
    try {
        const { id } = req.params;
        const cancelled = scheduler.cancel(id);

        if (!cancelled) {
            return res.status(404).json({
                success: false,
                error: 'Scheduled download not found'
            });
        }

        res.json({
            success: true,
            message: 'Scheduled download cancelled'
        });
    } catch (error) {
        logger.error(`Error cancelling scheduled: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ============================================
// SMART MODE ENDPOINTS
// ============================================

/**
 * @route   POST /api/settings/smart-recommend
 * @desc    Get smart format recommendations
 */
router.post('/smart-recommend', (req, res) => {
    try {
        const { formats, options } = req.body;

        if (!formats || !Array.isArray(formats)) {
            return res.status(400).json({
                success: false,
                error: 'formats array is required'
            });
        }

        const recommendations = smartMode.getRecommendations(formats, options || {});
        res.json({
            success: true,
            data: recommendations
        });
    } catch (error) {
        logger.error(`Error getting recommendations: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ============================================
// SCHEDULER EVENT HANDLERS
// ============================================

// When a scheduled download is triggered, add it to the download queue
scheduler.on('downloadTriggered', async (item) => {
    try {
        logger.info(`Starting scheduled download: ${item.url}`);
        await downloadManager.addDownload(item.url, item);
    } catch (error) {
        logger.error(`Failed to start scheduled download: ${error.message}`);
    }
});

export default router;
