// Order Service - Handles order placement
const checkoutService = require('./checkoutService');
const paymentService = require('./paymentService');
const deliveryService = require('./deliveryService');

/**
 * Places an order from a cart
 * @param {Object} cart - Cart object with items array
 * @returns {Object} Order details
 */
function placeOrder(cart) {
    if (!cart || !cart.items || cart.items.length === 0) {
        throw new Error('Cart is empty');
    }

    // Calculate total
    const total = checkoutService.calculateTotal(cart);
    
    // Generate order ID
    const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Process payment (assuming card details are in cart)
    const paymentResult = paymentService.processPayment(
        cart.cardNumber,
        cart.expiry,
        cart.cvv,
        total
    );
    
    if (!paymentResult.success) {
        throw new Error(`Payment failed: ${paymentResult.message}`);
    }
    
    // Create order object
    const order = {
        orderId: orderId,
        items: cart.items,
        total: total,
        paymentId: paymentResult.paymentId,
        status: 'confirmed',
        createdAt: new Date().toISOString()
    };
    
    // Initialize delivery tracking
    deliveryService.trackDelivery(orderId);
    
    return order;
}

module.exports = {
    placeOrder
};

