/**
 * Notification Service
 * Handles system notifications for download events
 */

import { EventEmitter } from 'events';
import logger from '../utils/logger.js';

class NotificationService extends EventEmitter {
    constructor() {
        super();
        this.enabled = true;
        this.notificationHistory = [];
        this.maxHistory = 100;
    }

    /**
     * Create a notification
     * @param {Object} options - Notification options
     * @returns {Object} Created notification
     */
    create(options) {
        const notification = {
            id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
            type: options.type || 'info', // info, success, warning, error
            title: options.title,
            message: options.message,
            data: options.data || null,
            read: false,
            createdAt: new Date().toISOString()
        };

        // Add to history
        this.notificationHistory.unshift(notification);
        if (this.notificationHistory.length > this.maxHistory) {
            this.notificationHistory = this.notificationHistory.slice(0, this.maxHistory);
        }

        // Emit for real-time delivery
        if (this.enabled) {
            this.emit('notification', notification);
        }

        logger.debug(`Notification created: ${notification.title}`);
        return notification;
    }

    /**
     * Notify download completed
     * @param {Object} download - Download info
     */
    downloadCompleted(download) {
        return this.create({
            type: 'success',
            title: 'Download Complete',
            message: `${download.title} has been downloaded successfully.`,
            data: { downloadId: download.id, path: download.outputPath }
        });
    }

    /**
     * Notify download failed
     * @param {Object} download - Download info
     * @param {string} error - Error message
     */
    downloadFailed(download, error) {
        return this.create({
            type: 'error',
            title: 'Download Failed',
            message: `Failed to download ${download.title}: ${error}`,
            data: { downloadId: download.id, error }
        });
    }

    /**
     * Notify download started
     * @param {Object} download - Download info
     */
    downloadStarted(download) {
        return this.create({
            type: 'info',
            title: 'Download Started',
            message: `Started downloading: ${download.title}`,
            data: { downloadId: download.id }
        });
    }

    /**
     * Notify batch download complete
     * @param {number} count - Number of completed downloads
     */
    batchCompleted(count) {
        return this.create({
            type: 'success',
            title: 'Batch Download Complete',
            message: `${count} files have been downloaded successfully.`,
            data: { count }
        });
    }

    /**
     * Notify queue empty
     */
    queueEmpty() {
        return this.create({
            type: 'info',
            title: 'Queue Empty',
            message: 'All downloads have been completed.',
            data: null
        });
    }

    /**
     * Get all notifications
     * @param {Object} options - Filter options
     * @returns {Array} Notifications
     */
    getAll(options = {}) {
        let notifications = [...this.notificationHistory];

        if (options.unreadOnly) {
            notifications = notifications.filter(n => !n.read);
        }

        if (options.type) {
            notifications = notifications.filter(n => n.type === options.type);
        }

        if (options.limit) {
            notifications = notifications.slice(0, options.limit);
        }

        return notifications;
    }

    /**
     * Get unread count
     * @returns {number} Unread count
     */
    getUnreadCount() {
        return this.notificationHistory.filter(n => !n.read).length;
    }

    /**
     * Mark notification as read
     * @param {string} id - Notification ID
     * @returns {boolean} Success
     */
    markRead(id) {
        const notification = this.notificationHistory.find(n => n.id === id);
        if (notification) {
            notification.read = true;
            this.emit('notificationRead', notification);
            return true;
        }
        return false;
    }

    /**
     * Mark all as read
     */
    markAllRead() {
        this.notificationHistory.forEach(n => n.read = true);
        this.emit('allRead');
    }

    /**
     * Clear notification history
     */
    clearHistory() {
        this.notificationHistory = [];
        this.emit('cleared');
    }

    /**
     * Enable/disable notifications
     * @param {boolean} enabled - Enable state
     */
    setEnabled(enabled) {
        this.enabled = enabled;
        logger.info(`Notifications ${enabled ? 'enabled' : 'disabled'}`);
    }
}

const notificationService = new NotificationService();
export default notificationService;
