import { useEffect, useState, useRef, useCallback } from 'react';

export const useSocket = () => {
    const [downloads, setDownloads] = useState([]);
    const [isConnected, setIsConnected] = useState(false);
    const eventSourceRef = useRef(null);
    const reconnectTimeoutRef = useRef(null);

    const connect = useCallback(() => {
        // Clean up previous connection
        if (eventSourceRef.current) {
            eventSourceRef.current.close();
        }

        try {
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
            const eventSource = new EventSource(`${apiUrl}/progress/events`);
            eventSourceRef.current = eventSource;

            eventSource.onopen = () => {
                console.log('SSE connection opened');
                setIsConnected(true);
            };

            eventSource.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);

                    switch (data.type) {
                        case 'connected':
                            console.log('SSE connected with ID:', data.clientId);
                            break;

                        case 'sync':
                            setDownloads(data.downloads || []);
                            break;

                        case 'downloadAdded':
                            setDownloads(prev => [data.download, ...prev]);
                            break;

                        case 'downloadStarted':
                        case 'downloadPaused':
                        case 'downloadResumed':
                        case 'downloadCompleted':
                        case 'downloadFailed':
                        case 'downloadCancelled':
                            setDownloads(prev =>
                                prev.map(d => d.id === (data.download?.id || data.id)
                                    ? { ...d, ...(data.download || data) }
                                    : d
                                )
                            );
                            break;

                        case 'downloadProgress':
                            // Progress events have nested structure: {type, progress: {id, progress, speed, eta, filesize}}
                            const prog = data.progress || data;
                            console.log('Progress update:', prog); // Debug log
                            setDownloads(prev =>
                                prev.map(d => d.id === prog.id
                                    ? {
                                        ...d,
                                        progress: prog.progress ?? d.progress,
                                        speed: prog.speed ?? d.speed,
                                        eta: prog.eta ?? d.eta,
                                        filesize: prog.filesize ?? d.filesize,
                                        status: 'downloading'
                                    }
                                    : d
                                )
                            );
                            break;

                        case 'downloadRemoved':
                            setDownloads(prev => prev.filter(d => d.id !== data.id));
                            break;
                    }
                } catch (error) {
                    console.error('Failed to parse SSE message:', error);
                }
            };

            eventSource.onerror = () => {
                // Silent retry - don't spam console
                setIsConnected(false);
                eventSource.close();

                // Retry connection after 3 seconds
                reconnectTimeoutRef.current = setTimeout(() => {
                    connect();
                }, 3000);
            };
        } catch (error) {
            console.error('Failed to create EventSource:', error);
            setIsConnected(false);
        }
    }, []);

    useEffect(() => {
        connect();

        return () => {
            if (eventSourceRef.current) {
                eventSourceRef.current.close();
            }
            if (reconnectTimeoutRef.current) {
                clearTimeout(reconnectTimeoutRef.current);
            }
        };
    }, [connect]);

    return {
        socket: eventSourceRef.current,
        downloads,
        isConnected
    };
};
