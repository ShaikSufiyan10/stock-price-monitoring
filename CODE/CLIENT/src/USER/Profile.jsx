import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    FaUser,
    FaEnvelope,
    FaPhone,
    FaMapMarkerAlt,
    FaCalendarAlt,
    FaEdit,
    FaSave,
    FaTimes,
    FaBell,
    FaShieldAlt,
    FaLock,
    FaEye,
    FaEyeSlash,
    FaCheckCircle,
    FaExclamationTriangle,
    FaChartLine,
    FaHistory,
    FaCog,
    FaSignOutAlt,
    FaUpload,
    FaImage
} from 'react-icons/fa';
import Sidebar from '../Sidebar';
import axiosInstance from '../AuthenticationPages/axiosConfig';

const ProfilePage = () => {
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [editMode, setEditMode] = useState(false);
    const [stats, setStats] = useState({});
    const [showChangePassword, setShowChangePassword] = useState(false);
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [imagePreview, setImagePreview] = useState('');
    const [selectedImage, setSelectedImage] = useState(null);

    // Form state - Updated to match backend structure
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        mobileNumber: '',
        address: '',
        image: '',
        fileType: ''
    });

    useEffect(() => {
        fetchUserProfile();
        fetchUserStats();
    }, []);

    const fetchUserProfile = async () => {
        try {
            setLoading(true);
            const response = await axiosInstance.get('/auth/me');
            const userData = response.data;
            setUserProfile(userData);
            setFormData({
                name: userData.name || '',
                email: userData.email || '',
                mobileNumber: userData.mobileNumber || '',
                address: userData.address || '',
                image: userData.image || '',
                fileType: userData.fileType || ''
            });

            if (userData.image) {
                setImagePreview(userData.image);
            }
        } catch (err) {
            console.error('Error fetching profile:', err);
            setError('Failed to load profile data');
        } finally {
            setLoading(false);
        }
    };

    const fetchUserStats = async () => {
        try {
            const [alertsRes, triggeredRes] = await Promise.all([
                axiosInstance.get('/stocks/user/alerts'),
                axiosInstance.get('/stocks/alerts/triggered?limit=100')
            ]);

            const activeAlerts = alertsRes.data.alerts?.filter(alert => alert.isActive) || [];
            const triggeredAlerts = triggeredRes.data.alerts || [];

            setStats({
                totalAlerts: alertsRes.data.alerts?.length || 0,
                activeAlerts: activeAlerts.length,
                triggeredAlerts: triggeredAlerts.length,
                watchlistStocks: [...new Set(alertsRes.data.alerts?.map(alert => alert.stockSymbol))].length
            });
        } catch (err) {
            console.error('Error fetching stats:', err);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedImage(file);
            const previewUrl = URL.createObjectURL(file);
            setImagePreview(previewUrl);
        }
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError('');
        setSuccess('');

        try {
            const formDataToSend = new FormData();
            formDataToSend.append('name', formData.name);
            formDataToSend.append('mobileNumber', formData.mobileNumber);
            formDataToSend.append('address', formData.address);

            if (selectedImage) {
                formDataToSend.append('image', selectedImage);
            }

            const response = await axiosInstance.patch('/auth/update-profile', formDataToSend, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            setUserProfile(response.data.user);
            setSuccess('Profile updated successfully!');
            setEditMode(false);
            setSelectedImage(null);

            // Update image preview with new image URL if available
            if (response.data.user.image) {
                setImagePreview(response.data.user.image);
            }
        } catch (err) {
            console.error('Error updating profile:', err);
            setError(err.response?.data?.message || 'Failed to update profile');
        } finally {
            setSaving(false);
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError('');

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            setError('New passwords do not match');
            setSaving(false);
            return;
        }

        if (passwordData.newPassword.length < 6) {
            setError('Password must be at least 6 characters long');
            setSaving(false);
            return;
        }

        try {
            await axiosInstance.post('/auth/change-password', {
                newPassword: passwordData.newPassword,
                role: 'user' // Assuming user role from your backend
            });

            setSuccess('Password changed successfully!');
            setShowChangePassword(false);
            setPasswordData({
                currentPassword: '',
                newPassword: '',
                confirmPassword: ''
            });
        } catch (err) {
            console.error('Error changing password:', err);
            setError(err.response?.data?.message || 'Failed to change password');
        } finally {
            setSaving(false);
        }
    };

    const handleCancelEdit = () => {
        setFormData({
            name: userProfile?.name || '',
            email: userProfile?.email || '',
            mobileNumber: userProfile?.mobileNumber || '',
            address: userProfile?.address || '',
            image: userProfile?.image || '',
            fileType: userProfile?.fileType || ''
        });
        setImagePreview(userProfile?.image || '');
        setSelectedImage(null);
        setEditMode(false);
        setError('');
        setSuccess('');
    };

    const clearMessages = () => {
        setError('');
        setSuccess('');
    };

    const getAccountStatusColor = (status) => {
        const colors = {
            'Approved': 'bg-green-100 text-green-800',
            'Pending': 'bg-yellow-100 text-yellow-800',
            'Rejected': 'bg-red-100 text-red-800'
        };
        return colors[status] || 'bg-gray-100 text-gray-800';
    };

    if (loading) {
        return (
            <div className="flex min-h-screen bg-gradient-to-br from-blue-50 to-white items-center justify-center">
                <div className="flex items-center space-x-3">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                    <span className="text-lg text-gray-700">Loading profile...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-gradient-to-br from-blue-50 to-white">
            <Sidebar role="user" activeTab="profile" />

            {/* Main Content */}
            <div className="flex-1 p-6">
                <div className="max-w-6xl mx-auto">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-800">Profile Settings</h1>
                            <p className="text-gray-600">Manage your account information and preferences</p>
                        </div>
                        {!editMode && (
                            <button
                                onClick={() => setEditMode(true)}
                                className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                            >
                                <FaEdit className="text-sm" />
                                <span>Edit Profile</span>
                            </button>
                        )}
                    </div>

                    {/* Messages */}
                    {error && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between"
                        >
                            <div className="flex items-center space-x-3">
                                <FaExclamationTriangle className="text-red-500" />
                                <span className="text-red-700">{error}</span>
                            </div>
                            <button onClick={clearMessages} className="text-red-500 hover:text-red-700">
                                <FaTimes />
                            </button>
                        </motion.div>
                    )}

                    {success && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center justify-between"
                        >
                            <div className="flex items-center space-x-3">
                                <FaCheckCircle className="text-green-500" />
                                <span className="text-green-700">{success}</span>
                            </div>
                            <button onClick={clearMessages} className="text-green-500 hover:text-green-700">
                                <FaTimes />
                            </button>
                        </motion.div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Left Column - Profile Info */}
                        <div className="lg:col-span-2 space-y-6">
                            {/* Profile Picture & Personal Information */}
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                                <div className="flex items-center justify-between mb-6">
                                    <h3 className="text-xl font-semibold text-gray-800 flex items-center">
                                        <FaUser className="mr-2 text-blue-600" />
                                        Profile Information
                                    </h3>
                                    {editMode && (
                                        <div className="flex space-x-2">
                                            <button
                                                onClick={handleCancelEdit}
                                                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                onClick={handleSaveProfile}
                                                disabled={saving}
                                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                                            >
                                                {saving ? 'Saving...' : 'Save Changes'}
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-col md:flex-row gap-6">
                                    {/* Profile Picture */}
                                    <div className="flex-shrink-0">
                                        <div className="relative">
                                            <div className="w-32 h-32 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden border-4 border-white shadow-lg">
                                                {imagePreview ? (
                                                    <img
                                                        src={imagePreview}
                                                        alt="Profile"
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <FaUser className="text-gray-400 text-4xl" />
                                                )}
                                            </div>
                                            {editMode && (
                                                <label className="absolute bottom-0 right-0 bg-blue-600 text-white p-2 rounded-full cursor-pointer hover:bg-blue-700 transition-colors">
                                                    <FaUpload className="text-sm" />
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={handleImageChange}
                                                        className="hidden"
                                                    />
                                                </label>
                                            )}
                                        </div>
                                        {editMode && (
                                            <p className="text-xs text-gray-500 mt-2 text-center">
                                                Click the upload icon to change photo
                                            </p>
                                        )}
                                    </div>

                                    {/* Personal Information Form */}
                                    <div className="flex-1">
                                        <form onSubmit={handleSaveProfile} className="space-y-4">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                                        Full Name *
                                                    </label>
                                                    <input
                                                        type="text"
                                                        name="name"
                                                        value={formData.name}
                                                        onChange={handleInputChange}
                                                        disabled={!editMode}
                                                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                                                        required
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                                        Email Address *
                                                    </label>
                                                    <input
                                                        type="email"
                                                        name="email"
                                                        value={formData.email}
                                                        disabled={true} // Email shouldn't be editable
                                                        className="w-full p-3 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed"
                                                    />
                                                    <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                                        Mobile Number *
                                                    </label>
                                                    <input
                                                        type="tel"
                                                        name="mobileNumber"
                                                        value={formData.mobileNumber}
                                                        onChange={handleInputChange}
                                                        disabled={!editMode}
                                                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                                                        placeholder="1234567890"
                                                        pattern="[0-9]{10}"
                                                        required
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                                        Date Registered
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={userProfile?.accountCreatedAt ? new Date(userProfile.accountCreatedAt).toLocaleDateString() : 'N/A'}
                                                        disabled={true}
                                                        className="w-full p-3 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed"
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Address
                                                </label>
                                                <textarea
                                                    name="address"
                                                    value={formData.address}
                                                    onChange={handleInputChange}
                                                    disabled={!editMode}
                                                    rows="3"
                                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                                                    placeholder="Enter your full address"
                                                />
                                            </div>
                                        </form>
                                    </div>
                                </div>
                            </div>

                            {/* Account Status */}
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                                <h3 className="text-xl font-semibold text-gray-800 flex items-center mb-6">
                                    <FaShieldAlt className="mr-2 text-green-600" />
                                    Account Status
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="p-4 border border-gray-200 rounded-lg">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="font-medium text-gray-800">Account Status</p>
                                                <p className="text-sm text-gray-600">Current approval status</p>
                                            </div>
                                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getAccountStatusColor(userProfile?.accountStatus)}`}>
                                                {userProfile?.accountStatus || 'Pending'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="p-4 border border-gray-200 rounded-lg">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="font-medium text-gray-800">Last Updated</p>
                                                <p className="text-sm text-gray-600">Status change date</p>
                                            </div>
                                            <span className="text-sm text-gray-600">
                                                {userProfile?.statusUpdatedAt ? new Date(userProfile.statusUpdatedAt).toLocaleDateString() : 'N/A'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right Column - Stats & Security */}
                        <div className="space-y-6">
                            {/* Profile Stats */}
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                                <h3 className="text-xl font-semibold text-gray-800 flex items-center mb-6">
                                    <FaChartLine className="mr-2 text-blue-600" />
                                    Your Stats
                                </h3>

                                <div className="space-y-4">
                                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                                        <div>
                                            <p className="font-semibold text-blue-800">Active Alerts</p>
                                            <p className="text-sm text-blue-600">Currently monitoring</p>
                                        </div>
                                        <span className="text-2xl font-bold text-blue-800">{stats.activeAlerts || 0}</span>
                                    </div>

                                    <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                                        <div>
                                            <p className="font-semibold text-green-800">Triggered Alerts</p>
                                            <p className="text-sm text-green-600">Total activated</p>
                                        </div>
                                        <span className="text-2xl font-bold text-green-800">{stats.triggeredAlerts || 0}</span>
                                    </div>

                                    <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                                        <div>
                                            <p className="font-semibold text-purple-800">Watched Stocks</p>
                                            <p className="text-sm text-purple-600">In your watchlist</p>
                                        </div>
                                        <span className="text-2xl font-bold text-purple-800">{stats.watchlistStocks || 0}</span>
                                    </div>

                                    <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                                        <div>
                                            <p className="font-semibold text-orange-800">Total Alerts</p>
                                            <p className="text-sm text-orange-600">All time created</p>
                                        </div>
                                        <span className="text-2xl font-bold text-orange-800">{stats.totalAlerts || 0}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Security Settings */}
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                                <h3 className="text-xl font-semibold text-gray-800 flex items-center mb-6">
                                    <FaShieldAlt className="mr-2 text-red-600" />
                                    Security
                                </h3>

                                <div className="space-y-4">
                                    <div className="p-4 border border-gray-200 rounded-lg">
                                        <p className="font-medium text-gray-800 mb-1">Password</p>
                                        <p className="text-sm text-gray-600 mb-3">Last changed: Recently</p>
                                        <button
                                            onClick={() => setShowChangePassword(true)}
                                            className="w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 transition-colors font-medium"
                                        >
                                            Change Password
                                        </button>
                                    </div>

                                    <div className="p-4 border border-gray-200 rounded-lg">
                                        <p className="font-medium text-gray-800 mb-1">Two-Factor Authentication</p>
                                        <p className="text-sm text-gray-600 mb-3">Add an extra layer of security</p>
                                        <button className="w-full border border-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-50 transition-colors font-medium">
                                            Enable 2FA
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Account Info */}
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                                <h3 className="text-xl font-semibold text-gray-800 flex items-center mb-6">
                                    <FaUser className="mr-2 text-gray-600" />
                                    Account Information
                                </h3>

                                <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Member since</span>
                                        <span className="text-sm font-medium text-gray-800">
                                            {userProfile?.accountCreatedAt ? new Date(userProfile.accountCreatedAt).toLocaleDateString() : 'N/A'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">User ID</span>
                                        <span className="text-sm font-medium text-gray-800">
                                            {userProfile?._id ? userProfile._id.substring(0, 8) + '...' : 'N/A'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Role</span>
                                        <span className="text-sm font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
                                            User
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm text-gray-600">Last Login</span>
                                        <span className="text-sm font-medium text-gray-800">
                                            {userProfile?.lastLogin ? new Date(userProfile.lastLogin).toLocaleString() : 'N/A'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Change Password Modal */}
            {showChangePassword && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white rounded-2xl p-6 w-full max-w-md"
                    >
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-xl font-semibold text-gray-800">Change Password</h3>
                            <button
                                onClick={() => setShowChangePassword(false)}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                <FaTimes />
                            </button>
                        </div>

                        <form onSubmit={handleChangePassword} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    New Password
                                </label>
                                <div className="relative">
                                    <input
                                        type={showNewPassword ? "text" : "password"}
                                        value={passwordData.newPassword}
                                        onChange={(e) => setPasswordData(prev => ({
                                            ...prev,
                                            newPassword: e.target.value
                                        }))}
                                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 pr-10"
                                        placeholder="Enter new password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPassword(!showNewPassword)}
                                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                    >
                                        {showNewPassword ? <FaEyeSlash /> : <FaEye />}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Confirm New Password
                                </label>
                                <div className="relative">
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
                                        value={passwordData.confirmPassword}
                                        onChange={(e) => setPasswordData(prev => ({
                                            ...prev,
                                            confirmPassword: e.target.value
                                        }))}
                                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 pr-10"
                                        placeholder="Confirm new password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                    >
                                        {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                                    </button>
                                </div>
                            </div>

                            <div className="flex space-x-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowChangePassword(false)}
                                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                                >
                                    {saving ? 'Changing...' : 'Change Password'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </div>
    );
};

export default ProfilePage;