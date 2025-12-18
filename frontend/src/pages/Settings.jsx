import React, { useEffect, useState } from 'react';
import { Save, Folder, RefreshCw, Server, FileText, Monitor, Check } from 'lucide-react';
import clsx from 'clsx';

const Settings = () => {
    const [settings, setSettings] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState(null);

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const res = await fetch(`${apiUrl}/settings`);
            const data = await res.json();
            if (data.success) {
                setSettings(data.data);
            }
        } catch (error) {
            console.error('Failed to load settings:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await fetch(`${apiUrl}/settings`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settings)
            });
            const data = await res.json();
            if (data.success) {
                setMessage({ type: 'success', text: 'Settings saved successfully' });
                setTimeout(() => setMessage(null), 3000);
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Failed to save settings' });
        } finally {
            setSaving(false);
        }
    };

    const handleChange = (key, value) => {
        setSettings(prev => ({ ...prev, [key]: value }));
    };

    if (loading || !settings) {
        return <div className="p-8 text-center text-neutral-500">Loading settings...</div>;
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6 pb-12">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white mb-2">Settings</h1>
                    <p className="text-neutral-400">Configure application preferences</p>
                </div>
                {message && (
                    <div className={clsx(
                        "px-4 py-2 rounded-lg text-sm font-medium animate-in fade-in slide-in-from-top-2",
                        message.type === 'success' ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                    )}>
                        {message.text}
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 gap-6">
                {/* Storage */}
                <section className="card border rounded-xl p-6 shadow-sm">
                    <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Folder className="w-5 h-5 text-red-500" />
                        Storage & Files
                    </h2>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm text-neutral-500 mb-2">Download Path</label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={settings.downloadPath}
                                    onChange={(e) => handleChange('downloadPath', e.target.value)}
                                    className="flex-1 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg px-4 py-2 text-sm font-mono"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm text-neutral-500 mb-2">Filename Template</label>
                            <input
                                type="text"
                                value={settings.filenameTemplate}
                                onChange={(e) => handleChange('filenameTemplate', e.target.value)}
                                className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg px-4 py-2 text-sm font-mono"
                            />
                            <p className="text-xs text-neutral-500 mt-1">Available: %(title)s, %(id)s, %(uploader)s, %(upload_date)s, %(ext)s</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                id="subfolders"
                                checked={settings.createSubfolders}
                                onChange={(e) => handleChange('createSubfolders', e.target.checked)}
                                className="w-4 h-4 rounded border-neutral-300 dark:border-neutral-600 bg-neutral-100 dark:bg-neutral-700 text-red-600 focus:ring-red-500"
                            />
                            <label htmlFor="subfolders" className="text-sm text-neutral-700 dark:text-neutral-300">Create subfolders for channels/playlists</label>
                        </div>
                    </div>
                </section>

                {/* Quality & Metadata */}
                <section className="card border rounded-xl p-6 shadow-sm">
                    <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Monitor className="w-5 h-5 text-blue-500" />
                        Quality & Metadata
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm text-neutral-500 mb-2">Default Video Quality</label>
                                <select
                                    value={settings.defaultVideoQuality}
                                    onChange={(e) => handleChange('defaultVideoQuality', e.target.value)}
                                    className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg px-4 py-2 text-sm"
                                >
                                    <option value="best">Best Available</option>
                                    <option value="2160p">4K (2160p)</option>
                                    <option value="1440p">QHD (1440p)</option>
                                    <option value="1080p">Full HD (1080p)</option>
                                    <option value="720p">HD (720p)</option>
                                    <option value="480p">SD (480p)</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm text-neutral-500 mb-2">Default Audio Format</label>
                                <select
                                    value={settings.defaultAudioFormat}
                                    onChange={(e) => handleChange('defaultAudioFormat', e.target.value)}
                                    className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg px-4 py-2 text-sm"
                                >
                                    <option value="mp3">MP3</option>
                                    <option value="m4a">M4A</option>
                                    <option value="flac">FLAC</option>
                                    <option value="wav">WAV</option>
                                </select>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center gap-3">
                                <input
                                    type="checkbox"
                                    id="thumbnail"
                                    checked={settings.embedThumbnail}
                                    onChange={(e) => handleChange('embedThumbnail', e.target.checked)}
                                    className="w-4 h-4 rounded border-neutral-300 dark:border-neutral-600 bg-neutral-100 dark:bg-neutral-700 text-red-600 focus:ring-red-500"
                                />
                                <label htmlFor="thumbnail" className="text-sm text-neutral-700 dark:text-neutral-300">Embed Thumbnail</label>
                            </div>
                            <div className="flex items-center gap-3">
                                <input
                                    type="checkbox"
                                    id="metadata"
                                    checked={settings.embedMetadata}
                                    onChange={(e) => handleChange('embedMetadata', e.target.checked)}
                                    className="w-4 h-4 rounded border-neutral-300 dark:border-neutral-600 bg-neutral-100 dark:bg-neutral-700 text-red-600 focus:ring-red-500"
                                />
                                <label htmlFor="metadata" className="text-sm text-neutral-700 dark:text-neutral-300">Write Metadata (ID3 tags)</label>
                            </div>
                            <div className="flex items-center gap-3">
                                <input
                                    type="checkbox"
                                    id="autostart"
                                    checked={settings.autoStartDownload}
                                    onChange={(e) => handleChange('autoStartDownload', e.target.checked)}
                                    className="w-4 h-4 rounded border-neutral-300 dark:border-neutral-600 bg-neutral-100 dark:bg-neutral-700 text-red-600 focus:ring-red-500"
                                />
                                <label htmlFor="autostart" className="text-sm text-neutral-700 dark:text-neutral-300">Auto-start Downloads</label>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Network & Advanced */}
                <section className="card border rounded-xl p-6 shadow-sm">
                    <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Server className="w-5 h-5 text-purple-500" />
                        Network & Advanced
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm text-neutral-500 mb-2">Max Concurrent Downloads</label>
                            <div className="flex items-center gap-4">
                                <input
                                    type="range"
                                    min="1"
                                    max="10"
                                    value={settings.maxConcurrentDownloads}
                                    onChange={(e) => handleChange('maxConcurrentDownloads', parseInt(e.target.value))}
                                    className="flex-1 accent-red-600 h-2 bg-neutral-200 dark:bg-neutral-700 rounded-lg appearance-none cursor-pointer"
                                />
                                <span className="font-mono w-8 text-center bg-neutral-100 dark:bg-neutral-900 py-1 rounded text-sm">{settings.maxConcurrentDownloads}</span>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm text-neutral-500 mb-2">Rate Limit (KB/s)</label>
                            <input
                                type="number"
                                placeholder="0 (Unlimited)"
                                value={settings.rateLimit || ''}
                                onChange={(e) => handleChange('rateLimit', e.target.value ? parseInt(e.target.value) : null)}
                                className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg px-4 py-2 text-sm font-mono"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm text-neutral-500 mb-2">Proxy URL</label>
                            <input
                                type="text"
                                placeholder="http://user:pass@host:port"
                                value={settings.proxyUrl || ''}
                                onChange={(e) => handleChange('proxyUrl', e.target.value)}
                                className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg px-4 py-2 text-sm font-mono"
                            />
                        </div>
                    </div>
                </section>

                <div className="sticky bottom-6 flex justify-end">
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex items-center gap-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white px-8 py-3 rounded-lg font-bold transition-colors shadow-lg shadow-red-600/20 backdrop-blur-sm"
                    >
                        {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Settings;
