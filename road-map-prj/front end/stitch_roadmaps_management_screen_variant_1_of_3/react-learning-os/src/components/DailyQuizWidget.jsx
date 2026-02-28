import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function DailyQuizWidget() {
    const { user } = useAuth();
    const [quizData, setQuizData] = useState(null);
    const [streakData, setStreakData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedOption, setSelectedOption] = useState(null);
    const [submitLoading, setSubmitLoading] = useState(false);
    const [feedback, setFeedback] = useState(null);

    useEffect(() => {
        if (!user?.username) return;

        const fetchDailyQuiz = async () => {
            try {
                const res = await fetch(`http://localhost:5000/api/daily-quiz?username=${user.username}`);
                if (res.ok) {
                    const data = await res.json();
                    setQuizData(data.quiz);
                    setStreakData(data.streak);
                }
            } catch (err) {
                console.error("Failed to fetch daily quiz", err);
            } finally {
                setLoading(false);
            }
        };

        fetchDailyQuiz();
    }, [user]);

    const handleSubmit = async () => {
        if (!selectedOption || submitLoading || quizData?.solved) return;
        setSubmitLoading(true);
        setFeedback(null);

        try {
            const res = await fetch(`http://localhost:5000/api/daily-quiz/submit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: user.username,
                    answer: selectedOption
                })
            });

            if (res.ok) {
                const data = await res.json();
                setFeedback({ isCorrect: data.correct, message: data.message });
                if (data.correct) {
                    setQuizData(prev => ({ ...prev, solved: true, correctAnswer: selectedOption }));
                    setStreakData(data.streak);
                }
            }
        } catch (err) {
            console.error("Submit failed", err);
        } finally {
            setSubmitLoading(false);
        }
    };

    if (loading) {
        return <div className="p-4 text-center text-slate-500">Loading daily quiz...</div>;
    }

    if (!quizData) {
        return null; // hide if failed
    }

    return (
        <div className="bg-card-light dark:bg-card-dark rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 p-5 flex flex-col mt-6">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span className="material-icons-outlined text-yellow-500">local_fire_department</span>
                    Daily Streak Challenge
                </h3>
                <div className="text-sm font-bold text-orange-500 bg-orange-50 dark:bg-orange-900/20 px-3 py-1 rounded-full">
                    {streakData?.current || 0} Day Streak
                </div>
            </div>

            {quizData.solved ? (
                <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-100 dark:border-green-800/50">
                    <span className="material-icons-round text-4xl text-green-500 mb-2">check_circle</span>
                    <p className="text-slate-800 dark:text-slate-200 font-bold mb-1">Awesome Work!</p>
                    <p className="text-sm text-slate-500">You maintained your streak today. Come back tomorrow for the next challenge.</p>
                </div>
            ) : (
                <>
                    <p className="text-sm text-slate-500 mb-1 font-medium">{quizData.topic}</p>
                    <p className="text-slate-800 dark:text-slate-200 font-semibold mb-4 leading-relaxed tracking-tight">
                        {quizData.question}
                    </p>

                    <div className="flex flex-col gap-2">
                        {quizData.options?.map((opt, idx) => (
                            <button
                                key={idx}
                                onClick={() => setSelectedOption(opt)}
                                disabled={submitLoading}
                                className={`p-3 rounded-xl border flex items-center gap-3 text-left text-sm font-medium transition-all ${selectedOption === opt
                                    ? 'border-primary bg-primary/5 text-primary'
                                    : 'border-slate-200 dark:border-slate-700 hover:border-primary/50 text-slate-700 dark:text-slate-300'
                                    }`}
                            >
                                <span className={`w-6 h-6 rounded flex items-center justify-center shrink-0 font-bold ${selectedOption === opt ? 'bg-primary text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                                    {String.fromCharCode(65 + idx)}
                                </span>
                                {opt}
                            </button>
                        ))}
                    </div>

                    {feedback && (
                        <p className={`mt-3 text-sm font-medium ${feedback.isCorrect ? 'text-green-500' : 'text-red-500'}`}>
                            {feedback.message}
                        </p>
                    )}

                    <button
                        onClick={handleSubmit}
                        disabled={!selectedOption || submitLoading}
                        className="mt-4 w-full py-2.5 bg-primary text-white rounded-xl font-bold hover:bg-indigo-600 disabled:opacity-50 transition-colors"
                    >
                        {submitLoading ? 'Checking...' : 'Submit Answer'}
                    </button>
                </>
            )}
        </div>
    );
}
