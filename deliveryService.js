// Delivery Service - Handles delivery tracking

const STATUSES = ['pending', 'processing', 'shipped', 'in_transit', 'delivered', 'cancelled'];

// In-memory storage for delivery statuses
const deliveryStatuses = {};

/**
 * Tracks delivery status for an order
 * @param {String} orderId - Order ID to track
 * @returns {Object} Delivery status information
 */
function trackDelivery(orderId) {
    if (!orderId) {
        throw new Error('Order ID is required');
    }
    
    // Initialize tracking if not exists
    if (!deliveryStatuses[orderId]) {
        deliveryStatuses[orderId] = {
            orderId: orderId,
            status: 'pending',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
    }
    
    const tracking = deliveryStatuses[orderId];
    
    // Return the actual stored status
    return {
        orderId: orderId,
        status: tracking.status,
        estimatedDelivery: calculateEstimatedDelivery(tracking.status),
        lastUpdate: tracking.updatedAt
    };
}

/**
 * Updates delivery status
 * @param {String} orderId - Order ID
 * @param {String} newStatus - New status
 */
function updateDeliveryStatus(orderId, newStatus) {
    if (!deliveryStatuses[orderId]) {
        throw new Error('Order not found');
    }
    
    deliveryStatuses[orderId].status = newStatus;
    deliveryStatuses[orderId].updatedAt = new Date().toISOString();
}

/**
 * Calculates estimated delivery date
 * @param {String} status - Current status
 * @returns {String} Estimated delivery date
 */
function calculateEstimatedDelivery(status) {
    const days = {
        'pending': 7,
        'processing': 6,
        'shipped': 5,
        'in_transit': 3,
        'delivered': 0,
        'cancelled': null
    };
    
    if (status === 'delivered' || status === 'cancelled') {
        return null;
    }
    
    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() + (days[status] || 5));
    return deliveryDate.toISOString().split('T')[0];
}

module.exports = {
    trackDelivery,
    updateDeliveryStatus
};

