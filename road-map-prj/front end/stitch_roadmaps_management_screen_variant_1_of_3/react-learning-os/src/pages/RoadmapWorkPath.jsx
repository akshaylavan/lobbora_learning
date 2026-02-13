import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RoadmapWorkPath() {
    const { roadmapId, packId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [roadmap, setRoadmap] = useState(null);
    const [pack, setPack] = useState(null);
    const [loading, setLoading] = useState(true);

    const [userProgress, setUserProgress] = useState(null);
    const [overallProgress, setOverallProgress] = useState(0);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch Roadmap
                const res = await fetch(`http://localhost:5000/api/roadmaps/${roadmapId}`);
                if (!res.ok) throw new Error("Failed to fetch roadmap");
                const data = await res.json();
                setRoadmap(data);
                const foundPack = data.packs.find(p => p._id === packId);
                setPack(foundPack);

                // Fetch User Progress
                if (user?.username) {
                    const userRes = await fetch(`http://localhost:5000/api/user?username=${user.username}`);
                    if (userRes.ok) {
                        const userData = await userRes.json();
                        if (userData.enrollments) {
                            const enrollment = userData.enrollments.find(e =>
                                (e.roadmap?._id || e.roadmap) === roadmapId &&
                                (e.activeTrack?.toString() === packId || e.pack === packId)
                            );

                            if (enrollment) {
                                setUserProgress(enrollment.moduleProgress || []);
                                setOverallProgress(enrollment.progressPercentage || 0);
                            }
                        }
                    }
                }
                setLoading(false);
            } catch (err) {
                console.error(err);
                setLoading(false);
            }
        };
        fetchData();
    }, [roadmapId, packId, user?.username]);

    if (loading) return <div className="p-10 text-center">Loading Path...</div>;
    if (!roadmap || !pack) return <div className="p-10 text-center text-red-500">Path not found</div>;

    return (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            {/* Header */}
            <div className="mb-10 text-center relative">
                <span className="inline-block bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-4">
                    Active Learning Path
                </span>
                <h1 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4">
                    {roadmap.title}: {pack.type}
                </h1>
                <p className="text-slate-500 max-w-2xl mx-auto mb-6">
                    {pack.depth} &bull; {pack.duration} &bull; {pack.modules.length} Modules
                </p>

                {/* Global Progress Bar */}
                <div className="max-w-md mx-auto mb-8">
                    <div className="flex justify-between items-end mb-2">
                        <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Total Progress</span>
                        <span className="text-2xl font-bold text-primary">{overallProgress}%</span>
                    </div>
                    <div className="h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-primary rounded-full transition-all duration-1000 ease-out relative overflow-hidden"
                            style={{ width: `${overallProgress}%` }}
                        >
                            <div className="absolute inset-0 bg-white/20 w-full h-full animate-[shimmer_2s_infinite]"></div>
                        </div>
                    </div>
                </div>

                <div className="mt-8">
                    <button
                        className="px-8 py-3 bg-primary hover:bg-indigo-700 text-white font-bold rounded-2xl shadow-lg shadow-primary/30 transition-all flex items-center gap-2 mx-auto"
                        onClick={() => {
                            document.getElementById('modules-list').scrollIntoView({ behavior: 'smooth' });
                        }}
                    >
                        <span className="material-icons-round">play_arrow</span>
                        Proceed to Work Path
                    </button>
                </div>
            </div>

            {/* Modules List */}
            <div id="modules-list" className="space-y-4 max-w-4xl mx-auto">
                {pack.modules.map((item, idx) => {
                    const mod = item.module;

                    // Determine Status
                    const progressEntry = userProgress?.find(p => (p.module?._id || p.module) === mod._id);
                    const status = progressEntry?.status || 'locked';
                    const isLocked = status === 'locked';
                    const isCompleted = status === 'completed';

                    return (
                        <div
                            key={idx}
                            onClick={() => {
                                if (!isLocked) navigate(`/modules/${mod._id}`);
                            }}
                            className={`
                                relative p-6 rounded-2xl border transition-all
                                ${isLocked
                                    ? 'bg-gray-50 dark:bg-slate-900 border-gray-200 dark:border-slate-800 opacity-75 cursor-not-allowed'
                                    : isCompleted
                                        ? 'bg-green-50/50 dark:bg-green-900/10 border-green-200 dark:border-green-800 hover:shadow-md cursor-pointer'
                                        : 'bg-white dark:bg-slate-800 border-gray-100 dark:border-slate-700 shadow-sm hover:shadow-md hover:border-primary/50 cursor-pointer group'}
                            `}
                        >
                            {isLocked && (
                                <div className="absolute top-4 right-4">
                                    <span className="material-icons-round text-slate-400">lock</span>
                                </div>
                            )}

                            {isCompleted && (
                                <div className="absolute top-4 right-4">
                                    <span className="material-icons-round text-green-500">check_circle</span>
                                </div>
                            )}

                            <div className="flex items-start gap-4">
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold transition-colors ${isLocked ? 'bg-gray-200 text-gray-500'
                                        : isCompleted ? 'bg-green-500 text-white'
                                            : 'bg-slate-100 dark:bg-slate-700 text-slate-500 group-hover:bg-primary group-hover:text-white'
                                    }`}>
                                    {isCompleted ? <span className="material-icons-round">check</span> : idx + 1}
                                </div>
                                <div className="flex-1">
                                    <div className="flex justify-between items-start">
                                        <h3 className={`text-lg font-bold transition-colors ${isLocked ? 'text-gray-500' : 'text-slate-900 dark:text-white group-hover:text-primary'}`}>
                                            {mod.title || "Module Title"}
                                        </h3>
                                        {!isLocked && (
                                            <span className={`text-xs font-semibold px-2 py-1 rounded ${isCompleted ? 'bg-green-100 text-green-700' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'
                                                }`}>
                                                {isCompleted ? 'Completed' : mod.estimatedTime || "1 Week"}
                                            </span>
                                        )}
                                    </div>
                                    <p className={`mt-2 text-sm line-clamp-2 ${isLocked ? 'text-gray-400' : 'text-slate-500'}`}>
                                        {mod.description || "Master the core concepts with hands-on exercises and projects."}
                                    </p>

                                    {!isLocked && (
                                        <div className="mt-4 flex items-center gap-4 text-xs font-medium text-slate-400">
                                            <span className="flex items-center gap-1">
                                                <span className="material-icons-round text-sm">menu_book</span>
                                                {mod.curriculum?.length || 0} Lessons
                                            </span>
                                            {progressEntry && (
                                                <span className="flex items-center gap-1 text-primary">
                                                    <span className="material-icons-round text-sm">donut_large</span>
                                                    {progressEntry.completedLessons?.length || 0} / {mod.curriculum?.length || 0} Done
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    {/* Detailed Syllabus List - Only show if unlocked */}
                                    {!isLocked && mod.curriculum?.length > 0 && (
                                        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-slate-700">
                                            <h5 className="text-xs font-bold uppercase text-slate-400 mb-2">Syllabus</h5>
                                            <ul className="space-y-1">
                                                {mod.curriculum.map((lesson, lIdx) => {
                                                    // Check if lesson is completed
                                                    const isLessonDone = progressEntry?.completedLessons?.includes(lesson._id);
                                                    return (
                                                        <li
                                                            key={lIdx}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                navigate(`/lessons/${mod._id}/${lesson._id}`);
                                                            }}
                                                            className={`flex items-center gap-2 text-sm cursor-pointer transition-colors py-1 ${isLessonDone ? 'text-green-600 dark:text-green-400' : 'text-slate-600 dark:text-slate-300 hover:text-primary'
                                                                }`}
                                                        >
                                                            <span className={`material-icons-round text-xs ${isLessonDone ? 'text-green-500' : 'text-indigo-400'}`}>
                                                                {isLessonDone ? 'check_circle' : 'play_circle_outline'}
                                                            </span>
                                                            <span className={isLessonDone ? 'line-through opacity-75' : ''}>{lesson.title}</span>
                                                            {lesson.duration && <span className="text-xs text-slate-400">({lesson.duration})</span>}
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </main>
    );
}
