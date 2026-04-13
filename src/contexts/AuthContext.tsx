import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { toast } from 'sonner';
import * as api from '../services/api';

interface AuthContextType {
  user: User | null;
  login: (email: string) => Promise<void>;
  register: (username: string, email: string) => Promise<void>;
  logout: () => void;
  addFunds: (amount: number) => Promise<void>;
  deductFunds: (amount: number) => Promise<void>;
  toggleWatchlist: (auctionId: string) => Promise<void>;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('auction_current_user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error("Failed to parse stored user", e);
      }
    }
  }, []);

  const login = async (email: string) => {
    try {
      const user = await api.login(email);
      setUser(user);
      localStorage.setItem('auction_current_user', JSON.stringify(user));
      toast.success(`Welcome back, ${user.username}!`);
      closeAuthModal();
    } catch (e: any) {
      throw new Error(e?.message || 'Login failed');
    }
  };

  const register = async (username: string, email: string) => {
    try {
      const user = await api.register(username, email);
      setUser(user);
      localStorage.setItem('auction_current_user', JSON.stringify(user));
      toast.success(`Account created! Welcome, ${username}!`);
      closeAuthModal();
    } catch (e: any) {
      throw new Error(e?.message || 'Registration failed');
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('auction_current_user');
    toast.info('Logged out successfully.');
  };

  const updateUserInStorage = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem('auction_current_user', JSON.stringify(updatedUser));
  };

  const addFunds = async (amount: number) => {
    if (!user) return;
    try {
      const updated = await api.addFunds(user.id, amount);
      updateUserInStorage(updated);
      toast.success(`Added $${amount.toLocaleString()} to your wallet.`);
    } catch (e: any) {
      throw new Error(e?.message || 'Failed to add funds');
    }
  };

  const deductFunds = async (amount: number) => {
    if (!user) return;
    try {
      const updated = await api.deductFunds(user.id, amount);
      updateUserInStorage(updated);
    } catch (e: any) {
      throw new Error(e?.message || 'Failed to deduct funds');
    }
  };

  const toggleWatchlist = async (auctionId: string) => {
    if (!user) {
      openAuthModal();
      return;
    }
    try {
      const updated = await api.toggleWatchlist(user.id, auctionId);
      updateUserInStorage(updated);
      const isWatched = updated.watchlist?.includes(auctionId);
      if (isWatched) toast.success('Added to watchlist'); else toast.info('Removed from watchlist');
    } catch (e: any) {
      throw new Error(e?.message || 'Failed to update watchlist');
    }
  };

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);

  return (
    <AuthContext.Provider value={{ user, login, register, logout, addFunds, deductFunds, toggleWatchlist, isAuthModalOpen, openAuthModal, closeAuthModal }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}