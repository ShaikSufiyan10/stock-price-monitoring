import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { FiMessageCircle, FiX, FiSun, FiMoon } from "react-icons/fi";
import axiosInstance from "./AuthenticationPages/axiosConfig";

const ChatBot = () => {
    const [chatInput, setChatInput] = useState("");
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [darkMode, setDarkMode] = useState(false);
    const chatEndRef = useRef(null);

    // Initialize dark mode from localStorage or system preference
    useEffect(() => {
        const isDark = localStorage.getItem('darkMode') === 'true' || 
                      window.matchMedia('(prefers-color-scheme: dark)').matches;
        setDarkMode(isDark);
    }, []);

    const handleSend = async () => {
        if (!chatInput.trim()) return;

        const userMessage = { from: "user", text: chatInput };
        setMessages((prev) => [...prev, userMessage]);
        setChatInput("");
        setLoading(true);

        try {
            const res = await axiosInstance.post(`/chat/`, {
                message: userMessage.text,
            });
            const botReply = res.data.response || "🤖 Sorry, I couldn't respond.";
            const botMessage = { from: "bot", text: botReply };
            setMessages((prev) => [...prev, botMessage]);
        } catch (error) {
            console.error("Chat error:", error);
            setMessages((prev) => [
                ...prev,
                {
                    from: "bot",
                    text: "❌ Unable to connect to the chatbot. Please try again later.",
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    const toggleDarkMode = () => {
        const newDarkMode = !darkMode;
        setDarkMode(newDarkMode);
        localStorage.setItem('darkMode', newDarkMode);
    };

    useEffect(() => {
        if (chatEndRef.current) {
            chatEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages]);

    // CSS Classes based on dark mode
    const containerBg = darkMode ? "bg-gray-900" : "bg-white";
    const headerBg = darkMode ? "bg-green-800" : "bg-green-700";
    const chatAreaBg = darkMode ? "bg-gray-800" : "bg-gray-50";
    const textColor = darkMode ? "text-white" : "text-gray-900";
    const inputBg = darkMode ? "bg-gray-700 text-white" : "bg-white text-gray-900";
    const borderColor = darkMode ? "border-green-600" : "border-green-700";
    const userMessageBg = darkMode ? "bg-green-600" : "bg-green-100";
    const botMessageBg = darkMode ? "bg-gray-700" : "bg-white";
    const userMessageText = darkMode ? "text-white" : "text-gray-900";
    const botMessageText = darkMode ? "text-white" : "text-gray-900";
    const placeholderColor = darkMode ? "placeholder-gray-400" : "placeholder-gray-500";
    const toggleButtonBg = darkMode ? "bg-gray-700 hover:bg-gray-600" : "bg-green-700 hover:bg-green-800";

    return (
        <div className="fixed bottom-4 right-4 z-50">
            {isOpen ? (
                <div className={`w-80 ${containerBg} shadow-lg rounded-lg flex flex-col border ${borderColor} transition-colors duration-300`}>
                    {/* Header */}
                    <div className={`flex justify-between items-center ${headerBg} text-white px-4 py-2 rounded-t-lg`}>
                        <div className="flex items-center space-x-2">
                            <h2 className="text-sm font-semibold">Farm2You AI-Assistant</h2>
                        </div>
                        <div className="flex items-center space-x-2">
                            {/* Dark Mode Toggle */}
                            <button
                                onClick={toggleDarkMode}
                                className={`p-1 rounded-full transition-colors duration-200 ${
                                    darkMode 
                                        ? "bg-yellow-400 text-gray-900 hover:bg-yellow-300" 
                                        : "bg-gray-600 text-yellow-400 hover:bg-gray-500"
                                }`}
                                title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
                            >
                                {darkMode ? <FiSun size={14} /> : <FiMoon size={14} />}
                            </button>
                            <button 
                                onClick={() => setIsOpen(false)}
                                className="hover:bg-green-600 p-1 rounded transition-colors"
                            >
                                <FiX size={18} />
                            </button>
                        </div>
                    </div>

                    {/* Chat Messages */}
                    <div className={`p-2 h-72 overflow-y-auto text-sm ${chatAreaBg} ${textColor} transition-colors duration-300`}>
                        {messages.length === 0 && (
                            <div className={`text-center py-8 ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
                                <FiMessageCircle size={24} className="mx-auto mb-2 opacity-50" />
                                <p className="text-xs">Hello! I'm your farming assistant. How can I help you today?</p>
                            </div>
                        )}
                        {messages.map((msg, idx) => (
                            <div
                                key={idx}
                                className={`my-1 px-3 py-2 rounded-lg max-w-[80%] transition-colors duration-200 ${
                                    msg.from === "user"
                                        ? `${userMessageBg} ${userMessageText} ml-auto text-right`
                                        : `${botMessageBg} ${botMessageText} text-left border ${
                                            darkMode ? "border-gray-600" : "border-gray-200"
                                        }`
                                }`}
                            >
                                {msg.text}
                            </div>
                        ))}
                        {loading && (
                            <div className={`italic ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
                                <div className="flex items-center space-x-2">
                                    <div className="flex space-x-1">
                                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
                                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
                                    </div>
                                    <span>AI is thinking...</span>
                                </div>
                            </div>
                        )}
                        <div ref={chatEndRef} />
                    </div>

                    {/* Input Area */}
                    <div className={`flex border-t ${darkMode ? "border-gray-700" : "border-gray-200"} transition-colors duration-300`}>
                        <input
                            type="text"
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleSend()}
                            placeholder="Type a message..."
                            className={`flex-1 p-2 text-sm focus:outline-none ${inputBg} ${placeholderColor} transition-colors duration-300`}
                            disabled={loading}
                        />
                        <button
                            onClick={handleSend}
                            disabled={loading || !chatInput.trim()}
                            className={`px-4 transition-colors duration-200 ${
                                loading || !chatInput.trim()
                                    ? "bg-green-400 cursor-not-allowed"
                                    : `${headerBg} hover:bg-green-600`
                            } text-white text-sm`}
                        >
                            Send
                        </button>
                    </div>
                </div>
            ) : (
                <button
                    className={`${toggleButtonBg} text-white p-3 rounded-full shadow-lg transition-all duration-300 hover:scale-110`}
                    onClick={() => setIsOpen(true)}
                    title="Chat with AI Assistant"
                >
                    <div className="relative">
                        <FiMessageCircle size={24} />
                        {messages.length > 0 && (
                            <span className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full h-5 w-5 flex items-center justify-center text-xs">
                                {messages.length}
                            </span>
                        )}
                    </div>
                </button>
            )}
        </div>
    );
};

export default ChatBot;