import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GoogleCalendarWidget from '../components/GoogleCalendarWidget';
import logo from '../assets/Lobbora Logo .svg';


export default function AdminDashboard() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [tasks, setTasks] = useState([]);
    const [newTask, setNewTask] = useState('');
    const [roadmaps, setRoadmaps] = useState([]);
    const [loading, setLoading] = useState(true);
    const [profileData, setProfileData] = useState(null);
    const [recommendedItems, setRecommendedItems] = useState([]);
    const [recPage, setRecPage] = useState(0);
    const ITEMS_PER_PAGE = 3;

    // News Widget Logic
    const [newsSnippet, setNewsSnippet] = useState(null);
    const [widgetLoading, setWidgetLoading] = useState(true);
    const API_KEY = '8db13ebea2905e24e4148812201f051d';
    const API_URL = `https://gnews.io/api/v4/top-headlines?category=technology&country=in&lang=en&apikey=${API_KEY}`;

    const MOCK_WIDGET_NEWS = [

        {
            title: "NVIDIA Reveals Next-Gen Blackwell AI Chips",
            description: "The new architecture promises 30x performance for LLM inference, marking a massive leap for generative AI hardware.",
            source: { name: "NVIDIA News" },
            url: "https://nvidianews.nvidia.com/",
            publishedAt: new Date().toISOString()
        },
        {
            title: "SpaceX Starship: Successful Orbital Test Flight",
            description: "The massive rocket achieved orbit for the first time, paving the way for future lunar and martian missions.",
            source: { name: "SpaceNews" },
            url: "https://www.spacex.com/updates",
            publishedAt: new Date(Date.now() - 1800000).toISOString()
        },
        {
            title: "Android 15 Developer Preview: What's New?",
            description: "Google's latest OS update focuses on battery efficiency, satellite connectivity, and enhanced privacy controls.",
            source: { name: "Android Central" },
            url: "https://android-developers.googleblog.com/",
            publishedAt: new Date(Date.now() - 3600000).toISOString()
        },
        {
            title: "OpenAI releases GPT-5 Developer Preview",
            description: "New capabilities in reasoning and coding. Early access is now open for enterprise tier users.",
            source: { name: "OpenAI Blog" },
            url: "https://openai.com/blog",
            publishedAt: new Date().toISOString()
        },
        {
            title: "The Future of EV Batteries: Solid State Breakthrough",
            description: "Toyota announces plans to mass-produce solid-state batteries with 700-mile range by 2027.",
            source: { name: "The Verge" },
            url: "https://www.theverge.com/transportation",
            publishedAt: new Date(Date.now() - 10800000).toISOString()
        }
    ];

    const fetchNewsWidget = async () => {
        setWidgetLoading(true);
        try {
            const response = await fetch(API_URL);
            if (!response.ok) throw new Error('Widget API Error');
            const data = await response.json();
            if (data.articles && data.articles.length > 0) {
                // Pick a RANDOM article from the live results
                const randomIndex = Math.floor(Math.random() * data.articles.length);
                setNewsSnippet(data.articles[randomIndex]);
            } else {
                throw new Error("No articles");
            }
        } catch (err) {
            // Fallback: Pick a RANDOM article from the mock list
            const randomIndex = Math.floor(Math.random() * MOCK_WIDGET_NEWS.length);
            setNewsSnippet(MOCK_WIDGET_NEWS[randomIndex]);
        } finally {
            setWidgetLoading(false);
        }
    };

    const handleWidgetRefresh = () => {
        fetchNewsWidget();
    };

    useEffect(() => {
        if (user?.username) {
            fetchTasks();
            fetchRoadmaps();
            fetchNewsWidget();
            fetchUserProfile();
            fetchRecommended();
        }
    }, [user]);

    const fetchUserProfile = async () => {
        try {
            const res = await fetch(`http://localhost:5000/api/users/${user.username}`);
            if (res.ok) {
                const data = await res.json();
                setProfileData(data);
            }
        } catch (error) {
            console.error('Error fetching user profile:', error);
        }
    };

    const fetchRoadmaps = async () => {
        try {
            const response = await fetch('http://localhost:5000/api/roadmaps');
            if (!response.ok) throw new Error('Failed to fetch roadmaps');
            const data = await response.json();
            setRoadmaps(data);
        } catch (error) {
            console.error('Error fetching roadmaps:', error);
        }
    };

    const fetchTasks = async () => {
        try {
            const response = await fetch(`http://localhost:5000/api/tasks?username=${user.username}`);
            const data = await response.json();
            setTasks(data);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching tasks:', error);
            setLoading(false);
        }
    };

    const addTask = async (e) => {
        e.preventDefault();
        if (!newTask.trim()) return;

        try {
            const response = await fetch('http://localhost:5000/api/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: newTask,
                    username: user.username
                })
            });

            if (!response.ok) {
                const errData = await response.json();
                console.error("Failed to add task:", errData);
                return;
            }

            const data = await response.json();
            setTasks([data, ...tasks]);
            setNewTask('');
        } catch (error) {
            console.error('Error adding task:', error);
        }
    };

    const toggleTask = async (taskId, currentStatus) => {
        try {
            // Optimistic update
            const updatedTasks = tasks.map(t =>
                t._id === taskId ? { ...t, completed: !currentStatus } : t
            );
            setTasks(updatedTasks);

            await fetch(`http://localhost:5000/api/tasks/${taskId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    isCompleted: !currentStatus,
                    username: user.username
                })
            });
        } catch (error) {
            console.error('Error updating task:', error);
            fetchTasks(); // Revert on error
        }
    };

    const deleteTask = async (taskId) => {
        try {
            const updatedTasks = tasks.filter(t => t._id !== taskId);
            setTasks(updatedTasks);

            await fetch(`http://localhost:5000/api/tasks/${taskId}?username=${user.username}`, {
                method: 'DELETE'
            });
        } catch (error) {
            console.error('Error deleting task:', error);
            fetchTasks();
        }
    };

    const fetchRecommended = async () => {
        try {
            const [rmRes, evRes] = await Promise.all([
                fetch('http://localhost:5000/api/roadmaps'),
                fetch('http://localhost:5000/api/events')
            ]);

            let items = [];

            if (rmRes.ok) {
                const roadmapsData = await rmRes.json();
                items.push(...roadmapsData.map(r => ({
                    ...r,
                    type: 'Course',
                    route: `/roadmaps/${r._id}`,
                    category: (r.isLaunch === true) ? (r.category || 'Track') : 'Upcoming'
                })));
            }

            if (evRes.ok) {
                const eventsData = await evRes.json();
                const upcoming = eventsData.filter(e => new Date(e.date) > new Date());
                items.push(...upcoming.map(e => ({ ...e, type: 'Event', route: `/events/${e._id}`, category: 'Event' })));
            }

            if (items.length > 0) {
                setRecommendedItems(items.sort(() => 0.5 - Math.random()).slice(0, 9));
            }
        } catch (e) {
            console.error("Failed to fetch recommendations", e);
        }
    };

    const handleNextRec = () => {
        if ((recPage + 1) * ITEMS_PER_PAGE < recommendedItems.length) {
            setRecPage(p => p + 1);
        }
    };

    const handlePrevRec = () => {
        if (recPage > 0) setRecPage(p => p - 1);
    };

    return (
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <span className="relative flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-500"></span>
                        </span>
                        <span className="text-xs font-bold text-indigo-500 tracking-wider uppercase">System Admin</span>
                    </div>
                    <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">Admin Console</h1>
                </div>
                <div className="text-slate-500 dark:text-slate-400 font-mono text-sm tracking-wide">
                    {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase()}
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">

                {/* Left Column - Main Admin Views */}
                <div className="lg:col-span-8 flex flex-col gap-6 lg:gap-8">

                    {/* Welcome Section */}
                    <div className="bg-card-light dark:bg-card-dark rounded-3xl p-8 shadow-card border border-slate-100 dark:border-slate-700 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-indigo-50/50 to-transparent dark:from-indigo-900/10 pointer-events-none"></div>
                        <div className="relative z-10 flex items-center justify-between">
                            <div>
                                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Good Morning, {user?.name || 'Admin'}.</h2>
                                <p className="text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                                    You have {tasks.filter(t => !t.completed).length} pending tasks today.
                                </p>
                            </div>
                            <div className="hidden md:block pr-4">
                                <img
                                    src={profileData?.profile?.avatar || user?.profile?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'Admin')}&background=6366f1&color=fff&size=200`}
                                    alt="Profile"
                                    className="w-24 h-24 rounded-full border-4 border-white dark:border-gray-800 shadow-md object-cover"
                                    onError={(e) => e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'Admin')}&background=6366f1&color=fff&size=200`}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Tasks and Roadmaps Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
                        {/* Todo List Manager */}
                        <div className="bg-card-light dark:bg-card-dark rounded-3xl p-6 shadow-card border border-slate-100 dark:border-slate-700 flex flex-col h-[500px]">
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-2">
                                    <span className="material-icons-outlined text-indigo-500">assignment</span>
                                    <h3 className="font-bold text-slate-900 dark:text-white">My Tasks</h3>
                                </div>
                                <span className="text-xs font-semibold text-slate-400">
                                    {tasks.filter(t => !t.completed).length} REMAINING
                                </span>
                            </div>

                            {/* Add Task Input */}
                            <form onSubmit={addTask} className="mb-4">
                                <div className="relative">
                                    <input
                                        type="text"
                                        value={newTask}
                                        onChange={(e) => setNewTask(e.target.value)}
                                        placeholder="Add a new task..."
                                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm rounded-xl pl-4 pr-10 py-3 focus:ring-2 focus:ring-indigo-500 outline-none"
                                    />

                                    <button
                                        type="submit"
                                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-indigo-500 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                                    >
                                        <span className="material-icons-outlined text-lg">add</span>
                                    </button>
                                </div>
                            </form>

                            {/* Task List */}
                            <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                                {loading ? (
                                    <div className="text-center text-slate-400 py-8">Loading tasks...</div>
                                ) : tasks.length === 0 ? (
                                    <div className="text-center text-slate-400 py-8 flex flex-col items-center">
                                        <span className="material-icons-outlined text-3xl mb-2 opacity-50">task_alt</span>
                                        <p className="text-sm">No tasks yet. Add one above!</p>
                                    </div>
                                ) : (
                                    tasks.map(task => (
                                        <div
                                            key={task._id}
                                            className={`group flex items-center gap-3 p-3 rounded-xl border transition-all ${task.completed
                                                ? 'bg-slate-50/50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-700 opacity-75'
                                                : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-slate-600 shadow-sm'
                                                }`}
                                        >
                                            <button
                                                onClick={() => toggleTask(task._id, task.completed)}
                                                className={`w-5 h-5 rounded border flex items-center justify-center transition-colors shrink-0 ${task.completed
                                                    ? 'bg-indigo-500 border-indigo-500 text-white'
                                                    : 'border-slate-300 dark:border-slate-600 text-transparent hover:border-indigo-500'
                                                    }`}
                                            >
                                                <span className="material-icons-outlined text-xs">check</span>
                                            </button>

                                            <span className={`flex-1 text-sm font-medium truncate ${task.completed
                                                ? 'text-slate-400 line-through decoration-slate-400'
                                                : 'text-slate-900 dark:text-white'
                                                }`}>
                                                {task.text}
                                            </span>

                                            <button
                                                onClick={() => deleteTask(task._id)}
                                                className="text-slate-400 hover:text-red-500 transition-colors p-1"
                                                title="Delete task"
                                            >
                                                <span className="material-icons-outlined text-lg">close</span>
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* All Roadmaps (Available Only) */}
                        <div className="bg-card-light dark:bg-card-dark rounded-3xl p-6 shadow-card border border-slate-100 dark:border-slate-700 flex flex-col h-[500px]">
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-2">
                                    <span className="material-icons-outlined text-indigo-500">map</span>
                                    <h3 className="font-bold text-slate-900 dark:text-white">All Roadmaps</h3>
                                </div>
                                <a className="text-xs font-bold text-indigo-500 hover:text-indigo-600 cursor-pointer" onClick={() => navigate('/roadmaps')}>MANAGE</a>
                            </div>
                            <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                                {loading ? (
                                    <div className="text-center text-slate-400 py-8">Loading roadmaps...</div>
                                ) : roadmaps.length === 0 ? (
                                    <div className="text-center text-slate-400 py-8 flex flex-col items-center">
                                        <span className="material-icons-outlined text-3xl mb-2 opacity-50">map</span>
                                        <p className="text-sm">No roadmaps found.</p>
                                    </div>
                                ) : (
                                    roadmaps.map(roadmap => (
                                        <div key={roadmap._id} className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700 hover:shadow-md transition-shadow">
                                            <h4 className="text-sm font-bold text-slate-900 dark:text-white">{roadmap.title}</h4>
                                            <p className="text-[11px] text-slate-500 font-medium mt-1">
                                                {roadmap.modules?.length || 0} Modules • 0 Students Active
                                            </p>
                                            <div className="mt-3 flex items-center gap-2">
                                                {roadmap.isLaunch ? (
                                                    <span className="text-[10px] text-green-500 bg-green-500/10 px-2 py-0.5 rounded inline-block font-bold flex items-center gap-1 w-fit">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block"></span>
                                                        LIVE
                                                    </span>
                                                ) : (
                                                    <span className="text-[10px] text-red-500 bg-red-500/10 px-2 py-0.5 rounded inline-block font-bold flex items-center gap-1 w-fit">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 inline-block"></span>
                                                        DRAFT
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Recommended For You */}
                    <div className="bg-transparent">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex flex-col">
                                <h3 className="font-bold text-lg text-slate-900 dark:text-white">Recommended For You</h3>
                                <p className="text-xs text-slate-500">Insights & Resources for Administrators</p>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={handlePrevRec}
                                    disabled={recPage === 0}
                                    className={`w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center transition-colors ${recPage === 0 ? 'text-slate-300 cursor-not-allowed' : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                                >
                                    <span className="material-icons-outlined text-sm">chevron_left</span>
                                </button>
                                <button
                                    onClick={handleNextRec}
                                    disabled={(recPage + 1) * ITEMS_PER_PAGE >= recommendedItems.length}
                                    className={`w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center transition-colors ${(recPage + 1) * ITEMS_PER_PAGE >= recommendedItems.length ? 'text-slate-300 cursor-not-allowed' : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                                >
                                    <span className="material-icons-outlined text-sm">chevron_right</span>
                                </button>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {recommendedItems.length > 0 ? (
                                recommendedItems.slice(recPage * ITEMS_PER_PAGE, (recPage + 1) * ITEMS_PER_PAGE).map((item, index) => (
                                    <div
                                        key={item._id || index}
                                        className="group relative aspect-video rounded-2xl overflow-hidden cursor-pointer shadow-sm border border-slate-100 dark:border-slate-700/50 bg-white dark:bg-card-dark flex flex-col hover:shadow-md transition-shadow"
                                        onClick={() => navigate(item.route)}
                                    >
                                        <div className="relative h-32 overflow-hidden">
                                            <img
                                                alt={item.title}
                                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                src={item.image || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3"}
                                            />
                                            {item.type === 'Event' && (
                                                <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-0.5 rounded">
                                                    EVENT
                                                </div>
                                            )}
                                        </div>
                                        <div className="p-4 flex-1 flex flex-col">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${item.category === 'Upcoming'
                                                    ? 'bg-yellow-100 text-yellow-600 dark:bg-yellow-500/10 dark:text-yellow-300 border border-yellow-200 dark:border-yellow-500/20'
                                                    : item.type === 'Event'
                                                        ? 'bg-purple-100 text-purple-600 dark:bg-purple-500/10 dark:text-purple-300'
                                                        : 'bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300'
                                                    }`}>
                                                    {item.category || (item.type === 'Event' ? 'Workshop' : 'Track')}
                                                </span>
                                            </div>
                                            <h4 className="font-bold text-slate-900 dark:text-white text-sm mb-1 line-clamp-1">{item.title}</h4>
                                            <div className="mt-auto flex items-center gap-2 text-[10px] text-slate-500">
                                                <span className="material-icons-outlined text-[12px]">
                                                    {item.type === 'Event' ? 'event' : 'library_books'}
                                                </span>
                                                {item.type === 'Event' ? new Date(item.date).toLocaleDateString() : `${item.modules?.length || 0} Modules`}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="col-span-3 text-center py-8 text-slate-400">
                                    No recommendations available right now.
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div className="lg:col-span-4 flex flex-col gap-6 lg:gap-8">
                    {/* Google Calendar Widget - Admin's Events */}
                    <GoogleCalendarWidget />

                    {/* Daily Tech News */}
                    <div className="bg-card-light dark:bg-card-dark rounded-3xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <span className="material-icons-outlined text-indigo-500">auto_awesome</span>
                                <h3 className="font-bold text-slate-900 dark:text-white">Daily Tech News</h3>
                            </div>
                            <button
                                onClick={handleWidgetRefresh}
                                className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-500 transition-all"
                                title="Refresh News"
                            >
                                <span className={`material-icons-outlined text-sm ${widgetLoading ? 'animate-spin' : ''}`}>refresh</span>
                            </button>
                        </div>

                        {widgetLoading ? (
                            <div className="flex items-center justify-center py-8">
                                <img src={logo} alt="Loading..." className="h-16 w-16 animate-pulse" />
                            </div>
                        ) : newsSnippet ? (
                            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 transition-all hover:bg-slate-100 dark:hover:bg-slate-800">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="w-5 h-5 bg-black rounded-full flex items-center justify-center text-white text-[10px] font-bold">
                                        {newsSnippet.source.name.charAt(0)}
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                                        {newsSnippet.source.name} • {new Date(newsSnippet.publishedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                                <h4 className="font-bold text-slate-900 dark:text-white text-sm leading-tight mb-2 line-clamp-2"> {newsSnippet.title}</h4>
                                <p className="text-xs text-slate-500 mb-4 line-clamp-3">{newsSnippet.description}</p>
                                <div className="flex items-center justify-between">
                                    <div className="flex -space-x-2">
                                        <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-600 border border-white dark:border-slate-800"></div>
                                        <div className="w-6 h-6 rounded-full bg-slate-300 dark:bg-slate-500 border border-white dark:border-slate-800 flex items-center justify-center text-[8px] font-bold text-slate-600">+</div>
                                    </div>
                                    <a
                                        href={newsSnippet.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900 hover:bg-indigo-100 dark:hover:bg-indigo-800 text-indigo-500 text-xs font-bold rounded-lg transition-colors flex items-center gap-1"
                                    >
                                        Read Now
                                        <span className="material-icons-outlined text-[10px]">north_east</span>
                                    </a>
                                </div>
                            </div>
                        ) : null}

                        <div className="mt-4 text-center">
                            <a href="/daily-tech-feed" className="text-[10px] text-slate-400 dark:text-slate-500 hover:text-indigo-500 transition-colors flex items-center justify-center gap-1">
                                View Full Feed <span className="material-icons-outlined text-[10px]">arrow_forward</span>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
