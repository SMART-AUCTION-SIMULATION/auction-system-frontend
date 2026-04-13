import React from 'react';
import { Auction, User } from '../types';
import { Clock, Gavel, Trophy, AlertCircle, Heart } from 'lucide-react';
import { cn } from '../lib/utils';
import { formatDistanceToNowStrict } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';

interface AuctionListProps {
  auctions: Auction[];
  onSelect: (id: string) => void;
  user?: User | null;
}

export function AuctionList({ auctions, onSelect, user }: AuctionListProps) {
  const { toggleWatchlist } = useAuth();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {auctions.map(auction => {
        const hasBidded = user && auction.bids.some(b => b.bidderId === user.id);
        const isLeading = user && auction.bids.length > 0 && auction.bids[0].bidderId === user.id;
        const isWatched = user?.watchlist?.includes(auction.id);

        return (
          <div 
            key={auction.id} 
            onClick={() => onSelect(auction.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter') onSelect(auction.id); }}
            aria-label={`Open auction ${auction.title}`}
            className={cn(
              "group relative bg-white rounded-2xl shadow-sm border overflow-hidden cursor-pointer hover:shadow-md transition-all duration-200 hover:-translate-y-1",
              hasBidded && auction.status !== 'ended' ? (isLeading ? "border-green-400 ring-1 ring-green-400" : "border-red-400 ring-1 ring-red-400") : "border-gray-100"
            )}
          >
            <div className="aspect-[4/3] w-full overflow-hidden relative">
              <img 
                src={auction.imageUrl} 
                alt={auction.title} 
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                referrerPolicy="no-referrer"
              />
              
              <button
                onClick={async (e) => {
                  e.stopPropagation();
                  try {
                    await toggleWatchlist(auction.id);
                  } catch (err: any) {
                    console.error(err);
                  }
                }}
                className="absolute top-3 left-3 p-2 rounded-full bg-white/80 backdrop-blur-sm hover:bg-white transition-colors shadow-sm"
                title={isWatched ? "Remove from Watchlist" : "Add to Watchlist"}
              >
                <Heart className={cn("w-4 h-4 transition-colors", isWatched ? "fill-red-500 text-red-500" : "text-gray-600")} />
              </button>

              <div className="absolute top-3 right-3 flex flex-col gap-2 items-end">
                <StatusBadge status={auction.status} />
                {hasBidded && auction.status !== 'ended' && (
                  <span className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-md bg-opacity-90 shadow-sm",
                    isLeading ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                  )}>
                    {isLeading ? <Trophy className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                    {isLeading ? 'Leading' : 'Outbid'}
                  </span>
                )}
              </div>
            </div>
            
            <div className="p-5">
            <h3 className="font-semibold text-lg text-gray-900 line-clamp-1 mb-1">
              {auction.title}
            </h3>
            {(auction.artist || auction.year) && (
              <p className="text-sm text-gray-500 line-clamp-1 mb-2">
                {auction.artist}{auction.artist && auction.year ? ', ' : ''}{auction.year}
              </p>
            )}
            
            <div className="flex items-end justify-between mt-4">
              <div>
                <p className="text-sm text-gray-500 mb-1">Current Bid</p>
                <p className="font-bold text-xl text-gray-900">
                  ${auction.currentPrice.toLocaleString()}
                </p>
              </div>
              
              <div className="text-right">
                {auction.status !== 'ended' ? (
                  <div className={cn(
                    "flex items-center gap-1 text-sm font-medium",
                    auction.status === 'ending_soon' ? "text-red-600" : "text-gray-600"
                  )}>
                    <Clock className="w-4 h-4" />
                    <TimeRemaining endTime={auction.endTime} />
                  </div>
                ) : (
                  <div className="text-sm font-medium text-gray-500">
                    Ended
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        );
      })}
    </div>
  );
}

function StatusBadge({ status }: { status: Auction['status'] }) {
  switch (status) {
    case 'live':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800 backdrop-blur-md bg-opacity-90">
          <span className="w-1.5 h-1.5 rounded-full bg-green-600 animate-pulse" />
          Live
        </span>
      );
    case 'ending_soon':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 backdrop-blur-md bg-opacity-90">
          <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
          Ending Soon
        </span>
      );
    case 'ended':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-800 backdrop-blur-md bg-opacity-90">
          <Gavel className="w-3 h-3" />
          Ended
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
        setTimeLeft('0s');
        return;
      }
      
      const diff = endTime - now;
      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      
      if (minutes > 0) {
        setTimeLeft(`${minutes}m ${seconds}s`);
      } else {
        setTimeLeft(`${seconds}s`);
      }
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [endTime]);

  return <span>{timeLeft}</span>;
}
