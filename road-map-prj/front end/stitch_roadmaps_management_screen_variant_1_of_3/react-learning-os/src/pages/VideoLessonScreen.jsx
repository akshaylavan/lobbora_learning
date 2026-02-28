import { useNavigate, useParams } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import DailyQuizWidget from '../components/DailyQuizWidget';

export default function VideoLessonScreen() {
    const navigate = useNavigate();
    const { moduleId, lessonId } = useParams();
    const { user } = useAuth();

    const [lesson, setLesson] = useState(null);
    const [moduleData, setModuleData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isCompleted, setIsCompleted] = useState(false);
    const [completedLessonIds, setCompletedLessonIds] = useState([]);
    const [isModuleLocked, setIsModuleLocked] = useState(false);

    // Notes State
    const [lessonNotes, setLessonNotes] = useState('');
    const [isSavingNotes, setIsSavingNotes] = useState(false);

    // YouTube Player Refs
    const playerRef = useRef(null);
    const apiLoadedRef = useRef(false);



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
                                        if (modProgress.status === 'locked') {
                                            setIsModuleLocked(true);
                                        }
                                        setCompletedLessonIds(modProgress.completedLessons || []);
                                        if (modProgress.completedLessons?.includes(lessonId)) {
                                            setIsCompleted(true);
                                        }
                                        break; // Found the module, no need to check other enrollments
                                    }
                                }
                            }
                        }

                        // Load Notes
                        if (userData.lessonNotes && userData.lessonNotes[lessonId]) {
                            setLessonNotes(userData.lessonNotes[lessonId]);
                        } else {
                            setLessonNotes('');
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
                        navigate(`/lessons/${moduleId}/${nextLesson._id}`);
                    } else {
                        // Case 2: Module Finished -> Check for Next Module
                        // Find the enrollment in the UPDATED user data
                        const enrollment = updatedUser.enrollments?.find(e =>
                            (e.enrollmentStatus === 'active' || e.enrollmentStatus === 'quiz-pending') &&
                            e.moduleProgress.some(mp => (mp.module?._id || mp.module) === moduleId)
                        );

                        if (enrollment) {
                            const modIndex = enrollment.moduleProgress.findIndex(mp => (mp.module?._id || mp.module) === moduleId);

                            if (modIndex !== -1 && modIndex < enrollment.moduleProgress.length - 1) {
                                // Unlock check is handled by backend, so next module SHOULD be unlocked or in proper state
                                const nextModuleId = enrollment.moduleProgress[modIndex + 1].module?._id || enrollment.moduleProgress[modIndex + 1].module;
                                navigate(`/modules/${nextModuleId}`);
                            } else {
                                // Last Module?
                                navigate(`/path-quiz/${enrollment._id}`);
                            }
                        } else {
                            // Fallback
                            navigate(-1);
                        }
                    }
                }
            }
        } catch (err) {
            console.error("Failed to complete lesson", err);
        }
    };

    const handleSaveNotes = async () => {
        if (!user) { console.error("Please log in to save notes."); return; }
        setIsSavingNotes(true);
        try {
            const res = await fetch('http://localhost:5000/api/user/save-notes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: user.username,
                    lessonId,
                    notes: lessonNotes
                })
            });
            if (res.ok) {
                // Optionally show a save toast
                console.log("Notes saved.");
            } else {
                console.error("Failed to save notes.");
            }
        } catch (err) {
            console.error("Failed to save notes", err);
        } finally {
            setIsSavingNotes(false);
        }
    };

    const handleDownloadNotes = (format) => {
        if (!lessonNotes.trim()) { console.error("Notes are empty."); return; }
        if (format === 'txt') {
            const blob = new Blob([lessonNotes], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Notes_${lesson?.title?.replace(/\s+/g, '_') || lessonId}.txt`;
            a.click();
            URL.revokeObjectURL(url);
        } else if (format === 'pdf') {
            const printWindow = window.open('', '_blank');
            printWindow.document.write(`
                <html>
                <head>
                    <title>${lesson?.title || 'Lesson'} Notes</title>
                    <style>
                        body { font-family: sans-serif; padding: 40px; line-height: 1.6; }
                        h1 { color: #333; border-bottom: 2px solid #eee; padding-bottom: 10px; }
                        pre { white-space: pre-wrap; font-family: inherit; font-size: 16px; margin-top: 20px;}
                    </style>
                </head>
                <body>
                    <h1>${lesson?.title || 'LessonNotes'} Notes</h1>
                    <pre>${lessonNotes.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</pre>
                </body>
                </html>
            `);
            printWindow.document.close();
            // Wait for resources to load if any, then print
            setTimeout(() => {
                printWindow.print();
            }, 250);
        }
    };

    if (loading) return <div className="p-10 text-center text-white">Loading Lesson...</div>;
    if (!lesson) return <div className="p-10 text-center text-red-500">Lesson not found</div>;

    if (isModuleLocked) {
        return (
            <div className="flex flex-col h-screen items-center justify-center bg-gray-50 dark:bg-slate-900 text-center px-4">
                <span className="material-icons-round text-6xl text-slate-400 mb-4">lock</span>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Content Locked</h2>
                <p className="text-slate-500 mb-6 font-medium">You need to unlock the module before accessing this lesson.</p>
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

                    {/* Video Transcript Component */}
                    <div className="bg-card-light dark:bg-card-dark rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-slate-900 dark:text-white">Video Transcript</h3>
                            <button className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded text-sm font-medium transition flex items-center gap-1">
                                <span className="material-icons-outlined text-sm">translate</span> Translate
                            </button>
                        </div>
                        <div className="h-64 overflow-y-auto pr-4 space-y-4 text-slate-600 dark:text-slate-300 text-sm leading-relaxed scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-700 relative">
                            <p><strong>0:00</strong> Welcome to {lesson.title}. In this lesson, we will cover the core concepts of this topic.</p>
                            <p><strong>0:45</strong> Let's dive right into the main ideas. As you can see, the first thing we need to understand is how these components interact.</p>
                            <p><strong>2:10</strong> Now that we have the basics down, let's look at a practical example. Follow along to see how it works in practice.</p>
                            <p className="italic text-slate-400 mt-4">Transcript placeholder... (In a real app, this would be a dynamically loaded, synced transcript text)</p>
                        </div>
                    </div>
                </div>

                {/* Right Column - Sidebar */}
                <div className="xl:col-span-4 flex flex-col gap-6">
                    {/* Lesson Notes */}
                    <div className="bg-card-light dark:bg-card-dark rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col overflow-hidden">
                        <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/20">
                            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                <span className="material-icons-outlined text-primary text-sm">edit_note</span>
                                Lesson Notes
                            </h3>
                            <div className="flex gap-1.5">
                                <button onClick={() => handleDownloadNotes('txt')} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-500 transition" title="Download TXT">
                                    <span className="material-icons-outlined text-lg">description</span>
                                </button>
                                <button onClick={() => handleDownloadNotes('pdf')} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-500 transition" title="Download PDF">
                                    <span className="material-icons-outlined text-lg">picture_as_pdf</span>
                                </button>
                                <button onClick={handleSaveNotes} disabled={isSavingNotes} className="ml-1 px-3 py-1 bg-primary hover:bg-indigo-600 text-white rounded text-xs font-bold transition flex items-center gap-1 shadow-sm">
                                    <span className="material-icons-outlined text-sm">save</span>
                                    {isSavingNotes ? '...' : 'Save'}
                                </button>
                            </div>
                        </div>
                        <div className="p-4 bg-white dark:bg-slate-900">
                            <textarea
                                value={lessonNotes}
                                onChange={(e) => setLessonNotes(e.target.value)}
                                placeholder="Type your notes here..."
                                className="w-full h-48 min-h-[100px] bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none resize-y transition overflow-y-auto"
                            />
                        </div>
                    </div>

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

                    {/* Daily Quiz Widget for Streaks */}
                    {user?.role !== 'admin' && (
                        <div className="mt-6">
                            <DailyQuizWidget />
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
