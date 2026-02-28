import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/Lobbora Logo .svg';


export default function RoadmapsManagement() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [roadmaps, setRoadmaps] = useState([]);
    const [modules, setModules] = useState([]); // Store modules
    const [viewMode, setViewMode] = useState('roadmaps'); // 'roadmaps' | 'modules'
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // New State for Student View
    const [searchQuery, setSearchQuery] = useState('');
    const [userEnrollments, setUserEnrollments] = useState([]);

    useEffect(() => {
        const fetchRoadmaps = async () => {
            try {
                const response = await fetch('http://localhost:5000/api/roadmaps');
                if (!response.ok) throw new Error('Failed to fetch roadmaps');
                const data = await response.json();
                setRoadmaps(data);
                if (user?.role === 'admin') setLoading(false);
            } catch (err) {
                console.error("Error fetching roadmaps:", err);
                setError(err.message);
                setLoading(false);
            }
        };

        const fetchModules = async () => {
            try {
                const response = await fetch('http://localhost:5000/api/modules');
                if (!response.ok) throw new Error('Failed to fetch modules');
                const data = await response.json();
                setModules(data);
                setLoading(false);
            } catch (err) {
                console.error("Error fetching modules:", err);
                setLoading(false);
            }
        };

        const fetchEnrollments = async () => {
            if (!user?.username) return;
            try {
                // Fetch User Details
                const response = await fetch(`http://localhost:5000/api/user?username=${user.username}`);
                if (response.ok) {
                    const data = await response.json();
                    setUserEnrollments(data.enrollments || []);
                }

            } catch (err) {
                console.error("Error fetching enrollments/quiz:", err);
            } finally {
                setLoading(false);
            }
        };

        setLoading(true);
        if (viewMode === 'roadmaps') {
            // Parallel fetch for students
            const promises = [fetchRoadmaps()];
            if (user?.role !== 'admin') {
                promises.push(fetchEnrollments());
            }
            Promise.all(promises);
        } else {
            fetchModules();
        }
    }, [viewMode, user?.username, user?.role]);

    const handleDelete = async (e, id) => {
        e.stopPropagation(); // Prevent navigation
        if (!window.confirm("Are you sure you want to delete this roadmap?")) return;

        try {
            const response = await fetch(`http://localhost:5000/api/roadmaps/${id}`, {
                method: 'DELETE'
            });
            if (response.ok) {
                setRoadmaps(roadmaps.filter(r => r._id !== id));
            } else {
                console.error("Failed to delete roadmap");
            }
        } catch (err) {
            console.error("Error deleting roadmap:", err);
        }
    };

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [editingModule, setEditingModule] = useState(null); // The module currently being edited
    const [editingRoadmap, setEditingRoadmap] = useState(null); // The roadmap currently being edited
    const [newRoadmapData, setNewRoadmapData] = useState({ title: '', description: '', id: '' });

    const handleSaveRoadmapUpdate = async (e) => {
        e.preventDefault();
        if (!editingRoadmap) return;

        try {
            // Prepare payload: extract IDs from modules if they are populated objects
            const payload = {
                ...editingRoadmap,
                modules: editingRoadmap.modules.map(m => m._id || m)
            };

            const response = await fetch(`http://localhost:5000/api/roadmaps/${editingRoadmap._id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                const updated = await response.json();
                setRoadmaps(roadmaps.map(r => r._id === updated._id ? updated : r));
                setEditingRoadmap(null);
            } else {
                console.error("Failed to update roadmap");
            }
        } catch (err) {
            console.error("Error updating roadmap:", err);
        }
    };

    const handleSaveUpdate = async (e) => {
        e.preventDefault();
        if (!editingModule) return;

        try {
            const response = await fetch(`http://localhost:5000/api/modules/${editingModule._id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(editingModule)
            });

            if (response.ok) {
                const updated = await response.json();
                setModules(modules.map(m => m._id === updated._id ? updated : m));
                setEditingModule(null); // Close modal
            } else {
                console.error("Failed to update module");
            }
        } catch (err) {
            console.error("Error updating module:", err);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        const isModule = viewMode === 'modules';
        const endpoint = isModule ? 'http://localhost:5000/api/modules' : 'http://localhost:5000/api/roadmaps';

        // Validation
        if (isModule && !newRoadmapData.id) {
            console.error("Module ID is required");
            return;
            return;
        }

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newRoadmapData)
            });

            if (response.ok) {
                const data = await response.json();
                if (isModule) {
                    setModules([...modules, data]);
                } else {
                    setRoadmaps([...roadmaps, data]);
                }
                setShowCreateModal(false);
                setNewRoadmapData({ title: '', description: '', id: '' });
            } else {
                const err = await response.json();
                console.error(`Failed to create: ${err.message}`);
            }
        } catch (err) {
            console.error("Error creating item:", err);
        }
    };

    const handleDeleteModule = async (e, id) => {
        e.stopPropagation();
        if (!window.confirm("Delete this module?")) return;
        try {
            const response = await fetch(`http://localhost:5000/api/modules/${id}`, { method: 'DELETE' });
            if (response.ok) setModules(modules.filter(m => m._id !== id));
        } catch (err) { console.error(err); }
    };

    const handleToggleLaunch = async (e, id, currentStatus) => {
        e.stopPropagation();
        try {
            // Optimistic update
            setRoadmaps(roadmaps.map(r => r._id === id ? { ...r, isLaunch: !currentStatus } : r));

            const response = await fetch(`http://localhost:5000/api/roadmaps/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isLaunch: !currentStatus })
            });

            if (!response.ok) {
                // Revert on failure
                setRoadmaps(roadmaps.map(r => r._id === id ? { ...r, isLaunch: currentStatus } : r));
                console.error("Failed to update status");
            }
        } catch (err) {
            console.error("Error toggling launch:", err);
            // Revert on error
            setRoadmaps(roadmaps.map(r => r._id === id ? { ...r, isLaunch: currentStatus } : r));
        }
    };

    if (loading) {
        return (
            <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex justify-center items-center">
                <img src={logo} alt="Loading..." className="h-16 w-16 animate-pulse" />
            </main>
        );
    }

    if (error) {
        return (
            <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
                <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-4 rounded-xl">
                    Error loading roadmaps: {error}
                </div>
            </main>
        );
    }

    return (
        <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
            {/* STUDENT VIEW */}
            {user?.role !== 'admin' ? (
                <div className="space-y-12">
                    {/* Search & Header */}
                    <div className="flex flex-col md:flex-row justify-between items-end gap-6">
                        <div>
                            <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Learning Library</h1>
                            <p className="text-slate-600 dark:text-slate-400">Discover and track your roadmap progress.</p>
                        </div>
                        <div className="relative w-full md:w-96">
                            <span className="material-icons-round absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">search</span>
                            <input
                                type="text"
                                placeholder="Search roadmaps..."
                                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-primary outline-none transition-all"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* SECTION 1: Continue Learning */}
                    {userEnrollments.length > 0 && !searchQuery && (
                        <section>
                            <div className="flex items-center gap-2 mb-6">
                                <span className="material-icons-round text-primary">play_circle</span>
                                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Continue Learning</h2>
                            </div>
                            <div className="space-y-4">
                                {userEnrollments.map((enrollment) => {
                                    const r = enrollment.roadmap;
                                    if (!r) return null;
                                    const progress = enrollment.progressPercentage || 0;
                                    const circumference = 2 * Math.PI * 18; // r=18
                                    const strokeDashoffset = circumference - (progress / 100) * circumference;

                                    return (
                                        <div
                                            key={r._id}
                                            onClick={() => navigate(`/roadmaps/${r._id}`)}
                                            className="group relative flex flex-col sm:flex-row items-center bg-white dark:bg-slate-800 rounded-2xl p-4 gap-6 border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-lg cursor-pointer transition-all duration-300"
                                        >
                                            {/* Icon / Thumbnail */}
                                            <div className="w-full sm:w-24 h-24 shrink-0 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                                                <span className="material-icons-round text-3xl text-white">map</span>
                                            </div>

                                            {/* Content */}
                                            <div className="flex-1 w-full text-center sm:text-left">
                                                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1 group-hover:text-primary transition-colors">{r.title}</h3>
                                                <p className="text-sm text-slate-500 mb-2 line-clamp-1">{r.description}</p>
                                                <div className="flex items-center justify-center sm:justify-start gap-4 text-xs font-medium text-slate-500">
                                                    <span className="flex items-center gap-1">
                                                        <span className="material-icons-round text-sm">check_circle</span>
                                                        {enrollment.completedLessons || 0} / {enrollment.totalLessons || 0} Lessons
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Circular Progress */}
                                            <div className="shrink-0 flex items-center gap-4 border-t sm:border-t-0 sm:border-l border-slate-100 dark:border-slate-700 pt-4 sm:pt-0 sm:pl-6 mt-4 sm:mt-0 w-full sm:w-auto justify-between sm:justify-end">
                                                <div className="text-right hidden sm:block">
                                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Status</p>
                                                    <p className="text-sm font-bold text-primary">{progress === 100 ? 'Completed' : 'In Progress'}</p>
                                                </div>
                                                <div className="relative w-14 h-14 flex items-center justify-center">
                                                    <svg className="w-full h-full transform -rotate-90">
                                                        <circle cx="28" cy="28" r="18" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-slate-100 dark:text-slate-700" />
                                                        <circle
                                                            cx="28" cy="28" r="18"
                                                            stroke="currentColor"
                                                            strokeWidth="4"
                                                            fill="transparent"
                                                            strokeDasharray={circumference}
                                                            strokeDashoffset={strokeDashoffset}
                                                            strokeLinecap="round"
                                                            className="text-primary transition-all duration-1000 ease-out"
                                                        />
                                                    </svg>
                                                    <span className="absolute text-[10px] font-bold text-slate-700 dark:text-white">{progress}%</span>
                                                </div>
                                                <div className="sm:hidden">
                                                    <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-bold rounded-lg">Resume</span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    {/* SECTION 2: Explore Library */}
                    <section>
                        <div className="flex items-center gap-2 mb-6">
                            <span className="material-icons-round text-primary">library_books</span>
                            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                                {searchQuery ? 'Search Results' : 'Explore All Roadmaps'}
                            </h2>
                        </div>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {roadmaps
                                .filter(r => r.isLaunch && r.title.toLowerCase().includes(searchQuery.toLowerCase()))
                                .map(roadmap => (
                                    <article
                                        key={roadmap._id}
                                        onClick={() => navigate(`/roadmaps/${roadmap._id}`)}
                                        className="group relative flex flex-col sm:flex-row bg-white dark:bg-slate-800 rounded-2xl p-5 gap-6 border border-gray-200 dark:border-slate-700 shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer"
                                    >
                                        <div className="w-full sm:w-32 h-32 shrink-0 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center">
                                            <span className="material-icons-round text-4xl text-slate-400">map</span>
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 group-hover:text-primary transition-colors">
                                                {roadmap.title}
                                            </h3>
                                            <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 mb-4">
                                                {roadmap.description}
                                            </p>
                                            <div className="flex items-center gap-4 text-xs font-bold text-slate-500">
                                                <span className="flex items-center gap-1">
                                                    <span className="material-icons-round text-sm">schedule</span>
                                                    {roadmap.packs?.[0]?.duration || "Self-Paced"}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <span className="material-icons-round text-sm">group</span>
                                                    {roadmap.enrolledCount || 0} Students
                                                </span>
                                            </div>
                                        </div>
                                    </article>
                                ))}
                        </div>
                    </section>
                </div>
            ) : (
                <>
                    {/* ADMIN VIEW - Original Layout */}
                    <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
                        <div className="space-y-2">
                            <div className="flex items-center gap-3">
                                <h1 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
                                    {viewMode === 'roadmaps' ? 'Roadmaps Management' : 'Modules Management'}
                                </h1>
                                <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-400 rounded-full border border-blue-100 dark:border-blue-800">Admin</span>
                            </div>
                            <p className="text-slate-600 dark:text-slate-400 max-w-2xl text-base leading-relaxed">
                                {viewMode === 'roadmaps'
                                    ? 'Manage system-recommended neural paths or architect custom trajectories.'
                                    : 'Create and manage individual learning modules.'}
                            </p>
                        </div>

                        <div className="flex flex-col items-end gap-3">
                            <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-lg flex items-center mb-2">
                                <button
                                    className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${viewMode === 'roadmaps' ? 'bg-white shadow text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
                                    onClick={() => setViewMode('roadmaps')}
                                >
                                    Roadmaps
                                </button>
                                <button
                                    className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${viewMode === 'modules' ? 'bg-white shadow text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
                                    onClick={() => setViewMode('modules')}
                                >
                                    Modules
                                </button>
                            </div>

                            <button
                                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-200 dark:shadow-none transition-all hover:scale-105"
                                onClick={() => setShowCreateModal(true)}
                            >
                                <span className="material-icons-round text-lg">add</span>
                                Create {viewMode === 'roadmaps' ? 'Roadmap' : 'Module'}
                            </button>
                        </div>
                    </header>

                    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {viewMode === 'modules' ? (
                            modules.length === 0 ? (
                                <div className="col-span-2 text-center text-slate-500 py-12">
                                    No modules found. Create one to get started.
                                </div>
                            ) : (
                                modules.map(module => (
                                    <article
                                        key={module._id}
                                        className="group relative flex flex-col sm:flex-row bg-white dark:bg-slate-800 rounded-2xl p-5 gap-6 border border-gray-200 dark:border-slate-700 shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer"
                                        onClick={() => navigate(`/modules/${module._id}`)}
                                    >
                                        <div className="w-full sm:w-24 h-24 shrink-0 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                                            <span className="material-icons-round text-3xl text-white">{module.icon || 'extension'}</span>
                                        </div>
                                        <div className="flex-1 flex flex-col justify-between">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{module.title}</h3>
                                                    <span className="text-xs font-mono text-slate-400">{module.id}</span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); setEditingModule(module); }}
                                                        className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                                                        title="Edit Module"
                                                    >
                                                        <span className="material-icons-round">edit</span>
                                                    </button>
                                                    <button
                                                        onClick={(e) => handleDeleteModule(e, module._id)}
                                                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Delete Module"
                                                    >
                                                        <span className="material-icons-round">delete</span>
                                                    </button>
                                                </div>
                                            </div>
                                            <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 mt-2">
                                                {module.description || "No description provided."}
                                            </p>
                                        </div>
                                    </article>
                                ))
                            )
                        ) : roadmaps.map((roadmap) => {
                            const recommendedPack = roadmap.packs?.find(p => p.isRecommended) || roadmap.packs?.[0];
                            return (
                                <article
                                    key={roadmap._id}
                                    onClick={() => navigate(`/roadmaps/${roadmap._id}`)}
                                    className="group relative flex flex-col sm:flex-row bg-card-light dark:bg-card-dark rounded-2xl p-5 gap-6 border border-gray-100 dark:border-slate-700 shadow-soft hover:shadow-lg hover:border-blue-200 dark:hover:border-blue-900/50 transition-all duration-300 cursor-pointer"
                                >
                                    <div className="w-full sm:w-36 h-36 shrink-0 rounded-xl bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center relative overflow-hidden group-hover:scale-[1.02] transition-transform">
                                        <div className="absolute top-2 left-2 z-10">
                                            <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-white/10 backdrop-blur-md text-white border border-white/20 rounded">
                                                {recommendedPack?.depth || "Standard"}
                                            </span>
                                        </div>
                                        <span className="material-icons-round text-5xl text-blue-400/80 relative z-0">map</span>
                                    </div>
                                    <div className="flex-1 flex flex-col justify-between">
                                        <div>
                                            <div className="flex justify-between items-start mb-1">
                                                <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-primary transition-colors">{roadmap.title}</h3>
                                                <div className="flex items-center gap-1">
                                                    <button
                                                        onClick={(e) => handleToggleLaunch(e, roadmap._id, roadmap.isLaunch)}
                                                        className={`p-1.5 rounded-lg transition-colors ${roadmap.isLaunch ? 'text-green-500 hover:bg-green-50' : 'text-gray-400 hover:text-green-500 hover:bg-gray-50'}`}
                                                        title={roadmap.isLaunch ? "Unpublish" : "Publish"}
                                                    >
                                                        <span className="material-icons-round text-lg">{roadmap.isLaunch ? 'public' : 'public_off'}</span>
                                                    </button>
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); setEditingRoadmap(roadmap); }}
                                                        className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                                                        title="Edit"
                                                    >
                                                        <span className="material-icons-round text-lg">edit</span>
                                                    </button>
                                                    <button
                                                        onClick={(e) => handleDelete(e, roadmap._id)}
                                                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Delete"
                                                    >
                                                        <span className="material-icons-round text-lg">delete</span>
                                                    </button>
                                                </div>
                                            </div>
                                            <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 mb-4">
                                                {roadmap.description}
                                            </p>
                                        </div>
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-6 text-xs text-slate-600 dark:text-slate-400">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="material-icons-round text-base text-blue-500">schedule</span>
                                                    <span>{recommendedPack?.duration || "Self-Paced"}</span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <span className="material-icons-round text-base text-purple-500">bar_chart</span>
                                                    <span>{recommendedPack?.level || "All Levels"}</span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <span className="material-icons-round text-base text-teal-500">layers</span>
                                                    <span>{roadmap.packs?.length || 0} Tracks</span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <span className="material-icons-round text-base text-orange-500">group</span>
                                                    <span>{roadmap.enrolledCount || 0} Enrolled</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </section>
                </>
            )}

            {/* Create Roadmap Modal */}
            {showCreateModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
                    onClick={() => setShowCreateModal(false)}
                >
                    <div
                        className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl border border-gray-100 dark:border-slate-700 transform transition-all scale-100"
                        onClick={e => e.stopPropagation()}
                    >
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Create New Roadmap</h2>

                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Title <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    className="w-full px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                    placeholder="e.g. DevOps Engineer Path"
                                    value={newRoadmapData.title}
                                    onChange={e => setNewRoadmapData({ ...newRoadmapData, title: e.target.value })}
                                />
                            </div>

                            {viewMode === 'modules' && (
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Module ID <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                        placeholder="e.g. react-hooks-101 (Unique)"
                                        value={newRoadmapData.id}
                                        onChange={e => setNewRoadmapData({ ...newRoadmapData, id: e.target.value })}
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Description
                                </label>
                                <textarea
                                    className="w-full px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none h-24 resize-none"
                                    placeholder={viewMode === 'modules' ? "Brief module overview..." : "Brief description of this roadmap..."}
                                    value={newRoadmapData.description}
                                    onChange={e => setNewRoadmapData({ ...newRoadmapData, description: e.target.value })}
                                />
                            </div>

                            <div className="flex justify-end gap-3 mt-6">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow-lg shadow-indigo-200 dark:shadow-none transition-all"
                                >
                                    Create {viewMode === 'roadmaps' ? 'Roadmap' : 'Module'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Module Modal */}
            {editingModule && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto"
                    onClick={() => setEditingModule(null)}
                >
                    <div
                        className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-2xl shadow-2xl border border-gray-100 dark:border-slate-700 transform transition-all scale-100 my-8"
                        onClick={e => e.stopPropagation()}
                    >
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 border-b pb-4 border-slate-100 dark:border-slate-700">
                            Edit Module Details
                        </h2>

                        <form onSubmit={handleSaveUpdate} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Module ID</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={editingModule.id}
                                        onChange={e => setEditingModule({ ...editingModule, id: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Title</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={editingModule.title}
                                        onChange={e => setEditingModule({ ...editingModule, title: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Short Title</label>
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={editingModule.shortTitle || ''}
                                        onChange={e => setEditingModule({ ...editingModule, shortTitle: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Icon (Material)</label>
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={editingModule.icon || ''}
                                        onChange={e => setEditingModule({ ...editingModule, icon: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Color</label>
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={editingModule.color || ''}
                                        onChange={e => setEditingModule({ ...editingModule, color: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Description</label>
                                <textarea
                                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none h-20 resize-none"
                                    value={editingModule.description || ''}
                                    onChange={e => setEditingModule({ ...editingModule, description: e.target.value })}
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Level</label>
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                        placeholder="Beginner, Intermediate..."
                                        value={editingModule.level || ''}
                                        onChange={e => setEditingModule({ ...editingModule, level: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Estimated Time</label>
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                        placeholder="e.g. 5 Hours"
                                        value={editingModule.estimatedTime || ''}
                                        onChange={e => setEditingModule({ ...editingModule, estimatedTime: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Why Learn This?</label>
                                <textarea
                                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none h-20 resize-none"
                                    value={editingModule.whyLearn || ''}
                                    onChange={e => setEditingModule({ ...editingModule, whyLearn: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Project Title</label>
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                    value={editingModule.project || ''}
                                    onChange={e => setEditingModule({ ...editingModule, project: e.target.value })}
                                />
                            </div>

                            {/* Curriculum Editor */}
                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-500 mb-2">Curriculum ({editingModule.curriculum?.length || 0} Lessons)</label>
                                <div className="space-y-3">
                                    {editingModule.curriculum?.map((lesson, index) => (
                                        <div key={index} className="flex gap-2 items-start bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-gray-100 dark:border-slate-700">
                                            <div className="flex-1 space-y-2">
                                                <input
                                                    type="text"
                                                    placeholder="Lesson Title"
                                                    className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 text-sm"
                                                    value={lesson.title}
                                                    onChange={e => {
                                                        const newCurr = [...(editingModule.curriculum || [])];
                                                        newCurr[index] = { ...lesson, title: e.target.value };
                                                        setEditingModule({ ...editingModule, curriculum: newCurr });
                                                    }}
                                                />
                                                <div className="grid grid-cols-2 gap-2">
                                                    <input
                                                        type="text"
                                                        placeholder="Duration (10:00)"
                                                        className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 text-xs"
                                                        value={lesson.duration || ''}
                                                        onChange={e => {
                                                            const newCurr = [...(editingModule.curriculum || [])];
                                                            newCurr[index] = { ...lesson, duration: e.target.value };
                                                            setEditingModule({ ...editingModule, curriculum: newCurr });
                                                        }}
                                                    />
                                                    <input
                                                        type="text"
                                                        placeholder="YouTube Link"
                                                        className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 text-xs"
                                                        value={lesson.youtubeLink || ''}
                                                        onChange={e => {
                                                            const newCurr = [...(editingModule.curriculum || [])];
                                                            newCurr[index] = { ...lesson, youtubeLink: e.target.value };
                                                            setEditingModule({ ...editingModule, curriculum: newCurr });
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const newCurr = editingModule.curriculum.filter((_, i) => i !== index);
                                                    setEditingModule({ ...editingModule, curriculum: newCurr });
                                                }}
                                                className="p-1.5 text-red-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                                            >
                                                <span className="material-icons-round text-base">delete</span>
                                            </button>
                                        </div>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={() => setEditingModule({
                                            ...editingModule,
                                            curriculum: [...(editingModule.curriculum || []), { title: '', duration: '', youtubeLink: '', completed: false }]
                                        })}
                                        className="w-full py-2 border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-xl text-slate-500 hover:text-indigo-600 hover:border-indigo-200 text-sm font-bold transition-colors flex items-center justify-center gap-2"
                                    >
                                        <span className="material-icons-round text-base">add</span>
                                        Add Lesson
                                    </button>
                                </div>
                            </div>

                            {/* Interview Questions Editor */}
                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-500 mb-2">Interview Questions</label>
                                <div className="space-y-2">
                                    {editingModule.interviewQuestions?.map((q, index) => (
                                        <div key={index} className="flex gap-2">
                                            <input
                                                type="text"
                                                className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                                                value={q}
                                                onChange={e => {
                                                    const newQs = [...(editingModule.interviewQuestions || [])];
                                                    newQs[index] = e.target.value;
                                                    setEditingModule({ ...editingModule, interviewQuestions: newQs });
                                                }}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const newQs = editingModule.interviewQuestions.filter((_, i) => i !== index);
                                                    setEditingModule({ ...editingModule, interviewQuestions: newQs });
                                                }}
                                                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                                            >
                                                <span className="material-icons-round text-base">close</span>
                                            </button>
                                        </div>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={() => setEditingModule({
                                            ...editingModule,
                                            interviewQuestions: [...(editingModule.interviewQuestions || []), ""]
                                        })}
                                        className="px-3 py-1 text-xs font-bold text-indigo-600 hover:bg-indigo-50 rounded-lg border border-transparent hover:border-indigo-100 transition-colors"
                                    >
                                        + Add Question
                                    </button>
                                </div>
                            </div>

                            {/* Discord Roles Links (Dynamic) */}
                            <div className="pt-4 border-t border-slate-100 dark:border-slate-700">
                                <label className="block text-xs font-bold uppercase text-[#5865F2] mb-3 flex items-center gap-1">
                                    <span className="material-icons-round text-sm">forum</span> Discord Role Links
                                </label>
                                <div className="space-y-3 pl-2 border-l-2 border-[#5865F2]/20">
                                    {(editingModule.discordRoles && Array.isArray(editingModule.discordRoles)) && editingModule.discordRoles.map((role, index) => (
                                        <div key={index} className="flex gap-2 items-center bg-slate-50 dark:bg-slate-900/50 p-2 rounded-lg border border-gray-100 dark:border-slate-700">
                                            <input
                                                type="text"
                                                placeholder="Role (e.g. Student)"
                                                className="w-1/3 px-3 py-1.5 rounded bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 text-sm focus:ring-1 focus:ring-[#5865F2] outline-none"
                                                value={role.roleName || ''}
                                                onChange={e => {
                                                    const newRoles = [...(editingModule.discordRoles || [])];
                                                    newRoles[index] = { ...role, roleName: e.target.value };
                                                    setEditingModule({ ...editingModule, discordRoles: newRoles });
                                                }}
                                            />
                                            <input
                                                type="text"
                                                placeholder="https://discord.gg/..."
                                                className="flex-1 px-3 py-1.5 rounded bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 text-sm focus:ring-1 focus:ring-[#5865F2] outline-none"
                                                value={role.link || ''}
                                                onChange={e => {
                                                    const newRoles = [...(editingModule.discordRoles || [])];
                                                    newRoles[index] = { ...role, link: e.target.value };
                                                    setEditingModule({ ...editingModule, discordRoles: newRoles });
                                                }}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const newRoles = editingModule.discordRoles.filter((_, i) => i !== index);
                                                    setEditingModule({ ...editingModule, discordRoles: newRoles });
                                                }}
                                                className="p-1.5 text-red-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                                            >
                                                <span className="material-icons-round text-base">delete</span>
                                            </button>
                                        </div>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={() => setEditingModule({
                                            ...editingModule,
                                            discordRoles: [...(Array.isArray(editingModule.discordRoles) ? editingModule.discordRoles : []), { roleName: '', link: '' }]
                                        })}
                                        className="px-3 py-1 text-xs font-bold text-[#5865F2] hover:bg-[#5865F2]/10 rounded-lg border border-transparent hover:border-[#5865F2]/20 transition-colors"
                                    >
                                        + Add Role
                                    </button>
                                </div>
                            </div>

                            {/* Syntax References Links (Dynamic) */}
                            <div className="pt-4 border-t border-slate-100 dark:border-slate-700">
                                <label className="block text-xs font-bold uppercase text-teal-600 dark:text-teal-400 mb-3 flex items-center gap-1">
                                    <span className="material-icons-round text-sm">code</span> Syntax References
                                </label>
                                <div className="space-y-3 pl-2 border-l-2 border-teal-500/20">
                                    {(editingModule.syntaxReferences && Array.isArray(editingModule.syntaxReferences)) && editingModule.syntaxReferences.map((ref, index) => (
                                        <div key={index} className="flex gap-2 items-center bg-slate-50 dark:bg-slate-900/50 p-2 rounded-lg border border-gray-100 dark:border-slate-700">
                                            <input
                                                type="text"
                                                placeholder="Title (e.g. Official Docs)"
                                                className="w-1/4 px-3 py-1.5 rounded bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 text-sm focus:ring-1 focus:ring-teal-500 outline-none"
                                                value={ref.title || ''}
                                                onChange={e => {
                                                    const newRefs = [...(editingModule.syntaxReferences || [])];
                                                    newRefs[index] = { ...ref, title: e.target.value };
                                                    setEditingModule({ ...editingModule, syntaxReferences: newRefs });
                                                }}
                                            />
                                            <input
                                                type="text"
                                                placeholder="Link URL"
                                                className="flex-1 px-3 py-1.5 rounded bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 text-sm focus:ring-1 focus:ring-teal-500 outline-none"
                                                value={ref.link || ''}
                                                onChange={e => {
                                                    const newRefs = [...(editingModule.syntaxReferences || [])];
                                                    newRefs[index] = { ...ref, link: e.target.value };
                                                    setEditingModule({ ...editingModule, syntaxReferences: newRefs });
                                                }}
                                            />
                                            <input
                                                type="text"
                                                placeholder="Icon HTML (Optional)"
                                                title="Optional manual letter, initials, or material icon name"
                                                className="w-1/4 px-3 py-1.5 rounded bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 text-sm focus:ring-1 focus:ring-teal-500 outline-none"
                                                value={ref.icon || ''}
                                                onChange={e => {
                                                    const newRefs = [...(editingModule.syntaxReferences || [])];
                                                    newRefs[index] = { ...ref, icon: e.target.value };
                                                    setEditingModule({ ...editingModule, syntaxReferences: newRefs });
                                                }}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const newRefs = editingModule.syntaxReferences.filter((_, i) => i !== index);
                                                    setEditingModule({ ...editingModule, syntaxReferences: newRefs });
                                                }}
                                                className="p-1.5 text-red-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                                            >
                                                <span className="material-icons-round text-base">delete</span>
                                            </button>
                                        </div>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={() => setEditingModule({
                                            ...editingModule,
                                            syntaxReferences: [...(Array.isArray(editingModule.syntaxReferences) ? editingModule.syntaxReferences : []), { title: '', link: '', icon: '' }]
                                        })}
                                        className="px-3 py-1 text-xs font-bold text-teal-600 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-900/30 rounded-lg border border-transparent hover:border-teal-200 dark:hover:border-teal-700/50 transition-colors"
                                    >
                                        + Add Reference
                                    </button>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-8 pt-4 border-t border-slate-100 dark:border-slate-700">
                                <button
                                    type="button"
                                    onClick={() => setEditingModule(null)}
                                    className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow-lg shadow-indigo-200 dark:shadow-none transition-all"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}


            {/* Edit Roadmap Modal */}
            {editingRoadmap && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto"
                    onClick={() => setEditingRoadmap(null)}
                >
                    <div
                        className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-2xl shadow-2xl border border-gray-100 dark:border-slate-700 transform transition-all scale-100 my-8"
                        onClick={e => e.stopPropagation()}
                    >
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 border-b pb-4 border-slate-100 dark:border-slate-700">
                            Edit Roadmap Details
                        </h2>

                        <form onSubmit={handleSaveRoadmapUpdate} className="space-y-6">
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Title</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={editingRoadmap.title}
                                        onChange={e => setEditingRoadmap({ ...editingRoadmap, title: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Description</label>
                                    <textarea
                                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none h-20 resize-none"
                                        value={editingRoadmap.description || ''}
                                        onChange={e => setEditingRoadmap({ ...editingRoadmap, description: e.target.value })}
                                    />
                                </div>
                            </div>

                            {/* Events Editor */}
                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-500 mb-2">Events / Milestones</label>
                                <div className="space-y-2">
                                    {editingRoadmap.events?.map((event, index) => (
                                        <div key={index} className="flex gap-2">
                                            <input
                                                type="text"
                                                className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                                                value={event}
                                                onChange={e => {
                                                    const newEvents = [...(editingRoadmap.events || [])];
                                                    newEvents[index] = e.target.value;
                                                    setEditingRoadmap({ ...editingRoadmap, events: newEvents });
                                                }}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const newEvents = editingRoadmap.events.filter((_, i) => i !== index);
                                                    setEditingRoadmap({ ...editingRoadmap, events: newEvents });
                                                }}
                                                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                                            >
                                                <span className="material-icons-round text-base">close</span>
                                            </button>
                                        </div>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={() => setEditingRoadmap({
                                            ...editingRoadmap,
                                            events: [...(editingRoadmap.events || []), ""]
                                        })}
                                        className="px-3 py-1 text-xs font-bold text-indigo-600 hover:bg-indigo-50 rounded-lg border border-transparent hover:border-indigo-100 transition-colors"
                                    >
                                        + Add Event
                                    </button>
                                </div>
                            </div>

                            {/* Module Assignments */}
                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-500 mb-2">Assigned Modules</label>

                                {modules.length === 0 && (
                                    <div className="bg-yellow-50 text-yellow-800 p-3 rounded-lg text-sm mb-3">
                                        Modules not loaded. <button type="button" onClick={() => setViewMode('modules')} className="underline font-bold">Switch to Modules View</button> to load them first.
                                    </div>
                                )}

                                <div className="space-y-2 mb-3">
                                    {(editingRoadmap.modules || []).map((modIdOrObj, index) => {
                                        // Handle both populated objects and ID strings
                                        const modId = modIdOrObj._id || modIdOrObj;
                                        // Find details in loaded modules
                                        const details = modules.find(m => m._id === modId) || { title: 'Unknown Module', id: modId };

                                        return (
                                            <div key={index} className="flex justify-between items-center bg-slate-50 dark:bg-slate-900/50 px-3 py-2 rounded-lg border border-gray-100 dark:border-slate-700">
                                                <div className="flex items-center gap-2">
                                                    <span className="material-icons-round text-slate-400 text-sm">extension</span>
                                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{details.title}</span>
                                                    <span className="text-xs text-slate-400 font-mono">({details.id})</span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const newMods = editingRoadmap.modules.filter((_, i) => i !== index);
                                                        setEditingRoadmap({ ...editingRoadmap, modules: newMods });
                                                    }}
                                                    className="text-red-400 hover:text-red-500"
                                                >
                                                    <span className="material-icons-round text-sm">close</span>
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="relative">
                                    <select
                                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none appearance-none"
                                        onChange={(e) => {
                                            if (!e.target.value) return;
                                            const selectedModule = modules.find(m => m._id === e.target.value);
                                            // Add to list, avoid duplicates
                                            const currentIds = (editingRoadmap.modules || []).map(m => m._id || m);
                                            if (!currentIds.includes(e.target.value)) {
                                                setEditingRoadmap({
                                                    ...editingRoadmap,
                                                    modules: [...(editingRoadmap.modules || []), selectedModule] // Push full object for immediate UI update, handleSave will strip to ID
                                                });
                                            }
                                            e.target.value = ""; // Reset dropdown
                                        }}
                                    >
                                        <option value="">+ Assign Module to Roadmap...</option>
                                        {modules
                                            .filter(m => !(editingRoadmap.modules || []).some(rm => (rm._id || rm) === m._id))
                                            .map(m => (
                                                <option key={m._id} value={m._id}>
                                                    {m.title} ({m.id})
                                                </option>
                                            ))
                                        }
                                    </select>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-8 pt-4 border-t border-slate-100 dark:border-slate-700">
                                <button
                                    type="button"
                                    onClick={() => setEditingRoadmap(null)}
                                    className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow-lg shadow-indigo-200 dark:shadow-none transition-all"
                                >
                                    Save Roadmap
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </main>
    );
}
