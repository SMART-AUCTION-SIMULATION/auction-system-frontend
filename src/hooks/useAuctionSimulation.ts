import React, { useState, useEffect, useCallback } from 'react';
import { Auction, Bid, Artist } from '../types';
import { useAuth } from '../contexts/AuthContext';
import * as api from '../services/api';

export function useAuctionSimulation() {
  const { user, deductFunds } = useAuth();
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [selectedAuctionId, setSelectedAuctionId] = useState<string | null>(null);
  const prevAuctionsRef = React.useRef<Auction[]>([]);

  // Detect newly ended auctions and deduct funds if user won
  useEffect(() => {
    if (!user) return;

    auctions.forEach(auction => {
      const prevAuction = prevAuctionsRef.current.find(a => a.id === auction.id);
      if (prevAuction && prevAuction.status !== 'ended' && auction.status === 'ended') {
        // Auction just ended
        if (auction.bids.length > 0 && auction.bids[0].bidderId === user.id) {
          // User won: deduct funds (async)
          (async () => {
            try {
              await deductFunds(auction.bids[0].amount);
            } catch (e) {
              console.error('Failed to deduct funds', e);
            }
          })();
        }
      }
    });

    prevAuctionsRef.current = auctions;
  }, [auctions, user, deductFunds]);

  // Poll server for auctions/artists periodically
  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const [aList, artistList] = await Promise.all([api.getAuctions(), api.getArtists()]);
        if (!mounted) return;
        setAuctions(aList);
        setArtists(artistList);
        prevAuctionsRef.current = aList;
      } catch (e) {
        console.error('Failed to load auctions/artists', e);
      }
    };

    load();
    const poll = setInterval(load, 3000);
    return () => { mounted = false; clearInterval(poll); };
  }, []);

  const placeBid = useCallback(async (auctionId: string, amount: number) => {
    if (!user) throw new Error('You must be logged in to place a bid.');

    try {
      const updated = await api.placeBid(auctionId, user.id, amount);
      setAuctions(prev => prev.map(a => a.id === updated.id ? updated : a));
    } catch (e: any) {
      throw new Error(e?.message || 'Failed to place bid');
    }
  }, [user]);

  const addComment = useCallback(async (auctionId: string, text: string) => {
    if (!user) throw new Error('You must be logged in to comment.');
    try {
      const updated = await api.addComment(auctionId, user.id, text);
      setAuctions(prev => prev.map(a => a.id === updated.id ? updated : a));
    } catch (e: any) {
      throw new Error(e?.message || 'Failed to add comment');
    }
  }, [user]);

  const placeAutoBid = useCallback(async (auctionId: string, maxAmount: number) => {
    if (!user) throw new Error('You must be logged in to place an auto bid.');
    try {
      const updated = await api.placeAutoBid(auctionId, user.id, maxAmount);
      setAuctions(prev => prev.map(a => a.id === updated.id ? updated : a));
    } catch (e: any) {
      throw new Error(e?.message || 'Failed to place auto bid');
    }
  }, [user]);

  return {
    auctions,
    artists,
    selectedAuctionId,
    setSelectedAuctionId,
    placeBid,
    placeAutoBid,
    addComment
  };
}
