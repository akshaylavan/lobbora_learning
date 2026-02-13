import { useNavigate, useParams } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';

export default function VideoLessonScreen() {
    const navigate = useNavigate();
    const { moduleId, lessonId } = useParams();
    const { user } = useAuth();

    const [lesson, setLesson] = useState(null);
    const [moduleData, setModuleData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isCompleted, setIsCompleted] = useState(false);
    const [completedLessonIds, setCompletedLessonIds] = useState([]);

    // YouTube Player Refs
    const playerRef = useRef(null);
    const apiLoadedRef = useRef(false);

    // Quiz State
    const [streakData, setStreakData] = useState({ current: 0, max: 0 });
    const [dailyQuiz, setDailyQuiz] = useState(null);
    const [quizSubmitted, setQuizSubmitted] = useState(false);
    const [selectedOption, setSelectedOption] = useState(null);
    const [quizMessage, setQuizMessage] = useState(null);

    useEffect(() => {
        const fetchQuiz = async () => {
            if (!user?.username) return;
            try {
                const quizRes = await fetch(`http://localhost:5000/api/daily-quiz?username=${user.username}`);
                if (quizRes.ok) {
                    const qData = await quizRes.json();

                    // Safe streak handling
                    let safeStreak = { current: 0, max: 0 };
                    if (qData.streak) {
                        if (typeof qData.streak === 'object') safeStreak = qData.streak;
                        else if (typeof qData.streak === 'number') safeStreak = { current: qData.streak, max: qData.streak };
                    }

                    setStreakData(safeStreak);
                    setDailyQuiz(qData.quiz);
                    if (qData.quiz.solved) setQuizSubmitted(true);
                }
            } catch (e) {
                console.error("Quiz fetch error", e);
            }
        };
        fetchQuiz();
    }, [user?.username]);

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

    useEffect(() => {
        // Load YouTube API Script
        if (!window.YT) {
            const tag = document.createElement('script');
            tag.src = "https://www.youtube.com/iframe_api";
            const firstScriptTag = document.getElementsByTagName('script')[0];
            firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

            window.onYouTubeIframeAPIReady = () => {
                apiLoadedRef.current = true;
            };
        } else {
            apiLoadedRef.current = true;
        }

        const fetchLessonData = async () => {
            // Reset State for New Lesson
            setLoading(true); // Should be true while fetching
            setIsCompleted(false);
            if (playerRef.current) {
                // Try to pause or destroy to be clean
                try { playerRef.current.destroy(); } catch (e) { /* ignore */ }
                playerRef.current = null;
            }

            try {
                // 1. Fetch Module
                const res = await fetch(`http://localhost:5000/api/modules/${moduleId}`);
                if (!res.ok) throw new Error("Failed to fetch module");
                const mod = await res.json();
                setModuleData(mod);

                // 2. Find Lesson
                const foundLesson = mod.curriculum.find(l => l._id === lessonId);
                setLesson(foundLesson || { title: "Lesson Not Found", duration: "0:00" });

                // 3. Check Completion Status
                if (user?.username) {
                    const userRes = await fetch(`http://localhost:5000/api/user?username=${user.username}`);
                    if (userRes.ok) {
                        const userData = await userRes.json();
                        if (userData.enrollments) {
                            for (const enrollment of userData.enrollments) {
                                if (enrollment.enrollmentStatus === 'active' && enrollment.moduleProgress) {
                                    const modProgress = enrollment.moduleProgress.find(m => (m.module?._id || m.module) === moduleId);
                                    if (modProgress) {
                                        setCompletedLessonIds(modProgress.completedLessons || []);
                                        if (modProgress.completedLessons?.includes(lessonId)) {
                                            setIsCompleted(true);
                                        }
                                        break; // Found the module, no need to check other enrollments
                                    }
                                }
                            }
                        }
                    }
                }
                setLoading(false);

                // 4. Track Activity (Update Resume Context)
                if (foundLesson && user?.username) {
                    try {
                        const trackRes = await fetch('http://localhost:5000/api/user/track-activity', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                username: user.username,
                                moduleId,
                                lessonId: foundLesson._id
                            })
                        });
                        if (trackRes.ok) console.log("Activity tracked");
                    } catch (e) {
                        console.warn("Tracking failed", e);
                    }
                }

            } catch (err) {
                console.error(err);
                setLoading(false);
            }
        };
        fetchLessonData();
    }, [moduleId, lessonId, user]);

    // Initialize/Update Player when Lesson Changes
    useEffect(() => {
        if (!lesson?.youtubeLink || loading) return;

        let videoId = null;
        try {
            if (lesson.youtubeLink.includes('v=')) {
                videoId = lesson.youtubeLink.split('v=')[1].split('&')[0];
            } else if (lesson.youtubeLink.includes('youtu.be/')) {
                videoId = lesson.youtubeLink.split('youtu.be/')[1].split('?')[0];
            } else if (lesson.youtubeLink.includes('embed/')) {
                videoId = lesson.youtubeLink.split('embed/')[1].split('?')[0];
            }
        } catch (e) {
            console.warn("Error parsing YouTube ID", e);
        }

        if (!videoId) return;

        const initPlayer = () => {
            if (window.YT && window.YT.Player) {
                // Destroy existing if any (clean switch between lessons)
                if (playerRef.current) {
                    try { playerRef.current.destroy(); } catch (e) { console.warn("Player destroy info", e); }
                }

                playerRef.current = new window.YT.Player('youtube-player', {
                    height: '100%',
                    width: '100%',
                    videoId: videoId,
                    playerVars: {
                        'playsinline': 1,
                        'rel': 0,
                        'origin': window.location.origin,
                        'enablejsapi': 1
                    },
                    events: {
                        'onStateChange': (event) => {
                            // YT.PlayerState.ENDED === 0
                            if (event.data === 0) {
                                handleMarkComplete();
                            }
                        }
                    }
                });
            } else {
                // Retry if API not ready
                setTimeout(initPlayer, 500);
            }
        };

        initPlayer();

        return () => {
            // Cleanup if unmounting
            if (playerRef.current) {
                // Cannot destroy strictly in unmount sometimes if script removed, but good practice
            }
        };
    }, [lesson, loading]);

    const handleMarkComplete = async () => {
        // Prevent double marking
        if (isCompleted) return;

        try {
            const res = await fetch('http://localhost:5000/api/user/complete-lesson', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: user.username,
                    moduleId,
                    lessonId
                })
            });

            if (res.ok) {
                const updatedUser = await res.json();
                setIsCompleted(true);

                // Auto-Advance Logic
                if (moduleData && moduleData.curriculum) {
                    const currentIndex = moduleData.curriculum.findIndex(l => l._id === lessonId);

                    // Case 1: Next Lesson in SAME Module
                    if (currentIndex !== -1 && currentIndex < moduleData.curriculum.length - 1) {
                        const nextLesson = moduleData.curriculum[currentIndex + 1];
                        if (window.confirm("Lesson Complete! Proceed to next lesson?")) {
                            navigate(`/lessons/${moduleId}/${nextLesson._id}`);
                        }
                    } else {
                        // Case 2: Module Finished -> Check for Next Module
                        // Find the enrollment in the UPDATED user data
                        const enrollment = updatedUser.enrollments?.find(e =>
                            e.enrollmentStatus === 'active' &&
                            e.moduleProgress.some(mp => (mp.module?._id || mp.module) === moduleId)
                        );

                        if (enrollment) {
                            const modIndex = enrollment.moduleProgress.findIndex(mp => (mp.module?._id || mp.module) === moduleId);

                            if (modIndex !== -1 && modIndex < enrollment.moduleProgress.length - 1) {
                                // Unlock check is handled by backend, so next module SHOULD be unlocked or in proper state
                                const nextModuleId = enrollment.moduleProgress[modIndex + 1].module?._id || enrollment.moduleProgress[modIndex + 1].module;

                                if (window.confirm("Module Completed! Continue to the next module?")) {
                                    // Navigate to Next Module Details
                                    navigate(`/modules/${nextModuleId}`);
                                } else {
                                    navigate(-1);
                                }
                            } else {
                                // Last Module?
                                if (window.confirm("Congratulations! You have completed the entire learning path! Return to Dashboard?")) {
                                    navigate('/dashboard');
                                }
                            }
                        } else {
                            // Fallback
                            if (window.confirm("Module Complete! Return to Learning Path?")) {
                                navigate(-1);
                            }
                        }
                    }
                }
            }
        } catch (err) {
            console.error("Failed to complete lesson", err);
        }
    };

    if (loading) return <div className="p-10 text-center text-white">Loading Lesson...</div>;
    if (!lesson) return <div className="p-10 text-center text-red-500">Lesson not found</div>;

    return (
        <div className="bg-background-light dark:bg-background-dark text-slate-800 dark:text-slate-100 min-h-screen flex flex-col transition-colors duration-300">
            <main className="flex-grow p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto w-full grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* Left Column - Main Content */}
                <div className="xl:col-span-8 flex flex-col gap-6">
                    {/* Video Player Container */}
                    <div className="relative bg-black rounded-2xl overflow-hidden shadow-xl group aspect-video">
                        {lesson.youtubeLink ? (
                            <div id="youtube-player" className="w-full h-full"></div>
                        ) : (
                            <>
                                <img
                                    alt="Abstract Network Background"
                                    className="absolute inset-0 w-full h-full object-cover opacity-60"
                                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuAmSdRbNuBpdrwI0b5pbgEfTer87M3uG36DKzOpzU3FPFjFYNlDQxff02vIc6Ob1pnT1Saho1kf-VFUrM705NYK80A077gbperKzrtsCvn_hu75rWMxZ0KfvLru5Ljbc2HD8eMY13OSozV-L1DANYw26-UZRqJeCariMz94RMUZjCth_5hvuot_7eQWphgazbpMtzeD66QubM2CUxG9mau-5o-qbqLkChW3vq_X4C1i_6LvKvjWQo18ZDNL9NDa3SajaK2bar6Dqew"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent"></div>
                                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                                    <span className="material-icons-outlined text-6xl text-white/50">play_circle_outline</span>
                                    <p className="text-white/70 mt-4">Video Content Placeholder</p>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Video Info */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card-light dark:bg-card-dark p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">{lesson.title}</h1>
                            <p className="text-slate-500 dark:text-slate-400 text-sm">{moduleData?.title} • {lesson.duration || "10 mins"}</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={handleMarkComplete}
                                disabled={isCompleted}
                                className={`flex items-center gap-2 px-5 py-2.5 font-semibold rounded-xl transition-colors ${isCompleted
                                    ? 'bg-green-100 text-green-700 cursor-default'
                                    : 'bg-indigo-50 dark:bg-indigo-900/30 text-primary hover:bg-indigo-100 dark:hover:bg-indigo-900/50'
                                    }`}
                            >
                                <span className="material-icons-outlined">{isCompleted ? 'check_circle' : 'check_circle_outline'}</span>
                                {isCompleted ? 'Completed' : 'Mark Complete'}
                            </button>
                        </div>
                    </div>

                    {/* Transcript and Doubt Section (Static for now, but keeping layout) */}
                    <div className="bg-card-light dark:bg-card-dark rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 p-6">
                        <h3 className="font-bold text-slate-900 dark:text-white mb-4">Lesson Notes</h3>
                        <p className="text-slate-600 dark:text-slate-300">
                            Here you would see the detailed notes or transcript for <strong>{lesson.title}</strong>.
                        </p>
                    </div>
                </div>

                {/* Right Column - Sidebar */}
                <div className="xl:col-span-4 flex flex-col gap-6">
                    {/* Curriculum Sidebar */}
                    <div className="bg-card-light dark:bg-card-dark rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col max-h-[600px] overflow-hidden">
                        <div className="p-5 border-b border-slate-100 dark:border-slate-700">
                            <h3 className="font-bold text-slate-900 dark:text-white">Module Content</h3>
                        </div>
                        <div className="flex-grow overflow-y-auto p-2">
                            {moduleData?.curriculum?.map((l, idx) => {
                                const isLessonCompleted = completedLessonIds.includes(l._id);
                                return (
                                    <div
                                        key={idx}
                                        onClick={() => navigate(`/lessons/${moduleId}/${l._id}`)}
                                        className={`p-3 rounded-lg flex items-center gap-3 cursor-pointer transition-colors ${l._id === lessonId
                                            ? 'bg-primary/10 text-primary border border-primary/20'
                                            : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 border border-transparent'
                                            }`}
                                    >
                                        <span className={`material-icons-outlined text-sm ${isLessonCompleted ? 'text-green-500' : ''}`}>
                                            {isLessonCompleted ? 'check_circle' : 'play_circle_outline'}
                                        </span>
                                        <span className={`text-sm font-medium line-clamp-1 ${l._id === lessonId ? 'font-bold' : ''}`}>
                                            {l.title}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* DAILY QUIZ MINI CARD */}
                    {dailyQuiz && (
                        <div className="bg-gradient-to-br from-indigo-900 to-purple-900 rounded-2xl p-5 shadow-lg text-white border border-indigo-500/30 relative overflow-hidden">
                            {/* Background decoration */}
                            <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                                <span className="material-icons-outlined text-6xl">psychology</span>
                            </div>

                            <div className="relative z-10">
                                <div className="flex items-center gap-2 mb-4">
                                    <span className="material-icons-round text-yellow-400 text-base">local_fire_department</span>
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-200">Daily Challenge</h3>
                                </div>

                                {!quizSubmitted ? (
                                    <>
                                        <p className="text-sm font-medium mb-4 leading-relaxed text-indigo-50">{dailyQuiz.question}</p>
                                        <div className="space-y-2.5">
                                            {dailyQuiz.options.map((opt, idx) => (
                                                <button
                                                    key={idx}
                                                    onClick={() => { setSelectedOption(opt); setQuizMessage(null); }}
                                                    className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition-all flex items-center gap-3 border
                                                        ${selectedOption === opt
                                                            ? 'bg-white border-white text-indigo-900 font-bold shadow-md'
                                                            : 'bg-indigo-800/40 border-indigo-700/50 hover:bg-indigo-800/60 text-indigo-100'
                                                        }`}
                                                >
                                                    <div className={`w-4 h-4 shrink-0 rounded-full border flex items-center justify-center
                                                        ${selectedOption === opt ? 'border-indigo-600' : 'border-indigo-300/50'}
                                                    `}>
                                                        {selectedOption === opt && <div className="w-2 h-2 rounded-full bg-indigo-600"></div>}
                                                    </div>
                                                    <span className="line-clamp-2">{opt}</span>
                                                </button>
                                            ))}
                                        </div>
                                        {quizMessage && (
                                            <div className={`mt-3 text-xs font-bold ${quizMessage.includes("Correct") ? "text-green-300" : "text-red-300"}`}>
                                                {quizMessage}
                                            </div>
                                        )}
                                        <button
                                            onClick={handleQuizSubmit}
                                            disabled={!selectedOption}
                                            className="mt-4 w-full py-2.5 bg-green-500 hover:bg-green-400 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg shadow-md transition-all flex items-center justify-center gap-2"
                                        >
                                            Submit Answer <span className="material-icons-round text-sm">send</span>
                                        </button>
                                    </>
                                ) : (
                                    <div className="text-center py-4 bg-indigo-800/30 rounded-xl border border-indigo-700/50">
                                        <div className="inline-flex items-center justify-center w-12 h-12 bg-green-500/20 rounded-full mb-3 ring-4 ring-green-500/10">
                                            <span className="material-icons-round text-green-400 text-2xl">check</span>
                                        </div>
                                        <h4 className="text-base font-bold text-white mb-1">Streak Updated!</h4>
                                        <p className="text-xs text-indigo-200 mb-3">Great job keeping up.</p>

                                        <div className="inline-flex items-center gap-2 bg-black/20 px-4 py-1.5 rounded-full">
                                            <span className="text-lg font-bold text-yellow-400">{streakData?.current || 0}</span>
                                            <span className="text-xs text-indigo-200 font-medium uppercase tracking-wide">Day Streak</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
