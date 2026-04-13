import React from 'react';
import { Auction, User } from '../types';
import { AuctionList } from './AuctionList';
import { Trophy, Gavel, History, ArrowLeft, Heart, Wallet, Plus, Lock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface UserDashboardProps {
  user: User;
  auctions: Auction[];
  availableBalance: number;
  lockedFunds: number;
  onSelectAuction: (id: string) => void;
  onBack: () => void;
}

export function UserDashboard({ user, auctions, availableBalance, lockedFunds, onSelectAuction, onBack }: UserDashboardProps) {
  const { addFunds } = useAuth();
  const activeAuctions = auctions.filter(a => a.status !== 'ended' && a.bids.some(b => b.bidderId === user.id));
  const wonAuctions = auctions.filter(a => a.status === 'ended' && a.bids.length > 0 && a.bids[0].bidderId === user.id);
  const lostAuctions = auctions.filter(a => a.status === 'ended' && a.bids.some(b => b.bidderId === user.id) && (a.bids.length === 0 || a.bids[0].bidderId !== user.id));
  const watchedAuctions = auctions.filter(a => user.watchlist?.includes(a.id));

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <h1 className="text-3xl font-bold text-gray-900">My Dashboard</h1>
          <p className="text-gray-500 mt-2">Track your bidding activity, winnings, and saved items.</p>
        </div>
      </div>

      <div className="space-y-12">
        {/* Wallet Summary */}
        <section>
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Wallet className="w-6 h-6 text-green-600" />
                Wallet Summary
              </h2>
              <button 
                onClick={() => addFunds(5000)}
                className="flex items-center gap-2 px-4 py-2 bg-green-100 hover:bg-green-200 text-green-800 font-semibold rounded-xl transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add $5,000
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                <p className="text-sm font-medium text-gray-500 mb-1">Total Balance</p>
                <p className="text-3xl font-bold text-gray-900">${user.balance.toLocaleString()}</p>
              </div>
              <div className="bg-blue-50 rounded-2xl p-6 border border-blue-100">
                <p className="text-sm font-medium text-blue-600 mb-1 flex items-center gap-1">
                  <Lock className="w-4 h-4" /> Locked in Active Bids
                </p>
                <p className="text-3xl font-bold text-blue-900">${lockedFunds.toLocaleString()}</p>
              </div>
              <div className="bg-green-50 rounded-2xl p-6 border border-green-100">
                <p className="text-sm font-medium text-green-600 mb-1">Available to Bid</p>
                <p className="text-3xl font-bold text-green-900">${availableBalance.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </section>
        {/* Watchlist */}
        <section>
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Heart className="w-6 h-6 text-red-500" />
            My Watchlist
          </h2>
          {watchedAuctions.length > 0 ? (
            <AuctionList auctions={watchedAuctions} onSelect={onSelectAuction} user={user} />
          ) : (
            <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 shadow-sm">
              <p className="text-gray-500">Your watchlist is empty. Save items to keep track of them!</p>
            </div>
          )}
        </section>

        {/* Active Bids */}
        <section>
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Gavel className="w-6 h-6 text-blue-600" />
            Active Bids
          </h2>
          {activeAuctions.length > 0 ? (
            <AuctionList auctions={activeAuctions} onSelect={onSelectAuction} user={user} />
          ) : (
            <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 shadow-sm">
              <p className="text-gray-500">You don't have any active bids right now.</p>
            </div>
          )}
        </section>

        {/* Won Auctions */}
        <section>
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Trophy className="w-6 h-6 text-yellow-500" />
            Auctions Won
          </h2>
          {wonAuctions.length > 0 ? (
            <AuctionList auctions={wonAuctions} onSelect={onSelectAuction} user={user} />
          ) : (
            <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 shadow-sm">
              <p className="text-gray-500">You haven't won any auctions yet. Keep bidding!</p>
            </div>
          )}
        </section>

        {/* Past Participations */}
        <section>
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <History className="w-6 h-6 text-gray-500" />
            Past Participations
          </h2>
          {lostAuctions.length > 0 ? (
            <AuctionList auctions={lostAuctions} onSelect={onSelectAuction} user={user} />
          ) : (
            <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 shadow-sm">
              <p className="text-gray-500">No past participations.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
