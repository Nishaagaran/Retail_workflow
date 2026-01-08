// Checkout Service - Handles cart calculations

/**
 * Calculates the total price of items in cart
 * @param {Object} cart - Cart object with items array
 * @returns {Number} Total amount
 */
function calculateTotal(cart) {
    if (!cart || !cart.items) {
        return 0;
    }
    
    let subtotal = 0;
    
    // Calculate subtotal
    cart.items.forEach(item => {
        subtotal += item.price * item.quantity;
    });
    
    // Apply discount if present
    const discount = cart.discount || 0;
    const subtotalAfterDiscount = subtotal - discount;
    
    // Use configurable tax rate or default to 10%
    const taxRate = cart.taxRate !== undefined ? cart.taxRate : 0.10;
    const tax = subtotalAfterDiscount * taxRate;
    
    // Add shipping if present
    const shipping = cart.shipping || 0;
    
    const total = subtotalAfterDiscount + tax + shipping;
    
    // Round to 2 decimal places
    return Math.round(total * 100) / 100;
}

module.exports = {
    calculateTotal
};

