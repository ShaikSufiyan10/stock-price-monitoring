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
  FaEye
} from 'react-icons/fa';
import { IoIosTrendingDown, IoIosTrendingUp } from "react-icons/io";

import Sidebar from '../Sidebar';
import axiosInstance from '../AuthenticationPages/axiosConfig';

const StockAdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState({
    totalStocks: 0,
    activeTrades: 0,
    totalVolume: 0,
    marketCap: 0,
    gainers: 0,
    losers: 0,
    portfolioValue: 0,
    dailyChange: 0
  });

  const [watchlist, setWatchlist] = useState([]);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [users, setUsers] = useState([]);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [
          stocksRes,
          usersRes,
          alertsRes
        ] = await Promise.all([
          axiosInstance.get('/stocks/getall_stocks'),
          axiosInstance.get('/admin/users'),
          axiosInstance.get('/admin/alerts')
        ]);

        const stocksData = stocksRes.data.stocks || [];
        const usersData = usersRes.data.users || [];
        const alertsData = alertsRes.data.alerts || [];
        
        // Calculate market statistics from stocks data
        const gainers = stocksData.filter(stock => stock.change > 0).length;
        const losers = stocksData.filter(stock => stock.change < 0).length;
        const totalVolume = stocksData.reduce((sum, stock) => sum + (stock.volume || stock.currentPrice * 1000), 0);
        const marketCap = stocksData.reduce((sum, stock) => sum + (stock.marketCap || stock.currentPrice * 1000000), 0);

        setDashboardData({
          totalStocks: stocksData.length,
          activeTrades: usersData.length, // Using user count as active trades for demo
          totalVolume: totalVolume,
          marketCap: marketCap,
          gainers: gainers,
          losers: losers,
          portfolioValue: marketCap * 0.1, // Demo portfolio value (10% of market cap)
          dailyChange: calculateDailyChange(stocksData)
        });

        // Set watchlist from actual stocks data
        setWatchlist(stocksData.slice(0, 5).map(stock => ({
          symbol: stock.symbol,
          name: getStockName(stock.symbol),
          price: stock.currentPrice,
          change: stock.change,
          changePercent: stock.percentChange
        })));

        // Set users data
        setUsers(usersData);

        // Set alerts data
        setAlerts(alertsData);

        // Generate recent transactions from alerts and users data
        const transactions = alertsData.slice(0, 4).map((alert, index) => ({
          id: alert._id,
          symbol: alert.stockSymbol,
          type: index % 2 === 0 ? 'BUY' : 'SELL',
          shares: Math.floor(Math.random() * 20) + 5,
          price: getStockPrice(stocksData, alert.stockSymbol),
          timestamp: formatTimestamp(alert.createdAt),
          status: alert.isActive ? 'Completed' : 'Pending'
        }));

        // If no alerts, create sample transactions from stocks data
        if (transactions.length === 0) {
          const sampleTransactions = stocksData.slice(0, 4).map((stock, index) => ({
            id: `sample-${index}`,
            symbol: stock.symbol,
            type: index % 2 === 0 ? 'BUY' : 'SELL',
            shares: Math.floor(Math.random() * 20) + 5,
            price: stock.currentPrice,
            timestamp: `${index + 1} hour${index > 0 ? 's' : ''} ago`,
            status: 'Completed'
          }));
          setRecentTransactions(sampleTransactions);
        } else {
          setRecentTransactions(transactions);
        }

      } catch (err) {
        console.error('Error fetching dashboard data:', err);
        setError('Failed to load dashboard data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Helper functions
  const calculateDailyChange = (stocks) => {
    if (!stocks.length) return 0;
    const totalChange = stocks.reduce((sum, stock) => sum + stock.percentChange, 0);
    return (totalChange / stocks.length).toFixed(2);
  };

  const getStockName = (symbol) => {
    const stockNames = {
      'AAPL': 'Apple Inc',
      'GOOGL': 'Alphabet Inc',
      'MSFT': 'Microsoft Corporation',
      'AMZN': 'Amazon.com Inc',
      'TSLA': 'Tesla Inc',
      'META': 'Meta Platforms Inc'
    };
    return stockNames[symbol] || symbol;
  };

  const getStockPrice = (stocks, symbol) => {
    const stock = stocks.find(s => s.symbol === symbol);
    return stock ? stock.currentPrice : 0;
  };

  const formatTimestamp = (timestamp) => {
    const now = new Date();
    const created = new Date(timestamp);
    const diffMs = now - created;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);

    if (diffMins < 60) {
      return `${diffMins} min ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else {
      return created.toLocaleDateString();
    }
  };

  const statsCards = [
    {
      title: 'Total Stocks',
      value: dashboardData.totalStocks.toLocaleString(),
      icon: <FaChartLine className="text-2xl" />,
      color: 'from-emerald-400 to-green-500',
      change: `+${dashboardData.totalStocks}`,
      changeType: 'positive',
      description: 'Tracked securities'
    },
    {
      title: 'Active Users',
      value: users.length.toLocaleString(),
      icon: <FaExchangeAlt className="text-2xl" />,
      color: 'from-emerald-400 to-green-500',
      change: `+${users.length}`,
      changeType: 'positive',
      description: 'Registered users'
    },
    {
      title: 'Market Volume',
      value: `$${(dashboardData.totalVolume / 1000000).toFixed(1)}M`,
      icon: <FaDollarSign className="text-2xl" />,
      color: 'from-emerald-400 to-green-500',
      change: '+15%',
      changeType: 'positive',
      description: '24h trading volume'
    },
    {
      title: 'Gainers',
      value: dashboardData.gainers,
      icon: <IoIosTrendingUp className="text-2xl" />,
      color: 'from-emerald-400 to-green-500',
      change: `+${dashboardData.gainers}`,
      changeType: 'positive',
      description: 'Stocks trending up'
    },
    {
      title: 'Losers',
      value: dashboardData.losers,
      icon: <IoIosTrendingDown className="text-2xl" />,
      color: 'from-emerald-400 to-green-500',
      change: `-${dashboardData.losers}`,
      changeType: 'negative',
      description: 'Stocks trending down'
    }
  ];

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gradient-to-br from-emerald-50 to-white items-center justify-center">
        <div className="flex items-center space-x-3">
          <FaSpinner className="animate-spin text-emerald-600 text-2xl" />
          <span className="text-lg text-gray-700">Loading market data...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen bg-gradient-to-br from-emerald-50 to-white items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 text-lg mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-emerald-50 to-white">
      <Sidebar role="admin" activeTab="overview" />

      <div className="flex-1 p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Market Dashboard</h1>
            <p className="text-gray-600">Real-time stock market overview</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search stocks..."
                className="pl-10 pr-4 py-2 rounded-2xl border border-gray-200 bg-white/50 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>
            <button className="p-3 rounded-2xl bg-white/50 backdrop-blur-sm border border-gray-200 hover:bg-white transition-all">
              <FaBell className="text-gray-600" />
            </button>
            <button className="p-3 rounded-2xl bg-white/50 backdrop-blur-sm border border-gray-200 hover:bg-white transition-all">
              <FaCog className="text-gray-600" />
            </button>
          </div>
        </div>

        <div className="space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
            {statsCards.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white/60 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6 hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-3 rounded-xl bg-gradient-to-r ${stat.color} text-white shadow-sm`}>
                    {stat.icon}
                  </div>
                  <span className={`text-sm font-medium px-2 py-1 rounded-full ${stat.changeType === 'positive'
                      ? 'text-emerald-600 bg-emerald-50'
                      : 'text-red-600 bg-red-50'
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Watchlist */}
            <div className="bg-white/60 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">Watchlist</h3>
                <button className="text-emerald-600 hover:text-emerald-700 text-sm font-medium">
                  View All
                </button>
              </div>
              <div className="space-y-4">
                {watchlist.map((stock, index) => (
                  <div key={index} className="flex items-center justify-between p-4 hover:bg-white/50 rounded-xl transition-all group">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-gradient-to-r from-emerald-400 to-green-500 rounded-xl flex items-center justify-center">
                        <span className="text-white font-bold text-sm">{stock.symbol[0]}</span>
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800">{stock.symbol}</p>
                        <p className="text-sm text-gray-500">{stock.name}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-800">${stock.price.toFixed(2)}</p>
                      <p className={`text-sm ${stock.change >= 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}>
                        {stock.change >= 0 ? '+' : ''}{stock.change.toFixed(2)} ({stock.changePercent.toFixed(2)}%)
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Transactions */}
            <div className="bg-white/60 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">Recent Alerts</h3>
                <button className="text-emerald-600 hover:text-emerald-700 text-sm font-medium">
                  View All
                </button>
              </div>
              <div className="space-y-4">
                {recentTransactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-4 hover:bg-white/50 rounded-xl transition-all">
                    <div className="flex items-center space-x-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${transaction.type === 'BUY'
                          ? 'bg-emerald-100 text-emerald-600'
                          : 'bg-red-100 text-red-600'
                        }`}>
                        {transaction.type === 'BUY' ? <FaArrowUp /> : <FaArrowDown />}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800">{transaction.symbol}</p>
                        <p className="text-sm text-gray-500">{transaction.type} • {transaction.shares} shares</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-800">${transaction.price.toFixed(2)}</p>
                      <p className={`text-sm ${transaction.status === 'Completed'
                          ? 'text-emerald-600'
                          : 'text-amber-600'
                        }`}>
                        {transaction.status}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Market Overview */}
          <div className="bg-white/60 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-6">Market Overview</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 bg-gradient-to-r from-emerald-400 to-green-500 rounded-2xl text-white">
                <div className="flex items-center space-x-3">
                  <IoIosTrendingUp className="text-xl" />
                  <span className="font-medium">Total Stocks</span>
                </div>
                <p className="text-2xl font-bold mt-2">{dashboardData.totalStocks}</p>
                <p className="text-sm opacity-90">Active securities</p>
              </div>

              <div className="p-4 bg-white/80 backdrop-blur-sm rounded-2xl border border-white/50">
                <div className="flex items-center space-x-3">
                  <FaChartLine className="text-xl text-gray-600" />
                  <span className="font-medium text-gray-800">Gainers</span>
                </div>
                <p className="text-2xl font-bold text-gray-800 mt-2">{dashboardData.gainers}</p>
                <p className="text-sm text-emerald-600">Stocks up today</p>
              </div>

              <div className="p-4 bg-white/80 backdrop-blur-sm rounded-2xl border border-white/50">
                <div className="flex items-center space-x-3">
                  <FaExchangeAlt className="text-xl text-gray-600" />
                  <span className="font-medium text-gray-800">Active Users</span>
                </div>
                <p className="text-2xl font-bold text-gray-800 mt-2">{users.length}</p>
                <p className="text-sm text-gray-600">Registered users</p>
              </div>

              <div className="p-4 bg-white/80 backdrop-blur-sm rounded-2xl border border-white/50">
                <div className="flex items-center space-x-3">
                  <FaEye className="text-xl text-gray-600" />
                  <span className="font-medium text-gray-800">Price Alerts</span>
                </div>
                <p className="text-2xl font-bold text-gray-800 mt-2">{alerts.length}</p>
                <p className="text-sm text-gray-600">Active alerts</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StockAdminDashboard;