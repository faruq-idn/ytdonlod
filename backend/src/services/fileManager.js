import fs from 'fs';
import path from 'path';
import logger from '../utils/logger.js';
import config from '../config/index.js';

/**
 * File Management System - Handle output directories and file organization
 */
class FileManager {
    constructor() {
        this.baseDownloadPath = config.downloadPath;
        this.ensureBaseDir();
    }

    /**
     * Ensure base download directory exists
     */
    ensureBaseDir() {
        if (!fs.existsSync(this.baseDownloadPath)) {
            fs.mkdirSync(this.baseDownloadPath, { recursive: true });
            logger.info(`Created download directory: ${this.baseDownloadPath}`);
        }
    }

    /**
     * Create subdirectory if needed
     * @param {string} subDir - Subdirectory name
     */
    ensureSubDir(subDir) {
        const fullPath = path.join(this.baseDownloadPath, subDir);
        if (!fs.existsSync(fullPath)) {
            fs.mkdirSync(fullPath, { recursive: true });
        }
        return fullPath;
    }

    /**
     * Generate output filename from template
     * @param {Object} videoInfo - Video metadata
     * @param {string} template - Filename template
     * @param {string} ext - File extension
     */
    generateFilename(videoInfo, template = '%(title)s', ext = 'mp4') {
        let filename = template;

        // Replace placeholders
        const replacements = {
            '%(title)s': this.sanitizeFilename(videoInfo.title || 'video'),
            '%(id)s': videoInfo.id || 'unknown',
            '%(channel)s': this.sanitizeFilename(videoInfo.channel?.name || 'Unknown'),
            '%(upload_date)s': videoInfo.uploadDate || new Date().toISOString().split('T')[0],
            '%(resolution)s': videoInfo.resolution || '1080p',
            '%(ext)s': ext
        };

        for (const [placeholder, value] of Object.entries(replacements)) {
            filename = filename.replace(new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), value);
        }

        return `${filename}.${ext}`;
    }

    /**
     * Sanitize filename for filesystem
     * @param {string} filename - Raw filename
     */
    sanitizeFilename(filename) {
        return filename
            .replace(/[<>:"/\\|?*]/g, '') // Remove invalid chars
            .replace(/\s+/g, ' ')          // Normalize spaces
            .trim()
            .slice(0, 200);                // Limit length
    }

    /**
     * Handle duplicate files
     * @param {string} filePath - Target file path
     * @returns {string} Unique file path
     */
    handleDuplicate(filePath) {
        if (!fs.existsSync(filePath)) {
            return filePath;
        }

        const dir = path.dirname(filePath);
        const ext = path.extname(filePath);
        const baseName = path.basename(filePath, ext);

        let counter = 1;
        let newPath = filePath;

        while (fs.existsSync(newPath)) {
            newPath = path.join(dir, `${baseName} (${counter})${ext}`);
            counter++;
        }

        return newPath;
    }

    /**
     * Get output path for download
     * @param {Object} videoInfo - Video metadata
     * @param {Object} options - Download options
     */
    getOutputPath(videoInfo, options = {}) {
        const {
            organizeByChannel = false,
            customDir = null,
            template = '%(title)s',
            ext = 'mp4'
        } = options;

        let outputDir = this.baseDownloadPath;

        // Custom directory
        if (customDir) {
            outputDir = path.isAbsolute(customDir) ? customDir : path.join(this.baseDownloadPath, customDir);
            if (!fs.existsSync(outputDir)) {
                fs.mkdirSync(outputDir, { recursive: true });
            }
        }
        // Organize by channel
        else if (organizeByChannel && videoInfo.channel?.name) {
            const channelDir = this.sanitizeFilename(videoInfo.channel.name);
            outputDir = this.ensureSubDir(channelDir);
        }

        const filename = this.generateFilename(videoInfo, template, ext);
        const fullPath = path.join(outputDir, filename);

        return this.handleDuplicate(fullPath);
    }

    /**
     * Get disk usage for download directory
     */
    getDiskUsage() {
        try {
            let totalSize = 0;
            let fileCount = 0;

            const walkDir = (dir) => {
                const files = fs.readdirSync(dir);
                for (const file of files) {
                    const filePath = path.join(dir, file);
                    const stat = fs.statSync(filePath);
                    if (stat.isDirectory()) {
                        walkDir(filePath);
                    } else {
                        totalSize += stat.size;
                        fileCount++;
                    }
                }
            };

            walkDir(this.baseDownloadPath);

            return {
                totalBytes: totalSize,
                totalFormatted: this.formatBytes(totalSize),
                fileCount,
                path: this.baseDownloadPath
            };
        } catch (error) {
            logger.error(`Failed to get disk usage: ${error.message}`);
            return { totalBytes: 0, totalFormatted: '0 B', fileCount: 0 };
        }
    }

    /**
     * List files in download directory
     * @param {Object} options - List options
     */
    listFiles(options = {}) {
        const { subDir = null, extension = null, limit = 100 } = options;

        const targetDir = subDir
            ? path.join(this.baseDownloadPath, subDir)
            : this.baseDownloadPath;

        if (!fs.existsSync(targetDir)) {
            return [];
        }

        try {
            let files = fs.readdirSync(targetDir)
                .map(file => {
                    const filePath = path.join(targetDir, file);
                    const stat = fs.statSync(filePath);
                    return {
                        name: file,
                        path: filePath,
                        size: stat.size,
                        sizeFormatted: this.formatBytes(stat.size),
                        isDirectory: stat.isDirectory(),
                        modifiedAt: stat.mtime
                    };
                })
                .filter(f => !f.isDirectory);

            // Filter by extension
            if (extension) {
                files = files.filter(f => f.name.endsWith(`.${extension}`));
            }

            // Sort by modified date (newest first)
            files.sort((a, b) => b.modifiedAt - a.modifiedAt);

            return files.slice(0, limit);
        } catch (error) {
            logger.error(`Failed to list files: ${error.message}`);
            return [];
        }
    }

    /**
     * Delete a file
     * @param {string} filePath - File to delete
     */
    deleteFile(filePath) {
        try {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
                logger.info(`Deleted file: ${filePath}`);
                return true;
            }
            return false;
        } catch (error) {
            logger.error(`Failed to delete file: ${error.message}`);
            return false;
        }
    }

    /**
     * Format bytes to human readable
     */
    formatBytes(bytes) {
        if (!bytes) return '0 B';
        const units = ['B', 'KB', 'MB', 'GB', 'TB'];
        let size = bytes;
        let unitIndex = 0;
        while (size >= 1024 && unitIndex < units.length - 1) {
            size /= 1024;
            unitIndex++;
        }
        return `${size.toFixed(2)} ${units[unitIndex]}`;
    }
}

export default new FileManager();
