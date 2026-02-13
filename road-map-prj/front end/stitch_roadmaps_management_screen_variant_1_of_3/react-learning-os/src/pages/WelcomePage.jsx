import React from 'react';
import { useNavigate } from 'react-router-dom';

const WelcomePage = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
            {/* Background Elements */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-500/20 rounded-full blur-[100px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-500/20 rounded-full blur-[100px]" />
            </div>

            <div className="max-w-4xl w-full relative z-10">
                <div className="text-center mb-16">
                    <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 tracking-tight">
                        Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">Lobbora</span>
                    </h1>
                    <p className="text-xl text-slate-400 max-w-2xl mx-auto">
                        Your premier platform for interactive learning roadmaps and community collaboration. Choose your portal to get started.
                    </p>
                </div>

                <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto">
                    {/* Admin/Staff Card */}
                    <div
                        onClick={() => navigate('/admin/login')}
                        className="group relative bg-slate-800/50 backdrop-blur-xl border border-slate-700 rounded-2xl p-8 hover:bg-slate-800/80 transition-all duration-300 cursor-pointer hover:border-indigo-500/50 hover:shadow-2xl hover:shadow-indigo-500/20"
                    >
                        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl" />
                        <div className="relative">
                            <div className="w-14 h-14 bg-indigo-500/20 rounded-xl flex items-center justify-center mb-6 text-indigo-400 group-hover:scale-110 transition-transform">
                                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-shield-check"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" /><path d="m9 12 2 2 4-4" /></svg>
                            </div>
                            <h2 className="text-2xl font-bold text-white mb-3">Admin & Staff</h2>
                            <p className="text-slate-400">Access the command center, manage roadmaps, and oversee student progress.</p>
                            <div className="mt-6 flex items-center text-indigo-400 font-medium group-hover:translate-x-2 transition-transform">
                                Enter Portal <span className="ml-2">→</span>
                            </div>
                        </div>
                    </div>

                    {/* Student Card */}
                    <div
                        onClick={() => navigate('/login')}
                        className="group relative bg-slate-800/50 backdrop-blur-xl border border-slate-700 rounded-2xl p-8 hover:bg-slate-800/80 transition-all duration-300 cursor-pointer hover:border-purple-500/50 hover:shadow-2xl hover:shadow-purple-500/20"
                    >
                        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl" />
                        <div className="relative">
                            <div className="w-14 h-14 bg-purple-500/20 rounded-xl flex items-center justify-center mb-6 text-purple-400 group-hover:scale-110 transition-transform">
                                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-graduation-cap"><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></svg>
                            </div>
                            <h2 className="text-2xl font-bold text-white mb-3">Students</h2>
                            <p className="text-slate-400">Access your learning paths, track progress, and join the community.</p>
                            <div className="mt-6 flex items-center text-purple-400 font-medium group-hover:translate-x-2 transition-transform">
                                Start Learning <span className="ml-2">→</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mt-12 text-center text-slate-500 text-sm">
                    &copy; {new Date().getFullYear()} Lobbora Learning OS. All rights reserved.
                </div>
            </div>
        </div>
    );
};

export default WelcomePage;
