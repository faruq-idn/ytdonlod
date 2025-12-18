import YTDlpWrapModule from 'yt-dlp-wrap';
import { EventEmitter } from 'events';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import logger from '../utils/logger.js';
import config from '../config/index.js';

const YTDlpWrap = YTDlpWrapModule.default || YTDlpWrapModule;

/**
 * Download status enum
 */
export const DownloadStatus = {
    PENDING: 'pending',
    DOWNLOADING: 'downloading',
    PAUSED: 'paused',
    COMPLETED: 'completed',
    FAILED: 'failed',
    CANCELLED: 'cancelled'
};

/**
 * Single download item
 */
class DownloadItem {
    constructor(url, options = {}) {
        this.id = uuidv4();
        this.url = url;
        this.title = options.title || 'Loading...';
        this.thumbnail = options.thumbnail || null;
        this.status = DownloadStatus.PENDING;
        this.progress = 0;
        this.speed = 0;
        this.eta = null;
        this.filesize = 0;
        this.downloaded = 0;
        this.outputPath = null;
        this.path = options.path || null; // Custom download path
        this.format = options.format || 'best';
        this.quality = options.quality || 'best';
        this.audioOnly = options.audioOnly || false;
        this.outputFormat = options.outputFormat || 'mp4';
        this.error = null;
        this.createdAt = new Date();
        this.startedAt = null;
        this.completedAt = null;
    }

    toJSON() {
        return {
            id: this.id,
            url: this.url,
            title: this.title,
            thumbnail: this.thumbnail,
            status: this.status,
            progress: this.progress,
            speed: this.speed,
            eta: this.eta,
            filesize: this.filesize,
            downloaded: this.downloaded,
            outputPath: this.outputPath,
            format: this.format,
            quality: this.quality,
            audioOnly: this.audioOnly,
            outputFormat: this.outputFormat,
            error: this.error,
            createdAt: this.createdAt,
            startedAt: this.startedAt,
            completedAt: this.completedAt
        };
    }
}

/**
 * Download Manager - Handles all download operations
 */
class DownloadManager extends EventEmitter {
    constructor() {
        super();
        this.queue = new Map(); // All download items
        this.activeDownloads = new Map(); // Currently downloading
        this.ytDlpProcesses = new Map(); // Store yt-dlp processes for pause/cancel
        this.maxConcurrent = config.maxConcurrentDownloads;
        this.downloadPath = config.downloadPath;

        // Ensure download directory exists
        this.ensureDownloadDir();
    }

    /**
     * Ensure download directory exists
     */
    ensureDownloadDir() {
        if (!fs.existsSync(this.downloadPath)) {
            fs.mkdirSync(this.downloadPath, { recursive: true });
            logger.info(`Created download directory: ${this.downloadPath}`);
        }
    }

    /**
     * Add a new download to the queue
     * @param {string} url - YouTube URL
     * @param {Object} options - Download options
     * @returns {DownloadItem} The created download item
     */
    addDownload(url, options = {}) {
        const item = new DownloadItem(url, options);
        this.queue.set(item.id, item);

        logger.info(`Added download to queue: ${item.id}`);
        this.emit('downloadAdded', item.toJSON());

        // Try to start download if we have capacity
        this.processQueue();

        return item;
    }

    /**
     * Process the download queue
     */
    async processQueue() {
        // Check if we can start more downloads
        if (this.activeDownloads.size >= this.maxConcurrent) {
            return;
        }

        // Find pending downloads
        for (const [id, item] of this.queue) {
            if (item.status === DownloadStatus.PENDING &&
                this.activeDownloads.size < this.maxConcurrent) {
                await this.startDownload(id);
            }
        }
    }

