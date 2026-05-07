import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    FaChartLine,
    FaDollarSign,
    FaExchangeAlt,
    FaWallet,
    FaCog,
    FaBell,
    FaSearch,
    FaSpinner,
    FaArrowUp,
    FaArrowDown,
    FaEye,
    FaUser,
    FaHistory,
    FaStar,
    FaExclamationTriangle
} from 'react-icons/fa';
import Sidebar from '../Sidebar';
import axiosInstance from '../AuthenticationPages/axiosConfig';

const UserDashboard = () => {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [userAlerts, setUserAlerts] = useState([]);
    const [recentHistory, setRecentHistory] = useState([]);
    const [allStocks, setAllStocks] = useState([]);
    const [triggeredAlerts, setTriggeredAlerts] = useState([]);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                setLoading(true);
                setError(null);

                // Fetch user profile
                const profileRes = await axiosInstance.get('/auth/me');
                setUserProfile(profileRes.data);

                // Fetch all stocks
                const stocksRes = await axiosInstance.get('/stocks/getall_stocks');
                const stocksData = stocksRes.data.stocks || [];
                setAllStocks(stocksData);

                // Fetch user alerts
                const alertsRes = await axiosInstance.get('/stocks/user/alerts?active=true');
                setUserAlerts(alertsRes.data.alerts || []);

                // Fetch triggered alerts
                const triggeredRes = await axiosInstance.get('/stocks/alerts/triggered?limit=5');
                setTriggeredAlerts(triggeredRes.data.alerts || []);

                // Fetch recent history for user's alert stocks
                const alertSymbols = [...new Set(alertsRes.data.alerts?.map(alert => alert.stockSymbol) || [])];
                const historyPromises = alertSymbols.slice(0, 3).map(symbol =>
                    axiosInstance.get(`/stocks/${symbol}/history?period=24h`)
                );

                const historyResults = await Promise.allSettled(historyPromises);
                const historyData = historyResults
                    .filter(result => result.status === 'fulfilled')
                    .map(result => result.value.data)
                    .filter(data => data && data.data && data.data.length > 0);

                setRecentHistory(historyData);

            } catch (err) {
                console.error('Error fetching dashboard data:', err);
                setError('Failed to load dashboard data. Please try again later.');
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    // Calculate real statistics from API data
    const activeAlertsCount = userAlerts.filter(alert => alert.isActive).length;
    const triggeredAlertsCount = triggeredAlerts.length;
    const watchedStocksCount = [...new Set(userAlerts.map(alert => alert.stockSymbol))].length;

    // Calculate portfolio value based on alerts (mock calculation for demo)
    const calculatePortfolioValue = () => {
        const baseValue = 10000; // Starting portfolio value
        const activeAlertsValue = activeAlertsCount * 500; // Mock value per alert
        return (baseValue + activeAlertsValue).toLocaleString();
    };

    // Calculate total trades (mock data replaced with triggered alerts count)
    const totalTrades = triggeredAlertsCount;

    const statsCards = [
        
        {
            title: 'Active Alerts',
            value: activeAlertsCount,
            icon: <FaBell className="text-2xl" />,
            color: 'from-green-500 to-emerald-600',
            change: `${activeAlertsCount > 0 ? '+' : ''}${activeAlertsCount}`,
            changeType: activeAlertsCount > 0 ? 'positive' : 'neutral',
            description: 'Price alerts monitoring'
        },
        {
            title: 'Watched Stocks',
            value: watchedStocksCount,
            icon: <FaEye className="text-2xl" />,
            color: 'from-purple-500 to-pink-600',
            change: `${watchedStocksCount > 0 ? '+' : ''}${watchedStocksCount}`,
            changeType: watchedStocksCount > 0 ? 'positive' : 'neutral',
            description: 'Unique stocks in watchlist'
        },
        {
            title: 'Triggered Alerts',
            value: triggeredAlertsCount,
            icon: <FaExchangeAlt className="text-2xl" />,
            color: 'from-orange-500 to-red-600',
            change: `${triggeredAlertsCount > 0 ? '+' : ''}${triggeredAlertsCount}`,
            changeType: triggeredAlertsCount > 0 ? 'positive' : 'neutral',
            description: 'Alerts activated this week'
        }
    ];

    const getStockName = (symbol) => {
        const stockNames = {
            'AAPL': 'Apple Inc.',
            'GOOGL': 'Alphabet Inc.',
            'MSFT': 'Microsoft Corporation',
            'AMZN': 'Amazon.com Inc.',
            'TSLA': 'Tesla Inc.',
            'META': 'Meta Platforms Inc.',
            'NVDA': 'NVIDIA Corporation',
            'JPM': 'JPMorgan Chase & Co.',
            'JNJ': 'Johnson & Johnson',
            'V': 'Visa Inc.'
        };
        return stockNames[symbol] || `${symbol} Company`;
    };

    const formatPrice = (price) => {
        return typeof price === 'number' ? `$${price.toFixed(2)}` : 'N/A';
    };

    const formatPercentage = (percent) => {
        return typeof percent === 'number' ? `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%` : 'N/A';
    };

    if (loading) {
        return (
            <div className="flex min-h-screen bg-gradient-to-br from-blue-50 to-white items-center justify-center">
                <div className="flex items-center space-x-3">
                    <FaSpinner className="animate-spin text-blue-600 text-2xl" />
                    <span className="text-lg text-gray-700">Loading your dashboard...</span>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex min-h-screen bg-gradient-to-br from-blue-50 to-white items-center justify-center">
                <div className="text-center">
                    <FaExclamationTriangle className="text-red-500 text-4xl mx-auto mb-4" />
                    <p className="text-red-600 text-lg mb-4">{error}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-gradient-to-br from-blue-50 to-white">
            <Sidebar role="user" activeTab="dashboard" />

            <div className="flex-1 p-8">
                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">Welcome back, {userProfile?.name || 'User'}!</h1>
                        <p className="text-gray-600">Real-time market overview and alert monitoring</p>
                    </div>
                    <div className="flex items-center space-x-4">
                        <div className="relative">
                            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search stocks..."
                                className="pl-10 pr-4 py-2 rounded-2xl border border-gray-200 bg-white/80 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-300"
                            />
                        </div>
                        <button className="p-3 rounded-2xl bg-white/80 backdrop-blur-sm border border-gray-200 hover:bg-white transition-all">
                            <FaBell className="text-gray-600" />
                        </button>
                    </div>
                </div>

                <div className="space-y-6">
                    {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {statsCards.map((stat, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6 hover:shadow-md transition-all"
                            >
                                <div className="flex items-center justify-between mb-4">
                                    <div className={`p-3 rounded-xl bg-gradient-to-r ${stat.color} text-white shadow-sm`}>
                                        {stat.icon}
                                    </div>
                                    <span className={`text-sm font-medium px-2 py-1 rounded-full ${
                                        stat.changeType === 'positive' ? 'text-green-600 bg-green-50' :
                                        stat.changeType === 'negative' ? 'text-red-600 bg-red-50' :
                                        'text-gray-600 bg-gray-50'
                                    }`}>
                                        {stat.change}
                                    </span>
                                </div>
                                <h3 className="text-2xl font-bold text-gray-800 mb-1">{stat.value}</h3>
                                <p className="text-sm font-medium text-gray-600 mb-2">{stat.title}</p>
                                <p className="text-xs text-gray-500">{stat.description}</p>
                            </motion.div>
                        ))}
                    </div>

                    {/* Main Content Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Active Alerts */}
                        <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6 lg:col-span-1">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-lg font-semibold text-gray-800">Active Alerts</h3>
                                <span className="text-sm text-gray-500">{activeAlertsCount} alerts</span>
                            </div>
                            <div className="space-y-4">
                                {userAlerts.length > 0 ? (
                                    userAlerts.filter(alert => alert.isActive).slice(0, 5).map((alert) => (
                                        <div key={alert._id} className="flex items-center justify-between p-4 bg-gray-50/50 rounded-xl border border-gray-100 transition-all group">
                                            <div className="flex items-center space-x-3">
                                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                                    alert.condition === 'above' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                                                }`}>
                                                    {alert.condition === 'above' ? <FaArrowUp /> : <FaArrowDown />}
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-gray-800">{alert.stockSymbol}</p>
                                                    <p className="text-sm text-gray-500">
                                                        {alert.condition === 'above' ? 'Above' : 'Below'} ${alert.targetPrice}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-600">
                                                    Active
                                                </div>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    {new Date(alert.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-8">
                                        <FaBell className="text-gray-400 text-3xl mx-auto mb-3" />
                                        <p className="text-gray-500 text-sm">No active alerts</p>
                                        <p className="text-gray-400 text-xs mt-1">Create alerts to monitor price movements</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Triggered Alerts */}
                        <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6 lg:col-span-1">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-lg font-semibold text-gray-800">Recently Triggered</h3>
                                <span className="text-sm text-gray-500">{triggeredAlertsCount} alerts</span>
                            </div>
                            <div className="space-y-4">
                                {triggeredAlerts.length > 0 ? (
                                    triggeredAlerts.slice(0, 5).map((alert, index) => (
                                        <div key={alert._id || index} className="flex items-center justify-between p-4 bg-red-50/50 rounded-xl border border-red-100 transition-all">
                                            <div className="flex items-center space-x-3">
                                                <div className="w-8 h-8 bg-red-100 text-red-600 rounded-lg flex items-center justify-center">
                                                    <FaExclamationTriangle />
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-gray-800">{alert.stockSymbol}</p>
                                                    <p className="text-sm text-gray-500">
                                                        Target: ${alert.targetPrice}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-xs px-2 py-1 rounded-full bg-red-100 text-red-600">
                                                    Triggered
                                                </div>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    {alert.triggeredAt ? new Date(alert.triggeredAt).toLocaleDateString() : 'Recently'}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-8">
                                        <FaChartLine className="text-gray-400 text-3xl mx-auto mb-3" />
                                        <p className="text-gray-500 text-sm">No triggered alerts</p>
                                        <p className="text-gray-400 text-xs mt-1">Alerts will appear here when triggered</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Top Movers */}
                        <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6 lg:col-span-1">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-lg font-semibold text-gray-800">Top Market Movers</h3>
                                <span className="text-sm text-gray-500">Today</span>
                            </div>
                            <div className="space-y-4">
                                {allStocks.length > 0 ? (
                                    [...allStocks]
                                        .sort((a, b) => Math.abs(b.percentChange) - Math.abs(a.percentChange))
                                        .slice(0, 5)
                                        .map((stock, index) => (
                                            <div key={index} className="flex items-center justify-between p-4 bg-gray-50/50 rounded-xl border border-gray-100 transition-all group">
                                                <div className="flex items-center space-x-3">
                                                    <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-cyan-600 rounded-lg flex items-center justify-center">
                                                        <span className="text-white font-bold text-xs">{stock.symbol[0]}</span>
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold text-gray-800">{stock.symbol}</p>
                                                        <p className="text-sm text-gray-500">{getStockName(stock.symbol)}</p>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-semibold text-gray-800">{formatPrice(stock.currentPrice)}</p>
                                                    <p className={`text-sm font-medium ${
                                                        stock.percentChange >= 0 ? 'text-green-600' : 'text-red-600'
                                                    }`}>
                                                        {formatPercentage(stock.percentChange)}
                                                    </p>
                                                </div>
                                            </div>
                                        ))
                                ) : (
                                    <div className="text-center py-8">
                                        <FaChartLine className="text-gray-400 text-3xl mx-auto mb-3" />
                                        <p className="text-gray-500 text-sm">No stock data available</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* All Available Stocks */}
                    <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-semibold text-gray-800">Available Stocks</h3>
                            <div className="text-sm text-gray-500">
                                {allStocks.length} stocks monitoring
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                            {allStocks.map((stock, index) => (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: index * 0.05 }}
                                    className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-all cursor-pointer hover:border-blue-300"
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center space-x-3">
                                            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-600 rounded-lg flex items-center justify-center">
                                                <span className="text-white font-bold text-sm">{stock.symbol[0]}</span>
                                            </div>
                                            <div>
                                                <p className="font-semibold text-gray-800">{stock.symbol}</p>
                                                <p className="text-xs text-gray-500 truncate max-w-[100px]">
                                                    {getStockName(stock.symbol)}
                                                </p>
                                            </div>
                                        </div>
                                        <button className="text-gray-300 hover:text-yellow-500 transition-colors">
                                            <FaStar />
                                        </button>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="flex justify-between items-center">
                                            <span className="text-lg font-bold text-gray-800">
                                                {formatPrice(stock.currentPrice)}
                                            </span>
                                            <span className={`text-sm font-medium px-2 py-1 rounded-full ${
                                                stock.percentChange >= 0 
                                                    ? 'text-green-600 bg-green-50' 
                                                    : 'text-red-600 bg-red-50'
                                            }`}>
                                                {formatPercentage(stock.percentChange)}
                                            </span>
                                        </div>
                                        <div className="flex justify-between text-xs text-gray-500">
                                            <span>High: {formatPrice(stock.high)}</span>
                                            <span>Low: {formatPrice(stock.low)}</span>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UserDashboard;