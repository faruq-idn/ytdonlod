import express from 'express';
import path from 'path';
import { exec } from 'child_process';
import historyDatabase from '../services/historyDatabase.js';
import fileManager from '../services/fileManager.js';
import logger from '../utils/logger.js';

const router = express.Router();

/**
 * @route   GET /api/history/list
 * @desc    Get download history
 * @query   limit, offset, status, search
 */
router.get('/list', (req, res) => {
    try {
        const { limit = 50, offset = 0, status, search } = req.query;

        const history = historyDatabase.getAll({
            limit: parseInt(limit),
            offset: parseInt(offset),
            status,
            search
        });

        res.json({
            success: true,
            data: history
        });
    } catch (error) {
        logger.error(`Error getting history: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   GET /api/history/stats
 * @desc    Get download statistics
 */
router.get('/stats', (req, res) => {
    try {
        const stats = historyDatabase.getStats();
        const diskUsage = fileManager.getDiskUsage();

        res.json({
            success: true,
            data: {
                ...stats,
                diskUsage
            }
        });
    } catch (error) {
        logger.error(`Error getting stats: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   GET /api/history/:id
 * @desc    Get specific history entry
 */
router.get('/:id', (req, res) => {
    try {
        const { id } = req.params;
        const entry = historyDatabase.getById(id);

        if (!entry) {
            return res.status(404).json({
                success: false,
                error: 'History entry not found'
            });
        }

        res.json({
            success: true,
            data: entry
        });
    } catch (error) {
        logger.error(`Error getting history entry: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   DELETE /api/history/:id
 * @desc    Delete history entry
 */
router.delete('/:id', (req, res) => {
    try {
        const { id } = req.params;
        const deleted = historyDatabase.delete(id);

        if (!deleted) {
            return res.status(404).json({
                success: false,
                error: 'History entry not found'
            });
        }

        res.json({
            success: true,
            message: 'History entry deleted'
        });
    } catch (error) {
        logger.error(`Error deleting history: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   DELETE /api/history/clear/all
 * @desc    Clear all history
 */
router.delete('/clear/all', (req, res) => {
    try {
        historyDatabase.clearAll();

        res.json({
            success: true,
            message: 'History cleared'
        });
    } catch (error) {
        logger.error(`Error clearing history: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   GET /api/history/files/list
 * @desc    List downloaded files
 */
router.get('/files/list', (req, res) => {
    try {
        const { extension, limit = 50 } = req.query;

        const files = fileManager.listFiles({
            extension,
            limit: parseInt(limit)
        });

        res.json({
            success: true,
            data: files
        });
    } catch (error) {
        logger.error(`Error listing files: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   POST /api/history/:id/open-folder
 * @desc    Open the download folder in system file explorer
 */
router.post('/:id/open-folder', (req, res) => {
    try {
        const { id } = req.params;
        const entry = historyDatabase.getById(id);

        if (!entry) {
            return res.status(404).json({
                success: false,
                error: 'History entry not found'
            });
        }

        // Get the folder path
        const filePath = entry.outputPath;
        if (!filePath) {
            return res.status(400).json({
                success: false,
                error: 'File path not available'
            });
        }

        const folderPath = path.dirname(filePath);

        // Open folder in system file explorer
        const platform = process.platform;
        let command;

        if (platform === 'win32') {
            command = `explorer "${folderPath}"`;
        } else if (platform === 'darwin') {
            command = `open "${folderPath}"`;
        } else {
            command = `xdg-open "${folderPath}"`;
        }

        exec(command, (error) => {
            if (error) {
                logger.error(`Error opening folder: ${error.message}`);
                return res.status(500).json({
                    success: false,
                    error: 'Failed to open folder'
                });
            }
            res.json({
                success: true,
                message: 'Folder opened'
            });
        });
    } catch (error) {
        logger.error(`Error opening folder: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

export default router;
