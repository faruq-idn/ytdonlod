import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { useSocket } from '../../hooks/useSocket';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);
    const { socket } = useSocket();

    const addToast = useCallback((message, type = 'info', duration = 5000) => {
        const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
        setToasts(prev => [...prev, { id, message, type, duration }]);
    }, []);

    const removeToast = useCallback((id) => {
        setToasts(prev => prev.filter(toast => toast.id !== id));
    }, []);

    // Listen for socket events if connected
    useEffect(() => {
        if (!socket) return;

        const handleMessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data.type === 'notification') {
                    const { notification } = data;
                    addToast(notification.title + ': ' + notification.message, notification.type);
                } else if (data.type === 'downloadCompleted') {
                    addToast(`Download completed: ${data.download.title}`, 'success');
                } else if (data.type === 'downloadFailed') {
                    addToast(`Download failed: ${data.error}`, 'error');
                }
            } catch (error) {
                // ignore parse errors
            }
        };

        socket.addEventListener('message', handleMessage);

        return () => {
            socket.removeEventListener('message', handleMessage);
        };
    }, [socket, addToast]);

    return (
        <ToastContext.Provider value={{ addToast, removeToast }}>
            {children}
            <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-md w-full pointer-events-none">
                {toasts.map(toast => (
                    <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
                ))}
            </div>
        </ToastContext.Provider>
    );
};

const ToastItem = ({ toast, onRemove }) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            onRemove(toast.id);
        }, toast.duration);

        return () => clearTimeout(timer);
    }, [toast.id, toast.duration, onRemove]);

    const icons = {
        success: <CheckCircle className="w-5 h-5 text-green-500" />,
        error: <AlertCircle className="w-5 h-5 text-red-500" />,
        warning: <AlertTriangle className="w-5 h-5 text-yellow-500" />,
        info: <Info className="w-5 h-5 text-blue-500" />
    };

    const bgColors = {
        success: 'bg-neutral-900 border-green-500/20',
        error: 'bg-neutral-900 border-red-500/20',
        warning: 'bg-neutral-900 border-yellow-500/20',
        info: 'bg-neutral-900 border-blue-500/20'
    };

    return (
        <div className={`
      pointer-events-auto flex items-start gap-3 p-4 rounded-xl border shadow-xl 
      animate-in fade-in slide-in-from-right-full duration-300
      ${bgColors[toast.type] || bgColors.info}
    `}>
            {icons[toast.type] || icons.info}
            <div className="flex-1 min-w-0">
                <p className="text-sm text-white font-medium break-words leading-relaxed">
                    {toast.message}
                </p>
            </div>
            <button
                onClick={() => onRemove(toast.id)}
                className="text-neutral-500 hover:text-white transition-colors"
            >
                <X className="w-4 h-4" />
            </button>
        </div>
    );
};

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
};
