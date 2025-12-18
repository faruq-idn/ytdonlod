import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const config = {
    // Server settings
    port: process.env.PORT || 3000,
    nodeEnv: process.env.NODE_ENV || 'development',

    // Download settings
    downloadPath: process.env.DOWNLOAD_PATH || path.join(__dirname, '../../downloads'),
    maxConcurrentDownloads: parseInt(process.env.MAX_CONCURRENT_DOWNLOADS) || 3,

    // yt-dlp settings
    ytdlpPath: process.env.YTDLP_PATH || 'yt-dlp', // Uses system PATH by default

    // Supported formats
    videoFormats: ['mp4', 'mkv', 'webm', 'avi'],
    audioFormats: ['mp3', 'aac', 'flac', 'wav', 'm4a'],

    // Quality presets
    qualityPresets: {
        'best': 'bestvideo+bestaudio/best',
        '4k': 'bestvideo[height<=2160]+bestaudio/best[height<=2160]',
        '1080p': 'bestvideo[height<=1080]+bestaudio/best[height<=1080]',
        '720p': 'bestvideo[height<=720]+bestaudio/best[height<=720]',
        '480p': 'bestvideo[height<=480]+bestaudio/best[height<=480]',
        '360p': 'bestvideo[height<=360]+bestaudio/best[height<=360]',
        'audio-best': 'bestaudio/best',
        'audio-mp3': 'bestaudio/best'
    }
};

export default config;