    /**
     * Start downloading a specific item
     * @param {string} id - Download ID
     */
    async startDownload(id) {
        const item = this.queue.get(id);
        if (!item) {
            throw new Error(`Download not found: ${id}`);
        }

        item.status = DownloadStatus.DOWNLOADING;
        item.startedAt = new Date();
        this.activeDownloads.set(id, item);
        this.emit('downloadStarted', item.toJSON());

        try {
            const ytDlp = new YTDlpWrap();

            // Determine download directory
            const downloadDir = item.path || this.downloadPath;

            // Ensure directory exists
            if (!fs.existsSync(downloadDir)) {
                fs.mkdirSync(downloadDir, { recursive: true });
            }

            // Build output template
            const outputTemplate = path.join(
                downloadDir,
                '%(title)s.%(ext)s'
            );

            // Build yt-dlp arguments
            const args = this.buildDownloadArgs(item, outputTemplate);

            logger.info(`Starting download: ${item.url} with args: ${args.join(' ')}`);

            // Execute yt-dlp
            const process = ytDlp.exec(args);
            this.ytDlpProcesses.set(id, process);

            // Progress regex patterns
            const progressRegex = /\[download\]\s+(\d+\.?\d*)%\s+of\s+~?\s*(\d+\.?\d*\s*\w+)/;
            const speedRegex = /at\s+(\d+\.?\d*\s*\w+\/s)/;
            const etaRegex = /ETA\s+(\d+:\d+)/;

            // Handle stdout for progress - manual parsing
            process.on('stdout', (data) => {
                const output = data.toString();
                const lines = output.split('\n');

                for (const line of lines) {
                    const progressMatch = line.match(progressRegex);
                    if (progressMatch) {
                        const percent = parseFloat(progressMatch[1]);
                        const totalSize = progressMatch[2];

                        const speedMatch = line.match(speedRegex);
                        const etaMatch = line.match(etaRegex);

                        item.progress = percent;
                        if (speedMatch) item.speed = speedMatch[1];
                        if (etaMatch) item.eta = etaMatch[1];

                        logger.debug(`Progress: ${percent}% - Speed: ${item.speed} - ETA: ${item.eta}`);

                        this.emit('downloadProgress', {
                            id: item.id,
                            progress: item.progress,
                            speed: item.speed || '0 B/s',
                            eta: item.eta,
                            filesize: totalSize,
                            downloaded: `${percent}%`
                        });
                    }
                }
            });

            // Also listen to progress event as fallback
            process.on('progress', (progress) => {
                if (progress.percent && progress.percent > item.progress) {
                    item.progress = progress.percent;
                    item.speed = progress.speed || 0;
                    item.eta = progress.eta || null;
                    item.filesize = progress.totalSize || item.filesize;

                    this.emit('downloadProgress', {
                        id: item.id,
                        progress: item.progress,
                        speed: this.formatSpeed(item.speed),
                        eta: item.eta,
                        filesize: this.formatFileSize(item.filesize),
                        downloaded: this.formatFileSize(progress.downloadedSize || 0)
                    });
                }
            });

            // Wait for completion
            await new Promise((resolve, reject) => {
                process.on('close', () => {
                    resolve();
                });

                process.on('error', (error) => {
                    reject(error);
                });
            });

            // Download completed
            item.status = DownloadStatus.COMPLETED;
            item.progress = 100;
            item.completedAt = new Date();
            item.outputPath = this.findDownloadedFile(item);

            this.activeDownloads.delete(id);
            this.ytDlpProcesses.delete(id);

            logger.info(`Download completed: ${item.title}`);
            this.emit('downloadCompleted', item.toJSON());

            // Process next in queue
            this.processQueue();

        } catch (error) {
            item.status = DownloadStatus.FAILED;
            item.error = error.message;

            this.activeDownloads.delete(id);
            this.ytDlpProcesses.delete(id);

            logger.error(`Download failed: ${item.id} - ${error.message}`);
            this.emit('downloadFailed', { id: item.id, error: error.message });

            // Process next in queue
            this.processQueue();
        }
    }

    /**
     * Build yt-dlp arguments based on options
     */
    buildDownloadArgs(item, outputTemplate) {
        const args = [item.url, '-o', outputTemplate];

        if (item.audioOnly) {
            // Audio only download
            args.push('-x'); // Extract audio
            args.push('--audio-format', item.outputFormat);
            args.push('--audio-quality', '0'); // Best quality
        } else {
            // Video download
            const qualityFormat = config.qualityPresets[item.quality] || config.qualityPresets['best'];
            args.push('-f', qualityFormat);

            // Merge format if needed
            if (item.outputFormat && item.outputFormat !== 'webm') {
                args.push('--merge-output-format', item.outputFormat);
            }
        }

        // Common options
        args.push('--no-playlist'); // Single video only
        args.push('--progress'); // Show progress
        args.push('--newline'); // Progress on new lines

        return args;
    }

