// Delivery Service - Handles delivery tracking
// BUG: Sometimes returns wrong status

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
    
    // BUG: Sometimes returns wrong status due to race condition
    // The status might be updated by another process but we return stale data
    const tracking = deliveryStatuses[orderId];
    
    // BUG: Status progression logic is flawed
    // Sometimes returns 'delivered' when it should be 'in_transit'
    const random = Math.random();
    if (random < 0.1) { // 10% chance of wrong status
        // Return wrong status
        const wrongStatus = STATUSES[Math.floor(Math.random() * STATUSES.length)];
        return {
            orderId: orderId,
            status: wrongStatus, // BUG: Wrong status
            estimatedDelivery: calculateEstimatedDelivery(wrongStatus),
            lastUpdate: tracking.updatedAt
        };
    }
    
    // Normal flow (but still has issues)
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

