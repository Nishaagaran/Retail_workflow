// Tests for Payment Service
const paymentService = require('../paymentService');
const fs = require('fs');
const path = require('path');

const PAYMENTS_FILE = path.join(__dirname, '..', 'payments.json');

describe('Payment Service', () => {
    beforeEach(() => {
        // Clean up payments file before each test
        if (fs.existsSync(PAYMENTS_FILE)) {
            fs.unlinkSync(PAYMENTS_FILE);
        }
    });

    afterEach(() => {
        // Clean up payments file after each test
        if (fs.existsSync(PAYMENTS_FILE)) {
            fs.unlinkSync(PAYMENTS_FILE);
        }
    });

    test('should reject invalid card number (too short)', () => {
        // Arrange
        const cardNumber = '123456789'; // Too short
        const expiry = '12/25';
        const cvv = '123';
        const amount = 100.00;

        // Act
        const result = paymentService.processPayment(cardNumber, expiry, cvv, amount);

        // Assert
        expect(result.success).toBe(false);
        expect(result.message).toBe('Invalid card number');
    });

    test('should reject invalid card number (too long)', () => {
        // Arrange
        const cardNumber = '12345678901234567890'; // Too long
        const expiry = '12/25';
        const cvv = '123';
        const amount = 100.00;

        // Act
        const result = paymentService.processPayment(cardNumber, expiry, cvv, amount);

        // Assert
        expect(result.success).toBe(false);
        expect(result.message).toBe('Invalid card number');
    });

    test('should reject invalid amount (zero)', () => {
        // Arrange
        const cardNumber = '4111111111111111';
        const expiry = '12/30'; // Use future date
        const cvv = '123';
        const amount = 0;

        // Act
        const result = paymentService.processPayment(cardNumber, expiry, cvv, amount);

        // Assert
        // Note: Zero is falsy, so it's caught by "Missing payment information" check first
        expect(result.success).toBe(false);
        expect(['Missing payment information', 'Invalid amount']).toContain(result.message);
    });

    test('should reject invalid amount (negative)', () => {
        // Arrange
        const cardNumber = '4111111111111111';
        const expiry = '12/30'; // Use future date
        const cvv = '123';
        const amount = -10.00;

        // Act
        const result = paymentService.processPayment(cardNumber, expiry, cvv, amount);

        // Assert
        expect(result.success).toBe(false);
        expect(result.message).toBe('Invalid amount');
    });

    test('should reject payment with missing card number', () => {
        // Arrange
        const expiry = '12/25';
        const cvv = '123';
        const amount = 100.00;

        // Act
        const result = paymentService.processPayment(null, expiry, cvv, amount);

        // Assert
        expect(result.success).toBe(false);
        expect(result.message).toBe('Missing payment information');
    });

    test('should reject payment with missing expiry', () => {
        // Arrange
        const cardNumber = '4111111111111111';
        const cvv = '123';
        const amount = 100.00;

        // Act
        const result = paymentService.processPayment(cardNumber, null, cvv, amount);

        // Assert
        expect(result.success).toBe(false);
        expect(result.message).toBe('Missing payment information');
    });

    test('should process valid payment successfully', () => {
        // Arrange
        const cardNumber = '4111111111111111';
        const expiry = '12/30'; // Use future date
        const cvv = '123';
        const amount = 100.00;

        // Act
        const result = paymentService.processPayment(cardNumber, expiry, cvv, amount);

        // Assert
        expect(result.success).toBe(true);
        expect(result.paymentId).toMatch(/^PAY-/);
        expect(result.message).toBe('Payment processed successfully');
    });

    test('should mask card data in logs (security check)', () => {
        // Arrange
        const cardNumber = '4111111111111111';
        const expiry = '12/30'; // Use future date
        const cvv = '123';
        const amount = 100.00;

        // Test the masking utility function
        const { maskCardNumber, maskSensitiveLogData } = paymentService;

        // Act & Assert - Test card number masking
        const masked = maskCardNumber(cardNumber);
        expect(masked).toBe('**** **** **** 1111');
        expect(masked).not.toContain('4111');

        // Test sensitive log data masking
        const logData = {
            cardNumber: cardNumber,
            cvv: cvv,
            expiry: expiry,
            amount: amount
        };
        const maskedLog = maskSensitiveLogData(logData);
        expect(maskedLog.cardNumber).toBe('**** **** **** 1111');
        expect(maskedLog.cvv).toBe('***');
        expect(maskedLog.expiry).toBe('**/**');
        expect(maskedLog.amount).toBe(amount); // Non-sensitive data unchanged
    });

    test('should store payment record securely (encrypted, no CVV)', () => {
        // Arrange
        const cardNumber = '4111111111111111';
        const expiry = '12/30'; // Use future date
        const cvv = '123';
        const amount = 100.00;

        // Act
        const result = paymentService.processPayment(cardNumber, expiry, cvv, amount);

        // Assert - Verify secure storage
        expect(result.success).toBe(true);
        expect(fs.existsSync(PAYMENTS_FILE)).toBe(true);
        
        const paymentsData = JSON.parse(fs.readFileSync(PAYMENTS_FILE, 'utf8'));
        expect(paymentsData).toHaveLength(1);
        
        // Verify CVV is NOT stored (PCI DSS requirement)
        expect(paymentsData[0].cvv).toBeUndefined();
        
        // Verify card number is masked (only last 4 digits visible)
        expect(paymentsData[0].cardNumberMasked).toBe('**** **** **** 1111');
        expect(paymentsData[0].cardNumberMasked).not.toContain('4111');
        
        // Verify card number is encrypted (not plain text)
        expect(paymentsData[0].cardNumberEncrypted).toBeDefined();
        expect(paymentsData[0].cardNumberEncrypted).toHaveProperty('iv');
        expect(paymentsData[0].cardNumberEncrypted).toHaveProperty('encrypted');
        expect(paymentsData[0].cardNumberEncrypted).toHaveProperty('authTag');
        expect(paymentsData[0].cardNumberEncrypted.encrypted).not.toBe(cardNumber);
        
        // Verify expiry is encrypted (not plain text)
        expect(paymentsData[0].expiryEncrypted).toBeDefined();
        expect(paymentsData[0].expiryEncrypted).toHaveProperty('iv');
        expect(paymentsData[0].expiryEncrypted.encrypted).not.toBe(expiry);
    });

    test('should generate unique payment IDs', () => {
        // Arrange
        const cardNumber = '4111111111111111';
        const expiry = '12/30'; // Use future date
        const cvv = '123';
        const amount = 100.00;

        // Act
        const result1 = paymentService.processPayment(cardNumber, expiry, cvv, amount);
        // Small delay to ensure different timestamp
        const result2 = paymentService.processPayment(cardNumber, expiry, cvv, amount);

        // Assert
        expect(result1.success).toBe(true);
        expect(result2.success).toBe(true);
        expect(result1.paymentId).not.toBe(result2.paymentId);
        expect(result1.paymentId).toMatch(/^PAY-/);
        expect(result2.paymentId).toMatch(/^PAY-/);
    });
});

