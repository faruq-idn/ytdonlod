import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import logger from '../utils/logger.js';

const router = express.Router();

/**
 * @route   GET /api/system/directories
 * @desc    List directories in a given path
 * @query   path (optional, defaults to home dir)
 */
router.get('/directories', async (req, res) => {
    try {
        const currentPath = req.query.path || os.homedir();

        // Ensure path exists
        await fs.access(currentPath);

        const items = await fs.readdir(currentPath, { withFileTypes: true });

        const directories = items
            .filter(item => item.isDirectory() && !item.name.startsWith('.'))
            .map(item => ({
                name: item.name,
                path: path.join(currentPath, item.name),
                type: 'directory'
            }))
            .sort((a, b) => a.name.localeCompare(b.name));

        const parentPath = path.dirname(currentPath);

        res.json({
            success: true,
            data: {
                currentPath,
                parentPath: parentPath !== currentPath ? parentPath : null,
                directories,
                separator: path.sep
            }
        });
    } catch (error) {
        logger.error(`Error listing directories: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * @route   GET /api/system/drives
 * @desc    List available drives (Windows only)
 */
router.get('/drives', async (req, res) => {
    // Basic implementation for Windows drive listing
    // Since node doesn't have a native way to list drives, we'll try common letters
    // or just return home dir for now as root.
    // A more robust solution would use 'wmic' or 'fs' checks on A-Z.

    // For simplicity in this iteration, we'll just return common roots or rely on 'directories' endpoint
    // to navigate up to root.
    // But let's try to verify C:, D:, E: etc.

    try {
        const drives = [];
        const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

        for (const letter of letters) {
            const drivePath = `${letter}:\\`;
            try {
                await fs.access(drivePath);
                drives.push({
                    name: drivePath,
                    path: drivePath,
                    type: 'drive'
                });
            } catch (e) {
                // Drive doesn't exist or not accessible
            }
        }

        res.json({
            success: true,
            data: drives
        });

    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

export default router;
