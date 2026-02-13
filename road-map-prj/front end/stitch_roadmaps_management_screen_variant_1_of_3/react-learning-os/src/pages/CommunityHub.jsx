import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { parseContentWithMentions } from '../utils/textParser';

export default function CommunityHub() {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('trending');
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);

    // Post Creation State
    const [newPostContent, setNewPostContent] = useState('');
    const [postType, setPostType] = useState('discussion'); // 'discussion', 'question', 'resource'
    const [attachmentType, setAttachmentType] = useState('none'); // 'none', 'image', 'code', 'file'
    const [attachmentValue, setAttachmentValue] = useState(''); // URL or snippet
    const [codeLanguage, setCodeLanguage] = useState('javascript');

    const [attachmentFile, setAttachmentFile] = useState(null); // For System File
    const [attachmentPreview, setAttachmentPreview] = useState(null); // For Image Preview
    const fileInputRef = useRef(null);

    const [isPosting, setIsPosting] = useState(false);
    const [expandedPostId, setExpandedPostId] = useState(null);

    // Comment Edit State
    const [editingCommentId, setEditingCommentId] = useState(null);
    const [editCommentContent, setEditCommentContent] = useState('');
    const [commentInputs, setCommentInputs] = useState({}); // State for new comments per post

    // Fetch Posts
    useEffect(() => {
        fetchPosts();
    }, [activeTab, user]); // Refetch when tab or user changes (for saved tab)

    const fetchPosts = async () => {
        setLoading(true);
        try {
            let url = `http://localhost:5000/api/posts?filter=${activeTab}`;
            // Append username for filtered queries if needed by backend middleware (logic is there to read from query)
            if (user) {
                url += `&username=${user.username}`;
            }

            const res = await fetch(url);
            const data = await res.json();
            setPosts(data);
        } catch (err) {
            console.error("Failed to fetch posts", err);
        } finally {
            setLoading(false);
        }
    };

    const handleCommentSubmit = async (postId, content) => {
        if (!user) return alert("Please sign in to comment.");
        try {
            const res = await fetch(`http://localhost:5000/api/posts/${postId}/comment`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user.username, content })
            });

            if (res.ok) {
                fetchPosts(); // Refresh to show new comment
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handlePostSubmit = async () => {
        if (!newPostContent.trim() && !attachmentFile) return;
        if (!user) return alert("Please sign in to post.");

        setIsPosting(true);
        try {
            const formData = new FormData();
            formData.append('username', user.username);
            formData.append('title', newPostContent.substring(0, 50) + (newPostContent.length > 50 ? "..." : ""));
            formData.append('content', newPostContent);
            formData.append('type', postType);

            // Handle Media
            const media = {};
            if (attachmentType === 'image' && !attachmentFile) media.imageUrl = attachmentValue;
            if (attachmentType === 'file' && !attachmentFile) media.fileUrl = attachmentValue; // Legacy URL support
            if (attachmentType === 'code') {
                media.codeSnippet = attachmentValue;
                media.language = codeLanguage;
            }
            formData.append('media', JSON.stringify(media));

            if (attachmentFile) {
                formData.append('file', attachmentFile);
            }

            const res = await fetch('http://localhost:5000/api/posts', {
                method: 'POST',
                // Content-Type header excluded so browser sets multipart boundary
                body: formData
            });

            if (res.ok) {
                setNewPostContent('');
                setAttachmentType('none');
                setAttachmentValue('');
                setAttachmentFile(null);
                setAttachmentPreview(null);
                fetchPosts(); // Refresh feed
            } else {
                const errData = await res.json();
                alert("Failed to post: " + errData.message);
            }
        } catch (err) {
            console.error(err);
            alert("Error posting.");
        } finally {
            setIsPosting(false);
        }
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        processFile(file);
    };

    const handlePaste = (e) => {
        if (e.clipboardData.files.length > 0) {
            e.preventDefault(); // Prevent default if needed, or let text paste too
            processFile(e.clipboardData.files[0]);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer.files.length > 0) {
            processFile(e.dataTransfer.files[0]);
        }
    };

    const processFile = (file) => {
        setAttachmentFile(file);
        // Create preview if image
        if (file.type.startsWith('image/')) {
            setAttachmentType('image');
            const reader = new FileReader();
            reader.onloadend = () => {
                setAttachmentPreview(reader.result);
            };
            reader.readAsDataURL(file);
        } else {
            setAttachmentType('file');
            setAttachmentPreview(null); // Or Generic File Icon
        }
    };

    const handleVote = async (postId, type) => {
        if (!user) return alert("Please sign in to vote.");
        // Optimistic update could go here
        try {
            await fetch(`http://localhost:5000/api/posts/${postId}/vote`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user.username, type })
            });
            fetchPosts(); // Refresh counts
        } catch (err) {
            console.error(err);
        }
    };

    const handleSave = async (postId) => {
        if (!user) return alert("Please sign in to save.");
        const isSaved = user.savedPosts?.includes(postId);
        const endpoint = `http://localhost:5000/api/user/save-post/${postId}`;
        const method = isSaved ? 'DELETE' : 'POST';

        try {
            await fetch(endpoint, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user.username })
            });
            alert(isSaved ? "Removed from saved." : "Saved to profile!");
        } catch (err) {
            console.error(err);
        }
    };

    const handleCommentVote = async (postId, commentId, type) => {
        if (!user) return alert("Please sign in to vote.");
        try {
            await fetch(`http://localhost:5000/api/posts/${postId}/comment/${commentId}/vote`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user.username, type })
            });
            // Ideally optimistic update, but fetchPosts works for MVP
            fetchPosts();
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeleteComment = async (postId, commentId) => {
        if (!window.confirm("Are you sure you want to delete this comment?")) return;
        try {
            await fetch(`http://localhost:5000/api/posts/${postId}/comment/${commentId}`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user.username })
            });
            fetchPosts();
        } catch (err) {
            console.error(err);
        }
    };

    const handleEditCommentSubmit = async (postId, commentId) => {
        if (!editCommentContent.trim()) {
            console.warn("Edit comment content is empty");
            return;
        }

        console.log("Submitting comment edit:", { postId, commentId, content: editCommentContent });

        try {
            const res = await fetch(`http://localhost:5000/api/posts/${postId}/comment/${commentId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: user?.username,
                    content: editCommentContent
                })
            });

            console.log("Edit comment response status:", res.status);

            if (res.ok) {
                setEditingCommentId(null);
                setEditCommentContent('');
                await fetchPosts(); // Ensure posts are re-fetched
                console.log("Comment edit saved and posts refreshed");
            } else {
                const errData = await res.json();
                console.error("Failed to save comment edit:", errData);
                alert("Failed to save comment. Please try again.");
            }
        } catch (err) {
            console.error("Error submitting comment edit:", err);
            alert("Network error while saving comment.");
        }
    };

    // Post Management
    const [editingPostId, setEditingPostId] = useState(null);
    const [editPostContent, setEditPostContent] = useState('');
    const [editPostMedia, setEditPostMedia] = useState(null); // Existing media on the post
    // New Media State for Editing
    const [editAttachmentType, setEditAttachmentType] = useState('none');
    const [editAttachmentValue, setEditAttachmentValue] = useState('');
    const [editCodeLanguage, setEditCodeLanguage] = useState('javascript');
    const [editAttachmentFile, setEditAttachmentFile] = useState(null);
    const editFileInputRef = useRef(null);

    const handleDeletePost = async (postId) => {
        if (!window.confirm("Are you sure you want to delete this post? This cannot be undone.")) return;
        try {
            const res = await fetch(`http://localhost:5000/api/posts/${postId}`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user.username }) // For potential auth check consistency
            });
            if (res.ok) {
                // Show toast?
                fetchPosts();
            } else {
                alert("Failed to delete post");
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleEditPostSubmit = async (postId) => {
        if (!editPostContent.trim()) return;
        try {
            // Prepare payload - switch to FormData if file is new, or JSON if only text/existing media
            let body;
            const headers = {};

            // Logic:
            // If we have a new editAttachmentFile, we MUST use FormData.
            // If we have new text/code/link media (editAttachmentType !== 'none'), we use JSON (unless file).
            // If we just have 'editPostMedia' (existing) or cleared it, we use JSON.

            // Simplify: Always use FormData for consistency if feasible? No, Backend PUT handles both but FormData is cleaner if file.
            // Actually, my Backend PUT update supports upload.single('file').

            const isNewFile = editAttachmentFile !== null;

            if (isNewFile) {
                const formData = new FormData();
                formData.append('username', user?.username || 'ignored');
                formData.append('content', editPostContent);
                formData.append('file', editAttachmentFile);

                // Construct media object for file type
                let media = {};
                // If it's a file upload, backend handles URL generation.
                // But we might want to pass other media fields if mixed? (Not supported strictly, one media per post usually)
                // If 'file' is sent, backend logic creates media.imageUrl or media.fileUrl.

                // If we also had existing media, it gets replaced by new file.
                // If we want to KEEP existing media + add file? typically one attachment per post.
                // Assumption: New attachment replaces old.

                formData.append('media', JSON.stringify(media));

                body = formData;
                // No Content-Type header for FormData
            } else {
                // JSON Payload
                headers['Content-Type'] = 'application/json';

                let media = editPostMedia; // Default to keeping existing

                // If user added new non-file media (Link/Code)
                if (editAttachmentType === 'code') {
                    media = { codeSnippet: editAttachmentValue, language: editCodeLanguage };
                } else if (editAttachmentType === 'image' && editAttachmentValue) {
                    media = { imageUrl: editAttachmentValue };
                } else if (editAttachmentType === 'file' && editAttachmentValue) {
                    media = { fileUrl: editAttachmentValue };
                }

                // If user explicitly removed media (editPostMedia is null and no new type)
                // 'media' variable is already null if editPostMedia was null.

                body = JSON.stringify({
                    username: user?.username || 'ignored',
                    content: editPostContent,
                    media: media
                });
            }

            const res = await fetch(`http://localhost:5000/api/posts/${postId}`, {
                method: 'PUT',
                headers: headers,
                body: body
            });

            if (res.ok) {
                setEditingPostId(null);
                setEditPostContent('');
                setEditPostMedia(null);
                setEditAttachmentType('none');
                setEditAttachmentFile(null);
                setEditAttachmentValue('');
                fetchPosts();
            }
        } catch (err) {
            console.error("Failed to update post:", err);
        }
    };

    const processEditFile = (file) => {
        setEditAttachmentFile(file);
        // We can't easily preview it as 'editPostMedia' structure without uploading?
        // Or we can create a temporary object for preview?
        // Let's just set type.
        if (file.type.startsWith('image/')) {
            setEditAttachmentType('image');
            // Preview logic similar to create?
            // For now just show filename in UI
        } else {
            setEditAttachmentType('file');
        }
        // Clear existing media preview if replacing
        setEditPostMedia(null);
    };

    // Quick Share Feedback
    const handleShare = (postId) => {
        navigator.clipboard.writeText(window.location.origin + `/community/${postId}`);
        alert("Link copied to clipboard!");
    };

    const handleShareComment = (postId, commentId) => {
        navigator.clipboard.writeText(window.location.origin + `/community/${postId}#comment-${commentId}`);
        alert("Comment link copied to clipboard!");
    };

    const handleCommentInput = (postId, value) => {
        setCommentInputs(prev => ({ ...prev, [postId]: value }));
    };

    const onCommentSubmit = async (postId) => {
        const content = commentInputs[postId];
        if (!content?.trim()) return;
        await handleCommentSubmit(postId, content);
        setCommentInputs(prev => ({ ...prev, [postId]: '' }));
    };

    // Notifications State
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [showNotifications, setShowNotifications] = useState(false);

    useEffect(() => {
        if (user) fetchNotifications();
    }, [user]);

    const fetchNotifications = async () => {
        if (!user) return;
        try {
            const res = await fetch(`http://localhost:5000/api/notifications?username=${user.username}`);
            if (res.ok) {
                const data = await res.json();
                setNotifications(data.notifications);
                setUnreadCount(data.unreadCount);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const markAsRead = async (id) => {
        try {
            await fetch(`http://localhost:5000/api/notifications/${id}/read?username=${user.username}`, { method: 'PUT' });
            setNotifications(notifications.map(n => n._id === id ? { ...n, isRead: true } : n));
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (err) { console.error(err); }
    };

    const handleNotificationClick = (n) => {
        if (!n.isRead) markAsRead(n._id);
        // Navigate or expand post if needed
        // For now, if we have expandedPostId logic, we could use it if on same page
        if (n.post?._id) {
            // Basic scrolling or finding post logic could happen here
        }
    };

    return (
        <div className="bg-background-light dark:bg-background-dark text-gray-900 dark:text-gray-100 font-sans antialiased min-h-screen flex flex-col transition-colors duration-200">
            <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Community Hub</h1>
                        <p className="text-text-secondary-light dark:text-text-secondary-dark">Connect with peers, share knowledge, and grow together.</p>
                    </div>
                    <div className="flex gap-3 items-center">
                        {/* Notification Bell */}
                        <div className="relative">
                            <button
                                onClick={() => setShowNotifications(!showNotifications)}
                                className="p-2 bg-white dark:bg-card-dark border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition relative"
                            >
                                <span className="material-icons-outlined text-xl text-gray-600 dark:text-gray-300">notifications</span>
                                {unreadCount > 0 && (
                                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] flex items-center justify-center">
                                        {unreadCount > 9 ? '9+' : unreadCount}
                                    </span>
                                )}
                            </button>

                            {/* Dropdown */}
                            {showNotifications && (
                                <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 z-50 overflow-hidden animate-fade-in origin-top-right">
                                    <div className="p-3 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                                        <h3 className="font-bold text-sm">Notifications</h3>
                                        <button onClick={fetchNotifications} className="text-xs text-primary hover:underline">Refresh</button>
                                    </div>
                                    <div className="max-h-80 overflow-y-auto">
                                        {notifications.length === 0 ? (
                                            <div className="p-4 text-center text-sm text-gray-500">No notifications</div>
                                        ) : (
                                            notifications.map(n => (
                                                <div
                                                    key={n._id}
                                                    onClick={() => handleNotificationClick(n)}
                                                    className={`p-3 border-b border-gray-100 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition ${!n.isRead ? 'bg-primary/5' : ''}`}
                                                >
                                                    <div className="flex gap-3">
                                                        <img src={n.sender?.profileImage || "https://ui-avatars.com/api/?name=User"} className="h-8 w-8 rounded-full flex-shrink-0" alt="" />
                                                        <div className="text-sm">
                                                            <p className="leading-snug">
                                                                <span className="font-bold">{n.sender?.username}</span> {n.content}
                                                            </p>
                                                            <span className="text-xs text-text-secondary-light">{new Date(n.createdAt).toLocaleDateString()}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Filter Button (Visual only for now) */}
                        <button className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-card-dark border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition shadow-sm">
                            <span className="material-icons-outlined text-lg">filter_list</span>
                            Filter
                        </button>
                        <button
                            onClick={() => document.getElementById('post-input').focus()}
                            className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg text-sm font-medium transition shadow-lg shadow-primary/20"
                        >
                            <span className="material-icons-round text-lg">add</span>
                            New Post
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Main Content */}
                    <div className="lg:col-span-8 space-y-6">
                        {/* Create Post Card */}
                        <div className="bg-card-light dark:bg-card-dark rounded-xl p-4 shadow-soft border border-gray-200 dark:border-gray-700">
                            <div className="flex gap-4">
                                <img
                                    alt="Current user"
                                    className="h-10 w-10 rounded-full object-cover flex-shrink-0"
                                    src={user?.profileImage || "https://ui-avatars.com/api/?name=User"}
                                />
                                <div className="flex-grow">
                                    <div
                                        className={`relative w-full transition mb-3 rounded-lg border-2 ${attachmentFile ? 'border-primary/50 bg-primary/5' : 'border-transparent'}`}
                                        onDragOver={handleDragOver}
                                        onDrop={handleDrop}
                                    >
                                        <textarea
                                            id="post-input"
                                            value={newPostContent}
                                            onChange={(e) => setNewPostContent(e.target.value)}
                                            onPaste={handlePaste}
                                            className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition min-h-[80px]"
                                            placeholder="Share your knowledge or ask a doubt... (Drag & Drop files or Paste images)"
                                        />

                                        {/* File Preview Overlay or Attachment Indicator */}
                                        {attachmentFile && (
                                            <div className="absolute bottom-2 left-2 right-2 bg-white dark:bg-gray-800 p-2 rounded-md shadow-sm border border-gray-200 dark:border-gray-700 flex justify-between items-center animate-fade-in">
                                                <div className="flex items-center gap-2 overflow-hidden">
                                                    {attachmentPreview ? (
                                                        <img src={attachmentPreview} alt="Preview" className="h-8 w-8 object-cover rounded" />
                                                    ) : (
                                                        <span className="material-icons-outlined text-gray-500">description</span>
                                                    )}
                                                    <span className="text-xs truncate max-w-[200px] text-gray-700 dark:text-gray-300 font-medium">
                                                        {attachmentFile.name}
                                                    </span>
                                                </div>
                                                <button
                                                    onClick={() => { setAttachmentFile(null); setAttachmentType('none'); }}
                                                    className="text-gray-400 hover:text-red-500"
                                                >
                                                    <span className="material-icons-round text-sm">close</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex justify-between items-center">
                                        <div className="flex gap-2 text-text-secondary-light dark:text-text-secondary-dark">
                                            {/* Hidden File Input */}
                                            <input
                                                type="file"
                                                ref={fileInputRef}
                                                className="hidden"
                                                onChange={handleFileSelect}
                                            />

                                            <button
                                                onClick={() => fileInputRef.current?.click()}
                                                className={`p-1.5 rounded-md transition ${attachmentFile || attachmentType === 'image' ? 'bg-primary/20 text-primary' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                                                title="Upload Image or File"
                                            >
                                                <span className="material-icons-outlined text-lg">image</span>
                                            </button>
                                            <button
                                                onClick={() => setAttachmentType(attachmentType === 'code' ? 'none' : 'code')}
                                                className={`p-1.5 rounded-md transition ${attachmentType === 'code' ? 'bg-primary/20 text-primary' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                                            >
                                                <span className="material-icons-outlined text-lg">code</span>
                                            </button>
                                            <button
                                                onClick={() => fileInputRef.current?.click()}
                                                className={`p-1.5 rounded-md transition ${attachmentType === 'file' && !attachmentFile ? 'bg-primary/20 text-primary' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                                                title="Attach File"
                                            >
                                                <span className="material-icons-outlined text-lg">attach_file</span>
                                            </button>
                                        </div>
                                        <button
                                            onClick={handlePostSubmit}
                                            disabled={isPosting || !newPostContent.trim()}
                                            className="px-4 py-1.5 bg-primary/10 text-primary hover:bg-primary hover:text-white rounded-md text-sm font-medium transition disabled:opacity-50"
                                        >
                                            {isPosting ? 'Posting...' : 'Post'}
                                        </button>
                                    </div>

                                    {/* Attachment Inputs */}
                                    {attachmentType !== 'none' && (
                                        <div className="mt-3 bg-gray-50 dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700 animate-fade-in">
                                            {attachmentType === 'image' && (
                                                <input
                                                    type="text"
                                                    placeholder="Enter Image URL..."
                                                    value={attachmentValue}
                                                    onChange={(e) => setAttachmentValue(e.target.value)}
                                                    className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded px-3 py-2 text-sm"
                                                />
                                            )}
                                            {attachmentType === 'file' && (
                                                <input
                                                    type="text"
                                                    placeholder="Enter File URL (PDF, videolink, etc)..."
                                                    value={attachmentValue}
                                                    onChange={(e) => setAttachmentValue(e.target.value)}
                                                    className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded px-3 py-2 text-sm"
                                                />
                                            )}
                                            {attachmentType === 'code' && (
                                                <div className="space-y-2">
                                                    <select
                                                        value={codeLanguage}
                                                        onChange={(e) => setCodeLanguage(e.target.value)}
                                                        className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded px-3 py-2 text-sm"
                                                    >
                                                        <option value="javascript">JavaScript</option>
                                                        <option value="python">Python</option>
                                                        <option value="html">HTML</option>
                                                        <option value="css">CSS</option>
                                                        <option value="java">Java</option>
                                                        <option value="cpp">C++</option>
                                                    </select>
                                                    <textarea
                                                        placeholder="Paste your code snippet here..."
                                                        value={attachmentValue}
                                                        onChange={(e) => setAttachmentValue(e.target.value)}
                                                        className="w-full h-32 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded px-3 py-2 text-sm font-mono"
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className="border-b border-gray-200 dark:border-gray-700">
                            <nav className="-mb-px flex space-x-6 overflow-x-auto no-scrollbar">
                                <nav className="-mb-px flex space-x-6 overflow-x-auto no-scrollbar">
                                    {['trending', 'newest', 'myposts', 'saved', 'unanswered'].map(tab => (
                                        <button
                                            key={tab}
                                            onClick={() => setActiveTab(tab)}
                                            className={`capitalize border-b-2 ${activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-text-secondary-light dark:text-text-secondary-dark hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300'} whitespace-nowrap pb-3 px-1 text-sm font-medium`}
                                        >
                                            {tab === 'myposts' ? 'My Posts' : tab}
                                        </button>
                                    ))}
                                </nav>
                            </nav>
                        </div>

                        {/* Posts List */}
                        {loading ? (
                            <div className="text-center py-10 text-gray-500">Loading posts...</div>
                        ) : posts.length === 0 ? (
                            <div className="text-center py-10 text-gray-500">No posts found. Be the first to start a discussion!</div>
                        ) : (
                            posts.map(post => {
                                const isLiked = post.upvotes?.includes(user?._id);
                                const isDisliked = post.downvotes?.includes(user?._id);
                                const isSaved = user?.savedPosts?.includes(post._id);

                                return (
                                    <article key={post._id} className="bg-card-light dark:bg-card-dark rounded-xl p-5 shadow-soft border border-gray-200 dark:border-gray-700 flex flex-col gap-4 transition hover:shadow-md">

                                        <div className="flex-grow">
                                            <div className="flex justify-between items-start mb-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                                                        @{post.author?.username || "user"}
                                                    </span>
                                                    <span className="text-xs text-text-secondary-light dark:text-text-secondary-dark">
                                                        • {new Date(post.createdAt).toLocaleDateString()}
                                                    </span>
                                                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${post.type === 'question' ? 'bg-red-100 text-red-600 border-red-200' :
                                                        post.type === 'resource' ? 'bg-blue-100 text-blue-600 border-blue-200' :
                                                            'bg-gray-100 text-gray-600 border-gray-200'
                                                        }`}>
                                                        {post.type}
                                                    </span>
                                                </div>

                                                {/* Post Author Check - Robust */}
                                                {(user && (
                                                    (post.author?._id && String(post.author._id) === String(user._id)) ||
                                                    (typeof post.author === 'string' && String(post.author) === String(user._id)) ||
                                                    (post.author?.username && user.username && post.author.username === user.username)
                                                )) && (
                                                        <div className="flex gap-1">
                                                            <button
                                                                onClick={() => {
                                                                    setEditingPostId(post._id);
                                                                    setEditPostContent(post.content);
                                                                    setEditPostMedia(post.media || null);
                                                                    // Reset edit attachments state
                                                                    setEditAttachmentType('none');
                                                                    setEditAttachmentFile(null);
                                                                    setEditAttachmentValue('');
                                                                }}
                                                                className="text-gray-400 hover:text-blue-500 p-1"
                                                                title="Edit Post"
                                                            >
                                                                <span className="material-icons-outlined text-base">edit</span>
                                                            </button>
                                                            <button
                                                                onClick={() => handleDeletePost(post._id)}
                                                                className="text-gray-400 hover:text-red-500 p-1"
                                                                title="Delete Post"
                                                            >
                                                                <span className="material-icons-outlined text-base">delete</span>
                                                            </button>
                                                        </div>
                                                    )}
                                            </div>

                                            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 leading-snug">
                                                {post.title}
                                            </h3>

                                            {editingPostId === post._id ? (
                                                <div className="mb-4">
                                                    <textarea
                                                        value={editPostContent}
                                                        onChange={(e) => setEditPostContent(e.target.value)}
                                                        className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-2 text-sm mb-2"
                                                        rows={4}
                                                    />

                                                    {/* Media Edit Preview (Existing) */}
                                                    {editPostMedia && !editAttachmentFile && editAttachmentType === 'none' && (
                                                        <div className="relative mb-3 p-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg flex items-center justify-between">
                                                            <div className="flex items-center gap-2 overflow-hidden">
                                                                <span className="material-icons-outlined text-gray-500">
                                                                    {editPostMedia.imageUrl ? 'image' : editPostMedia.codeSnippet ? 'code' : 'description'}
                                                                </span>
                                                                <span className="text-xs truncate max-w-[200px] text-gray-700 dark:text-gray-300 font-medium">
                                                                    {editPostMedia.imageUrl ? 'Image Attachment' : editPostMedia.codeSnippet ? 'Code Snippet' : 'File Attachment'}
                                                                </span>
                                                            </div>
                                                            <button
                                                                onClick={() => setEditPostMedia(null)}
                                                                className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 p-1 rounded transition"
                                                                title="Remove Attachment"
                                                            >
                                                                <span className="material-icons-round text-sm">close</span>
                                                            </button>
                                                        </div>
                                                    )}

                                                    {/* New Attachment Controls for Edit */}
                                                    <div className="mb-3">
                                                        {/* Hidden File Input for Edit */}
                                                        <input
                                                            type="file"
                                                            ref={editFileInputRef}
                                                            className="hidden"
                                                            onChange={(e) => {
                                                                if (e.target.files[0]) processEditFile(e.target.files[0]);
                                                            }}
                                                        />

                                                        {editAttachmentFile && (
                                                            <div className="flex items-center gap-2 mb-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-100 dark:border-blue-900/50">
                                                                <span className="material-icons-round text-blue-500 text-sm">attach_file</span>
                                                                <span className="text-xs font-bold text-blue-700 dark:text-blue-300 truncate max-w-[150px]">
                                                                    {editAttachmentFile.name}
                                                                </span>
                                                                <button onClick={() => { setEditAttachmentFile(null); setEditAttachmentType('none'); }} className="text-red-500 hover:text-red-700">
                                                                    <span className="material-icons-round text-sm">close</span>
                                                                </button>
                                                            </div>
                                                        )}

                                                        <div className="flex gap-2">
                                                            <button
                                                                onClick={() => editFileInputRef.current?.click()}
                                                                className={`p-1.5 rounded-md transition ${editAttachmentFile ? 'bg-primary/20 text-primary' : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600'}`}
                                                                title="Upload Image/File"
                                                            >
                                                                <span className="material-icons-outlined text-lg">attach_file</span>
                                                            </button>
                                                            <button
                                                                onClick={() => setEditAttachmentType(editAttachmentType === 'code' ? 'none' : 'code')}
                                                                className={`p-1.5 rounded-md transition ${editAttachmentType === 'code' ? 'bg-primary/20 text-primary' : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600'}`}
                                                                title="Verify Code"
                                                            >
                                                                <span className="material-icons-outlined text-lg">code</span>
                                                            </button>
                                                        </div>

                                                        {/* Code Input for Edit */}
                                                        {editAttachmentType === 'code' && (
                                                            <div className="mt-2 space-y-2 animate-fade-in">
                                                                <select
                                                                    value={editCodeLanguage}
                                                                    onChange={(e) => setEditCodeLanguage(e.target.value)}
                                                                    className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-600 rounded px-2 py-1 text-xs"
                                                                >
                                                                    <option value="javascript">JavaScript</option>
                                                                    <option value="python">Python</option>
                                                                    <option value="html">HTML</option>
                                                                    <option value="css">CSS</option>
                                                                    <option value="java">Java</option>
                                                                    <option value="cpp">C++</option>
                                                                </select>
                                                                <textarea
                                                                    placeholder="Paste your code snippet here..."
                                                                    value={editAttachmentValue}
                                                                    onChange={(e) => setEditAttachmentValue(e.target.value)}
                                                                    className="w-full h-24 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-600 rounded px-2 py-1 text-xs font-mono"
                                                                />
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="flex gap-2 justify-end">
                                                        <button
                                                            onClick={() => setEditingPostId(null)}
                                                            className="px-3 py-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                                                        >
                                                            Cancel
                                                        </button>
                                                        <button
                                                            onClick={() => handleEditPostSubmit(post._id)}
                                                            className="px-3 py-1 text-sm bg-primary text-white rounded-lg hover:bg-primary-hover"
                                                        >
                                                            Save
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <p className="text-text-secondary-light dark:text-text-secondary-dark text-sm mb-4 leading-relaxed whitespace-pre-wrap">
                                                    {parseContentWithMentions(post.content)}
                                                </p>
                                            )}

                                            {/* Media rendering */}
                                            {post.media?.imageUrl && (
                                                <div className="relative w-full h-64 rounded-lg overflow-hidden mb-4 border border-gray-200 dark:border-gray-700">
                                                    <img src={post.media.imageUrl} alt="Attachment" className="w-full h-full object-cover" />
                                                </div>
                                            )}
                                            {post.media?.codeSnippet && (
                                                <div className="rounded-lg overflow-hidden mb-4 border border-gray-200 dark:border-gray-700 bg-gray-900 text-gray-100 text-sm">
                                                    <div className="flex justify-between items-center px-4 py-2 bg-gray-800 border-b border-gray-700">
                                                        <span className="text-xs uppercase font-bold text-gray-400">{post.media.language}</span>
                                                        <button
                                                            onClick={() => navigator.clipboard.writeText(post.media.codeSnippet)}
                                                            className="text-gray-400 hover:text-white transition"
                                                        >
                                                            <span className="material-icons-outlined text-base">content_copy</span>
                                                        </button>
                                                    </div>
                                                    <pre className="p-4 overflow-x-auto">
                                                        <code>{post.media.codeSnippet}</code>
                                                    </pre>
                                                </div>
                                            )}
                                            {post.media?.fileUrl && (
                                                <a href={post.media.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition mb-4">
                                                    <div className="bg-primary/10 text-primary p-2 rounded-lg">
                                                        <span className="material-icons-outlined">description</span>
                                                    </div>
                                                    <div className="flex-grow">
                                                        <p className="text-sm font-bold text-gray-900 dark:text-white">Attached File</p>
                                                        <p className="text-xs text-text-secondary-light">Click to view/download</p>
                                                    </div>
                                                    <span className="material-icons-outlined text-gray-400">open_in_new</span>
                                                </a>
                                            )}

                                            <div className="flex items-center gap-6 border-t border-gray-200 dark:border-gray-700 pt-3">
                                                <button
                                                    onClick={() => setExpandedPostId(expandedPostId === post._id ? null : post._id)}
                                                    className={`flex items-center gap-1.5 text-sm transition group ${expandedPostId === post._id ? 'text-primary' : 'text-text-secondary-light dark:text-text-secondary-dark hover:text-primary'}`}
                                                >
                                                    <span className="material-icons-outlined text-lg group-hover:scale-110 transition">chat_bubble_outline</span>
                                                    {post.comments?.length || 0} Comments
                                                </button>
                                                <button
                                                    onClick={() => handleShare(post._id)}
                                                    className="flex items-center gap-1.5 text-text-secondary-light dark:text-text-secondary-dark text-sm hover:text-primary transition group"
                                                >
                                                    <span className="material-icons-outlined text-lg group-hover:scale-110 transition">share</span>
                                                    Share
                                                </button>
                                                <button
                                                    onClick={() => handleSave(post._id)}
                                                    className={`flex items-center gap-1.5 text-sm transition group ${isSaved ? 'text-primary' : 'text-text-secondary-light dark:text-text-secondary-dark hover:text-primary'}`}
                                                >
                                                    <span className={`material-icons-outlined text-lg group-hover:scale-110 transition`}>
                                                        {isSaved ? 'bookmark' : 'bookmark_border'}
                                                    </span>
                                                    {isSaved ? 'Saved' : 'Save'}
                                                </button>
                                            </div>

                                            {/* Comments Section */}
                                            {expandedPostId === post._id && (
                                                <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 animate-fade-in">
                                                    {/* Comment Input */}
                                                    <div className="flex gap-3 mb-4 items-start">
                                                        <img
                                                            src={user?.profileImage || "https://ui-avatars.com/api/?name=User"}
                                                            alt="User"
                                                            className="w-8 h-8 rounded-full mt-1"
                                                        />
                                                        <div className="flex-grow relative">
                                                            <textarea
                                                                value={commentInputs[post._id] || ''}
                                                                onChange={(e) => handleCommentInput(post._id, e.target.value)}
                                                                onKeyDown={(e) => {
                                                                    if (e.key === 'Enter' && !e.shiftKey) {
                                                                        e.preventDefault();
                                                                        onCommentSubmit(post._id);
                                                                    }
                                                                }}
                                                                placeholder="Write a comment..."
                                                                className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition min-h-[50px] resize-y pr-12"
                                                                rows={1}
                                                            />
                                                            <button
                                                                onClick={() => onCommentSubmit(post._id)}
                                                                disabled={!commentInputs[post._id]?.trim()}
                                                                className="absolute right-2 bottom-2.5 p-1.5 text-primary hover:bg-primary/10 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                                                            >
                                                                <span className="material-icons-round text-xl">send</span>
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {/* Comments List */}
                                                    <div className="space-y-3 pl-2">
                                                        {post.comments && post.comments.length > 0 ? (
                                                            post.comments.map((comment, idx) => {
                                                                const isCommentLiked = comment.upvotes?.includes(user?._id);
                                                                const isCommentDisliked = comment.downvotes?.includes(user?._id);
                                                                // Use String() for safe comparison of ObjectId vs string
                                                                const isAuthor = user && (String(user._id) === String(comment.author?._id || comment.author) || String(user._id) === String(post.author?._id || post.author));

                                                                return (
                                                                    <div key={idx} className="flex gap-3 group/comment">
                                                                        <img
                                                                            src={comment.author?.profileImage || "https://ui-avatars.com/api/?name=" + (comment.authorName || "User")}
                                                                            alt={comment.authorName}
                                                                            className="w-6 h-6 rounded-full mt-1"
                                                                        />
                                                                        <div className="flex-grow">
                                                                            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                                                                                <div className="flex justify-between items-baseline mb-1">
                                                                                    <span className="text-xs font-bold text-gray-900 dark:text-white">
                                                                                        {comment.author?.username || comment.authorName || "User"}
                                                                                    </span>
                                                                                    <span className="text-[10px] text-gray-500">
                                                                                        {new Date(comment.createdAt).toLocaleDateString()}
                                                                                    </span>
                                                                                </div>

                                                                                {editingCommentId === comment._id ? (
                                                                                    <div className="mt-1">
                                                                                        <textarea
                                                                                            value={editCommentContent}
                                                                                            onChange={(e) => setEditCommentContent(e.target.value)}
                                                                                            className="w-full bg-white dark:bg-gray-900 border border-primary/50 rounded-md p-2 text-sm"
                                                                                        />
                                                                                        <div className="flex gap-2 mt-2 justify-end">
                                                                                            <button onClick={() => setEditingCommentId(null)} className="text-xs text-gray-500 hover:text-gray-700">Cancel</button>
                                                                                            <button onClick={() => handleEditCommentSubmit(post._id, comment._id)} className="text-xs bg-primary text-white px-2 py-1 rounded">Save</button>
                                                                                        </div>
                                                                                    </div>
                                                                                ) : (
                                                                                    <p className="text-sm text-gray-700 dark:text-gray-300">
                                                                                        {parseContentWithMentions(comment.content)}
                                                                                    </p>
                                                                                )}
                                                                            </div>

                                                                            {/* Comment Actions */}
                                                                            <div className="flex items-center gap-3 mt-1 ml-1">
                                                                                <div className="flex items-center gap-1">
                                                                                    <button
                                                                                        onClick={() => handleCommentVote(post._id, comment._id, 'upvote')}
                                                                                        className={`text-[10px] flex items-center gap-0.5 hover:text-primary ${isCommentLiked ? 'text-primary' : 'text-gray-400'}`}
                                                                                    >
                                                                                        <span className="material-icons-outlined text-xs">thumb_up</span>
                                                                                        {comment.upvotes?.length || 0}
                                                                                    </button>
                                                                                    <button
                                                                                        onClick={() => handleCommentVote(post._id, comment._id, 'downvote')}
                                                                                        className={`text-[10px] flex items-center gap-0.5 hover:text-red-500 ${isCommentDisliked ? 'text-red-500' : 'text-gray-400'}`}
                                                                                    >
                                                                                        <span className="material-icons-outlined text-xs">thumb_down</span>
                                                                                    </button>
                                                                                </div>
                                                                                <button
                                                                                    onClick={() => handleShareComment(post._id, comment._id)}
                                                                                    className="text-[10px] flex items-center gap-0.5 text-gray-400 hover:text-primary"
                                                                                    title="Share Comment"
                                                                                >
                                                                                    <span className="material-icons-outlined text-xs">share</span>
                                                                                </button>

                                                                                {/* Consolidated Author Check */}
                                                                                {isAuthor && (
                                                                                    <>
                                                                                        <button
                                                                                            onClick={() => {
                                                                                                setEditingCommentId(comment._id);
                                                                                                setEditCommentContent(comment.content);
                                                                                            }}
                                                                                            className="text-[10px] flex items-center gap-0.5 text-gray-400 hover:text-blue-500 font-medium transition"
                                                                                            title="Edit Comment"
                                                                                        >
                                                                                            <span className="material-icons-outlined text-xs">edit</span>
                                                                                        </button>
                                                                                        <button
                                                                                            onClick={() => handleDeleteComment(post._id, comment._id)}
                                                                                            className="text-[10px] flex items-center gap-0.5 text-gray-400 hover:text-red-500 font-medium transition"
                                                                                            title="Delete Comment"
                                                                                        >
                                                                                            <span className="material-icons-outlined text-xs">delete</span>
                                                                                        </button>
                                                                                    </>
                                                                                )}

                                                                                {/* Allow Post Author to delete comments (Moderation) */}
                                                                                {!isAuthor && user && post.author && (String(post.author._id || post.author) === String(user._id)) && (
                                                                                    <button
                                                                                        onClick={() => handleDeleteComment(post._id, comment._id)}
                                                                                        className="text-[10px] flex items-center gap-0.5 text-gray-400 hover:text-red-500 font-medium transition"
                                                                                        title="Delete Comment (Admin)"
                                                                                    >
                                                                                        <span className="material-icons-outlined text-xs">delete</span>
                                                                                    </button>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })
                                                        ) : (
                                                            <p className="text-sm text-gray-500 italic text-center">No comments yet.</p>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </article>
                                );
                            })
                        )}
                    </div>

                    {/* Sidebar - Keeping Static for now as per plan, but it's part of the UI */}
                    <div className="lg:col-span-4 space-y-6">
                        {/* Peer Teaching */}
                        <div className="bg-card-light dark:bg-card-dark rounded-xl p-5 shadow-soft border border-gray-200 dark:border-gray-700">
                            <div className="flex justify-between items-center mb-4">
                                <div className="flex items-center gap-2">
                                    <span className="material-icons-round text-primary text-xl">school</span>
                                    <h3 className="font-bold text-gray-900 dark:text-white">Peer Teaching</h3>
                                </div>
                                <a className="text-xs font-semibold text-primary hover:underline" href="#">View All</a>
                            </div>
                            {/* ... (Keeping existing static sidebar content for aesthetics) ... */}
                            <div className="space-y-4">
                                <div className="flex items-start gap-3">
                                    <div className="relative">
                                        <img className="h-10 w-10 rounded-full object-cover border border-gray-100 dark:border-gray-700" src="https://lh3.googleusercontent.com/aida-public/AB6AXuA0P8hVgwZAUYE80PQwDUY95nmCgQb8vcfz3Jg2naqWOz9LGayjNYk6yhVNBpWAtd00Xll7gsZBmsRvzN6dGepo6sCoHsVmqfYsdKhXcLqWhw41Day5q6OzIBD1lJE1hlxfX2e4BmxvRUut787C3ppqYCjWCHVQY3rNfklRyx4l0Q6-UL7AfA70o9vWUt-N-m_RGYj4Tsmmfu8tCEgBpIsCxS8mnM_3Y0twO-3cQS155p0_vC-4r-XB3kFi30RPI0HtQ8w_QdIDOI8" alt="" />
                                        <div className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-green-500 border-2 border-white"></div>
                                    </div>
                                    <div className="flex-grow">
                                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">Elena R.</h4>
                                        <p className="text-xs text-text-secondary-light">Python & ML Expert</p>
                                    </div>
                                </div>
                            </div>
                            <button className="w-full mt-5 py-2 border border-primary border-dashed rounded-lg text-primary text-sm font-medium hover:bg-primary/5 transition flex items-center justify-center gap-1">
                                <span className="material-icons-round text-base">add</span>
                                Become a Mentor
                            </button>
                        </div>
                        {/* Study Groups */}
                        <div className="bg-card-light dark:bg-card-dark rounded-xl p-5 shadow-soft border border-gray-200 dark:border-gray-700">
                            <div className="flex justify-between items-center mb-4">
                                <div className="flex items-center gap-2">
                                    <span className="material-icons-round text-primary text-xl">groups</span>
                                    <h3 className="font-bold text-gray-900 dark:text-white">Study Groups</h3>
                                </div>
                                <a className="text-xs font-semibold text-primary hover:underline" href="#">Find More</a>
                            </div>
                            <div className="space-y-4 text-sm text-gray-500">
                                Coming Soon...
                            </div>
                        </div>
                    </div>
                </div>
            </main >
        </div >
    );
}