    /**
     * Pause a download
     * @param {string} id - Download ID
     */
    pauseDownload(id) {
        const item = this.queue.get(id);
        const process = this.ytDlpProcesses.get(id);

        if (!item || !process) {
            throw new Error(`Download not found or not active: ${id}`);
        }

        // Note: yt-dlp doesn't support true pause, we cancel and store progress
        process.kill('SIGSTOP');
        item.status = DownloadStatus.PAUSED;

        this.emit('downloadPaused', item.toJSON());
        logger.info(`Download paused: ${id}`);
    }

    /**
     * Resume a paused download
     * @param {string} id - Download ID
     */
    resumeDownload(id) {
        const item = this.queue.get(id);
        const process = this.ytDlpProcesses.get(id);

        if (!item) {
            throw new Error(`Download not found: ${id}`);
        }

        if (process) {
            process.kill('SIGCONT');
        } else {
            // Restart download from beginning (yt-dlp will resume if partial file exists)
            item.status = DownloadStatus.PENDING;
            this.processQueue();
        }

        item.status = DownloadStatus.DOWNLOADING;
        this.emit('downloadResumed', item.toJSON());
        logger.info(`Download resumed: ${id}`);
    }

    /**
     * Cancel a download
     * @param {string} id - Download ID
     */
    cancelDownload(id) {
        const item = this.queue.get(id);
        const process = this.ytDlpProcesses.get(id);

        if (!item) {
            throw new Error(`Download not found: ${id}`);
        }

        if (process) {
            process.kill('SIGTERM');
        }

        item.status = DownloadStatus.CANCELLED;
        this.activeDownloads.delete(id);
        this.ytDlpProcesses.delete(id);

        this.emit('downloadCancelled', item.toJSON());
        logger.info(`Download cancelled: ${id}`);

        // Process next in queue
        this.processQueue();
    }

    /**
     * Remove a download from queue
     * @param {string} id - Download ID
     */
    removeDownload(id) {
        const item = this.queue.get(id);

        if (!item) {
            throw new Error(`Download not found: ${id}`);
        }

        // Cancel if active
        if (item.status === DownloadStatus.DOWNLOADING) {
            this.cancelDownload(id);
        }

        this.queue.delete(id);
        this.emit('downloadRemoved', { id });
        logger.info(`Download removed: ${id}`);
    }

    /**
     * Get download by ID
     * @param {string} id - Download ID
     * @returns {Object} Download item
     */
    getDownload(id) {
        const item = this.queue.get(id);
        return item ? item.toJSON() : null;
    }

    /**
     * Get all downloads
     * @returns {Array} All download items
     */
    getAllDownloads() {
        return Array.from(this.queue.values()).map(item => item.toJSON());
    }

    /**
     * Get downloads by status
     * @param {string} status - Download status
     * @returns {Array} Filtered download items
     */
    getDownloadsByStatus(status) {
        return Array.from(this.queue.values())
            .filter(item => item.status === status)
            .map(item => item.toJSON());
    }

    /**
     * Clear completed downloads
     */
    clearCompleted() {
        for (const [id, item] of this.queue) {
            if (item.status === DownloadStatus.COMPLETED) {
                this.queue.delete(id);
            }
        }
        this.emit('completedCleared');
        logger.info('Cleared completed downloads');
    }

    /**
     * Try to find the downloaded file
     */
    findDownloadedFile(item) {
        // Use custom path if set, otherwise default path
        const downloadDir = item.path || this.downloadPath;
        return path.join(downloadDir, `${item.title}.${item.outputFormat}`);
    }

    /**
     * Format speed for display
     */
    formatSpeed(bytesPerSecond) {
        if (!bytesPerSecond) return '0 B/s';

        const units = ['B/s', 'KB/s', 'MB/s', 'GB/s'];
        let speed = bytesPerSecond;
        let unitIndex = 0;

        while (speed >= 1024 && unitIndex < units.length - 1) {
            speed /= 1024;
            unitIndex++;
        }

        return `${speed.toFixed(2)} ${units[unitIndex]}`;
    }

    /**
     * Format file size
     */
    formatFileSize(bytes) {
        if (!bytes) return '0 B';

        const units = ['B', 'KB', 'MB', 'GB'];
        let size = bytes;
        let unitIndex = 0;

        while (size >= 1024 && unitIndex < units.length - 1) {
            size /= 1024;
            unitIndex++;
        }

        return `${size.toFixed(2)} ${units[unitIndex]}`;
    }
}

// Export singleton instance
export default new DownloadManager();
