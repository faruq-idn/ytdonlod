import express from 'express';
import path from 'path';
import { exec } from 'child_process';
import downloadManager, { DownloadStatus } from '../services/downloadManager.js';
import logger from '../utils/logger.js';

const router = express.Router();

/**
 * @route   POST /api/download/start
 * @desc    Start a new download
 * @body    url, format, quality, audioOnly, outputFormat
 */
router.post('/start', async (req, res) => {
    try {
        const { url, format, quality, audioOnly, outputFormat, title, thumbnail, videoFormatId, audioFormatId, downloadPath } = req.body;

        if (!url) {
            return res.status(400).json({
                success: false,
                error: 'URL is required'
            });
        }

        const download = downloadManager.addDownload(url, {
            format,
            quality: quality || 'best',
            audioOnly: audioOnly || false,
            outputFormat: outputFormat || (audioOnly ? 'mp3' : 'mp4'),
            title,
            thumbnail,
            videoFormatId,
            audioFormatId,
            path: downloadPath // Pass custom path
        });

        res.json({
            success: true,
            data: download.toJSON()
        });
    } catch (error) {
        logger.error(`Error starting download: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   POST /api/download/batch
 * @desc    Start multiple downloads
 */
router.post('/batch', async (req, res) => {
    try {
        const { videos, options } = req.body;

        if (!videos || !Array.isArray(videos)) {
            return res.status(400).json({
                success: false,
                error: 'Videos array is required'
            });
        }

        const added = [];
        for (const video of videos) {
            const download = downloadManager.addDownload(video.url, {
                ...options,
                title: video.title
            });
            added.push(download.toJSON());
        }

        res.json({
            success: true,
            data: added,
            message: `Started ${added.length} downloads`
        });
    } catch (error) {
        logger.error(`Error starting batch download: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   GET /api/download/list
 * @desc    Get all downloads
 * @query   status - Filter by status (optional)
 */
router.get('/list', (req, res) => {
    try {
        const { status } = req.query;

        let downloads;
        if (status && Object.values(DownloadStatus).includes(status)) {
            downloads = downloadManager.getDownloadsByStatus(status);
        } else {
            downloads = downloadManager.getAllDownloads();
        }

        res.json({
            success: true,
            data: downloads
        });
    } catch (error) {
        logger.error(`Error getting downloads: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   GET /api/download/:id
 * @desc    Get specific download by ID
 */
router.get('/:id', (req, res) => {
    try {
        const { id } = req.params;
        const download = downloadManager.getDownload(id);

        if (!download) {
            return res.status(404).json({
                success: false,
                error: 'Download not found'
            });
        }

        res.json({
            success: true,
            data: download
        });
    } catch (error) {
        logger.error(`Error getting download: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   POST /api/download/:id/pause
 * @desc    Pause a download
 */
router.post('/:id/pause', (req, res) => {
    try {
        const { id } = req.params;
        downloadManager.pauseDownload(id);

        res.json({
            success: true,
            message: 'Download paused'
        });
    } catch (error) {
        logger.error(`Error pausing download: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   POST /api/download/:id/resume
 * @desc    Resume a paused download
 */
router.post('/:id/resume', (req, res) => {
    try {
        const { id } = req.params;
        downloadManager.resumeDownload(id);

        res.json({
            success: true,
            message: 'Download resumed'
        });
    } catch (error) {
        logger.error(`Error resuming download: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   POST /api/download/:id/cancel
 * @desc    Cancel a download
 */
router.post('/:id/cancel', (req, res) => {
    try {
        const { id } = req.params;
        downloadManager.cancelDownload(id);

        res.json({
            success: true,
            message: 'Download cancelled'
        });
    } catch (error) {
        logger.error(`Error cancelling download: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   DELETE /api/download/:id
 * @desc    Remove a download from queue
 */
router.delete('/:id', (req, res) => {
    try {
        const { id } = req.params;
        downloadManager.removeDownload(id);

        res.json({
            success: true,
            message: 'Download removed'
        });
    } catch (error) {
        logger.error(`Error removing download: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   POST /api/download/clear-completed
 * @desc    Clear all completed downloads
 */
router.post('/clear-completed', (req, res) => {
    try {
        downloadManager.clearCompleted();

        res.json({
            success: true,
            message: 'Completed downloads cleared'
        });
    } catch (error) {
        logger.error(`Error clearing downloads: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   POST /api/download/:id/open-folder
 * @desc    Open the download folder in system file explorer
 */
router.post('/:id/open-folder', async (req, res) => {
    try {
        const { id } = req.params;
        const download = downloadManager.getDownload(id);

        if (!download) {
            return res.status(404).json({
                success: false,
                error: 'Download not found'
            });
        }

        // Get the folder path
        const filePath = download.outputPath;
        if (!filePath) {
            return res.status(400).json({
                success: false,
                error: 'Download file path not available'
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
