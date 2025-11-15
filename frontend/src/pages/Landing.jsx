import React from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Gavel, TrendingUp, Shield, Zap } from "lucide-react";

const Landing = () => {
  return (
    <div className="min-h-screen" data-testid="landing-page">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 text-white">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
          <div className="text-center space-y-8">
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-tight" data-testid="hero-heading">
              Win Amazing Auctions
              <br />
              <span className="text-yellow-300">Bid Smart, Win Big</span>
            </h1>
            <p className="text-xl sm:text-2xl text-indigo-100 max-w-3xl mx-auto" data-testid="hero-subheading">
              Join thousands of bidders in real-time auctions. Discover unique items, place your bids, and win incredible deals.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link to="/auctions" data-testid="browse-auctions-btn">
                <Button size="lg" className="bg-white text-indigo-600 hover:bg-gray-100 text-lg px-8 py-6">
                  <Gavel className="mr-2 h-5 w-5" />
                  Browse Auctions
                </Button>
              </Link>
              <Link to="/register" data-testid="get-started-btn">
                <Button size="lg" variant="outline" className="border-2 border-white text-white hover:bg-white/10 text-lg px-8 py-6">
                  Get Started Free
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4" data-testid="features-heading">
              Why Choose BidHub?
            </h2>
            <p className="text-xl text-gray-600">Experience the future of online auctions</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-8 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 hover:shadow-xl transition-shadow" data-testid="feature-realtime">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-600 rounded-full mb-6">
                <Zap className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Real-Time Bidding</h3>
              <p className="text-gray-600">
                Experience live auction updates with instant bid notifications and real-time price changes.
              </p>
            </div>

            <div className="text-center p-8 rounded-2xl bg-gradient-to-br from-purple-50 to-pink-50 hover:shadow-xl transition-shadow" data-testid="feature-secure">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-600 rounded-full mb-6">
                <Shield className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Secure Transactions</h3>
              <p className="text-gray-600">
                Your bids are protected with enterprise-grade security and transparent bidding history.
              </p>
            </div>

            <div className="text-center p-8 rounded-2xl bg-gradient-to-br from-pink-50 to-red-50 hover:shadow-xl transition-shadow" data-testid="feature-competitive">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-pink-600 rounded-full mb-6">
                <TrendingUp className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Competitive Prices</h3>
              <p className="text-gray-600">
                Get the best deals with fair market pricing and transparent bid increments.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl sm:text-5xl font-bold mb-6" data-testid="cta-heading">
            Ready to Start Bidding?
          </h2>
          <p className="text-xl mb-8 text-indigo-100">
            Join our community of smart bidders and discover amazing deals today.
          </p>
          <Link to="/register" data-testid="cta-register-btn">
            <Button size="lg" className="bg-white text-indigo-600 hover:bg-gray-100 text-lg px-8 py-6">
              Create Free Account
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Landing;