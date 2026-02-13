import { useState, useEffect } from "react";
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GoogleCalendarWidget from '../components/GoogleCalendarWidget';

export default function LearningPathDashboard() {
    const navigate = useNavigate();
    const { pathId } = useParams();
    const { user } = useAuth();
    const [streakData, setStreakData] = useState({ current: 0, max: 0 });
    const [pack, setPack] = useState(null);
    const [userProgress, setUserProgress] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [dailyQuiz, setDailyQuiz] = useState(null);
    const [quizSubmitted, setQuizSubmitted] = useState(false);
    const [selectedOption, setSelectedOption] = useState(null);
    const [quizMessage, setQuizMessage] = useState(null);
    const [quizLoading, setQuizLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // 1. Fetch Pack
                const packRes = await fetch(`http://localhost:5000/api/roadmaps/pack/${pathId}`);
                if (!packRes.ok) throw new Error('Failed to fetch learning path');
                const packData = await packRes.json();
                setPack(packData);

                // 2. Fetch User Progress & Quiz
                if (user?.username) {
                    const userRes = await fetch(`http://localhost:5000/api/user?username=${user.username}`);
                    if (userRes.ok) {
                        const userData = await userRes.json();
                        if (userData.enrollments) {
                            const enrollment = userData.enrollments.find(e => e.activeTrack?.toString() === pathId || e.pack === pathId);
                            if (enrollment) {
                                setUserProgress(enrollment.moduleProgress);
                            }
                        }
                    }

                    // Fetch Quiz
                    const quizRes = await fetch(`http://localhost:5000/api/daily-quiz?username=${user.username}`);
                    if (quizRes.ok) {
                        const qData = await quizRes.json();
                        setStreakData(qData.streak);
                        setDailyQuiz(qData.quiz);
                        if (qData.quiz.solved) setQuizSubmitted(true);
                    }
                    setQuizLoading(false);
                }

                setLoading(false);
            } catch (err) {
                console.error("Error fetching data:", err);
                setError(err.message);
                setLoading(false);
                setQuizLoading(false);
            }
        };

        if (pathId) {
            fetchData();
        }
    }, [pathId, user]);

    const handleQuizSubmit = async () => {
        if (!selectedOption) return;
        try {
            const res = await fetch('http://localhost:5000/api/daily-quiz/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user.username, answer: selectedOption })
            });
            const data = await res.json();

            if (data.correct) {
                setStreakData(data.streak);
                setQuizSubmitted(true);
                setQuizMessage("Correct! Streak updated.");
            } else {
                setQuizMessage("Incorrect, try again!");
            }
        } catch (e) { console.error(e); }
    };

    // ... (getStatusBadge remains same) ...

    // ... (logic for combinedModules remains same) ...
    // Instead of pack.modules.map directly, we map and merge status
    const combinedModules = pack?.modules.map(item => {
        const module = item.module;
        // Find user status
        // Check both ID formats just in case
        const progEntry = userProgress?.find(p => (p.module?._id || p.module) === (module.id || module._id));
        return {
            ...item, // defaults
            status: progEntry?.status || item.status, // Override with user status
            progress: progEntry?.completedLessons?.length && module.totalLessons
                ? Math.round((progEntry.completedLessons.length / module.totalLessons) * 100)
                : 0,
            completedLessons: progEntry?.completedLessons?.length || 0,
            totalLessons: module.curriculum?.length || 0 // Use curriculum length
        };
    }) || [];

    const getStatusBadge = (status) => {
        switch (status) {
            case 'completed':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] uppercase tracking-wider font-bold bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-400 border border-green-100 dark:border-green-500/20">
                        <span className="material-symbols-outlined text-[14px]">check_circle</span>
                        Done
                    </span>
                );
            case 'in-progress':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] uppercase tracking-wider font-bold bg-primary/10 text-primary border border-primary/10">
                        <span className="material-symbols-outlined text-[14px] animate-spin">sync</span>
                        In Progress
                    </span>
                );
            case 'unlocked':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] uppercase tracking-wider font-bold bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400 border border-blue-100 dark:border-blue-500/20">
                        <span className="material-symbols-outlined text-[14px]">lock_open</span>
                        Available
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] uppercase tracking-wider font-bold text-gray-400 dark:text-gray-500 bg-gray-200/50 dark:bg-gray-800 border border-transparent">
                        <span className="material-symbols-outlined text-[14px]">lock</span>
                        Locked
                    </span>
                );
        }
    };

    if (loading) {
        return (
            <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 flex justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </main>
        );
    }

    if (error || !pack) {
        return (
            <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 text-center text-red-500">
                {error || "Learning Path not found"}
            </main>
        );
    }

    // Determine completion percentage based on modules
    const totalModules = pack.modules.length;
    const completedModules = pack.modules.filter(m => m.status === 'completed').length;
    const pathProgress = totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0;

    return (
        <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
            {/* BREADCRUMB */}
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                <div className="flex items-center text-sm text-text-muted-light dark:text-text-muted-dark font-medium">
                    <button onClick={() => navigate('/')} className="hover:text-primary transition-colors">Home</button>
                    <span className="mx-2 text-gray-300 dark:text-gray-700">/</span>
                    <button onClick={() => navigate('/roadmaps')} className="hover:text-primary transition-colors">Roadmaps</button>
                    <span className="mx-2 text-gray-300 dark:text-gray-700">/</span>
                    <span className="text-gray-900 dark:text-white font-semibold">{pack.type || "Learning Path"}</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-8 space-y-10">
                    {/* DAILY QUIZ SECTION */}
                    {dailyQuiz && (
                        <section className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-[2rem] p-8 md:p-10 shadow-xl text-white relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-8 opacity-10">
                                <span className="material-symbols-outlined text-[120px]">psychology</span>
                            </div>

                            <div className="relative z-10 flex flex-col md:flex-row gap-10 items-start">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
                                            <span className="material-symbols-outlined text-yellow-300">local_fire_department</span>
                                        </div>
                                        <h3 className="text-sm font-bold uppercase tracking-widest text-indigo-100">Daily Streak Challenge</h3>
                                    </div>

                                    <h2 className="text-3xl font-bold mb-2">
                                        {quizSubmitted ? "Target Achieved!" : "Keep your streak alive!"}
                                    </h2>
                                    <p className="text-indigo-100 mb-6 max-w-lg">
                                        {quizSubmitted
                                            ? "Great job! You've completed your daily knowledge check. Come back tomorrow to grow your streak."
                                            : `Answer this question about "${dailyQuiz.topic}" to maintain your learning momentum.`
                                        }
                                    </p>

                                    {!quizSubmitted ? (
                                        <div className="bg-white/10 rounded-xl p-6 backdrop-blur-md border border-white/10">
                                            <p className="text-lg font-medium mb-4">{dailyQuiz.question}</p>
                                            <div className="space-y-3">
                                                {dailyQuiz.options.map((opt, idx) => (
                                                    <button
                                                        key={idx}
                                                        onClick={() => {
                                                            setSelectedOption(opt);
                                                            setQuizMessage(null);
                                                        }}
                                                        className={`w-full text-left px-4 py-3 rounded-lg transition-all flex items-center gap-3
                                                        ${selectedOption === opt
                                                                ? 'bg-white text-indigo-900 font-semibold shadow-lg'
                                                                : 'bg-indigo-900/30 hover:bg-indigo-800/50 text-indigo-100'
                                                            }`}
                                                    >
                                                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center
                                                        ${selectedOption === opt ? 'border-indigo-600' : 'border-indigo-300/50'}
                                                    `}>
                                                            {selectedOption === opt && <div className="w-2.5 h-2.5 rounded-full bg-indigo-600"></div>}
                                                        </div>
                                                        {opt}
                                                    </button>
                                                ))}
                                            </div>
                                            {quizMessage && (
                                                <div className={`mt-4 text-sm font-bold ${quizMessage.includes("Correct") ? "text-green-300" : "text-red-300"}`}>
                                                    {quizMessage}
                                                </div>
                                            )}
                                            <button
                                                onClick={handleQuizSubmit}
                                                disabled={!selectedOption}
                                                className="mt-6 w-full py-3 bg-green-500 hover:bg-green-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-lg shadow-lg flex items-center justify-center gap-2 transition-colors"
                                            >
                                                Submit Answer <span className="material-symbols-outlined">send</span>
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="inline-flex items-center gap-2 bg-green-500/20 text-green-300 px-4 py-2 rounded-lg border border-green-500/30">
                                            <span className="material-symbols-outlined">check_circle</span>
                                            <span>Daily Goal Complete</span>
                                        </div>
                                    )}
                                </div>

                                {/* STREAK DISPLAY */}
                                <div className="flex flex-col items-center justify-center bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/10 min-w-[150px]">
                                    <span className="text-indigo-200 text-xs font-bold uppercase tracking-widest mb-2">Current Streak</span>
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-6xl font-extrabold text-white leading-none">
                                            {streakData?.current || 0}
                                        </span>
                                        <span className="text-xl text-indigo-300 font-medium">
                                            / <span className="text-sm">{streakData?.max || 0}</span>
                                        </span>
                                    </div>
                                    <span className="text-sm text-indigo-200 mt-2">Days</span>
                                </div>
                            </div>
                        </section>
                    )}
                    {/* ACTIVE TRACK SECTION */}
                    <section className="bg-white dark:bg-surface-dark rounded-[2rem] p-8 md:p-10 shadow-soft border border-gray-100 dark:border-gray-800 relative overflow-hidden group hover:border-primary/20 transition-all duration-500">
                        <div className="absolute -top-[20%] -right-[10%] w-[600px] h-[600px] bg-gradient-to-br from-primary/5 to-accent-purple/5 rounded-full blur-[100px] opacity-60 pointer-events-none"></div>
                        <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-white via-transparent to-transparent dark:from-surface-dark pointer-events-none"></div>

                        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-10">
                            <div className="max-w-2xl space-y-6">
                                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wide border border-primary/10">
                                    <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                                    </span>
                                    Active Track
                                </div>

                                <div>
                                    <h2 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 tracking-tight mb-4">
                                        {pack.type}
                                    </h2>
                                    <p className="text-text-muted-light dark:text-text-muted-dark text-lg leading-relaxed max-w-xl">
                                        {pack.description || "Master the concepts in this learning path."}
                                    </p>
                                </div>

                                <div className="flex flex-wrap gap-3 pt-2">
                                    <span className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700/50 px-4 py-2 rounded-xl">
                                        <span className="material-symbols-outlined text-[18px] text-gray-400">layers</span> {pack.careerTags?.[0] || "General"}
                                    </span>
                                    <span className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700/50 px-4 py-2 rounded-xl">
                                        <span className="material-symbols-outlined text-[18px] text-gray-400">signal_cellular_alt</span> {pack.level}
                                    </span>
                                    <span className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700/50 px-4 py-2 rounded-xl">
                                        <span className="material-symbols-outlined text-[18px] text-gray-400">schedule</span> {pack.duration}
                                    </span>
                                </div>
                            </div>

                            {/* PROGRESS CIRCLE */}
                            <div className="flex-shrink-0 relative flex items-center justify-center p-4">
                                <div className="absolute inset-0 bg-primary/20 blur-[40px] rounded-full"></div>
                                <svg className="w-48 h-48 transform -rotate-90 drop-shadow-lg relative z-10">
                                    <circle className="text-gray-100 dark:text-gray-800" cx="96" cy="96" fill="transparent" r="84" stroke="currentColor" strokeLinecap="round" strokeWidth="10"></circle>
                                    <circle
                                        className="text-primary transition-all duration-1000 ease-out"
                                        cx="96" cy="96" fill="transparent" r="84"
                                        stroke="currentColor"
                                        strokeDasharray="527"
                                        strokeDashoffset={527 - (527 * pathProgress) / 100}
                                        strokeLinecap="round" strokeWidth="10"
                                    ></circle>
                                </svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-20">
                                    <span className="text-5xl font-bold text-gray-900 dark:text-white tracking-tight">{pathProgress}%</span>
                                    <span className="text-xs uppercase font-bold text-text-muted-light dark:text-text-muted-dark tracking-widest mt-1">Complete</span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* LEARNING MODULES */}
                    <div>
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-baseline gap-3">
                                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Learning Modules</h3>
                                <span className="text-sm text-text-muted-light dark:text-text-muted-dark font-medium hidden sm:inline-block">{pack.modules.length} modules in this track</span>
                            </div>
                            <div className="flex bg-gray-100 dark:bg-surface-dark p-1 rounded-xl border border-gray-200 dark:border-gray-700">
                                <button className="p-2 text-gray-900 dark:text-white bg-white dark:bg-gray-700 shadow-sm rounded-lg transition-all">
                                    <span className="material-symbols-outlined text-[20px]">grid_view</span>
                                </button>
                                <button className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg transition-colors">
                                    <span className="material-symbols-outlined text-[20px]">view_list</span>
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {combinedModules.map((item) => {
                                const module = item.module;
                                const status = item.status;
                                return (
                                    <article
                                        key={module.id || module._id}
                                        className={`rounded-[1.25rem] p-6 shadow-md border transition-all duration-300 group flex flex-col h-full relative overflow-hidden
                                        ${status === 'in-progress'
                                                ? 'bg-white dark:bg-surface-dark shadow-glow border-2 border-primary/20 dark:border-primary/20 hover:border-primary ring-4 ring-primary/5 cursor-pointer'
                                                : status === 'completed'
                                                    ? 'bg-white dark:bg-surface-dark border-gray-100 dark:border-gray-800 hover:shadow-xl hover:translate-y-[-4px] cursor-pointer'
                                                    : status === 'locked'
                                                        ? 'bg-gray-50/80 dark:bg-surface-dark/40 border-gray-100 dark:border-gray-800 opacity-80 cursor-not-allowed'
                                                        : 'bg-white dark:bg-surface-dark border-gray-100 dark:border-gray-800 hover:shadow-lg hover:border-primary/30 cursor-pointer'
                                            }`}
                                        onClick={() => {
                                            if (status !== 'locked') {
                                                navigate(`/modules/${module.id || module._id}`);
                                            }
                                        }}
                                    >
                                        <div className="flex justify-between items-start mb-5">
                                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-xl border
                                        ${status === 'in-progress' || status === 'completed' || status === 'unlocked'
                                                    ? `bg-${module.color}-50 dark:bg-${module.color}-900/20 text-${module.color}-600 dark:text-${module.color}-400 border-${module.color}-100 dark:border-${module.color}-500/20`
                                                    : 'bg-gray-200/50 dark:bg-gray-800 text-gray-400 dark:text-gray-500 border-transparent'
                                                }`}>
                                                {module.shortTitle?.length <= 4 ? module.shortTitle : <span className="material-symbols-outlined text-[24px]">{module.icon}</span>}
                                            </div>
                                            {getStatusBadge(status)}
                                        </div>

                                        <h4 className="text-xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-primary transition-colors">
                                            {module.title}
                                        </h4>
                                        <p className="text-sm text-text-muted-light dark:text-text-muted-dark leading-relaxed mb-6 flex-1">
                                            {module.description}
                                        </p>

                                        <div className="mt-auto pt-4 border-t border-gray-50 dark:border-gray-700/50">
                                            {status !== 'locked' ? (
                                                <>
                                                    {status === 'in-progress' && (
                                                        <div className="flex justify-between text-xs font-bold text-primary mb-2">
                                                            <span>{module.progress}% COMPLETE</span>
                                                        </div>
                                                    )}
                                                    <div className="h-2 w-full bg-gray-100 dark:bg-gray-700 rounded-full mb-3 overflow-hidden">
                                                        <div
                                                            className={`h-full rounded-full w-[${module.progress || 0}%] ${status === 'completed' ? 'bg-green-500' : 'bg-primary shadow-[0_0_15px_rgba(59,130,246,0.6)]'}`}
                                                            style={{ width: `${module.progress || 0}%` }}
                                                        ></div>
                                                    </div>
                                                    <div className="flex justify-between items-center text-sm font-medium">
                                                        <span className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wide">{module.completedLessons || 0}/{module.totalLessons || 0} Lessons</span>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                navigate(`/modules/${module.id || module._id}`);
                                                            }}
                                                            className="text-gray-900 dark:text-white hover:text-primary dark:hover:text-primary transition-colors flex items-center gap-1 group/btn font-semibold text-xs uppercase tracking-wide"
                                                        >
                                                            {status === 'completed' ? 'Review' : status === 'in-progress' ? 'Continue' : 'Start'} <span className="material-symbols-outlined text-[16px] group-hover/btn:translate-x-1 transition-transform">arrow_forward</span>
                                                        </button>
                                                    </div>
                                                </>
                                            ) : (
                                                <div className="flex justify-between items-center pt-2">
                                                    <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Upcoming</span>
                                                    <span className="material-symbols-outlined text-gray-300">lock</span>
                                                </div>
                                            )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </div>

                    <div className="h-20"></div>
                </div>

                <div className="lg:col-span-4 space-y-6">
                    <GoogleCalendarWidget />
                </div>
            </div>
        </main>
    );
}
