import express from 'express';
import playlistHandler from '../services/playlistHandler.js';
import logger from '../utils/logger.js';

const router = express.Router();

/**
 * @route   GET /api/playlist/info
 * @desc    Get playlist information and video list
 * @query   url - Playlist URL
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

        if (!playlistHandler.isPlaylistUrl(url)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid playlist URL'
            });
        }

        const info = await playlistHandler.getPlaylistInfo(url);

        res.json({
            success: true,
            data: info
        });
    } catch (error) {
        logger.error(`Error getting playlist info: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   GET /api/playlist/channel
 * @desc    Get channel videos
 * @query   url - Channel URL, limit, sortBy
 */
router.get('/channel', async (req, res) => {
    try {
        const { url, limit = 50, sortBy = 'date' } = req.query;

        if (!url) {
            return res.status(400).json({
                success: false,
                error: 'URL is required'
            });
        }

        const info = await playlistHandler.getChannelVideos(url, {
            limit: parseInt(limit),
            sortBy
        });

        res.json({
            success: true,
            data: info
        });
    } catch (error) {
        logger.error(`Error getting channel videos: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   POST /api/playlist/filter
 * @desc    Filter videos by criteria
 * @body    videos, filters
 */
router.post('/filter', (req, res) => {
    try {
        const { videos, filters } = req.body;

        if (!videos || !Array.isArray(videos)) {
            return res.status(400).json({
                success: false,
                error: 'Videos array is required'
            });
        }

        const filtered = playlistHandler.filterVideos(videos, filters);

        res.json({
            success: true,
            data: filtered,
            count: filtered.length
        });
    } catch (error) {
        logger.error(`Error filtering videos: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

export default router;
