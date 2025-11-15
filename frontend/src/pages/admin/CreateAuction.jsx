import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

const AdminCreateAuction = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    image_url: "",
    starting_price: "",
    min_bid_increment: "",
    start_time: "",
    end_time: "",
  });
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEdit);

  useEffect(() => {
    if (isEdit) {
      fetchAuction();
    }
  }, [id]);

  const fetchAuction = async () => {
    try {
      const response = await axios.get(`/auctions/${id}`);
      const auction = response.data;
      setFormData({
        title: auction.title,
        description: auction.description,
        image_url: auction.image_url,
        starting_price: auction.starting_price.toString(),
        min_bid_increment: auction.min_bid_increment.toString(),
        start_time: auction.start_time.slice(0, 16),
        end_time: auction.end_time.slice(0, 16),
      });
    } catch (error) {
      toast.error("Failed to fetch auction");
      navigate("/admin/auctions");
    } finally {
      setFetching(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        ...formData,
        starting_price: parseFloat(formData.starting_price),
        min_bid_increment: parseFloat(formData.min_bid_increment),
        start_time: new Date(formData.start_time).toISOString(),
        end_time: new Date(formData.end_time).toISOString(),
      };

      if (isEdit) {
        await axios.put(`/auctions/${id}`, payload);
        toast.success("Auction updated successfully");
      } else {
        await axios.post("/auctions", payload);
        toast.success("Auction created successfully");
      }

      navigate("/admin/auctions");
    } catch (error) {
      toast.error(error.response?.data?.detail || `Failed to ${isEdit ? "update" : "create"} auction`);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 to-purple-100">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 py-12" data-testid="create-auction-page">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Card className="shadow-2xl">
          <CardHeader className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
            <CardTitle className="text-3xl" data-testid="form-heading">
              {isEdit ? "Edit Auction" : "Create New Auction"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-8">
            <form onSubmit={handleSubmit} className="space-y-6" data-testid="auction-form">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                  placeholder="Vintage Watch Collection"
                  data-testid="title-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  required
                  rows={4}
                  placeholder="Describe the auction item..."
                  data-testid="description-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="image_url">Image URL</Label>
                <Input
                  id="image_url"
                  name="image_url"
                  type="url"
                  value={formData.image_url}
                  onChange={handleChange}
                  required
                  placeholder="https://example.com/image.jpg"
                  data-testid="image-url-input"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="starting_price">Starting Price ($)</Label>
                  <Input
                    id="starting_price"
                    name="starting_price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.starting_price}
                    onChange={handleChange}
                    required
                    placeholder="100.00"
                    data-testid="starting-price-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="min_bid_increment">Min Bid Increment ($)</Label>
                  <Input
                    id="min_bid_increment"
                    name="min_bid_increment"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={formData.min_bid_increment}
                    onChange={handleChange}
                    required
                    placeholder="5.00"
                    data-testid="min-bid-increment-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="start_time">Start Time</Label>
                  <Input
                    id="start_time"
                    name="start_time"
                    type="datetime-local"
                    value={formData.start_time}
                    onChange={handleChange}
                    required
                    data-testid="start-time-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="end_time">End Time</Label>
                  <Input
                    id="end_time"
                    name="end_time"
                    type="datetime-local"
                    value={formData.end_time}
                    onChange={handleChange}
                    required
                    data-testid="end-time-input"
                  />
                </div>
              </div>

              <div className="flex space-x-4 pt-4">
                <Button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 py-6 text-lg"
                  disabled={loading}
                  data-testid="submit-btn"
                >
                  {loading ? "Saving..." : isEdit ? "Update Auction" : "Create Auction"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/admin/auctions")}
                  className="py-6"
                  data-testid="cancel-btn"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminCreateAuction;