// Main application entry point
const orderService = require('./orderService');

// Example usage
const sampleCart = {
    items: [
        { name: 'Product 1', price: 29.99, quantity: 2 },
        { name: 'Product 2', price: 15.50, quantity: 1 },
        { name: 'Product 3', price: 9.99, quantity: 3 }
    ],
    cardNumber: '4111111111111111',
    expiry: '12/25',
    cvv: '123'
};

console.log('=== Retail Workflow Demo ===\n');

try {
    console.log('Placing order...');
    const order = orderService.placeOrder(sampleCart);
    console.log('Order placed successfully!');
    console.log('Order ID:', order.orderId);
    console.log('Total:', order.total);
    console.log('Payment ID:', order.paymentId);
    console.log('Status:', order.status);
    
    console.log('\n=== Order Details ===');
    console.log(JSON.stringify(order, null, 2));
} catch (error) {
    console.error('Error:', error.message);
}

