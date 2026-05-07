import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaHome,
  FaUsers,
  FaUniversity,
  FaBook,
  FaGraduationCap,
  FaUserGraduate,
  FaChartBar,
  FaChartLine,
  FaHistory,
  FaCog,
  FaUser,
  FaSignOutAlt,
  FaUserCircle,
  FaBell,
  FaShieldAlt,
  FaDatabase,
  FaNetworkWired,
  FaUserCheck,
  FaUserPlus,
  FaChalkboardTeacher,
  FaBuilding,
  FaIdCard
} from 'react-icons/fa';
import { RiStockFill } from "react-icons/ri";


import { toast } from 'react-toastify';

const Sidebar = ({ role, activeTab, setActiveTab, sidebarOpen, setSidebarOpen }) => {
  // Admin menu for CollegeMatch360
  const adminMenu = [
    { id: 'overview', label: 'Overview', icon: <FaChartBar />, path: "/admin/dashboard" },
    { id: 'manage-users', label: 'Users', icon: <FaUsers />, path: "/admin/manage_users" },
    { id: 'stocks-data', label: 'Stocks', icon: <RiStockFill />, path: "/admin/stocks_data" },
  ];

  const userMenu = [
    { id: 'dashboard', label: 'Dashboard', icon: <FaChartBar />, path: "/user/dashboard" },
    { id: 'monitoring', label: 'Stock Monitoring', icon: <RiStockFill />, path: "/user/monitoring" },
    { id: 'alertSettings', label: 'Alert Settings', icon: <FaBell />, path: "/user/alert_settings" },
    { id: 'stockAnalysis', label: 'Stock Analysis', icon: <FaBell />, path: "/user/stock_analysis" },
    { id: 'profile', label: 'My Profile', icon: <FaUser />, path: "/user/profile" },
  ];

  // Determine which menu to use based on the user's role
  const getMenuItems = () => {
    switch (role) {
      case 'admin': return adminMenu;
      case 'user': return userMenu;
      default: return [];
    }
  };

  // Get the title based on the role
  const getRoleTitle = () => {
    switch (role) {
      case 'admin': return 'Administrator';
      case 'user': return 'user';
      default: return '';
    }
  };

  const menuItems = getMenuItems();
  const navigate = useNavigate();

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem("UserData");
    document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    toast.success('Logged out successfully');
    navigate("/");
  };

  // Handle navigation
  const handleNavigation = (itemId, path) => {
    if (setActiveTab) {
      setActiveTab(itemId); // Make sure setActiveTab is a function
    } else {
      console.error('setActiveTab function is not defined!');
    }
    navigate(path);
    // Close sidebar on mobile after selection
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  return (
    <div className={`w-64 bg-white border-r border-gray-200 text-gray-800 h-screen sticky top-0 flex flex-col shadow-lg transition-all duration-300 ${sidebarOpen ? 'ml-0' : '-ml-64'} md:ml-0`}>
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-500 rounded-xl flex items-center justify-center shadow-md">
            <RiStockFill className="text-white text-xl" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800">StockAlert Pro</h1>
            <p className="text-xs text-gray-500 font-medium">{getRoleTitle()} Portal</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 overflow-y-auto">
        <div className="space-y-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavigation(item.id, item.path)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${activeTab === item.id
                ? 'bg-green-50 text-green-700 border border-green-200 shadow-sm'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-800'
                }`}
            >
              <span className={`text-lg ${activeTab === item.id ? 'text-green-600' : 'text-gray-500'}`}>
                {item.icon}
              </span>
              <span className="font-medium text-sm">{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 space-y-2">


        {/* User Profile */}
        <div className="flex items-center space-x-3 p-3 rounded-lg bg-gray-50 border border-gray-200">
          <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-green-500 rounded-full flex items-center justify-center shadow-sm">
            <FaUserCircle className="text-white text-lg" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-800 truncate">
              {role === 'admin' ? 'Admin ' : 'User'}
            </p>
            <p className="text-xs text-gray-500 truncate">{getRoleTitle()}</p>
          </div>
        </div>

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center space-x-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200 border border-red-200"
        >
          <FaSignOutAlt className="text-lg" />
          <span className="font-medium text-sm">Logout</span>
        </button>

        {/* System Status */}
        {role === 'admin' && (
          <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-xs font-medium text-green-800">System Online</span>
            </div>
            <p className="text-xs text-green-600 mt-1">All systems operational</p>
          </div>
        )}
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default Sidebar;
