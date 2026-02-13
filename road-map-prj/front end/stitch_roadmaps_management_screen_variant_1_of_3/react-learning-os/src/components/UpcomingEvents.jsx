import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function UpcomingEvents() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [upcomingEvents, setUpcomingEvents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) {
            setLoading(false);
            return;
        }

        const fetchUpcomingEvents = async () => {
            try {
                const res = await fetch(`http://localhost:5000/api/events/user/upcoming?username=${user.username}`);
                if (res.ok) {
                    const data = await res.json();
                    setUpcomingEvents(data);
                }
            } catch (err) {
                console.error('Failed to fetch upcoming events:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchUpcomingEvents();
    }, [user]);

    if (!user) {
        return (
            <div className="bg-card-light dark:bg-card-dark rounded-2xl p-6 border border-slate-100 dark:border-slate-800">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <span className="material-icons text-primary">event</span>
                    My Upcoming Events
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    Login to see your upcoming events
                </p>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="bg-card-light dark:bg-card-dark rounded-2xl p-6 border border-slate-100 dark:border-slate-800">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <span className="material-icons text-primary">event</span>
                    My Upcoming Events
                </h3>
                <div className="animate-pulse space-y-3">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-16 bg-slate-200 dark:bg-slate-700 rounded-lg"></div>
                    ))}
                </div>
            </div>
        );
    }

    if (upcomingEvents.length === 0) {
        return (
            <div className="bg-card-light dark:bg-card-dark rounded-2xl p-6 border border-slate-100 dark:border-slate-800">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <span className="material-icons text-primary">event</span>
                    My Upcoming Events
                </h3>
                <div className="text-center py-8">
                    <span className="material-icons text-6xl text-slate-300 dark:text-slate-600 mb-3">event_available</span>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        No upcoming events yet
                    </p>
                    <button
                        onClick={() => navigate('/events')}
                        className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors text-sm font-medium"
                    >
                        Browse Events
                    </button>
                </div>
            </div>
        );
    }

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        if (date.toDateString() === today.toDateString()) return 'Today';
        if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';

        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    const getDaysUntil = (dateString) => {
        const date = new Date(dateString);
        const today = new Date();
        const diffTime = date - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Tomorrow';
        if (diffDays < 7) return `In ${diffDays} days`;
        return formatDate(dateString);
    };

    return (
        <div className="bg-card-light dark:bg-card-dark rounded-2xl p-6 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span className="material-icons text-primary">event</span>
                    My Upcoming Events
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded-full">
                    {upcomingEvents.length} event{upcomingEvents.length !== 1 ? 's' : ''}
                </span>
            </div>

            <div className="space-y-3">
                {upcomingEvents.map(event => (
                    <div
                        key={event._id}
                        onClick={() => navigate(`/events/${event._id}`)}
                        className="group p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-primary dark:hover:border-primary transition-all cursor-pointer"
                    >
                        <div className="flex items-start gap-3">
                            <div className="flex-shrink-0 w-12 h-12 bg-primary/10 rounded-lg flex flex-col items-center justify-center">
                                <span className="text-xs font-bold text-primary uppercase">
                                    {new Date(event.date).toLocaleDateString('en-US', { month: 'short' })}
                                </span>
                                <span className="text-lg font-bold text-primary">
                                    {new Date(event.date).getDate()}
                                </span>
                            </div>

                            <div className="flex-1 min-w-0">
                                <h4 className="font-bold text-slate-900 dark:text-white text-sm mb-1 group-hover:text-primary transition-colors truncate">
                                    {event.title}
                                </h4>
                                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                                    <span className="flex items-center gap-1">
                                        <span className="material-icons text-xs">schedule</span>
                                        {event.time}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <span className="material-icons text-xs">place</span>
                                        {event.location}
                                    </span>
                                </div>
                                <div className="mt-2 flex items-center gap-2">
                                    <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded">
                                        {getDaysUntil(event.date)}
                                    </span>
                                    {event.category && (
                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                            {event.category}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <span className="material-icons text-slate-400 group-hover:text-primary transition-colors">
                                chevron_right
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            <button
                onClick={() => navigate('/events')}
                className="w-full mt-4 py-2 text-sm text-primary hover:bg-primary/5 rounded-lg transition-colors font-medium"
            >
                View All Events
            </button>
        </div>
    );
}
