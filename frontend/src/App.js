import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useParams, useNavigate, useLocation } from 'react-router-dom';
import './App.css';

// Mock data for development
const MOCK_STORES = {
  'mi-tienda': {
    id: '1',
    name: 'Mi Tienda Increíble',
    slug: 'mi-tienda',
    primary_color: '#2563eb',
    secondary_color: '#ffffff',
    logo_url: 'https://via.placeholder.com/120x40?text=LOGO',
    whatsapp: '1234567890',
    address: 'Calle Principal 123, Ciudad',
    delivery_enabled: true,
    pickup_enabled: true,
    delivery_cost: 5.0,
    free_delivery_from: 50.0
  },
  'demo-store': {
    id: '2',
    name: 'Demo Store',
    slug: 'demo-store',
    primary_color: '#dc2626',
    secondary_color: '#ffffff', 
    logo_url: 'https://via.placeholder.com/120x40?text=DEMO',
    whatsapp: '0987654321',
    address: 'Avenida Demo 456, Demo City',
    delivery_enabled: true,
    pickup_enabled: true,
    delivery_cost: 3.0,
    free_delivery_from: 30.0
  }
};

const MOCK_PRODUCTS = [
  {
    id: '1',
    store_id: '1',
    name: 'Producto Destacado',
    description: 'Este es un producto increíble con características únicas que te van a encantar.',
    price: 29.99,
    current_price: 24.99,
    on_sale: true,
    stock: 15,
    category: 'Destacados',
    tags: ['nuevo', 'oferta'],
    images: ['https://via.placeholder.com/400x400?text=Producto+1'],
    featured: true
  },
  {
    id: '2',
    store_id: '1',
    name: 'Producto Regular',
    description: 'Un producto de excelente calidad para el uso diario.',
    price: 15.50,
    current_price: 15.50,
    on_sale: false,
    stock: 8,
    category: 'General',
    tags: ['popular'],
    images: ['https://via.placeholder.com/400x400?text=Producto+2'],
    featured: false
  },
  {
    id: '3',
    store_id: '1',
    name: 'Producto Premium',
    description: 'La mejor calidad que puedes encontrar en el mercado.',
    price: 89.99,
    current_price: 89.99,
    on_sale: false,
    stock: 3,
    category: 'Premium',
    tags: ['premium', 'calidad'],
    images: ['https://via.placeholder.com/400x400?text=Producto+3'],
    featured: true
  }
];

// Context for cart management
const CartContext = React.createContext();

function CartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('shopping-cart');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('shopping-cart', JSON.stringify(cart));
  }, [cart]);

  const addToCart = (product, quantity = 1) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.id === product.id 
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { ...product, quantity }];
    });
  };

  const removeFromCart = (productId) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(prev => prev.map(item => 
      item.id === productId ? { ...item, quantity } : item
    ));
  };

  const clearCart = () => {
    setCart([]);
  };

  const getTotalItems = () => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  };

  const getSubtotal = () => {
    return cart.reduce((sum, item) => sum + (item.current_price * item.quantity), 0);
  };

  return (
    <CartContext.Provider value={{
      cart,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      getTotalItems,
      getSubtotal
    }}>
      {children}
    </CartContext.Provider>
  );
}

const useCart = () => {
  const context = React.useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
};

// Store context for multi-tenant
const StoreContext = React.createContext();

function StoreProvider({ children }) {
  const [currentStore, setCurrentStore] = useState(null);
  const [loading, setLoading] = useState(true);
  
  return (
    <StoreContext.Provider value={{ currentStore, setCurrentStore, loading, setLoading }}>
      {children}
    </StoreContext.Provider>
  );
}

const useStore = () => {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within StoreProvider');
  }
  return context;
};

