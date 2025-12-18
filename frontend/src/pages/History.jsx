import React, { useEffect, useState } from 'react';
import { Search, Trash2, Calendar, FileVideo, AlertCircle, FolderOpen } from 'lucide-react';

const History = () => {
    const [history, setHistory] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

    const fetchHistory = async () => {
        try {
            setLoading(true);
            const [listRes, statsRes] = await Promise.all([
                fetch(`${apiUrl}/history/list?limit=100&search=${encodeURIComponent(search)}`),
                fetch(`${apiUrl}/history/stats`)
            ]);

            const listData = await listRes.json();
            const statsData = await statsRes.json();

            if (listData.success) setHistory(listData.data.items);
            if (statsData.success) setStats(statsData.data);
        } catch (error) {
            console.error('Failed to fetch history:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(fetchHistory, 300);
        return () => clearTimeout(timer);
    }, [search]);

    const handleOpenFolder = async (id) => {
        try {
            await fetch(`${apiUrl}/history/${id}/open-folder`, { method: 'POST' });
        } catch (error) {
            console.error('Failed to open folder:', error);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this history entry?')) return;
        try {
            await fetch(`${apiUrl}/history/${id}`, { method: 'DELETE' });
            setHistory(prev => prev.filter(h => h.id !== id));
            // Refresh stats
            const statsRes = await fetch(`${apiUrl}/history/stats`);
            const statsData = await statsRes.json();
            if (statsData.success) setStats(statsData.data);
        } catch (error) {
            console.error('Failed to delete history:', error);
        }
    };

    const handleClearAll = async () => {
        if (!confirm('Are you sure you want to clear ALL history?')) return;
        try {
            await fetch(`${apiUrl}/history/clear/all`, { method: 'DELETE' });
            setHistory([]);
            setStats(null);
        } catch (error) {
            console.error('Failed to clear history:', error);
        }
    };

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-white mb-2">Download History</h1>
                    <p className="text-neutral-400">View and manage your past downloads</p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                        <input
                            type="text"
                            placeholder="Search history..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="bg-neutral-800 border border-neutral-700 text-white pl-10 pr-4 py-2 rounded-lg text-sm w-64 focus:border-red-500 outline-none"
                        />
                    </div>
                    <button
                        onClick={handleClearAll}
                        className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors border border-red-500/20"
                        title="Clear all history"
                    >
                        <Trash2 className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {stats && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-neutral-800/50 p-4 rounded-xl border border-neutral-700">
                        <div className="text-sm text-neutral-400 mb-1">Total Downloads</div>
                        <div className="text-2xl font-bold text-white">{stats.totalDownloads}</div>
                    </div>
                    <div className="bg-neutral-800/50 p-4 rounded-xl border border-neutral-700">
                        <div className="text-sm text-neutral-400 mb-1">Completed (Today)</div>
                        <div className="text-2xl font-bold text-green-500">{stats.completedToday}</div>
                    </div>
                    <div className="bg-neutral-800/50 p-4 rounded-xl border border-neutral-700">
                        <div className="text-sm text-neutral-400 mb-1">Total Size</div>
                        <div className="text-2xl font-bold text-blue-500">{stats.diskUsage?.totalFormatted || '0 B'}</div>
                    </div>
                    <div className="bg-neutral-800/50 p-4 rounded-xl border border-neutral-700">
                        <div className="text-sm text-neutral-400 mb-1">Storage Path</div>
                        <div className="text-xs font-mono text-neutral-300 truncate" title={stats.diskUsage?.path}>
                            {stats.diskUsage?.path || '...'}
                        </div>
                    </div>
                </div>
            )}

            {loading ? (
                <div className="text-center py-20 text-neutral-500">Loading history...</div>
            ) : history.length === 0 ? (
                <div className="text-center py-20 bg-neutral-800/30 rounded-xl border border-neutral-800 border-dashed">
                    <FileVideo className="w-12 h-12 text-neutral-600 mx-auto mb-3" />
                    <p className="text-neutral-500">No download history found</p>
                </div>
            ) : (
                <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden">
                    <table className="w-full text-left">
                        <thead className="bg-neutral-800 text-neutral-400 text-xs uppercase font-semibold">
                            <tr>
                                <th className="px-6 py-4">Video</th>
                                <th className="px-6 py-4">Channel</th>
                                <th className="px-6 py-4">Format</th>
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-800">
                            {history.map((item) => (
                                <tr key={item.id} className="hover:bg-neutral-800/50 transition-colors group">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-8 bg-neutral-800 rounded overflow-hidden flex-shrink-0">
                                                {item.thumbnail && <img src={item.thumbnail} className="w-full h-full object-cover" />}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="font-medium text-white line-clamp-1" title={item.title}>{item.title}</div>
                                                <div className="text-xs text-neutral-500">{item.durationFormatted || '00:00'}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="text-sm text-neutral-300">{item.channel?.name || 'Unknown'}</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-neutral-800 text-neutral-300 border border-neutral-700">
                                            {item.outputFormat.toUpperCase()} {item.quality}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2 text-sm text-neutral-400">
                                            <Calendar className="w-3 h-3" />
                                            {new Date(item.completedAt).toLocaleDateString()}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <button
                                            onClick={() => handleOpenFolder(item.id)}
                                            className="p-2 text-neutral-500 hover:text-green-500 hover:bg-green-500/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100 mr-2"
                                            title="Open Folder"
                                        >
                                            <FolderOpen className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(item.id)}
                                            className="p-2 text-neutral-500 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default History;
