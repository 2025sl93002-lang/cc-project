import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Clock, TrendingUp, Search } from "lucide-react";
import { toast } from "sonner";

const Auctions = () => {
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchAuctions();
  }, []);

  const fetchAuctions = async () => {
    try {
      const response = await axios.get("/auctions?status=active");
      setAuctions(response.data);
    } catch (error) {
      toast.error("Failed to fetch auctions");
    } finally {
      setLoading(false);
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

  const filteredAuctions = auctions.filter((auction) =>
    auction.title.toLowerCase().includes(search.toLowerCase()) ||
    auction.description.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 to-purple-100">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 py-12" data-testid="auctions-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4" data-testid="auctions-heading">
            Live Auctions
          </h1>
          <p className="text-xl text-gray-600">Discover and bid on amazing items</p>
        </div>

        {/* Search */}
        <div className="mb-8 max-w-xl mx-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <Input
              type="text"
              placeholder="Search auctions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 py-6 text-lg"
              data-testid="search-input"
            />
          </div>
        </div>

        {/* Auctions Grid */}
        {filteredAuctions.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-xl text-gray-600">No auctions found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" data-testid="auctions-grid">
            {filteredAuctions.map((auction) => (
              <Link to={`/auction/${auction.id}`} key={auction.id} data-testid={`auction-card-${auction.id}`}>
                <Card className="auction-card overflow-hidden hover:shadow-2xl transition-all duration-300 bg-white">
                  <div className="aspect-video overflow-hidden">
                    <img
                      src={auction.image_url}
                      alt={auction.title}
                      className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                      data-testid="auction-image"
                    />
                  </div>
                  <CardContent className="p-6 space-y-4">
                    <h3 className="text-2xl font-bold text-gray-900 line-clamp-1" data-testid="auction-title">
                      {auction.title}
                    </h3>
                    <p className="text-gray-600 line-clamp-2" data-testid="auction-description">
                      {auction.description}
                    </p>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">Current Bid</p>
                        <p className="text-2xl font-bold text-indigo-600" data-testid="current-price">
                          ${auction.current_price.toFixed(2)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500 flex items-center justify-end">
                          <Clock className="h-4 w-4 mr-1" />
                          Time Left
                        </p>
                        <p className="text-lg font-semibold text-gray-900 countdown-timer" data-testid="time-remaining">
                          {getTimeRemaining(auction.end_time)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t">
                      <span className="text-sm text-gray-500 flex items-center">
                        <TrendingUp className="h-4 w-4 mr-1" />
                        {auction.bid_count} bids
                      </span>
                      <Button className="bg-indigo-600 hover:bg-indigo-700" data-testid="view-auction-btn">
                        View Auction
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Auctions;