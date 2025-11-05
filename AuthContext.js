import React, { createContext, useContext, useState } from 'react';
import { jwtDecode } from 'jwt-decode';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    // Initialize user state from token in localStorage
    const token = localStorage.getItem('authToken');
    if (token) {
      try {
        return jwtDecode(token);
      } catch (error) {
        console.error("Invalid token found in localStorage", error);
        localStorage.removeItem('authToken');
        return null;
      }
    }
    return null;
  });

  const isAuthenticated = !!user;

  const login = (token) => {
    localStorage.setItem('authToken', token);
    try {
      const decodedUser = jwtDecode(token);
      setUser(decodedUser);
    } catch (error) {
      console.error("Failed to decode token", error);
      setUser(null);
    }
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    setUser(null);
  };

  const value = {
    isAuthenticated,
    user,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook to use the auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};