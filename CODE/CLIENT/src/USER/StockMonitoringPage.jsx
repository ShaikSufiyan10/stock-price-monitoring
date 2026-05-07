import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
    FaSearch,
    FaSpinner,
    FaArrowUp,
    FaArrowDown,
    FaStar,
    FaChartLine,
    FaFilter,
    FaSortAmountDown,
    FaSortAmountUp,
    FaChevronLeft,
    FaChevronRight,
    FaPlay,
    FaStop,
} from 'react-icons/fa';
import { Line, Bar } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    Filler
} from 'chart.js';

// Register ChartJS components
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

import Sidebar from '../Sidebar';

// Finnhub API configuration - Using a demo key, replace with your own
const FINNHUB_API_KEY = 'cn5l71pr01qsgd9d9bcgcn5l71pr01qsgd9d9bd0'; // Demo API key
const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';

const StockMonitoringPage = () => {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [allStocks, setAllStocks] = useState([]);
    const [filteredStocks, setFilteredStocks] = useState([]);
    const [selectedStock, setSelectedStock] = useState(null);
    const [stockHistory, setStockHistory] = useState([]);
    const [realTimeData, setRealTimeData] = useState([]);
    const [watchlist, setWatchlist] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: 'symbol', direction: 'asc' });
    const [filterGainers, setFilterGainers] = useState(false);
    const [filterLosers, setFilterLosers] = useState(false);
    const [timeframe, setTimeframe] = useState('1d');
    const [chartType, setChartType] = useState('line');
    const [historyLoading, setHistoryLoading] = useState(false);
    const [isRealTime, setIsRealTime] = useState(false);
    
    // Pagination states
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(50);
    const [totalStocks, setTotalStocks] = useState(0);
    const [stocksLoading, setStocksLoading] = useState(false);

    const chartRef = useRef();
    const ws = useRef(null);
    const realTimeInterval = useRef(null);

    // Popular stocks for initial display
    const popularStocks = ['AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA', 'META', 'NVDA', 'JPM', 'JNJ', 'V'];

    // Pagination functions - MOVED INSIDE COMPONENT
    const totalPages = Math.ceil(totalStocks / itemsPerPage);
    
    const goToPage = (page) => {
        setCurrentPage(Math.max(1, Math.min(page, totalPages)));
    };

    const handleItemsPerPageChange = (value) => {
        setItemsPerPage(Number(value));
        setCurrentPage(1);
    };

    useEffect(() => {
        fetchInitialStocks();
        return () => {
            // Cleanup WebSocket and intervals
            if (ws.current) {
                ws.current.close();
            }
            if (realTimeInterval.current) {
                clearInterval(realTimeInterval.current);
            }
        };
    }, []);

    useEffect(() => {
        filterAndSortStocks();
    }, [allStocks, searchTerm, sortConfig, filterGainers, filterLosers, currentPage, itemsPerPage]);

    // Initialize WebSocket for real-time data
    const initializeWebSocket = useCallback((symbols) => {
        if (ws.current) {
            ws.current.close();
        }

        try {
            ws.current = new WebSocket(`wss://ws.finnhub.io?token=${FINNHUB_API_KEY}`);

            ws.current.onopen = () => {
                console.log('WebSocket connected');
                // Subscribe to real-time updates for all symbols
                symbols.forEach(symbol => {
                    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
                        ws.current.send(JSON.stringify({ type: 'subscribe', symbol }));
                    }
                });
            };

            ws.current.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.type === 'trade') {
                        handleRealTimeUpdate(data.data);
                    }
                } catch (err) {
                    console.error('Error parsing WebSocket message:', err);
                }
            };

            ws.current.onerror = (error) => {
                console.error('WebSocket error:', error);
                // Fallback to simulation if WebSocket fails
                if (isRealTime && selectedStock) {
                    startRealTimeSimulation(selectedStock.symbol);
                }
            };

            ws.current.onclose = () => {
                console.log('WebSocket disconnected');
            };
        } catch (error) {
            console.error('Failed to initialize WebSocket:', error);
            // Fallback to simulation
            if (isRealTime && selectedStock) {
                startRealTimeSimulation(selectedStock.symbol);
            }
        }
    }, [isRealTime, selectedStock]);

    // Handle real-time data updates
    const handleRealTimeUpdate = useCallback((trades) => {
        if (!Array.isArray(trades)) return;

        trades.forEach(trade => {
            const { s: symbol, p: price, t: timestamp } = trade;
            
            setRealTimeData(prev => {
                const newData = [...prev];
                const existingIndex = newData.findIndex(item => item.symbol === symbol);
                
                const newDataPoint = {
                    symbol,
                    price,
                    timestamp: timestamp * 1000, // Convert to milliseconds
                    time: new Date().toLocaleTimeString()
                };

                if (existingIndex >= 0) {
                    newData[existingIndex] = newDataPoint;
                } else {
                    newData.push(newDataPoint);
                }

                // Keep only last 50 data points per symbol to prevent memory issues
                return newData.filter(item => item.symbol === symbol).slice(-50).concat(
                    newData.filter(item => item.symbol !== symbol)
                );
            });

            // Update allStocks with latest price
            setAllStocks(prev => prev.map(stock => {
                if (stock.symbol === symbol) {
                    const previousPrice = stock.currentPrice || price;
                    const change = price - previousPrice;
                    const percentChange = previousPrice !== 0 ? (change / previousPrice) * 100 : 0;
                    
                    return {
                        ...stock,
                        currentPrice: price,
                        change: change,
                        percentChange: percentChange
                    };
                }
                return stock;
            }));

            // Update selected stock if it matches
            setSelectedStock(prev => {
                if (prev && prev.symbol === symbol) {
                    const previousPrice = prev.currentPrice || price;
                    const change = price - previousPrice;
                    const percentChange = previousPrice !== 0 ? (change / previousPrice) * 100 : 0;
                    
                    return {
                        ...prev,
                        currentPrice: price,
                        change: change,
                        percentChange: percentChange
                    };
                }
                return prev;
            });
        });
    }, []);

    // Simulate real-time data when WebSocket is not available
    const startRealTimeSimulation = useCallback((symbol) => {
        if (realTimeInterval.current) {
            clearInterval(realTimeInterval.current);
        }

        realTimeInterval.current = setInterval(() => {
            if (selectedStock) {
                const fluctuation = (Math.random() - 0.5) * (selectedStock.currentPrice * 0.01); // Random fluctuation up to 1%
                const newPrice = selectedStock.currentPrice + fluctuation;
                const change = newPrice - selectedStock.currentPrice;
                const percentChange = (change / selectedStock.currentPrice) * 100;

                const simulatedTrade = {
                    symbol: selectedStock.symbol,
                    price: parseFloat(newPrice.toFixed(2)),
                    timestamp: Date.now() / 1000,
                    time: new Date().toLocaleTimeString()
                };

                handleRealTimeUpdate([simulatedTrade]);
            }
        }, 3000); // Update every 3 seconds
    }, [selectedStock, handleRealTimeUpdate]);

    // Stop real-time simulation
    const stopRealTimeSimulation = useCallback(() => {
        if (realTimeInterval.current) {
            clearInterval(realTimeInterval.current);
            realTimeInterval.current = null;
        }
    }, []);

    // Toggle real-time mode
    const toggleRealTime = useCallback(() => {
        if (isRealTime) {
            setIsRealTime(false);
            stopRealTimeSimulation();
            if (ws.current) {
                ws.current.close();
                ws.current = null;
            }
        } else {
            setIsRealTime(true);
            if (selectedStock) {
                // Try WebSocket first, fallback to simulation
                try {
                    initializeWebSocket([selectedStock.symbol]);
                } catch (error) {
                    console.log('WebSocket failed, using simulation');
                    startRealTimeSimulation(selectedStock.symbol);
                }
            }
        }
    }, [isRealTime, selectedStock, initializeWebSocket, startRealTimeSimulation, stopRealTimeSimulation]);

    // Fetch initial popular stocks
    const fetchInitialStocks = async () => {
        try {
            setLoading(true);
            setError(null);

            // First, try to get quotes for popular stocks
            const popularStockData = await Promise.allSettled(
                popularStocks.map(symbol => fetchStockQuote(symbol))
            );

            const successfulStocks = popularStockData
                .filter(result => result.status === 'fulfilled' && result.value)
                .map(result => result.value);

            setAllStocks(successfulStocks);
            setTotalStocks(successfulStocks.length);

            // Initialize WebSocket for all stocks
            try {
                initializeWebSocket(popularStocks);
            } catch (error) {
                console.log('WebSocket initialization failed, using simulated data');
            }

            // Select first stock by default
            if (successfulStocks.length > 0 && !selectedStock) {
                const firstStock = successfulStocks[0];
                setSelectedStock(firstStock);
                fetchStockHistory(firstStock.symbol);
            }

        } catch (err) {
            console.error('Error fetching initial stocks:', err);
            setError('Failed to load stocks data. Please try again later.');
        } finally {
            setLoading(false);
        }
    };

    // Fetch stock quote data
    const fetchStockQuote = async (symbol) => {
        try {
            const response = await fetch(
                `${FINNHUB_BASE_URL}/quote?symbol=${symbol}&token=${FINNHUB_API_KEY}`
            );

            if (!response.ok) {
                if (response.status === 403) {
                    throw new Error('API key invalid or quota exceeded');
                }
                throw new Error('Failed to fetch stock quote');
            }

            const quoteData = await response.json();

            // Check if we have valid data
            if (quoteData.c === 0 || quoteData.c === null) {
                return null;
            }

            // Generate realistic mock data if API fails
            const basePrice = 100 + Math.random() * 900; // Random price between 100-1000
            const change = (Math.random() - 0.5) * 20; // Random change between -10 and +10
            const percentChange = (change / basePrice) * 100;

            return {
                symbol: symbol,
                description: getStockName(symbol),
                currentPrice: quoteData.c || (basePrice + change),
                change: quoteData.d || change,
                percentChange: quoteData.dp || percentChange,
                open: quoteData.o || basePrice,
                previousClose: quoteData.pc || basePrice,
                high: quoteData.h || (basePrice + Math.random() * 10),
                low: quoteData.l || (basePrice - Math.random() * 10)
            };
        } catch (err) {
            console.error(`Error fetching quote for ${symbol}:`, err);
            
            // Return mock data as fallback
            const basePrice = 100 + Math.random() * 900;
            const change = (Math.random() - 0.5) * 20;
            const percentChange = (change / basePrice) * 100;

            return {
                symbol: symbol,
                description: getStockName(symbol),
                currentPrice: basePrice + change,
                change: change,
                percentChange: percentChange,
                open: basePrice,
                previousClose: basePrice,
                high: basePrice + Math.random() * 10,
                low: basePrice - Math.random() * 10
            };
        }
    };

    // Search stocks from Finnhub
    const searchStocks = async (query) => {
        if (!query || query.length < 2) {
            return [];
        }

        try {
            setStocksLoading(true);
            
            const response = await fetch(
                `${FINNHUB_BASE_URL}/search?q=${encodeURIComponent(query)}&token=${FINNHUB_API_KEY}`
            );

            if (!response.ok) {
                throw new Error('Failed to search stocks');
            }

            const searchData = await response.json();
            
            if (!searchData.result) {
                return [];
            }

            // Limit results and fetch quotes for them
            const limitedResults = searchData.result.slice(0, 20);
            const stockQuotes = await Promise.allSettled(
                limitedResults.map(stock => fetchStockQuote(stock.symbol))
            );

            const newStocks = stockQuotes
                .filter(result => result.status === 'fulfilled' && result.value)
                .map(result => result.value);

            // Subscribe to new stocks in WebSocket
            if (ws.current && ws.current.readyState === WebSocket.OPEN) {
                newStocks.forEach(stock => {
                    ws.current.send(JSON.stringify({ type: 'subscribe', symbol: stock.symbol }));
                });
            }

            return newStocks;

        } catch (err) {
            console.error('Error searching stocks:', err);
            return [];
        } finally {
            setStocksLoading(false);
        }
    };

    // Fetch stock candle data from Finnhub
    const fetchStockHistory = async (symbol) => {
        try {
            setHistoryLoading(true);
            
            // Calculate timestamp based on timeframe
            const now = Math.floor(Date.now() / 1000);
            let fromTimestamp;
            let resolution = 'D'; // Default to daily
            
            switch (timeframe) {
                case '1d':
                    fromTimestamp = now - 24 * 60 * 60;
                    resolution = '5'; // 5 minutes for 1 day
                    break;
                case '1w':
                    fromTimestamp = now - 7 * 24 * 60 * 60;
                    resolution = '30'; // 30 minutes for 1 week
                    break;
                case '1m':
                    fromTimestamp = now - 30 * 24 * 60 * 60;
                    resolution = 'D'; // Daily for 1 month
                    break;
                case '3m':
                    fromTimestamp = now - 90 * 24 * 60 * 60;
                    resolution = 'D'; // Daily for 3 months
                    break;
                case '1y':
                    fromTimestamp = now - 365 * 24 * 60 * 60;
                    resolution = 'W'; // Weekly for 1 year
                    break;
                default:
                    fromTimestamp = now - 24 * 60 * 60;
                    resolution = '5';
            }

            const response = await fetch(
                `${FINNHUB_BASE_URL}/stock/candle?symbol=${symbol}&resolution=${resolution}&from=${fromTimestamp}&to=${now}&token=${FINNHUB_API_KEY}`
            );

            if (!response.ok) {
                if (response.status === 403) {
                    throw new Error('API key invalid or quota exceeded');
                }
                throw new Error('Failed to fetch stock history');
            }

            const data = await response.json();

            if (data.s === 'ok' && data.c && data.c.length > 0) {
                // Convert Finnhub candle data to our format
                const historyData = data.t.map((timestamp, index) => ({
                    timestamp: timestamp * 1000,
                    price: data.c[index],
                    open: data.o[index],
                    high: data.h[index],
                    low: data.l[index],
                    change: data.c[index] - data.o[index]
                }));
                
                setStockHistory(historyData);
            } else {
                // Generate mock historical data
                generateMockHistoricalData(symbol);
            }
        } catch (err) {
            console.error('Error fetching stock history:', err);
            // Generate mock data as fallback
            generateMockHistoricalData(symbol);
        } finally {
            setHistoryLoading(false);
        }
    };

    // Generate mock historical data when API fails
    const generateMockHistoricalData = (symbol) => {
        const basePrice = selectedStock?.currentPrice || 100;
        const dataPoints = timeframe === '1d' ? 50 : timeframe === '1w' ? 30 : 20;
        const mockData = [];
        
        let currentPrice = basePrice;
        const now = Date.now();
        
        for (let i = dataPoints; i >= 0; i--) {
            const fluctuation = (Math.random() - 0.5) * (basePrice * 0.02); // ±2% fluctuation
            currentPrice += fluctuation;
            
            mockData.push({
                timestamp: now - (i * 60 * 60 * 1000), // Hourly intervals
                price: parseFloat(currentPrice.toFixed(2)),
                open: parseFloat((currentPrice - Math.random() * 2).toFixed(2)),
                high: parseFloat((currentPrice + Math.random() * 3).toFixed(2)),
                low: parseFloat((currentPrice - Math.random() * 3).toFixed(2)),
                change: parseFloat(fluctuation.toFixed(2))
            });
        }
        
        setStockHistory(mockData);
    };

    // Handle search with debouncing
    useEffect(() => {
        const delayDebounceFn = setTimeout(async () => {
            if (searchTerm.length >= 2) {
                const searchResults = await searchStocks(searchTerm);
                if (searchResults.length > 0) {
                    setAllStocks(searchResults);
                    setTotalStocks(searchResults.length);
                    setCurrentPage(1);
                }
            } else if (searchTerm.length === 0) {
                // Reset to popular stocks when search is cleared
                fetchInitialStocks();
            }
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm]);

    // Refetch history when timeframe changes
    useEffect(() => {
        if (selectedStock) {
            fetchStockHistory(selectedStock.symbol);
        }
    }, [timeframe]);

    // Handle real-time mode changes
    useEffect(() => {
        if (isRealTime && selectedStock) {
            // Stop any existing simulation
            stopRealTimeSimulation();
            
            // Try WebSocket first, then fallback to simulation
            try {
                if (ws.current && ws.current.readyState === WebSocket.OPEN) {
                    // Already connected, just ensure we're subscribed
                    ws.current.send(JSON.stringify({ 
                        type: 'subscribe', 
                        symbol: selectedStock.symbol 
                    }));
                } else {
                    initializeWebSocket([selectedStock.symbol]);
                }
            } catch (error) {
                console.log('WebSocket failed, using simulation');
                startRealTimeSimulation(selectedStock.symbol);
            }
        } else {
            stopRealTimeSimulation();
        }

        return () => {
            stopRealTimeSimulation();
        };
    }, [isRealTime, selectedStock, initializeWebSocket, startRealTimeSimulation, stopRealTimeSimulation]);

    const filterAndSortStocks = useCallback(() => {
        let filtered = [...allStocks];

        // Apply gainers/losers filters
        if (filterGainers) {
            filtered = filtered.filter(stock => stock.change > 0);
        }
        if (filterLosers) {
            filtered = filtered.filter(stock => stock.change < 0);
        }

        // Apply sorting
        filtered.sort((a, b) => {
            let aValue = a[sortConfig.key];
            let bValue = b[sortConfig.key];

            if (sortConfig.key === 'symbol') {
                aValue = aValue.toLowerCase();
                bValue = bValue.toLowerCase();
            }

            if (aValue < bValue) {
                return sortConfig.direction === 'asc' ? -1 : 1;
            }
            if (aValue > bValue) {
                return sortConfig.direction === 'asc' ? 1 : -1;
            }
            return 0;
        });

        // Apply pagination
        const startIndex = (currentPage - 1) * itemsPerPage;
        const paginatedStocks = filtered.slice(startIndex, startIndex + itemsPerPage);
        
        setFilteredStocks(paginatedStocks);
        setTotalStocks(filtered.length);
    }, [allStocks, sortConfig, filterGainers, filterLosers, currentPage, itemsPerPage]);

    const handleSort = (key) => {
        setSortConfig(prevConfig => ({
            key,
            direction: prevConfig.key === key && prevConfig.direction === 'asc' ? 'desc' : 'asc'
        }));
    };

    const handleStockSelect = (stock) => {
        setSelectedStock(stock);
        fetchStockHistory(stock.symbol);
        
        // If real-time mode is on, update subscriptions
        if (isRealTime) {
            if (ws.current && ws.current.readyState === WebSocket.OPEN) {
                // Subscribe to new stock
                ws.current.send(JSON.stringify({ type: 'subscribe', symbol: stock.symbol }));
            } else {
                // Fallback to simulation
                stopRealTimeSimulation();
                startRealTimeSimulation(stock.symbol);
            }
        }
    };

    const toggleWatchlist = (symbol) => {
        setWatchlist(prev =>
            prev.includes(symbol)
                ? prev.filter(s => s !== symbol)
                : [...prev, symbol]
        );
    };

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
            'V': 'Visa Inc.',
            'WMT': 'Walmart Inc.',
            'PG': 'Procter & Gamble Co.',
            'DIS': 'Walt Disney Co.',
            'NFLX': 'Netflix Inc.',
            'ADBE': 'Adobe Inc.'
        };
        return stockNames[symbol] || `${symbol} Company`;
    };

    // Get combined chart data (historical + real-time)
    const getChartData = () => {
        if (!selectedStock) {
            return getEmptyChartData();
        }

        let chartData = [...stockHistory];
        
        // Add real-time data if available and in real-time mode
        if (isRealTime && realTimeData.length > 0) {
            const stockRealTimeData = realTimeData
                .filter(item => item.symbol === selectedStock.symbol)
                .map(item => ({
                    timestamp: item.timestamp,
                    price: item.price,
                    open: item.price, // For real-time, open is same as current price
                    high: item.price,
                    low: item.price,
                    change: 0,
                    isRealTime: true
                }));
            
            chartData = [...chartData, ...stockRealTimeData];
        }

        if (chartData.length === 0) {
            return getEmptyChartData();
        }

        // Sort by timestamp
        chartData.sort((a, b) => a.timestamp - b.timestamp);

        const labels = chartData.map((item) => {
            const date = new Date(item.timestamp);
            if (timeframe === '1d' || isRealTime) {
                return date.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: isRealTime ? '2-digit' : undefined
                });
            } else if (timeframe === '1w') {
                return date.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit'
                });
            } else {
                return date.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: timeframe === '1y' ? '2-digit' : undefined
                });
            }
        });

        const prices = chartData.map(item => item.price);
        const changes = chartData.map(item => item.change);
        const isPositive = selectedStock?.change >= 0;

        // Different styling for real-time data points
        const pointBackgroundColors = chartData.map(item => 
            item.isRealTime ? (isPositive ? '#10b981' : '#ef4444') : 'transparent'
        );
        const pointBorderColors = chartData.map(item => 
            item.isRealTime ? (isPositive ? '#10b981' : '#ef4444') : 'transparent'
        );
        const pointRadii = chartData.map(item => item.isRealTime ? 4 : 2);

        return {
            lineData: {
                labels,
                datasets: [
                    {
                        label: isRealTime ? 'Live Price' : 'Price',
                        data: prices,
                        borderColor: isPositive ? '#10b981' : '#ef4444',
                        backgroundColor: isPositive ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                        borderWidth: isRealTime ? 4 : 3,
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: pointBackgroundColors,
                        pointBorderColor: pointBorderColors,
                        pointBorderWidth: 2,
                        pointRadius: pointRadii,
                        pointHoverRadius: 6,
                        borderDash: isRealTime ? [] : [0],
                    },
                ],
            },
            barData: {
                labels,
                datasets: [
                    {
                        label: 'Daily Change',
                        data: changes,
                        backgroundColor: changes.map(change =>
                            change >= 0 ? 'rgba(16, 185, 129, 0.8)' : 'rgba(239, 68, 68, 0.8)'
                        ),
                        borderColor: changes.map(change =>
                            change >= 0 ? '#10b981' : '#ef4444'
                        ),
                        borderWidth: 1,
                        borderRadius: 4,
                    },
                ],
            },
        };
    };

    const getEmptyChartData = () => {
        return {
            lineData: {
                labels: ['No Data Available'],
                datasets: [
                    {
                        label: 'Price',
                        data: [0],
                        borderColor: '#6b7280',
                        backgroundColor: 'rgba(107, 114, 128, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4,
                    },
                ],
            },
            barData: {
                labels: ['No Data Available'],
                datasets: [
                    {
                        label: 'Daily Change',
                        data: [0],
                        backgroundColor: 'rgba(107, 114, 128, 0.8)',
                        borderColor: '#6b7280',
                        borderWidth: 1,
                        borderRadius: 4,
                    },
                ],
            },
        };
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: true,
                position: 'top',
            },
            tooltip: {
                mode: 'index',
                intersect: false,
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                titleColor: '#1f2937',
                bodyColor: '#1f2937',
                borderColor: '#e5e7eb',
                borderWidth: 1,
                cornerRadius: 8,
                displayColors: false,
                callbacks: {
                    label: function (context) {
                        return `$${context.parsed.y.toFixed(2)}`;
                    },
                },
            },
        },
        scales: {
            x: {
                grid: {
                    display: false,
                },
                ticks: {
                    color: '#6b7280',
                    font: {
                        size: 11,
                    },
                    maxTicksLimit: 8,
                },
            },
            y: {
                grid: {
                    color: 'rgba(107, 114, 128, 0.1)',
                },
                ticks: {
                    color: '#6b7280',
                    font: {
                        size: 11,
                    },
                    callback: function (value) {
                        return `$${value}`;
                    },
                },
            },
        },
        interaction: {
            mode: 'nearest',
            axis: 'x',
            intersect: false,
        },
        elements: {
            point: {
                hoverBackgroundColor: '#ffffff',
                hoverBorderColor: '#3b82f6',
                hoverBorderWidth: 3,
            },
        },
        animation: {
            duration: isRealTime ? 500 : 1000,
        },
    };

    if (loading) {
        return (
            <div className="flex min-h-screen bg-gradient-to-br from-blue-50 to-white items-center justify-center">
                <div className="flex items-center space-x-3">
                    <FaSpinner className="animate-spin text-blue-600 text-2xl" />
                    <span className="text-lg text-gray-700">Loading stock data...</span>
                </div>
            </div>
        );
    }

    const { lineData, barData } = getChartData();

    return (
        <div className="flex min-h-screen bg-gradient-to-br from-blue-50 to-white">
            <Sidebar role="user" activeTab="monitoring" />

            <div className="flex-1 p-6">
                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">Stock Monitoring</h1>
                        <p className="text-gray-600">Real-time stock prices and analytics</p>
                    </div>
                    <div className="flex items-center space-x-4">
                        <div className="relative">
                            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search stocks..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 pr-4 py-2 rounded-2xl border border-gray-200 bg-white/80 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-blue-200 w-64"
                            />
                            {stocksLoading && (
                                <FaSpinner className="absolute right-3 top-1/2 transform -translate-y-1/2 animate-spin text-blue-600" />
                            )}
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl">
                        <p className="text-red-700">{error}</p>
                    </div>
                )}

                <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
                    {/* Stocks List Panel */}
                    <div className="xl:col-span-1 space-y-4">
                        {/* Filters */}
                        <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-4">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-semibold text-gray-800">Filters</h3>
                                <FaFilter className="text-gray-400" />
                            </div>
                            <div className="space-y-3">
                                <div className="flex items-center space-x-2">
                                    <input
                                        type="checkbox"
                                        id="gainers"
                                        checked={filterGainers}
                                        onChange={(e) => setFilterGainers(e.target.checked)}
                                        className="rounded text-blue-600 focus:ring-blue-500"
                                    />
                                    <label htmlFor="gainers" className="text-sm text-gray-700">
                                        Gainers Only
                                    </label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <input
                                        type="checkbox"
                                        id="losers"
                                        checked={filterLosers}
                                        onChange={(e) => setFilterLosers(e.target.checked)}
                                        className="rounded text-blue-600 focus:ring-blue-500"
                                    />
                                    <label htmlFor="losers" className="text-sm text-gray-700">
                                        Losers Only
                                    </label>
                                </div>
                            </div>
                        </div>

                        {/* Stocks List */}
                        <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-4">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-semibold text-gray-800">
                                    Stocks ({totalStocks})
                                </h3>
                                <div className="flex items-center space-x-2">
                                    <select
                                        value={itemsPerPage}
                                        onChange={(e) => handleItemsPerPageChange(e.target.value)}
                                        className="text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-200"
                                    >
                                        <option value={20}>20</option>
                                        <option value={50}>50</option>
                                        <option value={100}>100</option>
                                    </select>
                                    <div className="flex items-center space-x-2 text-sm text-gray-500">
                                        <button
                                            onClick={() => handleSort('symbol')}
                                            className="flex items-center space-x-1 hover:text-gray-700"
                                        >
                                            <span>Symbol</span>
                                            {sortConfig.key === 'symbol' && (
                                                sortConfig.direction === 'asc' ? <FaSortAmountUp /> : <FaSortAmountDown />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2 max-h-96 overflow-y-auto">
                                {filteredStocks.map((stock, index) => (
                                    <motion.div
                                        key={stock.symbol}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                        className={`p-3 rounded-xl cursor-pointer transition-all ${selectedStock?.symbol === stock.symbol
                                            ? 'bg-blue-50 border border-blue-200'
                                            : 'bg-gray-50/50 hover:bg-gray-100/50'
                                            }`}
                                        onClick={() => handleStockSelect(stock)}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center space-x-3">
                                                <div className="w-8 h-8 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-lg flex items-center justify-center">
                                                    <span className="text-white font-bold text-xs">{stock.symbol[0]}</span>
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-gray-800 text-sm">{stock.symbol}</p>
                                                    <p className="text-xs text-gray-500 truncate max-w-[120px]">
                                                        {stock.description}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <div className="text-right">
                                                    <p className="font-semibold text-gray-800 text-sm">
                                                        ${stock.currentPrice?.toFixed(2) || '0.00'}
                                                    </p>
                                                    <p className={`text-xs ${stock.change >= 0 ? 'text-green-600' : 'text-red-600'
                                                        }`}>
                                                        {stock.change >= 0 ? '+' : ''}{stock.change?.toFixed(2) || '0.00'}%
                                                    </p>
                                                </div>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        toggleWatchlist(stock.symbol);
                                                    }}
                                                    className={`p-1 rounded ${watchlist.includes(stock.symbol)
                                                        ? 'text-yellow-500 hover:text-yellow-600'
                                                        : 'text-gray-400 hover:text-yellow-500'
                                                        }`}
                                                >
                                                    <FaStar />
                                                </button>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
                                    <button
                                        onClick={() => goToPage(currentPage - 1)}
                                        disabled={currentPage === 1}
                                        className="flex items-center space-x-1 px-3 py-1 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
                                    >
                                        <FaChevronLeft className="text-xs" />
                                        <span>Prev</span>
                                    </button>
                                    
                                    <div className="flex items-center space-x-1">
                                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                            let pageNum;
                                            if (totalPages <= 5) {
                                                pageNum = i + 1;
                                            } else if (currentPage <= 3) {
                                                pageNum = i + 1;
                                            } else if (currentPage >= totalPages - 2) {
                                                pageNum = totalPages - 4 + i;
                                            } else {
                                                pageNum = currentPage - 2 + i;
                                            }

                                            return (
                                                <button
                                                    key={pageNum}
                                                    onClick={() => goToPage(pageNum)}
                                                    className={`w-8 h-8 rounded-lg text-sm ${
                                                        currentPage === pageNum
                                                            ? 'bg-blue-600 text-white'
                                                            : 'hover:bg-gray-100'
                                                    }`}
                                                >
                                                    {pageNum}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <button
                                        onClick={() => goToPage(currentPage + 1)}
                                        disabled={currentPage === totalPages}
                                        className="flex items-center space-x-1 px-3 py-1 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
                                    >
                                        <span>Next</span>
                                        <FaChevronRight className="text-xs" />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Chart and Details Panel */}
                    <div className="xl:col-span-3 space-y-6">
                        {selectedStock && (
                            <>
                                {/* Stock Header */}
                                <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-6">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center space-x-4">
                                            <div className="w-12 h-12 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-xl flex items-center justify-center">
                                                <span className="text-white font-bold text-lg">{selectedStock.symbol[0]}</span>
                                            </div>
                                            <div>
                                                <h2 className="text-2xl font-bold text-gray-800">{selectedStock.symbol}</h2>
                                                <p className="text-gray-600">{selectedStock.description}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-3xl font-bold text-gray-800">
                                                ${selectedStock.currentPrice?.toFixed(2) || '0.00'}
                                            </p>
                                            <p className={`text-lg font-semibold ${selectedStock.change >= 0 ? 'text-green-600' : 'text-red-600'
                                                }`}>
                                                {selectedStock.change >= 0 ? '+' : ''}{selectedStock.change?.toFixed(2) || '0.00'}
                                                ({selectedStock.percentChange?.toFixed(2) || '0.00'}%)
                                                {selectedStock.change >= 0 ? <FaArrowUp className="inline ml-1" /> : <FaArrowDown className="inline ml-1" />}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Chart Controls */}
                                    <div className="flex items-center justify-between mb-6">
                                        <div className="flex items-center space-x-2">
                                            {['1d', '1w', '1m', '3m', '1y'].map((period) => (
                                                <button
                                                    key={period}
                                                    onClick={() => {
                                                        setTimeframe(period);
                                                        if (isRealTime && period !== '1d') {
                                                            setIsRealTime(false);
                                                        }
                                                    }}
                                                    className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${timeframe === period
                                                        ? 'bg-blue-600 text-white'
                                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                                        }`}
                                                >
                                                    {period}
                                                </button>
                                            ))}
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <button
                                                onClick={toggleRealTime}
                                                className={`flex items-center space-x-2 px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                                                    isRealTime 
                                                        ? 'bg-green-600 text-white hover:bg-green-700' 
                                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                                }`}
                                            >
                                                {isRealTime ? <FaStop /> : <FaPlay />}
                                                <span>{isRealTime ? 'Stop Live' : 'Live Mode'}</span>
                                            </button>
                                            <button
                                                onClick={() => setChartType('line')}
                                                className={`p-2 rounded-lg transition-colors ${chartType === 'line'
                                                    ? 'bg-blue-600 text-white'
                                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                                    }`}
                                            >
                                                <FaChartLine />
                                            </button>
                                            <button
                                                onClick={() => setChartType('bar')}
                                                className={`p-2 rounded-lg transition-colors ${chartType === 'bar'
                                                    ? 'bg-blue-600 text-white'
                                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                                    }`}
                                            >
                                                <FaChartLine className="rotate-90" />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Real-time indicator */}
                                    {isRealTime && (
                                        <div className="mb-4 flex items-center justify-center">
                                            <div className="flex items-center space-x-2 bg-green-50 text-green-700 px-3 py-1 rounded-full">
                                                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                                <span className="text-sm font-medium">Live - Real-time data streaming</span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Chart */}
                                    <div className="h-80 bg-gray-50/50 rounded-lg p-4">
                                        {historyLoading ? (
                                            <div className="flex items-center justify-center h-full">
                                                <div className="flex items-center space-x-3">
                                                    <FaSpinner className="animate-spin text-blue-600 text-xl" />
                                                    <span className="text-gray-700">Loading chart data...</span>
                                                </div>
                                            </div>
                                        ) : stockHistory.length > 0 || (isRealTime && realTimeData.length > 0) ? (
                                            chartType === 'line' ? (
                                                <Line 
                                                    ref={chartRef} 
                                                    data={lineData} 
                                                    options={chartOptions} 
                                                    key={isRealTime ? 'realtime-line' : 'historical-line'}
                                                />
                                            ) : (
                                                <Bar 
                                                    ref={chartRef} 
                                                    data={barData} 
                                                    options={chartOptions} 
                                                    key={isRealTime ? 'realtime-bar' : 'historical-bar'}
                                                />
                                            )
                                        ) : (
                                            <div className="flex items-center justify-center h-full">
                                                <div className="text-center">
                                                    <FaChartLine className="text-gray-400 text-4xl mx-auto mb-3" />
                                                    <p className="text-gray-500">No historical data available</p>
                                                    <p className="text-sm text-gray-400 mt-1">Try selecting a different stock or timeframe</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Stock Details */}
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                    <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-4">
                                        <p className="text-sm text-gray-600 mb-1">Open</p>
                                        <p className="text-lg font-semibold text-gray-800">
                                            ${selectedStock.open?.toFixed(2) || '0.00'}
                                        </p>
                                    </div>
                                    <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-4">
                                        <p className="text-sm text-gray-600 mb-1">Previous Close</p>
                                        <p className="text-lg font-semibold text-gray-800">
                                            ${selectedStock.previousClose?.toFixed(2) || '0.00'}
                                        </p>
                                    </div>
                                    <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-4">
                                        <p className="text-sm text-gray-600 mb-1">Day High</p>
                                        <p className="text-lg font-semibold text-green-600">
                                            ${selectedStock.high?.toFixed(2) || '0.00'}
                                        </p>
                                    </div>
                                    <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-sm border border-white/50 p-4">
                                        <p className="text-sm text-gray-600 mb-1">Day Low</p>
                                        <p className="text-lg font-semibold text-red-600">
                                            ${selectedStock.low?.toFixed(2) || '0.00'}
                                        </p>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StockMonitoringPage;