import { useParams, Link } from 'react-router-dom';

export default function SessionDetails() {
    const { id } = useParams();

    // Mock Data matching SessionHome
    const sessionData = {
        1: {
            title: "Neural Networks Deep Dive",
            category: "AI Master's Roadmap",
            description: "An intensive session breaking down backpropagation and gradient descent. We will go through the mathematics of how weights are updated and implement a simple perceptron from scratch in Python. Bring your questions regarding the chain rule!",
            host: "Sarah Chen",
            hostImage: "https://i.pravatar.cc/150?img=5",
            time: "Tomorrow, 14:00",
            participants: 12,
            match: "98%"
        },
        2: {
            title: "Figma Prototyping Workshop",
            category: "UX Design 101",
            description: "Live collaborative session. We will be designing a mobile app login flow together using Figma's latest interactive components. Validating user inputs and handling error states will be the focus.",
            host: "Marcus Ray",
            hostImage: "https://i.pravatar.cc/150?img=8",
            time: "Happening Now",
            participants: 24,
            match: "92%",
            isLive: true
        },
        3: {
            title: "Calculus II: Series & Sequences",
            category: "Mathematics",
            description: "Reviewing Taylor series expansions and convergence tests before the midterm. We'll solve 5 complex problems together.",
            host: "David Kim",
            hostImage: "https://i.pravatar.cc/150?img=12",
            time: "Today, 18:00",
            participants: 3,
            match: "85%"
        }
    };

    const session = sessionData[id] || {
        title: "Unknown Session",
        category: "General",
        description: "Session details not found.",
        host: "Lobbora Bot",
        time: "TBD",
        participants: 0,
        match: "?"
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto">
                {/* Back Button */}
                <Link to="/sessions" className="flex items-center text-gray-500 hover:text-gray-900 dark:hover:text-white mb-6 transition-colors">
                    <span className="material-icons-round mr-1">arrow_back</span>
                    Back to Sessions
                </Link>

                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                    {/* Header */}
                    <div className="p-8 border-b border-gray-100 dark:border-gray-700 relative">
                        {session.isLive && (
                            <div className="absolute top-8 right-8 flex items-center gap-2 text-red-500 font-bold bg-red-50 dark:bg-red-900/20 px-3 py-1 rounded-full animate-pulse">
                                <span className="material-icons-round text-sm">videocam</span>
                                LIVE
                            </div>
                        )}
                        <span className="inline-block bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 text-sm font-bold px-3 py-1 rounded-full mb-4">
                            {session.category}
                        </span>
                        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-4">{session.title}</h1>

                        <div className="flex flex-wrap items-center gap-6 text-sm text-gray-600 dark:text-gray-400">
                            <div className="flex items-center gap-2">
                                <img src={session.hostImage} alt={session.host} className="w-8 h-8 rounded-full" />
                                <span>Hosted by <span className="font-bold text-gray-900 dark:text-white">{session.host}</span></span>
                            </div>
                            <div className="flex items-center gap-1">
                                <span className="material-icons-round text-lg">calendar_today</span>
                                {session.time}
                            </div>
                            <div className="flex items-center gap-1">
                                <span className="material-icons-round text-lg">group</span>
                                {session.participants} Participants
                            </div>
                            <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
                                <span className="material-icons-round text-lg">verified</span>
                                {session.match} Match
                            </div>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 space-y-6">
                            <div>
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3">About this Session</h3>
                                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                                    {session.description}
                                </p>
                            </div>

                            <div>
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3">What to expect</h3>
                                <ul className="space-y-2">
                                    <li className="flex items-start gap-3">
                                        <span className="material-icons-round text-green-500 mt-0.5">check_circle</span>
                                        <span className="text-gray-600 dark:text-gray-400">Interactive problem solving</span>
                                    </li>
                                    <li className="flex items-start gap-3">
                                        <span className="material-icons-round text-green-500 mt-0.5">check_circle</span>
                                        <span className="text-gray-600 dark:text-gray-400">Peer code review</span>
                                    </li>
                                    <li className="flex items-start gap-3">
                                        <span className="material-icons-round text-green-500 mt-0.5">check_circle</span>
                                        <span className="text-gray-600 dark:text-gray-400">Q&A with the host</span>
                                    </li>
                                </ul>
                            </div>
                        </div>

                        {/* Sidebar */}
                        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-6 space-y-6">
                            <button className="w-full bg-primary hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-indigo-500/30 transition-all flex items-center justify-center gap-2">
                                <span className="material-icons-round">login</span>
                                Join Session
                            </button>
                            <button className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-medium py-3 px-4 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                Add to Calendar
                            </button>

                            <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                                <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-3">Participants</h4>
                                <div className="flex -space-x-2 overflow-hidden py-1">
                                    <img className="inline-block h-8 w-8 rounded-full ring-2 ring-white dark:ring-gray-800" src="https://i.pravatar.cc/150?img=33" alt="" />
                                    <img className="inline-block h-8 w-8 rounded-full ring-2 ring-white dark:ring-gray-800" src="https://i.pravatar.cc/150?img=32" alt="" />
                                    <img className="inline-block h-8 w-8 rounded-full ring-2 ring-white dark:ring-gray-800" src="https://i.pravatar.cc/150?img=31" alt="" />
                                    <img className="inline-block h-8 w-8 rounded-full ring-2 ring-white dark:ring-gray-800" src="https://i.pravatar.cc/150?img=30" alt="" />
                                    <div className="h-8 w-8 rounded-full ring-2 ring-white dark:ring-gray-800 bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs font-bold text-gray-600 dark:text-gray-300">+{session.participants}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
