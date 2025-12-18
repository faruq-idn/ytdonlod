import express from 'express';
import downloadManager from '../services/downloadManager.js';
import logger from '../utils/logger.js';

const router = express.Router();

// Store active SSE connections
const clients = new Map();

/**
 * @route   GET /api/progress/events
 * @desc    SSE endpoint for real-time download progress
 */
router.get('/events', (req, res) => {
    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.flushHeaders();

    // Generate client ID
    const clientId = Date.now().toString();
    clients.set(clientId, res);

    logger.info(`SSE client connected: ${clientId}`);

    // Send initial connection message
    res.write(`data: ${JSON.stringify({ type: 'connected', clientId })}\n\n`);

    // Send current downloads state
    const currentDownloads = downloadManager.getAllDownloads();
    res.write(`data: ${JSON.stringify({ type: 'sync', downloads: currentDownloads })}\n\n`);

    // Cleanup on close
    req.on('close', () => {
        clients.delete(clientId);
        logger.info(`SSE client disconnected: ${clientId}`);
    });
});

/**
 * Broadcast event to all connected clients
 */
function broadcast(event) {
    const message = `data: ${JSON.stringify(event)}\n\n`;
    for (const [clientId, res] of clients) {
        try {
            res.write(message);
        } catch (error) {
            clients.delete(clientId);
        }
    }
}

// Listen to download manager events and broadcast
downloadManager.on('downloadAdded', (download) => {
    broadcast({ type: 'downloadAdded', download });
});

downloadManager.on('downloadStarted', (download) => {
    broadcast({ type: 'downloadStarted', download });
});

downloadManager.on('downloadProgress', (progress) => {
    broadcast({ type: 'downloadProgress', progress });
});

downloadManager.on('downloadCompleted', (download) => {
    broadcast({ type: 'downloadCompleted', download });
});

downloadManager.on('downloadFailed', (data) => {
    broadcast({ type: 'downloadFailed', ...data });
});

downloadManager.on('downloadPaused', (download) => {
    broadcast({ type: 'downloadPaused', download });
});

downloadManager.on('downloadResumed', (download) => {
    broadcast({ type: 'downloadResumed', download });
});

downloadManager.on('downloadCancelled', (download) => {
    broadcast({ type: 'downloadCancelled', download });
});

/**
 * @route   GET /api/progress/status
 * @desc    Get current download status (polling fallback)
 */
router.get('/status', (req, res) => {
    try {
        const downloads = downloadManager.getAllDownloads();

        res.json({
            success: true,
            data: {
                downloads,
                activeCount: downloads.filter(d => d.status === 'downloading').length,
                pendingCount: downloads.filter(d => d.status === 'pending').length,
                completedCount: downloads.filter(d => d.status === 'completed').length
            }
        });
    } catch (error) {
        logger.error(`Error getting status: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

export default router;
