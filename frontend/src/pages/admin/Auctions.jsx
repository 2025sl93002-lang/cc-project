import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Edit, Trash2, Plus, Clock } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const AdminAuctions = () => {
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);

  useEffect(() => {
    fetchAuctions();
  }, []);

  const fetchAuctions = async () => {
    try {
      const response = await axios.get("/admin/auctions/all");
      setAuctions(response.data);
    } catch (error) {
      toast.error("Failed to fetch auctions");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await axios.delete(`/auctions/${deleteId}`);
      setAuctions(auctions.filter((a) => a.id !== deleteId));
      toast.success("Auction deleted successfully");
      setDeleteId(null);
    } catch (error) {
      toast.error("Failed to delete auction");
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
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 py-12" data-testid="admin-auctions-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-12">
          <div>
            <h1 className="text-5xl font-bold text-gray-900 mb-4" data-testid="admin-auctions-heading">
              Manage Auctions
            </h1>
            <p className="text-xl text-gray-600">View, edit, and delete auctions</p>
          </div>
          <Link to="/admin/create">
            <Button size="lg" className="bg-indigo-600 hover:bg-indigo-700" data-testid="create-new-auction-btn">
              <Plus className="h-5 w-5 mr-2" />
              Create New
            </Button>
          </Link>
        </div>

        {auctions.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-xl text-gray-600 mb-6">No auctions found</p>
            <Link to="/admin/create">
              <Button className="bg-indigo-600 hover:bg-indigo-700">
                Create First Auction
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6" data-testid="admin-auctions-list">
            {auctions.map((auction) => (
              <Card key={auction.id} className="hover:shadow-xl transition-shadow" data-testid={`admin-auction-card-${auction.id}`}>
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row gap-6">
                    <img
                      src={auction.image_url}
                      alt={auction.title}
                      className="w-full md:w-48 h-48 object-cover rounded-lg"
                    />
                    <div className="flex-1 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-2xl font-bold text-gray-900">{auction.title}</h3>
                          <p className="text-gray-600 mt-1">{auction.description}</p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-sm font-semibold ${
                            auction.status === "active"
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                          data-testid="auction-status"
                        >
                          {auction.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <p className="text-sm text-gray-500">Starting Price</p>
                          <p className="text-lg font-semibold text-gray-900">
                            ${auction.starting_price.toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Current Price</p>
                          <p className="text-lg font-semibold text-indigo-600">
                            ${auction.current_price.toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Total Bids</p>
                          <p className="text-lg font-semibold text-gray-900">{auction.bid_count}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500 flex items-center">
                            <Clock className="h-4 w-4 mr-1" />
                            Time Left
                          </p>
                          <p className="text-lg font-semibold text-gray-900">
                            {getTimeRemaining(auction.end_time)}
                          </p>
                        </div>
                      </div>

                      <div className="flex space-x-3 pt-3">
                        <Link to={`/admin/edit/${auction.id}`}>
                          <Button variant="outline" className="flex items-center" data-testid={`edit-auction-btn-${auction.id}`}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          className="flex items-center text-red-600 hover:bg-red-50"
                          onClick={() => setDeleteId(auction.id)}
                          data-testid={`delete-auction-btn-${auction.id}`}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </Button>
                        <Link to={`/auction/${auction.id}`}>
                          <Button className="bg-indigo-600 hover:bg-indigo-700" data-testid={`view-auction-btn-${auction.id}`}>
                            View Auction
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent data-testid="delete-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the auction and all its bids.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete-btn">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
              data-testid="confirm-delete-btn"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminAuctions;