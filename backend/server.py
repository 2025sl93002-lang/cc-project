from fastapi import FastAPI, APIRouter, HTTPException, Depends, WebSocket, WebSocketDisconnect, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
from collections import defaultdict

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
security = HTTPBearer()

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: dict = defaultdict(list)

    async def connect(self, websocket: WebSocket, auction_id: str):
        await websocket.accept()
        self.active_connections[auction_id].append(websocket)

    def disconnect(self, websocket: WebSocket, auction_id: str):
        if websocket in self.active_connections[auction_id]:
            self.active_connections[auction_id].remove(websocket)

    async def broadcast(self, message: dict, auction_id: str):
        for connection in self.active_connections[auction_id]:
            try:
                await connection.send_json(message)
            except:
                pass

manager = ConnectionManager()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    role: str
    created_at: str

class AuctionCreate(BaseModel):
    title: str
    description: str
    image_url: str
    starting_price: float
    min_bid_increment: float
    start_time: str
    end_time: str

class Auction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    title: str
    description: str
    image_url: str
    starting_price: float
    current_price: float
    min_bid_increment: float
    start_time: str
    end_time: str
    status: str
    created_by: str
    created_at: str
    bid_count: int = 0
    winner_id: Optional[str] = None

class BidCreate(BaseModel):
    auction_id: str
    amount: float

class Bid(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    auction_id: str
    user_id: str
    user_name: str
    amount: float
    timestamp: str

class WatchlistItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    auction_id: str
    added_at: str

# Auth utilities
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=7)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(current_user: dict = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# Auth endpoints
@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "name": user_data.name,
        "role": "user",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user)
    
    token = create_access_token({"sub": user_id})
    return {"token": token, "user": {"id": user_id, "email": user["email"], "name": user["name"], "role": user["role"]}}

@api_router.post("/auth/login")
async def login(login_data: UserLogin):
    user = await db.users.find_one({"email": login_data.email})
    if not user or not verify_password(login_data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"sub": user["id"]})
    return {"token": token, "user": {"id": user["id"], "email": user["email"], "name": user["name"], "role": user["role"]}}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {"id": current_user["id"], "email": current_user["email"], "name": current_user["name"], "role": current_user["role"]}

# Auction endpoints
@api_router.get("/auctions", response_model=List[Auction])
async def get_auctions(status: Optional[str] = "active"):
    query = {}
    if status:
        query["status"] = status
    
    auctions = await db.auctions.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Update bid counts
    for auction in auctions:
        bid_count = await db.bids.count_documents({"auction_id": auction["id"]})
        auction["bid_count"] = bid_count
    
    return auctions

@api_router.get("/auctions/{auction_id}", response_model=Auction)
async def get_auction(auction_id: str):
    auction = await db.auctions.find_one({"id": auction_id}, {"_id": 0})
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")
    
    bid_count = await db.bids.count_documents({"auction_id": auction_id})
    auction["bid_count"] = bid_count
    
    return auction

@api_router.post("/auctions", response_model=Auction)
async def create_auction(auction_data: AuctionCreate, current_user: dict = Depends(get_admin_user)):
    auction_id = str(uuid.uuid4())
    auction = {
        "id": auction_id,
        "title": auction_data.title,
        "description": auction_data.description,
        "image_url": auction_data.image_url,
        "starting_price": auction_data.starting_price,
        "current_price": auction_data.starting_price,
        "min_bid_increment": auction_data.min_bid_increment,
        "start_time": auction_data.start_time,
        "end_time": auction_data.end_time,
        "status": "active",
        "created_by": current_user["id"],
        "created_at": datetime.now(timezone.utc).isoformat(),
        "bid_count": 0,
        "winner_id": None
    }
    await db.auctions.insert_one(auction)
    return auction

@api_router.put("/auctions/{auction_id}", response_model=Auction)
async def update_auction(auction_id: str, auction_data: AuctionCreate, current_user: dict = Depends(get_admin_user)):
    auction = await db.auctions.find_one({"id": auction_id})
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")
    
    update_data = {
        "title": auction_data.title,
        "description": auction_data.description,
        "image_url": auction_data.image_url,
        "starting_price": auction_data.starting_price,
        "min_bid_increment": auction_data.min_bid_increment,
        "start_time": auction_data.start_time,
        "end_time": auction_data.end_time
    }
    
    await db.auctions.update_one({"id": auction_id}, {"$set": update_data})
    updated_auction = await db.auctions.find_one({"id": auction_id}, {"_id": 0})
    
    bid_count = await db.bids.count_documents({"auction_id": auction_id})
    updated_auction["bid_count"] = bid_count
    
    return updated_auction

