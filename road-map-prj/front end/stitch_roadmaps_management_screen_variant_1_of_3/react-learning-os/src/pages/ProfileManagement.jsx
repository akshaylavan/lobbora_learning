import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/Lobbora Logo .svg';


export default function ProfileManagement() {
    const { user, updateUser } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [activeTab, setActiveTab] = useState('general');

    const [profileData, setProfileData] = useState({
        name: '',
        email: '',
        profile: {
            avatar: '',
            headline: '',
            bio: '',
            location: '',
            socialLinks: {
                github: '',
                linkedin: '',
                website: '',
                twitter: ''
            }
        }
    });

    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }
        fetchUserProfile();
    }, [user]);

    const fetchUserProfile = async () => {
        try {
            const res = await fetch(`http://localhost:5000/api/users/${user.username}`);
            if (res.ok) {
                const data = await res.json();
                setProfileData({
                    name: data.name || '',
                    email: data.email || '',
                    profile: {
                        avatar: data.profile?.avatar || '',
                        headline: data.profile?.headline || '',
                        bio: data.profile?.bio || '',
                        location: data.profile?.location || '',
                        socialLinks: {
                            github: data.profile?.socialLinks?.github || '',
                            linkedin: data.profile?.socialLinks?.linkedin || '',
                            website: data.profile?.socialLinks?.website || '',
                            twitter: data.profile?.socialLinks?.twitter || ''
                        }
                    }
                });
            }
        } catch (err) {
            console.error('Failed to fetch profile:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        if (name.includes('.')) {
            const [parent, child, subchild] = name.split('.');
            if (subchild) {
                setProfileData(prev => ({
                    ...prev,
                    [parent]: {
                        ...prev[parent],
                        [child]: {
                            ...prev[parent][child],
                            [subchild]: value
                        }
                    }
                }));
            } else {
                setProfileData(prev => ({
                    ...prev,
                    [parent]: {
                        ...prev[parent],
                        [child]: value
                    }
                }));
            }
        } else {
            setProfileData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage({ type: '', text: '' });

        try {
            const res = await fetch(`http://localhost:5000/api/users/${user.username}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(profileData)
            });

            if (res.ok) {
                const updatedUser = await res.json();
                if (updateUser) updateUser(updatedUser);
                setMessage({ type: 'success', text: 'Profile updated successfully!' });
                setTimeout(() => setMessage({ type: '', text: '' }), 3000);
            } else {
                const error = await res.json();
                setMessage({ type: 'error', text: error.message || 'Failed to update profile' });
            }
        } catch (err) {
            setMessage({ type: 'error', text: 'Network error. Please try again.' });
        } finally {
            setSaving(false);
        }
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            setMessage({ type: 'error', text: 'New passwords do not match!' });
            return;
        }

        if (passwordData.newPassword.length < 6) {
            setMessage({ type: 'error', text: 'Password must be at least 6 characters!' });
            return;
        }

        setSaving(true);
        setMessage({ type: '', text: '' });

        try {
            const res = await fetch(`http://localhost:5000/api/users/${user.username}/password`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    currentPassword: passwordData.currentPassword,
                    newPassword: passwordData.newPassword
                })
            });

            if (res.ok) {
                setMessage({ type: 'success', text: 'Password changed successfully!' });
                setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                setTimeout(() => setMessage({ type: '', text: '' }), 3000);
            } else {
                const error = await res.json();
                setMessage({ type: 'error', text: error.message || 'Failed to change password' });
            }
        } catch (err) {
            setMessage({ type: 'error', text: 'Network error. Please try again.' });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-background-light dark:bg-background-dark flex items-center justify-center">
                <img src={logo} alt="Loading..." className="h-16 w-16 animate-pulse" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background-light dark:bg-background-dark text-text-light dark:text-text-dark pb-20">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="mb-8">
                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-primary mb-4 transition-colors"
                    >
                        <span className="material-icons">arrow_back</span>
                        <span className="font-medium">Back</span>
                    </button>
                    <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">Profile Settings</h1>
                    <p className="text-slate-600 dark:text-slate-400">Manage your account settings and preferences</p>
                </div>

                {/* Message Alert */}
                {message.text && (
                    <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${message.type === 'success'
                            ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800'
                            : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800'
                        }`}>
                        <span className="material-icons">
                            {message.type === 'success' ? 'check_circle' : 'error'}
                        </span>
                        <span className="font-medium">{message.text}</span>
                    </div>
                )}

                {/* Tabs */}
                <div className="bg-card-light dark:bg-card-dark rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                    <div className="flex border-b border-slate-200 dark:border-slate-700">
                        <button
                            onClick={() => setActiveTab('general')}
                            className={`flex-1 px-6 py-4 font-semibold transition-colors ${activeTab === 'general'
                                    ? 'bg-primary text-white'
                                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                        >
                            <span className="flex items-center justify-center gap-2">
                                <span className="material-icons text-sm">person</span>
                                General
                            </span>
                        </button>
                        <button
                            onClick={() => setActiveTab('profile')}
                            className={`flex-1 px-6 py-4 font-semibold transition-colors ${activeTab === 'profile'
                                    ? 'bg-primary text-white'
                                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                        >
                            <span className="flex items-center justify-center gap-2">
                                <span className="material-icons text-sm">badge</span>
                                Profile
                            </span>
                        </button>
                        <button
                            onClick={() => setActiveTab('security')}
                            className={`flex-1 px-6 py-4 font-semibold transition-colors ${activeTab === 'security'
                                    ? 'bg-primary text-white'
                                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                        >
                            <span className="flex items-center justify-center gap-2">
                                <span className="material-icons text-sm">lock</span>
                                Security
                            </span>
                        </button>
                    </div>

                    {/* General Tab */}
                    {activeTab === 'general' && (
                        <form onSubmit={handleSaveProfile} className="p-8 space-y-6">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    Username
                                </label>
                                <input
                                    type="text"
                                    value={user.username}
                                    disabled
                                    className="w-full px-4 py-3 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 cursor-not-allowed"
                                />
                                <p className="text-xs text-slate-500 mt-1">Username cannot be changed</p>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    Full Name *
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    value={profileData.name}
                                    onChange={handleInputChange}
                                    required
                                    className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                    placeholder="Enter your full name"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    Email Address *
                                </label>
                                <input
                                    type="email"
                                    name="email"
                                    value={profileData.email}
                                    onChange={handleInputChange}
                                    required
                                    className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                    placeholder="your.email@example.com"
                                />
                                <p className="text-xs text-slate-500 mt-1">Required for Google Calendar sync and notifications</p>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    Role
                                </label>
                                <div className="flex items-center gap-2">
                                    <span className={`px-3 py-1.5 rounded-lg text-sm font-bold ${user.role === 'admin'
                                            ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400'
                                            : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                                        }`}>
                                        {user.role === 'admin' ? '👑 Administrator' : '🎓 Student'}
                                    </span>
                                </div>
                            </div>

                            <div className="pt-4">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="w-full py-3 bg-primary hover:bg-primary-dark text-white font-bold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {saving ? (
                                        <>
                                            <img src={logo} alt="Loading..." className="h-16 w-16 animate-pulse" />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <span className="material-icons">save</span>
                                            Save Changes
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* Profile Tab */}
                    {activeTab === 'profile' && (
                        <form onSubmit={handleSaveProfile} className="p-8 space-y-6">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    Avatar URL
                                </label>
                                <input
                                    type="url"
                                    name="profile.avatar"
                                    value={profileData.profile.avatar}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                    placeholder="https://example.com/avatar.jpg"
                                />
                                {profileData.profile.avatar && (
                                    <div className="mt-3">
                                        <img
                                            src={profileData.profile.avatar}
                                            alt="Avatar preview"
                                            className="w-20 h-20 rounded-full object-cover border-2 border-slate-200 dark:border-slate-700"
                                            onError={(e) => e.target.style.display = 'none'}
                                        />
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    Headline
                                </label>
                                <input
                                    type="text"
                                    name="profile.headline"
                                    value={profileData.profile.headline}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                    placeholder="e.g., Full Stack Developer | AI Enthusiast"
                                    maxLength={100}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    Bio
                                </label>
                                <textarea
                                    name="profile.bio"
                                    value={profileData.profile.bio}
                                    onChange={handleInputChange}
                                    rows={4}
                                    className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all resize-none"
                                    placeholder="Tell us about yourself..."
                                    maxLength={500}
                                />
                                <p className="text-xs text-slate-500 mt-1">{profileData.profile.bio.length}/500 characters</p>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    Location
                                </label>
                                <input
                                    type="text"
                                    name="profile.location"
                                    value={profileData.profile.location}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                    placeholder="e.g., San Francisco, CA"
                                />
                            </div>

                            <div className="border-t border-slate-200 dark:border-slate-700 pt-6">
                                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Social Links</h3>

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                                            <span className="material-icons text-sm">code</span>
                                            GitHub
                                        </label>
                                        <input
                                            type="url"
                                            name="profile.socialLinks.github"
                                            value={profileData.profile.socialLinks.github}
                                            onChange={handleInputChange}
                                            className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                            placeholder="https://github.com/username"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                                            <span className="material-icons text-sm">work</span>
                                            LinkedIn
                                        </label>
                                        <input
                                            type="url"
                                            name="profile.socialLinks.linkedin"
                                            value={profileData.profile.socialLinks.linkedin}
                                            onChange={handleInputChange}
                                            className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                            placeholder="https://linkedin.com/in/username"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                                            <span className="material-icons text-sm">language</span>
                                            Website
                                        </label>
                                        <input
                                            type="url"
                                            name="profile.socialLinks.website"
                                            value={profileData.profile.socialLinks.website}
                                            onChange={handleInputChange}
                                            className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                            placeholder="https://yourwebsite.com"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                                            <span className="material-icons text-sm">tag</span>
                                            Twitter
                                        </label>
                                        <input
                                            type="url"
                                            name="profile.socialLinks.twitter"
                                            value={profileData.profile.socialLinks.twitter}
                                            onChange={handleInputChange}
                                            className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                            placeholder="https://twitter.com/username"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="w-full py-3 bg-primary hover:bg-primary-dark text-white font-bold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {saving ? (
                                        <>
                                            <img src={logo} alt="Loading..." className="h-16 w-16 animate-pulse" />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <span className="material-icons">save</span>
                                            Save Profile
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* Security Tab */}
                    {activeTab === 'security' && (
                        <form onSubmit={handlePasswordChange} className="p-8 space-y-6">
                            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 mb-6">
                                <div className="flex items-start gap-3">
                                    <span className="material-icons text-blue-600 dark:text-blue-400">info</span>
                                    <div>
                                        <h4 className="font-bold text-blue-900 dark:text-blue-300 mb-1">Password Requirements</h4>
                                        <ul className="text-sm text-blue-700 dark:text-blue-400 space-y-1">
                                            <li>• Minimum 6 characters</li>
                                            <li>• Use a strong, unique password</li>
                                            <li>• Don't reuse passwords from other sites</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    Current Password *
                                </label>
                                <input
                                    type="password"
                                    value={passwordData.currentPassword}
                                    onChange={(e) => setPasswordData(prev => ({ ...prev, currentPassword: e.target.value }))}
                                    required
                                    className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                    placeholder="Enter current password"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    New Password *
                                </label>
                                <input
                                    type="password"
                                    value={passwordData.newPassword}
                                    onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))}
                                    required
                                    minLength={6}
                                    className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                    placeholder="Enter new password"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    Confirm New Password *
                                </label>
                                <input
                                    type="password"
                                    value={passwordData.confirmPassword}
                                    onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                                    required
                                    minLength={6}
                                    className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                    placeholder="Confirm new password"
                                />
                            </div>

                            <div className="pt-4">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {saving ? (
                                        <>
                                            <img src={logo} alt="Loading..." className="h-16 w-16 animate-pulse" />
                                            Changing Password...
                                        </>
                                    ) : (
                                        <>
                                            <span className="material-icons">lock_reset</span>
                                            Change Password
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    )}
                </div>

                {/* Account Stats (For Students) */}
                {user.role === 'student' && (
                    <div className="mt-8 bg-card-light dark:bg-card-dark rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                            <span className="material-icons text-primary">insights</span>
                            Your Learning Stats
                        </h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="text-center p-4 bg-slate-50 dark:bg-slate-800 rounded-xl">
                                <div className="text-2xl font-bold text-primary">{user.xp || 0}</div>
                                <div className="text-xs text-slate-500 mt-1">Total XP</div>
                            </div>
                            <div className="text-center p-4 bg-slate-50 dark:bg-slate-800 rounded-xl">
                                <div className="text-2xl font-bold text-orange-500">{user.streak?.current || 0}</div>
                                <div className="text-xs text-slate-500 mt-1">Day Streak</div>
                            </div>
                            <div className="text-center p-4 bg-slate-50 dark:bg-slate-800 rounded-xl">
                                <div className="text-2xl font-bold text-green-500">{user.enrollments?.length || 0}</div>
                                <div className="text-xs text-slate-500 mt-1">Enrollments</div>
                            </div>
                            <div className="text-center p-4 bg-slate-50 dark:bg-slate-800 rounded-xl">
                                <div className="text-2xl font-bold text-blue-500">{user.dailyLearning?.minutesToday || 0}</div>
                                <div className="text-xs text-slate-500 mt-1">Minutes Today</div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
