import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
    const { user, logout } = useAuth();
    const location = useLocation();
    const [darkMode, setDarkMode] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('theme') === 'dark' ||
                (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
        }
        return false;
    });

    const toggleDarkMode = () => {
        const newMode = !darkMode;
        setDarkMode(newMode);
        if (newMode) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    };

    const getLinkClass = (path) => {
        const baseClass = "transition-colors duration-200 hover:text-primary";
        const activeClass = "text-primary font-bold";
        const inactiveClass = "text-muted-light dark:text-muted-dark";

        let isActive = false;
        // Dashboard matches root or specific dashboard paths
        if (path === '/dashboard' || path === '/admin-dashboard') {
            isActive = location.pathname === '/' || location.pathname === '/dashboard' || location.pathname === '/admin-dashboard';
        } else {
            // Other paths match if URL starts with the path
            isActive = location.pathname.startsWith(path);
        }

        return `${baseClass} ${isActive ? activeClass : inactiveClass}`;
    };

    const dashboardPath = user?.role === 'admin' ? "/admin-dashboard" : "/dashboard";

    return (
        <nav className="sticky top-0 z-50 bg-card-light/90 dark:bg-card-dark/90 backdrop-blur-md border-b border-gray-200 dark:border-gray-700">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16 items-center">
                    {/* Logo */}
                    <Link to={dashboardPath} className="flex items-center gap-2">
                        <div className="bg-primary/10 p-2 rounded-lg">
                            <span className="material-icons-round text-primary">school</span>
                        </div>
                        <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-white">
                            Learning OS
                        </span>
                    </Link>

                    {/* Navigation Links */}
                    <div className="hidden md:flex items-center space-x-8 text-sm font-medium">
                        <Link to={dashboardPath} className={getLinkClass(dashboardPath)}>
                            Dashboard
                        </Link>
                        <Link to="/roadmaps" className={getLinkClass('/roadmaps')}>
                            Roadmaps
                        </Link>
                        <Link to="/tech-feed" className={getLinkClass('/tech-feed')}>
                            Daily Feed
                        </Link>
                        <Link to="/events" className={getLinkClass('/events')}>
                            Events
                        </Link>
                        {/* <Link to="/sessions" className={getLinkClass('/sessions')}>
                            Sessions
                        </Link> */}
                        <Link to="/community" className={getLinkClass('/community')}>
                            Community
                        </Link>
                    </div>

                    {/* Right Side - Dark Mode Toggle + Profile */}
                    <div className="flex items-center gap-3">
                        {/* Dark Mode Toggle */}
                        <button
                            onClick={toggleDarkMode}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                            aria-label="Toggle dark mode"
                        >
                            {darkMode ? (
                                <span className="material-icons-round text-yellow-500">light_mode</span>
                            ) : (
                                <span className="material-icons-round text-slate-700">dark_mode</span>
                            )}
                        </button>

                        {/* Profile Button */}
                        <Link
                            to="/profile"
                            className="bg-primary text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors shadow-lg shadow-primary/30"
                        >
                            Profile
                        </Link>

                        {/* Logout Button */}
                        <button
                            onClick={logout}
                            className="text-slate-500 hover:text-red-500 transition-colors"
                            title="Logout"
                        >
                            <span className="material-icons-round">logout</span>
                        </button>
                    </div>
                </div>
            </div>
        </nav>
    );
}
