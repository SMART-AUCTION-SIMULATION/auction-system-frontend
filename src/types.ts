export type AuctionStatus = 'live' | 'ending_soon' | 'ended';

export interface User {
  id: string;
  username: string;
  email: string;
  balance: number;
  watchlist: string[];
  avatarUrl?: string;
}

export interface Bid {
  id: string;
  amount: number;
  bidderId: string;
  bidderName: string;
  timestamp: number;
}

export interface Comment {
  id: string;
  userId: string;
  username: string;
  text: string;
  timestamp: number;
}

export interface AutoBid {
  userId: string;
  username: string;
  maxAmount: number;
}

export interface Artist {
  id: string;
  name: string;
  bio: string;
  avatarUrl: string;
  coverUrl?: string;
}

export interface Auction {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  artist?: string;
  artistId?: string;
  year?: string | number;
  startingPrice: number;
  currentPrice: number;
  endTime: number;
  status: AuctionStatus;
  bids: Bid[];
  comments: Comment[];
  autoBids?: AutoBid[];
  winner?: string;
}
