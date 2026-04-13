import { Auction, User, Artist } from '../types';

const BASE = (import.meta as any).env?.VITE_API_BASE || '';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${BASE}${path}`;
  const opts = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  } as RequestInit;

  const res = await fetch(url, opts);
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(txt || res.statusText || `HTTP ${res.status}`);
  }

  // Some endpoints may return empty body
  const text = await res.text();
  return text ? JSON.parse(text) : ({} as T);
}

// Auth
export async function login(email: string): Promise<User> {
  return request<User>('/auth/login', { method: 'POST', body: JSON.stringify({ email }) });
}

export async function register(username: string, email: string): Promise<User> {
  return request<User>('/auth/register', { method: 'POST', body: JSON.stringify({ username, email }) });
}

export async function getCurrentUser(): Promise<User> {
  return request<User>('/auth/me');
}

// Users
export async function addFunds(userId: string, amount: number): Promise<User> {
  return request<User>(`/users/${encodeURIComponent(userId)}/funds`, { method: 'POST', body: JSON.stringify({ amount, op: 'add' }) });
}

export async function deductFunds(userId: string, amount: number): Promise<User> {
  return request<User>(`/users/${encodeURIComponent(userId)}/funds`, { method: 'POST', body: JSON.stringify({ amount, op: 'deduct' }) });
}

export async function toggleWatchlist(userId: string, auctionId: string): Promise<User> {
  return request<User>(`/users/${encodeURIComponent(userId)}/watchlist`, { method: 'POST', body: JSON.stringify({ auctionId }) });
}

export async function getUser(userId: string): Promise<User> {
  return request<User>(`/users/${encodeURIComponent(userId)}`);
}

// Artists
export async function getArtists(): Promise<Artist[]> {
  return request<Artist[]>('/artists');
}

export async function getArtist(artistId: string): Promise<Artist> {
  return request<Artist>(`/artists/${encodeURIComponent(artistId)}`);
}

// Auctions
export async function getAuctions(): Promise<Auction[]> {
  return request<Auction[]>('/auctions');
}

export async function getAuction(auctionId: string): Promise<Auction> {
  return request<Auction>(`/auctions/${encodeURIComponent(auctionId)}`);
}

export async function placeBid(auctionId: string, userId: string, amount: number): Promise<Auction> {
  return request<Auction>(`/auctions/${encodeURIComponent(auctionId)}/bids`, { method: 'POST', body: JSON.stringify({ userId, amount }) });
}

export async function placeAutoBid(auctionId: string, userId: string, maxAmount: number): Promise<Auction> {
  return request<Auction>(`/auctions/${encodeURIComponent(auctionId)}/autobids`, { method: 'POST', body: JSON.stringify({ userId, maxAmount }) });
}

export async function addComment(auctionId: string, userId: string, text: string): Promise<Auction> {
  return request<Auction>(`/auctions/${encodeURIComponent(auctionId)}/comments`, { method: 'POST', body: JSON.stringify({ userId, text }) });
}

export default {
  login,
  register,
  getCurrentUser,
  addFunds,
  deductFunds,
  toggleWatchlist,
  getUser,
  getArtists,
  getArtist,
  getAuctions,
  getAuction,
  placeBid,
  placeAutoBid,
  addComment,
};
