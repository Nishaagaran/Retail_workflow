// Tests for Order Service
const orderService = require('../orderService');
const checkoutService = require('../checkoutService');
const paymentService = require('../paymentService');
const deliveryService = require('../deliveryService');

// Mock dependencies
jest.mock('../checkoutService');
jest.mock('../paymentService');
jest.mock('../deliveryService');

describe('Order Service', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('should create a valid order with all required fields', () => {
        // Arrange
        const mockCart = {
            items: [
                { name: 'Product 1', price: 10.00, quantity: 2 },
                { name: 'Product 2', price: 5.00, quantity: 1 }
            ],
            cardNumber: '4111111111111111',
            expiry: '12/25',
            cvv: '123'
        };

        checkoutService.calculateTotal.mockReturnValue(25.00);
        paymentService.processPayment.mockReturnValue({
            success: true,
            paymentId: 'PAY-12345',
            message: 'Payment processed successfully'
        });
        deliveryService.trackDelivery.mockReturnValue({
            orderId: 'ORD-123',
            status: 'pending'
        });

        // Act
        const order = orderService.placeOrder(mockCart);

        // Assert
        expect(order).toBeDefined();
        expect(order.orderId).toMatch(/^ORD-/);
        expect(order.items).toEqual(mockCart.items);
        expect(order.total).toBe(25.00);
        expect(order.paymentId).toBe('PAY-12345');
        expect(order.status).toBe('confirmed');
        expect(order.createdAt).toBeDefined();
        expect(typeof order.createdAt).toBe('string');
    });

    test('should throw error when cart is empty', () => {
        // Arrange
        const emptyCart = { items: [] };

        // Act & Assert
        expect(() => {
            orderService.placeOrder(emptyCart);
        }).toThrow('Cart is empty');
    });

    test('should throw error when cart is null', () => {
        // Act & Assert
        expect(() => {
            orderService.placeOrder(null);
        }).toThrow('Cart is empty');
    });

    test('should throw error when payment fails', () => {
        // Arrange
        const mockCart = {
            items: [{ name: 'Product 1', price: 10.00, quantity: 1 }],
            cardNumber: '4111111111111111',
            expiry: '12/25',
            cvv: '123'
        };

        checkoutService.calculateTotal.mockReturnValue(10.00);
        paymentService.processPayment.mockReturnValue({
            success: false,
            message: 'Insufficient funds'
        });

        // Act & Assert
        expect(() => {
            orderService.placeOrder(mockCart);
        }).toThrow('Payment failed: Insufficient funds');
    });

    test('should call checkoutService.calculateTotal with cart', () => {
        // Arrange
        const mockCart = {
            items: [{ name: 'Product 1', price: 10.00, quantity: 1 }],
            cardNumber: '4111111111111111',
            expiry: '12/25',
            cvv: '123'
        };

        checkoutService.calculateTotal.mockReturnValue(10.00);
        paymentService.processPayment.mockReturnValue({
            success: true,
            paymentId: 'PAY-12345',
            message: 'Payment processed successfully'
        });

        // Act
        orderService.placeOrder(mockCart);

        // Assert
        expect(checkoutService.calculateTotal).toHaveBeenCalledWith(mockCart);
    });

    test('should call paymentService.processPayment with correct parameters', () => {
        // Arrange
        const mockCart = {
            items: [{ name: 'Product 1', price: 10.00, quantity: 1 }],
            cardNumber: '4111111111111111',
            expiry: '12/25',
            cvv: '123'
        };

        checkoutService.calculateTotal.mockReturnValue(10.00);
        paymentService.processPayment.mockReturnValue({
            success: true,
            paymentId: 'PAY-12345',
            message: 'Payment processed successfully'
        });

        // Act
        orderService.placeOrder(mockCart);

        // Assert
        expect(paymentService.processPayment).toHaveBeenCalledWith(
            '4111111111111111',
            '12/25',
            '123',
            10.00
        );
    });

    test('should initialize delivery tracking', () => {
        // Arrange
        const mockCart = {
            items: [{ name: 'Product 1', price: 10.00, quantity: 1 }],
            cardNumber: '4111111111111111',
            expiry: '12/25',
            cvv: '123'
        };

        checkoutService.calculateTotal.mockReturnValue(10.00);
        paymentService.processPayment.mockReturnValue({
            success: true,
            paymentId: 'PAY-12345',
            message: 'Payment processed successfully'
        });

        // Act
        const order = orderService.placeOrder(mockCart);

        // Assert
        expect(deliveryService.trackDelivery).toHaveBeenCalledWith(order.orderId);
    });
});

