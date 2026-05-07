import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    FaBell,
    FaChartLine,
    FaExclamationTriangle,
    FaCheck,
    FaTimes,
    FaArrowUp,
    FaArrowDown,
    FaInfoCircle,
    FaSync,
    FaSearch,
    FaStar,
    FaFire
} from 'react-icons/fa';
import axiosInstance from '../AuthenticationPages/axiosConfig';
import Sidebar from '../Sidebar';

const StockAnalysis = () => {
    const [alerts, setAlerts] = useState([]);
    const [stockData, setStockData] = useState({});
    const [analysis, setAnalysis] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [refreshing, setRefreshing] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    // Fetch user alerts
    const fetchAlerts = async () => {
        try {
            const response = await axiosInstance.get('/stocks/user/alerts?active=true');
            setAlerts(response.data.alerts || []);
            return response.data.alerts || [];
        } catch (err) {
            console.error('Error fetching alerts:', err);
            setError('Failed to load alerts');
            return [];
        }
    };

    // Fetch current stock prices for alert symbols
    const fetchStockPrices = async (alertSymbols) => {
        const uniqueSymbols = [...new Set(alertSymbols)];
        const stockPromises = uniqueSymbols.map(async (symbol) => {
            try {
                const response = await axiosInstance.get(`/stocks/${symbol}`);
                return {
                    symbol,
                    data: response.data
                };
            } catch (err) {
                console.error(`Error fetching data for ${symbol}:`, err);
                return {
                    symbol,
                    error: true
                };
            }
        });

        const results = await Promise.all(stockPromises);
        const stockDataMap = {};
        results.forEach(result => {
            if (!result.error) {
                stockDataMap[result.symbol] = result.data;
            }
        });
        setStockData(stockDataMap);
        return stockDataMap;
    };

    // Generate analysis based on alerts and current prices
    const generateAnalysis = (alerts, stockData) => {
        return alerts.map(alert => {
            const currentData = stockData[alert.stockSymbol];
            if (!currentData) {
                return {
                    ...alert,
                    analysis: 'no_data',
                    message: 'Current price data not available',
                    currentPrice: null,
                    distance: null,
                    percentage: null
                };
            }

            const currentPrice = currentData.currentPrice;
            const targetPrice = alert.targetPrice;
            const distance = Math.abs(currentPrice - targetPrice);
            const percentage = (distance / targetPrice) * 100;

            let analysis = 'far';
            let message = '';
            let urgency = 'low';

            // Calculate how close current price is to target
            if (percentage <= 2) {
                analysis = 'very_close';
                urgency = 'high';
                message = `Price is very close to your target! Only ${percentage.toFixed(2)}% away`;
            } else if (percentage <= 5) {
                analysis = 'close';
                urgency = 'medium';
                message = `Price is approaching your target (${percentage.toFixed(2)}% away)`;
            } else if (percentage <= 10) {
                analysis = 'moderate';
                urgency = 'low';
                message = `Price is ${percentage.toFixed(2)}% away from your target`;
            } else {
                analysis = 'far';
                urgency = 'very_low';
                message = `Price is ${percentage.toFixed(2)}% away from your target`;
            }

            // Check if condition is met
            const conditionMet = alert.condition === 'above'
                ? currentPrice >= targetPrice
                : currentPrice <= targetPrice;

            if (conditionMet) {
                analysis = 'triggered';
                urgency = 'critical';
                message = `ALERT TRIGGERED! Price has reached your target`;
            }

            return {
                ...alert,
                currentPrice,
                distance,
                percentage,
                analysis,
                message,
                urgency,
                conditionMet,
                stockData: currentData
            };
        });
    };

    // Load all data and generate analysis
    const loadAnalysis = async () => {
        setLoading(true);
        setError('');
        try {
            const userAlerts = await fetchAlerts();
            if (userAlerts.length === 0) {
                setAnalysis([]);
                return;
            }

            const symbols = userAlerts.map(alert => alert.stockSymbol);
            const prices = await fetchStockPrices(symbols);
            const analysisResults = generateAnalysis(userAlerts, prices);
            setAnalysis(analysisResults);
        } catch (err) {
            console.error('Error loading analysis:', err);
            setError('Failed to load stock analysis');
        } finally {
            setLoading(false);
        }
    };

    // Refresh data
    const refreshData = async () => {
        setRefreshing(true);
        await loadAnalysis();
        setRefreshing(false);
        setSuccess('Data refreshed successfully');
        setTimeout(() => setSuccess(''), 3000);
    };

    useEffect(() => {
        loadAnalysis();

        // Refresh data every 2 minutes
        const interval = setInterval(() => {
            refreshData();
        }, 120000);

        return () => clearInterval(interval);
    }, []);

    const clearMessages = () => {
        setError('');
        setSuccess('');
    };

    // Filter analysis based on search
    const filteredAnalysis = analysis.filter(item =>
        item.stockSymbol.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Sort by urgency (critical -> high -> medium -> low -> very_low)
    const urgencyOrder = { critical: 0, high: 1, medium: 2, low: 3, very_low: 4 };
    const sortedAnalysis = [...filteredAnalysis].sort((a, b) =>
        urgencyOrder[a.urgency] - urgencyOrder[b.urgency]
    );

    // Statistics
    const stats = {
        total: analysis.length,
        triggered: analysis.filter(a => a.conditionMet).length,
        veryClose: analysis.filter(a => a.analysis === 'very_close').length,
        close: analysis.filter(a => a.analysis === 'close').length
    };

    const getUrgencyColor = (urgency) => {
        const colors = {
            critical: 'bg-red-500',
            high: 'bg-orange-500',
            medium: 'bg-yellow-500',
            low: 'bg-blue-500',
            very_low: 'bg-gray-400'
        };
        return colors[urgency] || 'bg-gray-400';
    };

    const getAnalysisIcon = (analysis) => {
        const icons = {
            triggered: FaFire,
            very_close: FaExclamationTriangle,
            close: FaChartLine,
            moderate: FaInfoCircle,
            far: FaCheck,
            no_data: FaTimes
        };
        const IconComponent = icons[analysis] || FaInfoCircle;
        return <IconComponent />;
    };

    const getPriceDirection = (currentPrice, previousClose) => {
        if (currentPrice > previousClose) return 'up';
        if (currentPrice < previousClose) return 'down';
        return 'neutral';
    };

    return (
        <div className="flex min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
            <Sidebar role="user" activeTab="stockAnalysis" />

            {/* Main Content */}
            <div className="flex-1 p-6">
                <div className="max-w-7xl mx-auto">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-800">Stock Alert Analysis</h1>
                            <p className="text-gray-600">Real-time analysis of your price alerts vs current market prices</p>
                        </div>
                        <button
                            onClick={refreshData}
                            disabled={refreshing}
                            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                        >
                            <FaSync className={`text-sm ${refreshing ? 'animate-spin' : ''}`} />
                            <span>{refreshing ? 'Refreshing...' : 'Refresh Data'}</span>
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

                    {/* Statistics Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-600">Total Alerts</p>
                                    <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
                                </div>
                                <div className="p-3 bg-blue-100 rounded-lg">
                                    <FaBell className="text-blue-600 text-xl" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-600">Triggered</p>
                                    <p className="text-2xl font-bold text-red-600">{stats.triggered}</p>
                                </div>
                                <div className="p-3 bg-red-100 rounded-lg">
                                    <FaFire className="text-red-600 text-xl" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-600">Very Close</p>
                                    <p className="text-2xl font-bold text-orange-600">{stats.veryClose}</p>
                                </div>
                                <div className="p-3 bg-orange-100 rounded-lg">
                                    <FaExclamationTriangle className="text-orange-600 text-xl" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-600">Approaching</p>
                                    <p className="text-2xl font-bold text-yellow-600">{stats.close}</p>
                                </div>
                                <div className="p-3 bg-yellow-100 rounded-lg">
                                    <FaChartLine className="text-yellow-600 text-xl" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Search and Filters */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6">
                        <div className="flex items-center justify-between">
                            <div className="flex-1 max-w-md">
                                <div className="relative">
                                    <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                    <input
                                        type="text"
                                        placeholder="Search by stock symbol..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>
                            </div>
                            <div className="text-sm text-gray-500">
                                Showing {sortedAnalysis.length} of {analysis.length} alerts
                            </div>
                        </div>
                    </div>

                    {/* Analysis List */}
                    <div className="space-y-4">
                        {loading ? (
                            <div className="flex items-center justify-center py-12">
                                <div className="flex items-center space-x-3">
                                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                                    <span className="text-gray-600">Loading stock analysis...</span>
                                </div>
                            </div>
                        ) : sortedAnalysis.length === 0 ? (
                            <div className="text-center py-12 bg-white rounded-2xl shadow-sm border border-gray-200">
                                <FaChartLine className="text-gray-400 text-4xl mx-auto mb-4" />
                                <h4 className="text-lg font-medium text-gray-600 mb-2">
                                    {analysis.length === 0 ? 'No active alerts found' : 'No matching alerts found'}
                                </h4>
                                <p className="text-gray-500">
                                    {analysis.length === 0
                                        ? 'Create some price alerts to see analysis here'
                                        : 'Try adjusting your search terms'
                                    }
                                </p>
                            </div>
                        ) : (
                            sortedAnalysis.map((item, index) => (
                                <motion.div
                                    key={item._id || item.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    className={`bg-white rounded-2xl shadow-sm border-l-4 ${item.urgency === 'critical' ? 'border-l-red-500' :
                                        item.urgency === 'high' ? 'border-l-orange-500' :
                                            item.urgency === 'medium' ? 'border-l-yellow-500' :
                                                item.urgency === 'low' ? 'border-l-blue-500' :
                                                    'border-l-gray-400'
                                        } p-6`}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-4">
                                            <div className={`p-3 rounded-lg ${item.urgency === 'critical' ? 'bg-red-100 text-red-600' :
                                                item.urgency === 'high' ? 'bg-orange-100 text-orange-600' :
                                                    item.urgency === 'medium' ? 'bg-yellow-100 text-yellow-600' :
                                                        item.urgency === 'low' ? 'bg-blue-100 text-blue-600' :
                                                            'bg-gray-100 text-gray-600'
                                                }`}>
                                                {getAnalysisIcon(item.analysis)}
                                            </div>
                                            <div>
                                                <h3 className="text-xl font-bold text-gray-800">
                                                    {item.stockSymbol}
                                                </h3>
                                                <p className="text-gray-600">{item.message}</p>
                                                <div className="flex items-center space-x-4 mt-2 text-sm">
                                                    <span className="text-gray-500">
                                                        Target: ${item.targetPrice} ({item.condition})
                                                    </span>
                                                    {item.currentPrice && (
                                                        <span className="text-gray-500">
                                                            Current: ${item.currentPrice}
                                                        </span>
                                                    )}
                                                    {item.percentage && (
                                                        <span className={`font-medium ${item.analysis === 'triggered' ? 'text-red-600' :
                                                            item.analysis === 'very_close' ? 'text-orange-600' :
                                                                item.analysis === 'close' ? 'text-yellow-600' :
                                                                    'text-gray-600'
                                                            }`}>
                                                            {item.percentage.toFixed(2)}% away
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="text-right">
                                            {item.stockData && (
                                                <div className="space-y-1">
                                                    <div className={`flex items-center justify-end space-x-1 ${getPriceDirection(item.stockData.currentPrice, item.stockData.previousClose) === 'up'
                                                        ? 'text-green-600'
                                                        : getPriceDirection(item.stockData.currentPrice, item.stockData.previousClose) === 'down'
                                                            ? 'text-red-600'
                                                            : 'text-gray-600'
                                                        }`}>
                                                        <span className="font-bold text-lg">
                                                            ${item.stockData.currentPrice}
                                                        </span>
                                                        {getPriceDirection(item.stockData.currentPrice, item.stockData.previousClose) === 'up' && (
                                                            <FaArrowUp className="text-sm" />
                                                        )}
                                                        {getPriceDirection(item.stockData.currentPrice, item.stockData.previousClose) === 'down' && (
                                                            <FaArrowDown className="text-sm" />
                                                        )}
                                                    </div>
                                                    <div className="text-sm text-gray-500">
                                                        Change: {item.stockData.change} ({item.stockData.percentChange}%)
                                                    </div>
                                                    <div className="text-xs text-gray-400">
                                                        Updated: {new Date(item.stockData.timestamp).toLocaleTimeString()}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Progress Bar */}
                                    {item.currentPrice && !item.conditionMet && (
                                        <div className="mt-4">
                                            <div className="flex justify-between text-sm text-gray-600 mb-1">
                                                <span>Current: ${item.currentPrice}</span>
                                                <span>Target: ${item.targetPrice}</span>
                                            </div>
                                            <div className="w-full bg-gray-200 rounded-full h-2">
                                                <div
                                                    className={`h-2 rounded-full ${item.analysis === 'very_close' ? 'bg-orange-500' :
                                                        item.analysis === 'close' ? 'bg-yellow-500' :
                                                            'bg-blue-500'
                                                        }`}
                                                    style={{
                                                        width: `${Math.min(100, (Math.abs(item.currentPrice - item.targetPrice) / item.targetPrice) * 100)}%`
                                                    }}
                                                ></div>
                                            </div>
                                        </div>
                                    )}

                                    {item.conditionMet && (
                                        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                                            <div className="flex items-center space-x-2 text-red-700">
                                                <FaFire />
                                                <span className="font-semibold">Alert Condition Met!</span>
                                            </div>
                                            <p className="text-sm text-red-600 mt-1">
                                                Price has reached your target of ${item.targetPrice}.
                                                {item.notificationType !== 'none' && ' Notification has been sent.'}
                                            </p>
                                        </div>
                                    )}
                                </motion.div>
                            ))
                        )}
                    </div>

                    {/* Information Section */}
                    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-blue-50 rounded-2xl p-6 border border-blue-100">
                            <h4 className="font-semibold text-blue-800 mb-3 flex items-center">
                                <FaInfoCircle className="mr-2" />
                                Understanding the Analysis
                            </h4>
                            <ul className="text-sm text-blue-700 space-y-2">
                                <li className="flex items-center">
                                    <span className="w-3 h-3 bg-red-500 rounded-full mr-2"></span>
                                    <span><strong>Triggered:</strong> Price has reached your target</span>
                                </li>
                                <li className="flex items-center">
                                    <span className="w-3 h-3 bg-orange-500 rounded-full mr-2"></span>
                                    <span><strong>Very Close:</strong> Within 2% of target price</span>
                                </li>
                                <li className="flex items-center">
                                    <span className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></span>
                                    <span><strong>Close:</strong> Within 5% of target price</span>
                                </li>
                                <li className="flex items-center">
                                    <span className="w-3 h-3 bg-blue-500 rounded-full mr-2"></span>
                                    <span><strong>Moderate/Far:</strong> More than 5% from target</span>
                                </li>
                            </ul>
                        </div>

                        <div className="bg-green-50 rounded-2xl p-6 border border-green-100">
                            <h4 className="font-semibold text-green-800 mb-3 flex items-center">
                                <FaSync className="mr-2" />
                                Real-time Updates
                            </h4>
                            <ul className="text-sm text-green-700 space-y-2">
                                <li>• Data refreshes automatically every 2 minutes</li>
                                <li>• Click "Refresh Data" for immediate update</li>
                                <li>• Prices are updated during market hours</li>
                                <li>• Alerts are checked continuously</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StockAnalysis;