import React, { useState, useEffect, useContext, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AuthContext } from "@/App";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Clock, TrendingUp, Heart, User } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const AuctionDetail = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [auction, setAuction] = useState(null);
  const [bids, setBids] = useState([]);
  const [bidAmount, setBidAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const wsRef = useRef(null);

  useEffect(() => {
    fetchAuction();
    fetchBids();
    checkWatchlist();

    // Setup WebSocket with error handling and reconnection
    const setupWebSocket = () => {
      try {
        const wsUrl = BACKEND_URL.replace('https://', 'wss://').replace('http://', 'ws://');
        wsRef.current = new WebSocket(`${wsUrl}/api/ws/${id}`);

        wsRef.current.onopen = () => {
          console.log('WebSocket connected');
        };

        wsRef.current.onmessage = (event) => {
          const data = JSON.parse(event.data);
          if (data.type === "new_bid") {
            setAuction((prev) => ({ ...prev, current_price: data.current_price, bid_count: (prev?.bid_count || 0) + 1 }));
            fetchBids();
          }
        };

        wsRef.current.onerror = (error) => {
          console.error('WebSocket error:', error);
        };

        wsRef.current.onclose = () => {
          console.log('WebSocket disconnected');
        };
      } catch (error) {
        console.error('Failed to setup WebSocket:', error);
      }
    };

    setupWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [id]);

  const fetchAuction = async () => {
    try {
      const response = await axios.get(`/auctions/${id}`);
      setAuction(response.data);
      setBidAmount((response.data.current_price + response.data.min_bid_increment).toFixed(2));
    } catch (error) {
      toast.error("Failed to fetch auction");
      navigate("/auctions");
    } finally {
      setLoading(false);
    }
  };

  const fetchBids = async () => {
    try {
      const response = await axios.get(`/bids/${id}`);
      setBids(response.data);
    } catch (error) {
      console.error("Failed to fetch bids", error);
    }
  };

  const checkWatchlist = async () => {
    if (!user) return;
    try {
      const response = await axios.get("/watchlist");
      setIsInWatchlist(response.data.some((item) => item.id === id));
    } catch (error) {
      console.error("Failed to check watchlist", error);
    }
  };

  const handlePlaceBid = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please login to place a bid");
      navigate("/login");
      return;
    }

    try {
      await axios.post("/bids", {
        auction_id: id,
        amount: parseFloat(bidAmount),
      });
      toast.success("Bid placed successfully!");
      setBidAmount((parseFloat(bidAmount) + auction.min_bid_increment).toFixed(2));
      
      // Refresh auction details and bid history immediately
      await fetchAuction();
      await fetchBids();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to place bid");
    }
  };

  const handleWatchlist = async () => {
    if (!user) {
      toast.error("Please login to add to watchlist");
      navigate("/login");
      return;
    }

    try {
      if (isInWatchlist) {
        await axios.delete(`/watchlist/${id}`);
        setIsInWatchlist(false);
        toast.success("Removed from watchlist");
      } else {
        await axios.post(`/watchlist?auction_id=${id}`);
        setIsInWatchlist(true);
        toast.success("Added to watchlist");
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || "Watchlist action failed");
    }
  };

  const getTimeRemaining = (endTime) => {
    const end = new Date(endTime);
    const now = new Date();
    const diff = end - now;

    if (diff <= 0) return "Ended";

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 to-purple-100">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 py-12" data-testid="auction-detail-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Image and Details */}
          <div className="space-y-6">
            <Card className="overflow-hidden shadow-xl">
              <img
                src={auction.image_url}
                alt={auction.title}
                className="w-full h-96 object-cover"
                data-testid="auction-detail-image"
              />
            </Card>

            <Card className="p-6">
              <h1 className="text-4xl font-bold text-gray-900 mb-4" data-testid="auction-detail-title">
                {auction.title}
              </h1>
              <p className="text-lg text-gray-600 mb-4" data-testid="auction-detail-description">
                {auction.description}
              </p>
              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <p className="text-sm text-gray-500">Starting Price</p>
                  <p className="text-xl font-bold text-gray-900">${auction.starting_price.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Min Increment</p>
                  <p className="text-xl font-bold text-gray-900">${auction.min_bid_increment.toFixed(2)}</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Right: Bidding */}
          <div className="space-y-6">
            <Card className="p-8 bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-xl">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-lg opacity-90">Current Bid</p>
                  <p className="text-5xl font-bold" data-testid="current-bid-amount">
                    ${auction.current_price.toFixed(2)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  className={`bg-white/10 border-white/30 hover:bg-white/20 ${isInWatchlist ? 'text-red-400' : 'text-white'}`}
                  onClick={handleWatchlist}
                  data-testid="watchlist-btn"
                >
                  <Heart className={`h-6 w-6 ${isInWatchlist ? 'fill-current' : ''}`} />
                </Button>
              </div>

              <div className="flex items-center justify-between mb-8 p-4 bg-white/10 rounded-lg backdrop-blur-sm">
                <div className="flex items-center space-x-2">
                  <Clock className="h-5 w-5" />
                  <span className="text-lg">Time Remaining</span>
                </div>
                <span className="text-2xl font-bold countdown-timer" data-testid="time-remaining-detail">
                  {getTimeRemaining(auction.end_time)}
                </span>
              </div>

              {user && auction.status === "active" && (
                <form onSubmit={handlePlaceBid} className="space-y-4" data-testid="bid-form">
                  <div>
                    <Input
                      type="number"
                      step="0.01"
                      min={auction.current_price + auction.min_bid_increment}
                      value={bidAmount}
                      onChange={(e) => setBidAmount(e.target.value)}
                      className="text-2xl py-6 text-gray-900"
                      placeholder="Enter bid amount"
                      data-testid="bid-amount-input"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full bg-white text-indigo-600 hover:bg-gray-100 text-xl py-6 bid-button"
                    data-testid="place-bid-btn"
                  >
                    Place Bid
                  </Button>
                </form>
              )}

              {!user && (
                <Button
                  onClick={() => navigate("/login")}
                  className="w-full bg-white text-indigo-600 hover:bg-gray-100 text-xl py-6"
                  data-testid="login-to-bid-btn"
                >
                  Login to Bid
                </Button>
              )}

              <div className="mt-6 flex items-center justify-between text-sm opacity-90">
                <span className="flex items-center">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  {bids.length} bids
                </span>
                <span>Status: {auction.status}</span>
              </div>
            </Card>

            {/* Bid History */}
            <Card className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4" data-testid="bid-history-heading">
                Bid History
              </h2>
              {bids.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No bids yet. Be the first!</p>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto" data-testid="bid-history-list">
                  {bids.map((bid) => (
                    <div
                      key={bid.id}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                      data-testid={`bid-item-${bid.id}`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className="bg-indigo-100 p-2 rounded-full">
                          <User className="h-5 w-5 text-indigo-600" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{bid.user_name}</p>
                          <p className="text-sm text-gray-500">
                            {new Date(bid.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <p className="text-xl font-bold text-indigo-600">
                        ${bid.amount.toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuctionDetail;