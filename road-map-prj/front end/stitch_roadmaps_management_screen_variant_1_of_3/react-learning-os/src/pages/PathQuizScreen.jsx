import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/Lobbora Logo .svg';


export default function PathQuizScreen() {
    const { enrollmentId } = useParams();
    const { user, login } = useAuth(); // Assuming login or updateUser handles user context updates, or you can just re-fetch
    const navigate = useNavigate();

    const [quizData, setQuizData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitLoading, setSubmitLoading] = useState(false);
    const [answers, setAnswers] = useState({});
    const [result, setResult] = useState(null);

    useEffect(() => {
        if (!user || !enrollmentId) return;

        const fetchQuiz = async () => {
            try {
                const res = await fetch(`http://localhost:5000/api/path-quiz/${enrollmentId}?username=${user.username}`);
                if (!res.ok) throw new Error("Failed to fetch path quiz");
                const data = await res.json();
                setQuizData(data);

                if (data.submitted) {
                    setResult(data);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchQuiz();
    }, [user, enrollmentId]);

    const handleOptionSelect = (qIdx, option) => {
        if (quizData?.submitted || result) return;
        setAnswers(prev => ({ ...prev, [qIdx]: option }));
    };

    const handleSubmit = async () => {
        if (!quizData || !quizData.questions) return;

        // Ensure all questions are answered
        const allAnswered = quizData.questions.every((_, idx) => answers[idx]);
        if (!allAnswered) {
            console.error("Please answer all questions before submitting.");
            return;
            return;
        }

        setSubmitLoading(true);
        try {
            // Need to convert object map of answers to array format expected by backend
            const answersArray = quizData.questions.map((_, idx) => answers[idx]);

            const res = await fetch(`http://localhost:5000/api/path-quiz/${enrollmentId}/submit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: user.username,
                    answers: answersArray
                })
            });

            if (res.ok) {
                const data = await res.json();
                setResult(data);
                // Also update the local quiz data to show correct answers
                setQuizData(data.quiz);
            } else {
                console.error("Failed to submit quiz.");
            }
        } catch (err) {
            console.error("Submit failed", err);
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleRetake = async () => {
        if (!window.confirm("This will clear your current answers and generate a new quiz. Proceed?")) return;
        setSubmitLoading(true);
        try {
            const res = await fetch(`http://localhost:5000/api/path-quiz/${enrollmentId}/retake?username=${user.username}`, {
                method: 'POST'
            });
            if (res.ok) {
                // Reload the page to fetch the new quiz
                window.location.reload();
            } else {
                console.error("Failed to reset quiz.");
            }
        } catch (err) {
            console.error("Retake failed", err);
        } finally {
            setSubmitLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
                <img src={logo} alt="Loading..." className="h-16 w-16 animate-pulse" />
            </div>
        );
    }

    if (!quizData || !quizData.questions) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xl text-slate-500">Could not load Path Quiz. Maybe it's not ready yet!</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900 pt-10 pb-20 px-4 pt-20">
            <div className="max-w-4xl mx-auto">
                <div className="text-center mb-10">
                    <span className="material-icons-outlined text-5xl text-primary mb-4">school</span>
                    <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white mb-2">Final MCQ Test</h1>
                    <p className="text-lg text-slate-500 max-w-2xl mx-auto">
                        This is your final assessment of {quizData.questions.length || 30} questions for a total of 100 marks. Pass to unlock your completion certificate and advance to the next level.
                    </p>
                </div>

                {result && (
                    <div className={`p-8 rounded-2xl mb-10 shadow-lg text-center ${result.passed ? 'bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800' : 'bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800'}`}>
                        <span className={`material-icons-round text-6xl mb-4 ${result.passed ? 'text-green-500' : 'text-red-500'}`}>
                            {result.passed ? 'workspace_premium' : 'sentiment_dissatisfied'}
                        </span>
                        <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                            {result.passed ? 'Path Completed Successfully!' : 'Quiz Failed'}
                        </h2>
                        <p className="text-xl font-medium text-slate-700 dark:text-slate-300">
                            Score: {result.score} / 100
                        </p>
                        <p className="mt-4 text-slate-600 dark:text-slate-400">
                            {result.message}
                        </p>
                        {result.passed ? (
                            <button
                                onClick={() => navigate('/roadmaps')}
                                className="mt-6 px-6 py-3 bg-primary text-white rounded-xl font-bold hover:bg-indigo-600 transition-colors shadow-lg"
                            >
                                Enroll in New Path
                            </button>
                        ) : (
                            <button
                                onClick={handleRetake}
                                disabled={submitLoading}
                                className="mt-6 px-6 py-3 bg-primary text-white rounded-xl font-bold hover:bg-indigo-600 transition-colors shadow-lg"
                            >
                                {submitLoading ? 'Resetting...' : 'Try Again'}
                            </button>
                        )}
                        <button
                            onClick={() => navigate('/dashboard')}
                            className="mt-6 ml-4 px-6 py-3 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-white rounded-xl font-bold hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
                        >
                            Return to Dashboard
                        </button>
                    </div>
                )}

                <div className="space-y-6">
                    {quizData.questions.map((q, qIdx) => {
                        // User's answer exists either locally (if not submitted) or from backend (if submitted)
                        const currentAnswer = answers[qIdx] || q.userAnswer;
                        const isCorrect = q.correctAnswer === currentAnswer;

                        return (
                            <div key={qIdx} className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-8">
                                <div className="flex gap-4">
                                    <div className="flex-shrink-0 w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center font-bold text-lg">
                                        {qIdx + 1}
                                    </div>
                                    <div className="flex-grow">
                                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">
                                            {q.question}
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {q.options.map((opt, oIdx) => {
                                                const isSelected = currentAnswer === opt;
                                                // After submission, highlight correct answer even if they missed it
                                                const isActualCorrect = result && q.correctAnswer === opt;
                                                const showCorrect = result && isSelected && isCorrect;
                                                const showWrong = result && isSelected && !isCorrect;

                                                let styleClass = "border-slate-200 dark:border-slate-700 hover:border-primary text-slate-700 dark:text-slate-300";

                                                if (result) {
                                                    if (isActualCorrect || showCorrect) {
                                                        styleClass = "border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 font-bold";
                                                    } else if (showWrong) {
                                                        styleClass = "border-red-500 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400";
                                                    } else {
                                                        styleClass = "border-slate-200 dark:border-slate-700 opacity-50";
                                                    }
                                                } else if (isSelected) {
                                                    styleClass = "border-primary bg-primary/5 text-primary font-bold";
                                                }

                                                return (
                                                    <button
                                                        key={oIdx}
                                                        onClick={() => handleOptionSelect(qIdx, opt)}
                                                        disabled={quizData.submitted || result}
                                                        className={`p-4 rounded-xl border-2 flex items-center gap-4 text-left transition-all relative ${styleClass}`}
                                                    >
                                                        <span className="w-8 h-8 flex-shrink-0 bg-white/50 dark:bg-black/20 text-slate-700 dark:text-slate-300 rounded flex items-center justify-center font-bold">
                                                            {String.fromCharCode(65 + oIdx)}
                                                        </span>
                                                        <span className="flex-1">{opt}</span>
                                                        {result && (isActualCorrect || showCorrect) && (
                                                            <span className="material-icons-round text-green-500 flex-shrink-0">check_circle</span>
                                                        )}
                                                        {result && showWrong && (
                                                            <span className="material-icons-round text-red-500 flex-shrink-0">cancel</span>
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {!result && (
                    <div className="mt-12 text-center bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-700">
                        <p className="text-slate-500 mb-6 font-medium">Review your answers carefully before submitting. You cannot change them later.</p>
                        <button
                            onClick={handleSubmit}
                            disabled={submitLoading}
                            className={`px-10 py-4 text-white text-lg rounded-xl font-bold transition-transform transform hover:scale-105 shadow-xl ${submitLoading ? 'bg-slate-400 cursor-not-allowed' : 'bg-gradient-to-r from-primary to-indigo-600'}`}
                        >
                            {submitLoading ? 'Submitting Test...' : 'Submit Path Test'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
