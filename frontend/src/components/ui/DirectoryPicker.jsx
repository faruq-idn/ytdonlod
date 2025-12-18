import React, { useState, useEffect } from 'react';
import { Folder, ChevronRight, CornerLeftUp, HardDrive, Loader2, X, Check } from 'lucide-react';
import clsx from 'clsx';

const DirectoryPicker = ({ onSelect, onClose, initialPath }) => {
    const [currentPath, setCurrentPath] = useState(initialPath || '');
    const [directories, setDirectories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [drives, setDrives] = useState([]);
    const [error, setError] = useState(null);

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

    useEffect(() => {
        fetchDirectories(currentPath);
        // fetchDrives(); // Optional: implement if needed
    }, [currentPath]);

    const fetchDirectories = async (path) => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${apiUrl}/system/directories?path=${encodeURIComponent(path || '')}`);
            const data = await res.json();

            if (data.success) {
                setDirectories(data.data.directories);
                setCurrentPath(data.data.currentPath);
            } else {
                setError(data.error);
            }
        } catch (err) {
            setError('Failed to load directories');
        } finally {
            setLoading(false);
        }
    };

    const handleNavigate = (path) => {
        setCurrentPath(path);
    };

    const handleUp = () => {
        // Simple string manipulation for parent path if backend doesn't provide it reliably
        // or query backend again with no path/parent logic
        // But backend response has parentPath, let's use it if stored or just rely on '..' logic 
        // Backend logic: parentPath is in data.data.parentPath
        // We need to store parentPath in state or refetch. 
        // Let's refetch parent directory logic visually or use the breadcrumbs.
        // Actually, let's just use the separator to find parent.
        const separator = currentPath.includes('\\') ? '\\' : '/';
        const parts = currentPath.split(separator).filter(Boolean);
        if (parts.length > 0) {
            parts.pop();
            const parent = parts.join(separator) || (currentPath.startsWith('/') ? '/' : '');
            // Windows root fix (e.g. "C:")
            if (parent.length === 2 && parent.endsWith(':')) {
                handleNavigate(parent + '\\');
            } else {
                handleNavigate(parent || '/'); // Fallback to root
            }
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white dark:bg-neutral-900 w-full max-w-2xl rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col max-h-[80vh]">

                {/* Header */}
                <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                    <h3 className="text-lg font-bold flex items-center gap-2 text-neutral-900 dark:text-white">
                        <Folder className="w-5 h-5 text-red-500" />
                        Select Download Location
                    </h3>
                    <button onClick={onClose} className="p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-full transition-colors text-neutral-500">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Path Bar */}
                <div className="px-4 py-3 bg-neutral-50 dark:bg-neutral-950 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-2">
                    <button
                        onClick={handleUp}
                        className="p-1.5 hover:bg-neutral-200 dark:hover:bg-neutral-800 rounded-lg text-neutral-500"
                        title="Go Up"
                    >
                        <CornerLeftUp className="w-4 h-4" />
                    </button>
                    <div className="flex-1 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg px-3 py-1.5 text-sm font-mono text-neutral-600 dark:text-neutral-300 overflow-x-auto whitespace-nowrap scrollbar-hide">
                        {currentPath || 'Loading...'}
                    </div>
                </div>

                {/* List */}
                <div className="flex-1 overflow-y-auto p-2 min-h-[300px]">
                    {loading ? (
                        <div className="flex items-center justify-center h-full text-neutral-500 gap-2">
                            <Loader2 className="w-6 h-6 animate-spin" />
                            <span>Loading directories...</span>
                        </div>
                    ) : error ? (
                        <div className="flex items-center justify-center h-full text-red-500">
                            {error}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                            {directories.map((dir) => (
                                <button
                                    key={dir.path}
                                    onClick={() => handleNavigate(dir.path)}
                                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors text-left group"
                                >
                                    <Folder className="w-5 h-5 text-yellow-500 group-hover:scale-110 transition-transform" />
                                    <span className="flex-1 truncate text-sm text-neutral-700 dark:text-neutral-300 font-medium">
                                        {dir.name}
                                    </span>
                                    <ChevronRight className="w-4 h-4 text-neutral-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </button>
                            ))}
                            {directories.length === 0 && (
                                <div className="col-span-full text-center py-10 text-neutral-500 italic">
                                    No subdirectories found
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={() => onSelect(currentPath)}
                        className="px-6 py-2 rounded-lg font-bold bg-red-600 hover:bg-red-700 text-white flex items-center gap-2 transition-colors shadow-lg shadow-red-600/20"
                    >
                        <Check className="w-4 h-4" />
                        Select This Folder
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DirectoryPicker;
