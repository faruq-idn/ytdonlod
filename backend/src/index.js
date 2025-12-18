import express from 'express';
import cors from 'cors';
import config from './config/index.js';
import logger from './utils/logger.js';
import videoRoutes from './routes/videoRoutes.js';
import downloadRoutes from './routes/downloadRoutes.js';
import playlistRoutes from './routes/playlistRoutes.js';
import subtitleRoutes from './routes/subtitleRoutes.js';
import historyRoutes from './routes/historyRoutes.js';
import progressRoutes from './routes/progressRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import systemRoutes from './routes/systemRoutes.js';
import downloadManager from './services/downloadManager.js';
import historyDatabase from './services/historyDatabase.js';

const app = express();

// CORS configuration - allow all origins for development
app.use(cors({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
    logger.debug(`${req.method} ${req.path}`);
    next();
});

// API Routes
app.use('/api/video', videoRoutes);
app.use('/api/download', downloadRoutes);
app.use('/api/playlist', playlistRoutes);
app.use('/api/subtitle', subtitleRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/system', systemRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'YouTube Downloader API is running',
        version: '1.0.0',
        timestamp: new Date().toISOString()
    });
});

// Download manager events (for SSE/WebSocket integration later)
downloadManager.on('downloadAdded', (download) => {
    logger.info(`Download added: ${download.id}`);
});

downloadManager.on('downloadStarted', (download) => {
    logger.info(`Download started: ${download.title}`);
});

downloadManager.on('downloadProgress', (progress) => {
    logger.debug(`Download progress: ${progress.id} - ${progress.progress}%`);
});

downloadManager.on('downloadCompleted', (download) => {
    logger.info(`Download completed: ${download.title}`);
    // Save to history
    historyDatabase.add(download);
});

downloadManager.on('downloadFailed', (data) => {
    logger.error(`Download failed: ${data.id} - ${data.error}`);
});

// Error handling middleware
app.use((err, req, res, next) => {
    logger.error(`Unhandled error: ${err.message}`);
    res.status(500).json({
        success: false,
        error: 'Internal server error'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found'
    });
});

// Start server
const PORT = config.port;
app.listen(PORT, () => {
    logger.info(`🚀 YouTube Downloader API running on port ${PORT}`);
    logger.info(`📁 Downloads will be saved to: ${config.downloadPath}`);
    logger.info(`⚙️  Max concurrent downloads: ${config.maxConcurrentDownloads}`);
});

export default app;
