// Tests for Checkout Service
const checkoutService = require('../checkoutService');

describe('Checkout Service', () => {
    test('should calculate total correctly with tax and discount', () => {
        // Arrange
        const cart = {
            items: [
                { name: 'Product 1', price: 10.00, quantity: 2 },
                { name: 'Product 2', price: 5.00, quantity: 1 }
            ],
            taxRate: 0.08, // 8% tax
            discount: 5.00,
            shipping: 3.00
        };

        // Expected: (10*2 + 5*1) = 25 subtotal
        // Discount: 25 - 5 = 20
        // Tax: 20 * 0.08 = 1.60
        // Shipping: 3.00
        // Total: 20 + 1.60 + 3.00 = 24.60

        // Act
        const total = checkoutService.calculateTotal(cart);

        // Assert - This test WILL FAIL with current buggy code
        // Current buggy code: 25 + (25 * 0.10) = 27.50 (ignores discount, wrong tax rate, no shipping)
        // Expected: 24.60
        expect(total).toBeCloseTo(24.60, 2);
    });

    test('should apply discount correctly', () => {
        // Arrange
        const cart = {
            items: [
                { name: 'Product 1', price: 100.00, quantity: 1 }
            ],
            discount: 10.00,
            taxRate: 0.10
        };

        // Expected: 100 - 10 = 90, tax = 9, total = 99

        // Act
        const total = checkoutService.calculateTotal(cart);

        // Assert - This test WILL FAIL (discount not applied)
        expect(total).toBeCloseTo(99.00, 2);
    });

    test('should include shipping costs', () => {
        // Arrange
        const cart = {
            items: [
                { name: 'Product 1', price: 50.00, quantity: 1 }
            ],
            shipping: 5.00,
            taxRate: 0.08
        };

        // Expected: 50 + (50 * 0.08) + 5 = 59.00

        // Act
        const total = checkoutService.calculateTotal(cart);

        // Assert - This test WILL FAIL (shipping not included)
        expect(total).toBeCloseTo(59.00, 2);
    });

    test('should return rounded total (not floating point precision errors)', () => {
        // Arrange
        const cart = {
            items: [
                { name: 'Product 1', price: 29.99, quantity: 2 },
                { name: 'Product 2', price: 15.50, quantity: 1 }
            ]
        };

        // Act
        const total = checkoutService.calculateTotal(cart);

        // Assert - This test WILL FAIL (returns unrounded value)
        // Should be rounded to 2 decimal places
        expect(total).toBeCloseTo(Math.round(total * 100) / 100, 2);
        expect(total.toString().split('.')[1]?.length || 0).toBeLessThanOrEqual(2);
    });

    test('should calculate subtotal correctly', () => {
        // Arrange
        const cart = {
            items: [
                { name: 'Product 1', price: 10.00, quantity: 2 },
                { name: 'Product 2', price: 5.00, quantity: 3 }
            ]
        };

        // Expected subtotal: (10*2) + (5*3) = 35
        // With 10% tax: 35 * 1.10 = 38.50

        // Act
        const total = checkoutService.calculateTotal(cart);

        // Assert - This test will PASS (subtotal calculation is correct)
        expect(total).toBeCloseTo(38.50, 2);
    });

    test('should return 0 for empty cart', () => {
        // Arrange
        const emptyCart = { items: [] };

        // Act
        const total = checkoutService.calculateTotal(emptyCart);

        // Assert
        expect(total).toBe(0);
    });

    test('should return 0 for null cart', () => {
        // Act
        const total = checkoutService.calculateTotal(null);

        // Assert
        expect(total).toBe(0);
    });

    test('should use configurable tax rate instead of hardcoded 10%', () => {
        // Arrange
        const cart = {
            items: [
                { name: 'Product 1', price: 100.00, quantity: 1 }
            ],
            taxRate: 0.15 // 15% tax
        };

        // Expected: 100 * 1.15 = 115.00

        // Act
        const total = checkoutService.calculateTotal(cart);

        // Assert - This test WILL FAIL (uses hardcoded 10% instead of 15%)
        expect(total).toBeCloseTo(115.00, 2);
    });
});

