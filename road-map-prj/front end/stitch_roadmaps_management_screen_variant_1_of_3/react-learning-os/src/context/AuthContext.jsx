import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        const checkSession = async () => {
            // Check for login success param from Google Redirect
            const params = new URLSearchParams(window.location.search);
            const googleLoginSuccess = params.get('login') === 'success';

            // Always try to validate session from backend to get fresh data (like isGoogleLinked)
            // If localStorage exists, we'll use that for initial render speed but then update
            const storedUser = localStorage.getItem('user');
            if (storedUser) {
                const parsedUser = JSON.parse(storedUser);
                setUser(parsedUser);
                setIsAuthenticated(true);
            }

            try {
                // If we are just arriving from Google Login OR if we have a stored user, check backend
                if (googleLoginSuccess || storedUser) {
                    const response = await fetch('http://localhost:5000/api/auth/me', {
                        credentials: 'include'
                    });

                    if (response.ok) {
                        const data = await response.json();
                        if (data.success) {
                            const userData = data.user;
                            setUser(userData);
                            setIsAuthenticated(true);
                            localStorage.setItem('user', JSON.stringify(userData));
                            // Only navigate if it was a fresh login redirect
                            if (googleLoginSuccess) {
                                window.history.replaceState({}, document.title, window.location.pathname);
                                if (userData.role === 'admin') navigate('/admin-dashboard');
                                else navigate('/dashboard');
                            }
                        }
                    } else {
                        // If backend says unauthorized but we had local storage, clear it?
                        // Only clear if strictly needed. For now, keep local strictly as cache?
                        // Better to clear if 401.
                        if (response.status === 401 && !googleLoginSuccess) {
                            // console.log("Session expired"); 
                            // Maybe don't auto-logout to avoid jarring experience if backend is just restarting
                        }
                    }
                }
            } catch (error) {
                console.error("Session check failed", error);
            } finally {
                setLoading(false);
            }
        };

        checkSession();
    }, []);

    const login = async (username, password, role) => {
        try {
            const response = await fetch('http://localhost:5000/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ username, password, role })
            });

            const data = await response.json();

            if (data.success) {
                const userData = data.user;
                setUser(userData);
                setIsAuthenticated(true);
                localStorage.setItem('user', JSON.stringify(userData));
                localStorage.setItem('role', userData.role);

                if (userData.role === 'admin') {
                    navigate('/admin-dashboard');
                } else {
                    navigate('/dashboard');
                }
                return { success: true };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error('Login Error:', error);
            return { success: false, message: 'Server connection failed' };
        }
    };

    const signup = async (details) => {
        try {
            const response = await fetch('http://localhost:5000/api/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    username: details.username,
                    password: details.password,
                    name: details.name,
                    email: details.email
                })
            });

            const data = await response.json();

            if (data.success) {
                const userData = data.user;
                setUser(userData);
                setIsAuthenticated(true);
                localStorage.setItem('user', JSON.stringify(userData));
                localStorage.setItem('role', 'student');
                navigate('/dashboard');
                return { success: true };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error('Signup Error:', error);
            return { success: false, message: 'Server connection failed' };
        }
    };

    const logout = async () => {
        try {
            await fetch('http://localhost:5000/api/auth/logout', { credentials: 'include' });
        } catch (error) {
            console.error('Logout API Error:', error);
        }
        setUser(null);
        setIsAuthenticated(false);
        localStorage.removeItem('user');
        localStorage.removeItem('role');
        navigate('/welcome');
    };

    const updateUser = (updatedUserData) => {
        setUser(updatedUserData);
        localStorage.setItem('user', JSON.stringify(updatedUserData));
    };

    return (
        <AuthContext.Provider value={{ user, isAuthenticated, loading, login, logout, signup, updateUser }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
