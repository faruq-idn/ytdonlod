import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Download, Settings, List, Folder, Youtube } from 'lucide-react';
import clsx from 'clsx';

const Sidebar = () => {
    const navItems = [
        { icon: Home, label: 'Home', path: '/' },
        // Queue moved to home page
        // { icon: List, label: 'Queue', path: '/queue' },
        { icon: Folder, label: 'History', path: '/history' },
        { icon: Settings, label: 'Settings', path: '/settings' },
    ];

    return (
        <aside className="sidebar w-64 border-r flex flex-col h-full transition-colors duration-300">
            <div className="p-6 flex items-center gap-3">
                <Youtube className="w-8 h-8 text-red-600" />
                <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-neutral-400">
                    YT Downloader
                </span>
            </div>

            <nav className="flex-1 px-4 py-4 space-y-2">
                {navItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        className={({ isActive }) =>
                            clsx(
                                'flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group',
                                isActive
                                    ? 'bg-red-600/10 text-red-500'
                                    : 'text-neutral-400 hover:bg-neutral-800 hover:text-white'
                            )
                        }
                    >
                        <item.icon className="w-5 h-5" />
                        <span className="font-medium">{item.label}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="p-4 border-t border-neutral-800">
                <div className="bg-neutral-800/50 rounded-xl p-4">
                    <div className="text-xs text-neutral-500 font-medium mb-2 uppercase">Storage</div>
                    <div className="w-full bg-neutral-700 h-1.5 rounded-full mb-2">
                        <div className="bg-red-600 h-1.5 rounded-full w-[45%]"></div>
                    </div>
                    <div className="flex justify-between text-xs text-neutral-400">
                        <span>45.2 GB Used</span>
                        <span>120 GB Free</span>
                    </div>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
