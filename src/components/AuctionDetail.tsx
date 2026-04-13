import React, { useState, useEffect, useRef } from 'react';
import { Auction } from '../types';
import { ArrowLeft, Clock, Trophy, AlertCircle, Gavel, MessageSquare, Send, Heart } from 'lucide-react';
import { cn } from '../lib/utils';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { speak } from '../lib/tts';
import { useAuth } from '../contexts/AuthContext';

interface AuctionDetailProps {
  auction: Auction;
  availableBalance: number;
  onBack: () => void;
  onBid: (amount: number) => void;
  onAutoBid: (maxAmount: number) => void;
  onComment: (text: string) => void;
  onSelectArtist?: (artistId: string) => void;
}

export function AuctionDetail({ auction, availableBalance, onBack, onBid, onAutoBid, onComment, onSelectArtist }: AuctionDetailProps) {
  const { user, openAuthModal, toggleWatchlist } = useAuth();
  const [bidAmount, setBidAmount] = useState<string>('');
  const [autoBidAmount, setAutoBidAmount] = useState<string>('');
  const [commentText, setCommentText] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAutoBidding, setIsAutoBidding] = useState(false);
  const prevPriceRef = useRef(auction.currentPrice);
  const prevBidsRef = useRef(auction.bids);
  const hasOutbidSpokenRef = useRef(false);

  const isWatched = user?.watchlist?.includes(auction.id);
  const isLeading = user && auction.bids.length > 0 && auction.bids[0].bidderId === user.id;
  const hasBidded = user && auction.bids.some(b => b.bidderId === user.id);
  
  // If the user is currently leading, the amount they already bid is not "locked" against a NEW bid on the same item.
  // It effectively counts towards their available balance for THIS specific auction.
  const lockedInThisAuction = isLeading ? auction.bids[0].amount : 0;
  const effectiveAvailableBalance = availableBalance + lockedInThisAuction;

  // Handle real-time feedback and TTS
  useEffect(() => {
    if (auction.currentPrice > prevPriceRef.current) {
      // Price increased
      const latestBid = auction.bids[0];
      
      // Check if we were outbid
      const prevTopBid = prevBidsRef.current[0];
      const isPrevTopBidMine = user && prevTopBid?.bidderId === user.id;
      const isLatestBidMine = user && latestBid?.bidderId === user.id;

      if (isPrevTopBidMine && !isLatestBidMine) {
        toast.error('You have been outbid!', {
          description: `${latestBid.bidderName} bid ${latestBid.amount.toLocaleString()}`,
          icon: <AlertCircle className="w-5 h-5 text-red-500" />
        });
        if (!hasOutbidSpokenRef.current) {
          speak('You have been outbid!');
          hasOutbidSpokenRef.current = true;
        }
      } else if (latestBid && !isLatestBidMine) {
        // Someone else bid
        toast.info('New bid placed', {
          description: `${latestBid.bidderName} bid ${latestBid.amount.toLocaleString()}`,
          position: 'bottom-right',
        });
        hasOutbidSpokenRef.current = false; // Reset outbid spoken flag when someone else bids again
      } else if (isLatestBidMine) {
        hasOutbidSpokenRef.current = false;
      }
    }

    prevPriceRef.current = auction.currentPrice;
    prevBidsRef.current = auction.bids;
  }, [auction.currentPrice, auction.bids, auction.status, user]);

  const prevStatusRef = useRef(auction.status);
  useEffect(() => {
    if (prevStatusRef.current !== 'ended' && auction.status === 'ended') {
      const isWinnerMine = user && auction.bids[0]?.bidderId === user.id;
      if (isWinnerMine) {
        toast.success('Congratulations! You won the auction!', {
          duration: 5000,
          icon: <Trophy className="w-5 h-5 text-yellow-500" />
        });
        speak('Congratulations! You won the auction!');
      } else {
        toast('Auction Ended', {
          description: `Winner: ${auction.winner || 'No one'}`,
        });
        speak('Auction ended.');
      }
    }
    prevStatusRef.current = auction.status;
  }, [auction.status, auction.bids, auction.winner, user]);

  const minBid = auction.currentPrice + 50;

  const handleBidSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (auction.status === 'ended') return;

    if (!user) {
      openAuthModal();
      return;
    }

    const amount = parseInt(bidAmount.replace(/,/g, ''), 10);
    
    if (isNaN(amount)) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (amount < minBid) {
      toast.error(`Bid must be at least $${minBid.toLocaleString()}`);
      return;
    }

    if (amount > effectiveAvailableBalance) {
      toast.error(`Insufficient funds. You need $${(amount - effectiveAvailableBalance).toLocaleString()} more in available balance.`);
      return;
    }

    (async () => {
      setIsSubmitting(true);
      try {
        await onBid(amount);
        setBidAmount('');
        toast.success('Bid placed successfully!');
        speak('Bid placed.');
      } catch (err: any) {
        toast.error(err.message || 'Failed to place bid');
      } finally {
        setIsSubmitting(false);
      }
    })();
  };

  const handleAutoBidSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }

    const amount = parseInt(autoBidAmount.replace(/,/g, ''), 10);
    
    if (isNaN(amount)) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (amount < minBid) {
      toast.error(`Max bid must be at least $${minBid.toLocaleString()}`);
      return;
    }

    if (amount > effectiveAvailableBalance) {
      toast.error(`Insufficient funds. You need $${(amount - effectiveAvailableBalance).toLocaleString()} more in available balance.`);
      return;
    }

    (async () => {
      setIsAutoBidding(true);
      try {
        await onAutoBid(amount);
        setAutoBidAmount('');
        toast.success(`Auto bid set to $${amount.toLocaleString()}`);
        speak('Auto bid set.');
      } catch (err: any) {
        toast.error(err.message || 'Failed to set auto bid');
      } finally {
        setIsAutoBidding(false);
      }
    })();
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    if (!commentText.trim()) return;

    (async () => {
      try {
        await onComment(commentText.trim());
        setCommentText('');
      } catch (err: any) {
        toast.error(err.message || 'Failed to post comment');
      }
    })();
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Auctions
      </button>

      <div className="bg-white rounded-3xl shadow-sm overflow-hidden flex flex-col lg:flex-row lg:items-start">
        {/* Image Section */}
        <div className="lg:w-3/5 relative bg-gray-50 flex items-center justify-center p-10">
          <div className="w-full max-w-3xl bg-white rounded-2xl overflow-hidden shadow-sm p-4">
            <img 
              src={auction.imageUrl} 
              alt={auction.title} 
              className="w-full h-[520px] object-contain rounded-md"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="absolute top-6 left-6">
            <StatusBadge status={auction.status} />
          </div>
        </div>

        {/* Details Section */}
        <div className="lg:w-2/5 p-6 md:p-10 flex flex-col gap-6 lg:sticky lg:top-24">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{auction.title}</h1>
              {(auction.artist || auction.year) && (
                <p className="text-lg text-gray-600 font-medium flex items-center gap-2">
                  {auction.artistId && onSelectArtist ? (
                    <button 
                      onClick={() => onSelectArtist(auction.artistId!)}
                      className="hover:text-blue-600 hover:underline transition-colors"
                    >
                      {auction.artist}
                    </button>
                  ) : (
                    <span>{auction.artist}</span>
                  )}
                  {auction.artist && auction.year ? <span>, </span> : ''}
                  <span>{auction.year}</span>
                </p>
              )}
            </div>
            <button
              onClick={async () => { try { await toggleWatchlist(auction.id); } catch (e: any) { toast.error(e?.message || 'Failed to update watchlist'); } }}
              className="p-3 rounded-full hover:bg-gray-100 transition-colors flex-shrink-0"
              title={isWatched ? "Remove from Watchlist" : "Add to Watchlist"}
            >
              <Heart className={cn("w-7 h-7 transition-colors", isWatched ? "fill-red-500 text-red-500" : "text-gray-400")} />
            </button>
          </div>
          
          <div className="prose prose-gray mb-8">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-2">About the Artwork</h3>
            <p className="text-gray-600 leading-relaxed">{auction.description}</p>
          </div>

          <div className="bg-gray-50 rounded-2xl p-6 mb-4 border border-gray-100">
            {user && auction.status !== 'ended' && hasBidded && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "mb-4 p-3 rounded-xl border flex items-center gap-3",
                  isLeading ? "bg-green-50 border-green-200 text-green-800" : "bg-red-50 border-red-200 text-red-800"
                )}
              >
                <div className={isLeading ? "bg-green-100 p-2 rounded-full" : "bg-red-100 p-2 rounded-full"}>
                  {isLeading ? <Trophy className="w-5 h-5 text-green-600" /> : <AlertCircle className="w-5 h-5 text-red-600" />}
                </div>
                <div>
                  <span className="font-bold block">{isLeading ? 'You are currently leading!' : 'You have been outbid!'}</span>
                  <span className={cn("text-sm mt-0.5 font-medium", isLeading ? "text-green-700" : "text-red-700")}>{isLeading ? `Your bid of $${auction.bids[0].amount.toLocaleString()} is the highest.` : 'Someone placed a higher bid. Place a new bid to win.'}</span>
                </div>
              </motion.div>
            )}

            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-medium text-gray-500 mb-1">Current Price</p>
                <motion.div key={auction.currentPrice} initial={{ scale: 1.03 }} animate={{ scale: 1 }} className="text-4xl md:text-5xl font-extrabold text-gray-900">
                  ${auction.currentPrice.toLocaleString()}
                </motion.div>
              </div>

              <div className="text-right">
                <p className="text-sm font-medium text-gray-500 mb-1">Time Remaining</p>
                <div className={cn("text-2xl font-bold font-mono flex items-center gap-2 justify-end", auction.status === 'ended' ? "text-gray-400" : auction.status === 'ending_soon' ? "text-red-600 animate-pulse" : "text-gray-900")}> 
                  <Clock className="w-5 h-5" />
                  <TimeRemaining endTime={auction.endTime} />
                </div>
              </div>
            </div>

            {auction.status !== 'ended' && (
              <div className="mt-2">
                <form onSubmit={handleBidSubmit} className="space-y-3">
                  <div className="flex flex-col md:flex-row md:items-center gap-3">
                    <div className="relative flex-1">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">$</span>
                      <input type="number" value={bidAmount} onChange={(e) => setBidAmount(e.target.value)} placeholder={`Min bid: ${minBid.toLocaleString()}`} className="w-full pl-8 pr-4 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-medium bg-white" disabled={isSubmitting} min={minBid} />
                    </div>
                    <button type={user ? "submit" : "button"} onClick={!user ? openAuthModal : undefined} disabled={isSubmitting || (user !== null && !bidAmount)} className="w-full md:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold rounded-2xl transition-colors">
                      {!user ? 'Sign in to Bid' : isSubmitting ? 'Placing...' : 'Place Bid'}
                    </button>
                  </div>
                </form>

                <form onSubmit={handleAutoBidSubmit} className="pt-4 border-t border-gray-200 mt-2">
                  <div className="flex flex-col gap-3">
                    <label className="text-sm font-medium text-gray-700 flex items-center justify-between">
                      <span>Set Maximum Auto Bid</span>
                      {user && auction.autoBids?.some(ab => ab.userId === user.id) && (
                        <span className="text-blue-600 text-xs bg-blue-50 px-2 py-1 rounded-full">Active: ${auction.autoBids.find(ab => ab.userId === user.id)?.maxAmount.toLocaleString()}</span>
                      )}
                    </label>
                    <div className="flex gap-3">
                      <div className="relative flex-1">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">$</span>
                        <input type="number" value={autoBidAmount} onChange={(e) => setAutoBidAmount(e.target.value)} placeholder={`Max amount (min ${minBid.toLocaleString()})`} className="w-full pl-8 pr-4 py-3 rounded-2xl border border-gray-200 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all font-medium bg-white" disabled={isAutoBidding} min={minBid} />
                      </div>
                      <button type={user ? "submit" : "button"} onClick={!user ? openAuthModal : undefined} disabled={isAutoBidding || (user !== null && !autoBidAmount)} className="px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold rounded-2xl transition-colors">{!user ? 'Sign In' : isAutoBidding ? 'Setting...' : 'Set Auto Bid'}</button>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">We'll automatically bid for you up to this amount to keep you in the lead.</p>
                  </div>
                </form>
              </div>
            )}

            {auction.status === 'ended' && (
              <div className={cn("mt-6 p-4 border rounded-xl flex items-center gap-3", isLeading ? "bg-yellow-50 border-yellow-200" : "bg-gray-50 border-gray-200")}>
                <Trophy className={cn("w-6 h-6", isLeading ? "text-yellow-600" : "text-gray-400")} />
                <div>
                  <p className={cn("text-sm font-medium", isLeading ? "text-yellow-800" : "text-gray-600")}>Auction Ended</p>
                  <p className={cn("font-bold", isLeading ? "text-yellow-900" : "text-gray-900")}>{isLeading ? 'You won this auction!' : `Winner: ${auction.winner || 'No bids'}`}</p>
                </div>
              </div>
            )}
          </div>

          {/* Bid History and Comments */}
          <div className="flex-1 flex flex-col min-h-0">
            {/* Bid History */}
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Gavel className="w-5 h-5 text-gray-400" />
                Bid History
              </h3>
              <div className="overflow-y-auto pr-2 space-y-3 h-48">
                <AnimatePresence initial={false}>
                  {auction.bids.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No bids yet. Be the first!</p>
                  ) : (
                    [...auction.bids].slice().reverse().map((bid) => {
                      const isMyBid = user && bid.bidderId === user.id;
                      return (
                        <motion.div
                          key={bid.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          className={cn(
                            "p-3 rounded-xl border flex items-center justify-between transition-all",
                            isMyBid ? "border-blue-200 shadow-sm" : "border-gray-100",
                          )}
                        >
                          <div className="flex items-center gap-3">
                            {isMyBid && user?.avatarUrl ? (
                              <div className="relative">
                                <img src={user.avatarUrl} alt={bid.bidderName} className="w-10 h-10 rounded-full bg-blue-100 border-2 border-blue-200" />
                                <div className="absolute -bottom-1 -right-1 bg-blue-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border border-white">YOU</div>
                              </div>
                            ) : (
                              <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold", isMyBid ? "bg-blue-100 text-blue-700 border-2 border-blue-200" : "bg-gray-100 text-gray-700 border border-gray-200")}>
                                {bid.bidderName.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <p className="font-bold text-gray-900">{isMyBid ? 'You' : bid.bidderName}</p>
                              <p className="text-xs text-gray-500 font-medium">{new Date(bid.timestamp).toLocaleTimeString()}</p>
                            </div>
                          </div>
                          <div className={cn("font-black text-lg", isMyBid ? "text-blue-700" : "text-gray-900", bid.id === auction.bids[0]?.id && "text-green-700")}>${bid.amount.toLocaleString()}</div>
                        </motion.div>
                      );
                    })
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Comments Section */}
            <div className="flex-1 flex flex-col min-h-0 border-t border-gray-100 pt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-gray-400" />
                Live Chat
              </h3>
              <div className="flex-1 overflow-y-auto pr-2 space-y-3 mb-4 h-40">
                <AnimatePresence initial={false}>
                  {auction.comments.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No comments yet. Start the conversation!</p>
                  ) : (
                    auction.comments.map((comment) => {
                      const isMyComment = user && comment.userId === user.id;
                      return (
                        <motion.div key={comment.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={cn("flex gap-3", isMyComment ? "flex-row-reverse" : "flex-row")}>
                          {isMyComment && user?.avatarUrl ? (
                            <img src={user.avatarUrl} alt={comment.username} className="w-8 h-8 rounded-full flex-shrink-0 bg-blue-100" />
                          ) : (
                            <div className={cn("w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-sm font-bold", isMyComment ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-700")}>
                              {comment.username.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className={cn("max-w-[80%] rounded-2xl px-4 py-2", isMyComment ? "bg-blue-600 text-white rounded-tr-sm" : "bg-gray-100 text-gray-900 rounded-tl-sm")}>
                            {!isMyComment && (<p className="text-xs font-semibold text-gray-500 mb-0.5">{comment.username}</p>)}
                            <p className="text-sm">{comment.text}</p>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </AnimatePresence>
              </div>

              {/* Comment Input */}
              <form onSubmit={handleCommentSubmit} className="flex gap-2">
                <input type="text" value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder={user ? "Type a message..." : "Sign in to chat"} disabled={!user || auction.status === 'ended'} className="flex-1 px-4 py-2 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all disabled:bg-gray-100 disabled:cursor-not-allowed" />
                <button type={user ? "submit" : "button"} onClick={!user ? openAuthModal : undefined} disabled={(!user && auction.status !== 'ended') ? false : (auction.status === 'ended' || !commentText.trim())} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold rounded-2xl transition-colors flex items-center justify-center">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: Auction['status'] }) {
  switch (status) {
    case 'live':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold bg-green-500 text-white shadow-sm">
          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
          Live Auction
        </span>
      );
    case 'ending_soon':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold bg-red-500 text-white shadow-sm">
          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
          Ending Soon
        </span>
      );
    case 'ended':
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold bg-gray-800 text-white shadow-sm">
          <Gavel className="w-3.5 h-3.5" />
          Auction Ended
        </span>
      );
  }
}

function TimeRemaining({ endTime }: { endTime: number }) {
  const [timeLeft, setTimeLeft] = React.useState('');

  React.useEffect(() => {
    const update = () => {
      const now = Date.now();
      if (now >= endTime) {
        setTimeLeft('00:00');
        return;
      }
      
      const diff = endTime - now;
      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      
      setTimeLeft(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [endTime]);

  return <span>{timeLeft}</span>;
}
