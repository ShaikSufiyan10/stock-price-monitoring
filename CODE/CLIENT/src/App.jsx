import React from 'react'
import "./App.css"
import { Route, BrowserRouter, Routes } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import { AuthProvider } from './AuthenticationPages/AuthProvider'
import PrivateRoute from './AuthenticationPages/PrivateRoute'
import LandingPage from './LandingPage'
import AuthPage from './AuthenticationPages/AuthPage'
import Login from './AuthenticationPages/LoginPage'
import Register from './AuthenticationPages/RegisterPage'
import StockAdminDashboard from './ADMIN/AdminDashboard'
import ManageUsers from './ADMIN/ManageUsers'
import StocksAlertsManagement from './ADMIN/StocksAlertsManagement'
import UserDashboard from './USER/UserDashboard'
import StockMonitoringPage from './USER/StockMonitoringPage'
import AlertSettings from './USER/AlertSettings'
import StockAnalysis from './USER/StockAnalysis'
import Profile from './USER/Profile'





const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/loginpage" element={<Login />} />
          <Route path="/registerpage" element={<Register />} />

          <Route path="/admin/dashboard"
            element={
              <PrivateRoute>
                <StockAdminDashboard />
              </PrivateRoute>
            }
          />
          <Route path="/admin/manage_users"
            element={
              <PrivateRoute>
                <ManageUsers />
              </PrivateRoute>
            }
          />
          <Route path="/admin/stocks_data"
            element={
              <PrivateRoute>
                <StocksAlertsManagement />
              </PrivateRoute>
            }
          />
          <Route path="/user/dashboard"
            element={
              <PrivateRoute>
                <UserDashboard />
              </PrivateRoute>
            }
          />
          <Route path="/user/monitoring"
            element={
              <PrivateRoute>
                <StockMonitoringPage />
              </PrivateRoute>
            }
          />
          <Route path="/user/alert_settings"
            element={
              <PrivateRoute>
                <AlertSettings />
              </PrivateRoute>
            }
          />
          <Route path="/user/stock_analysis"
            element={
              <PrivateRoute>
                <StockAnalysis />
              </PrivateRoute>
            }
          />
          <Route path="/user/profile"
            element={
              <PrivateRoute>
                <Profile />
              </PrivateRoute>
            }
          />
        </Routes>
        <ToastContainer position="top-right" autoClose={3000} />

      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
