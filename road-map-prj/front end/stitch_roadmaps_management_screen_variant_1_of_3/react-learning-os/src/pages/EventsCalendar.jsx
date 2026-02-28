import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GoogleCalendarWidget from '../components/GoogleCalendarWidget';

export default function EventsCalendar() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [events, setEvents] = useState([]);
    const [activeFilter, setActiveFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [filterDate, setFilterDate] = useState('All');
    const [loading, setLoading] = useState(true);
    const [showFilterMenu, setShowFilterMenu] = useState(false);

    // Modal State
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editId, setEditId] = useState(null);

    const [newEvent, setNewEvent] = useState({
        title: '',
        description: '',
        category: 'Workshop',
        date: '',
        time: '',
        location: 'Online',
        registrationLink: '',
        image: '',
        status: 'Draft',
        registrationStatus: 'Open',
        duration: '',
        organizer: '',
        markdownContent: '',
        capacity: 0,
        tags: '',
        requirements: '',
        agenda: '',
        endTime: '',
        endDate: '',
        registrationDeadline: ''
    });

    useEffect(() => {
        fetchEvents();
    }, []);

    const fetchEvents = async () => {
        try {
            const query = user?.username ? `?username=${user.username}` : '';
            const res = await fetch(`http://localhost:5000/api/events${query}`);
            const data = await res.json();
            setEvents(data);
            setLoading(false);
        } catch (err) {
            console.error("Failed to fetch events:", err);
            setLoading(false);
        }
    };

    const resetModal = () => {
        setNewEvent({
            title: '', description: '', category: 'Workshop', date: '', time: '',
            location: '', registrationLink: '', image: '', status: 'Draft',
            registrationStatus: 'Open', duration: '', organizer: '',
            markdownContent: '', capacity: 0, tags: '', requirements: '', agenda: '',
            endTime: '', endDate: '', registrationDeadline: ''
        });
        setIsEditing(false);
        setEditId(null);
        setShowCreateModal(false);
    };

    const handleEditClick = (e, event) => {
        e.stopPropagation();
        setNewEvent({
            title: event.title || '',
            description: event.description || '',
            category: event.category || 'Workshop',
            date: event.date ? new Date(event.date).toISOString().split('T')[0] : '',
            time: event.time || '',
            location: event.location || 'Online',
            registrationLink: event.registrationLink || '',
            image: event.image || '',
            status: event.status || 'Draft',
            registrationStatus: event.registrationStatus || 'Open',
            duration: event.duration || '',
            organizer: event.organizer || '',
            markdownContent: event.markdownContent || '',
            capacity: event.capacity || 0,
            tags: event.tags ? event.tags.join(', ') : '',
            requirements: event.requirements ? event.requirements.join('\n') : '',
            agenda: event.agenda ? event.agenda.map(a => `${a.time} - ${a.activity}`).join('\n') : '',
            endTime: event.endTime || '',
            endDate: event.endDate ? new Date(event.endDate).toISOString().split('T')[0] : '',
            registrationDeadline: event.registrationDeadline ? new Date(event.registrationDeadline).toISOString().slice(0, 16) : ''
        });
        setIsEditing(true);
        setEditId(event._id);
        setShowCreateModal(true);
    };

    const handleSaveEvent = async (e) => {
        e.preventDefault();
        try {
            // Parse array fields
            const payload = {
                ...newEvent,
                username: user?.username,
                tags: newEvent.tags.split(',').map(t => t.trim()).filter(Boolean),
                requirements: newEvent.requirements.split('\n').map(r => r.trim()).filter(Boolean),
                agenda: newEvent.agenda.split('\n').map(line => {
                    // Split by first hyphen or colon if hyphen not present
                    let time, activity;
                    if (line.includes('-')) {
                        const [t, ...rest] = line.split('-');
                        time = t;
                        activity = rest.join('-');
                    } else if (line.includes(': ')) {
                        // Maybe 10:00: Intro, but risk of 10:00 conflict.
                        // Best to stick to hyphen but just be safer
                        const parts = line.split(' ');
                        time = parts[0];
                        activity = parts.slice(1).join(' ');
                    } else {
                        // Fallback: first word is time
                        const parts = line.split(' ');
                        time = parts[0];
                        activity = parts.slice(1).join(' ');
                    }
                    return { time: time?.trim(), activity: activity?.trim() };
                }).filter(a => a.time && a.activity)
            };

            const url = isEditing
                ? `http://localhost:5000/api/events/${editId}`
                : 'http://localhost:5000/api/events';

            const method = isEditing ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                resetModal();
                fetchEvents();
                console.log(isEditing ? "Event updated successfully!" : "Event created successfully!");
            } else {
                console.error("Failed to save event.");
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeleteEvent = async (id) => {
        if (!window.confirm("Delete this event?")) return;
        try {
            await fetch(`http://localhost:5000/api/events/${id}`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user?.username })
            });
            fetchEvents();
        } catch (err) {
            console.error(err);
        }
    };

    const handleRSVP = async (event) => {
        // specific tracking
        try {
            fetch(`http://localhost:5000/api/events/${event._id}/rsvp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user?.username })
            }); // Fire and forget
        } catch (e) { console.error(e); }

        // Open Link
        window.open(event.registrationLink, '_blank');

        // Ask to add to calendar logic could go here, or just let them use the sync button
        if (window.confirm("Opening registration page... Would you like to add this to your Google Calendar as well?")) {
            addToGoogleCalendar(event);
        }
    };

    const addToGoogleCalendar = async (event) => {
        if (user?.isGoogleLinked) {
            // Use API if linked
            try {
                const response = await fetch('http://localhost:5000/api/events/google/add', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'credentials': 'include' },
                    body: JSON.stringify({
                        title: event.title,
                        description: event.description,
                        location: event.location,
                        startTime: new Date(event.date + 'T' + event.time).toISOString(), // Simplified date parsing
                        endTime: event.endDate ? new Date(event.endDate).toISOString() : new Date(new Date(event.date + 'T' + event.time).getTime() + (parseInt(event.duration) || 2) * 60 * 60 * 1000).toISOString()
                    })
                });

                if (response.ok) {
                    console.log("Event added to your Google Calendar!");
                } else {
                    // Fallback if token expired or other error, though 401 should trigger re-auth flow ideally
                    const data = await response.json();
                    if (confirm(`Failed to sync via API (${data.message}). Open Google Calendar web interface instead?`)) {
                        openWebIntent(event);
                    }
                }
            } catch (err) {
                console.error("API Sync failed", err);
                openWebIntent(event);
            }
        } else {
            // Web Fallback
            openWebIntent(event);
        }
    };

    const openWebIntent = (event) => {
        const text = encodeURIComponent(event.title);
        const details = encodeURIComponent(event.description);
        const location = encodeURIComponent(event.location);
        const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&details=${details}&location=${location}`;
        window.open(url, '_blank');
    };

    const renderEventCard = (event) => (
        <div
            key={event._id}
            className="group bg-white dark:bg-card-dark border border-gray-100 dark:border-gray-800 rounded-2xl overflow-hidden hover:shadow-xl dark:hover:shadow-black/30 transition-all duration-300 cursor-pointer flex flex-col h-full"
            onClick={() => navigate(`/events/${event._id}`)}
        >
            <div className="relative h-48 overflow-hidden">
                <img
                    alt={event.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    src={event.image || "https://images.unsplash.com/photo-1552664730-d307ca884978"}
                />
                <div className="absolute top-3 left-3 px-2.5 py-1 bg-black/60 backdrop-blur-md rounded-lg text-white text-[10px] font-bold flex items-center gap-1 border border-white/10">
                    <span className="material-icons text-[12px] text-primary">category</span> {event.category}
                </div>
                {event.status === 'Draft' && (
                    <div className="absolute top-3 left-[calc(3rem+var(--badge-width,60px))] ml-2 px-2.5 py-1 bg-yellow-500/90 backdrop-blur-md rounded-lg text-white text-[10px] font-bold border border-white/10">
                        DRAFT
                    </div>
                )}
                {isAdmin && (
                    <div className="absolute top-3 right-3 flex gap-2 z-10">
                        <button
                            onClick={(e) => handleEditClick(e, event)}
                            className="p-2 bg-white/90 text-blue-600 rounded-full hover:bg-blue-600 hover:text-white transition shadow-sm backdrop-blur-sm"
                            title="Edit Event"
                        >
                            <span className="material-icons text-sm">edit</span>
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteEvent(event._id); }}
                            className="p-2 bg-white/90 text-red-500 rounded-full hover:bg-red-500 hover:text-white transition shadow-sm backdrop-blur-sm"
                            title="Delete Event"
                        >
                            <span className="material-icons text-sm">delete</span>
                        </button>
                    </div>
                )}
            </div>
            <div className="p-6 flex flex-col flex-grow">
                <div className="flex justify-between items-start mb-3">
                    <div className="flex flex-col">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                            {new Date(event.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                        <h4 className="text-lg font-bold text-gray-900 dark:text-white group-hover:text-primary transition-colors leading-tight line-clamp-2">
                            {event.title}
                        </h4>
                    </div>
                </div>

                <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 mb-4 leading-relaxed">
                    {event.description}
                </p>

                <div className="mt-auto pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
                    <div className="flex items-center gap-1.5">
                        <span className="material-icons text-sm">schedule</span> {event.time}
                    </div>
                    <div className="flex items-center gap-1.5 max-w-[50%] truncate">
                        <span className="material-icons text-sm">place</span> {event.location}
                    </div>
                </div>
            </div>
        </div>
    );

    const featuredEvent = events.find(e => e.isFeatured) || events[0];

    const isUpcoming = (e) => {
        if (!e.date) return false;
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const end = e.endDate ? new Date(e.endDate) : new Date(e.date);
        return end >= now;
    };

    const standardEvents = events.filter(e => {
        // Search Filter
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            const matchesSearch = (e.title?.toLowerCase().includes(query)) ||
                (e.description?.toLowerCase().includes(query)) ||
                (e.location?.toLowerCase().includes(query)) ||
                (e.organizer?.toLowerCase().includes(query)) ||
                (e.category?.toLowerCase().includes(query)) ||
                (new Date(e.date).toLocaleDateString().toLowerCase().includes(query));
            if (!matchesSearch) return false;
        }

        // Date Filter
        if (filterDate === 'Upcoming' && !isUpcoming(e)) return false;
        if (filterDate === 'Past' && isUpcoming(e)) return false;

        // Featured Event Exclusion (commented out to ensure visibility)
        // if (e._id === featuredEvent?._id && activeFilter === 'all' && !searchQuery) return false;

        if (activeFilter === 'Registered') {
            return e.attendees && Array.isArray(e.attendees) && user?._id && e.attendees.includes(user._id);
        }
        if (activeFilter === 'all') return true;
        return e.category.toLowerCase() === activeFilter.toLowerCase();
    });

    const isAdmin = user?.role === 'admin';

    if (loading) return <div className="p-10 text-center">Loading Events...</div>;

    return (
        <div className="bg-background-light dark:bg-background-dark text-text-light dark:text-text-dark font-display transition-colors duration-200">
            <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-12 gap-8">
                {/* Main Content */}
                <main className="col-span-12 lg:col-span-8 space-y-8">
                    {/* Header */}
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <h1 className="text-3xl font-bold tracking-tight">Events Calendar</h1>
                                <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-primary text-xs font-semibold rounded-full">Community</span>
                            </div>
                            <p className="text-text-muted-light dark:text-text-muted-dark max-w-xl">
                                Discover workshops, hackathons, and community sessions to accelerate your learning.
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            {isAdmin && (
                                <button
                                    onClick={() => {
                                        setNewEvent({
                                            title: '', description: '', category: 'Workshop', date: '', time: '',
                                            location: '', registrationLink: '', image: '', status: 'Draft',
                                            registrationStatus: 'Open', duration: '', organizer: '',
                                            markdownContent: '', capacity: 0, tags: '', requirements: '', agenda: ''
                                        });
                                        setIsEditing(false);
                                        setEditId(null);
                                        setShowCreateModal(true);
                                    }}
                                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-primary hover:bg-primary-dark text-white rounded-lg shadow-lg shadow-blue-500/20 transition-all"
                                >
                                    <span className="material-icons text-base">add</span>
                                    Create Event
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Filters */}
                    {/* Filters & Search */}
                    <div className="flex flex-col gap-4 relative">
                        <div className="flex items-center gap-3">
                            {/* Search Bar */}
                            <div className="relative flex-grow">
                                <span className="material-icons absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">search</span>
                                <input
                                    type="text"
                                    placeholder="Search events..."
                                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary/50 outline-none transition-all"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>

                            {/* Filter Dropdown Toggle */}
                            <div className="relative">
                                <button
                                    onClick={() => setShowFilterMenu(!showFilterMenu)}
                                    className={`p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center ${showFilterMenu ? 'ring-2 ring-primary/50' : ''}`}
                                    title="Filter Events"
                                >
                                    <span className="material-icons-round">filter_list</span>
                                </button>

                                {/* Context Menu */}
                                {showFilterMenu && (
                                    <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 z-50 p-4 animate-fadeIn">
                                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Timeframe</h4>
                                        <select
                                            value={filterDate}
                                            onChange={(e) => setFilterDate(e.target.value)}
                                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-primary/50 outline-none cursor-pointer mb-4"
                                        >
                                            <option value="Upcoming">Upcoming</option>
                                            <option value="Past">Past</option>
                                            <option value="All">All Dates</option>
                                        </select>

                                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Category</h4>
                                        <div className="flex flex-col gap-1">
                                            {['all', 'Registered', 'Workshop', 'Hackathon', 'Podcast', 'Meetup', 'Webinar'].map(filter => (
                                                <button
                                                    key={filter}
                                                    onClick={() => { setActiveFilter(filter); setShowFilterMenu(false); }}
                                                    className={`text-left px-3 py-2 text-sm rounded-lg transition-colors flex justify-between items-center ${activeFilter === filter ? 'bg-primary/10 text-primary font-bold' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                                                >
                                                    <span>{filter === 'all' ? 'All Events' : (filter === 'Registered' ? 'My Registrations' : filter + 's')}</span>
                                                    {activeFilter === filter && <span className="material-icons-round text-sm text-primary">check</span>}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Featured Event */}
                    {featuredEvent && !searchQuery && (activeFilter === 'all' || featuredEvent.category?.toLowerCase() === activeFilter.toLowerCase()) && (
                        <div
                            className="relative w-full h-[400px] rounded-3xl overflow-hidden shadow-2xl group cursor-pointer border border-gray-200 dark:border-gray-800"
                            onClick={() => navigate(`/events/${featuredEvent._id}`)}
                        >
                            <img
                                alt={featuredEvent.title}
                                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                src={featuredEvent.image || "https://images.unsplash.com/photo-1540575467063-178a50c2df87"}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/60 to-transparent flex flex-col justify-end p-8 md:p-12">
                                <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                                    <div className="flex gap-2 mb-3">
                                        <span className="px-2 py-1 bg-primary text-white text-[10px] uppercase font-bold tracking-wider rounded-md shadow-lg">Featured</span>
                                        <span className="px-2 py-1 bg-white/20 backdrop-blur-sm text-white text-[10px] uppercase font-bold tracking-wider rounded-md flex items-center gap-1 border border-white/10">
                                            {featuredEvent.category}
                                        </span>
                                    </div>
                                    <h2 className="text-3xl md:text-5xl font-black text-white mb-3 leading-tight drop-shadow-md">
                                        {featuredEvent.title}
                                    </h2>
                                    <div className="flex flex-wrap items-center gap-6 text-gray-200 text-sm font-medium mb-6">
                                        <div className="flex items-center gap-2">
                                            <span className="material-icons text-primary">calendar_today</span>
                                            {new Date(featuredEvent.date).toLocaleDateString()}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="material-icons text-primary">schedule</span>
                                            {featuredEvent.time}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="material-icons text-primary">place</span>
                                            {featuredEvent.location}
                                        </div>
                                    </div>
                                    <button
                                        className="px-6 py-3 bg-white text-gray-900 font-bold rounded-xl hover:bg-gray-100 transition-colors shadow-lg active:scale-95"
                                    >
                                        View Details
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Events List */}
                    <div className="space-y-10">
                        {standardEvents.length === 0 ? (
                            <div className="text-center py-20 bg-gray-50 dark:bg-gray-800/50 rounded-3xl border border-dashed border-gray-200 dark:border-gray-700">
                                <span className="material-icons text-4xl text-gray-300 mb-2">event_busy</span>
                                <p className="text-gray-500">No other events found in this category.</p>
                            </div>
                        ) : (
                            <>
                                {/* Upcoming Section */}
                                {/* Upcoming / Ongoing Section */}
                                {standardEvents.some(isUpcoming) && (
                                    <div className="space-y-6">
                                        <div className="flex items-center gap-3 pb-2 border-b border-gray-100 dark:border-gray-800">
                                            <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                                {activeFilter === 'Registered' ? 'My Registrations' : 'Upcoming & Ongoing'}
                                            </h3>
                                            <span className="bg-primary/10 text-primary text-xs font-bold px-2.5 py-1 rounded-full">
                                                {standardEvents.filter(isUpcoming).length}
                                            </span>
                                        </div>
                                        <div className="grid md:grid-cols-2 gap-6">
                                            {standardEvents
                                                .filter(isUpcoming)
                                                .sort((a, b) => new Date(a.date) - new Date(b.date))
                                                .map(event => renderEventCard(event))}
                                        </div>
                                    </div>
                                )}

                                {/* Past Section */}
                                {standardEvents.some(e => !isUpcoming(e)) && (
                                    <div className="space-y-6">
                                        <div className="flex items-center gap-3 pb-2 border-b border-gray-100 dark:border-gray-800 mt-8">
                                            <h3 className="text-lg font-bold text-gray-500 dark:text-gray-400 flex items-center gap-2">
                                                Past Events
                                            </h3>
                                            <span className="bg-gray-100 dark:bg-gray-800 text-gray-500 text-xs font-bold px-2.5 py-1 rounded-full">
                                                {standardEvents.filter(e => !isUpcoming(e)).length}
                                            </span>
                                        </div>
                                        <div className="grid md:grid-cols-2 gap-6 opacity-60 grayscale hover:grayscale-0 transition-all duration-300">
                                            {standardEvents
                                                .filter(e => !isUpcoming(e))
                                                .sort((a, b) => new Date(b.date) - new Date(a.date)) // Sort past events descending
                                                .map(event => renderEventCard(event))}
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </main>

                {/* Sidebar */}
                <aside className="col-span-12 lg:col-span-4 space-y-6">
                    {/* Google Calendar Widget */}
                    <GoogleCalendarWidget />

                    {/* Admin Engagement Stats */}
                    {isAdmin && (
                        <div className="bg-card-light dark:bg-card-dark rounded-2xl p-6 border border-gray-100 dark:border-gray-800">
                            <h4 className="text-[10px] uppercase font-bold text-text-muted-light dark:text-text-muted-dark mb-4 tracking-wider">Engagement Stats</h4>
                            <div className="flex items-center gap-8">
                                <div>
                                    <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
                                        {events.reduce((acc, curr) => acc + (curr.stats?.views || 0), 0)}
                                    </div>
                                    <div className="text-[10px] text-text-muted-light dark:text-text-muted-dark">Total Views</div>
                                </div>
                                <div className="h-8 w-px bg-gray-200 dark:bg-gray-700"></div>
                                <div>
                                    <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
                                        {events.reduce((acc, curr) => acc + (curr.stats?.rsvps || 0), 0)}
                                    </div>
                                    <div className="text-[10px] text-text-muted-light dark:text-text-muted-dark">Total RSVPs</div>
                                </div>
                            </div>
                        </div>
                    )}
                </aside>
            </div >

            {/* Create Event Modal */}
            {
                showCreateModal && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                        <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-2xl p-8 max-h-[90vh] overflow-y-auto shadow-2xl">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{isEditing ? 'Edit Event' : 'Create New Event'}</h2>
                                <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                                    <span className="material-icons">close</span>
                                </button>
                            </div>

                            <form onSubmit={handleSaveEvent} className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Event Title</label>
                                    <input
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                        placeholder="e.g. Advanced React Workshop"
                                        value={newEvent.title}
                                        onChange={e => setNewEvent({ ...newEvent, title: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Category</label>
                                        <select
                                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                            value={newEvent.category}
                                            onChange={e => setNewEvent({ ...newEvent, category: e.target.value })}
                                        >
                                            <option value="Workshop">Workshop</option>
                                            <option value="Hackathon">Hackathon</option>
                                            <option value="Podcast">Podcast</option>
                                            <option value="Meetup">Meetup</option>
                                            <option value="Webinar">Webinar</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Organizer</label>
                                        <input
                                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                            placeholder="e.g. Community Team"
                                            value={newEvent.organizer || ''}
                                            onChange={e => setNewEvent({ ...newEvent, organizer: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Start Date</label>
                                        <input
                                            type="date"
                                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                            value={newEvent.date}
                                            onChange={e => setNewEvent({ ...newEvent, date: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">End Date (Optional)</label>
                                        <input
                                            type="date"
                                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                            value={newEvent.endDate}
                                            onChange={e => setNewEvent({ ...newEvent, endDate: e.target.value })}
                                            min={newEvent.date}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Start Time</label>
                                        <input
                                            type="time"
                                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                            value={newEvent.time}
                                            onChange={e => setNewEvent({ ...newEvent, time: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">End Time</label>
                                        <input
                                            type="time"
                                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                            value={newEvent.endTime}
                                            onChange={e => setNewEvent({ ...newEvent, endTime: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Registration Deadline</label>
                                    <input
                                        type="datetime-local"
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                        value={newEvent.registrationDeadline}
                                        onChange={e => setNewEvent({ ...newEvent, registrationDeadline: e.target.value })}
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Status</label>
                                        <select
                                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                            value={newEvent.status || 'Draft'}
                                            onChange={e => setNewEvent({ ...newEvent, status: e.target.value })}
                                        >
                                            <option value="Draft">Draft (Hidden)</option>
                                            <option value="Published">Published (Visible)</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Registration</label>
                                        <select
                                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                            value={newEvent.registrationStatus || 'Open'}
                                            onChange={e => setNewEvent({ ...newEvent, registrationStatus: e.target.value })}
                                        >
                                            <option value="Open">Open</option>
                                            <option value="Ongoing">Ongoing</option>
                                            <option value="Closed">Closed</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Location</label>
                                        <input
                                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                            placeholder="e.g. Online, New York"
                                            value={newEvent.location}
                                            onChange={e => setNewEvent({ ...newEvent, location: e.target.value })}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Duration</label>
                                        <input
                                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                            placeholder="e.g. 2 hours"
                                            value={newEvent.duration || ''}
                                            onChange={e => setNewEvent({ ...newEvent, duration: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Capacity (0 for unlimited)</label>
                                        <input
                                            type="number"
                                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                            placeholder="e.g. 100"
                                            value={newEvent.capacity || 0}
                                            onChange={e => setNewEvent({ ...newEvent, capacity: parseInt(e.target.value) || 0 })}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Tags (comma separated)</label>
                                        <input
                                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                            placeholder="e.g. react, javascript, beginner"
                                            value={newEvent.tags || ''}
                                            onChange={e => setNewEvent({ ...newEvent, tags: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Short Description</label>
                                    <textarea
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none h-20"
                                        placeholder="Brief summary for the card view..."
                                        value={newEvent.description}
                                        onChange={e => setNewEvent({ ...newEvent, description: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Requirements (one per line)</label>
                                        <textarea
                                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none h-32"
                                            placeholder="Laptop&#10;Node.js installed&#10;Basic JS knowledge"
                                            value={newEvent.requirements || ''}
                                            onChange={e => setNewEvent({ ...newEvent, requirements: e.target.value })}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Agenda (Time - Activity)</label>
                                        <textarea
                                            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none h-32"
                                            placeholder="10:00 - Introduction&#10;11:00 - Break&#10;11:15 - Deep Dive"
                                            value={newEvent.agenda || ''}
                                            onChange={e => setNewEvent({ ...newEvent, agenda: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Detailed Content (Markdown)</label>
                                    <textarea
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none h-40 font-mono text-sm"
                                        placeholder="# Event Details&#10;Describe your event here..."
                                        value={newEvent.markdownContent || ''}
                                        onChange={e => setNewEvent({ ...newEvent, markdownContent: e.target.value })}
                                    />
                                    <p className="text-xs text-slate-500">Supports markdown for headers, lists, and links.</p>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Registration Link</label>
                                    <input
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                        placeholder="https://..."
                                        value={newEvent.registrationLink}
                                        onChange={e => setNewEvent({ ...newEvent, registrationLink: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Virtual Meeting Link (Optional)</label>
                                    <input
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                        placeholder="Zoom/Meet Link"
                                        value={newEvent.virtualLink || ''}
                                        onChange={e => setNewEvent({ ...newEvent, virtualLink: e.target.value })}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Image URL</label>
                                    <input
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                        placeholder="https://..."
                                        value={newEvent.image}
                                        onChange={e => setNewEvent({ ...newEvent, image: e.target.value })}
                                    />
                                </div>

                                <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 dark:border-slate-700">
                                    <button type="button" onClick={() => setShowCreateModal(false)} className="px-6 py-2.5 rounded-xl font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">Cancel</button>
                                    <button type="submit" className="px-6 py-2.5 bg-primary hover:bg-primary-dark text-white font-bold rounded-xl shadow-lg shadow-blue-500/20 transition-all">{isEditing ? 'Save Changes' : 'Create Event'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )
            }
        </div >
    );
}
