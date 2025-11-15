import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "@/App";
import axios from "axios";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Mail, TrendingUp, Calendar } from "lucide-react";
import { toast } from "sonner";

const Profile = () => {
  const { user } = useContext(AuthContext);
  const [userBids, setUserBids] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserBids();
  }, []);

  const fetchUserBids = async () => {
    try {
      const auctionsResponse = await axios.get("/auctions?status=");
      const allBidsPromises = auctionsResponse.data.map((auction) =>
        axios.get(`/bids/${auction.id}`).then((res) => ({
          auction,
          bids: res.data.filter((bid) => bid.user_id === user.id),
        }))
      );

      const results = await Promise.all(allBidsPromises);
      const userBidsData = results
        .filter((result) => result.bids.length > 0)
        .map((result) => ({
          auction: result.auction,
          bid: result.bids[0],
        }));

      setUserBids(userBidsData);
    } catch (error) {
      toast.error("Failed to fetch bid history");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 to-purple-100">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 py-12" data-testid="profile-page">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4" data-testid="profile-heading">
            My Profile
          </h1>
          <p className="text-xl text-gray-600">View your account and bidding activity</p>
        </div>

        {/* User Info Card */}
        <Card className="mb-8 shadow-xl">
          <CardHeader className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
            <CardTitle className="text-3xl" data-testid="user-info-heading">Account Information</CardTitle>
          </CardHeader>
          <CardContent className="p-8 space-y-6">
            <div className="flex items-center space-x-4">
              <div className="bg-indigo-100 p-4 rounded-full">
                <User className="h-8 w-8 text-indigo-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Full Name</p>
                <p className="text-xl font-semibold text-gray-900" data-testid="user-name">{user.name}</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="bg-purple-100 p-4 rounded-full">
                <Mail className="h-8 w-8 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Email Address</p>
                <p className="text-xl font-semibold text-gray-900" data-testid="user-email">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="bg-pink-100 p-4 rounded-full">
                <TrendingUp className="h-8 w-8 text-pink-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Role</p>
                <p className="text-xl font-semibold text-gray-900 capitalize" data-testid="user-role">{user.role}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bid History */}
        <Card className="shadow-xl">
          <CardHeader>
            <CardTitle className="text-3xl" data-testid="bid-history-heading">My Bids</CardTitle>
          </CardHeader>
          <CardContent>
            {userBids.length === 0 ? (
              <div className="text-center py-12">
                <TrendingUp className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <p className="text-xl text-gray-500">You haven't placed any bids yet</p>
              </div>
            ) : (
              <div className="space-y-4" data-testid="user-bids-list">
                {userBids.map(({ auction, bid }) => (
                  <div
                    key={bid.id}
                    className="flex items-center justify-between p-6 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg hover:shadow-lg transition-shadow"
                    data-testid={`bid-item-${bid.id}`}
                  >
                    <div className="flex items-center space-x-4">
                      <img
                        src={auction.image_url}
                        alt={auction.title}
                        className="w-20 h-20 object-cover rounded-lg"
                      />
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">{auction.title}</h3>
                        <p className="text-sm text-gray-500 flex items-center mt-1">
                          <Calendar className="h-4 w-4 mr-1" />
                          {new Date(bid.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">Your Bid</p>
                      <p className="text-2xl font-bold text-indigo-600">${bid.amount.toFixed(2)}</p>
                      <p className="text-sm text-gray-500 mt-1">
                        Current: ${auction.current_price.toFixed(2)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Profile;