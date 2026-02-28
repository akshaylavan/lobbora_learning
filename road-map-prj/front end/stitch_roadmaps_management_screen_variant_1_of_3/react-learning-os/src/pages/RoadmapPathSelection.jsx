import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RoadmapPathSelection() {
    const navigate = useNavigate();
    const { roadmapId } = useParams();
    const { user } = useAuth();

    const [roadmap, setRoadmap] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Admin States
    const [editingPack, setEditingPack] = useState(null);
    const [isCreatingPack, setIsCreatingPack] = useState(false);

    // Student Selection State
    const [selectedPackId, setSelectedPackId] = useState(null);
    const [enrolledPack, setEnrolledPack] = useState(null);
    const [completedPackIds, setCompletedPackIds] = useState([]);
    const [viewingSyllabusPack, setViewingSyllabusPack] = useState(null);

    useEffect(() => {
        if (roadmap?.packs) {
            const recommended = roadmap.packs.find(p => p.isRecommended) || roadmap.packs[0];
            if (recommended) setSelectedPackId(recommended._id);
        }

        // Check enrollment
        const checkEnrollment = async () => {
            if (user?.username && roadmapId && roadmap) {
                try {
                    const res = await fetch(`http://localhost:5000/api/user?username=${user.username}`);
                    if (res.ok) {
                        const data = await res.json();
                        if (data.enrollments) {
                            const enrollmentsForRoadmap = data.enrollments.filter(
                                e => (e.roadmap?._id || e.roadmap) === roadmapId
                            );

                            const activeEnrollment = enrollmentsForRoadmap.find(e => e.enrollmentStatus === 'active' || e.enrollmentStatus === 'quiz-pending');

                            if (activeEnrollment) {
                                const activePackId = activeEnrollment.activeTrack || activeEnrollment.pack;
                                if (activePackId && roadmap?.packs) {
                                    setSelectedPackId(activePackId);
                                    const foundPack = roadmap.packs.find(p => p._id === activePackId);
                                    if (foundPack) setEnrolledPack(foundPack);
                                }
                            }

                            const completedIds = enrollmentsForRoadmap
                                .filter(e => e.enrollmentStatus === 'completed')
                                .map(e => e.activeTrack || e.pack);
                            setCompletedPackIds(completedIds);
                        }
                    }
                } catch (err) {
                    console.error("Failed to check enrollment", err);
                }
            }
        };
        checkEnrollment();
    }, [roadmap, user?.username]);

    const handleSavePack = async (e) => {
        e.preventDefault();
        // Determine if we are updating existing or adding new
        // We will replace the whole packs array
        // If isCreatingPack, push. If editingPack, replace at index (need index or ID).
        // Since packs typically have _id, we can use that to find. New packs won't have _id (or we generate one?).
        // Easier: editingPack should keep track of whether it's new.

        let newPacks = [...(roadmap.packs || [])];

        if (isCreatingPack) {
            newPacks.push(editingPack);
        } else {
            // Update existing
            newPacks = newPacks.map(p => (p._id && p._id === editingPack._id) ? editingPack : (p === editingPack ? editingPack : p));
            // Wait, if no IDs on some (draft), we might need index. 
            // Ideally we pass index or just use _id. Existing always has _id.
            // If we rely on _id, new items need to handle it.
            // Let's assume editingPack is the MODIFIED object. We need to find the ORIGINAL to replace.
            // Or better: store index. `editingPackIndex`.
            // But simpler: just map by ID if exists. If matches, replace.
            // For creates, we don't have ID.
            // Let's rely on `isCreatingPack`.
            if (editingPack._id) {
                newPacks = newPacks.map(p => p._id === editingPack._id ? editingPack : p);
            } else {
                // Fallback or error? Actually for "creating", we just push.
                // What if we edited a pack we just created but didn't save? Not possible here.
            }
        }

        try {
            const payload = { ...roadmap, packs: newPacks };
            const response = await fetch(`http://localhost:5000/api/roadmaps/${roadmap._id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ packs: newPacks }) // send only packs field to be safe/efficient?
                // Route assumes body merges. Let's send just packs?
                // My route implementation: `if (req.body.packs) roadmap.packs = req.body.packs;`.
                // So `{ packs: newPacks }` is enough.
            });

            if (response.ok) {
                const updated = await response.json();
                setRoadmap(updated);
                setEditingPack(null);
                setIsCreatingPack(false);
            } else {
                alert("Failed to save plan");
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeletePack = async (packId) => {
        if (!window.confirm("Delete this plan?")) return;
        const newPacks = roadmap.packs.filter(p => p._id !== packId);
        try {
            const response = await fetch(`http://localhost:5000/api/roadmaps/${roadmap._id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ packs: newPacks })
            });
            if (response.ok) {
                const updated = await response.json();
                setRoadmap(updated);
            }
        } catch (err) { console.error(err); }
    };

    useEffect(() => {
        const fetchRoadmap = async () => {
            try {
                const response = await fetch(`http://localhost:5000/api/roadmaps/${roadmapId}`);
                if (!response.ok) throw new Error('Failed to fetch roadmap details');
                const data = await response.json();
                setRoadmap(data);
                setLoading(false);
            } catch (err) {
                console.error("Error fetching roadmap:", err);
                setError(err.message);
                setLoading(false);
            }
        };

        if (roadmapId) {
            fetchRoadmap();
        }
    }, [roadmapId]);

    const handleResetEnrollment = async () => {
        if (!confirm("Are you sure you want to reset your progress? This cannot be undone.")) return;

        try {
            const res = await fetch('http://localhost:5000/api/user/enroll', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: user.username,
                    roadmapId: roadmap._id
                })
            });

            if (res.ok) {
                // Reset local state
                setEnrolledPack(null);
                setSelectedPackId(null);
                // Re-fetch roadmap/user data? 
                // We rely on local state reset. Logic in useEffect might re-check, but setting null is immediate feedback.
                // Actually useEffect dependency `user?.username` won't change.
                // So state reset is important.
            } else {
                alert("Failed to reset enrollment");
            }
        } catch (err) {
            console.error("Reset failed", err);
        }
    };

    if (loading) {
        return (
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </main>
        );
    }

    if (error || !roadmap) {
        return (
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center text-red-500">
                {error || "Roadmap not found"}
            </main>
        );
    }

    return (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            {/* HEADER */}
            <div className="mb-12">
                <span className="inline-block bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-4">
                    Comparison Mode
                </span>

                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div className="max-w-2xl">
                        <h1 className="text-3xl md:text-4xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-400">
                            Compare Learning Paths:
                            <br />
                            {roadmap.title}
                        </h1>
                        <p className="text-muted-light dark:text-muted-dark text-lg leading-relaxed">
                            {roadmap.description}
                        </p>


                    </div>



                    <div className="flex items-center gap-3">
                        {user?.role === 'admin' && (
                            <>
                                <button
                                    onClick={() => {
                                        setEditingPack({
                                            type: '', duration: '', level: '', depth: '',
                                            isRecommended: false, careerTags: [], modules: [],
                                            industryDemand: 'High', mentorSupport: 'Community'
                                        });
                                        setIsCreatingPack(true);
                                    }}
                                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-200 dark:shadow-none font-bold text-sm transition-all"
                                >
                                    <span className="material-icons-round text-lg">add_circle</span>
                                    Add Path
                                </button>
                                <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
                                    <button className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-700 rounded-lg shadow-sm text-sm font-medium">
                                        <span className="material-icons-round text-base">visibility</span>
                                        All Features
                                    </button>
                                    <button className="flex items-center gap-2 px-4 py-2 text-muted-light dark:text-muted-dark hover:text-primary rounded-lg text-sm font-medium">
                                        <span className="material-icons-round text-base">difference</span>
                                        Differences Only
                                    </button>
                                </div>
                            </>
                        )}

                        {/* Student Reset Button */}
                        {enrolledPack && (
                            <button
                                onClick={handleResetEnrollment}
                                className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 border border-red-100 rounded-xl font-bold text-sm transition-all"
                                title="Reset your progress"
                            >
                                <span className="material-icons-round text-lg">restart_alt</span>
                                Reset Enrollment
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 relative">
                {/* LABEL COLUMN */}
                <div className="hidden lg:block space-y-6 pt-32">
                    {[
                        "Modules Covered",
                        "Depth of Topics",
                        "Career Alignment",
                        "Industry Demand",
                        "Mentor Support",
                        "Projects",
                    ].map((label) => (
                        <div key={label} className="h-24 flex items-start pt-2">
                            <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
                                {label}
                            </h3>
                        </div>
                    ))}
                </div>

                {roadmap.packs.map((pack, index) => {
                    const isRecommended = pack.isRecommended;
                    return (
                        <div
                            key={pack._id || index}
                            className={`
                                relative bg-card-light dark:bg-card-dark rounded-2xl p-6 flex flex-col shadow-sm hover:shadow-md transition-shadow
                                ${isRecommended ? 'border-2 border-primary/50 shadow-xl scale-105 z-10' : 'border border-gray-200 dark:border-gray-700'}
                            `}
                        >
                            {isRecommended && (
                                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                                    <span className="material-icons-round text-xs">star</span>
                                    Recommended
                                </div>
                            )}

                            {user?.role === 'admin' && (
                                <div className="absolute top-2 right-2 flex gap-1 z-20">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setEditingPack(pack);
                                            setIsCreatingPack(false);
                                        }}
                                        className="p-1.5 bg-white/80 dark:bg-slate-800/80 rounded-lg text-slate-400 hover:text-blue-500 hover:bg-white shadow-sm transition-all"
                                        title="Edit Plan"
                                    >
                                        <span className="material-icons-round text-sm">edit</span>
                                    </button>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeletePack(pack._id);
                                        }}
                                        className="p-1.5 bg-white/80 dark:bg-slate-800/80 rounded-lg text-slate-400 hover:text-red-500 hover:bg-white shadow-sm transition-all"
                                        title="Delete Plan"
                                    >
                                        <span className="material-icons-round text-sm">delete</span>
                                    </button>
                                </div>
                            )}

                            <div className="mb-6">
                                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2 flex justify-between">
                                    <span>{pack.level || "Standard"}</span>
                                    <span className={isRecommended ? 'text-primary' : 'text-gray-400'}>
                                        {pack.modules.filter(m => m.status !== 'locked').length} of {roadmap.modules?.length || pack.modules.length} Modules
                                    </span>
                                </span>
                                <h2 className={`text-2xl font-bold mb-1 ${isRecommended ? 'text-primary' : ''}`}>
                                    {pack.type}
                                </h2>
                                <p className="text-sm text-muted-light dark:text-muted-dark mb-4">
                                    {pack.depth}
                                </p>
                                <div className="mb-4">
                                    <span className={`text-4xl font-bold ${isRecommended ? 'text-primary' : ''}`}>
                                        {pack.duration.split(' ')[0]}
                                    </span>
                                    <span className="text-lg text-muted-light dark:text-muted-dark ml-1">
                                        {pack.duration.split(' ')[1] || 'Months'}
                                    </span>
                                </div>
                                {user?.role === 'admin' ? (
                                    <button
                                        onClick={() => setViewingSyllabusPack(pack)} // Admin should view the popup syllabus first
                                        className={`
                                            w-full py-2.5 rounded-xl font-medium mb-6
                                            ${isRecommended
                                                ? 'bg-primary text-white hover:bg-indigo-700 shadow-lg shadow-primary/25'
                                                : 'border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800'}
                                        `}
                                    >
                                        View Syllabus
                                    </button>
                                ) : (
                                    <div className="flex gap-2 mb-6">
                                        {!enrolledPack && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedPackId(pack._id);
                                                }}
                                                className={`
                                                    flex-1 py-2.5 rounded-xl font-medium transition-all text-sm
                                                    ${selectedPackId === pack._id
                                                        ? 'bg-indigo-600 text-white shadow-md'
                                                        : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700'}
                                                `}
                                            >
                                                {selectedPackId === pack._id ? 'Selected' : 'Select'}
                                            </button>
                                        )}
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setViewingSyllabusPack(pack);
                                            }}
                                            className={`
                                                flex-1 py-2.5 rounded-xl font-medium transition-all text-sm
                                                ${selectedPackId === pack._id
                                                    ? 'bg-indigo-100 text-indigo-700'
                                                    : ((!enrolledPack && isRecommended)
                                                        ? 'bg-primary text-white hover:bg-indigo-700 shadow-lg shadow-primary/25'
                                                        : 'border border-gray-300 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-800')}
                                            `}
                                        >
                                            View Syllabus
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Content Sections - Matching Grid Alignment */}
                            <div className="space-y-6 flex-1">
                                {/* Technologies (Modules Covered) */}
                                <div className="flex flex-wrap gap-2 h-24 overflow-hidden">
                                    {pack.modules.slice(0, 4).map(item => {
                                        const mod = item.module;
                                        return (
                                            <span key={mod.id || mod.title} className={`px-2 py-1 rounded text-xs font-medium ${isRecommended ? 'bg-primary/10 text-primary' : 'bg-gray-100 dark:bg-gray-800'}`}>
                                                {mod.shortTitle || mod.title.substring(0, 5)}
                                            </span>
                                        )
                                    })}
                                    {pack.modules.length > 4 &&
                                        <span className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded text-xs">+{pack.modules.length - 4}</span>
                                    }
                                </div>

                                {/* Depth (Progress Bar) */}
                                <div className="h-24">
                                    <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mt-2">
                                        <div
                                            className={`h-full ${pack.level === 'Advanced' ? 'bg-purple-500' : isRecommended ? 'bg-primary' : 'bg-green-500'}`}
                                            style={{ width: pack.level === 'Advanced' ? '100%' : pack.level === 'Intensive' ? '80%' : '40%' }}
                                        ></div>
                                    </div>
                                    <span className={`text-xs mt-1 block font-medium ${pack.level === 'Advanced' ? 'text-purple-600' : isRecommended ? 'text-primary' : 'text-gray-500'}`}>
                                        {pack.depth}
                                    </span>
                                </div>

                                {/* Career Alignment */}
                                <div className="h-24 flex items-start pt-2">
                                    <div className="flex items-start gap-2 text-sm font-medium">
                                        <span className={`material-icons-round text-base mt-0.5 ${isRecommended ? 'text-primary' : 'text-gray-400'}`}>work</span>
                                        <span className="leading-tight">{pack.careerTags?.length > 0 ? pack.careerTags.join(', ') : "General Dev"}</span>
                                    </div>
                                </div>

                                {/* Industry Demand */}
                                <div className="h-24 flex items-start pt-2">
                                    <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${pack.industryDemand === 'Very High' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                                        }`}>
                                        {pack.industryDemand}
                                    </span>
                                </div>

                                {/* Mentor Support */}
                                <div className="h-24 flex items-start pt-2">
                                    <div className="flex items-center gap-2 text-sm">
                                        <span className={`material-icons-round text-base ${isRecommended ? 'text-primary' : 'text-gray-400'}`}>groups</span>
                                        <span>{pack.mentorSupport}</span>
                                    </div>
                                </div>

                                {/* Projects */}
                                <div className="h-24 flex items-start pt-2 text-sm font-medium">
                                    {pack.modules.length} Capstone Projects
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>


            {/* PROCEED TO WORK PATH CTA (Replaces inline syllabus) */}
            {selectedPackId && (() => {
                const activePack = roadmap.packs.find(p => p._id === selectedPackId);
                if (!activePack) return null;

                const isAlreadyEnrolled = enrolledPack?._id === activePack._id;
                const isCompleted = completedPackIds.includes(activePack._id);
                const hasOtherActiveTrack = !isAlreadyEnrolled && enrolledPack !== null;

                return (
                    <div className="fixed bottom-0 left-0 right-0 p-6 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] z-40 animate-slideUp">
                        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                    <span className="material-icons-round text-primary">{isCompleted ? 'verified' : 'check_circle'}</span>
                                    {isCompleted ? 'Completed:' : (isAlreadyEnrolled ? 'Active Path:' : 'Selected:')} {activePack.type}
                                </h3>
                                <p className="text-sm text-slate-500">
                                    {activePack.modules.length} Modules &bull; {isCompleted ? 'You have finished this track.' : (isAlreadyEnrolled ? 'Ready to resume?' : 'Ready to start?')}
                                </p>
                            </div>

                            {user?.role !== 'admin' && (
                                <>
                                    {isCompleted ? (
                                        <button
                                            disabled
                                            className="w-full md:w-auto px-8 py-3 bg-green-100 text-green-700 font-bold rounded-xl shadow-none flex items-center justify-center gap-2 cursor-not-allowed border border-green-200"
                                        >
                                            <span>Track Completed</span>
                                            <span className="material-icons-round">done_all</span>
                                        </button>
                                    ) : hasOtherActiveTrack ? (
                                        <button
                                            disabled
                                            className="w-full md:w-auto px-8 py-3 bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-gray-500 font-bold rounded-xl flex items-center justify-center gap-2 cursor-not-allowed"
                                        >
                                            <span>Finish Active Track First</span>
                                            <span className="material-icons-round">lock</span>
                                        </button>
                                    ) : (
                                        <button
                                            onClick={async () => {
                                                // Enroll if needed, then navigate
                                                try {
                                                    if (isAlreadyEnrolled) {
                                                        navigate(`/work-path/${roadmap._id}/${activePack._id}`);
                                                    } else {
                                                        const res = await fetch('http://localhost:5000/api/user/enroll', {
                                                            method: 'POST',
                                                            headers: { 'Content-Type': 'application/json' },
                                                            body: JSON.stringify({
                                                                username: user.username,
                                                                roadmapId: roadmap._id,
                                                                packId: activePack._id
                                                            })
                                                        });

                                                        if (res.ok) {
                                                            setEnrolledPack(activePack);
                                                            navigate(`/work-path/${roadmap._id}/${activePack._id}`);
                                                        } else {
                                                            const errorData = await res.json();
                                                            alert(errorData.message || "Enrollment failed.");
                                                        }
                                                    }
                                                } catch (err) {
                                                    console.error("Enrollment check failed", err);
                                                }
                                            }}
                                            className="w-full md:w-auto px-8 py-3 bg-primary hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2"
                                        >
                                            <span>{isAlreadyEnrolled ? 'Continue Learning' : `Enroll in ${activePack.type}`}</span>
                                            <span className="material-icons-round">arrow_forward</span>
                                        </button>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                );
            })()}

            {/* FOOTER */}
            <div className="mt-16 flex flex-col md:flex-row justify-center items-center gap-8 text-sm text-muted-light dark:text-muted-dark border-t border-gray-200 dark:border-gray-700 pt-8">
                <div className="flex items-center gap-2">
                    <span className="material-icons-round text-green-500">verified</span>
                    Curriculum verified by industry experts
                </div>
                <div className="hidden md:block w-1 h-1 bg-gray-300 dark:bg-gray-600 rounded-full" />
                <div className="flex items-center gap-2">
                    <span className="material-icons-round">update</span>
                    Updated for 2024 Tech Stack
                </div>
            </div>

            {/* Edit Pack Modal */}
            {
                editingPack && (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto"
                        onClick={() => setEditingPack(null)}
                    >
                        <div
                            className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-4xl shadow-2xl border border-gray-100 dark:border-slate-700 transform transition-all scale-100 my-8"
                            onClick={e => e.stopPropagation()}
                        >
                            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 border-b pb-4 border-slate-100 dark:border-slate-700">
                                {isCreatingPack ? 'Create New Learning Path' : 'Edit Plan Details'}
                            </h2>

                            <form onSubmit={handleSavePack} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Plan Type</label>
                                        <select
                                            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                            value={editingPack.type}
                                            onChange={e => setEditingPack({ ...editingPack, type: e.target.value })}
                                            required
                                        >
                                            <option value="">Select Type...</option>
                                            <option value="Self-Paced">Self-Paced</option>
                                            <option value="Bootcamp">Bootcamp</option>
                                            <option value="Senior Track">Senior Track</option>
                                            <option value="Custom">Custom</option>
                                        </select>
                                    </div>
                                    <div className="flex items-center gap-2 pt-6">
                                        <input
                                            type="checkbox"
                                            id="isRecommended"
                                            className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                            checked={editingPack.isRecommended}
                                            onChange={e => setEditingPack({ ...editingPack, isRecommended: e.target.checked })}
                                        />
                                        <label htmlFor="isRecommended" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                            Mark as Recommended
                                        </label>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Duration</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. 6 Months"
                                            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                            value={editingPack.duration}
                                            onChange={e => setEditingPack({ ...editingPack, duration: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Level</label>
                                        <input
                                            type="text"
                                            placeholder="Beginner, Pro..."
                                            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                            value={editingPack.level}
                                            onChange={e => setEditingPack({ ...editingPack, level: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Depth</label>
                                        <input
                                            type="text"
                                            placeholder="Foundation, Mastery..."
                                            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                            value={editingPack.depth}
                                            onChange={e => setEditingPack({ ...editingPack, depth: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Career Alignment (Tags)</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Frontend Dev, Full Stack..."
                                            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                            value={editingPack.careerTags?.join(', ') || ''}
                                            onChange={e => setEditingPack({ ...editingPack, careerTags: e.target.value.split(',').map(s => s.trim()) })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Industry Demand</label>
                                        <select
                                            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                            value={editingPack.industryDemand}
                                            onChange={e => setEditingPack({ ...editingPack, industryDemand: e.target.value })}
                                        >
                                            <option value="Moderate">Moderate</option>
                                            <option value="High">High</option>
                                            <option value="Very High">Very High</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Mentor Support</label>
                                    <select
                                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={editingPack.mentorSupport}
                                        onChange={e => setEditingPack({ ...editingPack, mentorSupport: e.target.value })}
                                    >
                                        <option value="Community">Community Best Effort</option>
                                        <option value="Weekly 1-on-1">Weekly 1-on-1</option>
                                        <option value="Daily Reviews">Daily Code Reviews</option>
                                    </select>
                                </div>

                                {/* Module Selector */}
                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-500 mb-2">Included Modules</label>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-gray-200 dark:border-slate-700 max-h-60 overflow-y-auto">
                                        {(roadmap.modules || []).map(module => {
                                            const selectedAssoc = editingPack.modules.find(pm => (pm.module?._id || pm.module) === module._id);
                                            const isSelected = !!selectedAssoc;

                                            return (
                                                <div
                                                    key={module._id}
                                                    className={`flex flex-col gap-2 p-2 rounded-lg transition-colors border ${isSelected ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/20' : 'bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800'}`}
                                                >
                                                    <div
                                                        className="flex items-center gap-2 cursor-pointer"
                                                        onClick={() => {
                                                            let newModules;
                                                            if (isSelected) {
                                                                newModules = editingPack.modules.filter(pm => (pm.module?._id || pm.module) !== module._id);
                                                            } else {
                                                                newModules = [...editingPack.modules, { module: module._id, status: 'locked' }];
                                                            }
                                                            setEditingPack({ ...editingPack, modules: newModules });
                                                        }}
                                                    >
                                                        <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${isSelected ? 'bg-indigo-600 border-indigo-600' : 'border-gray-300'}`}>
                                                            {isSelected && <span className="material-icons-round text-white text-[10px]">check</span>}
                                                        </div>
                                                        <div className="flex flex-col min-w-0">
                                                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200 line-clamp-1">{module.title}</span>
                                                            <span className="text-[10px] text-slate-400 font-mono">{module.id}</span>
                                                        </div>
                                                    </div>

                                                    {isSelected && (
                                                        <select
                                                            className="w-full text-xs px-2 py-1 rounded border border-indigo-100 text-indigo-700 bg-white focus:outline-none"
                                                            value={selectedAssoc.status || 'locked'}
                                                            onChange={(e) => {
                                                                const newModules = editingPack.modules.map(pm => {
                                                                    if ((pm.module?._id || pm.module) === module._id) {
                                                                        return { ...pm, status: e.target.value };
                                                                    }
                                                                    return pm;
                                                                });
                                                                setEditingPack({ ...editingPack, modules: newModules });
                                                            }}
                                                            onClick={e => e.stopPropagation()}
                                                        >
                                                            <option value="locked">🔒 Locked</option>
                                                            <option value="unlocked">🔓 Unlocked</option>
                                                            <option value="in-progress">🚧 In Progress</option>
                                                            <option value="completed">✅ Completed</option>
                                                        </select>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="flex justify-end gap-3 mt-8 pt-4 border-t border-slate-100 dark:border-slate-700">
                                    <button
                                        type="button"
                                        onClick={() => setEditingPack(null)}
                                        className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow-lg shadow-indigo-200 dark:shadow-none transition-all"
                                    >
                                        Save Plan
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )
            }
            {/* PREVIEW SYLLABUS MODAL */}
            {viewingSyllabusPack && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn" onClick={() => setViewingSyllabusPack(null)}>
                    <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
                        {/* Modal Header */}
                        <div className="p-8 border-b border-gray-100 dark:border-slate-800 flex justify-between items-start bg-gray-50/50 dark:bg-slate-800/50">
                            <div>
                                <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider mb-3">
                                    Curriculum Preview
                                </span>
                                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">{viewingSyllabusPack.type}</h2>
                                <p className="text-slate-500 max-w-xl">
                                    This track includes {viewingSyllabusPack.modules.length} comprehensive modules designed to take you from {viewingSyllabusPack.level} to Pro.
                                </p>
                            </div>
                            <button onClick={() => setViewingSyllabusPack(null)} className="p-2 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-full transition-colors">
                                <span className="material-icons-round text-slate-400">close</span>
                            </button>
                        </div>

                        {/* Modal Content - Scrollable */}
                        <div className="flex-1 overflow-y-auto p-8 space-y-8">
                            {viewingSyllabusPack.modules.map((item, idx) => {
                                const mod = item.module;
                                // Respect the status defined in the Pack configuration
                                const isPreviewUnlocked = item.status === 'unlocked';

                                return (
                                    <div key={idx} className={`relative pl-8 ${idx !== viewingSyllabusPack.modules.length - 1 ? 'border-l-2 border-gray-100 dark:border-slate-800 pb-8' : ''}`}>
                                        <div className={`absolute -left-[9px] top-0 w-5 h-5 rounded-full border-4 border-white dark:border-slate-900 ${isPreviewUnlocked ? 'bg-primary ring-4 ring-primary/20' : 'bg-gray-300 dark:bg-slate-700'}`}></div>

                                        <div className={`p-5 rounded-2xl border transition-all ${isPreviewUnlocked ? 'bg-white dark:bg-slate-800 border-primary/20 shadow-lg shadow-primary/5' : 'bg-gray-50 dark:bg-slate-900/50 border-gray-100 dark:border-slate-800 grayscale opacity-75'}`}>
                                            <div className="flex justify-between items-start mb-3">
                                                <h4 className="text-lg font-bold text-slate-900 dark:text-white">{mod.title}</h4>
                                                <span className={`text-xs font-bold px-2 py-1 rounded ${isPreviewUnlocked ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'}`}>
                                                    {isPreviewUnlocked ? 'AVAILABLE' : 'LOCKED'}
                                                </span>
                                            </div>
                                            <p className="text-sm text-slate-500 mb-4">{mod.description}</p>

                                            {/* Lesson Preview */}
                                            {mod.curriculum && mod.curriculum.length > 0 && (
                                                <div className="space-y-2">
                                                    {mod.curriculum.slice(0, 3).map((lesson, lIdx) => (
                                                        <div key={lIdx} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                                                            <span className="material-icons-round text-[14px] text-primary">play_circle_outline</span>
                                                            {lesson.title}
                                                            <span className="text-slate-300">&bull;</span>
                                                            <span>{lesson.duration}</span>
                                                        </div>
                                                    ))}
                                                    {mod.curriculum.length > 3 && (
                                                        <div className="text-xs font-medium text-slate-400 pl-6">
                                                            + {mod.curriculum.length - 3} more lessons
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Modal Footer */}
                        <div className="p-6 border-t border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-end gap-4">
                            <button
                                onClick={() => setViewingSyllabusPack(null)}
                                className="px-6 py-3 font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                            >
                                Close Preview
                            </button>
                            {user?.role !== 'admin' && (
                                <button
                                    onClick={() => {
                                        setSelectedPackId(viewingSyllabusPack._id);
                                        setViewingSyllabusPack(null);
                                    }}
                                    className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 dark:shadow-none transition-all"
                                >
                                    Select This Track
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </main >
    );
}
