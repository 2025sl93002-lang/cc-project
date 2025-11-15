import React, { useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "@/App";
import { Button } from "@/components/ui/button";
import { Gavel, Heart, LayoutDashboard, LogOut, User } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="bg-white/95 backdrop-blur-md shadow-md sticky top-0 z-50" data-testid="navbar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center space-x-2" data-testid="logo-link">
            <Gavel className="h-8 w-8 text-indigo-600" />
            <span className="text-2xl font-bold text-gray-900">BidHub</span>
          </Link>

          <div className="flex items-center space-x-4">
            <Link to="/auctions" data-testid="auctions-nav-link">
              <Button variant="ghost" className="text-gray-700 hover:text-indigo-600">
                Auctions
              </Button>
            </Link>

            {user ? (
              <>
                {user.role === "admin" && (
                  <Link to="/admin/dashboard" data-testid="admin-dashboard-link">
                    <Button variant="ghost" className="text-gray-700 hover:text-indigo-600">
                      <LayoutDashboard className="h-4 w-4 mr-2" />
                      Admin
                    </Button>
                  </Link>
                )}

                <Link to="/watchlist" data-testid="watchlist-link">
                  <Button variant="ghost" className="text-gray-700 hover:text-indigo-600">
                    <Heart className="h-4 w-4" />
                  </Button>
                </Link>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="flex items-center space-x-2" data-testid="user-menu-trigger">
                      <User className="h-4 w-4" />
                      <span>{user.name}</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" data-testid="user-menu">
                    <DropdownMenuItem onClick={() => navigate("/profile")} data-testid="profile-menu-item">
                      <User className="mr-2 h-4 w-4" />
                      Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleLogout} data-testid="logout-menu-item">
                      <LogOut className="mr-2 h-4 w-4" />
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                <Link to="/login" data-testid="login-link">
                  <Button variant="ghost" className="text-gray-700 hover:text-indigo-600">
                    Login
                  </Button>
                </Link>
                <Link to="/register" data-testid="register-link">
                  <Button className="bg-indigo-600 hover:bg-indigo-700">
                    Sign Up
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;