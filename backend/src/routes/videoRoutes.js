import express from 'express';
import videoInfoService from '../services/videoInfoService.js';
import downloadManager from '../services/downloadManager.js';
import logger from '../utils/logger.js';

const router = express.Router();

/**
 * @route   GET /api/video/info
 * @desc    Get video information from URL
 * @query   url - YouTube video URL
 */
router.get('/info', async (req, res) => {
    try {
        const { url } = req.query;

        if (!url) {
            return res.status(400).json({
                success: false,
                error: 'URL is required'
            });
        }

        if (!videoInfoService.isValidYouTubeUrl(url)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid YouTube URL'
            });
        }

        const info = await videoInfoService.getVideoInfo(url);

        res.json({
            success: true,
            data: info
        });
    } catch (error) {
        logger.error(`Error getting video info: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   GET /api/video/formats
 * @desc    Get available formats for a video
 * @query   url - YouTube video URL
 */
router.get('/formats', async (req, res) => {
    try {
        const { url } = req.query;

        if (!url) {
            return res.status(400).json({
                success: false,
                error: 'URL is required'
            });
        }

        const formats = await videoInfoService.getAvailableFormats(url);

        res.json({
            success: true,
            data: formats
        });
    } catch (error) {
        logger.error(`Error getting formats: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

export default router;
