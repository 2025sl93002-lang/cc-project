import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Clock, TrendingUp, Heart } from "lucide-react";
import { toast } from "sonner";

const Watchlist = () => {
  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWatchlist();
  }, []);

  const fetchWatchlist = async () => {
    try {
      const response = await axios.get("/watchlist");
      setWatchlist(response.data);
    } catch (error) {
      toast.error("Failed to fetch watchlist");
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (auctionId) => {
    try {
      await axios.delete(`/watchlist/${auctionId}`);
      setWatchlist(watchlist.filter((item) => item.id !== auctionId));
      toast.success("Removed from watchlist");
    } catch (error) {
      toast.error("Failed to remove from watchlist");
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

    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 to-purple-100">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 py-12" data-testid="watchlist-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4" data-testid="watchlist-heading">
            My Watchlist
          </h1>
          <p className="text-xl text-gray-600">Keep track of your favorite auctions</p>
        </div>

        {watchlist.length === 0 ? (
          <div className="text-center py-12">
            <Heart className="h-24 w-24 text-gray-300 mx-auto mb-4" />
            <p className="text-xl text-gray-600 mb-6">Your watchlist is empty</p>
            <Link to="/auctions">
              <Button className="bg-indigo-600 hover:bg-indigo-700" data-testid="browse-auctions-btn">
                Browse Auctions
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" data-testid="watchlist-grid">
            {watchlist.map((auction) => (
              <Card key={auction.id} className="auction-card overflow-hidden hover:shadow-2xl transition-all duration-300 bg-white" data-testid={`watchlist-item-${auction.id}`}>
                <div className="aspect-video overflow-hidden relative">
                  <img
                    src={auction.image_url}
                    alt={auction.title}
                    className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                  />
                  <button
                    onClick={() => handleRemove(auction.id)}
                    className="absolute top-2 right-2 bg-white/90 p-2 rounded-full hover:bg-red-50 transition-colors"
                    data-testid={`remove-watchlist-btn-${auction.id}`}
                  >
                    <Heart className="h-5 w-5 text-red-500 fill-current" />
                  </button>
                </div>
                <CardContent className="p-6 space-y-4">
                  <h3 className="text-2xl font-bold text-gray-900 line-clamp-1">
                    {auction.title}
                  </h3>
                  <p className="text-gray-600 line-clamp-2">{auction.description}</p>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Current Bid</p>
                      <p className="text-2xl font-bold text-indigo-600">
                        ${auction.current_price.toFixed(2)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500 flex items-center justify-end">
                        <Clock className="h-4 w-4 mr-1" />
                        Time Left
                      </p>
                      <p className="text-lg font-semibold text-gray-900 countdown-timer">
                        {getTimeRemaining(auction.end_time)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="text-sm text-gray-500 flex items-center">
                      <TrendingUp className="h-4 w-4 mr-1" />
                      {auction.bid_count} bids
                    </span>
                    <Link to={`/auction/${auction.id}`}>
                      <Button className="bg-indigo-600 hover:bg-indigo-700" data-testid={`view-auction-btn-${auction.id}`}>
                        View Auction
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Watchlist;