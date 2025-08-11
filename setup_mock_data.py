import requests
import json
from bson import ObjectId

def setup_mock_data():
    base_url = "https://7ee2bf81-dfdb-4444-a1c1-e319edb18702.preview.emergentagent.com"
    
    print("🔧 Setting up mock data for testing...")
    
    # Create mock stores
    stores = [
        {
            "name": "Mi Tienda Increíble",
            "slug": "mi-tienda",
            "owner_email": "owner@mi-tienda.com",
            "whatsapp": "1234567890",
            "address": "Calle Principal 123, Ciudad",
            "delivery_enabled": True,
            "pickup_enabled": True,
            "delivery_cost": 5.0,
            "free_delivery_from": 50.0,
            "primary_color": "#2563eb",
            "secondary_color": "#ffffff",
            "logo_url": "https://via.placeholder.com/120x40?text=LOGO"
        },
        {
            "name": "Demo Store",
            "slug": "demo-store",
            "owner_email": "owner@demo-store.com",
            "whatsapp": "0987654321",
            "address": "Avenida Demo 456, Demo City",
            "delivery_enabled": True,
            "pickup_enabled": True,
            "delivery_cost": 3.0,
            "free_delivery_from": 30.0,
            "primary_color": "#dc2626",
            "secondary_color": "#ffffff",
            "logo_url": "https://via.placeholder.com/120x40?text=DEMO"
        }
    ]
    
    store_ids = {}
    
    # Create stores
    for store_data in stores:
        try:
            response = requests.post(f"{base_url}/api/stores", json=store_data)
            if response.status_code == 200:
                result = response.json()
                store_ids[store_data['slug']] = result['store']['_id']
                print(f"✅ Created store: {store_data['name']} (ID: {result['store']['_id']})")
            else:
                print(f"❌ Failed to create store {store_data['name']}: {response.text}")
        except Exception as e:
            print(f"❌ Error creating store {store_data['name']}: {str(e)}")
    
    # Create mock products for mi-tienda
    if 'mi-tienda' in store_ids:
        products = [
            {
                "store_id": store_ids['mi-tienda'],
                "name": "Producto Destacado",
                "description": "Este es un producto increíble con características únicas que te van a encantar.",
                "price": 29.99,
                "sale_price": 24.99,
                "sale_start": "2025-01-01T00:00:00",
                "sale_end": "2025-12-31T23:59:59",
                "stock": 15,
                "category": "Destacados",
                "tags": ["nuevo", "oferta"],
                "images": ["https://via.placeholder.com/400x400?text=Producto+1"],
                "featured": True,
                "active": True
            },
            {
                "store_id": store_ids['mi-tienda'],
                "name": "Producto Regular",
                "description": "Un producto de excelente calidad para el uso diario.",
                "price": 15.50,
                "stock": 8,
                "category": "General",
                "tags": ["popular"],
                "images": ["https://via.placeholder.com/400x400?text=Producto+2"],
                "featured": False,
                "active": True
            },
            {
                "store_id": store_ids['mi-tienda'],
                "name": "Producto Premium",
                "description": "La mejor calidad que puedes encontrar en el mercado.",
                "price": 89.99,
                "stock": 3,
                "category": "Premium",
                "tags": ["premium", "calidad"],
                "images": ["https://via.placeholder.com/400x400?text=Producto+3"],
                "featured": True,
                "active": True
            }
        ]
        
        for product_data in products:
            try:
                response = requests.post(f"{base_url}/api/products", json=product_data)
                if response.status_code == 200:
                    result = response.json()
                    print(f"✅ Created product: {product_data['name']}")
                else:
                    print(f"❌ Failed to create product {product_data['name']}: {response.text}")
            except Exception as e:
                print(f"❌ Error creating product {product_data['name']}: {str(e)}")
    
    print("🎉 Mock data setup complete!")
    return store_ids

if __name__ == "__main__":
    setup_mock_data()