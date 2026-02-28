import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import ImageCropperModal from '../components/ImageCropperModal';
import logo from '../assets/Lobbora Logo .svg';


export default function ProfilePage() {
    const { user, updateUser } = useAuth();
    const [activeTab, setActiveTab] = useState('profile');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const fileInputRef = useRef(null);
    const [showCropper, setShowCropper] = useState(false);
    const [selectedImage, setSelectedImage] = useState(null);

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
        if (user) {
            fetchUserProfile();
        }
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

    const handleInputChange = (field, value) => {
        if (field.includes('.')) {
            const [parent, child, subchild] = field.split('.');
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
            setProfileData(prev => ({ ...prev, [field]: value }));
        }
    };

    const handleSaveProfile = async () => {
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

    const handlePasswordChange = async () => {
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

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (!file.type.startsWith('image/')) {
                setMessage({ type: 'error', text: 'Please select an image file' });
                return;
            }

            if (file.size > 5 * 1024 * 1024) { // 5MB limit
                setMessage({ type: 'error', text: 'Image size must be less than 5MB' });
                return;
            }

            const reader = new FileReader();
            reader.onload = (e) => {
                setSelectedImage(e.target.result);
                setShowCropper(true);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleCropComplete = async (croppedImage) => {
        setUploading(true);
        setMessage({ type: '', text: '' });

        try {
            // Upload to backend
            const res = await fetch('http://localhost:5000/api/upload/avatar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    image: croppedImage,
                    username: user.username
                })
            });

            if (res.ok) {
                const data = await res.json();
                const avatarUrl = `http://localhost:5000${data.url}`;

                // Update profile with new avatar URL
                handleInputChange('profile.avatar', avatarUrl);

                // Auto-save profile
                const updateRes = await fetch(`http://localhost:5000/api/users/${user.username}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        ...profileData,
                        profile: {
                            ...profileData.profile,
                            avatar: avatarUrl
                        }
                    })
                });

                if (updateRes.ok) {
                    const updatedUser = await updateRes.json();
                    if (updateUser) updateUser(updatedUser);
                    setMessage({ type: 'success', text: 'Profile photo updated successfully!' });
                    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
                }
            } else {
                setMessage({ type: 'error', text: 'Failed to upload image' });
            }
        } catch (err) {
            setMessage({ type: 'error', text: 'Network error. Please try again.' });
        } finally {
            setUploading(false);
        }
    };

    const handleAvatarClick = () => {
        fileInputRef.current?.click();
    };


    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <img src={logo} alt="Loading..." className="h-16 w-16 animate-pulse" />
            </div>
        );
    }

    return (
        <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
            {/* Message Alert */}
            {message.text && (
                <div className={`p-4 rounded-xl flex items-center gap-3 ${message.type === 'success'
                    ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800'
                    : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800'
                    }`}>
                    <span className="material-icons">
                        {message.type === 'success' ? 'check_circle' : 'error'}
                    </span>
                    <span className="font-medium">{message.text}</span>
                </div>
            )}

            {/* Header */}
            <header className="bg-surface-light dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-gray-700 p-6 md:p-8 flex flex-col md:flex-row items-center md:items-start justify-between shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-50 to-transparent dark:from-blue-900/10 rounded-bl-full pointer-events-none opacity-50"></div>
                <div className="flex flex-col md:flex-row items-center md:items-start space-y-4 md:space-y-0 md:space-x-6 z-10 w-full">
                    <div className="relative group cursor-pointer" onClick={handleAvatarClick}>
                        <img
                            alt={profileData.name}
                            className="w-24 h-24 rounded-full border-4 border-white dark:border-gray-800 shadow-md object-cover transition-opacity group-hover:opacity-75"
                            src={profileData.profile.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(profileData.name) + '&background=6366f1&color=fff&size=200'}
                            onError={(e) => e.target.src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(profileData.name) + '&background=6366f1&color=fff&size=200'}
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="text-center text-white">
                                <span className="material-icons text-2xl">photo_camera</span>
                                <p className="text-xs font-medium mt-1">Change Photo</p>
                            </div>
                        </div>
                        {uploading && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/70 rounded-full">
                                <img src={logo} alt="Loading..." className="h-16 w-16 animate-pulse" />
                            </div>
                        )}
                    </div>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileSelect}
                        className="hidden"
                    />
                    <div className="text-center md:text-left flex-1">
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{profileData.name || user.username}</h1>
                        <div className="flex flex-wrap justify-center md:justify-start gap-3 text-sm text-gray-600 dark:text-gray-400 mb-4">
                            <span className="flex items-center px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-md">
                                <span className="material-icons-outlined mr-1 text-sm">{user.role === 'admin' ? 'admin_panel_settings' : 'school'}</span>
                                {user.role === 'admin' ? 'Administrator' : `Level ${Math.floor((user.xp || 0) / 100)} Student`}
                            </span>
                            {profileData.profile.location && (
                                <span className="flex items-center px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-md">
                                    <span className="material-icons-outlined mr-1 text-sm">place</span>
                                    {profileData.profile.location}
                                </span>
                            )}
                        </div>
                        {profileData.profile.headline && (
                            <p className="text-sm text-gray-600 dark:text-gray-400">{profileData.profile.headline}</p>
                        )}
                    </div>
                    {user.role === 'student' && (
                        <div className="flex items-center space-x-4 bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg border border-gray-100 dark:border-gray-700">
                            <div className="text-right">
                                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Total XP</p>
                                <p className="font-bold text-gray-900 dark:text-white">{user.xp || 0}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Streak</p>
                                <p className="font-bold text-orange-500">{user.streak?.current || 0} 🔥</p>
                            </div>
                        </div>
                    )}
                </div>
            </header>

            {/* Tabs */}
            <div className="border-b border-gray-200 dark:border-gray-700">
                <div className="flex space-x-8">
                    <button
                        onClick={() => setActiveTab('profile')}
                        className={`pb-3 border-b-2 ${activeTab === 'profile' ? 'border-primary text-primary' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'} font-semibold text-sm transition-colors`}
                    >
                        Profile Information
                    </button>
                    {user.role === 'student' && (
                        <button
                            onClick={() => setActiveTab('progress')}
                            className={`pb-3 border-b-2 ${activeTab === 'progress' ? 'border-primary text-primary' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'} font-medium text-sm transition-colors`}
                        >
                            Progress & Stats
                        </button>
                    )}
                    <button
                        onClick={() => setActiveTab('settings')}
                        className={`pb-3 border-b-2 ${activeTab === 'settings' ? 'border-primary text-primary' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'} font-medium text-sm transition-colors`}
                    >
                        Settings
                    </button>
                </div>
            </div>

            {/* Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column */}
                <div className="lg:col-span-2 space-y-8">
                    {activeTab === 'profile' && (
                        <>
                            {/* Personal Details */}
                            <section className="bg-surface-light dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-lg font-bold flex items-center">
                                        <span className="p-2 bg-blue-100 dark:bg-blue-900/30 text-primary rounded-lg mr-3">
                                            <span className="material-icons-outlined text-xl">badge</span>
                                        </span>
                                        Personal Details
                                    </h2>
                                    <button
                                        onClick={handleSaveProfile}
                                        disabled={saving}
                                        className="px-4 py-2 bg-primary hover:bg-primary-dark text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50"
                                    >
                                        {saving ? 'Saving...' : 'Save Changes'}
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Full Name</label>
                                        <input
                                            className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-medium"
                                            type="text"
                                            value={profileData.name}
                                            onChange={(e) => handleInputChange('name', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Username</label>
                                        <input
                                            className="w-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm text-gray-500 cursor-not-allowed"
                                            type="text"
                                            value={user.username}
                                            disabled
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2 mb-6">
                                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Headline</label>
                                    <input
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-medium"
                                        type="text"
                                        value={profileData.profile.headline}
                                        onChange={(e) => handleInputChange('profile.headline', e.target.value)}
                                        placeholder="e.g., Full Stack Developer | AI Enthusiast"
                                        maxLength={100}
                                    />
                                </div>
                                <div className="space-y-2 mb-6">
                                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Bio</label>
                                    <textarea
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-medium resize-none text-gray-700 dark:text-gray-300"
                                        rows="3"
                                        value={profileData.profile.bio}
                                        onChange={(e) => handleInputChange('profile.bio', e.target.value)}
                                        placeholder="Tell us about yourself..."
                                        maxLength={500}
                                    />
                                    <p className="text-xs text-gray-500">{profileData.profile.bio.length}/500 characters</p>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Email Address</label>
                                        <input
                                            className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-medium"
                                            type="email"
                                            value={profileData.email}
                                            onChange={(e) => handleInputChange('email', e.target.value)}
                                            placeholder="your.email@example.com"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Location</label>
                                        <input
                                            className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all font-medium"
                                            type="text"
                                            value={profileData.profile.location}
                                            onChange={(e) => handleInputChange('profile.location', e.target.value)}
                                            placeholder="e.g., San Francisco, CA"
                                        />
                                    </div>
                                </div>
                            </section>

                            {/* Social Links */}
                            <section className="bg-surface-light dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
                                <h2 className="text-lg font-bold flex items-center mb-6">
                                    <span className="p-2 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-lg mr-3">
                                        <span className="material-icons-outlined text-xl">link</span>
                                    </span>
                                    Social Links
                                </h2>
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase flex items-center gap-2">
                                            <span className="material-icons text-sm">code</span>
                                            GitHub
                                        </label>
                                        <input
                                            className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                                            type="url"
                                            value={profileData.profile.socialLinks.github}
                                            onChange={(e) => handleInputChange('profile.socialLinks.github', e.target.value)}
                                            placeholder="https://github.com/username"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase flex items-center gap-2">
                                            <span className="material-icons text-sm">work</span>
                                            LinkedIn
                                        </label>
                                        <input
                                            className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                                            type="url"
                                            value={profileData.profile.socialLinks.linkedin}
                                            onChange={(e) => handleInputChange('profile.socialLinks.linkedin', e.target.value)}
                                            placeholder="https://linkedin.com/in/username"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase flex items-center gap-2">
                                            <span className="material-icons text-sm">language</span>
                                            Website
                                        </label>
                                        <input
                                            className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                                            type="url"
                                            value={profileData.profile.socialLinks.website}
                                            onChange={(e) => handleInputChange('profile.socialLinks.website', e.target.value)}
                                            placeholder="https://yourwebsite.com"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase flex items-center gap-2">
                                            <span className="material-icons text-sm">tag</span>
                                            Twitter
                                        </label>
                                        <input
                                            className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                                            type="url"
                                            value={profileData.profile.socialLinks.twitter}
                                            onChange={(e) => handleInputChange('profile.socialLinks.twitter', e.target.value)}
                                            placeholder="https://twitter.com/username"
                                        />
                                    </div>
                                </div>
                            </section>

                            {/* Avatar URL */}
                            <section className="bg-surface-light dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
                                <h2 className="text-lg font-bold flex items-center mb-6">
                                    <span className="p-2 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-lg mr-3">
                                        <span className="material-icons-outlined text-xl">photo_camera</span>
                                    </span>
                                    Profile Picture
                                </h2>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Avatar URL</label>
                                    <input
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                                        type="url"
                                        value={profileData.profile.avatar}
                                        onChange={(e) => handleInputChange('profile.avatar', e.target.value)}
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
                            </section>
                        </>
                    )}

                    {activeTab === 'progress' && user.role === 'student' && (
                        <section className="bg-surface-light dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
                            <h2 className="text-lg font-bold flex items-center mb-6">
                                <span className="p-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg mr-3">
                                    <span className="material-icons-outlined text-xl">insights</span>
                                </span>
                                Your Learning Stats
                            </h2>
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
                        </section>
                    )}

                    {activeTab === 'settings' && (
                        <section className="bg-surface-light dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
                            <h2 className="text-lg font-bold flex items-center mb-6">
                                <span className="p-2 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg mr-3">
                                    <span className="material-icons-outlined text-xl">lock</span>
                                </span>
                                Change Password
                            </h2>
                            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 mb-6">
                                <div className="flex items-start gap-3">
                                    <span className="material-icons text-blue-600 dark:text-blue-400">info</span>
                                    <div>
                                        <h4 className="font-bold text-blue-900 dark:text-blue-300 mb-1">Password Requirements</h4>
                                        <ul className="text-sm text-blue-700 dark:text-blue-400 space-y-1">
                                            <li>• Minimum 6 characters</li>
                                            <li>• Use a strong, unique password</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Current Password</label>
                                    <input
                                        type="password"
                                        value={passwordData.currentPassword}
                                        onChange={(e) => setPasswordData(prev => ({ ...prev, currentPassword: e.target.value }))}
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                                        placeholder="Enter current password"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">New Password</label>
                                    <input
                                        type="password"
                                        value={passwordData.newPassword}
                                        onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))}
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                                        placeholder="Enter new password"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Confirm New Password</label>
                                    <input
                                        type="password"
                                        value={passwordData.confirmPassword}
                                        onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                                        placeholder="Confirm new password"
                                    />
                                </div>
                                <button
                                    onClick={handlePasswordChange}
                                    disabled={saving}
                                    className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-colors disabled:opacity-50"
                                >
                                    {saving ? 'Changing Password...' : 'Change Password'}
                                </button>
                            </div>
                        </section>
                    )}
                </div>

                {/* Right Sidebar */}
                <div className="space-y-6">
                    {/* Stats Grid */}
                    {user.role === 'student' && (
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-surface-light dark:bg-surface-dark p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:border-primary/50 transition-colors">
                                <div className="mb-2 text-gray-500 dark:text-gray-400">
                                    <span className="material-icons-outlined text-lg">timer</span>
                                </div>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">{user.dailyLearning?.minutesToday || 0}m</p>
                                <p className="text-xs text-gray-500">Today</p>
                            </div>
                            <div className="bg-surface-light dark:bg-surface-dark p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:border-primary/50 transition-colors">
                                <div className="mb-2 text-primary">
                                    <span className="material-icons-outlined text-lg">local_fire_department</span>
                                </div>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">{user.streak?.current || 0}</p>
                                <p className="text-xs text-gray-500">Day Streak</p>
                            </div>
                        </div>
                    )}

                    {/* Role Badge */}
                    <div className={`rounded-xl p-6 text-white shadow-lg relative overflow-hidden ${user.role === 'admin'
                        ? 'bg-gradient-to-br from-purple-600 to-purple-900'
                        : 'bg-gradient-to-br from-blue-600 to-blue-900'
                        }`}>
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-bl-full"></div>
                        <div className="relative z-10">
                            <div className="flex justify-between items-start mb-4">
                                <span className="text-xs font-bold uppercase tracking-wider bg-white/20 px-2 py-1 rounded">
                                    {user.role === 'admin' ? 'Admin' : 'Student'}
                                </span>
                                <span className="material-icons-outlined">
                                    {user.role === 'admin' ? 'admin_panel_settings' : 'school'}
                                </span>
                            </div>
                            <h3 className="text-xl font-bold mb-1">{profileData.name}</h3>
                            <p className="text-sm text-white/80">@{user.username}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Image Cropper Modal */}
            <ImageCropperModal
                isOpen={showCropper}
                onClose={() => setShowCropper(false)}
                onCropComplete={handleCropComplete}
                imageUrl={selectedImage}
            />
        </main>
    );
}
