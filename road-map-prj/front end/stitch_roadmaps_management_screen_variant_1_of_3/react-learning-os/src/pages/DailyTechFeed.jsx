import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/Lobbora Logo .svg';


const API_KEY = '8db13ebea2905e24e4148812201f051d';
// Fetch more initially to allow "refresh" to show new cached items
const NEWS_API_URL = `https://gnews.io/api/v4/top-headlines?category=technology&country=in&lang=en&max=10&apikey=${API_KEY}`;
const JOBS_API_URL = `https://gnews.io/api/v4/search?q="hiring" OR "job openings" OR "careers" in technology&lang=en&max=10&apikey=${API_KEY}`;

export default function DailyTechFeed() {
    const { user } = useAuth();
    const [activeView, setActiveView] = useState('latest'); // latest, saved

    // Pools (All fetched data)
    const [articlePool, setArticlePool] = useState([]);
    const [jobPool, setJobPool] = useState([]);

    // Displayed Subsets
    const [displayedArticles, setDisplayedArticles] = useState([]);
    const [displayedJobs, setDisplayedJobs] = useState([]);

    const [bookmarks, setBookmarks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Fetch User Bookmarks
    useEffect(() => {
        if (user?.username) {
            fetch(`http://localhost:5000/api/user?username=${user.username}`)
                .then(res => res.json())
                .then(data => {
                    if (data.bookmarkedNews) setBookmarks(data.bookmarkedNews);
                })
                .catch(err => console.error("Failed to fetch bookmarks", err));
        }
    }, [user]);

    // Tech keyword matching for auto-tagging
    const getCategoryFromTitle = (title) => {
        const t = title.toLowerCase();
        if (t.includes('ai') || t.includes('gpt') || t.includes('intelligence')) return { name: 'Artificial Intelligence', color: 'blue', icon: 'psychology' };
        if (t.includes('apple') || t.includes('iphone') || t.includes('mac')) return { name: 'Apple Ecosystem', color: 'slate', icon: 'phone_iphone' };
        if (t.includes('crypto') || t.includes('bitcoin') || t.includes('blockchain')) return { name: 'Web3 & Crypto', color: 'orange', icon: 'currency_bitcoin' };
        if (t.includes('security') || t.includes('hack') || t.includes('breach')) return { name: 'Cybersecurity', color: 'red', icon: 'security' };
        if (t.includes('cloud') || t.includes('aws') || t.includes('azure')) return { name: 'Cloud Computing', color: 'indigo', icon: 'cloud' };
        if (t.includes('google') || t.includes('android')) return { name: 'Google & Android', color: 'green', icon: 'android' };
        return { name: 'Tech Industry', color: 'slate', icon: 'newspaper' };
    };

    const getImpactLevel = (title, desc) => {
        const text = (title + desc).toLowerCase();
        if (text.includes('launch') || text.includes('announce') || text.includes('major')) return { label: 'High Impact', color: 'red', icon: 'bolt' };
        if (text.includes('update') || text.includes('feature')) return { label: 'Medium Impact', color: 'blue', icon: 'trending_up' };
        return { label: 'General News', color: 'emerald', icon: 'article' };
    };

    // Extended Fallback Data
    const MOCK_ARTICLES = [
        {
            title: "NVIDIA Reveals Next-Gen Blackwell AI Chips",
            description: "The new architecture promises 30x performance for LLM inference, marking a massive leap for generative AI hardware.",
            image: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&q=80&w=800",
            url: "https://nvidianews.nvidia.com/",
            source: { name: "NVIDIA News" },
            publishedAt: new Date().toISOString()
        },
        {
            title: "SpaceX Starship: Successful Orbital Test Flight",
            description: "The massive rocket achieved orbit for the first time, paving the way for future lunar and martian missions.",
            image: "https://images.unsplash.com/photo-1517976487492-5750f3195933?auto=format&fit=crop&q=80&w=800",
            url: "https://www.spacex.com/updates",
            source: { name: "SpaceNews" },
            publishedAt: new Date(Date.now() - 1800000).toISOString()
        },
        {
            title: "Android 15 Developer Preview: What's New?",
            description: "Google's latest OS update focuses on battery efficiency, satellite connectivity, and enhanced privacy controls.",
            image: "https://images.unsplash.com/photo-1605236453806-6ff36851218e?auto=format&fit=crop&q=80&w=800",
            url: "https://android-developers.googleblog.com/",
            source: { name: "Android Central" },
            publishedAt: new Date(Date.now() - 3600000).toISOString()
        },
        {
            title: "The Future of EV Batteries: Solid State Breakthrough",
            description: "Toyota announces plans to mass-produce solid-state batteries with 700-mile range by 2027.",
            image: "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&q=80&w=800",
            url: "https://www.theverge.com/transportation",
            source: { name: "The Verge" },
            publishedAt: new Date(Date.now() - 10800000).toISOString()
        },
        {
            title: "Python 3.13: JIT Compiler Enabled by Default",
            description: "The latest release brings major performance boosts with the new JIT compiler, making it viable for high-performance computing.",
            image: "https://images.unsplash.com/photo-1526379095098-d400fd0bf935?auto=format&fit=crop&q=80&w=800",
            url: "https://www.python.org/",
            source: { name: "Python.org" },
            publishedAt: new Date(Date.now() - 14400000).toISOString()
        },
        {
            title: "OpenAI releases GPT-5 Developer Preview",
            description: "New capabilities in reasoning and coding. Early access is now open for enterprise tier users.",
            image: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&q=80&w=800",
            url: "https://openai.com/blog",
            source: { name: "OpenAI Blog" },
            publishedAt: new Date().toISOString()
        },
        {
            title: "Meta Quest 4 Rumors: Eye Tracking Standard",
            description: "Leaks suggest the next consumer headset will feature foveated rendering as a standard feature.",
            image: "https://images.unsplash.com/photo-1622979135225-d2ba269fb1bd?auto=format&fit=crop&q=80&w=800",
            url: "https://www.uploadvr.com",
            source: { name: "UploadVR" },
            publishedAt: new Date(Date.now() - 7200000).toISOString()
        },
        {
            title: "React 19 Server Components Stable Release",
            description: "The React team announces the stable release of RSC, changing how we build modern web apps.",
            image: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&q=80&w=800",
            url: "https://react.dev/blog",
            source: { name: "React Blog" },
            publishedAt: new Date().toISOString()
        }
    ];

    const MOCK_JOBS = [
        {
            title: "Google is hiring for Gemini AI Team",
            description: "New openings for Senior Research Scientists in London and Mountain View focused on multimodal models.",
            url: "https://careers.google.com",
            source: { name: "Google Careers" },
            publishedAt: new Date().toISOString()
        },
        {
            title: "Netflix Engineering: Backend Roles Open",
            description: "Join the team scaling the world's leading entertainment service. Remote options available.",
            url: "https://jobs.netflix.com",
            source: { name: "Netflix Tech Blog" },
            publishedAt: new Date().toISOString()
        },
        {
            title: "Tesla Autopilot Team Expansion",
            description: "Seeking Computer Vision engineers to accelerate FSD beta rollout.",
            url: "https://www.tesla.com/careers",
            source: { name: "Tesla" },
            publishedAt: new Date().toISOString()
        },
        {
            title: "Microsoft Azure: Cloud Architect",
            description: "Help enterprise customers migrate to the cloud. Value based hiring for solution architects.",
            url: "https://careers.microsoft.com",
            source: { name: "Microsoft Careers" },
            publishedAt: new Date().toISOString()
        },
        {
            title: "Spotify: Machine Learning Engineer needed",
            description: "Work on the recommendation engine that powers Discover Weekly.",
            url: "https://www.lifeatspotify.com/",
            source: { name: "Spotify Jobs" },
            publishedAt: new Date().toISOString()
        },
        {
            title: "Amazon AWS: Frontend Engineer",
            description: "Build the next generation of AWS Console interfaces.",
            url: "https://www.amazon.jobs/",
            source: { name: "Amazon Jobs" },
            publishedAt: new Date().toISOString()
        }
    ];

    const getRandomSubset = (array, count) => {
        // Simple shuffle and slice
        const shuffled = [...array].sort(() => 0.5 - Math.random());
        return shuffled.slice(0, count);
    };

    const fetchNews = async () => {
        setLoading(true);
        try {
            // Concurrent fetch for news and jobs
            // const [newsRes, jobsRes] = await Promise.allSettled([
            //     fetch(NEWS_API_URL),
            //     fetch(JOBS_API_URL)
            // ]);

            // Handling General News
            let fetchedArticles = [];
            // if (newsRes.status === 'fulfilled' && newsRes.value.ok) {
            //     const data = await newsRes.value.json();
            //     fetchedArticles = data.articles || [];
            // }
            // Merge with mocks if too few results to ensure robust pool
            const combinedArticles = [...fetchedArticles, ...MOCK_ARTICLES];
            // Remove duplicates by URL roughly
            const uniqueArticles = Array.from(new Map(combinedArticles.map(item => [item.url, item])).values());

            setArticlePool(uniqueArticles);
            setDisplayedArticles(getRandomSubset(uniqueArticles, 6)); // Show max 6 initially

            // Handling Jobs
            let fetchedJobs = [];
            // if (jobsRes.status === 'fulfilled' && jobsRes.value.ok) {
            //     const data = await jobsRes.value.json();
            //     fetchedJobs = data.articles || [];
            // }
            const combinedJobs = [...fetchedJobs, ...MOCK_JOBS];
            const uniqueJobs = Array.from(new Map(combinedJobs.map(item => [item.url, item])).values());

            setJobPool(uniqueJobs);
            setDisplayedJobs(getRandomSubset(uniqueJobs, 3)); // Show max 3 Jobs initially

        } catch (err) {
            console.warn("Using fallback data:", err.message);
            // Fallbacks
            setArticlePool(MOCK_ARTICLES);
            setDisplayedArticles(getRandomSubset(MOCK_ARTICLES, 6));

            setJobPool(MOCK_JOBS);
            setDisplayedJobs(getRandomSubset(MOCK_JOBS, 3));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNews();
    }, []);

    const handleNewsRefresh = () => {
        setDisplayedArticles(getRandomSubset(articlePool, 6)); // Rotate news
    };

    const handleJobRefresh = () => {
        setDisplayedJobs(getRandomSubset(jobPool, 3)); // Rotate jobs
    };

    const toggleBookmark = async (article) => {
        if (!user?.username) {
            console.warn("Please sign in to bookmark articles.");
            return;
        }

        const isBookmarked = bookmarks.some(b => b.url === article.url);
        const endpoint = isBookmarked ? 'DELETE' : 'POST';
        const body = isBookmarked ? { username: user.username, url: article.url } : { username: user.username, article };

        // Optimistic UI Update
        if (isBookmarked) {
            setBookmarks(bookmarks.filter(b => b.url !== article.url));
        } else {
            setBookmarks([...bookmarks, { ...article, savedAt: new Date() }]);
        }

        try {
            const res = await fetch('http://localhost:5000/api/user/bookmark', {
                method: endpoint,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            if (!res.ok) throw new Error("Bookmark Op Failed");
            const updatedList = await res.json();
            setBookmarks(updatedList);
        } catch (err) {
            console.error(err);
            // Revert on error could go here
            console.error("Failed to update bookmark.");
        }
    };

    if (loading) {
        return (
            <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex justify-center items-center h-[50vh]">
                <div className="flex flex-col items-center gap-4">
                    <img src={logo} alt="Loading..." className="h-16 w-16 animate-pulse" />
                    <p className="text-slate-500 animate-pulse">Syncing Global Tech Feed...</p>
                </div>
            </main>
        );
    }

    const currentNewsView = activeView === 'saved' ? bookmarks : displayedArticles;

    return (
        <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Header */}
            <header className="mb-10">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div>
                        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 font-medium mb-1">
                            <span className="material-icons-round text-base">calendar_today</span>
                            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </div>
                        <h2 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">Daily Tech Feed</h2>
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                                <span className="relative flex h-3 w-3">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                                </span>
                                <p className="text-slate-600 dark:text-slate-400 text-sm font-medium">
                                    Live from GNews Network
                                </p>
                            </div>
                            <button
                                onClick={handleNewsRefresh}
                                className="flex items-center gap-1 text-xs font-bold text-primary bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1.5 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
                            >
                                <span className="material-icons-round text-sm">refresh</span> Refresh
                            </button>
                        </div>
                    </div>

                    {/* View Toggles */}
                    <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                        <button
                            onClick={() => setActiveView('latest')}
                            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeView === 'latest' ? 'bg-white dark:bg-slate-700 shadow text-primary' : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-300'}`}
                        >
                            Latest News
                        </button>
                        <button
                            onClick={() => setActiveView('saved')}
                            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeView === 'saved' ? 'bg-white dark:bg-slate-700 shadow text-primary' : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-300'}`}
                        >
                            <span className="material-icons-round text-sm">bookmark</span> Saved ({bookmarks.length})
                        </button>
                    </div>
                </div>
            </header>

            {/* Articles Grid */}
            {activeView === 'saved' && bookmarks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-3xl">
                    <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4 text-slate-400">
                        <span className="material-icons-round text-3xl">bookmark_border</span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Saved Articles</h3>
                    <p className="text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                        Bookmark interesting articles from the Latest News feed to read them later here.
                    </p>
                    <button onClick={() => setActiveView('latest')} className="mt-6 text-primary font-bold hover:underline">
                        Browse Latest News
                    </button>
                </div>
            ) : (
                <div className={`grid gap-6 mb-12 ${activeView === 'grid' || true ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
                    {currentNewsView.map((article, index) => {
                        const category = getCategoryFromTitle(article.title || "");
                        const impact = getImpactLevel(article.title || "", article.description || "");
                        const isBookmarked = bookmarks.some(b => b.url === article.url);

                        // Style mapping based on impact/category color
                        const colorMap = {
                            red: { bg: 'bg-red-50 dark:bg-red-900/20', text: 'text-red-600', border: 'border-red-100 dark:border-red-900/30', accent: 'bg-red-500' },
                            blue: { bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-600', border: 'border-blue-100 dark:border-blue-900/30', accent: 'bg-blue-500' },
                            emerald: { bg: 'bg-emerald-50 dark:bg-emerald-900/20', text: 'text-emerald-600', border: 'border-emerald-100 dark:border-emerald-900/30', accent: 'bg-emerald-500' },
                            orange: { bg: 'bg-orange-50 dark:bg-orange-900/20', text: 'text-orange-600', border: 'border-orange-100 dark:border-orange-900/30', accent: 'bg-orange-500' },
                            indigo: { bg: 'bg-indigo-50 dark:bg-indigo-900/20', text: 'text-indigo-600', border: 'border-indigo-100 dark:border-indigo-900/30', accent: 'bg-indigo-500' },
                            green: { bg: 'bg-green-50 dark:bg-green-900/20', text: 'text-green-600', border: 'border-green-100 dark:border-green-900/30', accent: 'bg-green-500' },
                            slate: { bg: 'bg-slate-50 dark:bg-slate-700', text: 'text-slate-600 dark:text-slate-300', border: 'border-slate-200 dark:border-slate-600', accent: 'bg-slate-400' }
                        };

                        const style = colorMap[category.color] || colorMap.slate;

                        return (
                            <article key={index} className="relative bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 hover:shadow-md transition-shadow group overflow-hidden flex flex-col justify-between h-full">

                                <div>
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xs font-mono text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-700/50 px-2 py-1 rounded">
                                                #{category.name.substring(0, 3).toUpperCase()}-{index + 10}
                                            </span>
                                            <span className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${style.bg} ${style.text}`}>
                                                <span className="material-icons-round text-sm">{impact.icon}</span> {impact.label}
                                            </span>
                                        </div>
                                        <button
                                            onClick={() => toggleBookmark(article)}
                                            className={`material-icons-round text-lg cursor-pointer transition-colors p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 ${isBookmarked ? 'text-primary' : 'text-slate-400 hover:text-primary'}`}
                                            title={isBookmarked ? "Remove Bookmark" : "Bookmark this story"}
                                        >
                                            {isBookmarked ? 'bookmark' : 'bookmark_border'}
                                        </button>
                                    </div>

                                    <div>
                                        {article.image && (
                                            <div className="w-full h-48 mb-4 rounded-xl overflow-hidden relative">
                                                <img src={article.image} alt={article.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                            </div>
                                        )}

                                        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2 leading-snug group-hover:text-primary transition-colors">
                                            <a href={article.url} target="_blank" rel="noopener noreferrer">{article.title}</a>
                                        </h3>
                                        <p className="text-slate-600 dark:text-slate-400 text-sm mb-4 line-clamp-3">
                                            {article.description}
                                        </p>

                                        <div className="flex items-center gap-3 text-xs text-slate-500 mb-5 flex-wrap">
                                            <div className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                                                <span className="material-icons-round text-sm">source</span> {article.source.name}
                                            </div>
                                            <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                            <span>{new Date(article.publishedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                            <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                            <span className={`px-2 py-0.5 rounded font-medium ${style.bg} ${style.text}`}>{category.name}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-auto">
                                    <div className={`flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-700/50`}>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] uppercase font-bold text-slate-400">Source:</span>
                                            <span className="text-xs font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded max-w-[100px] truncate">{article.source.name}</span>
                                        </div>
                                        <a
                                            href={article.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="bg-slate-900 hover:bg-black dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-1 transition-all hover:scale-105 shadow-md"
                                        >
                                            Full Story <span className="material-icons-round text-sm">open_in_new</span>
                                        </a>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {/* CAREER OPENINGS SECTION */}
            <div className="mt-16 border-t border-slate-200 dark:border-slate-800 pt-10">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                            <span className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg text-primary material-icons-round">work_outline</span>
                            Career & Opportunities
                        </h2>
                        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1 ml-12">Curated openings and hiring updates from top tech firms</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs font-bold uppercase rounded-full">
                            Hiring Now
                        </span>
                        <button
                            onClick={handleJobRefresh}
                            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-primary transition-all flex items-center justify-center"
                            title="Refresh Jobs"
                        >
                            <span className="material-icons-round text-lg">refresh</span>
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {displayedJobs.map((job, idx) => (
                        <a
                            key={idx}
                            href={job.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-lg transition-all group"
                        >
                            <div className="flex justify-between items-start mb-3">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{job.source.name}</span>
                                <span className="material-icons-round text-slate-300 group-hover:text-primary transition-colors text-sm">north_east</span>
                            </div>
                            <h4 className="font-bold text-slate-900 dark:text-white mb-2 line-clamp-2 group-hover:text-primary transition-colors">{job.title}</h4>
                            <p className="text-xs text-slate-500 mb-4 line-clamp-2">{job.description}</p>
                            <div className="flex items-center gap-2">
                                <span className="px-2 py-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold rounded">FULL TIME</span>
                                <span className="px-2 py-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold rounded">REMOTE OPTIONAL</span>
                            </div>
                        </a>
                    ))}
                </div>
            </div>

            {/* End Message */}
            <div className="flex flex-col items-center justify-center py-10 text-slate-400 mt-8">
                <div className="w-12 h-12 bg-slate-200 dark:bg-slate-700 rounded-full flex items-center justify-center mb-4">
                    <span className="material-icons-round text-slate-500 dark:text-slate-400 text-2xl">check</span>
                </div>
                <p className="text-sm font-medium">You're caught up on the latest tech feeds.</p>
            </div>
        </main>
    );
}
