import React, { useState } from 'react';
import { useAuctionSimulation } from './hooks/useAuctionSimulation';
import { AuctionList } from './components/AuctionList';
import { AuctionDetail } from './components/AuctionDetail';
import { UserDashboard } from './components/UserDashboard';
import { ArtistProfile } from './components/ArtistProfile';
import { Gavel, LogOut, User as UserIcon, Wallet, Plus, LayoutDashboard, Search, Clock } from 'lucide-react';
import { formatDistanceToNowStrict } from 'date-fns';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AuthModal } from './components/AuthModal';

function AppContent() {
  const { auctions, artists, selectedAuctionId, setSelectedAuctionId, placeBid, placeAutoBid, addComment } = useAuctionSimulation();
  const { user, openAuthModal, logout, addFunds } = useAuth();
  const [currentView, setCurrentView] = useState<'home' | 'dashboard' | 'artist'>('home');
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);

  const selectedAuction = auctions.find(a => a.id === selectedAuctionId);
  const selectedArtist = artists.find(a => a.id === selectedArtistId);
  const [searchQuery, setSearchQuery] = useState('');

  const handleNavigateHome = () => {
    setSelectedAuctionId(null);
    setSelectedArtistId(null);
    setCurrentView('home');
  };

  const handleSelectArtist = (artistId: string) => {
    setSelectedAuctionId(null);
    setSelectedArtistId(artistId);
    setCurrentView('artist');
  };

  const lockedFunds = user ? auctions.reduce((sum, auction) => {
    if (auction.status !== 'ended' && auction.bids.length > 0 && auction.bids[0].bidderId === user.id) {
      return sum + auction.bids[0].amount;
    }
    return sum;
  }, 0) : 0;

  const availableBalance = user ? user.balance - lockedFunds : 0;

  const now = Date.now();

  const liveAuctions = auctions.filter(a => a.status === 'live');
  const endingSoon = auctions.filter(a => a.status !== 'ended' && a.endTime - now <= 5 * 60 * 1000 && a.endTime - now > 0);
  const trending = [...auctions].sort((a, b) => (b.bids.length - a.bids.length) || (b.currentPrice - a.currentPrice)).slice(0, 8);
  const recentlyEnded = auctions.filter(a => a.status === 'ended').sort((a, b) => b.endTime - a.endTime).slice(0, 8);
  const featuredArtists = artists.slice(0, 6);
  const yourInterest = user ? auctions.filter(a => user.watchlist.includes(a.id)) : [];
  const upcoming = auctions.filter(a => (a as any).startTime && (a as any).startTime > now).sort((a: any, b: any) => a.startTime - b.startTime);

  function formatCountdown(endTime: number) {
    const diff = Math.max(0, endTime - Date.now());
    const minutes = Math.floor(diff / 60000).toString().padStart(2, '0');
    const seconds = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 selection:bg-blue-200">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
          <div 
            className="flex items-center gap-2 cursor-pointer flex-shrink-0"
            onClick={handleNavigateHome}
          >
            <div className="bg-blue-600 p-2 rounded-lg">
              <Gavel className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight text-gray-900">BidMaster</span>
          </div>

          <div className="flex-1 px-4">
            <form onSubmit={(e) => e.preventDefault()} className="max-w-xl mx-auto">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search auctions, artists..."
                  className="w-full pl-10 pr-4 py-2 rounded-full border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                />
              </div>
            </form>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-sm font-medium text-gray-500 mr-4">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              Live Simulation Active
            </div>
            
            {user ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 bg-green-50 px-3 py-1.5 rounded-full border border-green-100">
                  <Wallet className="w-4 h-4 text-green-600" />
                  <div className="flex flex-col items-end mr-1">
                    <span className="text-sm font-bold text-green-700 leading-none">Avail: ${availableBalance.toLocaleString()}</span>
                    {lockedFunds > 0 && <span className="text-[10px] text-green-600 leading-none mt-0.5">Locked: ${lockedFunds.toLocaleString()}</span>}
                  </div>
                  <button 
                    onClick={() => addFunds(1000)}
                    className="p-1 hover:bg-green-200 rounded-full transition-colors text-green-700"
                    title="Add $1,000"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button 
                  onClick={() => {
                    setSelectedAuctionId(null);
                    setCurrentView('dashboard');
                  }}
                  className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 transition-colors px-3 py-1.5 rounded-full"
                >
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.username} className="w-6 h-6 rounded-full bg-blue-100" />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-blue-200 text-blue-700 flex items-center justify-center text-xs font-bold">
                      {user.username.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="text-sm font-semibold text-gray-700">{user.username}</span>
                </button>
                <button onClick={logout} className="text-gray-500 hover:text-red-600 transition-colors" title="Logout">
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button 
                onClick={openAuthModal} 
                className="flex items-center gap-2 px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                <UserIcon className="w-4 h-4" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {selectedAuction ? (
          <AuctionDetail 
            auction={selectedAuction} 
            availableBalance={availableBalance}
            onBack={handleNavigateHome}
            onBid={(amount) => placeBid(selectedAuction.id, amount)}
            onAutoBid={(maxAmount) => placeAutoBid(selectedAuction.id, maxAmount)}
            onComment={(text) => addComment(selectedAuction.id, text)}
            onSelectArtist={handleSelectArtist}
          />
        ) : currentView === 'artist' && selectedArtist ? (
          <ArtistProfile
            artist={selectedArtist}
            auctions={auctions}
            user={user}
            onSelectAuction={setSelectedAuctionId}
            onBack={handleNavigateHome}
          />
        ) : currentView === 'dashboard' && user ? (
          <UserDashboard 
            user={user} 
            auctions={auctions} 
            availableBalance={availableBalance}
            lockedFunds={lockedFunds}
            onSelectAuction={setSelectedAuctionId} 
            onBack={handleNavigateHome}
          />
        ) : (
          <div className="space-y-12">
            {user && auctions.some(a => a.status !== 'ended' && a.bids.some(b => b.bidderId === user.id)) && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <Gavel className="w-6 h-6 text-blue-600" />
                  My Active Bids
                <div className="space-y-12">
                  {/* Hero */}
                  <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
                    <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm p-6 flex flex-col justify-between">
                      <div>
                        <div className="inline-flex items-center gap-3 mb-4">
                          <span className="px-3 py-1 rounded-full bg-red-600 text-white text-xs font-semibold">LIVE NOW</span>
                          <span className="text-sm text-gray-500">Featured Auction</span>
                        </div>
                        {liveAuctions.length > 0 ? (
                          (() => {
                            const a = [...liveAuctions].sort((x, y) => y.currentPrice - x.currentPrice)[0];
                            return (
                              <div className="flex gap-6">
                                <img src={a.imageUrl} alt={a.title} className="w-1/2 h-64 object-cover rounded-lg shadow-sm" />
                                <div className="flex-1">
                                  <h2 className="text-2xl font-bold mb-2">{a.title}</h2>
                                  <p className="text-sm text-gray-500 mb-4">{a.artist} • {a.year}</p>
                                  <p className="text-gray-700 mb-6 line-clamp-3">{a.description}</p>
                                  <div className="flex items-center gap-4">
                                    <div className="text-3xl font-extrabold">${a.currentPrice.toLocaleString()}</div>
                                    <div className="text-sm text-gray-500 flex items-center gap-2"><Clock className="w-4 h-4 text-red-500" /> <span className="font-mono text-xl text-red-600">{formatCountdown(a.endTime)}</span></div>
                                  </div>
                                </div>
                              </div>
                            );
                          })()
                        ) : (
                          <div className="text-gray-500">No live auctions right now.</div>
                        )}
                      </div>
                      {liveAuctions[0] && (
                        <div className="mt-6">
                          <button onClick={() => setSelectedAuctionId(liveAuctions[0].id)} className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold">Join Auction</button>
                        </div>
                      )}
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm p-4">
                      <h3 className="text-lg font-semibold mb-3">Hot Now</h3>
                      <div className="space-y-3">
                        {[...liveAuctions].sort((a,b)=>b.currentPrice-a.currentPrice).slice(0,4).map(a=> (
                          <div key={a.id} className="flex items-center gap-3">
                            <img src={a.imageUrl} alt={a.title} className="w-16 h-12 object-cover rounded-md" />
                            <div className="flex-1">
                              <div className="font-semibold text-sm">{a.title}</div>
                              <div className="text-xs text-gray-500">{a.artist} • ${a.currentPrice.toLocaleString()}</div>
                            </div>
                            <div className="text-xs text-red-600 font-mono">{formatCountdown(a.endTime)}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* Live Auctions */}
                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-2xl font-bold">Live Auctions</h2>
                      <p className="text-sm text-gray-500">Sorted by ending soon & price</p>
                    </div>
                    <AuctionList auctions={[...liveAuctions].sort((a,b)=> (a.endTime - now) - (b.endTime - now) || b.currentPrice - a.currentPrice)} onSelect={setSelectedAuctionId} user={user} />
                  </section>

                  {/* Ending Soon */}
                  {endingSoon.length > 0 && (
                    <section>
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-2xl font-bold text-red-600">Ending Soon</h2>
                        <p className="text-sm text-gray-500">Auctions ending in under 5 minutes</p>
                      </div>
                      <AuctionList auctions={[...endingSoon].sort((a,b)=> a.endTime - b.endTime)} onSelect={setSelectedAuctionId} user={user} />
                    </section>
                  )}

                  {/* Upcoming */}
                  {upcoming.length > 0 && (
                    <section>
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-2xl font-bold">Upcoming Auctions</h2>
                        <p className="text-sm text-gray-500">Set reminders for auctions starting soon</p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {upcoming.map(a => (
                          <div key={a.id} className="bg-white rounded-xl p-4 shadow-sm">
                            <img src={a.imageUrl} alt={a.title} className="w-full h-36 object-cover rounded-md mb-3" />
                            <div className="font-semibold">{a.title}</div>
                            <div className="text-sm text-gray-500">Starts in {formatDistanceToNowStrict((a as any).startTime)}</div>
                            <div className="mt-3"><button className="px-3 py-2 bg-gray-900 text-white rounded-md text-sm">Remind me</button></div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Featured Artists */}
                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-2xl font-bold">Featured Artists</h2>
                      <p className="text-sm text-gray-500">Discover notable artists</p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
                      {featuredArtists.map(art => (
                        <div key={art.id} className="bg-white rounded-xl p-3 flex flex-col items-center text-center">
                          <img src={art.avatarUrl} alt={art.name} className="w-16 h-16 rounded-full mb-2" />
                          <div className="font-semibold text-sm">{art.name}</div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Trending Artworks */}
                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-2xl font-bold">Trending Artworks</h2>
                      <p className="text-sm text-gray-500">Most bids and activity</p>
                    </div>
                    <AuctionList auctions={trending} onSelect={setSelectedAuctionId} user={user} />
                  </section>

                  {/* Your Interest */}
                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-2xl font-bold">Your Interest</h2>
                      <p className="text-sm text-gray-500">Saved & watched items</p>
                    </div>
                    {user ? (
                      yourInterest.length ? (
                        <AuctionList auctions={yourInterest} onSelect={setSelectedAuctionId} user={user} />
                      ) : (
                        <div className="text-gray-500">You have no saved items yet.</div>
                      )
                    ) : (
                      <div className="text-gray-500">Sign in to see personalized picks.</div>
                    )}
                  </section>

                  {/* Recently Ended */}
                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-2xl font-bold">Recently Ended</h2>
                      <p className="text-sm text-gray-500">See final sale prices</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {recentlyEnded.map(a => (
                        <div key={a.id} className="bg-white rounded-xl p-4 shadow-sm">
                          <img src={a.imageUrl} alt={a.title} className="w-full h-36 object-cover rounded-md mb-3" />
                          <div className="font-semibold">{a.title}</div>
                          <div className="text-sm text-gray-500">Final: ${a.currentPrice.toLocaleString()}</div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Discover Auctions</h1>
              <p className="text-gray-500 mb-8">Join live auctions and compete in real-time.</p>
              
              <AuctionList 
                auctions={auctions} 
                onSelect={setSelectedAuctionId}
                user={user}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
      <AuthModal />
    </AuthProvider>
  );
}
