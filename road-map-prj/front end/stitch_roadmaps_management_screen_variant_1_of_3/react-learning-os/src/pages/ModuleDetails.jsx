import { useNavigate, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/Lobbora Logo .svg';


export default function ModuleDetails() {
    const navigate = useNavigate();
    const { id } = useParams();
    const { user } = useAuth();
    const [importantTopicsExpanded, setImportantTopicsExpanded] = useState(true);
    const [module, setModule] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [nextLessonId, setNextLessonId] = useState(null);
    const [isLocked, setIsLocked] = useState(false);
    const [completedLessonIds, setCompletedLessonIds] = useState([]);
    const [completedLessonsCount, setCompletedLessonsCount] = useState(0);
    const [progressPercentage, setProgressPercentage] = useState(0);

    useEffect(() => {
        const fetchModuleAndProgress = async () => {
            try {
                // 1. Fetch Module
                const response = await fetch(`http://localhost:5000/api/roadmaps/module/${id}`);
                if (!response.ok) throw new Error('Failed to fetch module details');
                const modData = await response.json();
                setModule(modData);

                // 2. Calculate Next Lesson (Smart Resume)
                let targetLessonId = null;
                if (modData.curriculum && modData.curriculum.length > 0) {
                    targetLessonId = modData.curriculum[0]._id; // Default to first
                }

                if (user?.username) {
                    try {
                        const userRes = await fetch(`http://localhost:5000/api/user?username=${user.username}`);
                        if (userRes.ok) {
                            const userData = await userRes.json();
                            if (userData.enrollments) {
                                const enrollment = userData.enrollments.find(e =>
                                    e.enrollmentStatus === 'active' &&
                                    e.moduleProgress.some(mp => (mp.module?._id || mp.module) === id)
                                );

                                if (enrollment) {
                                    const modProg = enrollment.moduleProgress.find(mp => (mp.module?._id || mp.module) === id);
                                    if (modProg) {
                                        if (modProg.status === 'locked') {
                                            setIsLocked(true);
                                        }
                                        if (modProg.completedLessons) {
                                            setCompletedLessonIds(modProg.completedLessons);
                                            setCompletedLessonsCount(modProg.completedLessons.length);
                                            const total = modData.curriculum?.length || 1;
                                            setProgressPercentage(Math.round((modProg.completedLessons.length / total) * 100));

                                            // Find first lesson NOT in completedLessons
                                            const firstIncomplete = modData.curriculum.find(l => !modProg.completedLessons.includes(l._id));
                                            if (firstIncomplete) {
                                                targetLessonId = firstIncomplete._id;
                                            } else if (modProg.completedLessons.length >= modData.curriculum.length) {
                                                // All done? Maybe stay on last or go to intro? 
                                                // Let's keep first incomplete logic or default.
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    } catch (err) {
                        console.error("Error fetching progress", err);
                    }
                }

                setNextLessonId(targetLessonId);
                setLoading(false);
            } catch (err) {
                console.error("Error fetching module:", err);
                setError(err.message);
                setLoading(false);
            }
        };

        if (id) {
            fetchModuleAndProgress();
        }
    }, [id, user]);

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <img src={logo} alt="Loading..." className="h-16 w-16 animate-pulse" />
            </div>
        );
    }

    if (error || !module) {
        return (
            <div className="flex h-screen items-center justify-center text-red-500">
                <p>{error || "Module not found"}</p>
            </div>
        );
    }

    if (isLocked) {
        return (
            <div className="flex flex-col h-screen items-center justify-center bg-gray-50 dark:bg-slate-900 text-center px-4">
                <span className="material-icons-round text-6xl text-slate-400 mb-4">lock</span>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Module Locked</h2>
                <p className="text-slate-500 mb-6 font-medium">You need to complete previous modules in your path to unlock this content.</p>
                <button
                    onClick={() => navigate(-1)}
                    className="px-6 py-2 bg-primary text-white rounded-xl font-bold hover:bg-indigo-600 transition-colors shadow-lg shadow-primary/30"
                >
                    Go Back
                </button>
            </div>
        );
    }

    return (
        <main className="flex-1 overflow-y-auto relative w-full scroll-smooth">
            <div className={`absolute top-0 inset-x-0 h-96 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-${module.color}-100/40 via-purple-50/20 to-transparent dark:from-${module.color}-900/20 dark:via-background-dark dark:to-background-dark pointer-events-none z-0`}></div>

            <div className="max-w-7xl mx-auto p-6 lg:p-8 relative z-10">
                {/* Breadcrumb */}
                <nav aria-label="Breadcrumb" className="flex text-sm font-medium text-slate-500 dark:text-slate-400 mb-10">
                    <ol className="inline-flex items-center space-x-2">
                        <li className="hover:text-primary transition-colors cursor-pointer" onClick={() => navigate('/')}>Home</li>
                        <li><span className="material-icons-round text-sm opacity-50">chevron_right</span></li>
                        <li className="hover:text-primary transition-colors cursor-pointer" onClick={() => navigate('/roadmaps')}>Learning Paths</li>
                        <li><span className="material-icons-round text-sm opacity-50">chevron_right</span></li>
                        <li className="text-slate-900 dark:text-white font-semibold">{module.title}</li>
                    </ol>
                </nav>

                {/* Header */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-10">
                    <div className="max-w-3xl">
                        <div className="flex items-center gap-4 mb-3">
                            <h2 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">{module.shortTitle} Module</h2>
                            <span className={`px-3 py-1 rounded-full bg-${module.color}-100 dark:bg-${module.color}-900/30 text-${module.color}-700 dark:text-${module.color}-400 text-xs font-bold uppercase tracking-wide border border-${module.color}-200 dark:border-${module.color}-700/50 shadow-sm`}>Core</span>
                        </div>
                        <p className="text-lg text-slate-600 dark:text-slate-300 leading-relaxed font-light">
                            {module.description}
                        </p>
                    </div>
                    <button
                        onClick={() => {
                            if (nextLessonId) {
                                navigate(`/lessons/${module._id}/${nextLessonId}`);
                            } else {
                                // Fallback
                                navigate(`/lessons/${module._id}/intro`);
                            }
                        }}
                        className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 px-8 py-4 rounded-xl font-bold shadow-xl shadow-slate-200/50 dark:shadow-none flex items-center gap-2 transition-all transform hover:-translate-y-1 active:scale-95 whitespace-nowrap"
                    >
                        {nextLessonId ? 'Continue Learning' : 'Start Learning'}
                        <span className="material-icons-round text-lg">arrow_forward</span>
                    </button>
                </div>

                <div className="grid grid-cols-12 gap-6 lg:gap-8 pb-12">
                    {/* Main Content */}
                    <div className="col-span-12 lg:col-span-8 space-y-8">
                        {/* Why Learn This */}
                        <div className="bg-gradient-to-br from-[#FFFBEB] to-white dark:from-yellow-950/20 dark:to-surface-dark border border-yellow-100 dark:border-yellow-900/30 p-8 rounded-3xl relative overflow-hidden shadow-soft group hover:shadow-lg transition-shadow">
                            <span className="material-icons-round absolute -right-8 -bottom-8 text-[10rem] text-yellow-500/10 dark:text-yellow-500/5 rotate-12 group-hover:rotate-6 transition-transform duration-500">lightbulb</span>
                            <div className="relative z-10">
                                <div className="flex items-center gap-2 mb-4 text-yellow-700 dark:text-yellow-500 font-bold text-xs uppercase tracking-wider">
                                    <span className="material-icons-round text-lg">tips_and_updates</span>
                                    Why Learn This?
                                </div>
                                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">Why is {module.shortTitle} important?</h3>
                                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                                    {module.whyLearn}
                                </p>
                            </div>
                        </div>

                        {/* Curriculum Details */}
                        <div>
                            <div className="flex items-center gap-3 mb-6">
                                <div className="p-2 bg-indigo-50 dark:bg-indigo-500/10 rounded-lg">
                                    <span className="material-icons-round text-primary">format_list_bulleted</span>
                                </div>
                                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Curriculum Details</h3>
                            </div>

                            <div className="space-y-4">
                                {/* Important Topics */}
                                <div className="bg-surface-light dark:bg-surface-dark border border-slate-100 dark:border-slate-700 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                                    <div
                                        className="p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                        onClick={() => setImportantTopicsExpanded(!importantTopicsExpanded)}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-green-50 dark:bg-green-900/20 flex items-center justify-center text-green-600 dark:text-green-400 ring-1 ring-green-100 dark:ring-green-900/40">
                                                <span className="material-icons-round">priority_high</span>
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-slate-900 dark:text-white">{module.shortTitle} Topics</h4>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">Core concepts required for jobs</p>
                                            </div>
                                        </div>
                                        <span className="material-icons-round text-slate-400">
                                            {importantTopicsExpanded ? 'expand_less' : 'expand_more'}
                                        </span>
                                    </div>
                                    {importantTopicsExpanded && (
                                        <div className="px-5 pb-5 pt-2 border-t border-slate-50 dark:border-slate-800/50">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                                                {module.curriculum && module.curriculum.map((topic, index) => {
                                                    const isCompleted = completedLessonIds.includes(topic._id);
                                                    return (
                                                        <div key={index} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 py-1">
                                                            <span className={`material-icons-round text-sm ${isCompleted ? 'text-green-500' : 'text-slate-300'}`}>check_circle</span>
                                                            {topic.title}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Bottom Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Discord Roles */}
                            <div className="bg-surface-light dark:bg-surface-dark p-6 rounded-3xl shadow-soft border border-slate-100 dark:border-slate-700 hover:border-slate-200 dark:hover:border-slate-600 transition-colors flex flex-col h-full">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-10 h-10 rounded-xl bg-[#5865F2]/10 flex items-center justify-center text-[#5865F2] ring-1 ring-[#5865F2]/20">
                                        <span className="material-icons-round text-xl">forum</span>
                                    </div>
                                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">Discord Roles</h3>
                                </div>
                                <div className="space-y-3 flex-grow flex flex-col justify-end">
                                    {(module.discordRoles && module.discordRoles.length > 0) ? (
                                        module.discordRoles.map((role, idx) => {
                                            const colors = [
                                                'bg-blue-500 shadow-blue-500/50',
                                                'bg-purple-500 shadow-purple-500/50',
                                                'bg-orange-500 shadow-orange-500/50',
                                                'bg-emerald-500 shadow-emerald-500/50',
                                                'bg-rose-500 shadow-rose-500/50'
                                            ];
                                            const colorClasses = colors[idx % colors.length];
                                            return (
                                                <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                                                    <div className="flex items-center gap-2">
                                                        <div className={`w-3 h-3 rounded-full shadow-sm ${colorClasses}`}></div>
                                                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{role.roleName}</span>
                                                    </div>
                                                    {role.link ? (
                                                        <a href={role.link} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-[#5865F2] hover:bg-[#5865F2]/10 px-3 py-1.5 rounded-lg transition-colors border border-transparent hover:border-[#5865F2]/20">Join</a>
                                                    ) : (
                                                        <span className="text-xs font-medium text-slate-400 px-3 py-1.5">N/A</span>
                                                    )}
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div className="text-sm text-slate-500 text-center py-4">No Discord roles available.</div>
                                    )}
                                </div>
                            </div>


                            {/* Syntax Reference */}
                            <div className="bg-surface-light dark:bg-surface-dark p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-700 hover:border-slate-200 dark:hover:border-slate-600 transition-colors">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-8 h-8 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                                        <span className="material-icons-round text-lg">code</span>
                                    </div>
                                    <h4 className="font-bold text-slate-700 dark:text-slate-300 text-xs uppercase tracking-wide">Syntax Reference</h4>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    {(module.syntaxReferences && module.syntaxReferences.length > 0) ? (
                                        module.syntaxReferences.map((ref, idx) => (
                                            <a key={idx} className="flex flex-col items-center justify-center p-4 rounded-2xl border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group" href={ref.link} target="_blank" rel="noopener noreferrer">
                                                <div className="w-10 h-10 bg-teal-50 dark:bg-teal-900/20 rounded-xl mb-3 group-hover:scale-110 transition-transform flex items-center justify-center text-teal-600 dark:text-teal-400 font-bold text-xs">
                                                    {ref.icon ? (ref.icon.length > 2 && !ref.icon.includes(' ') ? <span className="material-icons-round">{ref.icon}</span> : ref.icon) : <span className="material-icons-round">description</span>}
                                                </div>
                                                <span className="text-xs font-bold text-slate-600 dark:text-slate-400 text-center">{ref.title}</span>
                                            </a>
                                        ))
                                    ) : (
                                        <div className="col-span-2 text-sm text-slate-500 text-center py-4 border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-xl">No references added.</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Sidebar */}
                    <div className="col-span-12 lg:col-span-4 space-y-6">
                        {/* Progress Card */}
                        <div className="bg-surface-light dark:bg-surface-dark p-6 rounded-3xl shadow-soft border border-slate-100 dark:border-slate-700">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-bold text-slate-900 dark:text-white text-lg">Your Progress</h3>
                                <span className="text-primary font-extrabold text-xl">{progressPercentage}%</span>
                            </div>
                            <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-3 mb-3 overflow-hidden">
                                <div className="bg-primary h-3 rounded-full shadow-[0_0_10px_rgba(79,70,229,0.4)]" style={{ width: `${progressPercentage}%` }}></div>
                            </div>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 text-right">{completedLessonsCount} of {module.curriculum?.length || 0} sub-modules completed</p>
                        </div>

                        {/* Stats Cards */}
                        <div className="space-y-4">
                            <div className="bg-surface-light dark:bg-surface-dark p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col justify-center hover:border-slate-200 transition-colors">
                                <div className="flex items-center gap-2 mb-2 text-xs font-bold text-slate-400 uppercase tracking-wide">
                                    <span className="material-icons-round text-base">schedule</span>
                                    Est. Time
                                </div>
                                <div className="text-2xl font-bold text-slate-900 dark:text-white">{module.estimatedTime}</div>
                                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">Video & Practice</div>
                            </div>

                            <div className="bg-surface-light dark:bg-surface-dark p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col justify-center hover:border-slate-200 transition-colors">
                                <div className="flex items-center gap-2 mb-2 text-xs font-bold text-slate-400 uppercase tracking-wide">
                                    <span className="material-icons-round text-base">signal_cellular_alt</span>
                                    Difficulty
                                </div>
                                <div className="text-2xl font-bold text-slate-900 dark:text-white">{module.level}</div>
                                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">Requires focus</div>
                            </div>
                        </div>

                        {/* Interview Prep */}
                        {module.interviewQuestions && (
                            <div className="bg-surface-light dark:bg-surface-dark p-6 rounded-3xl shadow-soft border border-slate-100 dark:border-slate-700">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center text-purple-600 dark:text-purple-400 ring-1 ring-purple-100 dark:ring-purple-900/40">
                                        <span className="material-icons-round text-xl">help_outline</span>
                                    </div>
                                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">Interview Prep</h3>
                                </div>
                                <div className="space-y-1">
                                    {module.interviewQuestions.map((question, index) => (
                                        <div key={index}>
                                            <div className="group cursor-pointer p-2 -mx-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                                <div className="flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-300 group-hover:text-primary transition-colors">
                                                    <span>{question}</span>
                                                    <span className="material-icons-round text-slate-400 text-lg group-hover:text-primary transition-colors">chevron_right</span>
                                                </div>
                                            </div>
                                            {index < module.interviewQuestions.length - 1 && <div className="h-px bg-slate-100 dark:bg-slate-800 w-full my-2"></div>}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                    </div>
                </div>

                {/* Footer */}
                <div className="mt-8 text-center text-xs font-medium text-slate-400 dark:text-slate-600 pb-8">
                    © 2024 Labbora. All rights reserved.
                </div>
            </div>
        </main>
    );
}
