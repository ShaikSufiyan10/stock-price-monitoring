import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import axiosInstance from './axiosConfig';
import { useAuth } from './AuthProvider';

const AuthPage = () => {
    const { loginuser } = useAuth();
    const [activeTab, setActiveTab] = useState('login');
    const [darkMode, setDarkMode] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
    const [showForgotPassword, setShowForgotPassword] = useState(false);

    // Login form state
    const [loginForm, setLoginForm] = useState({
        email: '',
        password: '',
        role: 'USER'
    });

    // Register form state
    const defaultRegisterForm = {
        name: '',
        email: '',
        mobileNumber: '',
        address: '',
        password: '',
        role: 'USER',
        image: null,
    };

    const [registerForm, setRegisterForm] = useState(defaultRegisterForm);
    const [errors, setErrors] = useState({});
    const navigate = useNavigate();

    // Initialize dark mode
    useEffect(() => {
        const isDark = localStorage.getItem('darkMode') === 'true' ||
            window.matchMedia('(prefers-color-scheme: dark)').matches;
        setDarkMode(isDark);
    }, []);

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem('darkMode', darkMode);
    }, [darkMode]);

    const toggleDarkMode = () => {
        setDarkMode(!darkMode);
    };

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setErrors({});
        setShowForgotPassword(false);
    };

    const handleLoginChange = (e) => {
        const { name, value } = e.target;
        setLoginForm(prev => ({
            ...prev,
            [name]: value
        }));

        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleRegisterChange = (e) => {
        const { name, value, type, files } = e.target;

        if (type === 'file') {
            setRegisterForm(prev => ({
                ...prev,
                [name]: files[0]
            }));
        } else {
            setRegisterForm(prev => ({
                ...prev,
                [name]: value
            }));
        }

        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const validateLoginForm = () => {
        const newErrors = {};

        if (!loginForm.email) {
            newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginForm.email)) {
            newErrors.email = 'Please enter a valid email address';
        }

        if (!loginForm.password) {
            newErrors.password = 'Password is required';
        }

        if (!loginForm.role) {
            newErrors.role = 'Please select your role';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const validateRegisterForm = () => {
        const newErrors = {};

        if (!registerForm.name.trim()) {
            newErrors.name = 'Full name is required';
        }

        if (!registerForm.email) {
            newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registerForm.email)) {
            newErrors.email = 'Please enter a valid email address';
        }

        if (!registerForm.password) {
            newErrors.password = 'Password is required';
        } else if (registerForm.password.length < 6) {
            newErrors.password = 'Password must be at least 6 characters';
        }
        if (!registerForm.mobileNumber) {
            newErrors.mobileNumber = 'Mobile number is required';
        } else if (!/^\d{10}$/.test(registerForm.mobileNumber)) {
            newErrors.mobileNumber = 'Please enter a valid 10-digit mobile number';
        }

        if (!registerForm.address.trim()) {
            newErrors.address = 'Address is required';
        }

        if (!registerForm.role) {
            newErrors.role = 'Please select your role';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleLoginSubmit = async (e) => {
        e.preventDefault();

        if (!validateLoginForm()) {
            return;
        }

        setIsLoading(true);

        try {
            const response = await axiosInstance.post('/users/login', loginForm);
            const { user, token } = response.data;
            loginuser(response.data);
            toast.success(`Login successful! Welcome, ${user.name}`);
            // Navigate based on role
            if (user.role === 'FARMER') {
                navigate('/farmer/dashboard');
            } else if (user.role === 'USER') {
                navigate('/customer/dashboard');
            }

        } catch (error) {
            console.error('Login failed:', error.response?.data || error.message);
            toast.error(error.response?.data?.message || 'Login failed. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleRegisterSubmit = async (e) => {
        e.preventDefault();

        if (!validateRegisterForm()) {
            return;
        }

        setIsLoading(true);

        try {
            const formData = new FormData();
            Object.entries(registerForm).forEach(([key, value]) => {
                formData.append(key, value);
            });

            const response = await axiosInstance.post('/users/register', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            const { user, token } = response.data;
            console.log(response.data);


            // Store user data and token
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));

            toast.success(`Registration successful! Welcome, ${user.name}`);

            // Navigate based on role
            if (user.role === 'FARMER') {
                navigate('/farmer/dashboard');
            } else if (user.role === 'USER') {
                navigate('/user/dashboard');
            }

            // Reset form
            setRegisterForm(defaultRegisterForm);

        } catch (error) {
            console.error('Registration failed:', error.response?.data || error.message);
            toast.error(error.response?.data?.message || 'Registration failed. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleForgotPassword = async () => {
        if (!forgotPasswordEmail) {
            toast.error('Please enter your email address');
            return;
        }

        setIsLoading(true);
        try {
            // Implement your forgot password API call here
            // await axiosInstance.post('/users/forgot-password', { email: forgotPasswordEmail });
            toast.success('Password reset instructions sent to your email');
            setShowForgotPassword(false);
            setForgotPasswordEmail('');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to send reset instructions');
        } finally {
            setIsLoading(false);
        }
    };

    const containerVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.6, ease: "easeOut" }
        }
    };

    const tabVariants = {
        hidden: { opacity: 0, x: -20 },
        visible: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: 20 }
    };

    // Forgot Password Modal
    const ForgotPasswordModal = () => (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
        >
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={`p-6 rounded-2xl w-full max-w-md ${darkMode ? 'bg-gray-800' : 'bg-white'}`}
            >
                <h3 className={`text-xl font-bold mb-4 ${darkMode ? 'text-white' : 'text-gray-800'}`}>
                    Reset Your Password
                </h3>
                <p className={`mb-4 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    Enter your email address and we'll send you instructions to reset your password.
                </p>
                <input
                    type="email"
                    value={forgotPasswordEmail}
                    onChange={(e) => setForgotPasswordEmail(e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border mb-4 ${darkMode
                        ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-green-500'
                        : 'border-gray-300 focus:border-green-500'
                        }`}
                    placeholder="Enter your email"
                />
                <div className="flex space-x-3">
                    <button
                        onClick={() => setShowForgotPassword(false)}
                        className={`flex-1 py-3 rounded-xl font-medium ${darkMode
                            ? 'bg-gray-600 hover:bg-gray-500 text-white'
                            : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                            }`}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleForgotPassword}
                        disabled={isLoading}
                        className={`flex-1 py-3 rounded-xl font-medium text-white ${isLoading
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-green-500 hover:bg-green-600'
                            }`}
                    >
                        {isLoading ? 'Sending...' : 'Send Instructions'}
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );

    return (
        <div className={`min-h-screen flex transition-colors duration-300 ${darkMode
            ? 'bg-gradient-to-br from-gray-900 to-gray-800'
            : 'bg-gradient-to-br from-green-50 via-blue-50 to-amber-50'
            }`}>

            {/* Forgot Password Modal */}
            <AnimatePresence>
                {showForgotPassword && <ForgotPasswordModal />}
            </AnimatePresence>

            {/* Left Side - Image Panel */}
            <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
                <motion.div
                    initial={{ opacity: 0, x: -50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.8 }}
                    className="w-full h-full"
                >
                    <img
                        src="https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80"
                        alt="Farm Fresh Vegetables"
                        className="w-full h-full object-cover"
                    />
                    <div className={`absolute inset-0 ${darkMode ? 'bg-black bg-opacity-50' : 'bg-white bg-opacity-20'}`}></div>

                    {/* Overlay Content */}
                    <div className="absolute inset-0 flex flex-col justify-center items-center p-12 text-center">
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3, duration: 0.6 }}
                            className="max-w-md"
                        >
                            <h1 className={`text-4xl font-bold mb-6 ${darkMode ? 'text-white' : 'text-gray-800'}`}>
                                Fresh From Farm to Your Table
                            </h1>
                            <p className={`text-xl mb-8 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                Join thousands of farmers and customers connecting directly for the freshest produce
                            </p>

                            {/* Features Grid */}
                            <div className="grid grid-cols-2 gap-6 mt-12">
                                {[
                                    { icon: '🌱', title: '100% Organic', desc: 'Natural farming' },
                                    { icon: '🚜', title: 'Direct Farmers', desc: 'No middlemen' },
                                    { icon: '🚚', title: 'Fast Delivery', desc: 'Fresh to door' },
                                    { icon: '💰', title: 'Best Prices', desc: 'Fair for all' }
                                ].map((feature, index) => (
                                    <motion.div
                                        key={index}
                                        whileHover={{ scale: 1.05 }}
                                        className={`p-4 rounded-2xl ${darkMode ? 'bg-gray-800 bg-opacity-50' : 'bg-white bg-opacity-70'} backdrop-blur-sm`}
                                    >
                                        <div className="text-3xl mb-2">{feature.icon}</div>
                                        <h3 className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-800'}`}>
                                            {feature.title}
                                        </h3>
                                        <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                            {feature.desc}
                                        </p>
                                    </motion.div>
                                ))}
                            </div>
                        </motion.div>
                    </div>
                </motion.div>
            </div>

            {/* Right Side - Auth Forms */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-4 lg:p-8">
                {/* Dark Mode Toggle */}
                <motion.button
                    onClick={toggleDarkMode}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className={`fixed top-6 right-6 p-3 rounded-full z-10 ${darkMode
                        ? 'bg-yellow-400 text-gray-900'
                        : 'bg-gray-200 text-gray-700'
                        }`}
                >
                    {darkMode ? '☀️' : '🌙'}
                </motion.button>

                {/* Back to Home */}
                <Link
                    to="/"
                    className={`fixed top-6 left-6 flex items-center space-x-2 z-10 ${darkMode ? 'text-green-400' : 'text-green-600'
                        } font-semibold`}
                >
                    <span>←</span>
                    <span>Back to Home</span>
                </Link>

                <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    className={`p-8 rounded-3xl shadow-2xl w-full max-w-md ${darkMode ? 'bg-gray-800' : 'bg-white'
                        }`}
                >
                    {/* Logo */}
                    <div className="text-center mb-8">
                        <div className="flex items-center justify-center space-x-3 mb-4">
                            <img
                                src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRAhlnDu3NX-Te06Y7u-Qmk-P1N_oTq-UbrSw&s"
                                alt="Logo"
                                className="h-12 w-12 rounded-full border-2 border-green-500"
                            />
                            <span className={`text-2xl font-bold ${darkMode ? 'text-green-400' : 'text-green-600'
                                }`}>
                                Farm2You Basket
                            </span>
                        </div>
                        <p className={`${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                            {activeTab === 'login' ? 'Welcome back!' : 'Join our farming community'}
                        </p>
                    </div>

                    {/* Tab Navigation */}
                    <div className={`flex rounded-2xl p-1 mb-8 ${darkMode ? 'bg-gray-700' : 'bg-gray-100'
                        }`}>
                        {['login', 'register'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => handleTabChange(tab)}
                                className={`flex-1 py-3 rounded-xl font-semibold transition-all duration-300 ${activeTab === tab
                                    ? darkMode
                                        ? 'bg-green-600 text-white shadow-lg'
                                        : 'bg-green-500 text-white shadow-lg'
                                    : darkMode
                                        ? 'text-gray-400 hover:text-gray-300'
                                        : 'text-gray-600 hover:text-gray-800'
                                    }`}
                            >
                                {tab === 'login' ? 'Sign In' : 'Sign Up'}
                            </button>
                        ))}
                    </div>

                    <AnimatePresence mode="wait">
                        <motion.div
                            key={activeTab}
                            variants={tabVariants}
                            initial="hidden"
                            animate="visible"
                            exit="exit"
                            transition={{ duration: 0.3 }}
                        >
                            {activeTab === 'login' ? (
                                <form className="space-y-6" onSubmit={handleLoginSubmit}>
                                    {/* Role Selection for Login */}
                                    <div>
                                        <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'
                                            }`}>
                                            I am a *
                                        </label>
                                        <select
                                            name="role"
                                            value={loginForm.role}
                                            onChange={handleLoginChange}
                                            className={`w-full px-4 py-3 rounded-xl border transition-colors ${darkMode
                                                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-green-500 focus:ring-green-500'
                                                : 'border-gray-300 focus:border-green-500 focus:ring-green-500'
                                                } ${errors.role ? 'border-red-500' : ''}`}
                                        >
                                            <option value="USER">Customer</option>
                                            <option value="FARMER">Farmer</option>
                                        </select>
                                        {errors.role && (
                                            <p className="text-red-500 text-xs mt-1">{errors.role}</p>
                                        )}
                                    </div>

                                    {/* Email */}
                                    <div>
                                        <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'
                                            }`}>
                                            Email Address *
                                        </label>
                                        <input
                                            type="email"
                                            name="email"
                                            value={loginForm.email}
                                            onChange={handleLoginChange}
                                            className={`w-full px-4 py-3 rounded-xl border transition-colors ${darkMode
                                                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-green-500 focus:ring-green-500'
                                                : 'border-gray-300 focus:border-green-500 focus:ring-green-500'
                                                } ${errors.email ? 'border-red-500' : ''}`}
                                            placeholder="Enter your email"
                                        />
                                        {errors.email && (
                                            <motion.p
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                className="text-red-500 text-xs mt-1"
                                            >
                                                {errors.email}
                                            </motion.p>
                                        )}
                                    </div>

                                    {/* Password */}
                                    <div>
                                        <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'
                                            }`}>
                                            Password *
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                name="password"
                                                value={loginForm.password}
                                                onChange={handleLoginChange}
                                                className={`w-full px-4 py-3 pr-12 rounded-xl border transition-colors ${darkMode
                                                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-green-500 focus:ring-green-500'
                                                    : 'border-gray-300 focus:border-green-500 focus:ring-green-500'
                                                    } ${errors.password ? 'border-red-500' : ''}`}
                                                placeholder="Enter your password"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${darkMode ? 'text-gray-400' : 'text-gray-500'
                                                    }`}
                                            >
                                                {showPassword ? '👁️' : '👁️‍🗨️'}
                                            </button>
                                        </div>
                                        {errors.password && (
                                            <p className="text-red-500 text-xs mt-1">{errors.password}</p>
                                        )}
                                    </div>

                                    {/* Remember Me & Forgot Password */}
                                    <div className="flex items-center justify-between">
                                        <label className="flex items-center">
                                            <input
                                                type="checkbox"
                                                className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                                            />
                                            <span className={`ml-2 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                                Remember me
                                            </span>
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => setShowForgotPassword(true)}
                                            className={`text-sm ${darkMode ? 'text-green-400 hover:text-green-300' : 'text-green-600 hover:text-green-700'
                                                }`}
                                        >
                                            Forgot password?
                                        </button>
                                    </div>

                                    {/* Submit Button */}
                                    <motion.button
                                        type="submit"
                                        disabled={isLoading}
                                        whileHover={{ scale: isLoading ? 1 : 1.02 }}
                                        whileTap={{ scale: isLoading ? 1 : 0.98 }}
                                        className={`w-full py-4 rounded-xl font-semibold text-lg transition-colors ${isLoading
                                            ? 'bg-gray-400 cursor-not-allowed'
                                            : darkMode
                                                ? 'bg-green-600 hover:bg-green-700 text-white'
                                                : 'bg-green-500 hover:bg-green-600 text-white'
                                            }`}
                                    >
                                        {isLoading ? (
                                            <div className="flex items-center justify-center">
                                                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mr-3"></div>
                                                Signing In...
                                            </div>
                                        ) : (
                                            'Sign In'
                                        )}
                                    </motion.button>
                                </form>
                            ) : (
                                <form className="space-y-6" onSubmit={handleRegisterSubmit}>
                                    {/* Full Name */}
                                    <div>
                                        <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'
                                            }`}>
                                            Full Name *
                                        </label>
                                        <input
                                            type="text"
                                            name="name"
                                            value={registerForm.name}
                                            onChange={handleRegisterChange}
                                            className={`w-full px-4 py-3 rounded-xl border transition-colors ${darkMode
                                                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-green-500 focus:ring-green-500'
                                                : 'border-gray-300 focus:border-green-500 focus:ring-green-500'
                                                } ${errors.name ? 'border-red-500' : ''}`}
                                            placeholder="Enter your full name"
                                        />
                                        {errors.name && (
                                            <p className="text-red-500 text-xs mt-1">{errors.name}</p>
                                        )}
                                    </div>

                                    {/* Email */}
                                    <div>
                                        <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'
                                            }`}>
                                            Email Address *
                                        </label>
                                        <input
                                            type="email"
                                            name="email"
                                            value={registerForm.email}
                                            onChange={handleRegisterChange}
                                            className={`w-full px-4 py-3 rounded-xl border transition-colors ${darkMode
                                                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-green-500 focus:ring-green-500'
                                                : 'border-gray-300 focus:border-green-500 focus:ring-green-500'
                                                } ${errors.email ? 'border-red-500' : ''}`}
                                            placeholder="Enter your email"
                                        />
                                        {errors.email && (
                                            <p className="text-red-500 text-xs mt-1">{errors.email}</p>
                                        )}
                                    </div>

                                    {/* Password */}
                                    <div>
                                        <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'
                                            }`}>
                                            Password *
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                name="password"
                                                value={registerForm.password}
                                                onChange={handleRegisterChange}
                                                className={`w-full px-4 py-3 pr-12 rounded-xl border transition-colors ${darkMode
                                                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-green-500 focus:ring-green-500'
                                                    : 'border-gray-300 focus:border-green-500 focus:ring-green-500'
                                                    } ${errors.password ? 'border-red-500' : ''}`}
                                                placeholder="Create a password"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${darkMode ? 'text-gray-400' : 'text-gray-500'
                                                    }`}
                                            >
                                                {showPassword ? '👁️' : '👁️‍🗨️'}
                                            </button>
                                        </div>
                                        {errors.password && (
                                            <p className="text-red-500 text-xs mt-1">{errors.password}</p>
                                        )}
                                    </div>


                                    {/* Mobile Number */}
                                    <div>
                                        <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'
                                            }`}>
                                            Mobile Number *
                                        </label>
                                        <input
                                            type="tel"
                                            name="mobileNumber"
                                            value={registerForm.mobileNumber}
                                            onChange={handleRegisterChange}
                                            className={`w-full px-4 py-3 rounded-xl border transition-colors ${darkMode
                                                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-green-500 focus:ring-green-500'
                                                : 'border-gray-300 focus:border-green-500 focus:ring-green-500'
                                                } ${errors.mobileNumber ? 'border-red-500' : ''}`}
                                            placeholder="Enter your mobile number"
                                        />
                                        {errors.mobileNumber && (
                                            <p className="text-red-500 text-xs mt-1">{errors.mobileNumber}</p>
                                        )}
                                    </div>

                                    {/* Address */}
                                    <div>
                                        <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'
                                            }`}>
                                            Address *
                                        </label>
                                        <textarea
                                            name="address"
                                            value={registerForm.address}
                                            onChange={handleRegisterChange}
                                            rows="3"
                                            className={`w-full px-4 py-3 rounded-xl border transition-colors ${darkMode
                                                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-green-500 focus:ring-green-500'
                                                : 'border-gray-300 focus:border-green-500 focus:ring-green-500'
                                                } ${errors.address ? 'border-red-500' : ''}`}
                                            placeholder="Enter your complete address"
                                        />
                                        {errors.address && (
                                            <p className="text-red-500 text-xs mt-1">{errors.address}</p>
                                        )}
                                    </div>



                                    {/* Profile Image */}
                                    <div>
                                        <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'
                                            }`}>
                                            Profile Image
                                        </label>
                                        <input
                                            type="file"
                                            name="image"
                                            onChange={handleRegisterChange}
                                            accept="image/*"
                                            className={`w-full px-4 py-3 rounded-xl border transition-colors ${darkMode
                                                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-green-500 focus:ring-green-500'
                                                : 'border-gray-300 focus:border-green-500 focus:ring-green-500'
                                                }`}
                                        />
                                    </div>

                                    {/* Role */}
                                    <div>
                                        <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'
                                            }`}>
                                            I am a *
                                        </label>
                                        <select
                                            name="role"
                                            value={registerForm.role}
                                            onChange={handleRegisterChange}
                                            className={`w-full px-4 py-3 rounded-xl border transition-colors ${darkMode
                                                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-green-500 focus:ring-green-500'
                                                : 'border-gray-300 focus:border-green-500 focus:ring-green-500'
                                                } ${errors.role ? 'border-red-500' : ''}`}
                                        >
                                            <option value="USER">Customer</option>
                                            <option value="FARMER">Farmer</option>
                                        </select>
                                        {errors.role && (
                                            <p className="text-red-500 text-xs mt-1">{errors.role}</p>
                                        )}
                                    </div>

                                    {/* Terms and Conditions */}
                                    <label className="flex items-start">
                                        <input
                                            type="checkbox"
                                            className="rounded border-gray-300 text-green-600 focus:ring-green-500 mt-1"
                                        />
                                        <span className={`ml-2 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                            I agree to the{' '}
                                            <a href="#" className="text-green-500 hover:text-green-600 underline">
                                                Terms and Conditions
                                            </a>{' '}
                                            and{' '}
                                            <a href="#" className="text-green-500 hover:text-green-600 underline">
                                                Privacy Policy
                                            </a>
                                        </span>
                                    </label>

                                    {/* Submit Button */}
                                    <motion.button
                                        type="submit"
                                        disabled={isLoading}
                                        whileHover={{ scale: isLoading ? 1 : 1.02 }}
                                        whileTap={{ scale: isLoading ? 1 : 0.98 }}
                                        className={`w-full py-4 rounded-xl font-semibold text-lg transition-colors ${isLoading
                                            ? 'bg-gray-400 cursor-not-allowed'
                                            : darkMode
                                                ? 'bg-green-600 hover:bg-green-700 text-white'
                                                : 'bg-green-500 hover:bg-green-600 text-white'
                                            }`}
                                    >
                                        {isLoading ? (
                                            <div className="flex items-center justify-center">
                                                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mr-3"></div>
                                                Creating Account...
                                            </div>
                                        ) : (
                                            'Create Account'
                                        )}
                                    </motion.button>
                                </form>
                            )}
                        </motion.div>
                    </AnimatePresence>
                </motion.div>
            </div>
        </div>
    );
};

export default AuthPage;