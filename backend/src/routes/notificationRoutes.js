import express from 'express';
import notificationService from '../services/notificationService.js';
import clipboardMonitor from '../services/clipboardMonitor.js';
import retryManager from '../services/retryManager.js';
import downloadManager from '../services/downloadManager.js';
import logger from '../utils/logger.js';

const router = express.Router();

// ============================================
// NOTIFICATIONS
// ============================================

/**
 * @route   GET /api/notifications
 * @desc    Get all notifications
 */
router.get('/', (req, res) => {
    try {
        const { unreadOnly, type, limit } = req.query;
        const notifications = notificationService.getAll({
            unreadOnly: unreadOnly === 'true',
            type,
            limit: limit ? parseInt(limit) : null
        });

        res.json({
            success: true,
            data: {
                notifications,
                unreadCount: notificationService.getUnreadCount()
            }
        });
    } catch (error) {
        logger.error(`Error getting notifications: ${error.message}`);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * @route   POST /api/notifications/:id/read
 * @desc    Mark notification as read
 */
router.post('/:id/read', (req, res) => {
    try {
        const { id } = req.params;
        const success = notificationService.markRead(id);
        res.json({ success, message: success ? 'Marked as read' : 'Notification not found' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * @route   POST /api/notifications/read-all
 * @desc    Mark all notifications as read
 */
router.post('/read-all', (req, res) => {
    try {
        notificationService.markAllRead();
        res.json({ success: true, message: 'All marked as read' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * @route   DELETE /api/notifications/clear
 * @desc    Clear notification history
 */
router.delete('/clear', (req, res) => {
    try {
        notificationService.clearHistory();
        res.json({ success: true, message: 'History cleared' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============================================
// SSE for real-time notifications
// ============================================

const notificationClients = new Map();

router.get('/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const clientId = Date.now().toString();
    notificationClients.set(clientId, res);

    res.write(`data: ${JSON.stringify({ type: 'connected', clientId })}\n\n`);

    req.on('close', () => {
        notificationClients.delete(clientId);
    });
});

// Broadcast notifications
notificationService.on('notification', (notification) => {
    const message = `data: ${JSON.stringify({ type: 'notification', notification })}\n\n`;
    for (const [, res] of notificationClients) {
        try { res.write(message); } catch { }
    }
});

// ============================================
// CLIPBOARD
// ============================================

/**
 * @route   GET /api/notifications/clipboard/status
 * @desc    Get clipboard monitor status
 */
router.get('/clipboard/status', (req, res) => {
    try {
        const status = clipboardMonitor.getStatus();
        res.json({ success: true, data: status });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * @route   POST /api/notifications/clipboard/check
 * @desc    Check if text is a YouTube URL
 */
router.post('/clipboard/check', (req, res) => {
    try {
        const { text } = req.body;
        const result = clipboardMonitor.checkUrl(text);
        res.json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * @route   POST /api/notifications/clipboard/auto-add
 * @desc    Enable/disable auto-add to queue
 */
router.post('/clipboard/auto-add', (req, res) => {
    try {
        const { enabled } = req.body;
        clipboardMonitor.setAutoAdd(enabled);
        res.json({ success: true, data: { autoAddEnabled: enabled } });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============================================
// RETRY MANAGEMENT
// ============================================

/**
 * @route   GET /api/notifications/retries
 * @desc    Get pending retries
 */
router.get('/retries', (req, res) => {
    try {
        const retries = retryManager.getPendingRetries();
        res.json({ success: true, data: retries });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * @route   DELETE /api/notifications/retries/:id
 * @desc    Cancel a scheduled retry
 */
router.delete('/retries/:id', (req, res) => {
    try {
        const { id } = req.params;
        const cancelled = retryManager.cancelRetry(id);
        res.json({
            success: cancelled,
            message: cancelled ? 'Retry cancelled' : 'Retry not found'
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============================================
// INTEGRATION: Connect download events to notifications
// ============================================

downloadManager.on('downloadCompleted', (download) => {
    notificationService.downloadCompleted(download);
});

downloadManager.on('downloadFailed', (data) => {
    notificationService.downloadFailed({ id: data.id, title: data.title || 'Unknown' }, data.error);

    // Schedule retry if error is retryable
    if (retryManager.isRetryableError(data.error)) {
        retryManager.scheduleRetry(data.id, data, data.error);
    }
});

downloadManager.on('downloadStarted', (download) => {
    notificationService.downloadStarted(download);
});

// When retry is triggered, restart the download
retryManager.on('retryExecuting', async (retryInfo) => {
    try {
        logger.info(`Retrying download: ${retryInfo.downloadId}`);
        await downloadManager.addDownload(retryInfo.downloadInfo.url, retryInfo.downloadInfo);
    } catch (error) {
        logger.error(`Retry failed: ${error.message}`);
    }
});

export default router;
