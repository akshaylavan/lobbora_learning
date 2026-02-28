import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GoogleCalendarWidget from '../components/GoogleCalendarWidget';
import logo from '../assets/Lobbora Logo .svg';


export default function CommandCenterDashboard() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [todos, setTodos] = useState([]);
    const [newTodo, setNewTodo] = useState('');
    const [enrolledRoadmaps, setEnrolledRoadmaps] = useState([]);
    const [userData, setUserData] = useState(null);
    const [showAllRoadmaps, setShowAllRoadmaps] = useState(false);
    const [recommendedItems, setRecommendedItems] = useState([]);
    const [recPage, setRecPage] = useState(0);
    const ITEMS_PER_PAGE = 3;

    // News Widget Logic
    const [newsSnippet, setNewsSnippet] = useState(null);
    const [widgetLoading, setWidgetLoading] = useState(true);
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 60000); // Update every minute
        return () => clearInterval(timer);
    }, []);

    const API_KEY = '8db13ebea2905e24e4148812201f051d';
    const API_URL = `https://gnews.io/api/v4/top-headlines?category=technology&country=in&lang=en&apikey=${API_KEY}`;

    const handleNextRec = () => {
        if ((recPage + 1) * ITEMS_PER_PAGE < recommendedItems.length) {
            setRecPage(p => p + 1);
        }
    };

    const handlePrevRec = () => {
        if (recPage > 0) setRecPage(p => p - 1);
    };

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
        // Force Mock Data to avoid 401 errors from expired/invalid API key
        setTimeout(() => {
            const randomIndex = Math.floor(Math.random() * MOCK_WIDGET_NEWS.length);
            setNewsSnippet(MOCK_WIDGET_NEWS[randomIndex]);
            setWidgetLoading(false);
        }, 500);

        /* 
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
        */
    };

    useEffect(() => {
        fetchNewsWidget();
    }, []);

    const handleWidgetRefresh = () => {
        fetchNewsWidget();
    };

    useEffect(() => {
        if (user?.username) {
            fetchTodos();
            fetchProfile();
            fetchLeaderboard();
        }
    }, [user?.username]);

    // ... (rest of the file until the widget render) ...



    const [leaderboardData, setLeaderboardData] = useState([]);

    const fetchLeaderboard = async () => {
        try {
            const res = await fetch(`http://localhost:5000/api/user/leaderboard/top`);
            if (res.ok) {
                const data = await res.json();
                setLeaderboardData(data);
            }
        } catch (err) {
            console.error("Failed to fetch leaderboard", err);
        }
    };

    const fetchProfile = async () => {
        try {
            const res = await fetch(`http://localhost:5000/api/user?username=${user.username}`);
            if (res.ok) {
                const data = await res.json();
                setUserData(data);
                if (data.enrollments) {
                    setEnrolledRoadmaps(data.enrollments);
                }
            }
        } catch (err) {
            console.error("Failed to fetch profile", err);
        }
    };

    // ... todos fetch ...

    // Helper for time format
    const formatTime = (minutes) => {
        const h = Math.floor(minutes / 60);
        const m = minutes % 60;
        return `${h}h ${m}m`;
    };

    // ... handlers ...

    const fetchTodos = async () => {
        try {
            const res = await fetch(`http://localhost:5000/api/tasks?username=${user.username}`);
            if (res.ok) {
                const data = await res.json();
                setTodos(data);
            }
        } catch (err) {
            console.error("Failed to fetch todos", err);
        }
    };

    const handleAddTodo = async () => {
        if (!newTodo.trim()) return;
        try {
            const res = await fetch('http://localhost:5000/api/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user.username, title: newTodo })
            });
            if (res.ok) {
                const newTask = await res.json();
                // If backend returns just the new task, we prepend it. 
                // Wait, backend returns the new task object.
                // However, our fetchTodos sorts by date desc. 
                // Let's just refresh or prepend.
                setTodos([newTask, ...todos]);
                setNewTodo('');
            }
        } catch (err) {
            console.error("Failed to add todo", err);
        }
    };

    const handleToggleTodo = async (id, currentStatus) => {
        try {
            const res = await fetch(`http://localhost:5000/api/tasks/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user.username, isCompleted: !currentStatus })
            });
            if (res.ok) {
                setTodos(todos.map(t => t._id === id ? { ...t, completed: !currentStatus } : t));
            }
        } catch (err) {
            console.error("Failed to toggle todo", err);
        }
    };

    const handleDeleteTodo = async (id) => {
        try {
            const res = await fetch(`http://localhost:5000/api/tasks/${id}?username=${user.username}`, {
                method: 'DELETE'
            });
            if (res.ok) {
                setTodos(todos.filter(t => t._id !== id));
            }
        } catch (err) {
            console.error("Failed to delete todo", err);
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
                const roadmaps = await rmRes.json();
                const enrolledIds = enrolledRoadmaps.map(e => e.roadmap?._id) || [];
                // Filter out enrolled roadmaps
                // Filter out enrolled roadmaps
                const available = roadmaps.filter(r => !enrolledIds.includes(r._id));

                // Debug log for isLaunch values
                available.forEach(r => console.log(`Roadmap: ${r.title}, isLaunch: ${r.isLaunch}, type: ${typeof r.isLaunch}`));

                items.push(...available.map(r => ({
                    ...r,
                    type: 'Course',
                    route: `/roadmaps/${r._id}`,
                    category: (r.isLaunch === true) ? (r.category || 'Track') : 'Upcoming'
                })));
            }

            if (evRes.ok) {
                const events = await evRes.json();
                // Filter upcoming events
                const upcoming = events.filter(e => new Date(e.date) > new Date());
                items.push(...upcoming.map(e => ({ ...e, type: 'Event', route: `/events/${e._id}`, category: 'Event' })));
            }

            console.log('Total items:', items.length);
            // Shuffle and pick 9
            if (items.length > 0) {
                setRecommendedItems(items.sort(() => 0.5 - Math.random()).slice(0, 9));
            }
        } catch (e) {
            console.error("Failed to fetch recommendations", e);
        }
    };

    useEffect(() => {
        if (user) fetchRecommended();
    }, [user, enrolledRoadmaps]);

    return (
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <span className="relative flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                        </span>
                        <span className="text-xs font-bold text-primary tracking-wider uppercase">System Optimal</span>
                    </div>
                    <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">Command Center</h1>
                </div>
                <div className="text-slate-500 dark:text-slate-400 font-mono text-xs md:text-sm tracking-wide bg-slate-100 dark:bg-slate-800/50 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/50 backdrop-blur-sm self-start md:self-auto mt-2 md:mt-0">
                    {currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase()} • {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
                {/* Left Column */}
                <div className="lg:col-span-8 flex flex-col gap-6 lg:gap-8">
                    {/* Welcome Card */}
                    <div className="bg-card-light dark:bg-card-dark rounded-3xl p-6 md:p-8 shadow-card border border-slate-100 dark:border-slate-700 flex flex-col lg:flex-row gap-8 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-indigo-50/50 to-transparent dark:from-indigo-900/10 pointer-events-none"></div>
                        <div className="flex-1 z-10 flex flex-col justify-between">
                            <div>
                                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-3">Good Morning, {user?.name || 'Student'}.</h2>
                                <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-8 max-w-md flex flex-col gap-1">
                                    <span>
                                        You have <strong className="text-primary">{todos.filter(t => !t.completed).length} pending tasks</strong> on your plate right now.
                                    </span>
                                    <span>
                                        {userData?.dailyLearning?.minutesToday > 0
                                            ? "Your focus is building up today. Keep the momentum going!"
                                            : "Ready to jump in? Let's start making progress today!"}
                                    </span>
                                </p>
                            </div>
                            <div className="grid grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-700 pt-6">
                                <div>
                                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Focus Time</p>
                                    <div className="flex items-center gap-1">
                                        <span className="text-2xl font-bold text-slate-900 dark:text-white">
                                            {formatTime(userData?.dailyLearning?.minutesToday || 0)}
                                        </span>
                                        <span className="material-icons-outlined text-green-500 text-sm">arrow_upward</span>
                                    </div>
                                </div>
                                {user?.role !== 'admin' && (
                                    <div>
                                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Streak</p>
                                        <div className="flex items-end gap-1">
                                            <span className="text-2xl font-bold text-slate-900 dark:text-white">
                                                {userData?.streak && typeof userData.streak === 'object' ? (userData.streak.current || 0) : (userData?.streak || 0)}
                                            </span>
                                            <span className="text-sm font-medium text-slate-500 mb-1">days</span>
                                        </div>
                                    </div>
                                )}
                                <div>
                                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Points</p>
                                    <div className="flex items-end gap-1">
                                        <span className="text-2xl font-bold text-slate-900 dark:text-white">{userData?.xp || 0}</span>
                                        <span className="text-sm font-bold text-primary mb-1">XP</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* CONTINUE LEARNING CARD - Dynamic with Fallback */}
                        <div className="lg:w-[400px] z-10">
                            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-lg border border-slate-100 dark:border-slate-700 h-full flex flex-col">
                                {userData?.lastPlayed?.lessonId ? (
                                    <>
                                        <div className="flex items-center justify-between mb-4">
                                            <span className="px-2.5 py-1 rounded bg-indigo-50 dark:bg-indigo-900/30 text-primary text-[10px] font-bold uppercase tracking-wide border border-indigo-100 dark:border-indigo-800">
                                                Resume Learning
                                            </span>
                                            <span className="text-slate-400 text-xs">{new Date(userData.lastPlayed.timestamp).toLocaleDateString()}</span>
                                        </div>
                                        <div className="flex items-start gap-4 mb-5">
                                            <div className="w-16 h-16 rounded-lg bg-slate-900 overflow-hidden shrink-0">
                                                <img
                                                    alt="Module Thumbnail"
                                                    className="w-full h-full object-cover opacity-80"
                                                    src={userData.lastPlayed.thumbnail || "https://lh3.googleusercontent.com/aida-public/AB6AXuDpmZO2_G8Z8uqDdNAKjhiI7gUd0TfZsoohlocwJ-9Tm1Xiqa1CDjDklnHcIfnTYWKgz5bmzKrBZd9GIcKuGM57FQVwzGDlAwocoAwDU9Ek1bVJClUI6AlMfidW8KYSPpW6DC6DxXEnzZQFUdPM1qaqXRU_yk_Dg4IBNBSvf1R0GMvtTcvRXCoVZLxGuvD1DVz-6UF_yGvLha2kkEZcP32-TP5ngPE4Rmd8tDHymBjbfNarQN5HSuzB1d17rBwIdkJow41Iw8X494s"}
                                                />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-slate-900 dark:text-white leading-tight mb-1 line-clamp-2">{userData.lastPlayed.lessonTitle}</h3>
                                                <p className="text-xs text-slate-500 font-medium">{userData.lastPlayed.moduleTitle}</p>
                                            </div>
                                        </div>
                                        <div className="mt-auto">
                                            <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-700 rounded-full mb-2 overflow-hidden">
                                                <div className="h-full bg-primary w-2/3 rounded-full" style={{ width: `${userData.lastPlayed.progress || 0}%` }}></div>
                                            </div>
                                            <div className="flex justify-between items-center text-[10px] text-slate-400 mb-4">
                                                <span>Progress: {userData.lastPlayed.progress || 0}%</span>
                                                <span className="uppercase tracking-wide">Continue</span>
                                            </div>
                                            <a
                                                href={`/lessons/${userData.lastPlayed.moduleId}/${userData.lastPlayed.lessonId}`}
                                                className="w-full py-2.5 bg-primary hover:bg-primary-dark text-white text-sm font-bold rounded-lg shadow-sm shadow-indigo-200 dark:shadow-none flex items-center justify-center gap-2 transition-all"
                                            >
                                                <span className="material-icons-outlined text-lg">play_arrow</span>
                                                RESUME LESSON
                                            </a>
                                        </div>
                                    </>
                                ) : (enrolledRoadmaps.length > 0 ? (
                                    // Fallback: Show first active enrollment
                                    (() => {
                                        const enrollment = enrolledRoadmaps[0];
                                        const progress = enrollment.progressPercentage || 0;
                                        // Find first incomplete module
                                        const currentModule = enrollment.moduleProgress?.find(m => m.status !== 'completed' && m.status !== 'locked') || enrollment.moduleProgress?.[0];
                                        const moduleId = currentModule?.module?._id || currentModule?.module;
                                        const targetLink = moduleId ? `/modules/${moduleId}` : `/roadmaps/${enrollment.roadmap?._id || enrollment.roadmap}`;

                                        return (
                                            <>
                                                <div className="flex items-center justify-between mb-4">
                                                    <span className="px-2.5 py-1 rounded bg-indigo-50 dark:bg-indigo-900/30 text-primary text-[10px] font-bold uppercase tracking-wide border border-indigo-100 dark:border-indigo-800">
                                                        Active Track
                                                    </span>
                                                </div>
                                                <div className="flex flex-col items-center justify-center h-full text-center pb-4">
                                                    <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-400 mb-3">
                                                        <span className="material-icons-outlined">school</span>
                                                    </div>
                                                    <h4 className="font-bold text-slate-900 dark:text-white leading-tight mb-1">{enrollment.roadmap?.title || "Your Roadmap"}</h4>
                                                    <p className="text-xs text-slate-500 mb-4">Pick up where you left off!</p>

                                                    <div className="w-full mb-4">
                                                        <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                                                            <span>Course Progress</span>
                                                            <span>{progress}%</span>
                                                        </div>
                                                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                                            <div className="h-full bg-primary" style={{ width: `${progress}%` }}></div>
                                                        </div>
                                                    </div>

                                                    <a href={targetLink} className="w-full py-2.5 bg-primary hover:bg-primary-dark text-white text-sm font-bold rounded-lg shadow-sm flex items-center justify-center gap-2 transition-all">
                                                        <span className="material-icons-outlined text-lg">play_arrow</span>
                                                        CONTINUE MODULE
                                                    </a>
                                                </div>
                                            </>
                                        );
                                    })()
                                ) : (
                                    <div className="flex flex-col items-center justify-center h-full text-center">
                                        <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-400 mb-3">
                                            <span className="material-icons-outlined">school</span>
                                        </div>
                                        <h4 className="font-bold text-slate-900 dark:text-white">Start Learning</h4>
                                        <p className="text-xs text-slate-500 mt-1 mb-4">Enroll in a roadmap to start tracking your stats.</p>
                                        <a href="/roadmaps" className="text-primary text-xs font-bold hover:underline">Browse Roadmaps</a>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Tasks and Roadmaps Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
                        {/* Pending Tasks */}
                        <div className="bg-card-light dark:bg-card-dark rounded-3xl p-6 shadow-card border border-slate-100 dark:border-slate-700 flex flex-col">
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-2">
                                    <span className="material-icons-outlined text-primary">check_circle</span>
                                    <h3 className="font-bold text-slate-900 dark:text-white">Pending Tasks</h3>
                                </div>
                                <span className="text-xs font-semibold text-slate-400">{todos.filter(t => !t.completed).length} REMAINING</span>
                            </div>

                            {/* Add Task Input */}
                            <div className="mb-4 flex gap-2">
                                <input
                                    type="text"
                                    placeholder="Add a new task..."
                                    className="flex-1 px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/50"
                                    value={newTodo}
                                    onChange={(e) => setNewTodo(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddTodo()}
                                />
                                <button
                                    onClick={handleAddTodo}
                                    className="px-3 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
                                >
                                    <span className="material-icons-outlined text-sm">add</span>
                                </button>
                            </div>

                            <div className="flex-1 space-y-3 max-h-[300px] overflow-y-auto pr-2">
                                {todos.length === 0 ? (
                                    <div className="text-center py-8 text-slate-400 text-sm">
                                        No tasks yet. Add one above!
                                    </div>
                                ) : (
                                    todos.map(todo => (
                                        <div key={todo._id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                                            <input
                                                className="mt-1 w-5 h-5 rounded border-slate-300 text-primary focus:ring-primary dark:border-slate-600 dark:bg-slate-800 cursor-pointer"
                                                type="checkbox"
                                                checked={todo.completed}
                                                onChange={() => handleToggleTodo(todo._id, todo.completed)}
                                            />
                                            <span className={`flex-1 text-sm font-medium transition-all ${todo.completed ? 'text-slate-400 line-through' : 'text-slate-700 dark:text-slate-300'}`}>
                                                {todo.text}
                                            </span>
                                            <button
                                                onClick={() => handleDeleteTodo(todo._id)}
                                                className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 transition-all"
                                            >
                                                <span className="material-icons-outlined text-lg">delete</span>
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-700 text-xs text-slate-400 text-center">
                                {todos.filter(t => t.completed).length > 0 ? `Completed ${todos.filter(t => t.completed).length} tasks so far. Keep it up!` : 'Start checking off items!'}
                            </div>
                        </div>

                        {/* Active Roadmaps */}
                        <div className="bg-card-light dark:bg-card-dark rounded-3xl p-6 shadow-card border border-slate-100 dark:border-slate-700 flex flex-col">
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-2">
                                    <span className="material-icons-outlined text-primary">map</span>
                                    <h3 className="font-bold text-slate-900 dark:text-white">Active Roadmaps</h3>
                                </div>
                                <a
                                    href="/roadmaps"
                                    className="text-xs font-bold text-primary hover:text-primary-dark transition-colors flex items-center gap-1"
                                >
                                    VIEW ALL
                                    <span className="material-icons-outlined text-[10px]">arrow_forward</span>
                                </a>
                            </div>
                            <div className="flex-1 space-y-6">
                                {enrolledRoadmaps.length > 0 ? (
                                    (showAllRoadmaps ? enrolledRoadmaps : enrolledRoadmaps.slice(0, 3)).map((enrollment, index) => {
                                        const roadmap = enrollment.roadmap;
                                        if (!roadmap) return null;

                                        const progress = enrollment.progressPercentage || 0; // Use populated percent
                                        const totalModules = enrollment.totalModules || 20;
                                        const completedModules = enrollment.moduleProgress?.filter(m => m.status === 'completed').length || 0;

                                        return (
                                            <div key={index}>
                                                <div className="flex justify-between items-end mb-2">
                                                    <div>
                                                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">{roadmap.title}</h4>
                                                        <p className="text-[11px] text-slate-500 font-medium">{completedModules}/{totalModules} Modules</p>
                                                    </div>
                                                    <span className={`text-sm font-bold ${progress > 80 ? 'text-green-500' : 'text-primary'}`}>{progress}%</span>
                                                </div>
                                                <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full ${progress > 80 ? 'bg-green-500' : 'bg-primary'}`}
                                                        style={{ width: `${progress}%` }}
                                                    ></div>
                                                </div>
                                                <div className="mt-1 flex justify-between">
                                                    <span className="text-[10px] text-slate-400 capitalize">{enrollment.pack ? 'Specialized Track' : 'Standard Path'}</span>
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-8 text-center bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                                        <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center text-primary mb-3">
                                            <span className="material-icons-outlined">add_road</span>
                                        </div>
                                        <h4 className="font-bold text-slate-900 dark:text-white mb-1">No Active Learning Paths</h4>
                                        <p className="text-xs text-slate-500 mb-4 max-w-[200px]">Start your journey by enrolling in a comprehensive roadmap.</p>
                                        <a
                                            href="/roadmaps"
                                            className="px-4 py-2 bg-primary hover:bg-primary-dark text-white text-sm font-bold rounded-xl shadow-lg shadow-primary/20 transition-all flex items-center gap-2"
                                        >
                                            Explore Roadmaps
                                            <span className="material-icons-outlined text-sm">arrow_forward</span>
                                        </a>
                                    </div>
                                )}
                            </div>
                            {enrolledRoadmaps.length > 0 && (
                                <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-700 text-xs text-slate-400 text-center">
                                    Focus on '{enrolledRoadmaps[0]?.roadmap?.title}' to meet weekly goals.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Recommended Section */}
                    <div className="bg-transparent">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex flex-col">
                                <h3 className="font-bold text-lg text-slate-900 dark:text-white">Recommended For You</h3>
                                <p className="text-xs text-slate-500">Based on your learning activity</p>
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
                                            <h4 className="font-bold text-slate-900 dark:text-white text-sm leading-snug line-clamp-2 mb-auto">{item.title}</h4>

                                            <div className="mt-3 pt-3 border-t border-slate-50 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400">
                                                {item.type === 'Event' ? (
                                                    <div className="flex items-center gap-1">
                                                        <span className="material-icons-outlined text-[12px]">calendar_today</span>
                                                        {new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} • {item.time}
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-1">
                                                        <span className="material-icons-outlined text-[12px]">library_books</span>
                                                        {item.modules?.length || 0} Modules
                                                    </div>
                                                )}
                                                <span className="material-icons-outlined text-[14px] group-hover:translate-x-1 transition-transform text-slate-300 group-hover:text-primary">arrow_forward</span>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="col-span-3 text-slate-500 text-center py-8">
                                    No recommendations available at the moment.
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div className="lg:col-span-4 flex flex-col gap-6 lg:gap-8">
                    {/* Google Calendar Widget with Upcoming Events */}
                    <GoogleCalendarWidget />

                    {/* Leaderboard */}
                    <div className="bg-card-light dark:bg-card-dark rounded-3xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-2">
                                <span className="material-icons-outlined text-primary">leaderboard</span>
                                <h3 className="font-bold text-slate-900 dark:text-white">Leaderboard</h3>
                            </div>
                            <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] font-bold uppercase rounded">Top 5%</span>
                        </div>
                        <div className="space-y-4">
                            {leaderboardData && leaderboardData.length > 0 ? (
                                leaderboardData.map((lbUser, index) => {
                                    const isCurrentUser = lbUser.username === user?.username;
                                    const rankNumber = String(index + 1).padStart(2, '0');
                                    let rankColorClass = "text-slate-400";
                                    let bgAvatarClass = "bg-slate-100";

                                    if (index === 0) {
                                        rankColorClass = "text-yellow-500";
                                        bgAvatarClass = "bg-yellow-100";
                                    } else if (index === 1) {
                                        rankColorClass = "text-gray-400";
                                        bgAvatarClass = "bg-gray-100";
                                    } else if (index === 2) {
                                        rankColorClass = "text-orange-400";
                                        bgAvatarClass = "bg-orange-100";
                                    }

                                    return (
                                        <div key={lbUser._id} className={`flex items-center justify-between ${isCurrentUser ? "bg-indigo-50 dark:bg-indigo-900/30 p-2 -mx-2 rounded-lg border border-indigo-100 dark:border-indigo-800" : ""}`}>
                                            <div className="flex items-center gap-3">
                                                <span className={`font-mono text-sm font-bold ${isCurrentUser ? "text-primary" : rankColorClass} w-4`}>{rankNumber}</span>
                                                {lbUser.profile?.avatar ? (
                                                    <img className={`w-8 h-8 rounded-full ${bgAvatarClass}`} src={lbUser.profile.avatar} alt={lbUser.name} />
                                                ) : (
                                                    <div className={`w-8 h-8 rounded-full ${isCurrentUser ? 'bg-primary text-white' : bgAvatarClass + ' text-slate-500'} flex items-center justify-center text-xs font-bold uppercase`}>
                                                        {lbUser.name?.charAt(0) || lbUser.username.charAt(0)}
                                                    </div>
                                                )}
                                                <span className={`text-sm font-semibold ${isCurrentUser ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                                                    {isCurrentUser ? 'You' : (lbUser.name || lbUser.username)}
                                                </span>
                                            </div>
                                            <span className={`text-xs font-mono font-bold ${isCurrentUser ? 'text-primary' : 'text-slate-900 dark:text-white'}`}>
                                                {lbUser.xp || 0} XP
                                            </span>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="text-sm text-center text-slate-400 py-4">No data available</div>
                            )}
                        </div>
                    </div>

                    {/* Daily Tech News Widget */}
                    <div className="bg-card-light dark:bg-card-dark rounded-3xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <span className="material-icons-outlined text-primary">auto_awesome</span>
                                <h3 className="font-bold text-slate-900 dark:text-white">Daily Tech News</h3>
                            </div>
                            <button
                                onClick={handleWidgetRefresh}
                                className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-primary transition-all"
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
                                <h4 className="font-bold text-slate-900 dark:text-white text-sm leading-tight mb-2 line-clamp-2">
                                    {newsSnippet.title}
                                </h4>
                                <p className="text-xs text-slate-500 mb-4 line-clamp-2">
                                    {newsSnippet.description}
                                </p>
                                <div className="flex items-center justify-between">
                                    <div className="flex -space-x-2">
                                        <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-600 border border-white dark:border-slate-800"></div>
                                        <div className="w-6 h-6 rounded-full bg-slate-300 dark:bg-slate-500 border border-white dark:border-slate-800 flex items-center justify-center text-[8px] font-bold text-slate-600">+</div>
                                    </div>
                                    <a
                                        href={newsSnippet.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900 hover:bg-indigo-100 dark:hover:bg-indigo-800 text-primary text-xs font-bold rounded-lg transition-colors flex items-center gap-1"
                                    >
                                        Read Now
                                        <span className="material-icons-outlined text-[10px]">north_east</span>
                                    </a>
                                </div>
                            </div>
                        ) : null}

                        <div className="mt-4 text-center">
                            <a href="/daily-tech-feed" className="text-[10px] text-slate-400 dark:text-slate-500 hover:text-primary transition-colors flex items-center justify-center gap-1">
                                View Full Feed <span className="material-icons-outlined text-[10px]">arrow_forward</span>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
