#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime, timedelta, timezone
import time

class AuctionAPITester:
    def __init__(self, base_url="https://quickauction.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.admin_token = None
        self.user_token = None
        self.test_auction_id = None
        self.test_user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
            self.failed_tests.append(f"{name}: {details}")

    def make_request(self, method, endpoint, data=None, token=None, expected_status=200):
        """Make HTTP request with error handling"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if token:
            headers['Authorization'] = f'Bearer {token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)

            success = response.status_code == expected_status
            return success, response.json() if success else response.text, response.status_code

        except requests.exceptions.RequestException as e:
            return False, str(e), 0

    def test_admin_login(self):
        """Test admin login"""
        print("\n🔐 Testing Admin Authentication...")
        
        success, response, status = self.make_request(
            'POST', 'auth/login',
            data={"email": "admin@bidhub.com", "password": "admin123"}
        )
        
        if success and 'token' in response:
            self.admin_token = response['token']
            self.log_test("Admin Login", True)
            return True
        else:
            self.log_test("Admin Login", False, f"Status: {status}, Response: {response}")
            return False

    def test_user_registration(self):
        """Test user registration"""
        print("\n👤 Testing User Registration...")
        
        timestamp = int(time.time())
        test_email = f"testuser{timestamp}@example.com"
        
        success, response, status = self.make_request(
            'POST', 'auth/register',
            data={
                "name": f"Test User {timestamp}",
                "email": test_email,
                "password": "testpass123"
            }
        )
        
        if success and 'token' in response:
            self.user_token = response['token']
            self.test_user_id = response['user']['id']
            self.log_test("User Registration", True)
            return True
        else:
            self.log_test("User Registration", False, f"Status: {status}, Response: {response}")
            return False

    def test_user_login(self):
        """Test user login with existing credentials"""
        print("\n🔑 Testing User Login...")
        
        # Try to login with the registered user
        if not self.test_user_id:
            self.log_test("User Login", False, "No test user created")
            return False
            
        # For this test, we'll use the token from registration
        success, response, status = self.make_request(
            'GET', 'auth/me',
            token=self.user_token
        )
        
        if success:
            self.log_test("User Login (Token Validation)", True)
            return True
        else:
            self.log_test("User Login (Token Validation)", False, f"Status: {status}")
            return False

    def test_create_auction(self):
        """Test auction creation (admin only)"""
        print("\n🏛️ Testing Auction Creation...")
        
        if not self.admin_token:
            self.log_test("Create Auction", False, "No admin token")
            return False

        # Create auction with future dates
        start_time = (datetime.now(timezone.utc) + timedelta(minutes=1)).isoformat()
        end_time = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
        
        auction_data = {
            "title": "Test Vintage Watch",
            "description": "A beautiful vintage watch for testing purposes",
            "image_url": "https://images.unsplash.com/photo-1523275335684-37898b6baf30",
            "starting_price": 100.0,
            "min_bid_increment": 5.0,
            "start_time": start_time,
            "end_time": end_time
        }
        
        success, response, status = self.make_request(
            'POST', 'auctions',
            data=auction_data,
            token=self.admin_token,
            expected_status=200
        )
        
        if success and 'id' in response:
            self.test_auction_id = response['id']
            self.log_test("Create Auction", True)
            return True
        else:
            self.log_test("Create Auction", False, f"Status: {status}, Response: {response}")
            return False

    def test_get_auctions(self):
        """Test fetching auctions"""
        print("\n📋 Testing Get Auctions...")
        
        success, response, status = self.make_request('GET', 'auctions?status=active')
        
        if success and isinstance(response, list):
            self.log_test("Get Auctions", True, f"Found {len(response)} auctions")
            return True
        else:
            self.log_test("Get Auctions", False, f"Status: {status}, Response: {response}")
            return False

    def test_get_auction_detail(self):
        """Test fetching auction details"""
        print("\n🔍 Testing Get Auction Detail...")
        
        if not self.test_auction_id:
            self.log_test("Get Auction Detail", False, "No test auction created")
            return False
            
        success, response, status = self.make_request('GET', f'auctions/{self.test_auction_id}')
        
        if success and response.get('id') == self.test_auction_id:
            self.log_test("Get Auction Detail", True)
            return True
        else:
            self.log_test("Get Auction Detail", False, f"Status: {status}, Response: {response}")
            return False

    def test_place_bid(self):
        """Test placing a bid"""
        print("\n💰 Testing Place Bid...")
        
        if not self.user_token or not self.test_auction_id:
            self.log_test("Place Bid", False, "Missing user token or auction ID")
            return False

        bid_data = {
            "auction_id": self.test_auction_id,
            "amount": 105.0
        }
        
        success, response, status = self.make_request(
            'POST', 'bids',
            data=bid_data,
            token=self.user_token
        )
        
        if success and response.get('auction_id') == self.test_auction_id:
            self.log_test("Place Bid", True)
            return True
        else:
            self.log_test("Place Bid", False, f"Status: {status}, Response: {response}")
            return False

    def test_get_bids(self):
        """Test fetching bid history"""
        print("\n📊 Testing Get Bids...")
        
        if not self.test_auction_id:
            self.log_test("Get Bids", False, "No test auction created")
            return False
            
        success, response, status = self.make_request('GET', f'bids/{self.test_auction_id}')
        
        if success and isinstance(response, list):
            self.log_test("Get Bids", True, f"Found {len(response)} bids")
            return True
        else:
            self.log_test("Get Bids", False, f"Status: {status}, Response: {response}")
            return False

    def test_watchlist_operations(self):
        """Test watchlist add/remove/get operations"""
        print("\n❤️ Testing Watchlist Operations...")
        
        if not self.user_token or not self.test_auction_id:
            self.log_test("Watchlist Operations", False, "Missing user token or auction ID")
            return False

        # Add to watchlist
        success, response, status = self.make_request(
            'POST', f'watchlist?auction_id={self.test_auction_id}',
            token=self.user_token
        )
        
        if not success:
            self.log_test("Add to Watchlist", False, f"Status: {status}, Response: {response}")
            return False
        
        self.log_test("Add to Watchlist", True)

        # Get watchlist
        success, response, status = self.make_request('GET', 'watchlist', token=self.user_token)
        
        if success and isinstance(response, list):
            self.log_test("Get Watchlist", True, f"Found {len(response)} items")
        else:
            self.log_test("Get Watchlist", False, f"Status: {status}")
            return False

        # Remove from watchlist
        success, response, status = self.make_request(
            'DELETE', f'watchlist/{self.test_auction_id}',
            token=self.user_token
        )
        
        if success:
            self.log_test("Remove from Watchlist", True)
            return True
        else:
            self.log_test("Remove from Watchlist", False, f"Status: {status}")
            return False

    def test_admin_stats(self):
        """Test admin statistics"""
        print("\n📈 Testing Admin Stats...")
        
        if not self.admin_token:
            self.log_test("Admin Stats", False, "No admin token")
            return False
            
        success, response, status = self.make_request('GET', 'admin/stats', token=self.admin_token)
        
        if success and 'total_auctions' in response:
            self.log_test("Admin Stats", True)
            return True
        else:
            self.log_test("Admin Stats", False, f"Status: {status}, Response: {response}")
            return False

    def test_admin_get_all_auctions(self):
        """Test admin get all auctions"""
        print("\n🏛️ Testing Admin Get All Auctions...")
        
        if not self.admin_token:
            self.log_test("Admin Get All Auctions", False, "No admin token")
            return False
            
        success, response, status = self.make_request('GET', 'admin/auctions/all', token=self.admin_token)
        
        if success and isinstance(response, list):
            self.log_test("Admin Get All Auctions", True, f"Found {len(response)} auctions")
            return True
        else:
            self.log_test("Admin Get All Auctions", False, f"Status: {status}, Response: {response}")
            return False

    def test_edit_auction(self):
        """Test editing an auction"""
        print("\n✏️ Testing Edit Auction...")
        
        if not self.admin_token or not self.test_auction_id:
            self.log_test("Edit Auction", False, "Missing admin token or auction ID")
            return False

        # Update auction data
        start_time = (datetime.now(timezone.utc) + timedelta(minutes=1)).isoformat()
        end_time = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
        
        updated_data = {
            "title": "Updated Test Vintage Watch",
            "description": "An updated beautiful vintage watch for testing purposes",
            "image_url": "https://images.unsplash.com/photo-1523275335684-37898b6baf30",
            "starting_price": 120.0,
            "min_bid_increment": 10.0,
            "start_time": start_time,
            "end_time": end_time
        }
        
        success, response, status = self.make_request(
            'PUT', f'auctions/{self.test_auction_id}',
            data=updated_data,
            token=self.admin_token
        )
        
        if success and response.get('title') == "Updated Test Vintage Watch":
            self.log_test("Edit Auction", True)
            return True
        else:
            self.log_test("Edit Auction", False, f"Status: {status}, Response: {response}")
            return False

    def test_delete_auction(self):
        """Test deleting an auction"""
        print("\n🗑️ Testing Delete Auction...")
        
        if not self.admin_token or not self.test_auction_id:
            self.log_test("Delete Auction", False, "Missing admin token or auction ID")
            return False
            
        success, response, status = self.make_request(
            'DELETE', f'auctions/{self.test_auction_id}',
            token=self.admin_token
        )
        
        if success:
            self.log_test("Delete Auction", True)
            return True
        else:
            self.log_test("Delete Auction", False, f"Status: {status}, Response: {response}")
            return False

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Auction System API Tests...")
        print(f"Testing against: {self.base_url}")
        
        # Authentication tests
        if not self.test_admin_login():
            print("❌ Admin login failed - stopping tests")
            return False
            
        if not self.test_user_registration():
            print("❌ User registration failed - stopping tests")
            return False
            
        self.test_user_login()
        
        # Auction management tests
        self.test_create_auction()
        self.test_get_auctions()
        self.test_get_auction_detail()
        
        # Bidding tests
        self.test_place_bid()
        self.test_get_bids()
        
        # Watchlist tests
        self.test_watchlist_operations()
        
        # Admin tests
        self.test_admin_stats()
        self.test_admin_get_all_auctions()
        self.test_edit_auction()
        
        # Cleanup - delete test auction
        self.test_delete_auction()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.failed_tests:
            print(f"\n❌ Failed Tests:")
            for test in self.failed_tests:
                print(f"  - {test}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = AuctionAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())