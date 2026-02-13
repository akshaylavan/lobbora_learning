import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function GoogleCalendarWidget() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [upcomingEvents, setUpcomingEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);
    const [syncStatus, setSyncStatus] = useState(null);
    const [personalEvents, setPersonalEvents] = useState([]);
    const [showAddModal, setShowAddModal] = useState(false);
    const [newPersonalEvent, setNewPersonalEvent] = useState({ title: '', date: '', time: '' });

    // 'app' | 'google'
    const [activeTab, setActiveTab] = useState('google');
    const [currentDate, setCurrentDate] = useState(new Date());

    // Load personal events from local storage
    useEffect(() => {
        const savedEvents = localStorage.getItem('personal_events');
        if (savedEvents) {
            setPersonalEvents(JSON.parse(savedEvents));
        } else {
            // Demo: Add mock event on 11th of current month
            const today = new Date();
            const demoEvent = {
                id: 'demo-1',
                title: 'Marriage Function',
                date: new Date(today.getFullYear(), today.getMonth(), 11).toISOString(),
                time: '09:00',
                isPersonal: true
            };
            setPersonalEvents([demoEvent]);
            localStorage.setItem('personal_events', JSON.stringify([demoEvent]));
        }
    }, []);

    useEffect(() => {
        if (user) {
            fetchUpcomingEvents();
        } else {
            setLoading(false);
        }
    }, [user]);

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

    const generateGoogleCalendarUrl = (event) => {
        const text = encodeURIComponent(event.title);
        const details = encodeURIComponent(event.description || 'Personal Event');
        const location = encodeURIComponent(event.location || 'Personal');

        const eventDate = new Date(event.date);
        const [hours, minutes] = event.time.split(':');
        eventDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);

        const endDate = new Date(eventDate);
        if (event.duration) {
            const durationMatch = event.duration.match(/(\d+)/);
            const durationHours = durationMatch ? parseInt(durationMatch[1]) : 2;
            endDate.setHours(endDate.getHours() + durationHours);
        } else {
            endDate.setHours(endDate.getHours() + 2);
        }

        const formatGoogleDate = (date) => {
            return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
        };

        const startTime = formatGoogleDate(eventDate);
        const endTime = formatGoogleDate(endDate);

        let url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${startTime}/${endTime}&details=${details}&location=${location}`;

        // Add profile email as attendee if available
        if (user?.email) {
            url += `&add=${encodeURIComponent(user.email)}`;
        }

        return url;
    };

    const handleSyncWithGoogle = async () => {
        if (!user?.email) {
            alert('Please add your email to your profile to sync with Google Calendar');
            return;
        }

        setSyncing(true);
        setSyncStatus('Syncing with Google Calendar...');

        try {
            const allEvents = [...upcomingEvents, ...personalEvents];
            const syncPromises = allEvents.map(async (event) => {
                return generateGoogleCalendarUrl(event);
            });

            const calendarLinks = await Promise.all(syncPromises);

            if (calendarLinks.length > 0) {
                // Open first event to trigger browser behavior, but warn user
                window.open(calendarLinks[0], '_blank');
                setSyncStatus(`✓ Opened Google Calendar. Please save each event.`);
            } else {
                setSyncStatus('No upcoming events to sync');
            }

            setTimeout(() => setSyncStatus(null), 5000);
        } catch (error) {
            console.error('Sync error:', error);
            setSyncStatus('✗ Sync failed. Please try again.');
            setTimeout(() => setSyncStatus(null), 5000);
        } finally {
            setSyncing(false);
        }
    };

    const getDaysInMonth = (date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        return new Date(year, month + 1, 0).getDate();
    };

    const getFirstDayOfMonth = (date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        return new Date(year, month, 1).getDay();
    };

    const prevMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    };

    const nextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    };

    const handleAddPersonalEvent = (e) => {
        e.preventDefault();
        const event = {
            id: Date.now().toString(),
            title: newPersonalEvent.title,
            date: newPersonalEvent.date,
            time: newPersonalEvent.time,
            isPersonal: true
        };
        const updatedEvents = [...personalEvents, event];
        setPersonalEvents(updatedEvents);
        localStorage.setItem('personal_events', JSON.stringify(updatedEvents));
        setShowAddModal(false);
        setNewPersonalEvent({ title: '', date: '', time: '' });
    };

    const handleDeletePersonalEvent = (id) => {
        if (window.confirm('Delete this personal event?')) {
            const updated = personalEvents.filter(e => e.id !== id);
            setPersonalEvents(updated);
            localStorage.setItem('personal_events', JSON.stringify(updated));
        }
    };

    const renderCalendarGrid = () => {
        const daysInMonth = getDaysInMonth(currentDate);
        const firstDay = getFirstDayOfMonth(currentDate);
        const days = [];

        // Empty slots
        for (let i = 0; i < firstDay; i++) {
            days.push(<div key={`empty-${i}`} className="h-10 w-10"></div>);
        }

        // Days
        for (let i = 1; i <= daysInMonth; i++) {
            const currentDayDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), i);
            const daysEvents = [...upcomingEvents, ...personalEvents].filter(e => {
                const eDate = new Date(e.date);
                return eDate.getDate() === i && eDate.getMonth() === currentDate.getMonth() && eDate.getFullYear() === currentDate.getFullYear();
            });

            const isToday = new Date().toDateString() === currentDayDate.toDateString();

            days.push(
                <div key={i} className={`h-10 w-10 flex flex-col items-center justify-center rounded-lg relative group cursor-pointer ${isToday ? 'bg-primary text-white font-bold' : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'}`}
                    title={daysEvents.map(e => e.title).join(', ')}>
                    <span className="text-xs">{i}</span>
                    {daysEvents.length > 0 && (
                        <div className="flex gap-0.5 mt-1">
                            {daysEvents.slice(0, 3).map((e, idx) => (
                                <div key={idx} className={`w-1 h-1 rounded-full ${e.isPersonal ? 'bg-green-500' : (isToday ? 'bg-white' : 'bg-primary')}`}></div>
                            ))}
                        </div>
                    )}
                </div>
            );
        }
        return days;
    };

    if (!user) {
        return (
            <div className="bg-card-light dark:bg-card-dark rounded-2xl p-6 border border-slate-100 dark:border-slate-800">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <span className="material-icons text-primary">event</span>
                    Events Calendar
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
                    Login to view your calendar
                </p>
            </div>
        );
    }

    return (
        <div className="bg-card-light dark:bg-card-dark rounded-2xl p-6 border border-slate-100 dark:border-slate-800 relative flex flex-col shadow-sm">
            {/* Header with Tabs */}
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span className="material-icons text-primary">event</span>
                    Events Calendar
                </h3>
                <div className="flex bg-slate-100 dark:bg-slate-700 rounded-lg p-1 text-xs font-medium">
                    <button
                        onClick={() => setActiveTab('app')}
                        className={`px-3 py-1 rounded-md transition-all ${activeTab === 'app' ? 'bg-white dark:bg-slate-600 text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                    >
                        Planner
                    </button>
                    <button
                        onClick={() => setActiveTab('google')}
                        className={`px-3 py-1 rounded-md transition-all ${activeTab === 'google' ? 'bg-white dark:bg-slate-600 text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                    >
                        Google
                    </button>
                </div>
            </div>

            {/* TAB CONTENT: Google Calendar Embed */}
            {activeTab === 'google' && (
                <div className="flex flex-col gap-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400 px-1">
                        Showing events for: <span className="font-medium text-slate-700 dark:text-slate-200">{user.email || 'No email set'}</span>
                    </p>
                    {user.email ? (
                        <div className="h-[300px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 relative bg-white">
                            <iframe
                                src={`https://calendar.google.com/calendar/embed?height=300&wkst=1&bgcolor=%23ffffff&ctz=Asia%2FKolkata&src=${encodeURIComponent(user.email)}&src=en.indian%23holiday%40group.v.calendar.google.com&color=%23039BE5&color=%230B8043&showTitle=0&showNav=1&showDate=1&showPrint=0&showTabs=0&showCalendars=0&mode=AGENDA`}
                                style={{ borderWidth: 0 }}
                                width="100%"
                                height="100%"
                                frameBorder="0"
                                scrolling="yes"
                                className="dark:invert dark:hue-rotate-180 absolute inset-0 w-full h-full"
                            ></iframe>
                        </div>
                    ) : (
                        <div className="h-[300px] flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
                            <span className="material-icons text-4xl text-slate-300 mb-2">mark_email_read</span>
                            <p className="text-sm text-slate-500">Please update your profile with a valid Gmail address to see your calendar here.</p>
                            <button onClick={() => navigate('/profile')} className="mt-4 text-xs text-primary hover:underline">Go to Profile</button>
                        </div>
                    )}
                    <div className="text-[10px] text-slate-400 text-center">
                        * Events shown are fetched directly from your Google Account.
                    </div>
                </div>
            )}

            {/* TAB CONTENT: App Planner (Custom Grid) */}
            {activeTab === 'app' && (
                <div className="animate-in fade-in duration-300">
                    {/* Controls */}
                    <div className="flex items-center justify-between mb-4 px-2">
                        <button onClick={prevMonth} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full">
                            <span className="material-icons text-sm text-slate-500">chevron_left</span>
                        </button>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                        </span>
                        <div className="flex items-center gap-2">
                            <button onClick={() => setShowAddModal(true)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500" title="Add Event">
                                <span className="material-icons text-sm">add</span>
                            </button>
                            <button onClick={nextMonth} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full">
                                <span className="material-icons text-sm text-slate-500">chevron_right</span>
                            </button>
                        </div>
                    </div>

                    {/* Grid */}
                    <div className="grid grid-cols-7 gap-1 text-center mb-2">
                        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                            <div key={i} className="text-[10px] font-bold text-slate-400">{d}</div>
                        ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1 place-items-center mb-6">
                        {renderCalendarGrid()}
                    </div>

                    {/* Sync Button */}
                    <button
                        onClick={handleSyncWithGoogle}
                        disabled={syncing || (upcomingEvents.length === 0 && personalEvents.length === 0)}
                        className="w-full mb-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-slate-700 dark:text-slate-200 hover:text-blue-500 rounded-lg font-medium text-xs flex items-center justify-center gap-2 transition-all"
                    >
                        <img src="https://upload.wikimedia.org/wikipedia/commons/a/a5/Google_Calendar_icon_%282020%29.svg" alt="Google" className="w-4 h-4" />
                        {syncing ? 'Syncing...' : 'Sync Local Events to Google'}
                    </button>

                    {syncStatus && (
                        <div className={`mb-3 p-1.5 rounded text-[10px] text-center ${syncStatus.startsWith('✓') ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                            {syncStatus}
                        </div>
                    )}

                    {/* Events List */}
                    <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1 custom-scrollbar">
                        {[...upcomingEvents, ...personalEvents]
                            .sort((a, b) => new Date(a.date) - new Date(b.date))
                            .slice(0, 10)
                            .map((event, idx) => (
                                <div
                                    key={event._id || event.id || idx}
                                    onClick={() => !event.isPersonal && navigate(`/events/${event._id}`)}
                                    className={`flex items-center gap-3 p-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg cursor-pointer transition-colors border border-transparent hover:border-slate-100 dark:hover:border-slate-700 ${event.isPersonal ? 'bg-green-50/50 dark:bg-green-900/10' : ''}`}
                                >
                                    <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex flex-col items-center justify-center ${event.isPersonal ? 'bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400' : 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'}`}>
                                        <span className="text-[10px] font-bold">{new Date(event.date).getDate()}</span>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <h5 className="text-xs font-bold text-slate-900 dark:text-white truncate">{event.title}</h5>
                                        <p className="text-[10px] text-slate-500 truncate">{event.time} • {event.location || 'Personal'}</p>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); window.open(generateGoogleCalendarUrl(event), '_blank'); }}
                                            className="text-slate-300 hover:text-blue-500 p-1 transition-colors"
                                            title="Add to Google Calendar"
                                        >
                                            <span className="material-icons text-[14px]">event_available</span>
                                        </button>
                                        {event.isPersonal && (
                                            <button onClick={(e) => { e.stopPropagation(); handleDeletePersonalEvent(event.id); }} className="text-slate-300 hover:text-red-500 p-1 transition-colors">
                                                <span className="material-icons text-[14px]">close</span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                    </div>
                </div>
            )}

            {/* Add Event Modal Overlay */}
            {showAddModal && (
                <div className="absolute inset-0 bg-white/95 dark:bg-slate-900/95 z-20 rounded-2xl p-4 flex flex-col justify-center animate-in fade-in duration-200">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Add Personal Event</h4>
                    <form onSubmit={handleAddPersonalEvent} className="space-y-3">
                        <input
                            type="text"
                            placeholder="Event Title"
                            className="w-full p-2 text-xs rounded border border-slate-200 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white"
                            value={newPersonalEvent.title}
                            onChange={e => setNewPersonalEvent({ ...newPersonalEvent, title: e.target.value })}
                            required
                        />
                        <input
                            type="date"
                            className="w-full p-2 text-xs rounded border border-slate-200 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white"
                            value={newPersonalEvent.date}
                            onChange={e => setNewPersonalEvent({ ...newPersonalEvent, date: e.target.value })}
                            required
                        />
                        <input
                            type="time"
                            className="w-full p-2 text-xs rounded border border-slate-200 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white"
                            value={newPersonalEvent.time}
                            onChange={e => setNewPersonalEvent({ ...newPersonalEvent, time: e.target.value })}
                        />
                        <div className="flex gap-2 pt-2">
                            <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-1.5 text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 rounded">Cancel</button>
                            <button type="submit" className="flex-1 py-1.5 text-xs text-white bg-primary rounded hover:bg-primary-dark">Add</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
