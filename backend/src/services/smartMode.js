/**
 * Smart Mode Service
 * Automatically selects the best quality/format based on various factors
 */

import logger from '../utils/logger.js';

class SmartMode {
    constructor() {
        // Quality presets in order of preference (highest first)
        this.qualityOrder = ['4320p', '2160p', '1440p', '1080p', '720p', '480p', '360p', '240p', '144p'];

        // Default bandwidth thresholds (in Mbps)
        this.bandwidthThresholds = {
            '4320p': 50,  // 8K requires 50+ Mbps
            '2160p': 25,  // 4K requires 25+ Mbps
            '1440p': 16,  // 1440p requires 16+ Mbps
            '1080p': 8,   // 1080p requires 8+ Mbps
            '720p': 5,    // 720p requires 5+ Mbps
            '480p': 2.5,  // 480p requires 2.5+ Mbps
            '360p': 1,    // 360p requires 1+ Mbps
            '240p': 0.5,  // 240p requires 0.5+ Mbps
            '144p': 0.3   // 144p minimum
        };
    }

    /**
     * Get the best video format based on available formats and preferences
     * @param {Array} formats - Available formats from yt-dlp
     * @param {Object} options - User preferences
     * @returns {Object} Recommended format
     */
    getBestVideoFormat(formats, options = {}) {
        const {
            maxQuality = '2160p',
            preferCodec = 'h264',  // h264 has better compatibility
            maxFileSize = null,    // In MB, null means no limit
            estimatedBandwidth = null // In Mbps
        } = options;

        // Filter video-only and combined formats
        let videoFormats = formats.filter(f =>
            (f.vcodec && f.vcodec !== 'none') &&
            f.height &&
            f.height > 0
        );

        if (videoFormats.length === 0) {
            logger.warn('No video formats available');
            return null;
        }

        // Sort by quality (height) descending
        videoFormats.sort((a, b) => (b.height || 0) - (a.height || 0));

        // Apply max quality filter
        const maxQualityHeight = this.qualityToHeight(maxQuality);
        videoFormats = videoFormats.filter(f => f.height <= maxQualityHeight);

        // Apply bandwidth-based filtering if bandwidth is known
        if (estimatedBandwidth) {
            const recommendedQuality = this.getQualityForBandwidth(estimatedBandwidth);
            const recommendedHeight = this.qualityToHeight(recommendedQuality);
            videoFormats = videoFormats.filter(f => f.height <= recommendedHeight);
        }

        // Apply file size filter if specified
        if (maxFileSize) {
            const maxBytes = maxFileSize * 1024 * 1024;
            videoFormats = videoFormats.filter(f => !f.filesize || f.filesize <= maxBytes);
        }

        // Prefer specified codec
        const preferredCodecFormats = videoFormats.filter(f =>
            f.vcodec && f.vcodec.toLowerCase().includes(preferCodec.toLowerCase())
        );

        // Return best match
        if (preferredCodecFormats.length > 0) {
            return preferredCodecFormats[0];
        }

        return videoFormats[0] || null;
    }

    /**
     * Get the best audio format
     * @param {Array} formats - Available formats
     * @param {Object} options - Preferences
     * @returns {Object} Best audio format
     */
    getBestAudioFormat(formats, options = {}) {
        const {
            preferCodec = 'opus',  // opus has better quality/size ratio
            minBitrate = 128       // Minimum acceptable bitrate in kbps
        } = options;

        // Filter audio-only formats
        let audioFormats = formats.filter(f =>
            f.acodec &&
            f.acodec !== 'none' &&
            (!f.vcodec || f.vcodec === 'none')
        );

        if (audioFormats.length === 0) {
            // Fallback to combined formats with audio
            audioFormats = formats.filter(f => f.acodec && f.acodec !== 'none');
        }

        if (audioFormats.length === 0) {
            logger.warn('No audio formats available');
            return null;
        }

        // Sort by bitrate (abr) descending
        audioFormats.sort((a, b) => (b.abr || 0) - (a.abr || 0));

        // Prefer specified codec
        const preferredCodecFormats = audioFormats.filter(f =>
            f.acodec && f.acodec.toLowerCase().includes(preferCodec.toLowerCase())
        );

        if (preferredCodecFormats.length > 0) {
            return preferredCodecFormats[0];
        }

        // Filter by minimum bitrate
        const qualityFormats = audioFormats.filter(f => (f.abr || 0) >= minBitrate);

        return qualityFormats[0] || audioFormats[0] || null;
    }

    /**
     * Get recommended quality based on bandwidth
     * @param {number} bandwidthMbps - Estimated bandwidth in Mbps
     * @returns {string} Recommended quality label
     */
    getQualityForBandwidth(bandwidthMbps) {
        for (const quality of this.qualityOrder) {
            if (bandwidthMbps >= this.bandwidthThresholds[quality]) {
                return quality;
            }
        }
        return '144p';
    }

    /**
     * Convert quality label to height
     * @param {string} quality - Quality label (e.g., '1080p')
     * @returns {number} Height in pixels
     */
    qualityToHeight(quality) {
        const match = quality.match(/(\d+)p?/);
        return match ? parseInt(match[1]) : 1080;
    }

    /**
     * Get smart recommendations for a video
     * @param {Array} formats - Available formats
     * @param {Object} options - User context/preferences
     * @returns {Object} Recommendations
     */
    getRecommendations(formats, options = {}) {
        const bestVideo = this.getBestVideoFormat(formats, options);
        const bestAudio = this.getBestAudioFormat(formats, options);

        const recommendations = {
            video: bestVideo,
            audio: bestAudio,
            combined: null,
            reason: []
        };

        // Find best combined format (video + audio in one file)
        const combinedFormats = formats.filter(f =>
            f.vcodec && f.vcodec !== 'none' &&
            f.acodec && f.acodec !== 'none'
        );

        if (combinedFormats.length > 0) {
            combinedFormats.sort((a, b) => (b.height || 0) - (a.height || 0));
            recommendations.combined = combinedFormats[0];
        }

        // Add reasoning
        if (options.estimatedBandwidth) {
            const suggestedQuality = this.getQualityForBandwidth(options.estimatedBandwidth);
            recommendations.reason.push(`Based on ${options.estimatedBandwidth.toFixed(1)} Mbps bandwidth, ${suggestedQuality} is recommended`);
        }

        if (bestVideo) {
            recommendations.reason.push(`Best video: ${bestVideo.height}p ${bestVideo.vcodec || ''}`);
        }

        if (bestAudio) {
            recommendations.reason.push(`Best audio: ${bestAudio.abr || '?'}kbps ${bestAudio.acodec || ''}`);
        }

        return recommendations;
    }

    /**
     * Estimate download time based on file size and bandwidth
     * @param {number} fileSizeBytes - File size in bytes
     * @param {number} bandwidthMbps - Bandwidth in Mbps
     * @returns {string} Formatted time estimate
     */
    estimateDownloadTime(fileSizeBytes, bandwidthMbps) {
        if (!fileSizeBytes || !bandwidthMbps) return 'Unknown';

        const bytesPerSecond = (bandwidthMbps * 1024 * 1024) / 8;
        const seconds = fileSizeBytes / bytesPerSecond;

        if (seconds < 60) return `${Math.ceil(seconds)}s`;
        if (seconds < 3600) return `${Math.ceil(seconds / 60)}m`;
        return `${Math.floor(seconds / 3600)}h ${Math.ceil((seconds % 3600) / 60)}m`;
    }
}

const smartMode = new SmartMode();
export default smartMode;
