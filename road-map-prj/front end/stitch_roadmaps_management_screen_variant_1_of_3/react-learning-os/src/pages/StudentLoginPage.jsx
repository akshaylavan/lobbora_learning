import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const StudentLoginPage = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({ username: '', password: '', name: '', email: '' });
    const [error, setError] = useState('');
    const { login, signup } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');

        if (isLogin) {
            const result = login(formData.username, formData.password, 'student');
            if (!result.success) setError(result.message);
        } else {
            if (!formData.username || !formData.password) {
                setError("All fields required");
                return;
            }
            signup(formData);
        }
    };

    return (
        <div className="min-h-screen bg-[#0A0A0B] flex items-center justify-center p-4 relative">
            {/* Ambient background effects */}
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-[128px]"></div>
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-[128px]"></div>

            <div className="w-full max-w-md bg-black/40 backdrop-blur-xl border border-white/5 p-8 rounded-3xl shadow-2xl relative z-10">
                <div className="text-center mb-8">
                    <div className="inline-block p-3 rounded-2xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 mb-4 border border-white/10">
                        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></svg>
                    </div>
                    <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                        {isLogin ? 'Welcome Back' : 'Join Lobbora'}
                    </h2>
                    <p className="text-slate-500 mt-2">
                        {isLogin ? 'Continue your learning journey' : 'Start building your future today'}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {!isLogin && (
                        <>
                            <div>
                                <input
                                    type="text"
                                    name="name"
                                    placeholder="Full Name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    className="w-full bg-white/5 border border-white/10 text-white px-5 py-3.5 rounded-xl focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 outline-none transition-all placeholder:text-slate-600"
                                />
                            </div>
                            <div>
                                <input
                                    type="email"
                                    name="email"
                                    placeholder="Email Address"
                                    value={formData.email}
                                    onChange={handleChange}
                                    className="w-full bg-white/5 border border-white/10 text-white px-5 py-3.5 rounded-xl focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 outline-none transition-all placeholder:text-slate-600"
                                />
                            </div>
                        </>
                    )}

                    <div>
                        <input
                            type="text"
                            name="username"
                            placeholder={isLogin ? "Username (try 'student')" : "Username"}
                            value={formData.username}
                            onChange={handleChange}
                            className="w-full bg-white/5 border border-white/10 text-white px-5 py-3.5 rounded-xl focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 outline-none transition-all placeholder:text-slate-600"
                        />
                    </div>

                    <div>
                        <input
                            type="password"
                            name="password"
                            placeholder={isLogin ? "Password (try '1234')" : "Create Password"}
                            value={formData.password}
                            onChange={handleChange}
                            className="w-full bg-white/5 border border-white/10 text-white px-5 py-3.5 rounded-xl focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 outline-none transition-all placeholder:text-slate-600"
                        />
                    </div>

                    {isLogin && (
                        <div className="flex justify-end">
                            <button type="button" className="text-sm text-purple-400 hover:text-purple-300">
                                Forgot password?
                            </button>
                        </div>
                    )}

                    {error && (
                        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-bold py-4 rounded-xl transition-all transform active:scale-95 shadow-lg shadow-purple-500/25"
                    >
                        {isLogin ? 'Sign In' : 'Create Account'}
                    </button>
                </form>

                <div className="mt-8 text-center">
                    <p className="text-slate-500 text-sm">
                        {isLogin ? "Don't have an account?" : "Already have an account?"}
                        <button
                            onClick={() => setIsLogin(!isLogin)}
                            className="ml-2 text-white font-medium hover:underline"
                        >
                            {isLogin ? 'Sign up' : 'Log in'}
                        </button>
                    </p>
                </div>

                <div className="mt-6 text-center border-t border-white/5 pt-6">
                    <button onClick={() => navigate('/welcome')} className="text-slate-500 hover:text-white text-sm transition-colors">
                        ← Back to Portal Selection
                    </button>
                </div>
            </div>
        </div>
    );
};

export default StudentLoginPage;
