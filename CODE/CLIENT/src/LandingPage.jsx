import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, AreaChart, Area
} from 'recharts';
import {
    TrendingUp, Bell, Shield, Smartphone, Zap,
    CheckCircle, Play, Star, Users, ArrowRight,
    Mail, MessageSquare, BarChart3, Cpu,
    Target, Globe, Lock, CloudLightning
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';


const UltimateLandingPage = () => {
    const [activeFeature, setActiveFeature] = useState(0);
    const [currentStock, setCurrentStock] = useState(0);
    const [isVisible, setIsVisible] = useState(false);
    const observerRef = useRef(null);

    // Real-time stock data simulation
    const liveStocks = [
        {
            symbol: 'AAPL',
            name: 'Apple Inc.',
            price: 178.72,
            change: 1.2,
            changePercent: 0.68,
            volume: '45.2M',
            chartData: [
                { time: '9:30', price: 177.5 }, { time: '10:00', price: 178.1 },
                { time: '10:30', price: 177.8 }, { time: '11:00', price: 178.4 },
                { time: '11:30', price: 178.7 }, { time: '12:00', price: 178.9 },
                { time: '12:30', price: 178.6 }, { time: '13:00', price: 178.7 }
            ]
        },
        {
            symbol: 'TSLA',
            name: 'Tesla Inc.',
            price: 245.18,
            change: -1.23,
            changePercent: -0.5,
            volume: '32.1M',
            chartData: [
                { time: '9:30', price: 246.0 }, { time: '10:00', price: 245.5 },
                { time: '10:30', price: 244.8 }, { time: '11:00', price: 245.2 },
                { time: '11:30', price: 244.9 }, { time: '12:00', price: 245.1 },
                { time: '12:30', price: 245.3 }, { time: '13:00', price: 245.2 }
            ]
        },
        {
            symbol: 'MSFT',
            name: 'Microsoft',
            price: 330.12,
            change: 6.78,
            changePercent: 2.1,
            volume: '28.7M',
            chartData: [
                { time: '9:30', price: 325.0 }, { time: '10:00', price: 327.5 },
                { time: '10:30', price: 328.8 }, { time: '11:00', price: 329.5 },
                { time: '11:30', price: 330.0 }, { time: '12:00', price: 330.5 },
                { time: '12:30', price: 329.8 }, { time: '13:00', price: 330.1 }
            ]
        }
    ];

    const features = [
        {
            icon: <Zap className="w-8 h-8" />,
            title: 'Real-time Alerts',
            description: 'Instant notifications for price movements, volume spikes, and technical breakouts',
            details: [
                'Price threshold alerts',
                'Volume anomaly detection',
                'Technical indicator crossovers',
                'News sentiment alerts'
            ],
            color: 'from-[#EC4899] to-[#F472B6]',
            bgColor: 'bg-[#EC4899]/5'
        },
        {
            icon: <BarChart3 className="w-8 h-8" />,
            title: 'Advanced Analytics',
            description: 'Professional-grade charts with 50+ technical indicators and drawing tools',
            details: [
                '50+ technical indicators',
                'Multi-timeframe analysis',
                'Custom chart layouts',
                'Backtesting capabilities'
            ],
            color: 'from-[#1E3A8A] to-[#3B82F6]',
            bgColor: 'bg-[#1E3A8A]/5'
        },
        {
            icon: <Cpu className="w-8 h-8" />,
            title: 'AI Predictions',
            description: 'Machine learning models predicting short-term price movements with 85% accuracy',
            details: [
                'ML-based price forecasts',
                'Pattern recognition',
                'Risk assessment scores',
                'Portfolio optimization'
            ],
            color: 'from-[#7C3AED] to-[#A78BFA]',
            bgColor: 'bg-[#7C3AED]/5'
        },
        {
            icon: <Globe className="w-8 h-8" />,
            title: 'Multi-market Coverage',
            description: 'Monitor stocks, crypto, forex, and commodities across global markets',
            details: [
                'US & International stocks',
                'Cryptocurrencies',
                'Forex pairs',
                'Commodities & indices'
            ],
            color: 'from-[#10B981] to-[#34D399]',
            bgColor: 'bg-[#10B981]/5'
        }
    ];



    useEffect(() => {
        const stockInterval = setInterval(() => {
            setCurrentStock((prev) => (prev + 1) % liveStocks.length);
        }, 4000);

        const observer = new IntersectionObserver(
            ([entry]) => setIsVisible(entry.isIntersecting),
            { threshold: 0.1 }
        );

        if (observerRef.current) {
            observer.observe(observerRef.current);
        }

        return () => {
            clearInterval(stockInterval);
            observer.disconnect();
        };
    }, []);


    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#F8FAFC] via-[#E0E7FF] to-[#FCE7F3]">
            {/* Premium Navigation */}
            <nav className="fixed top-0 w-full bg-white/80 backdrop-blur-xl z-50 border-b border-gray-200/60">
                <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-20">
                        <motion.div
                            className="flex items-center space-x-3"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                        >
                            <div className="w-10 h-10 bg-gradient-to-r from-[#1E3A8A] to-[#7C3AED] rounded-xl flex items-center justify-center">
                                <TrendingUp className="w-6 h-6 text-white" />
                            </div>
                            <span className="text-2xl font-bold bg-gradient-to-r from-[#7C3AED] to-[#EC4899] bg-clip-text text-transparent">
                                StockAlert Pro
                            </span>
                        </motion.div>

                        <div className="hidden md:flex items-center space-x-8">
                            {['Features', 'Markets', 'Pricing', 'API', 'Enterprise'].map((item) => (
                                <a key={item} href={`#${item.toLowerCase()}`} className="text-gray-700 hover:text-[#7C3AED] font-medium transition-colors duration-200">
                                    {item}
                                </a>
                            ))}
                        </div>

                        <div className="flex items-center space-x-4">
                            <button className="text-gray-700 hover:text-[#7C3AED] font-medium transition-colors duration-200" onClick={() => navigate("/loginpage")}>
                                Sign In
                            </button>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="bg-gradient-to-r from-[#1E3A8A] to-[#7C3AED] text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
                                onClick={() => navigate("/registerpage")}
                            >
                                Start Free Trial
                            </motion.button>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Hero Section with Live Data */}
            <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-full mx-auto">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8 }}
                        >
                            <div className="inline-flex items-center px-4 py-2 rounded-full bg-[#7C3AED]/10 text-[#7C3AED] text-sm font-medium mb-6">
                                <Zap className="w-4 h-4 mr-2" />
                                Trusted by 25,000+ investors worldwide
                            </div>

                            <h1 className="text-6xl lg:text-7xl font-bold text-gray-900 leading-tight">
                                Powered{' '}
                                <span className="bg-gradient-to-r from-[#1E3A8A] via-[#7C3AED] to-[#EC4899] bg-clip-text text-transparent">
                                    Stock Intelligence
                                </span>
                            </h1>

                            <p className="text-xl text-gray-600 mt-6 mb-8 leading-relaxed">
                                Advanced real-time stock monitoring, AI-driven predictions, and instant alerts.
                                Make smarter investment decisions with institutional-grade tools.
                            </p>

                            <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    className="bg-gradient-to-r from-[#1E3A8A] to-[#7C3AED] text-white px-8 py-4 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center"
                                >
                                    Start 14-Day Free Trial
                                    <ArrowRight className="ml-2 w-5 h-5" />
                                </motion.button>

                                <button className="border border-gray-300 text-gray-700 px-8 py-4 rounded-xl hover:border-[#7C3AED] transition-colors duration-200 flex items-center justify-center">
                                    <Play className="w-5 h-5 mr-2" />
                                    Watch Demo
                                </button>
                            </div>

                            <div className="mt-8 flex items-center space-x-6 text-sm text-gray-600">
                                <div className="flex items-center">
                                    <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                                    No credit card required
                                </div>
                                <div className="flex items-center">
                                    <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                                    Cancel anytime
                                </div>
                                <div className="flex items-center">
                                    <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                                    Setup in 2 minutes
                                </div>
                            </div>
                        </motion.div>

                        {/* Live Stock Dashboard */}
                        <motion.div
                            initial={{ opacity: 0, x: 30 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.8, delay: 0.2 }}
                            className="relative"
                        >
                            <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-200/60">
                                <div className="bg-gradient-to-r from-[#1E3A8A] to-[#7C3AED] p-6">
                                    <div className="flex justify-between items-center mb-6">
                                        <h3 className="text-white text-lg font-semibold">Live Market Watch</h3>
                                        <div className="flex items-center space-x-2">
                                            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                                            <span className="text-green-400 text-sm">LIVE</span>
                                        </div>
                                    </div>

                                    <AnimatePresence mode="wait">
                                        <motion.div
                                            key={currentStock}
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -20 }}
                                            transition={{ duration: 0.5 }}
                                            className="space-y-4"
                                        >
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <div className="text-2xl font-bold text-white">
                                                        {liveStocks[currentStock].symbol}
                                                    </div>
                                                    <div className="text-gray-300 text-sm">
                                                        {liveStocks[currentStock].name}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-2xl font-bold text-white">
                                                        ${liveStocks[currentStock].price}
                                                    </div>
                                                    <div className={`text-sm font-semibold ${liveStocks[currentStock].change >= 0 ? 'text-green-400' : 'text-[#EC4899]'
                                                        }`}>
                                                        {liveStocks[currentStock].change >= 0 ? '+' : ''}
                                                        {liveStocks[currentStock].change} ({liveStocks[currentStock].changePercent}%)
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="h-32">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <AreaChart data={liveStocks[currentStock].chartData}>
                                                        <defs>
                                                            <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                                                <stop
                                                                    offset="5%"
                                                                    stopColor={liveStocks[currentStock].change >= 0 ? "#10B981" : "#EC4899"}
                                                                    stopOpacity={0.8}
                                                                />
                                                                <stop
                                                                    offset="95%"
                                                                    stopColor={liveStocks[currentStock].change >= 0 ? "#10B981" : "#EC4899"}
                                                                    stopOpacity={0.1}
                                                                />
                                                            </linearGradient>
                                                        </defs>
                                                        <Area
                                                            type="monotone"
                                                            dataKey="price"
                                                            stroke={liveStocks[currentStock].change >= 0 ? "#10B981" : "#EC4899"}
                                                            fillOpacity={1}
                                                            fill="url(#colorPrice)"
                                                            strokeWidth={2}
                                                        />
                                                    </AreaChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </motion.div>
                                    </AnimatePresence>
                                </div>

                                <div className="p-6">
                                    <div className="grid grid-cols-3 gap-4 text-center">
                                        <div className="bg-gray-50 rounded-lg p-3">
                                            <div className="text-sm text-gray-600">Volume</div>
                                            <div className="font-semibold text-gray-900">{liveStocks[currentStock].volume}</div>
                                        </div>
                                        <div className="bg-gray-50 rounded-lg p-3">
                                            <div className="text-sm text-gray-600">Alerts</div>
                                            <div className="font-semibold text-[#7C3AED]">12 Active</div>
                                        </div>
                                        <div className="bg-gray-50 rounded-lg p-3">
                                            <div className="text-sm text-gray-600">Accuracy</div>
                                            <div className="font-semibold text-green-600">85.3%</div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Floating Elements */}
                            <motion.div
                                animate={{ y: [0, -10, 0] }}
                                transition={{ duration: 2, repeat: Infinity }}
                                className="absolute -top-4 -right-4 bg-gradient-to-r from-[#10B981] to-[#34D399] text-white px-4 py-2 rounded-xl shadow-lg flex items-center space-x-2"
                            >
                                <TrendingUp className="w-4 h-4" />
                                <span className="font-semibold">+5.2% Today</span>
                            </motion.div>

                            <motion.div
                                animate={{ y: [0, -8, 0] }}
                                transition={{ duration: 2, repeat: Infinity, delay: 1 }}
                                className="absolute -bottom-4 -left-4 bg-gradient-to-r from-[#EC4899] to-[#F472B6] text-white px-4 py-2 rounded-xl shadow-lg flex items-center space-x-2"
                            >
                                <Bell className="w-4 h-4" />
                                <span className="font-semibold">8 New Alerts</span>
                            </motion.div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section id="features" className="py-20 bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                        className="text-center mb-20"
                    >
                        <h2 className="text-5xl font-bold text-gray-900 mb-6">
                            Institutional-Grade Tools,{' '}
                            <span className="bg-gradient-to-r from-[#1E3A8A] to-[#7C3AED] bg-clip-text text-transparent">
                                Made Accessible
                            </span>
                        </h2>
                        <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                            Powerful features designed to give you the edge in today's fast-moving markets
                        </p>
                    </motion.div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                        <div className="space-y-8">
                            {features.map((feature, index) => (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, x: -30 }}
                                    whileInView={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.6, delay: index * 0.1 }}
                                    className={`p-6 rounded-2xl cursor-pointer transition-all duration-300 ${activeFeature === index ? 'ring-2 ring-[#7C3AED] shadow-xl transform scale-105' : 'hover:shadow-lg'
                                        } ${feature.bgColor}`}
                                    onMouseEnter={() => setActiveFeature(index)}
                                >
                                    <div className="flex items-start space-x-4">
                                        <div className={`w-12 h-12 bg-gradient-to-r ${feature.color} rounded-xl flex items-center justify-center flex-shrink-0`}>
                                            {feature.icon}
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-bold text-gray-900 mb-2">
                                                {feature.title}
                                            </h3>
                                            <p className="text-gray-600 mb-3">
                                                {feature.description}
                                            </p>
                                            <ul className="space-y-1">
                                                {feature.details.map((detail, idx) => (
                                                    <li key={idx} className="flex items-center text-sm text-gray-600">
                                                        <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                                                        {detail}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        <motion.div
                            initial={{ opacity: 0, x: 30 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.8, delay: 0.4 }}
                            className="relative"
                        >
                            <div className="bg-gradient-to-br from-[#1E3A8A] to-[#7C3AED] rounded-3xl p-8 text-white">
                                <h3 className="text-2xl font-bold mb-4">Live Alert Dashboard</h3>
                                <div className="space-y-4">
                                    {[
                                        { symbol: 'AAPL', type: 'Price Alert', condition: '>$180.00', time: '2 min ago', urgent: true },
                                        { symbol: 'TSLA', type: 'Volume Spike', condition: 'Volume > 150%', time: '5 min ago', urgent: false },
                                        { symbol: 'MSFT', type: 'RSI Alert', condition: 'RSI < 30', time: '8 min ago', urgent: true },
                                        { symbol: 'NVDA', type: 'Moving Average', condition: 'Crossed 50 DMA', time: '12 min ago', urgent: false }
                                    ].map((alert, index) => (
                                        <motion.div
                                            key={index}
                                            initial={{ opacity: 0, y: 20 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.5, delay: index * 0.1 }}
                                            className={`bg-white/10 backdrop-blur-sm rounded-xl p-4 border ${alert.urgent ? 'border-[#EC4899]' : 'border-white/20'
                                                }`}
                                        >
                                            <div className="flex justify-between items-center">
                                                <div className="flex items-center space-x-3">
                                                    <div className={`w-3 h-3 rounded-full ${alert.urgent ? 'bg-[#EC4899] animate-pulse' : 'bg-[#7C3AED]'}`}></div>
                                                    <span className="font-semibold">{alert.symbol}</span>
                                                    <span className="text-white/70">{alert.type}</span>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-sm font-medium">{alert.condition}</div>
                                                    <div className="text-xs text-white/60">{alert.time}</div>
                                                </div>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>
            {/* Final CTA */}
            <section className="py-20 bg-gradient-to-r from-[#1E3A8A] via-[#7C3AED] to-[#EC4899]">
                <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                    >
                        <h2 className="text-5xl font-bold text-white mb-6">
                            Ready to Transform Your Trading?
                        </h2>
                        <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
                            Join 25,000+ investors who use StockAlert Pro to make smarter, faster investment decisions.
                        </p>

                        <div className="flex flex-col sm:flex-row justify-center space-y-4 sm:space-y-0 sm:space-x-4">
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="bg-white text-[#1E3A8A] px-8 py-4 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-200"
                            >
                                Start Your Free Trial
                            </motion.button>

                            <button className="border border-white text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-white/10 transition-all duration-200">
                                Schedule a Demo
                            </button>
                        </div>

                        <div className="mt-8 text-blue-200 text-sm">
                            <CheckCircle className="w-4 h-4 inline mr-2" />
                            No credit card required • 14-day free trial • Cancel anytime
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-gray-900 text-white py-6">
                <div className="border-t border-gray-800 pt-8 text-center text-gray-400">
                    <p>&copy; 2025 StockAlert, StockAlert Pro. All rights reserved. Market data is for demonstration purposes only.</p>
                </div>
            </footer>
        </div>
    );
};

export default UltimateLandingPage;