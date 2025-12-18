# YouTube Downloader Backend

Backend API for YouTube video downloader application.

## Requirements

- Node.js 18+
- yt-dlp installed on system (`pip install yt-dlp` or download binary)
- FFmpeg (for video/audio conversion)

## Installation

```bash
cd backend
npm install
```

## Configuration

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

## Running

Development mode:
```bash
npm run dev
```

Production mode:
```bash
npm start
```

## API Endpoints

### Video Info
- `GET /api/video/info?url=<youtube_url>` - Get video metadata
- `GET /api/video/formats?url=<youtube_url>` - Get available formats

### Downloads
- `POST /api/download/start` - Start new download
- `GET /api/download/list` - List all downloads
- `GET /api/download/:id` - Get download status
- `POST /api/download/:id/pause` - Pause download
- `POST /api/download/:id/resume` - Resume download
- `POST /api/download/:id/cancel` - Cancel download
- `DELETE /api/download/:id` - Remove from queue

### Health
- `GET /api/health` - API health check
