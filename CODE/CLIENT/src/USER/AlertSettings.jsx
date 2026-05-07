import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    FaBell,
    FaEnvelope,
    FaTrash,
    FaEdit,
    FaPlus,
    FaCheck,
    FaTimes,
    FaExclamationTriangle,
    FaHistory,
    FaChartLine
} from 'react-icons/fa';
import axiosInstance from '../AuthenticationPages/axiosConfig';
import Sidebar from '../Sidebar';

const AlertSettings = () => {
    const [alerts, setAlerts] = useState([]);
    const [triggeredAlerts, setTriggeredAlerts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [showAddForm, setShowAddForm] = useState(false);
    const [availableStocks, setAvailableStocks] = useState([]);
    const [stocksLoading, setStocksLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('active'); // 'active', 'triggered'
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    // Form state
    const [formData, setFormData] = useState({
        stockSymbol: '',
        targetPrice: '',
        condition: 'above',
        isActive: true
    });

    // Fetch existing alerts
    const fetchAlerts = async (page = 1) => {
        try {
            setLoading(true);
            const response = await axiosInstance.get(`/stocks/user/alerts?page=${page}&limit=10&active=true`);
            setAlerts(response.data.alerts || []);
            setTotalPages(response.data.totalPages);
            setCurrentPage(response.data.currentPage);
        } catch (err) {
            console.error('Error fetching alerts:', err);
            setError('Failed to load alerts');
        } finally {
            setLoading(false);
        }
    };

    // Fetch triggered alerts
    const fetchTriggeredAlerts = async (page = 1) => {
        try {
            setLoading(true);
            const response = await axiosInstance.get(`/stocks/alerts/triggered?page=${page}&limit=10`);
            setTriggeredAlerts(response.data.alerts || []);
            setTotalPages(response.data.totalPages);
            setCurrentPage(response.data.currentPage);
        } catch (err) {
            console.error('Error fetching triggered alerts:', err);
            setError('Failed to load triggered alerts');
        } finally {
            setLoading(false);
        }
    };

    // Fetch available stocks for dropdown
    const fetchAvailableStocks = async () => {
        try {
            setStocksLoading(true);
            const response = await axiosInstance.get('/stocks/getall_stocks');
            const stocks = response.data.stocks.map(stock => ({
                symbol: stock.symbol,
                name: stock.symbol, // You might want to map to actual company names
                currentPrice: stock.currentPrice
            }));
            setAvailableStocks(stocks);
        } catch (err) {
            console.error('Error fetching stocks:', err);
            // Fallback to popular stocks if API fails
            const popularStocks = [
                { symbol: 'AAPL', name: 'Apple Inc.' },
                { symbol: 'GOOGL', name: 'Alphabet Inc.' },
                { symbol: 'MSFT', name: 'Microsoft Corporation' },
                { symbol: 'AMZN', name: 'Amazon.com Inc.' },
                { symbol: 'TSLA', name: 'Tesla Inc.' },
                { symbol: 'META', name: 'Meta Platforms Inc.' },
                { symbol: 'NVDA', name: 'NVIDIA Corporation' },
                { symbol: 'JPM', name: 'JPMorgan Chase & Co.' },
                { symbol: 'JNJ', name: 'Johnson & Johnson' },
                { symbol: 'V', name: 'Visa Inc.' }
            ];
            setAvailableStocks(popularStocks);
        } finally {
            setStocksLoading(false);
        }
    };

    useEffect(() => {
        fetchAlerts();
        fetchAvailableStocks();
    }, []);

    useEffect(() => {
        if (activeTab === 'active') {
            fetchAlerts(currentPage);
        } else {
            fetchTriggeredAlerts(currentPage);
        }
    }, [activeTab, currentPage]);

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        // Validation
        if (!formData.stockSymbol) {
            setError('Please select a stock symbol');
            return;
        }

        if (!formData.targetPrice || formData.targetPrice <= 0) {
            setError('Please enter a valid target price');
            return;
        }

        try {
            setLoading(true);
            const response = await axiosInstance.post('/stocks/alerts', {
                stockSymbol: formData.stockSymbol,
                targetPrice: parseFloat(formData.targetPrice),
                condition: formData.condition,
                isActive: formData.isActive
            });

            setSuccess('Alert created successfully!');
            setShowAddForm(false);
            setFormData({
                stockSymbol: '',
                targetPrice: '',
                condition: 'above',
                isActive: true
            });

            // Refresh alerts list
            fetchAlerts();
        } catch (err) {
            console.error('Error creating alert:', err);
            setError(err.response?.data?.message || 'Failed to create alert');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteAlert = async (alertId) => {
        if (!window.confirm('Are you sure you want to delete this alert?')) {
            return;
        }

        try {
            setLoading(true);
            await axiosInstance.delete(`/stocks/alerts/${alertId}`);
            setSuccess('Alert deleted successfully!');
            if (activeTab === 'active') {
                fetchAlerts();
            }
        } catch (err) {
            console.error('Error deleting alert:', err);
            setError('Failed to delete alert');
        } finally {
            setLoading(false);
        }
    };

    const handleToggleAlert = async (alertId, currentStatus) => {
        try {
            setLoading(true);
            await axiosInstance.patch(`/stocks/alerts/${alertId}`, {
                isActive: !currentStatus
            });
            setSuccess(`Alert ${!currentStatus ? 'activated' : 'deactivated'} successfully!`);
            fetchAlerts();
        } catch (err) {
            console.error('Error updating alert:', err);
            setError('Failed to update alert');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateAlert = async (alertId, updateData) => {
        try {
            setLoading(true);
            await axiosInstance.patch(`/stocks/alerts/${alertId}`, updateData);
            setSuccess('Alert updated successfully!');
            fetchAlerts();
        } catch (err) {
            console.error('Error updating alert:', err);
            setError('Failed to update alert');
        } finally {
            setLoading(false);
        }
    };

    const clearMessages = () => {
        setError('');
        setSuccess('');
    };

    const handlePageChange = (newPage) => {
        setCurrentPage(newPage);
    };

    const renderAlertItem = (alert, isTriggered = false) => (
        <motion.div
            key={alert._id || alert.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200 hover:shadow-sm transition-shadow"
        >
            <div className="flex items-center space-x-4">
                <div className={`w-3 h-3 rounded-full ${isTriggered ? 'bg-yellow-500' :
                    alert.isActive ? 'bg-green-500' : 'bg-gray-400'
                    }`}></div>
                <div>
                    <h4 className="font-semibold text-gray-800">
                        {alert.stockSymbol}
                    </h4>
                    <p className="text-sm text-gray-600">
                        Alert when price is {alert.condition} ${alert.targetPrice}
                    </p>
                    <div className="flex items-center space-x-4 mt-1">
                        {isTriggered ? (
                            <>
                                <span className="text-xs text-yellow-600 bg-yellow-100 px-2 py-1 rounded">
                                    Triggered
                                </span>
                                <span className="text-xs text-gray-500">
                                    {new Date(alert.triggeredAt || alert.updatedAt).toLocaleString()}
                                </span>
                            </>
                        ) : (
                            <>
                                <span className="text-xs text-gray-500">
                                    Created: {new Date(alert.createdAt).toLocaleDateString()}
                                </span>
                                {alert.emailSent && (
                                    <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded">
                                        Notification Sent
                                    </span>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
            <div className="flex items-center space-x-2">
                {!isTriggered && (
                    <>
                        <button
                            onClick={() => handleToggleAlert(alert._id || alert.id, alert.isActive)}
                            className={`p-2 rounded-lg transition-colors ${alert.isActive
                                ? 'bg-green-100 text-green-600 hover:bg-green-200'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                            title={alert.isActive ? 'Deactivate' : 'Activate'}
                        >
                            <FaBell />
                        </button>
                        <button
                            onClick={() => handleDeleteAlert(alert._id || alert.id)}
                            className="p-2 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition-colors"
                            title="Delete Alert"
                        >
                            <FaTrash />
                        </button>
                    </>
                )}
            </div>
        </motion.div>
    );

    const renderPagination = () => {
        if (totalPages <= 1) return null;

        return (
            <div className="flex justify-center items-center space-x-2 mt-6">
                <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="px-3 py-1 border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                    Previous
                </button>

                <span className="text-sm text-gray-600">
                    Page {currentPage} of {totalPages}
                </span>

                <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1 border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                    Next
                </button>
            </div>
        );
    };

    return (
        <div className="flex min-h-screen bg-gradient-to-br from-blue-50 to-white">
            <Sidebar role="user" activeTab="alertSettings" />

            {/* Main Content */}
            <div className="flex-1 p-6">
                <div className="max-w-6xl mx-auto">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-800">Alert Settings</h1>
                            <p className="text-gray-600">Manage your stock price alerts and notifications</p>
                        </div>
                        <button
                            onClick={() => setShowAddForm(true)}
                            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                        >
                            <FaPlus className="text-sm" />
                            <span>Add Alert</span>
                        </button>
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
                                <FaCheck className="text-green-500" />
                                <span className="text-green-700">{success}</span>
                            </div>
                            <button onClick={clearMessages} className="text-green-500 hover:text-green-700">
                                <FaTimes />
                            </button>
                        </motion.div>
                    )}

                    {/* Add Alert Form Modal */}
                    {showAddForm && (
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl"
                            >
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-xl font-semibold text-gray-800">Create New Alert</h3>
                                    <button
                                        onClick={() => setShowAddForm(false)}
                                        className="text-gray-400 hover:text-gray-600 transition-colors"
                                    >
                                        <FaTimes />
                                    </button>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-4">
                                    {/* Stock Symbol Selection */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Stock Symbol *
                                        </label>
                                        <select
                                            name="stockSymbol"
                                            value={formData.stockSymbol}
                                            onChange={handleInputChange}
                                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                            required
                                        >
                                            <option value="">Select a stock</option>
                                            {availableStocks.map(stock => (
                                                <option key={stock.symbol} value={stock.symbol}>
                                                    {stock.symbol} - {stock.name} (${stock.currentPrice})
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Target Price */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Target Price *
                                        </label>
                                        <input
                                            type="number"
                                            name="targetPrice"
                                            value={formData.targetPrice}
                                            onChange={handleInputChange}
                                            step="0.01"
                                            min="0.01"
                                            placeholder="Enter target price"
                                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                            required
                                        />
                                    </div>

                                    {/* Condition */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Condition *
                                        </label>
                                        <div className="grid grid-cols-2 gap-3">
                                            <label className={`flex items-center p-3 border rounded-lg cursor-pointer transition-all ${formData.condition === 'above'
                                                ? 'border-blue-500 bg-blue-50 text-blue-700'
                                                : 'border-gray-300 hover:bg-gray-50'
                                                }`}>
                                                <input
                                                    type="radio"
                                                    name="condition"
                                                    value="above"
                                                    checked={formData.condition === 'above'}
                                                    onChange={handleInputChange}
                                                    className="text-blue-600 focus:ring-blue-500"
                                                />
                                                <span className="ml-3 text-sm font-medium">
                                                    Price Above
                                                </span>
                                            </label>
                                            <label className={`flex items-center p-3 border rounded-lg cursor-pointer transition-all ${formData.condition === 'below'
                                                ? 'border-blue-500 bg-blue-50 text-blue-700'
                                                : 'border-gray-300 hover:bg-gray-50'
                                                }`}>
                                                <input
                                                    type="radio"
                                                    name="condition"
                                                    value="below"
                                                    checked={formData.condition === 'below'}
                                                    onChange={handleInputChange}
                                                    className="text-blue-600 focus:ring-blue-500"
                                                />
                                                <span className="ml-3 text-sm font-medium">
                                                    Price Below
                                                </span>
                                            </label>
                                        </div>
                                    </div>

                                    {/* Active Status */}
                                    <div className="flex items-center">
                                        <input
                                            type="checkbox"
                                            name="isActive"
                                            checked={formData.isActive}
                                            onChange={handleInputChange}
                                            className="text-blue-600 focus:ring-blue-500 rounded"
                                        />
                                        <span className="ml-2 text-sm text-gray-700">Active Alert</span>
                                    </div>

                                    {/* Form Actions */}
                                    <div className="flex space-x-3 pt-4">
                                        <button
                                            type="button"
                                            onClick={() => setShowAddForm(false)}
                                            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={loading}
                                            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                                        >
                                            {loading ? 'Creating...' : 'Create Alert'}
                                        </button>
                                    </div>
                                </form>
                            </motion.div>
                        </div>
                    )}

                    {/* Tabs */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-8">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex space-x-4">
                                <button
                                    onClick={() => setActiveTab('active')}
                                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${activeTab === 'active'
                                        ? 'bg-blue-100 text-blue-700'
                                        : 'text-gray-600 hover:text-gray-800'
                                        }`}
                                >
                                    <FaBell className="inline mr-2" />
                                    Active Alerts
                                    <span className="ml-2 bg-blue-200 text-blue-800 px-2 py-1 rounded-full text-xs">
                                        {alerts.length}
                                    </span>
                                </button>
                                <button
                                    onClick={() => setActiveTab('triggered')}
                                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${activeTab === 'triggered'
                                        ? 'bg-yellow-100 text-yellow-700'
                                        : 'text-gray-600 hover:text-gray-800'
                                        }`}
                                >
                                    <FaHistory className="inline mr-2" />
                                    Triggered Alerts
                                    <span className="ml-2 bg-yellow-200 text-yellow-800 px-2 py-1 rounded-full text-xs">
                                        {triggeredAlerts.length}
                                    </span>
                                </button>
                            </div>
                        </div>

                        {loading ? (
                            <div className="flex items-center justify-center py-12">
                                <div className="flex items-center space-x-3">
                                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                                    <span className="text-gray-600">Loading alerts...</span>
                                </div>
                            </div>
                        ) : activeTab === 'active' ? (
                            alerts.length === 0 ? (
                                <div className="text-center py-12">
                                    <FaBell className="text-gray-400 text-4xl mx-auto mb-4" />
                                    <h4 className="text-lg font-medium text-gray-600 mb-2">No active alerts yet</h4>
                                    <p className="text-gray-500 mb-4">Create your first price alert to get notified</p>
                                    <button
                                        onClick={() => setShowAddForm(true)}
                                        className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                                    >
                                        Create Alert
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {alerts.map(alert => renderAlertItem(alert))}
                                    {renderPagination()}
                                </div>
                            )
                        ) : (
                            triggeredAlerts.length === 0 ? (
                                <div className="text-center py-12">
                                    <FaChartLine className="text-gray-400 text-4xl mx-auto mb-4" />
                                    <h4 className="text-lg font-medium text-gray-600 mb-2">No triggered alerts</h4>
                                    <p className="text-gray-500">Alerts that have been triggered will appear here</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {triggeredAlerts.map(alert => renderAlertItem(alert, true))}
                                    {renderPagination()}
                                </div>
                            )
                        )}
                    </div>

                    {/* Information Section */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-blue-50 rounded-2xl p-6 border border-blue-100">
                            <h4 className="font-semibold text-blue-800 mb-3 flex items-center">
                                <FaBell className="mr-2" />
                                How Alerts Work
                            </h4>
                            <ul className="text-sm text-blue-700 space-y-2">
                                <li>• Receive email notifications when your price conditions are met</li>
                                <li>• Alerts are checked every 15 minutes during market hours</li>
                                <li>• You can enable or disable alerts at any time</li>
                                <li>• Multiple alerts can be set for the same stock</li>
                            </ul>
                        </div>
                        <div className="bg-green-50 rounded-2xl p-6 border border-green-100">
                            <h4 className="font-semibold text-green-800 mb-3 flex items-center">
                                <FaEnvelope className="mr-2" />
                                Email Notifications
                            </h4>
                            <ul className="text-sm text-green-700 space-y-2">
                                <li>• Notifications are sent to your registered email address</li>
                                <li>• Each alert email includes current price and target details</li>
                                <li>• You can unsubscribe from alerts at any time</li>
                                <li>• Make sure your email is verified to receive alerts</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AlertSettings;