@api_router.delete("/auctions/{auction_id}")
async def delete_auction(auction_id: str, current_user: dict = Depends(get_admin_user)):
    result = await db.auctions.delete_one({"id": auction_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Auction not found")
    
    # Clean up related data
    await db.bids.delete_many({"auction_id": auction_id})
    await db.watchlist.delete_many({"auction_id": auction_id})
    
    return {"message": "Auction deleted successfully"}

# Bid endpoints
@api_router.post("/bids", response_model=Bid)
async def place_bid(bid_data: BidCreate, current_user: dict = Depends(get_current_user)):
    auction = await db.auctions.find_one({"id": bid_data.auction_id})
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")
    
    if auction["status"] != "active":
        raise HTTPException(status_code=400, detail="Auction is not active")
    
    # Check if auction has ended
    end_time = datetime.fromisoformat(auction["end_time"])
    if datetime.now(timezone.utc) > end_time:
        await db.auctions.update_one({"id": bid_data.auction_id}, {"$set": {"status": "closed"}})
        raise HTTPException(status_code=400, detail="Auction has ended")
    
    # Validate bid amount
    min_bid = auction["current_price"] + auction["min_bid_increment"]
    if bid_data.amount < min_bid:
        raise HTTPException(status_code=400, detail=f"Bid must be at least ${min_bid:.2f}")
    
    # Create bid
    bid_id = str(uuid.uuid4())
    bid = {
        "id": bid_id,
        "auction_id": bid_data.auction_id,
        "user_id": current_user["id"],
        "user_name": current_user["name"],
        "amount": bid_data.amount,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.bids.insert_one(bid)
    
    # Update auction current price
    await db.auctions.update_one(
        {"id": bid_data.auction_id},
        {"$set": {"current_price": bid_data.amount, "winner_id": current_user["id"]}}
    )
    
    # Broadcast bid update via WebSocket
    await manager.broadcast({
        "type": "new_bid",
        "bid": bid,
        "current_price": bid_data.amount
    }, bid_data.auction_id)
    
    return bid

@api_router.get("/bids/{auction_id}", response_model=List[Bid])
async def get_bids(auction_id: str):
    bids = await db.bids.find({"auction_id": auction_id}, {"_id": 0}).sort("timestamp", -1).to_list(100)
    return bids

# Watchlist endpoints
@api_router.post("/watchlist")
async def add_to_watchlist(auction_id: str, current_user: dict = Depends(get_current_user)):
    existing = await db.watchlist.find_one({"user_id": current_user["id"], "auction_id": auction_id})
    if existing:
        raise HTTPException(status_code=400, detail="Already in watchlist")
    
    watchlist_item = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "auction_id": auction_id,
        "added_at": datetime.now(timezone.utc).isoformat()
    }
    await db.watchlist.insert_one(watchlist_item)
    return {"message": "Added to watchlist"}

@api_router.delete("/watchlist/{auction_id}")
async def remove_from_watchlist(auction_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.watchlist.delete_one({"user_id": current_user["id"], "auction_id": auction_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not in watchlist")
    return {"message": "Removed from watchlist"}

@api_router.get("/watchlist")
async def get_watchlist(current_user: dict = Depends(get_current_user)):
    watchlist_items = await db.watchlist.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(100)
    
    # Get auction details
    auction_ids = [item["auction_id"] for item in watchlist_items]
    auctions = await db.auctions.find({"id": {"$in": auction_ids}}, {"_id": 0}).to_list(100)
    
    # Add bid counts
    for auction in auctions:
        bid_count = await db.bids.count_documents({"auction_id": auction["id"]})
        auction["bid_count"] = bid_count
    
    return auctions

# Admin endpoints
@api_router.get("/admin/stats")
async def get_admin_stats(current_user: dict = Depends(get_admin_user)):
    total_auctions = await db.auctions.count_documents({})
    active_auctions = await db.auctions.count_documents({"status": "active"})
    total_users = await db.users.count_documents({"role": "user"})
    total_bids = await db.bids.count_documents({})
    
    return {
        "total_auctions": total_auctions,
        "active_auctions": active_auctions,
        "total_users": total_users,
        "total_bids": total_bids
    }

@api_router.get("/admin/users")
async def get_all_users(current_user: dict = Depends(get_admin_user)):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users

@api_router.get("/admin/auctions/all")
async def get_all_auctions_admin(current_user: dict = Depends(get_admin_user)):
    auctions = await db.auctions.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    for auction in auctions:
        bid_count = await db.bids.count_documents({"auction_id": auction["id"]})
        auction["bid_count"] = bid_count
    
    return auctions

# WebSocket endpoint
@api_router.websocket("/ws/{auction_id}")
async def websocket_endpoint(websocket: WebSocket, auction_id: str):
    await manager.connect(websocket, auction_id)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, auction_id)

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()