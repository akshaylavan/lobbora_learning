import { useNavigate, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function EventDetails() {
    const navigate = useNavigate();
    const { id } = useParams();
    const { user } = useAuth();
    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showConfirmReg, setShowConfirmReg] = useState(false);
    const [showCopyMessage, setShowCopyMessage] = useState(false);

    // Edit Modal State
    const [showEditModal, setShowEditModal] = useState(false);
    const [editEventData, setEditEventData] = useState({
        title: '',
        date: '',
        time: '',
        location: '',
        category: 'Workshop',
        description: '',
        registrationLink: '',
        image: '',
        status: 'Draft',
        registrationStatus: 'Open',
        capacity: 0,
        tags: '',
        requirements: '',
        agenda: '',
        duration: '',
        organizer: '',
        markdownContent: '',
        virtualLink: '',
        endTime: '',
        endDate: '',
        registrationDeadline: ''
    });

    useEffect(() => {
        const fetchEvent = async () => {
            try {
                const query = user?.username ? `?username=${user.username}` : '';
                const res = await fetch(`http://localhost:5000/api/events/${id}${query}`);
                if (res.ok) {
                    const data = await res.json();
                    setEvent(data);
                }
            } catch (err) {
                console.error("Failed to fetch event", err);
            } finally {
                setLoading(false);
            }
        };
        fetchEvent();
    }, [id, user?.username]);

    const isAdmin = user?.role === 'admin';

    const handleUpdateStatus = async (newStatus) => {
        try {
            const res = await fetch(`http://localhost:5000/api/events/${event._id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user?.username, status: newStatus })
            });
            if (res.ok) {
                setEvent({ ...event, status: newStatus });
            }
        } catch (err) { console.error(err); }
    };

    const handleUpdateRegistration = async (newStatus) => {
        try {
            const res = await fetch(`http://localhost:5000/api/events/${event._id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user?.username, registrationStatus: newStatus })
            });
            if (res.ok) {
                setEvent({ ...event, registrationStatus: newStatus });
            }
        } catch (err) { console.error(err); }
    };

    const handleDelete = async () => {
        if (!window.confirm("Are you sure you want to delete this event?")) return;
        try {
            await fetch(`http://localhost:5000/api/events/${event._id}`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user?.username })
            });
            navigate('/events');
        } catch (err) { console.error(err); }
    };


    const isRegistered = event?.attendees?.includes(user?._id);

    const handleRegisterClick = () => {
        if (event?.registrationLink) {
            window.open(event.registrationLink, '_blank');
            if (user) setShowConfirmReg(true);
        }
    };

    const confirmRegistration = async () => {
        try {
            const res = await fetch(`http://localhost:5000/api/events/${event._id}/rsvp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user?.username })
            });
            if (res.ok) {
                setEvent(prev => ({
                    ...prev,
                    attendees: [...(prev.attendees || []), user._id],
                    stats: { ...prev.stats, rsvps: (prev.stats?.rsvps || 0) + 1 }
                }));
                setShowConfirmReg(false);
            }
        } catch (e) { console.error(e); }
    };

    // Kept for compatibility if used elsewhere, but simply calls new logic
    const handleRegister = () => handleRegisterClick();

    const handleAddToCalendar = async () => {
        const text = encodeURIComponent(event.title);
        const details = encodeURIComponent(event.description);
        const location = encodeURIComponent(event.location || 'Online');

        // Format dates for Google Calendar (YYYYMMDDTHHMMSSZ format)
        const eventDate = new Date(event.date);
        const [hours, minutes] = event.time.split(':');
        eventDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);

        // Calculate end time (add 2 hours if duration not specified)
        const endDate = new Date(eventDate);
        if (event.duration) {
            const durationMatch = event.duration.match(/(\d+)/);
            const durationHours = durationMatch ? parseInt(durationMatch[1]) : 2;
            endDate.setHours(endDate.getHours() + durationHours);
        } else {
            endDate.setHours(endDate.getHours() + 2);
        }

        // Format to Google Calendar format
        const formatGoogleDate = (date) => {
            return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
        };

        const startTime = formatGoogleDate(eventDate);
        const endTime = formatGoogleDate(endDate);

        const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${startTime}/${endTime}&details=${details}&location=${location}`;

        // Track that user added to calendar
        if (user) {
            try {
                await fetch(`http://localhost:5000/api/events/${event._id}/calendar-add`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: user.username })
                });

                // Show success notification
                const notification = document.createElement('div');
                notification.className = 'fixed top-24 right-6 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-[200] animate-fade-in flex items-center gap-2';
                notification.innerHTML = '<span class="material-icons">check_circle</span><span>Added to your calendar!</span>';
                document.body.appendChild(notification);
                setTimeout(() => notification.remove(), 3000);
            } catch (e) { console.error('Failed to track calendar add:', e); }
        }

        window.open(url, '_blank');
    };

    // ---- Edit Functionality ----
    const handleEditClick = () => {
        setEditEventData({
            title: event.title,
            date: event.date ? new Date(event.date).toISOString().split('T')[0] : '',
            time: event.time || '',
            location: event.location || '',
            category: event.category || 'Workshop',
            description: event.description || '',
            registrationLink: event.registrationLink || '',
            image: event.image || '',
            status: event.status || 'Draft',
            registrationStatus: event.registrationStatus || 'Open',
            capacity: event.capacity || 0,
            tags: event.tags ? event.tags.join(', ') : '',
            requirements: event.requirements ? event.requirements.join('\n') : '',
            agenda: event.agenda ? event.agenda.map(item => ((item.time || '') + ' - ' + (item.activity || ''))).join('\n') : '',
            duration: event.duration || '',
            organizer: event.organizer || '',
            markdownContent: event.markdownContent || '',
            virtualLink: event.virtualLink || '',
            endTime: event.endTime || '',
            endDate: event.endDate ? new Date(event.endDate).toISOString().split('T')[0] : '',
            registrationDeadline: event.registrationDeadline ? new Date(event.registrationDeadline).toISOString().slice(0, 16) : ''
        });
        setShowEditModal(true);
    };

    const handleSaveEdit = async (e) => {
        e.preventDefault();
        try {
            // Parse array fields
            const payload = {
                ...editEventData,
                username: user?.username,
                tags: editEventData.tags.split(',').map(t => t.trim()).filter(Boolean),
                requirements: editEventData.requirements.split('\n').map(r => r.trim()).filter(Boolean),
                agenda: editEventData.agenda.split('\n').map(line => {
                    let time, activity;
                    if (line.includes('-')) {
                        const [t, ...rest] = line.split('-');
                        time = t;
                        activity = rest.join('-');
                    } else if (line.includes(': ')) {
                        const parts = line.split(' ');
                        time = parts[0];
                        activity = parts.slice(1).join(' ');
                    } else {
                        const parts = line.split(' ');
                        time = parts[0];
                        activity = parts.slice(1).join(' ');
                    }
                    return { time: time?.trim(), activity: activity?.trim() };
                }).filter(a => a.time && a.activity)
            };

            const res = await fetch(`http://localhost:5000/api/events/${event._id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                const updatedEvent = await res.json();
                setEvent(updatedEvent);
                setShowEditModal(false);
                console.log("Event updated successfully!");
            } else {
                console.error("Failed to update event");
            }
        } catch (error) {
            console.error("Error updating event:", error);
            console.error("Error updating event");
        }
    };
    // ----------------------------

    const handleShare = () => {
        const url = window.location.href;
        navigator.clipboard.writeText(url);
        setShowCopyMessage(true);
        setTimeout(() => setShowCopyMessage(false), 3000);
    };

    // Simple Markdown Renderer


    if (loading) return <div className="flex h-screen items-center justify-center text-slate-500">Loading Event Details...</div>;

    if (!event) {
        return (
            <div className="flex h-screen items-center justify-center flex-col gap-4">
                <p className="text-xl font-bold text-slate-700 dark:text-slate-300">Event not found</p>
                <button
                    onClick={() => navigate('/events')}
                    className="text-primary hover:underline"
                >
                    Back to Events
                </button>
            </div>
        );
    }

    // Status Logic
    const now = new Date();
    const regDeadline = event.registrationDeadline ? new Date(event.registrationDeadline) : null;
    const isRegDeadlinePassed = regDeadline && now > regDeadline;

    let eventEndDate = null;
    if (event.endDate) {
        eventEndDate = new Date(event.endDate);
        if (event.endTime) {
            const [h, m] = event.endTime.split(':');
            eventEndDate.setHours(h, m, 0, 0);
        } else {
            eventEndDate.setHours(23, 59, 59, 999);
        }
    } else if (event.date) {
        if (event.endTime) {
            eventEndDate = new Date(`${new Date(event.date).toISOString().split('T')[0]}T${event.endTime}`);
        } else {
            const d = new Date(event.date);
            d.setHours(23, 59, 59, 999);
            eventEndDate = d;
        }
    }
    const isEventEnded = eventEndDate && now > eventEndDate;

    return (
        <div className="min-h-screen bg-background-light dark:bg-background-dark text-text-light dark:text-text-dark font-display pb-20 relative">

            {/* Confirmation Modal */}
            {showConfirmReg && (
                <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-fade-in border border-slate-100 dark:border-slate-700">
                        <h3 className="text-lg font-bold mb-2 text-gray-900 dark:text-white">Did you register successfully?</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                            We opened the registration link in a new tab. Did you complete the registration process there?
                        </p>
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setShowConfirmReg(false)}
                                className="px-4 py-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-sm font-medium"
                            >
                                No, later
                            </button>
                            <button
                                onClick={confirmRegistration}
                                className="px-4 py-2 bg-primary text-white font-bold rounded-lg hover:bg-primary-dark transition-colors text-sm shadow-md"
                            >
                                Yes, I Registered
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* Admin Control Bar */}
            {isAdmin && (
                <div className="bg-slate-900 text-white p-4 sticky top-0 z-50 shadow-lg">
                    <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <span className="font-bold text-orange-400 flex items-center gap-2">
                                <span className="material-icons text-sm">admin_panel_settings</span> Admin Controls
                            </span>
                            <div className="h-6 w-px bg-slate-700"></div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-400">Status:</span>
                                <select
                                    value={event.status}
                                    onChange={(e) => handleUpdateStatus(e.target.value)}
                                    className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500"
                                >
                                    <option value="Draft">Draft (Hidden)</option>
                                    <option value="Published">Published (Visible)</option>
                                </select>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-400">Registration:</span>
                                <select
                                    value={event.registrationStatus}
                                    onChange={(e) => handleUpdateRegistration(e.target.value)}
                                    className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500"
                                >
                                    <option value="Open">Open</option>
                                    <option value="Ongoing">Ongoing</option>
                                    <option value="Closed">Closed</option>
                                </select>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="text-xs text-slate-400">
                                <span className="font-bold text-white">{event.stats?.views || 0}</span> Views
                                <span className="mx-2">•</span>
                                <span className="font-bold text-white">{event.stats?.rsvps || 0}</span> Registered
                            </div>
                            <button onClick={handleEditClick} className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm transition-colors flex items-center gap-1">
                                <span className="material-icons text-sm">edit</span> Edit
                            </button>
                            <button onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm transition-colors flex items-center gap-1">
                                <span className="material-icons text-sm">delete</span> Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Hero Image */}
            <div className="relative h-[40vh] w-full overflow-hidden">
                <img
                    src={event.image || "https://images.unsplash.com/photo-1540575467063-178a50c2df87"}
                    alt={event.title}
                    className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background-light dark:from-background-dark to-transparent opacity-90"></div>

                <div className="absolute bottom-0 left-0 w-full p-6 md:p-12 max-w-7xl mx-auto">
                    <button
                        onClick={() => navigate('/events')}
                        className="mb-6 flex items-center gap-2 text-sm text-slate-300 hover:text-white transition-colors w-fit bg-black/20 backdrop-blur-sm px-3 py-1 rounded-full"
                    >
                        <span className="material-icons text-sm">arrow_back</span>
                        Back to Events
                    </button>

                    <div className="flex items-center gap-3 mb-4">
                        <span className="px-3 py-1 bg-primary text-white text-xs font-bold uppercase tracking-wider rounded-md shadow-lg">
                            {event.category}
                        </span>
                        {event.status === 'Draft' && <span className="px-3 py-1 bg-yellow-500 text-white text-xs font-bold uppercase tracking-wider rounded-md shadow-lg">Draft Mode</span>}
                        {event.duration && (
                            <span className="px-3 py-1 bg-white/10 backdrop-blur-md text-white border border-white/20 text-xs font-bold uppercase tracking-wider rounded-md">
                                {event.duration}
                            </span>
                        )}
                        {event.tags && event.tags.map(tag => (
                            <span key={tag} className="px-2 py-1 bg-white/10 backdrop-blur-md text-slate-200 border border-white/10 text-[10px] font-bold uppercase tracking-wider rounded-md">
                                #{tag}
                            </span>
                        ))}
                    </div>

                    <h1 className="text-4xl md:text-6xl font-black text-white mb-4 leading-tight drop-shadow-lg max-w-4xl">
                        {event.title}
                    </h1>

                    <div className="flex flex-wrap gap-6 text-slate-200">
                        <div className="flex items-center gap-2">
                            <div className="p-2 bg-white/10 rounded-lg">
                                <span className="material-icons-outlined text-xl">event</span>
                            </div>
                            <div>
                                <p className="text-xs uppercase text-slate-400 font-bold">Date</p>
                                <p className="font-semibold">
                                    {new Date(event.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                                    {event.endDate && event.endDate !== event.date && ` - ${new Date(event.endDate).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}`}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="p-2 bg-white/10 rounded-lg">
                                <span className="material-icons-outlined text-xl">schedule</span>
                            </div>
                            <div>
                                <p className="text-xs uppercase text-slate-400 font-bold">Time</p>
                                <p className="font-semibold">{event.time}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="p-2 bg-white/10 rounded-lg">
                                <span className="material-icons-outlined text-xl">place</span>
                            </div>
                            <div>
                                <p className="text-xs uppercase text-slate-400 font-bold">Location</p>
                                <p className="font-semibold">{event.location}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="p-2 bg-white/10 rounded-lg">
                                <span className="material-icons text-xl">people</span>
                            </div>
                            <div>
                                <p className="text-xs uppercase text-slate-400 font-bold">Capacity</p>
                                <p className="font-semibold">
                                    {event.stats?.rsvps || 0}
                                    {event.capacity ? ` / ${event.capacity}` : ' Registered'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-12 gap-12 mt-8">
                {/* Main Content */}
                <div className="md:col-span-8 space-y-8">
                    {/* Description */}
                    <div className="bg-card-light dark:bg-card-dark rounded-3xl p-8 border border-slate-100 dark:border-slate-800 shadow-sm">
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                            <span className="material-icons text-primary rounded-full bg-primary/10 p-1">info</span>
                            About Event
                        </h3>
                        <div className="prose dark:prose-invert max-w-none text-slate-600 dark:text-slate-300">
                            {event.markdownContent ? (
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                    {event.markdownContent}
                                </ReactMarkdown>
                            ) : (
                                <p className="whitespace-pre-wrap leading-relaxed">{event.description}</p>
                            )}
                        </div>
                    </div>

                    {/* Agenda / Schedule if available */}
                    {event.agenda && event.agenda.length > 0 && (
                        <div className="bg-card-light dark:bg-card-dark rounded-3xl p-8 border border-slate-100 dark:border-slate-800 shadow-sm">
                            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                                <span className="material-icons text-primary rounded-full bg-primary/10 p-1">list_alt</span>
                                Agenda
                            </h3>
                            <div className="space-y-6 relative before:absolute before:left-[5rem] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-700">
                                {event.agenda.map((item, idx) => (
                                    <div key={idx} className="relative pl-28">
                                        <div className="absolute left-0 top-1 w-16 text-xs font-bold text-slate-400 text-right">{item.time}</div>
                                        <div className="absolute left-[4.85rem] top-1.5 w-2.5 h-2.5 rounded-full bg-primary border-4 border-white dark:border-gray-800 ring-1 ring-slate-200 dark:ring-slate-700 z-10"></div>
                                        <h4 className="font-bold text-slate-900 dark:text-white leading-tight">{item.activity}</h4>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Sidebar */}
                <div className="md:col-span-4 space-y-6">
                    {/* Action Card */}
                    {/* Action Card */}
                    <div className="bg-white dark:bg-card-dark rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-lg sticky top-24">
                        {isEventEnded ? (
                            isRegistered ? (
                                <div className="p-6 bg-green-50 dark:bg-green-900/30 rounded-xl text-center border border-green-100 dark:border-green-800">
                                    <span className="material-icons text-4xl text-green-500 mb-2">check_circle</span>
                                    <h4 className="font-bold text-green-700 dark:text-green-400 mb-1">Completed Successfully</h4>
                                    <p className="text-sm text-green-600/80">You attended this event.</p>
                                </div>
                            ) : (
                                <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-center border border-slate-100 dark:border-slate-700">
                                    <span className="material-icons text-4xl text-slate-400 mb-2">event_available</span>
                                    <h4 className="font-bold text-slate-700 dark:text-slate-200 mb-1">Event Ended</h4>
                                    <p className="text-sm text-slate-500">This event has concluded.</p>
                                </div>
                            )
                        ) : (event.registrationStatus === 'Open' && !isRegDeadlinePassed) || isAdmin ? (
                            <div className="space-y-4">
                                <button
                                    onClick={handleRegister}
                                    disabled={event.registrationStatus !== 'Open' && !isAdmin}
                                    className={`w-full py-4 font-bold rounded-xl shadow-lg transition-all active:scale-95 text-lg ${event.registrationStatus === 'Open' ? 'bg-primary hover:bg-primary-dark text-white shadow-blue-500/25' : 'bg-gray-400 cursor-not-allowed text-gray-200'}`}
                                >
                                    {event.registrationStatus === 'Open' ? 'RSVP / Register Now' : 'Registration Closed'}
                                </button>
                                <button
                                    onClick={handleAddToCalendar}
                                    className="w-full py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                                >
                                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z" />
                                    </svg>
                                    Add to Google Calendar
                                </button>
                                <div className="flex gap-3">
                                    <button
                                        onClick={handleShare}
                                        className="flex-1 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-semibold rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-2"
                                    >
                                        <span className="material-icons text-sm">share</span>
                                        Share
                                    </button>
                                </div>
                                {showCopyMessage && (
                                    <p className="text-xs text-green-600 dark:text-green-400 text-center font-bold animate-pulse">
                                        Event link copied successfully!
                                    </p>
                                )}
                            </div>
                        ) : (
                            <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-center border border-slate-100 dark:border-slate-700">
                                <span className="material-icons text-4xl text-slate-400 mb-2">
                                    {event.registrationStatus === 'Ongoing' ? 'timelapse' : 'event_busy'}
                                </span>
                                <h4 className="font-bold text-slate-700 dark:text-slate-200 mb-1">
                                    {event.registrationStatus === 'Ongoing' ? 'Event in Progress' : 'Registration Closed'}
                                </h4>
                                <p className="text-sm text-slate-500">
                                    {isRegDeadlinePassed ? 'The registration deadline has passed.' : (event.registrationStatus === 'Ongoing' ? 'This event is currently happening.' : 'Sorry, registration for this event has ended.')}
                                </p>
                            </div>
                        )}

                        <hr className="my-6 border-slate-100 dark:border-slate-700" />

                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-slate-500 font-medium">Organizer</span>
                                <span className="text-sm font-bold text-slate-900 dark:text-white">{event.organizer || 'Community'}</span>
                            </div>
                            {event.virtualLink && (
                                <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-900/50">
                                    <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 font-semibold text-sm mb-1">
                                        <span className="material-icons text-sm">videocam</span>
                                        Virtual Event
                                    </div>
                                    <p className="text-xs text-blue-600/80 dark:text-blue-400/80 break-all">
                                        Link available after registration or click Register to join.
                                    </p>
                                </div>
                            )}
                            {event.requirements && event.requirements.length > 0 && (
                                <div>
                                    <span className="text-sm text-slate-500 font-medium block mb-2">Requirements</span>
                                    <ul className="text-sm text-slate-600 dark:text-slate-300 space-y-1 list-disc pl-4">
                                        {event.requirements.map((req, i) => <li key={i}>{req}</li>)}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Edit Modal - Duplicated from EventsCalendar for consistency */}
            {showEditModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4 backdrop-blur-sm">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-2xl p-8 max-h-[90vh] overflow-y-auto shadow-2xl">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Edit Event</h2>
                            <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                                <span className="material-icons">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleSaveEdit} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Event Title</label>
                                <input
                                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                    value={editEventData.title}
                                    onChange={e => setEditEventData({ ...editEventData, title: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Category</label>
                                    <select
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                        value={editEventData.category}
                                        onChange={e => setEditEventData({ ...editEventData, category: e.target.value })}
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
                                        value={editEventData.organizer || ''}
                                        onChange={e => setEditEventData({ ...editEventData, organizer: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Start Date</label>
                                    <input
                                        type="date"
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                        value={editEventData.date}
                                        onChange={e => setEditEventData({ ...editEventData, date: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">End Date (Optional)</label>
                                    <input
                                        type="date"
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                        value={editEventData.endDate}
                                        onChange={e => setEditEventData({ ...editEventData, endDate: e.target.value })}
                                        min={editEventData.date}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Start Time</label>
                                    <input
                                        type="time"
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                        value={editEventData.time}
                                        onChange={e => setEditEventData({ ...editEventData, time: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">End Time</label>
                                    <input
                                        type="time"
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                        value={editEventData.endTime}
                                        onChange={e => setEditEventData({ ...editEventData, endTime: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Registration Deadline</label>
                                    <input
                                        type="datetime-local"
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                        value={editEventData.registrationDeadline}
                                        onChange={e => setEditEventData({ ...editEventData, registrationDeadline: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Duration</label>
                                    <input
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                        value={editEventData.duration || ''}
                                        onChange={e => setEditEventData({ ...editEventData, duration: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Location</label>
                                    <input
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                        value={editEventData.location}
                                        onChange={e => setEditEventData({ ...editEventData, location: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Capacity</label>
                                    <input
                                        type="number"
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                        value={editEventData.capacity || 0}
                                        onChange={e => setEditEventData({ ...editEventData, capacity: parseInt(e.target.value) || 0 })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Tags</label>
                                    <input
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                        value={editEventData.tags || ''}
                                        onChange={e => setEditEventData({ ...editEventData, tags: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Description</label>
                                <textarea
                                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none h-20"
                                    value={editEventData.description}
                                    onChange={e => setEditEventData({ ...editEventData, description: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Requirements (one per line)</label>
                                    <textarea
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none h-32"
                                        value={editEventData.requirements || ''}
                                        onChange={e => setEditEventData({ ...editEventData, requirements: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Agenda (Time - Activity)</label>
                                    <textarea
                                        className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none h-32"
                                        value={editEventData.agenda || ''}
                                        onChange={e => setEditEventData({ ...editEventData, agenda: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Markdown Content</label>
                                <textarea
                                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none h-40 font-mono text-sm"
                                    value={editEventData.markdownContent || ''}
                                    onChange={e => setEditEventData({ ...editEventData, markdownContent: e.target.value })}
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Registration Link</label>
                                <input
                                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-primary/50 outline-none"
                                    value={editEventData.registrationLink}
                                    onChange={e => setEditEventData({ ...editEventData, registrationLink: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowEditModal(false)}
                                    className="px-6 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2 rounded-xl bg-primary hover:bg-primary-dark text-white font-bold shadow-lg shadow-primary/30 transition-all transform hover:scale-[1.02]"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div >
    );
}
