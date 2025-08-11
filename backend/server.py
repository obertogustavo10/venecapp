from fastapi import FastAPI, HTTPException, Depends, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from pymongo import MongoClient
from bson import ObjectId
import os
import uuid
from datetime import datetime, timedelta
import json

# Initialize FastAPI app
app = FastAPI(title="Multi-Tenant E-commerce API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB connection
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017/')
client = MongoClient(MONGO_URL)
db = client.ecommerce_saas

# Collections
stores_collection = db.stores
products_collection = db.products
orders_collection = db.orders

# Pydantic models
class StoreCreate(BaseModel):
    name: str
    slug: str
    owner_email: str
    whatsapp: str
    address: str = ""
    delivery_enabled: bool = True
    pickup_enabled: bool = True
    delivery_cost: float = 0.0
    free_delivery_from: float = 0.0
    primary_color: str = "#000000"
    secondary_color: str = "#ffffff"
    logo_url: str = ""

class StoreUpdate(BaseModel):
    name: Optional[str] = None
    whatsapp: Optional[str] = None
    address: Optional[str] = None
    delivery_enabled: Optional[bool] = None
    pickup_enabled: Optional[bool] = None
    delivery_cost: Optional[float] = None
    free_delivery_from: Optional[float] = None
    primary_color: Optional[str] = None
    secondary_color: Optional[str] = None
    logo_url: Optional[str] = None

class ProductCreate(BaseModel):
    store_id: str
    name: str
    description: str
    price: float
    sale_price: Optional[float] = None
    sale_start: Optional[str] = None
    sale_end: Optional[str] = None
    stock: int = 0
    category: str = "General"
    tags: List[str] = []
    images: List[str] = []
    featured: bool = False
    active: bool = True

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    sale_price: Optional[float] = None
    sale_start: Optional[str] = None
    sale_end: Optional[str] = None
    stock: Optional[int] = None
    category: Optional[str] = None
    tags: Optional[List[str]] = None
    images: Optional[List[str]] = None
    featured: Optional[bool] = None
    active: Optional[bool] = None

class CartItem(BaseModel):
    product_id: str
    quantity: int
    variations: Dict[str, str] = {}

class OrderCreate(BaseModel):
    store_id: str
    customer_name: str
    customer_phone: str
    customer_email: Optional[str] = None
    delivery_method: str  # "delivery" or "pickup"
    delivery_address: Optional[str] = None
    delivery_apartment: Optional[str] = None
    delivery_references: Optional[str] = None
    preferred_time: Optional[str] = None
    payment_method: str = "arrange"  # "arrange" or future "mercadopago"
    items: List[Dict[str, Any]]
    subtotal: float
    delivery_cost: float
    total: float
    notes: Optional[str] = None

# Helper functions
def get_store_by_slug(slug: str):
    store = stores_collection.find_one({"slug": slug})
    if not store:
        raise HTTPException(status_code=404, detail="Store not found")
    store["_id"] = str(store["_id"])
    return store

def get_current_price(product: dict) -> float:
    """Get current price considering sales"""
    if not product.get("sale_price"):
        return product["price"]
    
    if not product.get("sale_start") or not product.get("sale_end"):
        return product["price"]
    
    try:
        now = datetime.now()
        sale_start = datetime.fromisoformat(product["sale_start"])
        sale_end = datetime.fromisoformat(product["sale_end"])
        
        if sale_start <= now <= sale_end:
            return product["sale_price"]
    except:
        pass
    
    return product["price"]

# API Routes

@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

# Store management
@app.post("/api/stores")
async def create_store(store: StoreCreate):
    # Check if slug already exists
    existing = stores_collection.find_one({"slug": store.slug})
    if existing:
        raise HTTPException(status_code=400, detail="Store slug already exists")
    
    store_data = store.dict()
    store_data["created_at"] = datetime.now().isoformat()
    store_data["updated_at"] = datetime.now().isoformat()
    
    result = stores_collection.insert_one(store_data)
    store_data["_id"] = str(result.inserted_id)
    
    return {"message": "Store created successfully", "store": store_data}

@app.get("/api/stores/{slug}")
async def get_store_by_slug_endpoint(slug: str):
    return get_store_by_slug(slug)

@app.put("/api/stores/{store_id}")
async def update_store(store_id: str, store_update: StoreUpdate):
    update_data = {k: v for k, v in store_update.dict().items() if v is not None}
    update_data["updated_at"] = datetime.now().isoformat()
    
    result = stores_collection.update_one(
        {"_id": store_id}, 
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Store not found")
    
    return {"message": "Store updated successfully"}

# Product management
@app.post("/api/products")
async def create_product(product: ProductCreate):
    # Verify store exists
    try:
        store_id = ObjectId(product.store_id) if len(product.store_id) == 24 else product.store_id
        store = stores_collection.find_one({"_id": store_id})
    except:
        store = stores_collection.find_one({"_id": product.store_id})
    
    if not store:
        raise HTTPException(status_code=404, detail="Store not found")
    
    product_data = product.dict()
    product_data["id"] = str(uuid.uuid4())
    product_data["created_at"] = datetime.now().isoformat()
    product_data["updated_at"] = datetime.now().isoformat()
    
    # Add mock image if none provided
    if not product_data["images"]:
        product_data["images"] = ["https://via.placeholder.com/400x400?text=Product+Image"]
    
    result = products_collection.insert_one(product_data)
    product_data["_id"] = str(result.inserted_id)
    
    return {"message": "Product created successfully", "product": product_data}

@app.get("/api/stores/{slug}/products")
async def get_products_by_store(
    slug: str, 
    category: Optional[str] = None,
    search: Optional[str] = None,
    featured: Optional[bool] = None
):
    store = get_store_by_slug(slug)
    
    # Build query
    query = {"store_id": store["_id"], "active": True}
    
    if category and category != "all":
        query["category"] = category
    
    if featured is not None:
        query["featured"] = featured
    
    products = list(products_collection.find(query))
    
    # Filter by search if provided
    if search:
        search_lower = search.lower()
        products = [
            p for p in products 
            if search_lower in p["name"].lower() or 
               search_lower in p["description"].lower() or
               any(search_lower in tag.lower() for tag in p.get("tags", []))
        ]
    
    # Add current price and format
    for product in products:
        product["_id"] = str(product["_id"])
        product["current_price"] = get_current_price(product)
        product["on_sale"] = product["current_price"] < product["price"]
    
    return {"products": products}

@app.get("/api/products/{product_id}")
async def get_product(product_id: str):
    product = products_collection.find_one({"id": product_id, "active": True})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    product["_id"] = str(product["_id"])
    product["current_price"] = get_current_price(product)
    product["on_sale"] = product["current_price"] < product["price"]
    
    return product

@app.put("/api/products/{product_id}")
async def update_product(product_id: str, product_update: ProductUpdate):
    update_data = {k: v for k, v in product_update.dict().items() if v is not None}
    update_data["updated_at"] = datetime.now().isoformat()
    
    result = products_collection.update_one(
        {"id": product_id}, 
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    
    return {"message": "Product updated successfully"}

@app.delete("/api/products/{product_id}")
async def delete_product(product_id: str):
    result = products_collection.update_one(
        {"id": product_id}, 
        {"$set": {"active": False, "updated_at": datetime.now().isoformat()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    
    return {"message": "Product deleted successfully"}

# Get categories for a store
@app.get("/api/stores/{slug}/categories")
async def get_store_categories(slug: str):
    store = get_store_by_slug(slug)
    
    # Get unique categories from products
    pipeline = [
        {"$match": {"store_id": store["_id"], "active": True}},
        {"$group": {"_id": "$category", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]
    
    categories = list(products_collection.aggregate(pipeline))
    category_list = [{"name": cat["_id"], "count": cat["count"]} for cat in categories]
    
    return {"categories": category_list}

# Order management
@app.post("/api/orders")
async def create_order(order: OrderCreate):
    # Verify store exists
    try:
        store_id = ObjectId(order.store_id) if len(order.store_id) == 24 else order.store_id
        store = stores_collection.find_one({"_id": store_id})
    except:
        store = stores_collection.find_one({"_id": order.store_id})
    
    if not store:
        raise HTTPException(status_code=404, detail="Store not found")
    
    order_data = order.dict()
    order_data["id"] = str(uuid.uuid4())
    order_data["order_number"] = f"ORD-{datetime.now().strftime('%Y%m%d')}-{order_data['id'][:8].upper()}"
    order_data["status"] = "pending"
    order_data["created_at"] = datetime.now().isoformat()
    
    result = orders_collection.insert_one(order_data)
    order_data["_id"] = str(result.inserted_id)
    
    return {"message": "Order created successfully", "order": order_data}

@app.get("/api/stores/{slug}/orders")
async def get_store_orders(slug: str):
    store = get_store_by_slug(slug)
    
    orders = list(orders_collection.find({"store_id": store["_id"]}).sort("created_at", -1))
    
    for order in orders:
        order["_id"] = str(order["_id"])
    
    return {"orders": orders}

@app.get("/api/orders/{order_id}")
async def get_order(order_id: str):
    order = orders_collection.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    order["_id"] = str(order["_id"])
    return order

# WhatsApp message generation
@app.post("/api/orders/{order_id}/whatsapp-message")
async def generate_whatsapp_message(order_id: str):
    order = orders_collection.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    try:
        store_id = ObjectId(order["store_id"]) if len(order["store_id"]) == 24 else order["store_id"]
        store = stores_collection.find_one({"_id": store_id})
    except:
        store = stores_collection.find_one({"_id": order["store_id"]})
    
    if not store:
        raise HTTPException(status_code=404, detail="Store not found")
    
    # Generate WhatsApp message
    message_lines = [
        f"🛍️ *Nuevo Pedido - {store['name']}*",
        f"📋 Pedido: {order['order_number']}",
        "",
        "👤 *Cliente:*",
        f"Nombre: {order['customer_name']}",
        f"Teléfono: {order['customer_phone']}",
    ]
    
    if order.get("customer_email"):
        message_lines.append(f"Email: {order['customer_email']}")
    
    message_lines.extend([
        "",
        "🛒 *Productos:*"
    ])
    
    for item in order["items"]:
        line = f"• {item['name']} x{item['quantity']}"
        if item.get("variations"):
            variations = ", ".join([f"{k}: {v}" for k, v in item["variations"].items()])
            line += f" ({variations})"
        line += f" - ${item['price']:.2f}"
        message_lines.append(line)
    
    message_lines.extend([
        "",
        f"💰 *Subtotal:* ${order['subtotal']:.2f}",
    ])
    
    if order["delivery_cost"] > 0:
        message_lines.append(f"🚚 *Envío:* ${order['delivery_cost']:.2f}")
    
    message_lines.append(f"💳 *Total:* ${order['total']:.2f}")
    
    # Delivery information
    message_lines.extend([
        "",
        "📍 *Entrega:*"
    ])
    
    if order["delivery_method"] == "delivery":
        message_lines.extend([
            f"Método: 🚚 Delivery",
            f"Dirección: {order['delivery_address']}"
        ])
        if order.get("delivery_apartment"):
            message_lines.append(f"Depto/Piso: {order['delivery_apartment']}")
        if order.get("delivery_references"):
            message_lines.append(f"Referencias: {order['delivery_references']}")
    else:
        message_lines.extend([
            f"Método: 🏪 Retiro en tienda",
            f"Dirección tienda: {store['address']}"
        ])
    
    if order.get("preferred_time"):
        message_lines.append(f"Horario preferido: {order['preferred_time']}")
    
    if order.get("notes"):
        message_lines.extend([
            "",
            f"📝 *Notas:* {order['notes']}"
        ])
    
    message_lines.extend([
        "",
        f"💸 *Forma de pago:* {order['payment_method'].title()}",
        "",
        "¡Gracias por tu compra! 🙏"
    ])
    
    message_text = "\n".join(message_lines)
    whatsapp_url = f"https://wa.me/{store['whatsapp']}?text={message_text}"
    
    return {
        "message": message_text,
        "whatsapp_url": whatsapp_url,
        "phone": store["whatsapp"]
    }

# Image upload mock endpoint (for Firebase integration later)
@app.post("/api/upload")
async def upload_image(file: UploadFile = File(...)):
    # Mock response - in real implementation this would upload to Firebase
    mock_url = f"https://firebasestorage.googleapis.com/mock/{file.filename}"
    return {"url": mock_url, "filename": file.filename}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)