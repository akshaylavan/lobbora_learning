import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const WelcomePage = () => {
    const navigate = useNavigate();
    const [clickCount, setClickCount] = useState(0);

    const handleLogoClick = () => {
        const newCount = clickCount + 1;
        setClickCount(newCount);
        if (newCount >= 10) {
            navigate('/admin/login');
        }
    };

    return (
        <div className="min-h-screen bg-[#0A0A0B] flex flex-col md:flex-row font-sans text-slate-300 relative overflow-hidden">
            {/* Ambient background effects matching login pages */}
            <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[128px] pointer-events-none" />
            <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[128px] pointer-events-none" />

            {/* Left Column: Information & About */}
            <div className="flex-1 p-10 md:p-20 flex flex-col justify-center relative z-10 border-r border-white/5 animate-[fadeInLeft_0.8s_ease-out]">

                <div className="max-w-2xl mx-auto md:mx-0 w-full z-10">
                    <h1
                        className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white mb-6 leading-tight tracking-tight cursor-default"
                        onClick={handleLogoClick}
                        title="Welcome to Labbora"
                    >
                        Empower Your Learning Journey with <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">Labbora</span>
                    </h1>
                    <p className="text-lg md:text-xl text-slate-400 mb-12 leading-relaxed">
                        Experience a premium, interactive approach to education. Labbora provides personalized roadmaps, community-driven projects, and comprehensive modules designed to accelerate your career growth and mastery.
                    </p>

                    <div className="grid sm:grid-cols-2 gap-8">
                        <div className="flex items-start gap-4">
                            <div className="w-14 h-14 rounded-2xl bg-purple-500/10 flex-shrink-0 flex items-center justify-center text-purple-400 border border-purple-500/20 shadow-lg shadow-purple-500/10">
                                <span className="material-icons-round text-3xl">route</span>
                            </div>
                            <div>
                                <h3 className="font-bold text-white text-lg mb-1">Structured Paths</h3>
                                <p className="text-slate-400 text-sm leading-relaxed">Clear goals, milestones, and step-by-step interactive roadmaps to guide you.</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex-shrink-0 flex items-center justify-center text-blue-400 border border-blue-500/20 shadow-lg shadow-blue-500/10">
                                <span className="material-icons-round text-3xl">group</span>
                            </div>
                            <div>
                                <h3 className="font-bold text-white text-lg mb-1">Community Hub</h3>
                                <p className="text-slate-400 text-sm leading-relaxed">Collaborate, share solutions, and learn alongside peers in real-time.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right Column: Login Portal */}
            <div className="flex-1 p-10 flex items-center justify-center relative z-10">
                <div className="max-w-md w-full relative bg-black/40 backdrop-blur-xl border border-white/5 rounded-3xl p-10 md:p-14 shadow-2xl animate-[fadeInUp_0.8s_ease-out]">

                    <div className="text-center mb-10">
                        {/* Removed icon as requested */}
                        <h2 className="text-3xl font-bold text-white mb-2">
                            Welcome Back
                        </h2>
                        <p className="text-slate-400 text-sm">
                            Access your student dashboard and resume where you left off.
                        </p>
                    </div>

                    {/* Neat Student Login Button */}
                    <button
                        onClick={() => navigate('/login')}
                        className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-bold rounded-xl py-4 flex items-center justify-center transition-all shadow-lg shadow-purple-500/25 active:scale-[0.98] group"
                    >
                        <span className="text-lg group-hover:-translate-y-0.5 transition-transform flex items-center gap-2">
                            Go to Student Login <span className="material-icons-round text-xl">arrow_right_alt</span>
                        </span>
                    </button>

                    <div className="mt-12 text-center border-t border-white/5 pt-6 text-slate-500 text-xs font-medium uppercase tracking-wider">
                        &copy; {new Date().getFullYear()} Labbora
                    </div>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes fadeInLeft {
                    from { opacity: 0; transform: translateX(-20px); }
                    to { opacity: 1; transform: translateX(0); }
                }
                @keyframes float {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-8px); }
                }
            `}} />
        </div>
    );
};

export default WelcomePage;