// Header component with dynamic branding
function Header({ onCartClick, onMenuClick }) {
  const { currentStore } = useStore();
  const { getTotalItems } = useCart();
  
  if (!currentStore) return null;

  return (
    <header 
      className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b"
      style={{ borderColor: currentStore.primary_color + '20' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <img 
              src={currentStore.logo_url} 
              alt={currentStore.name}
              className="h-8 w-auto"
            />
          </div>
          
          {/* Store name */}
          <div className="hidden sm:block">
            <h1 
              className="text-xl font-bold"
              style={{ color: currentStore.primary_color }}
            >
              {currentStore.name}
            </h1>
          </div>
          
          {/* Actions */}
          <div className="flex items-center space-x-4">
            <button
              onClick={onMenuClick}
              className="sm:hidden p-2 rounded-lg hover:bg-gray-100"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            
            <button
              onClick={onCartClick}
              className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13l2.5 5m6-5v5a2 2 0 11-4 0v-5m4 0V9a2 2 0 10-4 0v4.01" />
              </svg>
              {getTotalItems() > 0 && (
                <span 
                  className="absolute -top-1 -right-1 text-xs font-bold text-white rounded-full w-5 h-5 flex items-center justify-center"
                  style={{ backgroundColor: currentStore.primary_color }}
                >
                  {getTotalItems()}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

// Product card component
function ProductCard({ product, onAddToCart }) {
  const { currentStore } = useStore();
  
  return (
    <div className="group bg-white rounded-xl shadow-sm border hover:shadow-lg transition-all duration-300">
      {product.featured && (
        <div 
          className="absolute top-3 left-3 z-10 px-2 py-1 rounded-full text-xs font-medium text-white"
          style={{ backgroundColor: currentStore.primary_color }}
        >
          Destacado
        </div>
      )}
      
      {product.on_sale && (
        <div className="absolute top-3 right-3 z-10 px-2 py-1 bg-red-500 rounded-full text-xs font-medium text-white">
          ¡Oferta!
        </div>
      )}
      
      <div className="aspect-square overflow-hidden rounded-t-xl">
        <img 
          src={product.images[0]} 
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </div>
      
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 mb-2">{product.name}</h3>
        <p className="text-gray-600 text-sm mb-3 line-clamp-2">{product.description}</p>
        
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <span 
              className="text-lg font-bold"
              style={{ color: currentStore.primary_color }}
            >
              ${product.current_price.toFixed(2)}
            </span>
            {product.on_sale && (
              <span className="text-sm text-gray-500 line-through">
                ${product.price.toFixed(2)}
              </span>
            )}
          </div>
          <span className="text-xs text-gray-500">Stock: {product.stock}</span>
        </div>
        
        <button
          onClick={() => onAddToCart(product)}
          disabled={product.stock === 0}
          className={`w-full py-2 px-4 rounded-lg font-medium transition-colors ${
            product.stock === 0
              ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
              : 'text-white hover:opacity-90'
          }`}
          style={{ 
            backgroundColor: product.stock === 0 ? undefined : currentStore.primary_color 
          }}
        >
          {product.stock === 0 ? 'Sin Stock' : 'Agregar al Carrito'}
        </button>
      </div>
    </div>
  );
}

// Product catalog component
function ProductCatalog() {
  const { currentStore } = useStore();
  const { addToCart } = useCart();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  
  useEffect(() => {
    if (currentStore) {
      // Mock data filtering
      const storeProducts = MOCK_PRODUCTS.filter(p => p.store_id === currentStore.id);
      setProducts(storeProducts);
      
      // Extract categories
      const uniqueCategories = [...new Set(storeProducts.map(p => p.category))];
      setCategories([{ name: 'all', count: storeProducts.length }, ...uniqueCategories.map(cat => ({
        name: cat,
        count: storeProducts.filter(p => p.category === cat).length
      }))]);
    }
  }, [currentStore]);

  const filteredProducts = products.filter(product => {
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleAddToCart = (product) => {
    addToCart(product);
    // Simple notification (could be enhanced with toast)
    alert(`${product.name} agregado al carrito`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Search and filters */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          {/* Search */}
          <div className="flex-1">
            <input
              type="text"
              placeholder="Buscar productos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
              style={{ focusRingColor: currentStore?.primary_color }}
            />
          </div>
        </div>

        {/* Category filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          {categories.map(category => (
            <button
              key={category.name}
              onClick={() => setSelectedCategory(category.name)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                selectedCategory === category.name 
                  ? 'text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              style={{ 
                backgroundColor: selectedCategory === category.name ? currentStore?.primary_color : undefined 
              }}
            >
              {category.name === 'all' ? 'Todos' : category.name} ({category.count})
            </button>
          ))}
        </div>
      </div>

      {/* Featured products */}
      {selectedCategory === 'all' && (
        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-6" style={{ color: currentStore?.primary_color }}>
            Productos Destacados
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.filter(p => p.featured).map(product => (
              <ProductCard 
                key={product.id} 
                product={product} 
                onAddToCart={handleAddToCart}
              />
            ))}
          </div>
        </div>
      )}

      {/* All products */}
      <div>
        <h2 className="text-2xl font-bold mb-6" style={{ color: currentStore?.primary_color }}>
          {selectedCategory === 'all' ? 'Todos los Productos' : selectedCategory}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredProducts.map(product => (
            <ProductCard 
              key={product.id} 
              product={product} 
              onAddToCart={handleAddToCart}
            />
          ))}
        </div>
        
        {filteredProducts.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">No se encontraron productos</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Cart sidebar component
function CartSidebar({ isOpen, onClose }) {
  const { currentStore } = useStore();
  const { cart, updateQuantity, removeFromCart, getSubtotal } = useCart();
  const navigate = useNavigate();

  if (!isOpen) return null;

  const subtotal = getSubtotal();
  const deliveryCost = currentStore?.free_delivery_from && subtotal >= currentStore.free_delivery_from 
    ? 0 : (currentStore?.delivery_cost || 0);
  const total = subtotal + deliveryCost;

  const handleCheckout = () => {
    onClose();
    navigate(`/${currentStore.slug}/checkout`);
  };

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-40"
        onClick={onClose}
      />
      
      {/* Sidebar */}
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 shadow-xl transform transition-transform">
        <div className="p-6 border-b">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold">Tu Carrito</h2>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {cart.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">Tu carrito está vacío</p>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map(item => (
                <div key={item.id} className="flex items-center space-x-4 p-4 border rounded-lg">
                  <img 
                    src={item.images[0]} 
                    alt={item.name}
                    className="w-16 h-16 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <h3 className="font-medium">{item.name}</h3>
                    <p className="text-sm text-gray-600">${item.current_price.toFixed(2)}</p>
                    <div className="flex items-center space-x-2 mt-2">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="w-8 h-8 rounded-full border flex items-center justify-center hover:bg-gray-100"
                      >
                        -
                      </button>
                      <span className="w-8 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="w-8 h-8 rounded-full border flex items-center justify-center hover:bg-gray-100"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.id)}
                    className="text-red-500 hover:bg-red-50 p-2 rounded-lg"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t p-6">
            <div className="space-y-2 mb-4">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Envío:</span>
                <span>{deliveryCost === 0 ? 'Gratis' : `$${deliveryCost.toFixed(2)}`}</span>
              </div>
              <div className="flex justify-between font-bold text-lg">
                <span>Total:</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>
            
            <button
              onClick={handleCheckout}
              className="w-full py-3 rounded-lg text-white font-medium"
              style={{ backgroundColor: currentStore?.primary_color }}
            >
              Proceder al Checkout
            </button>
          </div>
        )}
      </div>
    </>
  );
}

// Checkout component
function Checkout() {
  const { currentStore } = useStore();
  const { cart, getSubtotal, clearCart } = useCart();
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    delivery_method: 'delivery',
    delivery_address: '',
    delivery_apartment: '',
    delivery_references: '',
    preferred_time: 'asap',
    custom_time: '',
    payment_method: 'arrange',
    notes: ''
  });
  const [loading, setLoading] = useState(false);

  const subtotal = getSubtotal();
  const deliveryCost = formData.delivery_method === 'pickup' ? 0 :
    (currentStore?.free_delivery_from && subtotal >= currentStore.free_delivery_from 
      ? 0 : (currentStore?.delivery_cost || 0));
  const total = subtotal + deliveryCost;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Create order data
      const orderData = {
        store_id: currentStore.id,
        customer_name: formData.customer_name,
        customer_phone: formData.customer_phone,
        customer_email: formData.customer_email || null,
        delivery_method: formData.delivery_method,
        delivery_address: formData.delivery_method === 'delivery' ? formData.delivery_address : null,
        delivery_apartment: formData.delivery_apartment || null,
        delivery_references: formData.delivery_references || null,
        preferred_time: formData.preferred_time === 'custom' ? formData.custom_time : formData.preferred_time,
        payment_method: formData.payment_method,
        items: cart.map(item => ({
          id: item.id,
          name: item.name,
          price: item.current_price,
          quantity: item.quantity,
          variations: item.variations || {}
        })),
        subtotal: subtotal,
        delivery_cost: deliveryCost,
        total: total,
        notes: formData.notes || null
      };

      // Generate WhatsApp message
      const message_lines = [
        `🛍️ *Nuevo Pedido - ${currentStore.name}*`,
        `📋 Pedido: ORD-${Date.now().toString().slice(-8)}`,
        "",
        "👤 *Cliente:*",
        `Nombre: ${orderData.customer_name}`,
        `Teléfono: ${orderData.customer_phone}`,
      ];
      
      if (orderData.customer_email) {
        message_lines.push(`Email: ${orderData.customer_email}`);
      }
      
      message_lines.push("", "🛒 *Productos:*");
      
      orderData.items.forEach(item => {
        message_lines.push(`• ${item.name} x${item.quantity} - $${item.price.toFixed(2)}`);
      });
      
      message_lines.push(
        "",
        `💰 *Subtotal:* $${subtotal.toFixed(2)}`,
        deliveryCost > 0 ? `🚚 *Envío:* $${deliveryCost.toFixed(2)}` : null,
        `💳 *Total:* $${total.toFixed(2)}`,
        "",
        "📍 *Entrega:*"
      ).filter(Boolean);
      
      if (orderData.delivery_method === 'delivery') {
        message_lines.push(
          `Método: 🚚 Delivery`,
          `Dirección: ${orderData.delivery_address}`
        );
        if (orderData.delivery_apartment) {
          message_lines.push(`Depto/Piso: ${orderData.delivery_apartment}`);
        }
        if (orderData.delivery_references) {
          message_lines.push(`Referencias: ${orderData.delivery_references}`);
        }
      } else {
        message_lines.push(
          `Método: 🏪 Retiro en tienda`,
          `Dirección tienda: ${currentStore.address}`
        );
      }
      
      if (orderData.preferred_time && orderData.preferred_time !== 'asap') {
        message_lines.push(`Horario preferido: ${orderData.preferred_time}`);
      }
      
      if (orderData.notes) {
        message_lines.push("", `📝 *Notas:* ${orderData.notes}`);
      }
      
      message_lines.push(
        "",
        `💸 *Forma de pago:* ${orderData.payment_method === 'arrange' ? 'A convenir' : orderData.payment_method}`,
        "",
        "¡Gracias por tu compra! 🙏"
      );

      const message = encodeURIComponent(message_lines.join('\n'));
      const whatsappUrl = `https://wa.me/${currentStore.whatsapp}?text=${message}`;

      // Clear cart and redirect
      clearCart();
      window.open(whatsappUrl, '_blank');
      
      // Show success message and redirect
      alert('¡Pedido enviado exitosamente! Te redirigiremos a WhatsApp.');
      
    } catch (error) {
      console.error('Error processing order:', error);
      alert('Error al procesar el pedido. Por favor intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold mb-4">Tu carrito está vacío</h2>
        <p className="text-gray-600 mb-6">Agrega algunos productos antes de proceder al checkout</p>
        <button
          onClick={() => window.history.back()}
          className="px-6 py-3 rounded-lg text-white font-medium"
          style={{ backgroundColor: currentStore?.primary_color }}
        >
          Volver a la Tienda
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8" style={{ color: currentStore?.primary_color }}>
        Finalizar Compra
      </h1>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Checkout form */}
        <div className="space-y-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Customer info */}
            <div className="bg-white rounded-xl p-6 shadow-sm border">
              <h3 className="text-lg font-semibold mb-4">Información del Cliente</h3>
              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Nombre completo *"
                  value={formData.customer_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, customer_name: e.target.value }))}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                />
                <input
                  type="tel"
                  placeholder="Teléfono *"
                  value={formData.customer_phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, customer_phone: e.target.value }))}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                />
                <input
                  type="email"
                  placeholder="Email (opcional)"
                  value={formData.customer_email}
                  onChange={(e) => setFormData(prev => ({ ...prev, customer_email: e.target.value }))}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                />
              </div>
            </div>

            {/* Delivery method */}
            <div className="bg-white rounded-xl p-6 shadow-sm border">
              <h3 className="text-lg font-semibold mb-4">Método de Entrega</h3>
              <div className="space-y-4">
                {currentStore?.delivery_enabled && (
                  <label className="flex items-center space-x-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      name="delivery_method"
                      value="delivery"
                      checked={formData.delivery_method === 'delivery'}
                      onChange={(e) => setFormData(prev => ({ ...prev, delivery_method: e.target.value }))}
                    />
                    <div>
                      <div className="font-medium">🚚 Delivery</div>
                      <div className="text-sm text-gray-600">
                        Costo: {currentStore.free_delivery_from && subtotal >= currentStore.free_delivery_from 
                          ? 'Gratis' : `$${currentStore.delivery_cost.toFixed(2)}`}
                      </div>
                    </div>
                  </label>
                )}
                
                {currentStore?.pickup_enabled && (
                  <label className="flex items-center space-x-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      name="delivery_method"
                      value="pickup"
                      checked={formData.delivery_method === 'pickup'}
                      onChange={(e) => setFormData(prev => ({ ...prev, delivery_method: e.target.value }))}
                    />
                    <div>
                      <div className="font-medium">🏪 Retiro en Tienda</div>
                      <div className="text-sm text-gray-600">{currentStore.address}</div>
                    </div>
                  </label>
                )}
              </div>

              {/* Delivery address fields */}
              {formData.delivery_method === 'delivery' && (
                <div className="mt-4 space-y-4">
                  <input
                    type="text"
                    placeholder="Dirección completa *"
                    value={formData.delivery_address}
                    onChange={(e) => setFormData(prev => ({ ...prev, delivery_address: e.target.value }))}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                  />
                  <input
                    type="text"
                    placeholder="Departamento/Piso (opcional)"
                    value={formData.delivery_apartment}
                    onChange={(e) => setFormData(prev => ({ ...prev, delivery_apartment: e.target.value }))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                  />
                  <textarea
                    placeholder="Referencias de entrega (opcional)"
                    value={formData.delivery_references}
                    onChange={(e) => setFormData(prev => ({ ...prev, delivery_references: e.target.value }))}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent resize-none"
                  />
                </div>
              )}
            </div>

            {/* Preferred time */}
            <div className="bg-white rounded-xl p-6 shadow-sm border">
              <h3 className="text-lg font-semibold mb-4">Horario Preferido</h3>
              <div className="space-y-3">
                <label className="flex items-center space-x-3">
                  <input
                    type="radio"
                    name="preferred_time"
                    value="asap"
                    checked={formData.preferred_time === 'asap'}
                    onChange={(e) => setFormData(prev => ({ ...prev, preferred_time: e.target.value }))}
                  />
                  <span>Lo antes posible</span>
                </label>
                <label className="flex items-center space-x-3">
                  <input
                    type="radio"
                    name="preferred_time"
                    value="custom"
                    checked={formData.preferred_time === 'custom'}
                    onChange={(e) => setFormData(prev => ({ ...prev, preferred_time: e.target.value }))}
                  />
                  <span>Horario específico</span>
                </label>
                {formData.preferred_time === 'custom' && (
                  <input
                    type="text"
                    placeholder="Ej: Hoy entre 18-20hs, Mañana al mediodía..."
                    value={formData.custom_time}
                    onChange={(e) => setFormData(prev => ({ ...prev, custom_time: e.target.value }))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent ml-6"
                  />
                )}
              </div>
            </div>

            {/* Payment method */}
            <div className="bg-white rounded-xl p-6 shadow-sm border">
              <h3 className="text-lg font-semibold mb-4">Forma de Pago</h3>
              <label className="flex items-center space-x-3 p-4 border rounded-lg">
                <input
                  type="radio"
                  name="payment_method"
                  value="arrange"
                  checked={formData.payment_method === 'arrange'}
                  onChange={(e) => setFormData(prev => ({ ...prev, payment_method: e.target.value }))}
                />
                <div>
                  <div className="font-medium">💬 A convenir</div>
                  <div className="text-sm text-gray-600">Coordinaremos el pago por WhatsApp</div>
                </div>
              </label>
            </div>

            {/* Notes */}
            <div className="bg-white rounded-xl p-6 shadow-sm border">
              <h3 className="text-lg font-semibold mb-4">Notas Adicionales</h3>
              <textarea
                placeholder="¿Alguna instrucción especial? (opcional)"
                value={formData.notes}
                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-4 rounded-lg text-white font-medium text-lg ${loading ? 'opacity-50' : ''}`}
              style={{ backgroundColor: currentStore?.primary_color }}
            >
              {loading ? 'Procesando...' : '📱 Enviar Pedido por WhatsApp'}
            </button>
          </form>
        </div>

        {/* Order summary */}
        <div className="lg:sticky lg:top-8 lg:self-start">
          <div className="bg-white rounded-xl p-6 shadow-sm border">
            <h3 className="text-lg font-semibold mb-4">Resumen del Pedido</h3>
            
            <div className="space-y-4 mb-6">
              {cart.map(item => (
                <div key={item.id} className="flex items-center space-x-4">
                  <img 
                    src={item.images[0]} 
                    alt={item.name}
                    className="w-12 h-12 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <div className="font-medium text-sm">{item.name}</div>
                    <div className="text-gray-600 text-sm">
                      {item.quantity}x ${item.current_price.toFixed(2)}
                    </div>
                  </div>
                  <div className="font-medium">
                    ${(item.current_price * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t pt-4 space-y-2">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Envío:</span>
                <span>{deliveryCost === 0 ? 'Gratis' : `$${deliveryCost.toFixed(2)}`}</span>
              </div>
              {currentStore?.free_delivery_from && subtotal < currentStore.free_delivery_from && formData.delivery_method === 'delivery' && (
                <div className="text-sm text-gray-600">
                  Envío gratis desde ${currentStore.free_delivery_from.toFixed(2)}
                </div>
              )}
              <div className="flex justify-between font-bold text-lg pt-2 border-t">
                <span>Total:</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Store setup component (for demo)
function StoreSetup() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    whatsapp: '',
    address: '',
    primary_color: '#2563eb'
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    // In real app, this would create the store in the database
    alert(`Tienda "${formData.name}" creada exitosamente!`);
    navigate(`/${formData.slug}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 py-12 px-4">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Crear Tu Tienda</h1>
          <p className="text-gray-600">Configura tu tienda online en minutos</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nombre de la Tienda *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => {
                  setFormData(prev => ({ 
                    ...prev, 
                    name: e.target.value,
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-')
                  }));
                }}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Mi Tienda Increíble"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                URL de la Tienda
              </label>
              <div className="flex items-center">
                <span className="text-gray-500 text-sm">tu-dominio.com/</span>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') }))}
                  required
                  className="flex-1 px-3 py-3 border border-gray-300 rounded-r-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="mi-tienda"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                WhatsApp (solo números) *
              </label>
              <input
                type="tel"
                value={formData.whatsapp}
                onChange={(e) => setFormData(prev => ({ ...prev, whatsapp: e.target.value.replace(/\D/g, '') }))}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="1234567890"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Dirección de la Tienda *
              </label>
              <textarea
                value={formData.address}
                onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                required
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="Calle Principal 123, Ciudad, País"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Color Principal
              </label>
              <input
                type="color"
                value={formData.primary_color}
                onChange={(e) => setFormData(prev => ({ ...prev, primary_color: e.target.value }))}
                className="w-full h-12 border border-gray-300 rounded-lg cursor-pointer"
              />
            </div>

            <button
              type="submit"
              className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
            >
              Crear Mi Tienda 🚀
            </button>
          </form>
        </div>

        <div className="text-center mt-8">
          <p className="text-gray-600 text-sm">
            ¿Ya tienes una tienda? 
            <button 
              onClick={() => navigate('/mi-tienda')}
              className="text-blue-600 hover:underline ml-1"
            >
              Ver Demo
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

// Main store component
function Store() {
  const { slug } = useParams();
  const { currentStore, setCurrentStore, setLoading } = useStore();
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    
    // Mock store loading
    setTimeout(() => {
      const store = MOCK_STORES[slug];
      if (store) {
        setCurrentStore(store);
        // Apply dynamic theming
        document.documentElement.style.setProperty('--primary-color', store.primary_color);
        document.documentElement.style.setProperty('--secondary-color', store.secondary_color);
        document.title = store.name;
      }
      setLoading(false);
    }, 500);
  }, [slug, setCurrentStore, setLoading]);

  if (!currentStore) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Cargando tienda...</h2>
          <p className="text-gray-600">Un momento por favor</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header onCartClick={() => setCartOpen(true)} onMenuClick={() => setMenuOpen(true)} />
      <main>
        <Routes>
          <Route path="/" element={<ProductCatalog />} />
          <Route path="/checkout" element={<Checkout />} />
        </Routes>
      </main>
      <CartSidebar isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}

// Main App component
function App() {
  const location = useLocation();
  const isHomePage = location.pathname === '/';

  return (
    <div className="App">
      {isHomePage ? (
        <StoreSetup />
      ) : (
        <StoreProvider>
          <CartProvider>
            <Routes>
              <Route path="/:slug/*" element={<Store />} />
            </Routes>
          </CartProvider>
        </StoreProvider>
      )}
    </div>
  );
}

function AppWrapper() {
  return (
    <Router>
      <App />
    </Router>
  );
}

export default AppWrapper;