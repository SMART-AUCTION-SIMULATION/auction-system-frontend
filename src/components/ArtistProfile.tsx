import React from 'react';
import { Artist, Auction, User } from '../types';
import { AuctionList } from './AuctionList';
import { ArrowLeft, Palette } from 'lucide-react';

interface ArtistProfileProps {
  artist: Artist;
  auctions: Auction[];
  user?: User | null;
  onSelectAuction: (id: string) => void;
  onBack: () => void;
}

export function ArtistProfile({ artist, auctions, user, onSelectAuction, onBack }: ArtistProfileProps) {
  const artistAuctions = auctions.filter(a => a.artistId === artist.id);

  return (
    <div className="max-w-7xl mx-auto">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden mb-12">
        {artist.coverUrl && (
          <div className="h-64 w-full relative">
            <img 
              src={artist.coverUrl} 
              alt={`${artist.name} cover`} 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
          </div>
        )}
        
        <div className="px-8 pb-8 relative">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6 -mt-16 sm:-mt-20 mb-6 relative z-10">
            <img 
              src={artist.avatarUrl} 
              alt={artist.name} 
              className="w-32 h-32 sm:w-40 sm:h-40 rounded-full border-4 border-white shadow-xl bg-white object-cover"
            />
            <div className="text-center sm:text-left pb-2">
              <h1 className="text-4xl font-bold text-gray-900 mb-2">{artist.name}</h1>
              <div className="flex items-center justify-center sm:justify-start gap-2 text-gray-600 font-medium">
                <Palette className="w-4 h-4" />
                <span>Featured Artist</span>
              </div>
            </div>
          </div>
          
          <div className="prose prose-gray max-w-3xl">
            <h3 className="text-xl font-bold text-gray-900 mb-3">About the Artist</h3>
            <p className="text-gray-600 leading-relaxed text-lg">{artist.bio}</p>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          Artworks by {artist.name}
        </h2>
        {artistAuctions.length > 0 ? (
          <AuctionList auctions={artistAuctions} onSelect={onSelectAuction} user={user} />
        ) : (
          <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 shadow-sm">
            <p className="text-gray-500">No artworks currently available from this artist.</p>
          </div>
        )}
      </div>
    </div>
  );
}
