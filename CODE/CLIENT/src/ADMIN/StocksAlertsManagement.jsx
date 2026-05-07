import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    FaChartLine,
    FaBell,
    FaSearch,
    FaFilter,
    FaEye,
    FaTrash,
    FaToggleOn,
    FaToggleOff,
    FaSpinner,
    FaSort,
    FaSortUp,
    FaSortDown,
    FaExclamationTriangle,
    FaCheckCircle,
    FaTimesCircle,
    FaEnvelope,
    FaUser
} from 'react-icons/fa';
import Sidebar from '../Sidebar';
import axiosInstance from '../AuthenticationPages/axiosConfig';

const StocksAlertsManagement = () => {
    const [activeTab, setActiveTab] = useState('stocks');
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(null);
    const [error, setError] = useState(null);

    // Stocks state
    const [stocks, setStocks] = useState([]);
    const [stocksSearch, setStocksSearch] = useState('');
    const [stocksSort, setStocksSort] = useState({ field: 'symbol', order: 'asc' });

    // Alerts state
    const [alerts, setAlerts] = useState([]);
    const [alertsSearch, setAlertsSearch] = useState('');
    const [alertsFilter, setAlertsFilter] = useState('all');
    const [alertsSort, setAlertsSort] = useState({ field: 'createdAt', order: 'desc' });
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalAlerts, setTotalAlerts] = useState(0);

    useEffect(() => {
        if (activeTab === 'stocks') {
            fetchStocks();
        } else {
            fetchAlerts();
        }
    }, [activeTab, currentPage, alertsFilter, alertsSort]);

    const fetchStocks = async () => {
        try {
            setLoading(true);
            setError(null);

            const response = await axiosInstance.get('/stocks/getall_stocks');
            const data = response.data;

            setStocks(data.stocks || []);
        } catch (err) {
            console.error('Error fetching stocks:', err);
            setError('Failed to load stocks data. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const fetchAlerts = async () => {
        try {
            setLoading(true);
            setError(null);

            const params = {
                page: currentPage,
                status: alertsFilter !== 'all' ? alertsFilter : '',
                search: alertsSearch
            };

            const response = await axiosInstance.get('/admin/alerts', { params });
            const data = response.data;

            setAlerts(data.alerts || []);
            setTotalPages(data.totalPages || 1);
            setTotalAlerts(data.total || 0);
        } catch (err) {
            console.error('Error fetching alerts:', err);
            setError('Failed to load alerts. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleAlertStatusChange = async (alertId, isActive) => {
        try {
            setUpdating(alertId);
            setError(null);

            const response = await axiosInstance.patch(`/admin/alerts/${alertId}`, {
                isActive: !isActive
            });

            if (response.data) {
                setAlerts(prevAlerts =>
                    prevAlerts.map(alert =>
                        alert._id === alertId
                            ? { ...alert, isActive: !isActive }
                            : alert
                    )
                );
            }
        } catch (err) {
            console.error('Error updating alert status:', err);
            setError('Failed to update alert status. Please try again.');
        } finally {
            setUpdating(null);
        }
    };

    const handleDeleteAlert = async (alertId) => {
        if (window.confirm('Are you sure you want to delete this alert?')) {
            try {
                setUpdating(alertId);
                setError(null);

                await axiosInstance.delete(`/admin/alerts/${alertId}`);

                setAlerts(prevAlerts => prevAlerts.filter(alert => alert._id !== alertId));
                setTotalAlerts(prev => prev - 1);
            } catch (err) {
                console.error('Error deleting alert:', err);
                setError('Failed to delete alert. Please try again.');
            } finally {
                setUpdating(null);
            }
        }
    };

    const getSortIcon = (field, currentSort) => {
        if (currentSort.field !== field) return <FaSort className="text-gray-400" />;
        return currentSort.order === 'asc' ?
            <FaSortUp className="text-emerald-600" /> :
            <FaSortDown className="text-emerald-600" />;
    };

    const handleStocksSort = (field) => {
        setStocksSort(prev => ({
            field,
            order: prev.field === field && prev.order === 'asc' ? 'desc' : 'asc'
        }));
    };

    const handleAlertsSort = (field) => {
        setAlertsSort(prev => ({
            field,
            order: prev.field === field && prev.order === 'asc' ? 'desc' : 'asc'
        }));
    };

    const getPriceChangeColor = (change) => {
        return change >= 0 ? 'text-emerald-600' : 'text-red-600';
    };

    const getPriceChangeIcon = (change) => {
        return change >= 0 ? '↗' : '↘';
    };

    const getConditionText = (condition) => {
        return condition === 'above' ? 'Above' : 'Below';
    };

    const getConditionColor = (condition) => {
        return condition === 'above' ? 'text-emerald-600' : 'text-red-600';
    };

    const getAlertStatusBadge = (alert) => {
        if (!alert.isActive) {
            return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">Inactive</span>;
        }

        if (alert.emailSent) {
            return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">Triggered</span>;
        }

        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">Active</span>;
    };

    // Sort stocks based on current sort configuration
    const sortedStocks = [...stocks].sort((a, b) => {
        const multiplier = stocksSort.order === 'asc' ? 1 : -1;

        if (stocksSort.field === 'symbol') {
            return multiplier * a.symbol.localeCompare(b.symbol);
        } else if (stocksSort.field === 'price') {
            return multiplier * (a.currentPrice - b.currentPrice);
        } else if (stocksSort.field === 'change') {
            return multiplier * (a.change - b.change);
        } else if (stocksSort.field === 'volume') {
            return multiplier * ((a.high + a.low) - (b.high + b.low));
        }

        return 0;
    });

    // Filter stocks based on search
    const filteredStocks = sortedStocks.filter(stock =>
        stock.symbol.toLowerCase().includes(stocksSearch.toLowerCase())
    );

    // Sort alerts based on current sort configuration
    const sortedAlerts = [...alerts].sort((a, b) => {
        const multiplier = alertsSort.order === 'asc' ? 1 : -1;

        if (alertsSort.field === 'createdAt') {
            return multiplier * (new Date(a.createdAt) - new Date(b.createdAt));
        } else if (alertsSort.field === 'targetPrice') {
            return multiplier * (a.targetPrice - b.targetPrice);
        } else if (alertsSort.field === 'symbol') {
            return multiplier * a.stockSymbol.localeCompare(b.stockSymbol);
        }

        return 0;
    });

    // Filter alerts based on search and filter
    const filteredAlerts = sortedAlerts.filter(alert => {
        const matchesSearch = alert.stockSymbol.toLowerCase().includes(alertsSearch.toLowerCase()) ||
            alert.user.name.toLowerCase().includes(alertsSearch.toLowerCase());
        const matchesFilter = alertsFilter === 'all' ||
            (alertsFilter === 'active' && alert.isActive) ||
            (alertsFilter === 'inactive' && !alert.isActive) ||
            (alertsFilter === 'triggered' && alert.emailSent);
        return matchesSearch && matchesFilter;
    });

    if (loading && ((activeTab === 'stocks' && stocks.length === 0) || (activeTab === 'alerts' && alerts.length === 0))) {
        return (
            <div className="flex min-h-screen bg-gradient-to-br from-emerald-50 to-white">
                <Sidebar role="admin" activeTab="stocks-alerts" />
                <div className="flex-1 flex items-center justify-center">
                    <div className="flex items-center space-x-3">
                        <FaSpinner className="animate-spin text-emerald-600 text-2xl" />
                        <span className="text-lg text-gray-700">
                            Loading {activeTab === 'stocks' ? 'stocks' : 'alerts'}...
                        </span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-gradient-to-br from-emerald-50 to-white">
            <Sidebar role="admin" activeTab="stocks-data" />

            <div className="flex-1 p-8">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-800 mb-2">Stocks & Alerts Management</h1>
                    <p className="text-gray-600">Monitor stocks and manage user price alerts</p>
                </div>

                {/* Tab Navigation */}
                <div className="bg-white/60 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-2 mb-6 inline-flex">
                    <button
                        onClick={() => setActiveTab('stocks')}
                        className={`px-6 py-3 rounded-xl font-medium transition-all ${activeTab === 'stocks'
                                ? 'bg-emerald-500 text-white shadow-sm'
                                : 'text-gray-600 hover:text-gray-800'
                            }`}
                    >
                        <FaChartLine className="inline mr-2" />
                        Stocks ({stocks.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('alerts')}
                        className={`px-6 py-3 rounded-xl font-medium transition-all ${activeTab === 'alerts'
                                ? 'bg-emerald-500 text-white shadow-sm'
                                : 'text-gray-600 hover:text-gray-800'
                            }`}
                    >
                        <FaBell className="inline mr-2" />
                        Alerts ({totalAlerts})
                    </button>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
                        {error}
                    </div>
                )}

                {/* Stocks Tab Content */}
                {activeTab === 'stocks' && (
                    <div className="space-y-6">
                        {/* Search Bar */}
                        <div className="bg-white/60 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6">
                            <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
                                <div className="relative flex-1 w-full lg:w-auto">
                                    <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                    <input
                                        type="text"
                                        placeholder="Search stocks by symbol..."
                                        value={stocksSearch}
                                        onChange={(e) => setStocksSearch(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white/50 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                                    />
                                </div>
                                <button
                                    onClick={fetchStocks}
                                    className="px-4 py-2 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition-colors flex items-center space-x-2"
                                >
                                    <FaSpinner className={loading ? 'animate-spin' : ''} />
                                    <span>Refresh Data</span>
                                </button>
                            </div>
                        </div>

                        {/* Stocks Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {filteredStocks.map((stock, index) => (
                                <motion.div
                                    key={stock.symbol}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    className="bg-white/60 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6 hover:shadow-md transition-all"
                                >
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center space-x-3">
                                            <div className="w-10 h-10 bg-gradient-to-r from-emerald-400 to-green-500 rounded-xl flex items-center justify-center">
                                                <span className="text-white font-bold text-sm">{stock.symbol[0]}</span>
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-gray-800">{stock.symbol}</h3>
                                                <p className="text-sm text-gray-500">Stock</p>
                                            </div>
                                        </div>
                                        <span className={`text-lg font-bold ${getPriceChangeColor(stock.change)}`}>
                                            {getPriceChangeIcon(stock.change)}
                                        </span>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-600">Current Price</span>
                                            <span className="font-semibold text-gray-800">${stock.currentPrice.toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-600">Change</span>
                                            <span className={`font-semibold ${getPriceChangeColor(stock.change)}`}>
                                                {stock.change >= 0 ? '+' : ''}{stock.change.toFixed(2)} ({stock.percentChange.toFixed(2)}%)
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-600">High/Low</span>
                                            <span className="text-sm text-gray-800">
                                                ${stock.high.toFixed(2)}/${stock.low.toFixed(2)}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-600">Open</span>
                                            <span className="text-sm text-gray-800">${stock.open.toFixed(2)}</span>
                                        </div>
                                    </div>

                                    <div className="mt-4 pt-4 border-t border-gray-200/50">
                                        <p className="text-xs text-gray-500 text-center">
                                            Updated: {new Date(stock.timestamp).toLocaleTimeString()}
                                        </p>
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        {/* Stocks Table View for Larger Screens */}
                        <div className="bg-white/60 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 overflow-hidden mt-6">
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-gray-50/50">
                                        <tr>
                                            <th
                                                className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                                                onClick={() => handleStocksSort('symbol')}
                                            >
                                                <div className="flex items-center space-x-1">
                                                    <span>Symbol</span>
                                                    {getSortIcon('symbol', stocksSort)}
                                                </div>
                                            </th>
                                            <th
                                                className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                                                onClick={() => handleStocksSort('price')}
                                            >
                                                <div className="flex items-center space-x-1">
                                                    <span>Price</span>
                                                    {getSortIcon('price', stocksSort)}
                                                </div>
                                            </th>
                                            <th
                                                className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                                                onClick={() => handleStocksSort('change')}
                                            >
                                                <div className="flex items-center space-x-1">
                                                    <span>Change</span>
                                                    {getSortIcon('change', stocksSort)}
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                High/Low
                                            </th>
                                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Open
                                            </th>
                                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Previous Close
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200/50">
                                        {filteredStocks.map((stock) => (
                                            <tr key={stock.symbol} className="hover:bg-white/50 transition-colors">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <div className="w-8 h-8 bg-gradient-to-r from-emerald-400 to-green-500 rounded-lg flex items-center justify-center mr-3">
                                                            <span className="text-white font-bold text-xs">{stock.symbol[0]}</span>
                                                        </div>
                                                        <span className="font-semibold text-gray-800">{stock.symbol}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap font-semibold text-gray-800">
                                                    ${stock.currentPrice.toFixed(2)}
                                                </td>
                                                <td className={`px-6 py-4 whitespace-nowrap font-semibold ${getPriceChangeColor(stock.change)}`}>
                                                    {stock.change >= 0 ? '+' : ''}{stock.change.toFixed(2)} ({stock.percentChange.toFixed(2)}%)
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                    ${stock.high.toFixed(2)} / ${stock.low.toFixed(2)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                    ${stock.open.toFixed(2)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                    ${stock.previousClose.toFixed(2)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* Alerts Tab Content */}
                {activeTab === 'alerts' && (
                    <div className="space-y-6">
                        {/* Search and Filters */}
                        <div className="bg-white/60 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6">
                            <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
                                <div className="relative flex-1 w-full lg:w-auto">
                                    <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                    <input
                                        type="text"
                                        placeholder="Search alerts by stock or user..."
                                        value={alertsSearch}
                                        onChange={(e) => setAlertsSearch(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white/50 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                                    />
                                </div>

                                <select
                                    value={alertsFilter}
                                    onChange={(e) => {
                                        setAlertsFilter(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className="px-4 py-2 rounded-xl border border-gray-200 bg-white/50 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                                >
                                    <option value="all">All Alerts</option>
                                    <option value="active">Active Only</option>
                                    <option value="inactive">Inactive</option>
                                    <option value="triggered">Triggered</option>
                                </select>

                                <button
                                    onClick={fetchAlerts}
                                    className="px-4 py-2 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition-colors flex items-center space-x-2"
                                >
                                    <FaSpinner className={loading ? 'animate-spin' : ''} />
                                    <span>Refresh</span>
                                </button>
                            </div>
                        </div>

                        {/* Alerts List */}
                        <div className="bg-white/60 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-gray-50/50">
                                        <tr>
                                            <th
                                                className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                                                onClick={() => handleAlertsSort('symbol')}
                                            >
                                                <div className="flex items-center space-x-1">
                                                    <span>Stock</span>
                                                    {getSortIcon('symbol', alertsSort)}
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                User
                                            </th>
                                            <th
                                                className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                                                onClick={() => handleAlertsSort('targetPrice')}
                                            >
                                                <div className="flex items-center space-x-1">
                                                    <span>Alert Condition</span>
                                                    {getSortIcon('targetPrice', alertsSort)}
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Status
                                            </th>
                                            <th
                                                className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                                                onClick={() => handleAlertsSort('createdAt')}
                                            >
                                                <div className="flex items-center space-x-1">
                                                    <span>Created</span>
                                                    {getSortIcon('createdAt', alertsSort)}
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200/50">
                                        {filteredAlerts.map((alert) => (
                                            <motion.tr
                                                key={alert._id}
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                className="hover:bg-white/50 transition-colors"
                                            >
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <div className="w-8 h-8 bg-gradient-to-r from-emerald-400 to-green-500 rounded-lg flex items-center justify-center mr-3">
                                                            <span className="text-white font-bold text-xs">{alert.stockSymbol[0]}</span>
                                                        </div>
                                                        <span className="font-semibold text-gray-800">{alert.stockSymbol}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <FaUser className="text-gray-400 mr-2" />
                                                        <div>
                                                            <div className="text-sm font-medium text-gray-800">{alert.user.name}</div>
                                                            <div className="text-xs text-gray-500">{alert.user.email}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="text-sm font-medium text-gray-800">
                                                        <span className={getConditionColor(alert.condition)}>
                                                            {getConditionText(alert.condition)}
                                                        </span>{' '}
                                                        ${alert.targetPrice}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    {getAlertStatusBadge(alert)}
                                                    {alert.emailSent && (
                                                        <FaEnvelope className="inline ml-2 text-green-500 text-sm" />
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {new Date(alert.createdAt).toLocaleDateString()}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                    <div className="flex items-center space-x-2">
                                                        <button
                                                            onClick={() => handleAlertStatusChange(alert._id, alert.isActive)}
                                                            disabled={updating === alert._id}
                                                            className={`p-2 rounded-lg transition-colors ${alert.isActive
                                                                    ? 'text-amber-600 hover:text-amber-900 hover:bg-amber-50'
                                                                    : 'text-emerald-600 hover:text-emerald-900 hover:bg-emerald-50'
                                                                } disabled:opacity-50`}
                                                            title={alert.isActive ? 'Deactivate Alert' : 'Activate Alert'}
                                                        >
                                                            {updating === alert._id ? (
                                                                <FaSpinner className="animate-spin" />
                                                            ) : alert.isActive ? (
                                                                <FaToggleOn className="text-xl" />
                                                            ) : (
                                                                <FaToggleOff className="text-xl" />
                                                            )}
                                                        </button>

                                                        <button
                                                            onClick={() => handleDeleteAlert(alert._id)}
                                                            disabled={updating === alert._id}
                                                            className="p-2 text-red-600 hover:text-red-900 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                                                            title="Delete Alert"
                                                        >
                                                            <FaTrash />
                                                        </button>
                                                    </div>
                                                </td>
                                            </motion.tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Empty State */}
                            {filteredAlerts.length === 0 && !loading && (
                                <div className="text-center py-12">
                                    <FaBell className="mx-auto h-12 w-12 text-gray-400" />
                                    <h3 className="mt-2 text-sm font-medium text-gray-900">No alerts found</h3>
                                    <p className="mt-1 text-sm text-gray-500">
                                        Try adjusting your search or filter criteria.
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-between">
                                <div className="text-sm text-gray-700">
                                    Showing page {currentPage} of {totalPages} • {totalAlerts} total alerts
                                </div>
                                <div className="flex space-x-2">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                        disabled={currentPage === 1}
                                        className="px-4 py-2 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                                    >
                                        Previous
                                    </button>
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                        disabled={currentPage === totalPages}
                                        className="px-4 py-2 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default StocksAlertsManagement;